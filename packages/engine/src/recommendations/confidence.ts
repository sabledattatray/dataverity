import type { RecommendationConfidence } from '@dataverity/contracts';

export interface ConfidenceInput {
  coverage: number;
  sampleSize: number;
  hasSemanticNameMatch: boolean;
  typeConsistency: number;
  patternConsistency: number;
  requiresConfirmation: boolean;
  isSampled: boolean;
  hasOutliersOrDuplicates?: boolean;
}

export interface ConfidenceAssessment {
  confidence: RecommendationConfidence;
  reasons: string[];
}

/**
 * Computes deterministic, explainable confidence categories from observed evidence.
 * Heuristic categories are NOT calibrated statistical probabilities of business correctness.
 */
export function computeConfidence(input: ConfidenceInput): ConfidenceAssessment {
  const reasons: string[] = [];

  if (input.sampleSize < 5) {
    reasons.push(`Small evaluated sample (${input.sampleSize} rows) limits structural certainty.`);
  } else {
    reasons.push(`Observed across ${input.sampleSize.toLocaleString('en-US')} evaluated rows.`);
  }

  if (input.hasSemanticNameMatch) {
    reasons.push('Column name aligns with observed value characteristics.');
  }
  if (input.typeConsistency >= 0.99) {
    reasons.push(`High type consistency (${(input.typeConsistency * 100).toFixed(1)}%).`);
  } else if (input.typeConsistency < 0.9) {
    reasons.push(`Mixed or invalid values detected (${(input.typeConsistency * 100).toFixed(1)}% consistent).`);
  }
  if (input.patternConsistency >= 0.95) {
    reasons.push(`Strong pattern consistency (${(input.patternConsistency * 100).toFixed(1)}%).`);
  }
  if (input.isSampled) {
    reasons.push('Derived from a bounded deterministic sample; full-dataset confirmation recommended.');
  }
  if (input.hasOutliersOrDuplicates) {
    reasons.push('Observed anomalies, outliers, or duplicates require domain review.');
  }

  if (input.requiresConfirmation) {
    reasons.push('Business domain confirmation required before treating as an enforceable contract.');
    return { confidence: 'requires_business_confirmation', reasons };
  }

  if (
    input.sampleSize >= 10 &&
    input.coverage >= 0.95 &&
    input.typeConsistency >= 0.98 &&
    input.patternConsistency >= 0.95 &&
    !input.isSampled
  ) {
    return { confidence: 'high', reasons };
  }

  if (input.sampleSize >= 5 && input.typeConsistency >= 0.85 && input.patternConsistency >= 0.8) {
    return { confidence: 'medium', reasons };
  }

  return { confidence: 'low', reasons };
}
