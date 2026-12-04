import { useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html, Text } from '@react-three/drei';
import { villageLocations, type LocationId, type VillageLocation } from '../../data/houses';
import { DESTINATIONS_3D } from '../../data/world3d';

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
  onSelect: () => void;
  children?: React.ReactNode;
}

function BuildingShell({
  location,
  position,
  rotY,
  isNearby,
  isActive,
  isVisited,
  windowGlow,
  lanternGlow,
  onSelect,
  children,
}: BuildingShellProps) {
  const [hovered, setHovered] = useState(false);
  const bannerGlow = Math.min(0.92, Math.max(0.12, lanternGlow * 0.62));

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
      {/* Interactive Entrance Porch Highlight Ring */}
      {(isNearby || isActive || hovered) && (
        <mesh position={[0, 0.08, 3.6]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.35, 1.75, 24]} />
          <meshBasicMaterial
            color={isActive ? '#E96B9A' : '#F4C542'}
            transparent
            opacity={0.9}
          />
        </mesh>
      )}

      {/* Stone Foundation & Porch */}
      <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
        <boxGeometry args={[5.4, 0.5, 4.6]} />
        <meshStandardMaterial color="#B5AC9D" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.14, 2.75]} castShadow receiveShadow>
        <boxGeometry args={[2.6, 0.28, 1.3]} />
        <meshStandardMaterial color="#D8D0C2" roughness={0.85} />
      </mesh>

      {/* Main Cottage Walls */}
      <mesh position={[0, 1.95, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.8, 3.0, 4.0]} />
        <meshStandardMaterial color={location.wallColor} roughness={0.82} />
      </mesh>

      {/* Timber Corner Pillars */}
      {[
        [-2.38, 1.98],
        [2.38, 1.98],
        [-2.38, -1.98],
        [2.38, -1.98],
      ].map(([cx, cz], i) => (
        <mesh key={i} position={[cx, 1.95, cz]} castShadow>
          <boxGeometry args={[0.26, 3.05, 0.26]} />
          <meshStandardMaterial color="#8B542F" roughness={0.85} />
        </mesh>
      ))}

      {/* Pitched 3D Roof */}
      <mesh position={[0, 4.45, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[3.9, 2.35, 4]} />
        <meshStandardMaterial color={location.roofColor} roughness={0.7} />
      </mesh>

      {/* Arched Wooden Door */}
      <mesh position={[0, 1.32, 2.02]} castShadow>
        <boxGeometry args={[1.15, 2.0, 0.14]} />
        <meshStandardMaterial color="#8B542F" roughness={0.82} />
      </mesh>
      <mesh position={[0.35, 1.3, 2.11]}>
        <sphereGeometry args={[0.08, 8, 8]} />
        <meshStandardMaterial color="#F4C542" metalness={0.3} roughness={0.3} />
      </mesh>

      {/* Glowing Cozy Windows + Flower Boxes */}
      {[-1.5, 1.5].map((wx, wi) => (
        <group key={wi} position={[wx, 2.05, 2.02]}>
          <mesh>
            <boxGeometry args={[0.92, 0.92, 0.12]} />
            <meshStandardMaterial color="#493323" />
          </mesh>
          <mesh position={[0, 0, 0.03]}>
            <boxGeometry args={[0.72, 0.72, 0.1]} />
            <meshStandardMaterial color="#F4C542" emissive="#F4C542" emissiveIntensity={windowGlow} />
          </mesh>
          {/* Flower box */}
          <mesh position={[0, -0.62, 0.16]} castShadow>
            <boxGeometry args={[0.95, 0.24, 0.3]} />
            <meshStandardMaterial color="#8B542F" />
          </mesh>
          <mesh position={[-0.22, -0.42, 0.18]}>
            <sphereGeometry args={[0.14, 6, 6]} />
            <meshStandardMaterial color="#E96B9A" />
          </mesh>
          <mesh position={[0.18, -0.42, 0.18]}>
            <sphereGeometry args={[0.14, 6, 6]} />
            <meshStandardMaterial color="#F4C542" />
          </mesh>
        </group>
      ))}

      {/* Readable Double-Sided 3D Wooden Signboard (backlit + lantern-lit for clear evening/night reading) */}
      <group
        position={[2.8, 0, 2.9]}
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
        {/* Top Banner Lantern Cap & Bulb */}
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
        {/* Front plaque & text */}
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
        {/* Back plaque & text so it stays readable from any angle */}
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

      {/* Visited Star Badge Floating Gently Over Roof */}
      {isVisited && (
        <mesh position={[0, 6.05, 0]} rotation={[0, 0.4, 0]}>
          <octahedronGeometry args={[0.38, 0]} />
          <meshStandardMaterial color="#F4C542" emissive="#F4C542" emissiveIntensity={0.4} />
        </mesh>
      )}

      {/* Subtle Hover / Nearby Prompt */}
      {(isNearby || hovered) && !isActive && (
        <Html position={[0, 6.2, 0]} center distanceFactor={16} style={{ pointerEvents: 'none' }}>
          <div className="animate-prompt-bounce whitespace-nowrap border-2 border-[#493323] bg-[#F4C542] px-2.5 py-1 font-pixel-label text-[8px] text-[#493323] shadow-[3px_3px_0_#493323]">
            CLICK TO OPEN {location.title.toUpperCase()}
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
  const [burstBoost, setBurstBoost] = useState(0);

  useFrame(({ clock }, delta) => {
    if (reducedMotion) return;
    const t = clock.getElapsedTime();
    if (burstBoost > 0) {
      setBurstBoost((b) => Math.max(0, b - delta * 1.4));
    }
    if (dropletsRef.current) {
      dropletsRef.current.children.forEach((child, idx) => {
        const phase = (t * (1.8 + burstBoost * 1.5) + idx * 0.25) % 1;
        const angle = (idx / 8) * Math.PI * 2;
        const radius = phase * (1.1 + burstBoost * 0.6);
        child.position.set(
          Math.cos(angle) * radius,
          2.7 + Math.sin(phase * Math.PI) * (1.1 + burstBoost * 0.9),
          Math.sin(angle) * radius
        );
      });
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
      {/* Stone Basin */}
      <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[2.1, 2.3, 0.9, 16]} />
        <meshStandardMaterial color="#D8D0C2" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.78, 0]}>
        <cylinderGeometry args={[1.85, 1.85, 0.28, 16]} />
        <meshStandardMaterial color="#55B9D5" roughness={0.18} metalness={0.1} />
      </mesh>
      {/* Center Pedestal & Upper Tier */}
      <mesh position={[0, 1.5, 0]} castShadow>
        <cylinderGeometry args={[0.45, 0.6, 1.5, 12]} />
        <meshStandardMaterial color="#B5AC9D" />
      </mesh>
      <mesh position={[0, 2.25, 0]} castShadow>
        <cylinderGeometry args={[1.05, 0.5, 0.4, 14]} />
        <meshStandardMaterial color="#D8D0C2" />
      </mesh>
      <mesh position={[0, 2.65, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.3, 0.55, 10]} />
        <meshStandardMaterial color="#9E9586" />
      </mesh>

      {/* Animated Water Droplets */}
      <group ref={dropletsRef}>
        {Array.from({ length: 8 }).map((_, i) => (
          <mesh key={i} position={[0, 2.9, 0]}>
            <sphereGeometry args={[0.13, 6, 6]} />
            <meshStandardMaterial color="#55B9D5" emissive="#55B9D5" emissiveIntensity={0.25} />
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
            <meshStandardMaterial color="#B5AC9D" />
          </mesh>
          <mesh position={[0, 1.6, 0]} castShadow receiveShadow>
            <boxGeometry args={[3.7, 2.4, 3.1]} />
            <meshStandardMaterial color="#FFF2D5" />
          </mesh>
          <mesh position={[0, 3.6, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[3.0, 1.85, 4]} />
            <meshStandardMaterial color="#55B9D5" />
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
