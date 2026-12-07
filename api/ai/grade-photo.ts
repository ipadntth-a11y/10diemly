export const maxDuration = 60;

import { makeVercelPostHandler, runGradePhoto } from '../_lib/geminiAi';

export const POST = makeVercelPostHandler(runGradePhoto);
