import type { Coord } from '../data/houses';

interface StonePathProps {
  nodes: Coord[];
}

function buildSmoothCurvePath(nodes: Coord[]): string {
  if (nodes.length === 0) return '';
  if (nodes.length === 1) return `M ${nodes[0].x} ${nodes[0].y}`;

  let d = `M ${nodes[0].x} ${nodes[0].y}`;
  for (let i = 1; i < nodes.length - 1; i++) {
    const midX = (nodes[i].x + nodes[i + 1].x) / 2;
    const midY = (nodes[i].y + nodes[i + 1].y) / 2;
    d += ` Q ${nodes[i].x} ${nodes[i].y}, ${midX} ${midY}`;
  }
  const last = nodes[nodes.length - 1];
  d += ` L ${last.x} ${last.y}`;
  return d;
}

function buildRoadTextures(nodes: Coord[]) {
  const pavers: {
    x: number;
    y: number;
    w: number;
    h: number;
    fill: string;
  }[] = [];
  const edgeRocks: { x: number; y: number; r: number; fill: string }[] = [];
  const edgeGrass: { x: number; y: number }[] = [];

  const stoneColors = ['#E8D6B9', '#D6C09E', '#C4AC86', '#F2E4CC'];

  for (let i = 0; i < nodes.length - 1; i++) {
    const a = nodes[i];
    const b = nodes[i + 1];
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    const steps = Math.max(4, Math.round(dist / 1.15));

    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = dist || 1;
    // Perpendicular unit vector for road shoulders
    const nx = -dy / len;
    const ny = dx / len;

    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const cx = a.x + dx * t;
      const cy = a.y + dy * t;
      const seed = i * 17 + s * 7;

      // Occasional flat rectangular pixel cobblestone slabs inside the dirt road
      if (s % 2 === 0) {
        const offset = ((seed % 5) - 2) * 0.6;
        pavers.push({
          x: cx + nx * offset - 0.9,
          y: cy + ny * offset * 0.45 - 0.25,
          w: 1.8 + (seed % 2) * 0.7,
          h: 0.52 + ((seed >> 1) % 2) * 0.16,
          fill: stoneColors[seed % stoneColors.length],
        });
      }

      // Small rocks & grass blades along left/right road edges
      if (s % 3 === 1) {
        const side = s % 2 === 0 ? 1 : -1;
        edgeRocks.push({
          x: cx + nx * side * 3.3,
          y: cy + ny * side * 1.1,
          r: 0.55 + (seed % 2) * 0.2,
          fill: seed % 2 === 0 ? '#B7A994' : '#968772',
        });
      }
      if (s % 2 === 1) {
        const side = s % 4 === 1 ? -1 : 1;
        edgeGrass.push({
          x: cx + nx * side * 3.8,
          y: cy + ny * side * 1.25,
        });
      }
    }
  }

  return { pavers, edgeRocks, edgeGrass };
}

export function StonePath({ nodes }: StonePathProps) {
  const pathD = buildSmoothCurvePath(nodes);
  const { pavers, edgeRocks, edgeGrass } = buildRoadTextures(nodes);

  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      {/* Outer deep grass shoulder shadow */}
      <path
        d={pathD}
        fill="none"
        stroke="#21833C"
        strokeWidth="8.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.65"
      />
      {/* Crisp dark brown RPG road outline */}
      <path
        d={pathD}
        fill="none"
        stroke="#493323"
        strokeWidth="6.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Warm earthy dirt outer track */}
      <path
        d={pathD}
        fill="none"
        stroke="#8B542F"
        strokeWidth="5.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Sunlit warm dirt roadbed */}
      <path
        d={pathD}
        fill="none"
        stroke="#C7925E"
        strokeWidth="4.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Soft center sandy path highlight */}
      <path
        d={pathD}
        fill="none"
        stroke="#DFB382"
        strokeWidth="2.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.85"
      />

      {/* Embedded flagstones & occasional stepping stones */}
      {pavers.map((p, idx) => (
        <rect
          key={`paver-${idx}`}
          x={p.x}
          y={p.y}
          width={p.w}
          height={p.h}
          rx={0.18}
          fill={p.fill}
          stroke="#6A4226"
          strokeWidth="0.14"
          opacity="0.9"
        />
      ))}

      {/* Small rocks along road shoulders */}
      {edgeRocks.map((rk, idx) => (
        <ellipse
          key={`rock-${idx}`}
          cx={rk.x}
          cy={rk.y}
          rx={rk.r}
          ry={rk.r * 0.4}
          fill={rk.fill}
          stroke="#493323"
          strokeWidth="0.12"
        />
      ))}

      {/* Grass tufts along road edges */}
      {edgeGrass.map((eg, idx) => (
        <g key={`eg-${idx}`}>
          <rect x={eg.x - 0.35} y={eg.y - 0.35} width="0.25" height="0.55" fill="#1A6E31" />
          <rect x={eg.x} y={eg.y - 0.5} width="0.25" height="0.7" fill="#4DC86B" />
          <rect x={eg.x + 0.35} y={eg.y - 0.3} width="0.25" height="0.5" fill="#21833C" />
        </g>
      ))}
    </svg>
  );
}
