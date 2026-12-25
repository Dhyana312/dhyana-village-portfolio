import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, ChevronLeft, ChevronRight, Pause, Play, Volume2 } from 'lucide-react';
import { villageLocations, type LocationId, type VillageLocation } from '../data/houses';
import { DESTINATIONS_3D } from '../data/world3d';
import type { NarrationState } from '../utils/voiceNarrator';

interface BottomJourneyNavProps {
  scrollT: number;
  currentLocationId: LocationId | null;
  nearbyId: LocationId | null;
  activeDialogueId: LocationId | null;
  isOnBridge: boolean;
  isPaused: boolean;
  isAutoGuided: boolean;
  narration?: NarrationState;
  onPreviousHouse: () => void;
  onNextHouse: () => void;
  onTogglePause: () => void;
  onSelectLocation: (loc: VillageLocation) => void;
  onExploreCurrentHouse: (loc: VillageLocation) => void;
}

const DESTINATION_DESCRIPTIONS: Record<LocationId, { name: string; subtitle: string }> = {
  welcome: {
    name: 'ABOUT ME',
    subtitle: 'Discover my journey, background and interests.',
  },
  skills: {
    name: 'SKILLS GARDEN',
    subtitle: 'Explore programming, analytics, backend & AI craft.',
  },
  experience: {
    name: 'EXPERIENCE WORKSHOP',
    subtitle: 'Power BI internship & data-driven engineering impact.',
  },
  projects: {
    name: 'PROJECTS VILLAGE',
    subtitle: 'StreamIndia OTT analytics & Gatherly real-time chat.',
  },
  education: {
    name: 'EDUCATION LIBRARY',
    subtitle: 'GSFC University B.Tech CSE, certifications & volunteering.',
  },
  connect: {
    name: 'CONTACT COTTAGE',
    subtitle: 'Reach out directly via message, email, LinkedIn or GitHub.',
  },
};

/**
 * Compact translucent bottom-center countryside journey interface:
 * Displays active cottage name, short description, synchronized progress track,
 * Previous House, Pause/Resume Journey, Next House, and Explore This House controls.
 */
export function BottomJourneyNav({
  scrollT,
  currentLocationId,
  nearbyId,
  activeDialogueId,
  isOnBridge,
  isPaused,
  isAutoGuided,
  narration,
  onPreviousHouse,
  onNextHouse,
  onTogglePause,
  onSelectLocation,
  onExploreCurrentHouse,
}: BottomJourneyNavProps) {
  const isAtEntrance = scrollT < 0.04;
  const activeLocId = nearbyId ?? currentLocationId;
  const activeIndex = activeLocId
    ? villageLocations.findIndex((l) => l.id === activeLocId)
    : -1;
  const nearbyLoc = nearbyId
    ? villageLocations.find((l) => l.id === nearbyId) ?? null
    : null;
  const activeOrFirstLoc = nearbyLoc ?? (activeLocId ? villageLocations[activeIndex] ?? null : null);

  let heading = 'COUNTRYSIDE VILLAGE ROAD';
  let subtitle = 'Cruising toward About Me Cottage...';

  if (isAtEntrance) {
    heading = 'VILLAGE ENTRANCE';
    subtitle = 'Setting off along the sunlit countryside road';
  } else if (isOnBridge) {
    heading = 'WOODEN BROOK BRIDGE';
    subtitle = 'Crossing the gentle stream toward Experience Workshop';
  } else if (activeLocId) {
    heading = DESTINATION_DESCRIPTIONS[activeLocId].name;
    subtitle = DESTINATION_DESCRIPTIONS[activeLocId].subtitle;
  }

  const hasPrevious = !isAtEntrance && activeIndex > 0;
  const hasNext = isAtEntrance || activeIndex < villageLocations.length - 1;
  const progressPct = Math.max(0, Math.min(100, scrollT * 100));
  const atFinalStop = scrollT >= DESTINATIONS_3D.connect.scrollT - 0.015;

  return (
    <div className="pointer-events-none fixed inset-x-2 bottom-2.5 z-30 flex justify-center pb-[env(safe-area-inset-bottom)] sm:bottom-4">
      <div className="pointer-events-auto w-full max-w-[590px] rounded-2xl border border-[#7C5332]/30 bg-[#FFF9ED]/84 px-3.5 py-2.5 text-[#3A2416] shadow-[0_14px_38px_rgba(32,20,10,0.22)] backdrop-blur-md sm:px-5 sm:py-3">
        {/* Top Row: Cottage Title + Short Description + Explore This House */}
        <div className="flex items-start justify-between gap-2.5">
          <div className="min-w-0 flex-1">
            <AnimatePresence mode="wait">
              <motion.div
                key={heading}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2 }}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-editorial text-sm font-bold tracking-[0.06em] text-[#3A2416] sm:text-base">
                    {heading}
                  </span>
                  {activeOrFirstLoc && !isAtEntrance && !isOnBridge && (
                    <span className="rounded-full bg-[#367247]/15 px-2 py-0.5 text-[10px] font-semibold text-[#245934]">
                      Stop 0{activeOrFirstLoc.order}/06
                    </span>
                  )}
                  <span className="hidden rounded-full bg-[#8B542F]/10 px-2 py-0.5 text-[10px] font-medium text-[#7C4E2B] sm:inline-block">
                    {isPaused || !isAutoGuided ? 'Paused · Scroll or Resume' : 'Guided Journey'}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-[11px] text-[#6B462B] sm:text-xs">
                  {subtitle}
                </p>
                {narration?.caption && (
                  <p className="mt-1 flex items-center gap-1.5 rounded-lg bg-[#367247]/10 px-2 py-1 text-[10px] leading-snug text-[#274B2F] sm:text-[11px]">
                    <Volume2
                      className={`h-3 w-3 shrink-0 text-[#2E7043] ${
                        narration.isSpeaking ? 'animate-pulse' : 'opacity-70'
                      }`}
                    />
                    <span className="truncate">
                      <strong className="font-semibold">{narration.speaker}:</strong>{' '}
                      &ldquo;{narration.caption}&rdquo;
                    </span>
                  </p>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          {nearbyLoc && activeDialogueId !== nearbyLoc.id && (
            <button
              type="button"
              onClick={() => onExploreCurrentHouse(nearbyLoc)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#2D6E3E]/30 bg-[#2E7043] px-2.5 py-1.5 text-[11px] font-semibold text-[#FFF9ED] shadow-sm transition-all hover:bg-[#245B35] cursor-pointer sm:px-3.5"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Explore This House</span>
            </button>
          )}
        </div>

        {/* Progress Bar with 6 Clickable House Nodes */}
        <div className="relative mt-2.5 flex items-center py-1.5">
          <div className="h-[3px] w-full rounded-full bg-[#7C5332]/18">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#367247] to-[#C8843B] transition-[width] duration-150"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          {villageLocations.map((loc) => {
            const nodePct = DESTINATIONS_3D[loc.id].scrollT * 100;
            const isSelected = activeLocId === loc.id && !isOnBridge && !isAtEntrance;
            const isPassed = scrollT >= DESTINATIONS_3D[loc.id].scrollT - 0.02;

            return (
              <button
                key={loc.id}
                type="button"
                onClick={() => onSelectLocation(loc)}
                title={`${loc.order}. ${DESTINATION_DESCRIPTIONS[loc.id].name}`}
                aria-label={`Travel to ${loc.title}`}
                style={{ left: `${nodePct}%` }}
                className="group absolute top-1/2 -translate-x-1/2 -translate-y-1/2 p-1.5 cursor-pointer"
              >
                <span
                  className={`block rounded-full transition-all duration-200 ${
                    isSelected
                      ? 'h-3.5 w-3.5 bg-[#2E7043] ring-4 ring-[#2E7043]/25'
                      : isPassed
                        ? 'h-2.5 w-2.5 bg-[#C8843B] group-hover:scale-125'
                        : 'h-2 w-2 bg-[#7C5332]/45 group-hover:scale-125 group-hover:bg-[#2E7043]'
                  }`}
                />
              </button>
            );
          })}

          <span
            className="pointer-events-none absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#FFF9ED] bg-[#8B4326] shadow-md transition-[left] duration-100"
            style={{ left: `${progressPct}%` }}
          />
        </div>

        {/* Bottom Control Row: Previous House · Pause/Resume · Next House */}
        <div className="mt-2 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onPreviousHouse}
            disabled={!hasPrevious}
            className="inline-flex min-h-[32px] items-center gap-1 rounded-xl border border-[#7C5332]/25 bg-white/65 px-2.5 py-1 text-[11px] font-semibold text-[#3A2416] transition-colors hover:bg-[#F4C542]/30 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer sm:px-3"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span className="sm:hidden">Prev</span>
            <span className="hidden sm:inline">Previous House</span>
          </button>

          <button
            type="button"
            onClick={onTogglePause}
            className="inline-flex min-h-[32px] items-center gap-1.5 rounded-xl border border-[#7C5332]/25 bg-[#F5E8CE]/85 px-3 py-1 text-[11px] font-semibold text-[#4D301D] transition-colors hover:bg-[#EDD8B2] cursor-pointer"
          >
            {isPaused || !isAutoGuided ? (
              <>
                <Play className="h-3.5 w-3.5 fill-current text-[#2E7043]" />
                <span>{atFinalStop ? 'Replay Journey' : 'Resume Journey'}</span>
              </>
            ) : (
              <>
                <Pause className="h-3.5 w-3.5 text-[#8B4326]" />
                <span>Pause Journey</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onNextHouse}
            disabled={!hasNext}
            className="inline-flex min-h-[32px] items-center gap-1 rounded-xl border border-[#2D6E3E]/30 bg-[#2E7043]/15 px-2.5 py-1 text-[11px] font-semibold text-[#235432] transition-colors hover:bg-[#2E7043]/25 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer sm:px-3"
          >
            <span className="sm:hidden">Next</span>
            <span className="hidden sm:inline">Next House</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
