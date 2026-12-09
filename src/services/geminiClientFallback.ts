import type {
  BankQuestionFormat,
  CognitiveLevel,
  EssayCriterionResult,
  ExamQuestion,
  ReferenceDifficulty,
  ReferenceQuestionItem,
} from '../types';
import { sanitizeConciseRemark } from '../utils/formatters';
import type {
  AnalyzeStudentInput,
  AnalyzeStudentOutput,
  AnalyzeStudentProgressInput,
  AnalyzeStudentProgressOutput,
  GenerateExamInput,
  GenerateExamOutput,
  GenerateExplanationsInput,
  GenerateExplanationsOutput,
  GenerateRemedialPracticeInput,
  GenerateSimilarPracticeInput,
  GenerateStudentReviewInput,
  GenerateStudentReviewOutput,
  GradeEssayInput,
  GradeEssayOutput,
  GradePhotoInput,
  GradePhotoOutput,
  ParseReferencePdfInput,
  ParseReferenceWordInput,
  ParseReferenceWordOutput,
  ParseWordExamInput,
  ParseWordExamOutput,
  SimilarPracticeOutput,
} from './geminiService';
import type { RemedialPracticeData } from '../components/RemedialPracticePanel';

const DIRECT_GEMINI_MODEL = 'gemini-3.5-flash-lite';
const DIRECT_GEMINI_FALLBACK_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
];

function normalizeBrowserGeminiModel(model: string): string {
  const m = String(model ?? '').trim().toLowerCase();
  if (!m || m.includes('2.5') || m.includes('1.5') || m.includes('4-hydrogen') || m.includes('2.0') || m.includes('old')) {
    return 'gemini-3.5-flash-lite';
  }
  return model;
}

function buildBrowserThinkingConfig(model: string): Record<string, unknown> {
  const norm = normalizeBrowserGeminiModel(model);
  if (norm.startsWith('gemini-3') || norm.startsWith('gemini-4') || norm.startsWith('gemini-3.5')) {
    return { thinkingConfig: { thinkingLevel: 'LOW' } };
  }
  return {};
}

const SchemaType = {
  OBJECT: 'OBJECT',
  STRING: 'STRING',
  NUMBER: 'NUMBER',
  INTEGER: 'INTEGER',
  BOOLEAN: 'BOOLEAN',
  ARRAY: 'ARRAY',
} as const;

type GeminiRestPart =
  | { text: string }
  | { inlineData: { mimeType: string; data: string } };

export function getBrowserFallbackGeminiKeys(): string[] {
  const env = (import.meta.env ?? {}) as Record<string, string | undefined>;
  const single = String(env.VITE_GEMINI_API_KEY ?? '').trim();
  const multi = String(env.VITE_GEMINI_API_KEYS ?? '')
    .split(/[\s,;]+/)
    .map((k) => k.trim())
    .filter(Boolean);
  return Array.from(new Set([single, ...multi].filter(Boolean)));
}

export function shouldUseBrowserFallback(
  status: number | null,
  rawText: string,
  networkError?: boolean
): boolean {
  if (getBrowserFallbackGeminiKeys().length === 0) return false;
  if (networkError) return true;
  if (status === null) return false;
  if (status === 500 || status === 502 || status === 503 || status === 504 || status === 404) {
    return true;
  }
  const lower = rawText.toLowerCase();
  return (
    lower.includes('function_invocation_failed') ||
    lower.includes('a server error has occurred') ||
    lower.includes('<!doctype')
  );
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

function extractBase64Payload(raw: string): { mimeType: string; data: string } | null {
  if (!raw) return null;
  const match = raw.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (match) {
    return { mimeType: match[1], data: match[2] };
  }
  return { mimeType: 'image/jpeg', data: raw };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function callBrowserGeminiRest(params: {
  parts: GeminiRestPart[];
  generationConfig?: Record<string, unknown>;
  timeoutMs?: number;
}): Promise<string> {
  const keys = getBrowserFallbackGeminiKeys();
  if (keys.length === 0) {
    throw new Error('Chưa cấu hình VITE_GEMINI_API_KEY để gọi dự phòng trực tiếp.');
  }

  let lastError: unknown;
  for (let m = 0; m < DIRECT_GEMINI_FALLBACK_MODELS.length; m++) {
    const model = normalizeBrowserGeminiModel(DIRECT_GEMINI_FALLBACK_MODELS[m]);
    let shouldTryNextModel = false;

    for (let i = 0; i < keys.length; i++) {
      const apiKey = keys[i];
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), params.timeoutMs ?? 45_000);

      const sendRequest = async (includeThinking: boolean) => {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          model
        )}:generateContent?key=${encodeURIComponent(apiKey)}`;

        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: params.parts }],
            generationConfig: {
              ...(includeThinking ? buildBrowserThinkingConfig(model) : {}),
              ...(params.generationConfig ?? {}),
            },
          }),
          signal: controller.signal,
        });

        const data = (await response.json().catch(() => ({}))) as {
          candidates?: Array<{
            content?: { parts?: Array<{ text?: string }> };
            finishReason?: string;
          }>;
          error?: { message?: string; status?: string };
        };

        return { response, data };
      };

      try {
        let { response, data } = await sendRequest(true);
        if (
          !response.ok &&
          response.status === 400 &&
          String(data?.error?.message ?? '')
            .toLowerCase()
            .match(/thinking|thinkingbudget|thinkinglevel/)
        ) {
          ({ response, data } = await sendRequest(false));
        }

        if (!response.ok) {
          const msg = data?.error?.message || `HTTP ${response.status}`;
          const err = new Error(`Gemini trực tiếp (${response.status}): ${msg}`);
          lastError = err;
          const lowerMsg = msg.toLowerCase();
          const isModelNotFound =
            response.status === 404 ||
            lowerMsg.includes('not_found') ||
            lowerMsg.includes('no longer available') ||
            lowerMsg.includes('is not found');

          if (isModelNotFound && m < DIRECT_GEMINI_FALLBACK_MODELS.length - 1) {
            shouldTryNextModel = true;
            break;
          }
          if (
            (response.status === 429 || response.status === 503 || response.status === 500) &&
            i < keys.length - 1
          ) {
            continue;
          }
          if (
            (response.status === 429 || response.status === 503 || response.status === 500) &&
            m < DIRECT_GEMINI_FALLBACK_MODELS.length - 1
          ) {
            shouldTryNextModel = true;
            break;
          }
          throw err;
        }

        const text = (data?.candidates?.[0]?.content?.parts || [])
          .map((p) => (typeof p?.text === 'string' ? p.text : ''))
          .join('');
        if (!text) {
          throw new Error('Gemini trực tiếp trả về phản hồi trống.');
        }
        return text;
      } catch (err) {
        lastError = err;
        if (shouldTryNextModel) break;
        if (i < keys.length - 1) continue;
        if (m < DIRECT_GEMINI_FALLBACK_MODELS.length - 1) {
          shouldTryNextModel = true;
          break;
        }
        throw err;
      } finally {
        window.clearTimeout(timer);
      }
    }

    if (!shouldTryNextModel) {
      break;
    }
  }

  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

async function fallbackGradeEssay(input: GradeEssayInput): Promise<GradeEssayOutput> {
  const results: GradeEssayOutput['results'] = [];
  const failedQuestionIds: string[] = [];
  let firstError: unknown = null;

  for (let idx = 0; idx < input.items.length; idx++) {
    if (idx > 0) await sleep(350);
    const item = input.items[idx];
    const maxS = Math.max(0.1, Number(item.maxScore || 1));
    const imgInfo = item.imageBase64
      ? { mimeType: item.imageMimeType || 'image/jpeg', data: item.imageBase64 }
      : extractBase64Payload(item.imageDataUrl || '');
    const hasText = String(item.studentAnswer || '').trim().length > 0;

    if (!imgInfo?.data && !hasText) {
      const q1 = Number((maxS * 0.25).toFixed(2));
      const q2 = Number((maxS * 0.25).toFixed(2));
      const q3 = Number((maxS * 0.25).toFixed(2));
      const q4 = Number((maxS - q1 - q2 - q3).toFixed(2));
      results.push({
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
      });
      continue;
    }

    const parts: GeminiRestPart[] = [];
    if (imgInfo?.data) {
      parts.push({ inlineData: { mimeType: imgInfo.mimeType, data: imgInfo.data } });
    }

    const baremText = [item.barem, input.customBarem, item.correctAnswer, item.explanation]
      .filter((v) => typeof v === 'string' && v.trim().length > 0)
      .join('\n');

    const sharedNote = item.isSharedMultiQuestionImage
      ? `\nLƯU Ý ẢNH CHỤP CHUNG: Chỉ chấm phần bài làm thuộc ${item.questionIndex ? `Câu ${item.questionIndex}` : 'câu này'}. Nếu ảnh không có câu này -> 0đ.`
      : '';

    parts.push({
      text: `Bạn là giáo viên THPT chấm tự luận cho "${input.studentName}" ở đề "${input.examTitle || ''}" theo barem.${sharedNote}
- Câu hỏi: ${item.questionIndex ? `Câu ${item.questionIndex}` : item.questionId}
- Đề bài: ${item.prompt}
- Barem/Đáp án: ${baremText || '(Chấm theo barem chuẩn 4 bước)'}
- Bài gõ chữ: ${item.studentAnswer || '(Không nhập chữ — đọc từ ảnh)'}
- Thang điểm: ${maxS}
Trả về ĐÚNG 1 JSON object gồm: "recognizedText", "proposedScore" (tổng breakdown <= ${maxS}), "feedback", "shortSummary" (<=140 ký tự, không LaTeX), "breakdown" ([{criterion, score, maxScore, met}]).`,
    });

    try {
      const raw = await callBrowserGeminiRest({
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
            required: ['recognizedText', 'proposedScore', 'feedback', 'shortSummary', 'breakdown'],
          },
        },
      });
      const parsed = parseAiJson<{
        recognizedText?: string;
        proposedScore?: number;
        feedback?: string;
        shortSummary?: string;
        breakdown?: EssayCriterionResult[];
      }>(raw);
      const rawBreakdown = Array.isArray(parsed.breakdown) ? parsed.breakdown : [];
      const sumBreakdown = rawBreakdown.reduce((s, b) => s + Number(b?.score || 0), 0);
      const effectiveScore =
        rawBreakdown.length > 0 && sumBreakdown >= 0
          ? sumBreakdown
          : Number(parsed.proposedScore || 0);
      const clamped = Math.min(Math.max(effectiveScore, 0), maxS);
      results.push({
        questionId: String(item.questionId),
        proposedScore: Number(clamped.toFixed(2)),
        recognizedText: String(parsed.recognizedText || ''),
        feedback: String(parsed.feedback || ''),
        shortSummary: sanitizeConciseRemark(parsed.shortSummary || parsed.feedback || '', 155),
        breakdown: rawBreakdown,
      });
    } catch (err) {
      failedQuestionIds.push(String(item.questionId));
      if (!firstError) firstError = err;
    }
  }

  if (results.length === 0 && firstError) throw firstError;

  const overallNote =
    results.length === 1
      ? sanitizeConciseRemark(results[0].shortSummary || results[0].feedback, 190)
      : sanitizeConciseRemark(
          `Tự luận (${results.map((r) => `${r.questionId.toUpperCase()}: ${r.proposedScore}đ`).join(', ')}). ${results[0]?.shortSummary || ''}`,
          195
        );

  return {
    results,
    overallNote,
    gradedBy: {
      provider: 'Google Gemini (Trình duyệt dự phòng)',
      model: DIRECT_GEMINI_MODEL,
      laneLabel: 'Gemini Client Fallback',
    },
    ...(failedQuestionIds.length > 0 ? { failedQuestionIds } : {}),
  };
}

async function fallbackGradePhoto(input: GradePhotoInput): Promise<GradePhotoOutput> {
  const maxS = Math.min(Math.max(Number(input.maxScore || 10), 0.25), 100);
  const raw = await callBrowserGeminiRest({
    parts: [
      {
        inlineData: {
          mimeType: input.imageMimeType || 'image/jpeg',
          data: input.imageBase64,
        },
      },
      {
        text: `Đọc ảnh bài làm tự luận viết tay và chấm theo barem trên thang điểm ${maxS}.
Đề bài: ${input.promptText || '(Tự nhận diện trong ảnh)'}
Barem: ${input.rubricText || '(Công thức, thay số/đổi đơn vị, đáp số, đơn vị kết quả)'}
Trả về ĐÚNG 1 JSON object: recognizedText, score, breakdown ([{criterion, score, maxScore, met}]), strengths, mistakes, teacherComment.`,
      },
    ],
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: {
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
  }>(raw);
  const rawBreakdown = Array.isArray(parsed.breakdown) ? parsed.breakdown : [];
  const sum = rawBreakdown.reduce((s, b) => s + Number(b?.score || 0), 0);
  const effectiveScore = rawBreakdown.length > 0 && sum >= 0 ? sum : Number(parsed.score || 0);
  return {
    recognizedText: String(parsed.recognizedText || ''),
    score: Number(Math.min(Math.max(effectiveScore, 0), maxS).toFixed(2)),
    breakdown: rawBreakdown,
    strengths: String(parsed.strengths || ''),
    mistakes: String(parsed.mistakes || ''),
    teacherComment: sanitizeConciseRemark(parsed.teacherComment || '', 195),
    gradedBy: {
      provider: 'Google Gemini (Trình duyệt dự phòng)',
      model: DIRECT_GEMINI_MODEL,
      laneLabel: 'Gemini Client Fallback',
    },
  };
}

async function fallbackAnalyzeStudent(
  input: AnalyzeStudentInput
): Promise<AnalyzeStudentOutput> {
  const prompt = `Phân tích dữ liệu bài làm của "${input.studentName}" ở đề "${input.examTitle}" (${input.totalScore}/${input.maxScore} điểm, ${Math.floor(input.durationSeconds / 60)}p${input.durationSeconds % 60}s, ${input.violationCount} vi phạm).
Chi tiết từng câu: ${JSON.stringify(input.questionSummaries)}
Trả về JSON gồm "analysis" (4 gạch đầu dòng tiếng Việt) và "suggestedComment" (1-2 câu tối đa 180 ký tự, không markdown/LaTeX).`;

  const raw = await callBrowserGeminiRest({
    parts: [{ text: prompt }],
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: SchemaType.OBJECT,
        properties: {
          analysis: { type: SchemaType.STRING },
          suggestedComment: { type: SchemaType.STRING },
        },
        required: ['analysis', 'suggestedComment'],
      },
    },
  });
  const parsed = parseAiJson<{ analysis?: string; suggestedComment?: string }>(raw);
  return {
    analysis: String(parsed.analysis || ''),
    suggestedComment: sanitizeConciseRemark(parsed.suggestedComment || '', 195),
    analyzedBy: {
      provider: 'Google Gemini (Trình duyệt dự phòng)',
      model: DIRECT_GEMINI_MODEL,
      laneLabel: 'Gemini Client Fallback',
    },
  };
}

async function fallbackSimpleJson<T>(prompt: string, extraParts: GeminiRestPart[] = []): Promise<T> {
  const raw = await callBrowserGeminiRest({
    parts: [...extraParts, { text: prompt }],
    generationConfig: { responseMimeType: 'application/json' },
  });
  return parseAiJson<T>(raw);
}

export async function runBrowserGeminiFallback<TResponse>(
  endpoint: string,
  payload: unknown
): Promise<TResponse> {
  switch (endpoint) {
    case '/api/ai/grade-essay':
      return (await fallbackGradeEssay(payload as GradeEssayInput)) as TResponse;
    case '/api/ai/grade-photo':
      return (await fallbackGradePhoto(payload as GradePhotoInput)) as TResponse;
    case '/api/ai/analyze-student':
      return (await fallbackAnalyzeStudent(payload as AnalyzeStudentInput)) as TResponse;
    case '/api/ai/generate-exam': {
      const p = payload as GenerateExamInput;
      const out = await fallbackSimpleJson<GenerateExamOutput>(
        `Soạn đề môn "${p.subject}" chủ đề "${p.topic}" gồm ${p.mcqCount ?? 4} mcq (0.25đ), ${p.tfCount ?? 1} true_false (1đ), ${p.shortCount ?? 1} short_answer (0.5đ), ${p.essayCount ?? 1} essay (1đ). Trả về JSON { title, questions }. Mỗi câu có explanation và LaTeX $...$.`
      );
      return {
        title: out.title,
        questions: Array.isArray(out.questions) ? out.questions : [],
      } as TResponse;
    }
    case '/api/ai/parse-word-exam': {
      const p = payload as ParseWordExamInput;
      const out = await fallbackSimpleJson<ParseWordExamOutput>(
        `Chuyển văn bản đề Word sau thành JSON { title, subject, grade, declaredTotalScore, auditFindings, questions }:\n${String(p.annotatedText || '').slice(0, 48000)}`
      );
      return {
        ...out,
        questions: Array.isArray(out.questions) ? out.questions : [],
      } as TResponse;
    }
    case '/api/ai/generate-explanations': {
      const p = payload as GenerateExplanationsInput;
      const targets = (p.questions || []).filter((q) => p.overwriteAll || !String(q.explanation || '').trim());
      if (targets.length === 0) return { explanations: [] } as TResponse;
      const out = await fallbackSimpleJson<GenerateExplanationsOutput>(
        `Viết lời giải chi tiết bằng LaTeX $...$ bám đúng đáp án cho từng câu sau, trả JSON { explanations: [{ id, explanation }] }:\n${JSON.stringify(targets.slice(0, 20))}`
      );
      return { explanations: Array.isArray(out.explanations) ? out.explanations : [] } as TResponse;
    }
    case '/api/ai/generate-remedial-practice': {
      const p = payload as GenerateRemedialPracticeInput;
      return (await fallbackSimpleJson<RemedialPracticeData>(
        `Từ các câu sai sau, soạn bộ câu hỏi ôn tập tương tự mới, trả JSON { focusSummary, practiceQuestions }:\n${JSON.stringify(p.wrongQuestions.slice(0, 6))}`
      )) as TResponse;
    }
    case '/api/ai/generate-similar-practice': {
      const p = payload as GenerateSimilarPracticeInput;
      const out = await fallbackSimpleJson<Partial<SimilarPracticeOutput>>(
        `Bạn là giáo viên Vật lí THPT. Dựa trên câu hỏi gốc thuộc chuyên đề "${p.topic}" sau đây, hãy tạo ĐÚNG 5 câu hỏi mới tương tự (cùng quy luật/công thức, THAY ĐỔI SỐ LIỆU), tự chấm được ngay (mcq 4 phương án, true_false 4 ý, hoặc short_answer điền số). Mỗi câu có "explanation" giải từng bước bằng LaTeX $...$. Trả JSON { focusTopic, formulaReminder, practiceQuestions: [{ type, focusTopic, prompt, options, correctOption, statements, correctAnswer, explanation }] }.\nCâu hỏi gốc:\n${JSON.stringify(p.question)}`
      );
      const stamp = Date.now().toString(36);
      const normalized = (Array.isArray(out.practiceQuestions) ? out.practiceQuestions : [])
        .slice(0, 5)
        .map((q, idx) => {
          const rawType = String(q?.type || 'mcq');
          const type =
            rawType === 'true_false' || rawType === 'short_answer' ? rawType : 'mcq';
          return {
            id: `sim_fb_${idx + 1}_${stamp}`,
            index: idx + 1,
            sourceQuestionIndex: Number(p.question?.index || 1),
            focusTopic: String(q?.focusTopic || out.focusTopic || p.topic || 'Vật lí'),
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
        focusTopic: String(out.focusTopic || p.topic || 'Vật lí'),
        formulaReminder: String(out.formulaReminder || ''),
        practiceQuestions: normalized,
      } as TResponse;
    }
    case '/api/ai/student-review': {
      const p = payload as GenerateStudentReviewInput;
      return (await fallbackSimpleJson<GenerateStudentReviewOutput>(
        `Viết nhận xét động viên học sinh "${p.studentName || 'em'}" sau bài "${p.examTitle}" (${p.totalScore}/${p.maxScore}). Trả JSON { overallComment, strengths, weaknesses, pacingNote, studyPlan }:\n${JSON.stringify(p.questionResults.slice(0, 40))}`
      )) as TResponse;
    }
    case '/api/ai/analyze-student-progress': {
      const p = payload as AnalyzeStudentProgressInput;
      return (await fallbackSimpleJson<AnalyzeStudentProgressOutput>(
        `Phân tích tiến độ cá nhân học sinh "${p.studentName}". Trả JSON { learningStatus, overallAssessment, strengths, patternsToFix, nextGoalPlan }:\n${JSON.stringify(p.attempts.slice(0, 15))}`
      )) as TResponse;
    }
    case '/api/ai/parse-reference-word': {
      const p = payload as ParseReferenceWordInput;
      const out = await fallbackSimpleJson<Partial<ParseReferenceWordOutput>>(
        `Chuẩn hóa tài liệu Word môn "${p.subjectHint || 'Tổng hợp'}" thành JSON { title, subject, topic, grade, knowledgeSummary, items }:\n${String(p.annotatedText || '').slice(0, 42000)}`
      );
      return {
        title: String(out.title || p.titleHint || 'Tài liệu chuẩn AI'),
        subject: String(out.subject || p.subjectHint || 'Vật lí'),
        topic: String(out.topic || ''),
        grade: String(out.grade || 'THPT'),
        knowledgeSummary: String(out.knowledgeSummary || ''),
        items: Array.isArray(out.items) ? (out.items as ReferenceQuestionItem[]) : [],
      } as TResponse;
    }
    case '/api/ai/parse-reference-pdf': {
      const p = payload as ParseReferencePdfInput;
      const out = await fallbackSimpleJson<Partial<ParseReferenceWordOutput>>(
        `Trích xuất kiến thức và câu hỏi từ PDF trang ${p.startPage}-${p.endPage} môn "${p.subjectHint || 'Tổng hợp'}" thành JSON { title, subject, topic, grade, knowledgeSummary, items }.`,
        [{ inlineData: { mimeType: 'application/pdf', data: p.pdfBase64 } }]
      );
      return {
        title: String(out.title || p.titleHint || 'Tài liệu PDF chuẩn'),
        subject: String(out.subject || p.subjectHint || 'Vật lí'),
        topic: String(out.topic || ''),
        grade: String(out.grade || 'THPT'),
        knowledgeSummary: String(out.knowledgeSummary || ''),
        items: Array.isArray(out.items) ? (out.items as ReferenceQuestionItem[]) : [],
      } as TResponse;
    }
    case '/api/ai/solve-hint': {
      const p = payload as {
        subject?: string;
        topic?: string;
        questionType?: string;
        prompt?: string;
        options?: string[];
        statements?: string[];
      };
      const out = await fallbackSimpleJson<{
        keyFormula?: string;
        firstStep?: string;
        conceptReminder?: string;
        watchOut?: string;
      }>(
        `Bạn là giáo viên Vật lí THPT gợi ý hướng giải cho học sinh luyện tập.\nCâu hỏi (${p.questionType || 'mcq'}, chuyên đề ${p.topic || 'Vật lí'}): ${String(p.prompt || '').slice(0, 2000)}\nQUY TẮC TUYỆT ĐỐI: KHÔNG được tiết lộ đáp án cuối cùng, KHÔNG ghi kết quả cuối bằng số, KHÔNG chỉ ra A/B/C/D hay Đúng/Sai.\nChỉ trả JSON { keyFormula, firstStep, conceptReminder, watchOut } dùng LaTeX $...$.`
      );
      return {
        keyFormula: String(out.keyFormula || ''),
        firstStep: String(out.firstStep || ''),
        conceptReminder: String(out.conceptReminder || ''),
        watchOut: String(out.watchOut || ''),
        hintedBy: {
          provider: 'Google Gemini (Trình duyệt dự phòng)',
          model: DIRECT_GEMINI_MODEL,
          laneLabel: 'Gemini Client Fallback',
        },
      } as TResponse;
    }
    default:
      throw new Error(`Không hỗ trợ fallback trực tiếp cho endpoint ${endpoint}.`);
  }
}

export type FallbackTypeHints = {
  bqf?: BankQuestionFormat;
  cl?: CognitiveLevel;
  eq?: ExamQuestion;
  rd?: ReferenceDifficulty;
};
