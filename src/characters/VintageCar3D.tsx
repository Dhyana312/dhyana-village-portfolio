import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getWoodlandTextures } from '../scenes/woodlandTextures';

interface VintageCar3DProps {
  wheelSpinSpeed: number;
  steerAngle?: number;
  headlightsOn?: boolean;
  onClick?: () => void;
}

const CAR_BURGUNDY = '#9E241E';
const CAR_BURGUNDY_DARK = '#761814';
const BRASS = '#DFB15B';
const CHROME = '#E4E7EC';
const LEATHER_CREAM = '#EAD8B8';
const LEATHER_TRIM = '#7A4826';

function SpokedWheel({
  position,
  side,
  spinRef,
  steerAngle = 0,
}: {
  position: [number, number, number];
  side: 1 | -1;
  spinRef: React.RefObject<THREE.Group | null>;
  steerAngle?: number;
}) {
  // Lathe automotive rubber tyre with flat tread band, chamfered shoulders, and recessed sidewalls
  const tyreGeo = useMemo(() => {
    const profile: THREE.Vector2[] = [
      new THREE.Vector2(0.22, -0.105),
      new THREE.Vector2(0.245, -0.115),
      new THREE.Vector2(0.355, -0.112),
      new THREE.Vector2(0.382, -0.095),
      new THREE.Vector2(0.388, -0.07),
      new THREE.Vector2(0.388, 0.07),
      new THREE.Vector2(0.382, 0.095),
      new THREE.Vector2(0.355, 0.112),
      new THREE.Vector2(0.245, 0.115),
      new THREE.Vector2(0.22, 0.105),
      new THREE.Vector2(0.22, -0.105),
    ];
    const geo = new THREE.LatheGeometry(profile, 36);
    geo.rotateZ(Math.PI / 2);
    geo.computeVertexNormals();
    return geo;
  }, []);

  const lugPositions = useMemo(() => {
    return Array.from({ length: 5 }).map((_, i) => {
      const a = (i / 5) * Math.PI * 2;
      return [side * 0.092, Math.cos(a) * 0.095, Math.sin(a) * 0.095] as [number, number, number];
    });
  }, [side]);

  const treadLugs = useMemo(() => {
    return Array.from({ length: 16 }).map((_, i) => {
      const a = (i / 16) * Math.PI * 2;
      return { y: Math.cos(a) * 0.386, z: Math.sin(a) * 0.386, rotX: -a };
    });
  }, []);

  return (
    <group position={position} rotation={[0, steerAngle, 0]}>
      <group ref={spinRef}>
        {/* Proper Rounded-Shoulder Wide Black Rubber Tyre */}
        <mesh geometry={tyreGeo} castShadow receiveShadow>
          <meshStandardMaterial color="#17181B" roughness={0.78} metalness={0.05} />
        </mesh>

        {/* Subtle Circumferential Tread Ribs for Visible Rotation */}
        {treadLugs.map((tl, ti) => (
          <mesh key={`tread-${ti}`} position={[0, tl.y, tl.z]} rotation={[tl.rotX, 0, 0]}>
            <boxGeometry args={[0.17, 0.012, 0.032]} />
            <meshStandardMaterial color="#0F1012" roughness={0.85} />
          </mesh>
        ))}

        {/* Deep Alloy / Gunmetal Inner Rim Barrel */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.222, 0.222, 0.165, 28]} />
          <meshStandardMaterial color="#252930" metalness={0.62} roughness={0.38} />
        </mesh>

        {/* Machined Chrome Outer & Inner Rim Lip Rings */}
        {[side * 0.088, -side * 0.082].map((rx, ri) => (
          <mesh key={`lip-${ri}`} position={[rx, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.222, 0.015, 8, 28]} />
            <meshStandardMaterial color={CHROME} metalness={0.88} roughness={0.2} />
          </mesh>
        ))}

        {/* 8 Crisp Metallic Rim Spokes */}
        {[0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4].map((ang, i) => (
          <mesh key={`spoke-${i}`} position={[side * 0.068, 0, 0]} rotation={[ang, 0, 0]}>
            <boxGeometry args={[0.028, 0.42, 0.034]} />
            <meshStandardMaterial color={CHROME} metalness={0.86} roughness={0.22} />
          </mesh>
        ))}

        {/* Center Chrome/Brass Knock-Off Hubcap & 5 Lug Bolts */}
        <mesh position={[side * 0.08, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.072, 0.078, 0.05, 16]} />
          <meshStandardMaterial color={BRASS} metalness={0.85} roughness={0.22} />
        </mesh>
        {lugPositions.map((lp, li) => (
          <mesh key={`lug-${li}`} position={lp} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.012, 0.012, 0.022, 8]} />
            <meshStandardMaterial color={CHROME} metalness={0.9} roughness={0.2} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/**
 * 3D Red Open-Top Vintage Roadster modeled after the user's reference car:
 * sculpted red fenders, chrome bumpers, tilted windshield, wire-spoked wheels,
 * glowing round headlights, cockpit seat, and steering wheel.
 */
export function VintageCar3D({
  wheelSpinSpeed,
  steerAngle = 0,
  headlightsOn = false,
  onClick,
}: VintageCar3DProps) {
  const textures = useMemo(() => getWoodlandTextures(), []);
  const flWheelRef = useRef<THREE.Group>(null);
  const frWheelRef = useRef<THREE.Group>(null);
  const rlWheelRef = useRef<THREE.Group>(null);
  const rrWheelRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    const spin = wheelSpinSpeed * Math.min(delta, 0.08);
    if (Math.abs(spin) > 0.0001) {
      if (flWheelRef.current) flWheelRef.current.rotation.x += spin;
      if (frWheelRef.current) frWheelRef.current.rotation.x += spin;
      if (rlWheelRef.current) rlWheelRef.current.rotation.x += spin;
      if (rrWheelRef.current) rrWheelRef.current.rotation.x += spin;
    }
  });

  return (
    <group
      scale={1.24}
      onClick={(e) => {
        if (onClick) {
          e.stopPropagation();
          onClick();
        }
      }}
      onPointerOver={(e) => {
        if (onClick) {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
        }
      }}
      onPointerOut={() => {
        if (onClick) document.body.style.cursor = 'auto';
      }}
    >
      {/* Underbody Shadow Disc hovering slightly off pavement */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
        <circleGeometry args={[1.65, 24]} />
        <meshBasicMaterial color="#183A20" transparent opacity={0.34} />
      </mesh>

      {/* Main Chassis Frame & Mahogany Side Running Boards */}
      <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.38, 0.36, 2.95]} />
        <meshStandardMaterial color={CAR_BURGUNDY} roughness={0.28} metalness={0.18} />
      </mesh>
      {[-0.78, 0.78].map((rx, ri) => (
        <mesh key={`step-${ri}`} position={[rx, 0.25, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.18, 0.06, 1.38]} />
          <meshStandardMaterial map={textures.woodPlankMap} color="#7A4826" roughness={0.8} />
        </mesh>
      ))}

      {/* Lower Rocker Trim & Underbody */}
      <mesh position={[0, 0.28, 0]} castShadow>
        <boxGeometry args={[1.3, 0.16, 2.75]} />
        <meshStandardMaterial color={CAR_BURGUNDY_DARK} roughness={0.45} />
      </mesh>

      {/* Curved Sloped Front Hood (+Z is front) */}
      <mesh position={[0, 0.65, 0.92]} rotation={[0.14, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.18, 0.34, 1.05]} />
        <meshStandardMaterial color={CAR_BURGUNDY} roughness={0.26} metalness={0.2} />
      </mesh>
      <mesh position={[0, 0.56, 1.42]} rotation={[0.45, 0, 0]} castShadow>
        <boxGeometry args={[1.12, 0.3, 0.35]} />
        <meshStandardMaterial color={CAR_BURGUNDY} roughness={0.28} metalness={0.2} />
      </mesh>

      {/* Rounded Rear Trunk Deck + Vintage Leather Suitcase (-Z is rear) */}
      <mesh position={[0, 0.64, -1.04]} rotation={[-0.12, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.24, 0.34, 0.85]} />
        <meshStandardMaterial color={CAR_BURGUNDY} roughness={0.26} metalness={0.2} />
      </mesh>
      <mesh position={[0, 0.88, -1.16]} rotation={[-0.12, 0, 0]} castShadow>
        <boxGeometry args={[0.74, 0.24, 0.42]} />
        <meshStandardMaterial color="#7C4725" roughness={0.72} />
      </mesh>
      {[-0.22, 0.22].map((sx, si) => (
        <mesh key={`strap-${si}`} position={[sx, 0.89, -1.16]} rotation={[-0.12, 0, 0]}>
          <boxGeometry args={[0.05, 0.26, 0.44]} />
          <meshStandardMaterial color={BRASS} metalness={0.6} roughness={0.35} />
        </mesh>
      ))}
      <mesh position={[0, 0.5, -1.42]} rotation={[-0.35, 0, 0]} castShadow>
        <boxGeometry args={[1.18, 0.32, 0.34]} />
        <meshStandardMaterial color={CAR_BURGUNDY_DARK} roughness={0.35} />
      </mesh>

      {/* Side Doors with Mahogany Trim & Side-View Mirrors */}
      {[-0.64, 0.64].map((sx, idx) => (
        <group key={idx} position={[sx, 0.64, -0.04]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.14, 0.32, 1.25]} />
            <meshStandardMaterial color={CAR_BURGUNDY} roughness={0.26} metalness={0.18} />
          </mesh>
          {/* Mahogany wooden top door cap */}
          <mesh position={[0, 0.16, 0]}>
            <boxGeometry args={[0.15, 0.055, 1.24]} />
            <meshStandardMaterial map={textures.woodPlankMap} color="#7A4826" roughness={0.72} />
          </mesh>
          {/* Brass beltline molding */}
          <mesh position={[sx > 0 ? 0.08 : -0.08, 0.05, 0]}>
            <boxGeometry args={[0.03, 0.045, 1.18]} />
            <meshStandardMaterial color={BRASS} metalness={0.82} roughness={0.22} />
          </mesh>
          {/* Sculpted Side Mirror */}
          <group position={[sx > 0 ? 0.14 : -0.14, 0.28, 0.42]}>
            <mesh position={[sx > 0 ? -0.04 : 0.04, -0.04, 0]} rotation={[0, 0, sx > 0 ? -0.5 : 0.5]}>
              <cylinderGeometry args={[0.018, 0.022, 0.1, 8]} />
              <meshStandardMaterial color={BRASS} metalness={0.85} roughness={0.2} />
            </mesh>
            <mesh scale={[1.1, 0.72, 0.65]} castShadow>
              <sphereGeometry args={[0.095, 12, 10]} />
              <meshStandardMaterial color={CAR_BURGUNDY} roughness={0.24} metalness={0.2} />
            </mesh>
            <mesh position={[0, 0, -0.052]} scale={[0.92, 0.62, 0.15]}>
              <sphereGeometry args={[0.088, 10, 8]} />
              <meshStandardMaterial color="#D9EEFA" metalness={0.65} roughness={0.1} />
            </mesh>
          </group>
        </group>
      ))}

      {/* Rounded Wheel Arch Fenders */}
      {[
        [-0.72, 0.5, 0.96],
        [0.72, 0.5, 0.96],
        [-0.72, 0.5, -0.96],
        [0.72, 0.5, -0.96],
      ].map(([fx, fy, fz], i) => (
        <mesh key={i} position={[fx, fy, fz]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.42, 0.42, 0.24, 16, 1, false, -Math.PI * 0.5, Math.PI]} />
          <meshStandardMaterial color={CAR_BURGUNDY} roughness={0.28} metalness={0.18} />
        </mesh>
      ))}

      {/* Interior Cockpit Floor & Tufted Cream Leather Countryside Seat */}
      <mesh position={[0, 0.3, -0.04]}>
        <boxGeometry args={[1.16, 0.12, 1.3]} />
        <meshStandardMaterial map={textures.woodPlankMap} color="#4A2D18" roughness={0.9} />
      </mesh>
      {/* Bench Seat Cushion */}
      <mesh position={[0, 0.45, -0.25]} castShadow>
        <boxGeometry args={[1.08, 0.16, 0.56]} />
        <meshStandardMaterial color={LEATHER_CREAM} roughness={0.68} />
      </mesh>
      {/* High-Back Roadster Seat Back & Saddle Trim */}
      <mesh position={[0, 0.77, -0.58]} rotation={[-0.18, 0, 0]} castShadow>
        <boxGeometry args={[1.08, 0.54, 0.15]} />
        <meshStandardMaterial color={LEATHER_CREAM} roughness={0.68} />
      </mesh>
      <mesh position={[0, 1.07, -0.66]} rotation={[-0.12, 0, 0]} castShadow>
        <capsuleGeometry args={[0.12, 0.18, 6, 10]} />
        <meshStandardMaterial color={LEATHER_TRIM} roughness={0.68} />
      </mesh>

      {/* Dashboard + Steering Column & Classic Wheel */}
      <mesh position={[0, 0.73, 0.38]} castShadow>
        <boxGeometry args={[1.12, 0.16, 0.22]} />
        <meshStandardMaterial color="#2C221E" roughness={0.7} />
      </mesh>
      <group position={[0, 0.88, 0.24]} rotation={[0.58, 0, 0]}>
        <mesh position={[0, -0.14, 0]}>
          <cylinderGeometry args={[0.035, 0.04, 0.28, 8]} />
          <meshStandardMaterial color="#2B2B2E" metalness={0.5} roughness={0.4} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.17, 0.024, 8, 20]} />
          <meshStandardMaterial color="#3B2314" roughness={0.55} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.045, 0.045, 0.03, 10]} />
          <meshStandardMaterial color={CHROME} metalness={0.85} roughness={0.2} />
        </mesh>
      </group>

      {/* Slanted Tinted Glass Windshield + Chrome Frame */}
      <group position={[0, 1.04, 0.44]} rotation={[-0.45, 0, 0]}>
        <mesh>
          <boxGeometry args={[1.18, 0.46, 0.03]} />
          <meshStandardMaterial
            color="#A9E3F5"
            transparent
            opacity={0.42}
            roughness={0.08}
            metalness={0.2}
          />
        </mesh>
        {/* Top & side chrome frame */}
        <mesh position={[0, 0.24, 0]}>
          <boxGeometry args={[1.24, 0.045, 0.05]} />
          <meshStandardMaterial color={CHROME} metalness={0.9} roughness={0.2} />
        </mesh>
        {[-0.6, 0.6].map((wx, wi) => (
          <mesh key={wi} position={[wx, 0, 0]}>
            <boxGeometry args={[0.045, 0.48, 0.05]} />
            <meshStandardMaterial color={CHROME} metalness={0.9} roughness={0.2} />
          </mesh>
        ))}
      </group>

      {/* Chrome Front & Prominent Wide Rear Bumpers (matching Photo 1 back view) */}
      <mesh position={[0, 0.34, 1.58]} castShadow>
        <capsuleGeometry args={[0.075, 1.18, 6, 10]} />
        <meshStandardMaterial color={CHROME} metalness={0.9} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0.32, -1.56]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <capsuleGeometry args={[0.11, 1.26, 8, 12]} />
        <meshStandardMaterial color="#C8CCE0" metalness={0.78} roughness={0.22} />
      </mesh>

      {/* Classic Chrome Grille & Round Headlights */}
      <mesh position={[0, 0.49, 1.56]}>
        <boxGeometry args={[0.52, 0.2, 0.06]} />
        <meshStandardMaterial color={CHROME} metalness={0.85} roughness={0.25} />
      </mesh>
      {[-0.48, 0.48].map((hx, hi) => (
        <group key={hi} position={[hx, 0.63, 1.46]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh>
            <cylinderGeometry args={[0.14, 0.14, 0.1, 14]} />
            <meshStandardMaterial color={CHROME} metalness={0.85} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0.055, 0]}>
            <cylinderGeometry args={[0.115, 0.115, 0.02, 14]} />
            <meshStandardMaterial
              color="#FFF9DC"
              emissive="#FFD56B"
              emissiveIntensity={headlightsOn ? 1.85 : 0.45}
            />
          </mesh>
          {headlightsOn && hi === 0 && (
            <pointLight color="#FFE6A3" intensity={2.6} distance={16} decay={1.6} position={[0.48, 0.8, 0]} />
          )}
        </group>
      ))}

      {/* Side Amber Marker Lights + Prominent Bold Golden-Amber Rear Taillights (matching back-view reference) */}
      {[-0.72, 0.72].map((sx, si) => (
        <mesh key={`marker-${si}`} position={[sx, 0.42, 1.24]}>
          <boxGeometry args={[0.05, 0.06, 0.14]} />
          <meshStandardMaterial color="#F4A524" emissive="#F4A524" emissiveIntensity={0.4} />
        </mesh>
      ))}
      {[-0.48, 0.48].map((tx, ti) => (
        <group key={`tail-${ti}`} position={[tx, 0.52, -1.53]}>
          <mesh castShadow>
            <boxGeometry args={[0.28, 0.14, 0.08]} />
            <meshStandardMaterial color="#4A2B1D" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0, -0.025]}>
            <boxGeometry args={[0.23, 0.1, 0.06]} />
            <meshStandardMaterial color="#FFD54F" emissive="#FFB300" emissiveIntensity={0.85} roughness={0.2} />
          </mesh>
        </group>
      ))}

      {/* Classic Retro Chrome Fuel Cap */}
      <mesh position={[-0.58, 0.74, -1.04]}>
        <cylinderGeometry args={[0.07, 0.07, 0.04, 12]} />
        <meshStandardMaterial color={CHROME} metalness={0.9} roughness={0.2} />
      </mesh>

      {/* Front & Rear Steel Axles Connecting Wheels to Frame */}
      {[0.96, -0.96].map((az, ai) => (
        <mesh key={`axle-${ai}`} position={[0, 0.388, az]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.036, 0.036, 1.54, 10]} />
          <meshStandardMaterial color="#2A2D32" metalness={0.6} roughness={0.45} />
        </mesh>
      ))}

      {/* Four Proportionate Vehicle Tyres & Detailed Rims Touching Road Surface Cleanly */}
      <SpokedWheel position={[0.79, 0.388, 0.96]} side={1} spinRef={flWheelRef} steerAngle={steerAngle} />
      <SpokedWheel position={[-0.79, 0.388, 0.96]} side={-1} spinRef={frWheelRef} steerAngle={steerAngle} />
      <SpokedWheel position={[0.79, 0.388, -0.96]} side={1} spinRef={rlWheelRef} />
      <SpokedWheel position={[-0.79, 0.388, -0.96]} side={-1} spinRef={rrWheelRef} />
    </group>
  );
}
