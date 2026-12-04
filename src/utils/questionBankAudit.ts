import type {
  BankQuestionFormat,
  CognitiveLevel,
  QuestionBankAuditIssue,
  QuestionBankAuditReport,
} from '../types';
import type { ParsedDocxQuestion } from './docxParser';

export const COGNITIVE_LEVEL_LABEL: Record<CognitiveLevel, string> = {
  nhan_biet: 'Nhận biết',
  thong_hieu: 'Thông hiểu',
  van_dung: 'Vận dụng',
  van_dung_cao: 'Vận dụng cao',
  chua_xac_dinh: 'Chưa xác định',
};

export const QUESTION_FORMAT_LABEL: Record<BankQuestionFormat, string> = {
  mcq: 'Trắc nghiệm nhiều lựa chọn',
  true_false: 'Đúng / Sai',
  short_answer: 'Trả lời ngắn',
  fill_blank: 'Điền khuyết',
  essay: 'Tự luận',
};

function normalizeCompareText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/^(?:câu|bài)\s+\d+\s*(?:\([^)]*\))?\s*[:.]\s*/i, '')
    .replace(/[^a-zA-Z0-9àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ\\]+/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function checkFormulaIntegrity(text: string): string[] {
  const warnings: string[] = [];
  if (!text) return warnings;

  if (/\ufffd|\u25a1{2,}/.test(text)) {
    warnings.push('Có ký tự lỗi font / mất ký hiệu toán học');
  }

  // Count unescaped single $ outside $$...$$
  const withoutDisplay = text.replace(/\$\$[\s\S]*?\$\$/g, ' ');
  const singleDollars = (withoutDisplay.match(/(?<!\\)\$/g) || []).length;
  if (singleDollars % 2 !== 0) {
    warnings.push('Thiếu dấu $ đóng/mở công thức LaTeX');
  }

  // Check empty \frac or \sqrt inside math blocks
  if (/\\(?:frac|dfrac|tfrac)\s*\{\s*\}\s*\{|\\sqrt\s*\{\s*\}/.test(text)) {
    warnings.push('Công thức LaTeX bị trống tử/mẫu hoặc biểu thức dưới căn');
  }

  // Check mismatched braces inside $...$ blocks
  const mathSpans = [
    ...(text.match(/\$\$[\s\S]*?\$\$/g) || []),
    ...(withoutDisplay.match(/\$[^$\n]+\$/g) || []),
  ];
  for (const span of mathSpans) {
    let depth = 0;
    for (let i = 0; i < span.length; i++) {
      if (span[i] === '\\') {
        i++;
        continue;
      }
      if (span[i] === '{') depth++;
      else if (span[i] === '}') depth--;
      if (depth < 0) break;
    }
    if (depth !== 0) {
      warnings.push('Dấu ngoặc nhọn { } trong công thức LaTeX chưa cân đối');
      break;
    }
  }

  return warnings;
}

export function auditParsedQuestions(
  questions: ParsedDocxQuestion[],
  options?: {
    declaredTotalScore?: number | null;
    extraAiFindings?: {
      duplicateWarnings?: string[];
      missingDataWarnings?: string[];
      formulaWarnings?: string[];
      scoreWarnings?: string[];
    };
  }
): {
  auditedQuestions: ParsedDocxQuestion[];
  report: QuestionBankAuditReport;
} {
  const issues: QuestionBankAuditIssue[] = [];
  const reasonsByIdx = new Map<number, string[]>();

  const addReason = (qIdx: number, reason: string) => {
    const arr = reasonsByIdx.get(qIdx) || [];
    if (!arr.includes(reason)) arr.push(reason);
    reasonsByIdx.set(qIdx, arr);
  };

  // Seed existing AI/parser reasons (excluding previous auto-audit duplicates so re-running is idempotent)
  questions.forEach((q, idx) => {
    (q.reviewReasons || []).forEach((r) => addReason(idx, r));
  });

  // 1. Duplicate question detection
  const seenNormalized = new Map<string, number>();
  let duplicateCount = 0;
  questions.forEach((q, idx) => {
    const normPrompt = normalizeCompareText(q.prompt || '');
    const optKey =
      q.type === 'mcq' && q.options
        ? q.options.map((o) => normalizeCompareText(o)).join('|')
        : '';
    const fullKey = `${normPrompt}::${optKey}`;
    if (normPrompt.length >= 16) {
      const prevIdx = seenNormalized.get(fullKey);
      if (prevIdx !== undefined) {
        duplicateCount++;
        const msg = `Câu ${q.index} có nội dung trùng lặp với Câu ${questions[prevIdx].index}`;
        issues.push({
          category: 'duplicate',
          severity: 'warning',
          questionIndices: [questions[prevIdx].index, q.index],
          message: msg,
        });
        addReason(prevIdx, `Trùng lặp nội dung với Câu ${q.index}`);
        addReason(idx, `Trùng lặp nội dung với Câu ${questions[prevIdx].index}`);
      } else {
        seenNormalized.set(fullKey, idx);
      }
    }
  });

  // 2. Per-question missing data, answer key, and formula integrity checks
  let missingDataCount = 0;
  let formulaWarningCount = 0;

  questions.forEach((q, idx) => {
    if (!q.prompt || q.prompt.trim().length < 5 || /^Câu hỏi \d+$/i.test(q.prompt.trim())) {
      missingDataCount++;
      addReason(idx, 'Thiếu nội dung đề bài hoặc đề bài quá ngắn');
      issues.push({
        category: 'missing_data',
        severity: 'error',
        questionIndices: [q.index],
        message: `Câu ${q.index}: Thiếu nội dung đề bài hoặc bị cắt dữ kiện.`,
      });
    }

    if (!Number.isFinite(q.maxScore) || q.maxScore <= 0) {
      missingDataCount++;
      addReason(idx, 'Chưa xác định điểm số hợp lệ (> 0)');
      issues.push({
        category: 'score_mismatch',
        severity: 'error',
        questionIndices: [q.index],
        message: `Câu ${q.index}: Thiếu điểm số hợp lệ.`,
      });
    }

    if (q.answerSource === 'missing') {
      addReason(idx, 'Chưa xác định được đáp án từ file gốc');
      issues.push({
        category: 'answer_unconfirmed',
        severity: 'warning',
        questionIndices: [q.index],
        message: `Câu ${q.index}: Chưa xác định được đáp án chuẩn trong tài liệu gốc — cần giáo viên kiểm tra.`,
      });
    }

    if (q.type === 'mcq') {
      const opts = q.options || [];
      const placeholderOrEmpty = opts.filter(
        (o) => !o.trim() || /^Phương án [ABCD]$/i.test(o.trim())
      ).length;
      if (opts.length < 4 || placeholderOrEmpty > 0) {
        missingDataCount++;
        addReason(idx, 'Thiếu đủ 4 phương án lựa chọn A, B, C, D');
        issues.push({
          category: 'missing_data',
          severity: 'error',
          questionIndices: [q.index],
          message: `Câu ${q.index}: Thiếu phương án lựa chọn (${placeholderOrEmpty > 0 ? 'còn ô mặc định' : `chỉ có ${opts.length} phương án`}).`,
        });
      } else {
        const uniqueOpts = new Set(opts.map((o) => normalizeCompareText(o)));
        if (uniqueOpts.size < opts.length) {
          addReason(idx, 'Có phương án lựa chọn A/B/C/D bị trùng nhau');
          issues.push({
            category: 'duplicate',
            severity: 'warning',
            questionIndices: [q.index],
            message: `Câu ${q.index}: Có phương án lựa chọn bị trùng nội dung.`,
          });
        }
      }
    } else if (q.type === 'true_false') {
      const sts = q.statements || [];
      const placeholderSts = sts.filter(
        (s) => !s.text.trim() || /^Nhận định [abcd]$|^Ý [abcd]$/i.test(s.text.trim())
      ).length;
      if (sts.length < 4 || placeholderSts > 0) {
        missingDataCount++;
        addReason(idx, 'Thiếu đủ 4 mệnh đề Đúng/Sai a, b, c, d');
        issues.push({
          category: 'missing_data',
          severity: 'error',
          questionIndices: [q.index],
          message: `Câu ${q.index}: Thiếu nội dung mệnh đề Đúng/Sai.`,
        });
      }
    } else if (q.type === 'short_answer') {
      if (!String(q.correctAnswer || '').trim()) {
        missingDataCount++;
        addReason(idx, 'Chưa có đáp án điền số / điền khuyết');
        issues.push({
          category: 'answer_unconfirmed',
          severity: 'warning',
          questionIndices: [q.index],
          message: `Câu ${q.index}: Chưa có đáp án cho câu ${q.questionFormat === 'fill_blank' ? 'điền khuyết' : 'trả lời ngắn'}.`,
        });
      }
    } else if (q.type === 'essay') {
      if (!String(q.explanation || '').trim() && !String(q.correctAnswer || '').trim()) {
        addReason(idx, 'Câu tự luận chưa có hướng dẫn chấm / barem');
        issues.push({
          category: 'missing_data',
          severity: 'warning',
          questionIndices: [q.index],
          message: `Câu ${q.index}: Câu tự luận chưa có đáp án / hướng dẫn chấm.`,
        });
      }
    }

    // Formula checks across prompt, options, statements, explanation
    const textCorpus = [
      q.prompt || '',
      ...(q.options || []),
      ...(q.statements || []).map((s) => s.text),
      q.explanation || '',
    ].join('\n');
    const formulaProblems = checkFormulaIntegrity(textCorpus);
    if (formulaProblems.length > 0) {
      formulaWarningCount++;
      formulaProblems.forEach((fp) => addReason(idx, fp));
      issues.push({
        category: 'formula',
        severity: 'warning',
        questionIndices: [q.index],
        message: `Câu ${q.index}: ${formulaProblems.join('; ')}.`,
      });
    }
  });

  // 3. Total score consistency check
  const computedTotalScore = Number(
    questions.reduce((acc, q) => acc + Number(q.maxScore || 0), 0).toFixed(2)
  );
  const declaredTotalScore =
    options?.declaredTotalScore !== undefined && options.declaredTotalScore !== null
      ? Number(options.declaredTotalScore.toFixed(2))
      : null;

  let hasScoreMismatch = false;
  if (declaredTotalScore !== null && Math.abs(computedTotalScore - declaredTotalScore) > 0.01) {
    hasScoreMismatch = true;
    issues.push({
      category: 'score_mismatch',
      severity: 'error',
      questionIndices: [],
      message: `Sai lệch tổng điểm: Tổng điểm các câu là ${computedTotalScore} điểm, khác với thang điểm ghi trên đề (${declaredTotalScore} điểm).`,
    });
  } else if (
    declaredTotalScore === null &&
    questions.length >= 4 &&
    Math.abs(computedTotalScore - 10) > 0.01
  ) {
    hasScoreMismatch = true;
    issues.push({
      category: 'score_mismatch',
      severity: 'warning',
      questionIndices: [],
      message: `Tổng điểm hiện tại của ${questions.length} câu là ${computedTotalScore} điểm (khác mốc 10 điểm chuẩn). Giáo viên vui lòng kiểm tra lại điểm từng câu.`,
    });
  }

  // Merge optional AI-detected global audit warnings
  const extra = options?.extraAiFindings;
  if (extra) {
    for (const msg of extra.duplicateWarnings || []) {
      if (msg && !issues.some((i) => i.message === msg)) {
        issues.push({ category: 'duplicate', severity: 'warning', questionIndices: [], message: msg });
      }
    }
    for (const msg of extra.missingDataWarnings || []) {
      if (msg && !issues.some((i) => i.message === msg)) {
        issues.push({ category: 'missing_data', severity: 'warning', questionIndices: [], message: msg });
      }
    }
    for (const msg of extra.formulaWarnings || []) {
      if (msg && !issues.some((i) => i.message === msg)) {
        issues.push({ category: 'formula', severity: 'warning', questionIndices: [], message: msg });
      }
    }
    for (const msg of extra.scoreWarnings || []) {
      if (msg && !issues.some((i) => i.message === msg)) {
        issues.push({ category: 'score_mismatch', severity: 'warning', questionIndices: [], message: msg });
      }
    }
  }

  const auditedQuestions: ParsedDocxQuestion[] = questions.map((q, idx) => {
    const reasons = reasonsByIdx.get(idx) || [];
    const needsReview = Boolean(q.needsReview) || reasons.length > 0;
    return {
      ...q,
      needsReview,
      reviewReasons: reasons,
    };
  });

  const needsReviewCount = auditedQuestions.filter((q) => q.needsReview).length;

  return {
    auditedQuestions,
    report: {
      status: issues.length === 0 && needsReviewCount === 0 ? 'passed' : 'needs_review',
      declaredTotalScore,
      computedTotalScore,
      hasScoreMismatch,
      duplicateCount,
      missingDataCount,
      formulaWarningCount,
      needsReviewCount,
      issues,
    },
  };
}

export interface QuestionBankExportPayload {
  schemaVersion: string;
  exportedAt: string;
  metadata: {
    title: string;
    subject: string;
    grade: string;
    durationMinutes: number;
    questionCount: number;
    declaredTotalScore: number | null;
    computedTotalScore: number;
    sourceFileName: string;
  };
  auditSummary: QuestionBankAuditReport;
  questions: Array<{
    id: string;
    index: number;
    type: ParsedDocxQuestion['type'];
    questionFormat: BankQuestionFormat;
    questionTypeLabel: string;
    topic: string;
    cognitiveLevel: CognitiveLevel;
    cognitiveLevelLabel: string;
    prompt: string;
    maxScore: number;
    options?: string[];
    correctOption?: number;
    statements?: Array<{ label: string; text: string; isTrue: boolean }>;
    correctAnswer: string;
    explanation: string;
    images: string[];
    explanationImages: string[];
    answerSource: ParsedDocxQuestion['answerSource'];
    needsReview: boolean;
    reviewReasons: string[];
  }>;
}

export function buildQuestionBankJson(params: {
  title: string;
  subject: string;
  grade: string;
  durationMinutes: number;
  sourceFileName: string;
  questions: ParsedDocxQuestion[];
  auditReport: QuestionBankAuditReport;
}): QuestionBankExportPayload {
  const letters = ['A', 'B', 'C', 'D'];
  const tfLabels = ['a', 'b', 'c', 'd'];

  const exportedQuestions = params.questions.map((q, idx) => {
    const format: BankQuestionFormat =
      q.questionFormat ||
      (q.type === 'true_false'
        ? 'true_false'
        : q.type === 'short_answer'
          ? 'short_answer'
          : q.type === 'essay'
            ? 'essay'
            : 'mcq');
    const level: CognitiveLevel = q.cognitiveLevel || 'chua_xac_dinh';

    let resolvedAnswer = q.correctAnswer || '';
    if (q.type === 'mcq') {
      const optIdx = typeof q.correctOption === 'number' ? q.correctOption : 0;
      resolvedAnswer = `${letters[optIdx] || 'A'}. ${q.options?.[optIdx] || ''}`.trim();
    } else if (q.type === 'true_false') {
      resolvedAnswer = (q.statements || [])
        .map((st, sIdx) => `${tfLabels[sIdx] || String(sIdx + 1)}) ${st.isTrue ? 'Đúng' : 'Sai'}`)
        .join(' | ');
    }

    return {
      id: `Q${String(idx + 1).padStart(2, '0')}`,
      index: idx + 1,
      type: q.type,
      questionFormat: format,
      questionTypeLabel: QUESTION_FORMAT_LABEL[format],
      topic: (q.topic || '').trim() || 'Chưa phân loại',
      cognitiveLevel: level,
      cognitiveLevelLabel: COGNITIVE_LEVEL_LABEL[level],
      prompt: q.prompt,
      maxScore: Number(q.maxScore || 0),
      ...(q.type === 'mcq' && q.options
        ? {
            options: q.options,
            correctOption: q.correctOption ?? 0,
          }
        : {}),
      ...(q.type === 'true_false' && q.statements
        ? {
            statements: q.statements.map((st, sIdx) => ({
              label: tfLabels[sIdx] || String(sIdx + 1),
              text: st.text,
              isTrue: Boolean(st.isTrue),
            })),
          }
        : {}),
      correctAnswer: resolvedAnswer,
      explanation: q.explanation || '',
      images: q.imageUrls || [],
      explanationImages: q.explanationImageUrls || [],
      answerSource: q.answerSource || 'missing',
      needsReview: Boolean(q.needsReview),
      reviewReasons: q.reviewReasons || [],
    };
  });

  return {
    schemaVersion: '1.0',
    exportedAt: new Date().toISOString(),
    metadata: {
      title: params.title.trim() || 'Đề kiểm tra số hóa',
      subject: params.subject.trim() || 'Tổng hợp',
      grade: params.grade.trim() || 'Chưa xác định',
      durationMinutes: params.durationMinutes || 45,
      questionCount: exportedQuestions.length,
      declaredTotalScore: params.auditReport.declaredTotalScore,
      computedTotalScore: params.auditReport.computedTotalScore,
      sourceFileName: params.sourceFileName || '',
    },
    auditSummary: params.auditReport,
    questions: exportedQuestions,
  };
}
