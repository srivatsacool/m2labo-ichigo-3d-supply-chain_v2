export interface AssetSpec {
  id: AssetId;
  file: string;
  voxelScale: number;
  label: string;
}

export type AssetId =
  | 'AST-01' | 'AST-02' | 'AST-03' | 'AST-04' | 'AST-05' | 'AST-06'
  | 'AST-07' | 'AST-08' | 'AST-09' | 'AST-10' | 'AST-11' | 'AST-12'
  | 'AST-13' | 'AST-14' | 'AST-15' | 'AST-16' | 'AST-17' | 'AST-18'
  | 'AST-19' | 'AST-20' | 'AST-21' | 'AST-22' | 'AST-23' | 'AST-24'
  | 'AST-25' | 'AST-26' | 'AST-27' | 'AST-28' | 'AST-29' | 'AST-30'
  | 'AST-31' | 'AST-32' | 'AST-33' | 'AST-34' | 'AST-35' | 'AST-36'
  | 'AST-37' | 'AST-38' | 'AST-39' | 'AST-40' | 'AST-41' | 'AST-42'
  | 'AST-43' | 'AST-44' | 'AST-45' | 'AST-46' | 'AST-47' | 'AST-48'
  | 'AST-49' | 'AST-50' | 'AST-51' | 'AST-52' | 'AST-53' | 'AST-54'
  | 'AST-55' | 'AST-56' | 'AST-57' | 'AST-58' | 'AST-59' | 'AST-60'
  | 'AST-61' | 'AST-62' | 'AST-63' | 'AST-64'
  | 'AST-65' | 'AST-66' | 'AST-67' | 'AST-68'
  | 'AST-69' | 'AST-70' | 'AST-71' | 'AST-72'
  | 'AST-73' | 'AST-74' | 'AST-75' | 'AST-76';

export const ASSET_CATALOG: Record<AssetId, AssetSpec> = {
  'AST-01': { id: 'AST-01', file: '/models/ast01_wasd_field_operator.opt.glb', voxelScale: 0.05, label: 'M2Labo Field Operator' },
  'AST-02': { id: 'AST-02', file: '/models/ast02_igatpuri_dispatch_lead.opt.glb', voxelScale: 0.05, label: 'Igatpuri Dispatch Lead' },
  'AST-03': { id: 'AST-03', file: '/models/ast03_linehaul_driver.opt.glb', voxelScale: 0.05, label: 'Line-Haul Cold-Chain Driver' },
  'AST-04': { id: 'AST-04', file: '/models/ast04_midc_qc_specialist.opt.glb', voxelScale: 0.05, label: 'MIDC Cold-Room QC Specialist' },
  'AST-05': { id: 'AST-05', file: '/models/ast05_lastmile_rider.opt.glb', voxelScale: 0.05, label: 'Mumbai Last-Mile Rider' },
  'AST-06': { id: 'AST-06', file: '/models/ast06_himedia_harvest_robot.opt.glb', voxelScale: 0.05, label: 'HiMedia Red Robotic Harvester' },
  'AST-07': { id: 'AST-07', file: '/models/ichigo_hero_strawberry.opt.glb', voxelScale: 0.05, label: 'ICHIGO Hero Strawberry' },
  'AST-08': { id: 'AST-08', file: '/models/ast08_punnet_250g_black.opt.glb', voxelScale: 0.02, label: '250g Matte-Black Punnet' },
  'AST-09': { id: 'AST-09', file: '/models/ast09_inner_cardboard_box.opt.glb', voxelScale: 0.015, label: '30x22 cm Inner Box' },
  'AST-10': { id: 'AST-10', file: '/models/ast10_eps_master_box_cutaway.opt.glb', voxelScale: 0.015, label: '46x33 cm EPS Master Box' },
  'AST-11': { id: 'AST-11', file: '/models/ast11_ventilated_cold_crate.opt.glb', voxelScale: 0.015, label: 'Ventilated Cold-Van Crate' },
  'AST-12': { id: 'AST-12', file: '/models/ast12_himedia_reshuffle_tray.opt.glb', voxelScale: 0.015, label: 'HiMedia Extra Reshuffle Tray' },
  'AST-13': { id: 'AST-13', file: '/models/ast13_ichigo_pops_pedestal_box.opt.glb', voxelScale: 0.01, label: 'ICHIGO POPS Pedestal Box' },
  'AST-14': { id: 'AST-14', file: '/models/ast14_insulated_delivery_bags.opt.glb', voxelScale: 0.025, label: 'Matte-Black Insulated Cold Bag' },
  'AST-15': { id: 'AST-15', file: '/models/ast15_coldcube_35l_chiller.opt.glb', voxelScale: 0.025, label: 'ColdCube 35L Active Chiller' },
  'AST-16': { id: 'AST-16', file: '/models/ast16_qc_probe_scale_kit.opt.glb', voxelScale: 0.02, label: 'Pulp Probe & Brix Kit' },
  'AST-17': { id: 'AST-17', file: '/models/ast17_m2_reefer_cold_van.opt.glb', voxelScale: 0.1, label: 'M2 Reefer Cold Van' },
  'AST-18': { id: 'AST-18', file: '/models/ast18_normal_closed_van.opt.glb', voxelScale: 0.1, label: 'Closed Normal Van (EPS)' },
  'AST-19': { id: 'AST-19', file: '/models/ast19_rescue_reefer_van.opt.glb', voxelScale: 0.1, label: 'Standby Rescue Reefer' },
  'AST-20': { id: 'AST-20', file: '/models/ast20_m2_delivery_scooter.opt.glb', voxelScale: 0.07, label: 'M2 Last-Mile Delivery Scooter' },
  'AST-21': { id: 'AST-21', file: '/models/ast21_b2b_chilled_minitruck.opt.glb', voxelScale: 0.1, label: 'B2B Chilled Mini-Truck' },
  'AST-22': { id: 'AST-22', file: '/models/ast22_mumbai_rider_hub_kiosk.opt.glb', voxelScale: 0.15, label: 'Mumbai Rider Hub Kiosk' },
  'AST-23': { id: 'AST-23', file: '/models/ast23_himedia_polyhouse.opt.glb', voxelScale: 0.2, label: 'HiMedia Hydroponic Polyhouse' },
  'AST-24': { id: 'AST-24', file: '/models/ast24_hydroponic_tower.opt.glb', voxelScale: 0.08, label: 'Vertical Hydroponic Tower' },
  'AST-25': { id: 'AST-25', file: '/models/ast25_igatpuri_handover_dock.opt.glb', voxelScale: 0.2, label: 'Igatpuri Handover Dock' },
  'AST-26': { id: 'AST-26', file: '/models/ast26_precool_chamber.opt.glb', voxelScale: 0.15, label: 'Forced-Air Pre-Cool Chamber' },
  'AST-27': { id: 'AST-27', file: '/models/ast27_fastag_toll_gantry.opt.glb', voxelScale: 0.2, label: 'FASTag Toll Gantry' },
  'AST-28': { id: 'AST-28', file: '/models/ast28_midc_cold_hub_cutaway.opt.glb', voxelScale: 0.2, label: 'Andheri MIDC Cold Hub' },
  'AST-29': { id: 'AST-29', file: '/models/ast29_mumbai_patisserie.opt.glb', voxelScale: 0.2, label: 'Mumbai Corner Patisserie' },
  'AST-30': { id: 'AST-30', file: '/models/ast30_gateway_of_india_skyline.opt.glb', voxelScale: 0.25, label: 'Gateway of India & Skyline' },
  'AST-31': { id: 'AST-31', file: '/models/ast31_cold_storage_racks.opt.glb', voxelScale: 0.08, label: 'Cold Storage Racks (2L/L/M/S)' },
  'AST-32': { id: 'AST-32', file: '/models/ast32_qc_4bucket_bench.opt.glb', voxelScale: 0.08, label: '4-Bucket QC & Reshuffle Bench' },
  'AST-33': { id: 'AST-33', file: '/models/ast33_deep_freeze_chest.opt.glb', voxelScale: 0.08, label: '-18°C Deep-Freeze Chest' },
  'AST-34': { id: 'AST-34', file: '/models/ast34_vegibus_packing_desk.opt.glb', voxelScale: 0.08, label: 'Vegibus Packing & Fulfilment Desk' },
  'AST-35': { id: 'AST-35', file: '/models/ast35_reverse_firewall_barrier.opt.glb', voxelScale: 0.1, label: 'Dual Reverse Firewall Barrier' },
  'AST-36': { id: 'AST-36', file: '/models/ast36_qr_station_pedestal.opt.glb', voxelScale: 0.06, label: 'QR Station Pedestal' },
  'AST-37': { id: 'AST-37', file: '/models/ast37_wall_led_thermometer.opt.glb', voxelScale: 0.06, label: 'Wall LED Thermometer' },
  'AST-38': { id: 'AST-38', file: '/models/ast38_pallet_jack_trolley.opt.glb', voxelScale: 0.06, label: 'Pallet Jack Trolley' },
  'AST-39': { id: 'AST-39', file: '/models/ast39_sahyadri_hill_terrace.opt.glb', voxelScale: 0.25, label: 'Sahyadri Hill Terrace' },
  'AST-40': { id: 'AST-40', file: '/models/ast40_kasara_ghat_road_tile.opt.glb', voxelScale: 0.25, label: 'Kasara Ghat Road Tile' },
  'AST-41': { id: 'AST-41', file: '/models/ast41_samruddhi_highway_tile.opt.glb', voxelScale: 0.25, label: 'Samruddhi Highway Tile' },
  'AST-42': { id: 'AST-42', file: '/models/ast42_arabian_sea_promenade.opt.glb', voxelScale: 0.25, label: 'Arabian Sea Promenade' },
  'AST-43': { id: 'AST-43', file: '/models/ast43_satellite_hub_markers.opt.glb', voxelScale: 0.1, label: 'Satellite Hub Markers' },
  'AST-44': { id: 'AST-44', file: '/models/ast44_chaos_props_pack.opt.glb', voxelScale: 0.08, label: 'Chaos Props Pack' },
  'AST-45': { id: 'AST-45', file: '/models/ast45_daylight_voxel_clouds.opt.glb', voxelScale: 0.35, label: 'Daylight Voxel Clouds' },
  'AST-46': { id: 'AST-46', file: '/models/ast46_sahyadri_trees_bushes.opt.glb', voxelScale: 0.15, label: 'Sahyadri Trees & Bushes' },
  'AST-47': { id: 'AST-47', file: '/models/ast47_hero_foreground_berries.opt.glb', voxelScale: 0.05, label: 'Hero Foreground Strawberries' },
  'AST-48': { id: 'AST-48', file: '/models/ast48_mumbai_street_details.opt.glb', voxelScale: 0.08, label: 'Mumbai Street Details' },
  'AST-49': { id: 'AST-49', file: '/models/ast49_mumbai_building_sandstone.opt.glb', voxelScale: 0.22, label: 'Mumbai Sandstone Apartment' },
  'AST-50': { id: 'AST-50', file: '/models/ast50_mumbai_building_terracotta.opt.glb', voxelScale: 0.22, label: 'Mumbai Terracotta Corner Block' },
  'AST-51': { id: 'AST-51', file: '/models/ast51_mumbai_building_cream.opt.glb', voxelScale: 0.22, label: 'Mumbai Heritage Cream Flats' },
  'AST-52': { id: 'AST-52', file: '/models/ast52_mumbai_building_artdeco.opt.glb', voxelScale: 0.22, label: 'Colaba Art-Deco Apartment' },
  'AST-53': { id: 'AST-53', file: '/models/ast53_midc_frozen_reverse_annex.opt.glb', voxelScale: 0.22, label: 'MIDC Frozen & Reverse Annex' },
  'AST-54': { id: 'AST-54', file: '/models/ast54_sahyadri_misty_peak.opt.glb', voxelScale: 0.38, label: 'Sahyadri Misty Mountain Peak' },
  'AST-55': { id: 'AST-55', file: '/models/ast55_farm_retaining_wall_arch.opt.glb', voxelScale: 0.22, label: 'Farm Retaining Wall & Gate Arch' },
  'AST-56': { id: 'AST-56', file: '/models/ast56_kasara_viaduct_pillar.opt.glb', voxelScale: 0.24, label: 'Kasara Ghat Viaduct Pillar' },
  'AST-57': { id: 'AST-57', file: '/models/ast57_kasara_guardrail_curve.opt.glb', voxelScale: 0.22, label: 'Kasara Ghat Guardrail Curve' },
  'AST-58': { id: 'AST-58', file: '/models/ast58_marine_drive_seawall_palm.opt.glb', voxelScale: 0.24, label: 'Marine Drive Sea-Wall & Palm' },
  'AST-59': { id: 'AST-59', file: '/models/ast59_sahyadri_forest_clump.opt.glb', voxelScale: 0.24, label: 'Sahyadri Multi-Tone Forest Clump' },
  'AST-60': { id: 'AST-60', file: '/models/ast60_sahyadri_flowering_hedge.opt.glb', voxelScale: 0.16, label: 'Sahyadri Flowering Hedge' },
  'AST-61': { id: 'AST-61', file: '/models/ast61_midc_perimeter_security.opt.glb', voxelScale: 0.22, label: 'MIDC Perimeter Wall & Booth' },
  'AST-62': { id: 'AST-62', file: '/models/ast62_highway_overhead_sign.opt.glb', voxelScale: 0.22, label: 'Highway Overhead Gantry Sign' },
  'AST-63': { id: 'AST-63', file: '/models/ast63_mumbai_auto_rickshaw.opt.glb', voxelScale: 0.14, label: 'Mumbai Auto-Rickshaw' },
  'AST-64': { id: 'AST-64', file: '/models/ast64_arabian_sea_ferry.opt.glb', voxelScale: 0.22, label: 'Arabian Sea Ferry & Sailboat' },
  'AST-65': { id: 'AST-65', file: '/models/ast65_mumbai_hotel_kitchen_dock.opt.glb', voxelScale: 0.22, label: '5-Star Mumbai Hotel Kitchen Receiving Dock' },
  'AST-66': { id: 'AST-66', file: '/models/ast66_mumbai_society_tower_terracotta.opt.glb', voxelScale: 0.22, label: 'Mumbai Residential Society Tower A' },
  'AST-67': { id: 'AST-67', file: '/models/ast67_mumbai_society_tower_mint.opt.glb', voxelScale: 0.22, label: 'Mumbai Residential Society Tower B' },
  'AST-68': { id: 'AST-68', file: '/models/ast68_society_gatehouse_portico.opt.glb', voxelScale: 0.16, label: 'Society Security Gatehouse & Portico' },
  'AST-69': { id: 'AST-69', file: '/models/ast69_midc_neighbor_warehouse.opt.glb', voxelScale: 0.26, label: 'Andheri MIDC Neighboring Warehouse' },
  'AST-70': { id: 'AST-70', file: '/models/ast70_midc_water_tower_factory.opt.glb', voxelScale: 0.26, label: 'MIDC Water Tower & Factory Rooftop' },
  'AST-71': { id: 'AST-71', file: '/models/ast71_mumbai_metro_viaduct_train.opt.glb', voxelScale: 0.20, label: 'Elevated Mumbai Metro Coach' },
  'AST-72': { id: 'AST-72', file: '/models/ast72_bandra_worli_highrise_a.opt.glb', voxelScale: 0.30, label: 'Bandra BKC Tiered Coastal High-Rise' },
  'AST-73': { id: 'AST-73', file: '/models/ast73_bandra_worli_highrise_b.opt.glb', voxelScale: 0.30, label: 'Worli Sea-Face Twin-Crown Tower' },
  'AST-74': { id: 'AST-74', file: '/models/ast74_mumbai_street_furniture.opt.glb', voxelScale: 0.10, label: 'Mumbai Street Furniture Pack' },
  'AST-75': { id: 'AST-75', file: '/models/ast75_sahyadri_farmhouse_pylon.opt.glb', voxelScale: 0.24, label: 'Sahyadri Rural Farmhouse & Pylon' },
  'AST-76': { id: 'AST-76', file: '/models/ast76_handheld_smartphone_qr.opt.glb', voxelScale: 0.025, label: 'Handheld Smartphone QR Scanner' },
};
