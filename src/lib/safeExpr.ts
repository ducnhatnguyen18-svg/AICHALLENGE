/**
 * Safe recursive-descent math expression compiler supporting arbitrary named parameters
 * (x, y, t, a, b, c, k, r, lambda, ...). Zero eval() / new Function().
 */

type TokType = 'num' | 'ident' | 'op' | 'lparen' | 'rparen' | 'comma';

interface Tok {
  type: TokType;
  value: string;
}

type Node =
  | { kind: 'num'; value: number }
  | { kind: 'var'; name: string }
  | { kind: 'unary'; op: '+' | '-'; arg: Node }
  | { kind: 'binary'; op: '+' | '-' | '*' | '/' | '^'; left: Node; right: Node }
  | { kind: 'call'; name: string; args: Node[] };

const MAX_LEN = 220;
const MAX_TOKENS = 180;
const MAX_NODES = 220;
const MAX_DEPTH = 32;

const CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  π: Math.PI,
  e: Math.E,
};

const FUNCS: Record<string, { min: number; max: number; fn: (...args: number[]) => number }> = {
  sin: { min: 1, max: 1, fn: (a) => Math.sin(a) },
  cos: { min: 1, max: 1, fn: (a) => Math.cos(a) },
  tan: { min: 1, max: 1, fn: (a) => Math.tan(a) },
  asin: { min: 1, max: 1, fn: (a) => Math.asin(a) },
  acos: { min: 1, max: 1, fn: (a) => Math.acos(a) },
  atan: { min: 1, max: 1, fn: (a) => Math.atan(a) },
  atan2: { min: 2, max: 2, fn: (a, b) => Math.atan2(a, b) },
  sinh: { min: 1, max: 1, fn: (a) => Math.sinh(a) },
  cosh: { min: 1, max: 1, fn: (a) => Math.cosh(a) },
  tanh: { min: 1, max: 1, fn: (a) => Math.tanh(a) },
  sqrt: { min: 1, max: 1, fn: (a) => (a < 0 ? NaN : Math.sqrt(a)) },
  cbrt: { min: 1, max: 1, fn: (a) => Math.cbrt(a) },
  abs: { min: 1, max: 1, fn: (a) => Math.abs(a) },
  exp: { min: 1, max: 1, fn: (a) => Math.exp(Math.max(-25, Math.min(25, a))) },
  ln: { min: 1, max: 1, fn: (a) => (a <= 0 ? NaN : Math.log(a)) },
  log: { min: 1, max: 1, fn: (a) => (a <= 0 ? NaN : Math.log10(a)) },
  floor: { min: 1, max: 1, fn: (a) => Math.floor(a) },
  ceil: { min: 1, max: 1, fn: (a) => Math.ceil(a) },
  pow: { min: 2, max: 2, fn: (a, b) => Math.pow(a, b) },
  min: { min: 2, max: 2, fn: (a, b) => Math.min(a, b) },
  max: { min: 2, max: 2, fn: (a, b) => Math.max(a, b) },
  det3: {
    min: 9,
    max: 9,
    fn: (a, b, c, d, e, f, g, h, i) =>
      a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g),
  },
};

function isDigit(ch: string): boolean {
  return ch >= '0' && ch <= '9';
}

function isIdentStart(ch: string): boolean {
  return (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || ch === '_' || ch === 'π';
}

function isIdentChar(ch: string): boolean {
  return isIdentStart(ch) || isDigit(ch);
}

function normalizeExpr(raw: string): string {
  return raw
    .replace(/[×·⋅]/g, '*')
    .replace(/[÷]/g, '/')
    .replace(/[−–—]/g, '-')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/√/g, 'sqrt')
    .replace(/λ/g, 'lambda')
    .replace(/θ/g, 'theta')
    .replace(/\[/g, '(')
    .replace(/\]/g, ')')
    .trim();
}

function tokenize(raw: string, allowedVars: Set<string>): Tok[] | null {
  const s = normalizeExpr(raw);
  if (!s || s.length > MAX_LEN) return null;

  const out: Tok[] = [];
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
      i += 1;
      continue;
    }
    if (isDigit(ch) || ch === '.') {
      const start = i;
      let dots = 0;
      while (i < s.length && (isDigit(s[i]) || s[i] === '.')) {
        if (s[i] === '.') dots += 1;
        if (dots > 1) return null;
        i += 1;
      }
      const numStr = s.slice(start, i);
      if (numStr === '.') return null;
      out.push({ type: 'num', value: numStr });
    } else if (isIdentStart(ch)) {
      const start = i;
      while (i < s.length && isIdentChar(s[i])) i += 1;
      const ident = s.slice(start, i);
      const lower = ident.toLowerCase();

      if (FUNCS[lower] || lower in CONSTANTS || allowedVars.has(ident) || allowedVars.has(lower)) {
        out.push({ type: 'ident', value: allowedVars.has(ident) ? ident : lower });
      } else if (s[i] !== '(' && lower.length > 1) {
        // Support simple implicit product like "2xy", "ax", "ky"
        let j = 0;
        let ok = true;
        while (j < lower.length) {
          const single = lower[j];
          if (single in CONSTANTS || allowedVars.has(single)) {
            out.push({ type: 'ident', value: single });
            j += 1;
          } else {
            ok = false;
            break;
          }
        }
        if (!ok) return null;
      } else {
        // Unknown ident -> allow silently as variable only if caller asked
        return null;
      }
    } else if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      out.push({ type: 'op', value: ch });
      i += 1;
    } else if (ch === '(') {
      out.push({ type: 'lparen', value: '(' });
      i += 1;
    } else if (ch === ')') {
      out.push({ type: 'rparen', value: ')' });
      i += 1;
    } else if (ch === ',') {
      out.push({ type: 'comma', value: ',' });
      i += 1;
    } else {
      return null;
    }
    if (out.length > MAX_TOKENS) return null;
  }

  // Insert implicit multiplication
  const tokens: Tok[] = [];
  for (const cur of out) {
    const prev = tokens[tokens.length - 1];
    if (prev) {
      const prevIsVal =
        prev.type === 'num' ||
        prev.type === 'rparen' ||
        (prev.type === 'ident' && !(prev.value in FUNCS));
      const curStartsVal =
        cur.type === 'num' || cur.type === 'lparen' || cur.type === 'ident';
      if (prevIsVal && curStartsVal) {
        tokens.push({ type: 'op', value: '*' });
      }
    }
    tokens.push(cur);
  }
  return tokens;
}

class ExprParser {
  private pos = 0;
  private nodes = 0;

  constructor(private tokens: Tok[]) {}

  parse(): Node {
    const node = this.parseExpr(0);
    if (this.pos < this.tokens.length) {
      throw new Error('Trailing token');
    }
    return node;
  }

  private bump() {
    this.nodes += 1;
    if (this.nodes > MAX_NODES) throw new Error('Too many nodes');
  }

  private peek(): Tok | undefined {
    return this.tokens[this.pos];
  }

  private take(): Tok {
    const t = this.tokens[this.pos];
    if (!t) throw new Error('Unexpected end');
    this.pos += 1;
    return t;
  }

  private prec(op: string): number {
    if (op === '+' || op === '-') return 1;
    if (op === '*' || op === '/') return 2;
    if (op === '^') return 3;
    return 0;
  }

  private parseExpr(depth: number): Node {
    return this.parseBin(0, depth + 1);
  }

  private parseBin(minPrec: number, depth: number): Node {
    if (depth > MAX_DEPTH) throw new Error('Too deep');
    let left = this.parseUnary(depth + 1);
    while (true) {
      const tok = this.peek();
      if (!tok || tok.type !== 'op') break;
      const p = this.prec(tok.value);
      if (p < minPrec) break;
      this.take();
      const nextMin = tok.value === '^' ? p : p + 1;
      const right = this.parseBin(nextMin, depth + 1);
      this.bump();
      left = {
        kind: 'binary',
        op: tok.value as '+' | '-' | '*' | '/' | '^',
        left,
        right,
      };
    }
    return left;
  }

  private parseUnary(depth: number): Node {
    if (depth > MAX_DEPTH) throw new Error('Too deep');
    const tok = this.peek();
    if (tok && tok.type === 'op' && (tok.value === '+' || tok.value === '-')) {
      this.take();
      this.bump();
      return { kind: 'unary', op: tok.value, arg: this.parseUnary(depth + 1) };
    }
    return this.parsePrimary(depth + 1);
  }

  private parsePrimary(depth: number): Node {
    if (depth > MAX_DEPTH) throw new Error('Too deep');
    const tok = this.take();
    if (tok.type === 'num') {
      const v = Number(tok.value);
      if (!Number.isFinite(v)) throw new Error('Bad number');
      this.bump();
      return { kind: 'num', value: v };
    }
    if (tok.type === 'lparen') {
      const inner = this.parseExpr(depth + 1);
      const close = this.take();
      if (close.type !== 'rparen') throw new Error('Missing )');
      return inner;
    }
    if (tok.type === 'ident') {
      const fnDef = FUNCS[tok.value];
      if (fnDef) {
        const next = this.peek();
        if (!next || next.type !== 'lparen') throw new Error('Expected (');
        this.take();
        const args: Node[] = [];
        if (this.peek()?.type !== 'rparen') {
          args.push(this.parseExpr(depth + 1));
          while (this.peek()?.type === 'comma') {
            this.take();
            args.push(this.parseExpr(depth + 1));
          }
        }
        const close = this.take();
        if (close.type !== 'rparen') throw new Error('Missing )');
        if (args.length < fnDef.min || args.length > fnDef.max) {
          throw new Error('Bad arity');
        }
        this.bump();
        return { kind: 'call', name: tok.value, args };
      }
      if (tok.value in CONSTANTS) {
        this.bump();
        return { kind: 'num', value: CONSTANTS[tok.value] };
      }
      this.bump();
      return { kind: 'var', name: tok.value };
    }
    throw new Error('Unexpected token');
  }
}

function evalNode(node: Node, vars: Record<string, number>): number {
  switch (node.kind) {
    case 'num':
      return node.value;
    case 'var': {
      const v = vars[node.name] ?? vars[node.name.toLowerCase()];
      return typeof v === 'number' && Number.isFinite(v) ? v : NaN;
    }
    case 'unary': {
      const a = evalNode(node.arg, vars);
      return node.op === '-' ? -a : a;
    }
    case 'binary': {
      const l = evalNode(node.left, vars);
      const r = evalNode(node.right, vars);
      if (!Number.isFinite(l) || !Number.isFinite(r)) return NaN;
      switch (node.op) {
        case '+':
          return l + r;
        case '-':
          return l - r;
        case '*':
          return l * r;
        case '/':
          return Math.abs(r) < 1e-9 ? NaN : l / r;
        case '^':
          if (l < 0 && Math.abs(r - Math.round(r)) > 1e-6) return NaN;
          return Math.pow(l, r);
      }
    }
    case 'call': {
      const fn = FUNCS[node.name];
      if (!fn) return NaN;
      const args = node.args.map((a) => evalNode(a, vars));
      if (args.some((v) => !Number.isFinite(v))) return NaN;
      return fn.fn(...args);
    }
  }
}

const DEFAULT_BASE_VARS = ['x', 'y', 'z', 't', 'u', 'v'];
const compiledCache = new Map<string, (vars: Record<string, number>) => number>();

export function compileSafeExpr(
  raw: string | undefined,
  extraVarNames: string[] = [],
): ((vars: Record<string, number>) => number) | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const cacheKey = `${trimmed}||${extraVarNames.join(',')}`;
  const cached = compiledCache.get(cacheKey);
  if (cached) return cached;

  const allowed = new Set<string>(DEFAULT_BASE_VARS);
  for (const name of extraVarNames) {
    if (name) {
      allowed.add(name);
      allowed.add(name.toLowerCase());
    }
  }

  try {
    const tokens = tokenize(trimmed, allowed);
    if (!tokens || tokens.length === 0) return null;
    const ast = new ExprParser(tokens).parse();
    const fn = (vars: Record<string, number>) => {
      try {
        const res = evalNode(ast, vars);
        return Number.isFinite(res) ? res : NaN;
      } catch {
        return NaN;
      }
    };
    if (compiledCache.size > 400) compiledCache.clear();
    compiledCache.set(cacheKey, fn);
    return fn;
  } catch {
    return null;
  }
}

export function evalNumericExpr(
  raw: string | undefined,
  vars: Record<string, number>,
  extraVarNames: string[] = [],
  fallback = 0,
): number {
  const fn = compileSafeExpr(raw, extraVarNames);
  if (!fn) return fallback;
  const v = fn(vars);
  return Number.isFinite(v) ? v : fallback;
}

export function evalSimpsonIntegral(
  fn: (x: number) => number,
  a: number,
  b: number,
  steps = 80,
): number {
  if (!Number.isFinite(a) || !Number.isFinite(b) || Math.abs(b - a) < 1e-6) return 0;
  const sign = b < a ? -1 : 1;
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  const n = steps % 2 === 0 ? steps : steps + 1;
  const h = (hi - lo) / n;
  let sum = 0;
  for (let i = 0; i <= n; i++) {
    const x = lo + i * h;
    const y = fn(x);
    if (!Number.isFinite(y)) continue;
    const coeff = i === 0 || i === n ? 1 : i % 2 === 1 ? 4 : 2;
    sum += coeff * Math.max(-1e4, Math.min(1e4, y));
  }
  return sign * (h / 3) * sum;
}
