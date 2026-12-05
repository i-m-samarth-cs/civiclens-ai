import { describe, expect, it } from 'vitest';
import { encodeGeohash, haversineDistanceMeters } from '../shared/geo.js';
import {
  calculateCivicPulsePriority,
  normalizeSupportScore,
} from '../shared/priority.js';

describe('CivicPulse Priority Engine', () => {
  it('ranks a dangerous footpath with 3 votes higher than minor littering with 30 votes', () => {
    const createdAt = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

    const dangerousFootpath = calculateCivicPulsePriority({
      factors: {
        severityScore: 86,
        publicSafetyRiskScore: 90,
        vulnerableImpactScore: 92,
        evidenceConfidenceScore: 88,
        urgentHazard: true,
      },
      supportCount: 3,
      createdAt,
    });

    const minorLittering = calculateCivicPulsePriority({
      factors: {
        severityScore: 22,
        publicSafetyRiskScore: 12,
        vulnerableImpactScore: 15,
        evidenceConfidenceScore: 80,
        urgentHazard: false,
      },
      supportCount: 30,
      createdAt,
    });

    expect(dangerousFootpath.score).toBeGreaterThan(minorLittering.score);
    expect(dangerousFootpath.level).toBe('critical');
    expect(['low', 'moderate']).toContain(minorLittering.level);
  });

  it('applies diminishing returns to community support votes', () => {
    const s1 = normalizeSupportScore(1);
    const s5 = normalizeSupportScore(5);
    const s16 = normalizeSupportScore(16);
    const s20 = normalizeSupportScore(20);
    const s100 = normalizeSupportScore(100);

    // Equal +4 vote increments produce strictly smaller gains as support grows
    expect(s5 - s1).toBeGreaterThan(s20 - s16);
    expect((s5 - s1) / 4).toBeGreaterThan((s20 - s5) / 15);
    expect(s100).toBe(100);
  });

  it('preserves authorized human priority overrides with explanation', () => {
    const overridden = calculateCivicPulsePriority({
      factors: {
        severityScore: 30,
        publicSafetyRiskScore: 30,
        vulnerableImpactScore: 25,
        evidenceConfidenceScore: 70,
        urgentHazard: false,
      },
      supportCount: 2,
      createdAt: new Date().toISOString(),
      existingOverride: {
        isOverridden: true,
        score: 88,
        level: 'critical',
        overrideReason: 'Located outside school gate with heavy morning traffic',
        overriddenByName: 'Rajesh J.',
      },
    });

    expect(overridden.isOverridden).toBe(true);
    expect(overridden.level).toBe('critical');
    expect(overridden.score).toBe(88);
    expect(overridden.explanation).toContain('school gate');
  });
});

describe('Geo helpers', () => {
  it('computes accurate Haversine distance and geohash', () => {
    // Two points ~45m apart in Pune
    const dist = haversineDistanceMeters(18.5229, 73.8414, 18.5232, 73.8417);
    expect(dist).toBeGreaterThan(30);
    expect(dist).toBeLessThan(65);

    const hash = encodeGeohash(18.5229, 73.8414, 7);
    expect(hash).toHaveLength(7);
  });
});
