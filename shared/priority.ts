import { DEFAULT_PRIORITY_WEIGHTS, PRIORITY_LABELS } from './constants.js';
import type {
  PriorityFactors,
  PriorityLevel,
  PriorityResult,
  PriorityWeights,
} from './types.js';

function clamp(val: number, min = 0, max = 100): number {
  if (Number.isNaN(val)) return min;
  return Math.min(max, Math.max(min, val));
}

/**
 * Normalizes community support votes using diminishing returns (logarithmic saturation).
 * 1 vote -> ~19, 3 votes -> ~38, 10 votes -> ~66, 30 votes -> ~95, 40+ votes -> 100.
 * Combined with the 20% support weight, a dangerous footpath (high severity/safety/vulnerable)
 * with 3 votes outscores minor littering with 30 votes.
 */
export function normalizeSupportScore(supportCount: number): number {
  const safeCount = Math.max(0, supportCount);
  if (safeCount === 0) return 0;
  const maxReferenceVotes = 35;
  const normalized =
    (Math.log1p(safeCount) / Math.log1p(maxReferenceVotes)) * 100;
  return clamp(Math.round(normalized));
}

/**
 * Normalizes unresolved duration up to 30 days (720 hours) -> 0..100.
 */
export function normalizeTimeUnresolvedScore(
  createdAtIso: string,
  nowMs = Date.now(),
  isResolved = false
): number {
  if (isResolved) return 0;
  const createdMs = Date.parse(createdAtIso);
  if (Number.isNaN(createdMs)) return 0;
  const hoursOpen = Math.max(0, (nowMs - createdMs) / (1000 * 60 * 60));
  const maxHours = 30 * 24; // 30 days
  // Smooth curve so issues open 3+ days already accumulate noticeable urgency
  const score = (Math.log1p(hoursOpen) / Math.log1p(maxHours)) * 100;
  return clamp(Math.round(score));
}

export function scoreToPriorityLevel(
  score: number,
  urgentHazard = false
): PriorityLevel {
  if (urgentHazard && score >= 65) return 'critical';
  if (score >= 76) return 'critical';
  if (score >= 55) return 'high';
  if (score >= 32) return 'moderate';
  return 'low';
}

export interface CalculatePriorityInput {
  factors: PriorityFactors;
  supportCount: number;
  createdAt: string;
  isResolved?: boolean;
  weights?: PriorityWeights;
  nowMs?: number;
  existingOverride?: {
    isOverridden: boolean;
    score?: number;
    level?: PriorityLevel;
    overrideReason?: string;
    overriddenByName?: string;
    overriddenAt?: string;
  };
}

/**
 * Deterministic CivicPulse Priority Calculation Engine.
 */
export function calculateCivicPulsePriority(
  input: CalculatePriorityInput
): PriorityResult {
  const weights = input.weights ?? DEFAULT_PRIORITY_WEIGHTS;
  const totalWeight =
    weights.severity +
    weights.support +
    weights.safety +
    weights.vulnerable +
    weights.time +
    weights.evidence || 1;

  const w = {
    severity: weights.severity / totalWeight,
    support: weights.support / totalWeight,
    safety: weights.safety / totalWeight,
    vulnerable: weights.vulnerable / totalWeight,
    time: weights.time / totalWeight,
    evidence: weights.evidence / totalWeight,
  };

  const severity = clamp(input.factors.severityScore);
  const support = normalizeSupportScore(input.supportCount);
  const safety = clamp(input.factors.publicSafetyRiskScore);
  const vulnerable = clamp(input.factors.vulnerableImpactScore);
  const time = normalizeTimeUnresolvedScore(
    input.createdAt,
    input.nowMs,
    input.isResolved
  );
  const evidence = clamp(input.factors.evidenceConfidenceScore);

  const severityContribution = Number((severity * w.severity).toFixed(1));
  const supportContribution = Number((support * w.support).toFixed(1));
  const safetyContribution = Number((safety * w.safety).toFixed(1));
  const vulnerableContribution = Number((vulnerable * w.vulnerable).toFixed(1));
  const timeContribution = Number((time * w.time).toFixed(1));
  const evidenceContribution = Number((evidence * w.evidence).toFixed(1));

  let rawScore = Math.round(
    severityContribution +
      supportContribution +
      safetyContribution +
      vulnerableContribution +
      timeContribution +
      evidenceContribution
  );

  // Credible urgent hazard ensures at least High Inspection Priority floor (68)
  if (input.factors.urgentHazard && !input.isResolved) {
    rawScore = Math.max(rawScore, 68);
  }

  const calculatedScore = clamp(rawScore);
  const calculatedLevel = scoreToPriorityLevel(
    calculatedScore,
    input.factors.urgentHazard && !input.isResolved
  );

  // Build concise, factual explanation of primary drivers
  const drivers: Array<{ label: string; score: number }> = [
    { label: 'issue severity', score: severity },
    { label: 'public safety risk', score: safety },
    { label: 'vulnerable community impact', score: vulnerable },
    { label: `community support (${input.supportCount})`, score: support },
    { label: 'time unresolved', score: time },
  ];
  drivers.sort((a, b) => b.score - a.score);
  const topDrivers = drivers
    .filter((d) => d.score >= 40)
    .slice(0, 3)
    .map((d) => d.label);

  const levelLabel = PRIORITY_LABELS[calculatedLevel];
  const driverText =
    topDrivers.length > 0
      ? `Driven primarily by ${topDrivers.join(', ')}.`
      : 'Moderate localized maintenance factors with limited safety risk.';
  const urgentText =
    input.factors.urgentHazard && !input.isResolved
      ? ' Urgent hazard flag active.'
      : '';

  if (
    input.existingOverride?.isOverridden &&
    input.existingOverride.level &&
    typeof input.existingOverride.score === 'number'
  ) {
    return {
      score: clamp(input.existingOverride.score),
      level: input.existingOverride.level,
      explanation: `Authorized override (${PRIORITY_LABELS[input.existingOverride.level]}): ${input.existingOverride.overrideReason || 'Officer review adjustment'}. Computed baseline: ${calculatedScore}/100.`,
      breakdown: {
        severityContribution,
        supportContribution,
        safetyContribution,
        vulnerableContribution,
        timeContribution,
        evidenceContribution,
      },
      isOverridden: true,
      overrideReason: input.existingOverride.overrideReason,
      overriddenByName: input.existingOverride.overriddenByName,
      overriddenAt: input.existingOverride.overriddenAt,
    };
  }

  return {
    score: calculatedScore,
    level: calculatedLevel,
    explanation: `${levelLabel} (${calculatedScore}/100): ${driverText}${urgentText}`,
    breakdown: {
      severityContribution,
      supportContribution,
      safetyContribution,
      vulnerableContribution,
      timeContribution,
      evidenceContribution,
    },
    isOverridden: false,
  };
}
