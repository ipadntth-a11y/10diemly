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

/**
 * Parses numeric student input supporting:
 * - Vietnamese commas ("0,08" -> 0.08)
 * - Spaces/units attached ("0,08 N" or "3.2 m/s" -> 0.08 / 3.2)
 * - Simple fractions ("1/4", "3/2")
 * - Scientific notation ("3e-4", "3,2x10^-4", "3,2*10^-4")
 */
export function parseFlexibleNumericValue(raw?: string | null): number | null {
  if (!raw) return null;
  let cleaned = String(raw)
    .trim()
    .replace(/\u2212/g, '-') // unicode minus
    .replace(/,/g, '.');

  if (!cleaned) return null;

  // Handle simple scientific notation like 3.2*10^-4 or 3.2x10^-4
  const sciExpr = cleaned.match(
    /^([+-]?\d+(?:\.\d+)?)\s*[x×*]\s*10\^?\(?\s*([+-]?\d+)\s*\)?/i
  );
  if (sciExpr) {
    const mantissa = Number(sciExpr[1]);
    const exp = Number(sciExpr[2]);
    if (Number.isFinite(mantissa) && Number.isFinite(exp)) {
      return mantissa * Math.pow(10, exp);
    }
  }

  // Handle simple fractions like a/b
  const fracMatch = cleaned.match(/^([+-]?\d+(?:\.\d+)?)\s*\/\s*([+-]?\d+(?:\.\d+)?)$/);
  if (fracMatch) {
    const num = Number(fracMatch[1]);
    const den = Number(fracMatch[2]);
    if (Number.isFinite(num) && Number.isFinite(den) && den !== 0) {
      return num / den;
    }
  }

  // Strip trailing unit tokens if student typed "0.08 N"
  const leadingNum = cleaned.match(/^[+-]?\d+(?:\.\d+)?(?:e[+-]?\d+)?/i);
  if (leadingNum) {
    const parsed = Number(leadingNum[0]);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return null;
}

export function normalizeOptionLetter(raw?: string | null): string {
  const s = String(raw || '').trim().toUpperCase();
  if (!s) return '';
  const first = s[0];
  return first === 'A' || first === 'B' || first === 'C' || first === 'D' ? first : s;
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
    const chosen = normalizeOptionLetter(response.selectedOption);
    const expected = normalizeOptionLetter(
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
    const isCorrect = chosen === expected;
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

  // TLN (short numeric / calculation + optional handwritten Drive photo)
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

  const studentNum = parseFlexibleNumericValue(rawInput);
  const expectedNum = parseFlexibleNumericValue(expectedStr);
  const tolerance =
    typeof question.tolerance === 'number' && Number.isFinite(question.tolerance) && question.tolerance >= 0
      ? question.tolerance
      : 0.01;

  if (studentNum !== null && expectedNum !== null) {
    const isCorrect = Math.abs(studentNum - expectedNum) <= tolerance + 1e-9;
    return {
      isAnswered: true,
      isCorrect,
      isPartial: false,
      earnedPoints: isCorrect ? roundScore(maxPoints) : 0,
      maxPoints,
      needsTeacherReview: !isCorrect && hasPhoto,
    };
  }

  // Fallback exact normalized string match when non-numeric short text
  const normalizedStudent = rawInput.toLowerCase().replace(/\s+/g, ' ');
  const normalizedExpected = expectedStr.toLowerCase().replace(/\s+/g, ' ');
  const isTextMatch = Boolean(normalizedStudent && normalizedExpected && normalizedStudent === normalizedExpected);

  return {
    isAnswered: true,
    isCorrect: isTextMatch,
    isPartial: false,
    earnedPoints: isTextMatch ? roundScore(maxPoints) : 0,
    maxPoints,
    needsTeacherReview: !isTextMatch && (hasPhoto || (!rawInput && hasScratch)),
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

