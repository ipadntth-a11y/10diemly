import type {
  BankQuestionFormat,
  CognitiveLevel,
  QuestionType,
  ReferenceDifficulty,
  ReferenceQuestionItem,
} from '../types';
import type { ParsedDocxQuestion } from './docxParser';

export interface ImportedJsonExamPayload {
  title: string;
  subject: string;
  grade: string;
  examCode?: string;
  durationMinutes: number;
  shuffleQuestions?: boolean;
  shuffleOptions?: boolean;
  activeQuestionCount?: number;
  questions: ParsedDocxQuestion[];
  warnings: string[];
}

function normalizeCognitiveLevel(raw: unknown): CognitiveLevel {
  const s = String(raw ?? '').trim().toLowerCase();
  if (s === 'nhan_biet' || s.includes('nhận biết')) return 'nhan_biet';
  if (s === 'thong_hieu' || s.includes('thông hiểu')) return 'thong_hieu';
  if (s === 'van_dung_cao' || s.includes('vận dụng cao')) return 'van_dung_cao';
  if (s === 'van_dung' || s.includes('vận dụng')) return 'van_dung';
  return 'chua_xac_dinh';
}

function normalizeQuestionTypeAndFormat(
  rawType: unknown,
  rawFormat: unknown
): { type: QuestionType; questionFormat: BankQuestionFormat } {
  const f = String(rawFormat ?? '').trim().toLowerCase();
  const t = String(rawType ?? '').trim().toLowerCase();

  if (f === 'fill_blank' || t === 'fill_blank' || t.includes('điền khuyết')) {
    return { type: 'short_answer', questionFormat: 'fill_blank' };
  }
  if (
    t === 'true_false' ||
    f === 'true_false' ||
    t === 'tf' ||
    t.includes('đúng/sai') ||
    t.includes('đúng sai')
  ) {
    return { type: 'true_false', questionFormat: 'true_false' };
  }
  if (
    t === 'short_answer' ||
    f === 'short_answer' ||
    t === 'short' ||
    t.includes('trả lời ngắn')
  ) {
    return { type: 'short_answer', questionFormat: 'short_answer' };
  }
  if (t === 'essay' || f === 'essay' || t.includes('tự luận')) {
    return { type: 'essay', questionFormat: 'essay' };
  }
  return { type: 'mcq', questionFormat: 'mcq' };
}

function parseMcqCorrectOption(item: Record<string, unknown>, options: string[]): number {
  if (
    typeof item.correctOption === 'number' &&
    Number.isInteger(item.correctOption) &&
    item.correctOption >= 0 &&
    item.correctOption < Math.max(4, options.length)
  ) {
    return item.correctOption;
  }

  const rawAns = String(item.correctAnswer ?? item.dapAn ?? item.answer ?? '').trim();
  if (rawAns) {
    const letterMatch = rawAns.match(/^([A-Da-d])(?:[.):\s]|$)/);
    if (letterMatch) {
      const idx = 'ABCD'.indexOf(letterMatch[1].toUpperCase());
      if (idx >= 0) return idx;
    }
    const exactMatch = options.findIndex(
      (opt) => opt.trim().toLowerCase() === rawAns.toLowerCase()
    );
    if (exactMatch >= 0) return exactMatch;
  }

  return 0;
}

export function parseExamJsonText(rawText: string): ImportedJsonExamPayload {
  const cleanedText = rawText.trim().replace(/^\uFEFF/, '');
  if (!cleanedText) {
    throw new Error('Dữ liệu JSON đang trống. Vui lòng dán hoặc chọn tệp .json hợp lệ.');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleanedText);
  } catch {
    throw new Error('Không thể giải mã JSON. Vui lòng kiểm tra dấu ngoặc, dấu phẩy và cú pháp JSON.');
  }

  const warnings: string[] = [];
  let metaObj: Record<string, unknown> = {};
  let rawList: unknown[] = [];

  if (Array.isArray(parsed)) {
    rawList = parsed;
  } else if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    metaObj =
      obj.metadata && typeof obj.metadata === 'object'
        ? (obj.metadata as Record<string, unknown>)
        : obj;
    if (Array.isArray(obj.questions)) {
      rawList = obj.questions;
    } else if (Array.isArray(obj.items)) {
      rawList = obj.items;
    } else if (Array.isArray(obj.data)) {
      rawList = obj.data;
    } else if (Array.isArray(obj.exams) && obj.exams.length > 0 && typeof obj.exams[0] === 'object') {
      // Also support importing the first exam from a Backup JSON export
      const firstExam = obj.exams[0] as Record<string, unknown>;
      metaObj = firstExam;
      if (Array.isArray(firstExam.questions)) {
        rawList = firstExam.questions;
      }
    }
  }

  if (!Array.isArray(rawList) || rawList.length === 0) {
    throw new Error(
      'Không tìm thấy mảng câu hỏi ("questions" hoặc "items") có dữ liệu trong tệp JSON.'
    );
  }

  const questions: ParsedDocxQuestion[] = rawList
    .slice(0, 100)
    .map((entry, idx): ParsedDocxQuestion => {
      const item =
        entry && typeof entry === 'object' ? (entry as Record<string, unknown>) : {};
      const { type, questionFormat } = normalizeQuestionTypeAndFormat(
        item.type ?? item.dangCauHoi,
        item.questionFormat ?? item.format
      );

      const prompt = String(
        item.prompt ?? item.noiDung ?? item.question ?? item.title ?? ''
      ).trim();
      const explanation = String(
        item.explanation ?? item.loiGiai ?? item.giaiThich ?? ''
      ).trim();
      const topic = String(
        item.topic ?? item.topicTag ?? item.chuyenDe ?? ''
      ).trim();
      const skillTag = String(
        item.skillTag ?? item.dangBai ?? item.kyNang ?? item.skill ?? ''
      ).trim();
      const cognitiveLevel = normalizeCognitiveLevel(
        item.cognitiveLevel ?? item.difficulty ?? item.mucDo
      );

      const rawMaxScore = Number(item.maxScore ?? item.diem ?? item.score);
      const defaultScore =
        type === 'true_false' || type === 'essay'
          ? 1.0
          : type === 'short_answer'
            ? 0.5
            : 0.25;
      const maxScore =
        Number.isFinite(rawMaxScore) && rawMaxScore > 0
          ? Number(rawMaxScore.toFixed(2))
          : defaultScore;

      const rawImages = Array.isArray(item.imageUrls)
        ? item.imageUrls
        : Array.isArray(item.images)
          ? item.images
          : [];
      const imageUrls = rawImages
        .filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
        .slice(0, 5);

      const rawExpImages = Array.isArray(item.explanationImageUrls)
        ? item.explanationImageUrls
        : Array.isArray(item.explanationImages)
          ? item.explanationImages
          : [];
      const explanationImageUrls = rawExpImages
        .filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
        .slice(0, 4);

      const base: ParsedDocxQuestion = {
        id: String(item.id || `q_json_${Date.now().toString(36)}_${idx + 1}`),
        index: idx + 1,
        type,
        questionFormat,
        prompt: prompt || `Câu ${idx + 1}`,
        maxScore,
        explanation,
        ...(topic ? { topic } : {}),
        ...(skillTag ? { skillTag } : {}),
        cognitiveLevel,
        ...(imageUrls.length > 0 ? { imageUrls } : {}),
        ...(explanationImageUrls.length > 0 ? { explanationImageUrls } : {}),
        answerSource: 'explicit',
        needsReview: !prompt,
        reviewReasons: !prompt ? ['Thiếu nội dung câu hỏi trong JSON'] : [],
      };

      if (type === 'mcq') {
        const rawOpts = Array.isArray(item.options)
          ? item.options
          : Array.isArray(item.phuongAn)
            ? item.phuongAn
            : [];
        const options = [0, 1, 2, 3].map((i) =>
          String(rawOpts[i] ?? `Phương án ${'ABCD'[i]}`).trim()
        );
        base.options = options;
        base.correctOption = parseMcqCorrectOption(item, options);
      } else if (type === 'true_false') {
        const rawSts = Array.isArray(item.statements) ? item.statements : [];
        const letters = ['a', 'b', 'c', 'd'];
        base.statements = [0, 1, 2, 3].map((i) => {
          const st =
            rawSts[i] && typeof rawSts[i] === 'object'
              ? (rawSts[i] as Record<string, unknown>)
              : {};
          return {
            text: String(st.text ?? `Nhận định ${letters[i]}`).trim(),
            isTrue: Boolean(st.isTrue),
          };
        });
      } else {
        base.correctAnswer = String(
          item.correctAnswer ?? item.dapAn ?? item.answer ?? ''
        ).trim();
      }

      return base;
    });

  if (rawList.length > 100) {
    warnings.push(`Tệp JSON có ${rawList.length} câu — hệ thống lấy tối đa 100 câu đầu tiên.`);
  }

  const durationNum = Number(metaObj.durationMinutes ?? metaObj.thoiLuong ?? 45);
  const rawLimit = Number(metaObj.activeQuestionCount ?? metaObj.questionLimit);

  return {
    title: String(metaObj.title ?? metaObj.tenDe ?? 'Đề thi nhập từ JSON').trim(),
    subject: String(metaObj.subject ?? metaObj.monHoc ?? 'Vật lí').trim(),
    grade: String(metaObj.grade ?? metaObj.lop ?? 'Lớp 12').trim(),
    examCode:
      typeof metaObj.examCode === 'string' && metaObj.examCode.trim()
        ? metaObj.examCode.trim().toUpperCase()
        : undefined,
    durationMinutes:
      Number.isFinite(durationNum) && durationNum >= 1 && durationNum <= 300
        ? Math.round(durationNum)
        : 45,
    shuffleQuestions: Boolean(metaObj.shuffleQuestions),
    shuffleOptions: Boolean(metaObj.shuffleOptions),
    activeQuestionCount:
      Number.isFinite(rawLimit) && rawLimit >= 1 && rawLimit <= questions.length
        ? Math.round(rawLimit)
        : undefined,
    questions,
    warnings,
  };
}

export function referenceItemToExamQuestion(
  item: ReferenceQuestionItem,
  nextIndex: number
): ParsedDocxQuestion {
  const cognitiveLevel: CognitiveLevel =
    item.difficulty === 'nhan_biet' ||
    item.difficulty === 'thong_hieu' ||
    item.difficulty === 'van_dung'
      ? item.difficulty
      : 'thong_hieu';
  const defaultScore =
    item.type === 'true_false' || item.type === 'essay'
      ? 1.0
      : item.type === 'short_answer'
        ? 0.5
        : 0.25;

  return {
    id: `q_bank_${Date.now().toString(36)}_${nextIndex}_${Math.random().toString(36).slice(2, 5)}`,
    index: nextIndex,
    type: item.type,
    questionFormat:
      item.type === 'true_false'
        ? 'true_false'
        : item.type === 'short_answer'
          ? 'short_answer'
          : item.type === 'essay'
            ? 'essay'
            : 'mcq',
    prompt: item.prompt,
    maxScore: defaultScore,
    ...(item.options ? { options: [...item.options] } : {}),
    ...(typeof item.correctOption === 'number' ? { correctOption: item.correctOption } : {}),
    ...(item.statements ? { statements: item.statements.map((s) => ({ ...s })) } : {}),
    ...(item.correctAnswer ? { correctAnswer: item.correctAnswer } : {}),
    explanation: item.explanation || '',
    topic: item.topicTag || undefined,
    cognitiveLevel,
    answerSource: 'explicit',
    needsReview: false,
    reviewReasons: [],
  };
}

export function parsedQuestionsToReferenceItems(
  questions: ParsedDocxQuestion[],
  defaultTopic: string
): ReferenceQuestionItem[] {
  return questions.slice(0, 80).map((q, idx) => {
    const diff: ReferenceDifficulty =
      q.cognitiveLevel === 'nhan_biet'
        ? 'nhan_biet'
        : q.cognitiveLevel === 'van_dung' || q.cognitiveLevel === 'van_dung_cao'
          ? 'van_dung'
          : 'thong_hieu';
    return {
      id: `ref_json_${Date.now().toString(36)}_${idx + 1}`,
      type: q.type,
      topicTag: (q.topic || defaultTopic || 'Kiến thức trọng tâm').slice(0, 80),
      difficulty: diff,
      prompt: q.prompt,
      ...(q.type === 'mcq' && q.options
        ? { options: q.options.slice(0, 4), correctOption: q.correctOption ?? 0 }
        : {}),
      ...(q.type === 'true_false' && q.statements
        ? { statements: q.statements.slice(0, 4).map((s) => ({ ...s })) }
        : {}),
      ...(q.type !== 'mcq' && q.type !== 'true_false' && q.correctAnswer
        ? { correctAnswer: q.correctAnswer }
        : {}),
      explanation: q.explanation || '',
    };
  });
}
