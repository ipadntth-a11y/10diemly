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
  imageUrls?: string[];
  isSharedFromPartner: boolean;
  partnerQuestionIndex?: number;
} {
  const primaryImg = (ans.imageUrls && ans.imageUrls.length > 0) ? ans.imageUrls[0] : ans.imageDataUrl;
  if (primaryImg || (ans.imageUrls && ans.imageUrls.length > 0)) {
    return {
      imageDataUrl: primaryImg,
      imageUrls: ans.imageUrls || (primaryImg ? [primaryImg] : []),
      isSharedFromPartner: false,
    };
  }
  if (ans.type !== 'essay') {
    return { imageDataUrl: undefined, imageUrls: [], isSharedFromPartner: false };
  }

  const essayOrder =
    examQuestions && examQuestions.length > 0
      ? examQuestions.filter((q) => q.type === 'essay').map((q) => q.id)
      : allAnswers.filter((a) => a.type === 'essay').map((a) => a.questionId);

  const pos = essayOrder.indexOf(ans.questionId);
  if (pos === -1) {
    return { imageDataUrl: undefined, imageUrls: [], isSharedFromPartner: false };
  }

  const pairStart = Math.floor(pos / 2) * 2;
  const pairIds = essayOrder.slice(pairStart, pairStart + 2);
  const partnerId = pairIds.find((id) => id !== ans.questionId);
  if (!partnerId) {
    return { imageDataUrl: undefined, imageUrls: [], isSharedFromPartner: false };
  }

  const partnerAns = allAnswers.find((a) => a.questionId === partnerId);
  const partnerImg = (partnerAns?.imageUrls && partnerAns.imageUrls.length > 0) ? partnerAns.imageUrls[0] : partnerAns?.imageDataUrl;
  if (!partnerImg && (!partnerAns?.imageUrls || partnerAns.imageUrls.length === 0)) {
    return { imageDataUrl: undefined, imageUrls: [], isSharedFromPartner: false };
  }

  const partnerQuestion = examQuestions?.find((q) => q.id === partnerId);
  return {
    imageDataUrl: partnerImg,
    imageUrls: partnerAns?.imageUrls || (partnerImg ? [partnerImg] : []),
    isSharedFromPartner: true,
    partnerQuestionIndex: partnerQuestion?.index,
  };
}

/**
 * Strips original `imageDataUrl` and `imageUrls` from any answer whose AI grading (`aiFeedback`)
 * is already saved, keeping score, recognizedText, aiFeedback, aiBreakdown, and textAnswer intact.
 * For 2-question essay pairs sharing 1 photo, only removes the shared photo once all
 * questions in the pair have been graded (or explicitly marked unattempted).
 */
export function stripGradedEssayImages(
  answers: StudentAnswer[],
  examQuestions?: ExamQuestion[]
): { answers: StudentAnswer[]; strippedCount: number; strippedQuestionIds: string[] } {
  const ansById = new Map<string, StudentAnswer>(
    answers.map((a) => [a.questionId, a])
  );
  const strippedQuestionIds: string[] = [];

  const isInlineDataUrl = (u?: string | null) =>
    Boolean(u && /^data:/i.test(u.trim()));

  const cleaned = answers.map((ans) => {
    const hasInlineSingle = isInlineDataUrl(ans.imageDataUrl);
    const hasInlineList = Array.isArray(ans.imageUrls) && ans.imageUrls.some((u) => isInlineDataUrl(u));
    if (!hasInlineSingle && !hasInlineList) return ans;

    let canStrip = Boolean((ans.aiFeedback || '').trim());

    if (canStrip && ans.type === 'essay' && examQuestions && examQuestions.length > 0) {
      const pair = getEssayPairInfo(examQuestions, ans.questionId);
      if (pair.isPair) {
        canStrip = pair.pairQuestions.every((pq) => {
          const pAns = ansById.get(pq.id);
          if (!pAns) return true;
          return Boolean((pAns.aiFeedback || '').trim());
        });
      }
    }

    if (!canStrip) return ans;
    strippedQuestionIds.push(ans.questionId);

    const preservedRemoteUrls = Array.isArray(ans.imageUrls)
      ? ans.imageUrls.filter((u) => u && /^https?:\/\//i.test(u.trim()))
      : [];
    const preservedSingle =
      ans.imageDataUrl && /^https?:\/\//i.test(ans.imageDataUrl.trim())
        ? ans.imageDataUrl
        : preservedRemoteUrls[0];

    const { imageDataUrl: _removed, imageUrls: _removedUrls, ...rest } = ans;
    return {
      ...rest,
      ...(preservedSingle ? { imageDataUrl: preservedSingle } : {}),
      ...(preservedRemoteUrls.length > 0 ? { imageUrls: preservedRemoteUrls } : {}),
    };
  });

  return {
    answers: cleaned,
    strippedCount: strippedQuestionIds.length,
    strippedQuestionIds,
  };
}
