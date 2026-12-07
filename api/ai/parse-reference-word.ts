export const maxDuration = 60;

import { makeVercelPostHandler, runParseReferenceWord } from '../_lib/geminiAi';

export const POST = makeVercelPostHandler(runParseReferenceWord);
