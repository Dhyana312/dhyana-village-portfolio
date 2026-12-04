import { useState } from 'react';
import { motion } from 'framer-motion';

export type FlowerColor = 'pink' | 'yellow' | 'orange' | 'lavender' | 'white';

const FLOWER_COLORS: Record<FlowerColor, { petal: string; shade: string; center: string }> = {
  pink: { petal: '#E96B9A', shade: '#BE4574', center: '#F4C542' },
  yellow: { petal: '#F4C542', shade: '#D49E18', center: '#8B542F' },
  orange: { petal: '#F47745', shade: '#C95427', center: '#FFF2D5' },
  lavender: { petal: '#9463C7', shade: '#6F40A0', center: '#F4C542' },
  white: { petal: '#FFFFFF', shade: '#E8DFC5', center: '#F4C542' },
};

export function PixelFlower({
  color,
  size = 24,
  sway = true,
  className = '',
}: {
  color: FlowerColor;
  size?: number;
  sway?: boolean;
  className?: string;
}) {
  const c = FLOWER_COLORS[color];

  return (
    <svg
      viewBox="0 0 12 14"
      width={size}
      height={Math.round((size * 14) / 12)}
      shapeRendering="crispEdges"
      className={`pixelated ${sway ? 'animate-flower-sway' : ''} ${className}`}
      aria-hidden="true"
    >
      <rect x="5" y="8" width="2" height="6" fill="#21833C" />
      <rect x="3" y="10" width="2" height="2" fill="#18612C" />
      <rect x="7" y="9" width="2" height="2" fill="#18612C" />
      <rect x="4" y="1" width="4" height="2" fill={c.petal} />
      <rect x="2" y="3" width="2" height="4" fill={c.petal} />
      <rect x="8" y="3" width="2" height="4" fill={c.shade} />
      <rect x="4" y="7" width="4" height="2" fill={c.shade} />
      <rect x="4" y="3" width="4" height="4" fill={c.petal} />
      <rect x="5" y="4" width="2" height="2" fill={c.center} />
    </svg>
  );
}

export function PixelSunflower({ size = 30, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 14 20"
      width={size}
      height={Math.round((size * 20) / 14)}
      shapeRendering="crispEdges"
      className={`pixelated animate-flower-sway ${className}`}
      aria-hidden="true"
    >
      <rect x="6" y="10" width="2" height="10" fill="#21833C" />
      <rect x="3" y="13" width="3" height="2" fill="#1B6A30" />
      <rect x="8" y="12" width="3" height="2" fill="#1B6A30" />
      <rect x="4" y="1" width="6" height="2" fill="#F4C542" />
      <rect x="2" y="3" width="10" height="5" fill="#F4C542" />
      <rect x="4" y="8" width="6" height="2" fill="#D89E14" />
      <rect x="5" y="4" width="4" height="3" fill="#8B542F" />
      <rect x="6" y="5" width="2" height="1" fill="#493323" />
    </svg>
  );
}

export function WildflowerCluster({
  colors = ['pink', 'yellow', 'white'],
}: {
  colors?: [FlowerColor, FlowerColor, FlowerColor];
}) {
  return (
    <div className="pointer-events-none flex items-end gap-0.5" aria-hidden="true">
      <PixelFlower color={colors[0]} size={18} />
      <PixelFlower color={colors[1]} size={23} />
      <PixelFlower color={colors[2]} size={19} />
    </div>
  );
}

/**
 * Interactive flower patch: clicking makes the patch bloom with floating pixel sparkles.
 */
export function InteractiveFlowerPatch({
  colors = ['pink', 'yellow', 'lavender'],
  onBloom,
}: {
  colors?: [FlowerColor, FlowerColor, FlowerColor];
  onBloom?: () => void;
}) {
  const [bloomCount, setBloomCount] = useState(0);

  return (
    <motion.button
      type="button"
      onClick={() => {
        setBloomCount((c) => c + 1);
        onBloom?.();
      }}
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.94 }}
      aria-label="Bloom wildflowers"
      className="group relative flex items-end gap-0.5 rounded-sm p-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4C542] cursor-pointer"
    >
      {bloomCount > 0 && (
        <motion.span
          key={bloomCount}
          initial={{ opacity: 1, y: 0, scale: 0.8 }}
          animate={{ opacity: 0, y: -20, scale: 1.25 }}
          transition={{ duration: 0.65 }}
          className="pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 font-pixel-label text-[9px] text-[#FFF2D5] drop-shadow-[1px_1px_0_#493323]"
        >
          ✿✦
        </motion.span>
      )}
      <PixelFlower color={colors[0]} size={20} />
      <PixelFlower color={colors[1]} size={26} />
      <PixelFlower color={colors[2]} size={21} />
    </motion.button>
  );
}

export function CollectibleStarFlower({
  collected,
  onCollect,
}: {
  collected: boolean;
  onCollect: () => void;
}) {
  if (collected) {
    return (
      <span
        aria-hidden="true"
        className="pointer-events-none font-pixel-label text-[9px] text-[#FFF2D5]/70"
      >
        ✦
      </span>
    );
  }

  return (
    <motion.button
      type="button"
      onClick={onCollect}
      whileHover={{ scale: 1.2, rotate: 8 }}
      whileTap={{ scale: 0.9 }}
      aria-label="Collect hidden star blossom"
      title="Collect explorer star!"
      className="animate-pixel-float relative flex h-8 w-8 items-center justify-center border-2 border-[#493323] bg-[#F4C542] text-sm font-bold text-[#493323] shadow-[2px_2px_0_#493323] cursor-pointer"
    >
      ★
    </motion.button>
  );
}

export function PixelTree({ size = 82, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 28"
      width={size}
      height={Math.round((size * 28) / 24)}
      shapeRendering="crispEdges"
      className={`pixelated ${className}`}
      aria-hidden="true"
    >
      <rect x="5" y="25" width="14" height="2" fill="#185929" fillOpacity="0.45" />
      <rect x="10" y="18" width="4" height="8" fill="#8B542F" />
      <rect x="12" y="18" width="2" height="8" fill="#63391D" />
      <rect x="9" y="17" width="6" height="1" fill="#493323" />
      <rect x="6" y="2" width="12" height="3" fill="#21833C" />
      <rect x="4" y="5" width="16" height="5" fill="#299546" />
      <rect x="2" y="9" width="20" height="7" fill="#21833C" />
      <rect x="5" y="16" width="14" height="2" fill="#185E2B" />
      <rect x="7" y="3" width="6" height="2" fill="#48BF64" />
      <rect x="5" y="6" width="5" height="3" fill="#48BF64" />
      <rect x="14" y="7" width="4" height="3" fill="#36A852" />
      <rect x="7" y="11" width="2" height="2" fill="#E96B9A" />
      <rect x="15" y="12" width="2" height="2" fill="#F4C542" />
      <rect x="11" y="6" width="2" height="2" fill="#F47745" />
    </svg>
  );
}

export function PixelBush({ size = 46, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 18 12"
      width={size}
      height={Math.round((size * 12) / 18)}
      shapeRendering="crispEdges"
      className={`pixelated ${className}`}
      aria-hidden="true"
    >
      <rect x="3" y="3" width="12" height="7" fill="#21833C" />
      <rect x="1" y="5" width="16" height="5" fill="#2A9A48" />
      <rect x="4" y="2" width="7" height="2" fill="#4DC86B" />
      <rect x="2" y="9" width="14" height="2" fill="#175D2A" />
      <rect x="5" y="6" width="2" height="2" fill="#E96B9A" />
      <rect x="12" y="5" width="2" height="2" fill="#F4C542" />
      <rect x="8" y="4" width="2" height="2" fill="#FFFFFF" />
    </svg>
  );
}

export function PixelGrassTuft({ size = 20, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 10 8"
      width={size}
      height={Math.round((size * 8) / 10)}
      shapeRendering="crispEdges"
      className={`pixelated animate-grass-sway ${className}`}
      aria-hidden="true"
    >
      <rect x="1" y="4" width="1" height="4" fill="#21833C" />
      <rect x="4" y="1" width="1" height="7" fill="#4DC86B" />
      <rect x="6" y="2" width="1" height="6" fill="#21833C" />
      <rect x="8" y="4" width="1" height="4" fill="#4DC86B" />
    </svg>
  );
}

export function PixelSparkle({ size = 14, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 9 9"
      width={size}
      height={size}
      shapeRendering="crispEdges"
      className={`pixelated animate-sparkle-pop pointer-events-none ${className}`}
      aria-hidden="true"
    >
      <rect x="4" y="1" width="1" height="7" fill="#FFF2D5" />
      <rect x="1" y="4" width="7" height="1" fill="#FFF2D5" />
      <rect x="4" y="4" width="1" height="1" fill="#F4C542" />
    </svg>
  );
}

export function PixelMushroom({ size = 22, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 10 10"
      width={size}
      height={size}
      shapeRendering="crispEdges"
      className={`pixelated ${className}`}
      aria-hidden="true"
    >
      <rect x="2" y="2" width="6" height="4" fill="#F47745" />
      <rect x="1" y="4" width="8" height="2" fill="#D55628" />
      <rect x="3" y="3" width="1" height="1" fill="#FFF2D5" />
      <rect x="6" y="3" width="1" height="1" fill="#FFF2D5" />
      <rect x="4" y="6" width="2" height="3" fill="#FFF2D5" />
      <rect x="3" y="9" width="4" height="1" fill="#185929" fillOpacity="0.4" />
    </svg>
  );
}

export function PixelBench({ size = 48, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 22 14"
      width={size}
      height={Math.round((size * 14) / 22)}
      shapeRendering="crispEdges"
      className={`pixelated ${className}`}
      aria-hidden="true"
    >
      <rect x="3" y="11" width="16" height="2" fill="#185929" fillOpacity="0.35" />
      <rect x="2" y="2" width="18" height="4" fill="#8B542F" />
      <rect x="3" y="3" width="16" height="1" fill="#B57447" />
      <rect x="1" y="6" width="20" height="3" fill="#A5673C" />
      <rect x="1" y="6" width="20" height="1" fill="#493323" />
      <rect x="3" y="9" width="3" height="4" fill="#493323" />
      <rect x="16" y="9" width="3" height="4" fill="#493323" />
    </svg>
  );
}

export function PixelPond({ size = 124, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 44 28"
      width={size}
      height={Math.round((size * 28) / 44)}
      shapeRendering="crispEdges"
      className={`pixelated ${className}`}
      aria-hidden="true"
    >
      <rect x="6" y="3" width="32" height="22" fill="#21833C" />
      <rect x="3" y="6" width="38" height="16" fill="#21833C" />
      <rect x="7" y="5" width="30" height="18" fill="#55B9D5" />
      <rect x="5" y="7" width="34" height="14" fill="#55B9D5" />
      <rect x="10" y="7" width="24" height="12" fill="#3FA5C2" />
      <rect x="11" y="9" width="6" height="2" fill="#FFF2D5" className="animate-pond-shimmer" />
      <rect x="25" y="15" width="7" height="2" fill="#FFF2D5" className="animate-pond-shimmer" />
      <rect x="13" y="15" width="5" height="4" fill="#36A852" />
      <rect x="15" y="14" width="2" height="2" fill="#E96B9A" />
      <rect x="27" y="9" width="5" height="4" fill="#36A852" />
      <rect x="4" y="10" width="3" height="2" fill="#8B542F" />
      <rect x="36" y="17" width="3" height="2" fill="#F4C542" />
    </svg>
  );
}

export function PixelLantern({ size = 24, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 12 20"
      width={size}
      height={Math.round((size * 20) / 12)}
      shapeRendering="crispEdges"
      className={`pixelated ${className}`}
      aria-hidden="true"
    >
      <rect x="5" y="7" width="2" height="12" fill="#493323" />
      <rect x="3" y="18" width="6" height="2" fill="#8B542F" />
      <rect x="3" y="2" width="6" height="2" fill="#493323" />
      <rect x="4" y="4" width="4" height="4" fill="#F4C542" />
      <rect x="5" y="5" width="2" height="2" fill="#FFF2D5" />
    </svg>
  );
}
