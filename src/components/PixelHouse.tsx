import { motion } from 'framer-motion';
import type { VillageLocation } from '../data/houses';

interface PixelHouseProps {
  location: VillageLocation;
  isActive: boolean;
  isNearby: boolean;
  isVisited: boolean;
  onSelect: (location: VillageLocation) => void;
}

function BuildingArtwork({ location }: { location: VillageLocation }) {
  const { id, roofColor, roofShade, wallColor, trimColor } = location;

  return (
    <svg
      viewBox="0 0 52 46"
      className="h-28 w-32 sm:h-32 sm:w-36 md:h-36 md:w-40 pixelated drop-shadow-[0_5px_0_rgba(33,131,60,0.45)]"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {/* Ground shadow */}
      <rect x="4" y="42" width="44" height="3" fill="#185929" fillOpacity="0.4" />

      {/* Building-specific rooftop details */}
      {id === 'welcome' && (
        <>
          <rect x="35" y="4" width="6" height="9" fill="#8B542F" />
          <rect x="34" y="3" width="8" height="2" fill="#493323" />
          <rect x="37" y="1" width="2" height="2" fill="#FFF2D5" />
        </>
      )}
      {id === 'skills' && (
        <>
          {/* Conservatory skylight */}
          <rect x="20" y="3" width="12" height="6" fill="#55B9D5" />
          <rect x="19" y="2" width="14" height="1" fill="#493323" />
          <rect x="22" y="4" width="3" height="3" fill="#FFF2D5" fillOpacity="0.7" />
        </>
      )}
      {id === 'experience' && (
        <>
          {/* Workshop golden gear/chart sign */}
          <rect x="22" y="2" width="8" height="6" fill="#F4C542" />
          <rect x="21" y="1" width="10" height="1" fill="#493323" />
          <rect x="24" y="4" width="2" height="3" fill="#493323" />
          <rect x="27" y="3" width="2" height="4" fill="#8B542F" />
        </>
      )}
      {id === 'projects' && (
        <>
          {/* Project Village pennant flags */}
          <rect x="13" y="2" width="2" height="7" fill="#493323" />
          <rect x="15" y="2" width="5" height="3" fill="#E96B9A" />
          <rect x="37" y="2" width="2" height="7" fill="#493323" />
          <rect x="39" y="2" width="5" height="3" fill="#55B9D5" />
        </>
      )}
      {id === 'education' && (
        <>
          {/* Library clock/book gable */}
          <rect x="21" y="2" width="10" height="7" fill="#F4C542" />
          <rect x="22" y="3" width="8" height="5" fill="#FFF2D5" />
          <rect x="25" y="4" width="2" height="3" fill="#493323" />
        </>
      )}
      {id === 'connect' && (
        <>
          {/* Station lamp & bell */}
          <rect x="23" y="2" width="6" height="6" fill="#F4C542" />
          <rect x="24" y="3" width="4" height="4" fill="#FFF2D5" />
        </>
      )}

      {/* Pitched 16-bit Roof */}
      <rect x="13" y="8" width="26" height="3" fill={roofColor} />
      <rect x="10" y="11" width="32" height="3" fill={roofColor} />
      <rect x="6" y="14" width="40" height="4" fill={roofColor} />
      <rect x="4" y="18" width="44" height="4" fill={roofShade} />
      {/* Sunlit shingle highlights */}
      <rect x="15" y="9" width="5" height="1" fill="#FFFFFF" fillOpacity="0.35" />
      <rect x="12" y="12" width="6" height="1" fill="#FFFFFF" fillOpacity="0.3" />
      <rect x="27" y="15" width="7" height="1" fill="#FFFFFF" fillOpacity="0.25" />

      {/* Crisp Dark Roof Outline */}
      <rect x="13" y="7" width="26" height="1" fill="#493323" />
      <rect x="10" y="10" width="3" height="1" fill="#493323" />
      <rect x="39" y="10" width="3" height="1" fill="#493323" />
      <rect x="6" y="13" width="4" height="1" fill="#493323" />
      <rect x="42" y="13" width="4" height="1" fill="#493323" />
      <rect x="4" y="17" width="2" height="5" fill="#493323" />
      <rect x="46" y="17" width="2" height="5" fill="#493323" />
      <rect x="4" y="22" width="44" height="1" fill="#493323" />

      {/* Walls */}
      <rect x="7" y="23" width="38" height="17" fill={wallColor} />
      <rect x="7" y="23" width="2" height="17" fill="#493323" />
      <rect x="43" y="23" width="2" height="17" fill="#493323" />
      <rect x="9" y="23" width="2" height="17" fill={trimColor} fillOpacity="0.35" />
      <rect x="41" y="23" width="2" height="17" fill={trimColor} fillOpacity="0.35" />

      {/* Base stone foundation */}
      <rect x="7" y="38" width="38" height="3" fill="#8B542F" />
      <rect x="7" y="41" width="38" height="1" fill="#493323" />

      {/* Wooden Arched Door */}
      <rect x="22" y="28" width="8" height="13" fill="#493323" />
      <rect x="23" y="29" width="6" height="11" fill="#8B542F" />
      <rect x="27" y="34" width="1" height="2" fill="#F4C542" />
      <rect x="22" y="41" width="8" height="2" fill="#F4C542" />

      {/* Bright Glowing Windows */}
      <rect x="11" y="27" width="7" height="7" fill="#493323" />
      <rect x="12" y="28" width="5" height="5" fill="#F4C542" />
      <rect x="14" y="28" width="1" height="5" fill="#8B542F" />
      <rect x="12" y="30" width="5" height="1" fill="#8B542F" />

      <rect x="34" y="27" width="7" height="7" fill="#493323" />
      <rect x="35" y="28" width="5" height="5" fill="#F4C542" />
      <rect x="37" y="28" width="1" height="5" fill="#8B542F" />
      <rect x="35" y="30" width="5" height="1" fill="#8B542F" />

      {/* Vibrant Flower Boxes */}
      <rect x="11" y="34" width="7" height="2" fill="#8B542F" />
      <rect x="12" y="33" width="2" height="1" fill="#E96B9A" />
      <rect x="15" y="33" width="2" height="1" fill="#55B9D5" />

      <rect x="34" y="34" width="7" height="2" fill="#8B542F" />
      <rect x="35" y="33" width="2" height="1" fill="#F47745" />
      <rect x="38" y="33" width="2" height="1" fill="#9463C7" />

      {/* Mailbox outside Connect Station */}
      {id === 'connect' && (
        <>
          <rect x="46" y="35" width="2" height="6" fill="#493323" />
          <rect x="45" y="32" width="5" height="3" fill="#F47745" />
          <rect x="48" y="30" width="1" height="2" fill="#F4C542" />
        </>
      )}
    </svg>
  );
}

export function PixelHouse({
  location,
  isActive,
  isNearby,
  isVisited,
  onSelect,
}: PixelHouseProps) {
  return (
    <motion.button
      type="button"
      onClick={() => onSelect(location)}
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.97 }}
      className="group relative flex -translate-x-1/2 -translate-y-1/2 flex-col items-center focus:outline-none focus-visible:ring-4 focus-visible:ring-[#F4C542] cursor-pointer"
      aria-label={`Open ${location.title}: ${location.shortSubtitle}`}
    >
      {/* Hover Cottage Name Tooltip */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-9 z-30 whitespace-nowrap border-2 border-[#493323] bg-[#FFF2D5] px-2.5 py-1 text-[11px] font-bold text-[#493323] opacity-0 shadow-[3px_3px_0_#493323] transition-opacity duration-150 group-hover:opacity-100"
      >
        {location.title} · {location.shortSubtitle}
      </span>

      {/* Active or nearby beacon */}
      {(isActive || isNearby) && (
        <div
          aria-hidden="true"
          className="building-beacon pointer-events-none absolute -inset-2.5 border-3 border-dashed border-[#FFF2D5] bg-[#F4C542]/20"
        />
      )}

      {/* Bouncing RPG interaction prompt when Dhyana reaches this building */}
      {isNearby && !isActive && (
        <span className="animate-prompt-bounce mb-1 whitespace-nowrap border-2 border-[#493323] bg-[#F4C542] px-2.5 py-1 font-pixel-label text-[8px] text-[#493323] shadow-[3px_3px_0_#493323]">
          OPEN {location.title.toUpperCase()} ↓
        </span>
      )}

      {/* Visited Star Badge */}
      {isVisited && (
        <span
          title="Explored!"
          className="absolute -top-2 -right-1 z-10 flex h-6 w-6 items-center justify-center border-2 border-[#493323] bg-[#F4C542] font-pixel-label text-[10px] text-[#493323] shadow-[2px_2px_0_#493323]"
        >
          ★
        </span>
      )}

      <BuildingArtwork location={location} />

      {/* Warm Wood RPG Signboard */}
      <div className="wooden-sign -mt-1.5 flex items-center gap-1.5 px-2.5 py-1 transition-colors group-hover:bg-[#714122]">
        <span className="font-pixel-label text-[7px] text-[#F4C542]">
          0{location.order}
        </span>
        <span className="font-pixel-label text-[8px] sm:text-[9px] tracking-wider whitespace-nowrap">
          {location.signboard}
        </span>
      </div>
    </motion.button>
  );
}
