export const maxDuration = 60;

import { makeVercelPostHandler, runAnalyzeStudent } from '../_lib/geminiAi';

export const POST = makeVercelPostHandler(runAnalyzeStudent);
