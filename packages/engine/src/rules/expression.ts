import Decimal from 'decimal.js';

type Token =
  | { type: 'number'; value: string }
  | { type: 'string'; value: string }
  | { type: 'ident'; value: string }
  | { type: 'op'; value: string }
  | { type: 'paren'; value: '(' | ')' }
  | { type: 'comma'; value: ',' };

export type ExprNode =
  | { kind: 'number'; value: Decimal }
  | { kind: 'string'; value: string }
  | { kind: 'ident'; name: string }
  | { kind: 'unary'; op: '-' | 'NOT'; arg: ExprNode }
  | { kind: 'binary'; op: string; left: ExprNode; right: ExprNode }
  | { kind: 'call'; fn: string; args: ExprNode[] };

const KEYWORDS = new Set(['AND', 'OR', 'NOT']);
const ALLOWED_FNS = new Set(['ABS', 'ROUND']);
const MAX_EXPR_LENGTH = 500;
const MAX_TOKENS = 128;
const MAX_AST_DEPTH = 32;

function tokenize(expr: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i]!;
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === '(' || ch === ')') {
      tokens.push({ type: 'paren', value: ch });
      i++;
      continue;
    }
    if (ch === ',') {
      tokens.push({ type: 'comma', value: ',' });
      i++;
      continue;
    }
    const two = expr.slice(i, i + 2);
    if (two === '==' || two === '!=' || two === '<>' || two === '<=' || two === '>=') {
      tokens.push({ type: 'op', value: two === '<>' ? '!=' : two === '==' ? '=' : two });
      i += 2;
      continue;
    }
    if ('+-*/=<>'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }
    if (ch === '"' || ch === "'") {
      const quote = ch;
      i++;
      let s = '';
      while (i < expr.length && expr[i] !== quote) {
        s += expr[i];
        i++;
      }
      if (expr[i] !== quote) throw new Error('Unterminated string literal in expression.');
      i++;
      tokens.push({ type: 'string', value: s });
      continue;
    }
    if (/\d/.test(ch) || (ch === '.' && /\d/.test(expr[i + 1] ?? ''))) {
      let num = '';
      while (i < expr.length && /[\d.]/.test(expr[i]!)) {
        num += expr[i];
        i++;
      }
      tokens.push({ type: 'number', value: num });
      continue;
    }
    if (/[A-Za-z_]/.test(ch)) {
      let id = '';
      while (i < expr.length && /[A-Za-z0-9_]/.test(expr[i]!)) {
        id += expr[i];
        i++;
      }
      const upper = id.toUpperCase();
      if (KEYWORDS.has(upper)) {
        tokens.push({ type: 'op', value: upper });
      } else {
        tokens.push({ type: 'ident', value: id });
      }
      continue;
    }
    throw new Error(`Unexpected character "${ch}" in expression.`);
  }
  if (tokens.length > MAX_TOKENS) {
    throw new Error(`Expression exceeds ${MAX_TOKENS}-token complexity limit.`);
  }
  return tokens;
}

/**
 * Safe recursive-descent AST parser for cross-column business rules (PRD §25).
 * Enforces length, token count, and AST depth bounds. Never uses eval() or new Function().
 */
export function parseExpression(expr: string): ExprNode {
  if (expr.length > MAX_EXPR_LENGTH) {
    throw new Error(`Expression exceeds ${MAX_EXPR_LENGTH}-character complexity limit.`);
  }
  const tokens = tokenize(expr);
  if (tokens.length === 0) throw new Error('Empty expression.');
  let pos = 0;

  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseOr(depth = 0): ExprNode {
    if (depth > MAX_AST_DEPTH) {
      throw new Error(`Expression exceeds maximum nesting depth of ${MAX_AST_DEPTH}.`);
    }
    let left = parseAnd(depth + 1);
    while (peek()?.type === 'op' && peek()!.value === 'OR') {
      consume();
      left = { kind: 'binary', op: 'OR', left, right: parseAnd(depth + 1) };
    }
    return left;
  }

  function parseAnd(depth: number): ExprNode {
    let left = parseNot(depth + 1);
    while (peek()?.type === 'op' && peek()!.value === 'AND') {
      consume();
      left = { kind: 'binary', op: 'AND', left, right: parseNot(depth + 1) };
    }
    return left;
  }

  function parseNot(depth: number): ExprNode {
    if (depth > MAX_AST_DEPTH) {
      throw new Error(`Expression exceeds maximum nesting depth of ${MAX_AST_DEPTH}.`);
    }
    if (peek()?.type === 'op' && peek()!.value === 'NOT') {
      consume();
      return { kind: 'unary', op: 'NOT', arg: parseNot(depth + 1) };
    }
    return parseComparison(depth + 1);
  }

  function parseComparison(depth: number): ExprNode {
    let left = parseAdditive(depth + 1);
    const p = peek();
    if (p?.type === 'op' && ['=', '!=', '<', '<=', '>', '>='].includes(p.value)) {
      consume();
      left = { kind: 'binary', op: p.value, left, right: parseAdditive(depth + 1) };
    }
    return left;
  }

  function parseAdditive(depth: number): ExprNode {
    let left = parseMultiplicative(depth + 1);
    while (peek()?.type === 'op' && (peek()!.value === '+' || peek()!.value === '-')) {
      const op = consume()!.value as string;
      left = { kind: 'binary', op, left, right: parseMultiplicative(depth + 1) };
    }
    return left;
  }

  function parseMultiplicative(depth: number): ExprNode {
    let left = parseUnary(depth + 1);
    while (peek()?.type === 'op' && (peek()!.value === '*' || peek()!.value === '/')) {
      const op = consume()!.value as string;
      left = { kind: 'binary', op, left, right: parseUnary(depth + 1) };
    }
    return left;
  }

  function parseUnary(depth: number): ExprNode {
    if (depth > MAX_AST_DEPTH) {
      throw new Error(`Expression exceeds maximum nesting depth of ${MAX_AST_DEPTH}.`);
    }
    if (peek()?.type === 'op' && peek()!.value === '-') {
      consume();
      return { kind: 'unary', op: '-', arg: parseUnary(depth + 1) };
    }
    return parsePrimary(depth + 1);
  }

  function parsePrimary(depth: number): ExprNode {
    if (depth > MAX_AST_DEPTH) {
      throw new Error(`Expression exceeds maximum nesting depth of ${MAX_AST_DEPTH}.`);
    }
    const t = consume();
    if (!t) throw new Error('Unexpected end of expression.');
    if (t.type === 'number') {
      try {
        const d = new Decimal(t.value);
        if (!d.isFinite()) throw new Error('Non-finite numeric literal.');
        return { kind: 'number', value: d };
      } catch {
        throw new Error(`Invalid numeric literal "${t.value}".`);
      }
    }
    if (t.type === 'string') return { kind: 'string', value: t.value };
    if (t.type === 'paren' && t.value === '(') {
      const inner = parseOr(depth + 1);
      const close = consume();
      if (!close || close.type !== 'paren' || close.value !== ')') {
        throw new Error('Expected closing parenthesis.');
      }
      return inner;
    }
    if (t.type === 'ident') {
      if (peek()?.type === 'paren' && peek()!.value === '(') {
        const fn = t.value.toUpperCase();
        if (!ALLOWED_FNS.has(fn)) {
          throw new Error(`Unsupported function "${t.value}". Allowed: ABS, ROUND.`);
        }
        consume();
        const args: ExprNode[] = [];
        if (!(peek()?.type === 'paren' && peek()!.value === ')')) {
          args.push(parseOr(depth + 1));
          while (peek()?.type === 'comma') {
            consume();
            args.push(parseOr(depth + 1));
          }
        }
        const close = consume();
        if (!close || close.type !== 'paren' || close.value !== ')') {
          throw new Error(`Expected closing parenthesis for ${fn}().`);
        }
        return { kind: 'call', fn, args };
      }
      return { kind: 'ident', name: t.value };
    }
    throw new Error('Unexpected token in expression.');
  }

  const ast = parseOr();
  if (pos < tokens.length) {
    throw new Error(`Unexpected trailing token in expression.`);
  }
  return ast;
}

export function collectExpressionColumns(node: ExprNode, out = new Set<string>()): Set<string> {
  if (node.kind === 'ident') out.add(node.name);
  else if (node.kind === 'unary') collectExpressionColumns(node.arg, out);
  else if (node.kind === 'binary') {
    collectExpressionColumns(node.left, out);
    collectExpressionColumns(node.right, out);
  } else if (node.kind === 'call') {
    node.args.forEach((a) => collectExpressionColumns(a, out));
  }
  return out;
}

type EvalValue = Decimal | string | boolean | null;

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function isValidIsoCalendarDate(raw: string): boolean {
  const m = ISO_DATE_RE.exec(raw);
  if (!m) return false;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
}

function toDecimalIfNumeric(v: EvalValue): Decimal | null {
  if (v instanceof Decimal) return v;
  if (typeof v === 'string') {
    const trimmed = v.trim();
    if (/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(trimmed)) {
      const expMatch = /[eE]([+-]?\d+)$/.exec(trimmed);
      if (expMatch && Math.abs(Number(expMatch[1])) > 100) {
        return null;
      }
      try {
        const d = new Decimal(trimmed);
        return d.isFinite() ? d : null;
      } catch {
        return null;
      }
    }
  }
  return null;
}

export function evaluateExpressionAst(
  node: ExprNode,
  rowMap: Record<string, string>,
  nullSet: Set<string>,
  tolerance: Decimal
): EvalValue {
  switch (node.kind) {
    case 'number':
      return node.value;
    case 'string':
      return node.value;
    case 'ident': {
      const raw = rowMap[node.name] ?? '';
      const trimmed = raw.trim();
      if (nullSet.has(raw) || (trimmed !== '' && nullSet.has(trimmed))) return null;
      return trimmed;
    }
    case 'unary': {
      const v = evaluateExpressionAst(node.arg, rowMap, nullSet, tolerance);
      if (node.op === 'NOT') return v === null ? null : !v;
      const d = toDecimalIfNumeric(v);
      if (!d) throw new Error('Unary minus requires numeric operand.');
      return d.neg();
    }
    case 'call': {
      const args = node.args.map((a) => evaluateExpressionAst(a, rowMap, nullSet, tolerance));
      if (args.some((a) => a === null)) return null;
      if (node.fn === 'ABS') {
        const d = toDecimalIfNumeric(args[0] ?? null);
        if (!d) throw new Error('ABS() requires numeric argument.');
        return d.abs();
      }
      if (node.fn === 'ROUND') {
        const d = toDecimalIfNumeric(args[0] ?? null);
        const scale = args[1] !== undefined ? toDecimalIfNumeric(args[1]) : new Decimal(0);
        if (!d || !scale) throw new Error('ROUND() requires numeric arguments.');
        return d.toDecimalPlaces(scale.toNumber(), Decimal.ROUND_HALF_UP);
      }
      throw new Error(`Unsupported function ${node.fn}`);
    }
    case 'binary': {
      if (node.op === 'AND') {
        const l = evaluateExpressionAst(node.left, rowMap, nullSet, tolerance);
        if (l === false) return false;
        const r = evaluateExpressionAst(node.right, rowMap, nullSet, tolerance);
        if (r === false) return false;
        if (l === null || r === null) return null;
        return Boolean(l) && Boolean(r);
      }
      if (node.op === 'OR') {
        const l = evaluateExpressionAst(node.left, rowMap, nullSet, tolerance);
        if (l === true) return true;
        const r = evaluateExpressionAst(node.right, rowMap, nullSet, tolerance);
        if (r === true) return true;
        if (l === null || r === null) return null;
        return Boolean(l) || Boolean(r);
      }

      const l = evaluateExpressionAst(node.left, rowMap, nullSet, tolerance);
      const r = evaluateExpressionAst(node.right, rowMap, nullSet, tolerance);
      if (l === null || r === null) return null;

      if (['+', '-', '*', '/'].includes(node.op)) {
        const ld = toDecimalIfNumeric(l);
        const rd = toDecimalIfNumeric(r);
        if (!ld || !rd) throw new Error(`Arithmetic "${node.op}" requires numeric values.`);
        if (node.op === '+') return ld.plus(rd);
        if (node.op === '-') return ld.minus(rd);
        if (node.op === '*') return ld.times(rd);
        if (rd.isZero()) throw new Error('Division by zero.');
        return ld.div(rd);
      }

      // Comparison operators
      const ld = toDecimalIfNumeric(l);
      const rd = toDecimalIfNumeric(r);
      if (ld && rd) {
        if (node.op === '=') return ld.minus(rd).abs().lte(tolerance);
        if (node.op === '!=') return ld.minus(rd).abs().gt(tolerance);
        const cmp = ld.cmp(rd);
        if (node.op === '<') return cmp < 0;
        if (node.op === '<=') return cmp <= 0;
        if (node.op === '>') return cmp > 0;
        if (node.op === '>=') return cmp >= 0;
      }

      const ls = String(l);
      const rs = String(r);
      if (ISO_DATE_RE.test(ls) || ISO_DATE_RE.test(rs)) {
        if (!isValidIsoCalendarDate(ls) || !isValidIsoCalendarDate(rs)) {
          throw new Error(`Invalid ISO calendar date in comparison ("${ls}" vs "${rs}").`);
        }
        if (node.op === '=') return ls === rs;
        if (node.op === '!=') return ls !== rs;
        if (node.op === '<') return ls < rs;
        if (node.op === '<=') return ls <= rs;
        if (node.op === '>') return ls > rs;
        if (node.op === '>=') return ls >= rs;
      }

      if (node.op === '=') return ls === rs;
      if (node.op === '!=') return ls !== rs;
      return ls.localeCompare(rs) * (node.op === '<' || node.op === '<=' ? 1 : -1) < 0;
    }
  }
}
