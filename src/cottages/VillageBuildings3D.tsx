import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html, Text } from '@react-three/drei';
import { villageLocations, type LocationId, type VillageLocation } from '../data/houses';
import { DESTINATIONS_3D } from '../data/world3d';
import { getWoodlandTextures } from '../scenes/woodlandTextures';

interface VillageBuildings3DProps {
  nearbyId: LocationId | null;
  activeId: LocationId | null;
  visitedIds: LocationId[];
  windowGlow?: number;
  lanternGlow?: number;
  reducedMotion: boolean;
  onSelectLocation: (loc: VillageLocation) => void;
  onFountainSplash: () => void;
}

interface BuildingShellProps {
  location: VillageLocation;
  position: [number, number, number];
  rotY: number;
  isNearby: boolean;
  isActive: boolean;
  isVisited: boolean;
  windowGlow: number;
  lanternGlow: number;
  reducedMotion: boolean;
  onSelect: () => void;
  children?: React.ReactNode;
}

function PottedCypress({ position }: { position: [number, number, number] }) {
  const textures = useMemo(() => getWoodlandTextures(), []);
  return (
    <group position={position}>
      <mesh position={[0, 0.16, 0]} castShadow>
        <cylinderGeometry args={[0.24, 0.19, 0.32, 10]} />
        <meshStandardMaterial color="#8A857C" roughness={0.85} />
      </mesh>
      {[0, Math.PI / 3, (2 * Math.PI) / 3].map((ang, i) => (
        <mesh key={i} position={[0, 0.62, 0]} rotation={[0, ang, 0]}>
          <planeGeometry args={[0.78, 0.72]} />
          <meshStandardMaterial
            map={textures.shrubCardMap}
            color="#AEE098"
            alphaTest={0.4}
            side={THREE.DoubleSide}
            roughness={0.85}
          />
        </mesh>
      ))}
    </group>
  );
}

function MullionWindow({
  position,
  size = [0.74, 0.84],
  windowGlow,
}: {
  position: [number, number, number];
  size?: [number, number];
  windowGlow: number;
}) {
  const [w, h] = size;
  return (
    <group position={position}>
      {/* Outer timber casing */}
      <mesh castShadow>
        <boxGeometry args={[w + 0.14, h + 0.14, 0.12]} />
        <meshStandardMaterial color="#7C4E2B" roughness={0.82} />
      </mesh>
      {/* Glowing pane glass */}
      <mesh position={[0, 0, 0.03]}>
        <boxGeometry args={[w, h, 0.08]} />
        <meshStandardMaterial
          color="#F7C95B"
          emissive="#FFB732"
          emissiveIntensity={Math.max(0.22, windowGlow)}
          roughness={0.25}
        />
      </mesh>
      {/* Window mullions (cross grid) */}
      <mesh position={[0, 0, 0.08]}>
        <boxGeometry args={[0.06, h, 0.04]} />
        <meshStandardMaterial color="#5D371B" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0, 0.08]}>
        <boxGeometry args={[w, 0.06, 0.04]} />
        <meshStandardMaterial color="#5D371B" roughness={0.85} />
      </mesh>
      {/* Sill */}
      <mesh position={[0, -h / 2 - 0.06, 0.08]} castShadow>
        <boxGeometry args={[w + 0.22, 0.09, 0.2]} />
        <meshStandardMaterial color="#8E5B34" roughness={0.82} />
      </mesh>
    </group>
  );
}

const PLINTH_BOULDERS: { pos: [number, number, number]; scale: [number, number, number]; color: string }[] = [
  { pos: [-2.4, 0.26, 2.25], scale: [0.68, 0.48, 0.56], color: '#9D978C' },
  { pos: [-1.45, 0.28, 2.3], scale: [0.64, 0.5, 0.54], color: '#878177' },
  { pos: [-0.55, 0.25, 2.32], scale: [0.58, 0.46, 0.52], color: '#B0A99D' },
  { pos: [2.15, 0.27, 2.25], scale: [0.66, 0.49, 0.56], color: '#9A9388' },
  { pos: [2.65, 0.28, 1.35], scale: [0.58, 0.5, 0.68], color: '#8C857A' },
  { pos: [2.65, 0.26, 0.2], scale: [0.56, 0.48, 0.72], color: '#ABA497' },
  { pos: [2.62, 0.28, -1.0], scale: [0.58, 0.5, 0.7], color: '#857E74' },
  { pos: [2.4, 0.26, -2.05], scale: [0.66, 0.48, 0.58], color: '#9F988C' },
  { pos: [-2.65, 0.28, 1.35], scale: [0.58, 0.5, 0.68], color: '#A59F93' },
  { pos: [-2.65, 0.26, 0.2], scale: [0.56, 0.48, 0.72], color: '#878177' },
  { pos: [-2.62, 0.28, -1.0], scale: [0.58, 0.5, 0.7], color: '#9C968B' },
  { pos: [-2.4, 0.26, -2.05], scale: [0.66, 0.48, 0.58], color: '#8D877C' },
  { pos: [0, 0.28, -2.15], scale: [1.6, 0.5, 0.58], color: '#989186' },
];

const GABLE_WALL_SHAPE = (() => {
  const s = new THREE.Shape();
  s.moveTo(-2.18, 0);
  s.lineTo(2.18, 0);
  s.lineTo(0, 1.82);
  s.closePath();
  return s;
})();

const GABLE_WALL_GEO = new THREE.ExtrudeGeometry(GABLE_WALL_SHAPE, {
  depth: 3.56,
  bevelEnabled: false,
});
GABLE_WALL_GEO.translate(0, 0, -1.78);

const THATCH_ROOF_TINTS: Record<LocationId, string> = {
  welcome: '#F5AC6C',
  skills: '#E89554',
  experience: '#D98042',
  projects: '#EF9F58',
  education: '#C97539',
  connect: '#E48D4A',
};

function BuildingShell({
  location,
  position,
  rotY,
  isNearby,
  isActive,
  isVisited,
  windowGlow,
  lanternGlow,
  reducedMotion,
  onSelect,
  children,
}: BuildingShellProps) {
  const [hovered, setHovered] = useState(false);
  const textures = useMemo(() => getWoodlandTextures(), []);
  const bannerGlow = Math.min(0.92, Math.max(0.14, lanternGlow * 0.65));
  const roofPitch = 0.62;
  const peakLanternRef = useRef<THREE.Group>(null);
  const starRef = useRef<THREE.Mesh>(null);

  // Sculpted shepherd's-hook curled timber finial arcing forward from the roof peak (like the forest cottages!)
  const peakCurlGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 5.14, 2.1),
      new THREE.Vector3(0, 5.65, 2.6),
      new THREE.Vector3(0, 5.95, 3.05),
      new THREE.Vector3(0, 5.78, 3.38),
      new THREE.Vector3(0, 5.42, 3.32),
    ]);
    return new THREE.TubeGeometry(curve, 18, 0.085, 8, false);
  }, []);

  useFrame(({ clock }) => {
    if (reducedMotion) return;
    const t = clock.getElapsedTime();
    if (peakLanternRef.current) {
      peakLanternRef.current.rotation.z = Math.sin(t * 1.7 + position[2]) * 0.075;
      peakLanternRef.current.rotation.x = Math.cos(t * 1.3 + position[0]) * 0.04;
    }
    if (starRef.current) {
      starRef.current.rotation.y = t * 1.5;
      starRef.current.position.y = 6.28 + Math.sin(t * 2.4) * 0.14;
    }
  });

  return (
    <group
      position={position}
      rotation={[0, rotY, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Selected / Nearby Cottage Subtle Golden Ground Highlight */}
      {(isNearby || isActive || hovered) && (
        <group position={[0, 0.08, 3.6]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[1.38, 1.82, 28]} />
            <meshBasicMaterial
              color={isActive ? '#F4A261' : '#F4C542'}
              transparent
              opacity={0.92}
            />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
            <circleGeometry args={[1.38, 24]} />
            <meshBasicMaterial color="#FFE79E" transparent opacity={0.18} />
          </mesh>
        </group>
      )}

      {/* Terraced Stone-Boulder Plinth & Grassy Top Base (matching Photo 1) */}
      <mesh position={[0, 0.26, 0]} castShadow receiveShadow>
        <boxGeometry args={[5.15, 0.52, 4.35]} />
        <meshStandardMaterial color="#8F887D" roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.53, 0]} receiveShadow>
        <boxGeometry args={[5.22, 0.08, 4.42]} />
        <meshStandardMaterial color="#4A9E47" roughness={0.88} />
      </mesh>
      {PLINTH_BOULDERS.map((b, bi) => (
        <mesh key={bi} position={b.pos} scale={b.scale} castShadow receiveShadow>
          <dodecahedronGeometry args={[0.72, 1]} />
          <meshStandardMaterial color={b.color} roughness={0.9} />
        </mesh>
      ))}

      {/* Stepped Flat Stone Stairs Leading Up to the Cottage Door */}
      {[0, 1, 2, 3].map((stepIdx) => (
        <mesh
          key={`step-${stepIdx}`}
          position={[0.82, 0.1 + stepIdx * 0.13, 3.12 - stepIdx * 0.34]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[1.35, 0.13, 0.42]} />
          <meshStandardMaterial color={stepIdx % 2 === 0 ? '#DDD6C8' : '#CFC7B8'} roughness={0.85} />
        </mesh>
      ))}

      {/* Main Warm Textured Plaster Cottage Walls */}
      <mesh position={[0, 1.88, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.4, 2.65, 3.6]} />
        <meshStandardMaterial
          map={textures.plasterWallMap}
          color={location.wallColor}
          roughness={0.86}
        />
      </mesh>

      {/* True Triangular Gable Attic Wall Block (flush inside pitched roof) */}
      <mesh geometry={GABLE_WALL_GEO} position={[0, 3.16, 0]} castShadow receiveShadow>
        <meshStandardMaterial
          map={textures.plasterWallMap}
          color={location.wallColor}
          roughness={0.86}
        />
      </mesh>

      {/* Dark Oak Aged Half-Timber Framing Posts & Crossbeams */}
      {[
        [-2.2, 1.9, 1.8],
        [2.2, 1.9, 1.8],
        [-2.2, 1.9, -1.8],
        [2.2, 1.9, -1.8],
        [-0.08, 1.9, 1.81],
      ].map(([tx, ty, tz], ti) => (
        <mesh key={`timber-post-${ti}`} position={[tx, ty, tz]} castShadow>
          <boxGeometry args={[0.21, 2.68, 0.21]} />
          <meshStandardMaterial map={textures.woodPlankMap} color="#8D5832" roughness={0.86} />
        </mesh>
      ))}
      <mesh position={[0, 3.16, 0]} castShadow>
        <boxGeometry args={[4.56, 0.22, 3.76]} />
        <meshStandardMaterial map={textures.woodPlankMap} color="#8D5832" roughness={0.86} />
      </mesh>

      {/* Warm Orange / Russet-Brown Thatched Straw Gable Roof + Mossy Eave Trim */}
      {[-1, 1].map((side) => (
        <group
          key={`roof-slope-${side}`}
          position={[side * 1.32, 4.22, 0]}
          rotation={[0, 0, -side * roofPitch]}
        >
          <mesh castShadow receiveShadow>
            <boxGeometry args={[3.28, 0.24, 4.64]} />
            <meshStandardMaterial
              map={textures.thatchRoofMap}
              color={THATCH_ROOF_TINTS[location.id]}
              roughness={0.86}
            />
          </mesh>
          {/* Destination accent trim edge along eaves */}
          <mesh position={[side * 1.56, -0.02, 0]} castShadow>
            <boxGeometry args={[0.18, 0.26, 4.66]} />
            <meshStandardMaterial color={location.roofColor} roughness={0.68} />
          </mesh>
          {/* Layered thatched straw tier overlaps */}
          {[-0.95, -0.35, 0.25, 0.85].map((sx, si) => (
            <mesh key={si} position={[side * sx, 0.13, 0]} castShadow>
              <boxGeometry args={[0.48, 0.06, 4.6]} />
              <meshStandardMaterial
                map={textures.thatchRoofMap}
                color={si % 2 === 0 ? THATCH_ROOF_TINTS[location.id] : '#C96D2E'}
                roughness={0.88}
              />
            </mesh>
          ))}
        </group>
      ))}

      {/* Heavy Ridge Beam + Iconic Curled Timber Shepherd's-Hook Peak & Hanging Glowing Lantern */}
      <mesh position={[0, 5.18, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.16, 4.75, 12]} />
        <meshStandardMaterial map={textures.woodPlankMap} color="#7D4927" roughness={0.82} />
      </mesh>
      <mesh geometry={peakCurlGeo} castShadow>
        <meshStandardMaterial map={textures.woodPlankMap} color="#6D3F20" roughness={0.82} />
      </mesh>
      <group ref={peakLanternRef} position={[0, 5.4, 3.3]}>
        <mesh position={[0, -0.14, 0]}>
          <cylinderGeometry args={[0.02, 0.02, 0.28, 6]} />
          <meshStandardMaterial color="#3A281E" />
        </mesh>
        <mesh position={[0, -0.32, 0]}>
          <coneGeometry args={[0.3, 0.2, 6]} />
          <meshStandardMaterial color="#493323" roughness={0.75} />
        </mesh>
        <mesh position={[0, -0.56, 0]}>
          <cylinderGeometry args={[0.2, 0.15, 0.38, 6]} />
          <meshStandardMaterial
            color="#FFEFA8"
            emissive="#FFA726"
            emissiveIntensity={Math.max(
              isNearby || isActive ? 1.85 : 0.78,
              lanternGlow * (isNearby || isActive ? 2.2 : 1.75)
            )}
          />
        </mesh>
        <mesh position={[0, -0.78, 0]}>
          <coneGeometry args={[0.15, 0.1, 6]} />
          <meshStandardMaterial color="#493323" />
        </mesh>
        <pointLight
          color="#FFC85C"
          intensity={Math.max(isNearby || isActive ? 2.4 : 1.25, lanternGlow * 3.2)}
          distance={13}
          decay={1.65}
          position={[0, -0.6, 0.15]}
        />
      </group>

      {/* Lush Climbing Woodland Ivy & Wildflowers on Cottage Corners */}
      {[
        [-2.25, 1.35, 1.88, '#2D8A3E', '#E96B9A'],
        [-2.22, 2.25, 1.72, '#3BA44A', '#F4C542'],
        [2.25, 1.45, 1.84, '#2D8A3E', '#9463C7'],
        [2.22, 2.4, 1.65, '#47B254', '#FFF2D5'],
      ].map(([vx, vy, vz, leafCol, bloomCol], vi) => (
        <group key={`vine-${vi}`} position={[vx as number, vy as number, vz as number]}>
          <mesh castShadow>
            <dodecahedronGeometry args={[0.34, 1]} />
            <meshStandardMaterial color={leafCol as string} roughness={0.86} />
          </mesh>
          <mesh position={[0, 0.16, 0.22]}>
            <sphereGeometry args={[0.11, 8, 8]} />
            <meshStandardMaterial color={bloomCol as string} roughness={0.65} />
          </mesh>
        </group>
      ))}

      {/* Cozy Side Dormer Window on Left Roof Slope (matching Photo 1) */}
      <group position={[-1.25, 4.18, 1.35]}>
        <mesh castShadow>
          <boxGeometry args={[0.92, 0.9, 1.05]} />
          <meshStandardMaterial color="#7B4C29" roughness={0.84} />
        </mesh>
        <mesh position={[0, 0.56, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[0.8, 0.52, 4]} />
          <meshStandardMaterial color={location.roofColor} roughness={0.74} />
        </mesh>
        <MullionWindow position={[0, 0, 0.54]} size={[0.56, 0.62]} windowGlow={windowGlow} />
      </group>

      {/* Stone Chimney Stack (Photo 1) */}
      <group position={[-1.35, 5.05, -0.75]}>
        <mesh castShadow>
          <boxGeometry args={[0.72, 1.35, 0.72]} />
          <meshStandardMaterial color="#9E978B" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.72, 0]} castShadow>
          <boxGeometry args={[0.86, 0.18, 0.86]} />
          <meshStandardMaterial color="#C8C1B4" roughness={0.86} />
        </mesh>
        <mesh position={[0, 0.92, 0]} castShadow>
          <boxGeometry args={[0.58, 0.32, 0.58]} />
          <meshStandardMaterial color="#EFECE4" roughness={0.85} />
        </mesh>
      </group>

      {/* Arched Storybook Oak Door with Mossy Porch Roof (Right side of facade) */}
      <group position={[0.9, 1.44, 1.84]}>
        <mesh castShadow>
          <boxGeometry args={[1.04, 1.78, 0.16]} />
          <meshStandardMaterial map={textures.woodPlankMap} color="#7A4826" roughness={0.84} />
        </mesh>
        {/* Curved Arched Door Crown */}
        <mesh position={[0, 0.84, 0.02]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.46, 0.46, 0.16, 16, 1, false, 0, Math.PI]} />
          <meshStandardMaterial map={textures.woodPlankMap} color="#965D34" roughness={0.8} />
        </mesh>
        <mesh position={[0, -0.02, 0.04]}>
          <boxGeometry args={[0.84, 1.62, 0.12]} />
          <meshStandardMaterial map={textures.woodPlankMap} color="#9C6036" roughness={0.8} />
        </mesh>
        {/* Brass door ring */}
        <mesh position={[0.26, -0.04, 0.13]}>
          <torusGeometry args={[0.06, 0.018, 6, 12]} />
          <meshStandardMaterial color="#E6BA4D" metalness={0.65} roughness={0.3} />
        </mesh>
        {/* Mossy Wooden Porch Canopy Over Door */}
        <mesh position={[0, 1.15, 0.34]} rotation={[0.35, 0, 0]} castShadow>
          <boxGeometry args={[1.44, 0.12, 0.88]} />
          <meshStandardMaterial map={textures.mossRoofMap} color="#CEEBC7" roughness={0.78} />
        </mesh>
      </group>

      {/* Cozy Glowing Ground Window + Round Cross-Mullioned Forest Attic Window */}
      <MullionWindow position={[-1.08, 1.56, 1.84]} size={[0.74, 0.84]} windowGlow={windowGlow} />
      <group position={[0, 3.82, 1.83]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.38, 0.075, 10, 22]} />
          <meshStandardMaterial map={textures.woodPlankMap} color="#7A4826" roughness={0.82} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.34, 0.34, 0.08, 18]} />
          <meshStandardMaterial
            color="#F9D56E"
            emissive="#FFB732"
            emissiveIntensity={Math.max(0.32, windowGlow * 1.1)}
            roughness={0.22}
          />
        </mesh>
        <mesh position={[0, 0, 0.055]}>
          <boxGeometry args={[0.055, 0.68, 0.04]} />
          <meshStandardMaterial color="#5D371B" />
        </mesh>
        <mesh position={[0, 0, 0.055]}>
          <boxGeometry args={[0.68, 0.055, 0.04]} />
          <meshStandardMaterial color="#5D371B" />
        </mesh>
      </group>

      {/* Left Front Rustic Wooden Porch Fence & Potted Cypress Shrubs (Photo 1) */}
      <group position={[-1.25, 0.92, 2.2]}>
        <mesh position={[0, 0.18, 0]} castShadow>
          <boxGeometry args={[1.55, 0.1, 0.08]} />
          <meshStandardMaterial color="#8B542F" roughness={0.85} />
        </mesh>
        <mesh position={[0, -0.08, 0]} castShadow>
          <boxGeometry args={[1.55, 0.1, 0.08]} />
          <meshStandardMaterial color="#8B542F" roughness={0.85} />
        </mesh>
        {[-0.68, 0, 0.68].map((fx, fi) => (
          <mesh key={fi} position={[fx, 0.04, 0]} castShadow>
            <boxGeometry args={[0.12, 0.58, 0.12]} />
            <meshStandardMaterial color="#6D3F20" roughness={0.85} />
          </mesh>
        ))}
      </group>
      <PottedCypress position={[-2.18, 0.56, 2.02]} />
      <PottedCypress position={[2.06, 0.56, 2.02]} />

      {/* Hanging Porch Lanterns with Warm Glow */}
      {[-1.95, 1.82].map((lx, li) => (
        <group key={`porch-lantern-${li}`} position={[lx, 2.38, 1.98]}>
          <mesh position={[0, 0.15, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 0.25, 6]} />
            <meshStandardMaterial color="#3A312C" />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.1, 0.07, 0.2, 6]} />
            <meshStandardMaterial
              color="#FFF0A8"
              emissive="#FFB838"
              emissiveIntensity={Math.max(0.28, lanternGlow * 1.45)}
            />
          </mesh>
        </group>
      ))}

      {/* Readable Double-Sided 3D Wooden Signboard (illuminated for evening/night clarity) */}
      <group
        position={[3.2, 0, 3.05]}
        rotation={[0, rotY < 0 ? 0.55 : -0.35, 0]}
      >
        <mesh position={[0, 0.9, 0]} castShadow>
          <cylinderGeometry args={[0.1, 0.12, 1.8, 8]} />
          <meshStandardMaterial color="#6D3F20" />
        </mesh>
        <mesh position={[0, 1.8, 0]} castShadow>
          <boxGeometry args={[2.75, 0.84, 0.18]} />
          <meshStandardMaterial color="#8B542F" />
        </mesh>
        <mesh position={[0, 2.42, 0]} castShadow>
          <coneGeometry args={[0.22, 0.14, 6]} />
          <meshStandardMaterial color="#493323" />
        </mesh>
        <mesh position={[0, 2.28, 0]}>
          <cylinderGeometry args={[0.12, 0.1, 0.22, 6]} />
          <meshStandardMaterial
            color="#FFF0A8"
            emissive="#FFB838"
            emissiveIntensity={Math.max(0.25, lanternGlow * 1.4)}
          />
        </mesh>
        {lanternGlow > 0.35 && (
          <pointLight
            color="#FFD479"
            intensity={lanternGlow * 1.6}
            distance={8.5}
            decay={1.8}
            position={[0, 2.2, 0.85]}
          />
        )}
        <mesh position={[0, 1.8, 0.08]}>
          <boxGeometry args={[2.52, 0.64, 0.06]} />
          <meshStandardMaterial
            color="#FFF7E2"
            emissive="#FFE19E"
            emissiveIntensity={bannerGlow}
          />
        </mesh>
        <Text
          position={[0, 1.82, 0.14]}
          fontSize={0.21}
          maxWidth={2.35}
          textAlign="center"
          color="#3A2214"
          anchorX="center"
          anchorY="middle"
        >
          {location.signboard}
        </Text>
        <mesh position={[0, 1.8, -0.08]}>
          <boxGeometry args={[2.52, 0.64, 0.06]} />
          <meshStandardMaterial
            color="#FFF7E2"
            emissive="#FFE19E"
            emissiveIntensity={bannerGlow}
          />
        </mesh>
        <Text
          position={[0, 1.82, -0.14]}
          rotation={[0, Math.PI, 0]}
          fontSize={0.21}
          maxWidth={2.35}
          textAlign="center"
          color="#3A2214"
          anchorX="center"
          anchorY="middle"
        >
          {location.signboard}
        </Text>
      </group>

      {/* Visited Star Badge Floating & Spinning Gently Over Roof */}
      {isVisited && (
        <mesh ref={starRef} position={[0, 6.28, 0]} rotation={[0, 0.4, 0]}>
          <octahedronGeometry args={[0.38, 0]} />
          <meshStandardMaterial color="#F4C542" emissive="#F4C542" emissiveIntensity={0.5} />
        </mesh>
      )}

      {/* Translucent Glass Hover / Nearby Prompt */}
      {(isNearby || hovered) && !isActive && (
        <Html position={[0, 6.45, 0]} center distanceFactor={16} style={{ pointerEvents: 'none' }}>
          <div className="animate-prompt-bounce whitespace-nowrap rounded-full border border-[#F5D38A]/75 bg-[#21160E]/75 px-3 py-1 text-[11px] font-medium tracking-wide text-[#FFF6E5] backdrop-blur-md shadow-lg">
            Click to explore {location.title}
          </div>
        </Html>
      )}

      {children}
    </group>
  );
}

/**
 * Interactive 3D Water Fountain in Education Corner — splashes animated droplets on click.
 */
function WaterFountain3D({
  position,
  reducedMotion,
  onSplash,
}: {
  position: [number, number, number];
  reducedMotion: boolean;
  onSplash: () => void;
}) {
  const dropletsRef = useRef<THREE.Group>(null);
  const veil1Ref = useRef<THREE.Mesh>(null);
  const veil2Ref = useRef<THREE.Mesh>(null);
  const veil3Ref = useRef<THREE.Mesh>(null);
  const ripple1Ref = useRef<THREE.Mesh>(null);
  const ripple2Ref = useRef<THREE.Mesh>(null);
  const [burstBoost, setBurstBoost] = useState(0);

  // Smooth classical turned limestone column + 3 scalloped bowls using LatheGeometry
  const carvedStoneGeo = useMemo(() => {
    const profile: THREE.Vector2[] = [
      // Plinth foot
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.86, 0.0),
      new THREE.Vector2(0.82, 0.18),
      new THREE.Vector2(0.62, 0.34),
      new THREE.Vector2(0.42, 0.56),
      new THREE.Vector2(0.36, 0.96),
      // Tier 1 large sculpted bowl
      new THREE.Vector2(0.55, 1.08),
      new THREE.Vector2(1.08, 1.24),
      new THREE.Vector2(1.38, 1.44),
      new THREE.Vector2(1.42, 1.5),
      new THREE.Vector2(1.32, 1.5),
      new THREE.Vector2(0.42, 1.36),
      // Mid fluted pedestal
      new THREE.Vector2(0.34, 1.52),
      new THREE.Vector2(0.28, 1.88),
      // Tier 2 mid sculpted bowl
      new THREE.Vector2(0.44, 1.98),
      new THREE.Vector2(0.76, 2.12),
      new THREE.Vector2(0.92, 2.24),
      new THREE.Vector2(0.95, 2.29),
      new THREE.Vector2(0.86, 2.29),
      new THREE.Vector2(0.28, 2.18),
      // Upper slender pedestal
      new THREE.Vector2(0.22, 2.34),
      new THREE.Vector2(0.19, 2.64),
      // Tier 3 crown bowl + finial stem
      new THREE.Vector2(0.32, 2.72),
      new THREE.Vector2(0.52, 2.86),
      new THREE.Vector2(0.55, 2.91),
      new THREE.Vector2(0.46, 2.91),
      new THREE.Vector2(0.16, 2.84),
      new THREE.Vector2(0.12, 3.12),
      new THREE.Vector2(0.18, 3.22),
      new THREE.Vector2(0.08, 3.36),
      new THREE.Vector2(0.0, 3.4),
    ];
    const geo = new THREE.LatheGeometry(profile, 32);
    geo.computeVertexNormals();
    return geo;
  }, []);

  const rimSeams = useMemo(() => {
    return Array.from({ length: 12 }).map((_, idx) => {
      const a = (idx / 12) * Math.PI * 2;
      return {
        x: Math.cos(a) * 2.58,
        z: Math.sin(a) * 2.58,
        rotY: -a,
      };
    });
  }, []);

  useFrame(({ clock }, delta) => {
    if (reducedMotion) return;
    const t = clock.getElapsedTime();
    if (burstBoost > 0) {
      setBurstBoost((b) => Math.max(0, b - delta * 1.4));
    }

    if (dropletsRef.current) {
      dropletsRef.current.children.forEach((child, idx) => {
        const phase = (t * (1.75 + burstBoost * 1.4) + idx * 0.19) % 1;
        const angle = (idx / 16) * Math.PI * 2;
        const radius = 0.08 + phase * (0.58 + burstBoost * 0.45);
        const yArc =
          3.42 +
          Math.sin(phase * Math.PI) * (0.65 + burstBoost * 0.75) -
          phase * 0.56;
        child.position.set(Math.cos(angle) * radius, yArc, Math.sin(angle) * radius);
        const s = 0.8 + Math.sin(phase * Math.PI) * 0.45;
        child.scale.setScalar(s);
      });
    }

    const veilPulse = 1 + Math.sin(t * 9) * 0.018;
    if (veil1Ref.current) veil1Ref.current.scale.set(veilPulse, 1, veilPulse);
    if (veil2Ref.current) veil2Ref.current.scale.set(2 - veilPulse, 1, 2 - veilPulse);
    if (veil3Ref.current) veil3Ref.current.scale.set(veilPulse, 1, veilPulse);

    if (ripple1Ref.current) {
      const p1 = (t * 0.65) % 1;
      ripple1Ref.current.scale.setScalar(0.85 + p1 * 0.62);
      const mat1 = ripple1Ref.current.material as THREE.MeshBasicMaterial;
      mat1.opacity = 0.5 * (1 - p1);
    }
    if (ripple2Ref.current) {
      const p2 = (t * 0.65 + 0.5) % 1;
      ripple2Ref.current.scale.setScalar(0.85 + p2 * 0.62);
      const mat2 = ripple2Ref.current.material as THREE.MeshBasicMaterial;
      mat2.opacity = 0.5 * (1 - p2);
    }
  });

  return (
    <group
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        setBurstBoost(1);
        onSplash();
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Smooth Stone Flagstone Courtyard Ring */}
      <mesh position={[0, 0.04, 0]} receiveShadow>
        <cylinderGeometry args={[3.18, 3.28, 0.08, 36]} />
        <meshStandardMaterial color="#B9B0A2" roughness={0.92} />
      </mesh>

      {/* Smooth Travertine Outer Pool Wall + Continuous Bullnose Coping */}
      <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[2.68, 2.75, 0.48, 36, 1, true]} />
        <meshStandardMaterial color="#EDE4D5" roughness={0.78} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.52, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <torusGeometry args={[2.58, 0.13, 14, 36]} />
        <meshStandardMaterial color="#F5EFE3" roughness={0.7} />
      </mesh>
      {/* Flush subtle masonry seam grooves on coping */}
      {rimSeams.map((seg, idx) => (
        <mesh
          key={`seam-${idx}`}
          position={[seg.x, 0.525, seg.z]}
          rotation={[0, seg.rotY, 0]}
        >
          <boxGeometry args={[0.265, 0.26, 0.014]} />
          <meshStandardMaterial color="#CBC0AE" roughness={0.85} />
        </mesh>
      ))}

      {/* Submerged Deep Water Pool Floor (gives realistic visual depth) */}
      <mesh position={[0, 0.18, 0]} receiveShadow>
        <cylinderGeometry args={[2.56, 2.56, 0.12, 32]} />
        <meshStandardMaterial color="#0F4D5E" roughness={0.88} />
      </mesh>

      {/* Clear Glossy Physical Water Surface */}
      <mesh position={[0, 0.42, 0]} receiveShadow>
        <cylinderGeometry args={[2.48, 2.48, 0.04, 36]} />
        <meshPhysicalMaterial
          color="#1D98BA"
          emissive="#093848"
          emissiveIntensity={0.14}
          roughness={0.04}
          metalness={0.18}
          clearcoat={1}
          clearcoatRoughness={0.05}
          reflectivity={0.95}
          transparent
          opacity={0.8}
        />
      </mesh>

      {/* Subtle Aerated Foam Ring & Expanding Water Ripples */}
      <mesh position={[0, 0.445, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.28, 1.46, 32]} />
        <meshBasicMaterial color="#ECFCFF" transparent opacity={0.36} />
      </mesh>
      <mesh ref={ripple1Ref} position={[0, 0.446, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.38, 1.44, 32]} />
        <meshBasicMaterial color="#D6F9FF" transparent opacity={0.4} />
      </mesh>
      <mesh ref={ripple2Ref} position={[0, 0.446, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.38, 1.44, 32]} />
        <meshBasicMaterial color="#D6F9FF" transparent opacity={0.4} />
      </mesh>

      {/* Cohesive Lathe-Turned Limestone Column + 3 Scalloped Basins */}
      <mesh geometry={carvedStoneGeo} castShadow receiveShadow>
        <meshStandardMaterial color="#EFE7DA" roughness={0.74} />
      </mesh>

      {/* Glossy Water Pools Inside Each Upper Bowl */}
      {[
        { y: 1.45, r: 1.24 },
        { y: 2.24, r: 0.8 },
        { y: 2.86, r: 0.42 },
      ].map((bowl, bi) => (
        <mesh key={`bowl-water-${bi}`} position={[0, bowl.y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[bowl.r, 24]} />
          <meshPhysicalMaterial
            color="#26AED0"
            roughness={0.04}
            metalness={0.18}
            clearcoat={1}
            clearcoatRoughness={0.05}
            transparent
            opacity={0.85}
          />
        </mesh>
      ))}

      {/* Translucent Flowing Water Veil Curtains Cascading Smoothly Tier-to-Tier */}
      <mesh ref={veil3Ref} position={[0, 2.55, 0]}>
        <cylinderGeometry args={[0.52, 0.68, 0.64, 24, 1, true]} />
        <meshPhysicalMaterial
          color="#C9F7FF"
          roughness={0.06}
          metalness={0.12}
          clearcoat={1}
          transparent
          opacity={0.42}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh ref={veil2Ref} position={[0, 1.85, 0]}>
        <cylinderGeometry args={[0.91, 1.12, 0.82, 26, 1, true]} />
        <meshPhysicalMaterial
          color="#BDF4FF"
          roughness={0.06}
          metalness={0.12}
          clearcoat={1}
          transparent
          opacity={0.44}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh ref={veil1Ref} position={[0, 0.94, 0]}>
        <cylinderGeometry args={[1.38, 1.46, 1.06, 28, 1, true]} />
        <meshPhysicalMaterial
          color="#B4F0FC"
          roughness={0.06}
          metalness={0.12}
          clearcoat={1}
          transparent
          opacity={0.46}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Delicate Top Finial Spray Plume Droplets */}
      <group ref={dropletsRef}>
        {Array.from({ length: 16 }).map((_, i) => (
          <mesh key={i} position={[0, 3.4, 0]}>
            <sphereGeometry args={[0.052, 7, 7]} />
            <meshPhysicalMaterial
              color="#DCF9FF"
              emissive="#7CE5F7"
              emissiveIntensity={0.22}
              roughness={0.05}
              transparent
              opacity={0.85}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}

export function VillageBuildings3D({
  nearbyId,
  activeId,
  visitedIds,
  windowGlow = 0.45,
  lanternGlow = 0.2,
  reducedMotion,
  onSelectLocation,
  onFountainSplash,
}: VillageBuildings3DProps) {
  const byId = Object.fromEntries(villageLocations.map((l) => [l.id, l])) as Record<
    LocationId,
    VillageLocation
  >;
  const textures = useMemo(() => getWoodlandTextures(), []);

  return (
    <group>
      {/* 1. WELCOME COTTAGE */}
      <BuildingShell
        location={byId.welcome}
        position={DESTINATIONS_3D.welcome.buildingPos}
        rotY={DESTINATIONS_3D.welcome.buildingRotY}
        isNearby={nearbyId === 'welcome'}
        isActive={activeId === 'welcome'}
        isVisited={visitedIds.includes('welcome')}
        windowGlow={windowGlow}
        lanternGlow={lanternGlow}
        reducedMotion={reducedMotion}
        onSelect={() => onSelectLocation(byId.welcome)}
      >
        {/* Cozy Brick Chimney & Smoke */}
        <mesh position={[1.4, 4.4, -0.8]} castShadow>
          <boxGeometry args={[0.68, 1.7, 0.68]} />
          <meshStandardMaterial color="#8B542F" />
        </mesh>
        <mesh position={[1.4, 5.5, -0.8]}>
          <sphereGeometry args={[0.25, 8, 8]} />
          <meshStandardMaterial color="#FFFDF8" transparent opacity={0.7} />
        </mesh>
        {/* Cute Side Picket Fence */}
        {[-3.2, -2.5, -1.8].map((fx, i) => (
          <mesh key={i} position={[fx, 0.45, 2.8]} castShadow>
            <boxGeometry args={[0.22, 0.9, 0.12]} />
            <meshStandardMaterial color="#FFF2D5" />
          </mesh>
        ))}
      </BuildingShell>

      {/* 2. SKILLS GARDEN (Botanical Conservatory + 7 Colourful Skill Planters) */}
      <BuildingShell
        location={byId.skills}
        position={DESTINATIONS_3D.skills.buildingPos}
        rotY={DESTINATIONS_3D.skills.buildingRotY}
        isNearby={nearbyId === 'skills'}
        isActive={activeId === 'skills'}
        isVisited={visitedIds.includes('skills')}
        windowGlow={windowGlow}
        lanternGlow={lanternGlow}
        reducedMotion={reducedMotion}
        onSelect={() => onSelectLocation(byId.skills)}
      >
        {/* Translucent Sky-Blue Greenhouse Skylight */}
        <mesh position={[0, 5.2, 0]}>
          <sphereGeometry args={[0.85, 12, 12]} />
          <meshStandardMaterial color="#55B9D5" transparent opacity={0.75} roughness={0.15} />
        </mesh>
        {/* 7 Collectible Colourful Skill Plants in Front Garden */}
        {[
          { x: -3.2, z: 3.1, color: '#F4C542' },
          { x: -2.2, z: 3.7, color: '#E96B9A' },
          { x: -1.3, z: 4.1, color: '#55B9D5' },
          { x: 1.4, z: 4.0, color: '#9463C7' },
          { x: 2.3, z: 3.5, color: '#F47745' },
          { x: 3.2, z: 2.8, color: '#36A852' },
          { x: -3.3, z: 1.9, color: '#FFF2D5' },
        ].map((pl, pi) => (
          <group key={pi} position={[pl.x, 0, pl.z]}>
            <mesh position={[0, 0.25, 0]} castShadow>
              <cylinderGeometry args={[0.28, 0.2, 0.5, 8]} />
              <meshStandardMaterial color="#8B542F" />
            </mesh>
            <mesh position={[0, 0.65, 0]} castShadow>
              <dodecahedronGeometry args={[0.32, 0]} />
              <meshStandardMaterial color={pl.color} />
            </mesh>
          </group>
        ))}
      </BuildingShell>

      {/* 3. EXPERIENCE WORKSHOP (Industrial Analytics Workshop + Computer & Barrels) */}
      <BuildingShell
        location={byId.experience}
        position={DESTINATIONS_3D.experience.buildingPos}
        rotY={DESTINATIONS_3D.experience.buildingRotY}
        isNearby={nearbyId === 'experience'}
        isActive={activeId === 'experience'}
        isVisited={visitedIds.includes('experience')}
        windowGlow={windowGlow}
        lanternGlow={lanternGlow}
        reducedMotion={reducedMotion}
        onSelect={() => onSelectLocation(byId.experience)}
      >
        {/* Golden Analytics Emblem */}
        <mesh position={[0, 4.9, 1.3]}>
          <boxGeometry args={[1.0, 0.75, 0.2]} />
          <meshStandardMaterial color="#F4C542" />
        </mesh>
        {/* Wooden Workshop Barrels */}
        {[-3.0, -3.6].map((bx, i) => (
          <mesh key={i} position={[bx, 0.45, 1.8 + i * 0.7]} castShadow>
            <cylinderGeometry args={[0.36, 0.36, 0.9, 10]} />
            <meshStandardMaterial color="#8B542F" />
          </mesh>
        ))}
        {/* 3D Computer Dashboard Workbench outside */}
        <group position={[-2.4, 0, 3.3]} rotation={[0, 0.35, 0]}>
          <mesh position={[0, 0.55, 0]} castShadow>
            <boxGeometry args={[1.3, 0.14, 0.75]} />
            <meshStandardMaterial color="#8B542F" />
          </mesh>
          <mesh position={[-0.45, 0.28, 0]} castShadow>
            <boxGeometry args={[0.14, 0.55, 0.6]} />
            <meshStandardMaterial color="#6D3F20" />
          </mesh>
          <mesh position={[0.45, 0.28, 0]} castShadow>
            <boxGeometry args={[0.14, 0.55, 0.6]} />
            <meshStandardMaterial color="#6D3F20" />
          </mesh>
          {/* Monitor with BI bars */}
          <mesh position={[0, 1.05, -0.1]} castShadow>
            <boxGeometry args={[0.95, 0.66, 0.12]} />
            <meshStandardMaterial color="#493323" />
          </mesh>
          <mesh position={[0, 1.05, -0.03]}>
            <boxGeometry args={[0.8, 0.5, 0.04]} />
            <meshStandardMaterial color="#55B9D5" emissive="#55B9D5" emissiveIntensity={0.35} />
          </mesh>
        </group>
      </BuildingShell>

      {/* 4. PROJECT VILLAGE (Two Distinctive Project Buildings!) */}
      <group>
        <BuildingShell
          location={byId.projects}
          position={DESTINATIONS_3D.projects.buildingPos}
          rotY={DESTINATIONS_3D.projects.buildingRotY}
          isNearby={nearbyId === 'projects'}
          isActive={activeId === 'projects'}
          isVisited={visitedIds.includes('projects')}
          windowGlow={windowGlow}
          lanternGlow={lanternGlow}
          reducedMotion={reducedMotion}
          onSelect={() => onSelectLocation(byId.projects)}
        >
          {/* Rooftop Flag Pennants */}
          <mesh position={[0, 5.85, 0]}>
            <cylinderGeometry args={[0.05, 0.05, 1.0, 6]} />
            <meshStandardMaterial color="#493323" />
          </mesh>
          <mesh position={[0.35, 6.1, 0]}>
            <boxGeometry args={[0.65, 0.35, 0.06]} />
            <meshStandardMaterial color="#E96B9A" />
          </mesh>
        </BuildingShell>

        {/* Second Project Building: Gatherly & Tech Pavilion */}
        <group
          position={[14.2, 0, -45.2]}
          rotation={[0, -Math.PI * 0.36, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectLocation(byId.projects);
          }}
          onPointerOver={() => {
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            document.body.style.cursor = 'auto';
          }}
        >
          <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
            <boxGeometry args={[4.2, 0.4, 3.6]} />
            <meshStandardMaterial color="#8F887D" roughness={0.9} />
          </mesh>
          <mesh position={[0, 1.6, 0]} castShadow receiveShadow>
            <boxGeometry args={[3.7, 2.4, 3.1]} />
            <meshStandardMaterial map={textures.plasterWallMap} color="#FFF2D5" roughness={0.86} />
          </mesh>
          <mesh position={[0, 3.6, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[3.0, 1.85, 4]} />
            <meshStandardMaterial map={textures.thatchRoofMap} color="#EFA15C" roughness={0.86} />
          </mesh>
          <mesh position={[0, 4.72, 0]}>
            <cylinderGeometry args={[0.14, 0.12, 0.3, 6]} />
            <meshStandardMaterial color="#FFEFA8" emissive="#FFA726" emissiveIntensity={Math.max(0.6, lanternGlow * 1.4)} />
          </mesh>
          {/* Tech Screen Sign */}
          <mesh position={[0, 1.8, 1.6]}>
            <boxGeometry args={[1.6, 0.95, 0.14]} />
            <meshStandardMaterial color="#493323" />
          </mesh>
          <mesh position={[0, 1.8, 1.68]}>
            <boxGeometry args={[1.38, 0.72, 0.06]} />
            <meshStandardMaterial color="#55B9D5" emissive="#55B9D5" emissiveIntensity={0.45} />
          </mesh>
          <Text
            position={[0, 0.9, 1.66]}
            fontSize={0.2}
            color="#3A2214"
            outlineWidth={0.024}
            outlineColor="#FFF7E2"
            anchorX="center"
            anchorY="middle"
          >
            TECH PAVILION
          </Text>
        </group>
      </group>

      {/* 5. EDUCATION LIBRARY + Interactive 3D Water Fountain */}
      <group>
        <BuildingShell
          location={byId.education}
          position={DESTINATIONS_3D.education.buildingPos}
          rotY={DESTINATIONS_3D.education.buildingRotY}
          isNearby={nearbyId === 'education'}
          isActive={activeId === 'education'}
          isVisited={visitedIds.includes('education')}
          windowGlow={windowGlow}
          lanternGlow={lanternGlow}
          reducedMotion={reducedMotion}
          onSelect={() => onSelectLocation(byId.education)}
        >
          {/* Library Clock Dormer */}
          <mesh position={[0, 4.3, 1.5]} castShadow>
            <cylinderGeometry args={[0.55, 0.55, 0.3, 14]} />
            <meshStandardMaterial color="#F4C542" />
          </mesh>
          {/* Giant Stacked Books Monument + Graduation Cap */}
          <group position={[-2.9, 0, 2.9]}>
            <mesh position={[0, 0.25, 0]} castShadow>
              <boxGeometry args={[1.3, 0.4, 0.95]} />
              <meshStandardMaterial color="#9463C7" />
            </mesh>
            <mesh position={[0.05, 0.62, 0]} rotation={[0, 0.2, 0]} castShadow>
              <boxGeometry args={[1.15, 0.35, 0.85]} />
              <meshStandardMaterial color="#F47745" />
            </mesh>
            <mesh position={[0, 0.95, 0]} rotation={[0, -0.15, 0]} castShadow>
              <boxGeometry args={[1.0, 0.32, 0.75]} />
              <meshStandardMaterial color="#55B9D5" />
            </mesh>
            {/* Graduation Mortarboard */}
            <mesh position={[0, 1.28, 0]} rotation={[0, 0.4, 0]} castShadow>
              <boxGeometry args={[0.95, 0.1, 0.95]} />
              <meshStandardMaterial color="#493323" />
            </mesh>
            <mesh position={[0.42, 1.15, 0.35]}>
              <cylinderGeometry args={[0.04, 0.05, 0.3, 6]} />
              <meshStandardMaterial color="#F4C542" />
            </mesh>
          </group>
        </BuildingShell>

        {/* Interactive Courtyard Fountain */}
        <WaterFountain3D
          position={[0.8, 0, -58.5]}
          reducedMotion={reducedMotion}
          onSplash={onFountainSplash}
        />
      </group>

      {/* 6. CONNECT STATION (Post Office Cottage + Mailbox & Letters) */}
      <BuildingShell
        location={byId.connect}
        position={DESTINATIONS_3D.connect.buildingPos}
        rotY={DESTINATIONS_3D.connect.buildingRotY}
        isNearby={nearbyId === 'connect'}
        isActive={activeId === 'connect'}
        isVisited={visitedIds.includes('connect')}
        windowGlow={windowGlow}
        lanternGlow={lanternGlow}
        reducedMotion={reducedMotion}
        onSelect={() => onSelectLocation(byId.connect)}
      >
        {/* Postal Bell Spire */}
        <mesh position={[0, 5.75, 0]} castShadow>
          <cylinderGeometry args={[0.35, 0.45, 0.7, 8]} />
          <meshStandardMaterial color="#F4C542" />
        </mesh>
        {/* Bright Post Office Mailbox & Letters */}
        <group position={[-2.9, 0, 2.7]}>
          <mesh position={[0, 0.65, 0]} castShadow>
            <cylinderGeometry args={[0.1, 0.12, 1.3, 8]} />
            <meshStandardMaterial color="#493323" />
          </mesh>
          <mesh position={[0, 1.4, 0]} castShadow>
            <boxGeometry args={[0.62, 0.5, 0.8]} />
            <meshStandardMaterial color="#F47745" />
          </mesh>
          <mesh position={[0.8, 0.16, 0.1]} castShadow>
            <boxGeometry args={[0.55, 0.28, 0.4]} />
            <meshStandardMaterial color="#FFF2D5" />
          </mesh>
        </group>
      </BuildingShell>
    </group>
  );
}
