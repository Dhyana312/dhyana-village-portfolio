import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Cloud } from '@react-three/drei';
import {
  BRIDGE_HALF_SPAN,
  BRIDGE_INFO,
  DESTINATIONS_3D,
  RIVER_CURVE,
  TRAIL_CURVE,
  distanceToRiver,
  distanceToTrail,
  getBridgeArchY,
  getTerrainHeight,
} from '../data/world3d';
import { getWoodlandTextures } from './woodlandTextures';
import { NaturalFlower3D, type BotanicalVariety } from './NaturalFlower3D';

interface VillageTerrainProps {
  wetness?: number;
  cloudTint?: string;
  cloudOpacity?: number;
  lanternGlow?: number;
}

/**
 * Wide rolling 3D meadow terrain, continuous cobblestone road, storybook arched wooden bridge,
 * long horizon-to-horizon winding river (matching Photo 3 so it never appears cut off),
 * smooth boulders, distant misty mountain peaks, ponds, and sky clouds.
 */
export function VillageTerrain({
  wetness = 0,
  cloudTint = '#FFFDF8',
  cloudOpacity = 0.75,
  lanternGlow = 0.2,
}: VillageTerrainProps) {
  const textures = useMemo(() => getWoodlandTextures(), []);
  const pond1Ref = useRef<THREE.Mesh>(null);
  const pond2Ref = useRef<THREE.Mesh>(null);
  const streamSurfaceRef = useRef<THREE.Mesh>(null);
  const rippleGroupRef = useRef<THREE.Group>(null);

  const terrainGeometry = useMemo(() => {
    const width = 250;
    const depth = 230;
    const segX = 108;
    const segZ = 102;
    const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, 0, -24);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);

    const meadowColor = new THREE.Color('#3BA84F');
    const forestColor = new THREE.Color('#237B39');
    const sunlitColor = new THREE.Color('#5BC25E');
    const olivePatch = new THREE.Color('#4A9F45');
    const bankTint = new THREE.Color('#7C9658');

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      let y = getTerrainHeight(x, z);

      // Carve a natural river gorge all along RIVER_CURVE across valley and side hills
      const distRiver = distanceToRiver(x, z);
      const valleyWeight = Math.abs(x) > 19 ? 1.0 : 0.48;
      if (distRiver < 4.6) {
        const bankNorm = Math.cos((distRiver / 4.6) * Math.PI) * 0.5 + 0.5;
        y = Math.min(y, Math.max(0, y - bankNorm * 4.5 * valleyWeight)) - bankNorm * 0.48;
      }

      pos.setY(i, y);

      const c = new THREE.Color().copy(meadowColor);
      if (distRiver < 4.4) {
        c.lerp(bankTint, 0.5);
      } else if (y > 1.2) {
        c.lerp(forestColor, Math.min(0.85, (y - 1.2) / 4.5));
      } else {
        const patch = Math.sin(x * 0.24) * Math.cos(z * 0.21);
        if (patch > 0.28) c.lerp(sunlitColor, 0.48);
        else if (patch > 0.05) c.lerp(olivePatch, 0.25);
        else if (patch < -0.32) c.lerp(forestColor, 0.38);
      }

      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, []);

  const { riverBedGeo, riverWaterGeo, riverShimmers, longBankRocks, longStreamStones, sideBridge } = useMemo(() => {
    const samples = 160;
    const bedHalfW = 3.9;
    const waterHalfW = 3.15;

    const bedPos: number[] = [];
    const bedIdx: number[] = [];
    const waterPos: number[] = [];
    const waterIdx: number[] = [];
    const shimmers: { pos: [number, number, number]; rotY: number; len: number }[] = [];
    const bRocks: { pos: [number, number, number]; scale: [number, number, number]; rot: number; color: string }[] = [];
    const sStones: { pos: [number, number, number]; scale: [number, number, number]; color: string }[] = [];
    const rockColors = ['#9A988E', '#83817A', '#B2ABA0', '#75746C'];

    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const pt = RIVER_CURVE.getPointAt(t);
      const tan = RIVER_CURVE.getTangentAt(t).normalize();
      const perp = new THREE.Vector3(-tan.z, 0, tan.x).normalize();

      const bl = pt.clone().addScaledVector(perp, -bedHalfW);
      const br = pt.clone().addScaledVector(perp, bedHalfW);
      bedPos.push(bl.x, -0.24, bl.z, br.x, -0.24, br.z);

      const wl = pt.clone().addScaledVector(perp, -waterHalfW);
      const wr = pt.clone().addScaledVector(perp, waterHalfW);
      waterPos.push(wl.x, -0.04, wl.z, wr.x, -0.04, wr.z);

      if (i < samples) {
        const b = i * 2;
        bedIdx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3);
        waterIdx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3);
      }

      if (i % 7 === 0 && i > 4 && i < samples - 4) {
        const lat = ((i % 3) - 1) * 0.95;
        const sp = pt.clone().addScaledVector(perp, lat);
        shimmers.push({
          pos: [sp.x, -0.015, sp.z],
          rotY: Math.atan2(tan.x, tan.z),
          len: 1.4 + (i % 2) * 0.6,
        });
      }

      const distToBridge = Math.hypot(pt.x - BRIDGE_INFO.pos.x, pt.z - BRIDGE_INFO.pos.z);
      // Scatter shoreline rocks along the curving river outside the wooden bridge deck and trail
      if (i % 4 === 0 && distToBridge > 4.2 && Math.abs(pt.x) < 92) {
        const side = i % 8 === 0 ? 1 : -1;
        const rp = pt.clone().addScaledVector(perp, side * (3.1 + (i % 3) * 0.35));
        if (distanceToTrail(rp.x, rp.z) > 3.6) {
          const sc = 0.52 + (i % 4) * 0.12;
          bRocks.push({
            pos: [rp.x, getTerrainHeight(rp.x, rp.z) + sc * 0.18, rp.z],
            scale: [sc * 1.25, sc * 0.72, sc],
            rot: (i * 0.8) % Math.PI,
            color: rockColors[i % rockColors.length],
          });
        }
      }

      // Natural smooth stream stones along the riverbed & shorelines (no flowers inside the river)
      if (i % 7 === 0 && distToBridge > 4.8 && Math.abs(pt.x) < 75) {
        const lat = (i % 2 === 0 ? 1 : -1) * (0.65 + (i % 3) * 0.48);
        const sp = pt.clone().addScaledVector(perp, lat);
        sStones.push({
          pos: [sp.x, -0.025, sp.z],
          scale: [0.56 + (i % 3) * 0.14, 0.2, 0.44 + (i % 2) * 0.08],
          color: rockColors[(i + 1) % rockColors.length],
        });
      }
    }

    // Secondary distant rustic footbridge spanning west bend (adds storybook depth!)
    const sbPt = RIVER_CURVE.getPointAt(0.39);
    const sbTan = RIVER_CURVE.getTangentAt(0.39).normalize();
    const sBridge = {
      pos: [sbPt.x, 0, sbPt.z] as [number, number, number],
      rotY: Math.atan2(-sbTan.z, sbTan.x),
    };

    const rBed = new THREE.BufferGeometry();
    rBed.setAttribute('position', new THREE.Float32BufferAttribute(bedPos, 3));
    rBed.setIndex(bedIdx);
    rBed.computeVertexNormals();

    const rWater = new THREE.BufferGeometry();
    rWater.setAttribute('position', new THREE.Float32BufferAttribute(waterPos, 3));
    rWater.setIndex(waterIdx);
    rWater.computeVertexNormals();

    return {
      riverBedGeo: rBed,
      riverWaterGeo: rWater,
      riverShimmers: shimmers,
      longBankRocks: bRocks,
      longStreamStones: sStones,
      sideBridge: sBridge,
    };
  }, []);

  const { roadGeo, borderGeo, cobblestones, roadCurbStones, countrysideFences } = useMemo(() => {
    const samples = 240;
    const halfWidth = 2.28;
    const borderHalfWidth = 2.75;

    const roadPositions: number[] = [];
    const roadIndices: number[] = [];
    const borderPositions: number[] = [];
    const borderIndices: number[] = [];
    const stones: {
      pos: [number, number, number];
      rotY: number;
      scale: [number, number, number];
      color: string;
    }[] = [];
    const curbs: {
      pos: [number, number, number];
      rotY: number;
      scale: [number, number, number];
      color: string;
    }[] = [];
    const fences: {
      pos: [number, number, number];
      rotY: number;
    }[] = [];
    const stoneColors = ['#D9CBB2', '#C4B59A', '#E2D6BE', '#B6A68D'];
    const curbColors = ['#A2988A', '#8E8477', '#B3A898', '#7F766B'];
    const destPoints = Object.values(DESTINATIONS_3D).map((d) => d.porchPos);

    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const pt = TRAIL_CURVE.getPointAt(t);
      const tan = TRAIL_CURVE.getTangentAt(t).normalize();
      const perp = new THREE.Vector3(-tan.z, 0, tan.x).normalize();

      const distToBridge = Math.hypot(pt.x - BRIDGE_INFO.pos.x, pt.z - BRIDGE_INFO.pos.z);
      const onBridgeApproach = distToBridge < BRIDGE_HALF_SPAN - 0.15;
      const liftY = onBridgeApproach ? getBridgeArchY(distToBridge) * 0.1 : 0;

      const l = pt.clone().addScaledVector(perp, -halfWidth);
      const r = pt.clone().addScaledVector(perp, halfWidth);
      roadPositions.push(l.x, 0.065 + liftY, l.z, r.x, 0.065 + liftY, r.z);

      const bl = pt.clone().addScaledVector(perp, -borderHalfWidth);
      const br = pt.clone().addScaledVector(perp, borderHalfWidth);
      borderPositions.push(bl.x, 0.04 + liftY, bl.z, br.x, 0.04 + liftY, br.z);

      if (i < samples) {
        const base = i * 2;
        roadIndices.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
        borderIndices.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
      }

      if (i % 3 === 0 && distToBridge > BRIDGE_HALF_SPAN + 0.1) {
        const lateral = ((i * 7) % 5 - 2) * 0.48;
        const sPos = pt.clone().addScaledVector(perp, lateral);
        stones.push({
          pos: [sPos.x, 0.072, sPos.z],
          rotY: (i * 0.7) % Math.PI,
          scale: [0.54 + (i % 3) * 0.12, 0.04, 0.42 + ((i + 1) % 2) * 0.12],
          color: stoneColors[i % stoneColors.length],
        });
      }

      // Natural stone edge curbs along both verges outside bridge
      if (i % 2 === 0 && distToBridge > BRIDGE_HALF_SPAN + 0.4) {
        const side = i % 4 === 0 ? 1 : -1;
        const cp = pt.clone().addScaledVector(perp, side * (halfWidth + 0.25));
        curbs.push({
          pos: [cp.x, 0.09, cp.z],
          rotY: Math.atan2(tan.x, tan.z) + (i % 3) * 0.25,
          scale: [0.36 + (i % 2) * 0.12, 0.14, 0.48 + (i % 3) * 0.1],
          color: curbColors[i % curbColors.length],
        });
      }

      // Split-rail countryside wooden fence sections along scenic open bends
      if (
        i % 14 === 5 &&
        distToBridge > BRIDGE_HALF_SPAN + 3.2 &&
        t > 0.06 &&
        t < 0.96
      ) {
        const side = (Math.floor(i / 14) % 2 === 0) ? 1 : -1;
        const fp = pt.clone().addScaledVector(perp, side * 3.6);
        const nearDest = destPoints.some(
          ([px, , pz]) => Math.hypot(fp.x - px, fp.z - pz) < 6.0
        );
        if (!nearDest && distanceToRiver(fp.x, fp.z) > 4.8 && distanceToTrail(fp.x, fp.z) > 3.1) {
          fences.push({
            pos: [fp.x, getTerrainHeight(fp.x, fp.z), fp.z],
            rotY: Math.atan2(tan.x, tan.z),
          });
        }
      }
    }

    const rGeo = new THREE.BufferGeometry();
    rGeo.setAttribute('position', new THREE.Float32BufferAttribute(roadPositions, 3));
    rGeo.setIndex(roadIndices);
    rGeo.computeVertexNormals();

    const bGeo = new THREE.BufferGeometry();
    bGeo.setAttribute('position', new THREE.Float32BufferAttribute(borderPositions, 3));
    bGeo.setIndex(borderIndices);
    bGeo.computeVertexNormals();

    return {
      roadGeo: rGeo,
      borderGeo: bGeo,
      cobblestones: stones,
      roadCurbStones: curbs,
      countrysideFences: fences,
    };
  }, []);

  // Precompute arched wooden bridge planks, side stringers, curved handrail segments & posts
  const bridgeParts = useMemo(() => {
    const plankCount = 18;
    const planks: { z: number; y: number; pitch: number; color: string }[] = [];
    const plankPalette = ['#C88547', '#BD7B3E', '#D19152', '#B27239'];

    for (let i = 0; i < plankCount; i++) {
      const frac = -1 + (2 * (i + 0.5)) / plankCount;
      const z = frac * (BRIDGE_HALF_SPAN - 0.12);
      const y = getBridgeArchY(z);
      const yPrev = getBridgeArchY(z - 0.12);
      const yNext = getBridgeArchY(z + 0.12);
      const pitch = Math.atan2(yNext - yPrev, 0.24);
      planks.push({
        z,
        y,
        pitch,
        color: plankPalette[i % plankPalette.length],
      });
    }

    const railSteps = 14;
    const railSegments: { z: number; y: number; pitch: number; len: number }[] = [];
    for (let i = 0; i < railSteps; i++) {
      const z1 = -BRIDGE_HALF_SPAN + (i / railSteps) * (BRIDGE_HALF_SPAN * 2);
      const z2 = -BRIDGE_HALF_SPAN + ((i + 1) / railSteps) * (BRIDGE_HALF_SPAN * 2);
      const y1 = getBridgeArchY(z1);
      const y2 = getBridgeArchY(z2);
      const dz = z2 - z1;
      const dy = y2 - y1;
      railSegments.push({
        z: (z1 + z2) / 2,
        y: (y1 + y2) / 2,
        pitch: Math.atan2(dy, dz),
        len: Math.hypot(dz, dy) + 0.06,
      });
    }

    const postZValues = [-3.65, -1.25, 1.25, 3.65];
    const posts = postZValues.map((z) => ({
      z,
      y: getBridgeArchY(z),
    }));

    return { planks, railSegments, posts };
  }, []);

  // Sculpted 3D Dolomites Alpine Mountain Massif + Forested Foothill Ridges (matching uploaded alpine photo)
  const { dolomiteMountainGeo, alpineFoothillsGeo } = useMemo(() => {
    // 1. Towering Jagged Dolomite Peaks & Scree Slopes along back horizon (x = -148..+148, z = -156..-108)
    const mGeo = new THREE.PlaneGeometry(296, 52, 136, 26);
    mGeo.rotateX(-Math.PI / 2);
    mGeo.translate(0, 0, -134);

    const mPos = mGeo.attributes.position;
    const mCol = new Float32Array(mPos.count * 3);

    // Asymmetric Dolomite peak spires matching photo skyline (left grand massif, central notch, sawtooth right towers)
    const peaks = [
      { cx: -115, w: 18, h: 38 },
      { cx: -86, w: 14, h: 49 },
      { cx: -60, w: 17, h: 44 },
      { cx: -32, w: 15, h: 52 },
      { cx: -6, w: 14, h: 32 },
      { cx: 18, w: 12, h: 43 },
      { cx: 40, w: 11, h: 48 },
      { cx: 62, w: 12, h: 45 },
      { cx: 86, w: 14, h: 47 },
      { cx: 116, w: 18, h: 37 },
    ];

    const cScree = new THREE.Color('#B4BEC7');
    const cCliff = new THREE.Color('#6D7987');
    const cDeepCliff = new THREE.Color('#4B5764');
    const cSunPeak = new THREE.Color('#97A4B2');
    const tmpCol = new THREE.Color();

    for (let i = 0; i < mPos.count; i++) {
      const x = mPos.getX(i);
      const z = mPos.getZ(i);
      // z runs from -160 (back) to -108 (front valley apron)
      const zFrac = THREE.MathUtils.clamp((z - -160) / 52, 0, 1);
      // Ridge crest peaks around z = -140 (zFrac ~ 0.38) and slopes cleanly forward/backward
      const depthEnv = Math.sin(zFrac * Math.PI);
      const frontScreeBias = THREE.MathUtils.clamp(1 - Math.abs(zFrac - 0.42) / 0.56, 0, 1);

      let peakH = 8;
      for (const pk of peaks) {
        const d = Math.abs(x - pk.cx) / pk.w;
        if (d < 1.8) {
          peakH = Math.max(peakH, pk.h * Math.exp(-d * d * 0.92));
        }
      }

      // Sharp jagged alpine ridges + vertical limestone gullies
      const sawtooth =
        (1 - Math.abs(Math.sin(x * 0.145 + 0.4))) * 7.2 +
        (1 - Math.abs(Math.sin(x * 0.31 - z * 0.08))) * 3.4;
      const gully = Math.sin(x * 0.52 + z * 0.18) * 1.9 * (1 - zFrac * 0.5);
      const y = Math.max(0, (peakH + sawtooth + gully) * Math.pow(depthEnv, 0.72) * (0.45 + 0.55 * frontScreeBias) - 1.5);
      mPos.setY(i, y);

      const rel = THREE.MathUtils.clamp(y / 44, 0, 1);
      if (zFrac > 0.68 || rel < 0.32) {
        // Pale scree & talus chutes sweeping down into foothills
        tmpCol.copy(cScree).lerp(cCliff, THREE.MathUtils.clamp((rel - 0.12) * 1.8, 0, 0.65));
      } else if (rel > 0.72) {
        tmpCol.copy(cCliff).lerp(cSunPeak, (rel - 0.72) * 2.5);
      } else {
        const fluteShade = Math.sin(x * 0.42 + z * 0.2) * 0.5 + 0.5;
        tmpCol.copy(cDeepCliff).lerp(cCliff, fluteShade * 0.85);
      }
      mCol[i * 3] = tmpCol.r;
      mCol[i * 3 + 1] = tmpCol.g;
      mCol[i * 3 + 2] = tmpCol.b;
    }
    mGeo.setAttribute('color', new THREE.BufferAttribute(mCol, 3));
    mGeo.computeVertexNormals();

    // 2. Fore-Alpine Pine Forest Foothills Sweeping Left & Right In Front of the Peaks (matching photo)
    const fGeo = new THREE.PlaneGeometry(250, 44, 110, 20);
    fGeo.rotateX(-Math.PI / 2);
    fGeo.translate(0, 0, -108);

    const fPos = fGeo.attributes.position;
    const fCol = new Float32Array(fPos.count * 3);
    const cPineDark = new THREE.Color('#194626');
    const cPineMid = new THREE.Color('#255D33');
    const cMeadowSlope = new THREE.Color('#3F8342');

    for (let i = 0; i < fPos.count; i++) {
      const x = fPos.getX(i);
      const z = fPos.getZ(i);
      const zNorm = THREE.MathUtils.clamp((z - -130) / 44, 0, 1);
      const crossEnv = Math.sin(zNorm * Math.PI);
      const absX = Math.abs(x);
      // V-shaped alpine valley opening in center, rising high on left (-x) and right (+x)
      const shoulderLift = Math.pow(THREE.MathUtils.clamp((absX - 10) / 85, 0, 1), 1.12) * 26;
      const centerSaddle = Math.exp(-(x * x) / (28 * 28)) * 9.5;
      const undulation = Math.sin(x * 0.085 + z * 0.07) * 2.2 + Math.cos(x * 0.17) * 1.1;
      const y = Math.max(0, (shoulderLift + centerSaddle + undulation) * crossEnv);
      fPos.setY(i, y);

      const forestShade = Math.sin(x * 0.3 + z * 0.25) * 0.5 + 0.5;
      if (y < 5.5 && absX < 36) {
        tmpCol.copy(cMeadowSlope).lerp(cPineMid, y / 5.5);
      } else {
        tmpCol.copy(cPineDark).lerp(cPineMid, forestShade * 0.78);
      }
      fCol[i * 3] = tmpCol.r;
      fCol[i * 3 + 1] = tmpCol.g;
      fCol[i * 3 + 2] = tmpCol.b;
    }
    fGeo.setAttribute('color', new THREE.BufferAttribute(fCol, 3));
    fGeo.computeVertexNormals();

    return { dolomiteMountainGeo: mGeo, alpineFoothillsGeo: fGeo };
  }, []);

  const bridgeCornerFlowers = useMemo(
    () => [
      { pos: [-4.1, 0.28, -5.2] as [number, number, number], color: '#FF7062' },
      { pos: [-4.6, 0.24, -4.8] as [number, number, number], color: '#FFA0B4' },
      { pos: [4.0, 0.28, 5.1] as [number, number, number], color: '#FF6B5C' },
      { pos: [4.6, 0.25, 4.7] as [number, number, number], color: '#FFB0C2' },
      { pos: [-5.8, 0.24, 4.2] as [number, number, number], color: '#FF85A1' },
      { pos: [6.0, 0.24, -4.2] as [number, number, number], color: '#FF94A8' },
    ],
    []
  );

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (pond1Ref.current) {
      pond1Ref.current.position.y = 0.06 + Math.sin(t * 1.8) * 0.015;
    }
    if (pond2Ref.current) {
      pond2Ref.current.position.y = 0.06 + Math.cos(t * 1.6) * 0.015;
    }
    if (streamSurfaceRef.current) {
      streamSurfaceRef.current.position.y = Math.sin(t * 2.0) * 0.012;
    }
    if (rippleGroupRef.current) {
      rippleGroupRef.current.position.y = Math.sin(t * 2.2) * 0.012;
      rippleGroupRef.current.position.x = Math.sin(t * 0.6) * 0.35;
    }
  });

  const puddlePositions = useMemo(() => {
    return [0.1, 0.22, 0.34, 0.48, 0.62, 0.76, 0.89].map((t, i) => {
      const p = TRAIL_CURVE.getPointAt(t);
      return [p.x + (i % 2 === 0 ? 0.6 : -0.6), 0.068, p.z] as [number, number, number];
    });
  }, []);

  const roadColor = wetness > 0.3 ? '#8D6948' : '#E8D8BE';
  const roadRoughness = wetness > 0.3 ? 0.22 : 0.88;
  const roadMetalness = wetness > 0.3 ? 0.25 : 0;

  return (
    <group>
      {/* Realistic textured meadow valley & hills terrain */}
      <mesh geometry={terrainGeometry} receiveShadow>
        <meshStandardMaterial
          map={textures.meadowGroundMap}
          vertexColors
          roughness={0.93}
          metalness={0.01}
        />
      </mesh>

      {/* Continuous warm cobblestone trail */}
      <mesh geometry={borderGeo} receiveShadow>
        <meshStandardMaterial color={wetness > 0.3 ? '#6E4122' : '#8B542F'} roughness={0.94} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={roadGeo} receiveShadow>
        <meshStandardMaterial
          map={textures.cobblePathMap}
          color={roadColor}
          roughness={roadRoughness}
          metalness={roadMetalness}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Natural Road Verge Curb Stones & Countryside Wooden Split-Rail Fences */}
      {roadCurbStones.map((stone, idx) => (
        <mesh
          key={`curb-${idx}`}
          position={stone.pos}
          rotation={[0, stone.rotY, 0]}
          scale={stone.scale}
          receiveShadow
        >
          <dodecahedronGeometry args={[0.72, 1]} />
          <meshStandardMaterial color={stone.color} roughness={0.9} />
        </mesh>
      ))}
      {countrysideFences.map((fence, fi) => (
        <group key={`fence-${fi}`} position={fence.pos} rotation={[0, fence.rotY, 0]}>
          {[-1.15, 0, 1.15].map((fz, pi) => (
            <mesh key={pi} position={[0, 0.42, fz]} castShadow receiveShadow>
              <cylinderGeometry args={[0.075, 0.09, 0.88, 7]} />
              <meshStandardMaterial map={textures.woodPlankMap} color="#6D4325" roughness={0.9} />
            </mesh>
          ))}
          <mesh position={[0, 0.66, 0]} castShadow>
            <boxGeometry args={[0.08, 0.09, 2.55]} />
            <meshStandardMaterial map={textures.woodPlankMap} color="#8D5832" roughness={0.86} />
          </mesh>
          <mesh position={[0, 0.36, 0]} castShadow>
            <boxGeometry args={[0.08, 0.09, 2.55]} />
            <meshStandardMaterial map={textures.woodPlankMap} color="#8D5832" roughness={0.86} />
          </mesh>
        </group>
      ))}

      {/* Rainwater puddles along pathway during rain/thunderstorm */}
      {wetness > 0.3 &&
        puddlePositions.map((pos, idx) => (
          <mesh key={`puddle-${idx}`} position={pos} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <circleGeometry args={[0.72 + (idx % 2) * 0.18, 14]} />
            <meshStandardMaterial color="#67B5D4" roughness={0.1} metalness={0.35} transparent opacity={0.82} />
          </mesh>
        ))}

      {/* Embedded flagstones along the road */}
      {cobblestones.map((stone, idx) => (
        <mesh
          key={idx}
          position={stone.pos}
          rotation={[0, stone.rotY, 0]}
          scale={stone.scale}
          receiveShadow
        >
          <cylinderGeometry args={[0.85, 1, 1, 8]} />
          <meshStandardMaterial color={stone.color} roughness={0.84} />
        </mesh>
      ))}

      {/* Long Horizon-to-Horizon Winding Alpine River (realistic clear water, pebbles & rocks; no flowers in stream) */}
      <mesh geometry={riverBedGeo} receiveShadow>
        <meshStandardMaterial
          map={textures.mountainRockMap}
          color="#243F49"
          roughness={0.92}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh ref={streamSurfaceRef} geometry={riverWaterGeo} receiveShadow>
        <meshPhysicalMaterial
          color="#258CA6"
          emissive="#093849"
          emissiveIntensity={0.12}
          roughness={0.04}
          metalness={0.22}
          clearcoat={1}
          clearcoatRoughness={0.05}
          reflectivity={0.94}
          transparent
          opacity={0.82}
          side={THREE.DoubleSide}
        />
      </mesh>
      <group ref={rippleGroupRef}>
        {riverShimmers.map((sh, si) => (
          <mesh
            key={`shimmer-${si}`}
            position={sh.pos}
            rotation={[-Math.PI / 2, 0, sh.rotY + Math.PI / 2]}
          >
            <capsuleGeometry args={[0.04, sh.len, 4, 8]} />
            <meshBasicMaterial color="#DDF8FF" transparent opacity={0.34} />
          </mesh>
        ))}
      </group>
      {longBankRocks.map((rock, idx) => (
        <mesh
          key={`long-bank-rock-${idx}`}
          position={rock.pos}
          rotation={[0, rock.rot, 0]}
          scale={rock.scale}
          castShadow
          receiveShadow
        >
          <dodecahedronGeometry args={[0.75, 1]} />
          <meshStandardMaterial map={textures.mountainRockMap} color={rock.color} roughness={0.9} />
        </mesh>
      ))}

      {/* Secondary Background Woodland Footbridge (Vista Depth) */}
      <group position={sideBridge.pos} rotation={[0, sideBridge.rotY, 0]} scale={0.82}>
        {bridgeParts.planks.map((plank, idx) => (
          <mesh key={`sb-plank-${idx}`} position={[0, plank.y - 0.04, plank.z]} rotation={[-plank.pitch, 0, 0]} castShadow>
            <boxGeometry args={[3.4, 0.11, 0.41]} />
            <meshStandardMaterial map={textures.woodPlankMap} color="#A66D42" roughness={0.84} />
          </mesh>
        ))}
        {[-1.68, 1.68].map((rx, si) => (
          <group key={`sb-side-${si}`} position={[rx, 0, 0]}>
            {bridgeParts.railSegments.map((seg, gi) => (
              <mesh key={gi} position={[0, seg.y + 0.85, seg.z]} rotation={[-seg.pitch, 0, 0]} castShadow>
                <boxGeometry args={[0.14, 0.12, seg.len]} />
                <meshStandardMaterial map={textures.woodPlankMap} color="#8D562E" roughness={0.84} />
              </mesh>
            ))}
            {bridgeParts.posts.map((post, pi) => (
              <mesh key={pi} position={[0, post.y + 0.46, post.z]} castShadow>
                <boxGeometry args={[0.2, 1.05, 0.2]} />
                <meshStandardMaterial map={textures.woodPlankMap} color="#6D3D1E" roughness={0.88} />
              </mesh>
            ))}
          </group>
        ))}
      </group>
      {longStreamStones.map((stone, idx) => (
        <mesh
          key={`long-stream-stone-${idx}`}
          position={stone.pos}
          scale={stone.scale}
          castShadow
          receiveShadow
        >
          <dodecahedronGeometry args={[0.68, 1]} />
          <meshStandardMaterial map={textures.mountainRockMap} color={stone.color} roughness={0.82} />
        </mesh>
      ))}

      {/* Sculpted Jagged Dolomites Alpine Mountain Massif + Forested Valley Foothills (matching reference photo) */}
      <group>
        <mesh geometry={alpineFoothillsGeo} receiveShadow>
          <meshStandardMaterial
            map={textures.meadowGroundMap}
            vertexColors
            roughness={0.94}
            metalness={0.01}
          />
        </mesh>
        <mesh geometry={dolomiteMountainGeo}>
          <meshStandardMaterial
            map={textures.mountainRockMap}
            vertexColors
            roughness={0.94}
            metalness={0.02}
          />
        </mesh>
        {/* Soft Atmospheric Alpine Mist Band Along Mountain Base */}
        <mesh position={[0, 9.5, -116]}>
          <planeGeometry args={[280, 19]} />
          <meshBasicMaterial color="#D5E3EE" transparent opacity={0.22} depthWrite={false} />
        </mesh>
      </group>

      {/* Curve-Aligned 3D Arched Wooden Bridge */}
      <group
        position={[BRIDGE_INFO.pos.x, 0, BRIDGE_INFO.pos.z]}
        rotation={[0, BRIDGE_INFO.rotY, 0]}
      >
        {bridgeCornerFlowers.map((fl, idx) => {
          const bankVarieties: BotanicalVariety[] = ['tulip', 'daisy', 'lavender', 'wildflower'];
          return (
            <group key={`bank-flower-${idx}`} position={[fl.pos[0], 0.08, fl.pos[2]]}>
              <NaturalFlower3D variety="ivy" scale={[1.15, 0.85, 1.15]} rotY={idx * 0.9} tint="#47A856" />
              <NaturalFlower3D
                variety={bankVarieties[idx % bankVarieties.length]}
                position={[-0.22, 0.02, 0.12]}
                scale={0.85}
                rotY={idx * 0.7}
              />
              <NaturalFlower3D
                variety={bankVarieties[(idx + 1) % bankVarieties.length]}
                position={[0.2, 0.02, -0.14]}
                scale={0.78}
                rotY={idx * 1.4}
              />
            </group>
          );
        })}

        {/* Curved Wooden Bridge Planks with Natural Wood Grain */}
        {bridgeParts.planks.map((plank, idx) => (
          <mesh
            key={`plank-${idx}`}
            position={[0, plank.y - 0.04, plank.z]}
            rotation={[-plank.pitch, 0, 0]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[4.75, 0.11, 0.41]} />
            <meshStandardMaterial map={textures.woodPlankMap} color={plank.color} roughness={0.82} />
          </mesh>
        ))}

        {/* Arched Side Support Beams + Curved Double Timber Handrails & Posts */}
        {[-2.36, 2.36].map((rx, sideIdx) => (
          <group key={`bridge-side-${sideIdx}`} position={[rx, 0, 0]}>
            {bridgeParts.railSegments.map((seg, segIdx) => (
              <group key={segIdx}>
                <mesh position={[0, seg.y - 0.16, seg.z]} rotation={[-seg.pitch, 0, 0]} castShadow>
                  <boxGeometry args={[0.24, 0.28, seg.len]} />
                  <meshStandardMaterial map={textures.woodPlankMap} color="#7B4622" roughness={0.85} />
                </mesh>
                <mesh position={[0, seg.y + 0.98, seg.z]} rotation={[-seg.pitch, 0, 0]} castShadow>
                  <boxGeometry args={[0.16, 0.13, seg.len]} />
                  <meshStandardMaterial map={textures.woodPlankMap} color="#9F6034" roughness={0.82} />
                </mesh>
                <mesh position={[0, seg.y + 0.56, seg.z]} rotation={[-seg.pitch, 0, 0]} castShadow>
                  <boxGeometry args={[0.12, 0.1, seg.len]} />
                  <meshStandardMaterial map={textures.woodPlankMap} color="#8D5229" roughness={0.84} />
                </mesh>
              </group>
            ))}

            {bridgeParts.posts.map((post, pi) => (
              <group key={`post-${pi}`} position={[0, post.y, post.z]}>
                <mesh position={[0, 0.52, 0]} castShadow receiveShadow>
                  <boxGeometry args={[0.24, 1.24, 0.24]} />
                  <meshStandardMaterial map={textures.woodPlankMap} color="#6D3D1E" roughness={0.88} />
                </mesh>
                <mesh position={[0, 1.18, 0]} castShadow>
                  <boxGeometry args={[0.28, 0.08, 0.28]} />
                  <meshStandardMaterial color="#8B542F" roughness={0.85} />
                </mesh>
                {(pi === 0 || pi === bridgeParts.posts.length - 1) && lanternGlow > 0.25 && (
                  <mesh position={[0, 1.3, 0]}>
                    <sphereGeometry args={[0.12, 8, 8]} />
                    <meshStandardMaterial
                      color="#FFE082"
                      emissive="#FFB838"
                      emissiveIntensity={lanternGlow * 1.3}
                    />
                  </mesh>
                )}
              </group>
            ))}
          </group>
        ))}
      </group>

      {/* Ponds with realistic translucent reflective water over deep pond bed */}
      <group position={[11.5, 0, 26]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <circleGeometry args={[4.4, 24]} />
          <meshStandardMaterial color="#21833C" roughness={0.85} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.035, 0]}>
          <circleGeometry args={[3.9, 24]} />
          <meshStandardMaterial color="#114C5E" roughness={0.92} />
        </mesh>
        <mesh ref={pond1Ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]} receiveShadow>
          <circleGeometry args={[3.9, 24]} />
          <meshPhysicalMaterial
            color="#258CA6"
            roughness={0.04}
            metalness={0.22}
            clearcoat={1}
            clearcoatRoughness={0.05}
            transparent
            opacity={0.82}
          />
        </mesh>
        {[
          [-1.5, 0.04, 1.3, 0.42],
          [1.6, 0.04, -1.1, 0.36],
        ].map(([sx, sy, sz, sr], si) => (
          <mesh key={si} position={[sx, sy, sz]} scale={[1.3, 0.45, 1.0]}>
            <dodecahedronGeometry args={[sr, 1]} />
            <meshStandardMaterial map={textures.mountainRockMap} color="#8D8B84" roughness={0.88} />
          </mesh>
        ))}
      </group>

      <group position={[-12.5, 0, -39]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <circleGeometry args={[4.1, 24]} />
          <meshStandardMaterial color="#21833C" roughness={0.85} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.035, 0]}>
          <circleGeometry args={[3.6, 24]} />
          <meshStandardMaterial color="#114C5E" roughness={0.92} />
        </mesh>
        <mesh ref={pond2Ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]} receiveShadow>
          <circleGeometry args={[3.6, 24]} />
          <meshPhysicalMaterial
            color="#258CA6"
            roughness={0.04}
            metalness={0.22}
            clearcoat={1}
            clearcoatRoughness={0.05}
            transparent
            opacity={0.82}
          />
        </mesh>
        <mesh position={[1.1, 0.04, 1.1]} scale={[1.2, 0.45, 0.9]}>
          <dodecahedronGeometry args={[0.38, 1]} />
          <meshStandardMaterial map={textures.mountainRockMap} color="#8D8B84" roughness={0.88} />
        </mesh>
      </group>

      {/* Fluffy Layered Sky Clouds */}
      <Cloud position={[-18, 24, 15]} speed={0.15} opacity={cloudOpacity} segments={10} bounds={[8, 2, 4]} color={cloudTint} />
      <Cloud position={[20, 26, -15]} speed={0.12} opacity={cloudOpacity} segments={10} bounds={[9, 2, 4]} color={cloudTint} />
      <Cloud position={[-16, 25, -48]} speed={0.14} opacity={cloudOpacity} segments={10} bounds={[8, 2, 4]} color={cloudTint} />
      <Cloud position={[16, 24, -78]} speed={0.16} opacity={cloudOpacity} segments={10} bounds={[8, 2, 4]} color={cloudTint} />
    </group>
  );
}
