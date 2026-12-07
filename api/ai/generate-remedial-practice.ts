export const maxDuration = 60;

import { makeVercelPostHandler, runGenerateRemedialPractice } from '../_lib/geminiAi';

export const POST = makeVercelPostHandler(runGenerateRemedialPractice);
