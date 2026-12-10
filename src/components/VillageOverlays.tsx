import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { villageLocations, type LocationId, type VillageLocation } from '../data/houses';
import { personalInfo } from '../data/personalInfo';
import { PixelCharacter } from './PixelCharacter';

export function VillageLoadingScreen({
  visible,
  awaitingAudioUnlock = false,
  onEnableAudio,
}: {
  visible: boolean;
  awaitingAudioUnlock?: boolean;
  onEnableAudio?: () => void;
}) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}
          onClick={() => onEnableAudio?.()}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#36A852] p-4 text-center sm:p-6"
        >
          <div className="rpg-panel w-full max-w-md p-4 sm:p-6">
            <div className="mb-3 flex justify-center">
              <PixelCharacter state="wave" scale={3.2} />
            </div>

            <div className="inline-flex items-center gap-1.5 border-2 border-[#493323] bg-[#F4C542] px-2.5 py-1 font-pixel-label text-[8px] text-[#493323]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>LOADING 3D FANTASY VILLAGE</span>
            </div>

            <h2 className="mt-3 font-editorial text-2xl font-bold text-[#493323]">
              {personalInfo.villageTitle}
            </h2>
            <p className="mt-1 text-sm text-[#8B542F]">
              Preparing Dhyana Dave&apos;s sunlit cottages, gardens, and forest friends...
            </p>

            <div className="mt-4 h-3 w-full overflow-hidden border-2 border-[#493323] bg-[#FFFDF7]">
              <motion.div
                initial={{ width: '18%' }}
                animate={{ width: '98%' }}
                transition={{ duration: 0.95, ease: 'easeInOut' }}
                className="h-full bg-[#36A852]"
              />
            </div>

            {awaitingAudioUnlock && onEnableAudio && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onEnableAudio();
                }}
                className="pixel-btn mt-3 w-full bg-[#F4C542] px-3 py-1.5 text-[11px] font-bold text-[#493323] hover:bg-[#F47745] hover:text-[#FFF2D5]"
              >
                <span>🔊 Tap to enable loading &amp; village sound</span>
              </button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface WebGLFallbackViewProps {
  visitedIds: LocationId[];
  onSelectLocation: (loc: VillageLocation) => void;
}

export function WebGLFallbackView({
  visitedIds,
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
            Follow the trail and discover {personalInfo.ownerName}&apos;s journey across all six village destinations.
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
