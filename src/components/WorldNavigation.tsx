import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Compass, Map, Navigation, X } from 'lucide-react';
import { villageLocations, type LocationId, type VillageLocation } from '../data/houses';

interface WorldNavigationProps {
  visitedIds: LocationId[];
  currentLocationId: LocationId | null;
  onTravelToLocation: (location: VillageLocation) => void;
  onReturnToEntrance: () => void;
}

export function WorldNavigation({
  visitedIds,
  currentLocationId,
  onTravelToLocation,
  onReturnToEntrance,
}: WorldNavigationProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="pixel-btn fixed right-4 bottom-4 z-30 bg-[#F4C542] px-4 py-2.5 text-[#493323] hover:bg-[#F47745] hover:text-[#FFF2D5] sm:right-6 sm:bottom-6"
        aria-label="Open World Map"
      >
        <Map className="h-4 w-4" />
        <span className="font-pixel-label text-[9px] sm:text-[10px]">WORLD MAP</span>
      </button>

      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#213B1E]/60 p-4 backdrop-blur-[2px]">
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ duration: 0.18 }}
              role="dialog"
              aria-modal="true"
              aria-label="Village World Map"
              className="rpg-panel max-h-[90vh] w-full max-w-2xl overflow-y-auto p-5"
            >
              <div className="mb-4 flex items-center justify-between border-b-3 border-[#493323]/20 pb-3">
                <div className="flex items-center gap-2.5">
                  <Compass className="h-5 w-5 text-[#36A852]" />
                  <div>
                    <h2 className="font-editorial text-xl font-bold text-[#493323]">
                      Village Trail World Map
                    </h2>
                    <p className="text-xs text-[#8B542F]">
                      Select any destination to walk along the trail and view its resume chapter.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="flex h-8 w-8 items-center justify-center border-2 border-[#493323] bg-[#F47745] text-[#FFF2D5] cursor-pointer"
                  aria-label="Close World Map"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-2 border-[#493323] bg-[#36A852]/20 px-3 py-2 text-xs font-bold text-[#493323]">
                <span>
                  Explored: {visitedIds.length} / {villageLocations.length} Locations
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onReturnToEntrance();
                  }}
                  className="underline hover:text-[#21833C] cursor-pointer"
                >
                  Return to Village Entrance ↑
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {villageLocations.map((loc) => {
                  const isExplored = visitedIds.includes(loc.id);
                  const isHere = currentLocationId === loc.id;

                  return (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        onTravelToLocation(loc);
                      }}
                      className={`flex flex-col justify-between border-3 border-[#493323] p-3.5 text-left transition-transform hover:-translate-y-0.5 cursor-pointer shadow-[3px_3px_0_#493323] ${
                        isHere ? 'bg-[#F4C542]/50' : 'bg-[#FFFDF7] hover:bg-[#FFF2D5]'
                      }`}
                    >
                      <div className="flex w-full items-start justify-between gap-2">
                        <div>
                          <span className="font-pixel-label text-[7px] text-[#8B542F]">
                            0{loc.order} · {loc.signboard}
                          </span>
                          <h3 className="mt-1 font-editorial text-lg font-bold text-[#493323]">
                            {loc.title}
                          </h3>
                          <p className="mt-0.5 text-xs text-[#493323]/80">
                            {loc.shortSubtitle}
                          </p>
                        </div>

                        <span
                          className={`shrink-0 border-2 border-[#493323] px-1.5 py-0.5 font-pixel-label text-[7px] ${
                            isExplored
                              ? 'bg-[#36A852] text-[#FFF2D5]'
                              : 'bg-[#FFF2D5] text-[#8B542F]'
                          }`}
                        >
                          {isExplored ? '★ EXPLORED' : 'UNEXPLORED'}
                        </span>
                      </div>

                      <div className="mt-3 flex items-center gap-1.5 font-pixel-label text-[7px] text-[#21833C]">
                        <Navigation className="h-3 w-3" />
                        <span>{isHere ? 'CURRENTLY HERE · OPEN' : 'WALK TO LOCATION →'}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
