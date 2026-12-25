import type { Exam, ExamQuestion, StudentAnswer } from '../types';

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/**
 * Prepares a student exam session according to teacher delivery rules:
 * - Shuffles questions (keeping adjacent essay pairs intact so shared photo uploads work properly)
 * - Slices to `activeQuestionCount` if configured smaller than total bank size
 * - Shuffles MCQ options and tracks `optionMaps` so answers map back to canonical teacher keys
 */
export function prepareExamSessionForStudent(
  exam: Exam,
  options?: { includeAllQuestions?: boolean }
): {
  deliveredExam: Exam;
  optionMaps: Record<string, number[]>;
} {
  const sourceQuestions = exam.questions.map((q) => ({
    ...q,
    options: q.options ? [...q.options] : undefined,
    statements: q.statements ? q.statements.map((s) => ({ ...s })) : undefined,
    imageUrls: q.imageUrls ? [...q.imageUrls] : undefined,
    explanationImageUrls: q.explanationImageUrls ? [...q.explanationImageUrls] : undefined,
  }));

  let ordered: ExamQuestion[] = sourceQuestions;

  const limit = options?.includeAllQuestions
    ? sourceQuestions.length
    : typeof exam.activeQuestionCount === 'number' &&
        exam.activeQuestionCount >= 1 &&
        exam.activeQuestionCount < sourceQuestions.length
      ? Math.floor(exam.activeQuestionCount)
      : sourceQuestions.length;

  if (exam.shuffleQuestions) {
    // Group non-essay individual questions and keep consecutive essay questions paired cleanly
    const units: ExamQuestion[][] = [];
    for (let i = 0; i < sourceQuestions.length; i++) {
      const q = sourceQuestions[i];
      if (q.type === 'essay' && i + 1 < sourceQuestions.length && sourceQuestions[i + 1].type === 'essay') {
        units.push([q, sourceQuestions[i + 1]]);
        i++;
      } else {
        units.push([q]);
      }
    }
    const shuffledUnits = shuffleArray(units);
    ordered = shuffledUnits.flat();
  }

  if (limit < ordered.length) {
    ordered = ordered.slice(0, limit);
  }

  const optionMaps: Record<string, number[]> = {};
  const finalQuestions = ordered.map((q, idx) => {
    const base: ExamQuestion = {
      ...q,
      index: idx + 1,
    };

    if (exam.shuffleOptions && base.type === 'mcq' && Array.isArray(base.options) && base.options.length > 1) {
      const indexedOptions = base.options.map((text, origIdx) => ({ text, origIdx }));
      const shuffledOptions = shuffleArray(indexedOptions);
      optionMaps[base.id] = shuffledOptions.map((item) => item.origIdx);
      const origCorrect = typeof base.correctOption === 'number' ? base.correctOption : 0;
      const newCorrectIdx = shuffledOptions.findIndex((item) => item.origIdx === origCorrect);
      base.options = shuffledOptions.map((item) => item.text);
      base.correctOption = newCorrectIdx >= 0 ? newCorrectIdx : origCorrect;
    }

    return base;
  });

  return {
    deliveredExam: {
      ...exam,
      questionCount: finalQuestions.length,
      questions: finalQuestions,
    },
    optionMaps,
  };
}

/**
 * Remaps MCQ answers from shuffled session option indices back to the canonical
 * option indices stored in the teacher's exam document before Firestore persistence.
 */
export function remapAnswersToCanonicalIndices(
  answers: StudentAnswer[],
  optionMaps: Record<string, number[]>
): StudentAnswer[] {
  return answers.map((ans) => {
    if (ans.type !== 'mcq' || ans.selectedOption === null || ans.selectedOption === undefined) {
      return ans;
    }
    const map = optionMaps[ans.questionId];
    if (!map || ans.selectedOption < 0 || ans.selectedOption >= map.length) {
      return ans;
    }
    return {
      ...ans,
      selectedOption: map[ans.selectedOption],
    };
  });
}
