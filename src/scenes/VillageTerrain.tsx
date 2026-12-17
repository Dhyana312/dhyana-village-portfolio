import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Cloud } from '@react-three/drei';
import {
  BRIDGE_HALF_SPAN,
  BRIDGE_INFO,
  TRAIL_CURVE,
  getBridgeArchY,
  getTerrainHeight,
} from '../data/world3d';

interface VillageTerrainProps {
  wetness?: number;
  cloudTint?: string;
  cloudOpacity?: number;
  lanternGlow?: number;
}

/**
 * Rolling 3D meadow terrain, continuous cobblestone road, storybook arched wooden bridge
 * with curved multi-rail timber handrails & river boulders (matching reference painting),
 * clear turquoise river with submerged stones, riverbank flower clusters, ponds, and clouds.
 */
export function VillageTerrain({
  wetness = 0,
  cloudTint = '#FFFDF8',
  cloudOpacity = 0.75,
  lanternGlow = 0.2,
}: VillageTerrainProps) {
  const pond1Ref = useRef<THREE.Mesh>(null);
  const pond2Ref = useRef<THREE.Mesh>(null);
  const streamSurfaceRef = useRef<THREE.Mesh>(null);
  const rippleGroupRef = useRef<THREE.Group>(null);

  const terrainGeometry = useMemo(() => {
    const width = 180;
    const depth = 210;
    const segX = 88;
    const segZ = 98;
    const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, 0, -22);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);

    const meadowColor = new THREE.Color('#3BA84F');
    const forestColor = new THREE.Color('#237B39');
    const sunlitColor = new THREE.Color('#5BC25E');
    const olivePatch = new THREE.Color('#4A9F45');

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      let y = getTerrainHeight(x, z);

      // Gentle river channel depression around z = BRIDGE_INFO.pos.z so the river sits naturally below banks
      const distStream = Math.abs(z - (BRIDGE_INFO.pos.z + Math.sin(x * 0.08) * 1.4));
      if (distStream < 3.4) {
        const bankSmooth = Math.cos((distStream / 3.4) * Math.PI) * 0.5 + 0.5;
        y -= bankSmooth * 0.34;
      }

      pos.setY(i, y);

      const c = new THREE.Color().copy(meadowColor);
      if (distStream < 3.6) {
        c.lerp(new THREE.Color('#7C9658'), 0.45);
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

  const { roadGeo, borderGeo, cobblestones } = useMemo(() => {
    const samples = 240;
    const halfWidth = 2.15;
    const borderHalfWidth = 2.55;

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
    const stoneColors = ['#E8D6B9', '#D6C09E', '#F2E5CA', '#C7B08A'];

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

  // Precompute arched wooden bridge planks, side stringers, curved handrail segments, posts & boulders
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

    // Smooth arch stringer & curved multi-rail segments matching the reference curved railing
    const railSteps = 14;
    const railSegments: {
      z: number;
      y: number;
      pitch: number;
      len: number;
    }[] = [];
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

    // Four stout timber posts per side along the arched curve (like Photo 2)
    const postZValues = [-3.65, -1.25, 1.25, 3.65];
    const posts = postZValues.map((z) => ({
      z,
      y: getBridgeArchY(z),
    }));

    return { planks, railSegments, posts };
  }, []);

  // River rocks, stepping stones inside the water, and riverbank flower mounds
  const riverDecor = useMemo(() => {
    const bankRocks: {
      pos: [number, number, number];
      scale: [number, number, number];
      rot: [number, number, number];
      color: string;
    }[] = [];
    const rockColors = ['#9A988E', '#83817A', '#B2ABA0', '#75746C'];

    // Clusters flanking both ends of the bridge and lining the banks
    const seeds = [
      [-3.4, -4.3, 0.72],
      [-4.1, -3.5, 0.56],
      [-2.8, -3.8, 0.48],
      [3.3, -4.2, 0.76],
      [4.2, -3.4, 0.55],
      [2.9, -3.6, 0.44],
      [-3.5, 4.3, 0.68],
      [-4.3, 3.5, 0.54],
      [3.4, 4.2, 0.74],
      [4.3, 3.3, 0.52],
      [-6.8, -2.5, 0.65],
      [-8.5, 2.3, 0.6],
      [-11.2, -2.2, 0.75],
      [-14.5, 2.5, 0.58],
      [6.9, 2.5, 0.7],
      [9.4, -2.3, 0.62],
      [12.8, 2.4, 0.78],
      [16.2, -2.1, 0.55],
    ];
    seeds.forEach(([x, z, s], idx) => {
      bankRocks.push({
        pos: [x, -0.02 + s * 0.22, z],
        scale: [s * 1.25, s * 0.72, s * 1.0],
        rot: [(idx * 0.4) % 1, (idx * 1.1) % Math.PI, (idx * 0.3) % 0.6],
        color: rockColors[idx % rockColors.length],
      });
    });

    // Smooth stones emerging gently from the turquoise stream surface
    const streamStones: { pos: [number, number, number]; scale: [number, number, number]; color: string }[] = [
      { pos: [-7.5, 0.02, -0.7], scale: [0.62, 0.24, 0.48], color: '#A59E92' },
      { pos: [-5.8, 0.01, 0.9], scale: [0.46, 0.2, 0.36], color: '#8C887D' },
      { pos: [-9.8, 0.02, 0.6], scale: [0.5, 0.22, 0.42], color: '#B5AEA2' },
      { pos: [-13.2, 0.01, -0.4], scale: [0.7, 0.25, 0.5], color: '#979287' },
      { pos: [6.4, 0.02, 0.8], scale: [0.68, 0.26, 0.52], color: '#ABA498' },
      { pos: [8.8, 0.01, -0.9], scale: [0.48, 0.2, 0.38], color: '#8A867C' },
      { pos: [11.6, 0.02, 0.4], scale: [0.56, 0.22, 0.45], color: '#A39D91' },
      { pos: [14.8, 0.01, -0.6], scale: [0.65, 0.24, 0.48], color: '#928E84' },
    ];

    // Bright pink, coral, and warm floral bushes beside the bridge approaches (matching Photo 2)
    const bankFlowers: { pos: [number, number, number]; color: string }[] = [
      { pos: [-3.9, 0.28, -5.2], color: '#FF7062' },
      { pos: [-4.4, 0.24, -4.7], color: '#FFA0B4' },
      { pos: [3.8, 0.28, 5.1], color: '#FF6B5C' },
      { pos: [4.5, 0.25, 4.6], color: '#FFB0C2' },
      { pos: [-5.6, 0.24, 3.3], color: '#FF85A1' },
      { pos: [5.9, 0.24, -3.2], color: '#FF94A8' },
      { pos: [8.2, 0.24, 3.2], color: '#F47745' },
      { pos: [-8.1, 0.24, -3.3], color: '#E96B9A' },
    ];

    return { bankRocks, streamStones, bankFlowers };
  }, []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (pond1Ref.current) {
      pond1Ref.current.position.y = 0.06 + Math.sin(t * 1.8) * 0.015;
    }
    if (pond2Ref.current) {
      pond2Ref.current.position.y = 0.06 + Math.cos(t * 1.6) * 0.015;
    }
    if (streamSurfaceRef.current) {
      streamSurfaceRef.current.position.y = -0.02 + Math.sin(t * 2.0) * 0.012;
    }
    if (rippleGroupRef.current) {
      rippleGroupRef.current.children.forEach((child, idx) => {
        child.position.x = (((t * 1.1 + idx * 4.5) % 44) - 22);
      });
    }
  });

  const puddlePositions = useMemo(() => {
    return [0.1, 0.22, 0.34, 0.48, 0.62, 0.76, 0.89].map((t, i) => {
      const p = TRAIL_CURVE.getPointAt(t);
      return [p.x + (i % 2 === 0 ? 0.6 : -0.6), 0.068, p.z] as [number, number, number];
    });
  }, []);

  const roadColor = wetness > 0.3 ? '#9A724A' : '#D4A36E';
  const roadRoughness = wetness > 0.3 ? 0.22 : 0.88;
  const roadMetalness = wetness > 0.3 ? 0.25 : 0;

  return (
    <group>
      {/* Smooth rolling meadow & forest hills */}
      <mesh geometry={terrainGeometry} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.86} metalness={0.02} />
      </mesh>

      {/* Continuous warm cobblestone trail */}
      <mesh geometry={borderGeo} receiveShadow>
        <meshStandardMaterial color={wetness > 0.3 ? '#6E4122' : '#8B542F'} roughness={0.94} side={THREE.DoubleSide} />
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

      {/* Flowing 3D Turquoise River + Boulders + Arched Wooden Bridge */}
      <group
        position={[BRIDGE_INFO.pos.x, 0, BRIDGE_INFO.pos.z]}
        rotation={[0, BRIDGE_INFO.rotY, 0]}
      >
        {/* Deep riverbed */}
        <mesh position={[0, -0.18, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[76, 6.2]} />
          <meshStandardMaterial color="#1E6B8C" roughness={0.85} />
        </mesh>

        {/* Glossy Turquoise Water Surface */}
        <mesh ref={streamSurfaceRef} position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[76, 5.2]} />
          <meshStandardMaterial
            color="#43B7DC"
            roughness={0.14}
            metalness={0.18}
            transparent
            opacity={0.9}
          />
        </mesh>

        {/* Animated sunlit water shimmer streaks */}
        <group ref={rippleGroupRef}>
          {Array.from({ length: 10 }).map((_, idx) => (
            <mesh
              key={idx}
              position={[-20 + idx * 4.5, 0.005, ((idx % 3) - 1) * 1.1]}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <capsuleGeometry args={[0.055, 1.35, 4, 8]} />
              <meshBasicMaterial color="#BCEFFF" transparent opacity={0.45} />
            </mesh>
          ))}
        </group>

        {/* Smooth Rounded Boulders along riverbanks & bridge approaches */}
        {riverDecor.bankRocks.map((rock, idx) => (
          <mesh
            key={`bank-rock-${idx}`}
            position={rock.pos}
            rotation={rock.rot}
            scale={rock.scale}
            castShadow
            receiveShadow
          >
            <dodecahedronGeometry args={[0.75, 1]} />
            <meshStandardMaterial color={rock.color} roughness={0.88} />
          </mesh>
        ))}

        {/* Stream stepping stones poking above turquoise surface */}
        {riverDecor.streamStones.map((stone, idx) => (
          <mesh
            key={`stream-stone-${idx}`}
            position={stone.pos}
            scale={stone.scale}
            castShadow
            receiveShadow
          >
            <dodecahedronGeometry args={[0.68, 1]} />
            <meshStandardMaterial color={stone.color} roughness={0.78} />
          </mesh>
        ))}

        {/* Lush Bank Flower Mounds beside bridge approaches */}
        {riverDecor.bankFlowers.map((fl, idx) => (
          <group key={`bank-flower-${idx}`} position={[fl.pos[0], 0.14, fl.pos[2]]}>
            <mesh position={[0, 0.04, 0]} scale={[1.2, 0.55, 1.2]} castShadow>
              <sphereGeometry args={[0.48, 10, 8]} />
              <meshStandardMaterial color="#2D8A3E" roughness={0.85} />
            </mesh>
            {[
              [-0.18, 0.28, 0.12],
              [0.16, 0.3, -0.1],
              [0.02, 0.34, 0.2],
              [-0.08, 0.26, -0.18],
            ].map(([fx, fy, fz], fi) => (
              <mesh key={fi} position={[fx, fy, fz]}>
                <sphereGeometry args={[0.11, 7, 7]} />
                <meshStandardMaterial color={fl.color} roughness={0.65} />
              </mesh>
            ))}
          </group>
        ))}

        {/* Curved 3D Arched Wooden Planks along Z (-BRIDGE_HALF_SPAN .. +BRIDGE_HALF_SPAN) */}
        {bridgeParts.planks.map((plank, idx) => (
          <mesh
            key={`plank-${idx}`}
            position={[0, plank.y - 0.04, plank.z]}
            rotation={[-plank.pitch, 0, 0]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[4.75, 0.11, 0.41]} />
            <meshStandardMaterial color={plank.color} roughness={0.82} />
          </mesh>
        ))}

        {/* Arched Side Support Beams + Curved Double Timber Handrails & Posts (both sides) */}
        {[-2.36, 2.36].map((rx, sideIdx) => (
          <group key={`bridge-side-${sideIdx}`} position={[rx, 0, 0]}>
            {bridgeParts.railSegments.map((seg, segIdx) => (
              <group key={segIdx}>
                {/* Thick curved main side stringer beam under deck */}
                <mesh position={[0, seg.y - 0.16, seg.z]} rotation={[-seg.pitch, 0, 0]} castShadow>
                  <boxGeometry args={[0.24, 0.28, seg.len]} />
                  <meshStandardMaterial color="#7B4622" roughness={0.85} />
                </mesh>
                {/* Top curved handrail */}
                <mesh position={[0, seg.y + 0.98, seg.z]} rotation={[-seg.pitch, 0, 0]} castShadow>
                  <boxGeometry args={[0.16, 0.13, seg.len]} />
                  <meshStandardMaterial color="#9F6034" roughness={0.82} />
                </mesh>
                {/* Middle curved wooden rail */}
                <mesh position={[0, seg.y + 0.56, seg.z]} rotation={[-seg.pitch, 0, 0]} castShadow>
                  <boxGeometry args={[0.12, 0.1, seg.len]} />
                  <meshStandardMaterial color="#8D5229" roughness={0.84} />
                </mesh>
              </group>
            ))}

            {/* 4 Stout Timber Posts along the arched rail */}
            {bridgeParts.posts.map((post, pi) => (
              <group key={`post-${pi}`} position={[0, post.y, post.z]}>
                <mesh position={[0, 0.52, 0]} castShadow receiveShadow>
                  <boxGeometry args={[0.24, 1.24, 0.24]} />
                  <meshStandardMaterial color="#6D3D1E" roughness={0.88} />
                </mesh>
                <mesh position={[0, 1.18, 0]} castShadow>
                  <boxGeometry args={[0.28, 0.08, 0.28]} />
                  <meshStandardMaterial color="#8B542F" roughness={0.85} />
                </mesh>
                {/* Subtle warm post lantern glow at dusk/night */}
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

        {lanternGlow > 0.35 && (
          <pointLight
            color="#FFCA63"
            intensity={lanternGlow * 3.0}
            distance={14}
            decay={1.6}
            position={[0, 2.5, 0]}
          />
        )}
      </group>

      {/* Ponds */}
      <group position={[11.5, 0, 26]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
          <circleGeometry args={[4.4, 24]} />
          <meshStandardMaterial color="#21833C" roughness={0.85} />
        </mesh>
        <mesh ref={pond1Ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]} receiveShadow>
          <circleGeometry args={[3.9, 24]} />
          <meshStandardMaterial color="#43B7DC" roughness={0.16} metalness={0.16} />
        </mesh>
        <mesh position={[-1.2, 0.09, 0.8]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.55, 12]} />
          <meshStandardMaterial color="#36A852" />
        </mesh>
        <mesh position={[-1.2, 0.18, 0.8]}>
          <sphereGeometry args={[0.2, 8, 8]} />
          <meshStandardMaterial color="#E96B9A" />
        </mesh>
        <mesh position={[1.4, 0.09, -0.7]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.48, 12]} />
          <meshStandardMaterial color="#36A852" />
        </mesh>
      </group>

      <group position={[-12.5, 0, -39]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
          <circleGeometry args={[4.1, 24]} />
          <meshStandardMaterial color="#21833C" roughness={0.85} />
        </mesh>
        <mesh ref={pond2Ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]} receiveShadow>
          <circleGeometry args={[3.6, 24]} />
          <meshStandardMaterial color="#43B7DC" roughness={0.16} metalness={0.16} />
        </mesh>
        <mesh position={[0.9, 0.09, 0.9]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.5, 12]} />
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
