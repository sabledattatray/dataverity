import type {
  ComparisonOp,
  NullPolicy,
  RuleOperator,
  RuleParams,
  RuleSeverity,
  RuleThreshold,
} from '@dataverity/contracts';

export interface RuleLike {
  id?: string;
  name?: string;
  operator: RuleOperator;
  columns: string[];
  params?: RuleParams;
  severity?: RuleSeverity;
  nullPolicy?: NullPolicy;
  threshold?: RuleThreshold;
}

export type RuleMatchingState =
  | 'exact_equivalent'
  | 'different_parameters'
  | 'conflicting_constraint'
  | 'new';

export interface RuleEquivalenceResult<T extends RuleLike = RuleLike> {
  state: RuleMatchingState;
  matchedRule?: T;
  reason?: string;
}

const COMPARISON_OP_SYMBOLS: Record<ComparisonOp, string> = {
  eq: '=',
  neq: '!=',
  lt: '<',
  lte: '<=',
  gt: '>',
  gte: '>=',
};

const FLIPPABLE_COMPARISON_OPS: Record<ComparisonOp, ComparisonOp> = {
  eq: 'eq',
  neq: 'neq',
  lt: 'gt',
  lte: 'gte',
  gt: 'lt',
  gte: 'lte',
};

function cleanColumns(columns: string[]): string[] {
  return [...new Set(columns.map((c) => c.trim()).filter((c) => c.length > 0))];
}

function normalizeCrossColumnComparison(rule: RuleLike): {
  columns: string[];
  comparisonOp: ComparisonOp | undefined;
} {
  const cols = cleanColumns(rule.columns);
  const left = cols[0] ?? '';
  const right = (rule.params?.otherColumn ?? cols[1] ?? '').trim();
  const op = rule.params?.comparisonOp;

  if (!left || !right) {
    return { columns: cleanColumns([left, right]).sort(), comparisonOp: op };
  }

  if (left.localeCompare(right) > 0 && op) {
    return {
      columns: [right, left],
      comparisonOp: FLIPPABLE_COMPARISON_OPS[op],
    };
  }

  return {
    columns: left.localeCompare(right) <= 0 ? [left, right] : [right, left],
    comparisonOp: op,
  };
}

export function getCanonicalColumns(rule: RuleLike): string[] {
  if (rule.operator === 'cross_column_comparison') {
    return normalizeCrossColumnComparison(rule).columns;
  }

  if (rule.operator === 'functional_dependency') {
    const det = cleanColumns(rule.params?.determinantColumns ?? rule.columns.slice(0, -1)).sort();
    const dep = (rule.params?.dependentColumn ?? rule.columns[rule.columns.length - 1] ?? '').trim();
    return dep ? [...det, dep] : det;
  }

  return cleanColumns(rule.columns).sort();
}

export function getCanonicalParams(rule: RuleLike): Record<string, unknown> {
  const p = rule.params ?? {};

  switch (rule.operator) {
    case 'cross_column_comparison': {
      const norm = normalizeCrossColumnComparison(rule);
      return {
        comparisonOp: norm.comparisonOp ?? 'eq',
        leftColumn: norm.columns[0] ?? '',
        rightColumn: norm.columns[1] ?? '',
      };
    }
    case 'numeric_range':
      return {
        min: typeof p.min === 'number' ? p.min : null,
        max: typeof p.max === 'number' ? p.max : null,
      };
    case 'date_range':
      return {
        minDate: p.minDate ?? null,
        maxDate: p.maxDate ?? null,
      };
    case 'length_range':
      return {
        minLength: typeof p.minLength === 'number' ? p.minLength : null,
        maxLength: typeof p.maxLength === 'number' ? p.maxLength : null,
      };
    case 'accepted_values': {
      const caseSensitive = p.caseSensitive ?? true;
      const values = [...new Set((p.values ?? []).map((v) => (caseSensitive ? v : v.toLowerCase())))].sort();
      return { caseSensitive, values };
    }
    case 'regex':
      return { pattern: p.pattern ?? '' };
    case 'type_check':
      return { targetType: p.targetType ?? 'string' };
    case 'cross_column_expression':
      return { expression: (p.expression ?? '').trim().replace(/\s+/g, ' ') };
    case 'functional_dependency': {
      const det = cleanColumns(p.determinantColumns ?? rule.columns.slice(0, -1)).sort();
      const dep = (p.dependentColumn ?? rule.columns[rule.columns.length - 1] ?? '').trim();
      return { determinantColumns: det, dependentColumn: dep };
    }
    case 'conditional_required':
      return {
        whenColumn: (p.whenColumn ?? '').trim(),
        whenEquals: p.whenEquals ?? '',
      };
    case 'row_count_bounds':
      return {
        min: typeof p.min === 'number' ? p.min : null,
        max: typeof p.max === 'number' ? p.max : null,
      };
    case 'duplicate_rows':
      return { maxDuplicateGroups: p.maxDuplicateGroups ?? 0 };
    case 'foreign_key':
      return { referenceValues: [...new Set(p.referenceValues ?? [])].sort() };
    case 'aggregate_reconciliation':
      return {
        aggregateFn: p.aggregateFn ?? 'sum',
        expectedAggregate: p.expectedAggregate ?? '0',
        tolerance: p.tolerance ?? '0',
      };
    default:
      return {};
  }
}

/**
 * Canonical target key (operator + normalized column scope) used to detect
 * equivalent or conflicting rules targeting the same columns/relationship.
 */
export function getCanonicalRuleKey(rule: RuleLike): string {
  const cols = getCanonicalColumns(rule);
  if (rule.operator === 'conditional_required') {
    return `${rule.operator}::${cols.join(',')}::when=${(rule.params?.whenColumn ?? '').trim()}`;
  }
  return `${rule.operator}::${cols.join(',')}`;
}

/**
 * Full canonical signature including normalized parameters, and optionally policy
 * fields (severity, nullPolicy, threshold).
 */
export function getCanonicalRuleSignature(
  rule: RuleLike,
  options: { includePolicy?: boolean } = {},
): string {
  const key = getCanonicalRuleKey(rule);
  const params = getCanonicalParams(rule);
  if (!options.includePolicy) {
    return `${key}::${JSON.stringify(params)}`;
  }
  const policy = {
    severity: rule.severity ?? 'error',
    nullPolicy: rule.nullPolicy ?? 'fail_on_null',
    threshold: {
      maxFailureCount: rule.threshold?.maxFailureCount ?? 0,
      ...(rule.threshold?.maxFailureRate !== undefined
        ? { maxFailureRate: rule.threshold.maxFailureRate }
        : {}),
    },
  };
  return `${key}::${JSON.stringify(params)}::${JSON.stringify(policy)}`;
}

export function deduplicateCanonicalRules<T extends RuleLike>(rules: T[]): {
  rules: T[];
  removedCount: number;
} {
  const seen = new Set<string>();
  const unique: T[] = [];
  let removedCount = 0;
  for (const r of rules) {
    const sig = getCanonicalRuleSignature(r, { includePolicy: true });
    if (seen.has(sig)) {
      removedCount += 1;
      continue;
    }
    seen.add(sig);
    unique.push(r);
  }
  return { rules: unique, removedCount };
}

function areComparisonOpsConflicting(a: ComparisonOp | undefined, b: ComparisonOp | undefined): boolean {
  if (!a || !b || a === b) return false;
  const conflicts: Record<ComparisonOp, ComparisonOp[]> = {
    eq: ['neq', 'lt', 'gt'],
    neq: ['eq'],
    lt: ['eq', 'gt', 'gte'],
    lte: ['gt'],
    gt: ['eq', 'lt', 'lte'],
    gte: ['lt'],
  };
  return conflicts[a]?.includes(b) ?? false;
}

function detectConflictReason(candidate: RuleLike, existing: RuleLike): string | undefined {
  const cp = candidate.params ?? {};
  const ep = existing.params ?? {};

  switch (candidate.operator) {
    case 'numeric_range':
    case 'row_count_bounds': {
      const cMin = typeof cp.min === 'number' ? cp.min : -Infinity;
      const cMax = typeof cp.max === 'number' ? cp.max : Infinity;
      const eMin = typeof ep.min === 'number' ? ep.min : -Infinity;
      const eMax = typeof ep.max === 'number' ? ep.max : Infinity;
      if (cMax < eMin || cMin > eMax) {
        return `Disjoint numeric bounds ([${cMin}, ${cMax}] vs [${eMin}, ${eMax}]).`;
      }
      return undefined;
    }
    case 'date_range': {
      if (cp.maxDate && ep.minDate && cp.maxDate < ep.minDate) {
        return `Disjoint date bounds (max ${cp.maxDate} < existing min ${ep.minDate}).`;
      }
      if (cp.minDate && ep.maxDate && cp.minDate > ep.maxDate) {
        return `Disjoint date bounds (min ${cp.minDate} > existing max ${ep.maxDate}).`;
      }
      return undefined;
    }
    case 'length_range': {
      const cMin = typeof cp.minLength === 'number' ? cp.minLength : 0;
      const cMax = typeof cp.maxLength === 'number' ? cp.maxLength : Infinity;
      const eMin = typeof ep.minLength === 'number' ? ep.minLength : 0;
      const eMax = typeof ep.maxLength === 'number' ? ep.maxLength : Infinity;
      if (cMax < eMin || cMin > eMax) {
        return `Disjoint length bounds ([${cMin}, ${cMax}] vs [${eMin}, ${eMax}]).`;
      }
      return undefined;
    }
    case 'accepted_values': {
      const cCase = cp.caseSensitive ?? true;
      const eCase = ep.caseSensitive ?? true;
      const caseSens = cCase && eCase;
      const cSet = new Set((cp.values ?? []).map((v) => (caseSens ? v : v.toLowerCase())));
      const eSet = new Set((ep.values ?? []).map((v) => (caseSens ? v : v.toLowerCase())));
      if (cSet.size > 0 && eSet.size > 0) {
        const hasOverlap = [...cSet].some((v) => eSet.has(v));
        if (!hasOverlap) {
          return 'Disjoint accepted value sets.';
        }
      }
      return undefined;
    }
    case 'type_check': {
      if (cp.targetType && ep.targetType && cp.targetType !== ep.targetType) {
        return `Conflicting target types (${cp.targetType} vs ${ep.targetType}).`;
      }
      return undefined;
    }
    case 'cross_column_comparison': {
      const cNorm = normalizeCrossColumnComparison(candidate);
      const eNorm = normalizeCrossColumnComparison(existing);
      if (areComparisonOpsConflicting(cNorm.comparisonOp, eNorm.comparisonOp)) {
        return `Conflicting comparison operators (${cNorm.comparisonOp} vs ${eNorm.comparisonOp}).`;
      }
      return undefined;
    }
    case 'regex': {
      if ((cp.pattern ?? '') !== (ep.pattern ?? '')) {
        return 'Different regex patterns for the same column.';
      }
      return undefined;
    }
    default:
      return undefined;
  }
}

/**
 * Compares a candidate rule or recommendation against existing active/configured rules.
 */
export function compareRuleEquivalence<T extends RuleLike>(
  candidate: RuleLike,
  existingRules: T[],
  options: { includePolicy?: boolean } = {},
): RuleEquivalenceResult<T> {
  const includePolicy =
    options.includePolicy ??
    (candidate.severity !== undefined ||
      candidate.nullPolicy !== undefined ||
      candidate.threshold !== undefined);
  const candidateSig = getCanonicalRuleSignature(candidate, { includePolicy });
  const exact = existingRules.find(
    (r) => getCanonicalRuleSignature(r, { includePolicy }) === candidateSig,
  );
  if (exact) {
    return {
      state: 'exact_equivalent',
      matchedRule: exact,
      reason: 'An equivalent rule with identical target columns and parameters is already configured.',
    };
  }

  const candidateKey = getCanonicalRuleKey(candidate);
  const sameTargetRules = existingRules.filter((r) => getCanonicalRuleKey(r) === candidateKey);
  if (sameTargetRules.length === 0) {
    return { state: 'new' };
  }

  for (const existing of sameTargetRules) {
    const conflictReason = detectConflictReason(candidate, existing);
    if (conflictReason) {
      return {
        state: 'conflicting_constraint',
        matchedRule: existing,
        reason: conflictReason,
      };
    }
  }

  const firstMatch = sameTargetRules[0]!;
  const sameParams = sameTargetRules.some(
    (r) =>
      getCanonicalRuleSignature(r, { includePolicy: false }) ===
      getCanonicalRuleSignature(candidate, { includePolicy: false }),
  );
  return {
    state: 'different_parameters',
    matchedRule: firstMatch,
    reason: sameParams
      ? 'An equivalent constraint targets the same column(s) with a different severity, null policy, or threshold.'
      : 'A rule targeting the same column(s) already exists with different parameters.',
  };
}

export function formatCrossColumnComparison(rule: Pick<RuleLike, 'columns' | 'params'>): string {
  const left = rule.columns[0] ?? 'col_a';
  const right = rule.params?.otherColumn ?? rule.columns[1] ?? 'col_b';
  const op = rule.params?.comparisonOp ?? 'eq';
  return `${left} ${COMPARISON_OP_SYMBOLS[op]} ${right}`;
}
