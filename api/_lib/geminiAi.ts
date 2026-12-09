import type { IncomingMessage, ServerResponse } from 'node:http';
import type {
  BankQuestionFormat,
  CognitiveLevel,
  EssayCriterionResult,
  ExamQuestion,
  ReferenceDifficulty,
  ReferenceQuestionItem,
} from '../../src/types.ts';
import {
  BACKUP_TEXT_MODEL,
  callGeminiRest,
  COMPAT_FALLBACK_GEMINI_MODEL,
  ESSAY_GRADING_MODEL,
  getAiPoolStatusSummary,
  PRIMARY_TEXT_MODEL,
  runMultimodalJsonAcrossPool,
  type MultimodalPart,
} from './multiAiPool.ts';

export { ESSAY_GRADING_MODEL, PRIMARY_TEXT_MODEL, BACKUP_TEXT_MODEL, getAiPoolStatusSummary };

const Type = {
  OBJECT: 'OBJECT',
  STRING: 'STRING',
  NUMBER: 'NUMBER',
  INTEGER: 'INTEGER',
  BOOLEAN: 'BOOLEAN',
  ARRAY: 'ARRAY',
} as const;

const PRIMARY_COOLDOWN_MS = 60_000;

let primaryCooldownUntil = 0;
let activeKeyIndex = 0;

function sanitizeConciseRemark(rawText: string | undefined, maxLength = 210): string {
  if (!rawText) return '';
  const text = String(rawText)
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/^\s*#{1,6}\s+/gm, '')
    .replace(/\r?\n\s*[-•*+]\s+/g, '; ')
    .replace(/\r?\n+/g, ' ')
    .replace(/\$\$([^$]+)\$\$/g, '$1')
    .replace(/\$([^$]+)\$/g, '$1')
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '$1/$2')
    .replace(/\\sqrt\{([^}]+)\}/g, '√($1)')
    .replace(/\\times/g, '×')
    .replace(/\\cdot/g, '·')
    .replace(/\\approx/g, '≈')
    .replace(/\\leq/g, '≤')
    .replace(/\\geq/g, '≥')
    .replace(/\\neq/g, '≠')
    .replace(/\\Omega/g, 'Ω')
    .replace(/\\Delta/g, 'Δ')
    .replace(/\\alpha/g, 'α')
    .replace(/\\beta/g, 'β')
    .replace(/\\pi/g, 'π')
    .replace(/\\circ/g, '°')
    .replace(/\\([a-zA-Z]+)/g, '$1')
    .replace(/[{}]/g, '')
    .replace(/\s*;\s*;/g, ';')
    .replace(/^[\s;,:.-]+/, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!text) return '';
  if (text.length <= maxLength) return text;

  const slice = text.slice(0, maxLength);
  const lastSentenceEnd = Math.max(
    slice.lastIndexOf('. '),
    slice.lastIndexOf('! '),
    slice.lastIndexOf('; ')
  );
  if (lastSentenceEnd >= Math.floor(maxLength * 0.45)) {
    return slice.slice(0, lastSentenceEnd + 1).replace(/;$/, '.').trim();
  }

  const lastSpace = slice.lastIndexOf(' ');
  const cut = lastSpace > 40 ? slice.slice(0, lastSpace) : slice.slice(0, maxLength - 1);
  return `${cut.replace(/[,:;.-]+$/, '').trim()}…`;
}

export function getConfiguredApiKeys(): string[] {
  const serverPrimary = String(process.env.GEMINI_API_KEY ?? '').trim();
  const serverExtras = String(process.env.GEMINI_API_KEYS ?? '')
    .split(/[\s,;]+/)
    .map((k) => k.trim())
    .filter(Boolean);
  const compatPrimary = String(process.env.VITE_GEMINI_API_KEY ?? '').trim();
  const compatExtras = String(process.env.VITE_GEMINI_API_KEYS ?? '')
    .split(/[\s,;]+/)
    .map((k) => k.trim())
    .filter(Boolean);

  return Array.from(
    new Set(
      [serverPrimary, ...serverExtras, compatPrimary, ...compatExtras].filter(Boolean)
    )
  );
}

export function hasAnyMultiAiKeyConfigured(): boolean {
  if (getConfiguredApiKeys().length > 0) return true;
  return Boolean(
    String(process.env.GROQ_API_KEY ?? '').trim() ||
      String(process.env.GROQ_API_KEYS ?? '').trim() ||
      String(process.env.OPENAI_API_KEY ?? '').trim() ||
      String(process.env.OPENAI_API_KEYS ?? '').trim() ||
      String(process.env.AZURE_OPENAI_API_KEY ?? '').trim() ||
      String(process.env.AZURE_OPENAI_API_KEYS ?? '').trim() ||
      String(process.env.OPENROUTER_API_KEY ?? '').trim() ||
      String(process.env.OPENROUTER_API_KEYS ?? '').trim() ||
      String(process.env.ANTHROPIC_API_KEY ?? '').trim() ||
      String(process.env.ANTHROPIC_API_KEYS ?? '').trim()
  );
}

function getGeminiKeysOrThrow(): string[] {
  const keys = getConfiguredApiKeys();
  if (keys.length === 0) {
    throw new Error(
      'GEMINI_API_KEY chưa được cấu hình trên máy chủ. Vui lòng kiểm tra Settings > Secrets hoặc Environment Variables trên Vercel.'
    );
  }
  return keys;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isQuotaError(error: unknown): boolean {
  const message = (error instanceof Error ? error.message : String(error)).toLowerCase();
  return (
    message.includes('429') ||
    message.includes('resource_exhausted') ||
    message.includes('quota')
  );
}

function isTransientAiError(error: unknown): boolean {
  const message = (error instanceof Error ? error.message : String(error)).toLowerCase();
  return (
    message.includes('503') ||
    message.includes('unavailable') ||
    message.includes('high demand') ||
    message.includes('429') ||
    message.includes('resource_exhausted') ||
    message.includes('500') ||
    message.includes('deadline_exceeded') ||
    message.includes('econnreset') ||
    message.includes('etimedout') ||
    message.includes('fetch failed') ||
    message.includes('socket') ||
    message.includes('abort') ||
    message.includes('timeout') ||
    message.includes('timed out')
  );
}

function toRestParts(contents: unknown): MultimodalPart[] {
  if (typeof contents === 'string') {
    return [{ text: contents }];
  }
  if (
    contents &&
    typeof contents === 'object' &&
    Array.isArray((contents as { parts?: unknown[] }).parts)
  ) {
    return (contents as { parts: MultimodalPart[] }).parts;
  }
  if (Array.isArray(contents)) {
    return contents as MultimodalPart[];
  }
  return [{ text: String(contents ?? '') }];
}

async function generateContentWithRetry(params: {
  contents: unknown;
  config?: Record<string, unknown>;
  timeoutMs?: number;
  preferFastEssayModel?: boolean;
}): Promise<{ text: string }> {
  const keys = getGeminiKeysOrThrow();
  const baseTimeout = params.timeoutMs ?? 25_000;
  const parts = toRestParts(params.contents);

  let attempts: { model: string; delayMs: number; timeoutMs: number }[];
  if (params.preferFastEssayModel) {
    attempts = [
      { model: ESSAY_GRADING_MODEL, delayMs: 0, timeoutMs: Math.min(baseTimeout, 26_000) },
      { model: BACKUP_TEXT_MODEL, delayMs: 250, timeoutMs: baseTimeout },
      { model: COMPAT_FALLBACK_GEMINI_MODEL, delayMs: 300, timeoutMs: baseTimeout },
    ];
  } else {
    const preferBackupFirst = Date.now() < primaryCooldownUntil;
    attempts = preferBackupFirst
      ? [
          { model: BACKUP_TEXT_MODEL, delayMs: 0, timeoutMs: baseTimeout + 2000 },
          { model: ESSAY_GRADING_MODEL, delayMs: 250, timeoutMs: baseTimeout + 2000 },
          { model: COMPAT_FALLBACK_GEMINI_MODEL, delayMs: 250, timeoutMs: baseTimeout },
        ]
      : [
          { model: PRIMARY_TEXT_MODEL, delayMs: 0, timeoutMs: Math.min(baseTimeout, 18_000) },
          { model: BACKUP_TEXT_MODEL, delayMs: 180, timeoutMs: baseTimeout + 2000 },
          { model: COMPAT_FALLBACK_GEMINI_MODEL, delayMs: 300, timeoutMs: baseTimeout + 2000 },
        ];
  }

  let lastError: unknown;

  for (let i = 0; i < attempts.length; i++) {
    const attempt = attempts[i];
    if (attempt.delayMs > 0) {
      await sleep(attempt.delayMs);
    }
    const apiKey = keys[activeKeyIndex % keys.length];
    try {
      const text = await callGeminiRest({
        apiKey,
        model: attempt.model,
        parts,
        geminiConfig: params.config,
        timeoutMs: attempt.timeoutMs,
      });
      return { text };
    } catch (err) {
      lastError = err;
      const errMsg = (err instanceof Error ? err.message : String(err)).toLowerCase();
      const isModelNotFound = errMsg.includes('not_found') || errMsg.includes('(404)');
      if (isQuotaError(err) && keys.length > 1) {
        activeKeyIndex = (activeKeyIndex + 1) % keys.length;
      }
      if (
        !params.preferFastEssayModel &&
        attempt.model === PRIMARY_TEXT_MODEL &&
        (isTransientAiError(err) || isModelNotFound)
      ) {
        primaryCooldownUntil = Date.now() + PRIMARY_COOLDOWN_MS;
      }
      const hasNextAttempt = i < attempts.length - 1;
      if (!isTransientAiError(err) && !(isModelNotFound && hasNextAttempt)) {
        throw err;
      }
      console.warn(
        `Gemini REST error on ${attempt.model}, failing over...`,
        err instanceof Error ? err.message : String(err)
      );
    }
  }

  throw lastError;
}

function parseAiJson<T = Record<string, unknown>>(rawText: string | undefined): T {
  const trimmed = (rawText ?? '{}').trim();
  const stripped = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  if (!stripped) {
    return {} as T;
  }
  try {
    return JSON.parse(stripped) as T;
  } catch {
    const firstBrace = stripped.indexOf('{');
    const lastBrace = stripped.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(stripped.slice(firstBrace, lastBrace + 1)) as T;
    }
    throw new Error('Phản hồi từ AI không đúng định dạng JSON hợp lệ.');
  }
}

function extractBase64Payload(raw: string): { mimeType: string; data: string } | null {
  if (!raw) return null;
  const match = raw.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (match) {
    return { mimeType: match[1], data: match[2] };
  }
  return { mimeType: 'image/jpeg', data: raw };
}

export class ApiValidationError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

function sanitizeErrorForClient(raw: string): string {
  return String(raw || 'Lỗi không xác định')
    .replace(/AIza[A-Za-z0-9_-]{10,}/g, 'AIza***')
    .replace(/gsk_[A-Za-z0-9_-]{10,}/g, 'gsk_***')
    .replace(/sk-[A-Za-z0-9_-]{10,}/g, 'sk-***')
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer ***');
}

export function mapAiErrorToHttp(error: unknown): {
  status: number;
  body: { error: string; details?: string };
} {
  if (error instanceof ApiValidationError) {
    return {
      status: error.status,
      body: { error: error.message, details: error.message },
    };
  }
  const rawMessage = error instanceof Error ? error.message : String(error);
  const message = sanitizeErrorForClient(rawMessage);
  const lower = message.toLowerCase();
  console.error('AI Grading/Route Error:', message);

  if (message.includes('Chưa có khóa AI nào') || message.includes('GEMINI_API_KEY')) {
    return {
      status: 503,
      body: {
        error: message,
        details: message,
      },
    };
  }
  if (
    message.includes('PERMISSION_DENIED') ||
    message.includes('API_KEY_INVALID') ||
    lower.includes('api key not valid') ||
    lower.includes('(401)') ||
    lower.includes('(403)')
  ) {
    return {
      status: 403,
      body: {
        error: `API key không hợp lệ hoặc thiếu quyền truy cập (${message}).`,
        details: message,
      },
    };
  }
  if (message.includes('NOT_FOUND') || lower.includes('(404)')) {
    return {
      status: 404,
      body: {
        error: `Model AI không khả dụng hoặc không tìm thấy (${message}).`,
        details: message,
      },
    };
  }
  if (
    lower.includes('abort') ||
    lower.includes('timeout') ||
    lower.includes('timed out') ||
    lower.includes('deadline_exceeded')
  ) {
    return {
      status: 504,
      body: {
        error: `Máy chủ AI phản hồi quá lâu (${message}). Bài làm đã được lưu an toàn, vui lòng thử lại.`,
        details: message,
      },
    };
  }
  if (message.includes('503') || message.includes('UNAVAILABLE') || lower.includes('high demand')) {
    return {
      status: 503,
      body: {
        error: `Hệ thống AI đang quá tải tạm thời (${message}). Vui lòng thử lại sau vài giây.`,
        details: message,
      },
    };
  }
  if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
    return {
      status: 429,
      body: {
        error: `Đã vượt quá hạn mức API AI (${message}). Vui lòng thử lại sau ít phút.`,
        details: message,
      },
    };
  }
  return {
    status: 500,
    body: {
      error: `Không thể xử lý yêu cầu AI: ${message}`,
      details: message,
    },
  };
}

export async function runAnalyzeStudent(body: Record<string, unknown>) {
  const {
    studentName,
    examTitle,
    totalScore,
    maxScore,
    durationSeconds,
    violationCount,
    effortSummary,
    questionSummaries,
    preferredSlot,
  } = body as {
    studentName?: string;
    examTitle?: string;
    totalScore?: number;
    maxScore?: number;
    durationSeconds?: number;
    violationCount?: number;
    effortSummary?: { level: string; riskScore: number; reasons: string[] };
    questionSummaries?: unknown[];
    preferredSlot?: number;
  };

  if (!studentName || !examTitle || !Array.isArray(questionSummaries)) {
    throw new ApiValidationError('Thiếu dữ liệu bài làm để phân tích.');
  }

  const effortBlock = effortSummary
    ? `\nĐánh giá mức độ nghiêm túc (hệ thống tự động đo):
- Phân loại: ${effortSummary.level} (điểm rủi ro đối phó: ${effortSummary.riskScore}/100)
- Dấu hiệu ghi nhận: ${
        effortSummary.reasons.length > 0
          ? effortSummary.reasons.join('; ')
          : 'Không có dấu hiệu làm đối phó'
      }`
    : '';

  const prompt = `Bạn là giáo viên THPT giàu kinh nghiệm đang phân tích sâu dữ liệu bài làm của học sinh "${studentName}" ở đề "${examTitle}".

Tổng quan:
- Điểm hiện tại: ${totalScore}/${maxScore}
- Tổng thời gian làm bài: ${Math.floor(Number(durationSeconds || 0) / 60)} phút ${Number(durationSeconds || 0) % 60} giây
- Số lần vi phạm chuyển tab: ${violationCount || 0}${effortBlock}

Dữ liệu chi tiết TỪNG CÂU HỎI và THỜI GIAN TRẢ LỜI (so với trung bình cả lớp):
${JSON.stringify(questionSummaries, null, 2)}

Hãy phân tích sâu bằng tiếng Việt chuẩn sư phạm và trả về ĐÚNG 1 JSON object gồm:
1. "analysis": Báo cáo chi tiết theo 4 ý rõ ràng (dùng gạch đầu dòng ngắn gọn):
   - Nhịp độ & hành vi làm bài theo thời gian (so sánh thời gian làm mỗi câu với TB lớp, chỉ rõ các câu trả lời quá nhanh <5s nghi chọn đại/đối phó và các câu sa lầy mất nhiều thời gian nhưng vẫn sai).
   - Năng lực theo từng dạng câu (Trắc nghiệm, Đúng/Sai, Trả lời ngắn/Tự luận).
   - Các câu/mạch kiến thức học sinh đang hổng (nêu cụ thể số câu).
   - Lộ trình ôn tập 2 bước tiếp theo cho học sinh này.
2. "suggestedComment": Lời phê ngắn gọn 1-2 câu (TỐI ĐA 180 ký tự), súc tích, đủ ý để điền ô Lời phê và gửi thẳng vào khung tin nhắn phụ huynh (nêu rõ: điểm nổi bật + lỗi chính hoặc thái độ/tốc độ + hướng khắc phục; văn phong tự nhiên, KHÔNG dùng markdown hay ký hiệu $ LaTeX).`;

  const response = await runMultimodalJsonAcrossPool({
    parts: [{ text: prompt }],
    preferFastEssayModel: false,
    preferredSlot,
    timeoutMs: 28_000,
    geminiConfig: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          analysis: { type: Type.STRING },
          suggestedComment: { type: Type.STRING },
        },
        required: ['analysis', 'suggestedComment'],
      },
    },
  });

  const parsed = parseAiJson<{ analysis?: string; suggestedComment?: string }>(response.text);
  return {
    analysis: String(parsed.analysis || ''),
    suggestedComment: sanitizeConciseRemark(parsed.suggestedComment || '', 195),
    analyzedBy: {
      provider: response.providerLabel,
      model: response.model,
      laneLabel: response.laneLabel,
    },
  };
}

export interface RawEssayItem {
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
  maxScore: number;
}

export async function runGradeEssay(body: Record<string, unknown>) {
  const { studentName, examTitle, customBarem, items, preferredSlot } = body as {
    studentName?: string;
    examTitle?: string;
    customBarem?: string;
    items?: RawEssayItem[];
    preferredSlot?: number;
  };

  if (!studentName || !Array.isArray(items) || items.length === 0) {
    throw new ApiValidationError('Không có câu tự luận / ảnh bài làm để chấm.');
  }

  let usedLaneMeta: { provider: string; model: string; laneLabel: string } | undefined;

  const gradeSingleItem = async (item: RawEssayItem, itemIdx: number) => {
    const maxS = Math.max(0.1, Number(item.maxScore || 1));
    const imgInfo = item.imageBase64
      ? {
          mimeType: item.imageMimeType || 'image/jpeg',
          data: item.imageBase64,
        }
      : extractBase64Payload(item.imageDataUrl || '');

    const hasTextAnswer = String(item.studentAnswer || '').trim().length > 0;

    if (!imgInfo?.data && !hasTextAnswer) {
      const q1 = Number((maxS * 0.25).toFixed(2));
      const q2 = Number((maxS * 0.25).toFixed(2));
      const q3 = Number((maxS * 0.25).toFixed(2));
      const q4 = Number((maxS - q1 - q2 - q3).toFixed(2));
      return {
        questionId: String(item.questionId),
        proposedScore: 0,
        recognizedText: '(Học sinh bỏ trống bài làm)',
        feedback: 'Học sinh bỏ trống bài làm tự luận (không viết lời giải hoặc ảnh chụp).',
        shortSummary: 'Chưa làm bài tự luận.',
        breakdown: [
          { criterion: 'Công thức áp dụng / Phương pháp giải', score: 0, maxScore: q1, met: false },
          { criterion: 'Thay số & Đổi đơn vị chuẩn', score: 0, maxScore: q2, met: false },
          { criterion: 'Đáp số chính xác', score: 0, maxScore: q3, met: false },
          { criterion: 'Đơn vị đầy đủ & Kết luận', score: 0, maxScore: q4, met: false },
        ],
      };
    }

    const parts: MultimodalPart[] = [];

    if (imgInfo && imgInfo.data) {
      parts.push({
        inlineData: {
          mimeType: imgInfo.mimeType,
          data: imgInfo.data,
        },
      });
    }

    const baremText = [
      item.barem,
      customBarem,
      item.correctAnswer,
      item.explanation,
    ]
      .filter((v) => typeof v === 'string' && v.trim().length > 0)
      .join('\n');

    const sharedImageNote = item.isSharedMultiQuestionImage
      ? `\nLƯU Ý ĐẶC BIỆT (ẢNH CHỤP CHUNG NHIỀU CÂU): Học sinh nộp 1 ảnh chụp chung cho 2 câu tự luận trên cùng một trang giấy. Hãy đọc kỹ toàn bộ ảnh nhưng CHỈ trích xuất phần bài làm tương ứng với ${item.questionIndex ? `Câu ${item.questionIndex}` : 'câu hỏi này'} và đối chiếu đúng với đề bài bên dưới. TUYỆT ĐỐI không lấy lời giải hay điểm của câu khác chấm sang câu này. Nếu trong ảnh học sinh chỉ làm câu kia mà KHÔNG có lời giải cho câu này -> chấm 0 điểm và ghi rõ trong recognizedText là "(Không thấy bài làm cho câu này trong ảnh)".`
      : '';

    const instruction = `Bạn là giáo viên THPT giàu kinh nghiệm chấm thi tự luận tại Việt Nam. Hãy chấm bài cho học sinh "${studentName}" trong đề "${examTitle || ''}" theo ĐÚNG BAREM CHI TIẾT.
${imgInfo ? 'Học sinh CÓ đính kèm ảnh chụp bài làm viết tay ở trên. Hãy đọc thật kỹ từng dòng chữ viết tay, ký hiệu công thức, bước đổi đơn vị, phép thay số, kết quả số và ĐƠN VỊ ở cuối bài làm.' : ''}${sharedImageNote}

Thông tin câu hỏi & Barem:
- Câu hỏi: ${item.questionIndex ? `Câu ${item.questionIndex}` : item.questionId}
- Đề bài: ${item.prompt}
- Đáp án chuẩn & Barem của giáo viên: ${baremText || '(Chưa nhập barem riêng — hãy chấm theo barem chuẩn 4 bước của SGK hiện hành)'}
- Bài làm dạng văn bản của học sinh: ${item.studentAnswer || '(Không nhập văn bản — chấm theo ảnh chụp ở trên)'}
- Thang điểm tối đa của câu: ${maxS}

QUY TẮC CHẤM BAREM TỰ LUẬN BẮT BUỘC:
1. Nếu giáo viên có ghi rõ mức điểm từng ý trong barem ở trên thì tuân theo đúng phân bổ điểm đó, nhưng PHẢI kiểm tra đủ 4 tiêu chí sau (nếu chưa có barem chi tiết thì chia ${maxS} điểm thành đúng 4 tiêu chí dưới đây, tổng maxScore của breakdown PHẢI bằng chính xác ${maxS}):
   - Tiêu chí 1: "Công thức áp dụng / Phương pháp giải" (~25%-30% tổng điểm): Kiểm tra viết đúng công thức/định luật/phương trình nền tảng chưa. Nếu SAI công thức gốc -> tiêu chí này 0đ và các bước thay số/đáp số phụ thuộc công thức sai đó cũng không được tính điểm.
   - Tiêu chí 2: "Thay số & Đổi đơn vị chuẩn" (~25%-30% tổng điểm): Kiểm tra việc đổi đúng đơn vị về hệ chuẩn (nếu cần) và thay đúng giá trị vào công thức.
   - Tiêu chí 3: "Đáp số chính xác" (~25% tổng điểm): Kiểm tra giá trị số cuối cùng (cho phép sai số làm tròn hợp lý nếu barem không khắt khe).
   - Tiêu chí 4: "Đơn vị đầy đủ & Kết luận" (~15%-20% tổng điểm): BẮT BUỘC kiểm tra đơn vị sau kết quả cuối cùng (VD: $J$, $kJ$, $m/s$, $A$, $V$, $\\Omega$, $mol$, $g$...). Nếu tính đúng con số nhưng THIẾU đơn vị hoặc GHI SAI đơn vị -> bắt buộc đánh dấu "met": false và cho 0đ ở tiêu chí này, đồng thời chỉ rõ thiếu/sai đơn vị trong nhận xét!
   (Ghi chú: Nếu là câu tự luận lý thuyết thuần giải thích không có phép tính số, vẫn bám đủ các ý: Nêu đúng quy luật/cơ sở lí thuyết, Lập luận/vận dụng vào đề bài, Kết luận chuẩn thuật ngữ & ký hiệu.)

Hãy trả về ĐÚNG 1 JSON object chứa các khóa: "recognizedText" (string), "proposedScore" (number), "feedback" (string), "shortSummary" (string), "breakdown" (array of { "criterion": string, "score": number, "maxScore": number, "met": boolean }):
- "recognizedText": Chép lại chính xác bài làm đọc được từ ảnh viết tay (hoặc từ văn bản học sinh). Mọi công thức Toán/Vật lí/Hoá học viết bằng LaTeX chuẩn trong $...$ hoặc $$...$$ (escape \\ đúng chuẩn JSON).
- "breakdown": Mảng các tiêu chí chấm theo barem trên. Tổng maxScore bằng ${maxS}, tổng score bằng "proposedScore".
- "proposedScore": Tổng điểm đạt được từ breakdown (từ 0 đến ${maxS}).
- "feedback": Nhận xét chi tiết từng mục: công thức đã đúng chưa, thay số/đổi đơn vị ra sao, đáp số thế nào, có thiếu/sai đơn vị không, và hướng dẫn cách sửa ngắn gọn (dùng $...$ cho công thức).
- "shortSummary": ĐÚNG 1 câu nhận xét thật súc tích, đủ ý (tối đa 140 ký tự, văn phong tự nhiên gửi thẳng trong tin nhắn phụ huynh, KHÔNG dùng ký hiệu $ hay markdown) nêu rõ điểm đạt được và lỗi chính cần sửa.`;

    parts.push({ text: instruction });

    const itemSlot =
      typeof preferredSlot === 'number' && Number.isFinite(preferredSlot)
        ? Math.max(0, Math.floor(preferredSlot) + itemIdx)
        : undefined;

    const response = await runMultimodalJsonAcrossPool({
      parts,
      preferFastEssayModel: true,
      preferredSlot: itemSlot,
      timeoutMs: 32_000,
      geminiConfig: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            recognizedText: { type: Type.STRING },
            proposedScore: { type: Type.NUMBER },
            feedback: { type: Type.STRING },
            shortSummary: { type: Type.STRING },
            breakdown: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  criterion: { type: Type.STRING },
                  score: { type: Type.NUMBER },
                  maxScore: { type: Type.NUMBER },
                  met: { type: Type.BOOLEAN },
                },
                required: ['criterion', 'score', 'maxScore', 'met'],
              },
            },
          },
          required: ['recognizedText', 'proposedScore', 'feedback', 'shortSummary', 'breakdown'],
        },
      },
    });

    if (!usedLaneMeta) {
      usedLaneMeta = {
        provider: response.providerLabel,
        model: response.model,
        laneLabel: response.laneLabel,
      };
    }

    const parsed = parseAiJson<{
      recognizedText?: string;
      proposedScore?: number;
      feedback?: string;
      shortSummary?: string;
      breakdown?: EssayCriterionResult[];
    }>(response.text);

    const rawBreakdown = Array.isArray(parsed.breakdown) ? parsed.breakdown : [];
    const sumBreakdown = rawBreakdown.reduce(
      (s: number, b: { score?: number }) => s + Number(b?.score || 0),
      0
    );
    const effectiveScore =
      rawBreakdown.length > 0 && sumBreakdown >= 0
        ? sumBreakdown
        : Number(parsed.proposedScore || 0);
    const clampedScore = Math.min(Math.max(effectiveScore, 0), maxS);

    return {
      questionId: String(item.questionId),
      proposedScore: Number(clampedScore.toFixed(2)),
      recognizedText: String(parsed.recognizedText || ''),
      feedback: String(parsed.feedback || ''),
      shortSummary: sanitizeConciseRemark(parsed.shortSummary || parsed.feedback || '', 155),
      breakdown: rawBreakdown,
    };
  };

  const results: Array<Awaited<ReturnType<typeof gradeSingleItem>>> = [];
  const failedQuestionIds: string[] = [];
  let firstError: unknown = null;

  for (let idx = 0; idx < items.length; idx++) {
    if (idx > 0) {
      await sleep(350);
    }
    try {
      const value = await gradeSingleItem(items[idx], idx);
      results.push(value);
    } catch (err) {
      failedQuestionIds.push(String(items[idx].questionId));
      if (!firstError) firstError = err;
    }
  }

  if (results.length === 0 && firstError) {
    throw firstError;
  }

  let overallNote = '';
  if (results.length === 1) {
    overallNote = sanitizeConciseRemark(
      results[0].shortSummary || results[0].feedback,
      190
    );
  } else {
    const scorePart = results
      .map((r) => `${r.questionId.toUpperCase()}: ${r.proposedScore}đ`)
      .join(', ');
    const keyIssue =
      results.find((r) => r.shortSummary && r.shortSummary !== 'Chưa làm bài tự luận.')
        ?.shortSummary ||
      results[0]?.shortSummary ||
      '';
    overallNote = sanitizeConciseRemark(
      `Tự luận (${scorePart})${keyIssue ? `. ${keyIssue}` : '.'}`,
      195
    );
  }

  return {
    results,
    overallNote,
    ...(usedLaneMeta ? { gradedBy: usedLaneMeta } : {}),
    ...(failedQuestionIds.length > 0 ? { failedQuestionIds } : {}),
  };
}

export async function runGradePhoto(body: Record<string, unknown>) {
  const { imageBase64, imageMimeType, promptText, rubricText, maxScore, preferredSlot } = body as {
    imageBase64?: string;
    imageMimeType?: string;
    promptText?: string;
    rubricText?: string;
    maxScore?: number;
    preferredSlot?: number;
  };
  if (!imageBase64) {
    throw new ApiValidationError('Vui lòng chọn ảnh chụp bài làm để AI chấm.');
  }

  const maxS = Math.min(Math.max(Number(maxScore || 10), 0.25), 100);
  const response = await runMultimodalJsonAcrossPool({
    preferFastEssayModel: true,
    preferredSlot,
    timeoutMs: 32_000,
    parts: [
      {
        inlineData: {
          mimeType: imageMimeType || 'image/jpeg',
          data: imageBase64,
        },
      },
      {
        text: `Bạn là giáo viên THPT giàu kinh nghiệm tại Việt Nam. Hãy đọc ảnh chụp bài làm tự luận viết tay ở trên và chấm điểm theo ĐÚNG BAREM trên thang điểm ${maxS}.

Đề bài / Yêu cầu (nếu giáo viên có cung cấp): ${promptText || '(Tự nhận diện đề bài hoặc nội dung bài giải trong ảnh)'}
Đáp án / Barem điểm của giáo viên (nếu có): ${rubricText || '(Chấm theo barem chuẩn 4 bước: Công thức áp dụng, Thay số & Đổi đơn vị, Đáp số chính xác, Đơn vị đầy đủ & Kết luận)'}

QUY TẮC BAREM BẮT BUỘC:
- Nếu giáo viên đã ghi rõ phân bổ điểm từng bước trong barem trên thì bám sát barem đó, đồng thời kiểm tra đủ 4 khía cạnh: (1) Công thức áp dụng, (2) Thay số & đổi đơn vị chuẩn, (3) Đáp số chính xác, (4) Đơn vị đầy đủ ở kết quả cuối.
- Nếu chưa có phân bổ điểm cụ thể, hãy chia ${maxS} điểm thành đúng 4 tiêu chí trong "breakdown": Công thức áp dụng (~25-30%), Thay số & đổi đơn vị (~25-30%), Đáp số chính xác (~25%), Đơn vị đầy đủ & kết luận (~15-20%).
- Nếu học sinh tính đúng số nhưng THIẾU đơn vị hoặc SAI đơn vị ở đáp số cuối -> BẮT BUỘC trừ điểm tiêu chí đơn vị và ghi rõ trong "mistakes". Nếu sai công thức gốc -> không cho điểm thay số/đáp số phụ thuộc công thức sai.

Hãy trả về ĐÚNG 1 JSON object chứa:
1. "recognizedText": Chép lại sạch sẽ toàn bộ nội dung chữ viết tay và công thức đọc được từ ảnh. Mọi công thức Toán/Lí/Hoá viết bằng LaTeX chuẩn trong $...$ hoặc $$...$$ (thoát dấu \\ đúng chuẩn JSON).
2. "score": Tổng điểm đề xuất trên thang ${maxS} (khớp với tổng các mục trong breakdown).
3. "breakdown": Danh sách các tiêu chí chấm theo barem (criterion, score, maxScore, met).
4. "strengths": Điểm làm tốt trong bài.
5. "mistakes": Các lỗi sai cụ thể (sai công thức, quên đổi đơn vị, thay nhầm số, thiếu/sai đơn vị ở đáp số...; dùng LaTeX $...$ cho công thức).
6. "teacherComment": Lời phê sư phạm ngắn gọn gửi học sinh & phụ huynh.`,
      },
    ],
    geminiConfig: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          recognizedText: { type: Type.STRING },
          score: { type: Type.NUMBER },
          breakdown: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                criterion: { type: Type.STRING },
                score: { type: Type.NUMBER },
                maxScore: { type: Type.NUMBER },
                met: { type: Type.BOOLEAN },
              },
              required: ['criterion', 'score', 'maxScore', 'met'],
            },
          },
          strengths: { type: Type.STRING },
          mistakes: { type: Type.STRING },
          teacherComment: { type: Type.STRING },
        },
        required: [
          'recognizedText',
          'score',
          'breakdown',
          'strengths',
          'mistakes',
          'teacherComment',
        ],
      },
    },
  });

  const parsed = parseAiJson<{
    recognizedText?: string;
    score?: number;
    breakdown?: EssayCriterionResult[];
    strengths?: string;
    mistakes?: string;
    teacherComment?: string;
  }>(response.text);
  const rawBreakdown = Array.isArray(parsed.breakdown) ? parsed.breakdown : [];
  const sumBreakdown = rawBreakdown.reduce(
    (s: number, b: { score?: number }) => s + Number(b?.score || 0),
    0
  );
  const effectiveScore =
    rawBreakdown.length > 0 && sumBreakdown >= 0
      ? sumBreakdown
      : Number(parsed.score || 0);

  return {
    recognizedText: String(parsed.recognizedText || ''),
    score: Number(Math.min(Math.max(effectiveScore, 0), maxS).toFixed(2)),
    breakdown: rawBreakdown,
    strengths: String(parsed.strengths || ''),
    mistakes: String(parsed.mistakes || ''),
    teacherComment: sanitizeConciseRemark(parsed.teacherComment || '', 195),
    gradedBy: {
      provider: response.providerLabel,
      model: response.model,
      laneLabel: response.laneLabel,
    },
  };
}

export async function runGenerateExam(body: Record<string, unknown>) {
  const { subject, topic, mcqCount, tfCount, shortCount, essayCount, referenceContext } = body as {
    subject?: string;
    topic?: string;
    mcqCount?: number;
    tfCount?: number;
    shortCount?: number;
    essayCount?: number;
    referenceContext?: {
      knowledgeSnippets?: string[];
      referenceItems?: unknown[];
    };
  };

  if (!subject?.trim() || !topic?.trim()) {
    throw new ApiValidationError('Vui lòng nhập môn học và chủ đề đề thi.');
  }

  const totalMcq = Math.min(Math.max(Number(mcqCount ?? 4), 1), 12);
  const totalTf = Math.min(Math.max(Number(tfCount ?? 1), 0), 4);
  const totalShort = Math.min(Math.max(Number(shortCount ?? 1), 0), 4);
  const totalEssay = Math.min(Math.max(Number(essayCount ?? 1), 0), 4);

  const hasRef = Boolean(
    referenceContext &&
      ((referenceContext.knowledgeSnippets?.length ?? 0) > 0 ||
        (referenceContext.referenceItems?.length ?? 0) > 0)
  );

  const refBlock = hasRef
    ? `\n\nNGUỒN DỮ LIỆU CHUẨN DO GIÁO VIÊN CUNG CẤP (ƯU TIÊN THAM CHIẾU):
- Hãy bám sát công thức, ký hiệu, đơn vị, mức độ và cấu trúc câu hỏi trong kho chuẩn dưới đây (có thể biến tấu số liệu/ngữ cảnh tương đương hoặc tham khảo trực tiếp dạng toán chuẩn):
${(referenceContext?.knowledgeSnippets?.length ?? 0) > 0 ? `Kiến thức & công thức trọng tâm:\n${referenceContext!.knowledgeSnippets!.join('\n\n')}\n` : ''}${(referenceContext?.referenceItems?.length ?? 0) > 0 ? `Câu hỏi mẫu chuẩn:\n${JSON.stringify(referenceContext!.referenceItems, null, 2)}` : ''}`
    : '';

  const prompt = `Bạn là chuyên gia ra đề kiểm tra theo Chương trình GDPT 2018 của Việt Nam.
Hãy soạn bộ câu hỏi môn "${subject}" về chủ đề: "${topic}".
Số lượng yêu cầu:
- ${totalMcq} câu Trắc nghiệm 4 lựa chọn (type: "mcq", maxScore: 0.25, có 4 options A/B/C/D, correctOption là chỉ số 0..3).
- ${totalTf} câu Đúng/Sai gồm 4 ý nhỏ a, b, c, d (type: "true_false", maxScore: 1.0, có statements gồm 4 phần tử text + isTrue).
- ${totalShort} câu Trả lời ngắn điền số tối đa 4 ký tự (type: "short_answer", maxScore: 0.5, có correctAnswer là giá trị số ngắn gọn tối đa 4 ký tự như "2,5" hoặc "668" hoặc "-12").
- ${totalEssay} câu Tự luận (type: "essay", maxScore: 1.0, có trường explanation là Hướng dẫn giải từng bước rõ ràng, chi tiết).
Mỗi câu PHẢI có trường "explanation" (Hướng dẫn giải ngắn gọn, chính xác, dễ hiểu).
Quy tắc công thức Toán/Vật lí/Hoá học: Tất cả biểu thức, phân số, căn thức, luỹ thừa, tích phân, vectơ, hệ phương trình PHẢI viết bằng LaTeX đặt trong $...$ (inline) hoặc $$...$$ (display) và escape dấu backslash đúng chuẩn JSON (\\frac, \\sqrt, \\int, \\overrightarrow...).${refBlock}`;

  const response = await generateContentWithRetry({
    contents: prompt,
    timeoutMs: 32_000,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                type: { type: Type.STRING },
                prompt: { type: Type.STRING },
                maxScore: { type: Type.NUMBER },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                correctOption: { type: Type.INTEGER },
                statements: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      text: { type: Type.STRING },
                      isTrue: { type: Type.BOOLEAN },
                    },
                  },
                },
                correctAnswer: { type: Type.STRING },
                explanation: { type: Type.STRING },
              },
              required: ['type', 'prompt', 'maxScore', 'explanation'],
            },
          },
        },
        required: ['title', 'questions'],
      },
    },
  });

  const parsed = parseAiJson<{ title?: string; questions?: Array<Partial<ExamQuestion>> }>(
    response.text
  );
  return {
    title: parsed.title,
    questions: Array.isArray(parsed.questions) ? parsed.questions : [],
  };
}

export async function runParseWordExam(body: Record<string, unknown>) {
  const { annotatedText, subjectHint, gradeHint, strictFidelity } = body as {
    annotatedText?: string;
    subjectHint?: string;
    gradeHint?: string;
    strictFidelity?: boolean;
  };
  if (!annotatedText || typeof annotatedText !== 'string') {
    throw new ApiValidationError('Thiếu nội dung trích xuất từ file Word.');
  }

  const strict = strictFidelity !== false;
  const contextLine = [
    subjectHint?.trim() ? `Môn học gợi ý: "${subjectHint.trim()}"` : '',
    gradeHint?.trim() ? `Khối/Lớp gợi ý: "${gradeHint.trim()}"` : '',
  ]
    .filter(Boolean)
    .join(' | ');

  const prompt = `Bạn là chuyên gia kiểm tra đánh giá giáo dục, xử lý dữ liệu và phát triển ứng dụng thi trực tuyến.
Hãy đọc kỹ toàn bộ tài liệu đề kiểm tra, đáp án và hướng dẫn chấm trích xuất từ file Word (.docx) dưới đây để chuyển thành ngân hàng dữ liệu câu hỏi có cấu trúc JSON chuẩn.
${contextLine ? `Ngữ cảnh môn/lớp: ${contextLine}.\n` : ''}
Quy ước ký hiệu trong văn bản đầu vào:
- [U]...[/U]: đoạn chữ ĐƯỢC GẠCH CHÂN trong Word.
- [IMG_0], [IMG_1], ...: vị trí hình ảnh đính kèm tương ứng trong Word.
- Các bảng dữ liệu trong đề đã được giữ dạng bảng Markdown (| Cột 1 | Cột 2 |). Hãy giữ nguyên bảng Markdown trong "prompt" hoặc "explanation" nếu câu hỏi có bảng số liệu/bảng biểu.

NGUYÊN TẮC BẮT BUỘC:
1. Giữ nguyên nội dung chuyên môn, ký hiệu, số liệu, đơn vị, bảng biểu và dữ kiện từ đề gốc. Chuẩn hoá công thức Toán/Lí/Hoá bằng LaTeX đặt trong $...$ hoặc $$...$$ (escape \\ đúng chuẩn JSON, vd \\frac{a}{b}).
2. Tự động nhận diện 5 dạng câu hỏi:
   - Trắc nghiệm nhiều lựa chọn: "type": "mcq", "questionFormat": "mcq" (mặc định 0.25đ nếu đề không ghi khác). Có 4 phương án A, B, C, D. Phương án có nhãn [U]A.[/U] hoặc nội dung bọc [U]...[/U] là đáp án đúng (correctOption 0..3); nếu không gạch chân thì đối chiếu bảng đáp án / lời giải cuối đề.
   - Đúng / Sai: "type": "true_false", "questionFormat": "true_false" (mặc định 1.0đ). Có 4 ý a, b, c, d. Ý được gạch chân [U]...[/U] hoặc ghi Đ/Đúng là isTrue: true; ngược lại là false.
   - Trả lời ngắn: "type": "short_answer", "questionFormat": "short_answer" (mặc định 0.5đ). Điền số/đáp số ngắn gọn vào "correctAnswer".
   - Điền khuyết: "type": "short_answer", "questionFormat": "fill_blank" (mặc định 0.5đ hoặc theo đề). Câu có chỗ trống (___, ..., điền từ/cụm từ/giá trị) -> đưa đáp án chuẩn vào "correctAnswer".
   - Tự luận: "type": "essay", "questionFormat": "essay" (lấy đúng điểm ghi trên đề hoặc mặc định 1.0đ). Trích xuất đáp án/barem vào "correctAnswer" và hướng dẫn chấm vào "explanation".
3. Phân loại cho từng câu:
   - "topic": tên chủ đề/chương kiến thức ngắn gọn (rút ra từ đề bài/mục đề; nếu không rõ ghi "Chưa phân loại").
   - "cognitiveLevel": chọn 1 trong: "nhan_biet" | "thong_hieu" | "van_dung" | "van_dung_cao" | "chua_xac_dinh".
4. Bảo toàn đáp án & không tự ý bịa kiến thức:
   - TUYỆT ĐỐI KHÔNG tự ý sửa đáp án đã có trong tài liệu gốc, KHÔNG bịa thêm kiến thức/dữ kiện thiếu căn cứ.
   - ${
     strict
       ? 'Chỉ trích xuất lời giải / hướng dẫn chấm có trong tài liệu gốc vào "explanation". Nếu câu hỏi chưa có lời giải trong file gốc thì để "explanation": "" (không tự sáng tác).'
       : 'Trích xuất lời giải từ tài liệu gốc vào "explanation"; nếu câu đã chốt được đáp án đúng nhưng file chưa có lời giải thì mới giải thích ngắn gọn bám sát đáp án đó.'
   }
5. Đối chiếu kiểm tra lỗi & đánh dấu giáo viên rà soát:
   - Ghi nhận "answerSource": "underline" | "explicit" | "table" | "missing".
   - Nếu câu bị thiếu đáp án, thiếu phương án/ý, thiếu dữ kiện, nghi ngờ sai/lỗi công thức, hoặc chưa xác định rõ điểm số -> đặt "needsReview": true và liệt kê rõ lý do trong "reviewReasons".
   - Ở cấp toàn đề ("auditFindings"), liệt kê mọi lỗi phát hiện được khi đối chiếu đề với đáp án/hướng dẫn chấm: câu trùng lặp ("duplicateWarnings"), thiếu dữ kiện/thiếu đáp án ("missingDataWarnings"), lỗi công thức/ký hiệu ("formulaWarnings"), sai lệch tổng điểm ("scoreWarnings"), và trích xuất "declaredTotalScore" (tổng điểm/thang điểm ghi trên đề nếu có, ngược lại null).
6. Hình ảnh: Bỏ thẻ [IMG_i] khỏi văn bản prompt/explanation và đưa các số i vào "imageIndices" (ảnh đề) và "explanationImageIndices" (ảnh lời giải). Xoá sạch thẻ [U] và [/U] khỏi văn bản đầu ra.

Nội dung trích xuất từ file Word:
${annotatedText.slice(0, 48000)}`;

  const response = await generateContentWithRetry({
    contents: prompt,
    timeoutMs: 48_000,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          subject: { type: Type.STRING },
          grade: { type: Type.STRING },
          declaredTotalScore: { type: Type.NUMBER, nullable: true },
          auditFindings: {
            type: Type.OBJECT,
            properties: {
              duplicateWarnings: { type: Type.ARRAY, items: { type: Type.STRING } },
              missingDataWarnings: { type: Type.ARRAY, items: { type: Type.STRING } },
              formulaWarnings: { type: Type.ARRAY, items: { type: Type.STRING } },
              scoreWarnings: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
          },
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                type: { type: Type.STRING },
                questionFormat: { type: Type.STRING },
                topic: { type: Type.STRING },
                cognitiveLevel: { type: Type.STRING },
                prompt: { type: Type.STRING },
                maxScore: { type: Type.NUMBER },
                imageIndices: { type: Type.ARRAY, items: { type: Type.INTEGER } },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                correctOption: { type: Type.INTEGER },
                statements: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      text: { type: Type.STRING },
                      isTrue: { type: Type.BOOLEAN },
                    },
                  },
                },
                correctAnswer: { type: Type.STRING },
                explanation: { type: Type.STRING },
                explanationImageIndices: { type: Type.ARRAY, items: { type: Type.INTEGER } },
                answerSource: { type: Type.STRING },
                needsReview: { type: Type.BOOLEAN },
                reviewReasons: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ['type', 'prompt', 'maxScore', 'explanation'],
            },
          },
        },
        required: ['questions'],
      },
    },
  });

  const parsed = parseAiJson<{
    title?: string;
    subject?: string;
    grade?: string;
    declaredTotalScore?: number | null;
    auditFindings?: Record<string, string[]>;
    questions?: Array<
      Partial<ExamQuestion> & {
        questionFormat?: BankQuestionFormat;
        topic?: string;
        cognitiveLevel?: CognitiveLevel;
      }
    >;
  }>(response.text);

  return {
    title: parsed.title,
    subject: parsed.subject,
    grade: parsed.grade,
    declaredTotalScore:
      typeof parsed.declaredTotalScore === 'number' && Number.isFinite(parsed.declaredTotalScore)
        ? parsed.declaredTotalScore
        : null,
    auditFindings: parsed.auditFindings,
    questions: Array.isArray(parsed.questions) ? parsed.questions : [],
  };
}

export async function runGenerateExplanations(body: Record<string, unknown>) {
  const { subject, title, questions, overwriteAll } = body as {
    subject?: string;
    title?: string;
    overwriteAll?: boolean;
    questions?: Array<{
      id: string;
      index: number;
      type: string;
      prompt: string;
      options?: string[];
      correctOption?: number;
      statements?: { text: string; isTrue: boolean }[];
      correctAnswer?: string;
      explanation?: string;
    }>;
  };
  if (!Array.isArray(questions) || questions.length === 0) {
    throw new ApiValidationError('Không có câu hỏi nào để tạo lời giải.');
  }

  const targets = questions.filter((q) => overwriteAll || !String(q.explanation || '').trim());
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
        answerSummary = `Đáp án đúng đã chốt: ${optionLetters[optIdx] || 'A'}. ${q.options?.[optIdx] || ''}`;
      } else if (q.type === 'true_false') {
        answerSummary = `Đáp án Đúng/Sai đã chốt: ${(q.statements || [])
          .map((st, i) => `${'abcd'[i]}) ${st.isTrue ? 'Đúng' : 'Sai'} — "${st.text}"`)
          .join(' | ')}`;
      } else {
        answerSummary = `Đáp án / barem đã chốt: ${q.correctAnswer || '(Tự luận — lập hướng dẫn giải từng bước)'}`;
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

    const prompt = `Bạn là giáo viên THPT giàu kinh nghiệm môn "${subject || 'Tổng hợp'}" (đề "${title || 'Đề kiểm tra'}").
Hãy viết lời giải / phân tích chi tiết cho từng câu hỏi dưới đây DỰA CHÍNH XÁC VÀO ĐÁP ÁN ĐÃ CHỐT (tuyệt đối không tự ý đổi đáp án đã cho).

Yêu cầu cho từng câu:
- Với Trắc nghiệm: giải thích ngắn gọn, rõ ràng công thức / lập luận dẫn tới đúng phương án đã chốt.
- Với Đúng / Sai: phân tích lần lượt cả 4 ý a), b), c), d) vì sao Đúng hoặc Sai đúng như đáp án đã chốt.
- Với Trả lời ngắn: trình bày các bước tính toán ra đúng đáp số đã chốt (kèm đơn vị nếu có).
- Với Tự luận: trình bày hướng dẫn giải từng bước rõ ràng, có thể gợi ý thang điểm từng bước.
- Mọi công thức Toán/Vật lí/Hoá học PHẢI viết bằng LaTeX chuẩn đặt trong $...$ hoặc $$...$$ (escape \\ đúng chuẩn JSON, vd: \\frac{a}{b}, \\sqrt{x}).

Danh sách câu hỏi cần viết giải thích:
${JSON.stringify(batch, null, 2)}`;

    const response = await generateContentWithRetry({
      contents: prompt,
      timeoutMs: 30_000,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            explanations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  explanation: { type: Type.STRING },
                },
                required: ['id', 'explanation'],
              },
            },
          },
          required: ['explanations'],
        },
      },
    });

    const parsed = parseAiJson<{ explanations?: { id?: string; explanation?: string }[] }>(
      response.text
    );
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

export async function runGenerateRemedialPractice(body: Record<string, unknown>) {
  const { subject, examTitle, wrongQuestions, referenceContext } = body as {
    subject?: string;
    examTitle?: string;
    wrongQuestions?: Array<{ index?: number }>;
    referenceContext?: {
      knowledgeSnippets?: string[];
      referenceItems?: unknown[];
      matchedTitles?: string[];
    };
  };

  if (!Array.isArray(wrongQuestions) || wrongQuestions.length === 0) {
    throw new ApiValidationError('Không có câu sai để tạo bài ôn tập.');
  }

  const cappedWrong = wrongQuestions.slice(0, 6);
  const targetCount = Math.min(Math.max(cappedWrong.length, 3), 6);

  const hasRefData = Boolean(
    referenceContext &&
      ((referenceContext.knowledgeSnippets?.length ?? 0) > 0 ||
        (referenceContext.referenceItems?.length ?? 0) > 0)
  );

  const referenceInstruction = hasRefData
    ? `\n\nNGUỒN DỮ LIỆU CHUẨN DO GIÁO VIÊN CUNG CẤP (BẮT BUỘC ƯU TIÊN THAM CHIẾU):
- Giáo viên đã nạp Kho dữ liệu chuẩn bên dưới gồm kiến thức trọng tâm và câu hỏi mẫu chuẩn.
- Hãy ưu tiên chọn dạng toán, công thức, ký hiệu, đơn vị và phương pháp giải từ Kho chuẩn khớp với từng câu sai của học sinh (bạn có thể giữ nguyên mô hình bài toán chuẩn rồi thay số/tình huống tương đương, hoặc bám sát câu mẫu chuẩn nhưng KHÔNG trùng nguyên văn câu học sinh vừa sai trong bài thi).
- Lời giải ("explanation") phải giải chi tiết đúng chuẩn công thức trong tài liệu của giáo viên.
${(referenceContext?.knowledgeSnippets?.length ?? 0) > 0 ? `\n[Tóm tắt kiến thức & công thức chuẩn]\n${referenceContext!.knowledgeSnippets!.join('\n\n')}\n` : ''}${(referenceContext?.referenceItems?.length ?? 0) > 0 ? `\n[Ngân hàng câu hỏi mẫu chuẩn liên quan]\n${JSON.stringify(referenceContext!.referenceItems, null, 2)}` : ''}`
    : '';

  const prompt = `Bạn là gia sư AI tâm huyết hỗ trợ học sinh THPT ôn tập ngay sau khi vừa làm xong bài kiểm tra "${examTitle || ''}" (môn "${subject || 'Tổng hợp'}").
Dưới đây là các câu mà học sinh vừa LÀM SAI (kèm lựa chọn sai của học sinh và đáp án đúng):
${JSON.stringify(cappedWrong, null, 2)}${referenceInstruction}

Hãy phân tích lỗ hổng kiến thức gây ra các câu sai trên và soạn bộ ${targetCount} câu hỏi ÔN TẬP TƯƠNG TỰ MỚI (thay số liệu / bối cảnh / cách hỏi tương đương để học sinh luyện lại đúng dạng kiến thức vừa hổng, KHÔNG chép nguyên văn câu cũ).

Quy tắc:
1. Gắn mỗi câu luyện tập với số thứ tự câu gốc bị sai ("sourceQuestionIndex") và tên kỹ năng/kiến thức cần củng cố ("focusTopic").
2. Dùng các dạng tự chấm được ngay để học sinh làm bài trực tiếp:
   - "mcq": 4 phương án A/B/C/D ("options" gồm đúng 4 chuỗi KHÔNG cần tiền tố A./B./C./D., "correctOption" từ 0..3).
   - "true_false": 4 mệnh đề a, b, c, d ("statements" gồm 4 phần tử { text, isTrue }).
   - "short_answer": điền số ngắn gọn tối đa 4 ký tự vào "correctAnswer" (ví dụ "2,5" hoặc "120" hoặc "-4").
   Ưu tiên phân bổ theo đúng dạng của câu học sinh làm sai (nếu câu sai là tự luận thì tạo câu trắc nghiệm hoặc trả lời ngắn kiểm tra lại từng bước kiến thức cốt lõi của câu đó).
3. Mỗi câu BẮT BUỘC có "explanation" hướng dẫn giải chi tiết từng bước và kiểm tra lại thật kỹ tính toán để đáp án đúng là chính xác tuyệt đối.
4. Tất cả công thức Toán/Lí/Hoá viết bằng LaTeX chuẩn trong $...$ hoặc $$...$$ (escape \\ đúng chuẩn JSON).`;

  const response = await generateContentWithRetry({
    contents: prompt,
    timeoutMs: 28_000,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          focusSummary: { type: Type.STRING },
          practiceQuestions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                sourceQuestionIndex: { type: Type.INTEGER },
                focusTopic: { type: Type.STRING },
                type: { type: Type.STRING },
                prompt: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                correctOption: { type: Type.INTEGER },
                statements: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      text: { type: Type.STRING },
                      isTrue: { type: Type.BOOLEAN },
                    },
                  },
                },
                correctAnswer: { type: Type.STRING },
                explanation: { type: Type.STRING },
              },
              required: ['sourceQuestionIndex', 'focusTopic', 'type', 'prompt', 'explanation'],
            },
          },
        },
        required: ['focusSummary', 'practiceQuestions'],
      },
    },
  });

  const parsed = parseAiJson<{
    focusSummary?: string;
    practiceQuestions?: Record<string, unknown>[];
  }>(response.text);

  const normalized = Array.isArray(parsed.practiceQuestions)
    ? parsed.practiceQuestions.map((q: Record<string, unknown>, idx: number) => {
        const rawType = String(q.type || 'mcq');
        const type = rawType === 'true_false' || rawType === 'short_answer' ? rawType : 'mcq';
        return {
          id: `prac_${idx + 1}_${Date.now().toString(36)}`,
          index: idx + 1,
          sourceQuestionIndex: Number(q.sourceQuestionIndex || cappedWrong[0]?.index || 1),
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
                    ? q.statements.slice(0, 4).map((st: { text?: string; isTrue?: boolean }) => ({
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
      parsed.focusSummary || 'Bộ câu hỏi được cá nhân hoá theo những câu bạn vừa làm sai.'
    ),
    practiceQuestions: normalized,
    ...(referenceContext?.matchedTitles && referenceContext.matchedTitles.length > 0
      ? {
          referenceSources: {
            titles: referenceContext.matchedTitles,
            sampleCount: referenceContext.referenceItems?.length || 0,
          },
        }
      : {}),
  };
}

export async function runGenerateSimilarPractice(body: Record<string, unknown>) {
  const { topic, examTitle, question, previousStudentAnswer } = body as {
    topic?: string;
    examTitle?: string;
    question?: {
      id?: string;
      index?: number;
      type?: string;
      prompt?: string;
      options?: string[];
      correctOption?: number;
      statements?: { text: string; isTrue: boolean }[];
      correctAnswer?: string;
      explanation?: string;
    };
    previousStudentAnswer?: string;
  };

  if (!question || !String(question.prompt || '').trim()) {
    throw new ApiValidationError('Thiếu nội dung câu hỏi gốc để tạo 5 bài luyện tương tự.');
  }

  const resolvedTopic = String(topic || 'Vật lí THPT').trim();
  const srcType = String(question.type || 'mcq');
  const targetTypeHint =
    srcType === 'true_false'
      ? 'Ưu tiên dùng dạng "true_false" (4 mệnh đề a, b, c, d) hoặc kết hợp "mcq" để tự chấm ngay.'
      : srcType === 'short_answer'
        ? 'Bắt buộc dùng dạng "short_answer" (điền đáp số ngắn gọn) để tự chấm ngay.'
        : srcType === 'essay'
          ? 'Chuyển thành 5 câu dạng "short_answer" (tính từng bước/đáp số cuối) hoặc "mcq" kiểm tra đúng công thức và kết quả tính toán của bài tự luận này để tự chấm ngay.'
          : 'Bắt buộc dùng dạng "mcq" (4 lựa chọn A, B, C, D) để tự chấm ngay.';

  const optionLetters = ['A', 'B', 'C', 'D'];
  let originalKeyText = '';
  if (srcType === 'mcq' && Array.isArray(question.options)) {
    const cIdx = typeof question.correctOption === 'number' ? question.correctOption : 0;
    originalKeyText = `Đáp án đúng: ${optionLetters[cIdx] || 'A'}. ${question.options[cIdx] || ''}`;
  } else if (srcType === 'true_false' && Array.isArray(question.statements)) {
    originalKeyText = question.statements
      .map((st, idx) => `${'abcd'[idx]}) ${st.isTrue ? 'Đúng' : 'Sai'}: ${st.text}`)
      .join(' | ');
  } else if (question.correctAnswer) {
    originalKeyText = `Đáp án đúng / barem: ${question.correctAnswer}`;
  }

  const prompt = `Bạn là giáo viên Vật lí THPT xuất sắc đang giúp học sinh luyện lại một câu từng làm sai trong "Sổ tay câu sai".
Thông tin câu hỏi gốc:
- Chuyên đề: ${resolvedTopic}
- Đề gốc: ${examTitle || 'Đề Vật lí'}
- Câu số: ${question.index || 1} (dạng ${srcType})
- Đề bài gốc: ${question.prompt}
${Array.isArray(question.options) && question.options.length > 0 ? `- Các phương án gốc:\n${question.options.map((o, i) => `  ${optionLetters[i] || i + 1}. ${o}`).join('\n')}` : ''}
${originalKeyText ? `- ${originalKeyText}` : ''}
${previousStudentAnswer ? `- Câu trả lời sai trước đây của học sinh: ${previousStudentAnswer}` : ''}
${question.explanation ? `- Lời giải gốc: ${question.explanation}` : ''}

YÊU CẦU BẮT BUỘC:
1. Hãy tạo CHÍNH XÁC 5 câu hỏi luyện tập mới ("practiceQuestions" phải có ĐÚNG 5 phần tử) cùng dạng bài, cùng quy luật/công thức Vật lí với câu hỏi gốc ở trên, nhưng THAY ĐỔI SỐ LIỆU, điều kiện đầu hoặc đối tượng vật lí để học sinh tự tính lại và không học vẹt đáp án.
2. ${targetTypeHint}
   - Nếu "type": "mcq" -> "options" gồm đúng 4 chuỗi KHÔNG có tiền tố A./B./C./D., "correctOption" từ 0..3.
   - Nếu "type": "true_false" -> "statements" gồm đúng 4 phần tử { "text": string, "isTrue": boolean }.
   - Nếu "type": "short_answer" -> "correctAnswer" là đáp số ngắn gọn chuẩn xác (VD: "2,5" hoặc "120" hoặc "-4").
3. Tính toán thật cẩn thận từng câu, kiểm tra lại đơn vị SI, công thức và đáp số trước khi xuất JSON để đáp án đúng chính xác tuyệt đối 100%.
4. Điền "formulaReminder": 1-2 dòng tóm tắt công thức Vật lí cốt lõi và lưu ý đơn vị/bẫy thường gặp cho dạng bài này.
5. Mỗi câu BẮT BUỘC có "explanation" trình bày lời giải từng bước rõ ràng (áp dụng công thức -> thay số -> đơn vị -> kết luận). Tất cả công thức viết bằng LaTeX chuẩn trong $...$ hoặc $$...$$ (escape \\ đúng chuẩn JSON).`;

  const response = await generateContentWithRetry({
    contents: prompt,
    timeoutMs: 32_000,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          focusTopic: { type: Type.STRING },
          formulaReminder: { type: Type.STRING },
          practiceQuestions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                type: { type: Type.STRING },
                focusTopic: { type: Type.STRING },
                prompt: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                correctOption: { type: Type.INTEGER },
                statements: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      text: { type: Type.STRING },
                      isTrue: { type: Type.BOOLEAN },
                    },
                  },
                },
                correctAnswer: { type: Type.STRING },
                explanation: { type: Type.STRING },
              },
              required: ['type', 'prompt', 'explanation'],
            },
          },
        },
        required: ['focusTopic', 'formulaReminder', 'practiceQuestions'],
      },
    },
  });

  const parsed = parseAiJson<{
    focusTopic?: string;
    formulaReminder?: string;
    practiceQuestions?: Record<string, unknown>[];
  }>(response.text);

  const stamp = Date.now().toString(36);
  const rawList = Array.isArray(parsed.practiceQuestions) ? parsed.practiceQuestions : [];
  const normalized = rawList.slice(0, 5).map((q: Record<string, unknown>, idx: number) => {
    const rawType = String(q.type || 'mcq');
    const type = rawType === 'true_false' || rawType === 'short_answer' ? rawType : 'mcq';
    return {
      id: `sim_${idx + 1}_${stamp}`,
      index: idx + 1,
      sourceQuestionIndex: Number(question.index || 1),
      focusTopic: String(q.focusTopic || parsed.focusTopic || resolvedTopic),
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
                ? Math.min(Math.max(Math.round(q.correctOption), 0), 3)
                : 0,
          }
        : {}),
      ...(type === 'true_false'
        ? {
            statements:
              Array.isArray(q.statements) && q.statements.length >= 4
                ? q.statements.slice(0, 4).map((st: { text?: string; isTrue?: boolean }) => ({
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
        ? { correctAnswer: String(q.correctAnswer || '').slice(0, 40) }
        : {}),
      explanation: String(q.explanation || ''),
    };
  });

  return {
    focusTopic: String(parsed.focusTopic || resolvedTopic),
    formulaReminder: String(parsed.formulaReminder || ''),
    practiceQuestions: normalized,
  };
}

export async function runStudentReview(body: Record<string, unknown>) {
  const {
    studentName,
    subject,
    examTitle,
    totalScore,
    maxScore,
    durationSeconds,
    questionResults,
  } = body as {
    studentName?: string;
    subject?: string;
    examTitle?: string;
    totalScore?: number;
    maxScore?: number;
    durationSeconds?: number;
    questionResults?: unknown[];
  };

  if (!examTitle || !Array.isArray(questionResults)) {
    throw new ApiValidationError('Thiếu dữ liệu bài làm để nhận xét.');
  }

  const compactResults = questionResults.slice(0, 50);

  const prompt = `Bạn là thầy/cô giáo đồng hành tận tâm đang viết NHẬN XÉT & ĐỘNG VIÊN HỌC TẬP trực tiếp gửi cho học sinh "${studentName || 'em'}" ngay sau khi em vừa nộp bài "${examTitle}" (môn "${subject || 'Tổng hợp'}").

Kết quả tổng quan:
- Điểm đạt được: ${totalScore}/${maxScore}
- Tổng thời gian làm: ${Math.floor(Number(durationSeconds || 0) / 60)} phút ${Number(durationSeconds || 0) % 60} giây

Chi tiết từng câu (đúng/sai, điểm, thời gian làm, và nhận xét tự luận nếu có):
${JSON.stringify(compactResults, null, 2)}

NGUYÊN TẮC PHẢN HỒI:
- Giọng văn ấm áp, động viên tích cực, tôn trọng nỗ lực của em (xưng "thầy/cô", gọi "em").
- TUYỆT ĐỐI KHÔNG so sánh em với bạn khác, không xếp hạng, không phán xét hay dùng lời lẽ gây áp lực (tránh các từ như "kém", "đối phó", "thua kém", "cần chấn chỉnh").
- Chỉ ra cụ thể chỗ chưa chính xác một cách nhẹ nhàng để em biết cách tự sửa. Các công thức Toán/Lí/Hoá đặt trong $...$ (escape \\ chuẩn JSON):
1. "overallComment": Nhận xét tổng quan 2-3 câu ghi nhận sự cố gắng và mức độ nắm kiến thức hiện tại một cách tích cực.
2. "strengths": Điểm em đã làm tốt (dạng câu hoặc chuyên đề nào em làm chắc, bước lập luận/trình bày nào đáng khen).
3. "weaknesses": Những nội dung nên củng cố thêm (nêu rõ số câu chưa trọn vẹn, lỗi công thức/đổi đơn vị/diễn đạt nếu có — bằng giọng gợi ý xây dựng). Nếu làm đúng hết thì chúc mừng sự cẩn thận của em.
4. "pacingNote": Gợi ý nhẹ nhàng về phân bổ thời gian làm bài để em thoải mái và tự tin hơn ở lần tới.
5. "studyPlan": Gợi ý 2 bước ôn tập cụ thể, vừa sức em có thể làm ngay (ví dụ: bấm "Luyện lại câu sai" hoặc ôn lại chuyên đề vừa nhầm).`;

  const response = await generateContentWithRetry({
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          overallComment: { type: Type.STRING },
          strengths: { type: Type.STRING },
          weaknesses: { type: Type.STRING },
          pacingNote: { type: Type.STRING },
          studyPlan: { type: Type.STRING },
        },
        required: ['overallComment', 'strengths', 'weaknesses', 'pacingNote', 'studyPlan'],
      },
    },
  });

  const parsed = parseAiJson<Record<string, unknown>>(response.text);
  return {
    overallComment: String(parsed.overallComment || ''),
    strengths: String(parsed.strengths || ''),
    weaknesses: String(parsed.weaknesses || ''),
    pacingNote: String(parsed.pacingNote || ''),
    studyPlan: String(parsed.studyPlan || ''),
  };
}

export async function runSolveHint(body: Record<string, unknown>) {
  const { subject, topic, questionType, prompt, options, statements } = body as {
    subject?: string;
    topic?: string;
    questionType?: string;
    prompt?: string;
    options?: string[];
    statements?: string[];
  };

  const cleanPrompt = String(prompt || '').trim();
  if (!cleanPrompt) {
    throw new ApiValidationError('Thiếu nội dung câu hỏi để tạo gợi ý hướng giải.');
  }

  const safeOptions = Array.isArray(options)
    ? options.slice(0, 4).map((opt, idx) => `${'ABCD'[idx]}. ${String(opt || '').slice(0, 300)}`)
    : [];
  const safeStatements = Array.isArray(statements)
    ? statements.slice(0, 4).map((st, idx) => `${'abcd'[idx]}) ${String(st || '').slice(0, 300)}`)
    : [];

  const aiPrompt = `Bạn là giáo viên Vật lí THPT tại Việt Nam đang gợi ý hướng tư duy cho học sinh trong Chế độ Luyện tập.

Thông tin câu hỏi:
- Môn học: ${String(subject || 'Vật lí')}
- Chuyên đề: ${String(topic || 'Tổng hợp')}
- Dạng câu: ${String(questionType || 'mcq')}
- Đề bài: ${cleanPrompt.slice(0, 2200)}
${safeOptions.length > 0 ? `- Các phương án lựa chọn (chỉ để tham khảo ngữ cảnh, KHÔNG chọn đáp án):\n${safeOptions.join('\n')}` : ''}
${safeStatements.length > 0 ? `- Các mệnh đề a, b, c, d (KHÔNG kết luận Đúng hay Sai):\n${safeStatements.join('\n')}` : ''}

QUY TẮC TUYỆT ĐỐI BẮT BUỘC:
1. TUYỆT ĐỐI KHÔNG tiết lộ đáp án cuối cùng, KHÔNG ghi kết quả bằng số cuối cùng, KHÔNG nói chọn A/B/C/D, KHÔNG kết luận ý a/b/c/d là Đúng hay Sai.
2. Chỉ đưa ra:
   - "keyFormula": Công thức Vật lí hoặc định luật cốt lõi liên quan (dùng LaTeX $...$).
   - "firstStep": Bước tóm tắt dữ kiện, đổi đơn vị chuẩn SI hoặc phép biến đổi công thức ĐẦU TIÊN để học sinh tự thay số tính tiếp (dùng LaTeX $...$).
   - "conceptReminder": Lời nhắc ngắn 1-2 câu về bản chất hiện tượng giúp định hướng tư duy.
   - "watchOut": 1 lưu ý bẫy đơn vị/dấu/điều kiện áp dụng hay nhầm nhất ở dạng bài này.
3. Trả về ĐÚNG 1 JSON object có đủ 4 khóa trên.`;

  const response = await runMultimodalJsonAcrossPool({
    timeoutMs: 20_000,
    parts: [{ text: aiPrompt }],
    geminiConfig: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          keyFormula: { type: Type.STRING },
          firstStep: { type: Type.STRING },
          conceptReminder: { type: Type.STRING },
          watchOut: { type: Type.STRING },
        },
        required: ['keyFormula', 'firstStep', 'conceptReminder', 'watchOut'],
      },
    },
  });

  const parsed = parseAiJson<Record<string, unknown>>(response.text);
  return {
    keyFormula: String(parsed.keyFormula || '').slice(0, 500),
    firstStep: String(parsed.firstStep || '').slice(0, 900),
    conceptReminder: String(parsed.conceptReminder || '').slice(0, 500),
    watchOut: String(parsed.watchOut || '').slice(0, 400),
    ...(response.laneLabel ? { hintedBy: response.laneLabel } : {}),
  };
}

export async function runAnalyzeStudentProgress(body: Record<string, unknown>) {
  const { studentName, attempts, typeStats } = body as {
    studentName?: string;
    attempts?: unknown[];
    typeStats?: unknown[];
  };

  if (!Array.isArray(attempts) || attempts.length === 0) {
    throw new ApiValidationError('Chưa có lịch sử làm bài để phân tích tiến độ.');
  }

  const recentAttempts = attempts.slice(0, 15);
  const prompt = `Bạn là giáo viên cố vấn học tập THPT đang đồng hành và phân tích QUÁ TRÌNH TIẾN BỘ CÁ NHÂN qua nhiều lần làm bài của học sinh "${studentName || 'em'}".

Nhật ký các lần làm bài của riêng em (xếp theo thời gian):
${JSON.stringify(recentAttempts, null, 2)}

Năng lực tổng hợp theo từng dạng câu hỏi:
${JSON.stringify(typeStats || [], null, 2)}

NGUYÊN TẮC PHẢN HỒI:
- Chỉ tập trung vào sự tiến bộ của CHÍNH EM qua từng lần thử, TUYỆT ĐỐI KHÔNG so sánh với người khác, không tạo áp lực điểm số hay chê trách.
- Giọng văn ấm áp, khích lệ, chỉ rõ bước tiến và gợi ý ôn tập nhẹ nhàng, khả thi (xưng "thầy/cô", gọi "em"; công thức viết bằng $...$ nếu có). Trả về JSON gồm:
1. "learningStatus": Nhãn ngắn gọn tích cực về trạng thái hiện tại (VD: "Đang tiến bộ đều đặn", "Phong độ ổn định", "Đang xây nền tảng vững hơn", "Sẵn sàng bứt phá").
2. "overallAssessment": Đánh giá tổng quan 2-3 câu ghi nhận nỗ lực qua các lần làm bài và xu hướng điểm số của riêng em.
3. "strengths": Dạng bài hoặc thói quen học tập tích cực em đang giữ vững.
4. "patternsToFix": Một vài điểm nhỏ cần chú ý thêm qua các bài (ví dụ dạng bài hay mất điểm hoặc câu làm hơi nhanh) để em tối ưu kết quả nhẹ nhàng.
5. "nextGoalPlan": Mục tiêu vừa sức và 2 bước ôn tập cụ thể cho lần làm bài tiếp theo.`;

  const response = await generateContentWithRetry({
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          learningStatus: { type: Type.STRING },
          overallAssessment: { type: Type.STRING },
          strengths: { type: Type.STRING },
          patternsToFix: { type: Type.STRING },
          nextGoalPlan: { type: Type.STRING },
        },
        required: ['learningStatus', 'overallAssessment', 'strengths', 'patternsToFix', 'nextGoalPlan'],
      },
    },
  });

  const parsed = parseAiJson<Record<string, unknown>>(response.text);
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
    const raw = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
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
      topicTag: String(raw.topicTag || fallbackTopic || 'Chuyên đề chuẩn').slice(0, 120),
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
                      text: String(sObj.text || `Mệnh đề ${'abcd'[sIdx]}`).slice(0, 600),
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

export async function runParseReferenceWord(body: Record<string, unknown>) {
  const { annotatedText, subjectHint, titleHint } = body as {
    annotatedText?: string;
    subjectHint?: string;
    titleHint?: string;
  };
  if (!annotatedText?.trim()) {
    throw new ApiValidationError('Thiếu nội dung văn bản từ file Word để chuẩn hoá.');
  }

  const prompt = `Bạn là chuyên gia biên tập ngân hàng câu hỏi & học liệu chuẩn GDPT 2018 cho môn "${subjectHint || 'Tổng hợp'}".
Giáo viên vừa tải lên tài liệu Word (có thể là ngân hàng câu hỏi có đáp án gạch chân [U]...[/U] / bảng đáp án, hoặc chuyên đề lý thuyết + công thức + ví dụ minh hoạ).

Nhiệm vụ của bạn:
1. Tóm tắt phần kiến thức cốt lõi, định luật, công thức quan trọng, lưu ý bẫy thường gặp từ tài liệu vào "knowledgeSummary" (ngắn gọn, rõ ràng, có thể dùng LaTeX $...$).
2. Trích xuất toàn bộ câu hỏi mẫu hoặc ví dụ bài tập trong tài liệu thành mảng "items" (tối đa 45 câu quan trọng nhất nếu file rất dài). Nếu tài liệu chủ yếu là lý thuyết mà ít câu hỏi, hãy tạo thêm 3-5 câu mẫu chuẩn bám sát chính lý thuyết/công thức trong tài liệu đó.
3. Mỗi phần tử trong "items":
   - "type": "mcq" | "true_false" | "short_answer" | "essay"
   - "topicTag": Tên chuyên đề/dạng bài ngắn gọn của câu đó (VD: "Định luật Boyle", "Cực trị hàm số")
   - "difficulty": "nhan_biet" | "thong_hieu" | "van_dung"
   - "prompt": Nội dung câu hỏi (bỏ ký hiệu [U], [/U], [IMG_...])
   - Với "mcq": "options" gồm đúng 4 chuỗi (không kèm A./B./C./D.), "correctOption" (0..3, ưu tiên đọc từ phần được đánh dấu [U]...[/U] hoặc bảng đáp án cuối bài).
   - Với "true_false": "statements" gồm 4 phần tử { text, isTrue }.
   - Với "short_answer": "correctAnswer" là đáp số ngắn gọn.
   - "explanation": Lời giải chuẩn từng bước (nếu file gốc chưa ghi thì tự giải chi tiết theo đáp án đúng).
4. Công thức Toán/Lí/Hoá PHẢI viết bằng LaTeX chuẩn đặt trong $...$ hoặc $$...$$ (escape \\ đúng chuẩn JSON).

Tiêu đề gợi ý: "${titleHint || ''}"
Nội dung trích xuất từ file Word:
${annotatedText.slice(0, 42000)}`;

  const response = await generateContentWithRetry({
    contents: prompt,
    timeoutMs: 36_000,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          subject: { type: Type.STRING },
          topic: { type: Type.STRING },
          grade: { type: Type.STRING },
          knowledgeSummary: { type: Type.STRING },
          items: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                type: { type: Type.STRING },
                topicTag: { type: Type.STRING },
                difficulty: { type: Type.STRING },
                prompt: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                correctOption: { type: Type.INTEGER },
                statements: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      text: { type: Type.STRING },
                      isTrue: { type: Type.BOOLEAN },
                    },
                  },
                },
                correctAnswer: { type: Type.STRING },
                explanation: { type: Type.STRING },
              },
              required: ['type', 'topicTag', 'difficulty', 'prompt', 'explanation'],
            },
          },
        },
        required: ['title', 'subject', 'topic', 'knowledgeSummary', 'items'],
      },
    },
  });

  const parsed = parseAiJson<{
    title?: string;
    subject?: string;
    topic?: string;
    grade?: string;
    knowledgeSummary?: string;
    items?: Array<Record<string, unknown>>;
  }>(response.text);

  return {
    title: String(parsed.title || titleHint || 'Tài liệu chuẩn AI').slice(0, 200),
    subject: String(parsed.subject || subjectHint || 'Vật lí').slice(0, 80),
    topic: String(parsed.topic || '').slice(0, 160),
    grade: String(parsed.grade || 'THPT').slice(0, 40),
    knowledgeSummary: String(parsed.knowledgeSummary || '').slice(0, 8000),
    items: normalizeAiReferenceItems(parsed.items, parsed.topic || 'Chuyên đề chuẩn', 'ref_ai'),
  };
}

export async function runParseReferencePdf(body: Record<string, unknown>) {
  const { pdfBase64, startPage, endPage, subjectHint, titleHint, generatePracticeIfTheoryOnly } =
    body as {
      pdfBase64?: string;
      startPage?: number;
      endPage?: number;
      subjectHint?: string;
      titleHint?: string;
      generatePracticeIfTheoryOnly?: boolean;
    };
  if (!pdfBase64) {
    throw new ApiValidationError('Thiếu dữ liệu PDF để trích xuất.');
  }

  const sp = Number(startPage || 1);
  const ep = Number(endPage || sp);
  const pageLabel = sp === ep ? `trang ${sp}` : `từ trang ${sp} đến trang ${ep}`;

  const instruction = `Bạn là chuyên gia biên tập học liệu & ngân hàng câu hỏi chuẩn Chương trình GDPT 2018 cho môn "${subjectHint || 'Tổng hợp'}".
Đính kèm ở trên là trích đoạn sách giáo khoa / sách tham khảo / tài liệu PDF (${pageLabel}). Hãy đọc thật kỹ CẢ chữ in, bảng số liệu, hình vẽ minh hoạ, hộp công thức và các bài tập trong PDF (kể cả nếu PDF là bản scan).

Nhiệm vụ của bạn:
1. "title", "subject", "topic", "grade": Nhận diện tên chương/bài học chính trong đoạn PDF, môn học, chuyên đề và khối lớp (gợi ý tên tệp: "${titleHint || ''}").
2. "knowledgeSummary": Tóm tắt súc tích nhưng đầy đủ kiến thức cốt lõi, định nghĩa, định luật, công thức quan trọng (kèm đơn vị chuẩn và điều kiện áp dụng), lỗi sai thường gặp có trong đoạn sách này.
3. "items": Trích xuất TOÀN BỘ ví dụ mẫu, câu hỏi trắc nghiệm, Đúng/Sai, trả lời ngắn hoặc bài tập cuối bài xuất hiện trong đoạn PDF này (tối đa 35 câu mỗi lượt).
   ${
     generatePracticeIfTheoryOnly !== false
       ? '- Nếu đoạn PDF này chủ yếu là lý thuyết/bài học mà có ít câu hỏi bài tập, hãy tự biên soạn thêm 3-5 câu hỏi mẫu chuẩn (ưu tiên Trắc nghiệm / Đúng-Sai / Trả lời ngắn) bám sát chính xác công thức và ví dụ trong đoạn sách vừa đọc.'
       : ''
   }
   - Mỗi phần tử trong "items":
     * "type": "mcq" | "true_false" | "short_answer" | "essay"
     * "topicTag": Tên mục/dạng bài ngắn gọn (VD: "Định luật Charles", "Khảo sát hàm số")
     * "difficulty": "nhan_biet" | "thong_hieu" | "van_dung"
     * "prompt": Nội dung câu hỏi rõ ràng, đầy đủ dữ kiện (nếu đề trong sách có bảng số liệu ngắn thì chép đủ số liệu vào đề).
     * Với "mcq": "options" gồm đúng 4 phương án (không kèm A./B./C./D.), "correctOption" (0..3).
     * Với "true_false": "statements" gồm 4 mệnh đề { text, isTrue }.
     * Với "short_answer": "correctAnswer" là đáp số ngắn gọn (VD "2,5" hoặc "120").
     * "explanation": Lời giải chuẩn từng bước theo phương pháp của sách giáo khoa (tự giải chi tiết nếu sách chỉ ghi đáp án hoặc chưa ghi lời giải).
4. Mọi công thức Toán/Vật lí/Hoá học PHẢI viết bằng LaTeX chuẩn đặt trong $...$ hoặc $$...$$ (escape \\ đúng chuẩn JSON).`;

  const response = await generateContentWithRetry({
    timeoutMs: 46_000,
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: 'application/pdf',
            data: pdfBase64,
          },
        },
        { text: instruction },
      ],
    },
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          subject: { type: Type.STRING },
          topic: { type: Type.STRING },
          grade: { type: Type.STRING },
          knowledgeSummary: { type: Type.STRING },
          items: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                type: { type: Type.STRING },
                topicTag: { type: Type.STRING },
                difficulty: { type: Type.STRING },
                prompt: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                correctOption: { type: Type.INTEGER },
                statements: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      text: { type: Type.STRING },
                      isTrue: { type: Type.BOOLEAN },
                    },
                  },
                },
                correctAnswer: { type: Type.STRING },
                explanation: { type: Type.STRING },
              },
              required: ['type', 'topicTag', 'difficulty', 'prompt', 'explanation'],
            },
          },
        },
        required: ['title', 'subject', 'topic', 'knowledgeSummary', 'items'],
      },
    },
  });

  const parsed = parseAiJson<{
    title?: string;
    subject?: string;
    topic?: string;
    grade?: string;
    knowledgeSummary?: string;
    items?: Array<Record<string, unknown>>;
  }>(response.text);

  return {
    title: String(parsed.title || titleHint || 'Tài liệu PDF chuẩn').slice(0, 200),
    subject: String(parsed.subject || subjectHint || 'Vật lí').slice(0, 80),
    topic: String(parsed.topic || '').slice(0, 160),
    grade: String(parsed.grade || 'THPT').slice(0, 40),
    knowledgeSummary: String(parsed.knowledgeSummary || '').slice(0, 8000),
    items: normalizeAiReferenceItems(
      parsed.items,
      parsed.topic || titleHint || 'Sách PDF chuẩn',
      `ref_pdf_p${sp}`
    ),
  };
}

export type VercelLikeRequest = IncomingMessage & {
  method?: string;
  body?: unknown;
};

export type VercelLikeResponse = ServerResponse & {
  status?: (code: number) => VercelLikeResponse;
  json?: (data: unknown) => void;
};

export async function readJsonBody(req: VercelLikeRequest): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string') {
    const trimmed = req.body.trim();
    if (!trimmed) return {};
    try {
      const parsed = JSON.parse(trimmed);
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
    } catch {
      throw new ApiValidationError('Dữ liệu JSON gửi lên không hợp lệ.', 400);
    }
  }

  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
  } catch {
    throw new ApiValidationError('Dữ liệu JSON gửi lên không hợp lệ.', 400);
  }
}

export function sendJson(
  res: VercelLikeResponse,
  statusCode: number,
  data: unknown,
  headers?: Record<string, string>
): void {
  if (headers) {
    for (const [k, v] of Object.entries(headers)) {
      res.setHeader(k, v);
    }
  }
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    const nextRes = res.status(statusCode);
    if (typeof nextRes.json === 'function') {
      nextRes.json(data);
      return;
    }
  }
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}

export function makeVercelPostHandler(
  runner: (body: Record<string, unknown>) => Promise<unknown>,
  options?: { allowMultiAiPool?: boolean }
) {
  return async function handler(
    req: VercelLikeRequest,
    res: VercelLikeResponse
  ): Promise<void> {
    if (req.method === 'OPTIONS') {
      sendJson(res, 204, {});
      return;
    }
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'Method Not Allowed. Vui lòng gửi POST.' });
      return;
    }

    try {
      const hasGemini = Boolean(
        process.env.GEMINI_API_KEY ||
          process.env.GEMINI_API_KEYS ||
          process.env.VITE_GEMINI_API_KEY ||
          process.env.VITE_GEMINI_API_KEYS
      );
      const hasAnyKey = options?.allowMultiAiPool
        ? hasAnyMultiAiKeyConfigured()
        : hasGemini;

      if (!hasAnyKey) {
        sendJson(res, 503, {
          error:
            'GEMINI_API_KEY chưa được cấu hình trên Vercel Environment Variables. Vui lòng thêm GEMINI_API_KEY hoặc dùng VITE_GEMINI_API_KEY dự phòng.',
        });
        return;
      }

      const body = await readJsonBody(req);
      const data = await runner(body);
      sendJson(res, 200, data);
    } catch (error) {
      const { status, body } = mapAiErrorToHttp(error);
      sendJson(res, status, body);
    }
  };
}
