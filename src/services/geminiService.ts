import type { RemedialPracticeData } from '../components/RemedialPracticePanel';
import type {
  BankQuestionFormat,
  CognitiveLevel,
  EssayCriterionResult,
  ExamQuestion,
  ReferenceQuestionItem,
} from '../types';
import type { ReferenceContextPayload } from './referenceBankService';
import {
  getBrowserFallbackGeminiKeys,
  runBrowserGeminiFallback,
  shouldUseBrowserFallback,
} from './geminiClientFallback';

const DEFAULT_API_TIMEOUT_MS = 62_000;

async function postAiEndpoint<TResponse>(
  endpoint: string,
  payload: unknown,
  timeoutMs: number = DEFAULT_API_TIMEOUT_MS
): Promise<TResponse> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const rawText = await response.text().catch(() => '');
    let data: Record<string, unknown> = {};
    if (rawText) {
      try {
        const parsed = JSON.parse(rawText);
        if (parsed && typeof parsed === 'object') {
          data = parsed as Record<string, unknown>;
        }
      } catch {
        // Non-JSON response (e.g. Vercel runtime plain-text or HTML 500)
      }
    }

    if (!response.ok) {
      if (shouldUseBrowserFallback(response.status, rawText)) {
        return await runBrowserGeminiFallback<TResponse>(endpoint, payload);
      }

      const serverMsg = String(data.error || data.details || data.message || '').trim();
      if (serverMsg) {
        throw new Error(serverMsg);
      }
      if (response.status === 504 || response.status === 408) {
        throw new Error(
          'Máy chủ AI phản hồi quá lâu do quá tải tạm thời. Bài làm đã được lưu an toàn, vui lòng thử chấm lại sau vài giây.'
        );
      }
      const plainSnippet = rawText
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 260);
      throw new Error(
        plainSnippet
          ? `Lỗi máy chủ AI (mã ${response.status}): ${plainSnippet}`
          : `Yêu cầu AI thất bại (mã ${response.status}).`
      );
    }

    return data as TResponse;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error(
        'Kết nối chấm AI vượt quá thời gian chờ. Dữ liệu bài làm vẫn được giữ an toàn, bạn có thể thử lại ngay.'
      );
    }
    if (err instanceof TypeError && err.message.toLowerCase().includes('fetch')) {
      if (shouldUseBrowserFallback(null, '', true)) {
        return await runBrowserGeminiFallback<TResponse>(endpoint, payload);
      }
      throw new Error(
        'Mạng tạm gián đoạn khi kết nối máy chủ AI. Dữ liệu bài làm của bạn đã được lưu an toàn.'
      );
    }
    throw err instanceof Error ? err : new Error(String(err));
  } finally {
    window.clearTimeout(timer);
  }
}

export interface AiLaneAttribution {
  provider: string;
  model: string;
  laneLabel: string;
}

export interface AiPoolStatus {
  totalLanes: number;
  healthyLanes: number;
  recommendedConcurrency: number;
  providers: Array<{
    provider: string;
    label: string;
    laneCount: number;
    models: string[];
  }>;
}

export async function fetchAiPoolStatus(): Promise<AiPoolStatus> {
  try {
    const res = await fetch('/api/ai/pool-status', {
      method: 'GET',
      cache: 'no-store',
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = (await res.json()) as Partial<AiPoolStatus>;
    return {
      totalLanes: Number(data.totalLanes || 1),
      healthyLanes: Number(data.healthyLanes || 1),
      recommendedConcurrency: Math.min(
        2,
        Math.max(1, Number(data.recommendedConcurrency || 1))
      ),
      providers: Array.isArray(data.providers) ? data.providers : [],
    };
  } catch {
    const fallbackKeys = getBrowserFallbackGeminiKeys();
    return {
      totalLanes: Math.max(1, fallbackKeys.length),
      healthyLanes: Math.max(1, fallbackKeys.length),
      recommendedConcurrency: fallbackKeys.length > 1 ? 2 : 1,
      providers:
        fallbackKeys.length > 0
          ? [
              {
                provider: 'gemini',
                label: 'Google Gemini (Dự phòng trình duyệt)',
                laneCount: fallbackKeys.length,
                models: ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'],
              },
            ]
          : [],
    };
  }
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
  return postAiEndpoint<AnalyzeStudentOutput>('/api/ai/analyze-student', input);
}

// 2. Grade short-answer / essay responses by structured Barem (runs gemini-3.5-flash-lite on server)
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

export async function gradeEssayWithAi(
  input: GradeEssayInput
): Promise<GradeEssayOutput> {
  if (!input.studentName || !Array.isArray(input.items) || input.items.length === 0) {
    throw new Error('Không có câu tự luận / ảnh bài làm để chấm.');
  }
  return postAiEndpoint<GradeEssayOutput>('/api/ai/grade-essay', input);
}

// 3. Standalone Photo Essay Grader (runs gemini-3.5-flash-lite on server)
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
  return postAiEndpoint<GradePhotoOutput>('/api/ai/grade-photo', input);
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
  return postAiEndpoint<GenerateExamOutput>('/api/ai/generate-exam', input);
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
  return postAiEndpoint<ParseWordExamOutput>('/api/ai/parse-word-exam', input);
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
  return postAiEndpoint<GenerateExplanationsOutput>(
    '/api/ai/generate-explanations',
    input
  );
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
  return postAiEndpoint<RemedialPracticeData>(
    '/api/ai/generate-remedial-practice',
    input
  );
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
  return postAiEndpoint<GenerateStudentReviewOutput>('/api/ai/student-review', input);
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
  return postAiEndpoint<AnalyzeStudentProgressOutput>(
    '/api/ai/analyze-student-progress',
    input
  );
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
  return postAiEndpoint<ParseReferenceWordOutput>(
    '/api/ai/parse-reference-word',
    input
  );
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
  return postAiEndpoint<ParseReferenceWordOutput>(
    '/api/ai/parse-reference-pdf',
    input
  );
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
  practiceQuestions: import('../components/RemedialPracticePanel').PracticeQuestion[];
}

export async function generateSimilarPracticeWithAi(
  input: GenerateSimilarPracticeInput
): Promise<SimilarPracticeOutput> {
  if (!input.question?.prompt?.trim()) {
    throw new Error('Thiếu nội dung câu hỏi gốc để tạo 5 bài luyện tương tự.');
  }
  return postAiEndpoint<SimilarPracticeOutput>(
    '/api/ai/generate-similar-practice',
    input
  );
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
  return postAiEndpoint<SolveHintOutput>('/api/ai/solve-hint', input);
}


