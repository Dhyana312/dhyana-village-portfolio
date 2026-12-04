import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Cloud } from '@react-three/drei';
import { BRIDGE_INFO, TRAIL_CURVE, getTerrainHeight } from '../../data/world3d';

interface VillageTerrainProps {
  wetness?: number;
  cloudTint?: string;
  cloudOpacity?: number;
  lanternGlow?: number;
}

/**
 * Rolling stylized 3D meadow terrain with vertex colors + visible continuous winding dirt road
 * (correct upward-facing CCW winding), wet road sheen & rainwater puddles during rain,
 * embedded cobblestones, river, and curve-aligned bridge.
 */
export function VillageTerrain({
  wetness = 0,
  cloudTint = '#FFFDF8',
  cloudOpacity = 0.75,
  lanternGlow = 0.2,
}: VillageTerrainProps) {
  const pond1Ref = useRef<THREE.Mesh>(null);
  const pond2Ref = useRef<THREE.Mesh>(null);
  const streamRef = useRef<THREE.Mesh>(null);

  const terrainGeometry = useMemo(() => {
    const width = 180;
    const depth = 210;
    const segX = 72;
    const segZ = 84;
    const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, 0, -22);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);

    const meadowColor = new THREE.Color('#36A852');
    const forestColor = new THREE.Color('#21833C');
    const sunlitColor = new THREE.Color('#4AC264');

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getTerrainHeight(x, z);
      pos.setY(i, y);

      const c = new THREE.Color().copy(meadowColor);
      if (y > 1.2) {
        c.lerp(forestColor, Math.min(0.85, (y - 1.2) / 4.5));
      } else {
        const patch = Math.sin(x * 0.25) * Math.cos(z * 0.22);
        if (patch > 0.25) c.lerp(sunlitColor, 0.45);
        else if (patch < -0.35) c.lerp(forestColor, 0.35);
      }

      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, []);

  const { roadGeo, borderGeo, cobblestones } = useMemo(() => {
    const samples = 240;
    const halfWidth = 2.15;
    const borderHalfWidth = 2.55;

    const roadPositions: number[] = [];
    const roadIndices: number[] = [];
    const borderPositions: number[] = [];
    const borderIndices: number[] = [];
    const stones: { pos: [number, number, number]; rotY: number; scale: [number, number, number]; color: string }[] = [];
    const stoneColors = ['#E8D6B9', '#D6C09E', '#FFF2D5', '#C7B08A'];

    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const pt = TRAIL_CURVE.getPointAt(t);
      const tan = TRAIL_CURVE.getTangentAt(t).normalize();
      const perp = new THREE.Vector3(-tan.z, 0, tan.x).normalize();

      const l = pt.clone().addScaledVector(perp, -halfWidth);
      const r = pt.clone().addScaledVector(perp, halfWidth);
      roadPositions.push(l.x, 0.065, l.z, r.x, 0.065, r.z);

      const bl = pt.clone().addScaledVector(perp, -borderHalfWidth);
      const br = pt.clone().addScaledVector(perp, borderHalfWidth);
      borderPositions.push(bl.x, 0.04, bl.z, br.x, 0.04, br.z);

      if (i < samples) {
        const base = i * 2;
        // Correct upward-facing (+Y) CCW winding order
        roadIndices.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
        borderIndices.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
      }

      // Skip cobblestones directly over the wooden bridge span
      const distToBridge = Math.hypot(pt.x - BRIDGE_INFO.pos.x, pt.z - BRIDGE_INFO.pos.z);
      if (i % 3 === 0 && distToBridge > 3.6) {
        const lateral = ((i * 7) % 5 - 2) * 0.55;
        const sPos = pt.clone().addScaledVector(perp, lateral);
        stones.push({
          pos: [sPos.x, 0.085, sPos.z],
          rotY: (i * 0.7) % Math.PI,
          scale: [0.58 + (i % 3) * 0.14, 0.07, 0.44 + ((i + 1) % 2) * 0.14],
          color: stoneColors[i % stoneColors.length],
        });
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

    return { roadGeo: rGeo, borderGeo: bGeo, cobblestones: stones };
  }, []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (pond1Ref.current) {
      pond1Ref.current.position.y = 0.06 + Math.sin(t * 1.8) * 0.015;
    }
    if (pond2Ref.current) {
      pond2Ref.current.position.y = 0.06 + Math.cos(t * 1.6) * 0.015;
    }
    if (streamRef.current) {
      streamRef.current.position.y = 0.085 + Math.sin(t * 2.1) * 0.01;
    }
  });

  const puddlePositions = useMemo(() => {
    return [0.1, 0.22, 0.34, 0.48, 0.62, 0.76, 0.89].map((t, i) => {
      const p = TRAIL_CURVE.getPointAt(t);
      return [p.x + (i % 2 === 0 ? 0.6 : -0.6), 0.068, p.z] as [number, number, number];
    });
  }, []);

  const roadColor = wetness > 0.3 ? '#9A724A' : '#D4A36E';
  const roadRoughness = wetness > 0.3 ? 0.22 : 0.9;
  const roadMetalness = wetness > 0.3 ? 0.25 : 0;

  return (
    <group>
      {/* Rolling green terrain */}
      <mesh geometry={terrainGeometry} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.92} flatShading />
      </mesh>

      {/* Visible continuous warm dirt pathway + border (gleams wet during rain) */}
      <mesh geometry={borderGeo} receiveShadow>
        <meshStandardMaterial color={wetness > 0.3 ? '#6E4122' : '#8B542F'} roughness={0.95} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={roadGeo} receiveShadow>
        <meshStandardMaterial
          color={roadColor}
          roughness={roadRoughness}
          metalness={roadMetalness}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Rainwater puddles along pathway during rain/thunderstorm */}
      {wetness > 0.3 &&
        puddlePositions.map((pos, idx) => (
          <mesh key={`puddle-${idx}`} position={pos} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <circleGeometry args={[0.72 + (idx % 2) * 0.18, 14]} />
            <meshStandardMaterial color="#67B5D4" roughness={0.1} metalness={0.35} transparent opacity={0.82} />
          </mesh>
        ))}

      {/* Embedded flagstones along the dirt road */}
      {cobblestones.map((stone, idx) => (
        <mesh
          key={idx}
          position={stone.pos}
          rotation={[0, stone.rotY, 0]}
          scale={stone.scale}
          receiveShadow
        >
          <cylinderGeometry args={[0.85, 1, 1, 6]} />
          <meshStandardMaterial color={stone.color} roughness={0.85} />
        </mesh>
      ))}

      {/* Sky-blue stream flowing cleanly underneath the bridge */}
      <mesh
        ref={streamRef}
        position={[BRIDGE_INFO.pos.x, 0.085, BRIDGE_INFO.pos.z]}
        rotation={[-Math.PI / 2, 0, BRIDGE_INFO.rotY]}
        receiveShadow
      >
        <planeGeometry args={[56, 4.6]} />
        <meshStandardMaterial color="#55B9D5" roughness={0.2} metalness={0.1} />
      </mesh>

      {/* Curve-Aligned Wooden Bridge centered squarely on TRAIL_CURVE */}
      <group
        position={[BRIDGE_INFO.pos.x, 0.14, BRIDGE_INFO.pos.z]}
        rotation={[0, BRIDGE_INFO.rotY, 0]}
      >
        {/* Main structural deck */}
        <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
          <boxGeometry args={[5.0, 0.24, 6.6]} />
          <meshStandardMaterial color="#8B542F" roughness={0.85} />
        </mesh>
        {/* Bridge planks */}
        {[-2.4, -1.44, -0.48, 0.48, 1.44, 2.4].map((pz, idx) => (
          <mesh key={idx} position={[0, 0.38, pz]} castShadow receiveShadow>
            <boxGeometry args={[4.8, 0.08, 0.78]} />
            <meshStandardMaterial color={idx % 2 === 0 ? '#B57447' : '#A06338'} roughness={0.85} />
          </mesh>
        ))}
        {/* Handrails & golden posts */}
        {[-2.35, 2.35].map((rx, ri) => (
          <group key={ri} position={[rx, 0, 0]}>
            <mesh position={[0, 1.05, 0]} castShadow>
              <boxGeometry args={[0.18, 0.16, 6.4]} />
              <meshStandardMaterial color="#6D3F20" />
            </mesh>
            {[-2.9, 0, 2.9].map((pz, pi) => (
              <group key={pi} position={[0, 0.75, pz]}>
                <mesh castShadow>
                  <boxGeometry args={[0.24, 0.9, 0.24]} />
                  <meshStandardMaterial color="#6D3F20" />
                </mesh>
                <mesh position={[0, 0.52, 0]} castShadow>
                  <sphereGeometry args={[0.16, 8, 8]} />
                  <meshStandardMaterial
                    color="#FFE082"
                    emissive="#FFB838"
                    emissiveIntensity={Math.max(0.22, lanternGlow * 1.25)}
                  />
                </mesh>
              </group>
            ))}
          </group>
        ))}
        {lanternGlow > 0.35 && (
          <pointLight
            color="#FFCA63"
            intensity={lanternGlow * 3.0}
            distance={14}
            decay={1.6}
            position={[0, 2.2, 0]}
          />
        )}
      </group>

      {/* Ponds */}
      <group position={[11.5, 0, 26]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
          <circleGeometry args={[4.4, 20]} />
          <meshStandardMaterial color="#21833C" />
        </mesh>
        <mesh ref={pond1Ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]} receiveShadow>
          <circleGeometry args={[3.9, 20]} />
          <meshStandardMaterial color="#55B9D5" roughness={0.18} metalness={0.12} />
        </mesh>
        <mesh position={[-1.2, 0.09, 0.8]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.55, 10]} />
          <meshStandardMaterial color="#36A852" />
        </mesh>
        <mesh position={[-1.2, 0.18, 0.8]}>
          <dodecahedronGeometry args={[0.22, 0]} />
          <meshStandardMaterial color="#E96B9A" />
        </mesh>
        <mesh position={[1.4, 0.09, -0.7]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.48, 10]} />
          <meshStandardMaterial color="#36A852" />
        </mesh>
      </group>

      <group position={[-12.5, 0, -39]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
          <circleGeometry args={[4.1, 20]} />
          <meshStandardMaterial color="#21833C" />
        </mesh>
        <mesh ref={pond2Ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]} receiveShadow>
          <circleGeometry args={[3.6, 20]} />
          <meshStandardMaterial color="#55B9D5" roughness={0.18} metalness={0.12} />
        </mesh>
        <mesh position={[0.9, 0.09, 0.9]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.5, 10]} />
          <meshStandardMaterial color="#36A852" />
        </mesh>
      </group>

      {/* Clouds */}
      <Cloud position={[-18, 24, 15]} speed={0.15} opacity={cloudOpacity} segments={10} bounds={[8, 2, 4]} color={cloudTint} />
      <Cloud position={[20, 26, -15]} speed={0.12} opacity={cloudOpacity} segments={10} bounds={[9, 2, 4]} color={cloudTint} />
      <Cloud position={[-16, 25, -48]} speed={0.14} opacity={cloudOpacity} segments={10} bounds={[8, 2, 4]} color={cloudTint} />
      <Cloud position={[16, 24, -78]} speed={0.16} opacity={cloudOpacity} segments={10} bounds={[8, 2, 4]} color={cloudTint} />
    </group>
  );
}
