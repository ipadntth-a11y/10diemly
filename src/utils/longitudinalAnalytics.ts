import type { Exam, ExamQuestion, StudentAnswer, Submission } from '../types';
import { getSubmissionScore10 } from './classStats';
import { resolveQuestionTopic, submissionTimestampMs } from './physicsTopics';

export const PHYSICS_SKILL_TAG_PRESETS: string[] = [
  'Đổi đơn vị',
  'Đọc đồ thị',
  'Nhiệt dung riêng & Cân bằng nhiệt',
  'Nhiệt nóng chảy & Nhiệt hóa hơi',
  'Nguyên lí I nhiệt động lực học',
  'Thang nhiệt độ Kelvin - Celsius',
  'Định luật Boyle',
  'Định luật Charles',
  'Phương trình trạng thái pV = nRT',
  'Áp suất chất khí & Động năng phân tử',
  'Quy tắc bàn tay trái',
  'Quy tắc nắm bàn tay phải',
  'Lực từ & Cảm ứng từ',
  'Từ thông & Suất điện động cảm ứng',
  'Điện xoay chiều & Máy biến áp',
  'Sóng điện từ',
  'Độ hụt khối & Năng lượng liên kết',
  'Định luật phóng xạ & Chu kì bán rã',
  'Phương trình phản ứng hạt nhân',
  'Dao động điều hòa & Chu kì',
  'Giao thoa & Sóng dừng',
  'Định luật Coulomb & Điện trường',
  'Định luật Ohm & Mạch điện',
  'Định luật II Newton & Hợp lực',
  'Bảo toàn cơ năng & Động lượng',
  'Sai số & Xử lí số liệu thực hành',
];

const GENERIC_SKILL_TAGS = new Set([
  '',
  'chung',
  'chua phan loai',
  'vat li',
  'vat ly',
  'tong hop',
  'khac',
  'chuyen de vat li tong hop',
]);

function foldViText(raw: string | undefined | null): string {
  return String(raw || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function canonicalSkillKey(tag: string | undefined | null): string {
  return foldViText(tag).replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

const GRANULAR_SKILL_RULES: Array<{ skillTag: string; patterns: RegExp[] }> = [
  {
    skillTag: 'Đổi đơn vị',
    patterns: [
      /doi don vi|doi sang|chuyen sang don vi|kelvin|thang nhiet do|\d+\s*°c|mmhg|atm|cm\^3|dm\^3|lit|kj|mj|ev|mev|u\s*=\s*931/,
    ],
  },
  {
    skillTag: 'Đọc đồ thị',
    patterns: [
      /do thi|duong bieu dien|hinh ve ben|bang so lieu|do doc|he so goc|truc hoanh|truc tung|nhu hinh/,
    ],
  },
  {
    skillTag: 'Quy tắc bàn tay trái',
    patterns: [
      /ban tay trai|chieu cua luc tu|chieu luc lorentz|f\s*=\s*b\s*i\s*l|bilsin|luc tu tac dung len doan day/,
    ],
  },
  {
    skillTag: 'Quy tắc nắm bàn tay phải',
    patterns: [
      /nam ban tay phai|ban tay phai|chieu duong suc tu|chieu cam ung tu|ong day|day dan thang dai/,
    ],
  },
  {
    skillTag: 'Định luật Boyle',
    patterns: [/boyle|dang nhiet|t\s*=\s*hang so|p_1v_1\s*=\s*p_2v_2|p1v1/],
  },
  {
    skillTag: 'Định luật Charles',
    patterns: [/charles|dang ap|p\s*=\s*hang so|v_1\/t_1|v1\/t1/],
  },
  {
    skillTag: 'Phương trình trạng thái pV = nRT',
    patterns: [/clapeyron|pv\s*=\s*nrt|phuong trinh trang thai|dang tich|p_1v_1\/t_1/],
  },
  {
    skillTag: 'Áp suất chất khí & Động năng phân tử',
    patterns: [/dong nang tinh tien|boltzmann|v_rms|can bac hai|ap suat chat khi|mat do phan tu/],
  },
  {
    skillTag: 'Nhiệt dung riêng & Cân bằng nhiệt',
    patterns: [/nhiet dung rieng|can bang nhiet|q\s*=\s*mc|mc\\delta t|mc\.delta|nhiet luong/],
  },
  {
    skillTag: 'Nhiệt nóng chảy & Nhiệt hóa hơi',
    patterns: [/nong chay|hoa hoi|an nhiet|nhiet nong chay|nhiet hoa hoi|q\s*=\s*\\lambda|q\s*=\s*lm/],
  },
  {
    skillTag: 'Nguyên lí I nhiệt động lực học',
    patterns: [/nguyen li i|noi nang|\\delta u\s*=\s*q\s*\+\s*a|cong va nhiet|bien thien noi nang/],
  },
  {
    skillTag: 'Từ thông & Suất điện động cảm ứng',
    patterns: [/tu thong|suat dien dong cam ung|faraday|lenz|phi\s*=\s*nbs|bien thien tu thong/],
  },
  {
    skillTag: 'Lực từ & Cảm ứng từ',
    patterns: [/cam ung tu|tesla|luc tu|tu truong deu|lorentz/],
  },
  {
    skillTag: 'Điện xoay chiều & Máy biến áp',
    patterns: [/may bien ap|xoay chieu|gia tri hieu dung|i_0|u_0|tan so 50\s*hz/],
  },
  {
    skillTag: 'Sóng điện từ',
    patterns: [/song dien tu|buoc song|c\s*=\s*3\.10\^8|mach dao dong|song vo tuyen/],
  },
  {
    skillTag: 'Định luật phóng xạ & Chu kì bán rã',
    patterns: [/phong xa|chu ki ban ra|hang so phong xa|n\s*=\s*n_0|do phong xa|becquerel|curie/],
  },
  {
    skillTag: 'Độ hụt khối & Năng lượng liên kết',
    patterns: [/do hut khoi|nang luong lien ket|lien ket rieng|ben vung nhat|931,5/],
  },
  {
    skillTag: 'Phương trình phản ứng hạt nhân',
    patterns: [/phan ung hat nhan|dinh luat bao toan so khoi|bao toan dien tich|alpha|beta|nhiet hach|phan hach/],
  },
  {
    skillTag: 'Dao động điều hòa & Chu kì',
    patterns: [/dao dong dieu hoa|con lac lo xo|con lac don|bien do|tan so goc|li do|pha ban dau/],
  },
  {
    skillTag: 'Giao thoa & Sóng dừng',
    patterns: [/giao thoa|song dung|cuc dai|cuc tieu|nut song|bung song|khe young/],
  },
  {
    skillTag: 'Định luật Coulomb & Điện trường',
    patterns: [/coulomb|dien truong|tu dien|dien dung|hieu dien the|cuong do dien truong/],
  },
  {
    skillTag: 'Định luật Ohm & Mạch điện',
    patterns: [/dinh luat ohm|dien tro|mach dien|nguon dien|suat dien dong|cong suat dien/],
  },
  {
    skillTag: 'Sai số & Xử lí số liệu thực hành',
    patterns: [/sai so|do do|thuoc kep|dong ho bam giay|gia tri trung binh|thi nghiem/],
  },
];

export function inferSkillTagFromText(text: string): string | null {
  const folded = foldViText(text);
  if (!folded) return null;
  for (const rule of GRANULAR_SKILL_RULES) {
    if (rule.patterns.some((re) => re.test(folded))) {
      return rule.skillTag;
    }
  }
  return null;
}

export function resolveQuestionSkillTag(
  question?: Partial<ExamQuestion> | null,
  exam?: Partial<Exam> | null
): string {
  const explicit = String(question?.skillTag || '').trim();
  if (explicit && !GENERIC_SKILL_TAGS.has(foldViText(explicit))) {
    return explicit;
  }
  const inferred = inferSkillTagFromText(
    `${question?.prompt || ''} ${question?.explanation || ''}`
  );
  if (inferred) {
    return inferred;
  }
  return resolveQuestionTopic(question, exam);
}

export type ScoreTrendStatus =
  | 'improving'
  | 'stable'
  | 'stagnant'
  | 'declining'
  | 'insufficient';

export interface ChronologicalScorePoint {
  submissionId: string;
  examId: string;
  examTitle: string;
  dateLabel: string;
  timestampMs: number;
  score10: number;
  classAvg10: number | null;
  status: 'graded' | 'pending_essay';
}

export interface RegressedSkillAlert {
  skillKey: string;
  skillTag: string;
  previousExamTitle: string;
  previousDateLabel: string;
  previousScoreLabel: string;
  latestExamTitle: string;
  latestDateLabel: string;
  latestQuestionIndices: number[];
  latestScoreLabel: string;
}

export interface RecurringMistakeItem {
  id: string;
  kind: 'skill' | 'ai_feedback';
  label: string;
  occurrenceCount: number;
  totalAttempts: number;
  examTitles: string[];
  latestFeedbackSnippet: string;
}

export interface StudentLongitudinalAnalysis {
  timeline: ChronologicalScorePoint[];
  trendStatus: ScoreTrendStatus;
  trendLabel: string;
  trendDetail: string;
  deltaLatestVsPrior: number | null;
  slopePerExam: number | null;
  regressedSkills: RegressedSkillAlert[];
  recurringMistakes: RecurringMistakeItem[];
  flags: {
    isDeclining: boolean;
    isImproving: boolean;
    hasRegressedSkill: boolean;
    hasChronicMistake: boolean;
  };
}

function formatShortDate(ms: number): string {
  if (!ms) return 'Gần đây';
  const d = new Date(ms);
  return `${d.getDate()}/${d.getMonth() + 1}`;
}

function isPendingUngradedEssay(ans: StudentAnswer, sub: Submission): boolean {
  return (
    ans.type === 'essay' &&
    sub.status === 'pending_essay' &&
    !ans.aiFeedback &&
    Number(ans.score || 0) === 0
  );
}

interface AiErrorPattern {
  key: string;
  label: string;
  regex: RegExp;
}

const AI_FEEDBACK_ERROR_PATTERNS: AiErrorPattern[] = [
  {
    key: 'unit_error',
    label: 'Thiếu hoặc sai đơn vị đo / chưa đổi đơn vị chuẩn',
    regex: /don vi|doi don vi|thieu don vi|sai don vi|kelvin|chuyen sang|chua doi/,
  },
  {
    key: 'formula_error',
    label: 'Nhầm công thức gốc hoặc thiếu bước lập luận công thức',
    regex: /cong thuc|sai phuong phap|thieu cong thuc|chua viet cong thuc|ap dung sai/,
  },
  {
    key: 'calculation_error',
    label: 'Thay số hoặc tính toán sai / làm tròn chưa đúng',
    regex: /tinh toan|thay so|bam may|lam tron|ket qua sai|dap so sai|sai so lieu/,
  },
  {
    key: 'sign_algebra_error',
    label: 'Nhầm dấu hoặc biến đổi đại số chưa chính xác',
    regex: /nham dau|sai dau|dau am|bien doi|chuyen ve|quy uoc dau/,
  },
  {
    key: 'graph_reading_error',
    label: 'Đọc sai trục / số liệu từ đồ thị hoặc bảng biểu',
    regex: /do thi|truc hoanh|truc tung|doc nham|bang so lieu/,
  },
  {
    key: 'missing_steps_barem',
    label: 'Trình bày tắt, thiếu ý hoặc lập luận chưa đủ theo barem',
    regex: /thieu y|chua du y|lap luan|giai thich|trinh bay|tat|bo qua buoc|chua ro/,
  },
];

function extractAiFeedbackMistakeThemes(sub: Submission): Array<{
  key: string;
  label: string;
  snippet: string;
}> {
  const results = new Map<string, { key: string; label: string; snippet: string }>();
  const textFragments: string[] = [];

  for (const ans of sub.answers || []) {
    if (ans.aiFeedback && ans.aiFeedback.trim()) {
      const maxS = Math.max(0.05, Number(ans.maxScore || 1));
      const score = Number(ans.score || 0);
      // Capture feedback if student lost points or got partial score
      if (score < maxS - 0.01 || !ans.isCorrect) {
        textFragments.push(ans.aiFeedback.trim());
      }
    }
    if (Array.isArray(ans.aiBreakdown)) {
      for (const crit of ans.aiBreakdown) {
        if (crit && crit.met === false && crit.criterion) {
          textFragments.push(`Chưa đạt tiêu chí: ${crit.criterion}`);
        }
      }
    }
  }
  if (sub.aiAnalysis && sub.aiAnalysis.trim()) {
    textFragments.push(sub.aiAnalysis.trim());
  }
  if (sub.teacherComment && sub.teacherComment.trim()) {
    textFragments.push(sub.teacherComment.trim());
  }

  for (const rawFrag of textFragments) {
    const folded = foldViText(rawFrag);
    if (!folded) continue;
    // Skip purely positive feedback fragments
    if (
      /^(chinh xac|rat tot|hoan hao|lam dung|dat diem toi da)/.test(folded) &&
      !/(tuy nhien|nhung|thieu|sai|nham|can)/.test(folded)
    ) {
      continue;
    }
    for (const pat of AI_FEEDBACK_ERROR_PATTERNS) {
      if (pat.regex.test(folded) && !results.has(pat.key)) {
        results.set(pat.key, {
          key: pat.key,
          label: pat.label,
          snippet: rawFrag.length > 140 ? `${rawFrag.slice(0, 137)}...` : rawFrag,
        });
      }
    }
  }

  return Array.from(results.values());
}

export function analyzeStudentLongitudinalProgress(params: {
  submissions: Submission[];
  examsById: Map<string, Exam>;
  classExamAvg?: Record<string, number | null>;
}): StudentLongitudinalAnalysis {
  const { submissions, examsById, classExamAvg = {} } = params;

  // Sort strictly oldest -> newest (exclude un-scored offline checkoffs from numeric score chart)
  const orderedSubs = [...submissions]
    .filter((sub) => !String(sub.aiAnalysis || '').startsWith('[OFFLINE_CHECK_NO_SCORE]'))
    .sort((a, b) => {
      const ta = submissionTimestampMs(a.submittedAt || a.updatedAt);
      const tb = submissionTimestampMs(b.submittedAt || b.updatedAt);
      if (ta !== tb) return ta - tb;
      return a.id.localeCompare(b.id);
    });

  const timeline: ChronologicalScorePoint[] = orderedSubs.map((sub) => {
    const tsMs = submissionTimestampMs(sub.submittedAt || sub.updatedAt);
    const ex = examsById.get(sub.examId);
    return {
      submissionId: sub.id,
      examId: sub.examId,
      examTitle: ex?.title || sub.examTitle || 'Bài kiểm tra',
      dateLabel: formatShortDate(tsMs),
      timestampMs: tsMs,
      score10: Number(getSubmissionScore10(sub).toFixed(2)),
      classAvg10:
        classExamAvg[sub.examId] !== undefined ? classExamAvg[sub.examId] : null,
      status: sub.status,
    };
  });

  // Compute score trend from graded / scored submissions
  const scoredPoints = timeline.filter(
    (p) => p.status === 'graded' || p.score10 > 0
  );

  let trendStatus: ScoreTrendStatus = 'insufficient';
  let trendLabel = 'Chưa đủ chuỗi bài';
  let trendDetail =
    scoredPoints.length === 0
      ? 'Học sinh chưa có bài làm đã chấm điểm.'
      : 'Mới có 1 bài đã chấm, cần từ 2 bài trở lên để xác định xu hướng tiến bộ.';
  let deltaLatestVsPrior: number | null = null;
  let slopePerExam: number | null = null;

  if (scoredPoints.length >= 2) {
    const scores = scoredPoints.map((p) => p.score10);
    const n = scores.length;
    const latestScore = scores[n - 1];
    const priorScores = scores.slice(0, n - 1);
    const priorAvg = priorScores.reduce((s, v) => s + v, 0) / priorScores.length;
    deltaLatestVsPrior = Number((latestScore - priorAvg).toFixed(2));

    // Linear regression slope across test order (0..n-1)
    const meanX = (n - 1) / 2;
    const meanY = scores.reduce((s, v) => s + v, 0) / n;
    let num = 0;
    let den = 0;
    for (let i = 0; i < n; i++) {
      num += (i - meanX) * (scores[i] - meanY);
      den += (i - meanX) * (i - meanX);
    }
    slopePerExam = den > 0 ? Number((num / den).toFixed(2)) : 0;

    const firstHalfAvg =
      scores.slice(0, Math.floor(n / 2)).reduce((s, v) => s + v, 0) /
      Math.max(1, Math.floor(n / 2));
    const secondHalfAvg =
      scores.slice(Math.floor(n / 2)).reduce((s, v) => s + v, 0) /
      Math.max(1, n - Math.floor(n / 2));
    const halfShift = Number((secondHalfAvg - firstHalfAvg).toFixed(2));

    if (
      deltaLatestVsPrior <= -0.75 ||
      (slopePerExam <= -0.35 && halfShift <= -0.5)
    ) {
      trendStatus = 'declining';
      trendLabel = 'Sa sút';
      trendDetail = `Bài gần nhất đạt ${latestScore.toFixed(2)}đ, giảm ${Math.abs(
        deltaLatestVsPrior
      ).toFixed(2)}đ so với TB trước đó (${priorAvg.toFixed(2)}đ).`;
    } else if (
      deltaLatestVsPrior >= 0.65 ||
      (slopePerExam >= 0.3 && halfShift >= 0.45)
    ) {
      trendStatus = 'improving';
      trendLabel = 'Tiến bộ';
      trendDetail = `Bài gần nhất đạt ${latestScore.toFixed(2)}đ, tăng +${Math.max(
        0,
        deltaLatestVsPrior
      ).toFixed(2)}đ so với TB trước đó (${priorAvg.toFixed(2)}đ).`;
    } else if (meanY >= 7.0) {
      trendStatus = 'stable';
      trendLabel = 'Ổn định';
      trendDetail = `Duy trì phong độ tốt quanh mức ${meanY.toFixed(
        2
      )}đ qua ${n} bài kiểm tra.`;
    } else {
      trendStatus = 'stagnant';
      trendLabel = 'Giậm chân';
      trendDetail = `Điểm dao động quanh ${meanY.toFixed(
        2
      )}đ qua ${n} bài kiểm tra, chưa bứt phá qua ngưỡng 7,0.`;
    }
  }

  // Cross-compare per-question skill tags chronologically
  interface SkillAttemptLog {
    skillKey: string;
    skillTag: string;
    submissionId: string;
    examId: string;
    examTitle: string;
    dateLabel: string;
    earnedScore: number;
    maxScore: number;
    ratio: number;
    isCorrect: boolean;
    questionIndices: number[];
    aiFeedbackSnippet: string;
  }

  const skillLogsMap = new Map<string, SkillAttemptLog[]>();

  for (const sub of orderedSubs) {
    const exam = examsById.get(sub.examId);
    const examTitle = exam?.title || sub.examTitle || 'Bài kiểm tra';
    const tsMs = submissionTimestampMs(sub.submittedAt || sub.updatedAt);
    const dateLabel = formatShortDate(tsMs);
    const qMap = new Map<string, ExamQuestion>(
      (exam?.questions || []).map((q) => [q.id, q])
    );

    const perSubmissionSkill = new Map<
      string,
      {
        skillTag: string;
        earned: number;
        max: number;
        allCorrect: boolean;
        indices: number[];
        feedback: string;
      }
    >();

    (sub.answers || []).forEach((ans, aIdx) => {
      if (isPendingUngradedEssay(ans, sub)) return;
      const q = qMap.get(ans.questionId);
      const skillTag = resolveQuestionSkillTag(q, exam || { title: sub.examTitle });
      const skillKey = canonicalSkillKey(skillTag);
      if (!skillKey) return;

      const maxS = Math.max(0.05, Number(ans.maxScore || q?.maxScore || 0.25));
      const score = Math.max(0, Number(ans.score || 0));
      const isItemRight = Boolean(ans.isCorrect) || score >= maxS - 0.001;

      const cur = perSubmissionSkill.get(skillKey) || {
        skillTag,
        earned: 0,
        max: 0,
        allCorrect: true,
        indices: [],
        feedback: '',
      };
      cur.earned += score;
      cur.max += maxS;
      if (!isItemRight) cur.allCorrect = false;
      cur.indices.push(q?.index ?? aIdx + 1);
      if (!cur.feedback && ans.aiFeedback?.trim() && !isItemRight) {
        cur.feedback = ans.aiFeedback.trim();
      }
      perSubmissionSkill.set(skillKey, cur);
    });

    for (const [skillKey, agg] of perSubmissionSkill.entries()) {
      const ratio = agg.max > 0 ? agg.earned / agg.max : 0;
      const isCorrect = agg.allCorrect || ratio >= 0.75;
      const list = skillLogsMap.get(skillKey) || [];
      list.push({
        skillKey,
        skillTag: agg.skillTag,
        submissionId: sub.id,
        examId: sub.examId,
        examTitle,
        dateLabel,
        earnedScore: Number(agg.earned.toFixed(2)),
        maxScore: Number(agg.max.toFixed(2)),
        ratio,
        isCorrect,
        questionIndices: agg.indices,
        aiFeedbackSnippet: agg.feedback,
      });
      skillLogsMap.set(skillKey, list);
    }
  }

  const regressedSkills: RegressedSkillAlert[] = [];
  const recurringMistakes: RecurringMistakeItem[] = [];

  for (const logs of skillLogsMap.values()) {
    if (logs.length >= 2) {
      const latest = logs[logs.length - 1];
      const priorLogs = logs.slice(0, logs.length - 1);
      const priorCorrect = [...priorLogs].reverse().find((l) => l.isCorrect);

      // Regression: previously got this skill right, failed on most recent test containing it
      if (priorCorrect && !latest.isCorrect && latest.ratio < 0.6) {
        regressedSkills.push({
          skillKey: latest.skillKey,
          skillTag: latest.skillTag,
          previousExamTitle: priorCorrect.examTitle,
          previousDateLabel: priorCorrect.dateLabel,
          previousScoreLabel: `${priorCorrect.earnedScore}/${priorCorrect.maxScore}đ`,
          latestExamTitle: latest.examTitle,
          latestDateLabel: latest.dateLabel,
          latestQuestionIndices: latest.questionIndices,
          latestScoreLabel: `${latest.earnedScore}/${latest.maxScore}đ`,
        });
      }
    }

    // Chronic repeated skill misses (>= 2 distinct submissions failing the same skill)
    const failedLogs = logs.filter((l) => !l.isCorrect && l.ratio < 0.6);
    if (failedLogs.length >= 2) {
      const lastFailed = failedLogs[failedLogs.length - 1];
      recurringMistakes.push({
        id: `skill:${lastFailed.skillKey}`,
        kind: 'skill',
        label: lastFailed.skillTag,
        occurrenceCount: failedLogs.length,
        totalAttempts: logs.length,
        examTitles: Array.from(new Set(failedLogs.map((f) => f.examTitle))).slice(-4),
        latestFeedbackSnippet: lastFailed.aiFeedbackSnippet
          ? lastFailed.aiFeedbackSnippet.slice(0, 150)
          : `Sai ở ${failedLogs.length}/${logs.length} bài có dạng bài này (gần nhất: ${lastFailed.examTitle}).`,
      });
    }
  }

  // Aggregate recurring AI-graded feedback / deduction themes across distinct submissions
  const feedbackBuckets = new Map<
    string,
    {
      label: string;
      examTitles: Set<string>;
      subIds: Set<string>;
      latestSnippet: string;
    }
  >();

  for (const sub of orderedSubs) {
    const ex = examsById.get(sub.examId);
    const examTitle = ex?.title || sub.examTitle || 'Bài kiểm tra';
    const themes = extractAiFeedbackMistakeThemes(sub);
    for (const theme of themes) {
      const bucket = feedbackBuckets.get(theme.key) || {
        label: theme.label,
        examTitles: new Set<string>(),
        subIds: new Set<string>(),
        latestSnippet: theme.snippet,
      };
      bucket.subIds.add(sub.id);
      bucket.examTitles.add(examTitle);
      bucket.latestSnippet = theme.snippet;
      feedbackBuckets.set(theme.key, bucket);
    }
  }

  for (const [key, bucket] of feedbackBuckets.entries()) {
    if (bucket.subIds.size >= 2) {
      recurringMistakes.push({
        id: `ai:${key}`,
        kind: 'ai_feedback',
        label: bucket.label,
        occurrenceCount: bucket.subIds.size,
        totalAttempts: orderedSubs.length,
        examTitles: Array.from(bucket.examTitles).slice(-4),
        latestFeedbackSnippet: bucket.latestSnippet,
      });
    }
  }

  recurringMistakes.sort((a, b) => b.occurrenceCount - a.occurrenceCount);

  return {
    timeline,
    trendStatus,
    trendLabel,
    trendDetail,
    deltaLatestVsPrior,
    slopePerExam,
    regressedSkills,
    recurringMistakes,
    flags: {
      isDeclining: trendStatus === 'declining',
      isImproving: trendStatus === 'improving',
      hasRegressedSkill: regressedSkills.length > 0,
      hasChronicMistake: recurringMistakes.length > 0,
    },
  };
}
