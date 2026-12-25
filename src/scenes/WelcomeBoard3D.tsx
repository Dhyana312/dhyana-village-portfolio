import { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import { NaturalFlower3D, type BotanicalVariety } from './NaturalFlower3D';

/**
 * Dedicated Left-Side 3D Wooden Welcome Signboard in the opening scene.
 * Positioned at [-7.4, 0, 39.2] so it never overlaps Dhyana or the winding trail.
 */
export function WelcomeBoard3D({
  reducedMotion,
  lanternGlow = 0.65,
}: {
  reducedMotion: boolean;
  lanternGlow?: number;
}) {
  const lanternLeftRef = useRef<THREE.Group>(null);
  const lanternRightRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (reducedMotion) return;
    const t = clock.getElapsedTime();
    if (lanternLeftRef.current) {
      lanternLeftRef.current.rotation.z = Math.sin(t * 1.9) * 0.06;
    }
    if (lanternRightRef.current) {
      lanternRightRef.current.rotation.z = Math.cos(t * 1.8) * 0.06;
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

      {/* Colourful 3D Flower Arch spanning the Village Trail Entrance */}
      <group position={[1.8, 0, 36.2]} rotation={[0, 0.12, 0]}>
        {[-2.8, 2.8].map((px, i) => (
          <mesh key={i} position={[px, 2.1, 0]} castShadow>
            <cylinderGeometry args={[0.22, 0.26, 4.2, 8]} />
            <meshStandardMaterial color="#8B542F" />
          </mesh>
        ))}
        {/* Curved Arch Foliage */}
        <mesh position={[0, 4.0, 0]} rotation={[0, 0, 0]} castShadow>
          <torusGeometry args={[2.8, 0.42, 8, 20, Math.PI]} />
          <meshStandardMaterial color="#21833C" roughness={0.85} />
        </mesh>
        {/* Arch Wildflower Garland Clusters */}
        {[-2.5, -1.8, -0.9, 0, 0.9, 1.8, 2.5].map((ax, ai) => {
          const ay = 4.0 + Math.sqrt(Math.max(0, 2.8 * 2.8 - ax * ax));
          const archVarieties: BotanicalVariety[] = [
            'tulip',
            'daisy',
            'wildflower',
            'lavender',
            'tulip',
            'daisy',
            'wildflower',
          ];
          return (
            <NaturalFlower3D
              key={ai}
              variety={archVarieties[ai]}
              position={[ax, ay - 0.18, 0.36]}
              scale={0.88}
              rotY={ai * 0.7}
            />
          );
        })}
      </group>
    </group>
  );
}
