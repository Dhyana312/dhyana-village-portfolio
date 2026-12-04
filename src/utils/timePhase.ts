export type WeatherCondition =
  | 'sunny'
  | 'partly-cloudy'
  | 'cloudy'
  | 'rain'
  | 'thunderstorm'
  | 'fog'
  | 'snow';

export type DayPhase =
  | 'sunrise'
  | 'morning'
  | 'afternoon'
  | 'sunset'
  | 'evening'
  | 'night';

export interface BrowserTimeInfo {
  timezone: string;
  localMinutes: number;
  formattedTime: string;
  phase: DayPhase;
}

export interface EnvironmentLighting {
  phase: DayPhase;
  skyColor: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  sunColor: string;
  sunIntensity: number;
  hemiSkyColor: string;
  hemiGroundColor: string;
  hemiIntensity: number;
  sunPosition: [number, number, number];
  windowGlow: number;
  lanternGlow: number;
  starsOpacity: number;
  moonOpacity: number;
  firefliesOpacity: number;
  cloudTint: string;
  cloudOpacity: number;
  wetness: number;
}

/**
 * Automatically detects the visitor's browser local timezone and clock using
 * JavaScript's Date + Intl API — no location permission required.
 */
export function getBrowserTimeInfo(now: Date = new Date()): BrowserTimeInfo {
  const timezone =
    typeof Intl !== 'undefined'
      ? Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local Time'
      : 'Local Time';

  const localMinutes = now.getHours() * 60 + now.getMinutes();
  const formattedTime = new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  }).format(now);

  return {
    timezone,
    localMinutes,
    formattedTime,
    phase: determineDayPhaseFromClock(localMinutes),
  };
}

/**
 * Exact visitor local clock mapping:
 * - 5 AM – 8 AM: Sunrise and morning
 * - 8 AM – 12 PM: Bright morning
 * - 12 PM – 4 PM: Afternoon
 * - 4 PM – 6 PM: Golden sunset
 * - 6 PM – 8 PM: Evening
 * - 8 PM – 5 AM: Night
 */
export function determineDayPhaseFromClock(localMinutes: number): DayPhase {
  const mins = ((localMinutes % 1440) + 1440) % 1440;
  if (mins >= 5 * 60 && mins < 8 * 60) return 'sunrise';
  if (mins >= 8 * 60 && mins < 12 * 60) return 'morning';
  if (mins >= 12 * 60 && mins < 16 * 60) return 'afternoon';
  if (mins >= 16 * 60 && mins < 18 * 60) return 'sunset';
  if (mins >= 18 * 60 && mins < 20 * 60) return 'evening';
  return 'night';
}

export function getPhaseDisplayLabel(phase: DayPhase): string {
  switch (phase) {
    case 'sunrise':
      return 'Sunrise';
    case 'morning':
      return 'Morning';
    case 'afternoon':
      return 'Afternoon';
    case 'sunset':
      return 'Golden Sunset';
    case 'evening':
      return 'Evening';
    case 'night':
      return 'Night';
  }
}

function mixHex(hexA: string, hexB: string, t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const r = Math.round(((a >> 16) & 255) * (1 - clamped) + ((b >> 16) & 255) * clamped);
  const g = Math.round(((a >> 8) & 255) * (1 - clamped) + ((b >> 8) & 255) * clamped);
  const bl = Math.round((a & 255) * (1 - clamped) + (b & 255) * clamped);
  return `#${((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1)}`;
}

/**
 * Computes cohesive 3D lighting, sky, fog, lantern glow, stars, fireflies, and road wetness
 * from the visitor's local clock phase and optional IP-based weather condition.
 */
export function computeEnvironmentLighting(
  phase: DayPhase,
  condition: WeatherCondition | null,
  cloudCover = 20
): EnvironmentLighting {
  let skyColor = '#8AD4EB';
  let fogColor = '#BBE8F6';
  let sunColor = '#FFF6DF';
  let sunIntensity = 1.75;
  let hemiSkyColor = '#9EE2F7';
  let hemiGroundColor = '#21833C';
  let hemiIntensity = 0.95;
  let sunPosition: [number, number, number] = [24, 34, 18];
  let windowGlow = 0.35;
  let lanternGlow = 0.2;
  let starsOpacity = 0;
  let moonOpacity = 0;
  let firefliesOpacity = 0;

  switch (phase) {
    case 'sunrise':
      skyColor = '#F4A688';
      fogColor = '#F8C9AE';
      sunColor = '#FFD39A';
      sunIntensity = 1.3;
      hemiSkyColor = '#F9C49A';
      hemiGroundColor = '#21833C';
      hemiIntensity = 0.86;
      sunPosition = [34, 14, 12];
      windowGlow = 0.65;
      lanternGlow = 0.6;
      break;
    case 'morning':
      skyColor = '#7FD1EC';
      fogColor = '#BEEBFA';
      sunColor = '#FFF8E6';
      sunIntensity = 1.7;
      hemiSkyColor = '#A5E5F9';
      hemiGroundColor = '#299546';
      hemiIntensity = 0.98;
      sunPosition = [28, 28, 20];
      windowGlow = 0.25;
      lanternGlow = 0.15;
      break;
    case 'afternoon':
      skyColor = '#8AD4EB';
      fogColor = '#BBE8F6';
      sunColor = '#FFF6DF';
      sunIntensity = 1.82;
      hemiSkyColor = '#9EE2F7';
      hemiGroundColor = '#21833C';
      hemiIntensity = 1.0;
      sunPosition = [18, 38, 18];
      windowGlow = 0.25;
      lanternGlow = 0.15;
      break;
    case 'sunset':
      skyColor = '#E67FA0';
      fogColor = '#F2A47E';
      sunColor = '#FF9C66';
      sunIntensity = 1.32;
      hemiSkyColor = '#C483C9';
      hemiGroundColor = '#216A36';
      hemiIntensity = 0.82;
      sunPosition = [-32, 12, 8];
      windowGlow = 0.95;
      lanternGlow = 0.95;
      starsOpacity = 0.25;
      break;
    case 'evening':
      skyColor = '#3A4A82';
      fogColor = '#4F5E94';
      sunColor = '#96B2F0';
      sunIntensity = 0.62;
      hemiSkyColor = '#5668A8';
      hemiGroundColor = '#164A26';
      hemiIntensity = 0.58;
      sunPosition = [-22, 22, -10];
      windowGlow = 1.35;
      lanternGlow = 1.35;
      starsOpacity = 0.65;
      moonOpacity = 0.7;
      firefliesOpacity = 0.75;
      break;
    case 'night':
      skyColor = '#162244';
      fogColor = '#1D2D59';
      sunColor = '#BFD7FF';
      sunIntensity = 0.45;
      hemiSkyColor = '#2B4075';
      hemiGroundColor = '#0F331B';
      hemiIntensity = 0.48;
      sunPosition = [-18, 30, -14];
      windowGlow = 1.55;
      lanternGlow = 1.55;
      starsOpacity = 1;
      moonOpacity = 1;
      firefliesOpacity = 1;
      break;
  }

  let fogNear = 62;
  let fogFar = 155;
  let cloudTint = '#FFFDF8';
  let cloudOpacity = phase === 'night' ? 0.22 : Math.max(0.28, cloudCover / 140);
  let wetness = 0;

  if (condition === 'partly-cloudy') {
    cloudOpacity = Math.max(0.65, cloudCover / 100);
    sunIntensity *= 0.9;
  } else if (condition === 'cloudy') {
    skyColor = mixHex(skyColor, '#9FB2C0', phase === 'night' ? 0.3 : 0.62);
    fogColor = mixHex(fogColor, '#B4C3CE', phase === 'night' ? 0.3 : 0.65);
    sunIntensity *= 0.62;
    hemiIntensity *= 0.85;
    cloudTint = '#DCE4EA';
    cloudOpacity = 0.88;
  } else if (condition === 'rain') {
    skyColor = mixHex(skyColor, '#6C8397', phase === 'night' ? 0.35 : 0.72);
    fogColor = mixHex(fogColor, '#8297A8', phase === 'night' ? 0.35 : 0.75);
    sunIntensity *= 0.48;
    hemiIntensity *= 0.82;
    fogNear = 36;
    fogFar = 112;
    cloudTint = '#96A6B4';
    cloudOpacity = 0.92;
    wetness = 0.85;
    windowGlow = Math.max(windowGlow, 1.0);
    lanternGlow = Math.max(lanternGlow, 1.0);
    starsOpacity *= 0.15;
  } else if (condition === 'thunderstorm') {
    skyColor = mixHex(skyColor, '#394659', 0.8);
    fogColor = mixHex(fogColor, '#49586E', 0.8);
    sunIntensity *= 0.35;
    hemiIntensity *= 0.68;
    fogNear = 28;
    fogFar = 95;
    cloudTint = '#596778';
    cloudOpacity = 0.96;
    wetness = 1.0;
    windowGlow = Math.max(windowGlow, 1.3);
    lanternGlow = Math.max(lanternGlow, 1.35);
    starsOpacity = 0;
  } else if (condition === 'fog') {
    skyColor = mixHex(skyColor, '#CBD8DE', phase === 'night' ? 0.25 : 0.78);
    fogColor = mixHex(fogColor, '#DCE6EA', phase === 'night' ? 0.25 : 0.85);
    sunIntensity *= 0.65;
    fogNear = 12;
    fogFar = 64;
    cloudTint = '#E8EEF0';
    cloudOpacity = 0.75;
    starsOpacity *= 0.2;
  } else if (condition === 'snow') {
    skyColor = mixHex(skyColor, '#CBE0EC', phase === 'night' ? 0.2 : 0.65);
    fogColor = mixHex(fogColor, '#DFECF4', phase === 'night' ? 0.2 : 0.72);
    sunColor = '#EDF7FF';
    sunIntensity *= 0.78;
    hemiSkyColor = mixHex(hemiSkyColor, '#D9EEFF', 0.55);
    fogNear = 28;
    fogFar = 105;
    cloudTint = '#F2F7FA';
    cloudOpacity = 0.88;
    starsOpacity *= 0.25;
  }

  return {
    phase,
    skyColor,
    fogColor,
    fogNear,
    fogFar,
    sunColor,
    sunIntensity,
    hemiSkyColor,
    hemiGroundColor,
    hemiIntensity,
    sunPosition,
    windowGlow,
    lanternGlow,
    starsOpacity,
    moonOpacity,
    firefliesOpacity,
    cloudTint,
    cloudOpacity,
    wetness,
  };
}

