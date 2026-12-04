import { type DayPhase, type WeatherCondition } from '../utils/timePhase.ts';

export interface ApproximateIpLocation {
  latitude: number;
  longitude: number;
  city: string;
  region?: string;
}

export interface VillageWeatherData {
  temperatureC: number;
  apparentTemperatureC: number;
  weatherCode: number;
  condition: WeatherCondition;
  isDay: boolean;
  precipitationMm: number;
  rainMm: number;
  snowfallCm: number;
  cloudCover: number;
  windSpeedKmh: number;
  location: ApproximateIpLocation;
  fetchedAtMs: number;
  isStaleCache?: boolean;
}

const WEATHER_CACHE_KEY = 'dhyana_village_ip_weather_cache_v2';
export const WEATHER_REFRESH_MS = 15 * 60 * 1000;

/**
 * Maps Open-Meteo WMO weather interpretation codes to Village weather states.
 */
export function mapWmoCodeToCondition(
  code: number,
  rainMm = 0,
  snowfallCm = 0
): WeatherCondition {
  if (code >= 95) return 'thunderstorm';
  if (snowfallCm > 0 || (code >= 71 && code <= 77) || code === 85 || code === 86) {
    return 'snow';
  }
  if (rainMm > 0 || (code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
    return 'rain';
  }
  if (code === 45 || code === 48) return 'fog';
  if (code === 3) return 'cloudy';
  if (code === 1 || code === 2) return 'partly-cloudy';
  return 'sunny';
}

export function getConditionLabel(
  condition: WeatherCondition,
  phase: DayPhase
): string {
  switch (condition) {
    case 'sunny':
      return phase === 'night' || phase === 'evening' ? 'Clear Night' : 'Sunny';
    case 'partly-cloudy':
      return 'Partly Cloudy';
    case 'cloudy':
      return 'Cloudy';
    case 'rain':
      return 'Rainy';
    case 'thunderstorm':
      return 'Thunderstorm';
    case 'fog':
      return 'Foggy';
    case 'snow':
      return 'Snowy';
  }
}

export interface WeatherDeps {
  fetchFn?: typeof fetch;
  now?: () => Date;
}

/**
 * Resolves approximate visitor city/region strictly via IP-based geolocation.
 * Never requests browser GPS / location permission and never invents a fallback city.
 */
export async function resolveApproximateIpLocation(
  deps: WeatherDeps = {}
): Promise<ApproximateIpLocation | null> {
  const fetchFn = deps.fetchFn ?? fetch;

  try {
    const ipRes = await fetchFn('https://ipapi.co/json/');
    if (ipRes.ok) {
      const ipData = (await ipRes.json()) as {
        latitude?: number;
        longitude?: number;
        city?: string;
        region?: string;
        error?: boolean;
      };
      if (
        !ipData.error &&
        typeof ipData.latitude === 'number' &&
        typeof ipData.longitude === 'number'
      ) {
        return {
          latitude: ipData.latitude,
          longitude: ipData.longitude,
          city: ipData.city || ipData.region || 'Nearby Area',
          region: ipData.region,
        };
      }
    }
  } catch {
    // Try secondary IP endpoint
  }

  try {
    const ipWhoRes = await fetchFn('https://ipwho.is/');
    if (ipWhoRes.ok) {
      const data = (await ipWhoRes.json()) as {
        success?: boolean;
        latitude?: number;
        longitude?: number;
        city?: string;
        region?: string;
      };
      if (
        data.success !== false &&
        typeof data.latitude === 'number' &&
        typeof data.longitude === 'number'
      ) {
        return {
          latitude: data.latitude,
          longitude: data.longitude,
          city: data.city || data.region || 'Nearby Area',
          region: data.region,
        };
      }
    }
  } catch {
    // IP detection unavailable
  }

  return null;
}

interface OpenMeteoResponse {
  current?: {
    temperature_2m?: number;
    apparent_temperature?: number;
    is_day?: number;
    precipitation?: number;
    rain?: number;
    snowfall?: number;
    weather_code?: number;
    cloud_cover?: number;
    wind_speed_10m?: number;
  };
}

export async function fetchOpenMeteoWeather(
  location: ApproximateIpLocation,
  deps: WeatherDeps = {}
): Promise<VillageWeatherData> {
  const fetchFn = deps.fetchFn ?? fetch;
  const nowFn = deps.now ?? (() => new Date());

  const url =
    `https://api.open-meteo.com/v1/forecast` +
    `?latitude=${encodeURIComponent(location.latitude)}` +
    `&longitude=${encodeURIComponent(location.longitude)}` +
    `&current=temperature_2m,apparent_temperature,is_day,precipitation,rain,snowfall,weather_code,cloud_cover,wind_speed_10m` +
    `&timezone=auto`;

  const response = await fetchFn(url);
  if (!response.ok) {
    throw new Error(`Open-Meteo HTTP ${response.status}`);
  }

  const json = (await response.json()) as OpenMeteoResponse;
  if (!json.current) {
    throw new Error('Open-Meteo payload missing current weather');
  }

  const weatherCode = json.current.weather_code ?? 0;
  const rainMm = json.current.rain ?? 0;
  const snowfallCm = json.current.snowfall ?? 0;

  return {
    temperatureC: Math.round(json.current.temperature_2m ?? 0),
    apparentTemperatureC: Math.round(json.current.apparent_temperature ?? 0),
    weatherCode,
    condition: mapWmoCodeToCondition(weatherCode, rainMm, snowfallCm),
    isDay: (json.current.is_day ?? 1) === 1,
    precipitationMm: json.current.precipitation ?? 0,
    rainMm,
    snowfallCm,
    cloudCover: json.current.cloud_cover ?? 0,
    windSpeedKmh: json.current.wind_speed_10m ?? 0,
    location,
    fetchedAtMs: nowFn().getTime(),
  };
}

export function saveCachedWeather(data: VillageWeatherData): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(data));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function loadCachedWeather(): VillageWeatherData | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(WEATHER_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as VillageWeatherData;
    if (!parsed || typeof parsed.temperatureC !== 'number') return null;
    return parsed;
  } catch {
    return null;
  }
}

