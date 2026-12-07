export const maxDuration = 60;

import { makeVercelPostHandler, runGenerateExam } from '../_lib/geminiAi';

export const POST = makeVercelPostHandler(runGenerateExam);
