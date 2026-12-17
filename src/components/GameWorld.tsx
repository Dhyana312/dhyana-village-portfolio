import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useMotionValueEvent, useReducedMotion, useScroll } from 'framer-motion';
import { villageLocations, type LocationId, type VillageLocation } from '../data/houses';
import { BRIDGE_INFO, DESTINATIONS_3D } from '../data/world3d';
import type { Character3DState } from '../characters/DhyanaCharacter3D';
import { CottageDialogueModal } from '../cottages/CottageDialogueModal';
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
  const idleTimerRef = useRef<number | null>(null);
  const lastStepSoundRef = useRef(0);
  const pendingTargetRef = useRef<{ loc: VillageLocation; targetY: number } | null>(null);
  const pendingTimeoutRef = useRef<number | null>(null);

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
  }, [soundEnabled]);

  useEffect(() => {
    return () => {
      if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
      if (pendingTimeoutRef.current) window.clearTimeout(pendingTimeoutRef.current);
      soundEngine.teardown();
    };
  }, []);

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    const prev = prevTRef.current;
    const delta = latest - prev;
    prevTRef.current = latest;
    setScrollT(latest);

    if (Math.abs(delta) > 0.0002) {
      setIsScrolling(true);
      setScrollDir(delta >= 0 ? 1 : -1);

      const now = Date.now();
      if (now - lastStepSoundRef.current > 230) {
        soundEngine.playStep();
        lastStepSoundRef.current = now;
      }
    }

    let closest: VillageLocation | null = null;
    let closestDist = Infinity;
    for (const loc of villageLocations) {
      const stopT = DESTINATIONS_3D[loc.id].scrollT;
      const dist = Math.abs(latest - stopT);
      if (dist < closestDist) {
        closestDist = dist;
        closest = loc;
      }
    }

    const onBridgeNow = Math.abs(latest - BRIDGE_INFO.t) < 0.045;
    setIsOnBridge(onBridgeNow);

    if (latest < 0.05 || onBridgeNow) {
      setCurrentLocationId(null);
      setNearbyId(null);
    } else if (closest) {
      setCurrentLocationId(closest.id);
      setNearbyId(closestDist < 0.05 ? closest.id : null);
    }

    if (pendingTargetRef.current) {
      const { loc, targetY } = pendingTargetRef.current;
      if (Math.abs(window.scrollY - targetY) <= 20) {
        pendingTargetRef.current = null;
        if (pendingTimeoutRef.current) {
          window.clearTimeout(pendingTimeoutRef.current);
          pendingTimeoutRef.current = null;
        }
        openLocationDialogue(loc);
      }
    }

    if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
    idleTimerRef.current = window.setTimeout(() => {
      setIsScrolling(false);
      if (latest < 0.03) {
        setActionState('wave');
      } else if (closest && closestDist < 0.05 && !onBridgeNow) {
        setActionState('wave');
      } else {
        setActionState('idle');
      }
    }, 190);
  });

  const travelToLocation = useCallback(
    (loc: VillageLocation) => {
      if (!webGLSupported) {
        openLocationDialogue(loc);
        return;
      }

      setActiveDialogueLoc(null);
      const targetT = DESTINATIONS_3D[loc.id].scrollT;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const targetY = Math.round(targetT * maxScroll);

      if (Math.abs(window.scrollY - targetY) <= 20 || prefersReducedMotion) {
        window.scrollTo({ top: targetY, behavior: 'auto' });
        openLocationDialogue(loc);
        return;
      }

      pendingTargetRef.current = { loc, targetY };
      if (pendingTimeoutRef.current) window.clearTimeout(pendingTimeoutRef.current);

      pendingTimeoutRef.current = window.setTimeout(() => {
        if (pendingTargetRef.current?.loc.id === loc.id) {
          pendingTargetRef.current = null;
          openLocationDialogue(loc);
        }
      }, 1450);

      window.scrollTo({ top: targetY, behavior: 'smooth' });
    },
    [openLocationDialogue, prefersReducedMotion, webGLSupported]
  );

  useEffect(() => {
    if (!initialLocationId) return;
    const match = villageLocations.find((l) => l.id === initialLocationId);
    if (match) {
      const t = window.setTimeout(() => travelToLocation(match), 350);
      return () => window.clearTimeout(t);
    }
  }, [initialLocationId, travelToLocation]);

  const handleReturnToEntrance = useCallback(() => {
    setActiveDialogueLoc(null);
    setScrollDir(-1);
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  }, [prefersReducedMotion]);

  const handleStartRide = useCallback(() => {
    soundEngine.playPopupChime();
    travelToLocation(villageLocations[0]);
  }, [travelToLocation]);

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
          onSelectLocation={travelToLocation}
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
                onSelectLocation={travelToLocation}
                onCollectStar={handleCollectStar}
                onCuteChirp={() => soundEngine.playCuteChirp()}
                onStartRide={handleStartRide}
                onReady={() => setSceneReady(true)}
              />
            </Suspense>
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none relative z-0 min-h-[2800px] h-[360dvh] w-full lg:h-[5400px]"
          />

          {scrollT < 0.025 && !activeDialogueLoc && sceneReady && (
            <div className="pointer-events-none fixed bottom-3 left-1/2 z-20 w-fit max-w-[calc(100%-1.5rem)] -translate-x-1/2 pb-[env(safe-area-inset-bottom)] sm:bottom-5">
              <button
                type="button"
                onClick={handleStartRide}
                className="rpg-hud-pill pointer-events-auto animate-prompt-bounce px-3 py-1.5 text-center transition-colors hover:bg-[#F4C542] cursor-pointer sm:px-4 sm:py-2"
              >
                <span className="whitespace-nowrap font-pixel-label text-[7px] leading-relaxed text-[#493323] sm:text-[8px] lg:text-[9px]">
                  {isMobile
                    ? '🚗 TAP CAR OR SWIPE TO RIDE · TAP COTTAGE'
                    : '🚗 CLICK CAR OR SCROLL TO RIDE · CLICK ANY COTTAGE'}
                </span>
              </button>
            </div>
          )}

          {scrollT >= 0.88 && !activeDialogueLoc && sceneReady && (
            <div className="pointer-events-none fixed bottom-3 left-1/2 z-20 w-fit max-w-[calc(100%-1.5rem)] -translate-x-1/2 pb-[env(safe-area-inset-bottom)] sm:bottom-5">
              <button
                type="button"
                onClick={handleReturnToEntrance}
                className="pixel-btn pointer-events-auto bg-[#F4C542] px-4 py-2 text-xs font-bold text-[#493323] hover:bg-[#F47745] hover:text-[#FFF2D5]"
              >
                <span>🚗 Return Car to Starting</span>
              </button>
            </div>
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
            travelToLocation(villageLocations[activeIdx - 1]);
          }
        }}
        onNext={() => {
          if (activeIdx >= 0 && activeIdx < villageLocations.length - 1) {
            travelToLocation(villageLocations[activeIdx + 1]);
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
