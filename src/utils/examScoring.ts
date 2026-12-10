import { ALL_THEORY_CHAPTERS } from '../data/physicsTheoryCurriculum';
import type {
  BankQuestionFormat,
  CognitiveLevel,
  Exam,
  ExamQuestion,
  QuestionType,
  StudentAnswer,
  Submission,
} from '../types';
import { resolveEssayImageForAnswer } from './essayPair';
import { formatScore } from './formatters';

export type QuestionGradingStatus =
  | 'correct'
  | 'partial'
  | 'wrong'
  | 'unanswered'
  | 'pending_essay';

export interface AnswerDraftSnapshot {
  mcqSelections: Record<string, number | null | undefined>;
  tfSelections: Record<string, (boolean | null)[]>;
  shortBoxes: Record<string, [string, string, string, string]>;
  shortAnswers: Record<string, string>;
  shortAnswerImages: Record<string, string | string[]>;
  questionSeconds: Record<string, number>;
}

export interface ExamResultSummaryStats {
  totalQuestions: number;
  answeredCount: number;
  correctCount: number;
  partialCount: number;
  wrongCount: number;
  unansweredCount: number;
  pendingEssayCount: number;
  completionRate: number;
  accuracyRateOnAnswered: number;
  totalScore: number;
  maxScore: number;
  score10: number;
  durationSeconds: number;
}

export interface TopicBreakdownItem {
  topic: string;
  questionCount: number;
  answeredCount: number;
  correctCount: number;
  earned: number;
  max: number;
  pct: number;
  status: 'strong' | 'developing' | 'needs_review';
  questionIndices: number[];
}

export interface CognitiveBreakdownItem {
  level: CognitiveLevel;
  label: string;
  questionCount: number;
  correctCount: number;
  earned: number;
  max: number;
  pct: number;
}

export interface StudyRecommendationItem {
  id: string;
  priority: 'high' | 'medium' | 'maintain';
  title: string;
  description: string;
  actionType: 'retry_wrong' | 'ai_practice' | 'theory' | 'retake';
  actionLabel: string;
  relatedIndices: number[];
}

export interface SupportiveFeedbackBanner {
  headline: string;
  message: string;
  pacingTip: string;
  tone: 'celebrate' | 'encourage' | 'steady';
}

export const COGNITIVE_LEVEL_LABELS: Record<CognitiveLevel, string> = {
  nhan_biet: 'Nhận biết',
  thong_hieu: 'Thông hiểu',
  van_dung: 'Vận dụng',
  van_dung_cao: 'Vận dụng cao',
  chua_xac_dinh: 'Tổng hợp',
};

const KNOWN_UNIT_SUFFIX_REGEX =
  /(kj|kv|ma|mv|kw|mw|hz|khz|mhz|ghz|wb|pa|kpa|atm|mol|kmol|cm|mm|dm|km|kg|mg|lít|lit|ohm|rad|°c|°k|v|j|l|n|t|k|m|g|s|a|ω|w)$/i;

/**
 * Normalizes a numeric short-answer string (handles Vietnamese decimal commas,
 * unicode minus signs, and trailing measurement units ONLY on numeric tokens).
 * Preserves non-numeric text safely without stripping trailing letters.
 */
export function normalizeNumericAnswer(val: string): string {
  const base = (val ?? '')
    .trim()
    .toLowerCase()
    .replace(/[\u2212\u2012\u2013\u2014\u2015\uFE63\uFF0D]/g, '-')
    .replace(/[,，،]/g, '.')
    .replace(/\uFF0E/g, '.')
    .replace(/\s+/g, '');

  if (!base) return '';

  // Only strip trailing physics/math unit if string starts with a valid numeric expression
  const numericWithUnitMatch = base.match(/^(-?(?:\d+(?:\.\d*)?|\.\d+))([a-z°ωµμ/²³^0-9.-]*)$/i);
  if (numericWithUnitMatch) {
    let numPart = numericWithUnitMatch[1];
    const suffix = numericWithUnitMatch[2] || '';
    const suffixStripped =
      suffix === '' ||
      KNOWN_UNIT_SUFFIX_REGEX.test(suffix) ||
      /^[a-z°ωµμ][a-z°ωµμ/.·²³^0-9-]*$/i.test(suffix);
    if (suffixStripped) {
      numPart = numPart.replace(/^\./, '0.').replace(/^-\./, '-0.');
      const parsed = Number(numPart);
      if (Number.isFinite(parsed)) {
        return Object.is(parsed, -0) ? '0' : String(parsed);
      }
      return numPart;
    }
  }

  return base;
}

/**
 * Normalizes a text fill-in-the-blank answer while preserving Vietnamese diacritics.
 */
export function normalizeFillBlankText(val: string): string {
  return (val ?? '')
    .normalize('NFC')
    .trim()
    .toLowerCase()
    .replace(/[\u2018\u2019`]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/^[\s.,;:!?()[\]{}"']+|[\s.,;:!?()[\]{}"']+$/g, '')
    .replace(/\s+/g, ' ');
}

function splitAcceptedVariants(rawKey: string): string[] {
  const trimmed = (rawKey ?? '').trim();
  if (!trimmed) return [];
  if (trimmed.includes('|') || trimmed.includes(';;')) {
    return trimmed
      .split(/\||;;/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [trimmed];
}

function normalizeMathExpressionForCompare(val: string): string {
  return (val ?? '')
    .normalize('NFC')
    .replace(/\$/g, '')
    .replace(/[\u2212\u2012\u2013\u2014\u2015\uFE63\uFF0D]/g, '-')
    .replace(/[,，،]/g, '.')
    .replace(/\\dfrac|\\tfrac/g, '\\frac')
    .replace(/\\frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, '$1/$2')
    .replace(/\\sqrt\s*\{([^{}]+)\}/g, '√($1)')
    .replace(/√([0-9A-Za-z]+)/g, '√($1)')
    .replace(/\^\{([^{}]+)\}/g, '^$1')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/\\pi\b/g, 'π')
    .replace(/\\omega\b/g, 'ω')
    .replace(/\\varphi\b|\\phi\b/g, 'φ')
    .replace(/\\Delta\b/g, 'Δ')
    .replace(/\\delta\b/g, 'δ')
    .replace(/\\Omega\b/g, 'Ω')
    .replace(/\\times|\\cdot/g, '*')
    .replace(/\\approx/g, '≈')
    .replace(/\\pm/g, '±')
    .replace(/\s+/g, '')
    .toLowerCase();
}

export function isShortOrFillBlankCorrect(
  studentRaw: string,
  correctRaw: string,
  questionFormat?: BankQuestionFormat
): boolean {
  const studentTrim = (studentRaw ?? '').trim();
  const keyTrim = (correctRaw ?? '').trim();
  if (!studentTrim || !keyTrim) return false;

  const acceptedKeys = splitAcceptedVariants(keyTrim);
  const normStudentNum = normalizeNumericAnswer(studentTrim);
  const studentIsNumeric = /^-?\d+(?:\.\d+)?$/.test(normStudentNum);
  const normStudentMath = normalizeMathExpressionForCompare(studentTrim);

  for (const variant of acceptedKeys) {
    const normKeyNum = normalizeNumericAnswer(variant);
    const keyIsNumeric = /^-?\d+(?:\.\d+)?$/.test(normKeyNum);

    if (studentIsNumeric && keyIsNumeric) {
      const a = Number(normStudentNum);
      const b = Number(normKeyNum);
      if (Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= 1e-6) {
        return true;
      }
    }

    if (questionFormat === 'fill_blank' || !keyIsNumeric) {
      if (normalizeFillBlankText(studentTrim) === normalizeFillBlankText(variant)) {
        return true;
      }
      if (normStudentMath && normStudentMath === normalizeMathExpressionForCompare(variant)) {
        return true;
      }
    } else if (normStudentNum.length > 0 && normStudentNum === normKeyNum) {
      return true;
    }
  }

  return false;
}

/**
 * Computes exact True/False score ratio using the 2025 Vietnamese national exam rule:
 * 1 right -> 10%, 2 right -> 25%, 3 right -> 50%, 4 right -> 100%.
 * Falls back gracefully if a question has fewer/more than 4 statements.
 */
export function computeTrueFalseRatio(
  rightCount: number,
  totalStatements: number
): number {
  if (totalStatements <= 0) return 0;
  if (totalStatements === 4) {
    if (rightCount === 4) return 1;
    if (rightCount === 3) return 0.5;
    if (rightCount === 2) return 0.25;
    if (rightCount === 1) return 0.1;
    return 0;
  }
  if (rightCount >= totalStatements) return 1;
  if (rightCount <= 0) return 0;
  return Number((rightCount / totalStatements).toFixed(2));
}

export function gradeQuestionFromDraft(
  q: ExamQuestion,
  draft: AnswerDraftSnapshot
): StudentAnswer {
  const timeSpent = Math.max(0, Math.round(draft.questionSeconds[q.id] || 0));
  const maxScore = Math.max(0, Number(q.maxScore || 0));

  if (q.type === 'mcq') {
    const rawPicked = draft.mcqSelections[q.id];
    const picked =
      typeof rawPicked === 'number' && Number.isInteger(rawPicked) && rawPicked >= 0
        ? rawPicked
        : null;
    const hasKey =
      typeof q.correctOption === 'number' && Number.isInteger(q.correctOption);
    const isRight = picked !== null && hasKey && picked === q.correctOption;
    return {
      questionId: q.id,
      type: 'mcq',
      selectedOption: picked,
      timeSpentSeconds: timeSpent,
      score: isRight ? maxScore : 0,
      maxScore,
      isCorrect: isRight,
    };
  }

  if (q.type === 'true_false') {
    const statements = q.statements || [];
    const rawPicks = draft.tfSelections[q.id] || [];
    const normalizedPicks: (boolean | null)[] = Array.from(
      { length: Math.max(4, statements.length) },
      (_, idx) => {
        const val = rawPicks[idx];
        return val === true || val === false ? val : null;
      }
    ).slice(0, Math.max(statements.length, 4));

    let rightCount = 0;
    statements.forEach((st, idx) => {
      if (normalizedPicks[idx] === st.isTrue) {
        rightCount++;
      }
    });

    const ratio = computeTrueFalseRatio(rightCount, statements.length);
    const score = Number((maxScore * ratio).toFixed(2));
    return {
      questionId: q.id,
      type: 'true_false',
      statementAnswers: normalizedPicks,
      timeSpentSeconds: timeSpent,
      score,
      maxScore,
      isCorrect: statements.length > 0 && rightCount === statements.length,
    };
  }

  if (q.type === 'essay') {
    const textAns = draft.shortAnswers[q.id] || '';
    const imgData = draft.shortAnswerImages[q.id];
    const imageUrls = Array.isArray(imgData) ? imgData : imgData ? [imgData] : [];
    const imgUrl = imageUrls[0] || (typeof imgData === 'string' ? imgData : undefined);
    return {
      questionId: q.id,
      type: 'essay',
      textAnswer: textAns,
      ...(imageUrls.length > 0 ? { imageUrls } : {}),
      ...(imgUrl ? { imageDataUrl: imgUrl } : {}),
      timeSpentSeconds: timeSpent,
      score: 0,
      maxScore,
      isCorrect: false,
    };
  }

  // short_answer OR fill_blank
  const boxArr = draft.shortBoxes[q.id];
  const explicitText = draft.shortAnswers[q.id];
  const textAns = (
    explicitText !== undefined ? explicitText : boxArr ? boxArr.join('') : ''
  ).trim();
  const isRight = isShortOrFillBlankCorrect(
    textAns,
    q.correctAnswer || '',
    q.questionFormat
  );
  return {
    questionId: q.id,
    type: 'short_answer',
    textAnswer: textAns,
    timeSpentSeconds: timeSpent,
    score: isRight ? maxScore : 0,
    maxScore,
    isCorrect: isRight,
  };
}

export function gradeExamFromDraft(
  questions: ExamQuestion[],
  draft: AnswerDraftSnapshot
): StudentAnswer[] {
  return questions.map((q) => gradeQuestionFromDraft(q, draft));
}

export function isStudentAnswerProvided(
  q: ExamQuestion,
  ans: StudentAnswer | undefined,
  allAnswers: StudentAnswer[],
  examQuestions?: ExamQuestion[]
): boolean {
  if (!ans) return false;
  if (q.type === 'mcq') {
    return ans.selectedOption !== null && ans.selectedOption !== undefined;
  }
  if (q.type === 'true_false') {
    return (
      Array.isArray(ans.statementAnswers) &&
      ans.statementAnswers.some((v) => v === true || v === false)
    );
  }
  if (q.type === 'essay') {
    if ((ans.textAnswer || '').trim().length > 0) return true;
    const recLower = (ans.recognizedText || '').trim().toLowerCase();
    const explicitlyBlank =
      recLower.includes('không thấy bài làm') ||
      recLower.includes('bỏ trống bài làm');
    if (explicitlyBlank) return false;
    if (ans.imageDataUrl) return true;
    const shared = resolveEssayImageForAnswer(ans, allAnswers, examQuestions);
    return Boolean(shared.imageDataUrl);
  }
  return Boolean((ans.textAnswer || '').trim());
}

export function getQuestionGradingStatus(
  q: ExamQuestion,
  ans: StudentAnswer | undefined,
  allAnswers: StudentAnswer[],
  examQuestions?: ExamQuestion[]
): QuestionGradingStatus {
  const answered = isStudentAnswerProvided(q, ans, allAnswers, examQuestions);
  if (!answered) return 'unanswered';
  if (!ans) return 'unanswered';

  if (q.type === 'essay' && !ans.aiFeedback && ans.score === 0) {
    // Check if teacher/AI hasn't graded yet vs explicitly graded 0
    return 'pending_essay';
  }

  const maxS = Math.max(0, Number(q.maxScore || 0));
  const score = Math.max(0, Number(ans.score || 0));
  if (maxS > 0 && score >= maxS - 0.001) return 'correct';
  if (score > 0.001) return 'partial';
  return 'wrong';
}

export function summarizeExamResultStats(
  exam: Exam,
  answers: StudentAnswer[],
  durationSeconds: number
): ExamResultSummaryStats {
  const totalQuestions = exam.questions.length;
  let answeredCount = 0;
  let correctCount = 0;
  let partialCount = 0;
  let wrongCount = 0;
  let unansweredCount = 0;
  let pendingEssayCount = 0;

  exam.questions.forEach((q, idx) => {
    const ans =
      answers[idx]?.questionId === q.id
        ? answers[idx]
        : answers.find((a) => a.questionId === q.id);
    const status = getQuestionGradingStatus(q, ans, answers, exam.questions);
    if (status !== 'unanswered') {
      answeredCount++;
    }
    if (status === 'unanswered') {
      unansweredCount++;
    } else if (status === 'pending_essay') {
      pendingEssayCount++;
    } else if (status === 'correct') {
      correctCount++;
    } else if (status === 'partial') {
      partialCount++;
    } else {
      wrongCount++;
    }
  });

  const maxScore = Number(
    exam.questions.reduce((sum, q) => sum + Number(q.maxScore || 0), 0).toFixed(2)
  );
  const totalScore = Number(
    answers.reduce((sum, a) => sum + Number(a.score || 0), 0).toFixed(2)
  );
  const score10 =
    maxScore > 0 ? Number(((totalScore / maxScore) * 10).toFixed(2)) : 0;
  const completionRate =
    totalQuestions > 0 ? Math.round((answeredCount / totalQuestions) * 100) : 0;
  const gradedAnswered = Math.max(0, answeredCount - pendingEssayCount);
  const accuracyRateOnAnswered =
    gradedAnswered > 0 ? Math.round((correctCount / gradedAnswered) * 100) : 0;

  return {
    totalQuestions,
    answeredCount,
    correctCount,
    partialCount,
    wrongCount,
    unansweredCount,
    pendingEssayCount,
    completionRate,
    accuracyRateOnAnswered,
    totalScore,
    maxScore: maxScore > 0 ? maxScore : 10,
    score10,
    durationSeconds: Math.max(0, Math.round(durationSeconds)),
  };
}

export function diagnoseQuestionMistake(
  q: ExamQuestion,
  ans: StudentAnswer | undefined,
  allAnswers: StudentAnswer[],
  examQuestions?: ExamQuestion[]
): {
  tag: string;
  detail: string;
  tone: 'unanswered' | 'partial' | 'wrong' | 'pending';
} | null {
  const status = getQuestionGradingStatus(q, ans, allAnswers, examQuestions);
  if (status === 'correct') return null;
  if (status === 'pending_essay') {
    return {
      tag: 'Đang chờ chấm chi tiết',
      detail: 'Bài tự luận đã được ghi nhận và đang chờ chấm tiêu chí.',
      tone: 'pending',
    };
  }
  if (status === 'unanswered') {
    return {
      tag: 'Chưa trả lời',
      detail:
        'Bạn đã bỏ qua câu hỏi này. Hãy đọc lại dữ kiện và thử giải từng bước ở mục Luyện lại câu sai.',
      tone: 'unanswered',
    };
  }

  const timeSpent = ans?.timeSpentSeconds || 0;
  const rushedSuffix =
    timeSpent > 0 && timeSpent < 5
      ? ` (chỉ dừng ${timeSpent}s — dễ đọc sót dữ kiện hoặc bẫy từ ngữ)`
      : '';

  if (q.type === 'true_false') {
    const sts = q.statements || [];
    const picks = ans?.statementAnswers || [];
    const rightCount = sts.filter((st, idx) => picks[idx] === st.isTrue).length;
    const omittedCount = sts.filter((_, idx) => picks[idx] === null || picks[idx] === undefined).length;
    return {
      tag: rightCount > 0 ? `Đúng ${rightCount}/${sts.length} ý` : 'Nhầm nhận định Đúng/Sai',
      detail:
        omittedCount > 0
          ? `Còn ${omittedCount} ý chưa chọn và một số ý bị nhầm mệnh đề${rushedSuffix}.`
          : `Đạt ${rightCount}/${sts.length} ý đúng — cần đối chiếu lại giả thiết của các mệnh đề bị sai${rushedSuffix}.`,
      tone: status === 'partial' ? 'partial' : 'wrong',
    };
  }

  if (q.type === 'short_answer') {
    if (q.questionFormat === 'fill_blank') {
      return {
        tag: 'Chưa khớp nội dung điền khuyết',
        detail: `Cụm từ/giá trị bạn điền ("${ans?.textAnswer || ''}") chưa khớp với đáp án chuẩn${rushedSuffix}.`,
        tone: 'wrong',
      };
    }
    const studentVal = normalizeNumericAnswer(ans?.textAnswer || '');
    const keyVal = normalizeNumericAnswer(q.correctAnswer || '');
    const sNum = Number(studentVal);
    const kNum = Number(keyVal);
    let hint = 'Sai kết quả tính toán hoặc bước đổi đơn vị chuẩn.';
    if (Number.isFinite(sNum) && Number.isFinite(kNum) && kNum !== 0) {
      if (Math.abs(sNum + kNum) <= 1e-6) {
        hint = 'Đúng độ lớn nhưng bị ngược dấu (+/-) — hãy kiểm tra lại chiều/quy ước dấu.';
      } else if (
        Math.abs(sNum / kNum - 10) < 0.01 ||
        Math.abs(kNum / sNum - 10) < 0.01 ||
        Math.abs(sNum / kNum - 100) < 0.01 ||
        Math.abs(sNum / kNum - 1000) < 0.01
      ) {
        hint = 'Sai bậc thập phân hoặc chưa quy đổi đúng đơn vị (mm, cm, kJ, mA...).';
      } else if (Math.abs(sNum - kNum) <= Math.max(0.15, Math.abs(kNum) * 0.05)) {
        hint = 'Gần sát đáp án — hãy kiểm tra lại quy tắc làm tròn số.';
      }
    }
    return {
      tag: 'Sai đáp số trả lời ngắn',
      detail: `${hint}${rushedSuffix}`,
      tone: 'wrong',
    };
  }

  if (q.type === 'essay') {
    const missedCriteria = (ans?.aiBreakdown || [])
      .filter((b) => !b.met)
      .map((b) => b.criterion);
    return {
      tag:
        status === 'partial'
          ? 'Đạt một phần tự luận'
          : 'Cần củng cố lập luận / trình bày tự luận',
      detail:
        missedCriteria.length > 0
          ? `Các tiêu chí chưa đạt đủ điểm: ${missedCriteria.join(', ')}.`
          : 'Cần kiểm tra lại hướng lập luận, cách trình bày bước giải và chất lượng diễn đạt.',
      tone: status === 'partial' ? 'partial' : 'wrong',
    };
  }

  return {
    tag: 'Chọn nhầm phương án nhiễu',
    detail: `Phương án đã chọn chưa khớp đáp án chuẩn${rushedSuffix}.`,
    tone: 'wrong',
  };
}

function resolveQuestionTopic(q: ExamQuestion, fallbackTopic: string): string {
  const raw = (q.topic || '').trim();
  if (raw) return raw;
  return fallbackTopic;
}

export function analyzeTopicAndCognitiveBreakdown(
  exam: Exam,
  answers: StudentAnswer[]
): {
  topicBreakdown: TopicBreakdownItem[];
  cognitiveBreakdown: CognitiveBreakdownItem[];
} {
  const fallbackTopic = exam.subject
    ? `Kiến thức trọng tâm (${exam.subject})`
    : 'Chủ đề tổng hợp';

  const topicMap = new Map<
    string,
    {
      topic: string;
      questionCount: number;
      answeredCount: number;
      correctCount: number;
      earned: number;
      max: number;
      questionIndices: number[];
    }
  >();

  const cogOrder: CognitiveLevel[] = [
    'nhan_biet',
    'thong_hieu',
    'van_dung',
    'van_dung_cao',
    'chua_xac_dinh',
  ];
  const cogMap = new Map<
    CognitiveLevel,
    {
      level: CognitiveLevel;
      questionCount: number;
      correctCount: number;
      earned: number;
      max: number;
    }
  >();

  exam.questions.forEach((q, idx) => {
    const ans =
      answers[idx]?.questionId === q.id
        ? answers[idx]
        : answers.find((a) => a.questionId === q.id);
    const status = getQuestionGradingStatus(q, ans, answers, exam.questions);
    const earned = Number(ans?.score || 0);
    const max = Number(q.maxScore || 0);

    const topicName = resolveQuestionTopic(q, fallbackTopic);
    const tPrev = topicMap.get(topicName) || {
      topic: topicName,
      questionCount: 0,
      answeredCount: 0,
      correctCount: 0,
      earned: 0,
      max: 0,
      questionIndices: [],
    };
    tPrev.questionCount += 1;
    if (status !== 'unanswered') tPrev.answeredCount += 1;
    if (status === 'correct') tPrev.correctCount += 1;
    tPrev.earned += earned;
    tPrev.max += max;
    tPrev.questionIndices.push(q.index);
    topicMap.set(topicName, tPrev);

    const level: CognitiveLevel = q.cognitiveLevel || 'chua_xac_dinh';
    const cPrev = cogMap.get(level) || {
      level,
      questionCount: 0,
      correctCount: 0,
      earned: 0,
      max: 0,
    };
    cPrev.questionCount += 1;
    if (status === 'correct') cPrev.correctCount += 1;
    cPrev.earned += earned;
    cPrev.max += max;
    cogMap.set(level, cPrev);
  });

  const topicBreakdown: TopicBreakdownItem[] = Array.from(topicMap.values())
    .map((item) => {
      const pct = item.max > 0 ? Math.round((item.earned / item.max) * 100) : 0;
      const status: TopicBreakdownItem['status'] =
        pct >= 80 ? 'strong' : pct >= 50 ? 'developing' : 'needs_review';
      return {
        ...item,
        earned: Number(item.earned.toFixed(2)),
        max: Number(item.max.toFixed(2)),
        pct,
        status,
      };
    })
    .sort((a, b) => a.pct - b.pct);

  const cognitiveBreakdown: CognitiveBreakdownItem[] = cogOrder
    .map((lvl) => cogMap.get(lvl))
    .filter((item): item is NonNullable<typeof item> => Boolean(item && item.questionCount > 0))
    .map((item) => ({
      level: item.level,
      label: COGNITIVE_LEVEL_LABELS[item.level],
      questionCount: item.questionCount,
      correctCount: item.correctCount,
      earned: Number(item.earned.toFixed(2)),
      max: Number(item.max.toFixed(2)),
      pct: item.max > 0 ? Math.round((item.earned / item.max) * 100) : 0,
    }));

  return { topicBreakdown, cognitiveBreakdown };
}

export function buildStudyRecommendations(params: {
  exam: Exam;
  stats: ExamResultSummaryStats;
  topicBreakdown: TopicBreakdownItem[];
  cognitiveBreakdown: CognitiveBreakdownItem[];
  wrongQuestionIndices: number[];
}): StudyRecommendationItem[] {
  const { exam, stats, topicBreakdown, cognitiveBreakdown, wrongQuestionIndices } = params;
  const items: StudyRecommendationItem[] = [];

  if (wrongQuestionIndices.length > 0) {
    items.push({
      id: 'rec_retry_wrong',
      priority: 'high',
      title: `Luyện lại ngay ${wrongQuestionIndices.length} câu chưa đạt điểm tối đa`,
      description: `Bắt đầu từ các câu (${wrongQuestionIndices
        .slice(0, 8)
        .map((i) => `Câu ${i}`)
        .join(', ')}${wrongQuestionIndices.length > 8 ? '...' : ''}) để tự tay giải lại sau khi xem lỗi sai.`,
      actionType: 'retry_wrong',
      actionLabel: 'Luyện lại câu sai',
      relatedIndices: wrongQuestionIndices,
    });
  }

  const weakTopics = topicBreakdown.filter((t) => t.pct < 75);
  weakTopics.slice(0, 3).forEach((t, idx) => {
    const isPhysics = /vật l[íi]|physics/i.test(exam.subject || '');
    const matchedTheory = isPhysics
      ? ALL_THEORY_CHAPTERS.find(
          (ch) =>
            ch.title.toLowerCase().includes(t.topic.toLowerCase()) ||
            ch.topics.some((tp) =>
              t.topic.toLowerCase().includes(tp.title.toLowerCase())
            )
        )
      : undefined;

    items.push({
      id: `rec_topic_${idx}`,
      priority: t.pct < 50 ? 'high' : 'medium',
      title: `Củng cố chuyên đề: ${t.topic} (${t.pct}%)`,
      description: matchedTheory
        ? `Hiện đạt ${formatScore(t.earned)}/${formatScore(t.max)}đ. Nên ôn lại hệ thống công thức & ví dụ trong "${matchedTheory.title}", rồi làm thêm câu hỏi luyện tập.`
        : `Hiện đạt ${formatScore(t.earned)}/${formatScore(t.max)}đ ở các câu ${t.questionIndices
            .map((i) => `#${i}`)
            .join(', ')}. Hãy xem lại lời giải chuẩn và ghi chú công thức hay nhầm.`,
      actionType: matchedTheory ? 'theory' : 'ai_practice',
      actionLabel: matchedTheory ? 'Mở Ôn lí thuyết' : 'Luyện dạng tương tự AI',
      relatedIndices: t.questionIndices,
    });
  });

  const weakCog = cognitiveBreakdown.find((c) => c.pct < 65);
  if (weakCog) {
    const cogAdvice =
      weakCog.level === 'nhan_biet'
        ? 'Ôn kỹ định nghĩa, đơn vị đo chuẩn SI và phát biểu định luật để không mất điểm câu lý thuyết.'
        : weakCog.level === 'thong_hieu'
          ? 'Tập tóm tắt mối liên hệ giữa các đại lượng trước khi chọn đáp án hoặc mệnh đề Đúng/Sai.'
          : 'Rèn kỹ năng lập luận từng bước, biến đổi công thức và kiểm tra đơn vị ở cuối phép tính.';
    items.push({
      id: `rec_cog_${weakCog.level}`,
      priority: 'medium',
      title: `Nâng mức độ "${weakCog.label}" (${weakCog.pct}%)`,
      description: cogAdvice,
      actionType: 'ai_practice',
      actionLabel: 'Làm bộ câu ôn tập AI',
      relatedIndices: wrongQuestionIndices,
    });
  }

  if (stats.unansweredCount > 0) {
    items.push({
      id: 'rec_pacing',
      priority: 'medium',
      title: `Hoàn thiện chiến lược quản lý thời gian (${stats.unansweredCount} câu chưa làm)`,
      description:
        'Ở lần thi tiếp theo, hãy ưu tiên giải quyết nhanh các câu chắc chắn trước rồi dành thời gian cuối cho câu vận dụng và kiểm tra lại các câu còn trống.',
      actionType: 'retake',
      actionLabel: 'Thi lại đề này',
      relatedIndices: [],
    });
  }

  if (items.length === 0) {
    items.push({
      id: 'rec_maintain',
      priority: 'maintain',
      title: 'Duy trì phong độ và mở rộng bài toán nâng cao',
      description:
        'Bạn đã hoàn thành trọn vẹn bài thi hôm nay! Bạn có thể ôn nhanh lại các dạng công thức hoặc thử sức lại để giữ nhịp phản xạ.',
      actionType: 'retake',
      actionLabel: 'Thi lại để giữ nhịp',
      relatedIndices: [],
    });
  }

  return items;
}

export function buildSupportiveFeedbackBanner(params: {
  studentName?: string;
  stats: ExamResultSummaryStats;
  previousBest10?: number | null;
}): SupportiveFeedbackBanner {
  const name = (params.studentName || '').trim() || 'bạn';
  const { stats, previousBest10 } = params;
  const improvedSelf =
    typeof previousBest10 === 'number' &&
    previousBest10 > 0 &&
    stats.score10 > previousBest10;

  if (stats.score10 >= 8.5 && stats.completionRate >= 90) {
    return {
      tone: 'celebrate',
      headline: `Rất tuyệt vời, ${name}! Bạn đã nỗ lực hết mình trong bài làm này.`,
      message: improvedSelf
        ? `Bạn vừa vượt qua mốc tốt nhất trước đây của chính mình (${previousBest10.toFixed(2)} → ${stats.score10.toFixed(2)}/10). Hãy tự hào về sự kiên trì của bản thân nhé!`
        : `Bạn hoàn thành ${stats.completionRate}% đề với kết quả ${stats.score10.toFixed(2)}/10. Sự bình tĩnh và chắc chắn đang phát huy tác dụng rất tốt.`,
      pacingTip:
        stats.wrongCount + stats.partialCount > 0
          ? 'Dành thêm 2 phút xem lại vài chi tiết nhỏ bị trừ điểm để lần sau còn gọn gàng hơn nữa.'
          : 'Bạn giữ nhịp làm bài rất đều và cẩn thận.',
    };
  }

  if (stats.score10 >= 6.0) {
    return {
      tone: 'steady',
      headline: `Cố gắng rất đáng khen, ${name}! Mỗi bài làm là một bước tiến mới.`,
      message: `Bạn đã trả lời đúng ${stats.correctCount}/${stats.totalQuestions} câu và hoàn thành ${stats.completionRate}% bài thi. Những câu chưa trọn vẹn chính là gợi ý rõ nhất để bạn ghi thêm điểm ở lần sau.`,
      pacingTip:
        stats.unansweredCount > 0
          ? `Có ${stats.unansweredCount} câu chưa kịp điền — thử bấm "Luyện lại câu sai" để làm quen nhịp độ nhé.`
          : 'Bạn đã cố gắng hoàn thành toàn bộ đề — hãy thử làm lại các câu vừa sai ngay bên dưới.',
    };
  }

  return {
    tone: 'encourage',
    headline: `Cảm ơn ${name} đã hoàn thành bài kiểm tra hôm nay!`,
    message:
      'Điểm số hiện tại chỉ phản ánh những phần bạn chưa kịp ôn kỹ hôm nay — hoàn toàn không giới hạn khả năng của bạn. Hãy xem từng câu sai như một bước đệm nhẹ nhàng để hiểu sâu hơn.',
    pacingTip:
      'Không cần vội vàng: hãy bấm "Luyện lại câu sai" hoặc xem mục Đề xuất ôn tập để nắm chắc từng phần rồi thử thi lại khi sẵn sàng nhé.',
  };
}

export interface CohortWeakTopicItem {
  topic: string;
  attemptSamples: number;
  accuracyPct: number;
  avgEarnedPct: number;
  wrongOrPartialCount: number;
  questionIndices: number[];
}

export interface CohortCognitiveStat {
  level: CognitiveLevel;
  label: string;
  attemptSamples: number;
  accuracyPct: number;
}

export interface CohortWeakQuestionItem {
  questionId: string;
  index: number;
  prompt: string;
  type: QuestionType;
  topic: string;
  cognitiveLevel: CognitiveLevel;
  accuracyPct: number;
  wrongOrPartialCount: number;
  totalCount: number;
}

export interface CohortWeakKnowledgeSummary {
  totalSamples: number;
  weakTopics: CohortWeakTopicItem[];
  cognitiveBreakdown: CohortCognitiveStat[];
  weakestQuestions: CohortWeakQuestionItem[];
}

export function analyzeCohortWeakKnowledge(
  exam: Exam,
  submissions: Submission[]
): CohortWeakKnowledgeSummary {
  return analyzeMultiExamWeakKnowledge([exam], submissions);
}

export function analyzeMultiExamWeakKnowledge(
  exams: Exam[],
  submissions: Submission[]
): CohortWeakKnowledgeSummary {
  if (exams.length === 0 || submissions.length === 0) {
    return {
      totalSamples: 0,
      weakTopics: [],
      cognitiveBreakdown: [],
      weakestQuestions: [],
    };
  }

  const examMap = new Map<string, Exam>(exams.map((ex) => [ex.id, ex]));

  const topicBuckets = new Map<
    string,
    {
      topic: string;
      attemptSamples: number;
      correctSamples: number;
      wrongOrPartialCount: number;
      earned: number;
      max: number;
      questionIndices: Set<number>;
    }
  >();

  const cogBuckets = new Map<
    CognitiveLevel,
    {
      level: CognitiveLevel;
      attemptSamples: number;
      correctSamples: number;
      earned: number;
      max: number;
    }
  >();

  const qBuckets = new Map<
    string,
    {
      questionId: string;
      index: number;
      prompt: string;
      type: QuestionType;
      topic: string;
      cognitiveLevel: CognitiveLevel;
      wrongOrPartialCount: number;
      correctCount: number;
      earned: number;
      max: number;
      totalCount: number;
    }
  >();

  let totalSamples = 0;

  for (const sub of submissions) {
    const ex = examMap.get(sub.examId);
    if (!ex) continue;
    const qById = new Map(ex.questions.map((q) => [q.id, q]));
    const fallbackTopic = ex.subject || 'Kiến thức chung';

    for (const ans of sub.answers || []) {
      const q = qById.get(ans.questionId);
      if (!q) continue;

      totalSamples += 1;
      const maxVal = Number(ans.maxScore || q.maxScore || 0);
      const earnedVal = Number(ans.score || 0);
      const isRight = Boolean(ans.isCorrect) || (maxVal > 0 && earnedVal >= maxVal - 0.001);

      const topicName = resolveQuestionTopic(q, fallbackTopic);
      const tb = topicBuckets.get(topicName) || {
        topic: topicName,
        attemptSamples: 0,
        correctSamples: 0,
        wrongOrPartialCount: 0,
        earned: 0,
        max: 0,
        questionIndices: new Set<number>(),
      };
      tb.attemptSamples += 1;
      if (isRight) tb.correctSamples += 1;
      else tb.wrongOrPartialCount += 1;
      tb.earned += earnedVal;
      tb.max += maxVal;
      tb.questionIndices.add(q.index);
      topicBuckets.set(topicName, tb);

      const level: CognitiveLevel = q.cognitiveLevel || 'chua_xac_dinh';
      const cb = cogBuckets.get(level) || {
        level,
        attemptSamples: 0,
        correctSamples: 0,
        earned: 0,
        max: 0,
      };
      cb.attemptSamples += 1;
      if (isRight) cb.correctSamples += 1;
      cb.earned += earnedVal;
      cb.max += maxVal;
      cogBuckets.set(level, cb);

      const qKey = `${ex.id}::${q.id}`;
      const qb = qBuckets.get(qKey) || {
        questionId: q.id,
        index: q.index,
        prompt: q.prompt,
        type: q.type,
        topic: topicName,
        cognitiveLevel: level,
        wrongOrPartialCount: 0,
        correctCount: 0,
        earned: 0,
        max: 0,
        totalCount: 0,
      };
      qb.totalCount += 1;
      if (isRight) qb.correctCount += 1;
      else qb.wrongOrPartialCount += 1;
      qb.earned += earnedVal;
      qb.max += maxVal;
      qBuckets.set(qKey, qb);
    }
  }

  const weakTopics: CohortWeakTopicItem[] = Array.from(topicBuckets.values())
    .map((item) => {
      const avgEarnedPct = item.max > 0 ? Math.round((item.earned / item.max) * 100) : 0;
      const accuracyPct =
        item.attemptSamples > 0
          ? Math.round((item.correctSamples / item.attemptSamples) * 100)
          : 0;
      return {
        topic: item.topic,
        attemptSamples: item.attemptSamples,
        accuracyPct,
        avgEarnedPct,
        wrongOrPartialCount: item.wrongOrPartialCount,
        questionIndices: Array.from(item.questionIndices).sort((a, b) => a - b),
      };
    })
    .sort((a, b) => a.avgEarnedPct - b.avgEarnedPct || a.accuracyPct - b.accuracyPct);

  const cogOrder: CognitiveLevel[] = [
    'nhan_biet',
    'thong_hieu',
    'van_dung',
    'van_dung_cao',
    'chua_xac_dinh',
  ];
  const cognitiveBreakdown: CohortCognitiveStat[] = cogOrder
    .map((lvl) => cogBuckets.get(lvl))
    .filter((item): item is NonNullable<typeof item> => Boolean(item && item.attemptSamples > 0))
    .map((item) => ({
      level: item.level,
      label: COGNITIVE_LEVEL_LABELS[item.level],
      attemptSamples: item.attemptSamples,
      accuracyPct: item.max > 0 ? Math.round((item.earned / item.max) * 100) : 0,
    }));

  const weakestQuestions: CohortWeakQuestionItem[] = Array.from(qBuckets.values())
    .filter((item) => item.totalCount > 0)
    .map((item) => ({
      questionId: item.questionId,
      index: item.index,
      prompt: item.prompt,
      type: item.type,
      topic: item.topic,
      cognitiveLevel: item.cognitiveLevel,
      accuracyPct: item.max > 0 ? Math.round((item.earned / item.max) * 100) : 0,
      wrongOrPartialCount: item.wrongOrPartialCount,
      totalCount: item.totalCount,
    }))
    .sort((a, b) => a.accuracyPct - b.accuracyPct || b.wrongOrPartialCount - a.wrongOrPartialCount)
    .slice(0, 8);

  return {
    totalSamples,
    weakTopics,
    cognitiveBreakdown,
    weakestQuestions,
  };
}
