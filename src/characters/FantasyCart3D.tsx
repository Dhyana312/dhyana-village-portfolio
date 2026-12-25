import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getWoodlandTextures } from '../scenes/woodlandTextures';

interface FantasyCart3DProps {
  wheelSpinSpeed: number;
  steerAngle?: number;
  lanternOn?: boolean;
  onClick?: () => void;
}

const BRASS = '#D9A74A';
const IRON = '#352C26';
const CUSHION = '#8A3A2D';
const CUSHION_TRIM = '#F3DFC1';

function WoodenTrolleyWheel({
  position,
  spinRef,
  steerAngle = 0,
}: {
  position: [number, number, number];
  spinRef: React.RefObject<THREE.Group | null>;
  steerAngle?: number;
}) {
  return (
    <group position={position} rotation={[0, steerAngle, 0]}>
      <group ref={spinRef}>
        {/* Iron outer rail rim */}
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
          <torusGeometry args={[0.31, 0.085, 12, 24]} />
          <meshStandardMaterial color={IRON} metalness={0.55} roughness={0.48} />
        </mesh>
        {/* Inner oak wheel felloe */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[0.24, 0.048, 10, 22]} />
          <meshStandardMaterial color="#7C4B28" roughness={0.78} />
        </mesh>
        {/* 8 wooden-and-brass wagon spokes */}
        {[0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4].map((ang, i) => (
          <mesh key={i} rotation={[ang, 0, 0]}>
            <boxGeometry args={[0.075, 0.48, 0.042]} />
            <meshStandardMaterial color="#9E6236" roughness={0.75} />
          </mesh>
        ))}
        {/* Polished brass hubcap */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.085, 0.085, 0.14, 14]} />
          <meshStandardMaterial color={BRASS} metalness={0.78} roughness={0.28} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Handcrafted 3D Fantasy Wooden Trolley / Magical Rail Cart:
 * Carved oak hull with brass corner braces, open slatted side railings so Dhyana's
 * character and outfit stay clearly visible, plush cushioned bench seat, swinging warm
 * fairy lantern on a curved brass bow hook, steering tiller, flower planter & brass wheels.
 */
export function FantasyCart3D({
  wheelSpinSpeed,
  steerAngle = 0,
  lanternOn = false,
  onClick,
}: FantasyCart3DProps) {
  const textures = useMemo(() => getWoodlandTextures(), []);
  const flWheelRef = useRef<THREE.Group>(null);
  const frWheelRef = useRef<THREE.Group>(null);
  const rlWheelRef = useRef<THREE.Group>(null);
  const rrWheelRef = useRef<THREE.Group>(null);
  const bowLanternRef = useRef<THREE.Group>(null);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.08);
    const spin = wheelSpinSpeed * dt;
    if (Math.abs(spin) > 0.0001) {
      if (flWheelRef.current) flWheelRef.current.rotation.x += spin;
      if (frWheelRef.current) frWheelRef.current.rotation.x += spin;
      if (rlWheelRef.current) rlWheelRef.current.rotation.x += spin;
      if (rrWheelRef.current) rrWheelRef.current.rotation.x += spin;
    }
    if (bowLanternRef.current) {
      const t = clock.getElapsedTime();
      const swayAmp = Math.abs(wheelSpinSpeed) > 0.2 ? 0.11 : 0.045;
      bowLanternRef.current.rotation.z = Math.sin(t * 2.8) * swayAmp;
      bowLanternRef.current.rotation.x = Math.cos(t * 2.2) * swayAmp * 0.7;
    }
  });

  const lanternIntensity = lanternOn ? 1.85 : 0.95;

  return (
    <group
      scale={1.18}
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
      {/* Ground Contact Shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
        <circleGeometry args={[1.55, 24]} />
        <meshBasicMaterial color="#18361E" transparent opacity={0.34} />
      </mesh>

      {/* Iron Axle Beams & Brass Spring Buffers */}
      {[-0.82, 0.82].map((az, ai) => (
        <mesh key={`axle-${ai}`} position={[0, 0.39, az]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.045, 0.045, 1.48, 10]} />
          <meshStandardMaterial color={IRON} metalness={0.55} roughness={0.5} />
        </mesh>
      ))}

      {/* Main Carved Oak Platform Deck & Subframe */}
      <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.38, 0.14, 2.52]} />
        <meshStandardMaterial map={textures.woodPlankMap} color="#8D562E" roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.39, 0]} castShadow>
        <boxGeometry args={[1.24, 0.09, 2.34]} />
        <meshStandardMaterial map={textures.woodPlankMap} color="#5C3419" roughness={0.88} />
      </mesh>

      {/* Curved Brass Corner Trim Runners */}
      {[-0.69, 0.69].map((rx, ri) => (
        <mesh key={`runner-${ri}`} position={[rx, 0.48, 0]} castShadow>
          <boxGeometry args={[0.04, 0.16, 2.56]} />
          <meshStandardMaterial color={BRASS} metalness={0.75} roughness={0.3} />
        </mesh>
      ))}

      {/* Open Slatted Side Railings (low enough that Dhyana remains clearly visible) */}
      {[-0.65, 0.65].map((sx, si) => (
        <group key={`side-rail-${si}`} position={[sx, 0.56, 0]}>
          {/* Top curved handrail */}
          <mesh position={[0, 0.34, 0]} castShadow>
            <boxGeometry args={[0.09, 0.075, 2.38]} />
            <meshStandardMaterial map={textures.woodPlankMap} color="#A6693B" roughness={0.76} />
          </mesh>
          {/* Side wainscot board */}
          <mesh position={[0, 0.11, 0]} castShadow>
            <boxGeometry args={[0.07, 0.22, 2.38]} />
            <meshStandardMaterial map={textures.woodPlankMap} color="#744321" roughness={0.85} />
          </mesh>
          {/* Vertical turned posts */}
          {[-1.12, -0.42, 0.35, 1.12].map((pz, pi) => (
            <mesh key={pi} position={[0, 0.19, pz]} castShadow>
              <cylinderGeometry args={[0.045, 0.052, 0.42, 8]} />
              <meshStandardMaterial color="#5E351A" roughness={0.82} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Sculpted Front Prow & Curved Dashboard Console (+Z is forward) */}
      <mesh position={[0, 0.69, 1.16]} rotation={[0.18, 0, 0]} castShadow>
        <boxGeometry args={[1.34, 0.44, 0.14]} />
        <meshStandardMaterial map={textures.woodPlankMap} color="#7A4826" roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.91, 1.12]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <capsuleGeometry args={[0.055, 1.24, 6, 10]} />
        <meshStandardMaterial color={BRASS} metalness={0.72} roughness={0.32} />
      </mesh>

      {/* Rear Carved Tailboard & Brass Finials (-Z is rear) */}
      <mesh position={[0, 0.72, -1.18]} rotation={[-0.14, 0, 0]} castShadow>
        <boxGeometry args={[1.34, 0.46, 0.14]} />
        <meshStandardMaterial map={textures.woodPlankMap} color="#7A4826" roughness={0.82} />
      </mesh>
      {[-0.64, 0.64].map((fx, fi) => (
        <mesh key={`rear-finial-${fi}`} position={[fx, 0.98, -1.16]} castShadow>
          <sphereGeometry args={[0.07, 10, 10]} />
          <meshStandardMaterial color={BRASS} metalness={0.8} roughness={0.25} />
        </mesh>
      ))}

      {/* Cozy Flower & Herb Box Mounted Along Rear Tailboard */}
      <group position={[0, 0.76, -1.32]}>
        <mesh castShadow>
          <boxGeometry args={[0.88, 0.22, 0.2]} />
          <meshStandardMaterial color="#5E351A" roughness={0.88} />
        </mesh>
        {[
          [-0.28, 0.16, 0, '#E96B9A'],
          [-0.08, 0.18, 0.02, '#F4C542'],
          [0.12, 0.17, -0.02, '#36A852'],
          [0.29, 0.16, 0, '#9463C7'],
        ].map(([px, py, pz, col], bi) => (
          <mesh key={bi} position={[px as number, py as number, pz as number]}>
            <dodecahedronGeometry args={[0.1, 0]} />
            <meshStandardMaterial color={col as string} roughness={0.68} />
          </mesh>
        ))}
      </group>

      {/* Plush Tufted Bench Cushion & Curved Oak Backrest */}
      <mesh position={[0, 0.62, -0.32]} castShadow>
        <boxGeometry args={[1.14, 0.16, 0.56]} />
        <meshStandardMaterial color={CUSHION} roughness={0.76} />
      </mesh>
      <mesh position={[0, 0.7, -0.04]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.04, 0.04, 1.12, 8]} />
        <meshStandardMaterial color={CUSHION_TRIM} roughness={0.72} />
      </mesh>
      <mesh position={[0, 0.96, -0.62]} rotation={[-0.18, 0, 0]} castShadow>
        <boxGeometry args={[1.12, 0.54, 0.13]} />
        <meshStandardMaterial color={CUSHION} roughness={0.78} />
      </mesh>
      <mesh position={[0, 1.24, -0.67]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <capsuleGeometry args={[0.06, 1.06, 6, 10]} />
        <meshStandardMaterial map={textures.woodPlankMap} color="#8D562E" roughness={0.76} />
      </mesh>

      {/* Brass Magical Tiller / Compass Helm Column */}
      <group position={[0, 0.92, 0.44]} rotation={[0.42, 0, 0]}>
        <mesh position={[0, -0.18, 0]} castShadow>
          <cylinderGeometry args={[0.04, 0.055, 0.42, 10]} />
          <meshStandardMaterial color={BRASS} metalness={0.75} roughness={0.28} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.16, 0.025, 8, 18]} />
          <meshStandardMaterial color="#6D3F20" roughness={0.62} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.055, 0.055, 0.04, 12]} />
          <meshStandardMaterial color={BRASS} metalness={0.85} roughness={0.22} />
        </mesh>
      </group>

      {/* Curved Front Brass Hook & Glowing Swaying Fairy Lantern */}
      <group position={[0, 0.94, 1.18]}>
        <mesh position={[0, 0.28, 0.14]} rotation={[0.45, 0, 0]} castShadow>
          <cylinderGeometry args={[0.028, 0.036, 0.56, 8]} />
          <meshStandardMaterial color={BRASS} metalness={0.78} roughness={0.28} />
        </mesh>
        <group ref={bowLanternRef} position={[0, 0.5, 0.28]}>
          <mesh position={[0, -0.09, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 0.16, 6]} />
            <meshStandardMaterial color={IRON} />
          </mesh>
          <mesh position={[0, -0.2, 0]} castShadow>
            <coneGeometry args={[0.16, 0.12, 6]} />
            <meshStandardMaterial color={IRON} roughness={0.65} />
          </mesh>
          <mesh position={[0, -0.34, 0]}>
            <cylinderGeometry args={[0.12, 0.09, 0.22, 6]} />
            <meshStandardMaterial
              color="#FFF2A8"
              emissive="#FFB238"
              emissiveIntensity={lanternIntensity}
            />
          </mesh>
          <mesh position={[0, -0.47, 0]}>
            <coneGeometry args={[0.095, 0.07, 6]} />
            <meshStandardMaterial color={IRON} />
          </mesh>
          {lanternOn && (
            <pointLight
              color="#FFD36E"
              intensity={2.4}
              distance={14}
              decay={1.6}
              position={[0, -0.35, 0.25]}
            />
          )}
        </group>
      </group>

      {/* Four Rotating Spoked Wooden & Iron Trolley Wheels */}
      <WoodenTrolleyWheel position={[0.76, 0.395, 0.82]} spinRef={flWheelRef} steerAngle={steerAngle} />
      <WoodenTrolleyWheel position={[-0.76, 0.395, 0.82]} spinRef={frWheelRef} steerAngle={steerAngle} />
      <WoodenTrolleyWheel position={[0.76, 0.395, -0.82]} spinRef={rlWheelRef} />
      <WoodenTrolleyWheel position={[-0.76, 0.395, -0.82]} spinRef={rrWheelRef} />
    </group>
  );
}
