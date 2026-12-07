export const maxDuration = 60;

import { makeVercelPostHandler, runStudentReview } from '../_lib/geminiAi';

export const POST = makeVercelPostHandler(runStudentReview);
