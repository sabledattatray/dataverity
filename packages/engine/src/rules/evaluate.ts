import Decimal from 'decimal.js';
import { RE2JS } from 're2js';
import type {
  Column,
  ComparisonOp,
  FailureSample,
  LogicalType,
  QualityDimensionName,
  Rule,
  RulePack,
  RuleResult,
  RunSnapshot,
  RunStatus,
} from '@dataverity/contracts';
import { ENGINE_VERSION } from '../profiler.js';
import { selectEvaluatedRows } from '../sampling.js';
import {
  collectExpressionColumns,
  evaluateExpressionAst,
  parseExpression,
} from './expression.js';

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function isValidIsoDate(value: string): boolean {
  const m = ISO_DATE_RE.exec(value.trim());
  if (!m) return false;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
}

function isNullCell(raw: string, nullSet: Set<string>): boolean {
  const trimmed = raw.trim();
  return nullSet.has(raw) || (trimmed !== '' && nullSet.has(trimmed));
}

function defaultDimensionForOperator(op: Rule['operator']): QualityDimensionName {
  switch (op) {
    case 'not_null':
    case 'not_blank':
    case 'conditional_required':
      return 'completeness';
    case 'unique_key':
    case 'duplicate_rows':
      return 'uniqueness';
    case 'cross_column_comparison':
    case 'cross_column_expression':
    case 'functional_dependency':
    case 'foreign_key':
    case 'aggregate_reconciliation':
      return 'consistency';
    default:
      return 'validity';
  }
}

function compareDecimal(a: Decimal, b: Decimal, op: ComparisonOp): boolean {
  const cmp = a.cmp(b);
  switch (op) {
    case 'eq':
      return cmp === 0;
    case 'neq':
      return cmp !== 0;
    case 'lt':
      return cmp < 0;
    case 'lte':
      return cmp <= 0;
    case 'gt':
      return cmp > 0;
    case 'gte':
      return cmp >= 0;
  }
}

function matchesLogicalType(raw: string, target: LogicalType): boolean {
  const trimmed = raw.trim();
  if (target === 'string') return true;
  if (target === 'integer') {
    return /^[+-]?\d+$/.test(trimmed);
  }
  if (target === 'decimal') {
    return (
      /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(trimmed) && Number.isFinite(Number(trimmed))
    );
  }
  if (target === 'boolean') {
    return ['true', 'false', '0', '1', 'yes', 'no'].includes(trimmed.toLowerCase());
  }
  if (target === 'date') {
    return isValidIsoDate(trimmed);
  }
  if (target === 'datetime') {
    return !Number.isNaN(Date.parse(trimmed));
  }
  return true;
}

function evaluateThreshold(
  failedCount: number,
  evaluatedCount: number,
  rule: Rule
): { passed: boolean; failureRate: number | null } {
  const failureRate = evaluatedCount > 0 ? failedCount / evaluatedCount : null;
  const maxCount = rule.threshold.maxFailureCount;
  const maxRate = rule.threshold.maxFailureRate;

  if (maxCount !== undefined && failedCount > maxCount) {
    return { passed: false, failureRate };
  }
  if (maxRate !== undefined && failureRate !== null && failureRate > maxRate) {
    return { passed: false, failureRate };
  }
  if (maxCount === undefined && maxRate === undefined && failedCount > 0) {
    return { passed: false, failureRate };
  }
  return { passed: true, failureRate };
}

export interface RunRulesInput {
  runId: string;
  datasetId: string;
  datasetFingerprint: string;
  schema: Column[];
  rows: string[][];
  rulePack: RulePack;
  nullTokens?: string[];
  sampleLimit?: number;
  seed?: number;
  maxFailureSamples?: number;
  signal?: AbortSignal;
}

export function executeRulePack(input: RunRulesInput): RunSnapshot {
  const startedAt = new Date().toISOString();
  const startMs = performance.now();

  const nullSet = new Set(input.nullTokens ?? ['', 'NULL', 'null', 'NA', 'N/A', 'NaN']);
  const maxSamples = input.maxFailureSamples ?? 25;
  // P0 Fix: Business-rule validation defaults to 100% of rows unless explicitly sampled (PRD §22)
  const { evaluatedRows, sampling } = selectEvaluatedRows(
    input.rows,
    input.sampleLimit ?? input.rows.length,
    input.seed ?? 20261204
  );

  const colIndexMap = new Map<string, number>();
  input.schema.forEach((c, idx) => colIndexMap.set(c.name, idx));

  const results: RuleResult[] = [];
  const affectedRowsSet = new Set<number>();
  let totalViolationEvents = 0;
  let cancelled = false;

  for (const rule of input.rulePack.rules) {
    if (input.signal?.aborted) {
      cancelled = true;
      break;
    }

    const rStart = performance.now();
    const dimension = rule.dimension ?? defaultDimensionForOperator(rule.operator);

    if (!rule.enabled) {
      results.push({
        ruleId: rule.id,
        ruleName: rule.name,
        ruleVersion: rule.version,
        operator: rule.operator,
        severity: rule.severity,
        dimension,
        status: 'SKIPPED',
        evaluatedCount: 0,
        passedCount: 0,
        failedCount: 0,
        skippedCount: evaluatedRows.length,
        failureRate: null,
        durationMs: Number((performance.now() - rStart).toFixed(2)),
        reason: 'Rule is disabled.',
        failureSamples: [],
      });
      continue;
    }

    const makeError = (reason: string): RuleResult => ({
      ruleId: rule.id,
      ruleName: rule.name,
      ruleVersion: rule.version,
      operator: rule.operator,
      severity: rule.severity,
      dimension,
      status: 'ERROR',
      evaluatedCount: 0,
      passedCount: 0,
      failedCount: 0,
      skippedCount: 0,
      failureRate: null,
      durationMs: Number((performance.now() - rStart).toFixed(2)),
      reason,
      failureSamples: [],
    });

    // Dataset-level rules
    if (rule.operator === 'row_count_bounds') {
      const count = evaluatedRows.length;
      const min = rule.params.min ?? 0;
      const max = rule.params.max ?? Number.POSITIVE_INFINITY;
      const ok = count >= min && count <= max;
      results.push({
        ruleId: rule.id,
        ruleName: rule.name,
        ruleVersion: rule.version,
        operator: rule.operator,
        severity: rule.severity,
        dimension,
        status: ok ? 'PASS' : 'FAIL',
        evaluatedCount: 1,
        passedCount: ok ? 1 : 0,
        failedCount: ok ? 0 : 1,
        skippedCount: 0,
        failureRate: ok ? 0 : 1,
        durationMs: Number((performance.now() - rStart).toFixed(2)),
        reason: ok
          ? `Row count ${count} is within [${min}, ${max}].`
          : `Row count ${count} is outside [${min}, ${max}].`,
        failureSamples: [],
      });
      continue;
    }

    if (rule.operator === 'duplicate_rows') {
      const seen = new Map<string, number>();
      const failureSamples: FailureSample[] = [];
      let excessRows = 0;
      let dupGroups = 0;
      for (let i = 0; i < evaluatedRows.length; i++) {
        const key = JSON.stringify(evaluatedRows[i]);
        const prev = seen.get(key) ?? 0;
        if (prev === 1) dupGroups++;
        if (prev >= 1) {
          excessRows++;
          affectedRowsSet.add(i + 1);
          totalViolationEvents++;
          if (failureSamples.length < maxSamples) {
            failureSamples.push({
              rowNumber: i + 1,
              values: { row: key.slice(0, 120) },
              reason: 'Exact duplicate row.',
            });
          }
        }
        seen.set(key, prev + 1);
      }
      const maxDupGroups = rule.params.maxDuplicateGroups ?? 0;
      const ok = dupGroups <= maxDupGroups;
      results.push({
        ruleId: rule.id,
        ruleName: rule.name,
        ruleVersion: rule.version,
        operator: rule.operator,
        severity: rule.severity,
        dimension,
        status: ok ? 'PASS' : 'FAIL',
        evaluatedCount: evaluatedRows.length,
        passedCount: evaluatedRows.length - excessRows,
        failedCount: excessRows,
        skippedCount: 0,
        failureRate: evaluatedRows.length > 0 ? excessRows / evaluatedRows.length : null,
        durationMs: Number((performance.now() - rStart).toFixed(2)),
        reason: ok
          ? `${dupGroups} duplicate row group(s) within limit ${maxDupGroups}.`
          : `${dupGroups} duplicate row group(s) (${excessRows} excess rows) exceed limit ${maxDupGroups}.`,
        failureSamples,
      });
      continue;
    }

    // Safe AST Cross-Column Expression Validation (PRD §25)
    if (rule.operator === 'cross_column_expression') {
      const exprText = rule.params.expression?.trim();
      if (!exprText) {
        results.push(makeError('cross_column_expression requires expression parameter.'));
        continue;
      }
      let ast;
      try {
        ast = parseExpression(exprText);
      } catch (err) {
        results.push(makeError(err instanceof Error ? err.message : 'Invalid expression syntax.'));
        continue;
      }
      const refCols = Array.from(collectExpressionColumns(ast));
      const missing = refCols.filter((c) => !colIndexMap.has(c));
      if (missing.length > 0) {
        results.push(makeError(`Expression references unknown column(s): ${missing.join(', ')}.`));
        continue;
      }
      let tolDec: Decimal;
      try {
        tolDec = new Decimal(rule.params.tolerance ?? '0');
      } catch {
        results.push(makeError('Invalid tolerance decimal in cross_column_expression.'));
        continue;
      }

      let evaluatedCount = 0;
      let passedCount = 0;
      let failedCount = 0;
      let skippedCount = 0;
      const failureSamples: FailureSample[] = [];

      for (let rIdx = 0; rIdx < evaluatedRows.length; rIdx++) {
        if (rIdx % 10_000 === 0 && input.signal?.aborted) {
          cancelled = true;
          break;
        }
        const row = evaluatedRows[rIdx]!;
        const rowMap: Record<string, string> = {};
        for (const colName of refCols) {
          rowMap[colName] = row[colIndexMap.get(colName)!] ?? '';
        }
        try {
          const val = evaluateExpressionAst(ast, rowMap, nullSet, tolDec);
          if (val === null) {
            if (rule.nullPolicy === 'ignore_null') {
              skippedCount++;
              continue;
            }
            evaluatedCount++;
            if (rule.nullPolicy === 'pass_on_null') {
              passedCount++;
            } else {
              failedCount++;
              affectedRowsSet.add(rIdx + 1);
              totalViolationEvents++;
              if (failureSamples.length < maxSamples) {
                failureSamples.push({
                  rowNumber: rIdx + 1,
                  values: rowMap,
                  reason: 'Null value in expression under fail_on_null policy.',
                });
              }
            }
            continue;
          }
          evaluatedCount++;
          if (val === true) {
            passedCount++;
          } else {
            failedCount++;
            affectedRowsSet.add(rIdx + 1);
            totalViolationEvents++;
            if (failureSamples.length < maxSamples) {
              failureSamples.push({
                rowNumber: rIdx + 1,
                values: rowMap,
                reason: `Expression "${exprText}" evaluated to false.`,
              });
            }
          }
        } catch (err) {
          evaluatedCount++;
          failedCount++;
          affectedRowsSet.add(rIdx + 1);
          totalViolationEvents++;
          if (failureSamples.length < maxSamples) {
            failureSamples.push({
              rowNumber: rIdx + 1,
              values: rowMap,
              reason: err instanceof Error ? err.message : 'Expression evaluation error.',
            });
          }
        }
      }

      const { passed, failureRate } = evaluateThreshold(failedCount, evaluatedCount, rule);
      results.push({
        ruleId: rule.id,
        ruleName: rule.name,
        ruleVersion: rule.version,
        operator: rule.operator,
        severity: rule.severity,
        dimension,
        status: passed ? 'PASS' : 'FAIL',
        evaluatedCount,
        passedCount,
        failedCount,
        skippedCount,
        failureRate,
        durationMs: Number((performance.now() - rStart).toFixed(2)),
        reason: passed
          ? `Expression passed (${passedCount}/${evaluatedCount} evaluated).`
          : `Expression failed (${failedCount}/${evaluatedCount} evaluated).`,
        failureSamples,
      });
      continue;
    }

    // Functional Dependency Validation: Determinant(s) -> Dependent (PRD §28)
    if (rule.operator === 'functional_dependency') {
      const detCols = rule.params.determinantColumns?.length
        ? rule.params.determinantColumns
        : rule.columns.slice(0, -1);
      const depCol = rule.params.dependentColumn ?? rule.columns[rule.columns.length - 1];
      if (detCols.length === 0 || !depCol) {
        results.push(makeError('functional_dependency requires determinantColumns and dependentColumn.'));
        continue;
      }
      const detIdxs = detCols.map((c) => colIndexMap.get(c));
      const depIdx = colIndexMap.get(depCol);
      if (detIdxs.some((i) => i === undefined) || depIdx === undefined) {
        results.push(makeError('functional_dependency references missing column(s).'));
        continue;
      }

      const groups = new Map<string, Map<string, number[]>>();
      let evaluatedCount = 0;
      let skippedCount = 0;

      for (let rIdx = 0; rIdx < evaluatedRows.length; rIdx++) {
        if (rIdx % 10_000 === 0 && input.signal?.aborted) {
          cancelled = true;
          break;
        }
        const row = evaluatedRows[rIdx]!;
        const detVals = detIdxs.map((ci) => row[ci!] ?? '');
        const depVal = row[depIdx] ?? '';
        if (detVals.some((v) => isNullCell(v, nullSet)) || isNullCell(depVal, nullSet)) {
          skippedCount++;
          continue;
        }
        evaluatedCount++;
        const detKey = JSON.stringify(detVals);
        let depMap = groups.get(detKey);
        if (!depMap) {
          depMap = new Map<string, number[]>();
          groups.set(detKey, depMap);
        }
        const rowsForDep = depMap.get(depVal) ?? [];
        rowsForDep.push(rIdx);
        depMap.set(depVal, rowsForDep);
      }

      let failedCount = 0;
      let conflictingGroups = 0;
      const failureSamples: FailureSample[] = [];

      for (const [detKey, depMap] of groups.entries()) {
        if (depMap.size > 1) {
          conflictingGroups++;
          const observedValues = Array.from(depMap.keys()).slice(0, 4).join(', ');
          // All rows in conflicting groups beyond the dominant value count as conflicts
          let maxGroupSize = 0;
          let groupTotal = 0;
          for (const idxs of depMap.values()) {
            groupTotal += idxs.length;
            if (idxs.length > maxGroupSize) maxGroupSize = idxs.length;
          }
          const conflictRowsInGroup = groupTotal - maxGroupSize;
          failedCount += conflictRowsInGroup;

          for (const idxs of depMap.values()) {
            if (idxs.length === maxGroupSize) continue;
            for (const rIdx of idxs) {
              affectedRowsSet.add(rIdx + 1);
              totalViolationEvents++;
              if (failureSamples.length < maxSamples) {
                const row = evaluatedRows[rIdx]!;
                failureSamples.push({
                  rowNumber: rIdx + 1,
                  values: {
                    determinant: detKey,
                    [depCol]: row[depIdx] ?? '',
                  },
                  reason: `Functional dependency ${detCols.join('+')} -> ${depCol} conflict (observed: ${observedValues}).`,
                });
              }
            }
          }
        }
      }

      const passedCount = Math.max(0, evaluatedCount - failedCount);
      const { passed, failureRate } = evaluateThreshold(failedCount, evaluatedCount, rule);
      results.push({
        ruleId: rule.id,
        ruleName: rule.name,
        ruleVersion: rule.version,
        operator: rule.operator,
        severity: rule.severity,
        dimension,
        status: passed ? 'PASS' : 'FAIL',
        evaluatedCount,
        passedCount,
        failedCount,
        skippedCount,
        failureRate,
        durationMs: Number((performance.now() - rStart).toFixed(2)),
        reason: passed
          ? `Dependency ${detCols.join('+')} -> ${depCol} held across ${groups.size} determinant group(s).`
          : `${conflictingGroups} conflicting determinant group(s) (${failedCount} conflicting rows) for ${detCols.join('+')} -> ${depCol}.`,
        failureSamples,
      });
      continue;
    }

    // Validate required columns exist
    const colIndices = rule.columns.map((c) => colIndexMap.get(c));
    if (rule.columns.length === 0 || colIndices.some((idx) => idx === undefined)) {
      results.push(makeError(`Referenced column(s) [${rule.columns.join(', ')}] not found in schema.`));
      continue;
    }
    const primaryIdx = colIndices[0]!;
    const primaryName = rule.columns[0]!;

    // Unique key (single or composite)
    if (rule.operator === 'unique_key') {
      const keyCounts = new Map<string, number[]>();
      let evaluatedCount = 0;
      let skippedCount = 0;
      let failedCount = 0;
      const failureSamples: FailureSample[] = [];

      for (let rIdx = 0; rIdx < evaluatedRows.length; rIdx++) {
        const row = evaluatedRows[rIdx]!;
        const parts = colIndices.map((ci) => row[ci!] ?? '');
        const hasNullPart = parts.some((p) => isNullCell(p, nullSet));
        if (hasNullPart) {
          if (rule.nullPolicy === 'fail_on_null') {
            evaluatedCount++;
            failedCount++;
            affectedRowsSet.add(rIdx + 1);
            totalViolationEvents++;
            if (failureSamples.length < maxSamples) {
              failureSamples.push({
                rowNumber: rIdx + 1,
                values: Object.fromEntries(rule.columns.map((c, i) => [c, parts[i] ?? ''])),
                reason: 'Key contains null value.',
              });
            }
          } else if (rule.nullPolicy === 'ignore_null') {
            skippedCount++;
          } else {
            evaluatedCount++;
          }
          continue;
        }
        evaluatedCount++;
        const compositeKey = JSON.stringify(parts);
        const list = keyCounts.get(compositeKey) ?? [];
        list.push(rIdx);
        keyCounts.set(compositeKey, list);
      }

      for (const [, rowList] of keyCounts.entries()) {
        if (rowList.length > 1) {
          // Excess duplicate occurrences fail
          const dupCount = rowList.length - 1;
          failedCount += dupCount;
          totalViolationEvents += dupCount;
          for (let k = 1; k < rowList.length; k++) {
            const rIdx = rowList[k]!;
            affectedRowsSet.add(rIdx + 1);
            if (failureSamples.length < maxSamples) {
              const row = evaluatedRows[rIdx]!;
              failureSamples.push({
                rowNumber: rIdx + 1,
                values: Object.fromEntries(rule.columns.map((c, i) => [c, row[colIndices[i]!] ?? ''])),
                reason: `Duplicate key occurrence (${rowList.length}x).`,
              });
            }
          }
        }
      }

      const passedCount = Math.max(0, evaluatedCount - failedCount);
      const { passed, failureRate } = evaluateThreshold(failedCount, evaluatedCount, rule);
      results.push({
        ruleId: rule.id,
        ruleName: rule.name,
        ruleVersion: rule.version,
        operator: rule.operator,
        severity: rule.severity,
        dimension,
        status: passed ? 'PASS' : 'FAIL',
        evaluatedCount,
        passedCount,
        failedCount,
        skippedCount,
        failureRate,
        durationMs: Number((performance.now() - rStart).toFixed(2)),
        reason: passed
          ? `Unique key check passed (${failedCount} violations).`
          : `${failedCount} key violation(s) on [${rule.columns.join(', ')}].`,
        failureSamples,
      });
      continue;
    }

    // Aggregate reconciliation (exact Decimal arithmetic)
    if (rule.operator === 'aggregate_reconciliation') {
      const fn = rule.params.aggregateFn ?? 'sum';
      if (!rule.params.expectedAggregate) {
        results.push(makeError('aggregate_reconciliation requires expectedAggregate parameter.'));
        continue;
      }
      let expectedDec: Decimal;
      let tolDec: Decimal;
      try {
        expectedDec = new Decimal(rule.params.expectedAggregate);
        tolDec = new Decimal(rule.params.tolerance ?? '0');
      } catch {
        results.push(makeError('Invalid decimal in expectedAggregate or tolerance.'));
        continue;
      }

      let sum = new Decimal(0);
      let count = 0;
      let parseErrors = 0;

      for (const row of evaluatedRows) {
        const raw = row[primaryIdx] ?? '';
        if (isNullCell(raw, nullSet)) continue;
        try {
          sum = sum.plus(new Decimal(raw.trim()));
          count++;
        } catch {
          parseErrors++;
        }
      }

      if (parseErrors > 0) {
        results.push(makeError(`${parseErrors} non-numeric value(s) in aggregate column.`));
        continue;
      }

      const actual =
        fn === 'count' ? new Decimal(count) : fn === 'avg' && count > 0 ? sum.div(count) : sum;
      const diff = actual.minus(expectedDec).abs();
      const ok = diff.lte(tolDec);

      results.push({
        ruleId: rule.id,
        ruleName: rule.name,
        ruleVersion: rule.version,
        operator: rule.operator,
        severity: rule.severity,
        dimension,
        status: ok ? 'PASS' : 'FAIL',
        evaluatedCount: count,
        passedCount: ok ? count : 0,
        failedCount: ok ? 0 : count,
        skippedCount: evaluatedRows.length - count,
        failureRate: ok ? 0 : 1,
        durationMs: Number((performance.now() - rStart).toFixed(2)),
        reason: ok
          ? `${fn}(${primaryName}) = ${actual.toString()} within ±${tolDec.toString()} of ${expectedDec.toString()}.`
          : `${fn}(${primaryName}) = ${actual.toString()} differs from ${expectedDec.toString()} by ${diff.toString()} (> ±${tolDec.toString()}).`,
        failureSamples: [],
      });
      continue;
    }

    // Pre-compile RE2JS regex or validate cross-column / conditional params
    let compiledRe2: RE2JS | null = null;
    if (rule.operator === 'regex') {
      if (!rule.params.pattern) {
        results.push(makeError('regex rule requires pattern parameter.'));
        continue;
      }
      try {
        compiledRe2 = RE2JS.compile(rule.params.pattern);
      } catch (err) {
        results.push(
          makeError(`Invalid regex pattern: ${err instanceof Error ? err.message : 'syntax error'}`)
        );
        continue;
      }
    }

    let otherColIdx: number | undefined;
    if (rule.operator === 'cross_column_comparison') {
      if (!rule.params.otherColumn || !rule.params.comparisonOp) {
        results.push(makeError('cross_column_comparison requires otherColumn and comparisonOp.'));
        continue;
      }
      otherColIdx = colIndexMap.get(rule.params.otherColumn);
      if (otherColIdx === undefined) {
        results.push(makeError(`otherColumn "${rule.params.otherColumn}" not found in schema.`));
        continue;
      }
    }

    let whenColIdx: number | undefined;
    if (rule.operator === 'conditional_required') {
      if (!rule.params.whenColumn || rule.params.whenEquals === undefined) {
        results.push(makeError('conditional_required requires whenColumn and whenEquals.'));
        continue;
      }
      whenColIdx = colIndexMap.get(rule.params.whenColumn);
      if (whenColIdx === undefined) {
        results.push(makeError(`whenColumn "${rule.params.whenColumn}" not found in schema.`));
        continue;
      }
    }

    const acceptedSet =
      rule.operator === 'accepted_values'
        ? new Set(
            (rule.params.values ?? []).map((v) =>
              rule.params.caseSensitive === false ? v.toLowerCase() : v
            )
          )
        : null;

    const fkSet =
      rule.operator === 'foreign_key' ? new Set(rule.params.referenceValues ?? []) : null;

    // Row-by-row evaluation
    let evaluatedCount = 0;
    let passedCount = 0;
    let failedCount = 0;
    let skippedCount = 0;
    const failureSamples: FailureSample[] = [];

    for (let rIdx = 0; rIdx < evaluatedRows.length; rIdx++) {
      const row = evaluatedRows[rIdx]!;
      const raw = row[primaryIdx] ?? '';
      const isNull = isNullCell(raw, nullSet);

      if (rule.operator === 'not_null') {
        evaluatedCount++;
        if (isNull) {
          failedCount++;
          affectedRowsSet.add(rIdx + 1);
          totalViolationEvents++;
          if (failureSamples.length < maxSamples) {
            failureSamples.push({
              rowNumber: rIdx + 1,
              values: { [primaryName]: raw },
              reason: 'Value is null.',
            });
          }
        } else {
          passedCount++;
        }
        continue;
      }

      if (rule.operator === 'not_blank') {
        evaluatedCount++;
        if (isNull || raw.trim().length === 0) {
          failedCount++;
          affectedRowsSet.add(rIdx + 1);
          totalViolationEvents++;
          if (failureSamples.length < maxSamples) {
            failureSamples.push({
              rowNumber: rIdx + 1,
              values: { [primaryName]: raw },
              reason: 'Value is null or whitespace-only.',
            });
          }
        } else {
          passedCount++;
        }
        continue;
      }

      if (rule.operator === 'conditional_required') {
        const whenVal = row[whenColIdx!] ?? '';
        if (whenVal !== rule.params.whenEquals) {
          skippedCount++;
          continue;
        }
        evaluatedCount++;
        if (isNull || raw.trim().length === 0) {
          failedCount++;
          affectedRowsSet.add(rIdx + 1);
          totalViolationEvents++;
          if (failureSamples.length < maxSamples) {
            failureSamples.push({
              rowNumber: rIdx + 1,
              values: { [rule.params.whenColumn!]: whenVal, [primaryName]: raw },
              reason: `Required when ${rule.params.whenColumn} == "${rule.params.whenEquals}".`,
            });
          }
        } else {
          passedCount++;
        }
        continue;
      }

      // Null policy for value-level rules
      if (isNull) {
        if (rule.nullPolicy === 'ignore_null') {
          skippedCount++;
        } else if (rule.nullPolicy === 'pass_on_null') {
          evaluatedCount++;
          passedCount++;
        } else {
          evaluatedCount++;
          failedCount++;
          affectedRowsSet.add(rIdx + 1);
          totalViolationEvents++;
          if (failureSamples.length < maxSamples) {
            failureSamples.push({
              rowNumber: rIdx + 1,
              values: { [primaryName]: raw },
              reason: 'Null value failed under fail_on_null policy.',
            });
          }
        }
        continue;
      }

      evaluatedCount++;
      let rowPassed = false;
      let failReason = 'Rule condition failed.';

      switch (rule.operator) {
        case 'accepted_values': {
          const cmpVal = rule.params.caseSensitive === false ? raw.toLowerCase() : raw;
          rowPassed = acceptedSet!.has(cmpVal);
          failReason = `"${raw}" is not in accepted values.`;
          break;
        }
        case 'numeric_range': {
          const num = Number(raw.trim());
          if (!Number.isFinite(num)) {
            rowPassed = false;
            failReason = `"${raw}" is not a valid number.`;
          } else {
            const min = rule.params.min ?? Number.NEGATIVE_INFINITY;
            const max = rule.params.max ?? Number.POSITIVE_INFINITY;
            rowPassed = num >= min && num <= max;
            failReason = `${num} is outside inclusive range [${min}, ${max}].`;
          }
          break;
        }
        case 'date_range': {
          const trimmed = raw.trim();
          if (!isValidIsoDate(trimmed)) {
            rowPassed = false;
            failReason = `"${raw}" is not a valid ISO calendar date.`;
          } else {
            const minD = rule.params.minDate ?? '0000-01-01';
            const maxD = rule.params.maxDate ?? '9999-12-31';
            rowPassed = trimmed >= minD && trimmed <= maxD;
            failReason = `${trimmed} is outside [${minD}, ${maxD}].`;
          }
          break;
        }
        case 'regex': {
          rowPassed = compiledRe2!.matcher(raw).matches();
          failReason = `"${raw}" did not match pattern /${rule.params.pattern}/.`;
          break;
        }
        case 'type_check': {
          const target = rule.params.targetType ?? 'string';
          rowPassed = matchesLogicalType(raw, target);
          failReason = `"${raw}" is not a valid ${target}.`;
          break;
        }
        case 'length_range': {
          const minL = rule.params.minLength ?? 0;
          const maxL = rule.params.maxLength ?? Number.POSITIVE_INFINITY;
          rowPassed = raw.length >= minL && raw.length <= maxL;
          failReason = `Length ${raw.length} is outside [${minL}, ${maxL}].`;
          break;
        }
        case 'cross_column_comparison': {
          const otherRaw = row[otherColIdx!] ?? '';
          if (isNullCell(otherRaw, nullSet)) {
            rowPassed = false;
            failReason = `Comparison target ${rule.params.otherColumn} is null.`;
          } else if (isValidIsoDate(raw.trim()) && isValidIsoDate(otherRaw.trim())) {
            const aDate = raw.trim();
            const bDate = otherRaw.trim();
            const op = rule.params.comparisonOp!;
            rowPassed =
              op === 'eq'
                ? aDate === bDate
                : op === 'neq'
                  ? aDate !== bDate
                  : op === 'lt'
                    ? aDate < bDate
                    : op === 'lte'
                      ? aDate <= bDate
                      : op === 'gt'
                        ? aDate > bDate
                        : aDate >= bDate;
            failReason = `${aDate} is not ${op} ${bDate}.`;
          } else {
            try {
              const a = new Decimal(raw.trim());
              const b = new Decimal(otherRaw.trim());
              rowPassed = compareDecimal(a, b, rule.params.comparisonOp!);
              failReason = `${raw} is not ${rule.params.comparisonOp} ${otherRaw}.`;
            } catch {
              rowPassed = false;
              failReason = `Non-numeric comparison between "${raw}" and "${otherRaw}".`;
            }
          }
          break;
        }
        case 'foreign_key': {
          rowPassed = fkSet!.has(raw);
          failReason = `"${raw}" not found in reference set.`;
          break;
        }
      }

      if (rowPassed) {
        passedCount++;
      } else {
        failedCount++;
        affectedRowsSet.add(rIdx + 1);
        totalViolationEvents++;
        if (failureSamples.length < maxSamples) {
          failureSamples.push({
            rowNumber: rIdx + 1,
            values: { [primaryName]: raw },
            reason: failReason,
          });
        }
      }
    }

    const { passed, failureRate } = evaluateThreshold(failedCount, evaluatedCount, rule);
    results.push({
      ruleId: rule.id,
      ruleName: rule.name,
      ruleVersion: rule.version,
      operator: rule.operator,
      severity: rule.severity,
      dimension,
      status: passed ? 'PASS' : 'FAIL',
      evaluatedCount,
      passedCount,
      failedCount,
      skippedCount,
      failureRate,
      durationMs: Number((performance.now() - rStart).toFixed(2)),
      reason: passed
        ? `Passed (${passedCount}/${evaluatedCount} evaluated).`
        : `Failed (${failedCount}/${evaluatedCount} evaluated).`,
      failureSamples,
    });
  }

  let overallStatus: RunStatus = 'PASS';
  if (cancelled) {
    overallStatus = 'CANCELLED';
  } else if (results.some((r) => r.status === 'ERROR')) {
    overallStatus = 'ERROR';
  } else if (results.some((r) => r.status === 'FAIL')) {
    overallStatus = 'FAIL';
  } else if (results.length > 0 && results.every((r) => r.status === 'SKIPPED')) {
    overallStatus = 'SKIPPED';
  }

  return {
    id: input.runId,
    datasetId: input.datasetId,
    datasetFingerprint: input.datasetFingerprint,
    rulePackVersion: input.rulePack.version,
    engineVersion: ENGINE_VERSION,
    status: overallStatus,
    startedAt,
    endedAt: new Date().toISOString(),
    durationMs: Number((performance.now() - startMs).toFixed(2)),
    sampling,
    results,
    distinctAffectedRows: affectedRowsSet.size,
    totalViolationEvents,
    warnings:
      sampling.exactness === 'SAMPLED'
        ? [sampling.limitations]
        : [],
  };
}
