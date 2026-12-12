import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Briefcase,
  ChevronDown,
  Compass,
  Download,
  Flower2,
  FolderGit2,
  GraduationCap,
  Home,
  Mail,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { villageLocations, type LocationId, type VillageLocation } from '../data/houses';
import type { PortfolioContentPayload } from '../types/portfolio';
import { downloadResumeWithTracking } from '../utils/analytics';

interface GameProgressProps {
  visitedIds: LocationId[];
  currentLocationId: LocationId | null;
  isOnBridge: boolean;
  soundEnabled: boolean;
  portfolio: PortfolioContentPayload;
  leftSlot?: React.ReactNode;
  onToggleSound: () => void;
  onSelectLocation: (location: VillageLocation) => void;
  onReturnToEntrance: () => void;
}

const HOUSE_META: Record<
  LocationId,
  { label: string; detail: string; icon: typeof User }
> = {
  welcome: {
    label: 'Welcome Cottage · About Me',
    detail: 'Dhyana Dave — CS student, Power BI, SQL, Python & TechOps summary',
    icon: User,
  },
  skills: {
    label: 'Skills Garden',
    detail: 'Programming, Backend, Frontend, Databases, Analytics, ML/CV & Tools',
    icon: Flower2,
  },
  experience: {
    label: 'Experience Workshop',
    detail: 'Borosil Renewables — Power BI Intern (June 2026 | India)',
    icon: Briefcase,
  },
  projects: {
    label: 'Project Village',
    detail: 'StreamIndia OTT Churn Analytics & Gatherly Social Chat Platform',
    icon: FolderGit2,
  },
  education: {
    label: 'Education Library',
    detail: 'GSFC University (B.Tech CSE, CGPA 7.29), NPTEL/HackerRank Certs & VGRC',
    icon: GraduationCap,
  },
  connect: {
    label: 'Connect Cottage',
    detail: 'Email (dhyanadave312@gmail.com), LinkedIn, GitHub & Mailbox Form',
    icon: Mail,
  },
};

/**
 * Top-right HUD featuring current trail/bridge status, Quick Explore dropdown
 * with details for each house, and Sound control.
 */
export function GameProgress({
  visitedIds,
  currentLocationId,
  isOnBridge,
  soundEnabled,
  portfolio,
  leftSlot,
  onToggleSound,
  onSelectLocation,
  onReturnToEntrance,
}: GameProgressProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const primaryExp = portfolio.experiences[0];
  const primaryEdu = portfolio.education[0];
  const dynamicDetails: Partial<Record<LocationId, string>> = {
    welcome: `${portfolio.profile.ownerName} — ${portfolio.profile.roleBadge}`,
    skills:
      portfolio.skillCategories
        .slice(0, 4)
        .map((c) => c.name)
        .join(', ') || HOUSE_META.skills.detail,
    experience: primaryExp
      ? `${primaryExp.company} — ${primaryExp.role} (${primaryExp.period})`
      : HOUSE_META.experience.detail,
    projects:
      portfolio.projects.map((p) => p.title.split('–')[0].trim()).join(' & ') ||
      HOUSE_META.projects.detail,
    education: primaryEdu
      ? `${primaryEdu.institution.split(',')[0]} (CGPA ${primaryEdu.cgpa || 'N/A'}), Certs & Volunteering`
      : HOUSE_META.education.detail,
    connect: `Email (${portfolio.profile.email}), LinkedIn, GitHub & Mailbox Form`,
  };

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [menuOpen]);

  return (
    <div className="pointer-events-none flex w-full items-center justify-between gap-1.5 sm:gap-3">
      {/* Left Weather Pill + Right Quick Explore, Resume & Sound */}
      <div className="min-w-0 shrink">{leftSlot}</div>

      <div className="pointer-events-auto flex shrink-0 items-center gap-1 sm:gap-2">
        {/* Quick Explore Button + Dropdown with Details of Each House */}
        <div ref={dropdownRef} className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            className="pixel-btn min-h-[34px] bg-[#F4C542] px-2 py-1 text-[11px] font-bold text-[#493323] hover:bg-[#F47745] hover:text-[#FFF2D5] sm:min-h-[38px] sm:px-3 sm:py-2 sm:text-xs"
          >
            <Compass className="h-3.5 w-3.5 shrink-0" />
            <span className="sm:hidden">Explore</span>
            <span className="hidden sm:inline">Quick Explore</span>
            <ChevronDown
              className={`hidden h-3.5 w-3.5 shrink-0 transition-transform duration-150 sm:inline ${menuOpen ? 'rotate-180' : ''
                }`}
            />
          </button>

          <AnimatePresence>
            {menuOpen && (
              <motion.div
                initial={{ opacity: 0, y: -6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.97 }}
                transition={{ duration: 0.15 }}
                role="menu"
                aria-label="Quick Explore Houses"
                className="rpg-panel fixed inset-x-2.5 top-[3.5rem] z-50 max-h-[72dvh] overflow-y-auto p-2.5 sm:absolute sm:inset-x-auto sm:top-auto sm:right-0 sm:mt-2 sm:w-96 sm:max-h-[78vh]"
              >
                <div className="mb-2 flex items-center justify-between border-b-2 border-[#493323]/20 px-1.5 pb-1.5">
                  <span className="font-pixel-label text-[8px] text-[#8B542F]">
                    QUICK EXPLORE · ALL 6 HOUSES
                  </span>
                  <span className="text-[11px] font-bold text-[#21833C]">
                    {visitedIds.length}/{villageLocations.length} explored
                  </span>
                </div>

                <div className="space-y-1.5">
                  {villageLocations.map((loc) => {
                    const meta = HOUSE_META[loc.id];
                    const Icon = meta.icon;
                    const isVisited = visitedIds.includes(loc.id);
                    const isCurrent = !isOnBridge && currentLocationId === loc.id;

                    return (
                      <button
                        key={loc.id}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false);
                          onSelectLocation(loc);
                        }}
                        className={`flex w-full items-start gap-2.5 border-2 border-[#493323] p-2.5 text-left transition-colors cursor-pointer ${isCurrent
                          ? 'bg-[#F4C542]/50'
                          : 'bg-[#FFFDF7] hover:bg-[#F4C542]/30'
                          }`}
                      >
                        <span
                          className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center border-2 border-[#493323]"
                          style={{ backgroundColor: loc.roofColor }}
                        >
                          <Icon className="h-3.5 w-3.5 text-[#FFF2D5]" />
                        </span>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-editorial text-sm font-bold text-[#493323]">
                              0{loc.order}. {meta.label}
                            </span>
                            {isVisited && (
                              <span className="shrink-0 font-pixel-label text-[8px] text-[#F47745]">
                                ★
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-[11px] leading-snug text-[#8B542F]">
                            {dynamicDetails[loc.id] || meta.detail}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onReturnToEntrance();
                  }}
                  className="pixel-btn mt-2 w-full bg-[#36A852] px-3 py-1.5 text-xs font-bold text-[#FFF2D5] hover:bg-[#21833C]"
                >
                  <Home className="h-3.5 w-3.5" />
                  <span>Return to Village Entrance</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    void downloadResumeWithTracking('quick_explore', portfolio.versionTag);
                  }}
                  className="pixel-btn mt-1.5 w-full bg-[#F4C542] px-3 py-1.5 text-xs font-bold text-[#493323] hover:bg-[#F47745] hover:text-[#FFF2D5]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download Resume PDF</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Direct Resume PDF Download Button */}
        <button
          type="button"
          onClick={() => {
            void downloadResumeWithTracking('top_bar', portfolio.versionTag);
          }}
          className="pixel-btn min-h-[34px] bg-[#36A852] px-2 py-1.5 text-[11px] font-bold text-[#FFF2D5] hover:bg-[#21833C] sm:min-h-[38px] sm:px-3 sm:py-2 sm:text-xs"
          title="Download Dhyana Dave Resume PDF"
          aria-label="Download Resume PDF"
        >
          <Download className="h-3.5 w-3.5 shrink-0" />
          <span>Resume</span>
        </button>

        {/* Sound Toggle (all sound effects & warm cozy vibe music) */}
        <button
          type="button"
          data-sound-toggle="true"
          onClick={onToggleSound}
          aria-pressed={soundEnabled}
          aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
          className="pixel-btn min-h-[34px] bg-[#FFF2D5] px-2 py-1.5 text-[11px] font-bold text-[#493323] hover:bg-[#F4C542] sm:min-h-[38px] sm:px-3 sm:py-2 sm:text-xs"
        >
          {soundEnabled ? (
            <>
              <Volume2 className="h-3.5 w-3.5 shrink-0 text-[#21833C]" />
              <span className="hidden sm:inline">Sound: ON</span>
            </>
          ) : (
            <>
              <VolumeX className="h-3.5 w-3.5 shrink-0 text-[#8B542F]" />
              <span className="hidden sm:inline">Sound: OFF</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
