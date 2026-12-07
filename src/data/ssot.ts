import rawFlow from '@config/process-flow.generated.json';

export interface SkuDef {
  code: string;
  grade: string;
  name: string;
  netWeightG: number;
  berryCount: number | null;
  b2cMrpInr: number | null;
  luxuryMrpInr?: number | null;
  packaging: string;
  channel: string;
  status?: string;
}

export interface HubDef {
  code: string;
  name: string;
  city: string;
  role: string;
  inCustody: boolean;
  status: string;
  notes: string;
}

export interface StageDef {
  id: string;
  label: string;
  sopRefs: string[];
  gateCodes: string[];
  swimlane: number;
  worldZone: string;
}

export interface QrGateDef {
  code: string;
  title: string;
  sopRef: string;
  stageId: string;
  swimlane: number;
  role: string;
  nextState: string;
  location: string;
  hardGateRule: string;
  checklist: Array<{
    id: string;
    label: string;
    type: string;
    required: boolean;
    options?: string[];
    threshold?: { min?: number; max?: number };
  }>;
  photoPrompts: string[];
  twinAnimationTrigger: string;
}

export interface ProcessFlowSSOT {
  schemaVersion: string;
  updatedAt: string;
  baseline: string;
  entity: {
    name: string;
    lead: string;
    brands: string[];
    fssai: string;
    registeredAddress: string;
    ownershipBoundary: string;
  };
  hardGates: {
    precoolMaxC: number;
    ucDavisOptimumC: number;
    pilotTargetC: number[];
    transitHoldC: number;
    frozenMaxC: number;
    fastagMinInr: number;
    biologicalClockMaxMin: number;
    dockSlaPilotMin: number;
    zeroDoorstepAbandonment: boolean;
    zeroMixingReverseFirewall: boolean;
    strictFifo: boolean;
    b3ToB2Blocked: boolean;
    mumbaiTruckEntryBans: string[];
  };
  skus: SkuDef[];
  hubs: HubDef[];
  stages: StageDef[];
  qrGates: QrGateDef[];
}

export const SSOT = rawFlow as unknown as ProcessFlowSSOT;

export function getGateByCode(code: string): QrGateDef | undefined {
  return SSOT.qrGates.find((g) => g.code === code);
}

export function getStageById(id: string): StageDef | undefined {
  return SSOT.stages.find((s) => s.id === id);
}

export function getHubByCode(code: string): HubDef | undefined {
  return SSOT.hubs.find((h) => h.code === code);
}
