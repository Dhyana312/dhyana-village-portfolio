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
        <div className="pointer-events-none fixed inset-x-2 bottom-2 z-40 flex justify-end sm:inset-x-4 sm:bottom-4 md:inset-x-auto md:top-20 md:right-4 md:bottom-3 md:w-[min(480px,54vw)] lg:top-20 lg:right-6 lg:bottom-6 lg:w-[min(560px,46vw)] xl:w-[min(600px,42vw)]">
          <motion.div
            key={location.id}
            initial={{ opacity: 0, x: 32, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: 24, y: 10, scale: 0.97 }}
            transition={{ duration: 0.22 }}
            role="dialog"
            aria-modal="false"
            aria-labelledby="rpg-dialogue-heading"
            className="rpg-panel pointer-events-auto flex max-h-[76dvh] w-full flex-col overflow-hidden p-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:p-5 md:max-h-full"
          >
            {/* Header bar */}
            <div className="mb-3 flex items-center justify-between gap-2.5 border-b-3 border-[#493323]/20 pb-3 sm:gap-3">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <DhyanaPortrait size={58} className="hidden shrink-0 sm:flex" />
                <div className="min-w-0 flex-1">
                  <span className="inline-block max-w-full break-words border-2 border-[#493323] bg-[#F4C542] px-2 py-0.5 font-pixel-label text-[7px] text-[#493323] sm:text-[8px]">
                    LOCATION 0{location.order} · {location.signboard}
                  </span>
                  <h2
                    id="rpg-dialogue-heading"
                    className="mt-1 break-words font-editorial text-lg font-bold text-[#493323] sm:text-2xl"
                  >
                    {location.title}
                  </h2>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="flex h-9 w-9 shrink-0 items-center justify-center border-3 border-[#493323] bg-[#F47745] text-[#FFF2D5] shadow-[2px_2px_0_#493323] hover:bg-[#D85A29] cursor-pointer"
                aria-label="Close dialogue"
              >
                <X className="h-5 w-5" />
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
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t-3 border-[#493323]/20 pt-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onPrevious}
                  disabled={!hasPrevious}
                  className="pixel-btn bg-[#FFFDF7] px-3 py-1.5 text-xs font-bold text-[#493323] hover:bg-[#F4C542]/40"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Previous</span>
                </button>

                <button
                  type="button"
                  onClick={onNext}
                  disabled={!hasNext}
                  className="pixel-btn bg-[#36A852] px-3.5 py-1.5 text-xs font-bold text-[#FFF2D5] hover:bg-[#21833C]"
                >
                  <span>Next Destination</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="pixel-btn bg-[#F4C542] px-3.5 py-1.5 text-xs font-bold text-[#493323] hover:bg-[#E4B32A]"
              >
                Close
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
