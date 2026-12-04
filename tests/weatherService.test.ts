import test from 'node:test';
import assert from 'node:assert/strict';
import {
  fetchOpenMeteoWeather,
  getConditionLabel,
  mapWmoCodeToCondition,
  resolveApproximateIpLocation,
} from '../src/services/weatherService.ts';
import {
  computeEnvironmentLighting,
  determineDayPhaseFromClock,
  getBrowserTimeInfo,
} from '../src/utils/timePhase.ts';

test('IP-based geolocation resolves approximate city without GPS permission', async () => {
  const mockFetch = (async () => ({
    ok: true,
    json: async () => ({
      latitude: 18.5204,
      longitude: 73.8567,
      city: 'Pune',
      region: 'Maharashtra',
    }),
  })) as unknown as typeof fetch;

  const loc = await resolveApproximateIpLocation({ fetchFn: mockFetch });
  assert.ok(loc);
  assert.equal(loc.city, 'Pune');
  assert.equal(loc.latitude, 18.5204);
});

test('IP geolocation failure returns null without inventing Vadodara or fake weather', async () => {
  const mockFetch = (async () => {
    throw new Error('Network unreachable');
  }) as unknown as typeof fetch;

  const loc = await resolveApproximateIpLocation({ fetchFn: mockFetch });
  assert.equal(loc, null);
});

test('Open-Meteo weather detection parses forecast response and API failure throws cleanly', async () => {
  const mockFetch = (async () => ({
    ok: true,
    json: async () => ({
      current: {
        temperature_2m: 16.6,
        apparent_temperature: 15.2,
        is_day: 1,
        precipitation: 2.1,
        rain: 2.1,
        snowfall: 0,
        weather_code: 63,
        cloud_cover: 90,
        wind_speed_10m: 19,
      },
    }),
  })) as unknown as typeof fetch;

  const weather = await fetchOpenMeteoWeather(
    { latitude: 51.5, longitude: -0.12, city: 'London' },
    { fetchFn: mockFetch, now: () => new Date('2026-12-04T13:00:00Z') }
  );

  assert.equal(weather.temperatureC, 17);
  assert.equal(weather.condition, 'rain');
  assert.equal(getConditionLabel(weather.condition, 'afternoon'), 'Rainy');

  const failingFetch = (async () => ({ ok: false, status: 503 })) as unknown as typeof fetch;
  await assert.rejects(() =>
    fetchOpenMeteoWeather(
      { latitude: 51.5, longitude: -0.12, city: 'London' },
      { fetchFn: failingFetch }
    )
  );
});

test('Exact local clock ranges (5-8, 8-12, 12-4, 4-6, 6-8, 8-5) & Date/Intl detection work cleanly', () => {
  // 5 AM - 8 AM: Sunrise and morning
  assert.equal(determineDayPhaseFromClock(5 * 60), 'sunrise');
  assert.equal(determineDayPhaseFromClock(7 * 60 + 59), 'sunrise');
  // 8 AM - 12 PM: Bright morning
  assert.equal(determineDayPhaseFromClock(8 * 60), 'morning');
  assert.equal(determineDayPhaseFromClock(11 * 60 + 59), 'morning');
  // 12 PM - 4 PM: Afternoon
  assert.equal(determineDayPhaseFromClock(12 * 60), 'afternoon');
  assert.equal(determineDayPhaseFromClock(15 * 60 + 59), 'afternoon');
  // 4 PM - 6 PM: Golden sunset
  assert.equal(determineDayPhaseFromClock(16 * 60), 'sunset');
  assert.equal(determineDayPhaseFromClock(17 * 60 + 59), 'sunset');
  // 6 PM - 8 PM: Evening
  assert.equal(determineDayPhaseFromClock(18 * 60), 'evening');
  assert.equal(determineDayPhaseFromClock(19 * 60 + 59), 'evening');
  // 8 PM - 5 AM: Night
  assert.equal(determineDayPhaseFromClock(20 * 60), 'night');
  assert.equal(determineDayPhaseFromClock(23 * 60 + 30), 'night');
  assert.equal(determineDayPhaseFromClock(4 * 60 + 59), 'night');

  const info = getBrowserTimeInfo(new Date(2026, 11, 4, 21, 15));
  assert.equal(info.phase, 'night');
  assert.equal(info.localMinutes, 21 * 60 + 15);
  assert.ok(info.timezone.length > 0);

  // Day/night lighting works even when weather condition is null
  const nightLighting = computeEnvironmentLighting('night', null);
  assert.equal(nightLighting.starsOpacity, 1);
  assert.equal(nightLighting.firefliesOpacity, 1);
  assert.ok(nightLighting.windowGlow > 1);

  assert.equal(mapWmoCodeToCondition(0), 'sunny');
  assert.equal(mapWmoCodeToCondition(95), 'thunderstorm');
});

