import test from 'node:test';
import assert from 'node:assert/strict';
import { computeSafeRoutes, formatCountdown, formatDistance, haversineMeters } from './safetyMath';

test('haversineMeters computes near-zero for identical coordinates', () => {
  const pt = { lat: 18.5308, lng: 73.8475 };
  assert.equal(Math.round(haversineMeters(pt, pt)), 0);
});

test('formatDistance formats meters and kilometers cleanly', () => {
  assert.equal(formatDistance(420.4), '420 m');
  assert.equal(formatDistance(1500), '1.50 km');
});

test('formatCountdown formats mm:ss, hh:mm:ss, and clamps negative values', () => {
  assert.equal(formatCountdown(0), '00:00');
  assert.equal(formatCountdown(-12), '00:00');
  assert.equal(formatCountdown(65), '01:05');
  assert.equal(formatCountdown(1080), '18:00');
  assert.equal(formatCountdown(3661), '1:01:01');
});

test('computeSafeRoutes returns three sorted routes with Safer Estimate highest', () => {
  const origin = { lat: 18.5308, lng: 73.8475 };
  const dest = { lat: 18.5259, lng: 73.8425 };
  const zones = [
    {
      id: 'z1',
      label: 'Dim underpass',
      lat: 18.5285,
      lng: 73.845,
      radiusMeters: 200,
      riskLevel: 'high' as const,
      lightingScore: 20,
      activityScore: 25,
    },
  ];
  const spots = [
    {
      id: 's1',
      name: 'Help desk',
      type: 'police' as const,
      address: 'Main Rd',
      lat: 18.530,
      lng: 73.843,
      verificationStatus: 'verified' as const,
    },
  ];
  const routes = computeSafeRoutes(origin, dest, zones, spots);
  assert.equal(routes.length, 3);
  assert.ok(routes[0].safetyScore >= routes[1].safetyScore);
  assert.ok(routes[1].safetyScore >= routes[2].safetyScore);
  const safer = routes.find((r) => r.tag === 'Safer Estimate');
  const fastest = routes.find((r) => r.tag === 'Fastest');
  assert.ok(safer && fastest && safer.safetyScore >= fastest.safetyScore);
});
