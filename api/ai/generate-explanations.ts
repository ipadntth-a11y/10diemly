export const maxDuration = 60;

import { makeVercelPostHandler, runGenerateExplanations } from '../_lib/geminiAi';

export const POST = makeVercelPostHandler(runGenerateExplanations);
