import type { Submission } from '../types';

export const OFFLINE_NO_SCORE_MARKER = '[OFFLINE_CHECK_NO_SCORE]';
export const OFFLINE_SCORED_MARKER = '[OFFLINE_CHECK_SCORED]';

export function isOfflineCheckedSubmission(sub: Pick<Submission, 'aiAnalysis' | 'answers'> | null | undefined): boolean {
  if (!sub) return false;
  const marker = String(sub.aiAnalysis || '');
  return (
    marker.startsWith(OFFLINE_NO_SCORE_MARKER) ||
    marker.startsWith(OFFLINE_SCORED_MARKER)
  );
}

export function isOfflineNoScoreSubmission(
  sub: Pick<Submission, 'aiAnalysis' | 'answers'> | null | undefined
): boolean {
  if (!sub) return false;
  return String(sub.aiAnalysis || '').startsWith(OFFLINE_NO_SCORE_MARKER);
}

export function isOfflineScoredSubmission(
  sub: Pick<Submission, 'aiAnalysis' | 'answers'> | null | undefined
): boolean {
  if (!sub) return false;
  return String(sub.aiAnalysis || '').startsWith(OFFLINE_SCORED_MARKER);
}

export function getOfflineCheckNote(sub: Pick<Submission, 'teacherComment'> | null | undefined): string {
  return String(sub?.teacherComment || '').trim();
}
