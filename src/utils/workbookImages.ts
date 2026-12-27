import type { WorkbookBook, WorkbookQuestion } from '../types';

export const WORKBOOK_FIGURE_REF_REGEX =
  /xem hình|hình vẽ|hình bên|hình\s*\d|hình sau|như hình|đồ thị|sơ đồ/i;

/**
 * Returns a deduplicated list of non-empty image URLs from imageUrl, image, and images[].
 */
export function resolveWorkbookQuestionImages(
  question: Partial<WorkbookQuestion> | null | undefined
): string[] {
  if (!question) return [];
  const rawList: unknown[] = [];
  if (typeof question.imageUrl === 'string') rawList.push(question.imageUrl);
  if (typeof question.image === 'string') rawList.push(question.image);
  if (Array.isArray(question.images)) {
    rawList.push(...question.images);
  }

  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of rawList) {
    if (typeof item !== 'string') continue;
    const cleaned = item.trim();
    if (!cleaned || seen.has(cleaned)) continue;
    seen.add(cleaned);
    out.push(cleaned);
  }
  return out;
}

export function questionReferencesFigure(prompt: string | undefined | null): boolean {
  if (!prompt) return false;
  return WORKBOOK_FIGURE_REF_REGEX.test(prompt);
}

export function isQuestionSuspectedMissingImage(question: WorkbookQuestion): boolean {
  return (
    questionReferencesFigure(question.prompt) &&
    resolveWorkbookQuestionImages(question).length === 0
  );
}

/**
 * Builds a single canonical JSON payload for a WorkbookBook retaining all required fields.
 */
export function buildCanonicalWorkbookBookJson(book: WorkbookBook) {
  return {
    schemaVersion: '1.0',
    bookId: book.id,
    title: book.title,
    grade: book.grade,
    semester: book.semester,
    chapter: book.chapter,
    sourceFileName: book.sourceFileName || `${book.id}.json`,
    ...(book.pdfUrl ? { pdfUrl: book.pdfUrl } : {}),
    ...(book.totalPages ? { totalPages: book.totalPages } : {}),
    exportedAtIso: new Date().toISOString(),
    questionCount: book.questions.length,
    questions: book.questions.map((q) => {
      const imgs = resolveWorkbookQuestionImages(q);
      return {
        id: q.id,
        grade: q.grade,
        semester: q.semester,
        chapter: q.chapter,
        lesson: q.lesson,
        type: q.type,
        page: q.page,
        topic: q.topic,
        prompt: q.prompt,
        ...(q.options ? { options: q.options } : {}),
        ...(q.subQuestions ? { subQuestions: q.subQuestions } : {}),
        answerKey: q.answerKey,
        ...(q.tolerance !== undefined ? { tolerance: q.tolerance } : {}),
        ...(q.unit ? { unit: q.unit } : {}),
        ...(q.explanation ? { explanation: q.explanation } : {}),
        points: q.points,
        imageUrl: q.imageUrl || imgs[0] || '',
        ...(imgs.length > 1 ? { images: imgs } : {}),
      };
    }),
  };
}

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function buildMissingImagesCsv(questions: WorkbookQuestion[]): string {
  const header = ['id', 'page', 'lesson', 'type', 'prompt_excerpt', 'imageUrl'];
  const rows = questions.map((q) => [
    q.id,
    String(q.page || ''),
    q.lesson || '',
    q.type,
    (q.prompt || '').replace(/\s+/g, ' ').trim().slice(0, 140),
    q.imageUrl || '',
  ]);
  return (
    '\uFEFF' +
    [header, ...rows]
      .map((line) => line.map((cell) => escapeCsvCell(cell)).join(','))
      .join('\n')
  );
}

export function buildMissingImagesTextList(questions: WorkbookQuestion[]): string {
  return questions
    .map((q) => `${q.id} | Tr.${q.page} | ${q.type} | ${q.lesson}`)
    .join('\n');
}

export function downloadTextFile(
  filename: string,
  content: string,
  mimeType: string = 'application/json;charset=utf-8'
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function slugifyBookFileName(title: string, fallback: string = 'workbook'): string {
  const normalized = title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 60);
  return normalized || fallback;
}
