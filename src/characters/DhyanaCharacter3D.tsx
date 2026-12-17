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

const SKIN_COLOR = '#DFA882';
const SKIN_SHADE = '#CC926D';
const HAIR_COLOR = '#1A1311';
const HAIR_SHADE = '#2B1F1B';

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
  const leftKneeRef = useRef<THREE.Group>(null);
  const rightKneeRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftForearmRef = useRef<THREE.Group>(null);
  const rightForearmRef = useRef<THREE.Group>(null);

  const leftEyelidRef = useRef<THREE.Mesh>(null);
  const rightEyelidRef = useRef<THREE.Mesh>(null);

  const smoothTRef = useRef(targetT);
  const rideBlendRef = useRef(targetT >= 0.022 ? 1 : 0);
  const wheelSpinRef = useRef(0);
  const steerRef = useRef(0);
  const [wheelSpinSpeed, setWheelSpinSpeed] = useState(0);
  const [steerAngle, setSteerAngle] = useState(0);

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
      // Elevate onto the visible top surface of the cobblestone trail & bridge deck so tires never sink
      const onBridgeFrac = Math.min(1, Math.max(0, carPos.y / 0.18));
      const roadHeightOffset = THREE.MathUtils.lerp(0.088, 0.025, onBridgeFrac);
      carRootRef.current.position.set(carPos.x, carPos.y + roadHeightOffset, carPos.z);
      const lookTarget = new THREE.Vector3(carPos.x, carPos.y + roadHeightOffset, carPos.z).add(driveVec);
      lookMat.current.lookAt(lookTarget, carRootRef.current.position, upVec.current);
      targetQuat.current.setFromRotationMatrix(lookMat.current);

      if (reducedMotion) {
        carRootRef.current.quaternion.copy(targetQuat.current);
      } else {
        carRootRef.current.quaternion.slerp(targetQuat.current, Math.min(1, dt * 7.5));
      }
    }

    // Update front-wheel steering angle along winding woodland bends
    const tanNow = posAhead.clone().sub(carPos).setY(0);
    const tanPrev = carPos.clone().sub(posBehind).setY(0);
    if (tanNow.lengthSq() > 1e-6 && tanPrev.lengthSq() > 1e-6) {
      tanNow.normalize();
      tanPrev.normalize();
      const crossY = tanPrev.z * tanNow.x - tanPrev.x * tanNow.z;
      const desiredSteer = THREE.MathUtils.clamp(crossY * 6.5 * (scrollDirection < 0 ? -1 : 1), -0.34, 0.34);
      const nextSteer = shouldRide ? desiredSteer : 0;
      if (Math.abs(nextSteer - steerRef.current) > 0.03) {
        steerRef.current = nextSteer;
        setSteerAngle(nextSteer);
      }
    }

    // Update wheel rotation proportional to actual road travel
    const nextWheelSpeed = moving && shouldRide ? Math.min(16, Math.max(3.5, speedAlongT * 115)) : 0;
    if (Math.abs(nextWheelSpeed - wheelSpinRef.current) > 0.35) {
      wheelSpinRef.current = nextWheelSpeed;
      setWheelSpinSpeed(nextWheelSpeed);
    }

    // Stand beside left-front of car when parked at entrance; ride deeply INSIDE cockpit seat when exploring
    if (charRootRef.current && carRootRef.current) {
      const charScale = THREE.MathUtils.lerp(1.12, 0.95, rideBlend);
      charRootRef.current.scale.setScalar(charScale);

      const standPos = getTrailPointWithBridge(0.004);
      standPos.x -= 1.85;
      standPos.y += 0.085;

      // Seat pelvis right on bench cushion inside the scaled VintageCar3D cockpit
      const driverSeatOffset = new THREE.Vector3(0, -0.35, -0.26);
      driverSeatOffset.applyQuaternion(carRootRef.current.quaternion);
      const seatedPos = carRootRef.current.position.clone().add(driverSeatOffset);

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

    // Animate seated driving posture (knees bent inside footwell, torso upright in cockpit) vs standing entrance wave
    if (rideBlend > 0.35) {
      const roadVibration = moving && !reducedMotion ? Math.sin(elapsed * 18) * 0.01 : Math.sin(elapsed * 2) * 0.006;
      if (bodyRef.current) bodyRef.current.position.y = roadVibration;
      if (leftLegRef.current) {
        leftLegRef.current.rotation.x = -1.48;
        leftLegRef.current.position.y = 1.04;
      }
      if (rightLegRef.current) {
        rightLegRef.current.rotation.x = -1.48;
        rightLegRef.current.position.y = 1.04;
      }
      if (leftKneeRef.current) {
        leftKneeRef.current.rotation.x = 0.45;
        leftKneeRef.current.scale.y = 0.62;
      }
      if (rightKneeRef.current) {
        rightKneeRef.current.rotation.x = 0.45;
        rightKneeRef.current.scale.y = 0.62;
      }

      if (upperTorsoRef.current) {
        upperTorsoRef.current.rotation.y = THREE.MathUtils.lerp(upperTorsoRef.current.rotation.y, 0, dt * 6);
      }
      if (hairBackRef.current) {
        hairBackRef.current.rotation.x = moving ? 0.16 + Math.sin(elapsed * 8.5) * 0.04 : 0.04;
      }
      if (backpackRef.current) {
        backpackRef.current.position.set(0, 1.38, -0.15);
        backpackRef.current.scale.setScalar(0.58);
      }

      if (!moving && actionState === 'celebrate' && !reducedMotion) {
        if (leftArmRef.current) {
          leftArmRef.current.rotation.z = 2.05 + Math.sin(elapsed * 6) * 0.14;
          leftArmRef.current.rotation.x = -0.15;
        }
        if (rightArmRef.current) {
          rightArmRef.current.rotation.z = -2.05 - Math.sin(elapsed * 6) * 0.14;
          rightArmRef.current.rotation.x = -0.15;
        }
        if (leftForearmRef.current) leftForearmRef.current.rotation.x = -0.25;
        if (rightForearmRef.current) rightForearmRef.current.rotation.x = -0.25;
      } else {
        // Grip steering wheel naturally inside cabin
        if (leftArmRef.current) {
          leftArmRef.current.rotation.x = -0.94;
          leftArmRef.current.rotation.z = -0.22;
        }
        if (rightArmRef.current) {
          rightArmRef.current.rotation.x = -0.94;
          rightArmRef.current.rotation.z = 0.22;
        }
        if (leftForearmRef.current) leftForearmRef.current.rotation.x = -0.35;
        if (rightForearmRef.current) rightForearmRef.current.rotation.x = -0.35;
      }

      if (headRef.current && !reducedMotion) {
        headRef.current.rotation.x = 0.02;
        headRef.current.rotation.y = moving
          ? Math.sin(elapsed * 1.4) * 0.06
          : Math.sin(elapsed * 0.9) * 0.14;
        headRef.current.rotation.z = 0;
      }
    } else if (!reducedMotion) {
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
      if (leftKneeRef.current) {
        leftKneeRef.current.rotation.x = THREE.MathUtils.lerp(leftKneeRef.current.rotation.x, 0, dt * 8);
        leftKneeRef.current.scale.y = THREE.MathUtils.lerp(leftKneeRef.current.scale.y, 1, dt * 8);
      }
      if (rightKneeRef.current) {
        rightKneeRef.current.rotation.x = THREE.MathUtils.lerp(rightKneeRef.current.rotation.x, 0, dt * 8);
        rightKneeRef.current.scale.y = THREE.MathUtils.lerp(rightKneeRef.current.scale.y, 1, dt * 8);
      }
      if (upperTorsoRef.current) upperTorsoRef.current.rotation.y = 0;
      if (hairBackRef.current) {
        hairBackRef.current.rotation.x = 0.03 + Math.sin(elapsed * 1.6) * 0.02;
      }
      if (backpackRef.current) {
        backpackRef.current.position.set(0, 1.4, -0.17);
        backpackRef.current.scale.setScalar(0.84);
      }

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
          steerAngle={steerAngle}
          headlightsOn={headlightsOn}
          onClick={isStandingAtEntrance ? onStartRide : undefined}
        />
        {isStandingAtEntrance && (
          <Html position={[0, 2.15, 0]} center distanceFactor={14} style={{ pointerEvents: 'none' }}>
            <div className="animate-prompt-bounce whitespace-nowrap border-2 border-[#493323] bg-[#FFF2D5] px-2 py-0.5 font-pixel-label text-[7px] text-[#493323] shadow-[2px_2px_0_#493323]">
              🚗 CLICK OR SCROLL TO RIDE
            </div>
          </Html>
        )}
      </group>

      {/* Personalized Realistic Stylized 3D Dhyana Character */}
      <group ref={charRootRef} scale={1.12}>
        {/* Ground Contact Shadow when standing outside */}
        {isStandingAtEntrance && (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
            <circleGeometry args={[0.48, 20]} />
            <meshBasicMaterial color="#1D4B26" transparent opacity={0.34} />
          </mesh>
        )}

        <group ref={bodyRef}>
          {/* Waistband connecting wide-leg trousers */}
          <mesh position={[0, 1.07, 0]} castShadow>
            <cylinderGeometry args={[0.205, 0.24, 0.16, 18]} />
            <meshStandardMaterial color="#242226" roughness={0.84} />
          </mesh>

          {/* Right Articulated Leg (Thigh + Knee/Calf + Sneaker) */}
          <group ref={rightLegRef} position={[-0.12, 1.08, 0]}>
            <mesh position={[0, -0.22, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.13, 0.16, 0.44, 16]} />
              <meshStandardMaterial map={trouserTex} roughness={0.84} />
            </mesh>
            <group ref={rightKneeRef} position={[0, -0.44, 0]}>
              <mesh position={[0, -0.25, 0]} castShadow receiveShadow>
                <cylinderGeometry args={[0.16, 0.205, 0.52, 16]} />
                <meshStandardMaterial map={trouserTex} roughness={0.84} />
              </mesh>
              <group position={[0, -0.56, 0.05]}>
                <mesh position={[0, 0.03, 0]} castShadow>
                  <boxGeometry args={[0.16, 0.095, 0.28]} />
                  <meshStandardMaterial color="#F7F7F4" roughness={0.62} />
                </mesh>
                <mesh position={[0, -0.032, 0]}>
                  <boxGeometry args={[0.17, 0.04, 0.295]} />
                  <meshStandardMaterial color="#E0DDD5" roughness={0.85} />
                </mesh>
                <mesh position={[0, 0.058, 0.075]}>
                  <boxGeometry args={[0.12, 0.038, 0.1]} />
                  <meshStandardMaterial color="#FFFFFF" roughness={0.65} />
                </mesh>
              </group>
            </group>
          </group>

          {/* Left Articulated Leg (Thigh + Knee/Calf + Sneaker) */}
          <group ref={leftLegRef} position={[0.12, 1.08, 0]}>
            <mesh position={[0, -0.22, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.13, 0.16, 0.44, 16]} />
              <meshStandardMaterial map={trouserTex} roughness={0.84} />
            </mesh>
            <group ref={leftKneeRef} position={[0, -0.44, 0]}>
              <mesh position={[0, -0.25, 0]} castShadow receiveShadow>
                <cylinderGeometry args={[0.16, 0.205, 0.52, 16]} />
                <meshStandardMaterial map={trouserTex} roughness={0.84} />
              </mesh>
              <group position={[0, -0.56, 0.05]}>
                <mesh position={[0, 0.03, 0]} castShadow>
                  <boxGeometry args={[0.16, 0.095, 0.28]} />
                  <meshStandardMaterial color="#F7F7F4" roughness={0.62} />
                </mesh>
                <mesh position={[0, -0.032, 0]}>
                  <boxGeometry args={[0.17, 0.04, 0.295]} />
                  <meshStandardMaterial color="#E0DDD5" roughness={0.85} />
                </mesh>
                <mesh position={[0, 0.058, 0.075]}>
                  <boxGeometry args={[0.12, 0.038, 0.1]} />
                  <meshStandardMaterial color="#FFFFFF" roughness={0.65} />
                </mesh>
              </group>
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

            {/* Compact Sleek Brown Fantasy Backpack with Rounded Flap */}
            <group ref={backpackRef} position={[0, 1.4, -0.17]} scale={0.84}>
              <mesh castShadow>
                <capsuleGeometry args={[0.115, 0.15, 8, 14]} />
                <meshStandardMaterial color="#8B542F" roughness={0.62} />
              </mesh>
              <mesh position={[0, 0.075, -0.015]} scale={[1.12, 0.65, 1.02]} castShadow>
                <sphereGeometry args={[0.13, 14, 12]} />
                <meshStandardMaterial color="#6D3F20" roughness={0.66} />
              </mesh>
              {[-0.1, 0.1].map((sx, si) => (
                <mesh key={si} position={[sx, 0.09, 0.1]} rotation={[0.35, 0, 0]}>
                  <boxGeometry args={[0.035, 0.24, 0.025]} />
                  <meshStandardMaterial color="#593218" roughness={0.74} />
                </mesh>
              ))}
              <mesh position={[0, 0.02, -0.118]}>
                <boxGeometry args={[0.06, 0.06, 0.03]} />
                <meshStandardMaterial color="#F4C542" roughness={0.28} metalness={0.5} />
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
              {/* Sculpted realistic oval cranium + contoured chin/jaw */}
              <mesh scale={[0.98, 1.04, 0.96]} castShadow receiveShadow>
                <sphereGeometry args={[0.205, 32, 32]} />
                <meshStandardMaterial color={SKIN_COLOR} roughness={0.5} />
              </mesh>
              <mesh position={[0, -0.075, 0.03]} scale={[0.82, 0.72, 0.85]} castShadow>
                <sphereGeometry args={[0.175, 24, 20]} />
                <meshStandardMaterial color={SKIN_COLOR} roughness={0.5} />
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

              {/* Glossy Natural Layered Dark Hair (no boxy cylinder!) */}
              <group>
                {/* Rounded glossy crown cap */}
                <mesh position={[0, 0.048, -0.015]} scale={[1.03, 1.06, 1.04]} castShadow>
                  <sphereGeometry args={[0.215, 28, 28, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
                  <meshStandardMaterial color={HAIR_COLOR} roughness={0.38} metalness={0.08} />
                </mesh>
                {/* Natural forehead parting & soft swooping bangs */}
                <mesh position={[-0.085, 0.135, 0.095]} rotation={[0.26, 0.18, 0.44]} castShadow>
                  <capsuleGeometry args={[0.062, 0.14, 8, 14]} />
                  <meshStandardMaterial color={HAIR_COLOR} roughness={0.38} metalness={0.08} />
                </mesh>
                <mesh position={[0.088, 0.142, 0.09]} rotation={[0.24, -0.18, -0.36]} castShadow>
                  <capsuleGeometry args={[0.056, 0.135, 8, 14]} />
                  <meshStandardMaterial color={HAIR_COLOR} roughness={0.38} metalness={0.08} />
                </mesh>

                {/* Sculpted Back Dome + Tapered Layered Flowing Waves (clean from rear view!) */}
                <group ref={hairBackRef} position={[0, -0.01, -0.1]}>
                  <mesh position={[0, 0.01, -0.05]} scale={[1.05, 0.95, 0.72]} castShadow>
                    <sphereGeometry args={[0.19, 24, 20]} />
                    <meshStandardMaterial color={HAIR_COLOR} roughness={0.4} metalness={0.08} />
                  </mesh>
                  {[
                    { x: -0.125, y: -0.22, z: -0.04, r: 0.062, l: 0.34, rz: -0.08, col: HAIR_COLOR },
                    { x: -0.055, y: -0.27, z: -0.065, r: 0.07, l: 0.4, rz: -0.03, col: HAIR_SHADE },
                    { x: 0.02, y: -0.29, z: -0.072, r: 0.072, l: 0.42, rz: 0.02, col: HAIR_COLOR },
                    { x: 0.09, y: -0.25, z: -0.055, r: 0.066, l: 0.37, rz: 0.06, col: HAIR_SHADE },
                    { x: 0.135, y: -0.2, z: -0.03, r: 0.058, l: 0.3, rz: 0.1, col: HAIR_COLOR },
                  ].map((strand, si) => (
                    <mesh
                      key={`back-wave-${si}`}
                      position={[strand.x, strand.y, strand.z]}
                      rotation={[0.09, 0, strand.rz]}
                      castShadow
                    >
                      <capsuleGeometry args={[strand.r, strand.l, 10, 14]} />
                      <meshStandardMaterial color={strand.col} roughness={0.42} metalness={0.07} />
                    </mesh>
                  ))}
                </group>

                {/* Soft front shoulder framing locks */}
                <mesh position={[-0.17, -0.17, 0.035]} rotation={[0.12, 0, -0.09]} castShadow>
                  <capsuleGeometry args={[0.06, 0.3, 10, 14]} />
                  <meshStandardMaterial color={HAIR_COLOR} roughness={0.4} metalness={0.08} />
                </mesh>
                <mesh position={[-0.185, -0.34, 0.075]} rotation={[0.24, 0, -0.1]} castShadow>
                  <capsuleGeometry args={[0.048, 0.18, 10, 14]} />
                  <meshStandardMaterial color={HAIR_SHADE} roughness={0.42} metalness={0.07} />
                </mesh>
                <mesh position={[0.165, -0.16, -0.03]} rotation={[0.08, 0, 0.09]} castShadow>
                  <capsuleGeometry args={[0.054, 0.27, 10, 14]} />
                  <meshStandardMaterial color={HAIR_COLOR} roughness={0.4} metalness={0.08} />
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
