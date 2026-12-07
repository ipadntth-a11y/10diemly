export const maxDuration = 60;
import { getAiPoolStatusSummary, mapAiErrorToHttp } from '../_lib/geminiAi.js';

export async function GET(): Promise<Response> {
  try {
    const summary = getAiPoolStatusSummary();
    return Response.json(summary, {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    const { status, body } = mapAiErrorToHttp(error);
    return Response.json(body, { status });
  }
}
