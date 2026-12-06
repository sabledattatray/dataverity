import { RE2JS } from 're2js';

export interface SafePatternSpec {
  id: 'email' | 'phone' | 'postal_code' | 'iso_currency' | 'iso_date';
  label: string;
  pattern: string;
  description: string;
  limitation: string;
}

export const SAFE_PATTERN_SPECS: Record<SafePatternSpec['id'], SafePatternSpec> = {
  email: {
    id: 'email',
    label: 'Email Format',
    pattern: '^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$',
    description: 'Syntactic email format check (local@domain.tld).',
    limitation: 'Verifies syntax only; does not confirm deliverability, MX records, or an active person.',
  },
  phone: {
    id: 'phone',
    label: 'Phone Number Format',
    pattern: '^[+]?[0-9][0-9\\s().-]{6,19}$',
    description: 'Flexible international/local phone format (7-20 digit/separator characters).',
    limitation: 'Allows international formats and separators; does not verify carrier assignment or country numbering plans.',
  },
  postal_code: {
    id: 'postal_code',
    label: 'Postal Code Format',
    pattern: '^[A-Za-z0-9][A-Za-z0-9\\s-]{2,11}$',
    description: 'Alphanumeric postal/ZIP code format (3-12 characters).',
    limitation: 'Covers common numeric and alphanumeric postal codes; verify country-specific postal rules before enforcement.',
  },
  iso_currency: {
    id: 'iso_currency',
    label: 'ISO 4217 Currency Code Format',
    pattern: '^[A-Z]{3}$',
    description: 'Three uppercase ASCII letters matching ISO 4217 currency code shape.',
    limitation: 'Checks 3-letter uppercase format; pair with accepted_values to restrict to active business currencies.',
  },
  iso_date: {
    id: 'iso_date',
    label: 'ISO 8601 Date Format',
    pattern: '^\\d{4}-\\d{2}-\\d{2}$',
    description: 'Standardized YYYY-MM-DD date string format.',
    limitation: 'Checks string format; pair with type_check (date) to reject invalid calendar dates such as 2026-02-30.',
  },
};

/**
 * Verifies that a generated regular expression compiles cleanly under linear-time RE2JS.
 */
export function isRe2SafePattern(pattern: string): boolean {
  if (!pattern || pattern.length > 200) return false;
  try {
    RE2JS.compile(pattern);
    return true;
  } catch {
    return false;
  }
}

/**
 * Infers a conservative structured-identifier regex when non-null values share a prefix+digits shape
 * (e.g., ORD-0001 -> ^[A-Z]{2,6}-[0-9]{3,8}$). Returns null when values are heterogeneous.
 */
export function inferStructuredIdentifierPattern(values: string[]): string | null {
  if (values.length < 3) return null;
  const sample = values.slice(0, 200);
  const re = /^([A-Za-z]{2,8})([-_])([0-9]{2,10})$/;
  let prefixUpper = true;
  let minPrefix = Infinity;
  let maxPrefix = 0;
  let sep = '';
  let minDigits = Infinity;
  let maxDigits = 0;
  let matched = 0;

  for (const v of sample) {
    const m = re.exec(v.trim());
    if (!m) continue;
    matched++;
    const p = m[1]!;
    const s = m[2]!;
    const d = m[3]!;
    if (p !== p.toUpperCase()) prefixUpper = false;
    minPrefix = Math.min(minPrefix, p.length);
    maxPrefix = Math.max(maxPrefix, p.length);
    if (!sep) sep = s;
    else if (sep !== s) return null;
    minDigits = Math.min(minDigits, d.length);
    maxDigits = Math.max(maxDigits, d.length);
  }

  if (matched / sample.length < 0.8) return null;
  const charClass = prefixUpper ? '[A-Z]' : '[A-Za-z]';
  const pattern = `^${charClass}{${minPrefix},${maxPrefix}}${sep}[0-9]{${minDigits},${maxDigits}}$`;
  return isRe2SafePattern(pattern) ? pattern : null;
}
