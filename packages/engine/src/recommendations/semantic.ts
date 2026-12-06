import type {
  Column,
  ColumnProfile,
  Profile,
  SemanticColumnCategory,
  SemanticColumnClassification,
} from '@dataverity/contracts';
import { RE2JS } from 're2js';
import { SAFE_PATTERN_SPECS } from './patterns.js';

const EMAIL_RE = RE2JS.compile(SAFE_PATTERN_SPECS.email.pattern);
const PHONE_RE = RE2JS.compile(SAFE_PATTERN_SPECS.phone.pattern);
const CURRENCY_RE = RE2JS.compile(SAFE_PATTERN_SPECS.iso_currency.pattern);
const ISO_DATE_RE = RE2JS.compile(SAFE_PATTERN_SPECS.iso_date.pattern);
const TIMESTAMP_RE = RE2JS.compile('^\\d{4}-\\d{2}-\\d{2}[T ]\\d{2}:\\d{2}');

function normalizeTokens(name: string): string[] {
  return name
    .replace(/([a-z])([A-Z])/g, '$1_$2')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

function hasAnyToken(tokens: string[], targets: string[]): boolean {
  return targets.some((t) => tokens.includes(t));
}

function collectSampleValues(rows: string[][], colIdx: number, limit = 200): string[] {
  const vals: string[] = [];
  for (let i = 0; i < rows.length && vals.length < limit; i++) {
    const v = (rows[i]?.[colIdx] ?? '').trim();
    if (v.length > 0 && v.toUpperCase() !== 'NULL' && v.toUpperCase() !== 'NA') {
      vals.push(v);
    }
  }
  return vals;
}

function matchRatio(values: string[], re: RE2JS): number {
  if (values.length === 0) return 0;
  let hits = 0;
  for (const v of values) {
    if (re.matches(v)) hits++;
  }
  return hits / values.length;
}

/**
 * Classifies columns into explainable semantic categories using name tokens,
 * inferred types, value patterns, distinct ratios, and numeric distributions.
 * Classifications are strictly inferred observations, never verified business definitions.
 */
export function classifyColumns(
  schema: Column[],
  profile: Profile,
  evaluatedRows: string[][]
): SemanticColumnClassification[] {
  const profileByName = new Map<string, ColumnProfile>();
  for (const cp of profile.columns) {
    profileByName.set(cp.columnName, cp);
  }

  return schema.map((col, colIdx) => {
    const cp = profileByName.get(col.name);
    const tokens = normalizeTokens(col.name);
    const samples = collectSampleValues(evaluatedRows, colIdx);
    const nonNull = cp?.nonNullCount ?? samples.length;
    const distinct = cp?.distinctCount ?? new Set(samples).size;
    const distinctRatio = nonNull > 0 ? distinct / nonNull : 0;
    const evidence: string[] = [
      `Inferred type: ${col.logicalType}; non-null: ${nonNull}, distinct: ${distinct}.`,
    ];

    let category: SemanticColumnCategory = 'unknown';

    const emailRatio = matchRatio(samples, EMAIL_RE);
    const phoneRatio = matchRatio(samples, PHONE_RE);
    const currencyRatio = matchRatio(samples, CURRENCY_RE);
    const dateRatio = matchRatio(samples, ISO_DATE_RE);
    const tsRatio = matchRatio(samples, TIMESTAMP_RE);

    if (col.logicalType === 'boolean') {
      category = 'boolean';
      evidence.push('Boolean logical type with binary true/false-like values.');
    } else if (emailRatio >= 0.7 && (hasAnyToken(tokens, ['email', 'mail']) || emailRatio >= 0.9)) {
      category = 'email_address';
      evidence.push(`${(emailRatio * 100).toFixed(0)}% of sampled values match email syntax.`);
    } else if (
      col.logicalType === 'datetime' ||
      tsRatio >= 0.7 ||
      (hasAnyToken(tokens, ['timestamp', 'created', 'updated', 'at']) && tsRatio >= 0.5)
    ) {
      category = 'timestamp';
      evidence.push('Timestamp/datetime values observed.');
    } else if (
      col.logicalType === 'date' ||
      dateRatio >= 0.7 ||
      (hasAnyToken(tokens, ['date', 'dob', 'disbursement', 'delivery', 'due', 'order']) && dateRatio >= 0.5)
    ) {
      category = 'date';
      evidence.push('Date-formatted values observed.');
    } else if (
      hasAnyToken(tokens, ['currency', 'curr', 'ccy']) &&
      currencyRatio >= 0.6 &&
      distinct <= 30
    ) {
      category = 'currency';
      evidence.push(`Low-cardinality 3-letter currency codes (${distinct} distinct).`);
    } else if (
      (col.logicalType === 'integer' || col.logicalType === 'decimal') &&
      hasAnyToken(tokens, ['age'])
    ) {
      category = 'age';
      evidence.push(`Numeric age-named column (observed min=${cp?.min}, max=${cp?.max}).`);
    } else if (
      (col.logicalType === 'integer' || col.logicalType === 'decimal') &&
      hasAnyToken(tokens, ['pct', 'percent', 'percentage', 'rate', 'ratio'])
    ) {
      category = 'percentage';
      evidence.push(`Numeric percentage/rate column (observed min=${cp?.min}, max=${cp?.max}).`);
    } else if (
      (col.logicalType === 'integer' || col.logicalType === 'decimal') &&
      hasAnyToken(tokens, ['amount', 'price', 'total', 'salary', 'loan', 'paid', 'balance', 'outstanding', 'cost', 'revenue', 'deductions', 'fee', 'tax'])
    ) {
      category = 'monetary_amount';
      evidence.push(`Numeric monetary-named column (observed min=${cp?.min}, max=${cp?.max}).`);
    } else if (
      (col.logicalType === 'integer' || col.logicalType === 'decimal') &&
      hasAnyToken(tokens, ['qty', 'quantity', 'units', 'count', 'items'])
    ) {
      category = 'quantity';
      evidence.push(`Numeric quantity-named column (observed min=${cp?.min}, max=${cp?.max}).`);
    } else if (
      hasAnyToken(tokens, ['phone', 'mobile', 'tel', 'contact']) &&
      phoneRatio >= 0.6
    ) {
      category = 'phone_number';
      evidence.push(`${(phoneRatio * 100).toFixed(0)}% of sampled values match phone pattern.`);
    } else if (
      hasAnyToken(tokens, ['zip', 'postal', 'pincode', 'country', 'state', 'region', 'geo']) &&
      col.logicalType === 'string'
    ) {
      category = 'geographic_code';
      evidence.push('Geographic/postal code naming and string representation.');
    } else if (hasAnyToken(tokens, ['customer', 'cust', 'client']) && hasAnyToken(tokens, ['id', 'code', 'key', 'no', 'num', 'number'])) {
      category = 'customer_identifier';
      evidence.push(`Customer identifier naming with ${distinct} distinct values.`);
    } else if (hasAnyToken(tokens, ['employee', 'emp', 'staff']) && hasAnyToken(tokens, ['id', 'code', 'key', 'no', 'num'])) {
      category = 'employee_identifier';
      evidence.push(`Employee identifier naming with ${distinct} distinct values.`);
    } else if (hasAnyToken(tokens, ['order', 'ord', 'invoice', 'txn', 'transaction']) && hasAnyToken(tokens, ['id', 'code', 'key', 'no', 'num'])) {
      category = 'order_identifier';
      evidence.push(`Order/transaction identifier naming with ${distinct} distinct values.`);
    } else if (hasAnyToken(tokens, ['shipment', 'ship', 'tracking']) && hasAnyToken(tokens, ['id', 'code', 'key', 'no', 'num'])) {
      category = 'shipment_identifier';
      evidence.push(`Shipment identifier naming with ${distinct} distinct values.`);
    } else if (
      hasAnyToken(tokens, ['id', 'key', 'code', 'uuid', 'sku']) &&
      (distinctRatio >= 0.5 || col.logicalType === 'string')
    ) {
      category = 'identifier';
      evidence.push(`Identifier-like naming with ${(distinctRatio * 100).toFixed(1)}% distinctness.`);
    } else if (hasAnyToken(tokens, ['status', 'state', 'stage']) && distinct <= 30) {
      category = 'status';
      evidence.push(`Status-named column with ${distinct} distinct values.`);
    } else if (
      col.logicalType === 'string' &&
      distinct >= 2 &&
      distinct <= 20 &&
      distinctRatio <= 0.5
    ) {
      category = 'category';
      evidence.push(`Low-cardinality string column (${distinct} distinct values).`);
    } else if (
      col.logicalType === 'string' &&
      (cp?.maxLength ?? 0) > 40 &&
      distinctRatio > 0.5
    ) {
      category = 'free_text_description';
      evidence.push(`Long variable text (maxLength=${cp?.maxLength}, high cardinality).`);
    }

    return {
      columnName: col.name,
      category,
      evidence,
      inferredObservationOnly: true as const,
    };
  });
}
