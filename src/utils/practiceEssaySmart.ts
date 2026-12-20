import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { db } from '../firebase';
import type { ExamQuestion } from '../types';
import { normalizeNumericAnswer } from './examScoring';

export type EssayGameFormat = 'mcq' | 'numeric' | 'ordering';

export interface EssayGameVariant {
  id: string;
  examId: string;
  questionId: string;
  sourceHash: string;
  format: EssayGameFormat;
  gamePrompt: string;
  options?: string[];
  correctOption?: number;
  numericAnswer?: string;
  unit?: string;
  tolerance?: number;
  correctOrderSteps?: string[];
  explanation: string;
}

export interface PracticeEssayCriterion {
  key: 'formula' | 'substitution' | 'result_unit';
  label: string;
  scorePercent: number;
  comment: string;
}

export interface PracticeEssayGradeResult {
  mode: 'numeric_instant' | 'ai_rubric';
  scorePercent: number;
  score: number;
  maxScore: number;
  isCorrect: boolean;
  criteria: PracticeEssayCriterion[];
  advice: string;
  recognizedText?: string;
  checkedAnswerText?: string;
}

const LOCAL_CACHE_KEY = 'diem10_essay_game_variants_v1';

/**
 * Computes a short deterministic hash of an essay question's content so edits
 * invalidate any stale cached variant.
 */
export function computeEssaySourceHash(q: Pick<ExamQuestion, 'prompt' | 'correctAnswer' | 'explanation'>): string {
  const raw = `${q.prompt || ''}|${q.correctAnswer || ''}|${q.explanation || ''}`;
  let h = 2166136261;
  for (let i = 0; i < raw.length; i += 1) {
    h ^= raw.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `h${(h >>> 0).toString(36)}_${raw.length}`;
}

export function buildVariantDocId(examId: string, questionId: string): string {
  const cleanExam = String(examId || 'ex').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 50);
  const cleanQ = String(questionId || 'q').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60);
  return `ev_${cleanExam}_${cleanQ}`.slice(0, 128);
}

/**
 * Determines whether an essay question strictly asks for a numeric answer only
 * (so Classic Practice can offer instant numeric grading with comma/dot + tolerance).
 */
export function detectNumericOnlyEssay(q: ExamQuestion): {
  isNumericOnly: boolean;
  numericKey: string;
  unitHint: string;
} {
  const keyRaw = (q.correctAnswer ?? '').trim();
  if (!keyRaw) {
    return { isNumericOnly: false, numericKey: '', unitHint: '' };
  }

  // If prompt explicitly demands a proof/explanation/derivation/drawing, treat as full essay
  const promptLower = (q.prompt ?? '').toLowerCase();
  const requiresDerivation =
    /(chứng minh|giải thích|vẽ hình|vẽ đồ thị|trình bày chi tiết|nêu ý nghĩa|so sánh|nhận xét|tại sao|vì sao)/.test(
      promptLower
    );

  // Split optional alternative forms separated by | or ;;
  const primaryVariant = keyRaw.split(/\||;;/)[0].trim();
  const norm = normalizeNumericAnswer(primaryVariant);
  const isCleanNumber = /^-?\d+(?:\.\d+)?$/.test(norm);

  if (!isCleanNumber) {
    return { isNumericOnly: false, numericKey: '', unitHint: '' };
  }

  // Try extracting trailing unit text for display hint
  const unitMatch = primaryVariant
    .replace(/[\u2212\u2012\u2013\u2014\u2015\uFE63\uFF0D]/g, '-')
    .match(/^-?\d+(?:[.,]\d+)?\s*([a-zA-Z°ωΩµμ/·²³^0-9-]+)$/);
  const unitHint = unitMatch ? unitMatch[1].trim() : '';

  return {
    isNumericOnly: !requiresDerivation,
    numericKey: norm,
    unitHint,
  };
}

/**
 * Checks a student's numeric answer against a reference numeric answer.
 * Accepts Vietnamese decimal comma (,) and dot (.), optional trailing units,
 * and allows a small relative/absolute tolerance.
 */
export function checkNumericEssayAnswer(
  studentRaw: string,
  correctRaw: string,
  options?: { absTolerance?: number; relTolerance?: number }
): { isMatch: boolean; parsedStudent: number | null; parsedKey: number | null } {
  const studentNorm = normalizeNumericAnswer(studentRaw);
  const keyVariants = String(correctRaw ?? '')
    .split(/\||;;/)
    .map((v) => v.trim())
    .filter(Boolean);

  const studentNum = /^-?\d+(?:\.\d+)?$/.test(studentNorm) ? Number(studentNorm) : NaN;
  if (!Number.isFinite(studentNum)) {
    return { isMatch: false, parsedStudent: null, parsedKey: null };
  }

  const relTol = options?.relTolerance ?? 0.02; // 2% default tolerance
  const absTol = options?.absTolerance ?? 0.05;

  let firstKeyNum: number | null = null;
  for (const variant of keyVariants) {
    const keyNorm = normalizeNumericAnswer(variant);
    const keyNum = /^-?\d+(?:\.\d+)?$/.test(keyNorm) ? Number(keyNorm) : NaN;
    if (!Number.isFinite(keyNum)) continue;
    if (firstKeyNum === null) firstKeyNum = keyNum;

    const allowed = Math.max(absTol, Math.abs(keyNum) * relTol);
    const diff = Math.abs(studentNum - keyNum);
    if (keyNum === 0 ? diff <= Math.min(absTol, 1e-4) : diff <= allowed + 1e-9) {
      return { isMatch: true, parsedStudent: studentNum, parsedKey: keyNum };
    }
  }

  return { isMatch: false, parsedStudent: studentNum, parsedKey: firstKeyNum };
}

function readLocalVariantCache(): Record<string, EssayGameVariant> {
  try {
    const raw = window.localStorage.getItem(LOCAL_CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, EssayGameVariant>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeLocalVariantCache(entries: EssayGameVariant[]): void {
  if (entries.length === 0) return;
  try {
    const current = readLocalVariantCache();
    for (const item of entries) {
      current[item.id] = item;
    }
    // Keep cache compact (max 150 variants)
    const keys = Object.keys(current);
    if (keys.length > 150) {
      keys.slice(0, keys.length - 150).forEach((k) => {
        delete current[k];
      });
    }
    window.localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(current));
  } catch {
    // Ignore storage quota issues
  }
}

/**
 * Loads cached AI-converted essay game variants from localStorage & Firestore,
 * then calls the server-side Gemini endpoint ONLY for missing/stale essay questions
 * and caches the results back to Firestore (best-effort) + localStorage.
 */
export async function ensureEssayGameVariants(params: {
  examId: string;
  subject?: string;
  essayQuestions: ExamQuestion[];
  isGuestMode?: boolean;
}): Promise<{
  variantsByQuestionId: Record<string, EssayGameVariant>;
  failedCount: number;
  errorMessage?: string;
}> {
  const { examId, subject = 'Vật lí', essayQuestions, isGuestMode = false } = params;
  if (essayQuestions.length === 0) {
    return { variantsByQuestionId: {}, failedCount: 0 };
  }

  const localCache = readLocalVariantCache();
  const variantsByQuestionId: Record<string, EssayGameVariant> = {};
  const hashesByQId: Record<string, string> = {};

  for (const q of essayQuestions) {
    const docId = buildVariantDocId(examId, q.id);
    const hash = computeEssaySourceHash(q);
    hashesByQId[q.id] = hash;
    const localHit = localCache[docId];
    if (localHit && localHit.sourceHash === hash) {
      variantsByQuestionId[q.id] = localHit;
    }
  }

  // In Guest mode, NEVER read/write Firestore or call Gemini API
  if (isGuestMode) {
    const missingCount = essayQuestions.filter((q) => !variantsByQuestionId[q.id]).length;
    return {
      variantsByQuestionId,
      failedCount: missingCount,
      ...(missingCount > 0
        ? {
            errorMessage:
              'Chế độ Khách không gọi AI chuyển đổi tự luận. Em hãy luyện các câu Trắc nghiệm, Đúng–Sai, Điền số hoặc chọn Cổ điển để xem lời giải mẫu!',
          }
        : {}),
    };
  }

  // Check Firestore cache for any questions not already hit in localStorage
  const needRemoteCheck = essayQuestions.filter((q) => !variantsByQuestionId[q.id]);
  if (needRemoteCheck.length > 0) {
    try {
      const snap = await getDocs(
        query(collection(db, 'essayGameVariants'), where('examId', '==', examId), limit(50))
      );
      const fromCloud: EssayGameVariant[] = [];
      snap.forEach((docSnap) => {
        const data = docSnap.data() as Partial<EssayGameVariant>;
        if (!data.questionId || !data.sourceHash || !data.format || !data.gamePrompt) return;
        const expectedHash = hashesByQId[data.questionId];
        if (!expectedHash || data.sourceHash !== expectedHash) return;
        const cleanVariant: EssayGameVariant = {
          id: docSnap.id,
          examId,
          questionId: data.questionId,
          sourceHash: data.sourceHash,
          format: data.format,
          gamePrompt: data.gamePrompt,
          ...(Array.isArray(data.options) ? { options: data.options } : {}),
          ...(typeof data.correctOption === 'number' ? { correctOption: data.correctOption } : {}),
          ...(typeof data.numericAnswer === 'string' ? { numericAnswer: data.numericAnswer } : {}),
          ...(typeof data.unit === 'string' ? { unit: data.unit } : {}),
          ...(typeof data.tolerance === 'number' ? { tolerance: data.tolerance } : {}),
          ...(Array.isArray(data.correctOrderSteps)
            ? { correctOrderSteps: data.correctOrderSteps }
            : {}),
          explanation: data.explanation || '',
        };
        variantsByQuestionId[data.questionId] = cleanVariant;
        fromCloud.push(cleanVariant);
      });
      if (fromCloud.length > 0) {
        writeLocalVariantCache(fromCloud);
      }
    } catch {
      // Soft fallback if Firestore cache rules aren't published yet or connection is slow
    }
  }

  const missingQuestions = essayQuestions.filter((q) => !variantsByQuestionId[q.id]);
  if (missingQuestions.length === 0) {
    return { variantsByQuestionId, failedCount: 0 };
  }

  try {
    const response = await fetch('/api/ai/convert-essays-to-game', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subject,
        questions: missingQuestions.map((q) => ({
          id: q.id,
          prompt: q.prompt,
          correctAnswer: q.correctAnswer || '',
          explanation: q.explanation || '',
          maxScore: q.maxScore,
        })),
      }),
    });

    const data = (await response.json()) as {
      variants?: Array<Omit<EssayGameVariant, 'id' | 'examId' | 'sourceHash'>>;
      error?: string;
    };

    if (!response.ok) {
      return {
        variantsByQuestionId,
        failedCount: missingQuestions.length,
        errorMessage: data.error || 'Chưa thể chuyển đổi câu tự luận bằng AI lúc này.',
      };
    }

    const newlyCreated: EssayGameVariant[] = [];
    for (const raw of data.variants || []) {
      const sourceHash = hashesByQId[raw.questionId];
      if (!sourceHash) continue;
      const docId = buildVariantDocId(examId, raw.questionId);
      const variant: EssayGameVariant = {
        id: docId,
        examId,
        questionId: raw.questionId,
        sourceHash,
        format: raw.format,
        gamePrompt: raw.gamePrompt,
        ...(raw.format === 'mcq' && raw.options
          ? { options: raw.options, correctOption: raw.correctOption ?? 0 }
          : {}),
        ...(raw.format === 'numeric'
          ? {
              numericAnswer: raw.numericAnswer || '',
              unit: raw.unit || '',
              tolerance: typeof raw.tolerance === 'number' ? raw.tolerance : 0.05,
            }
          : {}),
        ...(raw.format === 'ordering' && raw.correctOrderSteps
          ? { correctOrderSteps: raw.correctOrderSteps }
          : {}),
        explanation: raw.explanation || '',
      };
      variantsByQuestionId[raw.questionId] = variant;
      newlyCreated.push(variant);
    }

    if (newlyCreated.length > 0) {
      writeLocalVariantCache(newlyCreated);
      // Persist to Firestore cache in background (best-effort)
      void Promise.allSettled(
        newlyCreated.map((v) =>
          setDoc(doc(db, 'essayGameVariants', v.id), {
            ...v,
            createdAt: serverTimestamp(),
          })
        )
      );
    }

    const stillMissing = essayQuestions.filter((q) => !variantsByQuestionId[q.id]).length;
    return { variantsByQuestionId, failedCount: stillMissing };
  } catch (err) {
    return {
      variantsByQuestionId,
      failedCount: missingQuestions.length,
      errorMessage:
        err instanceof Error ? err.message : 'Lỗi mạng khi chuyển đổi câu tự luận bằng AI.',
    };
  }
}

/**
 * Calls server-side Gemini endpoint to grade a student's essay solution
 * inside Classic Practice mode (Formula · Substitution · Result & Unit rubric).
 */
export async function gradePracticeEssayWithAI(params: {
  question: ExamQuestion;
  subject?: string;
  studentText: string;
  studentImages?: string[];
}): Promise<PracticeEssayGradeResult> {
  const { question, subject = 'Vật lí', studentText, studentImages = [] } = params;
  const formattedImages = studentImages
    .slice(0, 2)
    .map((dataUrl) => {
      const m = String(dataUrl).match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
      if (!m) return null;
      return { mimeType: m[1], base64: m[2] };
    })
    .filter((x): x is { mimeType: string; base64: string } => x !== null);

  const response = await fetch('/api/ai/grade-practice-essay', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      subject,
      prompt: question.prompt,
      correctAnswer: question.correctAnswer || '',
      explanation: question.explanation || '',
      maxScore: question.maxScore,
      studentText,
      studentImages: formattedImages,
    }),
  });

  const data = (await response.json()) as {
    scorePercent?: number;
    score?: number;
    maxScore?: number;
    criteria?: PracticeEssayCriterion[];
    advice?: string;
    recognizedText?: string;
    error?: string;
  };

  if (!response.ok) {
    throw new Error(data.error || 'Chấm bài bằng AI chưa thành công. Em thử lại nhé.');
  }

  const scorePercent = Math.max(0, Math.min(100, Math.round(Number(data.scorePercent) || 0)));
  const maxScore = question.maxScore;
  const score = Number(((scorePercent / 100) * maxScore).toFixed(2));

  return {
    mode: 'ai_rubric',
    scorePercent,
    score,
    maxScore,
    isCorrect: scorePercent >= 80,
    criteria: Array.isArray(data.criteria) ? data.criteria : [],
    advice: data.advice || '',
    recognizedText: data.recognizedText || '',
  };
}
