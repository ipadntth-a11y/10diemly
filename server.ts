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
        Number.isFinite(durationRaw) && durationRaw >= 10
          ? Math.min(3600, Math.round(durationRaw))
          : 90;
      const qCountRaw = Number(body.questionCount);
      const questionCount =
        Number.isFinite(qCountRaw) && qCountRaw >= 4 ? Math.min(5, Math.round(qCountRaw)) : 5;

      // Inline short video (up to ~12 MB raw => ~16 MB base64)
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

      // Extracted keyframe images fallback (for larger uploaded videos)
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
        res.status(400).json({
          error: 'Vui lòng nhập link video, tải tệp video ngắn, hoặc điền tiêu đề / mô tả video.',
        });
        return;
      }

      const analyzedMode: 'inline_video' | 'keyframes' | 'metadata' = hasInlineVideo
        ? 'inline_video'
        : safeFrames.length > 0
          ? 'keyframes'
          : 'metadata';

      const validQTypes = [
        'hien_tuong',
        'du_doan',
        'dung_sai',
        'bay_sai_lam',
        'cong_thuc_si',
      ] as const;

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
        'Yêu cầu định dạng JSON cho mỗi câu hỏi:',
        `- timestampSec: số nguyên (giây) tăng dần hợp lý nằm trong khoảng từ 3 đến ${Math.max(10, durationSec - 2)}, đặt đúng thời điểm người xem vừa quan sát (hoặc ngay trước bước ngoặt đối với câu dự đoán).`,
        '- questionType: một trong 5 giá trị "hien_tuong" | "du_doan" | "dung_sai" | "bay_sai_lam" | "cong_thuc_si".',
        '- question: câu hỏi tiếng Việt tự nhiên, rõ ràng, hấp dẫn, không ghi tiền tố "Câu 1:".',
        '- options: ĐÚNG 4 phương án ngắn gọn (không ghi tiền tố A./B./C./D.). Các phương án nhiễu phải hợp lý về Vật lí.',
        '- answerIndex: số nguyên từ 0 đến 3 chỉ phương án đúng. Phân bổ đáp án đúng đa dạng giữa 0, 1, 2, 3.',
        '- explanation: lời giải thích ngắn gọn (1–2 câu), dễ hiểu, có thể dùng công thức LaTeX trong dấu $...$ và nêu rõ đơn vị chuẩn SI nếu liên quan.',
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
          ? '\nHãy quan sát kỹ hình ảnh, âm thanh và các khoảnh khắc thực tế trong tệp video đính kèm để chọn mốc timestampSec chính xác.'
          : analyzedMode === 'keyframes'
            ? `\nĐã trích xuất ${safeFrames.length} khung hình thực tế từ video kèm mốc thời gian tương ứng. Hãy quan sát các khung hình để đặt câu hỏi sát với video và timestampSec hợp lý.`
            : '\nLưu ý: Hãy bám sát tiêu đề, kênh, đường dẫn và mô tả video để thiết kế câu hỏi Vật lí đời sống chính xác, hấp dẫn và phù hợp thời lượng video.',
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
              videoTitle: {
                type: 'string',
                description: 'Tiêu đề ngắn gọn, hấp dẫn tiếng Việt cho video Vật lí đời sống.',
              },
              videoSummary: {
                type: 'string',
                description: 'Tóm tắt 1–2 câu hiện tượng Vật lí nổi bật trong video.',
              },
              questions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    timestampSec: {
                      type: 'integer',
                      description: 'Mốc thời gian (giây) xuất hiện câu hỏi trong video.',
                    },
                    questionType: {
                      type: 'string',
                      enum: ['hien_tuong', 'du_doan', 'dung_sai', 'bay_sai_lam', 'cong_thuc_si'],
                      description: 'Dạng câu hỏi tương tác Vật lí đời sống.',
                    },
                    question: {
                      type: 'string',
                      description: 'Nội dung câu hỏi tiếng Việt.',
                    },
                    options: {
                      type: 'array',
                      items: { type: 'string' },
                      description: 'Đúng 4 lựa chọn ngắn gọn (không ghi tiền tố A./B./C./D.).',
                    },
                    answerIndex: {
                      type: 'integer',
                      description: 'Chỉ số đáp án đúng từ 0 đến 3.',
                    },
                    explanation: {
                      type: 'string',
                      description: 'Giải thích Vật lí ngắn gọn, dễ hiểu.',
                    },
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
        res.status(502).json({
          error: 'Gemini chưa trả về bộ câu hỏi cho video này. Thầy/cô vui lòng thử lại.',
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
          const rawType = String(q?.questionType ?? '').trim().toLowerCase();
          const questionType = (validQTypes as readonly string[]).includes(rawType)
            ? rawType
            : validQTypes[idx % validQTypes.length];
          return {
            id: `vq_${Date.now().toString(36)}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
            timestampSec,
            questionType,
            question,
            options,
            answerIndex,
            explanation: explanation || 'Quan sát kỹ hiện tượng Vật lí trong video để rút ra kết luận chính xác.',
          };
        })
        .filter(
          (x): x is {
            id: string;
            timestampSec: number;
            questionType: string;
            question: string;
            options: string[];
            answerIndex: number;
            explanation: string;
          } => x !== null
        )
        .slice(0, 5)
        .sort((a, b) => a.timestampSec - b.timestampSec);

      if (cleaned.length === 0) {
        res.status(502).json({
          error:
            'Gemini chưa tạo đủ 4 lựa chọn hợp lệ cho câu hỏi. Thầy/cô bổ sung mô tả ngắn về video rồi thử lại nhé.',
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
