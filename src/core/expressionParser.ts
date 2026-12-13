export type MathFunction = (vars: Record<string, number>) => number;

export interface ParseResult {
  ok: true;
  fn: MathFunction;
  normalized: string;
}

export interface ParseError {
  ok: false;
  error: string;
  position: number;
}

export type ParseOutcome = ParseResult | ParseError;

type TokenType =
  | 'number'
  | 'ident'
  | 'op'
  | 'lparen'
  | 'rparen'
  | 'comma'
  | 'eof';

interface Token {
  type: TokenType;
  value: string;
  pos: number;
}

type AstNode =
  | { kind: 'num'; value: number }
  | { kind: 'var'; name: string }
  | { kind: 'unary'; op: '+' | '-'; arg: AstNode }
  | { kind: 'binary'; op: '+' | '-' | '*' | '/' | '^'; left: AstNode; right: AstNode }
  | { kind: 'call'; name: string; args: AstNode[] };

const CONSTANTS: Record<string, number> = {
  e: Math.E,
  pi: Math.PI,
};

const FUNCTIONS: Record<string, { arity: number; exec: (...args: number[]) => number }> = {
  sin: { arity: 1, exec: (a) => Math.sin(a) },
  cos: { arity: 1, exec: (a) => Math.cos(a) },
  tan: { arity: 1, exec: (a) => Math.tan(a) },
  exp: { arity: 1, exec: (a) => Math.exp(a) },
  ln: { arity: 1, exec: (a) => Math.log(a) },
  log: { arity: 1, exec: (a) => Math.log10(a) },
  sqrt: { arity: 1, exec: (a) => Math.sqrt(a) },
  abs: { arity: 1, exec: (a) => Math.abs(a) },
  pow: { arity: 2, exec: (a, b) => Math.pow(a, b) },
};

function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];

    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    if (/[0-9.]/.test(ch)) {
      const start = i;
      let hasDot = ch === '.';
      i++;
      while (i < input.length && /[0-9.]/.test(input[i])) {
        if (input[i] === '.') {
          if (hasDot) {
            throw { message: `Número mal formado cerca de la posición ${i + 1}`, pos: i };
          }
          hasDot = true;
        }
        i++;
      }
      if (i < input.length && (input[i] === 'e' || input[i] === 'E')) {
        const expStart = i;
        i++;
        if (i < input.length && (input[i] === '+' || input[i] === '-')) {
          i++;
        }
        if (i >= input.length || !/[0-9]/.test(input[i])) {
          i = expStart;
        } else {
          while (i < input.length && /[0-9]/.test(input[i])) {
            i++;
          }
        }
      }
      tokens.push({ type: 'number', value: input.slice(start, i), pos: start });
      continue;
    }

    if (/[a-zA-Z_]/.test(ch)) {
      const start = i;
      i++;
      while (i < input.length && /[a-zA-Z0-9_]/.test(input[i])) {
        i++;
      }
      tokens.push({ type: 'ident', value: input.slice(start, i), pos: start });
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      tokens.push({ type: 'op', value: ch, pos: i });
      i++;
      continue;
    }

    if (ch === '(') {
      tokens.push({ type: 'lparen', value: ch, pos: i });
      i++;
      continue;
    }

    if (ch === ')') {
      tokens.push({ type: 'rparen', value: ch, pos: i });
      i++;
      continue;
    }

    if (ch === ',') {
      tokens.push({ type: 'comma', value: ch, pos: i });
      i++;
      continue;
    }

    throw { message: `Carácter no permitido '${ch}' en la posición ${i + 1}`, pos: i };
  }

  tokens.push({ type: 'eof', value: '', pos: input.length });
  return tokens;
}

function insertImplicitMultiplication(tokens: Token[]): Token[] {
  const out: Token[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const curr = tokens[i];
    out.push(curr);
    if (i + 1 >= tokens.length) break;
    const next = tokens[i + 1];

    const leftCanMultiply =
      curr.type === 'number' || curr.type === 'rparen' || curr.type === 'ident';
    const rightCanMultiply =
      next.type === 'ident' || next.type === 'lparen' || next.type === 'number';

    if (!leftCanMultiply || !rightCanMultiply) continue;

    // Evitar insertar * entre el nombre de una función y su '('
    if (curr.type === 'ident' && next.type === 'lparen') {
      const lower = curr.value.toLowerCase();
      if (Object.prototype.hasOwnProperty.call(FUNCTIONS, lower)) {
        continue;
      }
    }

    out.push({ type: 'op', value: '*', pos: next.pos });
  }
  return out;
}

class Parser {
  private tokens: Token[];
  private idx = 0;
  private allowedVars: Set<string>;

  constructor(tokens: Token[], allowedVars: string[]) {
    this.tokens = tokens;
    this.allowedVars = new Set(allowedVars);
  }

  private peek(): Token {
    return this.tokens[this.idx];
  }

  private consume(): Token {
    return this.tokens[this.idx++];
  }

  parse(): AstNode {
    const node = this.parseAddSub();
    if (this.peek().type !== 'eof') {
      const tok = this.peek();
      throw {
        message: `Token inesperado '${tok.value}' en la posición ${tok.pos + 1}`,
        pos: tok.pos,
      };
    }
    return node;
  }

  private parseAddSub(): AstNode {
    let left = this.parseMulDiv();
    while (this.peek().type === 'op' && (this.peek().value === '+' || this.peek().value === '-')) {
      const op = this.consume().value as '+' | '-';
      const right = this.parseMulDiv();
      left = { kind: 'binary', op, left, right };
    }
    return left;
  }

  private parseMulDiv(): AstNode {
    let left = this.parseUnary();
    while (this.peek().type === 'op' && (this.peek().value === '*' || this.peek().value === '/')) {
      const op = this.consume().value as '*' | '/';
      const right = this.parseUnary();
      left = { kind: 'binary', op, left, right };
    }
    return left;
  }

  private parseUnary(): AstNode {
    if (this.peek().type === 'op' && (this.peek().value === '+' || this.peek().value === '-')) {
      const op = this.consume().value as '+' | '-';
      const arg = this.parseUnary();
      return { kind: 'unary', op, arg };
    }
    return this.parsePower();
  }

  private parsePower(): AstNode {
    const base = this.parsePrimary();
    if (this.peek().type === 'op' && this.peek().value === '^') {
      this.consume();
      const exp = this.parseUnary();
      return { kind: 'binary', op: '^', left: base, right: exp };
    }
    return base;
  }

  private parsePrimary(): AstNode {
    const tok = this.peek();

    if (tok.type === 'number') {
      this.consume();
      const num = Number(tok.value);
      if (Number.isNaN(num)) {
        throw { message: `Número inválido '${tok.value}'`, pos: tok.pos };
      }
      return { kind: 'num', value: num };
    }

    if (tok.type === 'lparen') {
      this.consume();
      const expr = this.parseAddSub();
      if (this.peek().type !== 'rparen') {
        throw {
          message: `Falta cerrar paréntesis ')' (abierto en posición ${tok.pos + 1})`,
          pos: this.peek().pos,
        };
      }
      this.consume();
      return expr;
    }

    if (tok.type === 'ident') {
      this.consume();
      const lower = tok.value.toLowerCase();

      if (this.peek().type === 'lparen') {
        if (!Object.prototype.hasOwnProperty.call(FUNCTIONS, lower)) {
          throw {
            message: `Función desconocida '${tok.value}' en la posición ${tok.pos + 1}`,
            pos: tok.pos,
          };
        }
        this.consume(); // '('
        const args: AstNode[] = [];
        if (this.peek().type !== 'rparen') {
          args.push(this.parseAddSub());
          while (this.peek().type === 'comma') {
            this.consume();
            args.push(this.parseAddSub());
          }
        }
        if (this.peek().type !== 'rparen') {
          throw {
            message: `Falta ')' en llamada a '${tok.value}'`,
            pos: this.peek().pos,
          };
        }
        this.consume();
        const expectedArity = FUNCTIONS[lower].arity;
        if (args.length !== expectedArity) {
          throw {
            message: `La función '${lower}' requiere ${expectedArity} argumento(s) y recibió ${args.length}`,
            pos: tok.pos,
          };
        }
        return { kind: 'call', name: lower, args };
      }

      if (Object.prototype.hasOwnProperty.call(CONSTANTS, lower)) {
        return { kind: 'num', value: CONSTANTS[lower] };
      }

      if (this.allowedVars.has(tok.value)) {
        return { kind: 'var', name: tok.value };
      }

      if (this.allowedVars.has(lower)) {
        return { kind: 'var', name: lower };
      }

      const allowedList = Array.from(this.allowedVars).join(', ');
      throw {
        message: `Variable '${tok.value}' no reconocida. Variables válidas aquí: ${allowedList}`,
        pos: tok.pos,
      };
    }

    throw {
      message: `Se esperaba un número, variable o '(' en la posición ${tok.pos + 1}`,
      pos: tok.pos,
    };
  }
}

function compileAst(node: AstNode): MathFunction {
  switch (node.kind) {
    case 'num':
      return () => node.value;
    case 'var':
      return (vars) => vars[node.name];
    case 'unary': {
      const inner = compileAst(node.arg);
      return node.op === '-' ? (vars) => -inner(vars) : inner;
    }
    case 'binary': {
      const l = compileAst(node.left);
      const r = compileAst(node.right);
      switch (node.op) {
        case '+':
          return (vars) => l(vars) + r(vars);
        case '-':
          return (vars) => l(vars) - r(vars);
        case '*':
          return (vars) => l(vars) * r(vars);
        case '/':
          return (vars) => l(vars) / r(vars);
        case '^':
          return (vars) => Math.pow(l(vars), r(vars));
      }
    }
    case 'call': {
      const fnDef = FUNCTIONS[node.name];
      const compiledArgs = node.args.map(compileAst);
      return (vars) => fnDef.exec(...compiledArgs.map((argFn) => argFn(vars)));
    }
  }
}

export function parseMathExpression(
  expression: string,
  allowedVars: string[]
): ParseOutcome {
  const trimmed = expression.trim();
  if (!trimmed) {
    return { ok: false, error: 'La expresión matemática no puede estar vacía.', position: 0 };
  }

  try {
    const rawTokens = tokenize(trimmed);
    const tokens = insertImplicitMultiplication(rawTokens);
    const parser = new Parser(tokens, allowedVars);
    const ast = parser.parse();
    const fn = compileAst(ast);
    return { ok: true, fn, normalized: trimmed };
  } catch (err) {
    if (err && typeof err === 'object' && 'message' in err) {
      const typed = err as { message: string; pos?: number };
      return { ok: false, error: typed.message, position: typed.pos ?? 0 };
    }
    return { ok: false, error: 'Error al analizar la expresión matemática.', position: 0 };
  }
}
