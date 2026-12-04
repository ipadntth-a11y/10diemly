import type { ExamQuestion, StudentAnswer } from '../types';

export interface VisibleQuestionItem {
  q: ExamQuestion;
  idx: number;
}

/**
 * Groups essay questions into consecutive pairs of 2 so students see 2 essay
 * questions at once and can submit a single shared handwritten photo.
 * Non-essay questions remain 1 question per screen.
 */
export function getVisibleQuestionGroup(
  questions: ExamQuestion[],
  currentIdx: number
): VisibleQuestionItem[] {
  const current = questions[currentIdx];
  if (!current) return [];
  if (current.type !== 'essay') {
    return [{ q: current, idx: currentIdx }];
  }

  const essayIndices: number[] = [];
  questions.forEach((q, idx) => {
    if (q.type === 'essay') essayIndices.push(idx);
  });

  const pos = essayIndices.indexOf(currentIdx);
  if (pos === -1) return [{ q: current, idx: currentIdx }];

  const pairStart = Math.floor(pos / 2) * 2;
  return essayIndices.slice(pairStart, pairStart + 2).map((idx) => ({
    q: questions[idx],
    idx,
  }));
}

/**
 * Finds the primary questionId for an essay question's 2-question pair
 * (used as the canonical storage key for the pair's single shared photo).
 */
export function getEssayPairInfo(
  questions: ExamQuestion[],
  questionId: string
): {
  pairQuestions: ExamQuestion[];
  primaryQuestionId: string;
  isPair: boolean;
} {
  const essays = questions.filter((q) => q.type === 'essay');
  const pos = essays.findIndex((q) => q.id === questionId);
  if (pos === -1) {
    return { pairQuestions: [], primaryQuestionId: questionId, isPair: false };
  }
  const pairStart = Math.floor(pos / 2) * 2;
  const pairQuestions = essays.slice(pairStart, pairStart + 2);
  return {
    pairQuestions,
    primaryQuestionId: pairQuestions[0]?.id || questionId,
    isPair: pairQuestions.length > 1,
  };
}

/**
 * Resolves the effective essay imageDataUrl for an answer: returns its own
 * imageDataUrl first, or falls back to its pair partner's shared photo if
 * stored under the primary question of the 2-essay pair.
 */
export function resolveEssayImageForAnswer(
  ans: StudentAnswer,
  allAnswers: StudentAnswer[],
  examQuestions?: ExamQuestion[]
): {
  imageDataUrl?: string;
  isSharedFromPartner: boolean;
  partnerQuestionIndex?: number;
} {
  if (ans.imageDataUrl) {
    return { imageDataUrl: ans.imageDataUrl, isSharedFromPartner: false };
  }
  if (ans.type !== 'essay') {
    return { imageDataUrl: undefined, isSharedFromPartner: false };
  }

  const essayOrder =
    examQuestions && examQuestions.length > 0
      ? examQuestions.filter((q) => q.type === 'essay').map((q) => q.id)
      : allAnswers.filter((a) => a.type === 'essay').map((a) => a.questionId);

  const pos = essayOrder.indexOf(ans.questionId);
  if (pos === -1) {
    return { imageDataUrl: undefined, isSharedFromPartner: false };
  }

  const pairStart = Math.floor(pos / 2) * 2;
  const pairIds = essayOrder.slice(pairStart, pairStart + 2);
  const partnerId = pairIds.find((id) => id !== ans.questionId);
  if (!partnerId) {
    return { imageDataUrl: undefined, isSharedFromPartner: false };
  }

  const partnerAns = allAnswers.find((a) => a.questionId === partnerId);
  if (!partnerAns?.imageDataUrl) {
    return { imageDataUrl: undefined, isSharedFromPartner: false };
  }

  const partnerQuestion = examQuestions?.find((q) => q.id === partnerId);
  return {
    imageDataUrl: partnerAns.imageDataUrl,
    isSharedFromPartner: true,
    partnerQuestionIndex: partnerQuestion?.index,
  };
}
