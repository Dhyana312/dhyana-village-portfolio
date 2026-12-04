import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { TRAIL_CURVE, getTrailPointWithBridge } from '../../data/world3d';
import {
  createBlackEyeletTopTexture,
  createPrintedTrouserTexture,
} from './characterTextures';

export type Character3DState = 'idle' | 'walk' | 'wave' | 'celebrate' | 'read';

interface DhyanaCharacter3DProps {
  targetT: number;
  isScrolling: boolean;
  scrollDirection: 1 | -1;
  actionState: Character3DState;
  reducedMotion: boolean;
  onProgressSample?: (t: number) => void;
}

const SKIN_COLOR = '#D8A47F';
const SKIN_SHADE = '#C78F6B';
const HAIR_COLOR = '#1D1715';
const HAIR_SHADE = '#2A211D';

/**
 * Stylized 3D character modeled closely after Dhyana's reference photograph:
 * natural body proportions, warm medium-tan skin tone, natural smile, long dark hair,
 * black square-neck eyelet peplum top, cream-and-charcoal printed wide-leg trousers,
 * white sneakers, silver drop earrings, left wristwatch, and a small brown fantasy backpack.
 */
export function DhyanaCharacter3D({
  targetT,
  isScrolling,
  scrollDirection,
  actionState,
  reducedMotion,
  onProgressSample,
}: DhyanaCharacter3DProps) {
  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const upperTorsoRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const hairBackRef = useRef<THREE.Group>(null);
  const backpackRef = useRef<THREE.Group>(null);

  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftForearmRef = useRef<THREE.Group>(null);
  const rightForearmRef = useRef<THREE.Group>(null);

  const leftEyelidRef = useRef<THREE.Mesh>(null);
  const rightEyelidRef = useRef<THREE.Mesh>(null);

  const smoothTRef = useRef(targetT);
  const walkPhaseRef = useRef(0);
  const targetQuat = useRef(new THREE.Quaternion());
  const lookMat = useRef(new THREE.Matrix4());
  const upVec = useRef(new THREE.Vector3(0, 1, 0));

  const trouserTex = useMemo(() => createPrintedTrouserTexture(), []);
  const topTex = useMemo(() => createBlackEyeletTopTexture(), []);

  useEffect(() => {
    return () => {
      trouserTex.dispose();
      topTex.dispose();
    };
  }, [trouserTex, topTex]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.08);
    const elapsed = clock.getElapsedTime();

    const prevT = smoothTRef.current;
    if (reducedMotion) {
      smoothTRef.current = targetT;
    } else {
      smoothTRef.current = THREE.MathUtils.damp(smoothTRef.current, targetT, 6.2, dt);
    }

    const t = Math.max(0, Math.min(1, smoothTRef.current));
    const speedAlongT = Math.abs(t - prevT) / Math.max(dt, 0.001);
    const moving = isScrolling || speedAlongT > 0.008;

    onProgressSample?.(t);

    // Move and turn naturally along the winding 3D village path (elevating cleanly over bridge)
    if (rootRef.current) {
      const pos = getTrailPointWithBridge(t);
      rootRef.current.position.set(pos.x, pos.y, pos.z);

      const tan = TRAIL_CURVE.getTangentAt(t).normalize();
      const faceDir = new THREE.Vector3(tan.x, 0, tan.z).normalize();

      if (t < 0.015 && !moving) {
        faceDir.set(-0.22, 0, 1).normalize();
      } else if (moving && scrollDirection < 0) {
        faceDir.negate();
      } else if (!moving && (actionState === 'wave' || actionState === 'celebrate')) {
        faceDir.set(0, 0, 1);
      }

      const lookTarget = pos.clone().add(faceDir);
      lookMat.current.lookAt(lookTarget, pos, upVec.current);
      targetQuat.current.setFromRotationMatrix(lookMat.current);

      if (reducedMotion) {
        rootRef.current.quaternion.copy(targetQuat.current);
      } else {
        rootRef.current.quaternion.slerp(targetQuat.current, Math.min(1, dt * 7.5));
      }
    }

    // Periodic natural eye blink
    const blinkCycle = elapsed % 3.8;
    const isBlinking = !reducedMotion && blinkCycle > 3.62 && blinkCycle < 3.76;
    const lidScaleY = isBlinking ? 1.0 : 0.05;
    if (leftEyelidRef.current) leftEyelidRef.current.scale.y = lidScaleY;
    if (rightEyelidRef.current) rightEyelidRef.current.scale.y = lidScaleY;

    if (moving && !reducedMotion) {
      walkPhaseRef.current += dt * 9.5;
      const phase = walkPhaseRef.current;
      const legSwing = Math.sin(phase) * 0.42;
      const armSwing = Math.sin(phase) * 0.36;
      const bob = Math.abs(Math.cos(phase)) * 0.055;

      if (bodyRef.current) bodyRef.current.position.y = bob;
      if (upperTorsoRef.current) {
        upperTorsoRef.current.rotation.y = -Math.sin(phase) * 0.07;
      }
      if (leftLegRef.current) {
        leftLegRef.current.rotation.x = legSwing;
        leftLegRef.current.position.y = 1.08 + Math.max(0, Math.sin(phase)) * 0.03;
      }
      if (rightLegRef.current) {
        rightLegRef.current.rotation.x = -legSwing;
        rightLegRef.current.position.y = 1.08 + Math.max(0, -Math.sin(phase)) * 0.03;
      }
      if (leftArmRef.current) {
        leftArmRef.current.rotation.x = -armSwing;
        leftArmRef.current.rotation.z = 0.09;
      }
      if (rightArmRef.current) {
        rightArmRef.current.rotation.x = armSwing;
        rightArmRef.current.rotation.z = -0.09;
      }
      if (leftForearmRef.current) leftForearmRef.current.rotation.x = -0.25 - Math.max(0, -armSwing) * 0.35;
      if (rightForearmRef.current) rightForearmRef.current.rotation.x = -0.25 - Math.max(0, armSwing) * 0.35;
      if (headRef.current) {
        headRef.current.rotation.y = Math.sin(phase * 0.5) * 0.05;
        headRef.current.rotation.x = 0.03;
      }
      if (hairBackRef.current) {
        hairBackRef.current.rotation.x = 0.08 + Math.abs(Math.sin(phase)) * 0.07;
      }
      if (backpackRef.current) {
        backpackRef.current.position.y = 1.42 + Math.sin(phase * 2) * 0.018;
      }
    } else if (!reducedMotion) {
      const breath = Math.sin(elapsed * 2.1) * 0.015;

      if (leftLegRef.current) {
        leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, 0, dt * 7);
        leftLegRef.current.position.y = 1.08;
      }
      if (rightLegRef.current) {
        rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, 0, dt * 7);
        rightLegRef.current.position.y = 1.08;
      }
      if (upperTorsoRef.current) {
        upperTorsoRef.current.rotation.y = THREE.MathUtils.lerp(upperTorsoRef.current.rotation.y, 0, dt * 6);
      }
      if (hairBackRef.current) {
        hairBackRef.current.rotation.x = THREE.MathUtils.lerp(hairBackRef.current.rotation.x, 0.03 + Math.sin(elapsed * 1.6) * 0.02, dt * 5);
      }
      if (backpackRef.current) {
        backpackRef.current.position.y = 1.42;
      }

      if (actionState === 'celebrate') {
        const hop = Math.abs(Math.sin(elapsed * 5.0)) * 0.14;
        if (bodyRef.current) bodyRef.current.position.y = hop;
        if (leftArmRef.current) {
          leftArmRef.current.rotation.z = 2.35 + Math.sin(elapsed * 6) * 0.16;
          leftArmRef.current.rotation.x = 0.15;
        }
        if (rightArmRef.current) {
          rightArmRef.current.rotation.z = -2.35 - Math.sin(elapsed * 6) * 0.16;
          rightArmRef.current.rotation.x = 0.15;
        }
        if (leftForearmRef.current) leftForearmRef.current.rotation.x = -0.2;
        if (rightForearmRef.current) rightForearmRef.current.rotation.x = -0.2;
        if (headRef.current) {
          headRef.current.rotation.y = Math.sin(elapsed * 2.8) * 0.1;
          headRef.current.rotation.x = -0.04;
        }
      } else if (actionState === 'wave') {
        if (bodyRef.current) bodyRef.current.position.y = breath;
        if (rightArmRef.current) {
          rightArmRef.current.rotation.z = -2.25 + Math.sin(elapsed * 6.5) * 0.25;
          rightArmRef.current.rotation.x = 0.25;
        }
        if (rightForearmRef.current) {
          rightForearmRef.current.rotation.x = -0.35;
        }
        if (leftArmRef.current) {
          leftArmRef.current.rotation.z = 0.1;
          leftArmRef.current.rotation.x = 0;
        }
        if (leftForearmRef.current) leftForearmRef.current.rotation.x = -0.15;
        if (headRef.current) {
          headRef.current.rotation.y = Math.sin(elapsed * 1.4) * 0.08;
          headRef.current.rotation.z = 0.04;
        }
      } else if (actionState === 'read') {
        if (bodyRef.current) bodyRef.current.position.y = breath;
        if (leftArmRef.current) {
          leftArmRef.current.rotation.x = -0.75;
          leftArmRef.current.rotation.z = -0.14;
        }
        if (rightArmRef.current) {
          rightArmRef.current.rotation.x = -0.75;
          rightArmRef.current.rotation.z = 0.14;
        }
        if (leftForearmRef.current) leftForearmRef.current.rotation.x = -0.55;
        if (rightForearmRef.current) rightForearmRef.current.rotation.x = -0.55;
        if (headRef.current) {
          headRef.current.rotation.x = 0.2;
          headRef.current.rotation.y = Math.sin(elapsed * 1.1) * 0.06;
        }
      } else {
        // Natural relaxed idle breathing + subtle look around
        if (bodyRef.current) bodyRef.current.position.y = breath;
        if (leftArmRef.current) {
          leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, 0.04, dt * 5);
          leftArmRef.current.rotation.z = 0.09 + Math.sin(elapsed * 1.8) * 0.02;
        }
        if (rightArmRef.current) {
          rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, 0.04, dt * 5);
          rightArmRef.current.rotation.z = -0.09 - Math.sin(elapsed * 1.8) * 0.02;
        }
        if (leftForearmRef.current) leftForearmRef.current.rotation.x = -0.12;
        if (rightForearmRef.current) rightForearmRef.current.rotation.x = -0.12;
        if (headRef.current) {
          headRef.current.rotation.x = Math.sin(elapsed * 1.2) * 0.03;
          headRef.current.rotation.y = Math.sin(elapsed * 0.8) * 0.18;
          headRef.current.rotation.z = Math.sin(elapsed * 0.6) * 0.025;
        }
      }
    }
  });

  return (
    <group ref={rootRef} scale={1.18}>
      {/* Ground Contact Shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}>
        <circleGeometry args={[0.52, 20]} />
        <meshBasicMaterial color="#1D4B26" transparent opacity={0.34} />
      </mesh>

      <group ref={bodyRef}>
        {/* Waistband connecting wide-leg trousers */}
        <mesh position={[0, 1.07, 0]} castShadow>
          <cylinderGeometry args={[0.215, 0.25, 0.16, 16]} />
          <meshStandardMaterial color="#262426" roughness={0.85} />
        </mesh>

        {/* Right Leg (Wide-Leg Printed Trouser + White Sneaker) */}
        <group ref={rightLegRef} position={[-0.125, 1.08, 0]}>
          <mesh position={[0, -0.49, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.135, 0.21, 0.94, 16]} />
            <meshStandardMaterial map={trouserTex} roughness={0.88} />
          </mesh>
          {/* White Sneaker */}
          <group position={[0, -1.0, 0.05]}>
            <mesh position={[0, 0.03, 0]} castShadow>
              <boxGeometry args={[0.17, 0.1, 0.3]} />
              <meshStandardMaterial color="#F7F7F4" roughness={0.65} />
            </mesh>
            <mesh position={[0, -0.035, 0]}>
              <boxGeometry args={[0.18, 0.045, 0.315]} />
              <meshStandardMaterial color="#E0DDD5" roughness={0.85} />
            </mesh>
            <mesh position={[0, 0.06, 0.08]}>
              <boxGeometry args={[0.13, 0.04, 0.11]} />
              <meshStandardMaterial color="#FFFFFF" roughness={0.7} />
            </mesh>
          </group>
        </group>

        {/* Left Leg (Wide-Leg Printed Trouser + White Sneaker) */}
        <group ref={leftLegRef} position={[0.125, 1.08, 0]}>
          <mesh position={[0, -0.49, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.135, 0.21, 0.94, 16]} />
            <meshStandardMaterial map={trouserTex} roughness={0.88} />
          </mesh>
          {/* White Sneaker */}
          <group position={[0, -1.0, 0.05]}>
            <mesh position={[0, 0.03, 0]} castShadow>
              <boxGeometry args={[0.17, 0.1, 0.3]} />
              <meshStandardMaterial color="#F7F7F4" roughness={0.65} />
            </mesh>
            <mesh position={[0, -0.035, 0]}>
              <boxGeometry args={[0.18, 0.045, 0.315]} />
              <meshStandardMaterial color="#E0DDD5" roughness={0.85} />
            </mesh>
            <mesh position={[0, 0.06, 0.08]}>
              <boxGeometry args={[0.13, 0.04, 0.11]} />
              <meshStandardMaterial color="#FFFFFF" roughness={0.7} />
            </mesh>
          </group>
        </group>

        {/* Upper Torso (Black Square-Neck Eyelet Peplum Top + Backpack + Arms + Head) */}
        <group ref={upperTorsoRef}>
          {/* Peplum Waist Flare */}
          <mesh position={[0, 1.18, 0]} castShadow>
            <cylinderGeometry args={[0.205, 0.275, 0.24, 18]} />
            <meshStandardMaterial map={topTex} roughness={0.9} />
          </mesh>
          {/* Main Black Bodice */}
          <mesh position={[0, 1.46, 0]} scale={[1.08, 1, 0.78]} castShadow>
            <cylinderGeometry args={[0.215, 0.205, 0.38, 18]} />
            <meshStandardMaterial map={topTex} roughness={0.9} />
          </mesh>

          {/* Square Neckline Upper Chest & Collarbone Skin */}
          <mesh position={[0, 1.66, 0.02]} scale={[1.05, 0.85, 0.78]} castShadow>
            <cylinderGeometry args={[0.14, 0.19, 0.14, 16]} />
            <meshStandardMaterial color={SKIN_COLOR} roughness={0.72} />
          </mesh>

          {/* Small Brown Fantasy Backpack */}
          <group ref={backpackRef} position={[0, 1.42, -0.21]}>
            <mesh castShadow>
              <boxGeometry args={[0.31, 0.36, 0.17]} />
              <meshStandardMaterial color="#8B542F" roughness={0.82} />
            </mesh>
            {/* Top flap */}
            <mesh position={[0, 0.11, -0.02]} castShadow>
              <boxGeometry args={[0.32, 0.13, 0.19]} />
              <meshStandardMaterial color="#6D3F20" roughness={0.85} />
            </mesh>
            {/* Gold Fantasy Clasp */}
            <mesh position={[0, 0.04, -0.11]}>
              <boxGeometry args={[0.075, 0.065, 0.03]} />
              <meshStandardMaterial color="#F4C542" metalness={0.35} roughness={0.35} />
            </mesh>
            {/* Shoulder straps wrapping neatly over black top */}
            {[-0.12, 0.12].map((sx, si) => (
              <mesh key={si} position={[sx, 0.07, 0.16]} rotation={[0.18, 0, 0]}>
                <boxGeometry args={[0.045, 0.36, 0.18]} />
                <meshStandardMaterial color="#6D3F20" roughness={0.85} />
              </mesh>
            ))}
          </group>

          {/* Right Arm (3/4 Black Puffed Sleeve + Forearm + Hand) */}
          <group ref={rightArmRef} position={[-0.255, 1.61, 0]}>
            <mesh position={[0, -0.11, 0]} castShadow>
              <capsuleGeometry args={[0.078, 0.16, 8, 12]} />
              <meshStandardMaterial map={topTex} roughness={0.9} />
            </mesh>
            <group ref={rightForearmRef} position={[0, -0.24, 0]}>
              <mesh position={[0, -0.13, 0]} castShadow>
                <capsuleGeometry args={[0.052, 0.2, 8, 10]} />
                <meshStandardMaterial color={SKIN_COLOR} roughness={0.72} />
              </mesh>
              <mesh position={[0, -0.27, 0.02]}>
                <sphereGeometry args={[0.056, 8, 8]} />
                <meshStandardMaterial color={SKIN_COLOR} roughness={0.72} />
              </mesh>
            </group>
          </group>

          {/* Left Arm (3/4 Black Puffed Sleeve + Forearm + Wristwatch + Hand) */}
          <group ref={leftArmRef} position={[0.255, 1.61, 0]}>
            <mesh position={[0, -0.11, 0]} castShadow>
              <capsuleGeometry args={[0.078, 0.16, 8, 12]} />
              <meshStandardMaterial map={topTex} roughness={0.9} />
            </mesh>
            <group ref={leftForearmRef} position={[0, -0.24, 0]}>
              <mesh position={[0, -0.13, 0]} castShadow>
                <capsuleGeometry args={[0.052, 0.2, 8, 10]} />
                <meshStandardMaterial color={SKIN_COLOR} roughness={0.72} />
              </mesh>
              {/* Dark Wristwatch on Left Wrist (matching photo) */}
              <group position={[0, -0.21, 0]}>
                <mesh>
                  <cylinderGeometry args={[0.06, 0.06, 0.036, 12]} />
                  <meshStandardMaterial color="#1E1E22" roughness={0.6} />
                </mesh>
                <mesh position={[0.055, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[0.028, 0.028, 0.015, 10]} />
                  <meshStandardMaterial color="#3B3E46" metalness={0.3} roughness={0.35} />
                </mesh>
              </group>
              <mesh position={[0, -0.27, 0.02]}>
                <sphereGeometry args={[0.056, 8, 8]} />
                <meshStandardMaterial color={SKIN_COLOR} roughness={0.72} />
              </mesh>
            </group>
          </group>

          {/* Open Book when reading at Education Library */}
          {actionState === 'read' && (
            <group position={[0, 1.35, 0.36]} rotation={[-0.35, 0, 0]}>
              <mesh position={[-0.1, 0, 0]} rotation={[0, 0.22, 0]}>
                <boxGeometry args={[0.2, 0.035, 0.26]} />
                <meshStandardMaterial color="#FFFDF7" />
              </mesh>
              <mesh position={[0.1, 0, 0]} rotation={[0, -0.22, 0]}>
                <boxGeometry args={[0.2, 0.035, 0.26]} />
                <meshStandardMaterial color="#FFFDF7" />
              </mesh>
            </group>
          )}

          {/* Neck */}
          <mesh position={[0, 1.75, 0.01]} castShadow>
            <cylinderGeometry args={[0.072, 0.085, 0.14, 12]} />
            <meshStandardMaterial color={SKIN_COLOR} roughness={0.72} />
          </mesh>

          {/* Head, Facial Features, Silver Earrings & Long Dark Hair */}
          <group ref={headRef} position={[0, 1.98, 0.02]}>
            {/* Naturally proportioned oval face/head */}
            <mesh scale={[0.94, 1.06, 0.96]} castShadow>
              <sphereGeometry args={[0.205, 24, 24]} />
              <meshStandardMaterial color={SKIN_COLOR} roughness={0.68} />
            </mesh>

            {/* Ears & Silver Oxidized Drop Earrings (matching photo) */}
            {[-1, 1].map((side) => (
              <group key={side} position={[side * 0.195, -0.02, -0.01]}>
                <mesh scale={[0.5, 0.85, 0.6]}>
                  <sphereGeometry args={[0.045, 8, 8]} />
                  <meshStandardMaterial color={SKIN_SHADE} roughness={0.75} />
                </mesh>
                {/* Drop earring */}
                <mesh position={[side * 0.008, -0.065, 0]}>
                  <coneGeometry args={[0.024, 0.055, 8]} />
                  <meshStandardMaterial color="#C8CDD6" metalness={0.55} roughness={0.35} />
                </mesh>
                <mesh position={[side * 0.008, -0.098, 0]}>
                  <sphereGeometry args={[0.014, 6, 6]} />
                  <meshStandardMaterial color="#8F96A3" metalness={0.5} roughness={0.4} />
                </mesh>
              </group>
            ))}

            {/* Dark Brown Eyes with Sclera, Catchlights & Blinking Eyelids */}
            {[-1, 1].map((side) => (
              <group key={side} position={[side * 0.072, 0.02, 0.174]}>
                <mesh scale={[1.15, 0.85, 0.5]}>
                  <sphereGeometry args={[0.028, 10, 10]} />
                  <meshStandardMaterial color="#FAF7F2" roughness={0.4} />
                </mesh>
                <mesh position={[0, 0, 0.011]}>
                  <sphereGeometry args={[0.019, 10, 10]} />
                  <meshStandardMaterial color="#231610" roughness={0.35} />
                </mesh>
                <mesh position={[0.006, 0.007, 0.027]}>
                  <sphereGeometry args={[0.0055, 6, 6]} />
                  <meshBasicMaterial color="#FFFFFF" />
                </mesh>
                <mesh
                  ref={side < 0 ? rightEyelidRef : leftEyelidRef}
                  position={[0, 0.012, 0.016]}
                  scale={[1.2, 0.05, 0.6]}
                >
                  <sphereGeometry args={[0.029, 8, 8]} />
                  <meshStandardMaterial color={SKIN_SHADE} roughness={0.7} />
                </mesh>
                <mesh
                  position={[0, 0.044, 0.002]}
                  rotation={[0, 0, side * -0.09]}
                >
                  <boxGeometry args={[0.055, 0.012, 0.014]} />
                  <meshStandardMaterial color={HAIR_COLOR} />
                </mesh>
              </group>
            ))}

            {/* Softly Sculpted Nose */}
            <mesh position={[0, -0.025, 0.198]} scale={[0.75, 1.0, 0.85]}>
              <sphereGeometry args={[0.02, 8, 8]} />
              <meshStandardMaterial color={SKIN_SHADE} roughness={0.72} />
            </mesh>

            {/* Subtle Cheek Warmth */}
            {[-1, 1].map((side) => (
              <mesh key={side} position={[side * 0.105, -0.042, 0.156]}>
                <sphereGeometry args={[0.028, 8, 8]} />
                <meshStandardMaterial color="#D67C7C" transparent opacity={0.28} />
              </mesh>
            ))}

            {/* Natural Warm Open Smile (Lips + Bright Smile) */}
            <group position={[0, -0.082, 0.18]}>
              <mesh position={[0, 0.002, 0.006]} scale={[1.3, 0.55, 0.6]}>
                <sphereGeometry args={[0.026, 10, 8]} />
                <meshStandardMaterial color="#FBF8F3" roughness={0.35} />
              </mesh>
              <mesh position={[0, -0.01, 0.003]} rotation={[0.2, 0, Math.PI]} scale={[1.15, 0.55, 0.7]}>
                <torusGeometry args={[0.032, 0.009, 6, 12, Math.PI]} />
                <meshStandardMaterial color="#B56A66" roughness={0.55} />
              </mesh>
              <mesh position={[0, 0.012, 0.003]} rotation={[-0.1, 0, 0]} scale={[1.1, 0.4, 0.65]}>
                <torusGeometry args={[0.032, 0.008, 6, 12, Math.PI]} />
                <meshStandardMaterial color="#A85E5A" roughness={0.55} />
              </mesh>
            </group>

            {/* Long Dark Flowing Hair */}
            <group>
              <mesh position={[0, 0.038, -0.022]} scale={[1.01, 1.06, 1.02]} castShadow>
                <sphereGeometry args={[0.212, 22, 22, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
                <meshStandardMaterial color={HAIR_COLOR} roughness={0.78} />
              </mesh>
              <mesh position={[-0.08, 0.135, 0.095]} rotation={[0.25, 0.18, 0.42]} castShadow>
                <capsuleGeometry args={[0.068, 0.15, 6, 10]} />
                <meshStandardMaterial color={HAIR_COLOR} roughness={0.78} />
              </mesh>
              <mesh position={[0.09, 0.145, 0.09]} rotation={[0.22, -0.18, -0.35]} castShadow>
                <capsuleGeometry args={[0.06, 0.14, 6, 10]} />
                <meshStandardMaterial color={HAIR_COLOR} roughness={0.78} />
              </mesh>

              {/* Long flowing back hair draping behind shoulders */}
              <group ref={hairBackRef} position={[0, -0.02, -0.13]}>
                <mesh position={[0, -0.22, -0.01]} scale={[1.0, 1.0, 0.52]} castShadow>
                  <cylinderGeometry args={[0.19, 0.23, 0.56, 16]} />
                  <meshStandardMaterial color={HAIR_COLOR} roughness={0.8} />
                </mesh>
                {[-0.11, 0, 0.11].map((hx, hi) => (
                  <mesh key={hi} position={[hx, -0.49, -0.01]} rotation={[0.08, 0, 0]} castShadow>
                    <capsuleGeometry args={[0.065, 0.16, 6, 8]} />
                    <meshStandardMaterial color={hi === 1 ? HAIR_SHADE : HAIR_COLOR} roughness={0.8} />
                  </mesh>
                ))}
              </group>

              {/* Fuller hair drape over her right shoulder (-X side) */}
              <mesh position={[-0.17, -0.18, 0.03]} rotation={[0.12, 0, -0.08]} castShadow>
                <capsuleGeometry args={[0.068, 0.34, 8, 10]} />
                <meshStandardMaterial color={HAIR_COLOR} roughness={0.78} />
              </mesh>
              <mesh position={[-0.19, -0.38, 0.08]} rotation={[0.24, 0, -0.1]} castShadow>
                <capsuleGeometry args={[0.056, 0.22, 8, 10]} />
                <meshStandardMaterial color={HAIR_SHADE} roughness={0.8} />
              </mesh>

              {/* Sleek side lock tucked behind her left ear (+X side) */}
              <mesh position={[0.165, -0.17, -0.05]} rotation={[0.06, 0, 0.08]} castShadow>
                <capsuleGeometry args={[0.058, 0.3, 8, 10]} />
                <meshStandardMaterial color={HAIR_COLOR} roughness={0.78} />
              </mesh>
            </group>
          </group>
        </group>

        {/* Floating Name Badge above Dhyana */}
        <Html position={[0, 2.52, 0]} center distanceFactor={14} style={{ pointerEvents: 'none' }}>
          <div className="whitespace-nowrap border-2 border-[#493323] bg-[#F4C542] px-2 py-0.5 font-pixel-label text-[8px] text-[#493323] shadow-[2px_2px_0_#493323]">
            DHYANA
          </div>
        </Html>
      </group>
    </group>
  );
}
