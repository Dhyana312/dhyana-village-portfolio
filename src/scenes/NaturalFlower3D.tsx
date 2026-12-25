import { useMemo } from 'react';
import * as THREE from 'three';
import { getWoodlandTextures } from './woodlandTextures';

export type BotanicalVariety = 'daisy' | 'tulip' | 'lavender' | 'wildflower' | 'ivy';

let cachedCrossedSpriteGeo: THREE.BufferGeometry | null = null;

function getCrossedSpriteGeometry(): THREE.BufferGeometry {
  if (cachedCrossedSpriteGeo) return cachedCrossedSpriteGeo;

  const planes: THREE.PlaneGeometry[] = [];
  for (const ang of [0, Math.PI / 3, (2 * Math.PI) / 3]) {
    const p = new THREE.PlaneGeometry(0.74, 0.82);
    p.translate(0, 0.41, 0);
    p.rotateY(ang);
    planes.push(p);
  }

  let vertCount = 0;
  for (const g of planes) vertCount += g.attributes.position.count;
  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices: number[] = [];

  let offset = 0;
  for (const g of planes) {
    const pos = g.attributes.position;
    const norm = g.attributes.normal;
    const uv = g.attributes.uv;
    positions.set(pos.array as Float32Array, offset * 3);
    normals.set(norm.array as Float32Array, offset * 3);
    uvs.set(uv.array as Float32Array, offset * 2);
    if (g.index) {
      for (let i = 0; i < g.index.count; i++) {
        indices.push(g.index.getX(i) + offset);
      }
    }
    offset += pos.count;
    g.dispose();
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  cachedCrossedSpriteGeo = geo;
  return geo;
}

interface NaturalFlower3DProps {
  variety: BotanicalVariety;
  position?: [number, number, number];
  scale?: number | [number, number, number];
  rotY?: number;
  tint?: string;
}

/**
 * Single-draw-call 3D crossed botanical sprite rendered from hand-painted floral/foliage textures.
 */
export function NaturalFlower3D({
  variety,
  position = [0, 0, 0],
  scale = 1,
  rotY = 0,
  tint = '#FFFFFF',
}: NaturalFlower3DProps) {
  const textures = useMemo(() => getWoodlandTextures(), []);
  const geometry = useMemo(() => getCrossedSpriteGeometry(), []);

  const map =
    variety === 'daisy'
      ? textures.daisyFlowerMap
      : variety === 'tulip'
        ? textures.tulipFlowerMap
        : variety === 'lavender'
          ? textures.lavenderFlowerMap
          : variety === 'ivy'
            ? textures.shrubCardMap
            : textures.wildflowerMap;

  return (
    <mesh
      geometry={geometry}
      position={position}
      rotation={[0, rotY, 0]}
      scale={scale}
    >
      <meshStandardMaterial
        map={map}
        color={tint}
        alphaTest={0.42}
        side={THREE.DoubleSide}
        roughness={0.78}
      />
    </mesh>
  );
}
