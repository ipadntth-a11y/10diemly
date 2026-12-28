import type { DiagnosticQuestionItem } from '../types';
import type { WorkbookResponseInput } from './workbookGrading';

export const DEFAULT_DIAGNOSTIC_MAX_AWAY_COUNT = 3;
const DIAG_SESSION_PREFIX = 'diem10_diag_session_v1_';

export interface ShuffledDiagnosticQuestion extends DiagnosticQuestionItem {
  /** Maps displayed TN letter (e.g. 'A') -> original TN letter (e.g. 'C') */
  tnOptionMap?: Record<string, string>;
  /** Maps displayed DS index (0..n-1) -> original DS index (0..n-1) */
  dsIndexMap?: number[];
}

export interface DiagnosticSessionRecord {
  awayCount: number;
  startedAtIso: string;
  locked: boolean;
  autoSubmitted?: boolean;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

/** FNV-1a 32-bit string hash for deterministic per-student shuffling */
export function hashSeed(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** Mulberry32 deterministic PRNG */
export function createSeededRng(seed: string): () => number {
  let a = hashSeed(seed) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seededShuffle<T>(items: readonly T[], seed: string): T[] {
  const arr = [...items];
  const rng = createSeededRng(seed);
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function parseLabeledOption(opt: string, fallbackIdx: number): {
  originalLetter: string;
  body: string;
} {
  const trimmed = String(opt || '').trim();
  const match = trimmed.match(/^([A-F])\s*[.):]\s*([\s\S]*)$/i);
  if (match) {
    return {
      originalLetter: match[1].toUpperCase(),
      body: match[2].trim(),
    };
  }
  return {
    originalLetter: OPTION_LETTERS[fallbackIdx] || String(fallbackIdx + 1),
    body: trimmed,
  };
}

/**
 * Deterministically shuffles diagnostic question order, TN answer options,
 * and DS sub-question statements based on studentId + examId.
 * Keeps original answerKey semantics intact via mapping tables.
 */
export function shuffleDiagnosticQuestionsForStudent(
  questions: DiagnosticQuestionItem[],
  studentId: string,
  examId: string
): ShuffledDiagnosticQuestion[] {
  const cleanStudent = String(studentId || 'guest').trim() || 'guest';
  const cleanExam = String(examId || 'diagnostic').trim() || 'diagnostic';
  const baseSeed = `${cleanStudent}::${cleanExam}`;

  const reordered = seededShuffle(questions, `${baseSeed}::question_order`);

  return reordered.map((q) => {
    if (q.type === 'TN' && Array.isArray(q.options) && q.options.length > 1) {
      const parsed = q.options.map((opt, idx) => parseLabeledOption(opt, idx));
      const shuffledParsed = seededShuffle(parsed, `${baseSeed}::${q.id}::tn_options`);
      const tnOptionMap: Record<string, string> = {};
      const nextOptions = shuffledParsed.map((item, displayIdx) => {
        const displayLetter = OPTION_LETTERS[displayIdx] || String(displayIdx + 1);
        tnOptionMap[displayLetter] = item.originalLetter;
        return `${displayLetter}. ${item.body}`;
      });
      return {
        ...q,
        options: nextOptions,
        tnOptionMap,
      };
    }

    if (q.type === 'DS' && Array.isArray(q.subQuestions) && q.subQuestions.length > 1) {
      const indexed = q.subQuestions.map((sub, originalIndex) => ({ sub, originalIndex }));
      const shuffledSubs = seededShuffle(indexed, `${baseSeed}::${q.id}::ds_subs`);
      const dsIndexMap = shuffledSubs.map((entry) => entry.originalIndex);
      const nextSubQuestions = shuffledSubs.map((entry, displayIdx) => ({
        ...entry.sub,
        label: ['a', 'b', 'c', 'd', 'e', 'f'][displayIdx] || entry.sub.label,
      }));
      return {
        ...q,
        subQuestions: nextSubQuestions,
        dsIndexMap,
      };
    }

    return { ...q };
  });
}

/**
 * Converts student responses recorded against shuffled options/statements back
 * to canonical question option letters / DS indices before grading.
 */
export function mapShuffledResponsesToOriginal(
  shuffledQuestions: ShuffledDiagnosticQuestion[],
  displayedResponses: Record<string, WorkbookResponseInput>
): Record<string, WorkbookResponseInput> {
  const mapped: Record<string, WorkbookResponseInput> = {};
  for (const q of shuffledQuestions) {
    const raw = displayedResponses[q.id];
    if (!raw) continue;

    if (q.type === 'TN' && q.tnOptionMap && raw.selectedOption) {
      const displayLetter = raw.selectedOption.trim().toUpperCase();
      mapped[q.id] = {
        ...raw,
        selectedOption: q.tnOptionMap[displayLetter] || displayLetter,
      };
      continue;
    }

    if (q.type === 'DS' && q.dsIndexMap && Array.isArray(raw.tfAnswers)) {
      const origArr: Array<boolean | null> = new Array(q.dsIndexMap.length).fill(null);
      q.dsIndexMap.forEach((origIdx, displayIdx) => {
        const val = raw.tfAnswers?.[displayIdx];
        origArr[origIdx] = val === true || val === false ? val : null;
      });
      mapped[q.id] = {
        ...raw,
        tfAnswers: origArr,
      };
      continue;
    }

    mapped[q.id] = raw;
  }
  return mapped;
}

export function isFullscreenSupported(): boolean {
  if (typeof document === 'undefined') return false;
  const docEl = document.documentElement as HTMLElement & {
    webkitRequestFullscreen?: () => Promise<void> | void;
  };
  return Boolean(docEl.requestFullscreen || docEl.webkitRequestFullscreen);
}

export function isCurrentlyFullscreen(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as Document & { webkitFullscreenElement?: Element | null };
  return Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
}

export async function tryRequestFullscreen(el?: HTMLElement | null): Promise<boolean> {
  if (typeof document === 'undefined') return false;
  try {
    const target = (el || document.documentElement) as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };
    if (target.requestFullscreen) {
      await target.requestFullscreen();
      return true;
    }
    if (target.webkitRequestFullscreen) {
      await target.webkitRequestFullscreen();
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export async function tryExitFullscreen(): Promise<void> {
  if (typeof document === 'undefined') return;
  try {
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    if (doc.fullscreenElement && doc.exitFullscreen) {
      await doc.exitFullscreen();
    } else if (doc.webkitFullscreenElement && doc.webkitExitFullscreen) {
      await doc.webkitExitFullscreen();
    }
  } catch {
    // Ignore exit fullscreen errors (e.g., already exited or mobile Safari)
  }
}

export function getDiagnosticWarningMessage(
  awayCount: number,
  maxAwayCount: number
): string {
  const safeMax = Math.max(1, maxAwayCount);
  if (awayCount >= safeMax) {
    return `Đã đạt giới hạn rời màn hình (${awayCount}/${safeMax} lần). Hệ thống đã tự động nộp và khóa bài chẩn đoán.`;
  }
  const remain = safeMax - awayCount;
  return `Lưu ý nhẹ (${awayCount}/${safeMax}): Em vừa rời tab hoặc thoát toàn màn hình. Còn ${remain} lần nữa hệ thống sẽ tự nộp và khóa bài.`;
}

function buildSessionKey(studentId: string, examId: string): string {
  const safeStudent = String(studentId || 'guest').replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 64);
  const safeExam = String(examId || 'diag').replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 64);
  return `${DIAG_SESSION_PREFIX}${safeStudent}_${safeExam}`;
}

export function loadDiagnosticSession(
  studentId: string,
  examId: string
): DiagnosticSessionRecord | null {
  try {
    const raw = window.localStorage.getItem(buildSessionKey(studentId, examId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DiagnosticSessionRecord;
    if (typeof parsed.awayCount !== 'number') return null;
    return {
      awayCount: Math.max(0, Math.floor(parsed.awayCount)),
      startedAtIso: parsed.startedAtIso || new Date().toISOString(),
      locked: Boolean(parsed.locked),
      autoSubmitted: Boolean(parsed.autoSubmitted),
    };
  } catch {
    return null;
  }
}

export function saveDiagnosticSession(
  studentId: string,
  examId: string,
  record: DiagnosticSessionRecord
): void {
  try {
    window.localStorage.setItem(buildSessionKey(studentId, examId), JSON.stringify(record));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearDiagnosticSession(studentId: string, examId: string): void {
  try {
    window.localStorage.removeItem(buildSessionKey(studentId, examId));
  } catch {
    // Ignore storage errors
  }
}
