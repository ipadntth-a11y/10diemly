import type {
  WorkbookAnswerRecord,
  WorkbookAnswerSource,
  WorkbookAssignmentMode,
  WorkbookInteractivePackageJson,
  WorkbookInteractivePdfMeta,
  WorkbookInteractivePin,
  WorkbookInteractivePinType,
  WorkbookPdfPartAttemptMode,
  WorkbookQuestion,
  WorkbookQuestionExplanation,
  WorkbookQuestionType,
} from '../types';
import { pinTypeToQuestionType, resolveQuestionXpConfig } from './questionXp';

export const SAMPLE_INTERACTIVE_ANSWERS_CSV = [
  'Cau,Loai,DapAn,Trang',
  '1,TN,A,1',
  '2,TN,C,1',
  '3,DS,DSDD,1',
  '4,TLN,0.25,2',
  '5,TN,B,2',
].join('\n');

export interface ParsedAnswerCsvRow {
  questionCode: string;
  type: WorkbookInteractivePinType;
  answerKey: string | boolean[];
  page: number;
}

function clampPct(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.round(Math.max(min, Math.min(max, value)) * 100) / 100;
}

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if ((ch === ',' || ch === ';') && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

export function normalizePinType(raw: string): WorkbookInteractivePinType {
  const s = raw.trim().toLowerCase();
  if (
    s === 'box_tf' ||
    s === 'ds' ||
    s === 'đs' ||
    s === 'tf' ||
    s === 'true_false' ||
    s.includes('đúng/sai') ||
    s.includes('dung/sai')
  ) {
    return 'box_tf';
  }
  if (
    s === 'work_photo' ||
    s === 'tln' ||
    s === 'tl' ||
    s === 'essay' ||
    s === 'photo' ||
    s.includes('tự luận') ||
    s.includes('ảnh')
  ) {
    return 'work_photo';
  }
  return 'circle_abcd';
}

export function parseTfAnswerKey(raw: string | boolean[]): boolean[] {
  if (Array.isArray(raw)) {
    const arr = raw.slice(0, 4).map(Boolean);
    while (arr.length < 4) arr.push(false);
    return arr;
  }
  const clean = String(raw || '').trim().toUpperCase();
  if (!clean) return [false, false, false, false];
  const tokens = clean.split(/[\s,;|\-/]+/).filter(Boolean);
  if (tokens.length >= 4) {
    return tokens.slice(0, 4).map((t) => t === 'D' || t === 'Đ' || t === 'T' || t === 'TRUE' || t === '1');
  }
  const compact = clean.replace(/[^DĐTFS01]/g, '');
  if (compact.length >= 2) {
    const mapped = compact
      .slice(0, 4)
      .split('')
      .map((c) => c === 'D' || c === 'Đ' || c === 'T' || c === '1');
    while (mapped.length < 4) mapped.push(false);
    return mapped;
  }
  return [false, false, false, false];
}

export function formatPinAnswerKey(
  type: WorkbookInteractivePinType,
  answerKey?: string | boolean[]
): string {
  if (!answerKey) return '';
  if (type === 'box_tf') {
    const arr = parseTfAnswerKey(answerKey);
    return arr.map((v) => (v ? 'Đ' : 'S')).join('');
  }
  if (Array.isArray(answerKey)) return answerKey.map((v) => (v ? 'Đ' : 'S')).join('');
  return String(answerKey).trim();
}

export function parseInteractiveAnswerCsv(csvText: string): {
  rows: ParsedAnswerCsvRow[];
  warnings: string[];
} {
  const clean = String(csvText || '').replace(/^\uFEFF/, '').trim();
  if (!clean) return { rows: [], warnings: ['File CSV trống.'] };

  const lines = clean.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const warnings: string[] = [];
  const rows: ParsedAnswerCsvRow[] = [];

  lines.forEach((line, idx) => {
    const cols = parseCsvLine(line);
    if (idx === 0 && /^(cau|câu|id|macau|question)/i.test(cols[0] || '')) {
      return;
    }
    const questionCode = (cols[0] || '').trim();
    if (!questionCode) {
      warnings.push(`Dòng ${idx + 1}: thiếu mã câu (cột Cau).`);
      return;
    }
    const type = normalizePinType(cols[1] || 'TN');
    const rawAns = (cols[2] || '').trim();
    const pageNum = Math.max(1, Math.floor(Number(cols[3] || 1) || 1));

    const answerKey: string | boolean[] =
      type === 'box_tf'
        ? parseTfAnswerKey(rawAns)
        : type === 'circle_abcd'
          ? rawAns.toUpperCase().replace(/[^A-D]/g, '').slice(0, 1) || 'A'
          : rawAns;

    rows.push({
      questionCode,
      type,
      answerKey,
      page: pageNum,
    });
  });

  return { rows, warnings };
}

export function getDefaultPinDimensions(type: WorkbookInteractivePinType): {
  wPct: number;
  hPct: number;
} {
  if (type === 'circle_abcd') return { wPct: 30, hPct: 6.5 };
  if (type === 'box_tf') return { wPct: 34, hPct: 11.5 };
  return { wPct: 36, hPct: 13 };
}

export function applyAnswerCsvToPins(
  existingPins: WorkbookInteractivePin[],
  rows: ParsedAnswerCsvRow[],
  totalPages: number
): {
  pins: WorkbookInteractivePin[];
  answerKey: Record<string, string | boolean[]>;
  updatedCount: number;
  createdCount: number;
} {
  const nextPins = existingPins.map((p) => ({ ...p }));
  let updatedCount = 0;
  let createdCount = 0;

  const pageSlotCounter = new Map<number, number>();
  nextPins.forEach((p) => {
    pageSlotCounter.set(p.page, (pageSlotCounter.get(p.page) || 0) + 1);
  });

  rows.forEach((row) => {
    const safePage = Math.max(1, Math.min(Math.max(1, totalPages), row.page));
    const matchIdx = nextPins.findIndex(
      (p) => p.questionCode.trim().toLowerCase() === row.questionCode.trim().toLowerCase()
    );

    if (matchIdx >= 0) {
      nextPins[matchIdx] = {
        ...nextPins[matchIdx],
        type: row.type,
        answerKey: row.answerKey,
        page: row.page ? safePage : nextPins[matchIdx].page,
      };
      updatedCount += 1;
    } else {
      const slot = pageSlotCounter.get(safePage) || 0;
      pageSlotCounter.set(safePage, slot + 1);
      const dims = getDefaultPinDimensions(row.type);
      const col = slot % 2;
      const rowIdx = Math.floor(slot / 2);
      const xPct = clampPct(col === 0 ? 8 : 54, 2, 96 - dims.wPct);
      const yPct = clampPct(12 + (rowIdx % 6) * 14, 2, 96 - dims.hPct);

      nextPins.push({
        pinId: `pin_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        questionCode: row.questionCode,
        page: safePage,
        type: row.type,
        xPct,
        yPct,
        wPct: dims.wPct,
        hPct: dims.hPct,
        points: row.type === 'box_tf' ? 1 : row.type === 'circle_abcd' ? 0.25 : 1,
        answerKey: row.answerKey,
      });
      createdCount += 1;
    }
  });

  const answerKey: Record<string, string | boolean[]> = {};
  nextPins.forEach((p) => {
    if (p.answerKey !== undefined && p.answerKey !== '') {
      answerKey[p.questionCode] = p.answerKey;
    }
  });

  return { pins: nextPins, answerKey, updatedCount, createdCount };
}

export function normalizeAnswerToken(raw: string): string {
  return String(raw || '')
    .replace(/^(?:ĐA|Đáp\s*án|ĐS|Key)\s*[:.\-]\s*/i, '')
    .trim();
}

export function applyAnswerCsvToQuestions(
  existingQuestions: WorkbookQuestion[],
  rows: ParsedAnswerCsvRow[]
): {
  questions: WorkbookQuestion[];
  matchedCount: number;
  unmatchedCsvCodes: string[];
} {
  const rowByCode = new Map<string, ParsedAnswerCsvRow>();
  rows.forEach((r) => {
    const k = normalizeAnswerToken(r.questionCode).toUpperCase();
    if (k) rowByCode.set(k, r);
  });

  const matchedKeys = new Set<string>();
  let matchedCount = 0;

  const questions = existingQuestions.map((q) => {
    if (q.isNoteBlock) return q;
    const key = q.id.trim().toUpperCase();
    const row = rowByCode.get(key);
    if (!row) return q;
    matchedKeys.add(key);
    matchedCount += 1;
    const nextType: WorkbookQuestionType =
      row.type === 'box_tf' ? 'DS' : row.type === 'work_photo' ? 'TLN' : 'TN';
    return {
      ...q,
      type: nextType,
      answerKey: row.answerKey,
      ...(nextType === 'TLN' && typeof row.answerKey === 'string'
        ? { answerDraft: normalizeAnswerToken(row.answerKey) }
        : {}),
      answerSource: 'csv' as WorkbookAnswerSource,
      answerVerified: true,
    };
  });

  const unmatchedCsvCodes: string[] = [];
  rowByCode.forEach((r, k) => {
    if (!matchedKeys.has(k)) unmatchedCsvCodes.push(r.questionCode);
  });

  return { questions, matchedCount, unmatchedCsvCodes };
}

export function buildAnswerCsvFromQuestions(questions: WorkbookQuestion[]): string {
  const escapeCell = (val: string) => {
    const s = String(val ?? '');
    return /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = ['Cau,Loai,DapAn,Trang'];
  questions
    .filter((q) => !q.isNoteBlock)
    .forEach((q, idx) => {
      const page = q.page || Math.floor(idx / 4) + 1;
      const ans =
        q.type === 'DS'
          ? Array.isArray(q.answerKey)
            ? q.answerKey.slice(0, 4).map((v) => (v ? 'Đ' : 'S')).join('')
            : formatPinAnswerKey('box_tf', q.answerKey)
          : q.type === 'TN'
            ? typeof q.answerKey === 'string'
              ? normalizeAnswerToken(q.answerKey).toUpperCase()
              : ''
            : normalizeAnswerToken(
                q.answerDraft || (typeof q.answerKey === 'string' ? q.answerKey : '')
              );
      lines.push(
        [escapeCell(q.id), escapeCell(q.type), escapeCell(ans), String(page)].join(',')
      );
    });
  return lines.join('\n');
}

export function buildInteractiveAnswerKeyMap(
  pins: WorkbookInteractivePin[]
): Record<string, string | boolean[]> {
  const map: Record<string, string | boolean[]> = {};
  pins.forEach((p) => {
    if (p.answerKey !== undefined && p.answerKey !== '') {
      map[p.questionCode] = p.answerKey;
    }
  });
  return map;
}

export function buildInteractiveWorkbookPackageJson(params: {
  partId: string;
  title: string;
  grade?: string;
  semester?: string;
  chapter?: string;
  pdfMeta: WorkbookInteractivePdfMeta;
  pins: WorkbookInteractivePin[];
  mode: WorkbookAssignmentMode;
  attemptMode: WorkbookPdfPartAttemptMode;
  revision?: number;
  explanations?: Record<string, WorkbookQuestionExplanation>;
}): WorkbookInteractivePackageJson {
  return {
    schemaVersion: 1,
    partId: params.partId,
    ...(typeof params.revision === 'number' && Number.isFinite(params.revision)
      ? { revision: Math.max(1, Math.floor(params.revision)) }
      : {}),
    title: params.title,
    ...(params.grade ? { grade: params.grade } : {}),
    ...(params.semester ? { semester: params.semester } : {}),
    ...(params.chapter ? { chapter: params.chapter } : {}),
    ...(params.explanations ? { explanations: params.explanations } : {}),
    pdfMeta: params.pdfMeta,
    pins: params.pins,
    answerKey: buildInteractiveAnswerKeyMap(params.pins),
    mode: params.mode,
    attemptMode: params.attemptMode,
    updatedAtIso: new Date().toISOString(),
  };
}

export function clearWorkbookPartLocalCache(partId: string): number {
  const cleanId = String(partId || '').trim();
  if (!cleanId || typeof window === 'undefined' || !window.localStorage) return 0;
  let removed = 0;
  try {
    const keysToDelete: string[] = [];
    const suffix = `_${cleanId}`;
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (!k) continue;
      if (
        (k.startsWith('diem10_pdf_sub_v1_') && k.endsWith(suffix)) ||
        (k.startsWith('diem10_wb_draft_') && k.includes(cleanId)) ||
        (k.startsWith('diem10_wb_part_') && k.includes(cleanId))
      ) {
        keysToDelete.push(k);
      }
    }
    keysToDelete.forEach((k) => {
      window.localStorage.removeItem(k);
      removed += 1;
    });
  } catch {
    // Ignore storage access errors in restricted iframes
  }
  return removed;
}

export function parseInteractiveWorkbookPackageJson(
  rawText: string
): WorkbookInteractivePackageJson {
  const parsed = JSON.parse(rawText) as Partial<WorkbookInteractivePackageJson>;
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.pins)) {
    throw new Error('File JSON không đúng định dạng gói Vở Bài Tập Tương Tác (thiếu mảng pins).');
  }
  const totalPages = Math.max(1, Math.floor(Number(parsed.pdfMeta?.totalPages || 1) || 1));
  const answerKeyRecord =
    parsed.answerKey && typeof parsed.answerKey === 'object' ? parsed.answerKey : {};

  const pins: WorkbookInteractivePin[] = parsed.pins
    .map((p, idx) => {
      const rec = p as Partial<WorkbookInteractivePin>;
      const type = normalizePinType(String(rec.type || 'circle_abcd'));
      const dims = getDefaultPinDimensions(type);
      const qCode = String(rec.questionCode || `Câu ${idx + 1}`).trim();
      const rawKey = rec.answerKey !== undefined ? rec.answerKey : answerKeyRecord[qCode];
      return {
        pinId: String(rec.pinId || `pin_${idx + 1}`),
        questionCode: qCode,
        page: Math.max(1, Math.min(totalPages, Math.floor(Number(rec.page || 1) || 1))),
        type,
        xPct: clampPct(Number(rec.xPct ?? 10), 0, 95),
        yPct: clampPct(Number(rec.yPct ?? 10), 0, 95),
        wPct: clampPct(Number(rec.wPct ?? dims.wPct), 8, 96),
        hPct: clampPct(Number(rec.hPct ?? dims.hPct), 4, 80),
        points: Number.isFinite(Number(rec.points))
          ? Number(rec.points)
          : type === 'box_tf'
            ? 1
            : type === 'circle_abcd'
              ? 0.25
              : 1,
        ...(rawKey !== undefined
          ? { answerKey: type === 'box_tf' ? parseTfAnswerKey(rawKey) : rawKey }
          : {}),
        ...(rec.answerSource ? { answerSource: rec.answerSource } : {}),
        ...(typeof rec.answerVerified === 'boolean' ? { answerVerified: rec.answerVerified } : {}),
        ...(rec.answerDraft ? { answerDraft: String(rec.answerDraft) } : {}),
        ...(rec.unit ? { unit: String(rec.unit) } : {}),
        ...(typeof rec.explanation === 'string' && rec.explanation.trim()
          ? { explanation: rec.explanation.trim() }
          : {}),
        ...(rec.explanationDetail &&
        typeof rec.explanationDetail === 'object' &&
        typeof rec.explanationDetail.shortExplanation === 'string'
          ? { explanationDetail: rec.explanationDetail }
          : {}),
        ...(rec.xpConfig && typeof rec.xpConfig === 'object'
          ? { xpConfig: resolveQuestionXpConfig(pinTypeToQuestionType(type), rec.xpConfig) }
          : {}),
      };
    })
    .slice(0, 500);

  return {
    schemaVersion: 1,
    partId: String(parsed.partId || `part_${Date.now().toString(36)}`).trim(),
    ...(typeof parsed.revision === 'number' && Number.isFinite(parsed.revision)
      ? { revision: Math.max(1, Math.floor(parsed.revision)) }
      : {}),
    title: String(parsed.title || 'Phiếu bài tập tương tác').trim(),
    ...(parsed.grade ? { grade: String(parsed.grade) } : {}),
    ...(parsed.semester ? { semester: String(parsed.semester) } : {}),
    ...(parsed.chapter ? { chapter: String(parsed.chapter) } : {}),
    ...(parsed.explanations && typeof parsed.explanations === 'object'
      ? { explanations: parsed.explanations }
      : {}),
    ...(Array.isArray(parsed.extractedQuestions)
      ? { extractedQuestions: parsed.extractedQuestions }
      : {}),
    ...(parsed.questionImagesMap && typeof parsed.questionImagesMap === 'object'
      ? { questionImagesMap: parsed.questionImagesMap }
      : {}),
    pdfMeta: {
      ...(parsed.pdfMeta?.fileName ? { fileName: String(parsed.pdfMeta.fileName) } : {}),
      ...(parsed.pdfMeta?.pdfUrl ? { pdfUrl: String(parsed.pdfMeta.pdfUrl) } : {}),
      ...(parsed.pdfMeta?.pdfDataUrl ? { pdfDataUrl: String(parsed.pdfMeta.pdfDataUrl) } : {}),
      totalPages,
      ...(parsed.pdfMeta?.pageAspectRatio
        ? { pageAspectRatio: Number(parsed.pdfMeta.pageAspectRatio) }
        : {}),
    },
    pins,
    answerKey: buildInteractiveAnswerKeyMap(pins),
    mode: parsed.mode === 'assessment' ? 'assessment' : 'practice',
    attemptMode: parsed.attemptMode === 'once' ? 'once' : 'unlimited',
    updatedAtIso: parsed.updatedAtIso || new Date().toISOString(),
  };
}

function normalizeNumericAnswer(raw: string): string {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/,/g, '.')
    .replace(/\s+/g, '');
}

export function gradeInteractivePin(
  pin: WorkbookInteractivePin,
  rec?: WorkbookAnswerRecord,
  partAnswerKey?: Record<string, string | boolean[]>
): {
  isAnswered: boolean;
  isCorrect: boolean;
  isPartial: boolean;
  needsTeacherReview: boolean;
  earnedPoints: number;
  possiblePoints: number;
  correctStatementsCount?: number;
  formattedCorrect: string;
  formattedStudent: string;
} {
  const maxPts = Number.isFinite(Number(pin.points))
    ? Number(pin.points)
    : pin.type === 'box_tf'
      ? 1
      : pin.type === 'circle_abcd'
        ? 0.25
        : 1;
  const key = pin.answerKey !== undefined ? pin.answerKey : partAnswerKey?.[pin.questionCode];

  if (pin.type === 'circle_abcd') {
    const sel = (rec?.selectedOption || '').trim().toUpperCase();
    const expected = typeof key === 'string' ? key.trim().toUpperCase() : '';
    const isAnswered = Boolean(sel);
    const isCorrect = Boolean(isAnswered && expected && sel === expected);
    return {
      isAnswered,
      isCorrect,
      isPartial: false,
      needsTeacherReview: isAnswered && !expected,
      earnedPoints: isCorrect ? maxPts : 0,
      possiblePoints: maxPts,
      formattedCorrect: expected || 'Chưa có đáp án',
      formattedStudent: sel || 'Chưa chọn',
    };
  }

  if (pin.type === 'box_tf') {
    const tf = Array.isArray(rec?.tfAnswers) ? rec.tfAnswers : [];
    const answeredSubs = tf.filter((v) => typeof v === 'boolean').length;
    const isAnswered = answeredSubs > 0;
    const expectedArr = key !== undefined ? parseTfAnswerKey(key) : null;
    let rightCount = 0;
    if (expectedArr) {
      for (let i = 0; i < 4; i += 1) {
        if (typeof tf[i] === 'boolean' && tf[i] === expectedArr[i]) {
          rightCount += 1;
        }
      }
    }
    const ptsMap = [0, 0.1, 0.25, 0.5, 1];
    const earned = expectedArr ? (ptsMap[rightCount] ?? 0) * maxPts : 0;
    const isCorrect = Boolean(expectedArr && rightCount === 4);
    const isPartial = Boolean(expectedArr && rightCount > 0 && rightCount < 4);
    return {
      isAnswered,
      isCorrect,
      isPartial,
      needsTeacherReview: isAnswered && !expectedArr,
      earnedPoints: Math.round(earned * 100) / 100,
      possiblePoints: maxPts,
      correctStatementsCount: rightCount,
      formattedCorrect: expectedArr
        ? expectedArr.map((v, i) => `${['a', 'b', 'c', 'd'][i]}) ${v ? 'Đ' : 'S'}`).join(' · ')
        : 'Chưa có đáp án',
      formattedStudent: isAnswered
        ? [0, 1, 2, 3]
            .map((i) => `${['a', 'b', 'c', 'd'][i]}) ${tf[i] === true ? 'Đ' : tf[i] === false ? 'S' : '?'}`)
            .join(' · ')
        : 'Chưa chọn',
    };
  }

  // work_photo
  const hasPhoto = Boolean(rec?.imageUrl);
  const textAns = (rec?.textAnswer || '').trim();
  const isAnswered = hasPhoto || Boolean(textAns);
  const expectedText = typeof key === 'string' ? key.trim() : '';

  if (expectedText && textAns) {
    const normStu = normalizeNumericAnswer(textAns);
    const normKey = normalizeNumericAnswer(expectedText);
    const numStu = Number(normStu);
    const numKey = Number(normKey);
    const match =
      normStu === normKey ||
      (Number.isFinite(numStu) && Number.isFinite(numKey) && Math.abs(numStu - numKey) <= 0.015);
    return {
      isAnswered,
      isCorrect: match,
      isPartial: false,
      needsTeacherReview: hasPhoto && !match,
      earnedPoints: match ? maxPts : 0,
      possiblePoints: maxPts,
      formattedCorrect: expectedText,
      formattedStudent: [textAns, hasPhoto ? '(có ảnh bài làm)' : ''].filter(Boolean).join(' '),
    };
  }

  return {
    isAnswered,
    isCorrect: false,
    isPartial: false,
    needsTeacherReview: isAnswered,
    earnedPoints: 0,
    possiblePoints: maxPts,
    formattedCorrect: expectedText || 'GV chấm ảnh bài làm',
    formattedStudent:
      [textAns, hasPhoto ? 'Đã đính kèm ảnh bài làm' : ''].filter(Boolean).join(' · ') ||
      'Chưa làm',
  };
}
