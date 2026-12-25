import { useEffect, useMemo, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import { getTerrainHeight } from '../data/world3d';
import { getWoodlandTextures } from './woodlandTextures';
import { NaturalFlower3D, type BotanicalVariety } from './NaturalFlower3D';

function createArchedDoorPanelGeometry(width: number, sideH: number, peakH: number, isLeft: boolean): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  if (isLeft) {
    // Hinged at x = 0, meets center at x = +width
    shape.moveTo(0.06, 0.36);
    shape.lineTo(width - 0.04, 0.36);
    shape.lineTo(width - 0.04, peakH);
    shape.quadraticCurveTo(width * 0.48, sideH + (peakH - sideH) * 0.92, 0.06, sideH);
    shape.closePath();
  } else {
    // Hinged at x = 0, meets center at x = -width
    shape.moveTo(-width + 0.04, 0.36);
    shape.lineTo(-0.06, 0.36);
    shape.lineTo(-0.06, sideH);
    shape.quadraticCurveTo(-width * 0.48, sideH + (peakH - sideH) * 0.92, -width + 0.04, peakH);
    shape.closePath();
  }
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: false });
  geo.translate(0, 0, -0.025);
  return geo;
}

/**
 * Dedicated Left-Side 3D Wooden Welcome Signboard + Interactive Stone & Wrought-Iron Village Gate
 * positioned cleanly across the trail entrance at [1.8, 0, 36.2].
 */
export function WelcomeBoard3D({
  reducedMotion,
  lanternGlow = 0.65,
  scrollT = 0,
  hasStartedJourney = false,
  isReturningToStart = false,
  scrollDirection = 1,
  liveCarTRef,
}: {
  reducedMotion: boolean;
  lanternGlow?: number;
  scrollT?: number;
  hasStartedJourney?: boolean;
  isReturningToStart?: boolean;
  scrollDirection?: 1 | -1;
  liveCarTRef?: RefObject<number>;
}) {
  const lanternLeftRef = useRef<THREE.Group>(null);
  const lanternRightRef = useRef<THREE.Group>(null);
  const gateLeftDoorRef = useRef<THREE.Group>(null);
  const gateRightDoorRef = useRef<THREE.Group>(null);
  const doorOpenProgressRef = useRef(0);

  const { leftDoorGeo, rightDoorGeo, overheadArchGeo, doorArchTrimLGeo, doorArchTrimRGeo } = useMemo(() => {
    const doorW = 1.56;
    const doorSideH = 2.48;
    const doorPeakH = 2.86;

    const lGeo = createArchedDoorPanelGeometry(doorW, doorSideH, doorPeakH, true);
    const rGeo = createArchedDoorPanelGeometry(doorW, doorSideH, doorPeakH, false);

    // Curved overhead wrought-iron arch spanning across both central doors (-1.56 .. +1.56)
    const archPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) {
      const u = i / 24;
      const ax = THREE.MathUtils.lerp(-1.62, 1.62, u);
      const ay = 2.66 + Math.sin(u * Math.PI) * 1.18;
      archPts.push(new THREE.Vector3(ax, ay, 0));
    }
    const archGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(archPts), 24, 0.048, 8, false);

    // Curved top iron trim bars over left and right doors
    const lTrimPts = [
      new THREE.Vector3(0.03, doorSideH, 0),
      new THREE.Vector3(doorW * 0.5, doorSideH + (doorPeakH - doorSideH) * 0.72, 0),
      new THREE.Vector3(doorW - 0.02, doorPeakH + 0.02, 0),
    ];
    const rTrimPts = [
      new THREE.Vector3(-0.03, doorSideH, 0),
      new THREE.Vector3(-doorW * 0.5, doorSideH + (doorPeakH - doorSideH) * 0.72, 0),
      new THREE.Vector3(-doorW + 0.02, doorPeakH + 0.02, 0),
    ];

    return {
      leftDoorGeo: lGeo,
      rightDoorGeo: rGeo,
      overheadArchGeo: archGeo,
      doorArchTrimLGeo: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lTrimPts), 14, 0.04, 8, false),
      doorArchTrimRGeo: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rTrimPts), 14, 0.04, 8, false),
    };
  }, []);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.08);
    if (!reducedMotion) {
      const t = clock.getElapsedTime();
      if (lanternLeftRef.current) {
        lanternLeftRef.current.rotation.z = Math.sin(t * 1.9) * 0.06;
      }
      if (lanternRightRef.current) {
        lanternRightRef.current.rotation.z = Math.cos(t * 1.8) * 0.06;
      }
    }

    // Gate state:
    // - Closed initially when outside trail before entering
    // - Opens smoothly when entering / starting or driving inside trail
    // - Closes smoothly again when returning back outside the trail entrance
    const carT = liveCarTRef ? liveCarTRef.current : scrollT;
    const isOutsideTrail = carT < 0.016;
    const isEntering = hasStartedJourney && !isReturningToStart && scrollDirection >= 0;
    const shouldOpen = !isOutsideTrail || isEntering;
    const targetOpen = shouldOpen ? 1 : 0;

    doorOpenProgressRef.current = reducedMotion
      ? targetOpen
      : THREE.MathUtils.damp(doorOpenProgressRef.current, targetOpen, 4.4, dt);

    const openAngle = doorOpenProgressRef.current * (Math.PI * 0.52);
    if (gateLeftDoorRef.current) {
      gateLeftDoorRef.current.rotation.y = openAngle;
    }
    if (gateRightDoorRef.current) {
      gateRightDoorRef.current.rotation.y = -openAngle;
    }
  });

  return (
    <group>
      {/* Left-Side 3D Wooden Signboard */}
      <group position={[-7.2, 0, 39.0]} rotation={[0, 0.34, 0]}>
        {/* Wooden Support Posts */}
        {[-2.2, 2.2].map((px, i) => (
          <mesh key={i} position={[px, 2.1, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.18, 0.22, 4.2, 8]} />
            <meshStandardMaterial color="#6D3F20" roughness={0.88} />
          </mesh>
        ))}

        {/* Top Wooden Crossbeam */}
        <mesh position={[0, 4.15, 0]} castShadow>
          <boxGeometry args={[5.4, 0.28, 0.34]} />
          <meshStandardMaterial color="#6D3F20" roughness={0.88} />
        </mesh>

        {/* Cream & Wood Signboard Panel (softly backlit in evening/night for clear reading) */}
        <mesh position={[0, 2.9, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.7, 2.05, 0.28]} />
          <meshStandardMaterial color="#8B542F" roughness={0.82} />
        </mesh>
        <mesh position={[0, 2.9, 0.12]}>
          <boxGeometry args={[4.3, 1.7, 0.1]} />
          <meshStandardMaterial
            color="#FFF6DF"
            emissive="#FFE19E"
            emissiveIntensity={Math.min(0.88, Math.max(0.12, lanternGlow * 0.58))}
            roughness={0.85}
          />
        </mesh>

        {/* Exact Welcome Heading & Subtext */}
        <Text
          position={[0, 3.24, 0.2]}
          fontSize={0.27}
          maxWidth={3.9}
          textAlign="center"
          color="#493323"
          anchorX="center"
          anchorY="middle"
        >
          WELCOME TO MY PORTFOLIO VILLAGE!
        </Text>
        <Text
          position={[0, 2.48, 0.2]}
          fontSize={0.18}
          maxWidth={3.7}
          textAlign="center"
          color="#8B542F"
          anchorX="center"
          anchorY="middle"
        >
          Follow the trail and discover my journey.
        </Text>

        {/* Climbing Woodland Foliage & Natural Blossoms on Signboard Frame */}
        <NaturalFlower3D variety="ivy" position={[-2.05, 3.35, 0.22]} scale={0.95} rotY={0.2} tint="#3EA654" />
        <NaturalFlower3D variety="ivy" position={[1.95, 3.45, 0.22]} scale={0.9} rotY={1.1} tint="#47B254" />
        <NaturalFlower3D variety="tulip" position={[-1.95, 3.55, 0.28]} scale={0.72} rotY={0.4} />
        <NaturalFlower3D variety="daisy" position={[1.95, 3.65, 0.28]} scale={0.7} rotY={0.8} />

        {/* Hanging Glowing Lanterns */}
        <group ref={lanternLeftRef} position={[-2.55, 3.95, 0.25]}>
          <mesh position={[0, -0.35, 0]} castShadow>
            <cylinderGeometry args={[0.16, 0.2, 0.42, 6]} />
            <meshStandardMaterial color="#F4C542" emissive="#F4C542" emissiveIntensity={Math.max(0.45, lanternGlow)} />
          </mesh>
          <mesh position={[0, -0.1, 0]}>
            <coneGeometry args={[0.24, 0.18, 6]} />
            <meshStandardMaterial color="#493323" />
          </mesh>
        </group>
        <group ref={lanternRightRef} position={[2.55, 3.95, 0.25]}>
          <mesh position={[0, -0.35, 0]} castShadow>
            <cylinderGeometry args={[0.16, 0.2, 0.42, 6]} />
            <meshStandardMaterial color="#F4C542" emissive="#F4C542" emissiveIntensity={Math.max(0.45, lanternGlow)} />
          </mesh>
          <mesh position={[0, -0.1, 0]}>
            <coneGeometry args={[0.24, 0.18, 6]} />
            <meshStandardMaterial color="#493323" />
          </mesh>
        </group>

        {/* Little 3D Mailbox beside the Welcome Board */}
        <group position={[2.95, 0, 0.5]} rotation={[0, -0.25, 0]}>
          <mesh position={[0, 0.65, 0]} castShadow>
            <cylinderGeometry args={[0.09, 0.11, 1.3, 8]} />
            <meshStandardMaterial color="#6D3F20" />
          </mesh>
          <mesh position={[0, 1.35, 0]} castShadow>
            <boxGeometry args={[0.56, 0.44, 0.72]} />
            <meshStandardMaterial color="#F47745" roughness={0.65} />
          </mesh>
          <mesh position={[0, 1.57, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.28, 0.28, 0.72, 10, 1, false, 0, Math.PI]} />
            <meshStandardMaterial color="#E96B9A" />
          </mesh>
          {/* Yellow flag */}
          <mesh position={[0.32, 1.5, 0.12]}>
            <boxGeometry args={[0.06, 0.35, 0.16]} />
            <meshStandardMaterial color="#F4C542" />
          </mesh>
        </group>

        {/* Natural Multi-Variety Flower Bed at Base of Board */}
        {(
          [
            { fx: -1.7, variety: 'tulip', rot: 0.2, tint: '#FFFFFF' },
            { fx: -0.9, variety: 'daisy', rot: 0.9, tint: '#FFFFFF' },
            { fx: -0.1, variety: 'lavender', rot: 1.4, tint: '#FFFFFF' },
            { fx: 0.7, variety: 'wildflower', rot: 2.1, tint: '#FFFFFF' },
            { fx: 1.5, variety: 'tulip', rot: 0.6, tint: '#FFF2B2' },
          ] as { fx: number; variety: BotanicalVariety; rot: number; tint: string }[]
        ).map((fl, fi) => (
          <NaturalFlower3D
            key={fi}
            variety={fl.variety}
            position={[fl.fx, 0, 0.45]}
            scale={0.95}
            rotY={fl.rot}
            tint={fl.tint}
          />
        ))}
      </group>

      {/* Ornate Stone-Pillar & Wrought-Iron Arched Village Gate (Closes Outside, Opens on Entry) */}
      <group position={[1.8, 0, 36.2]} rotation={[0, 0.12, 0]}>
        {/* Left & Right Stacked Ashlar Stone Pillars + Top Caps + Mint-Glass Pillar Lanterns */}
        {[-2.95, 2.95].map((px, pi) => (
          <group key={`pillar-${pi}`} position={[px, 0, 0]}>
            {/* Stepped base plinth */}
            <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.02, 0.32, 1.02]} />
              <meshStandardMaterial color="#2C2F33" roughness={0.86} />
            </mesh>
            {/* 7 alternating slate/charcoal ashlar stone courses */}
            {[0, 1, 2, 3, 4, 5, 6].map((row) => (
              <mesh
                key={row}
                position={[0, 0.56 + row * 0.48, 0]}
                castShadow
                receiveShadow
              >
                <boxGeometry args={[0.88, 0.46, 0.88]} />
                <meshStandardMaterial
                  color={
                    (row + pi) % 3 === 0
                      ? '#2E3136'
                      : (row + pi) % 3 === 1
                        ? '#464A52'
                        : '#3A3E44'
                  }
                  roughness={0.88}
                />
              </mesh>
            ))}
            {/* Stone cap molding slab */}
            <mesh position={[0, 3.82, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.14, 0.24, 1.14]} />
              <meshStandardMaterial color="#272A2E" roughness={0.82} />
            </mesh>

            {/* Classic Black Wrought-Iron Lantern with Mint-Green Glass */}
            <group position={[0, 3.94, 0]}>
              <mesh position={[0, 0.1, 0]} castShadow>
                <cylinderGeometry args={[0.14, 0.22, 0.2, 8]} />
                <meshStandardMaterial color="#181A1C" roughness={0.6} />
              </mesh>
              <mesh position={[0, 0.32, 0]} castShadow>
                <cylinderGeometry args={[0.06, 0.08, 0.28, 8]} />
                <meshStandardMaterial color="#181A1C" roughness={0.6} />
              </mesh>
              {/* Glowing Mint-Green Lantern Glass */}
              <mesh position={[0, 0.68, 0]}>
                <cylinderGeometry args={[0.25, 0.18, 0.46, 4]} />
                <meshStandardMaterial
                  color="#9EE8C2"
                  emissive="#6EDBA8"
                  emissiveIntensity={Math.max(0.45, lanternGlow * 1.15)}
                  roughness={0.28}
                />
              </mesh>
              {/* Dark lantern frame ribs */}
              <mesh position={[0, 0.46, 0]}>
                <boxGeometry args={[0.4, 0.05, 0.4]} />
                <meshStandardMaterial color="#181A1C" />
              </mesh>
              {/* Tiered Black Pagoda Roof Cap + Finial Spire */}
              <mesh position={[0, 1.0, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
                <coneGeometry args={[0.38, 0.32, 4]} />
                <meshStandardMaterial color="#181A1C" roughness={0.55} />
              </mesh>
              <mesh position={[0, 1.24, 0]}>
                <coneGeometry args={[0.05, 0.2, 6]} />
                <meshStandardMaterial color="#181A1C" />
              </mesh>
            </group>
          </group>
        ))}

        {/* Fixed Side Wrought-Iron Filigree Wings (between pillars at ±2.51 and door hinges at ±1.58) */}
        {[-1, 1].map((side) => (
          <group key={`wing-${side}`}>
            {/* Top, middle & bottom horizontal iron bars */}
            {[0.12, 0.48, 2.38].map((ry, rbi) => (
              <mesh key={rbi} position={[side * 2.04, ry, 0]} castShadow>
                <boxGeometry args={[0.94, 0.06, 0.06]} />
                <meshStandardMaterial color="#181A1C" roughness={0.55} />
              </mesh>
            ))}
            {/* Side vertical iron pickets */}
            {[-0.36, -0.18, 0, 0.18, 0.36].map((dx, di) => (
              <mesh key={di} position={[side * 2.04 + dx, 1.25, 0]} castShadow>
                <cylinderGeometry args={[0.025, 0.025, 2.26, 6]} />
                <meshStandardMaterial color="#181A1C" roughness={0.55} />
              </mesh>
            ))}
            {/* Lower scrollwork ornament ring */}
            <mesh position={[side * 2.04, 0.3, 0]}>
              <torusGeometry args={[0.13, 0.024, 6, 14]} />
              <meshStandardMaterial color="#181A1C" roughness={0.55} />
            </mesh>
            {/* Upper curved scrollwork curl */}
            <mesh position={[side * 2.04, 2.58, 0]}>
              <torusGeometry args={[0.16, 0.024, 6, 14]} />
              <meshStandardMaterial color="#181A1C" roughness={0.55} />
            </mesh>
          </group>
        ))}

        {/* Top Overhead Wrought-Iron Transom Arch + Vertical Spindles + Center Fleur-de-Lis */}
        <mesh geometry={overheadArchGeo} castShadow>
          <meshStandardMaterial color="#181A1C" roughness={0.5} />
        </mesh>
        {Array.from({ length: 11 }).map((_, si) => {
          const u = (si + 1) / 12;
          const ax = THREE.MathUtils.lerp(-1.56, 1.56, u);
          const archY = 2.66 + Math.sin(u * Math.PI) * 1.16;
          const baseH = 2.86 - Math.abs(ax) * 0.18;
          const rodH = Math.max(0.25, archY - baseH);
          return (
            <mesh key={`spindle-${si}`} position={[ax, baseH + rodH * 0.5, 0]} castShadow>
              <cylinderGeometry args={[0.022, 0.022, rodH, 6]} />
              <meshStandardMaterial color="#181A1C" roughness={0.55} />
            </mesh>
          );
        })}
        {/* Horizontal arch base transom tie bar */}
        <mesh position={[0, 2.9, 0]} castShadow>
          <boxGeometry args={[3.24, 0.06, 0.06]} />
          <meshStandardMaterial color="#181A1C" roughness={0.55} />
        </mesh>
        {/* Top Fleur-de-Lis Finial */}
        <group position={[0, 4.02, 0]}>
          <mesh position={[0, 0.12, 0]}>
            <coneGeometry args={[0.08, 0.28, 6]} />
            <meshStandardMaterial color="#181A1C" roughness={0.5} />
          </mesh>
          <mesh position={[-0.08, 0.02, 0]} rotation={[0, 0, 0.6]}>
            <coneGeometry args={[0.045, 0.16, 6]} />
            <meshStandardMaterial color="#181A1C" roughness={0.5} />
          </mesh>
          <mesh position={[0.08, 0.02, 0]} rotation={[0, 0, -0.6]}>
            <coneGeometry args={[0.045, 0.16, 6]} />
            <meshStandardMaterial color="#181A1C" roughness={0.5} />
          </mesh>
        </group>

        {/* Left Swinging Cream & Wrought-Iron Gate Door (pivots cleanly inward on open) */}
        <group ref={gateLeftDoorRef} position={[-1.56, 0, 0]}>
          <mesh geometry={leftDoorGeo} castShadow receiveShadow>
            <meshStandardMaterial color="#F4EEE0" roughness={0.78} />
          </mesh>
          <mesh geometry={doorArchTrimLGeo} castShadow>
            <meshStandardMaterial color="#181A1C" roughness={0.5} />
          </mesh>
          {/* Outer hinge post, center stile & bottom/kick rails */}
          <mesh position={[0.03, 1.24, 0]} castShadow>
            <boxGeometry args={[0.06, 2.48, 0.07]} />
            <meshStandardMaterial color="#181A1C" />
          </mesh>
          <mesh position={[1.53, 1.43, 0]} castShadow>
            <boxGeometry args={[0.06, 2.86, 0.07]} />
            <meshStandardMaterial color="#181A1C" />
          </mesh>
          <mesh position={[0.78, 0.08, 0]} castShadow>
            <boxGeometry args={[1.54, 0.12, 0.07]} />
            <meshStandardMaterial color="#181A1C" />
          </mesh>
          <mesh position={[0.78, 0.36, 0]} castShadow>
            <boxGeometry args={[1.54, 0.06, 0.07]} />
            <meshStandardMaterial color="#181A1C" />
          </mesh>
          {/* Bottom filigree pickets */}
          {[0.3, 0.56, 0.82, 1.08, 1.32].map((bx, bi) => (
            <mesh key={bi} position={[bx, 0.22, 0]}>
              <cylinderGeometry args={[0.018, 0.018, 0.24, 6]} />
              <meshStandardMaterial color="#181A1C" />
            </mesh>
          ))}
          {/* Center vertical handle (front & back) */}
          <mesh position={[1.38, 1.32, 0]}>
            <boxGeometry args={[0.07, 0.52, 0.14]} />
            <meshStandardMaterial color="#6D6A64" metalness={0.35} roughness={0.45} />
          </mesh>
        </group>

        {/* Right Swinging Cream & Wrought-Iron Gate Door */}
        <group ref={gateRightDoorRef} position={[1.56, 0, 0]}>
          <mesh geometry={rightDoorGeo} castShadow receiveShadow>
            <meshStandardMaterial color="#F4EEE0" roughness={0.78} />
          </mesh>
          <mesh geometry={doorArchTrimRGeo} castShadow>
            <meshStandardMaterial color="#181A1C" roughness={0.5} />
          </mesh>
          <mesh position={[-0.03, 1.24, 0]} castShadow>
            <boxGeometry args={[0.06, 2.48, 0.07]} />
            <meshStandardMaterial color="#181A1C" />
          </mesh>
          <mesh position={[-1.53, 1.43, 0]} castShadow>
            <boxGeometry args={[0.06, 2.86, 0.07]} />
            <meshStandardMaterial color="#181A1C" />
          </mesh>
          <mesh position={[-0.78, 0.08, 0]} castShadow>
            <boxGeometry args={[1.54, 0.12, 0.07]} />
            <meshStandardMaterial color="#181A1C" />
          </mesh>
          <mesh position={[-0.78, 0.36, 0]} castShadow>
            <boxGeometry args={[1.54, 0.06, 0.07]} />
            <meshStandardMaterial color="#181A1C" />
          </mesh>
          {[-0.3, -0.56, -0.82, -1.08, -1.32].map((bx, bi) => (
            <mesh key={bi} position={[bx, 0.22, 0]}>
              <cylinderGeometry args={[0.018, 0.018, 0.24, 6]} />
              <meshStandardMaterial color="#181A1C" />
            </mesh>
          ))}
          <mesh position={[-1.38, 1.32, 0]}>
            <boxGeometry args={[0.07, 0.52, 0.14]} />
            <meshStandardMaterial color="#6D6A64" metalness={0.35} roughness={0.45} />
          </mesh>
        </group>

        {/* Complete Village-Wide Wrought-Iron & Stone Pier Estate Perimeter Fence */}
      </group>
      <VillagePerimeterFence />
    </group>
  );
}

/**
 * Encloses the entire village inside a matching dark-slate stone pier & wrought-iron fence
 * connecting directly to both sides of the entrance gate and framing the whole estate.
 */
function VillagePerimeterFence() {
  const textures = useMemo(() => getWoodlandTextures(), []);
  const pierRef = useRef<THREE.InstancedMesh>(null);
  const capRef = useRef<THREE.InstancedMesh>(null);
  const railRef = useRef<THREE.InstancedMesh>(null);
  const picketRef = useRef<THREE.InstancedMesh>(null);
  const hedgeRef = useRef<THREE.InstancedMesh>(null);

  const shrubGeo = useMemo(() => {
    const p1 = new THREE.PlaneGeometry(1.35, 1.05);
    const p2 = new THREE.PlaneGeometry(1.35, 1.05);
    p2.rotateY(Math.PI * 0.5);
    const positions = new Float32Array([
      ...(p1.attributes.position.array as Float32Array),
      ...(p2.attributes.position.array as Float32Array),
    ]);
    const normals = new Float32Array([
      ...(p1.attributes.normal.array as Float32Array),
      ...(p2.attributes.normal.array as Float32Array),
    ]);
    const uvs = new Float32Array([
      ...(p1.attributes.uv.array as Float32Array),
      ...(p2.attributes.uv.array as Float32Array),
    ]);
    const idx: number[] = [];
    if (p1.index) for (let i = 0; i < p1.index.count; i++) idx.push(p1.index.getX(i));
    const offset = p1.attributes.position.count;
    if (p2.index) for (let i = 0; i < p2.index.count; i++) idx.push(p2.index.getX(i) + offset);
    p1.dispose();
    p2.dispose();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    g.setIndex(idx);
    return g;
  }, []);

  const { piers, rails, pickets, hedges } = useMemo(() => {
    // Runs matching the gate at [1.8, 0, 36.2] rotY = 0.12 -> pillar outer edges at [-1.58, 36.61] and [5.18, 35.79]
    const polylines: [number, number][][] = [
      // Left front wing -> West flank north of river
      [
        [-1.58, 36.61],
        [-11.8, 36.75],
        [-23.5, 36.75],
        [-23.5, -1.8],
      ],
      // West flank south of river -> Rear horizon -> East flank south of river
      [
        [-23.5, -13.2],
        [-23.5, -92.0],
        [24.5, -92.0],
        [24.5, -14.0],
      ],
      // East flank north of river -> Right front wing -> Gate right pillar
      [
        [24.5, -2.5],
        [24.5, 35.5],
        [14.8, 35.6],
        [5.18, 35.79],
      ],
    ];

    const pierList: { x: number; y: number; z: number; rotY: number }[] = [];
    const railList: { x: number; y: number; z: number; rotY: number; pitch: number; len: number }[] = [];
    const picketList: { x: number; y: number; z: number }[] = [];
    const hedgeList: { x: number; y: number; z: number; rotY: number }[] = [];

    for (const line of polylines) {
      for (let s = 0; s < line.length - 1; s++) {
        const [x0, z0] = line[s];
        const [x1, z1] = line[s + 1];
        const segLen = Math.hypot(x1 - x0, z1 - z0);
        const bayCount = Math.max(1, Math.round(segLen / 6.8));
        const rotY = Math.atan2(x1 - x0, z1 - z0);

        for (let b = 0; b <= bayCount; b++) {
          // Skip duplicating the immediate gate pillar pier
          if ((s === 0 && b === 0 && Math.hypot(x0 - -1.58, z0 - 36.61) < 0.2)) continue;
          if (s === line.length - 2 && b === bayCount && Math.hypot(x1 - 5.18, z1 - 35.79) < 0.2) continue;

          const u = b / bayCount;
          const px = THREE.MathUtils.lerp(x0, x1, u);
          const pz = THREE.MathUtils.lerp(z0, z1, u);
          pierList.push({ x: px, y: getTerrainHeight(px, pz), z: pz, rotY });
        }

        for (let b = 0; b < bayCount; b++) {
          const uA = b / bayCount;
          const uB = (b + 1) / bayCount;
          const ax = THREE.MathUtils.lerp(x0, x1, uA);
          const az = THREE.MathUtils.lerp(z0, z1, uA);
          const bx = THREE.MathUtils.lerp(x0, x1, uB);
          const bz = THREE.MathUtils.lerp(z0, z1, uB);
          const ay = getTerrainHeight(ax, az);
          const by = getTerrainHeight(bx, bz);
          const bayDist = Math.hypot(bx - ax, bz - az);
          const pitch = Math.atan2(by - ay, bayDist);
          const mx = (ax + bx) * 0.5;
          const mz = (az + bz) * 0.5;
          const my = (ay + by) * 0.5;

          railList.push({ x: mx, y: my + 0.36, z: mz, rotY, pitch, len: bayDist });
          railList.push({ x: mx, y: my + 1.48, z: mz, rotY, pitch, len: bayDist });

          const picketCount = Math.max(4, Math.floor(bayDist / 0.48));
          for (let pk = 1; pk < picketCount; pk++) {
            const pu = pk / picketCount;
            const px = THREE.MathUtils.lerp(ax, bx, pu);
            const pz = THREE.MathUtils.lerp(az, bz, pu);
            const py = getTerrainHeight(px, pz);
            picketList.push({ x: px, y: py, z: pz });
          }

          // Dense garden shrubs framing the front wings & perimeter bays
          if (mz > 28 || b % 2 === 0) {
            hedgeList.push({ x: mx, y: my + 0.42, z: mz + 0.15, rotY });
          }
        }
      }
    }

    return { piers: pierList, rails: railList, pickets: picketList, hedges: hedgeList };
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();

    if (pierRef.current && capRef.current) {
      piers.forEach((p, i) => {
        dummy.position.set(p.x, p.y + 1.05, p.z);
        dummy.rotation.set(0, p.rotY, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        pierRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(p.x, p.y + 2.15, p.z);
        dummy.updateMatrix();
        capRef.current!.setMatrixAt(i, dummy.matrix);
      });
      pierRef.current.instanceMatrix.needsUpdate = true;
      capRef.current.instanceMatrix.needsUpdate = true;
      pierRef.current.computeBoundingSphere();
      capRef.current.computeBoundingSphere();
    }

    if (railRef.current) {
      rails.forEach((r, i) => {
        dummy.position.set(r.x, r.y, r.z);
        dummy.rotation.set(-r.pitch, r.rotY, 0, 'YXZ');
        dummy.scale.set(1, 1, r.len);
        dummy.updateMatrix();
        railRef.current!.setMatrixAt(i, dummy.matrix);
      });
      railRef.current.instanceMatrix.needsUpdate = true;
      railRef.current.computeBoundingSphere();
    }

    if (picketRef.current) {
      pickets.forEach((pk, i) => {
        dummy.position.set(pk.x, pk.y + 0.88, pk.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        picketRef.current!.setMatrixAt(i, dummy.matrix);
      });
      picketRef.current.instanceMatrix.needsUpdate = true;
      picketRef.current.computeBoundingSphere();
    }

    if (hedgeRef.current) {
      hedges.forEach((h, i) => {
        dummy.position.set(h.x, h.y, h.z);
        dummy.rotation.set(0, h.rotY + (i % 3) * 0.4, 0);
        dummy.scale.set(1.25, 0.95, 1.25);
        dummy.updateMatrix();
        hedgeRef.current!.setMatrixAt(i, dummy.matrix);
      });
      hedgeRef.current.instanceMatrix.needsUpdate = true;
      hedgeRef.current.computeBoundingSphere();
    }
  }, [piers, rails, pickets, hedges]);

  return (
    <group>
      <instancedMesh ref={pierRef} args={[undefined, undefined, piers.length]} castShadow receiveShadow frustumCulled={false}>
        <boxGeometry args={[0.56, 2.1, 0.56]} />
        <meshStandardMaterial color="#383C42" roughness={0.86} />
      </instancedMesh>
      <instancedMesh ref={capRef} args={[undefined, undefined, piers.length]} castShadow receiveShadow frustumCulled={false}>
        <boxGeometry args={[0.7, 0.16, 0.7]} />
        <meshStandardMaterial color="#272A2E" roughness={0.82} />
      </instancedMesh>
      <instancedMesh ref={railRef} args={[undefined, undefined, rails.length]} castShadow frustumCulled={false}>
        <boxGeometry args={[0.055, 0.065, 1]} />
        <meshStandardMaterial color="#181A1C" roughness={0.55} />
      </instancedMesh>
      <instancedMesh ref={picketRef} args={[undefined, undefined, pickets.length]} castShadow frustumCulled={false}>
        <cylinderGeometry args={[0.022, 0.026, 1.72, 5]} />
        <meshStandardMaterial color="#181A1C" roughness={0.55} />
      </instancedMesh>
      <instancedMesh ref={hedgeRef} args={[shrubGeo, undefined, hedges.length]} frustumCulled={false}>
        <meshStandardMaterial
          map={textures.shrubCardMap}
          color="#78C26A"
          alphaTest={0.42}
          side={THREE.DoubleSide}
          roughness={0.86}
        />
      </instancedMesh>
    </group>
  );
}
