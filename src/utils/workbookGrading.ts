import type {
  WorkbookAnswerRecord,
  WorkbookAssignment,
  WorkbookAssignmentMode,
  WorkbookAssignmentPolicy,
  WorkbookGapAlertFlag,
  WorkbookProgressSummary,
  WorkbookQuestion,
  WorkbookQuestionOutcomeSummary,
} from '../types';

export interface WorkbookResponseInput {
  selectedOption?: string;
  tfAnswers?: (boolean | null)[];
  textAnswer?: string;
  scratchpad?: string;
  imageUrl?: string;
}

export interface WorkbookGradeResult {
  isAnswered: boolean;
  isCorrect: boolean;
  isPartial: boolean;
  earnedPoints: number;
  maxPoints: number;
  correctStatementsCount?: number;
  needsTeacherReview: boolean;
}

/**
 * GDPT 2018 official partial grading scale for 4-statement True/False questions:
 * - 1/4 correct = 10% of points (0.10 for 1-point question)
 * - 2/4 correct = 25% of points (0.25)
 * - 3/4 correct = 50% of points (0.50)
 * - 4/4 correct = 100% of points (1.00)
 */
const GDPT_2018_DS_MULTIPLIER: Record<number, number> = {
  0: 0,
  1: 0.1,
  2: 0.25,
  3: 0.5,
  4: 1.0,
};

function roundScore(val: number): number {
  return Math.round((Number.isFinite(val) ? val : 0) * 1000) / 1000;
}

const UNICODE_SUPERSCRIPTS: Record<string, string> = {
  '⁰': '0',
  '¹': '1',
  '²': '2',
  '³': '3',
  '⁴': '4',
  '⁵': '5',
  '⁶': '6',
  '⁷': '7',
  '⁸': '8',
  '⁹': '9',
  '⁻': '-',
  '⁺': '+',
};

const UNICODE_FRACTIONS: Record<string, string> = {
  '½': '(1/2)',
  '¼': '(1/4)',
  '¾': '(3/4)',
  '⅓': '(1/3)',
  '⅔': '(2/3)',
  '⅕': '(1/5)',
  '⅖': '(2/5)',
  '⅗': '(3/5)',
  '⅘': '(4/5)',
  '⅙': '(1/6)',
  '⅚': '(5/6)',
  '⅛': '(1/8)',
  '⅜': '(3/8)',
  '⅝': '(5/8)',
  '⅞': '(7/8)',
};

const KNOWN_TRAILING_UNITS = [
  'N.A-1.m-1',
  'vòng/phút',
  'vòng/giây',
  'vòng/m',
  'rad/s',
  'km/h',
  'm/s',
  'N/m',
  'T/s',
  'kWh',
  'mN.m',
  'N.m',
  'Nm',
  'dm²',
  'cm²',
  'mm²',
  'm²',
  'dm2',
  'cm2',
  'mm2',
  'm2',
  'μWb',
  'uWb',
  'mWb',
  'Wb',
  'mT',
  'μT',
  'uT',
  'T',
  'MHz',
  'kHz',
  'Hz',
  'kV',
  'mV',
  'V',
  'mA',
  'μA',
  'uA',
  'A',
  'mN',
  'μN',
  'uN',
  'N',
  'MJ',
  'kJ',
  'μJ',
  'uJ',
  'J',
  'kW',
  'mW',
  'W',
  'μC',
  'uC',
  'C',
  'pF',
  'nF',
  'μF',
  'uF',
  'F',
  'mH',
  'H',
  'rad',
  'km',
  'dm',
  'cm',
  'mm',
  'm',
  'kg',
  'g',
  'ms',
  's',
  'Ω',
  'ohm',
  '°',
  'độ',
  'vòng',
  'lần',
].sort((a, b) => b.length - a.length);

function convertSuperscriptRun(run: string): string {
  return run
    .split('')
    .map((ch) => UNICODE_SUPERSCRIPTS[ch] ?? ch)
    .join('');
}

function stripKnownTrailingUnit(input: string): string {
  const trimmed = input.trim();
  for (const unit of KNOWN_TRAILING_UNITS) {
    if (trimmed.length <= unit.length) continue;
    const tail = trimmed.slice(trimmed.length - unit.length);
    if (tail.toLowerCase() !== unit.toLowerCase()) continue;
    // Allow trailing unit when preceded by whitespace, digit, closing paren, π, or fraction char
    const prev = trimmed[trimmed.length - unit.length - 1];
    if (/[\s\d)π½¼¾⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]/i.test(prev)) {
      return trimmed.slice(0, trimmed.length - unit.length).trim();
    }
  }
  return trimmed;
}

type ExprToken =
  | { kind: 'num'; value: number }
  | { kind: 'ident'; value: 'pi' | 'e' | 'sqrt' }
  | { kind: 'op'; value: '+' | '-' | '*' | '/' | '^' }
  | { kind: 'lparen' }
  | { kind: 'rparen' };

function tokenizeNumericExpression(expr: string): ExprToken[] | null {
  const tokens: ExprToken[] = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (ch === '(') {
      tokens.push({ kind: 'lparen' });
      i += 1;
      continue;
    }
    if (ch === ')') {
      tokens.push({ kind: 'rparen' });
      i += 1;
      continue;
    }
    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      tokens.push({ kind: 'op', value: ch });
      i += 1;
      continue;
    }
    if (/\d|\./.test(ch)) {
      const slice = expr.slice(i);
      const numMatch = slice.match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/);
      if (!numMatch) return null;
      const val = Number(numMatch[0]);
      if (!Number.isFinite(val)) return null;
      tokens.push({ kind: 'num', value: val });
      i += numMatch[0].length;
      continue;
    }
    if (/[a-zA-Z]/.test(ch)) {
      const slice = expr.slice(i);
      const idMatch = slice.match(/^[a-zA-Z]+/);
      if (!idMatch) return null;
      const word = idMatch[0].toLowerCase();
      if (word === 'sqrt' || word === 'pi' || word === 'e') {
        tokens.push({ kind: 'ident', value: word });
        i += word.length;
        continue;
      }
      // Support implicit concatenations like "pisqrt" or "ep"
      if (word.startsWith('sqrt')) {
        tokens.push({ kind: 'ident', value: 'sqrt' });
        i += 4;
        continue;
      }
      if (word.startsWith('pi')) {
        tokens.push({ kind: 'ident', value: 'pi' });
        i += 2;
        continue;
      }
      return null;
    }
    return null;
  }
  return tokens;
}

function evaluateExpressionTokens(tokens: ExprToken[]): number | null {
  if (tokens.length === 0) return null;
  let pos = 0;

  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  const startsImplicitMul = (tok: ExprToken | undefined): boolean => {
    if (!tok) return false;
    return tok.kind === 'lparen' || tok.kind === 'ident' || tok.kind === 'num';
  };

  function parsePrimary(): number | null {
    const tok = peek();
    if (!tok) return null;
    if (tok.kind === 'num') {
      consume();
      return tok.value;
    }
    if (tok.kind === 'ident') {
      consume();
      if (tok.value === 'pi') return Math.PI;
      if (tok.value === 'e') return Math.E;
      // sqrt
      const next = peek();
      if (!next) return null;
      let arg: number | null;
      if (next.kind === 'lparen') {
        consume();
        arg = parseExpr();
        const close = consume();
        if (!close || close.kind !== 'rparen') return null;
      } else {
        arg = parsePrimary();
      }
      if (arg === null || arg < 0) return null;
      return Math.sqrt(arg);
    }
    if (tok.kind === 'lparen') {
      consume();
      const val = parseExpr();
      const close = consume();
      if (!close || close.kind !== 'rparen') return null;
      return val;
    }
    return null;
  }

  function parsePower(): number | null {
    const base = parsePrimary();
    if (base === null) return null;
    const tok = peek();
    if (tok && tok.kind === 'op' && tok.value === '^') {
      consume();
      const exp = parseUnary();
      if (exp === null) return null;
      const result = Math.pow(base, exp);
      return Number.isFinite(result) ? result : null;
    }
    return base;
  }

  function parseUnary(): number | null {
    const tok = peek();
    if (tok && tok.kind === 'op' && (tok.value === '+' || tok.value === '-')) {
      consume();
      const val = parseUnary();
      if (val === null) return null;
      return tok.value === '-' ? -val : val;
    }
    return parsePower();
  }

  function parseTerm(): number | null {
    let left = parseUnary();
    if (left === null) return null;
    while (pos < tokens.length) {
      const tok = peek();
      if (tok && tok.kind === 'op' && (tok.value === '*' || tok.value === '/')) {
        consume();
        const right = parseUnary();
        if (right === null) return null;
        if (tok.value === '*') {
          left *= right;
        } else {
          if (Math.abs(right) < 1e-15) return null;
          left /= right;
        }
      } else if (startsImplicitMul(tok)) {
        const right = parseUnary();
        if (right === null) return null;
        left *= right;
      } else {
        break;
      }
      if (!Number.isFinite(left)) return null;
    }
    return left;
  }

  function parseExpr(): number | null {
    let left = parseTerm();
    if (left === null) return null;
    while (pos < tokens.length) {
      const tok = peek();
      if (tok && tok.kind === 'op' && (tok.value === '+' || tok.value === '-')) {
        consume();
        const right = parseTerm();
        if (right === null) return null;
        left = tok.value === '+' ? left + right : left - right;
        if (!Number.isFinite(left)) return null;
      } else {
        break;
      }
    }
    return left;
  }

  const value = parseExpr();
  if (pos !== tokens.length || value === null || !Number.isFinite(value)) {
    return null;
  }
  return value;
}

/**
 * Parses numeric student input supporting:
 * - Vietnamese commas ("0,08" -> 0.08)
 * - Known trailing physical units ("50 μT", "0,08 N", "30°", "1250 vòng/m")
 * - Scientific notation ("3e-4", "2,5.10^-5", "2,5×10^-5", "10⁻⁵")
 * - Safe arithmetic expressions with fractions, roots, and π ("20sqrt(6)", "√3/15", "5pi")
 * Rejects symbolic/equation strings like "0,02cos(100πt)" or "I0=√2 A".
 */
export function parseFlexibleNumericValue(raw?: string | null): number | null {
  if (!raw) return null;
  const original = String(raw).trim();
  if (!original) return null;

  // Reject symbolic/trig/log expressions and equations so they never parse partially as a leading number
  if (/(?:cos|sin|tan|cot|log|ln|=)/i.test(original)) {
    return null;
  }

  let cleaned = original
    .replace(/\u00a0/g, ' ')
    .replace(/[−–—]/g, '-')
    .replace(/[×·∙]/g, '*');

  // Convert Unicode fractions before stripping units
  cleaned = cleaned.replace(/[½¼¾⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]/g, (ch) => UNICODE_FRACTIONS[ch] ?? ch);

  // Strip known trailing SI/physics units (e.g. "m²", "μT", "vòng/m", "°")
  cleaned = stripKnownTrailingUnit(cleaned);
  if (!cleaned) return null;

  // Convert 10⁻⁵ -> 10^(-5) before converting remaining superscripts
  cleaned = cleaned.replace(
    /10([⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+)/g,
    (_, run: string) => `10^(${convertSuperscriptRun(run)})`
  );
  // Convert decimal commas to dots
  cleaned = cleaned
    .replace(/,/g, '.')
    .replace(/√/g, 'sqrt')
    .replace(/π/g, 'pi');

  // Normalize "2.5.10^-5" / "2.5 x 10^-5" to explicit multiplication
  cleaned = cleaned
    .replace(/(\d+(?:\.\d+)?)\s*\.\s*10\^/g, '$1*10^')
    .replace(/(\d+(?:\.\d+)?)\s*[xX]\s*10\^/g, '$1*10^')
    .replace(/(\d+(?:\.\d+)?)\s*[xX]\s*(10(?:[+-]?\d+)?)/g, '$1*$2');

  // Reject strings that have neither digits nor π (prevents bare "e" matching Euler's constant)
  if (!/\d|pi/i.test(cleaned)) {
    return null;
  }

  const tokens = tokenizeNumericExpression(cleaned);
  if (!tokens) return null;

  // Reject bare "e" token when no digits appear anywhere
  const value = evaluateExpressionTokens(tokens);
  return value !== null && Number.isFinite(value) ? value : null;
}

/**
 * Extracts a canonical sorted set of unique MCQ option letters (e.g. "AB", "BD", "A"),
 * or preserves "PENDING" when answer key has not been provided yet.
 */
export function parseOptionLetterSet(raw?: string | null): string {
  const s = String(raw || '').trim().toUpperCase();
  if (!s) return '';
  if (s === 'PENDING') return 'PENDING';
  const letters = new Set<string>();
  for (const ch of s) {
    if (ch === 'A' || ch === 'B' || ch === 'C' || ch === 'D') {
      letters.add(ch);
    }
  }
  if (letters.size === 0) return s;
  return ['A', 'B', 'C', 'D'].filter((l) => letters.has(l)).join('');
}

export function normalizeOptionLetter(raw?: string | null): string {
  const set = parseOptionLetterSet(raw);
  if (!set) return '';
  if (set === 'PENDING') return 'PENDING';
  return set[0];
}

function normalizePhysicsExpressionText(raw: string): string {
  let s = raw
    .trim()
    .toLowerCase()
    .replace(/\u00a0/g, ' ')
    .replace(/[−–—]/g, '-')
    .replace(/[×·∙]/g, '*')
    .replace(/,/g, '.')
    .replace(/√/g, 'sqrt')
    .replace(/π/g, 'pi')
    .replace(/\s+/g, ' ')
    .replace(/[.;]+$/g, '')
    .trim();

  // Strip common leading single-quantity label like "i = ", "u = ", "e = ", "Φ = ", "φ = "
  s = s.replace(/^(?:i|u|e|φ_u\s*-\s*φ_i|φ|ϕ|Φ)\s*=\s*/i, '');
  // Remove spaces inside math expressions & trailing parenthesized unit like "(V)", "(Wb)"
  s = s.replace(/\s*\((?:wb|mwb|μwb|v|mv|a|ma|rad|s|ms|hz|n|mn|t|mt|μt|w|mw|j|mj|c|μc|ω|ohm)\)\s*$/i, '');
  // Strip known trailing unit if present
  const withoutUnit = stripKnownTrailingUnit(s);
  if (withoutUnit) s = withoutUnit;
  // Normalize whitespace around operators & parens for expression equality
  return s.replace(/\s*([=+\-*/^()])\s*/g, '$1').replace(/\s+/g, ' ').trim();
}

function splitSinglePipes(text: string): string[] {
  return text
    .split(/(?<!\|)\|(?!\|)/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Parses a TLN answerKey into candidate sequences of slots, where each slot lists acceptable alternatives.
 * Handles both:
 * - Outer `||` separating full sequences (e.g. "2 | 0.4 | 15 | 4e-3 || 0.4 | 15")
 * - Per-slot `||` inside a single `|`-separated sequence (e.g. "50 || 5e-5 | 33.3 || 3.33e-5")
 */
function parseTlnCandidateSequences(expectedStr: string): string[][][] {
  const outerParts = expectedStr
    .split('||')
    .map((s) => s.trim())
    .filter(Boolean);

  if (outerParts.length <= 1) {
    const slots = splitSinglePipes(expectedStr);
    return slots.length > 0 ? [slots.map((s) => [s])] : [];
  }

  const hasSinglePipe = (str: string) => /(?<!\|)\|(?!\|)/.test(str);
  const allOuterHaveSinglePipe = outerParts.every(hasSinglePipe);

  if (allOuterHaveSinglePipe) {
    return outerParts.map((seq) => splitSinglePipes(seq).map((slot) => [slot]));
  }

  // Per-slot alternatives separated by `||` inside a single `|` sequence
  const slotStrings = splitSinglePipes(expectedStr);
  const slots = slotStrings
    .map((slot) =>
      slot
        .split('||')
        .map((alt) => alt.trim())
        .filter(Boolean)
    )
    .filter((alts) => alts.length > 0);
  return slots.length > 0 ? [slots] : [];
}

function doesSingleTlnSlotMatch(
  studentSlot: string,
  expectedAlt: string,
  explicitTolerance?: number
): boolean {
  const sTrim = studentSlot.trim();
  const eTrim = expectedAlt.trim();
  if (!sTrim || !eTrim) return false;

  const studentNum = parseFlexibleNumericValue(sTrim);
  const expectedNum = parseFlexibleNumericValue(eTrim);

  if (studentNum !== null && expectedNum !== null) {
    const sZero = Math.abs(studentNum) < 1e-12;
    const eZero = Math.abs(expectedNum) < 1e-12;
    // Zero-guard: prevent "0" from falsely matching tiny values like 5e-5 under a wide tolerance
    if (sZero !== eZero && Math.abs(studentNum - expectedNum) >= 1e-9) {
      return false;
    }
    const tol =
      typeof explicitTolerance === 'number' &&
      Number.isFinite(explicitTolerance) &&
      explicitTolerance >= 0
        ? explicitTolerance
        : eZero
          ? 1e-6
          : Math.max(1e-9, Math.min(0.01, Math.abs(expectedNum) * 0.05));
    return Math.abs(studentNum - expectedNum) <= tol + 1e-9;
  }

  const normStudent = normalizePhysicsExpressionText(sTrim);
  const normExpected = normalizePhysicsExpressionText(eTrim);
  return Boolean(normStudent && normExpected && normStudent === normExpected);
}

function isDescriptiveOpenEndedKey(expectedStr: string): boolean {
  const spaces = (expectedStr.match(/\s+/g) || []).length;
  const hasVietnameseText = /[ăâđêôơưàáạảãèéẹẻẽìíịỉĩòóọỏõùúụủũỳýỵỷỹ]/i.test(expectedStr);
  return hasVietnameseText && spaces >= 4;
}

export function gradeWorkbookQuestion(
  question: WorkbookQuestion,
  response: WorkbookResponseInput
): WorkbookGradeResult {
  const maxPoints =
    typeof question.points === 'number' && Number.isFinite(question.points) && question.points > 0
      ? question.points
      : question.type === 'DS'
        ? 1
        : 0.25;

  if (question.type === 'TN') {
    const chosen = parseOptionLetterSet(response.selectedOption);
    const expected = parseOptionLetterSet(
      typeof question.answerKey === 'string' ? question.answerKey : ''
    );
    if (!chosen) {
      return {
        isAnswered: false,
        isCorrect: false,
        isPartial: false,
        earnedPoints: 0,
        maxPoints,
        needsTeacherReview: false,
      };
    }
    if (!expected || expected === 'PENDING') {
      return {
        isAnswered: true,
        isCorrect: false,
        isPartial: false,
        earnedPoints: 0,
        maxPoints,
        needsTeacherReview: true,
      };
    }
    const isCorrect = chosen.length === 1 ? expected.includes(chosen) : chosen === expected;
    return {
      isAnswered: true,
      isCorrect,
      isPartial: false,
      earnedPoints: isCorrect ? roundScore(maxPoints) : 0,
      maxPoints,
      needsTeacherReview: false,
    };
  }

  if (question.type === 'DS') {
    const expectedArr = Array.isArray(question.answerKey) ? question.answerKey : [];
    const studentArr = Array.isArray(response.tfAnswers) ? response.tfAnswers : [];
    const anyAnswered = studentArr.some((v) => v === true || v === false);
    if (!anyAnswered) {
      return {
        isAnswered: false,
        isCorrect: false,
        isPartial: false,
        earnedPoints: 0,
        maxPoints,
        correctStatementsCount: 0,
        needsTeacherReview: false,
      };
    }
    if (expectedArr.length === 0) {
      return {
        isAnswered: true,
        isCorrect: false,
        isPartial: false,
        earnedPoints: 0,
        maxPoints,
        correctStatementsCount: 0,
        needsTeacherReview: true,
      };
    }
    const totalSub = Math.min(4, expectedArr.length || 4);
    let correctCount = 0;
    for (let i = 0; i < totalSub; i++) {
      if (studentArr[i] === expectedArr[i]) {
        correctCount += 1;
      }
    }
    const multiplier =
      GDPT_2018_DS_MULTIPLIER[correctCount] ?? (totalSub > 0 ? correctCount / totalSub : 0);
    const earnedPoints = roundScore(maxPoints * multiplier);
    const isFull = correctCount === totalSub && totalSub > 0;
    return {
      isAnswered: true,
      isCorrect: isFull,
      isPartial: !isFull && correctCount > 0,
      earnedPoints,
      maxPoints,
      correctStatementsCount: correctCount,
      needsTeacherReview: false,
    };
  }

  // TLN (short numeric / multi-part / symbolic expression + optional handwritten Drive photo)
  const rawInput = (response.textAnswer || '').trim();
  const hasPhoto = Boolean(response.imageUrl && response.imageUrl.trim());
  const hasScratch = Boolean(response.scratchpad && response.scratchpad.trim());

  if (!rawInput && !hasPhoto && !hasScratch) {
    return {
      isAnswered: false,
      isCorrect: false,
      isPartial: false,
      earnedPoints: 0,
      maxPoints,
      needsTeacherReview: false,
    };
  }

  const expectedStr = typeof question.answerKey === 'string' ? question.answerKey.trim() : '';
  if (!expectedStr || expectedStr.toUpperCase() === 'PENDING') {
    return {
      isAnswered: true,
      isCorrect: false,
      isPartial: false,
      earnedPoints: 0,
      maxPoints,
      needsTeacherReview: true,
    };
  }

  const candidateSequences = parseTlnCandidateSequences(expectedStr);
  const explicitTolerance =
    typeof question.tolerance === 'number' &&
    Number.isFinite(question.tolerance) &&
    question.tolerance >= 0
      ? question.tolerance
      : undefined;

  const studentParts = rawInput.includes('|')
    ? splitSinglePipes(rawInput)
    : rawInput
      ? [rawInput]
      : [];

  let bestMatched = 0;
  let bestTotal = 1;
  let bestRatio = -1;

  for (const sequence of candidateSequences) {
    const totalSlots = sequence.length;
    if (totalSlots === 0) continue;
    let matched = 0;
    const compareLen = Math.min(studentParts.length, totalSlots);
    for (let i = 0; i < compareLen; i++) {
      const slotAlts = sequence[i];
      if (slotAlts.some((alt) => doesSingleTlnSlotMatch(studentParts[i], alt, explicitTolerance))) {
        matched += 1;
      }
    }
    const ratio = matched / totalSlots;
    if (ratio > bestRatio || (ratio === bestRatio && matched > bestMatched)) {
      bestRatio = ratio;
      bestMatched = matched;
      bestTotal = totalSlots;
    }
  }

  const isFullMatch = bestTotal > 0 && bestMatched === bestTotal && studentParts.length > 0;
  const isPartialMatch = !isFullMatch && bestMatched > 0 && bestTotal > 1;
  const earnedPoints = isFullMatch
    ? roundScore(maxPoints)
    : isPartialMatch
      ? roundScore((maxPoints * bestMatched) / bestTotal)
      : 0;

  const needsTeacherReview =
    !isFullMatch &&
    (hasPhoto ||
      (!rawInput && hasScratch) ||
      (Boolean(rawInput) && isDescriptiveOpenEndedKey(expectedStr)));

  return {
    isAnswered: true,
    isCorrect: isFullMatch,
    isPartial: isPartialMatch,
    earnedPoints,
    maxPoints,
    needsTeacherReview,
  };
}

export function buildWorkbookAnswerRecord(
  question: WorkbookQuestion,
  response: WorkbookResponseInput,
  assignId?: string,
  mode?: WorkbookAssignmentMode
): WorkbookAnswerRecord {
  const graded = gradeWorkbookQuestion(question, response);
  return {
    questionId: question.id,
    type: question.type,
    ...(mode ? { mode } : {}),
    ...(response.selectedOption ? { selectedOption: normalizeOptionLetter(response.selectedOption) } : {}),
    ...(response.tfAnswers ? { tfAnswers: response.tfAnswers } : {}),
    ...(response.textAnswer !== undefined ? { textAnswer: response.textAnswer.trim() } : {}),
    ...(response.scratchpad !== undefined ? { scratchpad: response.scratchpad } : {}),
    ...(response.imageUrl ? { imageUrl: response.imageUrl.trim() } : {}),
    isCorrect: graded.isCorrect,
    isPartial: graded.isPartial,
    earnedPoints: graded.earnedPoints,
    maxPoints: graded.maxPoints,
    needsTeacherReview: graded.needsTeacherReview,
    ...(assignId ? { assignId } : {}),
    updatedAtIso: new Date().toISOString(),
  };
}

export function computeWorkbookSummary(
  questions: WorkbookQuestion[],
  answers: Record<string, WorkbookAnswerRecord>
): {
  totalQuestions: number;
  totalAnswered: number;
  totalCorrect: number;
  totalWrong: number;
  totalUnanswered: number;
  totalEarnedPoints: number;
  totalPossiblePoints: number;
  accuracyPct: number;
} {
  let totalAnswered = 0;
  let totalCorrect = 0;
  let totalWrong = 0;
  let totalEarnedPoints = 0;
  let totalPossiblePoints = 0;

  for (const q of questions) {
    const pts = typeof q.points === 'number' && q.points > 0 ? q.points : q.type === 'DS' ? 1 : 0.25;
    totalPossiblePoints += pts;
    const ans = answers[q.id];
    if (!ans) continue;
    const hasPayload =
      Boolean(ans.selectedOption) ||
      (Array.isArray(ans.tfAnswers) && ans.tfAnswers.some((v) => v === true || v === false)) ||
      Boolean(ans.textAnswer && ans.textAnswer.trim()) ||
      Boolean(ans.imageUrl && ans.imageUrl.trim());
    if (!hasPayload) continue;

    totalAnswered += 1;
    totalEarnedPoints += Number(ans.earnedPoints) || 0;
    if (ans.isCorrect) {
      totalCorrect += 1;
    } else {
      totalWrong += 1;
    }
  }

  return {
    totalQuestions: questions.length,
    totalAnswered,
    totalCorrect,
    totalWrong,
    totalUnanswered: Math.max(0, questions.length - totalAnswered),
    totalEarnedPoints: roundScore(totalEarnedPoints),
    totalPossiblePoints: roundScore(totalPossiblePoints),
    accuracyPct: totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0,
  };
}

export interface MissedQuestionStat {
  questionId: string;
  lesson: string;
  topic: string;
  page: number;
  wrongCount: number;
  attemptCount: number;
  wrongRatePct: number;
}

export function computeTopMissedQuestions(
  assignment: WorkbookAssignment,
  questions: WorkbookQuestion[],
  progressRows: WorkbookProgressSummary[]
): MissedQuestionStat[] {
  const allowedIds = new Set(assignment.questionIds);
  const targetQuestions = questions.filter((q) => allowedIds.has(q.id));
  const stats: MissedQuestionStat[] = [];

  for (const q of targetQuestions) {
    let attemptCount = 0;
    let wrongCount = 0;
    for (const row of progressRows) {
      const outcome = row.questionOutcomes?.[q.id];
      if (!outcome) continue;
      attemptCount += 1;
      if (!outcome.isCorrect) {
        wrongCount += 1;
      }
    }
    if (wrongCount > 0) {
      stats.push({
        questionId: q.id,
        lesson: q.lesson,
        topic: q.topic,
        page: q.page,
        wrongCount,
        attemptCount,
        wrongRatePct: attemptCount > 0 ? Math.round((wrongCount / attemptCount) * 100) : 0,
      });
    }
  }

  return stats.sort((a, b) => b.wrongCount - a.wrongCount || b.wrongRatePct - a.wrongRatePct);
}

export function buildDefaultAssignmentPolicy(
  mode: WorkbookAssignmentMode,
  overrides?: Partial<WorkbookAssignmentPolicy>
): WorkbookAssignmentPolicy {
  if (mode === 'assessment') {
    const duration =
      typeof overrides?.durationMinutes === 'number' &&
      Number.isFinite(overrides.durationMinutes) &&
      overrides.durationMinutes > 0
        ? Math.min(300, Math.floor(overrides.durationMinutes))
        : undefined;
    return {
      allowRetry: false,
      showHints: false,
      maxAttempts: 1,
      scoreWeight: 'graded',
      ...(duration ? { durationMinutes: duration } : {}),
      requireWorkImageForTLN: Boolean(overrides?.requireWorkImageForTLN),
    };
  }

  return {
    allowRetry: true,
    showHints: true,
    maxAttempts: null,
    scoreWeight: 'xp_only',
  };
}

export function resolveAssignmentModeAndPolicy(assignment?: WorkbookAssignment | null): {
  mode: WorkbookAssignmentMode;
  policy: WorkbookAssignmentPolicy;
} {
  const mode: WorkbookAssignmentMode =
    assignment?.mode === 'assessment' ? 'assessment' : 'practice';
  return {
    mode,
    policy: buildDefaultAssignmentPolicy(mode, assignment?.policy),
  };
}

function hasAnswerPayload(rec: WorkbookAnswerRecord | WorkbookQuestionOutcomeSummary): boolean {
  if ('selectedOption' in rec || 'tfAnswers' in rec || 'textAnswer' in rec || 'imageUrl' in rec) {
    const ans = rec as WorkbookAnswerRecord;
    return (
      Boolean(ans.selectedOption) ||
      (Array.isArray(ans.tfAnswers) && ans.tfAnswers.some((v) => v === true || v === false)) ||
      Boolean(ans.textAnswer && ans.textAnswer.trim()) ||
      Boolean(ans.imageUrl && ans.imageUrl.trim())
    );
  }
  return Boolean(rec.updatedAtIso) || rec.maxPoints > 0;
}

function computeSingleModeScorePct(
  questionsMap: Map<string, WorkbookQuestion>,
  records: Record<string, WorkbookAnswerRecord | WorkbookQuestionOutcomeSummary> | undefined,
  requiredQuestionIds?: Set<string>
): { scorePct: number; answeredCount: number } {
  const entries = Object.entries(records || {});
  let answeredCount = 0;
  let earnedPoints = 0;
  let possiblePoints = 0;
  const countedIds = new Set<string>();

  for (const [qId, rec] of entries) {
    if (!rec || !hasAnswerPayload(rec)) continue;
    countedIds.add(qId);
    answeredCount += 1;
    const qMeta = questionsMap.get(qId);
    const maxPts =
      Number(rec.maxPoints) > 0
        ? Number(rec.maxPoints)
        : qMeta?.points && qMeta.points > 0
          ? qMeta.points
          : qMeta?.type === 'DS'
            ? 1
            : 0.25;
    earnedPoints += Math.max(0, Number(rec.earnedPoints) || 0);
    possiblePoints += maxPts;
  }

  if (requiredQuestionIds && requiredQuestionIds.size > 0) {
    for (const qId of requiredQuestionIds) {
      if (countedIds.has(qId)) continue;
      const qMeta = questionsMap.get(qId);
      if (!qMeta) continue;
      possiblePoints +=
        qMeta.points && qMeta.points > 0 ? qMeta.points : qMeta.type === 'DS' ? 1 : 0.25;
    }
  }

  if (answeredCount === 0 || possiblePoints <= 0) {
    return { scorePct: 0, answeredCount };
  }

  const pct = Math.max(0, Math.min(100, Math.round((earnedPoints / possiblePoints) * 100)));
  return { scorePct: pct, answeredCount };
}

export interface ModeScoresSummary {
  practiceScorePct: number;
  assessmentScorePct: number;
  practiceAnsweredCount: number;
  assessmentAnsweredCount: number;
}

export function computeModeScoresSummary(
  bookQuestions: WorkbookQuestion[],
  answersByMode?: {
    practice?: Record<string, WorkbookAnswerRecord | WorkbookQuestionOutcomeSummary>;
    assessment?: Record<string, WorkbookAnswerRecord | WorkbookQuestionOutcomeSummary>;
  },
  legacyAnswers?: Record<string, WorkbookAnswerRecord | WorkbookQuestionOutcomeSummary>,
  submittedAssessmentQuestionIds?: Set<string>
): ModeScoresSummary {
  const questionsMap = new Map<string, WorkbookQuestion>();
  bookQuestions.forEach((q) => questionsMap.set(q.id, q));

  const practiceRecords = answersByMode?.practice ?? legacyAnswers ?? {};
  const assessmentRecords = answersByMode?.assessment ?? {};

  const practiceRes = computeSingleModeScorePct(questionsMap, practiceRecords);
  const assessmentRes = computeSingleModeScorePct(
    questionsMap,
    assessmentRecords,
    submittedAssessmentQuestionIds
  );

  return {
    practiceScorePct: practiceRes.scorePct,
    assessmentScorePct: assessmentRes.scorePct,
    practiceAnsweredCount: practiceRes.answeredCount,
    assessmentAnsweredCount: assessmentRes.answeredCount,
  };
}

export interface WorkbookGapAlertResult {
  gap: number | null;
  flag: WorkbookGapAlertFlag;
  label: string;
  hint: string;
}

export const DEFAULT_GAP_ALERT_MIN_QUESTIONS = 5;

export function evaluateWorkbookGapAlert(params: {
  practiceScorePct?: number | null;
  assessmentScorePct?: number | null;
  practiceAnsweredCount?: number;
  assessmentAnsweredCount?: number;
  minQuestions?: number;
}): WorkbookGapAlertResult {
  const minQ = params.minQuestions ?? DEFAULT_GAP_ALERT_MIN_QUESTIONS;
  const pCount = params.practiceAnsweredCount ?? 0;
  const aCount = params.assessmentAnsweredCount ?? 0;

  if (
    pCount < minQ ||
    aCount < minQ ||
    typeof params.practiceScorePct !== 'number' ||
    typeof params.assessmentScorePct !== 'number'
  ) {
    return {
      gap: null,
      flag: 'insufficient_data',
      label: 'Chưa đủ dữ liệu đối chiếu',
      hint: `Cần ít nhất ${minQ} câu ở cả chế độ Luyện tập (${pCount}/${minQ}) và Kiểm tra (${aCount}/${minQ}).`,
    };
  }

  const practicePct = Math.max(0, Math.min(100, Math.round(params.practiceScorePct)));
  const assessmentPct = Math.max(0, Math.min(100, Math.round(params.assessmentScorePct)));
  const gap = practicePct - assessmentPct;

  if (gap >= 30 && practicePct >= 80) {
    return {
      gap,
      flag: 'high_gap',
      label: 'Cần đối chiếu (Luyện cao / Kiểm tra thấp)',
      hint: 'Gợi ý: Kiểm tra khả năng tự giải độc lập, hỏi vấn đáp nhanh hoặc đổi dạng đề tương đương.',
    };
  }

  if (practicePct < 50 && assessmentPct < 50) {
    return {
      gap,
      flag: 'low_both',
      label: 'Hổng kiến thức nền',
      hint: 'Gợi ý: Ôn lại công thức trọng tâm và chữa trực tiếp các bài cơ bản trước khi giao đề mới.',
    };
  }

  if (assessmentPct >= 80 && Math.abs(gap) < 15) {
    return {
      gap,
      flag: 'consistent_high',
      label: 'Vững chắc',
      hint: 'Kết quả luyện tập và kiểm tra đồng đều ở mức tốt.',
    };
  }

  return {
    gap,
    flag: 'none',
    label: 'Theo dõi bình thường',
    hint: 'Chênh lệch giữa Luyện tập và Kiểm tra nằm trong ngưỡng bình thường.',
  };
}

