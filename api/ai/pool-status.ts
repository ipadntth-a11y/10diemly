import {
  getAiPoolStatusSummary,
  mapAiErrorToHttp,
  sendJson,
  type VercelLikeRequest,
  type VercelLikeResponse,
} from '../_lib/geminiAi.ts';

export default async function handler(
  req: VercelLikeRequest,
  res: VercelLikeResponse
): Promise<void> {
  if (req.method === 'OPTIONS') {
    sendJson(res, 204, {});
    return;
  }
  if (req.method && req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method Not Allowed. Vui lòng dùng phương thức GET.' });
    return;
  }

  try {
    const summary = getAiPoolStatusSummary();
    sendJson(res, 200, summary, { 'Cache-Control': 'no-store' });
  } catch (error) {
    const { status, body } = mapAiErrorToHttp(error);
    sendJson(res, status, body);
  }
}
