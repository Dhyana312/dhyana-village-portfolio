import { Suspense, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { DESTINATIONS_3D, TRAIL_CURVE, stepJourneySmoothT } from '../data/world3d';
import type { LocationId, VillageLocation } from '../data/houses';
import type { EnvironmentLighting, WeatherCondition } from '../utils/timePhase';
import { VillageTerrain } from './VillageTerrain';
import { WelcomeBoard3D } from './WelcomeBoard3D';
import { DhyanaCharacter3D, type Character3DState } from '../characters/DhyanaCharacter3D';
import { VillageBuildings3D } from '../cottages/VillageBuildings3D';
import { VillageFloraAndCreatures } from './VillageFloraAndCreatures';
import { WeatherEffects3D } from './WeatherEffects3D';

interface CameraRigProps {
  targetT: number;
  reducedMotion: boolean;
  lighting: EnvironmentLighting;
  bgColorRef: React.RefObject<THREE.Color | null>;
  fogRef: React.RefObject<THREE.Fog | null>;
}

function ScrollCameraRig({
  targetT,
  reducedMotion,
  lighting,
  bgColorRef,
  fogRef,
}: CameraRigProps) {
  const { scene, size } = useThree();
  const smoothTRef = useRef(targetT);
  const lookTargetRef = useRef(new THREE.Vector3(-1.6, 2.1, 36.5));
  const sunRef = useRef<THREE.DirectionalLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const sunTargetRef = useRef<THREE.Object3D>(new THREE.Object3D());

  const targetSky = useRef(new THREE.Color());
  const targetFog = useRef(new THREE.Color());
  const targetSun = useRef(new THREE.Color());
  const targetHemiSky = useRef(new THREE.Color());
  const targetHemiGround = useRef(new THREE.Color());

  useEffect(() => {
    const obj = sunTargetRef.current;
    scene.add(obj);
    return () => {
      scene.remove(obj);
    };
  }, [scene]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.08);
    const lerpRate = reducedMotion ? 1 : Math.min(1, dt * 2.5);
    const cam = state.camera;

    const aspect = size.width / Math.max(1, size.height);
    const isNarrow = aspect < 1.35;
    const isShortLandscape = size.height < 520 && aspect >= 1.1;
    const narrowFactor = THREE.MathUtils.clamp((1.35 - aspect) / 0.9, 0, 1);

    // Continuous aspect-aware vertical FOV so narrow portrait, tablet, landscape phone, and ultrawide screens all frame the village cleanly
    let desiredFov = 44;
    if (aspect < 1.5) {
      const targetHorizHalfTan = THREE.MathUtils.lerp(0.646, 0.58, narrowFactor);
      const neededVertHalfTan = targetHorizHalfTan / Math.max(0.4, aspect);
      desiredFov = THREE.MathUtils.clamp(
        THREE.MathUtils.radToDeg(2 * Math.atan(neededVertHalfTan)),
        44,
        68
      );
    } else if (isShortLandscape) {
      desiredFov = 52;
    } else if (aspect > 1.85) {
      desiredFov = THREE.MathUtils.clamp(44 + (aspect - 1.85) * 8, 44, 49);
    }

    if (
      cam instanceof THREE.PerspectiveCamera &&
      Math.abs(cam.fov - desiredFov) > 0.25
    ) {
      cam.fov = desiredFov;
      cam.updateProjectionMatrix();
    }

    smoothTRef.current = stepJourneySmoothT(smoothTRef.current, targetT, dt, reducedMotion);

    const t = Math.max(0, Math.min(1, smoothTRef.current));
    const charPoint = TRAIL_CURVE.getPointAt(t);
    const lookAhead = TRAIL_CURVE.getPointAt(Math.min(1, t + 0.055));

    const openBlend = Math.min(1, t / 0.07);
    const smoothBlend = openBlend * openBlend * (3 - 2 * openBlend);

    // Frame Dhyana inside the Fantasy Cart & the forest village entrance vista cleanly from t = 0
    const openCamX = THREE.MathUtils.lerp(-1.2, -1.6, narrowFactor);
    const openCamY = isShortLandscape
      ? 4.9
      : THREE.MathUtils.lerp(5.6, 4.8, narrowFactor);
    const openCamZ = isShortLandscape
      ? 52.8
      : THREE.MathUtils.lerp(52.4, 56.8, narrowFactor);

    const openLookX = THREE.MathUtils.lerp(0.2, -0.6, narrowFactor);
    const openLookY = THREE.MathUtils.lerp(1.75, 1.95, narrowFactor);
    const openLookZ = THREE.MathUtils.lerp(36.0, 36.8, narrowFactor);

    const desktopTrailX = charPoint.x * 0.55 + lookAhead.x * 0.45;
    const portraitTrailX = charPoint.x * 1.38;
    let trailCamX = isNarrow
      ? THREE.MathUtils.lerp(desktopTrailX, portraitTrailX, narrowFactor)
      : desktopTrailX;
    let trailCamY = isShortLandscape
      ? 5.2
      : THREE.MathUtils.lerp(6.1, 5.3, narrowFactor);
    let trailCamZ =
      charPoint.z +
      (isShortLandscape ? 11.8 : THREE.MathUtils.lerp(11.4, 18.8, narrowFactor));

    let trailLookX = trailCamX;
    let trailLookY = THREE.MathUtils.lerp(1.65, 1.9, narrowFactor);
    let trailLookZ = charPoint.z - 5.0;

    // Cinematic All-House Follow-Camera: smoothly pan toward each cottage's lit porch as Dhyana approaches or stops
    let houseFocusWeight = 0;
    let bestHousePos: [number, number, number] | null = null;
    for (const dest of Object.values(DESTINATIONS_3D)) {
      const dist = Math.abs(t - dest.scrollT);
      if (dist < 0.075) {
        const w = 1 - dist / 0.075;
        const smoothW = w * w * (3 - 2 * w);
        if (smoothW > houseFocusWeight) {
          houseFocusWeight = smoothW;
          bestHousePos = dest.buildingPos;
        }
      }
    }

    if (bestHousePos && houseFocusWeight > 0.01) {
      const houseSideSign = bestHousePos[0] >= 0 ? 1 : -1;
      const sideFactor = 1 - narrowFactor * 0.6;
      // Gently swing camera toward the opposite trail bank to reveal Dhyana's car AND the full 3D cottage
      trailCamX += -houseSideSign * 3.15 * houseFocusWeight * sideFactor;
      trailCamY -= 0.72 * houseFocusWeight * (1 - narrowFactor * 0.5);
      trailCamZ += 0.9 * houseFocusWeight;

      const houseFocalX = THREE.MathUtils.lerp(charPoint.x, bestHousePos[0] * 0.72, 0.56);
      const houseFocalZ = THREE.MathUtils.lerp(charPoint.z - 3.6, bestHousePos[2], 0.45);
      trailLookX = THREE.MathUtils.lerp(trailLookX, houseFocalX, houseFocusWeight);
      trailLookY = THREE.MathUtils.lerp(trailLookY, 2.25, houseFocusWeight * 0.75);
      trailLookZ = THREE.MathUtils.lerp(trailLookZ, houseFocalZ, houseFocusWeight);
    }

    // Subtle living woodland camera drift when idling
    const breathSwayX = reducedMotion ? 0 : Math.sin(state.clock.getElapsedTime() * 0.45) * 0.14;
    const breathSwayY = reducedMotion ? 0 : Math.cos(state.clock.getElapsedTime() * 0.65) * 0.07;

    const desiredPos = new THREE.Vector3(
      THREE.MathUtils.lerp(openCamX, trailCamX, smoothBlend) + breathSwayX * 0.5,
      THREE.MathUtils.lerp(openCamY, trailCamY, smoothBlend) + breathSwayY,
      THREE.MathUtils.lerp(openCamZ, trailCamZ, smoothBlend)
    );
    const desiredLook = new THREE.Vector3(
      THREE.MathUtils.lerp(openLookX, trailLookX, smoothBlend),
      THREE.MathUtils.lerp(openLookY, trailLookY, smoothBlend),
      THREE.MathUtils.lerp(openLookZ, trailLookZ, smoothBlend)
    );

    if (reducedMotion) {
      cam.position.copy(desiredPos);
      lookTargetRef.current.copy(desiredLook);
    } else {
      cam.position.lerp(desiredPos, Math.min(1, dt * 6));
      lookTargetRef.current.lerp(desiredLook, Math.min(1, dt * 6));
    }
    cam.lookAt(lookTargetRef.current);

    // Smoothly transition sky, fog, and sun/ambient colors with local time & weather
    targetSky.current.set(lighting.skyColor);
    targetFog.current.set(lighting.fogColor);
    targetSun.current.set(lighting.sunColor);
    targetHemiSky.current.set(lighting.hemiSkyColor);
    targetHemiGround.current.set(lighting.hemiGroundColor);

    if (bgColorRef.current) {
      bgColorRef.current.lerp(targetSky.current, lerpRate);
    }
    if (fogRef.current) {
      fogRef.current.color.lerp(targetFog.current, lerpRate);
      fogRef.current.near = THREE.MathUtils.lerp(fogRef.current.near, lighting.fogNear, lerpRate);
      fogRef.current.far = THREE.MathUtils.lerp(fogRef.current.far, lighting.fogFar, lerpRate);
    }

    if (hemiRef.current) {
      hemiRef.current.color.lerp(targetHemiSky.current, lerpRate);
      hemiRef.current.groundColor.lerp(targetHemiGround.current, lerpRate);
      hemiRef.current.intensity = THREE.MathUtils.lerp(
        hemiRef.current.intensity,
        lighting.hemiIntensity,
        lerpRate
      );
    }

    if (sunRef.current) {
      sunRef.current.color.lerp(targetSun.current, lerpRate);
      sunRef.current.intensity = THREE.MathUtils.lerp(
        sunRef.current.intensity,
        lighting.sunIntensity,
        lerpRate
      );
      sunRef.current.position.set(
        charPoint.x + lighting.sunPosition[0],
        lighting.sunPosition[1],
        charPoint.z + lighting.sunPosition[2]
      );
      sunTargetRef.current.position.set(charPoint.x, 0, charPoint.z - 4);
      sunRef.current.target = sunTargetRef.current;
      sunTargetRef.current.updateMatrixWorld();
    }
  });

  return (
    <>
      <hemisphereLight
        ref={hemiRef}
        args={[lighting.hemiSkyColor, lighting.hemiGroundColor, lighting.hemiIntensity]}
      />
      <directionalLight
        ref={sunRef}
        position={[24, 34, 52]}
        intensity={lighting.sunIntensity}
        color={lighting.sunColor}
        castShadow
        shadow-mapSize={[1536, 1536]}
        shadow-camera-left={-26}
        shadow-camera-right={26}
        shadow-camera-top={26}
        shadow-camera-bottom={-26}
        shadow-camera-near={2}
        shadow-camera-far={95}
        shadow-bias={-0.0005}
      />
    </>
  );
}

interface VillageScene3DProps {
  scrollT: number;
  hasStartedJourney: boolean;
  isReturningToStart?: boolean;
  isScrolling: boolean;
  scrollDirection: 1 | -1;
  actionState: Character3DState;
  nearbyId: LocationId | null;
  activeId: LocationId | null;
  visitedIds: LocationId[];
  collectedStars: string[];
  isMobile: boolean;
  reducedMotion: boolean;
  weatherCondition: WeatherCondition;
  windSpeedKmh: number;
  lighting: EnvironmentLighting;
  onSelectLocation: (loc: VillageLocation) => void;
  onCollectStar: (id: string) => void;
  onCuteChirp: () => void;
  onStartRide?: () => void;
  onReady: () => void;
}

function SceneReadyNotifier({ onReady }: { onReady: () => void }) {
  useEffect(() => {
    const id = window.setTimeout(onReady, 900);
    return () => window.clearTimeout(id);
  }, [onReady]);
  return null;
}

export function VillageScene3D({
  scrollT,
  hasStartedJourney,
  isReturningToStart = false,
  isScrolling,
  scrollDirection,
  actionState,
  nearbyId,
  activeId,
  visitedIds,
  collectedStars,
  isMobile,
  reducedMotion,
  weatherCondition,
  windSpeedKmh,
  lighting,
  onSelectLocation,
  onCollectStar,
  onCuteChirp,
  onStartRide,
  onReady,
}: VillageScene3DProps) {
  const bgColorRef = useRef<THREE.Color | null>(null);
  const fogRef = useRef<THREE.Fog | null>(null);
  const liveCarTRef = useRef(scrollT);

  const showButterflies =
    (weatherCondition === 'sunny' || weatherCondition === 'partly-cloudy') &&
    lighting.phase !== 'night' &&
    lighting.phase !== 'evening';

    const aspectRatio = typeof window !== 'undefined' ? window.innerWidth / Math.max(1, window.innerHeight) : 1.5;
    const initialFov = aspectRatio < 1.0 ? 64 : 44;

    return (
    <Canvas
      shadows
      dpr={isMobile ? [1, 1.5] : [1, 2]}
      gl={{
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.05,
      }}
      camera={{ fov: initialFov, near: 0.5, far: 260, position: [-1.8, 6.2, 53.5] }}
      style={{ touchAction: 'pan-y' }}
      className="h-full w-full"
    >
      <color ref={bgColorRef} attach="background" args={[lighting.skyColor]} />
      <fog ref={fogRef} attach="fog" args={[lighting.fogColor, lighting.fogNear, lighting.fogFar]} />

      <Suspense fallback={null}>
        <ScrollCameraRig
          targetT={scrollT}
          reducedMotion={reducedMotion}
          lighting={lighting}
          bgColorRef={bgColorRef}
          fogRef={fogRef}
        />

        <VillageTerrain
          wetness={lighting.wetness}
          cloudTint={lighting.cloudTint}
          cloudOpacity={lighting.cloudOpacity}
          lanternGlow={lighting.lanternGlow}
        />
        <WelcomeBoard3D
          reducedMotion={reducedMotion}
          lanternGlow={lighting.lanternGlow}
          scrollT={scrollT}
          hasStartedJourney={hasStartedJourney}
          isReturningToStart={isReturningToStart}
          scrollDirection={scrollDirection}
          liveCarTRef={liveCarTRef}
        />

        <DhyanaCharacter3D
          targetT={scrollT}
          hasStartedJourney={hasStartedJourney}
          isScrolling={isScrolling}
          scrollDirection={scrollDirection}
          actionState={actionState}
          reducedMotion={reducedMotion}
          headlightsOn={lighting.lanternGlow > 0.3}
          onStartRide={onStartRide}
          onProgressSample={(actualT) => {
            liveCarTRef.current = actualT;
          }}
        />

        <VillageBuildings3D
          nearbyId={nearbyId}
          activeId={activeId}
          visitedIds={visitedIds}
          windowGlow={lighting.windowGlow}
          lanternGlow={lighting.lanternGlow}
          reducedMotion={reducedMotion}
          onSelectLocation={onSelectLocation}
          onFountainSplash={onCuteChirp}
        />

        <VillageFloraAndCreatures
          reducedMotion={reducedMotion}
          windSpeedKmh={windSpeedKmh}
          showButterflies={showButterflies}
          lanternGlow={lighting.lanternGlow}
          timePhase={lighting.phase}
          collectedStars={collectedStars}
          onCollectStar={onCollectStar}
          onCuteChirp={onCuteChirp}
        />

        <WeatherEffects3D
          scrollT={scrollT}
          condition={weatherCondition}
          windSpeedKmh={windSpeedKmh}
          lighting={lighting}
          reducedMotion={reducedMotion}
        />

        <SceneReadyNotifier onReady={onReady} />
      </Suspense>
    </Canvas>
  );
}
