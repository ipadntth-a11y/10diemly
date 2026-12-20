import { GoogleGenAI } from '@google/genai';
import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '8mb' }));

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
