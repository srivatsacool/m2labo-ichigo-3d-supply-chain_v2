import type { AssetId } from '@/data/assetCatalog';

/**
 * Calibrated Mumbai Coastal & Urban Asset Scale Multipliers (applied on top of ASSET_CATALOG.voxelScale).
 * Ensures authentic street-level human proportions between B2B patisserie/hotel docks,
 * Colaba heritage blocks, Gateway of India skyline monument, B2C society towers, and street furniture.
 */
export const ASSET_SCALE_OVERRIDES: Partial<Record<AssetId, number>> = {
  // Channel A — B2B Direct HoReCa & Colaba Heritage Frontage
  'AST-29': 0.94, // Mumbai Corner Patisserie (2-story boutique storefront)
  'AST-30': 0.92, // Gateway of India & Apollo Bunder monumental arch
  'AST-49': 0.98, // Mumbai Sandstone Apartment (Colaba mid-rise)
  'AST-50': 0.96, // Mumbai Terracotta Corner Block
  'AST-51': 0.98, // Mumbai Heritage Cream Flats
  'AST-52': 0.96, // Colaba Art-Deco Apartment
  'AST-65': 1.02, // 5-Star Mumbai Hotel Kitchen Receiving Dock

  // Channel B — B2C Residential Society District
  'AST-66': 1.04, // Mumbai Residential Society Tower A (Terracotta)
  'AST-67': 1.04, // Mumbai Residential Society Tower B (Mint)
  'AST-68': 1.05, // Society Security Gatehouse & Portico (single-story entrance)

  // Street-level human-scale props
  'AST-74': 1.10, // Mumbai Street Furniture Pack (umbrellas, benches, planters)
};

/**
 * Resolves the calibrated scene scale multiplier for an AssetId, returning fallback if no override exists.
 */
export function getAssetScale(assetId: AssetId, fallback = 1.0): number {
  const override = ASSET_SCALE_OVERRIDES[assetId];
  return typeof override === 'number' ? override : fallback;
}
