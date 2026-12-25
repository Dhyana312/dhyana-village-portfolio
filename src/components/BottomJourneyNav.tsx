import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, ChevronLeft, ChevronRight, Home } from 'lucide-react';
import { villageLocations, type LocationId, type VillageLocation } from '../data/houses';
import { DESTINATIONS_3D } from '../data/world3d';

interface BottomJourneyNavProps {
  scrollT: number;
  currentLocationId: LocationId | null;
  nearbyId: LocationId | null;
  activeDialogueId: LocationId | null;
  isOnBridge: boolean;
  onSelectLocation: (loc: VillageLocation) => void;
  onOpenCurrentDetails: (loc: VillageLocation) => void;
  onReturnToStart: () => void;
}

const DESTINATION_DESCRIPTIONS: Record<LocationId, { name: string; subtitle: string }> = {
  welcome: {
    name: 'ABOUT ME',
    subtitle: 'Discover my journey, background and interests.',
  },
  skills: {
    name: 'SKILLS GARDEN',
    subtitle: 'Explore programming, analytics, backend & AI tools.',
  },
  experience: {
    name: 'EXPERIENCE WORKSHOP',
    subtitle: 'Power BI internship & data-driven engineering craft.',
  },
  projects: {
    name: 'PROJECTS VILLAGE',
    subtitle: 'StreamIndia churn analytics & Gatherly real-time chat.',
  },
  education: {
    name: 'EDUCATION LIBRARY',
    subtitle: 'GSFC University B.Tech CSE, certifications & volunteering.',
  },
  connect: {
    name: 'CONTACT COTTAGE',
    subtitle: 'Send a message, connect on LinkedIn, GitHub & email.',
  },
};

/**
 * Translucent bottom-center fantasy navigation bar:
 * Displays active cottage name, short description, synchronized journey progress slider,
 * 6 destination markers, and smooth Previous / Next navigation controls.
 */
export function BottomJourneyNav({
  scrollT,
  currentLocationId,
  nearbyId,
  activeDialogueId,
  isOnBridge,
  onSelectLocation,
  onOpenCurrentDetails,
  onReturnToStart,
}: BottomJourneyNavProps) {
  const isAtEntrance = scrollT < 0.055;
  const activeLocId = nearbyId ?? currentLocationId;
  const activeIndex = activeLocId
    ? villageLocations.findIndex((l) => l.id === activeLocId)
    : -1;
  const nearbyLoc = nearbyId
    ? villageLocations.find((l) => l.id === nearbyId) ?? null
    : null;

  let heading = 'FANTASY VILLAGE TRAIL';
  let subtitle = 'Scroll to explore the village';

  if (isAtEntrance) {
    heading = 'FANTASY VILLAGE TRAIL';
    subtitle = 'Scroll to explore the village · 6 destinations await';
  } else if (isOnBridge) {
    heading = 'WOODEN BROOK BRIDGE';
    subtitle = 'Crossing the sunlit stream deeper into the forest';
  } else if (activeLocId) {
    heading = DESTINATION_DESCRIPTIONS[activeLocId].name;
    subtitle = DESTINATION_DESCRIPTIONS[activeLocId].subtitle;
  }

  const hasPrevious = !isAtEntrance && activeIndex >= 0;
  const hasNext = isAtEntrance || (activeIndex >= 0 && activeIndex < villageLocations.length - 1);

  const handlePrevious = () => {
    if (activeIndex > 0) {
      onSelectLocation(villageLocations[activeIndex - 1]);
    } else {
      onReturnToStart();
    }
  };

  const handleNext = () => {
    if (isAtEntrance || activeIndex < 0) {
      onSelectLocation(villageLocations[0]);
    } else if (activeIndex < villageLocations.length - 1) {
      onSelectLocation(villageLocations[activeIndex + 1]);
    }
  };

  const progressPct = Math.max(0, Math.min(100, scrollT * 100));

  return (
    <div className="pointer-events-none fixed inset-x-2 bottom-2.5 z-30 flex justify-center pb-[env(safe-area-inset-bottom)] sm:bottom-4">
      <div className="pointer-events-auto w-full max-w-[540px] rounded-2xl border border-[#F5D38A]/38 bg-[#20150D]/72 px-3.5 py-2.5 text-[#FFF7E8] shadow-[0_14px_38px_rgba(10,6,3,0.42)] backdrop-blur-md sm:px-5 sm:py-3">
        {/* Top Row: Active Cottage Title + Description + Optional Read Details Action */}
        <div className="flex items-start justify-between gap-2.5">
          <div className="min-w-0 flex-1">
            <AnimatePresence mode="wait">
              <motion.div
                key={heading}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
              >
                <div className="flex items-center gap-2">
                  <span className="font-editorial text-sm font-bold tracking-[0.08em] text-[#F9D98C] sm:text-base">
                    {heading}
                  </span>
                  {nearbyLoc && (
                    <span className="rounded-full bg-[#F5D38A]/20 px-2 py-0.5 text-[10px] font-medium text-[#FCE6B2]">
                      0{nearbyLoc.order}/06
                    </span>
                  )}
                </div>
                <p className="mt-0.5 truncate text-[11px] text-[#EFE2CC]/90 sm:text-xs">
                  {subtitle}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>

          {nearbyLoc && activeDialogueId !== nearbyLoc.id && (
            <button
              type="button"
              onClick={() => onOpenCurrentDetails(nearbyLoc)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#F5D38A]/55 bg-[#F4C542]/90 px-2.5 py-1.5 text-[11px] font-semibold text-[#332012] shadow-sm transition-all hover:bg-[#F9D66B] cursor-pointer sm:px-3"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>View Details</span>
            </button>
          )}

          {!nearbyLoc && scrollT >= 0.88 && (
            <button
              type="button"
              onClick={onReturnToStart}
              className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#F5D38A]/50 bg-[#3B7D48]/90 px-2.5 py-1.5 text-[11px] font-semibold text-[#FFF7E8] transition-all hover:bg-[#2F683B] cursor-pointer"
            >
              <Home className="h-3.5 w-3.5" />
              <span>Start</span>
            </button>
          )}
        </div>

        {/* Bottom Row: [Previous]  ━━━━━●━━━━━  [Next] */}
        <div className="mt-2.5 flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={handlePrevious}
            disabled={!hasPrevious}
            aria-label="Previous destination"
            className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#F5D38A]/30 bg-[#FFF7E8]/10 px-2.5 py-1 text-[11px] font-medium text-[#FFF7E8] transition-colors hover:bg-[#F5D38A]/25 disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Previous</span>
          </button>

          {/* Synchronized Journey Track with 6 Clickable Cottage Nodes */}
          <div className="relative flex flex-1 items-center py-1.5">
            <div className="h-[3px] w-full rounded-full bg-[#FFF7E8]/20">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#E69D45] to-[#F9D98C] transition-[width] duration-150"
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
                        ? 'h-3.5 w-3.5 bg-[#F9D98C] ring-4 ring-[#F9D98C]/35'
                        : isPassed
                          ? 'h-2.5 w-2.5 bg-[#E69D45] group-hover:scale-125'
                          : 'h-2 w-2 bg-[#FFF7E8]/55 group-hover:scale-125 group-hover:bg-[#F9D98C]'
                    }`}
                  />
                </button>
              );
            })}

            {/* Moving Cart Position Indicator Dot */}
            <span
              className="pointer-events-none absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#20150D] bg-[#FFF7E8] shadow-[0_0_8px_rgba(249,217,140,0.9)] transition-[left] duration-100"
              style={{ left: `${progressPct}%` }}
            />
          </div>

          <button
            type="button"
            onClick={handleNext}
            disabled={!hasNext}
            aria-label="Next destination"
            className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#F5D38A]/35 bg-[#F5D38A]/20 px-2.5 py-1 text-[11px] font-medium text-[#FFF7E8] transition-colors hover:bg-[#F5D38A]/35 disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
