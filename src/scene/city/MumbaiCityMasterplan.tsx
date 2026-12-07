import React, { useMemo } from 'react';
import { Html } from '@react-three/drei';
import { VoxelModel } from '@/scene/core/VoxelModel';
import { getPbrMaterial, SHARED_MATS } from '@/scene/core/MaterialRegistry';
import { TIER_Y, WORLD_SUB_CAMERAS, type LandmarkKind } from '@/data/worldLayout';
import { useWorldStore } from '@/stores/useWorldStore';
import { MarineDrivePromenade } from './MarineDrivePromenade';
import { MumbaiCityLighting } from './MumbaiCityLighting';
import { MumbaiDistrictChoreography } from './MumbaiDistrictChoreography';

export interface MumbaiCityMasterplanProps {
  showLabels: boolean;
  activeMilestone: number;
  tourSpeed: number;
  onSelectLandmark: (kind: LandmarkKind, gateCode?: string) => void;
  onSelectQrStation: (stationId: string) => void;
}

const ApolloBunderPin: React.FC<{
  active: boolean;
  onClick: () => void;
}> = ({ active, onClick }) => (
  <Html position={[75.5, TIER_Y.MUMBAI + 10.4, -13.5]} center zIndexRange={[8, 0]}>
    <button
      type="button"
      onClick={onClick}
      className={`pointer-events-auto px-2.5 py-0.5 rounded-full text-[10px] font-medium whitespace-nowrap flex items-center gap-1.5 cursor-pointer transition hover:scale-105 ${
        active
          ? 'bg-[#0F1E17]/82 text-white ring-1 ring-[#F59E0B] backdrop-blur-md shadow-md'
          : 'bg-white/55 text-[#0F172A] border border-white/65 backdrop-blur-md shadow-sm opacity-95 hover:opacity-100'
      }`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-[#F59E0B]" />
      <span className="font-mono-num font-bold">05</span>
      <span className="hidden sm:inline opacity-90">Apollo Bunder</span>
    </button>
  </Html>
);

/**
 * Mumbai City Masterplan:
 * - Apollo Bunder Open Grand Plaza (x = 67..80.5, z = -22..-4) with Gateway of India (AST-30),
 *   central sandstone medallion planter, stone waterfront jetty steps, and clickable 05 · Apollo Bunder pin
 * - MarineDrivePromenade (basalt sea-wall, stone paver walkway, 44 tetrapods, palms & benches)
 * - MumbaiCityLighting (Queen's Necklace streetlamps, architectural window glow & accent lights)
 * - MumbaiDistrictChoreography (B2B Direct HoReCa & B2C 3PL Milk-Run logistics choreography)
 */
export const MumbaiCityMasterplan: React.FC<MumbaiCityMasterplanProps> = ({
  showLabels,
  activeMilestone,
  tourSpeed,
  onSelectLandmark,
  onSelectQrStation,
}) => {
  const focusCameraAt = useWorldStore((s) => s.focusCameraAt);
  const setHoveredTooltip = useWorldStore((s) => s.setHoveredTooltip);

  const materials = useMemo(() => {
    return {
      plazaPaver: getPbrMaterial('sidewalk_paver_stone', 6, 8, {
        roughness: 0.84,
      }),
      sandstonePlinth: getPbrMaterial('colaba_sandstone_plaster', 3, 3, {
        roughness: 0.82,
        colorTint: '#F2E7CF',
      }),
      jettyBasalt: getPbrMaterial('marine_drive_basalt_seawall', 4, 2, {
        roughness: 0.56,
        colorTint: '#D4DCE2',
      }),
    };
  }, []);

  const handleFocusApolloBunder = () => {
    focusCameraAt(WORLD_SUB_CAMERAS.apolloBunder.pos, WORLD_SUB_CAMERAS.apolloBunder.target);
  };

  return (
    <group name="mumbai-city-masterplan">
      {/* =====================================================================
          APOLLO BUNDER OPEN GRAND PLAZA (x = 67..80.5, z = -22..-4)
         ===================================================================== */}
      <group name="apollo-bunder-grand-plaza">
        {/* Elevated stone-paver plaza deck (top at y = 0.52) */}
        <mesh position={[73.75, 0.36, -13.0]} material={materials.plazaPaver} receiveShadow>
          <boxGeometry args={[13.5, 0.32, 18.0]} />
        </mesh>

        {/* Grounded basalt & sandstone seafront foundation skirt beneath plaza */}
        <mesh position={[73.75, 0.04, -13.0]} material={materials.jettyBasalt} receiveShadow>
          <boxGeometry args={[13.6, 0.44, 18.1]} />
        </mesh>

        {/* Plaza perimeter heritage sandstone border curbs */}
        <mesh position={[73.75, 0.54, -21.9]} material={materials.sandstonePlinth} receiveShadow>
          <boxGeometry args={[13.5, 0.08, 0.28]} />
        </mesh>
        <mesh position={[73.75, 0.54, -4.1]} material={materials.sandstonePlinth} receiveShadow>
          <boxGeometry args={[13.5, 0.08, 0.28]} />
        </mesh>

        {/* Grounded contact shadow beneath Gateway of India */}
        <mesh position={[75.5, 0.525, -13.5]} rotation={[-Math.PI / 2, 0, -0.35]}>
          <planeGeometry args={[8.4, 5.2]} />
          <meshBasicMaterial color="#090D16" transparent opacity={0.26} depthWrite={false} polygonOffset polygonOffsetFactor={-1} />
        </mesh>

        {/* Gateway of India Monument (AST-30) facing cleanly toward open plaza & camera */}
        <group
          onPointerOver={(e) => {
            e.stopPropagation();
            setHoveredTooltip({
              title: 'Apollo Bunder & Gateway of India (AST-30)',
              badge: 'MUMBAI HARBOR PRECINCT',
              what: 'Iconic basalt-arch waterfront plaza terminating the Mumbai coastal corridor.',
              happening: 'B2B Colaba & B2C Bandra deliveries converge alongside Marine Drive.',
              why: 'Anchors the golden-hour coastal terminus with zero sea-level void.',
            });
          }}
          onPointerOut={() => setHoveredTooltip(null)}
        >
          <VoxelModel
            assetId="AST-30"
            position={[75.5, 0.52, -13.5]}
            rotation={[0, -0.35, 0]}
            scale={0.8}
            cursorPointer
            onClick={handleFocusApolloBunder}
          />
        </group>

        {/* Central Sandstone Medallion Plinth with Stepped Planter in Forecourt */}
        <group position={[70.4, 0.52, -11.2]}>
          {/* Outer octagonal sandstone medallion */}
          <mesh position={[0, 0.06, 0]} material={materials.sandstonePlinth} castShadow receiveShadow>
            <cylinderGeometry args={[2.25, 2.45, 0.12, 8]} />
          </mesh>
          {/* Inner stepped planter curb */}
          <mesh position={[0, 0.2, 0]} material={materials.sandstonePlinth} castShadow receiveShadow>
            <cylinderGeometry args={[1.38, 1.54, 0.22, 8]} />
          </mesh>
          {/* Soil & lush manicured plaza greenery */}
          <mesh position={[0, 0.32, 0]} receiveShadow>
            <cylinderGeometry args={[1.18, 1.18, 0.12, 8]} />
            <meshStandardMaterial color="#3F7E1C" roughness={0.88} />
          </mesh>
          <mesh position={[0, 0.52, 0]} castShadow>
            <boxGeometry args={[1.1, 0.42, 1.1]} />
            <meshStandardMaterial color="#4C9112" roughness={0.84} />
          </mesh>
          <mesh position={[0.28, 0.76, -0.22]} castShadow>
            <boxGeometry args={[0.26, 0.2, 0.26]} />
            <meshStandardMaterial color="#F472B6" roughness={0.75} />
          </mesh>
          <mesh position={[-0.26, 0.76, 0.24]} castShadow>
            <boxGeometry args={[0.24, 0.18, 0.24]} />
            <meshStandardMaterial color="#FDE047" roughness={0.75} />
          </mesh>
          {/* 4 Corner Heritage Brass Bollards */}
          {[
            [2.05, 0],
            [-2.05, 0],
            [0, 2.05],
            [0, -2.05],
          ].map(([bx, bz], i) => (
            <mesh key={`med-bollard-${i}`} position={[bx, 0.28, bz]} material={SHARED_MATS.heritageBrass} castShadow>
              <boxGeometry args={[0.16, 0.44, 0.16]} />
            </mesh>
          ))}
        </group>

        {/* Wide Stone Steps Leading Toward Waterfront Jetty (x = 80.5) */}
        <group position={[0, 0, -13.2]}>
          <mesh position={[80.9, 0.38, 0]} material={materials.sandstonePlinth} castShadow receiveShadow>
            <boxGeometry args={[1.0, 0.28, 5.6]} />
          </mesh>
          <mesh position={[81.85, 0.25, 0]} material={materials.sandstonePlinth} castShadow receiveShadow>
            <boxGeometry args={[1.0, 0.26, 5.6]} />
          </mesh>
          <mesh position={[82.95, 0.12, 0]} material={materials.jettyBasalt} castShadow receiveShadow>
            <boxGeometry args={[1.4, 0.26, 5.8]} />
          </mesh>
          {/* Flanking Jetty Pier Pillars & Mooring Bollards */}
          <mesh position={[82.4, 0.48, -3.0]} material={materials.sandstonePlinth} castShadow>
            <boxGeometry args={[0.65, 0.72, 0.65]} />
          </mesh>
          <mesh position={[82.4, 0.48, 3.0]} material={materials.sandstonePlinth} castShadow>
            <boxGeometry args={[0.65, 0.72, 0.65]} />
          </mesh>
          <mesh position={[83.35, 0.38, -2.1]} material={SHARED_MATS.darkTrim} castShadow>
            <cylinderGeometry args={[0.14, 0.18, 0.36, 6]} />
          </mesh>
          <mesh position={[83.35, 0.38, 2.1]} material={SHARED_MATS.darkTrim} castShadow>
            <cylinderGeometry args={[0.14, 0.18, 0.36, 6]} />
          </mesh>
        </group>

        {showLabels && <ApolloBunderPin active={activeMilestone === 4} onClick={handleFocusApolloBunder} />}
      </group>

      {/* Marine Drive Coastal Sea-Wall, Paver Promenade, Tetrapods, Palms & Benches */}
      <MarineDrivePromenade />

      {/* Queen's Necklace Streetlamps, Warm Architectural Windows & Dawn/Sunset Accent Lights */}
      <MumbaiCityLighting />

      {/* Channel A (B2B HoReCa) & Channel B (B2C 3PL Milk-Run) District Choreography */}
      <MumbaiDistrictChoreography
        showLabels={showLabels}
        activeMilestone={activeMilestone}
        tourSpeed={tourSpeed}
        onSelectLandmark={onSelectLandmark}
        onSelectQrStation={onSelectQrStation}
      />
    </group>
  );
};
