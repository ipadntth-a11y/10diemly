import type {
  VideoQuizQuestion,
  VideoQuizQuestionType,
  VideoQuizStudentResponse,
  VideoQuizTrueFalseItem,
} from '../types';

export const VIDEO_QUIZ_TYPES: VideoQuizQuestionType[] = [
  'mcq',
  'true_false',
  'number_fill',
  'text_fill',
];

export const VIDEO_QUIZ_TYPE_META: Record<
  VideoQuizQuestionType,
  { label: string; shortLabel: string; badgeClass: string }
> = {
  mcq: {
    label: 'Trắc nghiệm (A/B/C/D)',
    shortLabel: 'MCQ',
    badgeClass: 'bg-sky-50 border-sky-200 text-sky-800',
  },
  true_false: {
    label: 'Đúng / Sai',
    shortLabel: 'Đúng/Sai',
    badgeClass: 'bg-teal-50 border-teal-200 text-teal-800',
  },
  number_fill: {
    label: 'Điền số + đơn vị',
    shortLabel: 'Điền số',
    badgeClass: 'bg-amber-50 border-amber-200 text-amber-800',
  },
  text_fill: {
    label: 'Điền từ / cụm từ',
    shortLabel: 'Điền từ',
    badgeClass: 'bg-violet-50 border-violet-200 text-violet-800',
  },
};

function clampStr(val: unknown, max: number): string {
  return String(val ?? '')
    .trim()
    .slice(0, max);
}

function makeSafeId(raw: unknown, fallbackPrefix: string, index: number): string {
  const cleaned = clampStr(raw, 80).replace(/[^a-zA-Z0-9_-]/g, '_');
  if (cleaned) return cleaned;
  return `${fallbackPrefix}_${Date.now().toString(36)}_${index}`;
}

function inferQuestionType(rec: Record<string, unknown>): VideoQuizQuestionType {
  for (const candidate of [rec.type, rec.questionType]) {
    const explicit = String(candidate ?? '').trim().toLowerCase();
    if (
      explicit === 'mcq' ||
      explicit === 'true_false' ||
      explicit === 'number_fill' ||
      explicit === 'text_fill'
    ) {
      return explicit;
    }
  }
  if (
    Array.isArray(rec.tfItems) ||
    typeof rec.correctBool === 'boolean'
  ) {
    return 'true_false';
  }
  if (
    typeof rec.correctNumber === 'number' ||
    (typeof rec.correctNumber === 'string' && rec.correctNumber.trim() !== '')
  ) {
    return 'number_fill';
  }
  if (Array.isArray(rec.acceptedAnswers) && rec.acceptedAnswers.length > 0) {
    return 'text_fill';
  }
  return 'mcq';
}

function normalizeTfItems(
  rawItems: unknown,
  fallbackPrompt: string,
  fallbackBool: boolean,
  qId: string
): VideoQuizTrueFalseItem[] {
  const list = Array.isArray(rawItems) ? rawItems : [];
  const out: VideoQuizTrueFalseItem[] = [];

  for (let i = 0; i < list.length && out.length < 4; i += 1) {
    const item = list[i] as Record<string, unknown> | null;
    if (!item || typeof item !== 'object') continue;
    const text = clampStr(item.text ?? item.statement ?? item.label, 300);
    if (!text) continue;
    out.push({
      id: makeSafeId(item.id, `${qId}_tf`, i),
      text,
      isTrue: typeof item.isTrue === 'boolean' ? item.isTrue : Boolean(item.correct ?? true),
    });
  }

  if (out.length === 0) {
    out.push({
      id: `${qId}_tf_0`,
      text: clampStr(fallbackPrompt, 300) || 'Nhận định trong video là chính xác.',
      isTrue: fallbackBool,
    });
  }
  return out;
}

function normalizeOptions(rawOptions: unknown): string[] {
  const list = Array.isArray(rawOptions) ? rawOptions : [];
  const out = list
    .map((o) =>
      clampStr(o, 260).replace(/^[A-D]\s*[.):]\s*/i, '')
    )
    .filter((s, idx) => s.length > 0 || idx < 4)
    .slice(0, 4);

  while (out.length < 4) {
    out.push(`Lựa chọn ${String.fromCharCode(65 + out.length)}`);
  }
  return out;
}

function parseFiniteNum(raw: unknown, fallback = 0): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (typeof raw === 'string') {
    const cleaned = raw.trim().replace(',', '.');
    const parsed = Number(cleaned);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function normalizeAcceptedAnswers(raw: unknown): string[] {
  const list = Array.isArray(raw)
    ? raw
    : typeof raw === 'string'
      ? raw.split(/[,;|]/)
      : [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of list) {
    const clean = clampStr(item, 140);
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
    if (out.length >= 12) break;
  }
  if (out.length === 0) {
    out.push('đáp án mẫu');
  }
  return out;
}

/**
 * Safely normalizes any AI or user-edited question payload into a complete,
 * crash-proof VideoQuizQuestion while preserving timestampSec and explanation.
 */
export function normalizeQuestion(
  raw: unknown,
  index = 0,
  maxDurationSec = 36000
): VideoQuizQuestion {
  const rec: Record<string, unknown> =
    raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};

  const safeMaxTs =
    typeof maxDurationSec === 'number' && Number.isFinite(maxDurationSec) && maxDurationSec > 0
      ? Math.min(36000, Math.round(maxDurationSec))
      : 36000;

  const id = makeSafeId(rec.id, 'vq', index);
  const type = inferQuestionType(rec);
  const tsRaw = parseFiniteNum(rec.timestampSec, 0);
  const timestampSec = Math.max(0, Math.min(safeMaxTs, Math.round(tsRaw)));
  const evidenceQuote = clampStr(rec.evidenceQuote ?? rec.evidence ?? rec.quote, 320);
  const question = clampStr(rec.question ?? rec.prompt, 600);
  const explanation = clampStr(rec.explanation ?? rec.explain, 800);
  const questionType = clampStr(rec.questionType, 40) || type;

  const options = normalizeOptions(rec.options);
  const ansIdxRaw = Math.round(parseFiniteNum(rec.answerIndex, 0));
  const answerIndex = Math.max(0, Math.min(3, ansIdxRaw));

  const correctBool = typeof rec.correctBool === 'boolean' ? rec.correctBool : true;
  const tfItems = normalizeTfItems(rec.tfItems, question, correctBool, id);

  const correctNumber = parseFiniteNum(rec.correctNumber, 0);
  const unit = clampStr(rec.unit, 32);
  const toleranceRaw = parseFiniteNum(rec.tolerance, 0.05);
  const tolerance = Math.max(0, Math.min(100000, toleranceRaw));

  const acceptedAnswers = normalizeAcceptedAnswers(rec.acceptedAnswers);

  return {
    id,
    type,
    timestampSec,
    evidenceQuote,
    question,
    options,
    answerIndex,
    correctBool: tfItems[0]?.isTrue ?? correctBool,
    tfItems,
    correctNumber,
    unit,
    tolerance,
    acceptedAnswers,
    questionType,
    explanation,
  };
}

/**
 * Switches a question's answer format while preserving id, timestampSec, evidenceQuote,
 * question, explanation, and any previously entered data for each mode.
 */
export function switchQuestionType(
  q: VideoQuizQuestion,
  nextType: VideoQuizQuestionType,
  maxDurationSec = 36000
): VideoQuizQuestion {
  const base = normalizeQuestion(q, 0, maxDurationSec);
  if (base.type === nextType) return base;

  const patched: VideoQuizQuestion = {
    ...base,
    type: nextType,
    questionType: nextType,
  };

  if (nextType === 'true_false') {
    const existingTf = base.tfItems && base.tfItems.length > 0
      ? base.tfItems
      : [
          {
            id: `${base.id}_tf_0`,
            text: base.question || 'Nhận định trong video là đúng.',
            isTrue: base.correctBool ?? true,
          },
        ];
    patched.tfItems = existingTf.map((item, idx) =>
      idx === 0 && !item.text.trim()
        ? { ...item, text: base.question || 'Nhận định trong video là đúng.' }
        : item
    );
    patched.correctBool = patched.tfItems[0]?.isTrue ?? true;
  } else if (nextType === 'number_fill') {
    if (typeof patched.correctNumber !== 'number' || !Number.isFinite(patched.correctNumber)) {
      patched.correctNumber = 0;
    }
    if (typeof patched.tolerance !== 'number' || !Number.isFinite(patched.tolerance)) {
      patched.tolerance = 0.05;
    }
  } else if (nextType === 'text_fill') {
    if (!patched.acceptedAnswers || patched.acceptedAnswers.length === 0) {
      patched.acceptedAnswers = ['đáp án mẫu'];
    }
  }

  return normalizeQuestion(patched, 0, maxDurationSec);
}

export function sanitizeVideoQuizList(
  raw: unknown,
  maxCount = 10,
  maxDurationSec = 36000
): VideoQuizQuestion[] {
  if (!Array.isArray(raw)) return [];
  const out: VideoQuizQuestion[] = [];
  for (let i = 0; i < raw.length && out.length < maxCount; i += 1) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const normalized = normalizeQuestion(item, i, maxDurationSec);
    if (!normalized.question) continue;
    out.push(normalized);
  }
  return out.sort((a, b) => a.timestampSec - b.timestampSec);
}

function normalizeVietnameseTextForMatch(raw: string): string {
  return raw
    .normalize('NFC')
    .trim()
    .toLowerCase()
    .replace(/[.,;:!?'"`()[\]]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseNumericStudentInput(raw: string | undefined): number | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(',', '.');
  const match = cleaned.match(/^[-+]?\d+(?:\.\d+)?(?:e[-+]?\d+)?/i);
  if (!match) return null;
  const val = Number(match[0]);
  return Number.isFinite(val) ? val : null;
}

export function gradeVideoQuizResponse(
  rawQ: VideoQuizQuestion,
  response: VideoQuizStudentResponse | undefined
): { isAnswered: boolean; isCorrect: boolean } {
  const q = normalizeQuestion(rawQ);
  if (!response) return { isAnswered: false, isCorrect: false };

  if (q.type === 'mcq') {
    if (typeof response.selectedOption !== 'number') {
      return { isAnswered: false, isCorrect: false };
    }
    return {
      isAnswered: true,
      isCorrect: response.selectedOption === q.answerIndex,
    };
  }

  if (q.type === 'true_false') {
    const items = q.tfItems && q.tfItems.length > 0 ? q.tfItems : null;
    if (items && items.length > 1) {
      const tfMap = response.tfAnswers || {};
      const allSelected = items.every((it) => typeof tfMap[it.id] === 'boolean');
      if (!allSelected) return { isAnswered: false, isCorrect: false };
      const allRight = items.every((it) => tfMap[it.id] === it.isTrue);
      return { isAnswered: true, isCorrect: allRight };
    }

    const expected = items?.[0]?.isTrue ?? (q.correctBool ?? true);
    const chosen =
      typeof response.boolAnswer === 'boolean'
        ? response.boolAnswer
        : items?.[0] && typeof response.tfAnswers?.[items[0].id] === 'boolean'
          ? response.tfAnswers[items[0].id]
          : undefined;
    if (typeof chosen !== 'boolean') {
      return { isAnswered: false, isCorrect: false };
    }
    return { isAnswered: true, isCorrect: chosen === expected };
  }

  if (q.type === 'number_fill') {
    const parsed = parseNumericStudentInput(response.textAnswer);
    if (parsed === null) {
      return { isAnswered: false, isCorrect: false };
    }
    const target = typeof q.correctNumber === 'number' && Number.isFinite(q.correctNumber)
      ? q.correctNumber
      : 0;
    const tol = typeof q.tolerance === 'number' && Number.isFinite(q.tolerance)
      ? Math.max(0, q.tolerance)
      : 0.05;
    // Allow tiny floating-point epsilon even when tolerance = 0
    const isCorrect = Math.abs(parsed - target) <= tol + 1e-6;
    return { isAnswered: true, isCorrect };
  }

  // text_fill
  const studentNorm = normalizeVietnameseTextForMatch(response.textAnswer || '');
  if (!studentNorm) {
    return { isAnswered: false, isCorrect: false };
  }
  const accepted = (q.acceptedAnswers && q.acceptedAnswers.length > 0
    ? q.acceptedAnswers
    : []
  ).map(normalizeVietnameseTextForMatch).filter(Boolean);
  const isCorrect = accepted.some((ans) => ans === studentNorm);
  return { isAnswered: true, isCorrect };
}
