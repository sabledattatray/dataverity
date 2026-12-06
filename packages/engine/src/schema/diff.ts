import type {
  Column,
  LogicalType,
  Rule,
  SchemaBaseline,
  SchemaChange,
  SchemaDiffResult,
} from '@dataverity/contracts';

function classifyTypeChange(
  before: LogicalType,
  after: LogicalType
): SchemaChange['compatibility'] {
  if (before === after) return 'non_breaking';
  if (before === 'integer' && after === 'decimal') return 'widening';
  if (before === 'date' && after === 'datetime') return 'widening';
  if (after === 'string') return 'widening';
  if (before === 'decimal' && after === 'integer') return 'narrowing';
  if (before === 'datetime' && after === 'date') return 'narrowing';
  if (before === 'string' && (after === 'integer' || after === 'decimal' || after === 'date')) {
    return 'narrowing';
  }
  return 'breaking';
}

function impactedRulesForColumn(colName: string, rules: Rule[]): string[] {
  return rules
    .filter(
      (r) =>
        r.columns.includes(colName) ||
        r.params.otherColumn === colName ||
        r.params.whenColumn === colName
    )
    .map((r) => r.id);
}

/**
 * Computes a deterministic schema diff between a captured baseline and current schema (PRD §18).
 * Never infers column renames as fact; emits rename_suggestion as advisory only.
 */
export function diffSchema(
  baseline: SchemaBaseline,
  currentColumns: Column[],
  rules: Rule[] = []
): SchemaDiffResult {
  const baseByName = new Map<string, { col: Column; idx: number }>();
  baseline.columns.forEach((col, idx) => baseByName.set(col.name, { col, idx }));

  const currByName = new Map<string, { col: Column; idx: number }>();
  currentColumns.forEach((col, idx) => currByName.set(col.name, { col, idx }));

  const changes: SchemaChange[] = [];
  const removedCols: Column[] = [];
  const addedCols: Column[] = [];

  for (const [name, { col: baseCol, idx: baseIdx }] of baseByName.entries()) {
    const currEntry = currByName.get(name);
    if (!currEntry) {
      removedCols.push(baseCol);
      changes.push({
        kind: 'removed',
        columnName: name,
        beforeType: baseCol.logicalType,
        beforeNullable: baseCol.nullable,
        compatibility: 'breaking',
        impactedRuleIds: impactedRulesForColumn(name, rules),
        recommendedAction: `Restore column "${name}" or update downstream rules/contracts.`,
      });
      continue;
    }

    const { col: currCol, idx: currIdx } = currEntry;
    if (baseCol.logicalType !== currCol.logicalType) {
      const compat = classifyTypeChange(baseCol.logicalType, currCol.logicalType);
      changes.push({
        kind: 'type_changed',
        columnName: name,
        beforeType: baseCol.logicalType,
        afterType: currCol.logicalType,
        compatibility: compat,
        impactedRuleIds: impactedRulesForColumn(name, rules),
        recommendedAction: `Verify type transition (${baseCol.logicalType} -> ${currCol.logicalType}).`,
      });
    }

    if (baseCol.nullable !== currCol.nullable) {
      const compat = !baseCol.nullable && currCol.nullable ? 'breaking' : 'non_breaking';
      changes.push({
        kind: 'nullability_changed',
        columnName: name,
        beforeNullable: baseCol.nullable,
        afterNullable: currCol.nullable,
        compatibility: compat,
        impactedRuleIds: impactedRulesForColumn(name, rules),
        recommendedAction:
          compat === 'breaking'
            ? `Column "${name}" became nullable; review NOT NULL contracts.`
            : `Column "${name}" is now non-nullable.`,
      });
    }

    if (baseIdx !== currIdx) {
      changes.push({
        kind: 'reordered',
        columnName: name,
        compatibility: 'non_breaking',
        impactedRuleIds: [],
        recommendedAction: `Column "${name}" moved from position ${baseIdx + 1} to ${currIdx + 1}.`,
      });
    }
  }

  for (const [name, { col: currCol }] of currByName.entries()) {
    if (!baseByName.has(name)) {
      addedCols.push(currCol);
      changes.push({
        kind: 'added',
        columnName: name,
        afterType: currCol.logicalType,
        afterNullable: currCol.nullable,
        compatibility: 'non_breaking',
        impactedRuleIds: [],
        recommendedAction: `Review new column "${name}" and add validation rules if needed.`,
      });
    }
  }

  // Advisory rename suggestions when 1-to-1 removed/added columns share logicalType
  for (const rem of removedCols) {
    const candidate = addedCols.find((a) => a.logicalType === rem.logicalType);
    if (candidate) {
      changes.push({
        kind: 'rename_suggestion',
        columnName: candidate.name,
        suggestedFromColumn: rem.name,
        beforeType: rem.logicalType,
        afterType: candidate.logicalType,
        compatibility: 'advisory',
        impactedRuleIds: impactedRulesForColumn(rem.name, rules),
        recommendedAction: `Advisory: "${rem.name}" may have been renamed to "${candidate.name}" (same type: ${rem.logicalType}). Confirm manually.`,
      });
    }
  }

  const breakingCount = changes.filter(
    (c) => c.compatibility === 'breaking' || c.compatibility === 'narrowing'
  ).length;
  const nonBreakingCount = changes.length - breakingCount;

  return {
    baselineId: baseline.id,
    breakingCount,
    nonBreakingCount,
    changes,
    hasDrift: changes.length > 0,
  };
}
