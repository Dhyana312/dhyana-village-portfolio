export type LocationId =
  | 'welcome'
  | 'skills'
  | 'experience'
  | 'projects'
  | 'education'
  | 'connect';

export interface Coord {
  x: number; // 0..100 % width of the full-bleed village map
  y: number; // 0..100 % height of the full-bleed village map
}

export interface VillageLocation {
  id: LocationId;
  order: number;
  signboard: string;
  title: string;
  shortSubtitle: string;
  route: string;
  roofColor: string;
  roofShade: string;
  wallColor: string;
  trimColor: string;
  position: Coord;
  mobilePosition: Coord;
  doorNodeIndex: number;
  mobileDoorNodeIndex: number;
}

/**
 * Full-bleed winding RPG pathway waypoints (0..100% coordinates) across the 4800px desktop map.
 * Door nodes sit ~4.6% below building centers so the larger character stands clearly on the doorstep.
 */
export const DESKTOP_TRAIL_NODES: Coord[] = [
  { x: 56, y: 4.2 },  // 0: Village Entrance (clear of left welcome board)
  { x: 52, y: 8.6 },  // 1
  { x: 35, y: 12.6 }, // 2
  { x: 26, y: 16.6 }, // 3: Stop 1 - Welcome Cottage door
  { x: 44, y: 20.4 }, // 4
  { x: 64, y: 24.0 }, // 5
  { x: 75, y: 27.8 }, // 6
  { x: 73, y: 31.6 }, // 7: Stop 2 - Skills Garden door
  { x: 54, y: 36.2 }, // 8
  { x: 35, y: 40.2 }, // 9
  { x: 24, y: 44.2 }, // 10
  { x: 25, y: 48.2 }, // 11: Stop 3 - Experience Workshop door
  { x: 45, y: 52.8 }, // 12
  { x: 65, y: 57.0 }, // 13
  { x: 75, y: 61.2 }, // 14
  { x: 73, y: 65.0 }, // 15: Stop 4 - Project Village door
  { x: 54, y: 70.0 }, // 16
  { x: 35, y: 74.0 }, // 17
  { x: 25, y: 78.2 }, // 18
  { x: 26, y: 81.8 }, // 19: Stop 5 - Education Library door
  { x: 46, y: 86.5 }, // 20
  { x: 66, y: 90.6 }, // 21
  { x: 71, y: 95.4 }, // 22: Stop 6 - Connect Station door
];

/**
 * Tall mobile trail waypoints (< 768px) across the 4200px mobile map.
 */
export const MOBILE_TRAIL_NODES: Coord[] = [
  { x: 74, y: 4.8 },  // 0: Entrance well right of left-side welcome board
  { x: 56, y: 11.0 }, // 1
  { x: 33, y: 17.6 }, // 2: Stop 1 - Welcome Cottage door
  { x: 54, y: 24.5 }, // 3
  { x: 68, y: 33.4 }, // 4: Stop 2 - Skills Garden door
  { x: 48, y: 41.2 }, // 5
  { x: 32, y: 49.4 }, // 6: Stop 3 - Experience Workshop door
  { x: 54, y: 57.2 }, // 7
  { x: 68, y: 65.4 }, // 8: Stop 4 - Project Village door
  { x: 48, y: 73.2 }, // 9
  { x: 32, y: 81.4 }, // 10: Stop 5 - Education Library door
  { x: 54, y: 88.8 }, // 11
  { x: 67, y: 95.4 }, // 12: Stop 6 - Connect Station door
];

export const villageLocations: VillageLocation[] = [
  {
    id: 'welcome',
    order: 1,
    signboard: 'WELCOME COTTAGE',
    title: 'Welcome Cottage',
    shortSubtitle: 'About Dhyana Dave',
    route: '/welcome',
    roofColor: '#F47745',
    roofShade: '#C8562A',
    wallColor: '#FFF2D5',
    trimColor: '#8B542F',
    position: { x: 26, y: 12.2 },
    mobilePosition: { x: 33, y: 13.0 },
    doorNodeIndex: 3,
    mobileDoorNodeIndex: 2,
  },
  {
    id: 'skills',
    order: 2,
    signboard: 'SKILLS GARDEN',
    title: 'Skills Garden',
    shortSubtitle: 'Interactive Tech & Analytics Plants',
    route: '/skills',
    roofColor: '#E96B9A',
    roofShade: '#BD4674',
    wallColor: '#FFF7E4',
    trimColor: '#36A852',
    position: { x: 73, y: 27.2 },
    mobilePosition: { x: 68, y: 28.8 },
    doorNodeIndex: 7,
    mobileDoorNodeIndex: 4,
  },
  {
    id: 'experience',
    order: 3,
    signboard: 'EXPERIENCE WORKSHOP',
    title: 'Experience Workshop',
    shortSubtitle: 'Borosil Renewables · Power BI Intern',
    route: '/experience',
    roofColor: '#55B9D5',
    roofShade: '#348FA9',
    wallColor: '#FFF2D5',
    trimColor: '#F4C542',
    position: { x: 25, y: 43.8 },
    mobilePosition: { x: 32, y: 44.8 },
    doorNodeIndex: 11,
    mobileDoorNodeIndex: 6,
  },
  {
    id: 'projects',
    order: 4,
    signboard: 'PROJECT VILLAGE',
    title: 'Project Village',
    shortSubtitle: 'StreamIndia & Gatherly',
    route: '/projects',
    roofColor: '#F4C542',
    roofShade: '#C89B1E',
    wallColor: '#FFF5DD',
    trimColor: '#F47745',
    position: { x: 73, y: 60.6 },
    mobilePosition: { x: 68, y: 60.8 },
    doorNodeIndex: 15,
    mobileDoorNodeIndex: 8,
  },
  {
    id: 'education',
    order: 5,
    signboard: 'EDUCATION LIBRARY',
    title: 'Education Library',
    shortSubtitle: 'GSFC University · Certs · VGRC',
    route: '/education',
    roofColor: '#9463C7',
    roofShade: '#6D429B',
    wallColor: '#FFF2D5',
    trimColor: '#8B542F',
    position: { x: 26, y: 77.4 },
    mobilePosition: { x: 32, y: 76.8 },
    doorNodeIndex: 19,
    mobileDoorNodeIndex: 10,
  },
  {
    id: 'connect',
    order: 6,
    signboard: 'CONNECT STATION',
    title: 'Connect Station',
    shortSubtitle: 'Email, Links & Mailbox',
    route: '/connect',
    roofColor: '#21833C',
    roofShade: '#155C28',
    wallColor: '#FFF5DD',
    trimColor: '#55B9D5',
    position: { x: 71, y: 91.0 },
    mobilePosition: { x: 67, y: 90.8 },
    doorNodeIndex: 22,
    mobileDoorNodeIndex: 12,
  },
];

export interface TrailSpline {
  nodes: Coord[];
  cumDist: number[];
  totalLength: number;
  nodeT: number[];
}

export function buildTrailSpline(nodes: Coord[]): TrailSpline {
  const cumDist: number[] = [0];
  for (let i = 1; i < nodes.length; i++) {
    const d = Math.hypot(nodes[i].x - nodes[i - 1].x, nodes[i].y - nodes[i - 1].y);
    cumDist.push(cumDist[i - 1] + d);
  }
  const totalLength = cumDist[cumDist.length - 1] || 1;
  const nodeT = cumDist.map((d) => d / totalLength);
  return { nodes, cumDist, totalLength, nodeT };
}

export function sampleTrailAt(spline: TrailSpline, progress: number): {
  pos: Coord;
  segmentDir: Coord;
} {
  const clamped = Math.max(0, Math.min(1, progress));
  const targetDist = clamped * spline.totalLength;
  const { nodes, cumDist } = spline;

  for (let i = 1; i < nodes.length; i++) {
    if (targetDist <= cumDist[i] || i === nodes.length - 1) {
      const prevDist = cumDist[i - 1];
      const segLen = Math.max(0.0001, cumDist[i] - prevDist);
      const localT = Math.max(0, Math.min(1, (targetDist - prevDist) / segLen));
      const a = nodes[i - 1];
      const b = nodes[i];
      return {
        pos: {
          x: a.x + (b.x - a.x) * localT,
          y: a.y + (b.y - a.y) * localT,
        },
        segmentDir: {
          x: b.x - a.x,
          y: b.y - a.y,
        },
      };
    }
  }

  return {
    pos: nodes[0],
    segmentDir: { x: 0, y: 1 },
  };
}
