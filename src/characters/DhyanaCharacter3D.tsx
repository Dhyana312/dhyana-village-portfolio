import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { getTrailPointWithBridge } from '../data/world3d';
import {
  createBlackEyeletTopTexture,
  createPrintedTrouserTexture,
} from './characterTextures';
import { VintageCar3D } from './VintageCar3D';

export type Character3DState = 'idle' | 'walk' | 'wave' | 'celebrate' | 'read';

interface DhyanaCharacter3DProps {
  targetT: number;
  isScrolling: boolean;
  scrollDirection: 1 | -1;
  actionState: Character3DState;
  reducedMotion: boolean;
  headlightsOn?: boolean;
  onStartRide?: () => void;
  onProgressSample?: (t: number) => void;
}

const SKIN_COLOR = '#D8A47F';
const SKIN_SHADE = '#C78F6B';
const HAIR_COLOR = '#1D1715';
const HAIR_SHADE = '#2A211D';

/**
 * Stylized 3D Dhyana character + 3D Red Vintage Roadster:
 * - At entrance (t < 0.022): Dhyana stands beside the parked red vintage car waving hello.
 * - While exploring / riding (t >= 0.022): Dhyana rides inside the red vintage roadster,
 *   hands on the wheel, smoothly crossing the arched wooden bridge and stopping at every cottage.
 * - When returning to the entrance (scrollDirection < 0 or Return Car): drives back along the trail
 *   and parks beside the entrance while Dhyana steps back out!
 */
export function DhyanaCharacter3D({
  targetT,
  isScrolling,
  scrollDirection,
  actionState,
  reducedMotion,
  headlightsOn = false,
  onStartRide,
  onProgressSample,
}: DhyanaCharacter3DProps) {
  const carRootRef = useRef<THREE.Group>(null);
  const charRootRef = useRef<THREE.Group>(null);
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
  const rideBlendRef = useRef(targetT >= 0.022 ? 1 : 0);
  const wheelSpinRef = useRef(0);
  const [wheelSpinSpeed, setWheelSpinSpeed] = useState(0);

  const targetQuat = useRef(new THREE.Quaternion());
  const charQuat = useRef(new THREE.Quaternion());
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
      smoothTRef.current = THREE.MathUtils.damp(smoothTRef.current, targetT, 5.8, dt);
    }

    const t = Math.max(0, Math.min(1, smoothTRef.current));
    const speedAlongT = Math.abs(t - prevT) / Math.max(dt, 0.001);
    const moving = isScrolling || speedAlongT > 0.005;

    onProgressSample?.(t);

    // Smoothly blend between standing beside parked car (0) and seated driving inside car (1)
    const shouldRide = t >= 0.022;
    const targetBlend = shouldRide ? 1 : 0;
    rideBlendRef.current = reducedMotion
      ? targetBlend
      : THREE.MathUtils.damp(rideBlendRef.current, targetBlend, 7.5, dt);
    const rideBlend = rideBlendRef.current;

    // Sample car trail point (when parked at entrance, park slightly forward at t = 0.018 so Dhyana stands cleanly at t = 0)
    const carT = shouldRide ? t : Math.max(0.018, t);
    const carPos = getTrailPointWithBridge(carT);
    const aheadT = Math.min(1, carT + 0.008);
    const behindT = Math.max(0, carT - 0.008);
    const posAhead = getTrailPointWithBridge(aheadT);
    const posBehind = getTrailPointWithBridge(behindT);

    // Compute 3D tangent including vertical slope over the arched wooden bridge
    const slopeTan = posAhead.clone().sub(posBehind);
    if (slopeTan.lengthSq() < 1e-6) {
      slopeTan.set(0, 0, -1);
    } else {
      slopeTan.normalize();
    }

    // Rotate front of car along return trip when returning toward starting entrance
    const driveVec =
      shouldRide && moving && scrollDirection < 0
        ? slopeTan.clone().negate()
        : slopeTan.clone();

    if (carRootRef.current) {
      carRootRef.current.position.set(carPos.x, carPos.y, carPos.z);
      const lookTarget = carPos.clone().add(driveVec);
      lookMat.current.lookAt(lookTarget, carPos, upVec.current);
      targetQuat.current.setFromRotationMatrix(lookMat.current);

      if (reducedMotion) {
        carRootRef.current.quaternion.copy(targetQuat.current);
      } else {
        carRootRef.current.quaternion.slerp(targetQuat.current, Math.min(1, dt * 7.5));
      }
    }

    // Update wheel rotation proportional to actual road travel
    const nextWheelSpeed = moving && shouldRide ? Math.min(16, Math.max(3.5, speedAlongT * 115)) : 0;
    if (Math.abs(nextWheelSpeed - wheelSpinRef.current) > 0.35) {
      wheelSpinRef.current = nextWheelSpeed;
      setWheelSpinSpeed(nextWheelSpeed);
    }

    // Stand beside left-front of car when parked at entrance; ride neatly in cockpit seat when moving/exploring
    if (charRootRef.current && carRootRef.current) {
      const standPos = getTrailPointWithBridge(0.004);
      standPos.x -= 1.55;

      const driverSeatOffset = new THREE.Vector3(0, 0.28, -0.24);
      driverSeatOffset.applyQuaternion(carRootRef.current.quaternion);
      const seatedPos = carPos.clone().add(driverSeatOffset);

      const finalCharPos = standPos.lerp(seatedPos, rideBlend);
      charRootRef.current.position.copy(finalCharPos);

      // Stand facing camera/visitor at entrance; face forward with car while riding
      const standLookTarget = finalCharPos.clone().add(new THREE.Vector3(-0.18, 0, 1).normalize());
      lookMat.current.lookAt(standLookTarget, finalCharPos, upVec.current);
      charQuat.current.setFromRotationMatrix(lookMat.current);
      charQuat.current.slerp(carRootRef.current.quaternion, rideBlend);

      if (reducedMotion) {
        charRootRef.current.quaternion.copy(charQuat.current);
      } else {
        charRootRef.current.quaternion.slerp(charQuat.current, Math.min(1, dt * 8.5));
      }
    }

    // Periodic natural eye blink
    const blinkCycle = elapsed % 3.8;
    const isBlinking = !reducedMotion && blinkCycle > 3.62 && blinkCycle < 3.76;
    const lidScaleY = isBlinking ? 1.0 : 0.05;
    if (leftEyelidRef.current) leftEyelidRef.current.scale.y = lidScaleY;
    if (rightEyelidRef.current) rightEyelidRef.current.scale.y = lidScaleY;

    // Animate seated driving posture vs standing entrance wave
    if (rideBlend > 0.35) {
      // Seated cleanly inside vintage car seat with knees bent forward and hands gripping steering wheel
      const roadVibration = moving && !reducedMotion ? Math.sin(elapsed * 18) * 0.012 : Math.sin(elapsed * 2) * 0.008;
      if (bodyRef.current) bodyRef.current.position.y = roadVibration;
      if (leftLegRef.current) {
        leftLegRef.current.rotation.x = -1.32;
        leftLegRef.current.position.y = 0.96;
      }
      if (rightLegRef.current) {
        rightLegRef.current.rotation.x = -1.32;
        rightLegRef.current.position.y = 0.96;
      }
      if (upperTorsoRef.current) {
        upperTorsoRef.current.rotation.y = THREE.MathUtils.lerp(upperTorsoRef.current.rotation.y, 0, dt * 6);
      }
      if (hairBackRef.current) {
        hairBackRef.current.rotation.x = moving ? 0.22 + Math.sin(elapsed * 9) * 0.05 : 0.06;
      }
      if (backpackRef.current) {
        backpackRef.current.position.y = 1.42;
      }

      if (!moving && actionState === 'celebrate' && !reducedMotion) {
        // Cheer/wave joyfully from the open-top car when opening a cottage!
        if (leftArmRef.current) {
          leftArmRef.current.rotation.z = 2.15 + Math.sin(elapsed * 6) * 0.14;
          leftArmRef.current.rotation.x = -0.15;
        }
        if (rightArmRef.current) {
          rightArmRef.current.rotation.z = -2.15 - Math.sin(elapsed * 6) * 0.14;
          rightArmRef.current.rotation.x = -0.15;
        }
        if (leftForearmRef.current) leftForearmRef.current.rotation.x = -0.25;
        if (rightForearmRef.current) rightForearmRef.current.rotation.x = -0.25;
      } else {
        // Grip steering wheel naturally
        if (leftArmRef.current) {
          leftArmRef.current.rotation.x = -0.82;
          leftArmRef.current.rotation.z = -0.18;
        }
        if (rightArmRef.current) {
          rightArmRef.current.rotation.x = -0.82;
          rightArmRef.current.rotation.z = 0.18;
        }
        if (leftForearmRef.current) leftForearmRef.current.rotation.x = -0.45;
        if (rightForearmRef.current) rightForearmRef.current.rotation.x = -0.45;
      }

      if (headRef.current && !reducedMotion) {
        headRef.current.rotation.x = 0.02;
        headRef.current.rotation.y = moving
          ? Math.sin(elapsed * 1.4) * 0.06
          : Math.sin(elapsed * 0.9) * 0.14;
        headRef.current.rotation.z = 0;
      }
    } else if (!reducedMotion) {
      // Standing beside parked car at Village Entrance!
      const breath = Math.sin(elapsed * 2.1) * 0.015;
      if (bodyRef.current) bodyRef.current.position.y = breath;
      if (leftLegRef.current) {
        leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, 0, dt * 8);
        leftLegRef.current.position.y = 1.08;
      }
      if (rightLegRef.current) {
        rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, 0, dt * 8);
        rightLegRef.current.position.y = 1.08;
      }
      if (upperTorsoRef.current) upperTorsoRef.current.rotation.y = 0;
      if (hairBackRef.current) {
        hairBackRef.current.rotation.x = 0.03 + Math.sin(elapsed * 1.6) * 0.02;
      }
      if (backpackRef.current) backpackRef.current.position.y = 1.42;

      if (actionState === 'wave') {
        if (rightArmRef.current) {
          rightArmRef.current.rotation.z = -2.25 + Math.sin(elapsed * 6.5) * 0.25;
          rightArmRef.current.rotation.x = 0.25;
        }
        if (rightForearmRef.current) rightForearmRef.current.rotation.x = -0.35;
        if (leftArmRef.current) {
          leftArmRef.current.rotation.z = 0.1;
          leftArmRef.current.rotation.x = 0;
        }
        if (leftForearmRef.current) leftForearmRef.current.rotation.x = -0.15;
        if (headRef.current) {
          headRef.current.rotation.y = Math.sin(elapsed * 1.4) * 0.08;
          headRef.current.rotation.z = 0.04;
        }
      } else {
        if (leftArmRef.current) {
          leftArmRef.current.rotation.x = 0.04;
          leftArmRef.current.rotation.z = 0.09 + Math.sin(elapsed * 1.8) * 0.02;
        }
        if (rightArmRef.current) {
          rightArmRef.current.rotation.x = 0.04;
          rightArmRef.current.rotation.z = -0.09 - Math.sin(elapsed * 1.8) * 0.02;
        }
        if (leftForearmRef.current) leftForearmRef.current.rotation.x = -0.12;
        if (rightForearmRef.current) rightForearmRef.current.rotation.x = -0.12;
        if (headRef.current) {
          headRef.current.rotation.x = Math.sin(elapsed * 1.2) * 0.03;
          headRef.current.rotation.y = Math.sin(elapsed * 0.8) * 0.16;
          headRef.current.rotation.z = Math.sin(elapsed * 0.6) * 0.025;
        }
      }
    }
  });

  const isStandingAtEntrance = targetT < 0.022;

  return (
    <group>
      {/* 3D Red Vintage Open-Top Roadster */}
      <group ref={carRootRef}>
        <VintageCar3D
          wheelSpinSpeed={wheelSpinSpeed}
          headlightsOn={headlightsOn}
          onClick={isStandingAtEntrance ? onStartRide : undefined}
        />
        {isStandingAtEntrance && (
          <Html position={[0, 1.85, 0]} center distanceFactor={14} style={{ pointerEvents: 'none' }}>
            <div className="animate-prompt-bounce whitespace-nowrap border-2 border-[#493323] bg-[#FFF2D5] px-2 py-0.5 font-pixel-label text-[7px] text-[#493323] shadow-[2px_2px_0_#493323]">
              🚗 CLICK OR SCROLL TO RIDE
            </div>
          </Html>
        )}
      </group>

      {/* Personalized 3D Dhyana Character (stands beside car at start, rides inside car along village trail) */}
      <group ref={charRootRef} scale={1.12}>
        {/* Ground Contact Shadow when standing outside */}
        {isStandingAtEntrance && (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}>
            <circleGeometry args={[0.5, 20]} />
            <meshBasicMaterial color="#1D4B26" transparent opacity={0.34} />
          </mesh>
        )}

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
            <mesh position={[0, 1.18, 0]} castShadow>
              <cylinderGeometry args={[0.205, 0.275, 0.24, 18]} />
              <meshStandardMaterial map={topTex} roughness={0.9} />
            </mesh>
            <mesh position={[0, 1.46, 0]} scale={[1.08, 1, 0.78]} castShadow>
              <cylinderGeometry args={[0.215, 0.205, 0.38, 18]} />
              <meshStandardMaterial map={topTex} roughness={0.9} />
            </mesh>
            <mesh position={[0, 1.66, 0.02]} scale={[1.05, 0.85, 0.78]} castShadow>
              <cylinderGeometry args={[0.14, 0.19, 0.14, 16]} />
              <meshStandardMaterial color={SKIN_COLOR} roughness={0.72} />
            </mesh>

            {/* Small Brown Fantasy Backpack with Rounded Leather Flap & Straps */}
            <group ref={backpackRef} position={[0, 1.42, -0.21]}>
              <mesh castShadow>
                <capsuleGeometry args={[0.14, 0.16, 8, 14]} />
                <meshStandardMaterial color="#8B542F" roughness={0.68} />
              </mesh>
              <mesh position={[0, 0.08, -0.02]} scale={[1.18, 0.72, 1.05]} castShadow>
                <sphereGeometry args={[0.155, 14, 12]} />
                <meshStandardMaterial color="#6D3F20" roughness={0.72} />
              </mesh>
              {/* Shoulder straps */}
              {[-0.12, 0.12].map((sx, si) => (
                <mesh key={si} position={[sx, 0.1, 0.12]} rotation={[0.35, 0, 0]} castShadow>
                  <boxGeometry args={[0.045, 0.28, 0.035]} />
                  <meshStandardMaterial color="#593218" roughness={0.78} />
                </mesh>
              ))}
              <mesh position={[0, 0.02, -0.14]}>
                <boxGeometry args={[0.075, 0.075, 0.04]} />
                <meshStandardMaterial color="#F4C542" roughness={0.3} metalness={0.45} />
              </mesh>
            </group>

            {/* Left Arm (+X side) + Wristwatch + Sculpted Hand */}
            <group ref={leftArmRef} position={[0.27, 1.59, 0]}>
              <mesh position={[0.02, -0.13, 0]} castShadow>
                <cylinderGeometry args={[0.084, 0.076, 0.27, 16]} />
                <meshStandardMaterial map={topTex} roughness={0.85} />
              </mesh>
              <group ref={leftForearmRef} position={[0.02, -0.26, 0]}>
                <mesh position={[0, -0.14, 0]} castShadow>
                  <capsuleGeometry args={[0.056, 0.22, 8, 12]} />
                  <meshStandardMaterial color={SKIN_COLOR} roughness={0.56} />
                </mesh>
                <mesh position={[0, -0.22, 0]} castShadow>
                  <cylinderGeometry args={[0.062, 0.062, 0.05, 14]} />
                  <meshStandardMaterial color="#232326" roughness={0.4} metalness={0.3} />
                </mesh>
                <mesh position={[0.035, -0.22, 0.045]}>
                  <boxGeometry args={[0.032, 0.055, 0.025]} />
                  <meshStandardMaterial color="#4B525C" metalness={0.6} roughness={0.3} />
                </mesh>
                {/* Palm & Thumb */}
                <mesh position={[0, -0.3, 0.01]} scale={[0.92, 1.05, 1.15]} castShadow>
                  <sphereGeometry args={[0.056, 12, 12]} />
                  <meshStandardMaterial color={SKIN_COLOR} roughness={0.56} />
                </mesh>
                <mesh position={[-0.035, -0.28, 0.042]} rotation={[0.4, 0, 0.35]}>
                  <capsuleGeometry args={[0.016, 0.03, 6, 8]} />
                  <meshStandardMaterial color={SKIN_COLOR} roughness={0.56} />
                </mesh>
              </group>
            </group>

            {/* Right Arm (-X side) + Sculpted Hand */}
            <group ref={rightArmRef} position={[-0.27, 1.59, 0]}>
              <mesh position={[-0.02, -0.13, 0]} castShadow>
                <cylinderGeometry args={[0.084, 0.076, 0.27, 16]} />
                <meshStandardMaterial map={topTex} roughness={0.85} />
              </mesh>
              <group ref={rightForearmRef} position={[-0.02, -0.26, 0]}>
                <mesh position={[0, -0.14, 0]} castShadow>
                  <capsuleGeometry args={[0.056, 0.22, 8, 12]} />
                  <meshStandardMaterial color={SKIN_COLOR} roughness={0.56} />
                </mesh>
                <mesh position={[0, -0.3, 0.01]} scale={[0.92, 1.05, 1.15]} castShadow>
                  <sphereGeometry args={[0.056, 12, 12]} />
                  <meshStandardMaterial color={SKIN_COLOR} roughness={0.56} />
                </mesh>
                <mesh position={[0.035, -0.28, 0.042]} rotation={[0.4, 0, -0.35]}>
                  <capsuleGeometry args={[0.016, 0.03, 6, 8]} />
                  <meshStandardMaterial color={SKIN_COLOR} roughness={0.56} />
                </mesh>
              </group>
            </group>

            {/* Neck & Expressive Realistic Stylized 3D Head (Photo 4 polish) */}
            <mesh position={[0, 1.72, 0.01]} castShadow>
              <cylinderGeometry args={[0.072, 0.084, 0.14, 16]} />
              <meshStandardMaterial color={SKIN_SHADE} roughness={0.58} />
            </mesh>

            <group ref={headRef} position={[0, 1.94, 0.02]}>
              <mesh scale={[0.99, 1.06, 0.96]} castShadow receiveShadow>
                <sphereGeometry args={[0.208, 32, 32]} />
                <meshStandardMaterial color={SKIN_COLOR} roughness={0.54} />
              </mesh>

              {/* Sculpted Ears & Silver Drop Earrings */}
              {[-1, 1].map((side) => (
                <group key={side} position={[side * 0.198, -0.025, -0.01]}>
                  <mesh scale={[0.55, 0.9, 0.65]} castShadow>
                    <sphereGeometry args={[0.044, 12, 12]} />
                    <meshStandardMaterial color={SKIN_SHADE} roughness={0.58} />
                  </mesh>
                  <mesh position={[side * 0.008, -0.058, 0]}>
                    <sphereGeometry args={[0.018, 8, 8]} />
                    <meshStandardMaterial color="#D6DBE4" metalness={0.8} roughness={0.22} />
                  </mesh>
                  <mesh position={[side * 0.008, -0.082, 0]} scale={[0.95, 1.25, 0.55]}>
                    <octahedronGeometry args={[0.02, 0]} />
                    <meshStandardMaterial color="#C8CFD9" metalness={0.75} roughness={0.25} />
                  </mesh>
                  <mesh position={[side * 0.008, -0.098, 0]}>
                    <sphereGeometry args={[0.014, 6, 6]} />
                    <meshStandardMaterial color="#8F96A3" metalness={0.6} roughness={0.35} />
                  </mesh>
                </group>
              ))}

              {/* Expressive Glossy Pixar-Style Brown Eyes, Lashes & Natural Eyebrows */}
              {[-1, 1].map((side) => (
                <group key={side} position={[side * 0.072, 0.02, 0.175]}>
                  {/* Rounded sclera */}
                  <mesh scale={[1.18, 0.96, 0.55]}>
                    <sphereGeometry args={[0.034, 16, 16]} />
                    <meshStandardMaterial color="#FBF9F6" roughness={0.22} />
                  </mesh>
                  {/* Warm rich brown iris */}
                  <mesh position={[0, 0, 0.013]}>
                    <sphereGeometry args={[0.023, 14, 14]} />
                    <meshStandardMaterial color="#3A2116" roughness={0.18} />
                  </mesh>
                  {/* Deep pupil */}
                  <mesh position={[0, 0, 0.022]}>
                    <sphereGeometry args={[0.013, 10, 10]} />
                    <meshStandardMaterial color="#120B08" roughness={0.12} />
                  </mesh>
                  {/* Primary & secondary bright eye catchlights */}
                  <mesh position={[0.007, 0.008, 0.034]}>
                    <sphereGeometry args={[0.006, 8, 8]} />
                    <meshBasicMaterial color="#FFFFFF" />
                  </mesh>
                  <mesh position={[-0.006, -0.006, 0.033]}>
                    <sphereGeometry args={[0.003, 6, 6]} />
                    <meshBasicMaterial color="#FFFFFF" />
                  </mesh>
                  {/* Curved upper eyelash rim */}
                  <mesh position={[0, 0.018, 0.01]} rotation={[0.15, 0, side * -0.06]} scale={[1.15, 0.5, 0.6]}>
                    <torusGeometry args={[0.029, 0.0045, 6, 12, Math.PI]} />
                    <meshStandardMaterial color="#17110E" roughness={0.5} />
                  </mesh>
                  {/* Blinking upper eyelid */}
                  <mesh
                    ref={side < 0 ? rightEyelidRef : leftEyelidRef}
                    position={[0, 0.014, 0.018]}
                    scale={[1.24, 0.05, 0.62]}
                  >
                    <sphereGeometry args={[0.034, 10, 10]} />
                    <meshStandardMaterial color={SKIN_SHADE} roughness={0.58} />
                  </mesh>
                  {/* Smooth arched eyebrow */}
                  <mesh
                    position={[0, 0.05, 0.004]}
                    rotation={[0, 0, Math.PI / 2 + side * -0.14]}
                  >
                    <capsuleGeometry args={[0.0075, 0.044, 6, 8]} />
                    <meshStandardMaterial color={HAIR_COLOR} roughness={0.6} />
                  </mesh>
                </group>
              ))}

              {/* Smoothly Sculpted Nose Bridge & Tip */}
              <mesh position={[0, -0.022, 0.2]} scale={[0.8, 1.05, 0.9]}>
                <sphereGeometry args={[0.022, 12, 12]} />
                <meshStandardMaterial color={SKIN_SHADE} roughness={0.56} />
              </mesh>

              {/* Soft Natural Rosy Cheek Glow */}
              {[-1, 1].map((side) => (
                <mesh key={side} position={[side * 0.105, -0.04, 0.16]} scale={[1.2, 0.85, 0.7]}>
                  <sphereGeometry args={[0.03, 10, 10]} />
                  <meshStandardMaterial color="#DD7A7A" transparent opacity={0.26} roughness={0.7} />
                </mesh>
              ))}

              {/* Expressive Natural Smile */}
              <group position={[0, -0.084, 0.184]}>
                <mesh position={[0, 0.002, 0.006]} scale={[1.3, 0.55, 0.6]}>
                  <sphereGeometry args={[0.026, 12, 10]} />
                  <meshStandardMaterial color="#FBF8F3" roughness={0.3} />
                </mesh>
                <mesh position={[0, -0.01, 0.003]} rotation={[0.2, 0, Math.PI]} scale={[1.18, 0.58, 0.7]}>
                  <torusGeometry args={[0.032, 0.009, 8, 14, Math.PI]} />
                  <meshStandardMaterial color="#BC6A66" roughness={0.48} />
                </mesh>
                <mesh position={[0, 0.012, 0.003]} rotation={[-0.1, 0, 0]} scale={[1.12, 0.42, 0.65]}>
                  <torusGeometry args={[0.032, 0.008, 8, 14, Math.PI]} />
                  <meshStandardMaterial color="#AD5F5B" roughness={0.48} />
                </mesh>
              </group>

              {/* Glossy Smooth Long Dark Hair */}
              <group>
                <mesh position={[0, 0.04, -0.02]} scale={[1.02, 1.07, 1.03]} castShadow>
                  <sphereGeometry args={[0.215, 28, 28, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
                  <meshStandardMaterial color={HAIR_COLOR} roughness={0.46} metalness={0.06} />
                </mesh>
                <mesh position={[-0.08, 0.138, 0.095]} rotation={[0.25, 0.18, 0.42]} castShadow>
                  <capsuleGeometry args={[0.068, 0.15, 8, 14]} />
                  <meshStandardMaterial color={HAIR_COLOR} roughness={0.46} metalness={0.06} />
                </mesh>
                <mesh position={[0.09, 0.148, 0.09]} rotation={[0.22, -0.18, -0.35]} castShadow>
                  <capsuleGeometry args={[0.06, 0.14, 8, 14]} />
                  <meshStandardMaterial color={HAIR_COLOR} roughness={0.46} metalness={0.06} />
                </mesh>

                <group ref={hairBackRef} position={[0, -0.02, -0.13]}>
                  <mesh position={[0, -0.22, -0.01]} scale={[1.0, 1.0, 0.54]} castShadow>
                    <cylinderGeometry args={[0.195, 0.235, 0.56, 20]} />
                    <meshStandardMaterial color={HAIR_COLOR} roughness={0.48} metalness={0.05} />
                  </mesh>
                  {[-0.11, 0, 0.11].map((hx, hi) => (
                    <mesh key={hi} position={[hx, -0.49, -0.01]} rotation={[0.08, 0, 0]} castShadow>
                      <capsuleGeometry args={[0.065, 0.16, 8, 12]} />
                      <meshStandardMaterial
                        color={hi === 1 ? HAIR_SHADE : HAIR_COLOR}
                        roughness={0.48}
                        metalness={0.05}
                      />
                    </mesh>
                  ))}
                </group>

                <mesh position={[-0.17, -0.18, 0.03]} rotation={[0.12, 0, -0.08]} castShadow>
                  <capsuleGeometry args={[0.068, 0.34, 10, 14]} />
                  <meshStandardMaterial color={HAIR_COLOR} roughness={0.46} metalness={0.06} />
                </mesh>
                <mesh position={[-0.19, -0.38, 0.08]} rotation={[0.24, 0, -0.1]} castShadow>
                  <capsuleGeometry args={[0.056, 0.22, 10, 14]} />
                  <meshStandardMaterial color={HAIR_SHADE} roughness={0.48} metalness={0.05} />
                </mesh>
                <mesh position={[0.165, -0.17, -0.05]} rotation={[0.06, 0, 0.08]} castShadow>
                  <capsuleGeometry args={[0.058, 0.3, 10, 14]} />
                  <meshStandardMaterial color={HAIR_COLOR} roughness={0.46} metalness={0.06} />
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
    </group>
  );
}
