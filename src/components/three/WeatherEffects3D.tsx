import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { TRAIL_CURVE } from '../../data/world3d';
import type { EnvironmentLighting, WeatherCondition } from '../../utils/timePhase';

interface WeatherEffects3DProps {
  scrollT: number;
  condition: WeatherCondition;
  windSpeedKmh: number;
  lighting: EnvironmentLighting;
  reducedMotion: boolean;
}

const MAX_RAIN = 460;
const MAX_SNOW = 260;
const MAX_FIREFLIES = 32;
const MAX_WIND_LEAVES = 28;
const STAR_COUNT = 160;

export function WeatherEffects3D({
  scrollT,
  condition,
  windSpeedKmh,
  lighting,
  reducedMotion,
}: WeatherEffects3DProps) {
  const rainRef = useRef<THREE.InstancedMesh>(null);
  const snowRef = useRef<THREE.InstancedMesh>(null);
  const fireflyRef = useRef<THREE.InstancedMesh>(null);
  const leafRef = useRef<THREE.InstancedMesh>(null);
  const lightningLightRef = useRef<THREE.PointLight>(null);
  const skyGroupRef = useRef<THREE.Group>(null);
  const rippleGroupRef = useRef<THREE.Group>(null);

  const isRaining = condition === 'rain' || condition === 'thunderstorm';
  const isStorm = condition === 'thunderstorm';
  const isSnowing = condition === 'snow';
  const isWindy = windSpeedKmh >= 18;

  const dummy = useMemo(() => new THREE.Object3D(), []);

  const particles = useMemo(() => {
    const rand = (s: number) => {
      const v = Math.sin(s * 17.31 + 43.17) * 43758.5453;
      return v - Math.floor(v);
    };

    const rain = Array.from({ length: MAX_RAIN }).map((_, i) => ({
      ox: (rand(i * 1.3) - 0.5) * 32,
      oy: rand(i * 2.1) * 18,
      oz: (rand(i * 3.7) - 0.5) * 34,
      speed: 17 + rand(i * 4.3) * 8,
    }));

    const snow = Array.from({ length: MAX_SNOW }).map((_, i) => ({
      ox: (rand(i * 5.1) - 0.5) * 32,
      oy: rand(i * 6.7) * 16,
      oz: (rand(i * 7.3) - 0.5) * 34,
      speed: 2.2 + rand(i * 8.9) * 1.6,
      phase: rand(i * 9.7) * Math.PI * 2,
    }));

    const fireflies = Array.from({ length: MAX_FIREFLIES }).map((_, i) => ({
      ox: (rand(i * 11.1) - 0.5) * 26,
      oy: 0.7 + rand(i * 12.3) * 2.4,
      oz: 40 - rand(i * 13.9) * 124,
      phase: rand(i * 14.7) * Math.PI * 2,
    }));

    const leaves = Array.from({ length: MAX_WIND_LEAVES }).map((_, i) => ({
      ox: (rand(i * 15.1) - 0.5) * 26,
      oy: 0.8 + rand(i * 16.3) * 4.5,
      oz: (rand(i * 17.9) - 0.5) * 30,
      phase: rand(i * 18.7) * Math.PI * 2,
    }));

    const stars = Array.from({ length: STAR_COUNT }).map((_, i) => {
      const theta = rand(i * 21.1) * Math.PI * 2;
      const phi = rand(i * 22.3) * Math.PI * 0.42;
      const r = 75;
      return {
        x: Math.sin(phi) * Math.cos(theta) * r,
        y: Math.cos(phi) * r,
        z: Math.sin(phi) * Math.sin(theta) * r,
        s: 0.14 + rand(i * 23.7) * 0.18,
      };
    });

    return { rain, snow, fireflies, leaves, stars };
  }, []);

  const puddleSpots = useMemo(() => {
    return [0.1, 0.22, 0.34, 0.48, 0.62, 0.76, 0.89].map((t, i) => {
      const p = TRAIL_CURVE.getPointAt(t);
      return {
        x: p.x + (i % 2 === 0 ? 0.6 : -0.6),
        z: p.z,
        phase: i * 0.8,
      };
    });
  }, []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const charPt = TRAIL_CURVE.getPointAt(Math.max(0, Math.min(1, scrollT)));

    if (skyGroupRef.current) {
      skyGroupRef.current.position.set(charPt.x, 0, charPt.z - 25);
    }

    if (rainRef.current && isRaining) {
      const activeCount = isStorm ? MAX_RAIN : 280;
      const windTilt = Math.min(0.28, windSpeedKmh * 0.006);
      for (let i = 0; i < MAX_RAIN; i++) {
        if (i >= activeCount) {
          dummy.scale.setScalar(0);
          dummy.updateMatrix();
          rainRef.current.setMatrixAt(i, dummy.matrix);
          continue;
        }
        const p = particles.rain[i];
        const y = reducedMotion
          ? (p.oy % 16) + 0.5
          : ((p.oy - t * p.speed) % 16 + 16) % 16 + 0.2;
        dummy.position.set(charPt.x + p.ox + (16 - y) * windTilt, y, charPt.z + p.oz - 4);
        dummy.rotation.set(0, 0, -windTilt);
        dummy.scale.set(1, isStorm ? 1.35 : 1.0, 1);
        dummy.updateMatrix();
        rainRef.current.setMatrixAt(i, dummy.matrix);
      }
      rainRef.current.instanceMatrix.needsUpdate = true;
    }

    if (rippleGroupRef.current && isRaining && !reducedMotion) {
      rippleGroupRef.current.children.forEach((child, idx) => {
        const phase = (t * 1.4 + puddleSpots[idx].phase) % 1;
        const s = 0.35 + phase * 1.15;
        child.scale.set(s, s, 1);
        const mesh = child as THREE.Mesh;
        const mat = mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = (1 - phase) * 0.55;
      });
    }

    if (lightningLightRef.current) {
      if (isStorm && !reducedMotion) {
        const cycle = t % 6.4;
        const flash =
          (cycle > 4.2 && cycle < 4.32) || (cycle > 4.38 && cycle < 4.48)
            ? 8.5
            : 0;
        lightningLightRef.current.position.set(charPt.x + 8, 22, charPt.z - 12);
        lightningLightRef.current.intensity = flash;
      } else {
        lightningLightRef.current.intensity = 0;
      }
    }

    if (snowRef.current && isSnowing) {
      for (let i = 0; i < MAX_SNOW; i++) {
        const p = particles.snow[i];
        const y = reducedMotion
          ? (p.oy % 15) + 0.4
          : ((p.oy - t * p.speed) % 15 + 15) % 15 + 0.2;
        const driftX = reducedMotion ? 0 : Math.sin(t * 1.1 + p.phase) * 0.9;
        dummy.position.set(charPt.x + p.ox + driftX, y, charPt.z + p.oz - 4);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        snowRef.current.setMatrixAt(i, dummy.matrix);
      }
      snowRef.current.instanceMatrix.needsUpdate = true;
    }

    if (fireflyRef.current && lighting.firefliesOpacity > 0.05) {
      for (let i = 0; i < MAX_FIREFLIES; i++) {
        const p = particles.fireflies[i];
        const dx = reducedMotion ? 0 : Math.sin(t * 0.9 + p.phase) * 1.1;
        const dy = reducedMotion ? 0 : Math.cos(t * 1.3 + p.phase) * 0.35;
        const pulse = reducedMotion ? 1 : 0.65 + Math.sin(t * 3.8 + p.phase) * 0.45;
        dummy.position.set(p.ox + dx, p.oy + dy, p.oz);
        dummy.scale.setScalar(pulse * lighting.firefliesOpacity);
        dummy.updateMatrix();
        fireflyRef.current.setMatrixAt(i, dummy.matrix);
      }
      fireflyRef.current.instanceMatrix.needsUpdate = true;
    }

    if (leafRef.current && isWindy && !reducedMotion) {
      const windMul = Math.min(2.2, windSpeedKmh / 18);
      for (let i = 0; i < MAX_WIND_LEAVES; i++) {
        const p = particles.leaves[i];
        const x = ((p.ox + t * 4.5 * windMul) % 28 + 28) % 28 - 14 + charPt.x;
        const y = p.oy + Math.sin(t * 2.2 + p.phase) * 0.8;
        dummy.position.set(x, y, charPt.z + p.oz - 4);
        dummy.rotation.set(t * 2 + p.phase, t * 1.6, p.phase);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        leafRef.current.setMatrixAt(i, dummy.matrix);
      }
      leafRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      {/* Night Moon & Twinkling Stars */}
      <group ref={skyGroupRef}>
        {lighting.moonOpacity > 0.05 && (
          <mesh position={[-22, 34, -46]}>
            <sphereGeometry args={[3.4, 18, 18]} />
            <meshBasicMaterial
              color="#FFF6D6"
              transparent
              opacity={lighting.moonOpacity}
            />
          </mesh>
        )}

        {lighting.starsOpacity > 0.05 &&
          particles.stars.map((st, idx) => (
            <mesh key={idx} position={[st.x, st.y, st.z]}>
              <octahedronGeometry args={[st.s, 0]} />
              <meshBasicMaterial
                color="#FFF8E2"
                transparent
                opacity={lighting.starsOpacity * 0.9}
              />
            </mesh>
          ))}
      </group>

      {/* Rain Particles + Wet Puddle Ripples */}
      {isRaining && (
        <>
          <instancedMesh
            ref={rainRef}
            args={[undefined, undefined, MAX_RAIN]}
            frustumCulled={false}
          >
            <cylinderGeometry args={[0.018, 0.018, 0.72, 4]} />
            <meshBasicMaterial color="#CBE8FF" transparent opacity={0.68} />
          </instancedMesh>

          <group ref={rippleGroupRef}>
            {puddleSpots.map((ps, idx) => (
              <mesh
                key={idx}
                position={[ps.x, 0.075, ps.z]}
                rotation={[-Math.PI / 2, 0, 0]}
              >
                <ringGeometry args={[0.35, 0.5, 18]} />
                <meshBasicMaterial color="#E1F4FF" transparent opacity={0.45} />
              </mesh>
            ))}
          </group>
        </>
      )}

      <pointLight
        ref={lightningLightRef}
        intensity={0}
        distance={110}
        color="#DCEBFF"
      />

      {isSnowing && (
        <instancedMesh
          ref={snowRef}
          args={[undefined, undefined, MAX_SNOW]}
          frustumCulled={false}
        >
          <dodecahedronGeometry args={[0.095, 0]} />
          <meshBasicMaterial color="#FFFFFF" transparent opacity={0.9} />
        </instancedMesh>
      )}

      {lighting.firefliesOpacity > 0.05 && (
        <instancedMesh
          ref={fireflyRef}
          args={[undefined, undefined, MAX_FIREFLIES]}
          frustumCulled={false}
        >
          <sphereGeometry args={[0.085, 6, 6]} />
          <meshBasicMaterial color="#E2FF70" />
        </instancedMesh>
      )}

      {isWindy && (
        <instancedMesh
          ref={leafRef}
          args={[undefined, undefined, MAX_WIND_LEAVES]}
          frustumCulled={false}
        >
          <boxGeometry args={[0.2, 0.03, 0.12]} />
          <meshBasicMaterial color="#4AC264" />
        </instancedMesh>
      )}
    </group>
  );
}
