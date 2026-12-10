import { useState } from 'react';
import { FlaskConical, RefreshCw } from 'lucide-react';
import {
  getConditionLabel,
  type VillageWeatherData,
} from '../services/weatherService';
import {
  getPhaseDisplayLabel,
  type BrowserTimeInfo,
  type DayPhase,
  type WeatherCondition,
} from '../utils/timePhase';

export interface DevWeatherPreset {
  id: string;
  label: string;
  condition: WeatherCondition;
  conditionLabel: string;
  phase: DayPhase;
  temperatureC: number;
  cloudCover: number;
  windSpeedKmh: number;
}

const DEV_WEATHER_PRESETS: DevWeatherPreset[] = [
  {
    id: 'sunny-morning',
    label: 'Sunny morning',
    condition: 'sunny',
    conditionLabel: 'Sunny',
    phase: 'morning',
    temperatureC: 27,
    cloudCover: 12,
    windSpeedKmh: 9,
  },
  {
    id: 'rainy-afternoon',
    label: 'Rainy afternoon',
    condition: 'rain',
    conditionLabel: 'Rainy',
    phase: 'afternoon',
    temperatureC: 17,
    cloudCover: 88,
    windSpeedKmh: 22,
  },
  {
    id: 'cloudy-evening',
    label: 'Cloudy evening',
    condition: 'cloudy',
    conditionLabel: 'Cloudy',
    phase: 'evening',
    temperatureC: 20,
    cloudCover: 92,
    windSpeedKmh: 14,
  },
  {
    id: 'clear-night',
    label: 'Clear night',
    condition: 'sunny',
    conditionLabel: 'Clear Night',
    phase: 'night',
    temperatureC: 22,
    cloudCover: 8,
    windSpeedKmh: 6,
  },
  {
    id: 'foggy-morning',
    label: 'Foggy morning',
    condition: 'fog',
    conditionLabel: 'Foggy',
    phase: 'morning',
    temperatureC: 14,
    cloudCover: 75,
    windSpeedKmh: 5,
  },
  {
    id: 'thunderstorm',
    label: 'Thunderstorm',
    condition: 'thunderstorm',
    conditionLabel: 'Thunderstorm',
    phase: 'evening',
    temperatureC: 19,
    cloudCover: 98,
    windSpeedKmh: 34,
  },
];

function getPhaseIcon(phase: DayPhase): string {
  if (phase === 'night' || phase === 'evening') return '🌙';
  if (phase === 'sunrise' || phase === 'sunset') return '🌅';
  return '☀️';
}

function getWeatherIcon(condition: WeatherCondition | null, phase: DayPhase): string {
  if (!condition) return getPhaseIcon(phase);
  switch (condition) {
    case 'sunny':
      return getPhaseIcon(phase);
    case 'partly-cloudy':
      return phase === 'night' || phase === 'evening' ? '☁️' : '⛅';
    case 'cloudy':
      return '☁️';
    case 'rain':
      return '🌧️';
    case 'thunderstorm':
      return '⛈️';
    case 'fog':
      return '🌫️';
    case 'snow':
      return '❄️';
  }
}

interface WeatherBadgeProps {
  browserTime: BrowserTimeInfo;
  weather: VillageWeatherData | null;
  activePreset: DevWeatherPreset | null;
  onSelectPreset: (preset: DevWeatherPreset | null) => void;
  onRefreshWeather: () => void;
}

export function WeatherBadge({
  browserTime,
  weather,
  activePreset,
  onSelectPreset,
  onRefreshWeather,
}: WeatherBadgeProps) {
  const [devOpen, setDevOpen] = useState(false);

  const showDevTools =
    import.meta.env.DEV ||
    (typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('devWeather') === '1');

  const displayCond = activePreset
    ? activePreset.condition
    : weather?.condition ?? null;
  const displayPhase = activePreset ? activePreset.phase : browserTime.phase;
  const conditionLabel = activePreset
    ? activePreset.conditionLabel
    : weather
      ? getConditionLabel(weather.condition, browserTime.phase)
      : null;

  const tooltipText = activePreset
    ? `Developer preview active: ${activePreset.label}`
    : weather
      ? `Local time: ${browserTime.formattedTime} (${browserTime.timezone}) · Approximate IP weather location: ~${weather.location.city}`
      : `Local time: ${browserTime.formattedTime} (${browserTime.timezone}) · Weather data unavailable`;

  return (
    <div className="pointer-events-none relative z-30 flex min-w-0 max-w-full flex-col items-start gap-1">
      {/* Compact Cream & Wood Local Time / Approximate Weather Pill */}
      <div
        title={tooltipText}
        className="rpg-hud-pill pointer-events-auto inline-flex max-w-full items-center gap-1 px-2 py-1 text-[10px] font-bold text-[#493323] sm:gap-2 sm:px-3 sm:py-1.5 sm:text-xs"
      >
        <span aria-hidden="true" className="shrink-0 text-xs leading-none sm:text-sm">
          {getWeatherIcon(displayCond, displayPhase)}
        </span>

        {activePreset ? (
          <span className="truncate">
            {activePreset.temperatureC}°C{' '}
            <span className="hidden sm:inline">
              <span className="text-[#8B542F]">|</span> {conditionLabel}{' '}
              <span className="text-[#8B542F]">|</span> Dev Preview
            </span>
            <span className="sm:hidden">· Dev</span>
          </span>
        ) : weather && conditionLabel ? (
          <span className="truncate">
            {weather.temperatureC}°C{' '}
            <span className="hidden sm:inline">
              <span className="text-[#8B542F]">|</span> {conditionLabel}{' '}
              <span className="text-[#8B542F]">|</span>{' '}
            </span>
            <span className="sm:hidden text-[#8B542F]">· </span>
            ~{weather.location.city}
          </span>
        ) : (
          <span className="truncate">
            <span className="hidden sm:inline">{getPhaseDisplayLabel(browserTime.phase)} | </span>
            {browserTime.formattedTime}
          </span>
        )}

        {weather?.isStaleCache && !activePreset && (
          <span className="rounded bg-[#F4C542]/50 px-1 text-[10px] text-[#493323]">
            Cached
          </span>
        )}
      </div>

      {/* Developer-Only Testing Preview (hidden from normal visitors) */}
      {showDevTools && (
        <div className="pointer-events-auto relative">
          <button
            type="button"
            onClick={() => setDevOpen((o) => !o)}
            className="inline-flex items-center gap-1 rounded border-2 border-[#493323] bg-[#FFF2D5]/95 px-2 py-1 text-[10px] font-bold text-[#8B542F] shadow-[2px_2px_0_#493323] hover:bg-[#F4C542] hover:text-[#493323] cursor-pointer"
          >
            <FlaskConical className="h-3 w-3" />
            <span>{activePreset ? `Dev: ${activePreset.label}` : 'Dev Weather'}</span>
          </button>

          {devOpen && (
            <div className="rpg-panel absolute left-0 mt-1.5 w-52 max-w-[calc(100vw-1.5rem)] p-2">
              <div className="mb-1.5 flex items-center justify-between border-b border-[#493323]/20 pb-1">
                <span className="font-pixel-label text-[7px] text-[#8B542F]">
                  DEV PREVIEW
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onSelectPreset(null);
                    onRefreshWeather();
                    setDevOpen(false);
                  }}
                  className="inline-flex items-center gap-1 text-[10px] font-bold text-[#21833C] hover:underline cursor-pointer"
                >
                  <RefreshCw className="h-2.5 w-2.5" />
                  Live
                </button>
              </div>

              <div className="space-y-1">
                {DEV_WEATHER_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      onSelectPreset(preset);
                      setDevOpen(false);
                    }}
                    className={`block w-full rounded px-2 py-1 text-left text-[11px] font-semibold cursor-pointer ${
                      activePreset?.id === preset.id
                        ? 'bg-[#36A852] text-[#FFF2D5]'
                        : 'text-[#493323] hover:bg-[#F4C542]/40'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
