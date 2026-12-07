export const maxDuration = 60;

import { makeVercelPostHandler, runParseWordExam } from '../_lib/geminiAi';

export const POST = makeVercelPostHandler(runParseWordExam);
