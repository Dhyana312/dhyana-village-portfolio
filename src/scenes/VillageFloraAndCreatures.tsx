import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { BRIDGE_INFO, DESTINATIONS_3D, TRAIL_CURVE, distanceToRiver, distanceToTrail, getTerrainHeight } from '../data/world3d';
import { getWoodlandTextures } from './woodlandTextures';

const FLOWER_PALETTE = [
  '#E96B9A', // Pink
  '#F4C542', // Sunshine yellow
  '#F47745', // Bright orange
  '#9463C7', // Lavender
  '#55B9D5', // Sky blue
  '#FFFDF8', // White daisy
];

function isClearOfBuildings(x: number, z: number, minRadius = 6.2): boolean {
  for (const dest of Object.values(DESTINATIONS_3D)) {
    const [bx, , bz] = dest.buildingPos;
    if (Math.hypot(x - bx, z - bz) < minRadius) return false;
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
interface InstancedMeadowFloraProps {
  reducedMotion: boolean;
  windSpeedKmh: number;
}

function InstancedMeadowFlora({ reducedMotion, windSpeedKmh }: InstancedMeadowFloraProps) {
  const textures = useMemo(() => getWoodlandTextures(), []);
  const flowerStemsRef = useRef<THREE.InstancedMesh>(null);
  const flowerHeadsRef = useRef<THREE.InstancedMesh>(null);
  const grassRef = useRef<THREE.InstancedMesh>(null);
  const bushRef = useRef<THREE.InstancedMesh>(null);
  const oakTrunksRef = useRef<THREE.InstancedMesh>(null);
  const oakBranchesRef = useRef<THREE.InstancedMesh>(null);
  const oakCanopyRef = useRef<THREE.InstancedMesh>(null);
  const pineTrunksRef = useRef<THREE.InstancedMesh>(null);
  const pineTiersRef = useRef<THREE.InstancedMesh>(null);
  const petalsRef = useRef<THREE.InstancedMesh>(null);

  const { flowers, grassSpots, bushes, oaks, pines, petals } = useMemo(() => {
    const fl: { x: number; y: number; z: number; scale: number; color: THREE.Color }[] = [];
    const gr: { x: number; y: number; z: number; scale: number; rot: number }[] = [];
    const bs: { x: number; y: number; z: number; scale: number; color: THREE.Color }[] = [];
    const oakList: { x: number; y: number; z: number; scale: number; rotY: number; paletteIdx: number }[] = [];
    const pineList: { x: number; y: number; z: number; scale: number; color: THREE.Color }[] = [];

    const rand = (seed: number) => {
      const s = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
      return s - Math.floor(s);
    };

    // Place 460 colourful flowers evenly from entrance (+48) all the way past Connect Station (-108)
    let attempts = 0;
    while (fl.length < 460 && attempts < 3600) {
      attempts++;
      const x = (rand(attempts * 1.1) - 0.5) * 60;
      const z = 48 - rand(attempts * 2.3) * 156;
      if (distanceToTrail(x, z) < 2.85) continue;
      if (distanceToRiver(x, z) < 4.7) continue;
      if (!isClearOfBuildings(x, z, 5.2)) continue;
      const y = getTerrainHeight(x, z);
      const colorHex = FLOWER_PALETTE[Math.floor(rand(attempts * 3.7) * FLOWER_PALETTE.length)];
      fl.push({
        x,
        y,
        z,
        scale: 0.78 + rand(attempts * 4.9) * 0.68,
        color: new THREE.Color(colorHex),
      });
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

    // Place realistic branching oak trees + tall smooth rounded cypress trees (168 total)
    const cypressGreens = ['#247D3E', '#2D8D46', '#1D6B35'];
    attempts = 0;
    let totalPlaced = 0;
    while (totalPlaced < 168 && attempts < 4200) {
      attempts++;
      const isHorizonBackdrop = attempts % 5 === 0;
      const side = attempts % 2 === 0 ? 1 : -1;
      const x = isHorizonBackdrop
        ? (rand(attempts * 8.9) - 0.5) * 76
        : side * (11.5 + rand(attempts * 9.3) * 38);
      const z = isHorizonBackdrop
        ? -88 - rand(attempts * 10.1) * 34
        : 48 - rand(attempts * 10.7) * 165;
      if (distanceToTrail(x, z) < 5.5) continue;
      if (distanceToRiver(x, z) < 6.1) continue;
      if (!isClearOfBuildings(x, z, 6.8)) continue;
      const y = getTerrainHeight(x, z);
      const scale = 0.92 + rand(attempts * 11.4) * 0.78;
      totalPlaced++;

      if (totalPlaced % 4 === 0) {
        pineList.push({
          x,
          y,
          z,
          scale,
          color: new THREE.Color(cypressGreens[totalPlaced % cypressGreens.length]),
        });
      } else {
        oakList.push({
          x,
          y,
          z,
          scale,
          rotY: rand(attempts * 19.3) * Math.PI * 2,
          paletteIdx: totalPlaced % 3,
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

    return { flowers: fl, grassSpots: gr, bushes: bs, oaks: oakList, pines: pineList, petals: pt };
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();

    if (flowerStemsRef.current && flowerHeadsRef.current) {
      flowers.forEach((f, i) => {
        dummy.position.set(f.x, f.y + 0.18 * f.scale, f.z);
        dummy.scale.setScalar(f.scale);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        flowerStemsRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(f.x, f.y + 0.38 * f.scale, f.z);
        dummy.updateMatrix();
        flowerHeadsRef.current!.setMatrixAt(i, dummy.matrix);
        flowerHeadsRef.current!.setColorAt(i, f.color);
      });
      flowerStemsRef.current.instanceMatrix.needsUpdate = true;
      flowerHeadsRef.current.instanceMatrix.needsUpdate = true;
      if (flowerHeadsRef.current.instanceColor) flowerHeadsRef.current.instanceColor.needsUpdate = true;
      flowerStemsRef.current.computeBoundingSphere();
      flowerHeadsRef.current.computeBoundingSphere();
    }

    if (grassRef.current) {
      grassSpots.forEach((g, i) => {
        dummy.position.set(g.x, g.y + 0.2 * g.scale, g.z);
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
        dummy.position.set(b.x, b.y + 0.48 * b.scale, b.z);
        dummy.rotation.set(0, (i * 0.7) % Math.PI, 0);
        dummy.scale.set(b.scale * 1.25, b.scale * 0.85, b.scale * 1.25);
        dummy.updateMatrix();
        bushRef.current!.setMatrixAt(i, dummy.matrix);
        bushRef.current!.setColorAt(i, b.color);
      });
      bushRef.current.instanceMatrix.needsUpdate = true;
      if (bushRef.current.instanceColor) bushRef.current.instanceColor.needsUpdate = true;
      bushRef.current.computeBoundingSphere();
    }

    // Oak Trees: tapered root-flared trunk + 3 spreading limbs + 5 layered foliage clusters (Photo 5)
    if (oakTrunksRef.current && oakBranchesRef.current && oakCanopyRef.current) {
      const canopyShades = [
        ['#2D7C35', '#3B9741', '#4FB34D', '#62C758', '#3F9E43'],
        ['#267030', '#348E3C', '#47AA49', '#5AC053', '#36933E'],
        ['#318137', '#429C45', '#57B851', '#6ACA5E', '#48A549'],
      ];
      const puffOffsets: [number, number, number, number][] = [
        [0, 3.65, 0, 1.38],
        [-0.95, 3.05, 0.45, 1.12],
        [0.95, 3.08, -0.35, 1.14],
        [0.18, 3.12, 0.92, 1.08],
        [-0.22, 3.15, -0.9, 1.06],
      ];

      oaks.forEach((oak, i) => {
        // Trunk
        dummy.position.set(oak.x, oak.y + 1.25 * oak.scale, oak.z);
        dummy.rotation.set(0, oak.rotY, 0);
        dummy.scale.setScalar(oak.scale);
        dummy.updateMatrix();
        oakTrunksRef.current!.setMatrixAt(i, dummy.matrix);

        // 3 spreading branches angling out from y = 2.05
        for (let bi = 0; bi < 3; bi++) {
          const ang = oak.rotY + bi * ((Math.PI * 2) / 3);
          const bx = oak.x + Math.cos(ang) * 0.48 * oak.scale;
          const bz = oak.z + Math.sin(ang) * 0.48 * oak.scale;
          dummy.position.set(bx, oak.y + 2.38 * oak.scale, bz);
          dummy.rotation.set(Math.sin(ang) * 0.62, ang, -Math.cos(ang) * 0.62);
          dummy.scale.set(oak.scale, oak.scale, oak.scale);
          dummy.updateMatrix();
          oakBranchesRef.current!.setMatrixAt(i * 3 + bi, dummy.matrix);
        }

        // 5 overlapping rich foliage clouds
        const palette = canopyShades[oak.paletteIdx];
        puffOffsets.forEach(([ox, oy, oz, rScale], pi) => {
          const cos = Math.cos(oak.rotY);
          const sin = Math.sin(oak.rotY);
          const wx = oak.x + (ox * cos - oz * sin) * oak.scale;
          const wz = oak.z + (ox * sin + oz * cos) * oak.scale;
          dummy.position.set(wx, oak.y + oy * oak.scale, wz);
          dummy.rotation.set(0, oak.rotY + pi * 0.5, 0);
          dummy.scale.set(
            oak.scale * rScale * 1.08,
            oak.scale * rScale * 0.88,
            oak.scale * rScale * 1.08
          );
          dummy.updateMatrix();
          const idx = i * 5 + pi;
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

    // Tall Smooth Columnar Cypress Trees (Matching Reference Foliage)
    if (pineTrunksRef.current && pineTiersRef.current) {
      pines.forEach((pine, i) => {
        dummy.position.set(pine.x, pine.y + 0.9 * pine.scale, pine.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(pine.scale);
        dummy.updateMatrix();
        pineTrunksRef.current!.setMatrixAt(i, dummy.matrix);

        const yaw = (i * 1.37) % (Math.PI * 2);
        const sideOffsetX = Math.cos(yaw) * 0.58 * pine.scale;
        const sideOffsetZ = Math.sin(yaw) * 0.58 * pine.scale;
        const parts = [
          // Tall rounded columnar body
          { dx: 0, y: 3.15, dz: 0, sx: 0.95, sy: 1.18, sz: 0.95, shade: 1.04 },
          // Fuller lower skirt for organic tapered silhouette
          { dx: 0, y: 1.88, dz: 0, sx: 1.22, sy: 0.58, sz: 1.22, shade: 0.92 },
          // Companion twin cypress shoot
          { dx: sideOffsetX, y: 1.95, dz: sideOffsetZ, sx: 0.56, sy: 0.7, sz: 0.56, shade: 1.1 },
        ];
        parts.forEach((part, ti) => {
          dummy.position.set(pine.x + part.dx, pine.y + part.y * pine.scale, pine.z + part.dz);
          dummy.rotation.set(0, yaw + ti * 0.4, 0);
          dummy.scale.set(pine.scale * part.sx, pine.scale * part.sy, pine.scale * part.sz);
          dummy.updateMatrix();
          const idx = i * 3 + ti;
          pineTiersRef.current!.setMatrixAt(idx, dummy.matrix);
          pineTiersRef.current!.setColorAt(idx, pine.color.clone().multiplyScalar(part.shade));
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
  }, [flowers, grassSpots, bushes, oaks, pines, petals]);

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
    if (flowerHeadsRef.current) {
      flowerHeadsRef.current.position.x = Math.sin(t * 1.8 * windRatio) * 0.03 * windRatio;
    }
  });

  return (
    <group>
      {/* Flower Stems */}
      <instancedMesh ref={flowerStemsRef} args={[undefined, undefined, flowers.length]} frustumCulled={false}>
        <cylinderGeometry args={[0.04, 0.05, 0.36, 5]} />
        <meshStandardMaterial color="#21833C" />
      </instancedMesh>
      {/* Colourful Flower Blossoms */}
      <instancedMesh ref={flowerHeadsRef} args={[undefined, undefined, flowers.length]} castShadow frustumCulled={false}>
        <dodecahedronGeometry args={[0.21, 1]} />
        <meshStandardMaterial roughness={0.62} />
      </instancedMesh>

      {/* Grass Tufts */}
      <instancedMesh ref={grassRef} args={[undefined, undefined, grassSpots.length]} frustumCulled={false}>
        <coneGeometry args={[0.16, 0.42, 5]} />
        <meshStandardMaterial color="#2A8A3E" />
      </instancedMesh>

      {/* Lush Leafy Bushes */}
      <instancedMesh ref={bushRef} args={[undefined, undefined, bushes.length]} castShadow receiveShadow frustumCulled={false}>
        <sphereGeometry args={[0.68, 12, 10]} />
        <meshStandardMaterial roughness={0.85} />
      </instancedMesh>

      {/* Branching Oak Trees (Flared Textured Bark Trunk + Limbs + Layered Lush Canopy) */}
      <instancedMesh ref={oakTrunksRef} args={[undefined, undefined, oaks.length]} castShadow receiveShadow frustumCulled={false}>
        <cylinderGeometry args={[0.24, 0.48, 2.6, 10]} />
        <meshStandardMaterial map={textures.barkMap} color="#7D4C27" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={oakBranchesRef} args={[undefined, undefined, oaks.length * 3]} castShadow frustumCulled={false}>
        <cylinderGeometry args={[0.1, 0.17, 1.45, 7]} />
        <meshStandardMaterial map={textures.barkMap} color="#7A4925" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={oakCanopyRef} args={[undefined, undefined, oaks.length * 5]} castShadow receiveShadow frustumCulled={false}>
        <sphereGeometry args={[1.0, 14, 12]} />
        <meshStandardMaterial roughness={0.82} />
      </instancedMesh>

      {/* Tall Smooth Columnar Cypress Trees */}
      <instancedMesh ref={pineTrunksRef} args={[undefined, undefined, pines.length]} castShadow frustumCulled={false}>
        <cylinderGeometry args={[0.18, 0.3, 1.8, 8]} />
        <meshStandardMaterial map={textures.barkMap} color="#6D3F20" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={pineTiersRef} args={[undefined, undefined, pines.length * 3]} castShadow receiveShadow frustumCulled={false}>
        <capsuleGeometry args={[0.72, 2.55, 10, 16]} />
        <meshStandardMaterial roughness={0.82} />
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
      {[
        [-0.3, 0],
        [0.25, 0.2],
        [0, -0.25],
      ].map(([fx, fz], i) => (
        <group key={i} position={[fx, 0, fz]}>
          <mesh position={[0, 0.25, 0]}>
            <cylinderGeometry args={[0.04, 0.05, 0.5, 6]} />
            <meshStandardMaterial color="#21833C" />
          </mesh>
          <mesh position={[0, 0.55, 0]} castShadow>
            <dodecahedronGeometry args={[0.24, 0]} />
            <meshStandardMaterial color={i === 1 ? '#F4C542' : color} />
          </mesh>
        </group>
      ))}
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

  const isLit = lanternGlow > 0.35;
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
            {isLit && (
              <>
                <mesh>
                  <sphereGeometry args={[0.38, 8, 8]} />
                  <meshBasicMaterial color="#FFE18C" transparent opacity={0.18} depthWrite={false} />
                </mesh>
                <pointLight
                  color="#FFCA63"
                  intensity={lanternGlow * 3.8}
                  distance={15}
                  decay={1.6}
                  position={[0, -0.15, 0]}
                />
              </>
            )}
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
  sunbeamOpacity?: number;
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
        new THREE.Vector3(lx * 0.65, ly + 5.9, lz - 0.3),
        new THREE.Vector3(lx * 0.12, ly + pair.h + 0.3, (lz + rz) * 0.5),
      ]);
      const rightBranchCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(rx, ry + 3.4, rz),
        new THREE.Vector3(rx * 0.65, ry + 6.0, rz + 0.3),
        new THREE.Vector3(rx * 0.1, ry + pair.h + 0.4, (lz + rz) * 0.5),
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
              [-0.8, 5.9, 0.4, 2.0, '#266C37'],
              [0.9, 6.4, -0.5, 2.2, '#348342'],
              [0, 7.1, 0.2, 1.9, '#489F4C'],
            ].map(([cx, cy, cz, cr, col], ci) => (
              <mesh key={ci} position={[cx as number, cy as number, cz as number]} scale={[1.15, 0.78, 1.15]} castShadow>
                <sphereGeometry args={[cr as number, 12, 10]} />
                <meshStandardMaterial color={col as string} roughness={0.84} />
              </mesh>
            ))}
          </group>

          {/* Right Hero Tree Trunk + Flared Roots + Canopy */}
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
              [-0.9, 6.3, -0.4, 2.1, '#2D773B'],
              [0.8, 5.9, 0.5, 2.0, '#246633'],
              [0, 7.0, -0.2, 1.85, '#469C4A'],
            ].map(([cx, cy, cz, cr, col], ci) => (
              <mesh key={ci} position={[cx as number, cy as number, cz as number]} scale={[1.15, 0.78, 1.15]} castShadow>
                <sphereGeometry args={[cr as number, 12, 10]} />
                <meshStandardMaterial color={col as string} roughness={0.84} />
              </mesh>
            ))}
          </group>

          {/* Sweeping Overhead Boughs Framing the Trail Sky */}
          <mesh geometry={g.leftBranchGeo} castShadow>
            <meshStandardMaterial map={textures.barkMap} color="#613B21" roughness={0.92} />
          </mesh>
          <mesh geometry={g.rightBranchGeo} castShadow>
            <meshStandardMaterial map={textures.barkMap} color="#613B21" roughness={0.92} />
          </mesh>
          <mesh
            position={[(g.lx + g.rx) * 0.08, Math.max(g.ly, g.ry) + 8.3, (g.lz + g.rz) * 0.5]}
            scale={[2.6, 0.9, 1.5]}
            castShadow
          >
            <sphereGeometry args={[1.65, 14, 10]} />
            <meshStandardMaterial color="#2D783B" roughness={0.84} />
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

function GoldenForestSunbeams3D({
  opacity,
  reducedMotion,
}: {
  opacity: number;
  reducedMotion: boolean;
}) {
  const beamsRef = useRef<THREE.Group>(null);
  const beams = useMemo(
    () => [
      { pos: [-2.5, 6.2, 28] as [number, number, number], r: 3.1, h: 14, rz: 0.28 },
      { pos: [2.8, 6.4, 12] as [number, number, number], r: 3.4, h: 15, rz: 0.24 },
      { pos: [-1.8, 6.2, -10] as [number, number, number], r: 3.6, h: 15, rz: 0.3 },
      { pos: [3.2, 6.4, -34] as [number, number, number], r: 3.2, h: 14, rz: 0.26 },
      { pos: [-2.4, 6.5, -57] as [number, number, number], r: 3.5, h: 15, rz: 0.28 },
      { pos: [2.6, 6.2, -76] as [number, number, number], r: 3.1, h: 14, rz: 0.25 },
    ],
    []
  );

  useFrame(({ clock }) => {
    if (reducedMotion || !beamsRef.current) return;
    const t = clock.getElapsedTime();
    beamsRef.current.children.forEach((child, idx) => {
      const mat = (child as THREE.Mesh).material as THREE.MeshBasicMaterial;
      mat.opacity = opacity * (0.78 + Math.sin(t * 0.7 + idx * 1.1) * 0.22);
    });
  });

  if (opacity <= 0.01) return null;

  return (
    <group ref={beamsRef}>
      {beams.map((b, bi) => (
        <mesh
          key={`sunbeam-${bi}`}
          position={b.pos}
          rotation={[0.08, 0.2, b.rz]}
        >
          <cylinderGeometry args={[b.r * 0.38, b.r, b.h, 16, 1, true]} />
          <meshBasicMaterial
            color="#FFE8A3"
            transparent
            opacity={opacity}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
    </group>
  );
}

export function VillageFloraAndCreatures({
  reducedMotion,
  windSpeedKmh = 8,
  showButterflies = true,
  lanternGlow = 0.2,
  sunbeamOpacity = 0.08,
  collectedStars,
  onCollectStar,
  onCuteChirp,
}: VillageFloraAndCreaturesProps) {
  return (
    <group>
      <InstancedMeadowFlora reducedMotion={reducedMotion} windSpeedKmh={windSpeedKmh} />
      <WoodlandCanopyAndGarlands3D reducedMotion={reducedMotion} lanternGlow={lanternGlow} />
      <GoldenForestSunbeams3D opacity={sunbeamOpacity} reducedMotion={reducedMotion} />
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
