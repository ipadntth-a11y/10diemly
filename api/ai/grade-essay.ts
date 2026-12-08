export const maxDuration = 60;

import { mapAiErrorToHttp, runGradeEssay } from '../_lib/geminiAi';

export async function POST(request: Request): Promise<Response> {
  try {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const data = await runGradeEssay(body);
    return Response.json(data, { status: 200 });
  } catch (error) {
    const { status, body } = mapAiErrorToHttp(error);
    return Response.json(body, { status });
  }
}
