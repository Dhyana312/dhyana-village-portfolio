import { useState } from 'react';
import { motion } from 'framer-motion';

export function PixelFruitTree({ size = 86 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 26 30"
      width={size}
      height={Math.round((size * 30) / 26)}
      shapeRendering="crispEdges"
      className="pixelated animate-tree-breeze"
      aria-hidden="true"
    >
      <rect x="6" y="27" width="14" height="2" fill="#185929" fillOpacity="0.45" />
      <rect x="11" y="19" width="4" height="9" fill="#8B542F" />
      <rect x="13" y="19" width="2" height="9" fill="#61381C" />
      <rect x="7" y="2" width="12" height="3" fill="#21833C" />
      <rect x="4" y="5" width="18" height="6" fill="#299546" />
      <rect x="2" y="10" width="22" height="7" fill="#21833C" />
      <rect x="5" y="17" width="16" height="2" fill="#165C29" />
      <rect x="7" y="4" width="6" height="3" fill="#4DC86B" />
      <rect x="14" y="8" width="5" height="3" fill="#36A852" />
      {/* Bright oranges / apples */}
      <rect x="6" y="11" width="3" height="3" fill="#F47745" />
      <rect x="16" y="6" width="3" height="3" fill="#F47745" />
      <rect x="13" y="13" width="3" height="3" fill="#F4C542" />
      <rect x="18" y="12" width="2" height="2" fill="#E96B9A" />
    </svg>
  );
}

export function PixelPineTree({ size = 84 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 22 30"
      width={size}
      height={Math.round((size * 30) / 22)}
      shapeRendering="crispEdges"
      className="pixelated animate-tree-breeze"
      aria-hidden="true"
    >
      <rect x="5" y="27" width="12" height="2" fill="#185929" fillOpacity="0.45" />
      <rect x="9" y="22" width="4" height="6" fill="#6D3F20" />
      <rect x="9" y="2" width="4" height="4" fill="#21833C" />
      <rect x="7" y="6" width="8" height="4" fill="#1E7635" />
      <rect x="5" y="10" width="12" height="5" fill="#299546" />
      <rect x="3" y="15" width="16" height="5" fill="#21833C" />
      <rect x="2" y="20" width="18" height="3" fill="#175B28" />
      <rect x="8" y="7" width="3" height="2" fill="#4DC86B" />
      <rect x="6" y="12" width="4" height="2" fill="#4DC86B" />
    </svg>
  );
}

export function PixelFlowerArch({ size = 128 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 48 34"
      width={size}
      height={Math.round((size * 34) / 48)}
      shapeRendering="crispEdges"
      className="pixelated drop-shadow-[0_3px_0_rgba(24,89,41,0.45)]"
      aria-hidden="true"
    >
      {/* Left & Right wooden pillars */}
      <rect x="4" y="10" width="4" height="22" fill="#8B542F" />
      <rect x="40" y="10" width="4" height="22" fill="#8B542F" />
      <rect x="4" y="10" width="1" height="22" fill="#493323" />
      <rect x="43" y="10" width="1" height="22" fill="#493323" />
      {/* Leafy green arch top */}
      <rect x="6" y="4" width="36" height="6" fill="#21833C" />
      <rect x="10" y="2" width="28" height="4" fill="#36A852" />
      <rect x="3" y="8" width="6" height="8" fill="#21833C" />
      <rect x="39" y="8" width="6" height="8" fill="#21833C" />
      {/* Blossoms across arch */}
      <rect x="11" y="3" width="3" height="3" fill="#E96B9A" />
      <rect x="18" y="2" width="3" height="3" fill="#F4C542" />
      <rect x="27" y="2" width="3" height="3" fill="#FFF2D5" />
      <rect x="34" y="4" width="3" height="3" fill="#9463C7" />
      <rect x="5" y="12" width="3" height="3" fill="#F47745" />
      <rect x="40" y="12" width="3" height="3" fill="#E96B9A" />
    </svg>
  );
}

/**
 * Clickable Stone Water Fountain with animated water streams & splash burst.
 */
export function PixelFountain({ onSplash }: { onSplash?: () => void }) {
  const [splashKey, setSplashKey] = useState(0);

  return (
    <motion.button
      type="button"
      onClick={() => {
        setSplashKey((k) => k + 1);
        onSplash?.();
      }}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.96 }}
      aria-label="Splash water fountain"
      title="Click to splash fountain!"
      className="relative p-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#55B9D5] cursor-pointer"
    >
      {splashKey > 0 && (
        <motion.span
          key={splashKey}
          initial={{ opacity: 1, y: 0, scale: 0.7 }}
          animate={{ opacity: 0, y: -24, scale: 1.3 }}
          transition={{ duration: 0.65 }}
          className="pointer-events-none absolute -top-4 left-1/2 -translate-x-1/2 whitespace-nowrap border-2 border-[#493323] bg-[#55B9D5] px-1.5 py-0.5 font-pixel-label text-[7px] text-[#FFF2D5]"
        >
          SPLASH! ✦
        </motion.span>
      )}
      <svg
        viewBox="0 0 34 30"
        width={96}
        height={84}
        shapeRendering="crispEdges"
        className="pixelated drop-shadow-[0_4px_0_rgba(24,89,41,0.4)]"
        aria-hidden="true"
      >
        <rect x="3" y="24" width="28" height="4" fill="#185929" fillOpacity="0.35" />
        {/* Stone outer basin */}
        <rect x="3" y="17" width="28" height="8" fill="#B5AC9D" />
        <rect x="3" y="17" width="28" height="2" fill="#D8D0C2" />
        <rect x="2" y="19" width="1" height="5" fill="#493323" />
        <rect x="31" y="19" width="1" height="5" fill="#493323" />
        <rect x="3" y="25" width="28" height="1" fill="#493323" />
        {/* Water pool */}
        <rect x="5" y="18" width="24" height="4" fill="#55B9D5" />
        <rect x="7" y="19" width="6" height="1" fill="#FFF2D5" />
        <rect x="21" y="20" width="6" height="1" fill="#FFF2D5" />
        {/* Center pedestal & upper bowl */}
        <rect x="14" y="11" width="6" height="8" fill="#9E9586" />
        <rect x="10" y="9" width="14" height="3" fill="#D8D0C2" />
        <rect x="15" y="5" width="4" height="5" fill="#B5AC9D" />
        {/* Animated water jets */}
        <g className="animate-water-jet">
          <rect x="16" y="1" width="2" height="4" fill="#55B9D5" />
          <rect x="13" y="2" width="2" height="3" fill="#FFF2D5" />
          <rect x="19" y="2" width="2" height="3" fill="#FFF2D5" />
          <rect x="11" y="12" width="2" height="6" fill="#55B9D5" />
          <rect x="21" y="12" width="2" height="6" fill="#55B9D5" />
        </g>
      </svg>
    </motion.button>
  );
}

export function PixelBridge({ size = 112 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 38 22"
      width={size}
      height={Math.round((size * 22) / 38)}
      shapeRendering="crispEdges"
      className="pixelated"
      aria-hidden="true"
    >
      {/* Creek water underneath */}
      <rect x="10" y="0" width="18" height="22" fill="#55B9D5" />
      <rect x="12" y="2" width="4" height="2" fill="#FFF2D5" />
      <rect x="20" y="16" width="5" height="2" fill="#FFF2D5" />
      {/* Wooden planks */}
      <rect x="2" y="5" width="34" height="12" fill="#8B542F" />
      <rect x="4" y="6" width="4" height="10" fill="#B57447" />
      <rect x="10" y="6" width="4" height="10" fill="#A5673C" />
      <rect x="16" y="6" width="4" height="10" fill="#B57447" />
      <rect x="22" y="6" width="4" height="10" fill="#A5673C" />
      <rect x="28" y="6" width="4" height="10" fill="#B57447" />
      {/* Side handrails */}
      <rect x="2" y="4" width="34" height="2" fill="#493323" />
      <rect x="2" y="16" width="34" height="2" fill="#493323" />
      <rect x="3" y="2" width="3" height="4" fill="#F4C542" />
      <rect x="32" y="2" width="3" height="4" fill="#F4C542" />
    </svg>
  );
}

export function PixelPicnicSpot({ size = 76 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 28 22"
      width={size}
      height={Math.round((size * 22) / 28)}
      shapeRendering="crispEdges"
      className="pixelated"
      aria-hidden="true"
    >
      {/* Checkered red & cream picnic blanket */}
      <rect x="3" y="5" width="22" height="14" fill="#FFF2D5" stroke="#493323" strokeWidth="1" />
      <rect x="5" y="7" width="4" height="4" fill="#E96B9A" />
      <rect x="13" y="7" width="4" height="4" fill="#E96B9A" />
      <rect x="21" y="7" width="3" height="4" fill="#E96B9A" />
      <rect x="9" y="11" width="4" height="4" fill="#E96B9A" />
      <rect x="17" y="11" width="4" height="4" fill="#E96B9A" />
      {/* Woven picnic basket & fruit */}
      <rect x="16" y="6" width="7" height="5" fill="#8B542F" />
      <rect x="17" y="4" width="5" height="2" fill="#493323" />
      <rect x="7" y="13" width="3" height="3" fill="#F47745" />
      <rect x="11" y="14" width="2" height="2" fill="#F4C542" />
    </svg>
  );
}

export function PixelGardenBed({
  size = 94,
  variant = 'rainbow',
}: {
  size?: number;
  variant?: 'rainbow' | 'lavender' | 'sunny';
}) {
  const c1 = variant === 'lavender' ? '#9463C7' : variant === 'sunny' ? '#F4C542' : '#E96B9A';
  const c2 = variant === 'lavender' ? '#FFF2D5' : variant === 'sunny' ? '#F47745' : '#F4C542';
  const c3 = variant === 'lavender' ? '#E96B9A' : variant === 'sunny' ? '#FFF2D5' : '#55B9D5';

  return (
    <svg
      viewBox="0 0 34 18"
      width={size}
      height={Math.round((size * 18) / 34)}
      shapeRendering="crispEdges"
      className="pixelated"
      aria-hidden="true"
    >
      {/* Timber planter border */}
      <rect x="2" y="7" width="30" height="9" fill="#8B542F" />
      <rect x="2" y="7" width="30" height="1" fill="#493323" />
      <rect x="2" y="15" width="30" height="1" fill="#493323" />
      <rect x="4" y="9" width="26" height="4" fill="#5E381D" />
      {/* Dense colourful blooms */}
      <rect x="5" y="4" width="4" height="5" fill="#21833C" />
      <rect x="5" y="2" width="4" height="3" fill={c1} />
      <rect x="11" y="3" width="4" height="6" fill="#36A852" />
      <rect x="11" y="1" width="4" height="3" fill={c2} />
      <rect x="17" y="4" width="4" height="5" fill="#21833C" />
      <rect x="17" y="2" width="4" height="3" fill={c3} />
      <rect x="23" y="3" width="4" height="6" fill="#36A852" />
      <rect x="23" y="1" width="4" height="3" fill={c1} />
    </svg>
  );
}

export function PixelBarrel({ size = 28 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 14 16"
      width={size}
      height={Math.round((size * 16) / 14)}
      shapeRendering="crispEdges"
      className="pixelated"
      aria-hidden="true"
    >
      <rect x="3" y="14" width="8" height="2" fill="#185929" fillOpacity="0.4" />
      <rect x="3" y="2" width="8" height="12" fill="#8B542F" />
      <rect x="2" y="4" width="10" height="8" fill="#A5673C" />
      <rect x="2" y="5" width="10" height="1" fill="#493323" />
      <rect x="2" y="10" width="10" height="1" fill="#493323" />
      <rect x="4" y="2" width="6" height="1" fill="#63391D" />
    </svg>
  );
}

export function PixelFlowerPot({ size = 26, flower = '#E96B9A' }: { size?: number; flower?: string }) {
  return (
    <svg
      viewBox="0 0 12 16"
      width={size}
      height={Math.round((size * 16) / 12)}
      shapeRendering="crispEdges"
      className="pixelated"
      aria-hidden="true"
    >
      <rect x="3" y="10" width="6" height="5" fill="#F47745" />
      <rect x="2" y="9" width="8" height="2" fill="#C8562A" />
      <rect x="5" y="5" width="2" height="5" fill="#21833C" />
      <rect x="4" y="2" width="4" height="3" fill={flower} />
      <rect x="5" y="3" width="2" height="1" fill="#F4C542" />
    </svg>
  );
}

export function PixelWoodenLog({ size = 46 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 22 12"
      width={size}
      height={Math.round((size * 12) / 22)}
      shapeRendering="crispEdges"
      className="pixelated"
      aria-hidden="true"
    >
      <rect x="2" y="5" width="18" height="5" fill="#8B542F" />
      <rect x="3" y="4" width="16" height="2" fill="#B57447" />
      <rect x="17" y="5" width="3" height="5" fill="#FFF2D5" />
      <rect x="7" y="3" width="4" height="2" fill="#36A852" />
      <rect x="12" y="2" width="3" height="2" fill="#F47745" />
    </svg>
  );
}

export function PixelRockCluster({ size = 38 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 18 12"
      width={size}
      height={Math.round((size * 12) / 18)}
      shapeRendering="crispEdges"
      className="pixelated"
      aria-hidden="true"
    >
      <rect x="2" y="5" width="8" height="5" fill="#B5AC9D" />
      <rect x="3" y="4" width="5" height="2" fill="#E2DACB" />
      <rect x="9" y="6" width="6" height="4" fill="#9A9182" />
      <rect x="10" y="5" width="4" height="2" fill="#C9C0B1" />
      <rect x="2" y="10" width="13" height="1" fill="#493323" />
    </svg>
  );
}

export function PixelBirdhouse({ size = 30 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 14 22"
      width={size}
      height={Math.round((size * 22) / 14)}
      shapeRendering="crispEdges"
      className="pixelated"
      aria-hidden="true"
    >
      <rect x="6" y="10" width="2" height="11" fill="#6D3F20" />
      <rect x="3" y="4" width="8" height="7" fill="#FFF2D5" />
      <rect x="2" y="2" width="10" height="3" fill="#F47745" />
      <rect x="6" y="6" width="2" height="2" fill="#493323" />
      <rect x="5" y="9" width="4" height="1" fill="#8B542F" />
    </svg>
  );
}

export function PixelNoticeboard({ size = 48 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 22 20"
      width={size}
      height={Math.round((size * 20) / 22)}
      shapeRendering="crispEdges"
      className="pixelated"
      aria-hidden="true"
    >
      <rect x="4" y="12" width="2" height="7" fill="#493323" />
      <rect x="16" y="12" width="2" height="7" fill="#493323" />
      <rect x="2" y="3" width="18" height="11" fill="#8B542F" />
      <rect x="3" y="4" width="16" height="9" fill="#B57447" />
      {/* Pinned notes & chart */}
      <rect x="5" y="5" width="5" height="6" fill="#FFF2D5" />
      <rect x="12" y="5" width="5" height="4" fill="#F4C542" />
      <rect x="12" y="10" width="4" height="2" fill="#55B9D5" />
    </svg>
  );
}

export function PixelComputerBench({ size = 50 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 24 18"
      width={size}
      height={Math.round((size * 18) / 24)}
      shapeRendering="crispEdges"
      className="pixelated"
      aria-hidden="true"
    >
      {/* Desk */}
      <rect x="3" y="10" width="18" height="3" fill="#8B542F" />
      <rect x="4" y="13" width="2" height="4" fill="#493323" />
      <rect x="18" y="13" width="2" height="4" fill="#493323" />
      {/* Monitor showing chart */}
      <rect x="6" y="3" width="12" height="7" fill="#493323" />
      <rect x="7" y="4" width="10" height="5" fill="#55B9D5" />
      <rect x="8" y="6" width="2" height="3" fill="#F4C542" />
      <rect x="11" y="5" width="2" height="4" fill="#FFF2D5" />
      <rect x="14" y="7" width="2" height="2" fill="#E96B9A" />
    </svg>
  );
}

export function PixelBookStack({ size = 40 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 18 16"
      width={size}
      height={Math.round((size * 16) / 18)}
      shapeRendering="crispEdges"
      className="pixelated"
      aria-hidden="true"
    >
      <rect x="3" y="11" width="12" height="3" fill="#9463C7" />
      <rect x="4" y="8" width="10" height="3" fill="#F47745" />
      <rect x="5" y="5" width="9" height="3" fill="#55B9D5" />
      {/* Tiny graduation cap */}
      <rect x="4" y="2" width="10" height="2" fill="#493323" />
      <rect x="12" y="3" width="2" height="4" fill="#F4C542" />
    </svg>
  );
}

export function PixelPostboxCluster({ size = 44 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 20 20"
      width={size}
      height={size}
      shapeRendering="crispEdges"
      className="pixelated"
      aria-hidden="true"
    >
      <rect x="5" y="11" width="2" height="8" fill="#493323" />
      <rect x="3" y="4" width="8" height="7" fill="#F47745" />
      <rect x="4" y="3" width="6" height="2" fill="#E96B9A" />
      <rect x="5" y="6" width="4" height="1" fill="#FFF2D5" />
      {/* Stack of envelopes */}
      <rect x="12" y="13" width="6" height="4" fill="#FFF2D5" />
      <rect x="12" y="13" width="6" height="1" fill="#F4C542" />
    </svg>
  );
}

/**
 * Companion Project Pavilion building in Project Village so Zone 4 showcases TWO distinctive structures.
 */
export function PixelProjectPavilion({ onClick }: { onClick: () => void }) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.97 }}
      className="group relative flex -translate-x-1/2 -translate-y-1/2 flex-col items-center focus:outline-none cursor-pointer"
      aria-label="Open Project Village: StreamIndia & Gatherly"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-8 z-30 whitespace-nowrap border-2 border-[#493323] bg-[#FFF2D5] px-2 py-0.5 text-[10px] font-bold text-[#493323] opacity-0 shadow-[2px_2px_0_#493323] transition-opacity group-hover:opacity-100"
      >
        StreamIndia &amp; Gatherly Lab
      </span>
      <svg
        viewBox="0 0 42 38"
        className="h-24 w-28 sm:h-28 sm:w-32 pixelated drop-shadow-[0_4px_0_rgba(24,89,41,0.4)]"
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        <rect x="4" y="34" width="34" height="3" fill="#185929" fillOpacity="0.35" />
        <rect x="10" y="6" width="22" height="4" fill="#55B9D5" />
        <rect x="6" y="10" width="30" height="5" fill="#348FA9" />
        <rect x="8" y="15" width="26" height="19" fill="#FFF2D5" />
        <rect x="8" y="15" width="2" height="19" fill="#493323" />
        <rect x="32" y="15" width="2" height="19" fill="#493323" />
        {/* Monitor screen sign */}
        <rect x="13" y="18" width="16" height="8" fill="#493323" />
        <rect x="14" y="19" width="14" height="6" fill="#55B9D5" />
        <rect x="16" y="21" width="3" height="3" fill="#F4C542" />
        <rect x="20" y="20" width="3" height="4" fill="#FFF2D5" />
        <rect x="24" y="22" width="2" height="2" fill="#E96B9A" />
        <rect x="18" y="28" width="6" height="6" fill="#8B542F" />
      </svg>
      <div className="wooden-sign -mt-1.5 px-2 py-0.5">
        <span className="font-pixel-label text-[7px] tracking-wider">TECH PAVILION</span>
      </div>
    </motion.button>
  );
}

/**
 * Lightweight drifting flower petals for subtle atmospheric life.
 */
export function FallingPetals({ spots }: { spots: { x: number; y: number; color: string; delay: string }[] }) {
  return (
    <>
      {spots.map((p, idx) => (
        <div
          key={`petal-${idx}`}
          style={{
            left: `${p.x}%`,
            top: `${p.y}%`,
            animationDelay: p.delay,
          }}
          className="pointer-events-none absolute z-20 animate-petal-drift"
          aria-hidden="true"
        >
          <span
            className="block h-2 w-2 border border-[#493323]/40"
            style={{ backgroundColor: p.color }}
          />
        </div>
      ))}
    </>
  );
}
