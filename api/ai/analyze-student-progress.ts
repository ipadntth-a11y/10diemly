export const maxDuration = 60;

import { makeVercelPostHandler, runAnalyzeStudentProgress } from '../_lib/geminiAi';

export const POST = makeVercelPostHandler(runAnalyzeStudentProgress);
