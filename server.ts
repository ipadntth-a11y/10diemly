import { GoogleGenAI } from '@google/genai';
import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const defaultJsonParser = express.json({ limit: '8mb' });
app.use((req, res, next) => {
  if (req.path === '/api/ai/video-auto-quiz') {
    next();
    return;
  }
  defaultJsonParser(req, res, next);
});

interface TutorHistoryTurn {
  role: 'user' | 'assistant';
  text: string;
}

interface TutorChatPayload {
  userMessage?: unknown;
  examTitle?: unknown;
  subject?: unknown;
  questionContext?: unknown;
  wrongQuestionsSummary?: unknown;
  history?: unknown;
}

const geminiClient = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

app.post('/api/ai/tutor-chat', async (req: Request, res: Response) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Vui lòng kiểm tra mục Settings > Secrets.',
      });
      return;
    }

    const body = (req.body || {}) as TutorChatPayload;
    const userMessage = String(body.userMessage ?? '').trim().slice(0, 2000);
    if (!userMessage) {
      res.status(400).json({ error: 'Vui lòng nhập câu hỏi cho Trợ lý AI.' });
      return;
    }

    const examTitle = String(body.examTitle ?? '').trim().slice(0, 200);
    const subject = String(body.subject ?? 'Vật lí').trim().slice(0, 80);
    const questionContext = String(body.questionContext ?? '').trim().slice(0, 3500);
    const wrongQuestionsSummary = String(body.wrongQuestionsSummary ?? '').trim().slice(0, 3500);

    const rawHistory = Array.isArray(body.history) ? body.history : [];
    const safeHistory: TutorHistoryTurn[] = rawHistory
      .slice(-8)
      .map((item) => {
        const rec = item as { role?: unknown; text?: unknown };
        const role: 'user' | 'assistant' = rec?.role === 'assistant' ? 'assistant' : 'user';
        const text = String(rec?.text ?? '').trim().slice(0, 2000);
        return { role, text };
      })
      .filter((t) => t.text.length > 0);

    const systemInstruction = [
      `Bạn là Trợ lý Gia sư ${subject} thân thiện của nền tảng học tập 10điểmly dành cho học sinh THPT Việt Nam.`,
      'Nhiệm vụ: giải thích ngắn gọn, rõ ràng, từng bước dễ hiểu bằng tiếng Việt; khích lệ tinh thần học sinh; mọi công thức toán/lý đặt trong dấu LaTeX $...$ (không dùng \\( \\) hay \\[ \\]).',
      'Khi giải thích câu sai: chỉ ra (1) lỗi sai phổ biến / vì sao cách làm của em chưa đúng, (2) công thức hoặc quy tắc đúng, (3) cách tính nhanh/bước giải rõ ràng, và (4) mẹo ghi nhớ ngắn gọn.',
      examTitle ? `Ngữ cảnh đề thi: ${examTitle}.` : '',
      questionContext ? `Câu hỏi học sinh đang hỏi:\n${questionContext}` : '',
      !questionContext && wrongQuestionsSummary
        ? `Tóm tắt các câu học sinh làm sai trong đề:\n${wrongQuestionsSummary}`
        : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    const inputSteps: Array<
      | { type: 'user_input'; content: Array<{ type: 'text'; text: string }> }
      | { type: 'model_output'; content: Array<{ type: 'text'; text: string }> }
    > = [
      ...safeHistory.map((turn) =>
        turn.role === 'assistant'
          ? { type: 'model_output' as const, content: [{ type: 'text' as const, text: turn.text }] }
          : { type: 'user_input' as const, content: [{ type: 'text' as const, text: turn.text }] }
      ),
      { type: 'user_input' as const, content: [{ type: 'text' as const, text: userMessage }] },
    ];

    const interaction = await geminiClient.interactions.create({
      model: 'gemini-helium',
      system_instruction: systemInstruction,
      input: safeHistory.length > 0 ? inputSteps : userMessage,
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const reply = (interaction.output_text ?? '').trim();
    if (!reply) {
      res.status(502).json({
        error: 'Trợ lý AI chưa trả về nội dung giải thích. Em thử hỏi lại sau giây lát nhé.',
      });
      return;
    }

    res.json({ reply });
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : String(err);
    console.error('[tutor-chat] Gemini error:', rawMsg);
    if (rawMsg.includes('429') || rawMsg.includes('RESOURCE_EXHAUSTED')) {
      res.status(429).json({
        error: 'Trợ lý AI đang tạm hết hạn mức lượt hỏi. Em thử lại sau ít phút hoặc nhắn cô/thầy nhé.',
      });
      return;
    }
    if (rawMsg.includes('401') || rawMsg.includes('403') || rawMsg.includes('API_KEY_INVALID')) {
      res.status(403).json({
        error: 'Khóa Gemini API chưa hợp lệ hoặc chưa có quyền. Vui lòng kiểm tra mục Settings > Secrets.',
      });
      return;
    }
    res.status(502).json({
      error: `Không thể kết nối Trợ lý AI lúc này: ${rawMsg.slice(0, 180)}`,
    });
  }
});

interface PracticeEssayGradePayload {
  prompt?: unknown;
  correctAnswer?: unknown;
  explanation?: unknown;
  maxScore?: unknown;
  studentText?: unknown;
  studentImages?: unknown;
  subject?: unknown;
}

interface ConvertEssaysPayload {
  subject?: unknown;
  questions?: unknown;
}

function handleGeminiRouteError(routeLabel: string, err: unknown, res: Response) {
  const rawMsg = err instanceof Error ? err.message : String(err);
  console.error(`[${routeLabel}] Gemini error:`, rawMsg);
  if (rawMsg.includes('429') || rawMsg.includes('RESOURCE_EXHAUSTED')) {
    res.status(429).json({
      error: 'Trợ lý AI đang tạm hết hạn mức lượt hỏi. Em thử lại sau ít phút nhé.',
    });
    return;
  }
  if (rawMsg.includes('401') || rawMsg.includes('403') || rawMsg.includes('API_KEY_INVALID')) {
    res.status(403).json({
      error: 'Khóa Gemini API chưa hợp lệ hoặc chưa có quyền. Vui lòng kiểm tra mục Settings > Secrets.',
    });
    return;
  }
  res.status(502).json({
    error: `Không thể kết nối AI lúc này: ${rawMsg.slice(0, 180)}`,
  });
}

function extractSafeJsonText(raw: string | undefined): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return '';
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1].trim() : trimmed;
}

app.post('/api/ai/grade-practice-essay', async (req: Request, res: Response) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Vui lòng kiểm tra mục Settings > Secrets.',
      });
      return;
    }

    const body = (req.body || {}) as PracticeEssayGradePayload;
    const prompt = String(body.prompt ?? '').trim().slice(0, 4000);
    const correctAnswer = String(body.correctAnswer ?? '').trim().slice(0, 2000);
    const explanation = String(body.explanation ?? '').trim().slice(0, 4000);
    const subject = String(body.subject ?? 'Vật lí').trim().slice(0, 80);
    const maxScoreRaw = Number(body.maxScore);
    const maxScore = Number.isFinite(maxScoreRaw) && maxScoreRaw > 0 ? Math.min(100, maxScoreRaw) : 1;
    const studentText = String(body.studentText ?? '').trim().slice(0, 4000);

    const rawImages = Array.isArray(body.studentImages) ? body.studentImages.slice(0, 2) : [];
    const safeImages = rawImages
      .map((item) => {
        const img = item as { base64?: unknown; mimeType?: unknown };
        const base64 = String(img?.base64 ?? '')
          .replace(/^data:[^;]+;base64,/i, '')
          .trim();
        const mimeType = String(img?.mimeType ?? 'image/jpeg').trim();
        if (!base64 || base64.length > 4_000_000) return null;
        if (!/^image\/(jpeg|jpg|png|webp)$/i.test(mimeType)) return null;
        return { base64, mimeType: mimeType === 'image/jpg' ? 'image/jpeg' : mimeType };
      })
      .filter((x): x is { base64: string; mimeType: string } => x !== null);

    if (!prompt) {
      res.status(400).json({ error: 'Thiếu nội dung đề bài tự luận để chấm.' });
      return;
    }
    if (!studentText && safeImages.length === 0) {
      res.status(400).json({
        error: 'Em hãy nhập lời giải hoặc tải ảnh bài làm trước khi bấm Chấm bằng AI nhé.',
      });
      return;
    }

    const systemInstruction = [
      `Bạn là giáo viên ${subject} tận tâm của nền tảng 10điểmly, đang chấm thử câu tự luận trong chế độ LUYỆN TẬP cho học sinh THPT Việt Nam.`,
      'Hãy chấm công tâm, rõ ràng theo đúng 3 ý chính: (1) Công thức / định luật, (2) Thay số & biến đổi, (3) Kết quả & đơn vị.',
      'Chấp nhận các cách trình bày tương đương đúng về bản chất Vật lí và sai số làm tròn hợp lý.',
      'Mọi công thức toán/lý đặt trong dấu LaTeX $...$ (không dùng \\( \\) hay \\[ \\]).',
      'Trả lời ngắn gọn, dễ hiểu, mang tính khích lệ học sinh. Tổng scorePercent phản ánh sát mức độ đúng thực tế (0 đến 100).',
    ].join('\n');

    const textPrompt = [
      `ĐỀ BÀI (thang điểm ${maxScore}đ):`,
      prompt,
      correctAnswer ? `\nĐÁP ÁN / KẾT QUẢ CHUẨN:\n${correctAnswer}` : '',
      explanation ? `\nHƯỚNG DẪN GIẢI CHI TIẾT:\n${explanation}` : '',
      studentText ? `\nBÀI LÀM HỌC SINH GÕ:\n${studentText}` : '\nBÀI LÀM HỌC SINH: (Xem trong ảnh bài giải đính kèm)',
      safeImages.length > 0 ? `\nLưu ý: Có ${safeImages.length} ảnh bài làm viết tay đính kèm. Hãy đọc kỹ chữ viết tay trong ảnh và tóm tắt ngắn gọn vào recognizedText.` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const contentBlocks: Array<
      | { type: 'image'; mime_type: string; data: string }
      | { type: 'text'; text: string }
    > = [
      ...safeImages.map((img) => ({
        type: 'image' as const,
        mime_type: img.mimeType,
        data: img.base64,
      })),
      { type: 'text' as const, text: textPrompt },
    ];

    const interaction = await geminiClient.interactions.create({
      model: 'gemini-helium',
      system_instruction: systemInstruction,
      input: safeImages.length > 0 ? contentBlocks : textPrompt,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            scorePercent: {
              type: 'integer',
              description: 'Tổng điểm phần trăm từ 0 đến 100.',
            },
            formulaPercent: {
              type: 'integer',
              description: 'Điểm phần trăm cho ý Công thức / định luật (0-100).',
            },
            formulaComment: {
              type: 'string',
              description: 'Nhận xét ngắn gọn ý Công thức.',
            },
            substitutionPercent: {
              type: 'integer',
              description: 'Điểm phần trăm cho ý Thay số & biến đổi (0-100).',
            },
            substitutionComment: {
              type: 'string',
              description: 'Nhận xét ngắn gọn ý Thay số.',
            },
            resultPercent: {
              type: 'integer',
              description: 'Điểm phần trăm cho ý Kết quả & Đơn vị (0-100).',
            },
            resultComment: {
              type: 'string',
              description: 'Nhận xét ngắn gọn ý Kết quả & Đơn vị.',
            },
            advice: {
              type: 'string',
              description: 'Lời khuyên sửa lỗi ngắn gọn 1-2 câu bằng tiếng Việt.',
            },
            recognizedText: {
              type: 'string',
              description: 'Tóm tắt bài làm đọc được từ ảnh (rỗng nếu không có ảnh).',
            },
          },
          required: [
            'scorePercent',
            'formulaPercent',
            'formulaComment',
            'substitutionPercent',
            'substitutionComment',
            'resultPercent',
            'resultComment',
            'advice',
            'recognizedText',
          ],
        },
      },
    });

    const jsonText = extractSafeJsonText(interaction.output_text);
    if (!jsonText) {
      res.status(502).json({
        error: 'AI chưa trả về kết quả chấm bài. Em thử bấm lại sau giây lát nhé.',
      });
      return;
    }

    const parsed = JSON.parse(jsonText) as {
      scorePercent?: number;
      formulaPercent?: number;
      formulaComment?: string;
      substitutionPercent?: number;
      substitutionComment?: string;
      resultPercent?: number;
      resultComment?: string;
      advice?: string;
      recognizedText?: string;
    };

    const clampPct = (v: unknown) => {
      const n = Number(v);
      if (!Number.isFinite(n)) return 0;
      return Math.max(0, Math.min(100, Math.round(n)));
    };

    const scorePercent = clampPct(parsed.scorePercent);
    const score = Number(((scorePercent / 100) * maxScore).toFixed(2));

    res.json({
      scorePercent,
      score,
      maxScore,
      criteria: [
        {
          key: 'formula',
          label: 'Công thức',
          scorePercent: clampPct(parsed.formulaPercent),
          comment: String(parsed.formulaComment ?? '').trim().slice(0, 400),
        },
        {
          key: 'substitution',
          label: 'Thay số',
          scorePercent: clampPct(parsed.substitutionPercent),
          comment: String(parsed.substitutionComment ?? '').trim().slice(0, 400),
        },
        {
          key: 'result_unit',
          label: 'Kết quả & Đơn vị',
          scorePercent: clampPct(parsed.resultPercent),
          comment: String(parsed.resultComment ?? '').trim().slice(0, 400),
        },
      ],
      advice: String(parsed.advice ?? '').trim().slice(0, 600),
      recognizedText: String(parsed.recognizedText ?? '').trim().slice(0, 1200),
    });
  } catch (err) {
    handleGeminiRouteError('grade-practice-essay', err, res);
  }
});

app.post('/api/ai/convert-essays-to-game', async (req: Request, res: Response) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Vui lòng kiểm tra mục Settings > Secrets.',
      });
      return;
    }

    const body = (req.body || {}) as ConvertEssaysPayload;
    const subject = String(body.subject ?? 'Vật lí').trim().slice(0, 80);
    const rawQuestions = Array.isArray(body.questions) ? body.questions.slice(0, 15) : [];

    const validQuestions = rawQuestions
      .map((item) => {
        const rec = item as {
          id?: unknown;
          prompt?: unknown;
          correctAnswer?: unknown;
          explanation?: unknown;
          maxScore?: unknown;
        };
        const id = String(rec?.id ?? '').trim().slice(0, 128);
        const prompt = String(rec?.prompt ?? '').trim().slice(0, 3000);
        const correctAnswer = String(rec?.correctAnswer ?? '').trim().slice(0, 1200);
        const explanation = String(rec?.explanation ?? '').trim().slice(0, 3000);
        if (!id || !prompt) return null;
        return { id, prompt, correctAnswer, explanation };
      })
      .filter(
        (x): x is { id: string; prompt: string; correctAnswer: string; explanation: string } =>
          x !== null
      );

    if (validQuestions.length === 0) {
      res.status(400).json({ error: 'Không có câu hỏi tự luận hợp lệ để chuyển đổi.' });
      return;
    }

    const systemInstruction = [
      `Bạn là chuyên gia thiết kế câu hỏi trò chơi giáo dục môn ${subject} của nền tảng 10điểmly.`,
      'Hãy chuyển MỖI câu hỏi tự luận được giao thành ĐÚNG 1 trong 3 dạng chơi nhanh:',
      '- "mcq": Trắc nghiệm nhanh gồm 4 phương án ngắn gọn bằng tiếng Việt (3 phương án nhiễu hợp lý về lỗi sai Vật lí phổ biến như quên đổi đơn vị, sai dấu, nhầm công thức) và correctOption từ 0 đến 3.',
      '- "numeric": Chỉ dùng khi bài toán có 1 kết quả số rõ ràng duy nhất. Trả về numericAnswer (chỉ gồm số, dấu chấm thập phân, ví dụ "12.5" hoặc "-3"), unit (ví dụ "m/s", "N", "J", hoặc rỗng nếu không có), và tolerance (mức sai số hợp lý, mặc định khoảng 2% hoặc 0.05).',
      '- "ordering": Sắp xếp thứ tự các bước giải theo logic Vật lí chuẩn (3 đến 5 bước ngắn gọn). Mảng correctOrderSteps phải sắp xếp ĐÚNG thứ tự từ bước 1 đến bước cuối.',
      'Ưu tiên đa dạng hợp lý: câu tính toán có số đẹp có thể chọn "mcq" hoặc "numeric"; câu chứng minh/giải thích/nhiều bước ưu tiên "ordering" hoặc "mcq".',
      'Mọi công thức toán/lý đặt trong dấu LaTeX $...$ (không dùng \\( \\) hay \\[ \\]).',
      'Giữ nguyên questionId đúng y hệt đầu vào. gamePrompt phải ngắn gọn, rõ ý, đủ dữ kiện để học sinh trả lời nhanh trên điện thoại.',
    ].join('\n');

    const promptBody = validQuestions
      .map(
        (q, i) =>
          `--- CÂU ${i + 1} ---\nquestionId: ${q.id}\nĐề bài:\n${q.prompt}\nĐáp án gốc: ${q.correctAnswer || '(Xem hướng dẫn giải)'}\nHướng dẫn giải gốc:\n${q.explanation || '(Không có)'}`
      )
      .join('\n\n');

    const interaction = await geminiClient.interactions.create({
      model: 'gemini-helium',
      system_instruction: systemInstruction,
      input: promptBody,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            variants: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  questionId: { type: 'string' },
                  format: { type: 'string', enum: ['mcq', 'numeric', 'ordering'] },
                  gamePrompt: { type: 'string' },
                  options: {
                    type: 'array',
                    items: { type: 'string' },
                    description: 'Đúng 4 phương án khi format="mcq", mảng rỗng nếu dạng khác.',
                  },
                  correctOption: {
                    type: 'integer',
                    description: 'Chỉ số 0..3 khi format="mcq", 0 nếu dạng khác.',
                  },
                  numericAnswer: {
                    type: 'string',
                    description: 'Chỉ số dùng dấu chấm thập phân khi format="numeric", rỗng nếu dạng khác.',
                  },
                  unit: {
                    type: 'string',
                    description: 'Đơn vị vật lí khi format="numeric", rỗng nếu không có.',
                  },
                  tolerance: {
                    type: 'number',
                    description: 'Sai số tuyệt đối cho phép khi format="numeric" (VD: 0.05).',
                  },
                  correctOrderSteps: {
                    type: 'array',
                    items: { type: 'string' },
                    description: '3 đến 5 bước theo ĐÚNG thứ tự khi format="ordering", mảng rỗng nếu dạng khác.',
                  },
                  explanation: {
                    type: 'string',
                    description: 'Lời giải tự luận đầy đủ, rõ ràng để học sinh xem sau khi trả lời.',
                  },
                },
                required: [
                  'questionId',
                  'format',
                  'gamePrompt',
                  'options',
                  'correctOption',
                  'numericAnswer',
                  'unit',
                  'tolerance',
                  'correctOrderSteps',
                  'explanation',
                ],
              },
            },
          },
          required: ['variants'],
        },
      },
    });

    const jsonText = extractSafeJsonText(interaction.output_text);
    if (!jsonText) {
      res.status(502).json({
        error: 'AI chưa chuyển đổi được câu tự luận. Em thử lại nhé.',
      });
      return;
    }

    const parsed = JSON.parse(jsonText) as { variants?: Array<Record<string, unknown>> };
    const rawList = Array.isArray(parsed.variants) ? parsed.variants : [];
    const sourceById = new Map(validQuestions.map((q) => [q.id, q]));

    const cleanedVariants = rawList
      .map((item) => {
        const questionId = String(item.questionId ?? '').trim();
        const src = sourceById.get(questionId);
        if (!src) return null;

        const formatRaw = String(item.format ?? 'mcq');
        let format: 'mcq' | 'numeric' | 'ordering' =
          formatRaw === 'numeric' || formatRaw === 'ordering' ? formatRaw : 'mcq';

        const gamePrompt = String(item.gamePrompt ?? src.prompt).trim().slice(0, 2000) || src.prompt;
        const explanation =
          String(item.explanation ?? '').trim().slice(0, 3500) ||
          src.explanation ||
          src.correctAnswer;

        const options = Array.isArray(item.options)
          ? item.options.map((o) => String(o ?? '').trim().slice(0, 400)).filter(Boolean).slice(0, 4)
          : [];
        const correctOption = Math.max(0, Math.min(3, Math.round(Number(item.correctOption) || 0)));

        const numericAnswer = String(item.numericAnswer ?? '').trim().replace(',', '.').slice(0, 60);
        const unit = String(item.unit ?? '').trim().slice(0, 40);
        const tolRaw = Number(item.tolerance);
        const tolerance =
          Number.isFinite(tolRaw) && tolRaw >= 0 ? Math.min(1000, tolRaw) : 0.05;

        const correctOrderSteps = Array.isArray(item.correctOrderSteps)
          ? item.correctOrderSteps
              .map((s) => String(s ?? '').trim().slice(0, 400))
              .filter(Boolean)
              .slice(0, 6)
          : [];

        // Validate format requirements strictly so the game runner never breaks
        if (format === 'mcq' && options.length < 4) {
          if (correctOrderSteps.length >= 3) {
            format = 'ordering';
          } else if (numericAnswer && /^-?\d+(?:\.\d+)?$/.test(numericAnswer)) {
            format = 'numeric';
          } else {
            return null;
          }
        }
        if (format === 'numeric' && (!numericAnswer || !/^-?\d+(?:\.\d+)?$/.test(numericAnswer))) {
          if (options.length === 4) {
            format = 'mcq';
          } else if (correctOrderSteps.length >= 3) {
            format = 'ordering';
          } else {
            return null;
          }
        }
        if (format === 'ordering' && correctOrderSteps.length < 3) {
          if (options.length === 4) {
            format = 'mcq';
          } else if (numericAnswer && /^-?\d+(?:\.\d+)?$/.test(numericAnswer)) {
            format = 'numeric';
          } else {
            return null;
          }
        }

        return {
          questionId,
          format,
          gamePrompt,
          ...(format === 'mcq' ? { options, correctOption } : {}),
          ...(format === 'numeric' ? { numericAnswer, unit, tolerance } : {}),
          ...(format === 'ordering' ? { correctOrderSteps } : {}),
          explanation,
        };
      })
      .filter((v): v is NonNullable<typeof v> => v !== null);

    res.json({ variants: cleanedVariants });
  } catch (err) {
    handleGeminiRouteError('convert-essays-to-game', err, res);
  }
});

const GOOGLE_DRIVE_APPS_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbwGCOek-bFvzFoKVlAhPbqX-X_cCeQICd78R1h1lmxkakWO62P1E67xjQTfOBv6tLQ/exec';

app.post('/api/drive/upload-essay-image', async (req: Request, res: Response) => {
  try {
    const body = (req.body || {}) as {
      className?: unknown;
      batchName?: unknown;
      fileName?: unknown;
      mimeType?: unknown;
      base64?: unknown;
    };

    const className = String(body.className ?? 'Lop').trim().slice(0, 80) || 'Lop';
    const batchName = String(body.batchName ?? 'BaiTap').trim().slice(0, 80) || 'BaiTap';
    const fileName = String(body.fileName ?? `bai_lam_${Date.now()}.jpg`)
      .trim()
      .replace(/[^\w.-]/g, '_')
      .slice(0, 160);
    const mimeType = String(body.mimeType ?? 'image/jpeg').trim().slice(0, 40);
    const base64 = String(body.base64 ?? '')
      .replace(/^data:[^;]+;base64,/i, '')
      .trim();

    if (!base64 || base64.length > 6_000_000) {
      res.status(400).json({ status: 'error', error: 'Dữ liệu ảnh không hợp lệ hoặc vượt quá giới hạn.' });
      return;
    }
    if (!/^image\/(jpeg|jpg|png|webp)$/i.test(mimeType)) {
      res.status(400).json({ status: 'error', error: 'Định dạng ảnh không được hỗ trợ.' });
      return;
    }

    const gasRes = await fetch(GOOGLE_DRIVE_APPS_SCRIPT_URL, {
      method: 'POST',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        className,
        batchName,
        fileName,
        mimeType: mimeType === 'image/jpg' ? 'image/jpeg' : mimeType,
        base64,
      }),
    });

    const rawText = await gasRes.text();
    if (!gasRes.ok) {
      res.status(502).json({
        status: 'error',
        error: `Google Drive Web App trả về lỗi HTTP ${gasRes.status}.`,
      });
      return;
    }

    let parsed: { status?: string; fileUrl?: string; url?: string; error?: string; message?: string };
    try {
      parsed = JSON.parse(rawText);
    } catch {
      res.status(502).json({
        status: 'error',
        error: 'Google Drive Web App chưa trả về JSON hợp lệ. Kiểm tra quyền truy cập Web App.',
      });
      return;
    }

    const fileUrl = String(parsed.fileUrl || parsed.url || '').trim();
    if (parsed.status === 'ok' && /^https?:\/\//i.test(fileUrl)) {
      res.json({ status: 'ok', fileUrl });
      return;
    }

    res.status(502).json({
      status: 'error',
      error: parsed.error || parsed.message || 'Không nhận được link fileUrl từ Google Drive.',
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('[upload-essay-image] Drive proxy error:', msg);
    res.status(502).json({
      status: 'error',
      error: `Lỗi kết nối Google Drive: ${msg.slice(0, 180)}`,
    });
  }
});

interface VideoAutoQuizPayload {
  videoUrl?: unknown;
  title?: unknown;
  description?: unknown;
  grade?: unknown;
  topic?: unknown;
  durationSec?: unknown;
  questionCount?: unknown;
  videoBase64?: unknown;
  videoMimeType?: unknown;
  frames?: unknown;
}

function extractYouTubeVideoIdServer(rawUrl: string): string | null {
  if (!rawUrl) return null;
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
    const host = u.hostname.toLowerCase();
    const allowedHosts = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be']);
    if (!allowedHosts.has(host)) return null;
    let id = '';
    if (host === 'youtu.be') {
      id = u.pathname.replace(/^\//, '').split('/')[0] || '';
    } else if (u.pathname.startsWith('/shorts/') || u.pathname.startsWith('/embed/') || u.pathname.startsWith('/live/')) {
      id = u.pathname.split('/')[2] || '';
    } else {
      id = u.searchParams.get('v') || '';
    }
    return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

async function fetchYouTubeOembedInfo(videoId: string): Promise<{ title: string; author: string } | null> {
  if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId)) return null;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4500);
  try {
    const safeWatchUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
    const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(safeWatchUrl)}&format=json`;
    const r = await fetch(oembedUrl, { signal: controller.signal });
    if (!r.ok) return null;
    const data = (await r.json()) as { title?: unknown; author_name?: unknown };
    const title = String(data.title ?? '').trim().slice(0, 200);
    const author = String(data.author_name ?? '').trim().slice(0, 120);
    return title ? { title, author } : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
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

app.post(
  '/api/ai/video-auto-quiz',
  express.json({ limit: '24mb' }),
  async (req: Request, res: Response) => {
    let uploadedGeminiFileName = '';
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error:
            'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Vui lòng kiểm tra mục Settings > Secrets.',
        });
        return;
      }

      const body = (req.body || {}) as VideoAutoQuizPayload;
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

      // Guardrail 1: Must construct a ready video media block (inlineData or fileData)
      let videoBlock:
        | { type: 'video'; mime_type: string; data: string }
        | { type: 'video'; uri: string; mime_type?: string }
        | null = null;
      let analyzedMode: 'inlineData' | 'fileData' = 'inlineData';

      if (hasInlinePayload) {
        if (!/^video\/(mp4|webm|quicktime|mov|mpeg)$/i.test(rawVideoMime)) {
          res.status(400).json({
            error: `Định dạng video (${rawVideoMime || 'unknown'}) chưa được hỗ trợ. Vui lòng dùng .mp4, .webm hoặc .mov.`,
          });
          return;
        }
        if (rawVideoBase64.length < 128 || rawVideoBase64.length > 21_500_000) {
          res.status(400).json({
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
          res.status(422).json({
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
            res.status(422).json({
              error: `Không tải được tệp video từ URL (HTTP ${mediaResp.status}). Hệ thống dừng phân tích vì thiếu video media hợp lệ.`,
            });
            return;
          }
          const ct = (mediaResp.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
          const urlLooksVideo = /\.(mp4|webm|mov|mpeg|mpg)(\?|$)/i.test(videoUrl);
          if (!ct.startsWith('video/') && !(ct === 'application/octet-stream' && urlLooksVideo)) {
            res.status(422).json({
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
          res.status(422).json({
            error: `Lỗi đọc video media từ URL: ${reason.slice(0, 180)}. Tuyệt đối không sinh câu hỏi thay thế từ tiêu đề/mô tả.`,
          });
          return;
        } finally {
          clearTimeout(fetchTimer);
        }

        if (fetchedBuf.byteLength < 1024 || fetchedBuf.byteLength > 25 * 1024 * 1024) {
          res.status(422).json({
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
            res.status(422).json({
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
          res.status(422).json({
            error: `Không thể nạp video vào Gemini File API: ${msg.slice(0, 180)}`,
          });
          return;
        }
      }

      if (!videoBlock) {
        res.status(400).json({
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
                videoTitle: {
                  type: 'string',
                  description: 'Tiêu đề ngắn gọn tiếng Việt phản ánh đúng nội dung thật của video.',
                },
                videoSummary: {
                  type: 'string',
                  description: 'Tóm tắt 1–2 câu hiện tượng Vật lí thực sự quan sát/nghe được trong video.',
                },
                noPhysicsReason: {
                  type: 'string',
                  description: 'Chỉ điền nếu video không chứa kiến thức Vật lí hoặc không đọc được hình/tiếng.',
                },
                questions: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      questionType: {
                        type: 'string',
                        enum: ['mcq', 'true_false', 'number_fill', 'text_fill'],
                        description: 'Định dạng trả lời bắt buộc.',
                      },
                      timestampSec: {
                        type: 'integer',
                        description: `Mốc giây chính xác trong đoạn [0, ${durationSec}] nơi chi tiết/lời nói xuất hiện.`,
                      },
                      evidenceQuote: {
                        type: 'string',
                        description: 'Câu nói trích từ lời thoại hoặc chi tiết hình ảnh cụ thể trong video làm căn cứ.',
                      },
                      question: {
                        type: 'string',
                        description: 'Nội dung câu hỏi tiếng Việt ngắn gọn, rõ ràng.',
                      },
                      options: {
                        type: 'array',
                        items: { type: 'string' },
                        description: 'Dành cho questionType="mcq": đúng 4 lựa chọn ngắn gọn (không ghi A./B./C./D.).',
                      },
                      answerIndex: {
                        type: 'integer',
                        description: 'Dành cho questionType="mcq": chỉ số đáp án đúng 0..3.',
                      },
                      correctBool: {
                        type: 'boolean',
                        description: 'Dành cho questionType="true_false": đáp án đúng/sai nếu có 1 nhận định.',
                      },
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
                        description: 'Dành cho questionType="true_false": 1 đến 4 nhận định Đúng/Sai.',
                      },
                      correctNumber: {
                        type: 'number',
                        description: 'Dành cho questionType="number_fill": giá trị số chính xác nêu trong video.',
                      },
                      unit: {
                        type: 'string',
                        description: 'Dành cho questionType="number_fill": đơn vị chuẩn SI hoặc rỗng.',
                      },
                      tolerance: {
                        type: 'number',
                        description: 'Dành cho questionType="number_fill": sai số chấp nhận >= 0.',
                      },
                      acceptedAnswers: {
                        type: 'array',
                        items: { type: 'string' },
                        description: 'Dành cho questionType="text_fill": các đáp án cụm từ được chấp nhận.',
                      },
                      explain: {
                        type: 'string',
                        description: 'Giải thích ngắn gọn 1–2 câu bám sát căn cứ trong video.',
                      },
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
          res.status(422).json({
            error: `Gemini không đọc được trực tiếp luồng media từ link YouTube này (${detail.slice(0, 140)}). Hệ thống dừng lại để tránh đoán mò từ tiêu đề/mô tả — thầy/cô hãy tải tệp video (.mp4/.webm ≤ 15 MB) hoặc dán link tệp MP4 trực tiếp.`,
          });
          return;
        }
        throw aiCallErr;
      }

      const jsonText = extractSafeJsonText(interaction.output_text);
      if (!jsonText) {
        res.status(502).json({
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
        res.status(422).json({
          error:
            reason ||
            'AI không tìm thấy đủ căn cứ hình ảnh/lời nói về kiến thức Vật lí trong video này (mỗi câu bắt buộc có timestampSec, evidenceQuote và explain). Thầy/cô vui lòng kiểm tra lại video.',
        });
        return;
      }

      const resolvedTitle =
        title ||
        String(parsed.videoTitle ?? '').trim().slice(0, 200) ||
        'Video Vật lí & Đời sống';
      const resolvedSummary = String(parsed.videoSummary ?? '').trim().slice(0, 1000);

      res.json({
        videoTitle: resolvedTitle,
        videoSummary: resolvedSummary,
        analyzedMode,
        youtubeAuthor: youtubeMeta?.author || '',
        questions: cleaned,
      });
    } catch (err) {
      handleGeminiRouteError('video-auto-quiz', err, res);
    } finally {
      if (uploadedGeminiFileName) {
        void geminiClient.files.delete({ name: uploadedGeminiFileName }).catch(() => {});
      }
    }
  }
);

app.all('/api/ai/video-auto-quiz', (req: Request, res: Response) => {
  res.setHeader('Allow', 'POST, OPTIONS');
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  res.status(405).json({
    error: `Phương thức ${req.method} không được hỗ trợ tại /api/ai/video-auto-quiz. Vui lòng dùng POST.`,
    allowedMethods: ['POST', 'OPTIONS'],
  });
});

function normalizeRemotePdfFetchUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
      /^169\.254\./.test(host)
    ) {
      return null;
    }
    if (host === 'drive.google.com') {
      const fileMatch = parsed.pathname.match(/\/file\/d\/([^/]+)/);
      const id = fileMatch?.[1] || parsed.searchParams.get('id');
      if (id && /^[a-zA-Z0-9_-]{8,128}$/.test(id)) {
        return new URL(`https://drive.google.com/uc?export=download&id=${encodeURIComponent(id)}`);
      }
    }
    return parsed;
  } catch {
    return null;
  }
}

app.get('/api/pdf-proxy', async (req: Request, res: Response) => {
  const rawUrl = String(req.query.url || '').trim();
  const targetUrl = normalizeRemotePdfFetchUrl(rawUrl);
  if (!targetUrl) {
    res.status(400).json({ error: 'URL PDF không hợp lệ (chỉ hỗ trợ HTTPS công khai).' });
    return;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const upstream = await fetch(targetUrl.toString(), {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'User-Agent': '10diemly-pdf-reader/1.0' },
    });
    if (!upstream.ok) {
      res.status(upstream.status).json({ error: `Không tải được PDF từ nguồn (${upstream.status}).` });
      return;
    }
    const contentLength = Number(upstream.headers.get('content-length') || 0);
    if (contentLength > 25 * 1024 * 1024) {
      res.status(413).json({ error: 'File PDF vượt quá giới hạn 25MB.' });
      return;
    }
    const buf = Buffer.from(await upstream.arrayBuffer());
    if (buf.length > 25 * 1024 * 1024) {
      res.status(413).json({ error: 'File PDF vượt quá giới hạn 25MB.' });
      return;
    }
    const headerSig = buf.subarray(0, 5).toString('ascii');
    if (headerSig !== '%PDF-') {
      res.status(415).json({ error: 'Liên kết không trả về dữ liệu PDF hợp lệ (có thể cần mở quyền chia sẻ công khai).' });
      return;
    }
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Cache-Control', 'private, max-age=300');
    res.send(buf);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Lỗi tải PDF';
    res.status(502).json({ error: `Không thể tải PDF: ${msg}` });
  } finally {
    clearTimeout(timer);
  }
});

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

function readCliFlag(flag: string): string | undefined {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    if (args[i] === flag && args[i + 1]) {
      return args[i + 1];
    }
    if (args[i].startsWith(`${flag}=`)) {
      return args[i].slice(flag.length + 1);
    }
  }
  return undefined;
}

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true as const,
        hmr: !disableHmr,
        ...(disableHmr ? { ws: false as const } : {}),
        watch: disableHmr ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const cliPort = Number(readCliFlag('--port'));
  const port =
    Number.isFinite(cliPort) && cliPort > 0
      ? cliPort
      : Number(process.env.PORT || process.env.DEFAULT_APP_PORT || 3000);
  const host = readCliFlag('--host') || '0.0.0.0';

  app.listen(port, host, () => {
    console.log(`Server listening on http://${host}:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
