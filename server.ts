import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  getAiPoolStatusSummary,
  mapAiErrorToHttp,
  runAnalyzeStudent,
  runAnalyzeStudentProgress,
  runGenerateExam,
  runGenerateExplanations,
  runGenerateRemedialPractice,
  runGenerateSimilarPractice,
  runGradeEssay,
  runGradePhoto,
  runParseReferencePdf,
  runParseReferenceWord,
  runParseWordExam,
  runSolveHint,
  runStudentReview,
} from './api/_lib/geminiAi.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '8mb' }));

function wrapExpressHandler(
  runner: (body: Record<string, unknown>) => Promise<unknown>
) {
  return async (req: Request, res: Response) => {
    try {
      const data = await runner((req.body ?? {}) as Record<string, unknown>);
      return res.status(200).json(data);
    } catch (error) {
      const mapped = mapAiErrorToHttp(error);
      return res.status(mapped.status).json(mapped.body);
    }
  };
}

app.get('/api/ai/pool-status', (_req: Request, res: Response) => {
  try {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json(getAiPoolStatusSummary());
  } catch (error) {
    const mapped = mapAiErrorToHttp(error);
    return res.status(mapped.status).json(mapped.body);
  }
});

app.post('/api/ai/analyze-student', wrapExpressHandler(runAnalyzeStudent));
app.post('/api/ai/grade-essay', wrapExpressHandler(runGradeEssay));
app.post('/api/ai/grade-photo', wrapExpressHandler(runGradePhoto));
app.post('/api/ai/generate-exam', wrapExpressHandler(runGenerateExam));
app.post('/api/ai/parse-word-exam', wrapExpressHandler(runParseWordExam));
app.post('/api/ai/generate-explanations', wrapExpressHandler(runGenerateExplanations));
app.post('/api/ai/generate-remedial-practice', wrapExpressHandler(runGenerateRemedialPractice));
app.post('/api/ai/generate-similar-practice', wrapExpressHandler(runGenerateSimilarPractice));
app.post('/api/ai/student-review', wrapExpressHandler(runStudentReview));
app.post('/api/ai/analyze-student-progress', wrapExpressHandler(runAnalyzeStudentProgress));
app.post('/api/ai/parse-reference-word', wrapExpressHandler(runParseReferenceWord));
app.post('/api/ai/parse-reference-pdf', wrapExpressHandler(runParseReferencePdf));
app.post('/api/ai/solve-hint', wrapExpressHandler(runSolveHint));

// Ensure /api/* routes always return JSON even on 404 or body-parser/express errors
app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'Không tìm thấy API endpoint yêu cầu.' });
});

app.use('/api', (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  const status =
    typeof (err as { status?: number })?.status === 'number'
      ? (err as { status: number }).status
      : 500;
  const message =
    status === 413
      ? 'Dữ liệu gửi lên vượt quá giới hạn 8MB. Vui lòng giảm kích thước ảnh hoặc tệp.'
      : err instanceof Error
        ? err.message
        : 'Lỗi máy chủ khi xử lý yêu cầu API.';
  res.status(status).json({ error: message });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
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

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
