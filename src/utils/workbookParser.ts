import type {
  WorkbookAssignment,
  WorkbookDeepLinkParams,
  WorkbookQuestion,
  WorkbookQuestionType,
} from '../types';
import { parseOptionLetterSet } from './workbookGrading';

export interface WorkbookParseResult {
  questions: WorkbookQuestion[];
  warnings: string[];
}

export interface WorkbookAssignmentFilter {
  fromPage?: number;
  toPage?: number;
  lessons?: string[];
  questionTypes?: WorkbookQuestionType[];
  fromCode?: string;
  toCode?: string;
}

function normalizeQuestionType(raw: unknown): WorkbookQuestionType {
  const upper = String(raw || '')
    .trim()
    .toUpperCase();
  if (upper === 'DS' || upper === 'ĐS' || upper === 'TRUE_FALSE') return 'DS';
  if (upper === 'TLN' || upper === 'SHORT' || upper === 'NUMBER_FILL') return 'TLN';
  return 'TN';
}

function parseBoolToken(raw: unknown): boolean {
  if (typeof raw === 'boolean') return raw;
  const s = String(raw || '')
    .trim()
    .toLowerCase();
  return s === 'true' || s === '1' || s === 'đ' || s === 'd' || s === 'đúng' || s === 'dung' || s === 't';
}

function normalizeSubQuestions(
  raw: unknown
): { id: 'a' | 'b' | 'c' | 'd'; text: string }[] | undefined {
  if (!raw) return undefined;
  const letters: ('a' | 'b' | 'c' | 'd')[] = ['a', 'b', 'c', 'd'];

  if (Array.isArray(raw)) {
    const out: { id: 'a' | 'b' | 'c' | 'd'; text: string }[] = [];
    raw.slice(0, 4).forEach((item, idx) => {
      if (typeof item === 'string') {
        out.push({ id: letters[idx], text: item.trim() });
      } else if (item && typeof item === 'object') {
        const obj = item as { id?: string; text?: string };
        const idRaw = String(obj.id || letters[idx]).toLowerCase();
        const id = (['a', 'b', 'c', 'd'].includes(idRaw) ? idRaw : letters[idx]) as
          | 'a'
          | 'b'
          | 'c'
          | 'd';
        out.push({ id, text: String(obj.text || '').trim() });
      }
    });
    return out.length > 0 ? out : undefined;
  }

  if (typeof raw === 'string' && raw.trim()) {
    const trimmed = raw.trim();
    if (trimmed.startsWith('[')) {
      try {
        return normalizeSubQuestions(JSON.parse(trimmed));
      } catch {
        // fall through to delimiter split
      }
    }
    const parts = trimmed
      .split(/\s*\|\s*|\s*;\s*/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length > 0) {
      return parts.slice(0, 4).map((text, idx) => ({ id: letters[idx], text }));
    }
  }

  return undefined;
}

function normalizeOptions(raw: unknown): string[] | undefined {
  if (!raw) return undefined;
  if (Array.isArray(raw)) {
    const items = raw.map((x) => String(x || '').trim()).filter(Boolean);
    return items.length > 0 ? items : undefined;
  }
  if (typeof raw === 'string' && raw.trim()) {
    const trimmed = raw.trim();
    if (trimmed.startsWith('[')) {
      try {
        return normalizeOptions(JSON.parse(trimmed));
      } catch {
        // fall through
      }
    }
    const items = trimmed
      .split(/\s*\|\s*|\s*;\s*/)
      .map((x) => x.trim())
      .filter(Boolean);
    return items.length > 0 ? items : undefined;
  }
  return undefined;
}

function normalizeAnswerKey(
  type: WorkbookQuestionType,
  raw: unknown
): string | boolean[] {
  if (type === 'DS') {
    if (Array.isArray(raw)) {
      return raw.slice(0, 4).map(parseBoolToken);
    }
    const str = String(raw || '').trim();
    if (str.startsWith('[')) {
      try {
        const parsed = JSON.parse(str);
        if (Array.isArray(parsed)) {
          return parsed.slice(0, 4).map(parseBoolToken);
        }
      } catch {
        // fall through
      }
    }
    const tokens = str
      .split(/[,|;\s]+/)
      .map((t) => t.trim())
      .filter(Boolean);
    if (tokens.length === 1 && /^[ĐDSDTF]{4}$/i.test(tokens[0])) {
      return tokens[0].split('').map(parseBoolToken);
    }
    return [0, 1, 2, 3].map((i) => parseBoolToken(tokens[i] ?? false));
  }

  if (type === 'TN') {
    const s = String(raw || '')
      .trim()
      .toUpperCase();
    if (!s) return 'A';
    if (s === 'PENDING') return 'PENDING';
    return parseOptionLetterSet(s) || 'A';
  }

  return String(raw ?? '').trim();
}

export function normalizeWorkbookQuestion(
  raw: Record<string, unknown>,
  fallbackIndex: number = 0
): WorkbookQuestion | null {
  const prompt = String(raw.prompt || raw.question || '').trim();
  const id = String(raw.id || raw.code || `WB-Q-${String(fallbackIndex + 1).padStart(3, '0')}`).trim();
  if (!prompt || !id) return null;

  const type = normalizeQuestionType(raw.type);
  const pageNum = Math.max(1, Math.floor(Number(raw.page) || 1));
  const defaultPts = type === 'DS' ? 1 : type === 'TLN' ? 0.5 : 0.25;
  const pts = Number(raw.points);

  const tolRaw = Number(raw.tolerance);
  const options = type === 'TN' ? normalizeOptions(raw.options) : undefined;
  const subQuestions = type === 'DS' ? normalizeSubQuestions(raw.subQuestions) : undefined;

  const imageUrlRaw =
    typeof raw.imageUrl === 'string' && raw.imageUrl.trim()
      ? raw.imageUrl.trim()
      : typeof raw.image === 'string' && raw.image.trim()
        ? raw.image.trim()
        : '';
  const imagesArr: string[] = [];
  if (Array.isArray(raw.images)) {
    raw.images.forEach((item) => {
      if (typeof item === 'string' && item.trim()) imagesArr.push(item.trim());
    });
  } else if (typeof raw.images === 'string' && raw.images.trim()) {
    raw.images
      .split(/\s*\|\s*/)
      .map((s) => s.trim())
      .filter(Boolean)
      .forEach((s) => imagesArr.push(s));
  }
  const primaryImage = imageUrlRaw || imagesArr[0] || '';

  return {
    id,
    grade: String(raw.grade || '12').trim(),
    semester: String(raw.semester || 'HK2').trim(),
    chapter: String(raw.chapter || 'Chương 3 · Từ trường').trim(),
    lesson: String(raw.lesson || 'Bài 14 · Từ trường').trim(),
    type,
    page: pageNum,
    topic: String(raw.topic || 'Bài tập Vật lí').trim(),
    prompt,
    ...(primaryImage ? { imageUrl: primaryImage } : {}),
    ...(typeof raw.image === 'string' && raw.image.trim() ? { image: raw.image.trim() } : {}),
    ...(imagesArr.length > 0 ? { images: imagesArr } : {}),
    ...(options ? { options } : {}),
    ...(subQuestions ? { subQuestions } : {}),
    answerKey: normalizeAnswerKey(type, raw.answerKey),
    ...(type === 'TLN' && Number.isFinite(tolRaw) && tolRaw >= 0 ? { tolerance: tolRaw } : {}),
    ...(raw.unit ? { unit: String(raw.unit).trim() } : {}),
    ...(raw.explanation ? { explanation: String(raw.explanation).trim() } : {}),
    points: Number.isFinite(pts) && pts > 0 ? pts : defaultPts,
  };
}

export function parseWorkbookQuestionsFromJson(jsonText: string): WorkbookParseResult {
  const warnings: string[] = [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error('File/chuỗi JSON không hợp lệ. Vui lòng kiểm tra dấu ngoặc và dấu phẩy.');
  }

  const rawList: unknown[] = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && Array.isArray((parsed as { questions?: unknown[] }).questions)
      ? (parsed as { questions: unknown[] }).questions
      : [];

  if (rawList.length === 0) {
    throw new Error('Không tìm thấy danh sách câu hỏi nào trong JSON (cần mảng [] hoặc { "questions": [] }).');
  }

  const questions: WorkbookQuestion[] = [];
  const seenIds = new Set<string>();

  rawList.forEach((item, idx) => {
    if (!item || typeof item !== 'object') {
      warnings.push(`Dòng #${idx + 1} không phải object hợp lệ, đã bỏ qua.`);
      return;
    }
    const q = normalizeWorkbookQuestion(item as Record<string, unknown>, idx);
    if (!q) {
      warnings.push(`Câu #${idx + 1} thiếu mã hoặc nội dung prompt, đã bỏ qua.`);
      return;
    }
    if (seenIds.has(q.id)) {
      warnings.push(`Mã câu "${q.id}" bị trùng, đã bỏ qua bản sao.`);
      return;
    }
    seenIds.add(q.id);
    questions.push(q);
  });

  if (questions.length === 0) {
    throw new Error('Không có câu hỏi hợp lệ nào sau khi chuẩn hóa JSON.');
  }

  return { questions, warnings };
}

/**
 * RFC4180-compliant CSV line/cell parser handling quoted fields, newlines inside quotes, and escaped double quotes.
 */
export function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  const text = csvText.replace(/^\uFEFF/, '');

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r') {
      if (text[i + 1] === '\n') i += 1;
      row.push(field);
      if (row.some((c) => c.trim().length > 0)) rows.push(row);
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      if (row.some((c) => c.trim().length > 0)) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    if (row.some((c) => c.trim().length > 0)) rows.push(row);
  }
  return rows;
}

export function parseWorkbookQuestionsFromCsv(csvText: string): WorkbookParseResult {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) {
    throw new Error('File CSV cần có dòng tiêu đề và ít nhất 1 dòng câu hỏi.');
  }
  const headers = rows[0].map((h) => h.trim());
  const warnings: string[] = [];
  const questions: WorkbookQuestion[] = [];
  const seenIds = new Set<string>();

  for (let r = 1; r < rows.length; r++) {
    const cells = rows[r];
    const obj: Record<string, unknown> = {};
    headers.forEach((h, idx) => {
      if (!h) return;
      obj[h] = cells[idx] ?? '';
    });
    const q = normalizeWorkbookQuestion(obj, r - 1);
    if (!q) {
      warnings.push(`Dòng CSV #${r + 1} thiếu prompt/id, đã bỏ qua.`);
      continue;
    }
    if (seenIds.has(q.id)) {
      warnings.push(`Mã câu "${q.id}" trùng ở dòng CSV #${r + 1}, đã bỏ qua.`);
      continue;
    }
    seenIds.add(q.id);
    questions.push(q);
  }

  if (questions.length === 0) {
    throw new Error('Không tìm thấy câu hỏi hợp lệ nào trong file CSV.');
  }

  return { questions, warnings };
}

export interface WorkbookAnswerKeyPatch {
  id: string;
  answerKey: string | boolean[];
  tolerance?: number;
  unit?: string;
  explanation?: string;
  points?: number;
}

function normalizePatchAnswerKey(raw: unknown, typeHint?: string): string | boolean[] | null {
  if (raw === undefined || raw === null) return null;
  if (Array.isArray(raw)) {
    return raw.slice(0, 6).map(parseBoolToken);
  }
  const str = String(raw).trim();
  if (!str) return null;
  const upper = str.toUpperCase();
  if (upper === 'PENDING') return 'PENDING';

  const typeUpper = String(typeHint || '').trim().toUpperCase();
  if (typeUpper === 'DS' || typeUpper === 'ĐS' || typeUpper === 'TRUE_FALSE') {
    return normalizeAnswerKey('DS', str);
  }
  if (typeUpper === 'TN') {
    return parseOptionLetterSet(str) || str;
  }
  if (str.startsWith('[')) {
    try {
      const parsed = JSON.parse(str);
      if (Array.isArray(parsed)) {
        return parsed.slice(0, 6).map(parseBoolToken);
      }
    } catch {
      // fall through
    }
  }
  return str;
}

export function parseWorkbookAnswerKeyPatches(
  text: string,
  mode: 'json' | 'csv'
): { patches: WorkbookAnswerKeyPatch[]; warnings: string[] } {
  const warnings: string[] = [];
  let rawRows: Record<string, unknown>[] = [];

  if (mode === 'json') {
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error('Chuỗi JSON đáp án không hợp lệ. Vui lòng kiểm tra dấu ngoặc và dấu phẩy.');
    }
    if (Array.isArray(parsed)) {
      rawRows = parsed.filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'));
    } else if (parsed && typeof parsed === 'object') {
      const obj = parsed as Record<string, unknown>;
      if (Array.isArray(obj.patches)) {
        rawRows = obj.patches.filter(
          (x): x is Record<string, unknown> => Boolean(x && typeof x === 'object')
        );
      } else if (Array.isArray(obj.questions)) {
        rawRows = obj.questions.filter(
          (x): x is Record<string, unknown> => Boolean(x && typeof x === 'object')
        );
      } else {
        // Support flat map: { "B14-TN-001": "C", "B14-DS-001": [true, true, false, false] }
        rawRows = Object.entries(obj).map(([id, val]) => {
          if (val && typeof val === 'object' && !Array.isArray(val)) {
            return { id, ...(val as Record<string, unknown>) };
          }
          return { id, answerKey: val };
        });
      }
    }
  } else {
    const rows = parseCsvRows(text);
    if (rows.length < 2) {
      throw new Error('File CSV đáp án cần có dòng tiêu đề và ít nhất 1 dòng dữ liệu.');
    }
    const headers = rows[0].map((h) => h.trim());
    for (let r = 1; r < rows.length; r++) {
      const cells = rows[r];
      const rec: Record<string, unknown> = {};
      headers.forEach((h, idx) => {
        if (h) rec[h] = cells[idx] ?? '';
      });
      rawRows.push(rec);
    }
  }

  const patches: WorkbookAnswerKeyPatch[] = [];
  const seenIds = new Set<string>();

  rawRows.forEach((rec, idx) => {
    const id = String(rec.id || rec.code || '').trim();
    if (!id) {
      warnings.push(`Dòng đáp án #${idx + 1} thiếu mã câu (id), đã bỏ qua.`);
      return;
    }
    const typeHint =
      typeof rec.type === 'string'
        ? rec.type
        : id.includes('-DS-')
          ? 'DS'
          : id.includes('-TN-')
            ? 'TN'
            : undefined;
    const answerKey = normalizePatchAnswerKey(rec.answerKey ?? rec.answer ?? rec.key, typeHint);
    if (answerKey === null) {
      warnings.push(`Mã câu "${id}" thiếu giá trị đáp án (answerKey), đã bỏ qua.`);
      return;
    }
    if (seenIds.has(id)) {
      warnings.push(`Mã câu "${id}" bị trùng trong danh sách đáp án, đã giữ dòng đầu tiên.`);
      return;
    }
    seenIds.add(id);

    const tolNum = Number(rec.tolerance);
    const ptsNum = Number(rec.points);
    patches.push({
      id,
      answerKey,
      ...(rec.tolerance !== '' && rec.tolerance !== undefined && Number.isFinite(tolNum) && tolNum >= 0
        ? { tolerance: tolNum }
        : {}),
      ...(typeof rec.unit === 'string' && rec.unit.trim() ? { unit: rec.unit.trim() } : {}),
      ...(typeof rec.explanation === 'string' && rec.explanation.trim()
        ? { explanation: rec.explanation.trim() }
        : {}),
      ...(rec.points !== '' && rec.points !== undefined && Number.isFinite(ptsNum) && ptsNum > 0
        ? { points: ptsNum }
        : {}),
    });
  });

  if (patches.length === 0) {
    throw new Error('Không tìm thấy bản vá đáp án hợp lệ nào.');
  }

  return { patches, warnings };
}

export const SAMPLE_WORKBOOK_CSV_TEMPLATE = [
  'id,grade,semester,chapter,lesson,type,page,topic,prompt,options,subQuestions,answerKey,tolerance,unit,points,explanation',
  'B14-TN-001,12,HK2,Chương 3 · Từ trường,Bài 14 · Từ trường,TN,2,Đường sức từ,"Đường sức từ bên ngoài nam châm thẳng có chiều thế nào?","A. Vào Bắc ra Nam | B. Ra Bắc vào Nam | C. Cắt nhau | D. Song song đều",,B,,0.25,"Bên ngoài nam châm đi ra từ cực Bắc (N), đi vào cực Nam (S)."',
  'B14-DS-001,12,HK2,Chương 3 · Từ trường,Bài 14 · Từ trường,DS,4,Từ trường dòng điện,"Xét các phát biểu về từ trường xung quanh dòng điện thẳng:",,"a) Tồn tại lực từ | b) Đổi chiều khi đổi I | c) Đường tròn đồng tâm | d) Đơn vị Tesla","true,true,false,true",,1,"Ý c sai nếu nói nằm trong mặt phẳng chứa dây dẫn."',
  'B15-TLN-001,12,HK2,Chương 3 · Từ trường,Bài 15 · Lực từ,TLN,7,Lực từ,"Dây dài 0,5 m mang dòng 4 A đặt hợp góc 30 độ với B = 0,08 T. Tính F (N).",,,0.08,0.005,N,0.5,"F = BIl sin(30) = 0,08 N."',
].join('\n');

export function filterQuestionsForAssignment(
  questions: WorkbookQuestion[],
  filter: WorkbookAssignmentFilter
): WorkbookQuestion[] {
  const fromPage =
    typeof filter.fromPage === 'number' && Number.isFinite(filter.fromPage) && filter.fromPage > 0
      ? filter.fromPage
      : undefined;
  const toPage =
    typeof filter.toPage === 'number' && Number.isFinite(filter.toPage) && filter.toPage > 0
      ? filter.toPage
      : undefined;

  const lessonSet =
    filter.lessons && filter.lessons.length > 0 ? new Set(filter.lessons.map((l) => l.trim())) : null;
  const typeSet =
    filter.questionTypes && filter.questionTypes.length > 0 ? new Set(filter.questionTypes) : null;

  const fromCodeNorm = filter.fromCode?.trim().toUpperCase() || '';
  const toCodeNorm = filter.toCode?.trim().toUpperCase() || '';

  return questions.filter((q) => {
    if (fromPage !== undefined && q.page < fromPage) return false;
    if (toPage !== undefined && q.page > toPage) return false;
    if (lessonSet && !lessonSet.has(q.lesson.trim())) return false;
    if (typeSet && !typeSet.has(q.type)) return false;

    const code = q.id.trim().toUpperCase();
    if (fromCodeNorm && code.localeCompare(fromCodeNorm) < 0) return false;
    if (toCodeNorm && code.localeCompare(toCodeNorm) > 0) return false;

    return true;
  });
}

export function getAssignmentScopedQuestions(
  questions: WorkbookQuestion[],
  assignment: WorkbookAssignment | null | undefined,
  deepLink?: WorkbookDeepLinkParams | null
): WorkbookQuestion[] {
  if (assignment && Array.isArray(assignment.questionIds) && assignment.questionIds.length > 0) {
    const idSet = new Set(assignment.questionIds);
    const matched = questions.filter((q) => idSet.has(q.id));
    if (matched.length > 0) return matched;
  }
  if (deepLink && (deepLink.fromPage || deepLink.toPage || deepLink.lesson)) {
    return filterQuestionsForAssignment(questions, {
      fromPage: deepLink.fromPage,
      toPage: deepLink.toPage,
      lessons: deepLink.lesson ? [deepLink.lesson] : undefined,
    });
  }
  return questions;
}

export function buildWorkbookDeepLink(params: WorkbookDeepLinkParams & { origin?: string }): string {
  const origin =
    params.origin ||
    (typeof window !== 'undefined' && window.location?.origin ? window.location.origin : '');
  const query = new URLSearchParams();
  if (params.book) query.set('book', params.book);
  if (typeof params.fromPage === 'number' && params.fromPage > 0) {
    query.set('fromPage', String(params.fromPage));
  }
  if (typeof params.toPage === 'number' && params.toPage > 0) {
    query.set('toPage', String(params.toPage));
  }
  if (params.lesson) query.set('lesson', params.lesson);
  if (params.assignId) query.set('assignId', params.assignId);
  if (params.partId) {
    return buildWorkbookPdfPartDeepLink({
      partId: params.partId,
      assignId: params.assignId,
      origin,
    });
  }
  const qs = query.toString();
  return `${origin}/vo-bai-tap${qs ? `?${qs}` : ''}`;
}

export function buildWorkbookPdfPartDeepLink(params: {
  partId: string;
  assignId?: string;
  origin?: string;
}): string {
  const origin =
    params.origin ||
    (typeof window !== 'undefined' && window.location?.origin ? window.location.origin : '');
  const query = new URLSearchParams();
  if (params.assignId) query.set('assignId', params.assignId);
  const qs = query.toString();
  return `${origin}/vo-bai-tap/pdf/${encodeURIComponent(params.partId)}${qs ? `?${qs}` : ''}`;
}

export function resolveEmbeddablePdfUrl(rawUrl: string, page: number = 1): string {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '';
  const driveFileMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
  if (driveFileMatch) {
    return `https://drive.google.com/file/d/${driveFileMatch[1]}/preview`;
  }
  const driveOpenMatch = trimmed.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/i);
  if (driveOpenMatch) {
    return `https://drive.google.com/file/d/${driveOpenMatch[1]}/preview`;
  }
  const baseUrl = trimmed.split('#')[0];
  return `${baseUrl}#page=${Math.max(1, Math.floor(page || 1))}&toolbar=0&navpanes=0&view=FitH`;
}

export function parseWorkbookDeepLinkFromLocation(
  pathname: string,
  search: string
): WorkbookDeepLinkParams | null {
  try {
    const cleanPath = pathname.replace(/\/+$/, '');
    const normalizedPath = cleanPath.toLowerCase();
    const params = new URLSearchParams(search);
    const pdfPartMatch = cleanPath.match(/^\/vo-bai-tap\/pdf\/([^/]+)$/i);
    const pdfPartFromPath = pdfPartMatch ? decodeURIComponent(pdfPartMatch[1]).trim() : undefined;
    const partId = pdfPartFromPath || params.get('partId')?.trim() || undefined;
    const isWorkbookPath = normalizedPath === '/vo-bai-tap' || Boolean(pdfPartFromPath);
    const hasWorkbookParams =
      params.has('assignId') ||
      params.has('book') ||
      params.has('fromPage') ||
      params.has('toPage') ||
      params.has('partId');

    if (!isWorkbookPath && !(hasWorkbookParams && params.get('tab') === 'workbook')) {
      return null;
    }

    const fromRaw = Number(params.get('fromPage'));
    const toRaw = Number(params.get('toPage'));
    return {
      book: params.get('book')?.trim() || undefined,
      fromPage: Number.isFinite(fromRaw) && fromRaw > 0 ? Math.floor(fromRaw) : undefined,
      toPage: Number.isFinite(toRaw) && toRaw > 0 ? Math.floor(toRaw) : undefined,
      assignId: params.get('assignId')?.trim() || undefined,
      lesson: params.get('lesson')?.trim() || undefined,
      partId,
    };
  } catch {
    return null;
  }
}
