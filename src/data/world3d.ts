import * as THREE from 'three';
import type { LocationId } from './houses';

export interface Destination3DConfig {
  id: LocationId;
  scrollT: number;
  buildingPos: [number, number, number];
  buildingRotY: number;
  porchPos: [number, number, number];
}

/**
 * Winding 3D path from Village Entrance (z = +42) through all 6 fantasy destinations (z = -82).
 * Entrance starts slightly right (x = +2.2) so the Left-Side 3D Welcome Board at x = -7.5 stands cleanly unobstructed.
 */
export const TRAIL_WAYPOINTS: THREE.Vector3[] = [
  new THREE.Vector3(2.2, 0, 42),   // 0: Village Entrance
  new THREE.Vector3(1.6, 0, 34),   // Through Flower Arch
  new THREE.Vector3(-4.2, 0, 24),  // Approach Welcome Cottage
  new THREE.Vector3(-4.8, 0, 20),  // Stop 1: Welcome Cottage porch
  new THREE.Vector3(1.5, 0, 12),   // Meadow curve
  new THREE.Vector3(6.0, 0, 3),    // Stop 2: Skills Garden porch
  new THREE.Vector3(3.5, 0, -6),   // Approach wooden brook bridge
  new THREE.Vector3(-2.5, 0, -11), // Cross stream
  new THREE.Vector3(-5.2, 0, -18), // Stop 3: Experience Workshop porch
  new THREE.Vector3(0.5, 0, -28),  // Central curve
  new THREE.Vector3(5.6, 0, -38),  // Stop 4: Project Village plaza
  new THREE.Vector3(2.0, 0, -49),  // Plaza exit
  new THREE.Vector3(-4.8, 0, -59), // Stop 5: Education Library & Fountain
  new THREE.Vector3(0.5, 0, -70),  // Lantern lane
  new THREE.Vector3(4.8, 0, -80),  // Stop 6: Connect Station
];

export const TRAIL_CURVE = new THREE.CatmullRomCurve3(
  TRAIL_WAYPOINTS,
  false,
  'catmullrom',
  0.45
);

/**
 * Exact curve parameter & transform where the trail crosses the river at z = -8.5.
 */
function computeBridgeTransform() {
  let bestT = 0.37;
  let bestDiff = Infinity;
  for (let i = 0; i <= 500; i++) {
    const t = i / 500;
    const p = TRAIL_CURVE.getPointAt(t);
    const diff = Math.abs(p.z - -8.5);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestT = t;
    }
  }
  const pos = TRAIL_CURVE.getPointAt(bestT);
  const tan = TRAIL_CURVE.getTangentAt(bestT).normalize();
  const rotY = Math.atan2(tan.x, tan.z);
  return { t: bestT, pos, tan, rotY };
}

export const BRIDGE_INFO = computeBridgeTransform();

/**
 * Long continuous S-curve river running perpendicularly beneath the bridge at z = -8.5
 * and winding cleanly East-West across x = -125..+125 inside the z = [-11.5 .. -5.8] corridor
 * so no cottage, Tech Pavilion, or welcome board ever sits in water.
 */
function buildRiverCurve(): THREE.CatmullRomCurve3 {
  const bx = BRIDGE_INFO.pos.x;
  const bz = BRIDGE_INFO.pos.z;
  const dir = new THREE.Vector3(
    Math.cos(BRIDGE_INFO.rotY),
    0,
    -Math.sin(BRIDGE_INFO.rotY)
  ).normalize();

  const underLeft = BRIDGE_INFO.pos.clone().addScaledVector(dir, -4.5).setY(0);
  const underRight = BRIDGE_INFO.pos.clone().addScaledVector(dir, 4.5).setY(0);
  // Keep x ordering deterministic from West (-125) to East (+125)
  const westBridge = underLeft.x < underRight.x ? underLeft : underRight;
  const eastBridge = underLeft.x < underRight.x ? underRight : underLeft;

  return new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-125, 0, -7.2),
      new THREE.Vector3(-90, 0, -10.8),
      new THREE.Vector3(-56, 0, -6.2),
      new THREE.Vector3(-28, 0, -9.8),
      new THREE.Vector3(Math.min(-14, westBridge.x - 9), 0, -6.4),
      westBridge,
      new THREE.Vector3(bx, 0, bz),
      eastBridge,
      new THREE.Vector3(Math.max(14, eastBridge.x + 9), 0, -10.2),
      new THREE.Vector3(30, 0, -6.8),
      new THREE.Vector3(60, 0, -10.8),
      new THREE.Vector3(94, 0, -6.5),
      new THREE.Vector3(125, 0, -9.5),
    ],
    false,
    'catmullrom',
    0.5
  );
}

export const RIVER_CURVE = buildRiverCurve();

const RIVER_SAMPLE_PTS = Array.from({ length: 141 }, (_, i) => RIVER_CURVE.getPointAt(i / 140));

export function distanceToRiver(x: number, z: number): number {
  let minSq = Infinity;
  for (const pt of RIVER_SAMPLE_PTS) {
    const dx = pt.x - x;
    const dz = pt.z - z;
    const sq = dx * dx + dz * dz;
    if (sq < minSq) minSq = sq;
  }
  return Math.sqrt(minSq);
}

/**
 * Returns exact bridge arch height at longitudinal offset dz along the bridge (-halfSpan..+halfSpan).
 * Shared by the 3D bridge mesh and trail elevation so wheels & feet touch the arched planks cleanly.
 */
export const BRIDGE_HALF_SPAN = 4.05;
export const BRIDGE_ARCH_PEAK = 0.88;

export function getBridgeArchY(distAlongBridge: number): number {
  const clamped = Math.abs(distAlongBridge);
  if (clamped >= BRIDGE_HALF_SPAN) return 0;
  const norm = clamped / BRIDGE_HALF_SPAN;
  return (Math.cos(norm * Math.PI) * 0.5 + 0.5) * BRIDGE_ARCH_PEAK;
}

/**
 * Returns trail position with smooth vertical elevation over the arched wooden bridge
 * so Dhyana and the vintage roadster ride cleanly ON TOP of the curved bridge planks.
 */
export function getTrailPointWithBridge(t: number): THREE.Vector3 {
  const pt = TRAIL_CURVE.getPointAt(t);
  const dx = pt.x - BRIDGE_INFO.pos.x;
  const dz = pt.z - BRIDGE_INFO.pos.z;
  const distToBridge = Math.hypot(dx, dz);
  if (distToBridge < BRIDGE_HALF_SPAN) {
    pt.y = getBridgeArchY(distToBridge);
  }
  return pt;
}

/**
 * Shared speed-capped smooth dampener so the fantasy cart, Dhyana, and follow-camera
 * stay 100% synchronized along the route without sudden jumps or rushing.
 */
export function stepJourneySmoothT(
  currentT: number,
  targetT: number,
  dt: number,
  reducedMotion: boolean
): number {
  if (reducedMotion) return targetT;
  const damped = THREE.MathUtils.damp(currentT, targetT, 4.2, dt);
  const maxStep = 0.22 * dt;
  const delta = damped - currentT;
  if (Math.abs(delta) > maxStep) {
    return currentT + Math.sign(delta) * maxStep;
  }
  return damped;
}

/**
 * Compute exact curve parameter t closest to each destination porch so scroll keyframes
 * align seamlessly with building doorways.
 */
function findClosestTOnCurve(target: [number, number, number]): number {
  const targetVec = new THREE.Vector3(...target);
  let bestT = 0;
  let bestDist = Infinity;
  const samples = 400;
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const p = TRAIL_CURVE.getPointAt(t);
    const d = p.distanceToSquared(targetVec);
    if (d < bestDist) {
      bestDist = d;
      bestT = t;
    }
  }
  return bestT;
}

export const DESTINATIONS_3D: Record<LocationId, Destination3DConfig> = {
  welcome: {
    id: 'welcome',
    scrollT: findClosestTOnCurve([-4.8, 0, 20]),
    buildingPos: [-11.2, 0, 20],
    buildingRotY: Math.PI * 0.42,
    porchPos: [-4.8, 0, 20],
  },
  skills: {
    id: 'skills',
    scrollT: findClosestTOnCurve([6.0, 0, 3]),
    buildingPos: [12.4, 0, 3],
    buildingRotY: -Math.PI * 0.44,
    porchPos: [6.0, 0, 3],
  },
  experience: {
    id: 'experience',
    scrollT: findClosestTOnCurve([-5.2, 0, -18]),
    buildingPos: [-11.8, 0, -18],
    buildingRotY: Math.PI * 0.43,
    porchPos: [-5.2, 0, -18],
  },
  projects: {
    id: 'projects',
    scrollT: findClosestTOnCurve([5.6, 0, -38]),
    buildingPos: [12.2, 0, -38],
    buildingRotY: -Math.PI * 0.45,
    porchPos: [5.6, 0, -38],
  },
  education: {
    id: 'education',
    scrollT: findClosestTOnCurve([-4.8, 0, -59]),
    buildingPos: [-11.8, 0, -59],
    buildingRotY: Math.PI * 0.42,
    porchPos: [-4.8, 0, -59],
  },
  connect: {
    id: 'connect',
    scrollT: findClosestTOnCurve([4.8, 0, -80]),
    buildingPos: [11.2, 0, -80],
    buildingRotY: -Math.PI * 0.45,
    porchPos: [4.8, 0, -80],
  },
};

/**
 * Smooth ground elevation function: keeps the village valley & buildings flat at y = 0
 * while lifting surrounding outer flanks into lush rolling fantasy hills.
 */
export function getTerrainHeight(x: number, z: number): number {
  const absX = Math.abs(x);
  const valleyHalfWidth = 17.5;
  if (absX <= valleyHalfWidth && z < 48 && z > -92) {
    return 0;
  }

  const distOutsideX = Math.max(0, absX - valleyHalfWidth);
  const distOutsideZ = z > 48 ? z - 48 : z < -92 ? -92 - z : 0;
  const edgeFactor = Math.min(1, Math.hypot(distOutsideX, distOutsideZ) / 22);

  const hillWave =
    Math.sin(x * 0.09 + 0.5) * 1.8 +
    Math.cos(z * 0.08 - 0.3) * 1.8 +
    Math.sin((x + z) * 0.06) * 1.4 +
    3.6;

  return Math.max(0, hillWave * edgeFactor * edgeFactor);
}

/**
 * Returns minimum XZ distance from a point to the winding trail curve (for keeping roads clear of props).
 */
export function distanceToTrail(x: number, z: number): number {
  let minSq = Infinity;
  for (let i = 0; i <= 120; i++) {
    const p = TRAIL_CURVE.getPointAt(i / 120);
    const dx = p.x - x;
    const dz = p.z - z;
    const sq = dx * dx + dz * dz;
    if (sq < minSq) minSq = sq;
  }
  return Math.sqrt(minSq);
}
