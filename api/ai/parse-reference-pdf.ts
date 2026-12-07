export const maxDuration = 60;

import { makeVercelPostHandler, runParseReferencePdf } from '../_lib/geminiAi';

export const POST = makeVercelPostHandler(runParseReferencePdf);
