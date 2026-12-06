import { formatCrossColumnComparison } from '@dataverity/engine';
import type { Column, Rule, RuleOperator, RulePack } from '@dataverity/contracts';
import { collectExpressionColumns, parseExpression } from '@dataverity/engine';
import { STARTER_RULE_PACKS } from '@dataverity/fixtures';

export const EMPTY_CUSTOM_PACK: RulePack = {
  schemaVersion: '1.0.0',
  id: 'custom-pack',
  name: 'Custom Rule Pack',
  description: 'User-defined custom rule pack',
  version: '1.0.0',
  isSyntheticStarter: false,
  rules: [],
};

let ruleIdCounter = 0;

export function createUniqueRuleId(prefix = 'custom'): string {
  ruleIdCounter += 1;
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function') {
    return `${prefix}-${globalThis.crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${ruleIdCounter}`;
}

export type RuleCompatibilityStatus =
  | 'Compatible'
  | 'Requires mapping'
  | 'Missing column'
  | 'Disabled';

export interface RuleCompatibility {
  status: RuleCompatibilityStatus;
  referencedColumns: string[];
  missingColumns: string[];
  mappableColumns: Array<{ from: string; to: string }>;
}

export function normalizeColKey(name: string): string {
  return name.toLowerCase().replace(/[\s_-]+/g, '');
}

export function getRuleReferencedColumns(rule: Rule): string[] {
  const cols = new Set<string>(rule.columns);
  if (rule.operator === 'cross_column_expression' && rule.params.expression) {
    try {
      for (const c of collectExpressionColumns(parseExpression(rule.params.expression))) {
        cols.add(c);
      }
    } catch {
      // Invalid expression is reported by rule validation/execution
    }
  }
  if (rule.operator === 'cross_column_comparison' && rule.params.otherColumn) {
    cols.add(rule.params.otherColumn);
  }
  if (rule.operator === 'functional_dependency') {
    for (const c of rule.params.determinantColumns ?? []) cols.add(c);
    if (rule.params.dependentColumn) cols.add(rule.params.dependentColumn);
  }
  return Array.from(cols);
}

export function assessRuleCompatibility(rule: Rule, schemaNames: string[]): RuleCompatibility {
  const referencedColumns = getRuleReferencedColumns(rule);
  const missingColumns: string[] = [];
  const mappableColumns: Array<{ from: string; to: string }> = [];

  for (const col of referencedColumns) {
    if (schemaNames.includes(col)) continue;
    const norm = normalizeColKey(col);
    const matches = schemaNames.filter((s) => normalizeColKey(s) === norm);
    if (matches.length === 1) {
      mappableColumns.push({ from: col, to: matches[0]! });
    } else {
      missingColumns.push(col);
    }
  }

  let status: RuleCompatibilityStatus = 'Compatible';
  if (!rule.enabled) {
    status = 'Disabled';
  } else if (missingColumns.length > 0) {
    status = 'Missing column';
  } else if (mappableColumns.length > 0) {
    status = 'Requires mapping';
  }

  return { status, referencedColumns, missingColumns, mappableColumns };
}

export function isPackFullyCompatible(candidate: RulePack, schemaNames: string[]): boolean {
  return candidate.rules.every((r) => {
    const compat = assessRuleCompatibility(r, schemaNames);
    return compat.status === 'Compatible' || compat.status === 'Disabled';
  });
}

export function selectDefaultRulePackForSchema(schema: Column[]): RulePack {
  const starter = STARTER_RULE_PACKS[0];
  const schemaNames = schema.map((c) => c.name);
  if (starter && isPackFullyCompatible(starter, schemaNames)) {
    return structuredClone(starter);
  }
  return structuredClone(EMPTY_CUSTOM_PACK);
}

export function formatRuleParameters(rule: Rule): string {
  switch (rule.operator) {
    case 'numeric_range': {
      const min = rule.params.min !== undefined ? String(rule.params.min) : '-∞';
      const max = rule.params.max !== undefined ? String(rule.params.max) : '+∞';
      return `min: ${min}, max: ${max}`;
    }
    case 'regex':
      return rule.params.pattern ? `/${rule.params.pattern}/` : '—';
    case 'accepted_values':
      return rule.params.values && rule.params.values.length > 0
        ? rule.params.values.join(', ')
        : '—';
    case 'type_check':
      return rule.params.targetType ? `type: ${rule.params.targetType}` : '—';
    case 'cross_column_comparison':
      return formatCrossColumnComparison(rule);
    case 'cross_column_expression':
      return rule.params.expression
        ? `${rule.params.expression}${rule.params.tolerance ? ` (±${rule.params.tolerance})` : ''}`
        : '—';
    case 'functional_dependency': {
      const det = (rule.params.determinantColumns ?? rule.columns).join(', ');
      return rule.params.dependentColumn ? `${det} -> ${rule.params.dependentColumn}` : '—';
    }
    default:
      return '—';
  }
}

export interface RuleDraftValidationResult {
  valid: boolean;
  error?: string;
  columns: string[];
  params: Rule['params'];
  defaultName: string;
}

export function validateRuleDraft(input: {
  operator: RuleOperator;
  primaryColumn: string;
  schema: Column[];
  minStr: string;
  maxStr: string;
  paramText: string;
  dependentColumn: string;
  toleranceStr: string;
}): RuleDraftValidationResult {
  const { operator, primaryColumn, schema, minStr, maxStr, paramText, dependentColumn, toleranceStr } =
    input;

  if (!primaryColumn && operator !== 'cross_column_expression') {
    return {
      valid: false,
      error: 'Select a target column for this rule.',
      columns: [],
      params: {},
      defaultName: '',
    };
  }

  const params: Rule['params'] = {};
  let columns: string[] = primaryColumn ? [primaryColumn] : [];
  let defaultName = `${primaryColumn}: ${operator}`;

  if (operator === 'numeric_range') {
    const minTrim = minStr.trim();
    const maxTrim = maxStr.trim();
    if (!minTrim && !maxTrim) {
      return {
        valid: false,
        error: 'Provide at least a Minimum or Maximum bound for Numeric Range.',
        columns,
        params,
        defaultName,
      };
    }
    if (minTrim) {
      const minVal = Number(minTrim);
      if (Number.isNaN(minVal) || !Number.isFinite(minVal)) {
        return { valid: false, error: 'Minimum value must be a valid finite number.', columns, params, defaultName };
      }
      params.min = minVal;
    }
    if (maxTrim) {
      const maxVal = Number(maxTrim);
      if (Number.isNaN(maxVal) || !Number.isFinite(maxVal)) {
        return { valid: false, error: 'Maximum value must be a valid finite number.', columns, params, defaultName };
      }
      params.max = maxVal;
    }
    if (params.min !== undefined && params.max !== undefined && params.min > params.max) {
      return {
        valid: false,
        error: `Minimum (${params.min}) cannot be greater than Maximum (${params.max}).`,
        columns,
        params,
        defaultName,
      };
    }
    defaultName = `${primaryColumn}: range [${params.min ?? '-∞'}, ${params.max ?? '+∞'}]`;
  } else if (operator === 'regex') {
    const pattern = paramText.trim();
    if (!pattern) {
      return { valid: false, error: 'Regex pattern is required.', columns, params, defaultName };
    }
    try {
      new RegExp(pattern);
    } catch (err) {
      return {
        valid: false,
        error: `Invalid regex pattern: ${err instanceof Error ? err.message : 'syntax error'}`,
        columns,
        params,
        defaultName,
      };
    }
    params.pattern = pattern;
    defaultName = `${primaryColumn}: regex`;
  } else if (operator === 'accepted_values') {
    const values = paramText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (values.length === 0) {
      return {
        valid: false,
        error: 'Enter at least one comma-separated accepted value.',
        columns,
        params,
        defaultName,
      };
    }
    params.values = values;
    defaultName = `${primaryColumn}: accepted_values (${values.length})`;
  } else if (operator === 'type_check') {
    const colObj = schema.find((c) => c.name === primaryColumn);
    params.targetType = colObj?.logicalType ?? 'string';
    defaultName = `${primaryColumn}: type_check (${params.targetType})`;
  } else if (operator === 'cross_column_expression') {
    const expr = paramText.trim();
    if (!expr) {
      return {
        valid: false,
        error: 'Cross-column expression is required (e.g. Total == Qty * Price).',
        columns,
        params,
        defaultName,
      };
    }
    try {
      const ast = parseExpression(expr);
      const exprCols = Array.from(collectExpressionColumns(ast));
      if (exprCols.length === 0) {
        return {
          valid: false,
          error: 'Expression must reference at least one dataset column.',
          columns,
          params,
          defaultName,
        };
      }
      columns = exprCols;
    } catch (err) {
      return {
        valid: false,
        error: `Invalid expression syntax: ${err instanceof Error ? err.message : 'parse error'}`,
        columns,
        params,
        defaultName,
      };
    }
    const tolTrim = toleranceStr.trim();
    if (tolTrim && (Number.isNaN(Number(tolTrim)) || Number(tolTrim) < 0)) {
      return {
        valid: false,
        error: 'Tolerance must be a non-negative number.',
        columns,
        params,
        defaultName,
      };
    }
    params.expression = expr;
    params.tolerance = tolTrim || '0.01';
    defaultName = `${columns.join(', ')}: expression`;
  } else if (operator === 'functional_dependency') {
    const dep = dependentColumn.trim();
    if (!dep) {
      return {
        valid: false,
        error: 'Select a dependent column (B in A -> B).',
        columns,
        params,
        defaultName,
      };
    }
    if (dep === primaryColumn) {
      return {
        valid: false,
        error: 'Determinant column and dependent column must be different.',
        columns,
        params,
        defaultName,
      };
    }
    params.determinantColumns = [primaryColumn];
    params.dependentColumn = dep;
    columns = [primaryColumn, dep];
    defaultName = `${primaryColumn} -> ${dep}`;
  }

  return { valid: true, columns, params, defaultName };
}
