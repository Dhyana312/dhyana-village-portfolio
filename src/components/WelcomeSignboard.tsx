import { PixelFlower } from './FlowerDecoration';

/**
 * Dedicated left-side wooden pixel-art welcome board anchored in the top-left meadow.
 * Compact & readable so it stays smaller than Dhyana and never overlaps the trail or cottages.
 */
export function WelcomeSignboard() {
  return (
    <aside
      aria-label="Village Welcome Signboard"
      className="relative inline-flex flex-col items-center select-none"
    >
      {/* Decorative climbing pixel vine on top-left corner */}
      <svg
        viewBox="0 0 28 14"
        className="pointer-events-none -mb-2 mr-auto ml-1 h-4 w-8 pixelated"
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        <rect x="2" y="6" width="6" height="4" fill="#21833C" />
        <rect x="6" y="3" width="6" height="4" fill="#36A852" />
        <rect x="11" y="6" width="8" height="3" fill="#21833C" />
        <rect x="8" y="1" width="3" height="3" fill="#E96B9A" />
        <rect x="9" y="2" width="1" height="1" fill="#F4C542" />
        <rect x="17" y="4" width="3" height="3" fill="#F4C542" />
      </svg>

      {/* Main wooden signboard */}
      <div className="relative max-w-[172px] border-3 border-[#493323] bg-[#8B542F] px-2.5 py-2 text-center shadow-[inset_0_2px_0_#B57447,inset_0_-3px_0_#63391D,4px_4px_0_#493323] sm:max-w-[245px] sm:px-4 sm:py-3">
        {/* Corner pixel nails */}
        <span className="absolute top-1.5 left-1.5 h-1.5 w-1.5 bg-[#F4C542]" />
        <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 bg-[#F4C542]" />
        <span className="absolute bottom-1.5 left-1.5 h-1.5 w-1.5 bg-[#F4C542]" />
        <span className="absolute bottom-1.5 right-1.5 h-1.5 w-1.5 bg-[#F4C542]" />

        <h1 className="font-pixel-label text-[9px] leading-relaxed text-[#FFF2D5] drop-shadow-[1px_1px_0_#493323] sm:text-[10px]">
          WELCOME TO MY PORTFOLIO VILLAGE!
        </h1>
        <p className="mt-1 text-[11px] font-medium leading-snug text-[#F4C542] sm:text-xs">
          Follow the trail and discover my journey.
        </p>
      </div>

      {/* Twin wooden posts anchored into flowerbed */}
      <div className="flex w-3/4 justify-between px-4">
        <div className="h-5 w-2.5 border-x-2 border-b-2 border-[#493323] bg-[#6D3F20]" />
        <div className="h-5 w-2.5 border-x-2 border-b-2 border-[#493323] bg-[#6D3F20]" />
      </div>

      {/* Colourful flowers at the base of the signboard */}
      <div className="-mt-3 flex items-end gap-1.5">
        <PixelFlower color="pink" size={18} />
        <PixelFlower color="yellow" size={20} />
        <PixelFlower color="lavender" size={18} />
        <PixelFlower color="white" size={17} />
      </div>
    </aside>
  );
}
