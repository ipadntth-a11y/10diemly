import type {
  CognitiveLevel,
  Exam,
  ExamQuestion,
  StudentAnswer,
  Submission,
} from '../types';
import { getQuestionGradingStatus } from './examScoring';

export interface PhysicsTopicGroup {
  gradeLabel: string;
  topics: string[];
}

export const PHYSICS_TOPIC_GROUPS: PhysicsTopicGroup[] = [
  {
    gradeLabel: 'Vật lí 12',
    topics: [
      'Vật lí nhiệt',
      'Khí lí tưởng',
      'Từ trường',
      'Vật lí hạt nhân',
    ],
  },
  {
    gradeLabel: 'Vật lí 11',
    topics: [
      'Dao động',
      'Sóng',
      'Điện trường',
      'Dòng điện & Mạch điện',
    ],
  },
  {
    gradeLabel: 'Vật lí 10',
    topics: [
      'Động học',
      'Động lực học',
      'Công - Năng lượng - Công suất',
      'Động lượng & Chuyển động tròn',
    ],
  },
];

export const PHYSICS_TOPIC_PRESETS: string[] = [
  ...PHYSICS_TOPIC_GROUPS.flatMap((g) => g.topics),
  'Sai số & Thực hành thí nghiệm',
];

const GENERIC_TOPIC_BLACKLIST = new Set([
  'chua phan loai',
  'chung',
  'vat li',
  'vat ly',
  'tong hop',
  'khac',
  'chuyen de tong hop',
]);

function normalizeTextFold(raw: string | undefined | null): string {
  return String(raw || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

function isMeaningfulTopicTag(raw: string | undefined | null): boolean {
  const folded = normalizeTextFold(raw);
  if (!folded || folded.length < 2) return false;
  return !GENERIC_TOPIC_BLACKLIST.has(folded);
}

const KEYWORD_TOPIC_RULES: Array<{ topic: string; patterns: RegExp[] }> = [
  {
    topic: 'Vật lí hạt nhân',
    patterns: [
      /hat nhan|phong xa|ban ra|do hut khoi|nang luong lien ket|dong vi|phan ung hat nhan|alpha|beta\+|beta-|gamma|nhiet hach|phan hach|becquerel|curie/,
    ],
  },
  {
    topic: 'Từ trường',
    patterns: [
      /tu truong|cam ung tu|tu thong|lorentz|tu luc|suat dien dong cam ung|faraday|lenz|may bien ap|dong dien xoay chieu|song dien tu|tesla|weber/,
    ],
  },
  {
    topic: 'Khí lí tưởng',
    patterns: [
      /khi li tuong|dang nhiet|dang tich|dang ap|boyle|charles|gay-lussac|clapeyron|boltzmann|ap suat khi|dong nang tinh tien|can bac hai|pv\s*=\s*nrt|molar|khi ly tuong/,
    ],
  },
  {
    topic: 'Vật lí nhiệt',
    patterns: [
      /vat li nhiet|nhiet dung rieng|nong chay|hoa hoi|an nhiet|noi nang|nhiet luong|nhiet ke|kelvin|celsius|chuyen the|nguyen li i nhiet dong luc hoc|nhiet do/,
    ],
  },
  {
    topic: 'Dao động',
    patterns: [
      /dao dong dieu hoa|con lac lo xo|con lac don|bien do|tan so goc|pha ban dau|li do|cung lo xo|dao dong tat dan|cong huong/,
    ],
  },
  {
    topic: 'Sóng',
    patterns: [
      /song co|song dung|giao thoa|buoc song|song am|nut song|bung song|van toc truyen song|song anh sang|khe young/,
    ],
  },
  {
    topic: 'Điện trường',
    patterns: [
      /dien truong|coulomb|tu dien|dien dung|dien the|hieu dien the|duong suc dien|cuong do dien truong/,
    ],
  },
  {
    topic: 'Dòng điện & Mạch điện',
    patterns: [
      /dinh luat ohm|cuong do dong dien|dien tro|suat dien dong|nguon dien|mach dien|cong suat dien|joule-lenz/,
    ],
  },
  {
    topic: 'Công - Năng lượng - Công suất',
    patterns: [
      /dong nang|the nang|co nang|cong co hoc|cong suat|hieu suat|bao toan co nang/,
    ],
  },
  {
    topic: 'Động lượng & Chuyển động tròn',
    patterns: [
      /dong luong|va cham mem|va cham dan hoi|xung luong|chuyen dong tron|gia toc huong tam|toc do goc|luc huong tam/,
    ],
  },
  {
    topic: 'Động lực học',
    patterns: [
      /dinh luat newton|luc ma sat|luc dan hoi|luc hap dan|hop luc|phan luc|trong luc|can bang vat ran|momen luc/,
    ],
  },
  {
    topic: 'Động học',
    patterns: [
      /chuyen dong thang|gia toc|van toc|roi tu do|nem ngang|nem xien|quang duong|do dich chuyen/,
    ],
  },
];

export function inferPhysicsTopicFromText(text: string): string | null {
  const folded = normalizeTextFold(text);
  if (!folded) return null;
  for (const rule of KEYWORD_TOPIC_RULES) {
    if (rule.patterns.some((re) => re.test(folded))) {
      return rule.topic;
    }
  }
  return null;
}

export function resolveQuestionTopic(
  question?: Partial<ExamQuestion> | null,
  exam?: Partial<Exam> | null
): string {
  if (isMeaningfulTopicTag(question?.topic)) {
    return String(question!.topic).trim();
  }
  if (isMeaningfulTopicTag(exam?.topic)) {
    return String(exam!.topic).trim();
  }
  const qInference = inferPhysicsTopicFromText(
    `${question?.prompt || ''} ${question?.explanation || ''}`
  );
  if (qInference) return qInference;

  const examInference = inferPhysicsTopicFromText(
    `${exam?.title || ''} ${exam?.subject || ''}`
  );
  if (examInference) return examInference;

  if (
    isMeaningfulTopicTag(exam?.subject) &&
    !normalizeTextFold(exam?.subject).includes('vat l')
  ) {
    return String(exam!.subject).trim();
  }
  return 'Chuyên đề Vật lí tổng hợp';
}

export type TopicMasteryStatus = 'weak' | 'developing' | 'strong';

export interface StudentTopicStat {
  topic: string;
  attemptCount: number;
  correctCount: number;
  wrongCount: number;
  earnedScore: number;
  maxScore: number;
  accuracyPct: number;
  scorePct: number;
  status: TopicMasteryStatus;
  recentExamTitles: string[];
}

export interface TopicPriorityRecommendation {
  topic: string;
  accuracyPct: number;
  correctCount: number;
  attemptCount: number;
  wrongCount: number;
  priority: 'high' | 'medium';
  reason: string;
}

export interface StudentTopicAnalyticsReport {
  topics: StudentTopicStat[];
  priorityRecommendations: TopicPriorityRecommendation[];
  totalQuestionsAnalyzed: number;
  overallAccuracyPct: number;
}

export function submissionTimestampMs(ts: unknown): number {
  if (!ts) return 0;
  if (typeof ts === 'number' && Number.isFinite(ts)) return ts;
  if (typeof ts === 'string') {
    const ms = Date.parse(ts);
    return Number.isFinite(ms) ? ms : 0;
  }
  if (typeof ts === 'object') {
    const obj = ts as { toMillis?: () => number; seconds?: number };
    if (typeof obj.toMillis === 'function') {
      try {
        return obj.toMillis();
      } catch {
        return 0;
      }
    }
    if (typeof obj.seconds === 'number') {
      return obj.seconds * 1000;
    }
  }
  return 0;
}

export function computeTopicStatsFromSubmissions(
  submissions: Submission[],
  examsById: Map<string, Exam>
): StudentTopicAnalyticsReport {
  const buckets = new Map<
    string,
    {
      topic: string;
      attemptCount: number;
      correctCount: number;
      wrongCount: number;
      earnedScore: number;
      maxScore: number;
      examTitles: Set<string>;
    }
  >();

  let totalQuestionsAnalyzed = 0;
  let totalCorrect = 0;

  submissions.forEach((sub) => {
    const exam = examsById.get(sub.examId);
    const qMap = new Map<string, ExamQuestion>(
      (exam?.questions || []).map((q) => [q.id, q])
    );

    const seenQIds = new Set<string>();
    const answers = Array.isArray(sub.answers) ? sub.answers : [];

    answers.forEach((ans) => {
      seenQIds.add(ans.questionId);
      const q = qMap.get(ans.questionId);

      // Skip ungraded pending essays so students are not unfairly penalized before AI grades them
      if (
        ans.type === 'essay' &&
        sub.status === 'pending_essay' &&
        !ans.aiFeedback &&
        Number(ans.score || 0) === 0
      ) {
        return;
      }

      const maxS = Math.max(0.05, Number(ans.maxScore || q?.maxScore || 0.25));
      const score = Math.max(0, Number(ans.score || 0));
      const isRight =
        Boolean(ans.isCorrect) || score >= maxS - 0.001;
      const topic = resolveQuestionTopic(q, exam || { title: sub.examTitle });

      const entry = buckets.get(topic) || {
        topic,
        attemptCount: 0,
        correctCount: 0,
        wrongCount: 0,
        earnedScore: 0,
        maxScore: 0,
        examTitles: new Set<string>(),
      };

      entry.attemptCount += 1;
      if (isRight) {
        entry.correctCount += 1;
        totalCorrect += 1;
      } else {
        entry.wrongCount += 1;
      }
      entry.earnedScore += score;
      entry.maxScore += maxS;
      if (sub.examTitle) entry.examTitles.add(sub.examTitle);
      buckets.set(topic, entry);
      totalQuestionsAnalyzed += 1;
    });

    // If exam has questions omitted completely from answers, count unanswered non-pending items
    if (exam && answers.length === 0) {
      exam.questions.forEach((q) => {
        if (seenQIds.has(q.id)) return;
        const topic = resolveQuestionTopic(q, exam);
        const entry = buckets.get(topic) || {
          topic,
          attemptCount: 0,
          correctCount: 0,
          wrongCount: 0,
          earnedScore: 0,
          maxScore: 0,
          examTitles: new Set<string>(),
        };
        entry.attemptCount += 1;
        entry.wrongCount += 1;
        entry.maxScore += Math.max(0.05, Number(q.maxScore || 0.25));
        if (sub.examTitle) entry.examTitles.add(sub.examTitle);
        buckets.set(topic, entry);
        totalQuestionsAnalyzed += 1;
      });
    }
  });

  const topics: StudentTopicStat[] = Array.from(buckets.values())
    .map((b) => {
      const accuracyPct =
        b.attemptCount > 0 ? Math.round((b.correctCount / b.attemptCount) * 100) : 0;
      const scorePct =
        b.maxScore > 0 ? Math.round((b.earnedScore / b.maxScore) * 100) : 0;
      const status: TopicMasteryStatus =
        accuracyPct < 60 ? 'weak' : accuracyPct < 80 ? 'developing' : 'strong';
      return {
        topic: b.topic,
        attemptCount: b.attemptCount,
        correctCount: b.correctCount,
        wrongCount: b.wrongCount,
        earnedScore: Number(b.earnedScore.toFixed(2)),
        maxScore: Number(b.maxScore.toFixed(2)),
        accuracyPct,
        scorePct,
        status,
        recentExamTitles: Array.from(b.examTitles).slice(0, 3),
      };
    })
    .sort((a, b) => {
      if (a.accuracyPct !== b.accuracyPct) return a.accuracyPct - b.accuracyPct;
      if (b.wrongCount !== a.wrongCount) return b.wrongCount - a.wrongCount;
      return b.attemptCount - a.attemptCount;
    });

  const weakOrDeveloping = topics.filter((t) => t.accuracyPct < 80 && t.wrongCount > 0);
  const candidates =
    weakOrDeveloping.length > 0
      ? weakOrDeveloping.slice(0, 3)
      : topics.filter((t) => t.wrongCount > 0).slice(0, 2);

  const priorityRecommendations: TopicPriorityRecommendation[] = candidates.map((t) => ({
    topic: t.topic,
    accuracyPct: t.accuracyPct,
    correctCount: t.correctCount,
    attemptCount: t.attemptCount,
    wrongCount: t.wrongCount,
    priority: t.accuracyPct < 60 ? 'high' : 'medium',
    reason:
      t.accuracyPct < 60
        ? `Tỉ lệ làm đúng mới đạt ${t.accuracyPct}% (${t.correctCount}/${t.attemptCount} câu). Nên ưu tiên ôn lại công thức trọng tâm và luyện lại ${t.wrongCount} câu sai ở chuyên đề này.`
        : `Tỉ lệ làm đúng đạt ${t.accuracyPct}% (${t.correctCount}/${t.attemptCount} câu). Làm thêm dạng bài tương tự để nâng độ chắc lên trên 80%.`,
  }));

  const overallAccuracyPct =
    totalQuestionsAnalyzed > 0
      ? Math.round((totalCorrect / totalQuestionsAnalyzed) * 100)
      : 0;

  return {
    topics,
    priorityRecommendations,
    totalQuestionsAnalyzed,
    overallAccuracyPct,
  };
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];
const TF_LETTERS = ['a', 'b', 'c', 'd'];

export function formatStudentAnswerSummary(
  question: ExamQuestion | undefined,
  ans: StudentAnswer
): string {
  if (ans.type === 'mcq') {
    const idx = ans.selectedOption;
    if (idx === null || idx === undefined || idx < 0 || idx > 3) {
      return 'Chưa chọn đáp án';
    }
    const text = question?.options?.[idx];
    return text ? `${OPTION_LETTERS[idx]}. ${text}` : `Phương án ${OPTION_LETTERS[idx]}`;
  }
  if (ans.type === 'true_false') {
    const picks = ans.statementAnswers || [null, null, null, null];
    const parts = picks.map(
      (v, i) => `${TF_LETTERS[i]}) ${v === true ? 'Đúng' : v === false ? 'Sai' : '—'}`
    );
    return parts.join(' · ');
  }
  if (ans.type === 'short_answer') {
    return (ans.textAnswer || '').trim() || 'Chưa nhập đáp số';
  }
  const text = (ans.recognizedText || ans.textAnswer || '').trim();
  if (text) return text.slice(0, 260);
  if (ans.imageDataUrl) return '(Đã nộp ảnh bài làm viết tay)';
  return 'Chưa làm bài tự luận';
}

export function formatCorrectAnswerSummary(question: ExamQuestion): string {
  if (question.type === 'mcq') {
    const idx = typeof question.correctOption === 'number' ? question.correctOption : 0;
    const text = question.options?.[idx];
    return text ? `${OPTION_LETTERS[idx]}. ${text}` : `Phương án ${OPTION_LETTERS[idx]}`;
  }
  if (question.type === 'true_false') {
    const sts = question.statements || [];
    if (sts.length === 0) return 'Xem lời giải chi tiết';
    return sts
      .map((s, i) => `${TF_LETTERS[i]}) ${s.isTrue ? 'Đúng' : 'Sai'}`)
      .join(' · ');
  }
  if (question.correctAnswer && question.correctAnswer.trim()) {
    return question.correctAnswer.trim();
  }
  return 'Xem hướng dẫn giải chi tiết';
}

export interface WrongQuestionNotebookItem {
  notebookKey: string;
  examId: string;
  examTitle: string;
  topic: string;
  cognitiveLevel?: CognitiveLevel;
  question: ExamQuestion;
  latestSubmissionId: string;
  latestSubmittedAtMs: number;
  latestSubmittedAtIso: string;
  latestScore: number;
  maxScore: number;
  latestStudentAnswerText: string;
  correctAnswerText: string;
  latestAiFeedback?: string;
  mistakeCount: number;
  isUnansweredLatest: boolean;
}

export function extractWrongQuestionsFromSubmissions(
  submissions: Submission[],
  examsById: Map<string, Exam>
): WrongQuestionNotebookItem[] {
  const sortedSubs = [...submissions].sort(
    (a, b) => submissionTimestampMs(b.submittedAt) - submissionTimestampMs(a.submittedAt)
  );

  const grouped = new Map<string, WrongQuestionNotebookItem>();

  sortedSubs.forEach((sub) => {
    const exam = examsById.get(sub.examId);
    if (!exam) return;
    const subMs = submissionTimestampMs(sub.submittedAt) || Date.now();
    const subIso = new Date(subMs).toISOString();
    const answers = Array.isArray(sub.answers) ? sub.answers : [];
    const ansByQId = new Map(answers.map((a) => [a.questionId, a]));

    exam.questions.forEach((q, idx) => {
      const ans = ansByQId.get(q.id) || answers[idx];
      if (!ans) return;

      // Skip ungraded pending essay items
      if (
        q.type === 'essay' &&
        sub.status === 'pending_essay' &&
        !ans.aiFeedback &&
        Number(ans.score || 0) === 0
      ) {
        return;
      }

      const gradingStatus = getQuestionGradingStatus(q, ans, answers, exam.questions);
      if (gradingStatus === 'correct') return;

      const topic = resolveQuestionTopic(q, exam);
      const key = `${exam.id}::${q.id}`;
      const existing = grouped.get(key);
      if (existing) {
        existing.mistakeCount += 1;
        return;
      }

      grouped.set(key, {
        notebookKey: key,
        examId: exam.id,
        examTitle: exam.title || sub.examTitle,
        topic,
        cognitiveLevel: q.cognitiveLevel,
        question: q,
        latestSubmissionId: sub.id,
        latestSubmittedAtMs: subMs,
        latestSubmittedAtIso: subIso,
        latestScore: Number(Number(ans.score || 0).toFixed(2)),
        maxScore: Number(Number(q.maxScore || ans.maxScore || 0.25).toFixed(2)),
        latestStudentAnswerText: formatStudentAnswerSummary(q, ans),
        correctAnswerText: formatCorrectAnswerSummary(q),
        latestAiFeedback: ans.aiFeedback || undefined,
        mistakeCount: 1,
        isUnansweredLatest: gradingStatus === 'unanswered',
      });
    });
  });

  return Array.from(grouped.values()).sort(
    (a, b) => b.latestSubmittedAtMs - a.latestSubmittedAtMs
  );
}
