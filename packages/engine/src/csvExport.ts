const FORMULA_TRIGGER_RE = /^[=+\-@\t\r\n＝＋－＠]/;

export interface CsvExportOptions {
  allowFormulas?: boolean;
}

/**
 * Escapes a single CSV cell per RFC 4180 + OWASP CSV Injection prevention (PRD §12 & §31).
 */
export function escapeCsvCell(value: string, options: CsvExportOptions = {}): string {
  let safe = value;
  if (!options.allowFormulas && FORMULA_TRIGGER_RE.test(safe)) {
    safe = `'${safe}`;
  }
  const escaped = safe.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function serializeRowsToCsv(
  headers: string[],
  rows: string[][],
  options: CsvExportOptions = {}
): string {
  const headerLine = headers.map((h) => escapeCsvCell(h, options)).join(',');
  const dataLines = rows.map((row) =>
    headers.map((_, idx) => escapeCsvCell(row[idx] ?? '', options)).join(',')
  );
  return [headerLine, ...dataLines].join('\r\n');
}
