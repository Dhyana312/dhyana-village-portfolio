import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, BookOpen, ChevronLeft, RotateCcw, Volume2 } from 'lucide-react';
import { useMotionValueEvent, useReducedMotion, useScroll } from 'framer-motion';
import { villageLocations, type LocationId, type VillageLocation } from '../data/houses';
import { BRIDGE_INFO, DESTINATIONS_3D } from '../data/world3d';
import type { Character3DState } from '../characters/DhyanaCharacter3D';
import { CottageDialogueModal } from '../cottages/CottageDialogueModal';
import { BottomJourneyNav } from './BottomJourneyNav';
import { GameProgress } from './GameProgress';
import { WeatherBadge, type DevWeatherPreset } from './WeatherBadge';
import {
  VillageLoadingScreen,
  WebGLFallbackView,
} from './VillageOverlays';
import { usePortfolioContent } from '../hooks/usePortfolioContent';
import { useResponsiveViewport } from '../hooks/useResponsiveViewport';
import { isWebGLAvailable } from '../utils/webglCheck';
import { soundEngine } from '../utils/soundEffects';
import {
  WELCOME_STORY_TEXT,
  voiceNarrator,
  type CharacterVoiceId,
  type NarrationState,
} from '../utils/voiceNarrator';
import { trackPortfolioVisit, trackSectionView } from '../utils/analytics';
import {
  WEATHER_REFRESH_MS,
  fetchOpenMeteoWeather,
  loadCachedWeather,
  resolveApproximateIpLocation,
  saveCachedWeather,
  type VillageWeatherData,
} from '../services/weatherService';
import {
  computeEnvironmentLighting,
  getBrowserTimeInfo,
  type BrowserTimeInfo,
} from '../utils/timePhase';

const LazyVillageScene3D = lazy(() =>
  import('../scenes/VillageScene3D').then((m) => ({ default: m.VillageScene3D }))
);

const STOP_VOICE_LINES: Record<LocationId, { voice: CharacterVoiceId; text: string }> = {
  welcome: {
    voice: 'dhyana',
    text: "Here is About Me Cottage! Step inside to know my story, background, and creative journey.",
  },
  skills: {
    voice: 'skills',
    text: "Hello, I'm Flora! Welcome to Skills Garden, where Dhyana's tech stack and AI tools grow.",
  },
  experience: {
    voice: 'experience',
    text: "I'm Rowan at Experience Workshop! Explore Dhyana's internships and real analytics dashboards.",
  },
  projects: {
    voice: 'projects',
    text: "Welcome to Project Village! I'm Leo — discover the full-stack and AI products built here.",
  },
  education: {
    voice: 'education',
    text: "I'm Eleanor in Education Library! Browse Dhyana's computer science degree and certifications.",
  },
  connect: {
    voice: 'connect',
    text: "Welcome to Contact Cottage! I'm Pip — send Dhyana a message anytime or download her resume.",
  },
};

interface GameWorldProps {
  initialLocationId?: LocationId | null;
}

export function GameWorld({ initialLocationId = null }: GameWorldProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [webGLSupported] = useState<boolean>(() =>
    typeof window !== 'undefined' ? isWebGLAvailable() : true
  );
  const [sceneReady, setSceneReady] = useState(false);

  const { isMobile } = useResponsiveViewport();
  const { portfolio } = usePortfolioContent();

  // Visitor local time & timezone (no permission needed)
  const [browserTime, setBrowserTime] = useState<BrowserTimeInfo>(() =>
    getBrowserTimeInfo()
  );

  // Approximate IP-based weather (null if IP detection or weather fetch fails)
  const [weather, setWeather] = useState<VillageWeatherData | null>(() =>
    loadCachedWeather()
  );
  const [devPreset, setDevPreset] = useState<DevWeatherPreset | null>(null);

  const fetchIpWeather = useCallback(async () => {
    try {
      const approxLocation = await resolveApproximateIpLocation();
      if (!approxLocation) {
        return;
      }
      const fresh = await fetchOpenMeteoWeather(approxLocation);
      setWeather(fresh);
      saveCachedWeather(fresh);
    } catch {
      const cached = loadCachedWeather();
      if (cached) {
        setWeather({ ...cached, isStaleCache: true });
      }
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const approxLocation = await resolveApproximateIpLocation();
        if (!approxLocation || cancelled) return;
        const fresh = await fetchOpenMeteoWeather(approxLocation);
        if (!cancelled) {
          setWeather(fresh);
          saveCachedWeather(fresh);
        }
      } catch {
        const cached = loadCachedWeather();
        if (!cancelled && cached) {
          setWeather({ ...cached, isStaleCache: true });
        }
      }
    })();

    const refreshWeatherId = window.setInterval(() => {
      void fetchIpWeather();
    }, WEATHER_REFRESH_MS);

    // Update browser local clock & day/night cycle every 30s without page reload
    const clockId = window.setInterval(() => {
      setBrowserTime(getBrowserTimeInfo());
    }, 30 * 1000);

    return () => {
      cancelled = true;
      window.clearInterval(refreshWeatherId);
      window.clearInterval(clockId);
    };
  }, [fetchIpWeather]);

  const effectiveCondition = devPreset
    ? devPreset.condition
    : weather?.condition ?? null;
  const effectivePhase = devPreset ? devPreset.phase : browserTime.phase;
  const effectiveCloudCover = devPreset
    ? devPreset.cloudCover
    : weather?.cloudCover ?? 20;
  const effectiveWindSpeed = devPreset
    ? devPreset.windSpeedKmh
    : weather?.windSpeedKmh ?? 8;

  const lighting = useMemo(
    () =>
      computeEnvironmentLighting(
        effectivePhase,
        effectiveCondition,
        effectiveCloudCover
      ),
    [effectivePhase, effectiveCondition, effectiveCloudCover]
  );

  const { scrollYProgress } = useScroll();
  const prevTRef = useRef(0);
  const journeyTRef = useRef(0);
  const idleTimerRef = useRef<number | null>(null);
  const lastStepSoundRef = useRef(0);
  const guidedStopIdxRef = useRef(0);
  const boardingUntilRef = useRef(0);
  const dwellUntilRef = useRef<number | null>(null);
  const openOnArrivalRef = useRef<LocationId | null>(null);
  const programmaticScrollLockRef = useRef(0);
  const lastSpokenStopRef = useRef<LocationId | null>(null);
  const introSpokenRef = useRef(false);

  const [hasStartedJourney, setHasStartedJourney] = useState(Boolean(initialLocationId));
  const [isAutoGuided, setIsAutoGuided] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [journeyCompleted, setJourneyCompleted] = useState(false);
  const [isResettingToStart, setIsResettingToStart] = useState(false);
  const [narration, setNarration] = useState<NarrationState>({
    isSpeaking: false,
    speaker: 'Dhyana',
    caption: WELCOME_STORY_TEXT,
    voiceId: 'dhyana',
  });
  const [scrollT, setScrollT] = useState(0);
  const [isScrolling, setIsScrolling] = useState(false);
  const [scrollDir, setScrollDir] = useState<1 | -1>(1);
  const [actionState, setActionState] = useState<Character3DState>('wave');
  const [nearbyId, setNearbyId] = useState<LocationId | null>(null);
  const [currentLocationId, setCurrentLocationId] = useState<LocationId | null>(null);
  const [isOnBridge, setIsOnBridge] = useState(false);
  const [activeDialogueLoc, setActiveDialogueLoc] = useState<VillageLocation | null>(null);
  const [visitedIds, setVisitedIds] = useState<LocationId[]>([]);
  const [collectedStars, setCollectedStars] = useState<string[]>([]);
  const [soundEnabled, setSoundEnabled] = useState(true);

  useEffect(() => {
    trackPortfolioVisit();
  }, []);

  useEffect(() => {
    if (nearbyId) {
      trackSectionView(nearbyId);
    }
  }, [nearbyId]);

  const markVisited = useCallback((id: LocationId) => {
    setVisitedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }, []);

  const openLocationDialogue = useCallback(
    (loc: VillageLocation) => {
      const wasNew = !visitedIds.includes(loc.id);
      markVisited(loc.id);
      trackSectionView(loc.id);
      setActiveDialogueLoc(loc);
      setCurrentLocationId(loc.id);
      setNearbyId(loc.id);
      setIsScrolling(false);
      setActionState(loc.id === 'education' ? 'read' : 'celebrate');

      if (wasNew) {
        soundEngine.playStarCollect();
      } else {
        soundEngine.playHouseChime();
      }
    },
    [markVisited, visitedIds]
  );

  useEffect(() => {
    soundEngine.startAmbience();
  }, []);

  useEffect(() => {
    soundEngine.setEnabled(soundEnabled);
    voiceNarrator.setEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    return voiceNarrator.subscribe(setNarration);
  }, []);

  useEffect(() => {
    if (sceneReady && !hasStartedJourney && !introSpokenRef.current) {
      introSpokenRef.current = true;
      voiceNarrator.speak(WELCOME_STORY_TEXT, 'dhyana', { queueGestureIfBlocked: true });
    }
  }, [hasStartedJourney, sceneReady]);

  useEffect(() => {
    if (!hasStartedJourney || isResettingToStart || !nearbyId) return;
    if (lastSpokenStopRef.current !== nearbyId) {
      lastSpokenStopRef.current = nearbyId;
      const line = STOP_VOICE_LINES[nearbyId];
      voiceNarrator.speak(line.text, line.voice);
    }
  }, [hasStartedJourney, isResettingToStart, nearbyId]);

  useEffect(() => {
    return () => {
      if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
      soundEngine.teardown();
      voiceNarrator.stop();
    };
  }, []);

  const syncStopsAtT = useCallback((tValue: number) => {
    let closest: VillageLocation | null = null;
    let closestDist = Infinity;
    for (const loc of villageLocations) {
      const stopT = DESTINATIONS_3D[loc.id].scrollT;
      const dist = Math.abs(tValue - stopT);
      if (dist < closestDist) {
        closestDist = dist;
        closest = loc;
      }
    }

    const onBridgeNow = Math.abs(tValue - BRIDGE_INFO.t) < 0.045;
    setIsOnBridge(onBridgeNow);

    if (tValue < 0.04 || onBridgeNow) {
      setCurrentLocationId(null);
      setNearbyId(null);
    } else if (closest) {
      setCurrentLocationId(closest.id);
      setNearbyId(closestDist < 0.045 ? closest.id : null);
    }

    if (tValue < DESTINATIONS_3D.connect.scrollT - 0.055) {
      setJourneyCompleted(false);
    }

    return { closest, closestDist, onBridgeNow };
  }, []);

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    if (performance.now() < programmaticScrollLockRef.current) {
      prevTRef.current = latest;
      return;
    }

    const prev = prevTRef.current;
    const delta = latest - prev;
    prevTRef.current = latest;
    journeyTRef.current = latest;
    setScrollT(latest);

    if (Math.abs(delta) > 0.00025) {
      setHasStartedJourney(true);
      setIsPaused(true);
      openOnArrivalRef.current = null;
      dwellUntilRef.current = null;
      setIsScrolling(true);
      setScrollDir(delta >= 0 ? 1 : -1);

      const now = Date.now();
      if (now - lastStepSoundRef.current > 240) {
        soundEngine.playStep();
        lastStepSoundRef.current = now;
      }
    }

    const { closest, closestDist, onBridgeNow } = syncStopsAtT(latest);

    if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
    idleTimerRef.current = window.setTimeout(() => {
      setIsScrolling(false);
      if (latest >= DESTINATIONS_3D.connect.scrollT - 0.015) {
        setJourneyCompleted(true);
      }
      if (latest < 0.03 || (closest && closestDist < 0.045 && !onBridgeNow)) {
        setActionState('wave');
      } else {
        setActionState('idle');
      }
    }, 190);
  });

  useEffect(() => {
    if (!isResettingToStart || !webGLSupported) return;

    let rafId = 0;
    let lastTs = performance.now();

    const tickReset = (now: number) => {
      const dt = Math.min((now - lastTs) / 1000, 0.06);
      lastTs = now;

      const currentT = journeyTRef.current;
      const speed = prefersReducedMotion ? 3.0 : 0.44;
      const nextT = Math.max(0, currentT - speed * dt);

      journeyTRef.current = nextT;
      prevTRef.current = nextT;
      setScrollT(nextT);
      setScrollDir(-1);
      setIsScrolling(nextT > 0.001);
      syncStopsAtT(nextT);

      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      programmaticScrollLockRef.current = now + 160;
      window.scrollTo({ top: nextT * maxScroll, behavior: 'auto' });

      if (nextT <= 0.0005) {
        journeyTRef.current = 0;
        prevTRef.current = 0;
        setScrollT(0);
        setIsResettingToStart(false);
        setHasStartedJourney(false);
        setJourneyCompleted(false);
        setVisitedIds([]);
        guidedStopIdxRef.current = 0;
        setCurrentLocationId(null);
        setNearbyId(null);
        setIsScrolling(false);
        setScrollDir(1);
        setActionState('wave');
        window.scrollTo({ top: 0, behavior: 'auto' });
        return;
      }

      rafId = window.requestAnimationFrame(tickReset);
    };

    rafId = window.requestAnimationFrame(tickReset);
    return () => window.cancelAnimationFrame(rafId);
  }, [isResettingToStart, prefersReducedMotion, syncStopsAtT, webGLSupported]);

  useEffect(() => {
    if (
      !webGLSupported ||
      !sceneReady ||
      !hasStartedJourney ||
      isResettingToStart ||
      !isAutoGuided ||
      isPaused ||
      activeDialogueLoc
    ) {
      return;
    }

    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - lastTs) / 1000, 0.06);
      lastTs = now;

      if (now < boardingUntilRef.current) {
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      const stopIdx = Math.max(0, Math.min(villageLocations.length - 1, guidedStopIdxRef.current));
      const targetLoc = villageLocations[stopIdx];
      const targetStopT = DESTINATIONS_3D[targetLoc.id].scrollT;
      const currentT = journeyTRef.current;
      const diff = targetStopT - currentT;

      if (Math.abs(diff) > 0.0018) {
        dwellUntilRef.current = null;
        const approachFactor = Math.max(0.28, Math.min(1, Math.abs(diff) / 0.045));
        const speedPerSec = (prefersReducedMotion ? 0.14 : 0.034) * approachFactor;
        const step = Math.min(Math.abs(diff), speedPerSec * dt) * Math.sign(diff);
        const nextT = Math.max(0, Math.min(1, currentT + step));

        journeyTRef.current = nextT;
        prevTRef.current = nextT;
        setScrollDir(diff >= 0 ? 1 : -1);
        setIsScrolling(true);
        setActionState('idle');
        setScrollT(nextT);
        syncStopsAtT(nextT);

        const maxScroll = Math.max(
          1,
          document.documentElement.scrollHeight - window.innerHeight
        );
        programmaticScrollLockRef.current = now + 140;
        window.scrollTo({ top: nextT * maxScroll, behavior: 'auto' });

        if (Date.now() - lastStepSoundRef.current > 290) {
          soundEngine.playStep();
          lastStepSoundRef.current = Date.now();
        }
      } else {
        if (Math.abs(currentT - targetStopT) > 0.0001) {
          journeyTRef.current = targetStopT;
          prevTRef.current = targetStopT;
          setScrollT(targetStopT);
          const maxScroll = Math.max(
            1,
            document.documentElement.scrollHeight - window.innerHeight
          );
          programmaticScrollLockRef.current = now + 140;
          window.scrollTo({ top: targetStopT * maxScroll, behavior: 'auto' });
        }

        setIsScrolling(false);
        setActionState('wave');
        setCurrentLocationId(targetLoc.id);
        setNearbyId(targetLoc.id);

        if (openOnArrivalRef.current === targetLoc.id) {
          openOnArrivalRef.current = null;
          setIsPaused(true);
          openLocationDialogue(targetLoc);
          return;
        }

        if (dwellUntilRef.current === null) {
          dwellUntilRef.current = now + (stopIdx === villageLocations.length - 1 ? 1400 : 6200);
        } else if (now >= dwellUntilRef.current) {
          dwellUntilRef.current = null;
          if (stopIdx < villageLocations.length - 1) {
            guidedStopIdxRef.current = stopIdx + 1;
          } else {
            setIsAutoGuided(false);
            setIsPaused(true);
            setJourneyCompleted(true);
            return;
          }
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [
    activeDialogueLoc,
    hasStartedJourney,
    isAutoGuided,
    isPaused,
    isResettingToStart,
    openLocationDialogue,
    prefersReducedMotion,
    sceneReady,
    syncStopsAtT,
    webGLSupported,
  ]);

  const travelToLocation = useCallback(
    (loc: VillageLocation, openDetailsOnArrival = false) => {
      if (!webGLSupported) {
        openLocationDialogue(loc);
        return;
      }

      setIsResettingToStart(false);
      if (loc.id !== 'connect') {
        setJourneyCompleted(false);
      }
      const idx = villageLocations.findIndex((l) => l.id === loc.id);
      if (idx >= 0) {
        guidedStopIdxRef.current = idx;
      }
      if (!hasStartedJourney) {
        boardingUntilRef.current = performance.now() + (prefersReducedMotion ? 50 : 750);
      }
      setHasStartedJourney(true);
      setActiveDialogueLoc(null);
      setIsAutoGuided(true);
      setIsPaused(false);
      dwellUntilRef.current = null;
      openOnArrivalRef.current = openDetailsOnArrival ? loc.id : null;
    },
    [hasStartedJourney, openLocationDialogue, prefersReducedMotion, webGLSupported]
  );

  useEffect(() => {
    if (!initialLocationId) return;
    const match = villageLocations.find((l) => l.id === initialLocationId);
    if (match) {
      const t = window.setTimeout(() => travelToLocation(match, true), 350);
      return () => window.clearTimeout(t);
    }
  }, [initialLocationId, travelToLocation]);

  const handleReturnToEntrance = useCallback(() => {
    setActiveDialogueLoc(null);
    setJourneyCompleted(false);
    setIsAutoGuided(false);
    setIsPaused(true);
    lastSpokenStopRef.current = null;
    dwellUntilRef.current = null;
    openOnArrivalRef.current = null;
    setIsResettingToStart(true);
    voiceNarrator.speak("Driving back to the village entrance!", 'dhyana');
  }, []);

  const handleRestartJourney = useCallback(() => {
    soundEngine.playPopupChime();
    handleReturnToEntrance();
  }, [handleReturnToEntrance]);

  const handleStartJourney = useCallback(() => {
    soundEngine.playPopupChime();
    setIsResettingToStart(false);
    setJourneyCompleted(false);
    lastSpokenStopRef.current = null;
    setHasStartedJourney(true);
    voiceNarrator.speak("Hello! My name is Dhyana — let's go to my village trail!", 'dhyana');
    setIsAutoGuided(true);
    setIsPaused(false);
    guidedStopIdxRef.current = 0;
    dwellUntilRef.current = null;
    openOnArrivalRef.current = null;
    boardingUntilRef.current = performance.now() + (prefersReducedMotion ? 50 : 750);
  }, [prefersReducedMotion]);

  const handlePreviousHouse = useCallback(() => {
    const refId = nearbyId ?? currentLocationId;
    const curIdx = refId ? villageLocations.findIndex((l) => l.id === refId) : 0;
    const prevIdx = Math.max(0, curIdx - 1);
    travelToLocation(villageLocations[prevIdx], false);
  }, [currentLocationId, nearbyId, travelToLocation]);

  const handleNextHouse = useCallback(() => {
    const refId = nearbyId ?? currentLocationId;
    const curIdx = refId ? villageLocations.findIndex((l) => l.id === refId) : -1;
    const nextIdx = Math.min(villageLocations.length - 1, Math.max(0, curIdx + 1));
    travelToLocation(villageLocations[nextIdx], false);
  }, [currentLocationId, nearbyId, travelToLocation]);

  const handleTogglePause = useCallback(() => {
    const atFinalStop = journeyTRef.current >= DESTINATIONS_3D.connect.scrollT - 0.015;
    if (isPaused || !isAutoGuided) {
      if (atFinalStop) {
        journeyTRef.current = 0;
        prevTRef.current = 0;
        setScrollT(0);
        guidedStopIdxRef.current = 0;
        window.scrollTo({ top: 0, behavior: 'auto' });
      } else {
        const refId = nearbyId ?? currentLocationId;
        const curIdx = refId ? villageLocations.findIndex((l) => l.id === refId) : 0;
        const curStopT = DESTINATIONS_3D[villageLocations[curIdx].id].scrollT;
        if (Math.abs(journeyTRef.current - curStopT) < 0.025 && curIdx < villageLocations.length - 1) {
          guidedStopIdxRef.current = curIdx + 1;
        } else {
          guidedStopIdxRef.current = Math.max(0, curIdx);
        }
      }
      dwellUntilRef.current = null;
      setIsAutoGuided(true);
      setIsPaused(false);
    } else {
      setIsPaused(true);
      setIsScrolling(false);
      dwellUntilRef.current = null;
    }
  }, [currentLocationId, isAutoGuided, isPaused, nearbyId]);

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    soundEngine.setEnabled(next);
  };

  const handleCollectStar = (starId: string) => {
    if (collectedStars.includes(starId)) return;
    setCollectedStars((prev) => [...prev, starId]);
    soundEngine.playStarCollect();
  };

  const activeIdx = activeDialogueLoc
    ? villageLocations.findIndex((l) => l.id === activeDialogueLoc.id)
    : -1;

  return (
    <main className="relative w-full overflow-x-clip bg-[#36A852]">
      {/* Unified Responsive Top HUD (fluid across tiny phones, tablets, landscape & widescreen) */}
      <div className="pointer-events-none fixed top-2 right-2 left-2 z-30 sm:top-3 sm:right-4 sm:left-4 lg:top-4 lg:right-5 lg:left-5">
        <GameProgress
          visitedIds={visitedIds}
          currentLocationId={currentLocationId}
          isOnBridge={isOnBridge}
          soundEnabled={soundEnabled}
          portfolio={portfolio}
          leftSlot={
            <WeatherBadge
              activePreset={devPreset}
              onSelectPreset={setDevPreset}
              onRefreshWeather={() => {
                void fetchIpWeather();
              }}
            />
          }
          onToggleSound={handleToggleSound}
          onSelectLocation={(loc) => travelToLocation(loc, true)}
          onReturnToEntrance={handleReturnToEntrance}
        />
      </div>

      {webGLSupported ? (
        <>
          <VillageLoadingScreen
            visible={!sceneReady}
            villageTitle={portfolio.profile.villageTitle}
            ownerName={portfolio.profile.ownerName}
          />

          <div
            className="fixed inset-0 z-10 h-[100dvh] w-full overflow-hidden"
            style={{ touchAction: 'pan-y' }}
          >
            <Suspense fallback={null}>
              <LazyVillageScene3D
                scrollT={scrollT}
                hasStartedJourney={hasStartedJourney}
                isReturningToStart={isResettingToStart}
                isScrolling={isScrolling}
                scrollDirection={scrollDir}
                actionState={actionState}
                nearbyId={nearbyId}
                activeId={activeDialogueLoc?.id ?? null}
                visitedIds={visitedIds}
                collectedStars={collectedStars}
                isMobile={isMobile}
                reducedMotion={prefersReducedMotion}
                weatherCondition={effectiveCondition ?? 'sunny'}
                windSpeedKmh={effectiveWindSpeed}
                lighting={lighting}
                onSelectLocation={(loc) => travelToLocation(loc, true)}
                onCollectStar={handleCollectStar}
                onCuteChirp={() => soundEngine.playCuteChirp()}
                onStartRide={handleStartJourney}
                onReady={() => setSceneReady(true)}
              />
            </Suspense>
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none relative z-0 min-h-[2800px] h-[360dvh] w-full lg:h-[5400px]"
          />

          {/* Welcome Story Intro & Start Prompt Before Journey Starts */}
          {sceneReady && !hasStartedJourney && !activeDialogueLoc && (
            <div className="pointer-events-none fixed inset-x-3 bottom-3 z-25 flex justify-center pb-[env(safe-area-inset-bottom)] sm:bottom-5">
              <div className="pointer-events-auto w-full max-w-[490px] rounded-2xl border border-[#7C5332]/35 bg-[#FFF9ED]/90 px-4 py-3.5 text-center text-[#3A2416] shadow-[0_16px_42px_rgba(24,14,7,0.28)] backdrop-blur-md sm:px-5 sm:py-4">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#2E7043]/12 px-2.5 py-0.5 text-[10px] font-semibold text-[#245934]">
                  <Volume2
                    className={`h-3 w-3 ${narration.isSpeaking ? 'animate-pulse' : ''}`}
                  />
                  <span>
                    {narration.speaker}: Story Caption
                  </span>
                </div>
                <p className="mt-1.5 font-editorial text-base font-bold tracking-[0.06em] text-[#3A2416] sm:text-xl">
                  WELCOME TO MY VILLAGE
                </p>
                <p className="mt-1 rounded-xl border border-[#7C5332]/15 bg-white/65 px-3 py-2 text-[11px] leading-relaxed text-[#4D301D] sm:text-xs">
                  &ldquo;{narration.voiceId && narration.voiceId !== 'dhyana' ? narration.caption : WELCOME_STORY_TEXT}&rdquo;
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => voiceNarrator.speak(WELCOME_STORY_TEXT, 'dhyana')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#7C5332]/25 bg-white/75 px-3.5 py-2 text-xs font-semibold text-[#4D301D] shadow-sm transition-colors hover:bg-[#F4C542]/25 cursor-pointer"
                  >
                    <Volume2 className="h-3.5 w-3.5 text-[#2E7043]" />
                    <span>Hear Dhyana</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleStartJourney}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#2D6E3E]/35 bg-[#2E7043] px-5 py-2 text-xs font-semibold text-[#FFF9ED] shadow-md transition-all hover:-translate-y-0.5 hover:bg-[#245B35] cursor-pointer sm:text-sm"
                  >
                    <span>Start My Journey</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Unified Non-Overlapping Journey Completion Screen at Final Cottage */}
          {sceneReady &&
            journeyCompleted &&
            !isResettingToStart &&
            !activeDialogueLoc && (
              <div className="pointer-events-none fixed inset-x-2 bottom-2.5 z-30 flex justify-center pb-[env(safe-area-inset-bottom)] sm:bottom-4">
                <div className="pointer-events-auto w-full max-w-[540px] rounded-2xl border border-[#7C5332]/35 bg-[#FFF9ED]/92 px-4 py-3.5 text-center text-[#3A2416] shadow-[0_16px_42px_rgba(24,14,7,0.28)] backdrop-blur-md sm:px-5 sm:py-4">
                  <p className="font-editorial text-lg font-bold tracking-[0.06em] text-[#3A2416] sm:text-xl">
                    JOURNEY COMPLETED!
                  </p>
                  <p className="mt-0.5 text-xs text-[#6B462B] sm:text-sm">
                    &ldquo;You&apos;ve explored my little village. Thank you for coming along!&rdquo;
                  </p>
                  {narration.caption && (
                    <p className="mt-1.5 inline-flex max-w-full items-center gap-1.5 rounded-lg bg-[#367247]/10 px-2.5 py-1 text-[10px] text-[#274B2F] sm:text-[11px]">
                      <Volume2 className={`h-3 w-3 shrink-0 ${narration.isSpeaking ? 'animate-pulse' : ''}`} />
                      <span className="truncate">
                        <strong>{narration.speaker}:</strong> &ldquo;{narration.caption}&rdquo;
                      </span>
                    </p>
                  )}
                  <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={handlePreviousHouse}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#7C5332]/25 bg-white/70 px-3 py-2 text-[11px] font-semibold text-[#3A2416] transition-colors hover:bg-[#F4C542]/25 cursor-pointer"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      <span>Previous</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleRestartJourney}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#2D6E3E]/35 bg-[#2E7043] px-4 py-2 text-xs font-semibold text-[#FFF9ED] shadow-md transition-all hover:-translate-y-0.5 hover:bg-[#245B35] cursor-pointer sm:text-sm"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>Start Journey Again</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openLocationDialogue(villageLocations[villageLocations.length - 1])}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#2D6E3E]/30 bg-[#2E7043]/15 px-3 py-2 text-[11px] font-semibold text-[#235432] transition-colors hover:bg-[#2E7043]/25 cursor-pointer"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>Contact Cottage</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

          {/* Bottom-Center Guided Journey Interface (hidden cleanly during completion screen) */}
          {sceneReady && hasStartedJourney && !isResettingToStart && !journeyCompleted && (
            <BottomJourneyNav
              scrollT={scrollT}
              currentLocationId={currentLocationId}
              nearbyId={nearbyId}
              activeDialogueId={activeDialogueLoc?.id ?? null}
              isOnBridge={isOnBridge}
              isPaused={isPaused}
              isAutoGuided={isAutoGuided}
              narration={narration}
              onPreviousHouse={handlePreviousHouse}
              onNextHouse={handleNextHouse}
              onTogglePause={handleTogglePause}
              onSelectLocation={(loc) => travelToLocation(loc, false)}
              onExploreCurrentHouse={openLocationDialogue}
            />
          )}
        </>
      ) : (
        <WebGLFallbackView
          visitedIds={visitedIds}
          ownerName={portfolio.profile.ownerName}
          onSelectLocation={openLocationDialogue}
        />
      )}

      <CottageDialogueModal
        location={activeDialogueLoc}
        portfolio={portfolio}
        hasPrevious={activeIdx > 0}
        hasNext={activeIdx >= 0 && activeIdx < villageLocations.length - 1}
        onPrevious={() => {
          if (activeIdx > 0) {
            travelToLocation(villageLocations[activeIdx - 1], true);
          }
        }}
        onNext={() => {
          if (activeIdx >= 0 && activeIdx < villageLocations.length - 1) {
            travelToLocation(villageLocations[activeIdx + 1], true);
          }
        }}
        onClose={() => {
          setActiveDialogueLoc(null);
          setActionState('idle');
        }}
      />
    </main>
  );
}
