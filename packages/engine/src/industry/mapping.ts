import type {
  Column,
  DatasetGrain,
  FieldMappingSuggestion,
  GrainSuggestion,
  IndustryFieldDefinition,
  IndustryPackDefinition,
  LogicalType,
  MappingConfidence,
  Profile,
  SemanticColumnClassification,
} from '@dataverity/contracts';

export interface SuggestMappingsInput {
  fields: IndustryFieldDefinition[];
  schema: Column[];
  profile?: Profile;
  classifications?: SemanticColumnClassification[];
  signal?: AbortSignal;
}

const GRAIN_LABELS: Record<DatasetGrain, string> = {
  one_row_per_customer: 'One row per customer',
  one_row_per_loan: 'One row per loan',
  one_row_per_transaction: 'One row per transaction',
  one_row_per_shipment: 'One row per shipment',
  one_row_per_shipment_event: 'One row per shipment event',
  one_row_per_delivery_attempt: 'One row per delivery attempt',
  one_row_per_order: 'One row per order',
  one_row_per_order_line: 'One row per order line',
  one_row_per_product: 'One row per product',
  one_row_per_employee: 'One row per employee',
  one_row_per_employee_date: 'One row per employee per date',
  one_row_per_invoice: 'One row per invoice',
  one_row_per_invoice_line: 'One row per invoice line',
  one_row_per_dimension_member: 'One row per dimension member',
  one_row_per_fact_record: 'One row per fact record',
};

function normName(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function tokenize(s: string): Set<string> {
  const parts = s
    .replace(/([a-z])([A-Z])/g, '$1_$2')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  return new Set(parts);
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let inter = 0;
  for (const x of a) {
    if (b.has(x)) inter++;
  }
  return inter / (a.size + b.size - inter);
}

function isTypeCompatible(expected: LogicalType[], observed: LogicalType): boolean {
  if (expected.includes(observed)) return true;
  // integer is numerically compatible with decimal expectations
  if (expected.includes('decimal') && observed === 'integer') return true;
  return false;
}

interface CandidateScore {
  col: Column;
  score: number;
  compatible: boolean;
  reason: string;
  isExact: boolean;
  isAliasExact: boolean;
}

/**
 * Deterministic, explainable smart column mapping engine.
 * Combines exact/normalized names, known aliases, token similarity, semantic classifications,
 * and logical type compatibility. Never auto-maps ambiguous ties.
 */
export function suggestColumnMappings(input: SuggestMappingsInput): FieldMappingSuggestion[] {
  if (input.signal?.aborted) {
    throw new Error('Column mapping cancelled by user.');
  }

  const classByCol = new Map<string, SemanticColumnClassification>(
    (input.classifications ?? []).map((c) => [c.columnName, c])
  );
  const usedExactCols = new Set<string>();

  return input.fields.map((field) => {
    if (input.signal?.aborted) {
      throw new Error('Column mapping cancelled by user.');
    }

    const fieldNorm = normName(field.key);
    const labelNorm = normName(field.label);
    const aliasNorms = new Set(field.aliases.map(normName));
    const aliasLower = new Set(field.aliases.map((a) => a.toLowerCase()));
    const fieldTokens = tokenize(`${field.key} ${field.label} ${field.aliases.join(' ')}`);

    const scored: CandidateScore[] = input.schema.map((col) => {
      const colLower = col.name.toLowerCase();
      const colNorm = normName(col.name);
      const colTokens = tokenize(col.name);
      const compatible = isTypeCompatible(field.expectedTypes, col.logicalType);
      const sem = classByCol.get(col.name);

      let score = 0;
      const reasons: string[] = [];
      let isExact = false;
      let isAliasExact = false;

      if (colLower === field.key.toLowerCase() || colNorm === fieldNorm || colNorm === labelNorm) {
        score += 0.95;
        isExact = true;
        reasons.push(`Exact/normalized match with field "${field.key}".`);
      } else if (aliasLower.has(colLower) || aliasNorms.has(colNorm)) {
        score += 0.85;
        isAliasExact = true;
        reasons.push(`Matches known alias for "${field.label}".`);
      } else {
        const sim = jaccard(fieldTokens, colTokens);
        if (sim > 0) {
          score += sim * 0.65;
          reasons.push(`Token similarity (${(sim * 100).toFixed(0)}%).`);
        }
      }

      if (sem && field.semanticHints.includes(sem.category)) {
        score += 0.15;
        reasons.push(`Semantic role "${sem.category}" aligns.`);
      }

      if (!compatible) {
        score *= 0.5;
        reasons.push(
          `Observed type "${col.logicalType}" is incompatible with expected [${field.expectedTypes.join(', ')}].`
        );
      }

      return {
        col,
        score,
        compatible,
        reason: reasons.join(' ') || 'No strong match signal.',
        isExact,
        isAliasExact,
      };
    });

    scored.sort((a, b) => b.score - a.score || a.col.name.localeCompare(b.col.name));

    const compatibleMatches = scored.filter((s) => s.compatible && s.score >= 0.35);
    const incompatibleBest = scored.find((s) => !s.compatible && s.score >= 0.35);

    if (compatibleMatches.length === 0) {
      if (incompatibleBest) {
        return {
          fieldKey: field.key,
          fieldLabel: field.label,
          required: field.required,
          expectedTypes: field.expectedTypes,
          suggestedColumn: incompatibleBest.col.name,
          observedType: incompatibleBest.col.logicalType,
          confidence: 'incompatible' as MappingConfidence,
          reason: incompatibleBest.reason,
          alternativeColumns: [],
          requiresConfirmation: true,
          confirmed: false,
        };
      }
      return {
        fieldKey: field.key,
        fieldLabel: field.label,
        required: field.required,
        expectedTypes: field.expectedTypes,
        suggestedColumn: null,
        observedType: null,
        confidence: 'unmapped' as MappingConfidence,
        reason: 'No matching column found in dataset schema.',
        alternativeColumns: input.schema.map((c) => c.name),
        requiresConfirmation: field.required,
        confirmed: false,
      };
    }

    const top = compatibleMatches[0]!;
    const runnerUp = compatibleMatches[1];
    const isAmbiguous =
      Boolean(runnerUp) &&
      !top.isExact &&
      Math.abs(top.score - runnerUp!.score) <= 0.12;

    if (isAmbiguous) {
      return {
        fieldKey: field.key,
        fieldLabel: field.label,
        required: field.required,
        expectedTypes: field.expectedTypes,
        suggestedColumn: null,
        observedType: null,
        confidence: 'ambiguous' as MappingConfidence,
        reason: `Multiple plausible columns (${compatibleMatches.slice(0, 3).map((m) => m.col.name).join(', ')}); explicit selection required.`,
        alternativeColumns: compatibleMatches.map((m) => m.col.name),
        requiresConfirmation: true,
        confirmed: false,
      };
    }

    const duplicateAssignment = usedExactCols.has(top.col.name);
    if (!duplicateAssignment) {
      usedExactCols.add(top.col.name);
    }

    let confidence: MappingConfidence = 'possible_candidate';
    if (top.isExact && !duplicateAssignment) confidence = 'exact_match';
    else if (top.isAliasExact || top.score >= 0.75) confidence = 'strong_candidate';

    const requiresConfirmation =
      confidence !== 'exact_match' || duplicateAssignment || field.sensitive;

    return {
      fieldKey: field.key,
      fieldLabel: field.label,
      required: field.required,
      expectedTypes: field.expectedTypes,
      suggestedColumn: duplicateAssignment ? null : top.col.name,
      observedType: duplicateAssignment ? null : top.col.logicalType,
      confidence: duplicateAssignment ? 'ambiguous' : confidence,
      reason: duplicateAssignment
        ? `Column "${top.col.name}" is already assigned to another field; confirm if intentional.`
        : top.reason,
      alternativeColumns: compatibleMatches
        .filter((m) => m.col.name !== top.col.name)
        .map((m) => m.col.name),
      requiresConfirmation,
      confirmed: confidence === 'exact_match' && !requiresConfirmation,
    };
  });
}

export function suggestDatasetGrains(input: {
  pack: IndustryPackDefinition;
  schema: Column[];
  profile?: Profile;
}): GrainSuggestion[] {
  const uniqueCols = new Set(
    (input.profile?.columns ?? [])
      .filter((c) => c.rowCount > 0 && c.distinctCount === c.rowCount && c.nullCount === 0)
      .map((c) => c.columnName)
  );

  return input.pack.supportedGrains.map((grain) => {
    const isDefault = grain === input.pack.defaultGrain;
    const uniqueHint =
      uniqueCols.size > 0
        ? `Observed unique column(s): ${Array.from(uniqueCols).slice(0, 3).join(', ')}.`
        : 'No single-column unique key observed in current profile.';
    return {
      grain,
      label: GRAIN_LABELS[grain],
      reason: `${isDefault ? 'Default category grain. ' : ''}${uniqueHint} Confirm business grain before enabling uniqueness rules.`,
      requiresConfirmation: true as const,
    };
  });
}
