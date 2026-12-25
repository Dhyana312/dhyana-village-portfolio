import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, MapPin, Pause, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { villageLocations } from '../data/houses';
import { usePortfolioContent } from '../hooks/usePortfolioContent';
import { soundEngine } from '../utils/soundEffects';

const FLOATING_MOTES = [
  { id: 1, x: '12%', y: '22%', size: 8, delay: 0, dur: 6.5 },
  { id: 2, x: '26%', y: '68%', size: 6, delay: 1.1, dur: 7.2 },
  { id: 3, x: '44%', y: '18%', size: 7, delay: 0.6, dur: 5.8 },
  { id: 4, x: '63%', y: '74%', size: 9, delay: 1.7, dur: 6.8 },
  { id: 5, x: '78%', y: '26%', size: 6, delay: 0.3, dur: 7.5 },
  { id: 6, x: '89%', y: '58%', size: 8, delay: 1.4, dur: 6.1 },
  { id: 7, x: '35%', y: '84%', size: 5, delay: 2.0, dur: 7.0 },
  { id: 8, x: '70%', y: '42%', size: 7, delay: 0.9, dur: 6.3 },
];

export function VillageIntroPage() {
  const navigate = useNavigate();
  const prefersReducedMotion = Boolean(useReducedMotion());
  const { portfolio } = usePortfolioContent();

  const [chapterIdx, setChapterIdx] = useState(0);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [isLeaving, setIsLeaving] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceMode, setVoiceMode] = useState<'none' | 'recording' | 'animated'>('none');

  const realAudioRef = useRef<HTMLAudioElement | null>(null);
  const leaveTimerRef = useRef<number | null>(null);

  const ownerName = portfolio.profile.ownerName || 'Dhyana Dave';
  const roleBadge = portfolio.profile.roleBadge || 'Data & Full-Stack Engineer';
  const summaryText =
    portfolio.profile.professionalSummary ||
    'I build data-driven dashboards, thoughtful AI experiences, and responsive full-stack web applications.';

  const storyChapters = useMemo(
    () => [
      {
        label: 'Chapter 01 · Introduction',
        title: `Hello! My name is ${ownerName}.`,
        caption: `Welcome to my personal portfolio! I'm a ${roleBadge} based in ${portfolio.profile.locationLabel || 'India'}, and I crafted this fantasy village so you can explore my work like a storybook journey.`,
      },
      {
        label: 'Chapter 02 · My Journey & Craft',
        title: 'Data, Engineering & Creative Craft',
        caption: summaryText,
      },
      {
        label: 'Chapter 03 · Next Stop: The Village',
        title: "Let's go to my village trail!",
        caption:
          'Six cottages wait along the winding road ahead — covering About Me, Skills, Experience, Projects, Education, and Contact. Ready to ride with me?',
      },
    ],
    [ownerName, portfolio.profile.locationLabel, roleBadge, summaryText]
  );

  const stopVoice = useCallback(() => {
    if (realAudioRef.current) {
      realAudioRef.current.pause();
      realAudioRef.current.currentTime = 0;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore cleanup errors
      }
    }
    setIsSpeaking(false);
    setVoiceMode('none');
  }, []);

  const speakAnimatedTts = useCallback(
    (fullStory: string) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setIsSpeaking(false);
        return;
      }
      try {
        const synth = window.speechSynthesis;
        synth.cancel();
        const utterance = new SpeechSynthesisUtterance(fullStory);
        utterance.pitch = 1.12;
        utterance.rate = 0.96;
        utterance.volume = 0.9;

        const voices = synth.getVoices();
        const english = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
        const preferred = english.find((v) =>
          /zira|aria|jenny|samantha|victoria|karen|female|natural/i.test(v.name)
        );
        if (preferred) {
          utterance.voice = preferred;
        } else if (english[0]) {
          utterance.voice = english[0];
        }

        utterance.onend = () => {
          setIsSpeaking(false);
          setVoiceMode('none');
        };
        utterance.onerror = () => {
          setIsSpeaking(false);
          setVoiceMode('none');
        };

        setVoiceMode('animated');
        setIsSpeaking(true);
        synth.speak(utterance);
      } catch {
        setIsSpeaking(false);
        setVoiceMode('none');
      }
    },
    []
  );

  const handleToggleVoice = useCallback(() => {
    if (isSpeaking) {
      stopVoice();
      return;
    }

    const fullScript = storyChapters.map((c) => `${c.title} ${c.caption}`).join(' ');
    // Prefer an uploaded real voice recording (/sounds/dhyana-intro.mp3) when present;
    // otherwise use browser speech synthesis (animated TTS) cleanly.
    const audio = new Audio('/sounds/dhyana-intro.mp3');
    realAudioRef.current = audio;

    audio.onended = () => {
      setIsSpeaking(false);
      setVoiceMode('none');
    };
    audio.onerror = () => {
      realAudioRef.current = null;
      speakAnimatedTts(fullScript);
    };

    void audio
      .play()
      .then(() => {
        setVoiceMode('recording');
        setIsSpeaking(true);
      })
      .catch(() => {
        realAudioRef.current = null;
        speakAnimatedTts(fullScript);
      });
  }, [isSpeaking, speakAnimatedTts, stopVoice, storyChapters]);

  useEffect(() => {
    if (!autoAdvance || isLeaving) return;
    const id = window.setInterval(() => {
      setChapterIdx((prev) => (prev + 1) % storyChapters.length);
    }, 5200);
    return () => window.clearInterval(id);
  }, [autoAdvance, isLeaving, storyChapters.length]);

  useEffect(() => {
    return () => {
      if (leaveTimerRef.current) {
        window.clearTimeout(leaveTimerRef.current);
      }
      stopVoice();
    };
  }, [stopVoice]);

  const handleEnterTrail = useCallback(() => {
    if (isLeaving) return;
    stopVoice();
    soundEngine.playPopupChime();
    soundEngine.startAmbience();
    setIsLeaving(true);
    leaveTimerRef.current = window.setTimeout(
      () => {
        navigate('/trail');
      },
      prefersReducedMotion ? 40 : 520
    );
  }, [isLeaving, navigate, prefersReducedMotion, stopVoice]);

  const currentChapter = storyChapters[chapterIdx];

  return (
    <motion.main
      initial={{ opacity: 0 }}
      animate={{ opacity: isLeaving ? 0 : 1, scale: isLeaving && !prefersReducedMotion ? 1.04 : 1 }}
      transition={{ duration: prefersReducedMotion ? 0.08 : 0.5, ease: 'easeOut' }}
      className="relative flex min-h-[100dvh] w-full flex-col justify-between overflow-x-clip bg-[#1D3B26] text-[#FFF9ED]"
    >
      {/* Full-Bleed Animated Fantasy Village Background */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <motion.img
          src="/images/village-intro-bg.jpg"
          alt="Dhyana's Fantasy Village backdrop"
          initial={{ scale: prefersReducedMotion ? 1 : 1.06 }}
          animate={{ scale: prefersReducedMotion ? 1 : 1.0 }}
          transition={{ duration: 16, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' }}
          className="h-full w-full object-cover object-center"
        />
        {/* Warm Atmospheric Canopy Vignette */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#132919]/70 via-[#1D3421]/45 to-[#122014]/88" />

        {/* Subtle Floating Sunlit Motes / Fireflies */}
        {!prefersReducedMotion &&
          FLOATING_MOTES.map((mote) => (
            <motion.span
              key={mote.id}
              style={{ left: mote.x, top: mote.y, width: mote.size, height: mote.size }}
              animate={{
                y: [0, -18, 0],
                opacity: [0.25, 0.85, 0.25],
                scale: [0.85, 1.2, 0.85],
              }}
              transition={{
                duration: mote.dur,
                delay: mote.delay,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              className="absolute rounded-full bg-[#FFE88C] shadow-[0_0_12px_rgba(255,232,140,0.85)]"
            />
          ))}
      </div>

      {/* Top Header Strip */}
      <header className="relative z-10 flex items-center justify-between gap-3 px-4 pt-4 sm:px-8 sm:pt-6">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="inline-flex items-center gap-2 rounded-full border border-[#FFF2D5]/25 bg-[#1B311E]/75 px-3.5 py-1.5 text-xs font-medium text-[#FFF2D5] backdrop-blur-md"
        >
          <Sparkles className="h-3.5 w-3.5 text-[#F4C542]" />
          <span className="font-editorial tracking-wide">{portfolio.profile.villageTitle}</span>
        </motion.div>

        <button
          type="button"
          onClick={handleEnterTrail}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#FFF2D5]/30 bg-[#FFF9ED]/15 px-3.5 py-1.5 text-xs font-semibold text-[#FFF9ED] backdrop-blur-md transition-colors hover:bg-[#FFF9ED]/25 cursor-pointer"
        >
          <span>Skip to Trail</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </header>

      {/* Main Centered Animated Storybook Intro Card with Dhyana's Real Photograph */}
      <section className="relative z-10 mx-auto my-auto flex w-full max-w-4xl flex-col items-center justify-center px-4 py-6 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: 'easeOut' }}
          className="w-full rounded-3xl border border-[#E8CFA2]/35 bg-[#FFF9ED]/92 p-5 text-[#3A2416] shadow-[0_24px_70px_rgba(10,18,12,0.55)] backdrop-blur-md sm:p-7"
        >
          <div className="flex flex-col items-center gap-6 md:flex-row md:items-stretch">
            {/* Dhyana's Real Portrait Frame */}
            <motion.div
              initial={{ opacity: 0, scale: prefersReducedMotion ? 1 : 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.12 }}
              className="relative shrink-0"
            >
              <div className="relative h-56 w-48 overflow-hidden rounded-2xl border-4 border-[#FFF9ED] bg-[#EAD9BE] shadow-[0_14px_34px_rgba(45,28,16,0.28)] ring-2 ring-[#8B542F]/40 sm:h-64 sm:w-52">
                <img
                  src="/images/dhyana-profile.jpg"
                  alt={ownerName}
                  className="h-full w-full object-cover object-top"
                />
                {isSpeaking && (
                  <span className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-full bg-[#2E7043]/95 px-2.5 py-1 text-[10px] font-semibold text-[#FFF9ED] shadow">
                    <Volume2 className="h-3 w-3 animate-pulse" />
                    <span>{voiceMode === 'recording' ? 'Real Voice' : 'Animated Voice'}</span>
                  </span>
                )}
              </div>
              <div className="mt-2.5 flex items-center justify-center gap-1.5 text-[11px] font-medium text-[#6B462B]">
                <MapPin className="h-3.5 w-3.5 text-[#2E7043]" />
                <span>{portfolio.profile.locationLabel || 'Vadodara, India'}</span>
              </div>
            </motion.div>

            {/* Animated Story Script & Caption Panel */}
            <div className="flex flex-1 flex-col justify-between text-center md:text-left">
              <div>
                <div className="flex flex-wrap items-center justify-center gap-2 md:justify-start">
                  <span className="rounded-full bg-[#2E7043]/15 px-3 py-1 text-[11px] font-semibold text-[#235834]">
                    {roleBadge}
                  </span>
                  <button
                    type="button"
                    onClick={handleToggleVoice}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#7C5332]/25 bg-white/80 px-3 py-1 text-[11px] font-semibold text-[#4D301D] transition-colors hover:bg-[#F4C542]/25 cursor-pointer"
                    title="Plays Dhyana's audio recording if uploaded, or animated browser voice narration"
                  >
                    {isSpeaking ? (
                      <>
                        <VolumeX className="h-3.5 w-3.5 text-[#8B4326]" />
                        <span>Stop Voice</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-3.5 w-3.5 text-[#2E7043]" />
                        <span>Play Voice Intro</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="mt-4 min-h-[126px]">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={chapterIdx}
                      initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: prefersReducedMotion ? 0 : -10 }}
                      transition={{ duration: 0.35 }}
                    >
                      <p className="text-[11px] font-bold tracking-[0.12em] text-[#8B542F] uppercase">
                        {currentChapter.label}
                      </p>
                      <h1 className="mt-1 font-editorial text-2xl font-bold leading-snug text-[#3A2416] sm:text-3xl">
                        {currentChapter.title}
                      </h1>
                      <p className="mt-2.5 rounded-xl border border-[#7C5332]/15 bg-white/75 px-3.5 py-2.5 text-sm leading-relaxed text-[#4D301D]">
                        &ldquo;{currentChapter.caption}&rdquo;
                      </p>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>

              {/* Chapter Progress & Main Village Trail Entry Button */}
              <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center justify-center gap-2 md:justify-start">
                  {storyChapters.map((ch, idx) => (
                    <button
                      key={ch.label}
                      type="button"
                      onClick={() => {
                        setAutoAdvance(false);
                        setChapterIdx(idx);
                      }}
                      aria-label={`Read ${ch.label}`}
                      className={`h-2.5 rounded-full transition-all cursor-pointer ${
                        idx === chapterIdx
                          ? 'w-7 bg-[#2E7043]'
                          : 'w-2.5 bg-[#7C5332]/30 hover:bg-[#7C5332]/55'
                      }`}
                    />
                  ))}
                  <button
                    type="button"
                    onClick={() => setAutoAdvance((prev) => !prev)}
                    className="ml-1 inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium text-[#6B462B] hover:bg-[#7C5332]/10 cursor-pointer"
                  >
                    {autoAdvance ? (
                      <>
                        <Pause className="h-3 w-3" />
                        <span>Auto</span>
                      </>
                    ) : (
                      <span>Paused</span>
                    )}
                  </button>
                </div>

                <motion.button
                  type="button"
                  onClick={handleEnterTrail}
                  whileHover={prefersReducedMotion ? undefined : { scale: 1.03 }}
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#2D6E3E]/40 bg-[#2E7043] px-6 py-3 text-sm font-semibold text-[#FFF9ED] shadow-[0_10px_26px_rgba(32,79,48,0.35)] transition-colors hover:bg-[#235834] cursor-pointer"
                >
                  <span>Go to Village Trail</span>
                  <ArrowRight className="h-4 w-4" />
                </motion.button>
              </div>
            </div>
          </div>

          {/* Interactive Preview Strip of the 6 Village Stops Ahead */}
          <div className="mt-5 border-t border-[#7C5332]/15 pt-4">
            <p className="mb-2 text-center text-[11px] font-semibold tracking-wider text-[#6B462B] uppercase md:text-left">
              Destinations along Dhyana&apos;s Village Trail
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
              {villageLocations.map((loc, idx) => (
                <motion.button
                  key={loc.id}
                  type="button"
                  initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: 0.15 + idx * 0.05 }}
                  onClick={() => {
                    stopVoice();
                    soundEngine.playPopupChime();
                    soundEngine.startAmbience();
                    navigate(loc.route);
                  }}
                  className="rounded-xl border border-[#7C5332]/20 bg-white/70 px-2.5 py-2 text-left transition-all hover:-translate-y-0.5 hover:border-[#2E7043]/45 hover:bg-white cursor-pointer"
                >
                  <p className="text-[10px] font-bold text-[#2E7043]">0{loc.order}</p>
                  <p className="truncate text-xs font-semibold text-[#3A2416]">{loc.title}</p>
                </motion.button>
              ))}
            </div>
          </div>
        </motion.div>
      </section>

      {/* Subtle Footer Note Explaining Voice Source Honestly */}
      <footer className="relative z-10 px-4 pb-4 text-center text-[11px] text-[#FFF2D5]/75">
        Click &ldquo;Go to Village Trail&rdquo; to drive through the interactive 3D fantasy village.
      </footer>
    </motion.main>
  );
}
