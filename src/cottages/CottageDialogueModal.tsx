import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import type { VillageLocation } from '../data/houses';
import type { PortfolioContentPayload } from '../types/portfolio';
import { DhyanaPortrait } from '../components/PixelCharacter';
import { WelcomeSection } from '../sections/WelcomeSection';
import { SkillsSection } from '../sections/SkillsSection';
import { ExperienceSection } from '../sections/ExperienceSection';
import { ProjectsSection } from '../sections/ProjectsSection';
import { EducationSection } from '../sections/EducationSection';
import { ConnectSection } from '../sections/ConnectSection';

interface CottageDialogueModalProps {
  location: VillageLocation | null;
  portfolio: PortfolioContentPayload;
  hasPrevious: boolean;
  hasNext: boolean;
  onPrevious: () => void;
  onNext: () => void;
  onClose: () => void;
}

export function CottageDialogueModal({
  location,
  portfolio,
  hasPrevious,
  hasNext,
  onPrevious,
  onNext,
  onClose,
}: CottageDialogueModalProps) {
  useEffect(() => {
    if (!location) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (
        e.key === 'ArrowRight' &&
        hasNext &&
        !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)
      ) {
        onNext();
      } else if (
        e.key === 'ArrowLeft' &&
        hasPrevious &&
        !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)
      ) {
        onPrevious();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [location, hasNext, hasPrevious, onClose, onNext, onPrevious]);

  return (
    <AnimatePresence>
      {location && (
        <div className="pointer-events-none fixed inset-x-2 bottom-[6.8rem] z-40 flex justify-end sm:inset-x-4 sm:bottom-[7.5rem] md:inset-x-auto md:top-20 md:right-4 md:bottom-28 md:w-[min(470px,52vw)] lg:top-20 lg:right-6 lg:bottom-28 lg:w-[min(540px,45vw)] xl:w-[min(580px,41vw)]">
          <motion.div
            key={location.id}
            initial={{ opacity: 0, x: 28, y: 10, scale: 0.97 }}
            animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: 22, y: 8, scale: 0.97 }}
            transition={{ duration: 0.22 }}
            role="dialog"
            aria-modal="false"
            aria-labelledby="rpg-dialogue-heading"
            className="pointer-events-auto flex max-h-[65dvh] w-full flex-col overflow-hidden rounded-2xl border border-[#D99B38]/45 bg-[#FFF8EB]/94 p-3.5 shadow-[0_18px_46px_rgba(24,14,7,0.34)] backdrop-blur-md sm:p-5 md:max-h-full"
          >
            {/* Header bar */}
            <div className="mb-3 flex items-center justify-between gap-2.5 border-b border-[#493323]/15 pb-3 sm:gap-3">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <DhyanaPortrait size={58} className="hidden shrink-0 sm:flex" />
                <div className="min-w-0 flex-1">
                  <span className="inline-block max-w-full break-words rounded-full border border-[#D99B38]/60 bg-[#F4C542]/35 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#6D3F20]">
                    STOP 0{location.order} · {location.signboard}
                  </span>
                  <h2
                    id="rpg-dialogue-heading"
                    className="mt-1 break-words font-editorial text-lg font-bold text-[#3A2214] sm:text-2xl"
                  >
                    {location.title}
                  </h2>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#493323]/20 bg-[#E67649] text-[#FFF7E8] shadow-sm transition-colors hover:bg-[#D15A2A] cursor-pointer"
                aria-label="Close dialogue"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Chapter Content */}
            <div className="flex-1 overflow-y-auto pr-1">
              {location.id === 'welcome' && (
                <WelcomeSection profile={portfolio.profile} />
              )}
              {location.id === 'skills' && (
                <SkillsSection categories={portfolio.skillCategories} />
              )}
              {location.id === 'experience' && (
                <ExperienceSection experiences={portfolio.experiences} />
              )}
              {location.id === 'projects' && (
                <ProjectsSection projects={portfolio.projects} />
              )}
              {location.id === 'education' && (
                <EducationSection
                  education={portfolio.education}
                  certifications={portfolio.certifications}
                  volunteering={portfolio.volunteering}
                />
              )}
              {location.id === 'connect' && (
                <ConnectSection profile={portfolio.profile} />
              )}
            </div>

            {/* Footer Controls */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#493323]/15 pt-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onPrevious}
                  disabled={!hasPrevious}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#493323]/20 bg-white/80 px-3 py-1.5 text-xs font-semibold text-[#3A2214] shadow-sm transition-colors hover:bg-[#F4C542]/30 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Previous</span>
                </button>

                <button
                  type="button"
                  onClick={onNext}
                  disabled={!hasNext}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#2D6E3E]/30 bg-[#2E7043] px-3.5 py-1.5 text-xs font-semibold text-[#FFF7E8] shadow-sm transition-colors hover:bg-[#245B35] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
                >
                  <span>Next Destination</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#D99B38]/55 bg-[#F4C542] px-3.5 py-1.5 text-xs font-semibold text-[#3A2214] shadow-sm transition-colors hover:bg-[#E8B230] cursor-pointer"
              >
                Continue Journey
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
