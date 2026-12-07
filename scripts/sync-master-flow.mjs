#!/usr/bin/env node
/**
 * M2Labo Master Process Flow -> Digital Twin SSOT Sync Bridge
 * Zero external dependencies (pure Node.js ESM).
 *
 * Usage:
 *   node scripts/sync-master-flow.mjs [--source <path>]
 *   node scripts/sync-master-flow.mjs --check [--source <path>]
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const DEFAULT_SOURCE = path.resolve(REPO_ROOT, '../M2Labo/02_MASTER_PROCESS/MASTER_PROCESS_FLOW.md');
const OUT_JSON = path.join(REPO_ROOT, 'config', 'process-flow.generated.json');
const OUT_SQL = path.join(REPO_ROOT, 'config', 'd1-seed.generated.sql');

const START_MARKER = '<!-- M2LABO_SYNC_START -->';
const END_MARKER = '<!-- M2LABO_SYNC_END -->';

function parseArgs(argv) {
  let checkOnly = false;
  let sourcePath = process.env.MASTER_FLOW_PATH || DEFAULT_SOURCE;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--check') {
      checkOnly = true;
    } else if (arg === '--source' && argv[i + 1]) {
      sourcePath = path.resolve(argv[++i]);
    } else if (arg.startsWith('--source=')) {
      sourcePath = path.resolve(arg.slice('--source='.length));
    }
  }
  return { checkOnly, sourcePath };
}

function extractSyncJson(markdown, sourcePath) {
  const blockMatch = markdown.match(
    /^<!--\s*M2LABO_SYNC_START\s*-->\r?\n([\s\S]*?)^<!--\s*M2LABO_SYNC_END\s*-->/m
  );
  if (!blockMatch) {
    throw new Error(`Missing or malformed line-anchored ${START_MARKER} ... ${END_MARKER} block in ${sourcePath}`);
  }
  const slice = blockMatch[1];
  const match = slice.match(/```json\r?\n([\s\S]*?)\r?\n```/);
  if (!match) {
    throw new Error(`No fenced \`\`\`json code block found between sync markers in ${sourcePath}`);
  }
  try {
    return JSON.parse(match[1]);
  } catch (err) {
    throw new Error(`Invalid JSON inside MASTER_PROCESS_FLOW.md sync block: ${err.message}`);
  }
}

function validateFlowData(data) {
  const errors = [];
  if (!data || typeof data !== 'object') {
    throw new Error('Parsed sync payload must be a JSON object.');
  }
  if (typeof data.schemaVersion !== 'string' || !data.schemaVersion.trim()) {
    errors.push('Missing string field: schemaVersion');
  }
  if (!data.hardGates || typeof data.hardGates !== 'object') {
    errors.push('Missing object field: hardGates');
  } else {
    for (const k of ['precoolMaxC', 'transitHoldC', 'frozenMaxC', 'fastagMinInr']) {
      if (typeof data.hardGates[k] !== 'number') {
        errors.push(`hardGates.${k} must be a number`);
      }
    }
  }
  if (!Array.isArray(data.skus) || data.skus.length < 4) {
    errors.push(`skus must contain at least 4 core SKUs (found ${Array.isArray(data.skus) ? data.skus.length : 0})`);
  }
  if (!Array.isArray(data.hubs) || data.hubs.length < 2) {
    errors.push('hubs must contain at least 2 locations');
  }
  if (!Array.isArray(data.stages) || data.stages.length !== 6) {
    errors.push(`stages must contain exactly 6 hero milestones (found ${Array.isArray(data.stages) ? data.stages.length : 0})`);
  }
  if (!Array.isArray(data.qrGates)) {
    errors.push('Missing array field: qrGates');
  } else {
    const codes = new Set(data.qrGates.map((g) => g.code));
    for (let i = 1; i <= 10; i++) {
      const code = `QR-${String(i).padStart(2, '0')}`;
      if (!codes.has(code)) errors.push(`Missing required operational gate: ${code}`);
    }
    for (const gate of data.qrGates) {
      if (!Array.isArray(gate.checklist) || gate.checklist.length === 0) {
        errors.push(`Gate ${gate.code || '(unnamed)'} must have a non-empty checklist array`);
      }
      if (!Array.isArray(gate.photoPrompts) || gate.photoPrompts.length === 0) {
        errors.push(`Gate ${gate.code || '(unnamed)'} must have a non-empty photoPrompts array`);
      }
    }
  }
  if (!Array.isArray(data.oeds)) {
    errors.push('Missing array field: oeds');
  } else {
    const oedIds = new Set(data.oeds.map((o) => o.id));
    for (let i = 1; i <= 6; i++) {
      const id = `OED-${String(i).padStart(2, '0')}`;
      if (!oedIds.has(id)) errors.push(`Missing required executive decision: ${id}`);
    }
  }

  if (errors.length > 0) {
    throw new Error(`MASTER_PROCESS_FLOW.md validation failed:\n  - ${errors.join('\n  - ')}`);
  }
}

function sqlVal(v) {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : 'NULL';
  if (typeof v === 'boolean') return v ? '1' : '0';
  const s = typeof v === 'string' ? v : JSON.stringify(v);
  return `'${s.replace(/'/g, "''")}'`;
}

function buildGeneratedJson(data, sourcePath, sha256) {
  const relSource = path.relative(REPO_ROOT, sourcePath).replace(/\\/g, '/');
  const payload = {
    _meta: {
      generatedBy: 'scripts/sync-master-flow.mjs',
      sourceFile: relSource,
      sourceSha256: sha256,
      schemaVersion: data.schemaVersion,
    },
    ...data,
  };
  return `${JSON.stringify(payload, null, 2)}\n`;
}

function buildGeneratedSql(data, sha256) {
  const lines = [
    '-- Auto-generated by scripts/sync-master-flow.mjs from M2Labo/02_MASTER_PROCESS/MASTER_PROCESS_FLOW.md',
    `-- Schema Version: ${data.schemaVersion} | Source SHA-256: ${sha256}`,
    '-- Cloudflare D1 Safe: idempotent INSERT OR REPLACE statements only (ZERO raw BEGIN/COMMIT transactions).',
    '',
    '-- 1. Facilities / Hubs',
  ];

  for (const hub of data.hubs) {
    lines.push(
      `INSERT OR REPLACE INTO facilities (facility_code, name, city, facility_role, in_custody, status, notes) VALUES (${sqlVal(hub.code)}, ${sqlVal(hub.name)}, ${sqlVal(hub.city)}, ${sqlVal(hub.role)}, ${sqlVal(hub.inCustody)}, ${sqlVal(hub.status)}, ${sqlVal(hub.notes)});`
    );
  }

  lines.push('', '-- 2. Product Grades & SKUs');
  for (const sku of data.skus) {
    lines.push(
      `INSERT OR REPLACE INTO grades (sku_code, grade_code, display_name, net_weight_g, berry_count, b2c_mrp_inr, channel, packaging_spec) VALUES (${sqlVal(sku.code)}, ${sqlVal(sku.grade)}, ${sqlVal(sku.name)}, ${sqlVal(sku.netWeightG)}, ${sqlVal(sku.berryCount)}, ${sqlVal(sku.b2cMrpInr)}, ${sqlVal(sku.channel)}, ${sqlVal(sku.packaging)});`
    );
  }

  lines.push('', '-- 3. Business Rule Configs (Hard Gates & Master Fingerprint)');
  lines.push(
    `INSERT OR REPLACE INTO business_rule_configs (rule_key, rule_value_json, status, baseline) VALUES ('master_flow_sha256', ${sqlVal(sha256)}, 'LOCKED', ${sqlVal(data.baseline)});`
  );
  for (const [k, v] of Object.entries(data.hardGates)) {
    lines.push(
      `INSERT OR REPLACE INTO business_rule_configs (rule_key, rule_value_json, status, baseline) VALUES (${sqlVal(`hard_gate.${k}`)}, ${sqlVal(JSON.stringify(v))}, 'LOCKED', ${sqlVal(data.baseline)});`
    );
  }

  lines.push('', '-- 4. Executive Decisions (OED-01..06)');
  for (const oed of data.oeds) {
    lines.push(
      `INSERT OR REPLACE INTO executive_decisions (oed_code, title, status, default_policy, notes) VALUES (${sqlVal(oed.id)}, ${sqlVal(oed.title)}, ${sqlVal(oed.status)}, ${sqlVal(oed.defaultValue)}, ${sqlVal(oed.notes)});`
    );
  }

  lines.push('', '-- 5. SOP Definitions (Mapped from Stages)');
  for (const stage of data.stages) {
    lines.push(
      `INSERT OR REPLACE INTO sop_definitions (stage_id, stage_label, sop_refs_json, gate_codes_json, swimlane, world_zone) VALUES (${sqlVal(stage.id)}, ${sqlVal(stage.label)}, ${sqlVal(stage.sopRefs)}, ${sqlVal(stage.gateCodes)}, ${sqlVal(stage.swimlane)}, ${sqlVal(stage.worldZone)});`
    );
  }

  lines.push('', '-- 6. QR Gate Definitions (QR-L1 + QR-01..10)');
  for (const gate of data.qrGates) {
    lines.push(
      `INSERT OR REPLACE INTO qr_gate_definitions (gate_code, title, sop_ref, stage_id, swimlane, role_code, next_state, location_code, hard_gate_rule, checklist_json, photo_prompts_json, twin_animation_trigger) VALUES (${sqlVal(gate.code)}, ${sqlVal(gate.title)}, ${sqlVal(gate.sopRef)}, ${sqlVal(gate.stageId)}, ${sqlVal(gate.swimlane)}, ${sqlVal(gate.role)}, ${sqlVal(gate.nextState)}, ${sqlVal(gate.location)}, ${sqlVal(gate.hardGateRule)}, ${sqlVal(gate.checklist)}, ${sqlVal(gate.photoPrompts)}, ${sqlVal(gate.twinAnimationTrigger)});`
    );
  }

  lines.push('');
  return lines.join('\n');
}

function main() {
  const { checkOnly, sourcePath } = parseArgs(process.argv.slice(2));
  if (!fs.existsSync(sourcePath)) {
    console.error(`[sync-master-flow] ERROR: Source file not found: ${sourcePath}`);
    process.exit(1);
  }

  const markdown = fs.readFileSync(sourcePath, 'utf8');
  const data = extractSyncJson(markdown, sourcePath);
  validateFlowData(data);

  const canonical = JSON.stringify(data);
  const sha256 = crypto.createHash('sha256').update(canonical, 'utf8').digest('hex');

  const jsonOut = buildGeneratedJson(data, sourcePath, sha256);
  const sqlOut = buildGeneratedSql(data, sha256);

  const operationalGates = data.qrGates.filter((g) => /^QR-\d{2}$/.test(g.code)).length;
  const punnetGates = data.qrGates.filter((g) => g.code === 'QR-L1').length;

  if (checkOnly) {
    const stale = [];
    if (!fs.existsSync(OUT_JSON) || fs.readFileSync(OUT_JSON, 'utf8') !== jsonOut) {
      stale.push(path.relative(REPO_ROOT, OUT_JSON));
    }
    if (!fs.existsSync(OUT_SQL) || fs.readFileSync(OUT_SQL, 'utf8') !== sqlOut) {
      stale.push(path.relative(REPO_ROOT, OUT_SQL));
    }
    if (stale.length > 0) {
      console.error(`[sync-master-flow] OUT OF SYNC: ${stale.join(', ')}`);
      console.error('Run: node scripts/sync-master-flow.mjs');
      process.exit(1);
    }
    console.log(
      `[sync-master-flow] OK (in sync) | sha256=${sha256.slice(0, 16)}... | gates=${operationalGates} operational + ${punnetGates} punnet | skus=${data.skus.length} | hubs=${data.hubs.length} | oeds=${data.oeds.length}`
    );
    return;
  }

  fs.mkdirSync(path.dirname(OUT_JSON), { recursive: true });
  fs.writeFileSync(OUT_JSON, jsonOut, 'utf8');
  fs.writeFileSync(OUT_SQL, sqlOut, 'utf8');

  console.log(
    `[sync-master-flow] GENERATED | sha256=${sha256.slice(0, 16)}... | gates=${operationalGates} operational + ${punnetGates} punnet | skus=${data.skus.length} | hubs=${data.hubs.length} | oeds=${data.oeds.length}`
  );
  console.log(`  -> ${OUT_JSON}`);
  console.log(`  -> ${OUT_SQL}`);
}

main();
