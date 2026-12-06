import {
  RECOMMENDATION_ENGINE_VERSION,
  RuleSchema,
  type Column,
  type ColumnProfile,
  type Profile,
  type RecommendationMatchingState,
  type RecommendationPreview,
  type RecommendationRunResult,
  type RecommendationStatus,
  type Rule,
  type RuleOperator,
  type RuleParams,
  type RuleRecommendation,
  type SamplingInfo,
  type SemanticColumnCategory,
} from '@dataverity/contracts';
import { RE2JS } from 're2js';
import { compareRuleEquivalence } from '../rules/canonical.js';
import { parseExpression } from '../rules/expression.js';
import { selectEvaluatedRows } from '../sampling.js';
import { computeConfidence } from './confidence.js';
import {
  SAFE_PATTERN_SPECS,
  inferStructuredIdentifierPattern,
  isRe2SafePattern,
} from './patterns.js';
import { classifyColumns } from './semantic.js';

export interface DiscoverRecommendationsInput {
  datasetId: string;
  datasetFingerprint: string;
  schema: Column[];
  profile: Profile;
  rows: string[][];
  existingRules?: Rule[];
  sampleLimit?: number;
  seed?: number;
  signal?: AbortSignal;
  onProgress?: (phase: string, completed: number, total: number) => void;
}

const DEFAULT_RECOMMENDATION_SAMPLE_LIMIT = 100_000;
const MAX_COMPOSITE_KEY_CANDIDATES = 6;
const MAX_FD_CANDIDATES = 8;

const CONFIDENCE_RANK: Record<RuleRecommendation['confidence'], number> = {
  high: 0,
  medium: 1,
  requires_business_confirmation: 2,
  low: 3,
};

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw new Error('Recommendation analysis cancelled by user.');
  }
}

function isNullToken(raw: string): boolean {
  const t = raw.trim();
  if (t.length === 0) return false;
  const u = t.toUpperCase();
  return u === 'NULL' || u === 'NA' || u === 'N/A' || u === 'NONE';
}

function isBlankOrNull(raw: string): boolean {
  return raw.trim().length === 0 || isNullToken(raw);
}

function slugify(parts: string[]): string {
  return parts
    .join('-')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

function isIdentifierCategory(cat: SemanticColumnCategory): boolean {
  return (
    cat === 'identifier' ||
    cat === 'customer_identifier' ||
    cat === 'employee_identifier' ||
    cat === 'order_identifier' ||
    cat === 'shipment_identifier'
  );
}

interface ContractValidationOutcome {
  status: RecommendationStatus;
  matchingState?: RecommendationMatchingState;
  matchingReason?: string | undefined;
}

function validateAgainstRuleContract(
  rec: Omit<RuleRecommendation, 'status'>,
  schemaNames: Set<string>,
  existingRules: Rule[]
): ContractValidationOutcome {
  const candidateRule = {
    id: rec.id,
    name: rec.ruleName,
    description: rec.description,
    dimension: rec.dimension,
    columns: rec.targetColumns,
    operator: rec.operator,
    params: rec.params,
    severity: rec.suggestedSeverity,
    nullPolicy: rec.suggestedNullPolicy,
    enabled: true,
    threshold: { maxFailureCount: 0 },
    version: '1.0.0',
  };
  const parsed = RuleSchema.safeParse(candidateRule);
  if (!parsed.success) return { status: 'incompatible' };
  for (const c of rec.targetColumns) {
    if (!schemaNames.has(c)) return { status: 'incompatible' };
  }
  if (rec.operator === 'cross_column_comparison' && rec.params.otherColumn) {
    if (!schemaNames.has(rec.params.otherColumn)) return { status: 'incompatible' };
  }
  if (rec.operator === 'cross_column_expression') {
    if (!rec.params.expression) return { status: 'incompatible' };
    try {
      parseExpression(rec.params.expression);
    } catch {
      return { status: 'incompatible' };
    }
  }
  if (rec.operator === 'regex') {
    if (!rec.params.pattern || !isRe2SafePattern(rec.params.pattern)) {
      return { status: 'incompatible' };
    }
  }

  const eq = compareRuleEquivalence(
    {
      operator: rec.operator,
      columns: rec.targetColumns,
      params: rec.params,
      severity: rec.suggestedSeverity,
      nullPolicy: rec.suggestedNullPolicy,
      threshold: { maxFailureCount: 0 },
    },
    existingRules,
    { includePolicy: true }
  );

  if (eq.state === 'exact_equivalent') {
    return {
      status: 'already_configured',
      matchingState: 'exact_equivalent',
      matchingReason: eq.reason,
    };
  }
  return {
    status: 'pending',
    matchingState: eq.state,
    matchingReason: eq.reason,
  };
}

function makePreview(
  evaluatedCount: number,
  failingCount: number,
  sampling: SamplingInfo,
  expression?: string
): RecommendationPreview {
  const safeFailing = Math.max(0, Math.min(evaluatedCount, failingCount));
  const passingCount = evaluatedCount - safeFailing;
  const isExact = sampling.exactness === 'EXACT';
  return {
    evaluatedCount,
    passingCount,
    failingCount: safeFailing,
    isExact,
    ...(expression ? { expression } : {}),
    disclosure: isExact
      ? `Exact preview across all ${evaluatedCount.toLocaleString('en-US')} evaluated rows.`
      : `Sampled preview across ${evaluatedCount.toLocaleString('en-US')} of ${sampling.totalRows.toLocaleString('en-US')} rows; full validation is required for exact counts.`,
  };
}

function findColumnByNamePatterns(
  schema: Column[],
  patterns: RegExp[]
): Column | undefined {
  for (const p of patterns) {
    const match = schema.find((c) => p.test(c.name.toLowerCase()));
    if (match) return match;
  }
  return undefined;
}

export function discoverRuleRecommendations(
  input: DiscoverRecommendationsInput
): RecommendationRunResult {
  const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
  throwIfAborted(input.signal);

  const sampleLimit = input.sampleLimit ?? DEFAULT_RECOMMENDATION_SAMPLE_LIMIT;
  const seed = input.seed ?? 42;
  const { evaluatedRows, sampling } = selectEvaluatedRows(input.rows, sampleLimit, seed);
  const isSampled = sampling.exactness === 'SAMPLED';
  const totalEval = evaluatedRows.length;
  const schemaNames = new Set(input.schema.map((c) => c.name));
  const colIndexByName = new Map(input.schema.map((c, idx) => [c.name, idx]));
  const profileByName = new Map<string, ColumnProfile>(
    input.profile.columns.map((cp) => [cp.columnName, cp])
  );
  const existingRules = input.existingRules ?? [];

  input.onProgress?.('Classifying semantic column roles', 1, 5);
  const columnClassifications = classifyColumns(input.schema, input.profile, evaluatedRows);
  const classByCol = new Map(columnClassifications.map((c) => [c.columnName, c]));

  const limitations: string[] = [];
  if (totalEval === 0) {
    limitations.push('Dataset has 0 rows; no data-backed rule recommendations could be generated.');
  } else if (totalEval === 1) {
    limitations.push('Dataset has only 1 row; statistical distributions and uniqueness evidence are insufficient.');
  }
  if (isSampled) {
    limitations.push(
      `Recommendation discovery evaluated a deterministic ${sampling.sampleSize.toLocaleString('en-US')}-row sample out of ${sampling.totalRows.toLocaleString('en-US')} rows. Run full validation for exact counts.`
    );
  }
  limitations.push(
    'Recommendations are generated by deterministic heuristics, not machine learning or external AI services, and are advisory until approved.'
  );

  const rawRecs: Array<Omit<RuleRecommendation, 'status'>> = [];
  let seq = 0;

  const pushRec = (rec: Omit<RuleRecommendation, 'id' | 'engineVersion' | 'status'>) => {
    seq += 1;
    const id = `rec-${rec.operator}-${slugify(rec.targetColumns)}-${seq}`;
    rawRecs.push({
      id,
      engineVersion: RECOMMENDATION_ENGINE_VERSION,
      ...rec,
    });
  };

  throwIfAborted(input.signal);
  input.onProgress?.('Analyzing completeness, types, patterns, and ranges', 2, 5);

  if (totalEval > 0) {
    for (const col of input.schema) {
      throwIfAborted(input.signal);
      const colIdx = colIndexByName.get(col.name)!;
      const cp = profileByName.get(col.name);
      const sem = classByCol.get(col.name)!;
      const cat = sem.category;

      let nullCount = 0;
      let blankCount = 0;
      const nonBlankValues: string[] = [];
      for (let r = 0; r < totalEval; r++) {
        const raw = evaluatedRows[r]?.[colIdx] ?? '';
        if (isNullToken(raw)) {
          nullCount++;
        } else if (raw.trim().length === 0) {
          blankCount++;
        } else {
          nonBlankValues.push(raw.trim());
        }
      }

      const missingCount = nullCount + blankCount;
      const nonBlankRatio = nonBlankValues.length / totalEval;
      const isIdLike = isIdentifierCategory(cat);

      // 1. Completeness recommendations (not_blank / not_null)
      if ((isIdLike || nonBlankRatio >= 0.8) && (missingCount > 0 || isIdLike)) {
        const operator: RuleOperator = col.logicalType === 'string' ? 'not_blank' : 'not_null';
        const failEst = operator === 'not_blank' ? missingCount : nullCount;
        const conf = computeConfidence({
          coverage: nonBlankRatio,
          sampleSize: totalEval,
          hasSemanticNameMatch: isIdLike,
          typeConsistency: 1,
          patternConsistency: 1,
          requiresConfirmation: true,
          isSampled,
          hasOutliersOrDuplicates: failEst > 0,
        });

        pushRec({
          ruleName: `${col.name} Not ${operator === 'not_blank' ? 'Blank' : 'Null'}`,
          description: `Require non-${operator === 'not_blank' ? 'blank' : 'null'} values in ${col.name}.`,
          targetColumns: [col.name],
          operator,
          params: {},
          suggestedSeverity: isIdLike ? 'error' : 'warning',
          suggestedNullPolicy: 'fail_on_null',
          dimension: 'completeness',
          confidence: conf.confidence,
          confidenceReasons: conf.reasons,
          semanticCategory: cat,
          evidence: [
            `${col.name} contains ${nullCount.toLocaleString('en-US')} null value(s) and ${blankCount.toLocaleString('en-US')} whitespace/blank value(s) across ${totalEval.toLocaleString('en-US')} evaluated rows.`,
          ],
          analysisScope: sampling,
          observedCoverage: nonBlankRatio,
          explanation: isIdLike
            ? `${col.name} is inferred as ${cat}; missing values can break joins and key checks.`
            : `${(nonBlankRatio * 100).toFixed(1)}% of evaluated rows in ${col.name} are populated; verify whether missing values should fail validation.`,
          knownLimitations: [
            'Not every column is mandatory in all business workflows; confirm whether nulls/blanks are allowed.',
          ],
          requiresBusinessConfirmation: true,
          confirmationPrompt: `Confirm that ${col.name} is a mandatory field with no allowed ${operator === 'not_blank' ? 'blanks or nulls' : 'nulls'}.`,
          preview: makePreview(totalEval, failEst, sampling),
        });
      }

      // 2. Candidate single-column uniqueness
      const distinctCount = new Set(nonBlankValues).size;
      const duplicateCount = nonBlankValues.length - distinctCount;
      if (
        totalEval >= 2 &&
        distinctCount >= 2 &&
        (isIdLike || (nonBlankValues.length === totalEval && duplicateCount === 0 && col.logicalType === 'string'))
      ) {
        const isUnique = duplicateCount === 0 && missingCount === 0;
        const conf = computeConfidence({
          coverage: nonBlankValues.length / totalEval,
          sampleSize: totalEval,
          hasSemanticNameMatch: isIdLike,
          typeConsistency: 1,
          patternConsistency: isUnique ? 1 : 0.75,
          requiresConfirmation: true,
          isSampled,
          hasOutliersOrDuplicates: !isUnique,
        });

        pushRec({
          ruleName: `Unique ${col.name}`,
          description: `Verify that ${col.name} values are unique across rows.`,
          targetColumns: [col.name],
          operator: 'unique_key',
          params: {},
          suggestedSeverity: 'warning',
          suggestedNullPolicy: 'fail_on_null',
          dimension: 'uniqueness',
          confidence: conf.confidence,
          confidenceReasons: conf.reasons,
          semanticCategory: cat,
          evidence: [
            isUnique
              ? `All ${nonBlankValues.length.toLocaleString('en-US')} evaluated values in ${col.name} are unique (0 duplicates).`
              : `${col.name} has ${distinctCount.toLocaleString('en-US')} distinct values and ${duplicateCount.toLocaleString('en-US')} duplicate/excess value(s) across ${totalEval.toLocaleString('en-US')} rows.`,
          ],
          analysisScope: sampling,
          observedCoverage: nonBlankValues.length / totalEval,
          explanation: isUnique
            ? `Observed uniqueness in ${col.name} suggests a candidate key, though uniqueness in one file does not guarantee a business primary key.`
            : `${col.name} appears identifier-like (${cat}) but contains duplicate or null values.`,
          knownLimitations: [
            'Uniqueness in a single dataset snapshot does not prove a business primary key. Never activate as critical without confirmation.',
          ],
          requiresBusinessConfirmation: true,
          confirmationPrompt: `Confirm whether ${col.name} is an intended unique business key (and upgrade severity if critical).`,
          preview: makePreview(totalEval, duplicateCount + missingCount, sampling),
        });
      }

      // 3. Data type recommendations (preserve leading-zero strings!)
      if (col.logicalType !== 'mixed' && col.logicalType !== 'null' && nonBlankValues.length > 0) {
        const invalidCount = cp?.invalidConversionCount ?? 0;
        const typeConsistency = nonBlankValues.length > 0 ? Math.max(0, 1 - invalidCount / nonBlankValues.length) : 1;
        if (col.logicalType !== 'string' || invalidCount > 0 || isIdLike) {
          const conf = computeConfidence({
            coverage: nonBlankValues.length / totalEval,
            sampleSize: totalEval,
            hasSemanticNameMatch: true,
            typeConsistency,
            patternConsistency: 1,
            requiresConfirmation: isSampled || invalidCount > 0,
            isSampled,
            hasOutliersOrDuplicates: invalidCount > 0,
          });
          pushRec({
            ruleName: `${col.name} Type (${col.logicalType})`,
            description: `Enforce ${col.logicalType} data type compatibility on ${col.name}.`,
            targetColumns: [col.name],
            operator: 'type_check',
            params: { targetType: col.logicalType },
            suggestedSeverity: 'error',
            suggestedNullPolicy: 'ignore_null',
            dimension: 'validity',
            confidence: conf.confidence,
            confidenceReasons: conf.reasons,
            semanticCategory: cat,
            evidence: [
              `Inferred logical type: ${col.logicalType} (${invalidCount.toLocaleString('en-US')} invalid conversion(s) observed across ${totalEval.toLocaleString('en-US')} rows).`,
            ],
            analysisScope: sampling,
            observedCoverage: nonBlankValues.length / totalEval,
            explanation:
              col.logicalType === 'string' && isIdLike
                ? `Preserves ${col.name} as string so leading zeros or alphanumeric formatting are not truncated.`
                : `Ensures values in ${col.name} parse cleanly as ${col.logicalType}.`,
            knownLimitations: isSampled
              ? ['Sampled type inference does not prove 100% full-dataset type consistency.']
              : ['Nulls are ignored by default unless paired with a completeness rule.'],
            requiresBusinessConfirmation: isSampled || invalidCount > 0,
            confirmationPrompt: `Confirm ${col.logicalType} is the expected schema type for ${col.name}.`,
            preview: makePreview(totalEval, invalidCount, sampling),
          });
        }
      }

      // 4. Pattern recommendations (safe RE2JS regex)
      if (nonBlankValues.length >= 2) {
        let patternSpec: { pattern: string; label: string; desc: string; limit: string } | null = null;
        if (cat === 'email_address') {
          const s = SAFE_PATTERN_SPECS.email;
          patternSpec = { pattern: s.pattern, label: s.label, desc: s.description, limit: s.limitation };
        } else if (cat === 'phone_number') {
          const s = SAFE_PATTERN_SPECS.phone;
          patternSpec = { pattern: s.pattern, label: s.label, desc: s.description, limit: s.limitation };
        } else if (cat === 'geographic_code' && nonBlankValues.every((v) => v.length <= 12)) {
          const s = SAFE_PATTERN_SPECS.postal_code;
          patternSpec = { pattern: s.pattern, label: s.label, desc: s.description, limit: s.limitation };
        } else if (cat === 'currency') {
          const s = SAFE_PATTERN_SPECS.iso_currency;
          patternSpec = { pattern: s.pattern, label: s.label, desc: s.description, limit: s.limitation };
        } else if (cat === 'date') {
          const s = SAFE_PATTERN_SPECS.iso_date;
          patternSpec = { pattern: s.pattern, label: s.label, desc: s.description, limit: s.limitation };
        } else if (isIdLike && col.logicalType === 'string') {
          const inferredPat = inferStructuredIdentifierPattern(nonBlankValues);
          if (inferredPat) {
            patternSpec = {
              pattern: inferredPat,
              label: 'Structured Identifier Pattern',
              desc: `Observed identifier shape matching ${inferredPat}.`,
              limit: 'Derived from observed sample prefix and digit lengths; future prefixes or longer sequences may differ.',
            };
          }
        }

        if (patternSpec && isRe2SafePattern(patternSpec.pattern)) {
          const re = RE2JS.compile(patternSpec.pattern);
          let failPattern = 0;
          for (const v of nonBlankValues) {
            if (!re.matches(v)) failPattern++;
          }
          const matchRate = (nonBlankValues.length - failPattern) / nonBlankValues.length;
          if (matchRate >= 0.7) {
            const conf = computeConfidence({
              coverage: nonBlankValues.length / totalEval,
              sampleSize: nonBlankValues.length,
              hasSemanticNameMatch: true,
              typeConsistency: 1,
              patternConsistency: matchRate,
              requiresConfirmation: cat === 'phone_number' || cat === 'geographic_code' || isIdLike,
              isSampled,
              hasOutliersOrDuplicates: failPattern > 0,
            });
            pushRec({
              ruleName: `${col.name} ${patternSpec.label}`,
              description: patternSpec.desc,
              targetColumns: [col.name],
              operator: 'regex',
              params: { pattern: patternSpec.pattern },
              suggestedSeverity: 'warning',
              suggestedNullPolicy: 'ignore_null',
              dimension: 'validity',
              confidence: conf.confidence,
              confidenceReasons: conf.reasons,
              semanticCategory: cat,
              evidence: [
                `${(nonBlankValues.length - failPattern).toLocaleString('en-US')}/${nonBlankValues.length.toLocaleString('en-US')} non-blank values (${(matchRate * 100).toFixed(1)}%) match ${patternSpec.pattern}.`,
              ],
              analysisScope: sampling,
              observedCoverage: nonBlankValues.length / totalEval,
              explanation: `${patternSpec.desc} Verified linear-time RE2JS compatible.`,
              knownLimitations: [patternSpec.limit],
              requiresBusinessConfirmation: cat === 'phone_number' || cat === 'geographic_code' || isIdLike,
              confirmationPrompt: `Confirm pattern ${patternSpec.pattern} fits valid ${col.name} values.`,
              preview: makePreview(totalEval, failPattern, sampling),
            });
          }
        }
      }

      // 5. Numeric range recommendations
      if ((col.logicalType === 'integer' || col.logicalType === 'decimal') && cp?.min !== undefined && cp?.max !== undefined) {
        const nums: number[] = [];
        for (const v of nonBlankValues) {
          const n = Number(v);
          if (Number.isFinite(n)) nums.push(n);
        }
        if (nums.length >= 3) {
          const sorted = [...nums].sort((a, b) => a - b);
          const q1 = sorted[Math.floor((sorted.length - 1) * 0.25)]!;
          const q3 = sorted[Math.floor((sorted.length - 1) * 0.75)]!;
          const iqr = q3 - q1;
          const upperFence = q3 + 1.5 * iqr;
          const lowerFence = q1 - 1.5 * iqr;
          const hasOutliers = sorted[sorted.length - 1]! > upperFence || sorted[0]! < lowerFence;
          const negativeCount = nums.filter((n) => n < 0).length;
          const zeroCount = nums.filter((n) => n === 0).length;

          const observedMin = sorted[0]!;
          const observedMax = sorted[sorted.length - 1]!;
          const freqMap = new Map<number, number>();
          for (const n of nums) {
            freqMap.set(n, (freqMap.get(n) ?? 0) + 1);
          }
          const topFreqs = Array.from(freqMap.entries()).sort((a, b) =>
            b[1] !== a[1] ? b[1] - a[1] : a[0] - b[0]
          );
          const dominantVal = topFreqs[0]![0];
          const dominantCount = topFreqs[0]![1];
          const dominantShare = dominantCount / nums.length;
          const freqSummary = topFreqs
            .slice(0, 5)
            .map(([val, cnt]) => `${val} (${cnt}, ${((cnt / nums.length) * 100).toFixed(1)}%)`)
            .join(', ');
          const outlierCount = nums.filter((n) => n < lowerFence || n > upperFence).length;

          const isAgeWithExtreme = cat === 'age' && observedMax > 120;
          const hasSemanticRangePolicy =
            cat === 'percentage' ||
            cat === 'age' ||
            cat === 'quantity' ||
            cat === 'monetary_amount';
          const candidateParams: RuleParams =
            cat === 'percentage'
              ? { min: 0, max: 100 }
              : cat === 'age'
                ? { min: 0, max: 120 }
                : cat === 'quantity'
                  ? { min: 1 }
                  : cat === 'monetary_amount'
                    ? { min: 0 }
                    : { min: observedMin, max: observedMax };

          const isNarrowConstantObservation =
            !hasSemanticRangePolicy &&
            observedMin === observedMax &&
            candidateParams.min === observedMin &&
            candidateParams.max === observedMax;

          // Suppress unconfirmed [observedMin, observedMax] when a dominant value
          // co-occurs with rare outliers (e.g. predominantly 3 with rare 9s),
          // so [3, 9] is never presented as an authoritative business range and
          // unconfirmed policy bounds like [1, 5] are never inferred.
          const isDominantWithRareOutliers =
            !hasSemanticRangePolicy &&
            hasOutliers &&
            (q1 === q3 || dominantShare >= 0.75);

          if (!isNarrowConstantObservation && !isDominantWithRareOutliers) {
            const failRange = nums.filter(
              (n) =>
                (candidateParams.min !== undefined && n < candidateParams.min) ||
                (candidateParams.max !== undefined && n > candidateParams.max)
            ).length;

            const boundsText =
              candidateParams.max !== undefined
                ? `[${candidateParams.min}, ${candidateParams.max}]`
                : `>= ${candidateParams.min}`;

            const conf = computeConfidence({
              coverage: nums.length / totalEval,
              sampleSize: nums.length,
              hasSemanticNameMatch: cat !== 'unknown',
              typeConsistency: 1,
              patternConsistency: 1 - failRange / nums.length,
              requiresConfirmation: true,
              isSampled,
              hasOutliersOrDuplicates: hasOutliers || isAgeWithExtreme || negativeCount > 0,
            });

            pushRec({
              ruleName: `${col.name} Range (${boundsText})`,
              description: `Check candidate numeric bounds ${boundsText} on ${col.name}.`,
              targetColumns: [col.name],
              operator: 'numeric_range',
              params: candidateParams,
              suggestedSeverity: 'error',
              suggestedNullPolicy: 'ignore_null',
              dimension: 'validity',
              confidence: conf.confidence,
              confidenceReasons: conf.reasons,
              semanticCategory: cat,
              evidence: [
                `Observed range: [${observedMin}, ${observedMax}] across ${nums.length.toLocaleString('en-US')} numeric values (negatives: ${negativeCount}, zeros: ${zeroCount}).`,
                `Value frequency distribution (top ${Math.min(5, topFreqs.length)}): ${freqSummary}. Dominant value: ${dominantVal} (${(dominantShare * 100).toFixed(1)}%).`,
                ...(isAgeWithExtreme
                  ? [`Extreme age observation (${observedMax}) excluded from suggested upper bound (120) pending domain review.`]
                  : hasOutliers
                    ? [`Potential outlier indicator: ${outlierCount} value(s) outside IQR fence [${lowerFence.toFixed(2)}, ${upperFence.toFixed(2)}].`]
                    : [`No statistical outliers detected relative to IQR fence [${lowerFence.toFixed(2)}, ${upperFence.toFixed(2)}].`]),
                `Observed bounds [${observedMin}, ${observedMax}] are descriptive sample statistics only and are NOT a business-approved constraint.`,
              ],
              analysisScope: sampling,
              observedCoverage: nums.length / totalEval,
              explanation: `Separates observed range [${observedMin}, ${observedMax}] (dominant value ${dominantVal} at ${(dominantShare * 100).toFixed(1)}%) from candidate business constraint ${boundsText}. Confirm business-approved limits before enforcing.`,
              knownLimitations: [
                'Observed min/max values may include corrupt outliers; always confirm business limits.',
              ],
              requiresBusinessConfirmation: true,
              confirmationPrompt: `Confirm acceptable numeric range for ${col.name} (observed [${observedMin}, ${observedMax}]).`,
              preview: makePreview(totalEval, failRange, sampling),
            });
          }
        }
      }

      // 6. Accepted-values recommendations (low-cardinality categoricals)
      if (
        (col.logicalType === 'string' || cat === 'status' || cat === 'currency' || cat === 'category') &&
        cat !== 'free_text_description' &&
        !isIdLike &&
        distinctCount >= 2 &&
        distinctCount <= 20 &&
        nonBlankValues.length >= 4 &&
        distinctCount / nonBlankValues.length <= 0.5
      ) {
        const distinctSorted = Array.from(new Set(nonBlankValues)).sort();
        const conf = computeConfidence({
          coverage: nonBlankValues.length / totalEval,
          sampleSize: nonBlankValues.length,
          hasSemanticNameMatch: cat === 'status' || cat === 'currency' || cat === 'category',
          typeConsistency: 1,
          patternConsistency: 1,
          requiresConfirmation: true,
          isSampled,
        });

        pushRec({
          ruleName: `${col.name} Accepted Values`,
          description: `Restrict ${col.name} to the ${distinctSorted.length} observed domain values.`,
          targetColumns: [col.name],
          operator: 'accepted_values',
          params: { values: distinctSorted, caseSensitive: true },
          suggestedSeverity: 'warning',
          suggestedNullPolicy: 'ignore_null',
          dimension: 'validity',
          confidence: conf.confidence,
          confidenceReasons: conf.reasons,
          semanticCategory: cat,
          evidence: [
            `Observed ${distinctSorted.length} distinct values across ${nonBlankValues.length.toLocaleString('en-US')} rows: ${distinctSorted.slice(0, 8).join(', ')}${distinctSorted.length > 8 ? ', ...' : ''}.`,
          ],
          analysisScope: sampling,
          observedCoverage: nonBlankValues.length / totalEval,
          explanation: `Low cardinality suggests an enumerated domain, though future valid categories may exist outside this dataset.`,
          knownLimitations: [
            'Observed categories may not represent the complete business domain; do not reject valid future categories without review.',
          ],
          requiresBusinessConfirmation: true,
          confirmationPrompt: `Confirm that [${distinctSorted.join(', ')}] is the complete allowed domain for ${col.name}.`,
          preview: makePreview(totalEval, 0, sampling),
        });
      }
    }
  }

  // 7. Bounded Composite Candidate Keys
  throwIfAborted(input.signal);
  input.onProgress?.('Searching bounded composite keys & cross-column relationships', 3, 5);
  if (totalEval >= 3) {
    const compositeCandidates = input.schema
      .filter((col) => {
        const cp = profileByName.get(col.name);
        const cat = classByCol.get(col.name)?.category ?? 'unknown';
        const d = cp?.distinctCount ?? 0;
        const n = cp?.nonNullCount ?? 0;
        // Exclude constants (d <= 1) and already-unique columns (d === n)
        return d >= 2 && d < n && (isIdentifierCategory(cat) || cat === 'date' || cat === 'category' || cat === 'status');
      })
      .slice(0, MAX_COMPOSITE_KEY_CANDIDATES);

    for (let i = 0; i < compositeCandidates.length; i++) {
      for (let j = i + 1; j < compositeCandidates.length; j++) {
        const c1 = compositeCandidates[i]!;
        const c2 = compositeCandidates[j]!;
        const i1 = colIndexByName.get(c1.name)!;
        const i2 = colIndexByName.get(c2.name)!;
        const seen = new Set<string>();
        let dups = 0;
        let nulls = 0;
        for (let r = 0; r < totalEval; r++) {
          const v1 = evaluatedRows[r]?.[i1] ?? '';
          const v2 = evaluatedRows[r]?.[i2] ?? '';
          if (isBlankOrNull(v1) || isBlankOrNull(v2)) {
            nulls++;
            continue;
          }
          const k = `${v1}\0${v2}`;
          if (seen.has(k)) dups++;
          else seen.add(k);
        }
        if (dups === 0 && nulls === 0) {
          const conf = computeConfidence({
            coverage: 1,
            sampleSize: totalEval,
            hasSemanticNameMatch: true,
            typeConsistency: 1,
            patternConsistency: 1,
            requiresConfirmation: true,
            isSampled,
          });
          pushRec({
            ruleName: `Composite Key (${c1.name} + ${c2.name})`,
            description: `Verify composite uniqueness across (${c1.name}, ${c2.name}).`,
            targetColumns: [c1.name, c2.name],
            operator: 'unique_key',
            params: {},
            suggestedSeverity: 'warning',
            suggestedNullPolicy: 'fail_on_null',
            dimension: 'uniqueness',
            confidence: conf.confidence,
            confidenceReasons: conf.reasons,
            semanticCategory: 'identifier',
            evidence: [
              `Combination (${c1.name}, ${c2.name}) is unique across all ${totalEval.toLocaleString('en-US')} evaluated rows (0 duplicates).`,
            ],
            analysisScope: sampling,
            observedCoverage: 1,
            explanation: `Neither ${c1.name} nor ${c2.name} is unique alone, but their pair uniquely identifies evaluated rows.`,
            knownLimitations: ['Bounded search of top candidate columns; confirm composite key semantics before enforcing.'],
            requiresBusinessConfirmation: true,
            confirmationPrompt: `Confirm (${c1.name}, ${c2.name}) is a business composite key.`,
            preview: makePreview(totalEval, 0, sampling),
          });
        }
      }
    }
  }

  // 8. Cross-Column Semantic Relationships (Dates & Financial Expressions)
  if (totalEval >= 2) {
    const dueCol = findColumnByNamePatterns(input.schema, [/^due_?date$/i, /maturity_?date/i]);
    const disbCol = findColumnByNamePatterns(input.schema, [/^disbursement_?date$/i, /^start_?date$/i]);
    if (dueCol && disbCol && dueCol.name !== disbCol.name) {
      const iDue = colIndexByName.get(dueCol.name)!;
      const iDisb = colIndexByName.get(disbCol.name)!;
      let evaluated = 0;
      let mismatches = 0;
      for (const row of evaluatedRows) {
        const d1 = (row[iDue] ?? '').trim();
        const d2 = (row[iDisb] ?? '').trim();
        if (isBlankOrNull(d1) || isBlankOrNull(d2)) continue;
        evaluated++;
        if (d1 < d2) mismatches++;
      }
      if (evaluated > 0) {
        const conf = computeConfidence({
          coverage: evaluated / totalEval,
          sampleSize: evaluated,
          hasSemanticNameMatch: true,
          typeConsistency: 1,
          patternConsistency: 1 - mismatches / evaluated,
          requiresConfirmation: true,
          isSampled,
          hasOutliersOrDuplicates: mismatches > 0,
        });
        pushRec({
          ruleName: `${dueCol.name} >= ${disbCol.name}`,
          description: `Check that ${dueCol.name} is on or after ${disbCol.name}.`,
          targetColumns: [dueCol.name, disbCol.name],
          operator: 'cross_column_comparison',
          params: { comparisonOp: 'gte', otherColumn: disbCol.name },
          suggestedSeverity: 'error',
          suggestedNullPolicy: 'ignore_null',
          dimension: 'consistency',
          confidence: conf.confidence,
          confidenceReasons: conf.reasons,
          semanticCategory: 'date',
          evidence: [
            `Matched ${(evaluated - mismatches).toLocaleString('en-US')}/${evaluated.toLocaleString('en-US')} non-null pairs (${mismatches} mismatch(es)).`,
          ],
          analysisScope: sampling,
          observedCoverage: evaluated / totalEval,
          explanation: `Date ordering relationship between ${dueCol.name} and ${disbCol.name} using null-ignored comparison.`,
          knownLimitations: ['Confirm timezone/business-day rules if same-day ordering differs.'],
          requiresBusinessConfirmation: true,
          confirmationPrompt: `Confirm ${dueCol.name} must always be >= ${disbCol.name}.`,
          preview: makePreview(evaluated, mismatches, sampling, `${dueCol.name} >= ${disbCol.name}`),
        });
      }
    }

    const delivCol = findColumnByNamePatterns(input.schema, [/^delivery_?date$/i, /^ship_?date$/i]);
    const orderCol = findColumnByNamePatterns(input.schema, [/^order_?date$/i]);
    if (delivCol && orderCol && delivCol.name !== orderCol.name) {
      const iDeliv = colIndexByName.get(delivCol.name)!;
      const iOrd = colIndexByName.get(orderCol.name)!;
      let evaluated = 0;
      let mismatches = 0;
      for (const row of evaluatedRows) {
        const d1 = (row[iDeliv] ?? '').trim();
        const d2 = (row[iOrd] ?? '').trim();
        if (isBlankOrNull(d1) || isBlankOrNull(d2)) continue;
        evaluated++;
        if (d1 < d2) mismatches++;
      }
      if (evaluated > 0) {
        const conf = computeConfidence({
          coverage: evaluated / totalEval,
          sampleSize: evaluated,
          hasSemanticNameMatch: true,
          typeConsistency: 1,
          patternConsistency: 1 - mismatches / evaluated,
          requiresConfirmation: true,
          isSampled,
          hasOutliersOrDuplicates: mismatches > 0,
        });
        pushRec({
          ruleName: `${delivCol.name} >= ${orderCol.name}`,
          description: `Check that ${delivCol.name} is on or after ${orderCol.name}.`,
          targetColumns: [delivCol.name, orderCol.name],
          operator: 'cross_column_comparison',
          params: { comparisonOp: 'gte', otherColumn: orderCol.name },
          suggestedSeverity: 'error',
          suggestedNullPolicy: 'ignore_null',
          dimension: 'consistency',
          confidence: conf.confidence,
          confidenceReasons: conf.reasons,
          semanticCategory: 'date',
          evidence: [
            `Matched ${(evaluated - mismatches).toLocaleString('en-US')}/${evaluated.toLocaleString('en-US')} non-null pairs (${mismatches} mismatch(es)).`,
          ],
          analysisScope: sampling,
          observedCoverage: evaluated / totalEval,
          explanation: `Fulfillment date ordering between ${delivCol.name} and ${orderCol.name}.`,
          knownLimitations: ['Backdated orders or pre-scheduled shipments should be confirmed with operations.'],
          requiresBusinessConfirmation: true,
          confirmationPrompt: `Confirm ${delivCol.name} must always be >= ${orderCol.name}.`,
          preview: makePreview(evaluated, mismatches, sampling, `${delivCol.name} >= ${orderCol.name}`),
        });
      }
    }

    // Financial/arithmetic expressions
    const exprCandidates: Array<{
      cols: [Column | undefined, Column | undefined, Column | undefined];
      buildExpr: (a: string, b: string, c: string) => string;
      label: (a: string, b: string, c: string) => string;
      evalFn: (a: number, b: number, c: number) => boolean;
    }> = [
      {
        cols: [
          findColumnByNamePatterns(input.schema, [/^total_?amount$/i, /^line_?total$/i]),
          findColumnByNamePatterns(input.schema, [/^quantity$/i, /^qty$/i]),
          findColumnByNamePatterns(input.schema, [/^unit_?price$/i, /^price$/i]),
        ],
        buildExpr: (t, q, p) => `ABS(${t} - (${q} * ${p})) <= 0.01`,
        label: (t, q, p) => `${t} = ${q} * ${p}`,
        evalFn: (t, q, p) => Math.abs(t - q * p) <= 0.01,
      },
      {
        cols: [
          findColumnByNamePatterns(input.schema, [/^outstanding$/i, /^outstanding_?amount$/i]),
          findColumnByNamePatterns(input.schema, [/^loan_?amount$/i, /^principal$/i]),
          findColumnByNamePatterns(input.schema, [/^paid_?amount$/i, /^amount_?paid$/i]),
        ],
        buildExpr: (o, l, p) => `ABS(${o} - (${l} - ${p})) <= 0.01`,
        label: (o, l, p) => `${o} = ${l} - ${p}`,
        evalFn: (o, l, p) => Math.abs(o - (l - p)) <= 0.01,
      },
      {
        cols: [
          findColumnByNamePatterns(input.schema, [/^net_?salary$/i, /^net_?pay$/i]),
          findColumnByNamePatterns(input.schema, [/^gross_?salary$/i, /^gross_?pay$/i]),
          findColumnByNamePatterns(input.schema, [/^deductions?$/i, /^total_?deductions$/i]),
        ],
        buildExpr: (n, g, d) => `ABS(${n} - (${g} - ${d})) <= 0.01`,
        label: (n, g, d) => `${n} = ${g} - ${d}`,
        evalFn: (n, g, d) => Math.abs(n - (g - d)) <= 0.01,
      },
    ];

    for (const item of exprCandidates) {
      const [cA, cB, cC] = item.cols;
      if (!cA || !cB || !cC) continue;
      if (new Set([cA.name, cB.name, cC.name]).size !== 3) continue;
      const expr = item.buildExpr(cA.name, cB.name, cC.name);
      try {
        parseExpression(expr);
      } catch {
        continue;
      }
      const iA = colIndexByName.get(cA.name)!;
      const iB = colIndexByName.get(cB.name)!;
      const iC = colIndexByName.get(cC.name)!;
      let evaluated = 0;
      let mismatches = 0;
      for (const row of evaluatedRows) {
        const nA = Number(row[iA]);
        const nB = Number(row[iB]);
        const nC = Number(row[iC]);
        if (!Number.isFinite(nA) || !Number.isFinite(nB) || !Number.isFinite(nC)) continue;
        evaluated++;
        if (!item.evalFn(nA, nB, nC)) mismatches++;
      }
      if (evaluated > 0) {
        const conf = computeConfidence({
          coverage: evaluated / totalEval,
          sampleSize: evaluated,
          hasSemanticNameMatch: true,
          typeConsistency: 1,
          patternConsistency: 1 - mismatches / evaluated,
          requiresConfirmation: true,
          isSampled,
          hasOutliersOrDuplicates: mismatches > 0,
        });
        pushRec({
          ruleName: item.label(cA.name, cB.name, cC.name),
          description: `Verify financial arithmetic relationship: ${expr}.`,
          targetColumns: [cA.name, cB.name, cC.name],
          operator: 'cross_column_expression',
          params: { expression: expr },
          suggestedSeverity: 'error',
          suggestedNullPolicy: 'ignore_null',
          dimension: 'consistency',
          confidence: conf.confidence,
          confidenceReasons: conf.reasons,
          semanticCategory: 'monetary_amount',
          evidence: [
            `Observed ${(evaluated - mismatches).toLocaleString('en-US')} matching records and ${mismatches.toLocaleString('en-US')} mismatches across ${evaluated.toLocaleString('en-US')} evaluated rows (suggested tolerance: 0.01).`,
          ],
          analysisScope: sampling,
          observedCoverage: evaluated / totalEval,
          explanation: `Candidate accounting/arithmetic formula ${expr}. Adjust tolerance or tax/discount terms before activating.`,
          knownLimitations: [
            'Suggested 0.01 rounding tolerance and formula ignore discounts, taxes, or fees unless included in the expression.',
          ],
          requiresBusinessConfirmation: true,
          confirmationPrompt: `Explicitly approve financial expression ${expr} and its tolerance.`,
          preview: makePreview(evaluated, mismatches, sampling, expr),
        });
      }
    }
  }

  // 9. Functional Dependencies (determinant -> dependent, non-trivial)
  throwIfAborted(input.signal);
  input.onProgress?.('Analyzing functional dependencies', 4, 5);
  if (totalEval >= 3) {
    const fdCols = input.schema
      .filter((col) => {
        const cp = profileByName.get(col.name);
        const d = cp?.distinctCount ?? 0;
        const n = cp?.nonNullCount ?? 0;
        // Must have >=2 distinct values and not be 100% unique (trivial determinant)
        return d >= 2 && d < n && col.logicalType === 'string';
      })
      .slice(0, MAX_FD_CANDIDATES);

    for (const det of fdCols) {
      const iDet = colIndexByName.get(det.name)!;
      for (const dep of fdCols) {
        if (det.name === dep.name) continue;
        // Prefer semantic ID -> Name/Category pairs or lower-cardinality dependent
        const detDistinct = profileByName.get(det.name)?.distinctCount ?? 0;
        const depDistinct = profileByName.get(dep.name)?.distinctCount ?? 0;
        if (depDistinct > detDistinct) continue;

        const iDep = colIndexByName.get(dep.name)!;
        const groups = new Map<string, Set<string>>();
        let evaluated = 0;
        for (const row of evaluatedRows) {
          const vDet = (row[iDet] ?? '').trim();
          const vDep = (row[iDep] ?? '').trim();
          if (isBlankOrNull(vDet) || isBlankOrNull(vDep)) continue;
          evaluated++;
          let set = groups.get(vDet);
          if (!set) {
            set = new Set<string>();
            groups.set(vDet, set);
          }
          set.add(vDep);
        }

        if (groups.size < 2 || evaluated < 3) continue;
        let conflictingGroups = 0;
        for (const vals of groups.values()) {
          if (vals.size > 1) conflictingGroups++;
        }
        const conflictRatio = conflictingGroups / groups.size;
        if (conflictRatio <= 0.2) {
          const conf = computeConfidence({
            coverage: evaluated / totalEval,
            sampleSize: evaluated,
            hasSemanticNameMatch: true,
            typeConsistency: 1,
            patternConsistency: 1 - conflictRatio,
            requiresConfirmation: conflictingGroups > 0 || isSampled,
            isSampled,
            hasOutliersOrDuplicates: conflictingGroups > 0,
          });
          pushRec({
            ruleName: `${det.name} -> ${dep.name}`,
            description: `Verify functional dependency ${det.name} determines ${dep.name}.`,
            targetColumns: [det.name, dep.name],
            operator: 'functional_dependency',
            params: { determinantColumns: [det.name], dependentColumn: dep.name },
            suggestedSeverity: 'warning',
            suggestedNullPolicy: 'ignore_null',
            dimension: 'consistency',
            confidence: conf.confidence,
            confidenceReasons: conf.reasons,
            semanticCategory: classByCol.get(det.name)?.category ?? 'category',
            evidence: [
              `${groups.size.toLocaleString('en-US')} distinct ${det.name} groups evaluated; ${conflictingGroups} conflicting group(s) observed.`,
            ],
            analysisScope: sampling,
            observedCoverage: evaluated / totalEval,
            explanation: `Each ${det.name} value maps consistently to a single ${dep.name} value in ${(100 - conflictRatio * 100).toFixed(1)}% of groups.`,
            knownLimitations: ['Functional dependency observed on evaluated rows; confirm reference hierarchy is 1:1/N:1.'],
            requiresBusinessConfirmation: conflictingGroups > 0 || isSampled,
            confirmationPrompt: `Confirm ${det.name} should uniquely determine ${dep.name}.`,
            preview: makePreview(groups.size, conflictingGroups, sampling, `${det.name} -> ${dep.name}`),
          });
        }
      }
    }
  }

  // Validate contracts, deduplicate against existingRules, and sort deterministically
  input.onProgress?.('Validating rule contracts & deduplicating', 5, 5);
  const recommendations: RuleRecommendation[] = rawRecs
    .map((rec) => {
      const outcome = validateAgainstRuleContract(rec, schemaNames, existingRules);
      return {
        ...rec,
        status: outcome.status,
        ...(outcome.matchingState !== undefined ? { matchingState: outcome.matchingState } : {}),
        ...(outcome.matchingReason !== undefined ? { matchingReason: outcome.matchingReason } : {}),
        originalRuleName: rec.ruleName,
        originalDescription: rec.description,
      };
    })
    .filter((rec) => rec.status !== 'incompatible')
    .sort((a, b) => {
      const dimCmp = a.dimension.localeCompare(b.dimension);
      if (dimCmp !== 0) return dimCmp;
      const confCmp = CONFIDENCE_RANK[a.confidence] - CONFIDENCE_RANK[b.confidence];
      if (confCmp !== 0) return confCmp;
      const colCmp = a.targetColumns.join(',').localeCompare(b.targetColumns.join(','));
      if (colCmp !== 0) return colCmp;
      return a.operator.localeCompare(b.operator);
    });

  const endedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const durationMs = Math.max(0, Number((endedAt - startedAt).toFixed(2)));

  return {
    engineVersion: RECOMMENDATION_ENGINE_VERSION,
    datasetId: input.datasetId,
    datasetFingerprint: input.datasetFingerprint,
    analysisScope: sampling,
    durationMs,
    columnClassifications,
    recommendations,
    limitations,
  };
}
