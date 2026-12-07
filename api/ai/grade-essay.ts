export const maxDuration = 60;

import { makeVercelPostHandler, runGradeEssay } from '../_lib/geminiAi';

export const POST = makeVercelPostHandler(runGradeEssay);
