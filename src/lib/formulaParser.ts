import { C1FuncDef, SurfaceDef, TaylorFuncDef } from './mathEngine';

export type ParsedFormulaResult =
  | {
      ok: true;
      raw: string;
      latex: string;
      eval: (x: number, y?: number) => number;
      usesY: boolean;
    }
  | {
      ok: false;
      error: string;
    };

type TokenType = 'num' | 'ident' | 'op' | 'lparen' | 'rparen' | 'comma';

interface Token {
  type: TokenType;
  value: string;
}

type AstNode =
  | { kind: 'num'; value: number }
  | { kind: 'var'; name: 'x' | 'y' }
  | { kind: 'unary'; op: '+' | '-'; arg: AstNode }
  | { kind: 'binary'; op: '+' | '-' | '*' | '/' | '^'; left: AstNode; right: AstNode }
  | { kind: 'call'; name: string; args: AstNode[] };

const MAX_EXPR_LENGTH = 200;
const MAX_TOKENS = 160;
const MAX_DEPTH = 32;
const MAX_NODES = 180;

const CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  π: Math.PI,
  e: Math.E,
};

const FUNCTIONS: Record<string, { arity: number; fn: (...args: number[]) => number }> = {
  sin: { arity: 1, fn: (a) => Math.sin(a) },
  cos: { arity: 1, fn: (a) => Math.cos(a) },
  tan: { arity: 1, fn: (a) => Math.tan(a) },
  asin: { arity: 1, fn: (a) => Math.asin(a) },
  acos: { arity: 1, fn: (a) => Math.acos(a) },
  atan: { arity: 1, fn: (a) => Math.atan(a) },
  sinh: { arity: 1, fn: (a) => Math.sinh(a) },
  cosh: { arity: 1, fn: (a) => Math.cosh(a) },
  tanh: { arity: 1, fn: (a) => Math.tanh(a) },
  sqrt: { arity: 1, fn: (a) => (a < 0 ? NaN : Math.sqrt(a)) },
  abs: { arity: 1, fn: (a) => Math.abs(a) },
  exp: { arity: 1, fn: (a) => Math.exp(Math.min(20, Math.max(-20, a))) },
  ln: { arity: 1, fn: (a) => (a <= 0 ? NaN : Math.log(a)) },
  log: { arity: 1, fn: (a) => (a <= 0 ? NaN : Math.log10(a)) },
  floor: { arity: 1, fn: (a) => Math.floor(a) },
  ceil: { arity: 1, fn: (a) => Math.ceil(a) },
  pow: { arity: 2, fn: (a, b) => Math.pow(a, b) },
  max: { arity: 2, fn: (a, b) => Math.max(a, b) },
  min: { arity: 2, fn: (a, b) => Math.min(a, b) },
};

const KNOWN_MULTI_NAMES = Object.keys(FUNCTIONS).concat(['pi']);

function isDigit(ch: string): boolean {
  return ch >= '0' && ch <= '9';
}

function isLetter(ch: string): boolean {
  return (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || ch === 'π';
}

/**
 * Splits a raw identifier run like "xy" or "xsin" or "pix" into separate valid tokens
 * when the whole run is not a known function or constant name.
 */
function splitIdentRun(run: string, allowY: boolean): { tokens: Token[]; error?: string } {
  const lower = run.toLowerCase();
  if (FUNCTIONS[lower] || lower in CONSTANTS) {
    return { tokens: [{ type: 'ident', value: lower }] };
  }
  if (lower === 'x' || (lower === 'y' && allowY)) {
    return { tokens: [{ type: 'ident', value: lower }] };
  }

  // Greedily decompose runs like "2xy", "xsin", "pix", "ey"
  const out: Token[] = [];
  let i = 0;
  while (i < lower.length) {
    let matched = '';
    for (const name of KNOWN_MULTI_NAMES) {
      if (lower.startsWith(name, i) && name.length > matched.length) {
        matched = name;
      }
    }
    if (matched) {
      out.push({ type: 'ident', value: matched });
      i += matched.length;
      continue;
    }
    const ch = lower[i];
    if (ch === 'x' || (ch === 'y' && allowY) || ch in CONSTANTS) {
      out.push({ type: 'ident', value: ch });
      i += 1;
      continue;
    }
    if (ch === 'y' && !allowY) {
      return {
        tokens: [],
        error: 'Hàm 1 biến chỉ dùng biến x (không hỗ trợ biến y ở bài này).',
      };
    }
    return {
      tokens: [],
      error: `Không nhận diện được ký hiệu "${run.slice(i)}" trong biểu thức.`,
    };
  }
  return { tokens: out };
}

function tokenize(expr: string, allowY: boolean): { tokens: Token[]; error?: string } {
  // Normalize common Unicode math symbols safely
  const s = expr
    .replace(/[×·⋅]/g, '*')
    .replace(/[÷]/g, '/')
    .replace(/[−–—]/g, '-')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/√/g, 'sqrt')
    .replace(/\[/g, '(')
    .replace(/\]/g, ')')
    .trim();

  if (!s) {
    return { tokens: [], error: 'Vui lòng nhập biểu thức toán học.' };
  }
  if (s.length > MAX_EXPR_LENGTH) {
    return { tokens: [], error: `Biểu thức quá dài (tối đa ${MAX_EXPR_LENGTH} ký tự).` };
  }

  const rawTokens: Token[] = [];
  let i = 0;

  while (i < s.length) {
    const ch = s[i];
    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
      i += 1;
      continue;
    }

    if (isDigit(ch) || ch === '.') {
      let start = i;
      let dotCount = 0;
      while (i < s.length && (isDigit(s[i]) || s[i] === '.')) {
        if (s[i] === '.') dotCount += 1;
        if (dotCount > 1) {
          return { tokens: [], error: 'Số thập phân không hợp lệ.' };
        }
        i += 1;
      }
      const numStr = s.slice(start, i);
      if (numStr === '.') {
        return { tokens: [], error: 'Dấu chấm thập phân không hợp lệ.' };
      }
      rawTokens.push({ type: 'num', value: numStr });
    } else if (isLetter(ch)) {
      const start = i;
      while (i < s.length && isLetter(s[i])) i += 1;
      const run = s.slice(start, i);
      const split = splitIdentRun(run, allowY);
      if (split.error) return { tokens: [], error: split.error };
      rawTokens.push(...split.tokens);
    } else if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      rawTokens.push({ type: 'op', value: ch });
      i += 1;
    } else if (ch === '(') {
      rawTokens.push({ type: 'lparen', value: '(' });
      i += 1;
    } else if (ch === ')') {
      rawTokens.push({ type: 'rparen', value: ')' });
      i += 1;
    } else if (ch === ',') {
      rawTokens.push({ type: 'comma', value: ',' });
      i += 1;
    } else {
      return { tokens: [], error: `Ký tự không được hỗ trợ: "${ch}".` };
    }

    if (rawTokens.length > MAX_TOKENS) {
      return { tokens: [], error: 'Biểu thức quá phức tạp, vui lòng rút gọn.' };
    }
  }

  // Insert implicit multiplication tokens (e.g., 2x -> 2*x, 2sin(x) -> 2*sin(x), (x+1)(x-1))
  const tokens: Token[] = [];
  for (let k = 0; k < rawTokens.length; k++) {
    const cur = rawTokens[k];
    const prev = tokens[tokens.length - 1];
    if (prev) {
      const prevIsValue =
        prev.type === 'num' ||
        prev.type === 'rparen' ||
        (prev.type === 'ident' && !(prev.value in FUNCTIONS));
      const curStartsFactor =
        cur.type === 'num' || cur.type === 'lparen' || cur.type === 'ident';
      if (prevIsValue && curStartsFactor) {
        tokens.push({ type: 'op', value: '*' });
      }
    }
    tokens.push(cur);
    if (tokens.length > MAX_TOKENS * 2) {
      return { tokens: [], error: 'Biểu thức quá phức tạp, vui lòng rút gọn.' };
    }
  }

  return { tokens };
}

class RecursiveParser {
  private pos = 0;
  private nodes = 0;
  private usesY = false;

  constructor(
    private tokens: Token[],
    private allowY: boolean,
  ) {}

  parse(): { ast: AstNode; usesY: boolean } {
    const ast = this.parseExpression(0);
    if (this.pos < this.tokens.length) {
      throw new Error(`Thừa ký hiệu "${this.tokens[this.pos].value}" ở cuối biểu thức.`);
    }
    return { ast, usesY: this.usesY };
  }

  private bumpNodes() {
    this.nodes += 1;
    if (this.nodes > MAX_NODES) {
      throw new Error('Biểu thức có quá nhiều phép toán.');
    }
  }

  private peek(): Token | undefined {
    return this.tokens[this.pos];
  }

  private consume(): Token {
    const tok = this.tokens[this.pos];
    if (!tok) throw new Error('Biểu thức kết thúc sớm, vui lòng kiểm tra lại.');
    this.pos += 1;
    return tok;
  }

  private parseExpression(depth: number): AstNode {
    if (depth > MAX_DEPTH) throw new Error('Biểu thức lồng ngoặc quá sâu.');
    let node = this.parseTerm(depth + 1);
    while (true) {
      const tok = this.peek();
      if (tok && tok.type === 'op' && (tok.value === '+' || tok.value === '-')) {
        this.consume();
        const right = this.parseTerm(depth + 1);
        this.bumpNodes();
        node = { kind: 'binary', op: tok.value, left: node, right };
      } else {
        break;
      }
    }
    return node;
  }

  private parseTerm(depth: number): AstNode {
    if (depth > MAX_DEPTH) throw new Error('Biểu thức lồng ngoặc quá sâu.');
    let node = this.parseUnary(depth + 1);
    while (true) {
      const tok = this.peek();
      if (tok && tok.type === 'op' && (tok.value === '*' || tok.value === '/')) {
        this.consume();
        const right = this.parseUnary(depth + 1);
        this.bumpNodes();
        node = { kind: 'binary', op: tok.value, left: node, right };
      } else {
        break;
      }
    }
    return node;
  }

  private parseUnary(depth: number): AstNode {
    if (depth > MAX_DEPTH) throw new Error('Biểu thức lồng ngoặc quá sâu.');
    const tok = this.peek();
    if (tok && tok.type === 'op' && (tok.value === '+' || tok.value === '-')) {
      this.consume();
      const arg = this.parseUnary(depth + 1);
      this.bumpNodes();
      return { kind: 'unary', op: tok.value, arg };
    }
    return this.parsePower(depth + 1);
  }

  private parsePower(depth: number): AstNode {
    if (depth > MAX_DEPTH) throw new Error('Biểu thức lồng ngoặc quá sâu.');
    const base = this.parsePrimary(depth + 1);
    const tok = this.peek();
    if (tok && tok.type === 'op' && tok.value === '^') {
      this.consume();
      // Right-associative exponent allowing unary minus (e.g. e^-x^2)
      const exp = this.parseUnary(depth + 1);
      this.bumpNodes();
      return { kind: 'binary', op: '^', left: base, right: exp };
    }
    return base;
  }

  private parsePrimary(depth: number): AstNode {
    if (depth > MAX_DEPTH) throw new Error('Biểu thức lồng ngoặc quá sâu.');
    const tok = this.peek();
    if (!tok) {
      throw new Error('Thiếu toán hạng trong biểu thức.');
    }

    if (tok.type === 'num') {
      this.consume();
      const num = Number(tok.value);
      if (!Number.isFinite(num)) throw new Error('Số vượt ngoài phạm vi hợp lệ.');
      this.bumpNodes();
      return { kind: 'num', value: num };
    }

    if (tok.type === 'lparen') {
      this.consume();
      const inner = this.parseExpression(depth + 1);
      const close = this.peek();
      if (!close || close.type !== 'rparen') {
        throw new Error('Thiếu dấu ngoặc đóng ")".');
      }
      this.consume();
      return inner;
    }

    if (tok.type === 'ident') {
      this.consume();
      if (tok.value === 'x') {
        this.bumpNodes();
        return { kind: 'var', name: 'x' };
      }
      if (tok.value === 'y') {
        if (!this.allowY) {
          throw new Error('Hàm 1 biến chỉ dùng biến x.');
        }
        this.usesY = true;
        this.bumpNodes();
        return { kind: 'var', name: 'y' };
      }
      if (tok.value in CONSTANTS) {
        this.bumpNodes();
        return { kind: 'num', value: CONSTANTS[tok.value] };
      }
      const fnDef = FUNCTIONS[tok.value];
      if (fnDef) {
        const next = this.peek();
        if (next && next.type === 'lparen') {
          this.consume();
          const args: AstNode[] = [];
          if (this.peek()?.type !== 'rparen') {
            args.push(this.parseExpression(depth + 1));
            while (this.peek()?.type === 'comma') {
              this.consume();
              args.push(this.parseExpression(depth + 1));
            }
          }
          const close = this.peek();
          if (!close || close.type !== 'rparen') {
            throw new Error(`Thiếu dấu ngoặc đóng ")" sau hàm ${tok.value}.`);
          }
          this.consume();
          if (args.length !== fnDef.arity) {
            throw new Error(`Hàm ${tok.value} cần đúng ${fnDef.arity} đối số.`);
          }
          this.bumpNodes();
          return { kind: 'call', name: tok.value, args };
        }
        // Allow compact single-arg function calls like sin x
        if (fnDef.arity === 1) {
          const arg = this.parseUnary(depth + 1);
          this.bumpNodes();
          return { kind: 'call', name: tok.value, args: [arg] };
        }
        throw new Error(`Hàm ${tok.value} cần dấu ngoặc đơn "(...)".`);
      }
    }

    throw new Error(`Cú pháp không hợp lệ quanh "${tok.value}".`);
  }
}

function evalAst(node: AstNode, x: number, y: number): number {
  switch (node.kind) {
    case 'num':
      return node.value;
    case 'var':
      return node.name === 'x' ? x : y;
    case 'unary': {
      const v = evalAst(node.arg, x, y);
      return node.op === '-' ? -v : v;
    }
    case 'binary': {
      const l = evalAst(node.left, x, y);
      const r = evalAst(node.right, x, y);
      switch (node.op) {
        case '+':
          return l + r;
        case '-':
          return l - r;
        case '*':
          return l * r;
        case '/':
          return Math.abs(r) < 1e-12 ? NaN : l / r;
        case '^':
          if (l < 0 && !Number.isInteger(r)) return NaN;
          return Math.pow(l, r);
      }
    }
    case 'call': {
      const def = FUNCTIONS[node.name];
      if (!def) return NaN;
      const args = node.args.map((a) => evalAst(a, x, y));
      return def.fn(...args);
    }
  }
}

function astToLatex(node: AstNode, parentPrec = 0): string {
  switch (node.kind) {
    case 'num': {
      if (Math.abs(node.value - Math.PI) < 1e-12) return '\\pi';
      if (Math.abs(node.value - Math.E) < 1e-12) return 'e';
      return Number.isInteger(node.value) ? String(node.value) : String(Number(node.value.toFixed(3)));
    }
    case 'var':
      return node.name;
    case 'unary': {
      const inner = astToLatex(node.arg, 3);
      return `${node.op}${inner}`;
    }
    case 'binary': {
      if (node.op === '/') {
        return `\\frac{${astToLatex(node.left, 0)}}{${astToLatex(node.right, 0)}}`;
      }
      if (node.op === '^') {
        const base = astToLatex(node.left, 4);
        const exp = astToLatex(node.right, 0);
        const wrappedBase =
          node.left.kind === 'binary' || node.left.kind === 'unary' ? `(${base})` : base;
        return `${wrappedBase}^{${exp}}`;
      }
      const prec = node.op === '+' || node.op === '-' ? 1 : 2;
      const l = astToLatex(node.left, prec);
      const r = astToLatex(node.right, prec + (node.op === '-' ? 1 : 0));
      let body: string;
      if (node.op === '*') {
        // Omit dot when multiplying number/var/paren neatly
        const omitDot =
          (node.left.kind === 'num' || node.left.kind === 'var') &&
          (node.right.kind === 'var' ||
            node.right.kind === 'call' ||
            (node.right.kind === 'binary' && node.right.op === '^'));
        body = omitDot ? `${l}${r}` : `${l}\\cdot ${r}`;
      } else {
        body = `${l} ${node.op} ${r}`;
      }
      return prec < parentPrec ? `(${body})` : body;
    }
    case 'call': {
      if (node.name === 'sqrt') {
        return `\\sqrt{${astToLatex(node.args[0], 0)}}`;
      }
      if (node.name === 'abs') {
        return `\\left|${astToLatex(node.args[0], 0)}\\right|`;
      }
      if (node.name === 'pow') {
        return `{${astToLatex(node.args[0], 4)}}^{${astToLatex(node.args[1], 0)}}`;
      }
      const knownLatex = [
        'sin',
        'cos',
        'tan',
        'asin',
        'acos',
        'atan',
        'sinh',
        'cosh',
        'tanh',
        'exp',
        'ln',
        'log',
        'max',
        'min',
      ];
      const fnLabel = knownLatex.includes(node.name)
        ? `\\${node.name}`
        : `\\operatorname{${node.name}}`;
      const argsLatex = node.args.map((a) => astToLatex(a, 0)).join(', ');
      return `${fnLabel}\\!\\left(${argsLatex}\\right)`;
    }
  }
}

export function parseMathFormula(rawInput: string, allowY: boolean): ParsedFormulaResult {
  const cleaned = rawInput.trim();
  const tokResult = tokenize(cleaned, allowY);
  if (tokResult.error) {
    return { ok: false, error: tokResult.error };
  }
  try {
    const parser = new RecursiveParser(tokResult.tokens, allowY);
    const { ast, usesY } = parser.parse();
    // Smoke-test at a few sample points so completely invalid domains fail fast
    const probes: [number, number][] = allowY
      ? [
          [0, 0],
          [0.5, 0.5],
          [1, -0.5],
        ]
      : [[0, 0], [0.5, 0], [1, 0], [-0.5, 0]];
    const hasFiniteSample = probes.some(([px, py]) => Number.isFinite(evalAst(ast, px, py)));
    if (!hasFiniteSample) {
      return {
        ok: false,
        error: 'Hàm không xác định trên miền vẽ [-2.5, 2.5]. Hãy thử biểu thức khác.',
      };
    }
    const lhs = allowY ? 'f(x,y) = ' : 'f(x) = ';
    return {
      ok: true,
      raw: cleaned,
      latex: `${lhs}${astToLatex(ast)}`,
      eval: (x: number, y = 0) => evalAst(ast, x, y),
      usesY,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Biểu thức không hợp lệ.',
    };
  }
}

function clampFinite(v: number, min = -3.2, max = 3.2): number {
  if (!Number.isFinite(v)) return 0;
  return Math.max(min, Math.min(max, v));
}

function safeNumericalDeriv1(fn: (x: number) => number, k: number, x0: number): number {
  if (k === 0) return clampFinite(fn(x0), -20, 20);
  if (k === 1) {
    const h = 1e-4;
    const val = (fn(x0 + h) - fn(x0 - h)) / (2 * h);
    return Number.isFinite(val) ? val : 0;
  }
  const h = 1e-2;
  const step = Math.min(0.18, h * Math.pow(2.2, k - 2));
  const val =
    (safeNumericalDeriv1(fn, k - 1, x0 + step) - safeNumericalDeriv1(fn, k - 1, x0 - step)) /
    (2 * step);
  return Number.isFinite(val) ? val : 0;
}

export function buildCustomC1Func(
  expr: string,
  domain: [number, number] = [-3.0, 3.0],
  clampRange = 3.0,
): { func: C1FuncDef | null; error?: string } {
  if (!expr.trim()) return { func: null };
  const parsed = parseMathFormula(expr, false);
  if (!parsed.ok) return { func: null, error: parsed.error };
  const safeF = (x: number) => clampFinite(parsed.eval(x, 0), -clampRange, clampRange);
  return {
    func: {
      id: -1,
      label: expr.trim(),
      latex: parsed.latex,
      f: safeF,
      df: (x: number) => safeNumericalDeriv1(parsed.eval, 1, x),
      domain,
    },
  };
}

export function buildCustomRevolutionFunc(expr: string): {
  func: C1FuncDef | null;
  error?: string;
} {
  if (!expr.trim()) return { func: null };
  const parsed = parseMathFormula(expr, false);
  if (!parsed.ok) return { func: null, error: parsed.error };
  const safeR = (x: number) => {
    const v = parsed.eval(x, 0);
    if (!Number.isFinite(v)) return 0.05;
    return Math.max(0.05, Math.min(2.6, Math.abs(v)));
  };
  return {
    func: {
      id: -1,
      label: expr.trim(),
      latex: parsed.latex.replace(/^f\(x\)/, 'r(x)'),
      f: safeR,
      df: (x: number) => safeNumericalDeriv1(safeR, 1, x),
      domain: [-2.2, 2.2],
    },
  };
}

export function buildCustomTaylorFunc(expr: string): {
  func: TaylorFuncDef | null;
  error?: string;
} {
  if (!expr.trim()) return { func: null };
  const parsed = parseMathFormula(expr, false);
  if (!parsed.ok) return { func: null, error: parsed.error };
  return {
    func: {
      id: -1,
      label: expr.trim(),
      latex: parsed.latex,
      f: (x: number) => clampFinite(parsed.eval(x, 0), -10, 10),
      deriv: (k: number, x0: number) => safeNumericalDeriv1(parsed.eval, k, x0),
    },
  };
}

export function buildCustomSurface(
  expr: string,
  clampRange = 2.8,
): { surface: SurfaceDef | null; error?: string } {
  if (!expr.trim()) return { surface: null };
  const parsed = parseMathFormula(expr, true);
  if (!parsed.ok) return { surface: null, error: parsed.error };
  const rawF = (x: number, y: number) => parsed.eval(x, y);
  const safeF = (x: number, y: number) => clampFinite(rawF(x, y), -clampRange, clampRange);
  return {
    surface: {
      id: -1,
      label: expr.trim(),
      latex: parsed.latex,
      f: safeF,
      fx: (x, y) => {
        const h = 1e-4;
        const v = (rawF(x + h, y) - rawF(x - h, y)) / (2 * h);
        return clampFinite(v, -25, 25);
      },
      fy: (x, y) => {
        const h = 1e-4;
        const v = (rawF(x, y + h) - rawF(x, y - h)) / (2 * h);
        return clampFinite(v, -25, 25);
      },
      fxx: (x, y) => {
        const h = 1e-3;
        const v = (rawF(x + h, y) - 2 * rawF(x, y) + rawF(x - h, y)) / (h * h);
        return clampFinite(v, -50, 50);
      },
      fyy: (x, y) => {
        const h = 1e-3;
        const v = (rawF(x, y + h) - 2 * rawF(x, y) + rawF(x, y - h)) / (h * h);
        return clampFinite(v, -50, 50);
      },
      fxy: (x, y) => {
        const h = 1e-3;
        const v =
          (rawF(x + h, y + h) - rawF(x + h, y - h) - rawF(x - h, y + h) + rawF(x - h, y - h)) /
          (4 * h * h);
        return clampFinite(v, -50, 50);
      },
      criticalPoints: [],
    },
  };
}
