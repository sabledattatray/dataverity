import type { Column, LogicalType } from '@dataverity/contracts';

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const ISO_DATETIME_RE = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?$/i;
const INTEGER_RE = /^[+-]?\d+$/;
const DECIMAL_RE = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/;
const LEADING_ZERO_ID_RE = /^0\d+$/;
const BOOLEAN_SET = new Set(['true', 'false', 'yes', 'no', '0', '1']);

export function isValidIsoCalendarDate(value: string): boolean {
  const match = ISO_DATE_RE.exec(value.trim());
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const d = new Date(Date.UTC(year, month - 1, day));
  return (
    d.getUTCFullYear() === year &&
    d.getUTCMonth() === month - 1 &&
    d.getUTCDate() === day
  );
}

function classifyScalar(raw: string): LogicalType | 'leading_zero_string' | 'large_int_string' {
  const trimmed = raw.trim();
  if (INTEGER_RE.test(trimmed)) {
    const unsigned = trimmed.replace(/^[+-]/, '');
    if (LEADING_ZERO_ID_RE.test(unsigned)) {
      return 'leading_zero_string';
    }
    const num = Number(trimmed);
    if (!Number.isSafeInteger(num)) {
      return 'large_int_string';
    }
    return 'integer';
  }
  if (DECIMAL_RE.test(trimmed) && Number.isFinite(Number(trimmed))) {
    return 'decimal';
  }
  if (isValidIsoCalendarDate(trimmed)) {
    return 'date';
  }
  if (ISO_DATETIME_RE.test(trimmed) && !Number.isNaN(Date.parse(trimmed))) {
    return 'datetime';
  }
  if (BOOLEAN_SET.has(trimmed.toLowerCase())) {
    return 'boolean';
  }
  return 'string';
}

/**
 * Infers column schema from bounded sample rows with ambiguity warnings.
 * Preserves leading-zero identifiers and >MAX_SAFE_INTEGER values as strings (PRD §11).
 */
export function inferSchema(
  headers: string[],
  sampleRows: string[][],
  nullTokens: string[] = ['', 'NULL', 'null', 'NA', 'N/A', 'NaN'],
  inferenceScope: 'full' | 'sample' = 'sample'
): Column[] {
  const nullSet = new Set(nullTokens);
  const usedNames = new Set<string>();

  return headers.map((rawHeader, colIdx) => {
    const baseName = rawHeader.trim() || `column_${colIdx + 1}`;
    let name = baseName;
    let suffix = 2;
    while (usedNames.has(name)) {
      name = `${baseName}_${suffix}`;
      suffix++;
    }
    usedNames.add(name);
    const isDisambiguated = name !== baseName;
    const counts = new Map<string, number>();
    let nonNullCount = 0;
    let nullCount = 0;
    let sawLeadingZero = false;
    let sawLargeInt = false;

    for (const row of sampleRows) {
      const cell = row[colIdx] ?? '';
      if (nullSet.has(cell) || nullSet.has(cell.trim())) {
        nullCount++;
        continue;
      }
      nonNullCount++;
      const kind = classifyScalar(cell);
      if (kind === 'leading_zero_string') {
        sawLeadingZero = true;
        counts.set('string', (counts.get('string') ?? 0) + 1);
      } else if (kind === 'large_int_string') {
        sawLargeInt = true;
        counts.set('string', (counts.get('string') ?? 0) + 1);
      } else {
        counts.set(kind, (counts.get(kind) ?? 0) + 1);
      }
    }

    const warnings: string[] = [];
    if (isDisambiguated) {
      warnings.push(`Duplicate column name "${baseName}" disambiguated to "${name}".`);
    }
    if (sawLeadingZero) {
      warnings.push('Leading zeros detected; preserved as string to avoid corrupting identifiers.');
    }
    if (sawLargeInt) {
      warnings.push('Large integer beyond safe JS precision; preserved as string.');
    }

    let inferredType: LogicalType;
    let confidence: number;
    let matchedCount: number;

    if (nonNullCount === 0) {
      inferredType = 'null';
      confidence = 0;
      matchedCount = 0;
      warnings.push('All sampled values are null; defaulting to string/null until overridden.');
    } else if (counts.size === 1) {
      const [onlyType] = counts.keys();
      inferredType = onlyType as LogicalType;
      confidence = 1;
      matchedCount = nonNullCount;
    } else if (counts.has('integer') && counts.has('decimal') && counts.size === 2) {
      inferredType = 'decimal';
      confidence = 0.95;
      matchedCount = nonNullCount;
    } else {
      // Find dominant type
      let bestType: LogicalType = 'string';
      let bestCount = 0;
      for (const [t, c] of counts.entries()) {
        if (c > bestCount) {
          bestCount = c;
          bestType = t as LogicalType;
        }
      }
      const ratio = bestCount / nonNullCount;
      inferredType = ratio >= 0.8 ? bestType : 'mixed';
      confidence = Number(ratio.toFixed(2));
      matchedCount = bestCount;
      warnings.push(
        `Mixed values observed in sample (${Array.from(counts.keys()).join(', ')}); verify inferred type.`
      );
    }

    return {
      id: `col_${colIdx}`,
      originalName: rawHeader,
      name,
      logicalType: inferredType === 'null' ? 'string' : inferredType,
      inferredType,
      nullable: nullCount > 0,
      confidence,
      inspectedCount: nonNullCount,
      matchedCount,
      conflictCount: Math.max(0, nonNullCount - matchedCount),
      inferenceScope,
      warnings,
    };
  });
}
