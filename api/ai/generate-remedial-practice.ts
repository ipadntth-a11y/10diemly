import {
  getConfiguredApiKeys,
  mapAiErrorToHttp,
  readJsonBody,
  runGenerateRemedialPractice,
  sendJson,
  type VercelLikeRequest,
  type VercelLikeResponse,
} from '../_lib/geminiAi.js';

export default async function handler(
  req: VercelLikeRequest,
  res: VercelLikeResponse
): Promise<void> {
  if (req.method === 'OPTIONS') {
    sendJson(res, 204, {});
    return;
  }
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method Not Allowed. Vui lòng dùng phương thức POST.' });
    return;
  }

  try {
    if (!process.env.GEMINI_API_KEY && getConfiguredApiKeys().length === 0) {
      sendJson(res, 503, { error: 'Thiếu biến môi trường GEMINI_API_KEY trên máy chủ Vercel.' });
      return;
    }

    const body = await readJsonBody(req);
    const data = await runGenerateRemedialPractice(body);
    sendJson(res, 200, data);
  } catch (error) {
    const { status, body } = mapAiErrorToHttp(error);
    sendJson(res, status, body);
  }
}
