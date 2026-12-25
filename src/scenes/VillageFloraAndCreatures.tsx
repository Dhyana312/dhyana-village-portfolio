import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { BRIDGE_INFO, DESTINATIONS_3D, TRAIL_CURVE, distanceToRiver, distanceToTrail, getTerrainHeight } from '../data/world3d';
import { getWoodlandTextures } from './woodlandTextures';
import { NaturalFlower3D } from './NaturalFlower3D';

const FLOWER_VARIETY_TINTS = [
  '#FFFFFF', // Pure petal tone
  '#FFF7E6', // Warm cream sunlit tint
  '#FFEBF2', // Soft blush tint
  '#F5EEFF', // Cool twilight lavender tint
  '#FFF0E0', // Peach meadow warmth
];

const UP_AXIS = new THREE.Vector3(0, 1, 0);

/**
 * Merges crossed upright + tilted quad cards into one lightweight 3D botanical geometry
 * so InstancedMesh trees, bushes, grass, and wildflowers look volumetric from every angle
 * without spherical/ball primitives.
 */
function createBotanicalClusterGeometry(
  width: number,
  height: number,
  includeHorizontalTilt = false
): THREE.BufferGeometry {
  const planes: THREE.PlaneGeometry[] = [];
  const angles = [0, Math.PI / 3, (2 * Math.PI) / 3];
  for (const ang of angles) {
    const p = new THREE.PlaneGeometry(width, height);
    p.rotateY(ang);
    planes.push(p);
  }
  if (includeHorizontalTilt) {
    const capA = new THREE.PlaneGeometry(width * 0.95, height * 0.95);
    capA.rotateX(Math.PI * 0.36);
    planes.push(capA);

    const capB = new THREE.PlaneGeometry(width * 0.95, height * 0.95);
    capB.rotateX(-Math.PI * 0.36);
    capB.rotateY(Math.PI * 0.5);
    planes.push(capB);
  }

  let vertCount = 0;
  for (const g of planes) vertCount += g.attributes.position.count;
  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices: number[] = [];

  let vOffset = 0;
  for (const g of planes) {
    const posAttr = g.attributes.position;
    const normAttr = g.attributes.normal;
    const uvAttr = g.attributes.uv;
    positions.set(posAttr.array as Float32Array, vOffset * 3);
    normals.set(normAttr.array as Float32Array, vOffset * 3);
    uvs.set(uvAttr.array as Float32Array, vOffset * 2);
    if (g.index) {
      for (let i = 0; i < g.index.count; i++) {
        indices.push(g.index.getX(i) + vOffset);
      }
    }
    vOffset += posAttr.count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  merged.setIndex(indices);
  return merged;
}

function isClearOfBuildings(x: number, z: number, minRadius = 6.2): boolean {
  for (const dest of Object.values(DESTINATIONS_3D)) {
    const [bx, , bz] = dest.buildingPos;
    if (Math.hypot(x - bx, z - bz) < minRadius) return false;
    // Keep front yard & house signboard sightlines unobstructed from road
    if (minRadius >= 6 && Math.abs(x - bx) < 6.8 && z > bz && z < bz + 6.5) return false;
  }
  // Keep Welcome Board & Project Pavilion clear too
  if (Math.hypot(x - -7.2, z - 39.0) < 5.5) return false;
  if (Math.hypot(x - 14.2, z - -45.2) < 5.5) return false;
  // Keep ponds & fountain clear
  if (Math.hypot(x - 11.5, z - 26) < 4.8) return false;
  if (Math.hypot(x - -12.5, z - -39) < 4.6) return false;
  if (Math.hypot(x - 0.8, z - -58.5) < 4.2) return false;
  return true;
}

/**
 * High-performance InstancedMesh flora: 460 colourful flowers, 320 grass tufts,
 * 95 bushes, and 165 stylized trees distributed consistently throughout the entire world
 * (including past the bridge and across the far horizon).
 */
const HERO_TREE_ANCHORS: { x: number; z: number; minRadius: number }[] = [
  { x: -8.2, z: 30, minRadius: 3.4 },
  { x: 8.5, z: 30, minRadius: 3.4 },
  { x: -8.2, z: 13, minRadius: 3.4 },
  { x: 8.2, z: 11, minRadius: 3.4 },
  { x: -8.6, z: -2, minRadius: 3.4 },
  { x: 8.6, z: -1.5, minRadius: 3.4 },
  { x: -8.2, z: -24, minRadius: 3.4 },
  { x: 8.2, z: -25, minRadius: 3.4 },
  { x: -8.2, z: -46, minRadius: 3.4 },
  { x: 8.2, z: -47, minRadius: 3.4 },
  { x: -8.2, z: -68, minRadius: 3.4 },
  { x: 8.2, z: -69, minRadius: 3.4 },
];

interface InstancedMeadowFloraProps {
  reducedMotion: boolean;
  windSpeedKmh: number;
}

function InstancedMeadowFlora({ reducedMotion, windSpeedKmh }: InstancedMeadowFloraProps) {
  const textures = useMemo(() => getWoodlandTextures(), []);
  const leafCanopyGeo = useMemo(() => createBotanicalClusterGeometry(1.75, 1.55, true), []);
  const shrubClusterGeo = useMemo(() => createBotanicalClusterGeometry(1.45, 1.15, false), []);
  const grassClusterGeo = useMemo(() => createBotanicalClusterGeometry(0.95, 0.72, false), []);
  const flowerClusterGeo = useMemo(() => createBotanicalClusterGeometry(0.76, 0.82, false), []);

  const daisyRef = useRef<THREE.InstancedMesh>(null);
  const tulipRef = useRef<THREE.InstancedMesh>(null);
  const lavenderRef = useRef<THREE.InstancedMesh>(null);
  const wildflowerRef = useRef<THREE.InstancedMesh>(null);
  const grassRef = useRef<THREE.InstancedMesh>(null);
  const bushRef = useRef<THREE.InstancedMesh>(null);
  const oakTrunksRef = useRef<THREE.InstancedMesh>(null);
  const oakBranchesRef = useRef<THREE.InstancedMesh>(null);
  const oakCanopyRef = useRef<THREE.InstancedMesh>(null);
  const pineTrunksRef = useRef<THREE.InstancedMesh>(null);
  const pineTiersRef = useRef<THREE.InstancedMesh>(null);
  const petalsRef = useRef<THREE.InstancedMesh>(null);

  const { daisies, tulips, lavenders, wildflowers, grassSpots, bushes, oaks, pines, petals } =
    useMemo(() => {
      type MeadowFlowerSpot = {
        x: number;
        y: number;
        z: number;
        scale: number;
        rot: number;
        color: THREE.Color;
      };
      const daisyList: MeadowFlowerSpot[] = [];
      const tulipList: MeadowFlowerSpot[] = [];
      const lavenderList: MeadowFlowerSpot[] = [];
      const wildList: MeadowFlowerSpot[] = [];
      const gr: { x: number; y: number; z: number; scale: number; rot: number }[] = [];
      const bs: { x: number; y: number; z: number; scale: number; color: THREE.Color }[] = [];
      const oakList: {
        x: number;
        y: number;
        z: number;
        heightScale: number;
        widthScale: number;
        rotY: number;
        paletteIdx: number;
        variant: number;
      }[] = [];
      const pineList: {
        x: number;
        y: number;
        z: number;
        heightScale: number;
        widthScale: number;
        color: THREE.Color;
      }[] = [];

      const rand = (seed: number) => {
        const s = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
        return s - Math.floor(s);
      };

      // Place 460 multi-variety natural wildflowers (daisies, tulips, lavender, mixed meadow blooms)
      let attempts = 0;
      let totalFl = 0;
      while (totalFl < 460 && attempts < 3800) {
        attempts++;
        const x = (rand(attempts * 1.1) - 0.5) * 60;
        const z = 48 - rand(attempts * 2.3) * 156;
        if (distanceToTrail(x, z) < 2.85) continue;
        if (distanceToRiver(x, z) < 4.7) continue;
        if (!isClearOfBuildings(x, z, 5.2)) continue;
        const y = getTerrainHeight(x, z);
        const variety = totalFl % 4;
        const tintHex =
          FLOWER_VARIETY_TINTS[Math.floor(rand(attempts * 3.7) * FLOWER_VARIETY_TINTS.length)];
        const entry: MeadowFlowerSpot = {
          x,
          y,
          z,
          scale: (variety === 2 ? 0.92 : 0.78) + rand(attempts * 4.9) * 0.58,
          rot: rand(attempts * 5.7) * Math.PI * 2,
          color: new THREE.Color(tintHex),
        };
        if (variety === 0) daisyList.push(entry);
        else if (variety === 1) tulipList.push(entry);
        else if (variety === 2) lavenderList.push(entry);
        else wildList.push(entry);
        totalFl++;
      }

    // Place 320 grass tufts throughout the valley & hills
    attempts = 0;
    while (gr.length < 320 && attempts < 2400) {
      attempts++;
      const x = (rand(attempts * 5.3 + 9) - 0.5) * 62;
      const z = 48 - rand(attempts * 6.1 + 3) * 158;
      if (distanceToTrail(x, z) < 2.65) continue;
      if (distanceToRiver(x, z) < 4.6) continue;
      if (!isClearOfBuildings(x, z, 4.8)) continue;
      gr.push({
        x,
        y: getTerrainHeight(x, z),
        z,
        scale: 0.72 + rand(attempts * 7.1) * 0.75,
        rot: rand(attempts * 8.2) * Math.PI,
      });
    }

    // Place 95 lush leafy bushes framing the valley and behind buildings
    const bushGreens = ['#2B8C3F', '#399F49', '#207234'];
    attempts = 0;
    while (bs.length < 95 && attempts < 1800) {
      attempts++;
      const x = (rand(attempts * 13.7 + 5) - 0.5) * 68;
      const z = 48 - rand(attempts * 14.3 + 2) * 160;
      if (distanceToTrail(x, z) < 4.2) continue;
      if (distanceToRiver(x, z) < 5.4) continue;
      if (!isClearOfBuildings(x, z, 5.8)) continue;
      bs.push({
        x,
        y: getTerrainHeight(x, z),
        z,
        scale: 0.8 + rand(attempts * 15.1) * 0.65,
        color: new THREE.Color(bushGreens[attempts % bushGreens.length]),
      });
    }

    // Place 112 individually spaced natural trees with clear visible air gaps between canopies
    const cypressGreens = ['#247D3E', '#2D8D46', '#1D6B35'];
    const placedTrees: { x: number; z: number; minRadius: number }[] = [...HERO_TREE_ANCHORS];
    attempts = 0;
    let totalPlaced = 0;
    while (totalPlaced < 112 && attempts < 8500) {
      attempts++;
      const isHorizonBackdrop = attempts % 5 === 0;
      const side = attempts % 2 === 0 ? 1 : -1;
      const x = isHorizonBackdrop
        ? (rand(attempts * 8.9) - 0.5) * 84
        : side * (12.0 + rand(attempts * 9.3) * 44);
      const z = isHorizonBackdrop
        ? -88 - rand(attempts * 10.1) * 38
        : 48 - rand(attempts * 10.7) * 168;
      if (distanceToTrail(x, z) < 6.0) continue;
      if (distanceToRiver(x, z) < 6.4) continue;
      if (!isClearOfBuildings(x, z, 7.2)) continue;

      const isSlender = (totalPlaced + 1) % 3 === 0;
      const widthScale = isSlender
        ? 0.72 + rand(attempts * 11.4) * 0.36
        : 0.78 + rand(attempts * 11.4) * 0.44;
      const heightScale = isSlender
        ? 0.92 + rand(attempts * 12.6) * 0.62
        : 0.85 + rand(attempts * 12.6) * 0.52;
      const myRadius = (isSlender ? 1.8 : 2.55) * widthScale;

      // Enforce clear separation between all neighbouring trees so canopies never merge
      const tooClose = placedTrees.some(
        (other) => Math.hypot(x - other.x, z - other.z) < myRadius + other.minRadius + 2.35
      );
      if (tooClose) continue;

      placedTrees.push({ x, z, minRadius: myRadius });
      const y = getTerrainHeight(x, z);
      totalPlaced++;

      if (isSlender) {
        pineList.push({
          x,
          y,
          z,
          heightScale,
          widthScale,
          color: new THREE.Color(cypressGreens[totalPlaced % cypressGreens.length]),
        });
      } else {
        oakList.push({
          x,
          y,
          z,
          heightScale,
          widthScale,
          rotY: rand(attempts * 19.3) * Math.PI * 2,
          paletteIdx: totalPlaced % 3,
          variant: totalPlaced % 3,
        });
      }
    }

    // 32 gently floating petals across the full village
    const pt = Array.from({ length: 32 }).map((_, i) => ({
      x: (rand(i * 13.1) - 0.5) * 34,
      y: 1.5 + rand(i * 17.3) * 4.5,
      z: 40 - rand(i * 19.7) * 135,
      speed: 0.4 + rand(i * 23.9) * 0.45,
      phase: rand(i * 29.1) * Math.PI * 2,
      color: new THREE.Color(i % 3 === 0 ? '#F4C542' : i % 2 === 0 ? '#E96B9A' : '#FFF2D5'),
    }));

      return {
        daisies: daisyList,
        tulips: tulipList,
        lavenders: lavenderList,
        wildflowers: wildList,
        grassSpots: gr,
        bushes: bs,
        oaks: oakList,
        pines: pineList,
        petals: pt,
      };
    }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const branchDir = new THREE.Vector3();

    const flowerSets: [
      THREE.InstancedMesh | null,
      { x: number; y: number; z: number; scale: number; rot: number; color: THREE.Color }[],
      number,
    ][] = [
      [daisyRef.current, daisies, 0.95],
      [tulipRef.current, tulips, 1.05],
      [lavenderRef.current, lavenders, 1.18],
      [wildflowerRef.current, wildflowers, 1.0],
    ];
    for (const [mesh, list, heightFactor] of flowerSets) {
      if (!mesh) continue;
      for (let i = 0; i < list.length; i++) {
        const f = list[i];
        dummy.position.set(f.x, f.y + 0.36 * f.scale * heightFactor, f.z);
        dummy.rotation.set(0, f.rot, 0);
        dummy.scale.set(f.scale, f.scale * heightFactor, f.scale);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        mesh.setColorAt(i, f.color);
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
    }

    if (grassRef.current) {
      grassSpots.forEach((g, i) => {
        dummy.position.set(g.x, g.y + 0.32 * g.scale, g.z);
        dummy.rotation.set(0, g.rot, 0);
        dummy.scale.setScalar(g.scale);
        dummy.updateMatrix();
        grassRef.current!.setMatrixAt(i, dummy.matrix);
      });
      grassRef.current.instanceMatrix.needsUpdate = true;
      grassRef.current.computeBoundingSphere();
    }

    if (bushRef.current) {
      bushes.forEach((b, i) => {
        dummy.position.set(b.x, b.y + 0.56 * b.scale, b.z);
        dummy.rotation.set(0, (i * 0.7) % Math.PI, 0);
        dummy.scale.set(b.scale * 1.15, b.scale * 0.95, b.scale * 1.15);
        dummy.updateMatrix();
        bushRef.current!.setMatrixAt(i, dummy.matrix);
        bushRef.current!.setColorAt(i, b.color);
      });
      bushRef.current.instanceMatrix.needsUpdate = true;
      if (bushRef.current.instanceColor) bushRef.current.instanceColor.needsUpdate = true;
      bushRef.current.computeBoundingSphere();
    }

    // Individual Branching Trees: varied height/width, distinct forked branches & self-contained leaf clusters
    if (oakTrunksRef.current && oakBranchesRef.current && oakCanopyRef.current) {
      const canopyShades = [
        ['#629E52', '#74AE5F', '#86BE6D', '#98CE7D', '#6CA65A', '#7FB667'],
        ['#568F48', '#68A256', '#7CB564', '#8EC775', '#619A51', '#73AD5E'],
        ['#6AA558', '#7DB967', '#90CB77', '#A2D888', '#75AF61', '#87C16F'],
      ];

      oaks.forEach((oak, i) => {
        const hs = oak.heightScale;
        const ws = oak.widthScale;
        // Complete trunk rising all the way up inside the central leaf crown (0 -> 3.3*hs)
        dummy.position.set(oak.x, oak.y + 1.65 * hs, oak.z);
        dummy.rotation.set(0, oak.rotY, 0);
        dummy.scale.set(ws, hs, ws);
        dummy.updateMatrix();
        oakTrunksRef.current!.setMatrixAt(i, dummy.matrix);

        // 4 properly oriented radial branches (Quaternion-aligned, zero Euler twist)
        const branchSpecs: { x: number; y: number; z: number; scale: number }[] = [
          { x: 0, y: 3.15, z: 0, scale: 1.06 },
          { x: 0.05, y: 3.95, z: -0.04, scale: 0.96 },
        ];
        const variantSpin = oak.variant * 0.42;
        for (let bi = 0; bi < 4; bi++) {
          const ang = oak.rotY + variantSpin + bi * (Math.PI * 0.5);
          const tipDx = Math.cos(ang) * 0.96 * ws;
          const tipDy = 1.12 * hs;
          const tipDz = Math.sin(ang) * 0.96 * ws;
          const startY = oak.y + 2.02 * hs;

          branchDir.set(tipDx, tipDy, tipDz).normalize();
          const len = Math.hypot(tipDx, tipDy, tipDz);
          dummy.position.set(oak.x + tipDx * 0.5, startY + tipDy * 0.5, oak.z + tipDz * 0.5);
          dummy.quaternion.setFromUnitVectors(UP_AXIS, branchDir);
          dummy.scale.set(ws, len / 1.55, ws);
          dummy.updateMatrix();
          oakBranchesRef.current!.setMatrixAt(i * 4 + bi, dummy.matrix);

          // Record exact canopy tip coordinate in tree-local scaled space so foliage sits firmly on limb end
          const localAngle = variantSpin + bi * (Math.PI * 0.5);
          branchSpecs.push({
            x: Math.cos(localAngle) * 0.88,
            y: 3.05 + (bi % 2 === 0 ? 0.16 : -0.04),
            z: Math.sin(localAngle) * 0.88,
            scale: 0.84 + ((i + bi) % 3) * 0.05,
          });
        }

        const palette = canopyShades[oak.paletteIdx];
        branchSpecs.forEach((spec, pi) => {
          const cos = Math.cos(oak.rotY);
          const sin = Math.sin(oak.rotY);
          const wx = oak.x + (spec.x * cos - spec.z * sin) * ws;
          const wz = oak.z + (spec.x * sin + spec.z * cos) * ws;
          dummy.position.set(wx, oak.y + spec.y * hs, wz);
          dummy.rotation.set(pi % 2 === 0 ? 0.12 : -0.12, oak.rotY + pi * 0.72, 0);
          dummy.scale.set(ws * spec.scale, hs * spec.scale * 0.92, ws * spec.scale);
          dummy.updateMatrix();
          const idx = i * 6 + pi;
          oakCanopyRef.current!.setMatrixAt(idx, dummy.matrix);
          oakCanopyRef.current!.setColorAt(idx, new THREE.Color(palette[pi]));
        });
      });

      oakTrunksRef.current.instanceMatrix.needsUpdate = true;
      oakBranchesRef.current.instanceMatrix.needsUpdate = true;
      oakCanopyRef.current.instanceMatrix.needsUpdate = true;
      if (oakCanopyRef.current.instanceColor) oakCanopyRef.current.instanceColor.needsUpdate = true;
      oakTrunksRef.current.computeBoundingSphere();
      oakBranchesRef.current.computeBoundingSphere();
      oakCanopyRef.current.computeBoundingSphere();
    }

    // Complete Slender Countryside Poplar / Birch Trees (continuous trunk + 5 overlapping crown tiers)
    if (pineTrunksRef.current && pineTiersRef.current) {
      pines.forEach((pine, i) => {
        const hs = pine.heightScale;
        const ws = pine.widthScale;
        dummy.position.set(pine.x, pine.y + 2.05 * hs, pine.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(ws, hs, ws);
        dummy.updateMatrix();
        pineTrunksRef.current!.setMatrixAt(i, dummy.matrix);

        const yaw = (i * 1.37) % (Math.PI * 2);
        const parts = [
          { dx: 0.0, y: 2.18, dz: 0.0, sx: 1.04, sy: 0.96, sz: 1.04, shade: 0.94 },
          { dx: 0.09, y: 2.82, dz: -0.07, sx: 0.95, sy: 0.94, sz: 0.95, shade: 1.0 },
          { dx: -0.08, y: 3.44, dz: 0.06, sx: 0.84, sy: 0.9, sz: 0.84, shade: 1.06 },
          { dx: 0.06, y: 4.02, dz: 0.04, sx: 0.68, sy: 0.84, sz: 0.68, shade: 1.11 },
          { dx: 0.0, y: 4.52, dz: 0.0, sx: 0.5, sy: 0.74, sz: 0.5, shade: 1.16 },
        ];
        parts.forEach((part, ti) => {
          dummy.position.set(
            pine.x + part.dx * ws,
            pine.y + part.y * hs,
            pine.z + part.dz * ws
          );
          dummy.rotation.set(0.06 * ti, yaw + ti * 0.78, 0);
          dummy.scale.set(ws * part.sx, hs * part.sy, ws * part.sz);
          dummy.updateMatrix();
          const idx = i * 5 + ti;
          pineTiersRef.current!.setMatrixAt(idx, dummy.matrix);
          pineTiersRef.current!.setColorAt(
            idx,
            new THREE.Color('#86BF6E').lerp(pine.color, 0.25).multiplyScalar(part.shade)
          );
        });
      });
      pineTrunksRef.current.instanceMatrix.needsUpdate = true;
      pineTiersRef.current.instanceMatrix.needsUpdate = true;
      if (pineTiersRef.current.instanceColor) pineTiersRef.current.instanceColor.needsUpdate = true;
      pineTrunksRef.current.computeBoundingSphere();
      pineTiersRef.current.computeBoundingSphere();
    }

    if (petalsRef.current) {
      petals.forEach((p, i) => {
        petalsRef.current!.setColorAt(i, p.color);
      });
      if (petalsRef.current.instanceColor) petalsRef.current.instanceColor.needsUpdate = true;
    }
  }, [daisies, tulips, lavenders, wildflowers, grassSpots, bushes, oaks, pines, petals]);

  const petalDummy = useMemo(() => new THREE.Object3D(), []);
  useFrame(({ clock }) => {
    if (reducedMotion) return;
    const t = clock.getElapsedTime();
    const windRatio = Math.min(2.4, Math.max(0.4, windSpeedKmh / 14));

    if (petalsRef.current) {
      petals.forEach((p, i) => {
        const y = ((p.y - t * p.speed) % 5 + 5) % 5 + 0.4;
        petalDummy.position.set(
          p.x + Math.sin(t * 0.9 * windRatio + p.phase) * 0.8 * windRatio,
          y,
          p.z + Math.cos(t * 0.7 + p.phase) * 0.6
        );
        petalDummy.rotation.set(t + p.phase, t * 0.7, 0);
        petalDummy.updateMatrix();
        petalsRef.current!.setMatrixAt(i, petalDummy.matrix);
      });
      petalsRef.current.instanceMatrix.needsUpdate = true;
    }

    if (oakCanopyRef.current) {
      oakCanopyRef.current.rotation.z = Math.sin(t * 1.1 * windRatio) * 0.004 * windRatio;
    }
    if (pineTiersRef.current) {
      pineTiersRef.current.rotation.z = Math.cos(t * 1.0 * windRatio) * 0.003 * windRatio;
    }
    const flowerSway = Math.sin(t * 1.8 * windRatio) * 0.025 * windRatio;
    if (daisyRef.current) daisyRef.current.position.x = flowerSway;
    if (tulipRef.current) tulipRef.current.position.x = flowerSway * 0.9;
    if (lavenderRef.current) lavenderRef.current.position.x = -flowerSway * 0.85;
    if (wildflowerRef.current) wildflowerRef.current.position.x = flowerSway;
  });

  return (
    <group>
      {/* Natural Multi-Variety Meadow Flowers: Daisies, Tulips, Lavender Spikes & Wildflowers */}
      <instancedMesh ref={daisyRef} args={[flowerClusterGeo, undefined, daisies.length]} frustumCulled={false}>
        <meshStandardMaterial map={textures.daisyFlowerMap} alphaTest={0.42} side={THREE.DoubleSide} roughness={0.76} />
      </instancedMesh>
      <instancedMesh ref={tulipRef} args={[flowerClusterGeo, undefined, tulips.length]} frustumCulled={false}>
        <meshStandardMaterial map={textures.tulipFlowerMap} alphaTest={0.42} side={THREE.DoubleSide} roughness={0.74} />
      </instancedMesh>
      <instancedMesh ref={lavenderRef} args={[flowerClusterGeo, undefined, lavenders.length]} frustumCulled={false}>
        <meshStandardMaterial map={textures.lavenderFlowerMap} alphaTest={0.42} side={THREE.DoubleSide} roughness={0.78} />
      </instancedMesh>
      <instancedMesh ref={wildflowerRef} args={[flowerClusterGeo, undefined, wildflowers.length]} frustumCulled={false}>
        <meshStandardMaterial map={textures.wildflowerMap} alphaTest={0.42} side={THREE.DoubleSide} roughness={0.78} />
      </instancedMesh>

      {/* Painted Meadow Grass Blade Tufts */}
      <instancedMesh
        ref={grassRef}
        args={[grassClusterGeo, undefined, grassSpots.length]}
        frustumCulled={false}
      >
        <meshStandardMaterial
          map={textures.grassBladeMap}
          color="#C8ECA8"
          alphaTest={0.4}
          side={THREE.DoubleSide}
          roughness={0.86}
        />
      </instancedMesh>

      {/* Layered Woodland Fern & Shrub Bushes */}
      <instancedMesh
        ref={bushRef}
        args={[shrubClusterGeo, undefined, bushes.length]}
        castShadow
        frustumCulled={false}
      >
        <meshStandardMaterial
          map={textures.shrubCardMap}
          color="#B5E0A0"
          alphaTest={0.42}
          side={THREE.DoubleSide}
          roughness={0.86}
        />
      </instancedMesh>

      {/* Complete Branching Oak Trees (Full Trunk + Radial Limbs + 6 Attached Leaf Clusters) */}
      <instancedMesh ref={oakTrunksRef} args={[undefined, undefined, oaks.length]} castShadow receiveShadow frustumCulled={false}>
        <cylinderGeometry args={[0.14, 0.48, 3.3, 10]} />
        <meshStandardMaterial map={textures.barkMap} color="#7D4C27" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={oakBranchesRef} args={[undefined, undefined, oaks.length * 4]} castShadow frustumCulled={false}>
        <cylinderGeometry args={[0.075, 0.145, 1.55, 7]} />
        <meshStandardMaterial map={textures.barkMap} color="#7A4925" roughness={0.9} />
      </instancedMesh>
      <instancedMesh
        ref={oakCanopyRef}
        args={[leafCanopyGeo, undefined, oaks.length * 6]}
        castShadow
        frustumCulled={false}
      >
        <meshStandardMaterial
          map={textures.oakLeafCardMap}
          alphaTest={0.42}
          side={THREE.DoubleSide}
          roughness={0.84}
        />
      </instancedMesh>

      {/* Complete Slender Countryside Birch / Poplar Trees (Continuous Trunk + 5 Overlapping Tiers) */}
      <instancedMesh ref={pineTrunksRef} args={[undefined, undefined, pines.length]} castShadow frustumCulled={false}>
        <cylinderGeometry args={[0.09, 0.28, 4.1, 8]} />
        <meshStandardMaterial map={textures.barkMap} color="#8D6346" roughness={0.9} />
      </instancedMesh>
      <instancedMesh
        ref={pineTiersRef}
        args={[leafCanopyGeo, undefined, pines.length * 5]}
        castShadow
        frustumCulled={false}
      >
        <meshStandardMaterial
          map={textures.oakLeafCardMap}
          alphaTest={0.42}
          side={THREE.DoubleSide}
          roughness={0.84}
        />
      </instancedMesh>

      {/* Floating Petals */}
      <instancedMesh ref={petalsRef} args={[undefined, undefined, petals.length]} frustumCulled={false}>
        <boxGeometry args={[0.16, 0.03, 0.12]} />
        <meshBasicMaterial />
      </instancedMesh>
    </group>
  );
}

/**
 * Clickable Blooming Flower Cluster
 */
function InteractiveFlowerCluster3D({
  position,
  color,
  onBloom,
}: {
  position: [number, number, number];
  color: string;
  onBloom: () => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const [bloomBoost, setBloomBoost] = useState(0);
  const [showSpark, setShowSpark] = useState(false);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    if (bloomBoost > 0) {
      setBloomBoost((b) => Math.max(0, b - delta * 2));
    }
    const s = 1 + Math.sin(bloomBoost * Math.PI) * 0.45;
    groupRef.current.scale.setScalar(s);
  });

  return (
    <group
      ref={groupRef}
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        setBloomBoost(1);
        setShowSpark(true);
        window.setTimeout(() => setShowSpark(false), 750);
        onBloom();
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      <NaturalFlower3D variety="tulip" position={[-0.28, 0, 0.04]} scale={1.08} rotY={0.2} tint={color} />
      <NaturalFlower3D variety="daisy" position={[0.24, 0, 0.18]} scale={1.05} rotY={1.1} />
      <NaturalFlower3D variety="lavender" position={[-0.02, 0, -0.24]} scale={1.15} rotY={2.2} />
      {showSpark && (
        <Html position={[0, 1.1, 0]} center style={{ pointerEvents: 'none' }}>
          <span className="font-pixel-label text-[9px] text-[#FFF2D5] drop-shadow-[1px_1px_0_#493323]">
            ✿✦
          </span>
        </Html>
      )}
    </group>
  );
}

/**
 * Interactive 3D Butterfly: flaps wings, flies smoothly between flowers, and flutters away on click.
 */
function Butterfly3D({
  origin,
  color,
  reducedMotion,
  onClick,
}: {
  origin: [number, number, number];
  color: string;
  reducedMotion: boolean;
  onClick: () => void;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const leftWingRef = useRef<THREE.Mesh>(null);
  const rightWingRef = useRef<THREE.Mesh>(null);
  const [fleeBoost, setFleeBoost] = useState(0);

  useFrame(({ clock }, delta) => {
    if (reducedMotion) return;
    const t = clock.getElapsedTime();
    if (fleeBoost > 0) setFleeBoost((f) => Math.max(0, f - delta * 0.9));

    const speed = 1 + fleeBoost * 2.5;
    if (rootRef.current) {
      rootRef.current.position.x = origin[0] + Math.sin(t * 0.9 * speed) * (1.8 + fleeBoost * 1.5);
      rootRef.current.position.y = origin[1] + 0.9 + Math.sin(t * 2.1 * speed) * 0.45 + fleeBoost * 1.1;
      rootRef.current.position.z = origin[2] + Math.cos(t * 0.75 * speed) * 1.6;
      rootRef.current.rotation.y = Math.atan2(
        Math.cos(t * 0.9 * speed),
        -Math.sin(t * 0.75 * speed)
      );
    }
    const flap = Math.sin(t * 14 * speed) * 0.7;
    if (leftWingRef.current) leftWingRef.current.rotation.y = flap;
    if (rightWingRef.current) rightWingRef.current.rotation.y = -flap;
  });

  return (
    <group
      ref={rootRef}
      position={origin}
      onClick={(e) => {
        e.stopPropagation();
        setFleeBoost(1);
        onClick();
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      <mesh>
        <capsuleGeometry args={[0.04, 0.2, 4, 6]} />
        <meshStandardMaterial color="#493323" />
      </mesh>
      <mesh ref={leftWingRef} position={[-0.14, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.2, 6]} />
        <meshStandardMaterial color={color} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={rightWingRef} position={[0.14, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.2, 6]} />
        <meshStandardMaterial color={color} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

/**
 * Interactive 3D Rabbit: hops gently in the grass, stops to sit, and jumps with a heart reaction on click.
 */
function Rabbit3D({
  origin,
  coat,
  reducedMotion,
  onClick,
}: {
  origin: [number, number, number];
  coat: string;
  reducedMotion: boolean;
  onClick: () => void;
}) {
  const ref = useRef<THREE.Group>(null);
  const [react, setReact] = useState(false);

  useFrame(({ clock }) => {
    if (reducedMotion || !ref.current) return;
    const t = clock.getElapsedTime();
    const cycle = t % 4.5;
    const hopping = cycle < 1.6;
    const hopHeight = hopping ? Math.abs(Math.sin(cycle * Math.PI * 2.5)) * 0.45 : 0;
    ref.current.position.y = origin[1] + hopHeight + (react ? 0.55 : 0);
    ref.current.position.x = origin[0] + Math.sin(t * 0.4) * 0.9;
    ref.current.rotation.y = Math.cos(t * 0.4) * 0.7;
  });

  return (
    <group
      ref={ref}
      position={origin}
      onClick={(e) => {
        e.stopPropagation();
        setReact(true);
        window.setTimeout(() => setReact(false), 800);
        onClick();
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      <mesh position={[0, 0.25, 0]} castShadow>
        <sphereGeometry args={[0.28, 10, 10]} />
        <meshStandardMaterial color={coat} />
      </mesh>
      <mesh position={[0, 0.52, 0.16]} castShadow>
        <sphereGeometry args={[0.2, 10, 10]} />
        <meshStandardMaterial color={coat} />
      </mesh>
      {/* Long ears */}
      <mesh position={[-0.08, 0.8, 0.14]} rotation={[0.1, 0, 0.12]} castShadow>
        <capsuleGeometry args={[0.05, 0.25, 4, 6]} />
        <meshStandardMaterial color={coat} />
      </mesh>
      <mesh position={[0.08, 0.8, 0.14]} rotation={[0.1, 0, -0.12]} castShadow>
        <capsuleGeometry args={[0.05, 0.25, 4, 6]} />
        <meshStandardMaterial color={coat} />
      </mesh>
      {/* Tail */}
      <mesh position={[0, 0.22, -0.26]}>
        <sphereGeometry args={[0.09, 6, 6]} />
        <meshStandardMaterial color="#FFFFFF" />
      </mesh>
      {react && (
        <Html position={[0, 1.25, 0]} center style={{ pointerEvents: 'none' }}>
          <span className="border-2 border-[#493323] bg-[#FFF2D5] px-1.5 py-0.5 font-pixel-label text-[7px] text-[#E96B9A] shadow-[2px_2px_0_#493323]">
            HOP! ♥
          </span>
        </Html>
      )}
    </group>
  );
}

/**
 * Interactive 3D Cat sitting near cottages with wagging tail.
 */
function Cat3D({
  position,
  rotY,
  coat,
  reducedMotion,
  onClick,
}: {
  position: [number, number, number];
  rotY: number;
  coat: string;
  reducedMotion: boolean;
  onClick: () => void;
}) {
  const tailRef = useRef<THREE.Mesh>(null);
  const [purr, setPurr] = useState(false);

  useFrame(({ clock }) => {
    if (reducedMotion || !tailRef.current) return;
    tailRef.current.rotation.z = Math.sin(clock.getElapsedTime() * 3.5) * 0.35;
  });

  return (
    <group
      position={position}
      rotation={[0, rotY, 0]}
      onClick={(e) => {
        e.stopPropagation();
        setPurr(true);
        window.setTimeout(() => setPurr(false), 900);
        onClick();
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      <mesh position={[0, 0.3, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.26, 0.55, 10]} />
        <meshStandardMaterial color={coat} />
      </mesh>
      <mesh position={[0, 0.68, 0.06]} castShadow>
        <sphereGeometry args={[0.23, 10, 10]} />
        <meshStandardMaterial color={coat} />
      </mesh>
      <mesh position={[-0.12, 0.9, 0.06]}>
        <coneGeometry args={[0.07, 0.16, 4]} />
        <meshStandardMaterial color={coat} />
      </mesh>
      <mesh position={[0.12, 0.9, 0.06]}>
        <coneGeometry args={[0.07, 0.16, 4]} />
        <meshStandardMaterial color={coat} />
      </mesh>
      <mesh ref={tailRef} position={[0, 0.22, -0.25]} rotation={[-0.7, 0, 0]}>
        <capsuleGeometry args={[0.05, 0.35, 4, 6]} />
        <meshStandardMaterial color={coat} />
      </mesh>
      {purr && (
        <Html position={[0, 1.25, 0]} center style={{ pointerEvents: 'none' }}>
          <span className="border-2 border-[#493323] bg-[#FFF2D5] px-1.5 py-0.5 font-pixel-label text-[7px] text-[#493323] shadow-[2px_2px_0_#493323]">
            PURR~ ♪
          </span>
        </Html>
      )}
    </group>
  );
}

/**
 * Flying 3D Bird gliding in gentle arcs overhead.
 */
function FlyingBird3D({
  center,
  color,
  reducedMotion,
}: {
  center: [number, number, number];
  color: string;
  reducedMotion: boolean;
}) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (reducedMotion || !ref.current) return;
    const t = clock.getElapsedTime() * 0.7;
    ref.current.position.set(
      center[0] + Math.cos(t) * 8,
      center[1] + Math.sin(t * 2) * 0.6,
      center[2] + Math.sin(t) * 6
    );
    ref.current.rotation.y = -t;
  });

  return (
    <group ref={ref} position={center}>
      <mesh>
        <capsuleGeometry args={[0.09, 0.22, 4, 6]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={[-0.22, 0.05, 0]} rotation={[0, 0, 0.3]}>
        <boxGeometry args={[0.35, 0.04, 0.18]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={[0.22, 0.05, 0]} rotation={[0, 0, -0.3]}>
        <boxGeometry args={[0.35, 0.04, 0.18]} />
        <meshStandardMaterial color={color} />
      </mesh>
    </group>
  );
}

/**
 * Buzzing 3D Bee looping around flower beds.
 */
function Bee3D({ origin, reducedMotion }: { origin: [number, number, number]; reducedMotion: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (reducedMotion || !ref.current) return;
    const t = clock.getElapsedTime() * 2.8;
    ref.current.position.set(
      origin[0] + Math.cos(t) * 0.9,
      origin[1] + 0.8 + Math.sin(t * 2) * 0.2,
      origin[2] + Math.sin(t) * 0.9
    );
  });

  return (
    <group ref={ref} position={origin}>
      <mesh>
        <sphereGeometry args={[0.1, 8, 8]} />
        <meshStandardMaterial color="#F4C542" />
      </mesh>
      <mesh position={[0, 0.1, 0]}>
        <boxGeometry args={[0.24, 0.03, 0.1]} />
        <meshStandardMaterial color="#FFFDF8" transparent opacity={0.85} />
      </mesh>
    </group>
  );
}

/**
 * Optional Collectible 3D Golden Star Flower
 */
function CollectibleStar3D({
  position,
  collected,
  onCollect,
}: {
  position: [number, number, number];
  collected: boolean;
  onCollect: () => void;
}) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (ref.current && !collected) {
      ref.current.rotation.y = clock.getElapsedTime() * 2;
      ref.current.position.y = 0.7 + Math.sin(clock.getElapsedTime() * 3) * 0.14;
    }
  });

  if (collected) return null;

  return (
    <mesh
      ref={ref}
      position={[position[0], 0.7, position[2]]}
      onClick={(e) => {
        e.stopPropagation();
        onCollect();
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
      castShadow
    >
      <octahedronGeometry args={[0.38, 0]} />
      <meshStandardMaterial color="#F4C542" emissive="#F4C542" emissiveIntensity={0.45} />
    </mesh>
  );
}

/**
 * Warm glowing fantasy village street lights placed cleanly along the winding trail.
 */
function VillageStreetLights3D({ lanternGlow }: { lanternGlow: number }) {
  const streetLights = useMemo(() => {
    const benches = [
      [4.6, 15],
      [2.4, -24],
      [2.4, -64],
    ];
    const tSamples = [0.05, 0.13, 0.21, 0.29, 0.34, 0.46, 0.54, 0.63, 0.72, 0.81, 0.90];
    const lights: { pos: [number, number, number]; rotY: number }[] = [];

    for (let i = 0; i < tSamples.length; i++) {
      const t = tSamples[i];
      const pt = TRAIL_CURVE.getPointAt(t);
      const tan = TRAIL_CURVE.getTangentAt(t).normalize();
      const perp = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
      const preferred = i % 2 === 0 ? 1 : -1;

      for (const side of [preferred, -preferred]) {
        const cx = pt.x + perp.x * side * 3.3;
        const cz = pt.z + perp.z * side * 3.3;

        if (distanceToTrail(cx, cz) < 2.85) continue;
        if (Math.hypot(cx - BRIDGE_INFO.pos.x, cz - BRIDGE_INFO.pos.z) < 4.8) continue;
        if (Math.abs(cz - BRIDGE_INFO.pos.z) < 3.2) continue;
        if (!isClearOfBuildings(cx, cz, 4.4)) continue;
        if (benches.some(([bx, bz]) => Math.hypot(cx - bx, cz - bz) < 2.6)) continue;

        const rotY = Math.atan2(pt.x - cx, pt.z - cz);
        lights.push({ pos: [cx, getTerrainHeight(cx, cz), cz], rotY });
        break;
      }
    }

    return lights;
  }, []);

  const bulbEmissive = Math.max(0.25, lanternGlow * 1.45);

  return (
    <group>
      {streetLights.map((light, idx) => (
        <group key={`street-light-${idx}`} position={light.pos} rotation={[0, light.rotY, 0]}>
          {/* Stone plinth base */}
          <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.2, 0.28, 0.28, 6]} />
            <meshStandardMaterial color="#8D867C" roughness={0.85} />
          </mesh>
          {/* Tapered timber/iron post */}
          <mesh position={[0, 1.82, 0]} castShadow>
            <cylinderGeometry args={[0.075, 0.115, 3.2, 8]} />
            <meshStandardMaterial color="#493323" roughness={0.75} />
          </mesh>
          {/* Gold collar ring */}
          <mesh position={[0, 2.72, 0]}>
            <cylinderGeometry args={[0.12, 0.12, 0.12, 8]} />
            <meshStandardMaterial color="#F4C542" roughness={0.45} />
          </mesh>
          {/* Top crossbeam bracket leaning slightly over trail edge */}
          <mesh position={[0, 3.38, 0.26]} castShadow>
            <boxGeometry args={[0.14, 0.14, 0.72]} />
            <meshStandardMaterial color="#6D3F20" roughness={0.8} />
          </mesh>
          {/* Hanging Lantern */}
          <group position={[0, 3.06, 0.54]}>
            <mesh position={[0, 0.22, 0]} castShadow>
              <coneGeometry args={[0.25, 0.18, 6]} />
              <meshStandardMaterial color="#493323" />
            </mesh>
            <mesh position={[0, 0, 0]}>
              <cylinderGeometry args={[0.16, 0.13, 0.34, 6]} />
              <meshStandardMaterial
                color="#FFF0A8"
                emissive="#FFB838"
                emissiveIntensity={bulbEmissive}
              />
            </mesh>
            <mesh position={[0, -0.2, 0]}>
              <coneGeometry args={[0.14, 0.1, 6]} />
              <meshStandardMaterial color="#493323" />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}

interface VillageFloraAndCreaturesProps {
  reducedMotion: boolean;
  windSpeedKmh?: number;
  showButterflies?: boolean;
  lanternGlow?: number;
  collectedStars: string[];
  onCollectStar: (id: string) => void;
  onCuteChirp: () => void;
}

/**
 * Towering Gnarled Ancient Woodland Canopy Trees + Overhead Paper String-Lantern Garlands
 * & Drifting Forest Fireflies — matching the magical fairy-tale forest atmosphere!
 */
function WoodlandCanopyAndGarlands3D({
  reducedMotion,
  lanternGlow,
}: {
  reducedMotion: boolean;
  lanternGlow: number;
}) {
  const textures = useMemo(() => getWoodlandTextures(), []);
  const heroLeafClusterGeo = useMemo(() => createBotanicalClusterGeometry(2.55, 2.2, true), []);
  const garlandsRef = useRef<THREE.Group>(null);
  const firefliesRef = useRef<THREE.InstancedMesh>(null);

  const archPairs = useMemo(
    () => [
      { left: [-8.2, 30] as [number, number], right: [8.5, 30] as [number, number], h: 7.4 },
      { left: [-8.2, 13] as [number, number], right: [8.2, 11] as [number, number], h: 7.6 },
      { left: [-8.6, -2] as [number, number], right: [8.6, -1.5] as [number, number], h: 7.8 },
      { left: [-8.2, -24] as [number, number], right: [8.2, -25] as [number, number], h: 7.5 },
      { left: [-8.2, -46] as [number, number], right: [8.2, -47] as [number, number], h: 7.6 },
      { left: [-8.2, -68] as [number, number], right: [8.2, -69] as [number, number], h: 7.4 },
    ],
    []
  );

  // Precompute curved overhead bough tubes, catenary lantern ropes, and glowing lantern positions
  const garlandData = useMemo(() => {
    const lanternPalette = ['#FFA036', '#FFD55C', '#A6E688', '#FFA036', '#FFD55C', '#A6E688', '#FF9F38'];
    return archPairs.map((pair, pi) => {
      const [lx, lz] = pair.left;
      const [rx, rz] = pair.right;
      const ly = getTerrainHeight(lx, lz);
      const ry = getTerrainHeight(rx, rz);

      const leftBranchCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(lx, ly + 3.4, lz),
        new THREE.Vector3(lx * 0.72, ly + 5.2, lz - 0.2),
        new THREE.Vector3(lx * 0.48, ly + 6.4, lz + 0.1),
      ]);
      const rightBranchCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(rx, ry + 3.4, rz),
        new THREE.Vector3(rx * 0.72, ry + 5.3, rz + 0.2),
        new THREE.Vector3(rx * 0.48, ry + 6.5, rz - 0.1),
      ]);

      const ropeStart = new THREE.Vector3(lx * 0.72, ly + 5.65, lz);
      const ropeEnd = new THREE.Vector3(rx * 0.72, ry + 5.65, rz);
      const ropeMid = ropeStart
        .clone()
        .lerp(ropeEnd, 0.5)
        .add(new THREE.Vector3(0, -1.25, 0));
      const ropeCurve = new THREE.CatmullRomCurve3([ropeStart, ropeMid, ropeEnd]);

      const lanterns = lanternPalette.map((color, li) => {
        const u = 0.14 + (li / (lanternPalette.length - 1)) * 0.72;
        const pos = ropeCurve.getPointAt(u);
        return { pos, color };
      });

      return {
        pi,
        lx,
        ly,
        lz,
        rx,
        ry,
        rz,
        leftBranchGeo: new THREE.TubeGeometry(leftBranchCurve, 14, 0.34, 8, false),
        rightBranchGeo: new THREE.TubeGeometry(rightBranchCurve, 14, 0.34, 8, false),
        ropeGeo: new THREE.TubeGeometry(ropeCurve, 18, 0.03, 6, false),
        lanterns,
      };
    });
  }, [archPairs]);

  // Ambient floating golden woodland fireflies & dappled sun motes across the forest trail
  const fireflies = useMemo(() => {
    return Array.from({ length: 54 }).map((_, i) => {
      const s1 = Math.sin(i * 19.3) * 0.5 + 0.5;
      const s2 = Math.cos(i * 27.1) * 0.5 + 0.5;
      return {
        baseX: (s1 - 0.5) * 26,
        baseY: 0.9 + s2 * 4.4,
        baseZ: 42 - (i / 54) * 126,
        speed: 0.6 + (i % 5) * 0.22,
        phase: i * 1.15,
      };
    });
  }, []);

  const ffDummy = useMemo(() => new THREE.Object3D(), []);
  useFrame(({ clock }) => {
    if (reducedMotion) return;
    const t = clock.getElapsedTime();
    if (garlandsRef.current) {
      garlandsRef.current.children.forEach((child, idx) => {
        child.rotation.z = Math.sin(t * 1.3 + idx * 0.9) * 0.015;
      });
    }
    if (firefliesRef.current) {
      fireflies.forEach((ff, i) => {
        ffDummy.position.set(
          ff.baseX + Math.sin(t * ff.speed + ff.phase) * 0.85,
          ff.baseY + Math.sin(t * ff.speed * 1.4 + ff.phase) * 0.45,
          ff.baseZ + Math.cos(t * ff.speed * 0.9 + ff.phase) * 0.7
        );
        const pulse = 0.65 + Math.sin(t * 3.4 + ff.phase) * 0.35;
        ffDummy.scale.setScalar(pulse);
        ffDummy.updateMatrix();
        firefliesRef.current!.setMatrixAt(i, ffDummy.matrix);
      });
      firefliesRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  const lanternEmissive = Math.max(0.85, lanternGlow * 1.75);

  return (
    <group>
      {/* Towering Ancient Woodland Canopy Oak Pairs */}
      {garlandData.map((g) => (
        <group key={`arch-${g.pi}`}>
          {/* Left Hero Tree Trunk + Flared Gnarled Roots + Overhead Bough */}
          <group position={[g.lx, g.ly, g.lz]}>
            <mesh position={[0, 2.5, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.52, 0.92, 5.2, 12]} />
              <meshStandardMaterial map={textures.barkMap} color="#6E4427" roughness={0.92} />
            </mesh>
            {[0, 1.5, 3.1, 4.7].map((ra, ri) => (
              <mesh
                key={ri}
                position={[Math.cos(ra) * 0.78, 0.32, Math.sin(ra) * 0.78]}
                rotation={[Math.sin(ra) * 0.55, ra, -Math.cos(ra) * 0.55]}
                castShadow
              >
                <capsuleGeometry args={[0.24, 0.85, 6, 8]} />
                <meshStandardMaterial map={textures.barkMap} color="#5C371E" roughness={0.94} />
              </mesh>
            ))}
            {[
              [-0.85, 5.8, 0.4, 1.15, '#72B060'],
              [0.95, 6.3, -0.5, 1.25, '#88C471'],
              [0, 6.95, 0.2, 1.1, '#9CD482'],
              [g.lx < 0 ? 1.85 : -1.85, 5.65, 0.12, 0.96, '#7AB666'],
              [g.lx < 0 ? 3.55 : -3.55, 6.28, 0.08, 0.92, '#8CC875'],
            ].map(([cx, cy, cz, sc, col], ci) => (
              <mesh
                key={ci}
                geometry={heroLeafClusterGeo}
                position={[cx as number, cy as number, cz as number]}
                rotation={[0.15, ci * 1.1, 0]}
                scale={sc as number}
                castShadow
              >
                <meshStandardMaterial
                  map={textures.oakLeafCardMap}
                  color={col as string}
                  alphaTest={0.42}
                  side={THREE.DoubleSide}
                  roughness={0.84}
                />
              </mesh>
            ))}
          </group>

          {/* Right Hero Tree Trunk + Flared Roots + Canopy (including outward branch clusters) */}
          <group position={[g.rx, g.ry, g.rz]}>
            <mesh position={[0, 2.5, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.52, 0.92, 5.2, 12]} />
              <meshStandardMaterial map={textures.barkMap} color="#6E4427" roughness={0.92} />
            </mesh>
            {[0.4, 2.0, 3.6, 5.2].map((ra, ri) => (
              <mesh
                key={ri}
                position={[Math.cos(ra) * 0.78, 0.32, Math.sin(ra) * 0.78]}
                rotation={[Math.sin(ra) * 0.55, ra, -Math.cos(ra) * 0.55]}
                castShadow
              >
                <capsuleGeometry args={[0.24, 0.85, 6, 8]} />
                <meshStandardMaterial map={textures.barkMap} color="#5C371E" roughness={0.94} />
              </mesh>
            ))}
            {[
              [-0.95, 6.2, -0.4, 1.2, '#7BB566'],
              [0.85, 5.8, 0.5, 1.12, '#6BA859'],
              [0, 6.9, -0.2, 1.08, '#95CE7C'],
              [-1.85, 5.75, -0.1, 0.96, '#7CB566'],
              [-3.55, 6.38, -0.08, 0.92, '#8DC976'],
            ].map(([cx, cy, cz, sc, col], ci) => (
              <mesh
                key={ci}
                geometry={heroLeafClusterGeo}
                position={[cx as number, cy as number, cz as number]}
                rotation={[-0.12, ci * 1.2, 0]}
                scale={sc as number}
                castShadow
              >
                <meshStandardMaterial
                  map={textures.oakLeafCardMap}
                  color={col as string}
                  alphaTest={0.42}
                  side={THREE.DoubleSide}
                  roughness={0.84}
                />
              </mesh>
            ))}
          </group>

          {/* Own Separate Boughs for Left & Right Hero Trees (clear open sky between them!) */}
          <mesh geometry={g.leftBranchGeo} castShadow>
            <meshStandardMaterial map={textures.barkMap} color="#613B21" roughness={0.92} />
          </mesh>
          <mesh geometry={g.rightBranchGeo} castShadow>
            <meshStandardMaterial map={textures.barkMap} color="#613B21" roughness={0.92} />
          </mesh>
        </group>
      ))}

      {/* Glowing Overhead Catenary String-Lantern Garlands */}
      <group ref={garlandsRef}>
        {garlandData.map((g) => (
          <group key={`garland-${g.pi}`}>
            <mesh geometry={g.ropeGeo}>
              <meshStandardMaterial color="#3A281A" roughness={0.9} />
            </mesh>
            {g.lanterns.map((ln, li) => (
              <group key={`paper-lantern-${g.pi}-${li}`} position={[ln.pos.x, ln.pos.y - 0.14, ln.pos.z]}>
                <mesh position={[0, 0.13, 0]}>
                  <cylinderGeometry args={[0.05, 0.06, 0.05, 8]} />
                  <meshStandardMaterial color="#3D2719" />
                </mesh>
                <mesh>
                  <sphereGeometry args={[0.21, 12, 10]} />
                  <meshStandardMaterial
                    color={ln.color}
                    emissive={ln.color}
                    emissiveIntensity={lanternEmissive}
                    roughness={0.35}
                  />
                </mesh>
                <mesh position={[0, -0.17, 0]}>
                  <cylinderGeometry args={[0.05, 0.04, 0.04, 8]} />
                  <meshStandardMaterial color="#3D2719" />
                </mesh>
              </group>
            ))}
          </group>
        ))}
      </group>

      {/* Ambient Floating Golden Woodland Fireflies */}
      <instancedMesh ref={firefliesRef} args={[undefined, undefined, fireflies.length]} frustumCulled={false}>
        <sphereGeometry args={[0.065, 6, 6]} />
        <meshBasicMaterial color="#FFE98A" transparent opacity={0.82} />
      </instancedMesh>
    </group>
  );
}

export function VillageFloraAndCreatures({
  reducedMotion,
  windSpeedKmh = 8,
  showButterflies = true,
  lanternGlow = 0.2,
  collectedStars,
  onCollectStar,
  onCuteChirp,
}: VillageFloraAndCreaturesProps) {
  return (
    <group>
      <InstancedMeadowFlora reducedMotion={reducedMotion} windSpeedKmh={windSpeedKmh} />
      <WoodlandCanopyAndGarlands3D reducedMotion={reducedMotion} lanternGlow={lanternGlow} />
      <VillageStreetLights3D lanternGlow={lanternGlow} />

      {/* 3D Park Benches & Lanterns cleanly beside the Road (never on the road) */}
      {[
        { pos: [4.6, 0, 15] as [number, number, number], rot: -0.45 },
        { pos: [2.4, 0, -24] as [number, number, number], rot: -0.38 },
        { pos: [2.4, 0, -64] as [number, number, number], rot: -0.5 },
      ].map((b, i) => (
        <group key={`bench-${i}`} position={b.pos} rotation={[0, b.rot, 0]}>
          <mesh position={[0, 0.35, 0]} castShadow>
            <boxGeometry args={[1.6, 0.12, 0.65]} />
            <meshStandardMaterial color="#8B542F" />
          </mesh>
          <mesh position={[0, 0.65, -0.26]} castShadow>
            <boxGeometry args={[1.6, 0.45, 0.1]} />
            <meshStandardMaterial color="#8B542F" />
          </mesh>
          <mesh position={[-0.65, 0.18, 0]}>
            <boxGeometry args={[0.14, 0.36, 0.5]} />
            <meshStandardMaterial color="#493323" />
          </mesh>
          <mesh position={[0.65, 0.18, 0]}>
            <boxGeometry args={[0.14, 0.36, 0.5]} />
            <meshStandardMaterial color="#493323" />
          </mesh>
        </group>
      ))}

      {/* Mushroom Clusters */}
      {[
        [-8.5, 0, 12],
        [9.5, 0, -14],
        [-9.2, 0, -48],
        [9.2, 0, -68],
      ].map(([mx, my, mz], i) => (
        <group key={`mush-${i}`} position={[mx, my, mz]}>
          <mesh position={[0, 0.18, 0]}>
            <cylinderGeometry args={[0.1, 0.12, 0.36, 6]} />
            <meshStandardMaterial color="#FFF2D5" />
          </mesh>
          <mesh position={[0, 0.38, 0]} castShadow>
            <coneGeometry args={[0.32, 0.26, 8]} />
            <meshStandardMaterial color="#F47745" />
          </mesh>
          <mesh position={[0.42, 0.12, 0.2]}>
            <cylinderGeometry args={[0.07, 0.08, 0.24, 6]} />
            <meshStandardMaterial color="#FFF2D5" />
          </mesh>
          <mesh position={[0.42, 0.25, 0.2]} castShadow>
            <coneGeometry args={[0.2, 0.18, 8]} />
            <meshStandardMaterial color="#E96B9A" />
          </mesh>
        </group>
      ))}

      {/* Interactive Blooming Flower Clusters (placed cleanly off the road) */}
      <InteractiveFlowerCluster3D position={[-5.8, 0, 28]} color="#E96B9A" onBloom={onCuteChirp} />
      <InteractiveFlowerCluster3D position={[-1.2, 0, 10]} color="#9463C7" onBloom={onCuteChirp} />
      <InteractiveFlowerCluster3D position={[-2.6, 0, -3]} color="#F47745" onBloom={onCuteChirp} />
      <InteractiveFlowerCluster3D position={[-1.8, 0, -31]} color="#E96B9A" onBloom={onCuteChirp} />
      <InteractiveFlowerCluster3D position={[-5.6, 0, -52]} color="#55B9D5" onBloom={onCuteChirp} />
      <InteractiveFlowerCluster3D position={[-2.4, 0, -74]} color="#9463C7" onBloom={onCuteChirp} />

      {/* Optional Collectible Star Flowers */}
      {[
        { id: 'star-1', pos: [8.4, 0, 19] as [number, number, number] },
        { id: 'star-2', pos: [-9.0, 0, -6] as [number, number, number] },
        { id: 'star-3', pos: [10.0, 0, -54] as [number, number, number] },
        { id: 'star-4', pos: [-8.5, 0, -75] as [number, number, number] },
      ].map((s) => (
        <CollectibleStar3D
          key={s.id}
          position={s.pos}
          collected={collectedStars.includes(s.id)}
          onCollect={() => onCollectStar(s.id)}
        />
      ))}

      {/* Living 3D Creatures */}
      {showButterflies && (
        <>
          <Butterfly3D origin={[-1.5, 0.2, 31]} color="#F4C542" reducedMotion={reducedMotion} onClick={onCuteChirp} />
          <Butterfly3D origin={[5.0, 0.2, 7]} color="#E96B9A" reducedMotion={reducedMotion} onClick={onCuteChirp} />
          <Butterfly3D origin={[3.8, 0.2, -33]} color="#55B9D5" reducedMotion={reducedMotion} onClick={onCuteChirp} />
          <Butterfly3D origin={[-2.0, 0.2, -55]} color="#9463C7" reducedMotion={reducedMotion} onClick={onCuteChirp} />
        </>
      )}

      <Bee3D origin={[7.2, 0.2, 6]} reducedMotion={reducedMotion} />
      <Bee3D origin={[-4.0, 0.2, -21]} reducedMotion={reducedMotion} />
      <Bee3D origin={[5.2, 0.2, -77]} reducedMotion={reducedMotion} />

      <Rabbit3D origin={[5.4, 0, 14]} coat="#FFFDF8" reducedMotion={reducedMotion} onClick={onCuteChirp} />
      <Rabbit3D origin={[-3.2, 0, -45]} coat="#E3A86E" reducedMotion={reducedMotion} onClick={onCuteChirp} />

      <Cat3D position={[-7.5, 0, 23.2]} rotY={0.7} coat="#F47745" reducedMotion={reducedMotion} onClick={onCuteChirp} />
      <Cat3D position={[-7.8, 0, -55.8]} rotY={0.6} coat="#493323" reducedMotion={reducedMotion} onClick={onCuteChirp} />
      <Cat3D position={[7.2, 0, -76.8]} rotY={-0.6} coat="#F47745" reducedMotion={reducedMotion} onClick={onCuteChirp} />

      <FlyingBird3D center={[0, 7.5, 18]} color="#55B9D5" reducedMotion={reducedMotion} />
      <FlyingBird3D center={[2, 8.2, -36]} color="#F47745" reducedMotion={reducedMotion} />
      <FlyingBird3D center={[-1, 7.8, -68]} color="#F4C542" reducedMotion={reducedMotion} />
    </group>
  );
}
