import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { villageLocations, type LocationId, type VillageLocation } from '../data/houses';
import { personalInfo } from '../data/personalInfo';
import { PixelCharacter } from './PixelCharacter';

export function VillageLoadingScreen({
  visible,
  villageTitle = personalInfo.villageTitle,
  ownerName = personalInfo.ownerName,
}: {
  visible: boolean;
  villageTitle?: string;
  ownerName?: string;
}) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45 }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-gradient-to-b from-[#173623] via-[#204930] to-[#142B1D] p-4 text-center sm:p-6"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#F5D38A]/45 bg-[#20150D]/75 p-5 text-[#FFF7E8] shadow-2xl backdrop-blur-md sm:p-6">
            <div className="mb-3 flex justify-center">
              <PixelCharacter state="wave" scale={3.0} />
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#F5D38A]/45 bg-[#F4C542]/20 px-3 py-1 text-[11px] font-semibold tracking-wider text-[#F9D98C]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>ENTERING THE FANTASY VILLAGE</span>
            </div>

            <h2 className="mt-3 font-editorial text-2xl font-bold text-[#FFF7E8]">
              {villageTitle}
            </h2>
            <p className="mt-1 text-sm text-[#EFE2CC]/85">
              Preparing {ownerName}&apos;s sunlit cottages, wooden trolley, and forest glade...
            </p>

            <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#FFF7E8]/15">
              <motion.div
                initial={{ width: '18%' }}
                animate={{ width: '98%' }}
                transition={{ duration: 0.95, ease: 'easeInOut' }}
                className="h-full rounded-full bg-gradient-to-r from-[#E69D45] to-[#F9D98C]"
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface WebGLFallbackViewProps {
  visitedIds: LocationId[];
  ownerName?: string;
  onSelectLocation: (loc: VillageLocation) => void;
}

export function WebGLFallbackView({
  visitedIds,
  ownerName = personalInfo.ownerName,
  onSelectLocation,
}: WebGLFallbackViewProps) {
  return (
    <div className="min-h-screen bg-[#36A852] px-4 py-16 text-[#493323]">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="rpg-panel p-6 text-center">
          <div className="mb-3 flex justify-center">
            <PixelCharacter state="wave" scale={3} />
          </div>
          <p className="font-pixel-label text-[8px] text-[#F47745]">
            INTERACTIVE FALLBACK MODE (WEBGL UNAVAILABLE)
          </p>
          <h1 className="mt-2 font-editorial text-3xl font-bold text-[#493323]">
            WELCOME TO MY PORTFOLIO VILLAGE!
          </h1>
          <p className="mt-1 text-sm text-[#8B542F]">
            Follow the trail and discover {ownerName}&apos;s journey across all six village destinations.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {villageLocations.map((loc) => {
            const explored = visitedIds.includes(loc.id);
            return (
              <button
                key={loc.id}
                type="button"
                onClick={() => onSelectLocation(loc)}
                className="rpg-panel flex flex-col justify-between p-4 text-left transition-transform hover:-translate-y-1 cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="border-2 border-[#493323] px-2 py-0.5 font-pixel-label text-[7px] text-[#493323]"
                      style={{ backgroundColor: loc.roofColor }}
                    >
                      0{loc.order}
                    </span>
                    {explored && (
                      <span className="font-pixel-label text-[7px] text-[#21833C]">
                        ★ VISITED
                      </span>
                    )}
                  </div>
                  <h2 className="mt-2 font-editorial text-xl font-bold text-[#493323]">
                    {loc.title}
                  </h2>
                  <p className="mt-1 text-xs text-[#8B542F]">{loc.shortSubtitle}</p>
                </div>

                <span className="mt-4 inline-block font-pixel-label text-[8px] text-[#21833C]">
                  OPEN COTTAGE →
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
