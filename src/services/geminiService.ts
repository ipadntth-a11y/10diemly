import type {
  PracticeQuestion,
  RemedialPracticeData,
} from '../components/RemedialPracticePanel';
import type {
  BankQuestionFormat,
  CognitiveLevel,
  EssayCriterionResult,
  ExamQuestion,
  ReferenceDifficulty,
  ReferenceQuestionItem,
} from '../types';
import { sanitizeConciseRemark } from '../utils/formatters';
import type { ReferenceContextPayload } from './referenceBankService';

const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';
const DEFAULT_FETCH_TIMEOUT_MS = 60_000;

const SchemaType = {
  OBJECT: 'OBJECT',
  STRING: 'STRING',
  NUMBER: 'NUMBER',
  INTEGER: 'INTEGER',
  BOOLEAN: 'BOOLEAN',
  ARRAY: 'ARRAY',
} as const;

type GeminiPart =
  | { text: string }
  | { inlineData: { mimeType: string; data: string } };

export interface AiLaneAttribution {
  provider: string;
  model: string;
  laneLabel: string;
}

function getGeminiConfig(): { apiKey: string; model: string } {
  const env = (import.meta.env ?? {}) as Record<string, string | undefined>;
  const primaryKey = String(env.VITE_GEMINI_API_KEY ?? '').trim();
  const extraKeys = String(env.VITE_GEMINI_API_KEYS ?? '')
    .split(/[\s,;]+/)
    .map((k) => k.trim())
    .filter(Boolean);

  const apiKey = primaryKey || extraKeys[0] || '';
  if (!apiKey) {
    throw new Error(
      'Chưa cấu hình khóa VITE_GEMINI_API_KEY trong biến môi trường để gọi trực tiếp Gemini API.'
    );
  }

  const configuredModel = String(env.VITE_GEMINI_MODEL ?? '').trim();
  const model = configuredModel || DEFAULT_GEMINI_MODEL;

  return { apiKey, model };
}

function buildGeminiEndpoint(model: string, apiKey: string): string {
  return `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseAiJson<T = Record<string, unknown>>(rawText: string | undefined): T {
  const trimmed = (rawText ?? '{}').trim();
  const stripped = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  if (!stripped) return {} as T;
  try {
    return JSON.parse(stripped) as T;
  } catch {
    const firstBrace = stripped.indexOf('{');
    const lastBrace = stripped.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(stripped.slice(firstBrace, lastBrace + 1)) as T;
    }
    throw new Error('Phản hồi từ Gemini không đúng định dạng JSON hợp lệ.');
  }
}

async function resolveImageSourceToInlineData(
  source: string
): Promise<{ mimeType: string; data: string } | null> {
  const raw = String(source || '').trim();
  if (!raw) return null;

  const dataUrlMatch = raw.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (dataUrlMatch) {
    return { mimeType: dataUrlMatch[1], data: dataUrlMatch[2] };
  }

  if (/^https?:\/\//i.test(raw)) {
    try {
      const resp = await fetch(raw);
      if (!resp.ok) return null;
      const blob = await resp.blob();
      const mimeType = blob.type || 'image/jpeg';
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Không thể đọc dữ liệu ảnh.'));
        reader.readAsDataURL(blob);
      });
      const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
      if (match) {
        return { mimeType: match[1] || mimeType, data: match[2] };
      }
      return null;
    } catch {
      return null;
    }
  }

  return { mimeType: 'image/jpeg', data: raw };
}

async function callGeminiDirect(params: {
  parts: GeminiPart[];
  generationConfig?: Record<string, unknown>;
  timeoutMs?: number;
}): Promise<{ text: string; model: string }> {
  const { apiKey, model } = getGeminiConfig();
  const url = buildGeminiEndpoint(model, apiKey);

  const controller = new AbortController();
  const timer = window.setTimeout(
    () => controller.abort(),
    params.timeoutMs ?? DEFAULT_FETCH_TIMEOUT_MS
  );

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: params.parts }],
        generationConfig: params.generationConfig ?? {
          responseMimeType: 'application/json',
        },
      }),
      signal: controller.signal,
    });

    const data = (await response.json().catch(() => ({}))) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
        finishReason?: string;
      }>;
      error?: { message?: string; status?: string; code?: number };
    };

    if (!response.ok) {
      const errMsg = data?.error?.message || `HTTP ${response.status}`;
      if (response.status === 404) {
        throw new Error(
          `Không tìm thấy model Gemini "${model}" (404): ${errMsg}`
        );
      }
      if (response.status === 401 || response.status === 403) {
        throw new Error(
          `Khóa VITE_GEMINI_API_KEY không hợp lệ hoặc chưa cấp quyền (${response.status}): ${errMsg}`
        );
      }
      if (response.status === 429) {
        throw new Error(
          `Gemini API đang tạm giới hạn tần suất (429): ${errMsg}`
        );
      }
      throw new Error(`Lỗi Gemini API (${response.status}): ${errMsg}`);
    }

    const text = (data?.candidates?.[0]?.content?.parts || [])
      .map((p) => (typeof p?.text === 'string' ? p.text : ''))
      .join('');

    if (!text.trim()) {
      throw new Error('Gemini API trả về phản hồi trống.');
    }

    return { text, model };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error(
        'Kết nối Gemini API vượt quá thời gian chờ. Vui lòng thử lại sau giây lát.'
      );
    }
    throw err instanceof Error ? err : new Error(String(err));
  } finally {
    window.clearTimeout(timer);
  }
}

async function callGeminiDirectJson<T>(
  prompt: string,
  extraParts: GeminiPart[] = [],
  responseSchema?: Record<string, unknown>,
  timeoutMs?: number
): Promise<{ parsed: T; model: string }> {
  const { text, model } = await callGeminiDirect({
    parts: [...extraParts, { text: prompt }],
    generationConfig: {
      responseMimeType: 'application/json',
      ...(responseSchema ? { responseSchema } : {}),
    },
    timeoutMs,
  });
  return {
    parsed: parseAiJson<T>(text),
    model,
  };
}

// 1. Analyze student performance across every question & response time
export interface AnalyzeStudentInput {
  studentName: string;
  examTitle: string;
  totalScore: number;
  maxScore: number;
  durationSeconds: number;
  violationCount: number;
  preferredSlot?: number;
  effortSummary?: {
    level: string;
    riskScore: number;
    reasons: string[];
  };
  questionSummaries: Array<{
    questionNumber: number;
    type: string;
    promptSnippet: string;
    timeSpentSeconds: number;
    classAvgSeconds: number;
    classCorrectPct: number;
    score: number;
    maxScore: number;
    isCorrect: boolean;
    suspectedFastGuess: boolean;
  }>;
}

export interface AnalyzeStudentOutput {
  analysis: string;
  suggestedComment: string;
  analyzedBy?: AiLaneAttribution;
}

export async function analyzeStudentWithAi(
  input: AnalyzeStudentInput
): Promise<AnalyzeStudentOutput> {
  if (!input.studentName || !input.examTitle || !Array.isArray(input.questionSummaries)) {
    throw new Error('Thiếu dữ liệu bài làm để phân tích.');
  }

  const minutes = Math.floor((input.durationSeconds || 0) / 60);
  const seconds = (input.durationSeconds || 0) % 60;
  const effortNote = input.effortSummary
    ? `Đánh giá mức độ tập trung: ${input.effortSummary.level} (${input.effortSummary.reasons.join('; ')}).`
    : '';

  const prompt = `Bạn là giáo viên THPT đang phân tích kết quả làm bài của học sinh "${input.studentName}" cho đề "${input.examTitle}".
Thông tin tổng quan:
- Điểm số: ${input.totalScore}/${input.maxScore}
- Thời gian làm bài: ${minutes} phút ${seconds} giây
- Số lần vi phạm rời màn hình: ${input.violationCount}
${effortNote}

Chi tiết từng câu hỏi:
${JSON.stringify(input.questionSummaries.slice(0, 60))}

Yêu cầu trả về ĐÚNG 1 JSON object gồm:
- "analysis": Phân tích ngắn gọn, rõ ràng bằng tiếng Việt (3-4 gạch đầu dòng về điểm mạnh, phần kiến thức cần củng cố và tốc độ làm bài).
- "suggestedComment": Lời phê ngắn gọn 1-2 câu (tối đa 180 ký tự, văn phong sư phạm tích cực, không dùng ký hiệu markdown hay LaTeX).`;

  const { parsed, model } = await callGeminiDirectJson<{
    analysis?: string;
    suggestedComment?: string;
  }>(prompt, [], {
    type: SchemaType.OBJECT,
    properties: {
      analysis: { type: SchemaType.STRING },
      suggestedComment: { type: SchemaType.STRING },
    },
    required: ['analysis', 'suggestedComment'],
  });

  return {
    analysis: String(parsed.analysis || '').trim(),
    suggestedComment: sanitizeConciseRemark(parsed.suggestedComment || '', 195),
    analyzedBy: {
      provider: 'Google Gemini',
      model,
      laneLabel: `Gemini (${model})`,
    },
  };
}

// 2. Grade essay / short-answer responses (supports text AND 1-2 student photos + teacher barem)
export interface GradeEssayItemInput {
  questionId: string;
  questionIndex?: number;
  isSharedMultiQuestionImage?: boolean;
  prompt: string;
  barem?: string;
  correctAnswer?: string;
  explanation?: string;
  studentAnswer?: string;
  imageBase64?: string;
  imageMimeType?: string;
  imageDataUrl?: string;
  imageUrls?: string[];
  maxScore: number;
}

export interface GradeEssayInput {
  studentName: string;
  examTitle?: string;
  customBarem?: string;
  preferredSlot?: number;
  items: GradeEssayItemInput[];
}

export interface GradeEssayItemResult {
  questionId: string;
  proposedScore: number;
  recognizedText: string;
  feedback: string;
  shortSummary?: string;
  breakdown: EssayCriterionResult[];
}

export interface GradeEssayOutput {
  results: GradeEssayItemResult[];
  overallNote: string;
  gradedBy?: AiLaneAttribution;
  failedQuestionIds?: string[];
}

async function collectEssayItemImages(
  item: GradeEssayItemInput
): Promise<Array<{ mimeType: string; data: string }>> {
  const images: Array<{ mimeType: string; data: string }> = [];
  const seenData = new Set<string>();

  const pushUnique = (img: { mimeType: string; data: string } | null) => {
    if (!img || !img.data) return;
    const key = img.data.slice(0, 120);
    if (seenData.has(key)) return;
    seenData.add(key);
    images.push(img);
  };

  if (item.imageBase64) {
    pushUnique({
      mimeType: item.imageMimeType || 'image/jpeg',
      data: item.imageBase64,
    });
  }

  if (Array.isArray(item.imageUrls)) {
    for (const url of item.imageUrls) {
      if (images.length >= 2) break;
      pushUnique(await resolveImageSourceToInlineData(url));
    }
  }

  if (item.imageDataUrl && images.length === 0) {
    pushUnique(await resolveImageSourceToInlineData(item.imageDataUrl));
  }

  return images.slice(0, 2);
}

export async function gradeEssayWithAi(
  input: GradeEssayInput
): Promise<GradeEssayOutput> {
  if (!input.studentName || !Array.isArray(input.items) || input.items.length === 0) {
    throw new Error('Không có câu tự luận / ảnh bài làm để chấm.');
  }

  const results: GradeEssayItemResult[] = [];
  const failedQuestionIds: string[] = [];
  let firstError: unknown = null;
  let usedModel = getGeminiConfig().model;

  for (let idx = 0; idx < input.items.length; idx++) {
    if (idx > 0) {
      await sleep(300);
    }

    const item = input.items[idx];
    const maxS = Math.max(0.1, Number(item.maxScore || 1));
    const itemImages = await collectEssayItemImages(item);
    const studentText = String(item.studentAnswer || '').trim();
    const hasText = studentText.length > 0;

    if (itemImages.length === 0 && !hasText) {
      const q1 = Number((maxS * 0.25).toFixed(2));
      const q2 = Number((maxS * 0.25).toFixed(2));
      const q3 = Number((maxS * 0.25).toFixed(2));
      const q4 = Number((maxS - q1 - q2 - q3).toFixed(2));
      results.push({
        questionId: String(item.questionId),
        proposedScore: 0,
        recognizedText: '(Học sinh bỏ trống bài làm)',
        feedback: 'Học sinh chưa nhập bài làm hoặc chưa nộp ảnh cho câu này.',
        shortSummary: 'Chưa làm bài tự luận.',
        breakdown: [
          { criterion: 'Công thức / Phương pháp giải', score: 0, maxScore: q1, met: false },
          { criterion: 'Thay số & Biến đổi', score: 0, maxScore: q2, met: false },
          { criterion: 'Đáp số chính xác', score: 0, maxScore: q3, met: false },
          { criterion: 'Đơn vị & Kết luận', score: 0, maxScore: q4, met: false },
        ],
      });
      continue;
    }

    const baremText = [
      item.barem,
      input.customBarem,
      item.correctAnswer,
      item.explanation,
    ]
      .filter((v) => typeof v === 'string' && v.trim().length > 0)
      .join('\n');

    const sharedImageNote = item.isSharedMultiQuestionImage
      ? `\nLƯU Ý ẢNH CHỤP CHUNG NHIỀU CÂU: Chỉ đọc và chấm phần bài làm thuộc ${
          item.questionIndex ? `Câu ${item.questionIndex}` : 'câu hỏi này'
        }. Nếu trong ảnh không có phần bài làm cho câu này thì cho 0 điểm.`
      : '';

    const multiPhotoNote =
      itemImages.length > 1
        ? `\nLƯU Ý: Học sinh đã nộp ${itemImages.length} ảnh cho câu này, hãy đọc liên tục toàn bộ bài làm trên cả ${itemImages.length} ảnh.`
        : '';

    const parts: GeminiPart[] = itemImages.map((img) => ({
      inlineData: {
        mimeType: img.mimeType,
        data: img.data,
      },
    }));

    parts.push({
      text: `Bạn là giáo viên THPT chấm bài tự luận cho học sinh "${input.studentName}" trong đề "${
        input.examTitle || ''
      }".${sharedImageNote}${multiPhotoNote}

Thông tin câu hỏi & đáp án/barem của giáo viên:
- Câu: ${item.questionIndex ? `Câu ${item.questionIndex}` : item.questionId}
- Đề bài: ${item.prompt}
- Đáp án / Barem chuẩn của giáo viên:
${baremText || '(Chấm theo chuẩn 4 bước: Công thức/phương pháp, thay số/biến đổi, đáp số, đơn vị & kết luận)'}
- Bài làm gõ chữ của học sinh: ${hasText ? studentText : '(Không nhập chữ — đọc từ ảnh đính kèm)'}
- Thang điểm tối đa của câu: ${maxS}

Yêu cầu:
1. Đọc kỹ nội dung bài làm (cả chữ gõ và ảnh viết tay nếu có) để tóm tắt lại vào "recognizedText".
2. Đối chiếu từng bước với đáp án/barem của giáo viên để chấm điểm công tâm vào "breakdown" (tổng điểm các tiêu chí <= ${maxS}) và "proposedScore".
3. Viết nhận xét chi tiết vào "feedback" (chỉ rõ ý đúng, chỗ sai/thiếu) và nhận xét ngắn gọn 1 câu (<= 140 ký tự, không markdown/LaTeX) vào "shortSummary".
Trả về ĐÚNG 1 JSON object hợp lệ.`,
    });

    try {
      const { text, model } = await callGeminiDirect({
        parts,
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: SchemaType.OBJECT,
            properties: {
              recognizedText: { type: SchemaType.STRING },
              proposedScore: { type: SchemaType.NUMBER },
              feedback: { type: SchemaType.STRING },
              shortSummary: { type: SchemaType.STRING },
              breakdown: {
                type: SchemaType.ARRAY,
                items: {
                  type: SchemaType.OBJECT,
                  properties: {
                    criterion: { type: SchemaType.STRING },
                    score: { type: SchemaType.NUMBER },
                    maxScore: { type: SchemaType.NUMBER },
                    met: { type: SchemaType.BOOLEAN },
                  },
                  required: ['criterion', 'score', 'maxScore', 'met'],
                },
              },
            },
            required: [
              'recognizedText',
              'proposedScore',
              'feedback',
              'shortSummary',
              'breakdown',
            ],
          },
        },
      });
      usedModel = model;

      const parsed = parseAiJson<{
        recognizedText?: string;
        proposedScore?: number;
        feedback?: string;
        shortSummary?: string;
        breakdown?: EssayCriterionResult[];
      }>(text);

      const rawBreakdown = Array.isArray(parsed.breakdown) ? parsed.breakdown : [];
      const sumBreakdown = rawBreakdown.reduce(
        (sum, b) => sum + Number(b?.score || 0),
        0
      );
      const effectiveScore =
        rawBreakdown.length > 0 && Number.isFinite(sumBreakdown) && sumBreakdown >= 0
          ? sumBreakdown
          : Number(parsed.proposedScore || 0);
      const clampedScore = Math.min(Math.max(effectiveScore, 0), maxS);

      results.push({
        questionId: String(item.questionId),
        proposedScore: Number(clampedScore.toFixed(2)),
        recognizedText: String(parsed.recognizedText || ''),
        feedback: String(parsed.feedback || ''),
        shortSummary: sanitizeConciseRemark(
          parsed.shortSummary || parsed.feedback || '',
          155
        ),
        breakdown: rawBreakdown,
      });
    } catch (err) {
      failedQuestionIds.push(String(item.questionId));
      if (!firstError) firstError = err;
    }
  }

  if (results.length === 0 && firstError) {
    throw firstError instanceof Error ? firstError : new Error(String(firstError));
  }

  const overallNote =
    results.length === 1
      ? sanitizeConciseRemark(results[0].shortSummary || results[0].feedback, 195)
      : sanitizeConciseRemark(
          results
            .map((r) => r.shortSummary || r.feedback)
            .filter(Boolean)
            .slice(0, 2)
            .join(' '),
          195
        );

  return {
    results,
    overallNote,
    gradedBy: {
      provider: 'Google Gemini',
      model: usedModel,
      laneLabel: `Gemini (${usedModel})`,
    },
    ...(failedQuestionIds.length > 0 ? { failedQuestionIds } : {}),
  };
}

// 3. Standalone Photo Essay Grader
export interface GradePhotoInput {
  imageBase64: string;
  imageMimeType?: string;
  promptText?: string;
  rubricText?: string;
  maxScore?: number;
  preferredSlot?: number;
}

export interface GradePhotoOutput {
  recognizedText: string;
  score: number;
  breakdown: EssayCriterionResult[];
  strengths: string;
  mistakes: string;
  teacherComment: string;
  gradedBy?: AiLaneAttribution;
}

export async function gradePhotoWithAi(
  input: GradePhotoInput
): Promise<GradePhotoOutput> {
  if (!input.imageBase64) {
    throw new Error('Vui lòng chọn ảnh chụp bài làm để AI chấm.');
  }

  const maxS = Math.min(Math.max(Number(input.maxScore || 10), 0.25), 100);
  const { parsed, model } = await callGeminiDirectJson<{
    recognizedText?: string;
    score?: number;
    breakdown?: EssayCriterionResult[];
    strengths?: string;
    mistakes?: string;
    teacherComment?: string;
  }>(
    `Đọc ảnh bài làm tự luận viết tay và chấm theo barem trên thang điểm ${maxS}.
Đề bài: ${input.promptText || '(Tự nhận diện trong ảnh)'}
Barem / Đáp án giáo viên: ${
      input.rubricText || '(Công thức, thay số/đổi đơn vị, đáp số, đơn vị kết quả)'
    }
Trả về ĐÚNG 1 JSON object gồm: recognizedText, score, breakdown ([{criterion, score, maxScore, met}]), strengths, mistakes, teacherComment.`,
    [
      {
        inlineData: {
          mimeType: input.imageMimeType || 'image/jpeg',
          data: input.imageBase64,
        },
      },
    ],
    {
      type: SchemaType.OBJECT,
      properties: {
        recognizedText: { type: SchemaType.STRING },
        score: { type: SchemaType.NUMBER },
        breakdown: {
          type: SchemaType.ARRAY,
          items: {
            type: SchemaType.OBJECT,
            properties: {
              criterion: { type: SchemaType.STRING },
              score: { type: SchemaType.NUMBER },
              maxScore: { type: SchemaType.NUMBER },
              met: { type: SchemaType.BOOLEAN },
            },
            required: ['criterion', 'score', 'maxScore', 'met'],
          },
        },
        strengths: { type: SchemaType.STRING },
        mistakes: { type: SchemaType.STRING },
        teacherComment: { type: SchemaType.STRING },
      },
      required: [
        'recognizedText',
        'score',
        'breakdown',
        'strengths',
        'mistakes',
        'teacherComment',
      ],
    }
  );

  const rawBreakdown = Array.isArray(parsed.breakdown) ? parsed.breakdown : [];
  const sum = rawBreakdown.reduce((s, b) => s + Number(b?.score || 0), 0);
  const effectiveScore =
    rawBreakdown.length > 0 && Number.isFinite(sum) && sum >= 0
      ? sum
      : Number(parsed.score || 0);

  return {
    recognizedText: String(parsed.recognizedText || ''),
    score: Number(Math.min(Math.max(effectiveScore, 0), maxS).toFixed(2)),
    breakdown: rawBreakdown,
    strengths: String(parsed.strengths || ''),
    mistakes: String(parsed.mistakes || ''),
    teacherComment: sanitizeConciseRemark(parsed.teacherComment || '', 195),
    gradedBy: {
      provider: 'Google Gemini',
      model,
      laneLabel: `Gemini (${model})`,
    },
  };
}

// 4. Generate exam questions from topic/sample text
export interface GenerateExamInput {
  subject: string;
  topic: string;
  mcqCount?: number;
  tfCount?: number;
  shortCount?: number;
  essayCount?: number;
  referenceContext?: ReferenceContextPayload;
}

export interface GenerateExamOutput {
  title?: string;
  questions: Array<Partial<ExamQuestion>>;
}

export async function generateExamWithAi(
  input: GenerateExamInput
): Promise<GenerateExamOutput> {
  if (!input.subject?.trim() || !input.topic?.trim()) {
    throw new Error('Vui lòng nhập môn học và chủ đề đề thi.');
  }

  const totalMcq = Math.min(Math.max(Number(input.mcqCount ?? 4), 1), 12);
  const totalTf = Math.min(Math.max(Number(input.tfCount ?? 1), 0), 4);
  const totalShort = Math.min(Math.max(Number(input.shortCount ?? 1), 0), 4);
  const totalEssay = Math.min(Math.max(Number(input.essayCount ?? 1), 0), 4);

  const hasRef = Boolean(
    input.referenceContext &&
      ((input.referenceContext.knowledgeSnippets?.length ?? 0) > 0 ||
        (input.referenceContext.referenceItems?.length ?? 0) > 0)
  );

  const refBlock = hasRef
    ? `\n\nNGUỒN DỮ LIỆU CHUẨN DO GIÁO VIÊN CUNG CẤP (ƯU TIÊN THAM CHIẾU):
${
  (input.referenceContext?.knowledgeSnippets?.length ?? 0) > 0
    ? `Kiến thức trọng tâm:\n${input.referenceContext!.knowledgeSnippets!.join('\n\n')}\n`
    : ''
}${
        (input.referenceContext?.referenceItems?.length ?? 0) > 0
          ? `Câu hỏi mẫu chuẩn:\n${JSON.stringify(
              input.referenceContext!.referenceItems,
              null,
              2
            )}`
          : ''
      }`
    : '';

  const prompt = `Bạn là chuyên gia ra đề kiểm tra theo Chương trình GDPT 2018 của Việt Nam.
Hãy soạn bộ câu hỏi môn "${input.subject}" về chủ đề: "${input.topic}".
Số lượng yêu cầu:
- ${totalMcq} câu Trắc nghiệm 4 lựa chọn (type: "mcq", maxScore: 0.25, có 4 options A/B/C/D, correctOption là 0..3).
- ${totalTf} câu Đúng/Sai gồm 4 ý a, b, c, d (type: "true_false", maxScore: 1.0, có statements gồm 4 phần tử { text, isTrue }).
- ${totalShort} câu Trả lời ngắn điền số tối đa 4 ký tự (type: "short_answer", maxScore: 0.5, có correctAnswer).
- ${totalEssay} câu Tự luận (type: "essay", maxScore: 1.0, có explanation là hướng dẫn giải từng bước).
Tất cả công thức Toán/Lí/Hoá viết bằng LaTeX đặt trong $...$ hoặc $$...$$ (escape \\ đúng chuẩn JSON).${refBlock}
Trả về JSON { title, questions }.`;

  const { parsed } = await callGeminiDirectJson<{
    title?: string;
    questions?: Array<Partial<ExamQuestion>>;
  }>(prompt);

  return {
    title: parsed.title,
    questions: Array.isArray(parsed.questions) ? parsed.questions : [],
  };
}

// 5. AI-assisted Word (.docx) exam parser & QA cross-checker
export interface ParseWordExamInput {
  annotatedText: string;
  subjectHint?: string;
  gradeHint?: string;
  strictFidelity?: boolean;
}

export interface ParseWordExamOutput {
  title?: string;
  subject?: string;
  grade?: string;
  declaredTotalScore?: number | null;
  auditFindings?: {
    duplicateWarnings?: string[];
    missingDataWarnings?: string[];
    formulaWarnings?: string[];
    scoreWarnings?: string[];
  };
  questions: Array<
    Partial<ExamQuestion> & {
      questionFormat?: BankQuestionFormat;
      topic?: string;
      cognitiveLevel?: CognitiveLevel;
      answerSource?: 'underline' | 'explicit' | 'table' | 'missing';
      needsReview?: boolean;
      reviewReasons?: string[];
      imageIndices?: number[];
      explanationImageIndices?: number[];
    }
  >;
}

export async function parseWordExamWithAi(
  input: ParseWordExamInput
): Promise<ParseWordExamOutput> {
  if (!input.annotatedText || typeof input.annotatedText !== 'string') {
    throw new Error('Thiếu nội dung trích xuất từ file Word.');
  }

  const strict = input.strictFidelity !== false;
  const contextLine = [
    input.subjectHint?.trim() ? `Môn học gợi ý: "${input.subjectHint.trim()}"` : '',
    input.gradeHint?.trim() ? `Khối/Lớp gợi ý: "${input.gradeHint.trim()}"` : '',
  ]
    .filter(Boolean)
    .join(' | ');

  const prompt = `Chuyển tài liệu đề kiểm tra Word dưới đây thành ngân hàng câu hỏi JSON chuẩn.
${contextLine ? `Ngữ cảnh: ${contextLine}.\n` : ''}
Quy ước đầu vào: [U]...[/U] là đoạn gạch chân (đáp án đúng nếu có), [IMG_i] là vị trí ảnh i.
Nhận diện 5 dạng: mcq (0.25đ), true_false (1.0đ, 4 ý), short_answer (0.5đ), fill_blank -> type "short_answer" & questionFormat "fill_blank", essay (1.0đ hoặc theo đề).
Phân loại topic và cognitiveLevel ("nhan_biet"|"thong_hieu"|"van_dung"|"van_dung_cao"|"chua_xac_dinh").
${
  strict
    ? 'Chỉ trích xuất lời giải có sẵn trong tài liệu gốc vào "explanation", không tự sáng tác.'
    : 'Trích xuất lời giải từ tài liệu hoặc giải thích ngắn gọn bám sát đáp án.'
}
Đưa imageIndices và explanationImageIndices là mảng số nguyên, xoá thẻ [IMG_i] và [U][/U] khỏi văn bản đầu ra.
Trả về JSON { title, subject, grade, declaredTotalScore, auditFindings: { duplicateWarnings, missingDataWarnings, formulaWarnings, scoreWarnings }, questions }.

Nội dung Word:
${input.annotatedText.slice(0, 48_000)}`;

  const { parsed } = await callGeminiDirectJson<ParseWordExamOutput>(prompt);
  return {
    title: parsed.title,
    subject: parsed.subject,
    grade: parsed.grade,
    declaredTotalScore:
      typeof parsed.declaredTotalScore === 'number' &&
      Number.isFinite(parsed.declaredTotalScore)
        ? parsed.declaredTotalScore
        : null,
    auditFindings: parsed.auditFindings,
    questions: Array.isArray(parsed.questions) ? parsed.questions : [],
  };
}

// 6. Auto-generate step-by-step explanations strictly anchored to known answer keys
export interface ExplanationQuestionInput {
  id: string;
  index: number;
  type: string;
  prompt: string;
  options?: string[];
  correctOption?: number;
  statements?: { text: string; isTrue: boolean }[];
  correctAnswer?: string;
  explanation?: string;
}

export interface GenerateExplanationsInput {
  subject?: string;
  title?: string;
  overwriteAll?: boolean;
  questions: ExplanationQuestionInput[];
}

export interface GenerateExplanationsOutput {
  explanations: { id: string; explanation: string }[];
}

export async function generateExplanationsWithAi(
  input: GenerateExplanationsInput
): Promise<GenerateExplanationsOutput> {
  if (!Array.isArray(input.questions) || input.questions.length === 0) {
    throw new Error('Không có câu hỏi nào để tạo lời giải.');
  }

  const targets = input.questions.filter(
    (q) => input.overwriteAll || !String(q.explanation || '').trim()
  );
  if (targets.length === 0) {
    return { explanations: [] };
  }

  const collected: { id: string; explanation: string }[] = [];
  const BATCH_SIZE = 15;

  for (let start = 0; start < targets.length; start += BATCH_SIZE) {
    const batch = targets.slice(start, start + BATCH_SIZE).map((q) => {
      const optionLetters = ['A', 'B', 'C', 'D'];
      let answerSummary = '';
      if (q.type === 'mcq') {
        const optIdx = typeof q.correctOption === 'number' ? q.correctOption : 0;
        answerSummary = `Đáp án đúng: ${optionLetters[optIdx] || 'A'}. ${
          q.options?.[optIdx] || ''
        }`;
      } else if (q.type === 'true_false') {
        answerSummary = `Đáp án Đúng/Sai: ${(q.statements || [])
          .map((st, i) => `${'abcd'[i]}) ${st.isTrue ? 'Đúng' : 'Sai'} — "${st.text}"`)
          .join(' | ')}`;
      } else {
        answerSummary = `Đáp án / barem: ${q.correctAnswer || '(Tự luận)'}`;
      }
      return {
        id: String(q.id),
        index: Number(q.index || 0),
        type: q.type,
        prompt: q.prompt,
        ...(q.options ? { options: q.options } : {}),
        answerSummary,
      };
    });

    const prompt = `Bạn là giáo viên THPT môn "${input.subject || 'Tổng hợp'}" (đề "${
      input.title || 'Đề kiểm tra'
    }").
Viết lời giải chi tiết bằng LaTeX $...$ bám đúng đáp án đã chốt (không đổi đáp án) cho từng câu sau, trả JSON { explanations: [{ id, explanation }] }:
${JSON.stringify(batch, null, 2)}`;

    const { parsed } = await callGeminiDirectJson<{
      explanations?: { id?: string; explanation?: string }[];
    }>(prompt);

    if (Array.isArray(parsed.explanations)) {
      for (const item of parsed.explanations) {
        if (item?.id && item?.explanation) {
          collected.push({
            id: String(item.id),
            explanation: String(item.explanation).trim(),
          });
        }
      }
    }
  }

  return { explanations: collected };
}

// 7. Generate targeted remedial practice questions for a student based on their wrong answers
export interface RemedialWrongQuestionInput {
  index: number;
  type: string;
  prompt: string;
  studentAnswer: string;
  correctAnswer: string;
  explanation: string;
}

export interface GenerateRemedialPracticeInput {
  subject?: string;
  examTitle?: string;
  wrongQuestions: RemedialWrongQuestionInput[];
  referenceContext?: ReferenceContextPayload;
}

export async function generateRemedialPracticeWithAi(
  input: GenerateRemedialPracticeInput
): Promise<RemedialPracticeData> {
  if (!Array.isArray(input.wrongQuestions) || input.wrongQuestions.length === 0) {
    throw new Error('Không có câu sai để tạo bài ôn tập.');
  }

  const cappedWrong = input.wrongQuestions.slice(0, 6);
  const targetCount = Math.min(Math.max(cappedWrong.length, 3), 6);

  const hasRefData = Boolean(
    input.referenceContext &&
      ((input.referenceContext.knowledgeSnippets?.length ?? 0) > 0 ||
        (input.referenceContext.referenceItems?.length ?? 0) > 0)
  );

  const refBlock = hasRefData
    ? `\n\nKho dữ liệu chuẩn tham chiếu:\n${
        (input.referenceContext?.knowledgeSnippets?.length ?? 0) > 0
          ? `${input.referenceContext!.knowledgeSnippets!.join('\n\n')}\n`
          : ''
      }${
        (input.referenceContext?.referenceItems?.length ?? 0) > 0
          ? JSON.stringify(input.referenceContext!.referenceItems)
          : ''
      }`
    : '';

  const prompt = `Bạn là gia sư AI hỗ trợ học sinh THPT ôn tập sau bài kiểm tra "${
    input.examTitle || ''
  }" (môn "${input.subject || 'Tổng hợp'}").
Các câu học sinh vừa làm sai:
${JSON.stringify(cappedWrong, null, 2)}${refBlock}

Soạn ${targetCount} câu hỏi ÔN TẬP TƯƠNG TỰ MỚI (thay số liệu, không chép nguyên văn câu cũ), tự chấm được ngay (mcq 4 phương án, true_false 4 ý, hoặc short_answer điền số ngắn). Mỗi câu có "explanation" bằng LaTeX $...$.
Trả về JSON { focusSummary, practiceQuestions: [{ sourceQuestionIndex, focusTopic, type, prompt, options, correctOption, statements, correctAnswer, explanation }] }.`;

  const { parsed } = await callGeminiDirectJson<{
    focusSummary?: string;
    practiceQuestions?: Record<string, unknown>[];
  }>(prompt);

  const normalized: PracticeQuestion[] = Array.isArray(parsed.practiceQuestions)
    ? parsed.practiceQuestions.map((q, idx) => {
        const rawType = String(q.type || 'mcq');
        const type: 'mcq' | 'true_false' | 'short_answer' =
          rawType === 'true_false' || rawType === 'short_answer' ? rawType : 'mcq';
        return {
          id: `prac_${idx + 1}_${Date.now().toString(36)}`,
          index: idx + 1,
          sourceQuestionIndex: Number(
            q.sourceQuestionIndex || cappedWrong[0]?.index || 1
          ),
          focusTopic: String(q.focusTopic || 'Củng cố kiến thức'),
          type,
          prompt: String(q.prompt || ''),
          ...(type === 'mcq'
            ? {
                options:
                  Array.isArray(q.options) && q.options.length >= 4
                    ? q.options.slice(0, 4).map(String)
                    : ['Phương án A', 'Phương án B', 'Phương án C', 'Phương án D'],
                correctOption:
                  typeof q.correctOption === 'number'
                    ? Math.min(Math.max(q.correctOption, 0), 3)
                    : 0,
              }
            : {}),
          ...(type === 'true_false'
            ? {
                statements:
                  Array.isArray(q.statements) && q.statements.length >= 4
                    ? q.statements
                        .slice(0, 4)
                        .map((st: { text?: string; isTrue?: boolean }) => ({
                          text: String(st?.text || ''),
                          isTrue: Boolean(st?.isTrue),
                        }))
                    : [
                        { text: 'Ý a', isTrue: true },
                        { text: 'Ý b', isTrue: false },
                        { text: 'Ý c', isTrue: true },
                        { text: 'Ý d', isTrue: false },
                      ],
              }
            : {}),
          ...(type === 'short_answer'
            ? { correctAnswer: String(q.correctAnswer || '').slice(0, 6) }
            : {}),
          explanation: String(q.explanation || ''),
        };
      })
    : [];

  return {
    focusSummary: String(
      parsed.focusSummary ||
        'Bộ câu hỏi được cá nhân hoá theo những câu bạn vừa làm sai.'
    ),
    practiceQuestions: normalized,
    ...(input.referenceContext?.matchedTitles &&
    input.referenceContext.matchedTitles.length > 0
      ? {
          referenceSources: {
            titles: input.referenceContext.matchedTitles,
            sampleCount: input.referenceContext.referenceItems?.length || 0,
          },
        }
      : {}),
  };
}

// 8. Student post-exam personal analysis & pedagogical feedback
export interface StudentReviewQuestionResultInput {
  index: number;
  type: string;
  promptSnippet: string;
  score: number;
  maxScore: number;
  isCorrect: boolean;
  timeSpentSeconds: number;
  aiBaremFeedback?: string;
}

export interface GenerateStudentReviewInput {
  studentName?: string;
  subject?: string;
  examTitle: string;
  totalScore: number;
  maxScore: number;
  durationSeconds: number;
  questionResults: StudentReviewQuestionResultInput[];
}

export interface GenerateStudentReviewOutput {
  overallComment: string;
  strengths: string;
  weaknesses: string;
  pacingNote: string;
  studyPlan: string;
}

export async function generateStudentReviewWithAi(
  input: GenerateStudentReviewInput
): Promise<GenerateStudentReviewOutput> {
  if (!input.examTitle || !Array.isArray(input.questionResults)) {
    throw new Error('Thiếu dữ liệu bài làm để nhận xét.');
  }

  const prompt = `Bạn là thầy/cô giáo tận tâm viết nhận xét động viên gửi riêng học sinh "${
    input.studentName || 'em'
  }" sau bài "${input.examTitle}" (${input.totalScore}/${input.maxScore} điểm, ${Math.floor(
    (input.durationSeconds || 0) / 60
  )} phút ${(input.durationSeconds || 0) % 60} giây).
Chi tiết các câu: ${JSON.stringify(input.questionResults.slice(0, 45))}
Giọng văn ấm áp, khích lệ, không phán xét hay so sánh với người khác.
Trả về JSON { overallComment, strengths, weaknesses, pacingNote, studyPlan }.`;

  const { parsed } = await callGeminiDirectJson<Record<string, unknown>>(prompt);
  return {
    overallComment: String(parsed.overallComment || ''),
    strengths: String(parsed.strengths || ''),
    weaknesses: String(parsed.weaknesses || ''),
    pacingNote: String(parsed.pacingNote || ''),
    studyPlan: String(parsed.studyPlan || ''),
  };
}

// 9. Holistic cross-attempt progress analysis for Student Learning Journal
export interface AnalyzeStudentProgressInput {
  studentName: string;
  className?: string;
  attempts: Array<{
    examTitle: string;
    subject: string;
    score10: number;
    totalScore: number;
    maxScore: number;
    durationSeconds: number;
    violationCount: number;
    effortLevel: string;
    dateLabel: string;
  }>;
  typeStats: Array<{
    label: string;
    pct: number;
  }>;
}

export interface AnalyzeStudentProgressOutput {
  learningStatus: string;
  overallAssessment: string;
  strengths: string;
  patternsToFix: string;
  nextGoalPlan: string;
}

export async function analyzeStudentProgressWithAi(
  input: AnalyzeStudentProgressInput
): Promise<AnalyzeStudentProgressOutput> {
  if (!Array.isArray(input.attempts) || input.attempts.length === 0) {
    throw new Error('Chưa có lịch sử làm bài để phân tích tiến độ.');
  }

  const prompt = `Phân tích quá trình tiến bộ cá nhân qua các lần làm bài của học sinh "${
    input.studentName || 'em'
  }".
Nhật ký: ${JSON.stringify(input.attempts.slice(0, 15))}
Năng lực theo dạng câu: ${JSON.stringify(input.typeStats || [])}
Giọng văn ấm áp, khích lệ, chỉ tập trung vào sự tiến bộ của chính học sinh.
Trả về JSON { learningStatus, overallAssessment, strengths, patternsToFix, nextGoalPlan }.`;

  const { parsed } = await callGeminiDirectJson<Record<string, unknown>>(prompt);
  return {
    learningStatus: String(parsed.learningStatus || ''),
    overallAssessment: String(parsed.overallAssessment || ''),
    strengths: String(parsed.strengths || ''),
    patternsToFix: String(parsed.patternsToFix || ''),
    nextGoalPlan: String(parsed.nextGoalPlan || ''),
  };
}

function normalizeAiReferenceItems(
  rawItems: unknown,
  fallbackTopic: string,
  idPrefix: string
): ReferenceQuestionItem[] {
  if (!Array.isArray(rawItems)) return [];
  return rawItems.slice(0, 60).map((item, idx) => {
    const raw = (item && typeof item === 'object' ? item : {}) as Record<
      string,
      unknown
    >;
    const rawType = String(raw.type || 'mcq');
    const type: ReferenceQuestionItem['type'] =
      rawType === 'true_false' || rawType === 'short_answer' || rawType === 'essay'
        ? rawType
        : 'mcq';
    const rawDiff = String(raw.difficulty || 'thong_hieu');
    const difficulty: ReferenceDifficulty =
      rawDiff === 'nhan_biet' || rawDiff === 'van_dung' ? rawDiff : 'thong_hieu';
    return {
      id: `${idPrefix}_${idx + 1}_${Date.now().toString(36)}`,
      type,
      topicTag: String(raw.topicTag || fallbackTopic || 'Chuyên đề chuẩn').slice(
        0,
        120
      ),
      difficulty,
      prompt: String(raw.prompt || '').slice(0, 2500),
      ...(type === 'mcq'
        ? {
            options:
              Array.isArray(raw.options) && raw.options.length >= 4
                ? raw.options.slice(0, 4).map((o) => String(o || '').slice(0, 600))
                : ['Phương án A', 'Phương án B', 'Phương án C', 'Phương án D'],
            correctOption:
              typeof raw.correctOption === 'number'
                ? Math.min(Math.max(Math.round(raw.correctOption), 0), 3)
                : 0,
          }
        : {}),
      ...(type === 'true_false'
        ? {
            statements:
              Array.isArray(raw.statements) && raw.statements.length >= 4
                ? raw.statements.slice(0, 4).map((st: unknown, sIdx: number) => {
                    const sObj = (st && typeof st === 'object' ? st : {}) as {
                      text?: unknown;
                      isTrue?: unknown;
                    };
                    return {
                      text: String(sObj.text || `Mệnh đề ${'abcd'[sIdx]}`).slice(
                        0,
                        600
                      ),
                      isTrue: Boolean(sObj.isTrue),
                    };
                  })
                : [
                    { text: 'Mệnh đề a', isTrue: true },
                    { text: 'Mệnh đề b', isTrue: false },
                    { text: 'Mệnh đề c', isTrue: true },
                    { text: 'Mệnh đề d', isTrue: false },
                  ],
          }
        : {}),
      ...(type === 'short_answer'
        ? { correctAnswer: String(raw.correctAnswer || '').slice(0, 40) }
        : {}),
      explanation: String(raw.explanation || '').slice(0, 2500),
    };
  });
}

// 10. Parse & normalize Word (.docx) reference material
export interface ParseReferenceWordInput {
  annotatedText: string;
  subjectHint?: string;
  titleHint?: string;
}

export interface ParseReferenceWordOutput {
  title: string;
  subject: string;
  topic: string;
  grade: string;
  knowledgeSummary: string;
  items: ReferenceQuestionItem[];
}

export async function parseReferenceWordWithAi(
  input: ParseReferenceWordInput
): Promise<ParseReferenceWordOutput> {
  if (!input.annotatedText?.trim()) {
    throw new Error('Thiếu nội dung văn bản từ file Word để chuẩn hoá.');
  }

  const prompt = `Chuẩn hóa tài liệu Word môn "${input.subjectHint || 'Vật lí'}" thành kho dữ liệu chuẩn JSON:
{ title, subject, topic, grade, knowledgeSummary, items: [{ type: "mcq"|"true_false"|"short_answer"|"essay", topicTag, difficulty: "nhan_biet"|"thong_hieu"|"van_dung", prompt, options, correctOption, statements, correctAnswer, explanation }] }.
Giữ công thức bằng LaTeX $...$.
Nội dung:
${input.annotatedText.slice(0, 42_000)}`;

  const { parsed } = await callGeminiDirectJson<Partial<ParseReferenceWordOutput>>(
    prompt
  );
  const resolvedTopic = String(parsed.topic || input.titleHint || 'Chuyên đề chuẩn');

  return {
    title: String(parsed.title || input.titleHint || 'Tài liệu chuẩn AI'),
    subject: String(parsed.subject || input.subjectHint || 'Vật lí'),
    topic: resolvedTopic,
    grade: String(parsed.grade || 'THPT'),
    knowledgeSummary: String(parsed.knowledgeSummary || ''),
    items: normalizeAiReferenceItems(parsed.items, resolvedTopic, 'refw'),
  };
}

// 11. Parse & extract structured curriculum knowledge + questions directly from a PDF chunk
export interface ParseReferencePdfInput {
  pdfBase64: string;
  startPage: number;
  endPage: number;
  subjectHint?: string;
  titleHint?: string;
  generatePracticeIfTheoryOnly?: boolean;
}

export async function parseReferencePdfChunkWithAi(
  input: ParseReferencePdfInput
): Promise<ParseReferenceWordOutput> {
  if (!input.pdfBase64) {
    throw new Error('Thiếu dữ liệu PDF để trích xuất.');
  }

  const prompt = `Trích xuất kiến thức trọng tâm và câu hỏi từ PDF trang ${input.startPage}-${
    input.endPage
  } môn "${input.subjectHint || 'Vật lí'}" thành JSON:
{ title, subject, topic, grade, knowledgeSummary, items: [{ type: "mcq"|"true_false"|"short_answer"|"essay", topicTag, difficulty: "nhan_biet"|"thong_hieu"|"van_dung", prompt, options, correctOption, statements, correctAnswer, explanation }] }.
${
  input.generatePracticeIfTheoryOnly
    ? 'Nếu trang này chỉ có lý thuyết, hãy tạo thêm 3-5 câu hỏi luyện tập chuẩn bám sát lý thuyết vừa trích xuất.'
    : ''
}
Dùng LaTeX $...$ cho công thức.`;

  const { parsed } = await callGeminiDirectJson<Partial<ParseReferenceWordOutput>>(
    prompt,
    [{ inlineData: { mimeType: 'application/pdf', data: input.pdfBase64 } }]
  );
  const resolvedTopic = String(parsed.topic || input.titleHint || 'Chuyên đề chuẩn');

  return {
    title: String(parsed.title || input.titleHint || 'Tài liệu PDF chuẩn'),
    subject: String(parsed.subject || input.subjectHint || 'Vật lí'),
    topic: resolvedTopic,
    grade: String(parsed.grade || 'THPT'),
    knowledgeSummary: String(parsed.knowledgeSummary || ''),
    items: normalizeAiReferenceItems(parsed.items, resolvedTopic, 'refp'),
  };
}

// 12. Generate 5 similar physics practice questions (with changed numbers) for Wrong-Question Notebook
export interface SimilarPracticeQuestionInput {
  id: string;
  index: number;
  type: 'mcq' | 'true_false' | 'short_answer' | 'essay';
  prompt: string;
  options?: string[];
  correctOption?: number;
  statements?: { text: string; isTrue: boolean }[];
  correctAnswer?: string;
  explanation?: string;
}

export interface GenerateSimilarPracticeInput {
  topic: string;
  examTitle: string;
  question: SimilarPracticeQuestionInput;
  previousStudentAnswer?: string;
}

export interface SimilarPracticeOutput {
  focusTopic: string;
  formulaReminder: string;
  practiceQuestions: PracticeQuestion[];
}

export async function generateSimilarPracticeWithAi(
  input: GenerateSimilarPracticeInput
): Promise<SimilarPracticeOutput> {
  if (!input.question?.prompt?.trim()) {
    throw new Error('Thiếu nội dung câu hỏi gốc để tạo 5 bài luyện tương tự.');
  }

  const resolvedTopic = String(input.topic || 'Vật lí THPT').trim();
  const prompt = `Bạn là giáo viên Vật lí THPT. Dựa trên câu hỏi gốc thuộc chuyên đề "${resolvedTopic}" sau đây, hãy tạo ĐÚNG 5 câu hỏi mới tương tự (cùng quy luật/công thức, THAY ĐỔI SỐ LIỆU), tự chấm được ngay (mcq 4 phương án, true_false 4 ý, hoặc short_answer điền số).
Mỗi câu có "explanation" giải từng bước bằng LaTeX $...$.
Câu hỏi gốc: ${JSON.stringify(input.question)}
${
  input.previousStudentAnswer
    ? `Câu trả lời sai trước đây của học sinh: ${input.previousStudentAnswer}`
    : ''
}
Trả JSON { focusTopic, formulaReminder, practiceQuestions: [{ type, focusTopic, prompt, options, correctOption, statements, correctAnswer, explanation }] }.`;

  const { parsed } = await callGeminiDirectJson<Partial<SimilarPracticeOutput>>(
    prompt
  );
  const stamp = Date.now().toString(36);
  const normalized: PracticeQuestion[] = (
    Array.isArray(parsed.practiceQuestions) ? parsed.practiceQuestions : []
  )
    .slice(0, 5)
    .map((q, idx) => {
      const rawType = String(q?.type || 'mcq');
      const type =
        rawType === 'true_false' || rawType === 'short_answer' ? rawType : 'mcq';
      return {
        id: `sim_${idx + 1}_${stamp}`,
        index: idx + 1,
        sourceQuestionIndex: Number(input.question?.index || 1),
        focusTopic: String(q?.focusTopic || parsed.focusTopic || resolvedTopic),
        type,
        prompt: String(q?.prompt || ''),
        ...(type === 'mcq'
          ? {
              options:
                Array.isArray(q?.options) && q.options.length >= 4
                  ? q.options.slice(0, 4).map(String)
                  : ['Phương án A', 'Phương án B', 'Phương án C', 'Phương án D'],
              correctOption:
                typeof q?.correctOption === 'number'
                  ? Math.min(Math.max(Math.round(q.correctOption), 0), 3)
                  : 0,
            }
          : {}),
        ...(type === 'true_false'
          ? {
              statements:
                Array.isArray(q?.statements) && q.statements.length >= 4
                  ? q.statements.slice(0, 4).map((st) => ({
                      text: String(st?.text || ''),
                      isTrue: Boolean(st?.isTrue),
                    }))
                  : [
                      { text: 'Ý a', isTrue: true },
                      { text: 'Ý b', isTrue: false },
                      { text: 'Ý c', isTrue: true },
                      { text: 'Ý d', isTrue: false },
                    ],
            }
          : {}),
        ...(type === 'short_answer'
          ? { correctAnswer: String(q?.correctAnswer || '').slice(0, 40) }
          : {}),
        explanation: String(q?.explanation || ''),
      };
    });

  return {
    focusTopic: String(parsed.focusTopic || resolvedTopic),
    formulaReminder: String(parsed.formulaReminder || ''),
    practiceQuestions: normalized,
  };
}

// 13. Smart Socratic solve hint (formula + first transformation step, NEVER reveals final answer)
export interface SolveHintInput {
  subject?: string;
  topic?: string;
  questionType: 'mcq' | 'true_false' | 'short_answer' | 'essay';
  prompt: string;
  options?: string[];
  statements?: string[];
}

export interface SolveHintOutput {
  keyFormula: string;
  firstStep: string;
  conceptReminder: string;
  watchOut: string;
  hintedBy?: AiLaneAttribution;
}

export async function generateSolveHintWithAi(
  input: SolveHintInput
): Promise<SolveHintOutput> {
  if (!input.prompt?.trim()) {
    throw new Error('Thiếu nội dung câu hỏi để gợi ý hướng giải.');
  }

  const safeOptions = Array.isArray(input.options)
    ? input.options
        .slice(0, 4)
        .map((opt, idx) => `${'ABCD'[idx]}. ${String(opt || '').slice(0, 300)}`)
    : [];
  const safeStatements = Array.isArray(input.statements)
    ? input.statements
        .slice(0, 4)
        .map((st, idx) => `${'abcd'[idx]}) ${String(st || '').slice(0, 300)}`)
    : [];

  const prompt = `Bạn là giáo viên Vật lí THPT gợi ý hướng giải cho học sinh luyện tập.
- Môn: ${input.subject || 'Vật lí'}, chuyên đề: ${input.topic || 'Tổng hợp'}, dạng: ${
    input.questionType
  }
- Đề bài: ${input.prompt.slice(0, 2200)}
${safeOptions.length > 0 ? `- Các phương án:\n${safeOptions.join('\n')}` : ''}
${safeStatements.length > 0 ? `- Các mệnh đề:\n${safeStatements.join('\n')}` : ''}
QUY TẮC TUYỆT ĐỐI: KHÔNG tiết lộ đáp án cuối cùng, KHÔNG ghi kết quả số cuối, KHÔNG chỉ ra A/B/C/D hay Đúng/Sai.
Chỉ trả JSON { keyFormula, firstStep, conceptReminder, watchOut } dùng LaTeX $...$.`;

  const { parsed, model } = await callGeminiDirectJson<{
    keyFormula?: string;
    firstStep?: string;
    conceptReminder?: string;
    watchOut?: string;
  }>(prompt, [], {
    type: SchemaType.OBJECT,
    properties: {
      keyFormula: { type: SchemaType.STRING },
      firstStep: { type: SchemaType.STRING },
      conceptReminder: { type: SchemaType.STRING },
      watchOut: { type: SchemaType.STRING },
    },
    required: ['keyFormula', 'firstStep', 'conceptReminder', 'watchOut'],
  });

  return {
    keyFormula: String(parsed.keyFormula || '').slice(0, 500),
    firstStep: String(parsed.firstStep || '').slice(0, 900),
    conceptReminder: String(parsed.conceptReminder || '').slice(0, 500),
    watchOut: String(parsed.watchOut || '').slice(0, 400),
    hintedBy: {
      provider: 'Google Gemini',
      model,
      laneLabel: `Gemini (${model})`,
    },
  };
}
