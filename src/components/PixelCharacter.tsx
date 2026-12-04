import { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import spriteSheetUrl from '../assets/characters/dhyana-spritesheet.svg';
import portraitUrl from '../assets/characters/dhyana-portrait.svg';

export type CharacterState =
  | 'idle'
  | 'walk-down'
  | 'walk-up'
  | 'walk-left'
  | 'walk-right'
  | 'wave'
  | 'read'
  | 'celebrate'
  | 'look';

const TOTAL_FRAMES = 18;

const STATE_FRAME_PAIR: Record<CharacterState, [number, number]> = {
  idle: [0, 1],
  'walk-down': [2, 3],
  'walk-up': [4, 5],
  'walk-left': [6, 7],
  'walk-right': [8, 9],
  wave: [10, 11],
  read: [12, 13],
  celebrate: [14, 15],
  look: [16, 17],
};

const STATE_SPEED_MS: Record<CharacterState, number> = {
  idle: 580,
  'walk-down': 150,
  'walk-up': 150,
  'walk-left': 150,
  'walk-right': 150,
  wave: 260,
  read: 620,
  celebrate: 210,
  look: 680,
};

interface PixelCharacterProps {
  state?: CharacterState;
  scale?: number;
  showShadow?: boolean;
  label?: string;
  className?: string;
}

export function PixelCharacter({
  state = 'idle',
  scale = 4.5,
  showShadow = true,
  label,
  className = '',
}: PixelCharacterProps) {
  const prefersReducedMotion = useReducedMotion();
  const [toggle, setToggle] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion) return;
    const interval = window.setInterval(() => {
      setToggle((prev) => (prev === 0 ? 1 : 0));
    }, STATE_SPEED_MS[state]);

    return () => window.clearInterval(interval);
  }, [state, prefersReducedMotion]);

  const effectiveToggle = prefersReducedMotion ? 0 : toggle;
  const frameIndex = STATE_FRAME_PAIR[state][effectiveToggle];
  const width = Math.round(24 * scale);
  const height = Math.round(28 * scale);

  return (
    <div
      className={`relative inline-flex flex-col items-center select-none ${className}`}
      style={{ width }}
    >
      {label && (
        <span className="mb-1 whitespace-nowrap border-2 border-[#493323] bg-[#F4C542] px-2 py-0.5 font-pixel-label text-[8px] leading-none text-[#493323] shadow-[2px_2px_0_#493323]">
          {label}
        </span>
      )}

      <div
        className="relative overflow-hidden pixelated drop-shadow-[0_4px_0_rgba(24,89,41,0.5)]"
        style={{ width, height }}
        role="img"
        aria-label={`Dhyana the Explorer (${state})`}
      >
        <img
          src={spriteSheetUrl}
          alt="Dhyana the Explorer pixel sprite"
          draggable={false}
          className="block h-full max-w-none pixelated"
          style={{
            width: `${TOTAL_FRAMES * 100}%`,
            transform: `translateX(-${(frameIndex / TOTAL_FRAMES) * 100}%)`,
          }}
        />
      </div>

      {showShadow && (
        <div
          className="-mt-1.5 rounded-full bg-[#185929]/50"
          style={{
            width: Math.round(width * 0.65),
            height: Math.max(7, Math.round(scale * 2.5)),
          }}
        />
      )}
    </div>
  );
}

interface DhyanaPortraitProps {
  size?: number;
  className?: string;
}

export function DhyanaPortrait({ size = 72, className = '' }: DhyanaPortraitProps) {
  return (
    <div
      className={`flex items-center justify-center border-3 border-[#493323] bg-[#55B9D5]/35 shadow-[inset_0_0_0_2px_#FFF2D5,3px_3px_0_#493323] ${className}`}
      style={{ width: size, height: size }}
    >
      <img
        src={portraitUrl}
        alt="Dhyana Dave pixel portrait"
        draggable={false}
        className="h-[88%] w-[88%] object-contain pixelated"
      />
    </div>
  );
}
