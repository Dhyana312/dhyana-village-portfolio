import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

interface InteractiveCreatureProps {
  onInteract?: () => void;
}

/**
 * Interactive Butterfly: glides smoothly between nearby flower points,
 * occasionally pauses, and flutters away when hovered or clicked.
 */
export function InteractiveButterfly({
  color = '#F4C542',
  onInteract,
}: {
  color?: string;
  onInteract?: () => void;
}) {
  const prefersReducedMotion = useReducedMotion();
  const [fleeOffset, setFleeOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [sparkleKey, setSparkleKey] = useState(0);

  const handleFlutter = () => {
    const angle = (sparkleKey * 2.1 + 0.7) % (Math.PI * 2);
    setFleeOffset({
      x: Math.round(Math.cos(angle) * 44),
      y: Math.round(Math.sin(angle) * 28 - 10),
    });
    setSparkleKey((k) => k + 1);
    onInteract?.();
  };

  return (
    <motion.button
      type="button"
      onClick={handleFlutter}
      onMouseEnter={handleFlutter}
      animate={
        prefersReducedMotion
          ? undefined
          : {
              x: [fleeOffset.x, fleeOffset.x + 18, fleeOffset.x + 26, fleeOffset.x + 8, fleeOffset.x],
              y: [fleeOffset.y, fleeOffset.y - 12, fleeOffset.y - 4, fleeOffset.y + 8, fleeOffset.y],
            }
      }
      transition={{
        duration: 6.8,
        repeat: Infinity,
        ease: 'easeInOut',
      }}
      aria-label="Interactive butterfly"
      className="relative p-1 focus:outline-none cursor-pointer"
    >
      {sparkleKey > 0 && (
        <motion.span
          key={sparkleKey}
          initial={{ opacity: 1, scale: 0.7, y: 0 }}
          animate={{ opacity: 0, scale: 1.3, y: -14 }}
          transition={{ duration: 0.5 }}
          className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 font-pixel-label text-[8px] text-[#FFF2D5]"
        >
          ✦
        </motion.span>
      )}
      <svg
        viewBox="0 0 10 8"
        width={22}
        height={18}
        shapeRendering="crispEdges"
        className="pixelated drop-shadow-[0_2px_0_rgba(73,51,35,0.35)]"
        aria-hidden="true"
      >
        <rect x="1" y="1" width="3" height="3" fill={color} />
        <rect x="6" y="1" width="3" height="3" fill={color} />
        <rect x="2" y="4" width="2" height="2" fill={color} />
        <rect x="6" y="4" width="2" height="2" fill={color} />
        <rect x="4" y="2" width="2" height="4" fill="#493323" />
      </svg>
    </motion.button>
  );
}

/**
 * Buzzing Pixel Bee orbiting near flower patches.
 */
export function PixelBee() {
  return (
    <div className="pointer-events-none animate-bee-orbit" aria-hidden="true">
      <svg
        viewBox="0 0 10 8"
        width={18}
        height={14}
        shapeRendering="crispEdges"
        className="pixelated"
      >
        {/* Translucent wings */}
        <rect x="3" y="1" width="2" height="2" fill="#FFF2D5" />
        <rect x="5" y="1" width="2" height="2" fill="#55B9D5" />
        {/* Striped body */}
        <rect x="2" y="3" width="6" height="3" fill="#F4C542" />
        <rect x="4" y="3" width="1" height="3" fill="#493323" />
        <rect x="6" y="3" width="1" height="3" fill="#493323" />
        <rect x="1" y="4" width="1" height="1" fill="#493323" />
      </svg>
    </div>
  );
}

/**
 * Playful Pixel Rabbit: hops gently in the grass and reacts with a bounce & heart on click.
 */
export function InteractiveRabbit({
  fur = 'cream',
  onInteract,
}: InteractiveCreatureProps & { fur?: 'cream' | 'caramel' }) {
  const [reactKey, setReactKey] = useState(0);
  const body = fur === 'cream' ? '#FFF2D5' : '#E3A86E';
  const shade = fur === 'cream' ? '#E4D1AD' : '#C28246';

  return (
    <motion.button
      type="button"
      onClick={() => {
        setReactKey((k) => k + 1);
        onInteract?.();
      }}
      whileHover={{ scale: 1.1 }}
      whileTap={{ y: -8 }}
      aria-label="Pet the garden rabbit"
      className="animate-rabbit-idle relative p-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4C542] cursor-pointer"
    >
      {reactKey > 0 && (
        <motion.span
          key={reactKey}
          initial={{ opacity: 1, y: 0 }}
          animate={{ opacity: 0, y: -22 }}
          transition={{ duration: 0.9 }}
          className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap border-2 border-[#493323] bg-[#FFF2D5] px-1.5 py-0.5 font-pixel-label text-[7px] text-[#E96B9A] shadow-[2px_2px_0_#493323]"
        >
          HOP! ♥
        </motion.span>
      )}
      <svg
        viewBox="0 0 14 16"
        width={30}
        height={34}
        shapeRendering="crispEdges"
        className="pixelated drop-shadow-[0_2px_0_rgba(33,131,60,0.45)]"
        aria-hidden="true"
      >
        <rect x="3" y="14" width="8" height="2" fill="#185929" fillOpacity="0.35" />
        {/* Long bunny ears */}
        <rect x="4" y="1" width="2" height="4" fill={body} />
        <rect x="8" y="1" width="2" height="4" fill={body} />
        <rect x="5" y="2" width="1" height="2" fill="#E96B9A" />
        <rect x="8" y="2" width="1" height="2" fill="#E96B9A" />
        {/* Head & body */}
        <rect x="3" y="5" width="8" height="5" fill={body} />
        <rect x="2" y="9" width="9" height="5" fill={shade} />
        <rect x="3" y="9" width="7" height="4" fill={body} />
        {/* Cotton tail */}
        <rect x="11" y="11" width="2" height="2" fill="#FFFFFF" />
        {/* Eye & pink nose */}
        <rect x="4" y="7" width="1" height="1" fill="#493323" />
        <rect x="3" y="8" width="1" height="1" fill="#E96B9A" />
      </svg>
    </motion.button>
  );
}

/**
 * Cozy Cottage Cat: sits near cottages, blinks/wags tail, and purrs when clicked.
 */
export function InteractiveCat({
  coat = 'ginger',
  onInteract,
}: InteractiveCreatureProps & { coat?: 'ginger' | 'tuxedo' }) {
  const prefersReducedMotion = useReducedMotion();
  const [blink, setBlink] = useState(false);
  const [purrKey, setPurrKey] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion) return;
    const id = window.setInterval(() => {
      setBlink((b) => !b);
    }, 1800);
    return () => window.clearInterval(id);
  }, [prefersReducedMotion]);

  const primary = coat === 'ginger' ? '#F47745' : '#493323';
  const belly = '#FFF2D5';

  return (
    <motion.button
      type="button"
      onClick={() => {
        setPurrKey((k) => k + 1);
        onInteract?.();
      }}
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.94 }}
      aria-label="Pet the village cat"
      className="relative p-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4C542] cursor-pointer"
    >
      {purrKey > 0 && (
        <motion.span
          key={purrKey}
          initial={{ opacity: 1, y: 0 }}
          animate={{ opacity: 0, y: -22 }}
          transition={{ duration: 0.95 }}
          className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap border-2 border-[#493323] bg-[#FFF2D5] px-1.5 py-0.5 font-pixel-label text-[7px] text-[#493323] shadow-[2px_2px_0_#493323]"
        >
          PURR~ ♪
        </motion.span>
      )}
      <svg
        viewBox="0 0 16 16"
        width={34}
        height={34}
        shapeRendering="crispEdges"
        className="pixelated drop-shadow-[0_2px_0_rgba(33,131,60,0.45)]"
        aria-hidden="true"
      >
        <rect x="3" y="14" width="9" height="2" fill="#185929" fillOpacity="0.35" />
        {/* Ears */}
        <rect x="3" y="2" width="2" height="2" fill={primary} />
        <rect x="8" y="2" width="2" height="2" fill={primary} />
        <rect x="4" y="3" width="1" height="1" fill="#E96B9A" />
        <rect x="8" y="3" width="1" height="1" fill="#E96B9A" />
        {/* Head */}
        <rect x="3" y="4" width="7" height="5" fill={primary} />
        {/* Eyes (blink!) */}
        {blink ? (
          <>
            <rect x="4" y="6" width="2" height="1" fill="#FFF2D5" />
            <rect x="7" y="6" width="2" height="1" fill="#FFF2D5" />
          </>
        ) : (
          <>
            <rect x="4" y="5" width="1" height="2" fill="#F4C542" />
            <rect x="8" y="5" width="1" height="2" fill="#F4C542" />
          </>
        )}
        {/* Nose */}
        <rect x="6" y="7" width="1" height="1" fill="#E96B9A" />
        {/* Seated body + chest */}
        <rect x="4" y="9" width="6" height="5" fill={primary} />
        <rect x="5" y="10" width="3" height="4" fill={belly} />
        {/* Wagging tail */}
        <rect
          x={blink ? '10' : '11'}
          y={blink ? '11' : '10'}
          width="3"
          height="2"
          fill={primary}
        />
        <rect
          x={blink ? '12' : '13'}
          y={blink ? '9' : '8'}
          width="2"
          height="2"
          fill={belly}
        />
      </svg>
    </motion.button>
  );
}

/**
 * Songbird: either gliding across the village or perched on a tree/fence, chirps when clicked.
 */
export function InteractiveBird({
  mode = 'perched',
  color = '#55B9D5',
  onInteract,
}: InteractiveCreatureProps & { mode?: 'perched' | 'flying'; color?: string }) {
  const [chirpKey, setChirpKey] = useState(0);

  return (
    <motion.button
      type="button"
      onClick={() => {
        setChirpKey((k) => k + 1);
        onInteract?.();
      }}
      whileHover={{ scale: 1.15 }}
      aria-label="Chirp with village bird"
      className={`relative p-1 focus:outline-none cursor-pointer ${
        mode === 'flying' ? 'animate-bird-glide' : ''
      }`}
    >
      {chirpKey > 0 && (
        <motion.span
          key={chirpKey}
          initial={{ opacity: 1, y: 0 }}
          animate={{ opacity: 0, y: -18 }}
          transition={{ duration: 0.85 }}
          className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap border-2 border-[#493323] bg-[#FFF2D5] px-1.5 py-0.5 font-pixel-label text-[7px] text-[#348FA9] shadow-[2px_2px_0_#493323]"
        >
          TWEET! ♪
        </motion.span>
      )}
      <svg
        viewBox="0 0 12 10"
        width={24}
        height={20}
        shapeRendering="crispEdges"
        className="pixelated"
        aria-hidden="true"
      >
        {mode === 'flying' ? (
          <>
            <rect x="2" y="2" width="4" height="2" fill={color} />
            <rect x="6" y="1" width="4" height="2" fill={color} />
            <rect x="3" y="4" width="6" height="3" fill={color} />
            <rect x="9" y="5" width="2" height="1" fill="#F4C542" />
            <rect x="7" y="4" width="1" height="1" fill="#493323" />
          </>
        ) : (
          <>
            <rect x="3" y="3" width="5" height="4" fill={color} />
            <rect x="5" y="1" width="4" height="3" fill={color} />
            <rect x="9" y="2" width="2" height="1" fill="#F4C542" />
            <rect x="7" y="2" width="1" height="1" fill="#493323" />
            <rect x="1" y="5" width="2" height="2" fill="#21833C" />
            <rect x="4" y="7" width="1" height="2" fill="#493323" />
            <rect x="6" y="7" width="1" height="2" fill="#493323" />
          </>
        )}
      </svg>
    </motion.button>
  );
}
