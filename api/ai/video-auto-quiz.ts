import { GoogleGenAI } from '@google/genai';

type AllowedQuestionType =
  | 'hien_tuong'
  | 'du_doan'
  | 'dung_sai'
  | 'bay_sai_lam'
  | 'cong_thuc_si';

interface NodeReqLike {
  method?: string;
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
  on?: (event: string, listener: (chunk?: unknown) => void) => void;
}

interface NodeResLike {
  statusCode: number;
  setHeader: (name: string, value: string | string[]) => void;
  end: (body?: string) => void;
  status?: (code: number) => NodeResLike;
  json?: (payload: unknown) => void;
}

const VALID_QTYPES: AllowedQuestionType[] = [
  'hien_tuong',
  'du_doan',
  'dung_sai',
  'bay_sai_lam',
  'cong_thuc_si',
];

function sendJson(res: NodeResLike, status: number, payload: unknown): void {
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    const next = res.status(status);
    if (typeof next.json === 'function') {
      next.json(payload);
      return;
    }
  }
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

function isSafeHttpUrlServer(raw: string): boolean {
  if (!raw) return false;
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

function extractYouTubeVideoIdServer(raw: string): string | null {
  if (!raw) return null;
  try {
    const u = new URL(raw);
    const host = u.hostname.replace(/^www\./i, '').toLowerCase();
    if (host === 'youtu.be') {
      const id = u.pathname.replace(/^\/+/, '').split('/')[0];
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      const v = u.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
      const m = u.pathname.match(/^\/(?:embed|shorts|live|v)\/([a-zA-Z0-9_-]{11})/);
      return m ? m[1] : null;
    }
  } catch {
    return null;
  }
  return null;
}

async function fetchYouTubeOembedInfo(
  videoId: string
): Promise<{ title: string; author: string } | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const watchUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
    const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`;
    const r = await fetch(oembedUrl, { signal: controller.signal });
    if (!r.ok) return null;
    const data = (await r.json()) as { title?: unknown; author_name?: unknown };
    return {
      title: String(data.title ?? '').trim().slice(0, 200),
      author: String(data.author_name ?? '').trim().slice(0, 120),
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function extractSafeJsonText(raw: string | undefined): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return '';
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenced) return fenced[1].trim();
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

async function parseRequestBody(req: NodeReqLike): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object') {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string') {
    return JSON.parse(req.body || '{}') as Record<string, unknown>;
  }
  if (typeof req.on !== 'function') return {};

  return new Promise((resolve, reject) => {
    const chunks: string[] = [];
    req.on?.('data', (chunk?: unknown) => {
      chunks.push(typeof chunk === 'string' ? chunk : String(chunk ?? ''));
    });
    req.on?.('end', () => {
      try {
        const raw = chunks.join('');
        resolve(raw ? (JSON.parse(raw) as Record<string, unknown>) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on?.('error', reject);
  });
}

function normalizeQuestionType(raw: unknown, idx: number): AllowedQuestionType {
  const val = String(raw ?? '').trim().toLowerCase();
  if (VALID_QTYPES.includes(val as AllowedQuestionType)) {
    return val as AllowedQuestionType;
  }
  return VALID_QTYPES[idx % VALID_QTYPES.length];
}

export default async function handler(req: NodeReqLike, res: NodeResLike): Promise<void> {
  res.setHeader('Allow', 'POST, OPTIONS');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, {
      error: `Phương thức ${req.method || 'UNKNOWN'} không được hỗ trợ tại /api/ai/video-auto-quiz. Vui lòng dùng POST.`,
      allowedMethods: ['POST', 'OPTIONS'],
    });
    return;
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      sendJson(res, 503, {
        error:
          'Chưa cấu hình biến môi trường GEMINI_API_KEY trên máy chủ (Vercel Environment Variables hoặc Settings > Secrets).',
      });
      return;
    }

    let body: Record<string, unknown>;
    try {
      body = await parseRequestBody(req);
    } catch {
      sendJson(res, 400, {
        error: 'Payload JSON gửi tới /api/ai/video-auto-quiz không hợp lệ.',
      });
      return;
    }

    const rawUrl = String(body.videoUrl ?? '').trim().slice(0, 1000);
    const videoUrl = isSafeHttpUrlServer(rawUrl) ? rawUrl : '';
    let title = String(body.title ?? '').trim().slice(0, 200);
    const description = String(body.description ?? '').trim().slice(0, 2000);
    const gradeRaw = String(body.grade ?? '12').trim();
    const grade: '10' | '11' | '12' =
      gradeRaw === '10' || gradeRaw === '11' ? gradeRaw : '12';
    const topic = String(body.topic ?? 'Vật lí & Đời sống').trim().slice(0, 120);
    const durationRaw = Number(body.durationSec);
    const durationSec =
      Number.isFinite(durationRaw) && durationRaw >= 10
        ? Math.min(3600, Math.round(durationRaw))
        : 90;
    const qCountRaw = Number(body.questionCount);
    const questionCount =
      Number.isFinite(qCountRaw) && qCountRaw >= 4 ? Math.min(5, Math.round(qCountRaw)) : 5;

    const rawVideoBase64 = String(body.videoBase64 ?? '')
      .replace(/^data:[^;]+;base64,/i, '')
      .trim();
    const rawVideoMime = String(body.videoMimeType ?? 'video/mp4').trim().toLowerCase();
    const hasInlineVideo =
      rawVideoBase64.length > 0 &&
      rawVideoBase64.length <= 16_500_000 &&
      /^video\/(mp4|webm|quicktime|mov)$/i.test(rawVideoMime);
    const safeVideoMime =
      rawVideoMime === 'video/mov' ? 'video/quicktime' : rawVideoMime;

    const rawFrames = Array.isArray(body.frames) ? body.frames.slice(0, 8) : [];
    const safeFrames = rawFrames
      .map((f) => {
        const rec = f as { timestampSec?: unknown; base64?: unknown; mimeType?: unknown };
        const base64 = String(rec?.base64 ?? '')
          .replace(/^data:[^;]+;base64,/i, '')
          .trim();
        const mimeType = String(rec?.mimeType ?? 'image/jpeg').trim().toLowerCase();
        const tsRaw = Number(rec?.timestampSec);
        const ts = Number.isFinite(tsRaw) ? Math.max(0, Math.min(durationSec, Math.round(tsRaw))) : 0;
        if (!base64 || base64.length > 1_500_000) return null;
        if (!/^image\/(jpeg|jpg|png|webp)$/i.test(mimeType)) return null;
        return {
          timestampSec: ts,
          base64,
          mimeType: mimeType === 'image/jpg' ? 'image/jpeg' : mimeType,
        };
      })
      .filter(
        (x): x is { timestampSec: number; base64: string; mimeType: string } => x !== null
      );

    let youtubeMeta: { title: string; author: string } | null = null;
    const ytId = extractYouTubeVideoIdServer(videoUrl);
    if (ytId) {
      youtubeMeta = await fetchYouTubeOembedInfo(ytId);
      if (!title && youtubeMeta?.title) {
        title = youtubeMeta.title;
      }
    }

    if (!videoUrl && !hasInlineVideo && safeFrames.length === 0 && !title && !description) {
      sendJson(res, 400, {
        error: 'Vui lòng nhập link video, tải tệp video ngắn, hoặc điền tiêu đề / mô tả video.',
      });
      return;
    }

    const analyzedMode: 'inline_video' | 'keyframes' | 'metadata' = hasInlineVideo
      ? 'inline_video'
      : safeFrames.length > 0
        ? 'keyframes'
        : 'metadata';

    const systemInstruction = [
      `Bạn là giáo viên Vật lí sáng tạo của nền tảng 10điểmly, chuyên xây dựng câu hỏi tương tác cho chuyên mục "Vật lí & Đời sống" (chương trình Vật lí THPT Khối ${grade} - GDPT 2018 Việt Nam).`,
      `Hãy phân tích nội dung video và tự soạn ĐÚNG ${questionCount} câu hỏi tương tác đa dạng, sắc bén, giàu tính gợi mở cho học sinh.`,
      'BẮT BUỘC phối hợp ĐA DẠNG các dạng câu hỏi sau (mỗi câu thuộc 1 dạng khác nhau, không lặp kiểu hỏi):',
      '1. "hien_tuong" — Trắc nghiệm hiện tượng thực tế: giải thích bản chất "Vì sao?", cơ chế Vật lí đằng sau hình ảnh trong video.',
      '2. "du_doan" — Dự đoán trước mốc thời gian: tạm dừng ngay trước bước ngoặt thí nghiệm/tình huống và hỏi "Theo em, điều gì sắp xảy ra ngay sau khoảnh khắc này?".',
      '3. "dung_sai" — Nhận định Đúng / Sai: kiểm tra khả năng phân biệt phát biểu chính xác nhất (bắt buộc trình bày thành 4 lựa chọn A/B/C/D dạng "Đúng vì..." / "Sai vì..." để học sinh không đoán mò).',
      '4. "bay_sai_lam" — Bẫy sai lầm thường gặp: khai thác hiểu lầm phổ biến của học sinh THPT (nhầm chiều vectơ, nhầm dấu nhiệt/công, nhầm khối lượng và trọng lượng, quên điều kiện áp dụng...).',
      ...(questionCount >= 5
        ? ['5. "cong_thuc_si" — Liên hệ công thức & đơn vị SI: gắn hiện tượng trong video với công thức định lượng (LaTeX trong dấu $...$) và đơn vị chuẩn hệ SI.']
        : []),
      'Yêu cầu định dạng JSON cho từng câu hỏi:',
      `- timestampSec: số nguyên (giây) tăng dần hợp lý trong khoảng 3 đến ${Math.max(10, durationSec - 2)}, cách nhau đều đặn.`,
      '- questionType: một trong 5 giá trị "hien_tuong" | "du_doan" | "dung_sai" | "bay_sai_lam" | "cong_thuc_si".',
      '- question: câu hỏi tiếng Việt tự nhiên, súc tích, không đánh số thứ tự "Câu 1:".',
      '- options: ĐÚNG 4 phương án ngắn gọn, không ghi tiền tố A./B./C./D., các phương án nhiễu phải hợp lí về Vật lí.',
      '- answerIndex: số nguyên từ 0 đến 3 chỉ đáp án đúng; phân bổ đa dạng giữa 0, 1, 2, 3.',
      '- explanation: giải thích ngắn gọn (1–2 câu), có thể dùng công thức LaTeX trong dấu $...$ và nêu rõ đơn vị SI nếu liên quan.',
    ].join('\n');

    const contextText = [
      `Khối lớp mục tiêu: Vật lí ${grade}`,
      `Chủ đề: ${topic}`,
      title ? `Tiêu đề video: ${title}` : '',
      youtubeMeta?.author ? `Kênh / Tác giả video: ${youtubeMeta.author}` : '',
      videoUrl ? `Đường dẫn video: ${videoUrl}` : '',
      `Thời lượng video ước tính: ${durationSec} giây`,
      description ? `Mô tả / ghi chú của giáo viên:\n${description}` : '',
      analyzedMode === 'inline_video'
        ? '\nHãy quan sát kỹ hình ảnh, âm thanh và các khoảnh khắc thực tế trong video đính kèm để chọn mốc timestampSec chính xác.'
        : analyzedMode === 'keyframes'
          ? `\nĐã trích xuất ${safeFrames.length} khung hình thực tế từ video kèm mốc giây tương ứng. Hãy quan sát các khung hình để đặt câu hỏi sát thực tế.`
          : '\nHãy bám sát tiêu đề, kênh, đường dẫn và mô tả video để thiết kế câu hỏi Vật lí đời sống chính xác, hấp dẫn và sát thời lượng.',
    ]
      .filter(Boolean)
      .join('\n');

    const contentBlocks: Array<
      | { type: 'video'; mime_type: string; data: string }
      | { type: 'image'; mime_type: string; data: string }
      | { type: 'text'; text: string }
    > = [];

    if (hasInlineVideo) {
      contentBlocks.push({
        type: 'video',
        mime_type: safeVideoMime,
        data: rawVideoBase64,
      });
    } else if (safeFrames.length > 0) {
      for (const frame of safeFrames) {
        contentBlocks.push({
          type: 'text',
          text: `[Khung hình tại giây ${frame.timestampSec}]`,
        });
        contentBlocks.push({
          type: 'image',
          mime_type: frame.mimeType,
          data: frame.base64,
        });
      }
    }
    contentBlocks.push({ type: 'text', text: contextText });

    const geminiClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const interaction = await geminiClient.interactions.create({
      model: 'gemini-helium',
      system_instruction: systemInstruction,
      input: hasInlineVideo || safeFrames.length > 0 ? contentBlocks : contextText,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            videoTitle: { type: 'string' },
            videoSummary: { type: 'string' },
            questions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  timestampSec: { type: 'integer' },
                  questionType: {
                    type: 'string',
                    enum: VALID_QTYPES,
                  },
                  question: { type: 'string' },
                  options: {
                    type: 'array',
                    items: { type: 'string' },
                  },
                  answerIndex: { type: 'integer' },
                  explanation: { type: 'string' },
                },
                required: [
                  'timestampSec',
                  'questionType',
                  'question',
                  'options',
                  'answerIndex',
                  'explanation',
                ],
              },
            },
          },
          required: ['videoTitle', 'videoSummary', 'questions'],
        },
      },
    });

    const jsonText = extractSafeJsonText(interaction.output_text);
    if (!jsonText) {
      sendJson(res, 502, {
        error: 'Gemini chưa trả về bộ câu hỏi hợp lệ. Thầy/cô vui lòng thử lại.',
      });
      return;
    }

    const parsed = JSON.parse(jsonText) as {
      videoTitle?: unknown;
      videoSummary?: unknown;
      questions?: Array<Record<string, unknown>>;
    };

    const rawList = Array.isArray(parsed.questions) ? parsed.questions : [];
    const cleaned = rawList
      .map((q, idx) => {
        const question = String(q?.question ?? '').trim().slice(0, 600);
        const options = Array.isArray(q?.options)
          ? q.options
              .map((o) =>
                String(o ?? '')
                  .trim()
                  .replace(/^[A-D]\s*[.):]\s*/i, '')
                  .slice(0, 260)
              )
              .filter(Boolean)
              .slice(0, 4)
          : [];
        const explanation = String(q?.explanation ?? '').trim().slice(0, 800);
        const ansRaw = Number(q?.answerIndex);
        const answerIndex = Number.isFinite(ansRaw)
          ? Math.max(0, Math.min(3, Math.round(ansRaw)))
          : 0;
        const fallbackTs = Math.max(
          3,
          Math.round(((idx + 1) / (Math.max(1, rawList.length) + 1)) * durationSec)
        );
        const tsRaw = Number(q?.timestampSec);
        const timestampSec = Number.isFinite(tsRaw)
          ? Math.max(0, Math.min(Math.max(10, durationSec), Math.round(tsRaw)))
          : fallbackTs;

        if (!question || options.length < 4) return null;
        return {
          id: `vq_${Date.now().toString(36)}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
          timestampSec,
          questionType: normalizeQuestionType(q?.questionType, idx),
          question,
          options,
          answerIndex,
          explanation:
            explanation || 'Quan sát kỹ hiện tượng Vật lí trong video để rút ra kết luận chính xác.',
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .slice(0, 5)
      .sort((a, b) => a.timestampSec - b.timestampSec);

    if (cleaned.length === 0) {
      sendJson(res, 502, {
        error:
          'Gemini chưa tạo đủ 4 lựa chọn hợp lệ cho câu hỏi. Thầy/cô bổ sung mô tả ngắn về video rồi thử lại nhé.',
      });
      return;
    }

    sendJson(res, 200, {
      videoTitle:
        title ||
        String(parsed.videoTitle ?? '').trim().slice(0, 200) ||
        'Video Vật lí & Đời sống',
      videoSummary: String(parsed.videoSummary ?? '').trim().slice(0, 1000),
      analyzedMode,
      youtubeAuthor: youtubeMeta?.author || '',
      questions: cleaned,
    });
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : String(err);
    if (rawMsg.includes('429') || rawMsg.includes('RESOURCE_EXHAUSTED')) {
      sendJson(res, 429, {
        error: 'Trợ lý AI đang tạm hết hạn mức lượt hỏi. Vui lòng thử lại sau ít phút.',
      });
      return;
    }
    if (rawMsg.includes('401') || rawMsg.includes('403') || rawMsg.includes('API_KEY_INVALID')) {
      sendJson(res, 403, {
        error: 'Khóa Gemini API chưa hợp lệ hoặc chưa có quyền. Vui lòng kiểm tra GEMINI_API_KEY.',
      });
      return;
    }
    sendJson(res, 502, {
      error: `Không thể kết nối AI Auto-Quiz lúc này: ${rawMsg.slice(0, 200)}`,
    });
  }
}
