import { GoogleGenAI } from '@google/genai';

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

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    sendJson(res, 503, {
      error:
        'Chưa cấu hình biến môi trường GEMINI_API_KEY trên máy chủ (Vercel Environment Variables hoặc Settings > Secrets).',
    });
    return;
  }

  const geminiClient = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  let uploadedGeminiFileName = '';

  try {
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
      Number.isFinite(durationRaw) && durationRaw >= 1
        ? Math.min(3600, Math.round(durationRaw))
        : 90;
    const qCountRaw = Number(body.questionCount);
    const questionCount =
      Number.isFinite(qCountRaw) && qCountRaw >= 1 ? Math.min(5, Math.round(qCountRaw)) : 5;

    const hasInlinePayload =
      typeof body.videoBase64 === 'string' && body.videoBase64.trim().length > 0;
    const rawVideoBase64 = String(body.videoBase64 ?? '')
      .replace(/^data:[^;]+;base64,/i, '')
      .trim();
    const rawVideoMime = String(body.videoMimeType ?? 'video/mp4').trim().toLowerCase();

    let youtubeMeta: { title: string; author: string } | null = null;
    const ytId = extractYouTubeVideoIdServer(videoUrl);

    // Strict input media guardrail: only proceed with ready video media (inlineData or fileData)
    let videoBlock:
      | { type: 'video'; mime_type: string; data: string }
      | { type: 'video'; uri: string; mime_type?: string }
      | null = null;
    let analyzedMode: 'inlineData' | 'fileData' = 'inlineData';

    if (hasInlinePayload) {
      if (!/^video\/(mp4|webm|quicktime|mov|mpeg)$/i.test(rawVideoMime)) {
        sendJson(res, 400, {
          error: `Định dạng video (${rawVideoMime || 'unknown'}) chưa được hỗ trợ. Vui lòng dùng .mp4, .webm hoặc .mov.`,
        });
        return;
      }
      if (rawVideoBase64.length < 128 || rawVideoBase64.length > 21_500_000) {
        sendJson(res, 400, {
          error:
            rawVideoBase64.length > 21_500_000
              ? 'Tệp video inlineData vượt quá giới hạn (~15 MB). Vui lòng nén video ngắn hơn hoặc dán link MP4/YouTube.'
              : 'Dữ liệu tệp video (inlineData) bị rỗng hoặc lỗi đọc. Vui lòng chọn lại tệp video.',
        });
        return;
      }
      const safeVideoMime =
        rawVideoMime === 'video/quicktime' ? 'video/mov' : rawVideoMime;
      videoBlock = {
        type: 'video',
        mime_type: safeVideoMime,
        data: rawVideoBase64,
      };
      analyzedMode = 'inlineData';
    } else if (ytId) {
      youtubeMeta = await fetchYouTubeOembedInfo(ytId);
      if (!youtubeMeta) {
        sendJson(res, 422, {
          error:
            'Không đọc được thông tin/media từ link YouTube này (video có thể đang ở chế độ riêng tư, bị xóa hoặc chặn nhúng). Hệ thống dừng lại để tránh đoán mò từ tiêu đề/mô tả.',
        });
        return;
      }
      if (!title && youtubeMeta.title) {
        title = youtubeMeta.title;
      }
      videoBlock = {
        type: 'video',
        uri: `https://www.youtube.com/watch?v=${ytId}`,
      };
      analyzedMode = 'fileData';
    } else if (videoUrl) {
      const fetchCtrl = new AbortController();
      const fetchTimer = setTimeout(() => fetchCtrl.abort(), 20_000);
      let fetchedBuf: Buffer;
      let fetchedMime = 'video/mp4';
      try {
        const mediaResp = await fetch(videoUrl, { signal: fetchCtrl.signal });
        if (!mediaResp.ok) {
          sendJson(res, 422, {
            error: `Không tải được tệp video từ URL (HTTP ${mediaResp.status}). Hệ thống dừng phân tích vì thiếu video media hợp lệ.`,
          });
          return;
        }
        const ct = (mediaResp.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
        const urlLooksVideo = /\.(mp4|webm|mov|mpeg|mpg)(\?|$)/i.test(videoUrl);
        if (!ct.startsWith('video/') && !(ct === 'application/octet-stream' && urlLooksVideo)) {
          sendJson(res, 422, {
            error: `Đường dẫn không trả về tệp video trực tiếp (nhận được "${ct || 'unknown'}"). Vui lòng dán link tệp .mp4/.webm trực tiếp, link YouTube công khai, hoặc tải tệp video lên.`,
          });
          return;
        }
        fetchedMime =
          ct === 'video/quicktime'
            ? 'video/mov'
            : ct.startsWith('video/')
              ? ct
              : 'video/mp4';

        const arrBuf = await mediaResp.arrayBuffer();
        fetchedBuf = Buffer.from(arrBuf);
      } catch (fetchErr) {
        const reason = fetchErr instanceof Error ? fetchErr.message : String(fetchErr);
        sendJson(res, 422, {
          error: `Lỗi đọc video media từ URL: ${reason.slice(0, 180)}. Tuyệt đối không sinh câu hỏi thay thế từ tiêu đề/mô tả.`,
        });
        return;
      } finally {
        clearTimeout(fetchTimer);
      }

      if (fetchedBuf.byteLength < 1024 || fetchedBuf.byteLength > 25 * 1024 * 1024) {
        sendJson(res, 422, {
          error:
            fetchedBuf.byteLength > 25 * 1024 * 1024
              ? 'Tệp video từ URL lớn hơn 25 MB. Vui lòng chọn video ngắn hơn.'
              : 'Tệp video tải về quá nhỏ hoặc bị hỏng.',
        });
        return;
      }

      try {
        const uploaded = await geminiClient.files.upload({
          file: new Blob([new Uint8Array(fetchedBuf)], { type: fetchedMime }),
          config: {
            mimeType: fetchedMime,
            displayName: title || 'physics-life-video',
          },
        });
        let currentFile = uploaded;
        if (currentFile.name) {
          uploadedGeminiFileName = currentFile.name;
        }
        const deadline = Date.now() + 25_000;
        while (currentFile.state === 'PROCESSING' && Date.now() < deadline && currentFile.name) {
          await new Promise((r) => setTimeout(r, 1200));
          currentFile = await geminiClient.files.get({ name: currentFile.name });
        }
        if (currentFile.state !== 'ACTIVE' || !currentFile.uri) {
          sendJson(res, 422, {
            error: `Video fileData chưa ở trạng thái sẵn sàng ACTIVE (trạng thái hiện tại: ${currentFile.state || 'UNKNOWN'}). Vui lòng thử lại sau.`,
          });
          return;
        }
        videoBlock = {
          type: 'video',
          uri: currentFile.uri,
          mime_type: currentFile.mimeType || fetchedMime,
        };
        analyzedMode = 'fileData';
      } catch (uploadErr) {
        const msg = uploadErr instanceof Error ? uploadErr.message : String(uploadErr);
        sendJson(res, 422, {
          error: `Không thể nạp video vào Gemini File API: ${msg.slice(0, 180)}`,
        });
        return;
      }
    }

    if (!videoBlock) {
      sendJson(res, 400, {
        error:
          'Thiếu video media hợp lệ (fileData / inlineData ở trạng thái sẵn sàng). Vui lòng tải tệp video ngắn hoặc dán link video hợp lệ — hệ thống tuyệt đối không đoán câu hỏi từ tiêu đề/mô tả.',
      });
      return;
    }

    const validAnswerTypes = ['mcq', 'true_false', 'number_fill', 'text_fill'] as const;

    const systemInstruction = [
      `Bạn là giáo viên Vật lí sáng tạo của nền tảng 10điểmly (chương trình Vật lí THPT Khối ${grade} - GDPT 2018 Việt Nam).`,
      'NGUYÊN TẮC CỐT LÕI ("XEM THẬT MỚI ĐẶT CÂU HỎI, KHÔNG ĐOÁN MÒ"):',
      '- BẮT BUỘC xem toàn bộ hình ảnh và lắng nghe toàn bộ lời nói/âm thanh trong video đính kèm.',
      '- CHỈ đặt câu hỏi tại đúng các đoạn video THỰC SỰ có nhắc tới hoặc trình diễn kiến thức/hiện tượng Vật lí (ví dụ: nguyên lí cảm ứng điện từ, dòng điện xoáy Foucault, truyền nhiệt, lực ma sát, áp suất, vật liệu/đơn vị chuẩn SI...).',
      '- Nếu một đoạn không có kiến thức Vật lí rõ ràng, hãy bỏ qua đoạn đó. TUYỆT ĐỐI KHÔNG bịa số liệu, không đoán mò từ tiêu đề hay ghi chú ngoài video.',
      '- Nếu toàn bộ video không có nội dung Vật lí rõ ràng hoặc không đọc được hình/tiếng, trả về mảng "questions": [] và giải thích rõ trong "noPhysicsReason".',
      '',
      `Số lượng mục tiêu: tối đa ${questionCount} câu (hoặc ít hơn nếu video ngắn chỉ có ít đoạn chứa kiến thức Vật lí).`,
      '=== PHÂN BỔ 4 ĐỊNH DẠNG TRẢ LỜI (field "questionType") ===',
      questionCount >= 4
        ? `Khi tạo đủ ${questionCount} câu, BẮT BUỘC phân bổ ĐỦ CẢ 4 LOẠI sau (mỗi loại ít nhất 1 câu):`
        : `Chọn tối đa ${questionCount} loại khác nhau trong 4 loại sau:`,
      '1. "mcq": Trắc nghiệm 4 lựa chọn — điền "options" (ĐÚNG 4 phương án ngắn gọn, không ghi A./B./C./D.) và "answerIndex" (0..3).',
      '2. "true_false": Đúng / Sai — điền "tfItems" gồm 1 đến 4 nhận định [{ "text": "...", "isTrue": true/false }] bám sát video và "correctBool" (= tfItems[0].isTrue).',
      '3. "number_fill": Điền số + đơn vị chuẩn SI — chỉ dùng khi trong video/lời nói có nêu hoặc đo được con số cụ thể; điền "correctNumber" (số), "unit" (đơn vị SI chuẩn như "m/s", "N", "J", "kg", "°C", "V", "Hz" hoặc ""), "tolerance" (sai số ≥ 0).',
      '4. "text_fill": Điền từ / cụm từ ngắn (1–4 từ khóa Vật lí nghe/thấy trong video) — điền "acceptedAnswers" gồm 2–4 biến thể đáp án đúng.',
      '',
      '=== TRƯỜNG BẮT BUỘC TRÊN MỖI CÂU ===',
      `- timestampSec: SỐ NGUYÊN (giây) đúng thời điểm chi tiết/lời nói xuất hiện trong video, BẮT BUỘC thuộc [0, ${durationSec}].`,
      '- evidenceQuote: BẮT BUỘC có — trích dẫn ngắn gọn câu nói nghe được trong video hoặc mô tả chính xác chi tiết hình ảnh quan sát được ngay tại timestampSec làm căn cứ.',
      '- questionType: một trong 4 giá trị "mcq" | "true_false" | "number_fill" | "text_fill".',
      '- question: câu hỏi tiếng Việt tự nhiên, rõ ràng, không đánh số "Câu 1:".',
      '- explain: giải thích CÔ ĐỌNG 1–2 câu, bám sát hiện tượng vừa quan sát/nghe trong video (có thể dùng LaTeX trong $...$).',
    ].join('\n');

    const contextText = [
      `Khối lớp mục tiêu: Vật lí ${grade} · Chủ đề tham khảo: ${topic}`,
      `Thời lượng video: ${durationSec} giây (timestampSec bắt buộc nằm trong [0, ${durationSec}])`,
      title ? `Tiêu đề video (chỉ tham khảo ngữ cảnh, KHÔNG dùng để đoán thay cho nội dung video thật): ${title}` : '',
      description ? `Ghi chú thêm của giáo viên (chỉ tham khảo, chỉ đặt câu hỏi về những gì thực sự thấy/nghe trong video): ${description}` : '',
      '\nHãy phân tích trực tiếp video media đính kèm (cả hình ảnh lẫn lời nói) và trả về JSON theo đúng schema.',
    ]
      .filter(Boolean)
      .join('\n');

    let interaction;
    try {
      interaction = await geminiClient.interactions.create({
        model: 'gemini-helium',
        system_instruction: systemInstruction,
        input: [
          videoBlock,
          { type: 'text', text: contextText },
        ],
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
              noPhysicsReason: { type: 'string' },
              questions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    questionType: {
                      type: 'string',
                      enum: ['mcq', 'true_false', 'number_fill', 'text_fill'],
                    },
                    timestampSec: { type: 'integer' },
                    evidenceQuote: { type: 'string' },
                    question: { type: 'string' },
                    options: {
                      type: 'array',
                      items: { type: 'string' },
                    },
                    answerIndex: { type: 'integer' },
                    correctBool: { type: 'boolean' },
                    tfItems: {
                      type: 'array',
                      items: {
                        type: 'object',
                        properties: {
                          text: { type: 'string' },
                          isTrue: { type: 'boolean' },
                        },
                        required: ['text', 'isTrue'],
                      },
                    },
                    correctNumber: { type: 'number' },
                    unit: { type: 'string' },
                    tolerance: { type: 'number' },
                    acceptedAnswers: {
                      type: 'array',
                      items: { type: 'string' },
                    },
                    explain: { type: 'string' },
                  },
                  required: ['questionType', 'timestampSec', 'evidenceQuote', 'question', 'explain'],
                },
              },
            },
            required: ['videoTitle', 'videoSummary', 'questions'],
          },
        },
      });
    } catch (aiCallErr) {
      if (ytId) {
        const detail = aiCallErr instanceof Error ? aiCallErr.message : String(aiCallErr);
        sendJson(res, 422, {
          error: `Gemini không đọc được trực tiếp luồng media từ link YouTube này (${detail.slice(0, 140)}). Hệ thống dừng lại để tránh đoán mò từ tiêu đề/mô tả — thầy/cô hãy tải tệp video (.mp4/.webm ≤ 15 MB) hoặc dán link tệp MP4 trực tiếp.`,
        });
        return;
      }
      throw aiCallErr;
    }

    const jsonText = extractSafeJsonText(interaction.output_text);
    if (!jsonText) {
      sendJson(res, 502, {
        error: 'Gemini chưa trả về phản hồi JSON hợp lệ từ video. Thầy/cô vui lòng thử lại.',
      });
      return;
    }

    const parsed = JSON.parse(jsonText) as {
      videoTitle?: unknown;
      videoSummary?: unknown;
      noPhysicsReason?: unknown;
      questions?: Array<Record<string, unknown>>;
    };

    const rawList = Array.isArray(parsed.questions) ? parsed.questions : [];
    const cleaned = rawList
      .map((q, idx) => {
        const question = String(q?.question ?? '').trim().slice(0, 600);
        const evidenceQuote = String(q?.evidenceQuote ?? q?.evidence ?? '').trim().slice(0, 320);
        const explain = String(q?.explain ?? q?.explanation ?? '').trim().slice(0, 800);
        if (!question || !evidenceQuote || !explain) return null;

        const id = `vq_${Date.now().toString(36)}_${idx}_${Math.random().toString(36).slice(2, 6)}`;
        const rawFormat = String(q?.questionType ?? q?.type ?? '').trim().toLowerCase();
        const type = (validAnswerTypes as readonly string[]).includes(rawFormat)
          ? (rawFormat as (typeof validAnswerTypes)[number])
          : Array.isArray(q?.tfItems) || typeof q?.correctBool === 'boolean'
            ? 'true_false'
            : typeof q?.correctNumber === 'number'
              ? 'number_fill'
              : Array.isArray(q?.acceptedAnswers) && q.acceptedAnswers.length > 0
                ? 'text_fill'
                : 'mcq';

        const tsRaw = Number(q?.timestampSec);
        if (!Number.isFinite(tsRaw)) return null;
        const timestampSec = Math.max(0, Math.min(durationSec, Math.round(tsRaw)));

        const rawOptions = Array.isArray(q?.options)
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
        const options = [...rawOptions];
        while (options.length < 4) {
          options.push(`Lựa chọn ${String.fromCharCode(65 + options.length)}`);
        }
        const ansRaw = Number(q?.answerIndex);
        const answerIndex = Number.isFinite(ansRaw)
          ? Math.max(0, Math.min(3, Math.round(ansRaw)))
          : 0;

        const rawTfItems = Array.isArray(q?.tfItems) ? q.tfItems : [];
        const tfItems = rawTfItems
          .slice(0, 4)
          .map((item, tfIdx) => {
            const rec = item as Record<string, unknown> | null;
            const text = String(rec?.text ?? '').trim().slice(0, 300);
            if (!text) return null;
            return {
              id: `${id}_tf_${tfIdx}`,
              text,
              isTrue: typeof rec?.isTrue === 'boolean' ? rec.isTrue : true,
            };
          })
          .filter((x): x is { id: string; text: string; isTrue: boolean } => x !== null);
        const correctBool =
          tfItems.length > 0
            ? tfItems[0].isTrue
            : typeof q?.correctBool === 'boolean'
              ? q.correctBool
              : true;
        if (type === 'true_false' && tfItems.length === 0) {
          tfItems.push({
            id: `${id}_tf_0`,
            text: question,
            isTrue: correctBool,
          });
        }

        const numRaw = Number(q?.correctNumber);
        const correctNumber = Number.isFinite(numRaw) ? numRaw : 0;
        const unit = String(q?.unit ?? '').trim().slice(0, 32);
        const tolRaw = Number(q?.tolerance);
        const tolerance = Number.isFinite(tolRaw) ? Math.max(0, Math.min(100000, tolRaw)) : 0.05;

        const acceptedAnswersRaw = Array.isArray(q?.acceptedAnswers)
          ? q.acceptedAnswers
              .map((s) => String(s ?? '').trim().slice(0, 140))
              .filter(Boolean)
              .slice(0, 12)
          : [];
        const acceptedAnswers =
          acceptedAnswersRaw.length > 0 ? acceptedAnswersRaw : ['đáp án mẫu'];

        return {
          id,
          type,
          questionType: type,
          timestampSec,
          evidenceQuote,
          question,
          options,
          answerIndex,
          correctBool,
          tfItems,
          correctNumber,
          unit,
          tolerance,
          acceptedAnswers,
          explanation: explain,
          explain,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .slice(0, 5)
      .sort((a, b) => a.timestampSec - b.timestampSec);

    if (cleaned.length === 0) {
      const reason = String(parsed.noPhysicsReason ?? '').trim();
      sendJson(res, 422, {
        error:
          reason ||
          'AI không tìm thấy đủ căn cứ hình ảnh/lời nói về kiến thức Vật lí trong video này (mỗi câu bắt buộc có timestampSec, evidenceQuote và explain). Thầy/cô vui lòng kiểm tra lại video.',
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
  } finally {
    if (uploadedGeminiFileName) {
      void geminiClient.files.delete({ name: uploadedGeminiFileName }).catch(() => {});
    }
  }
}
