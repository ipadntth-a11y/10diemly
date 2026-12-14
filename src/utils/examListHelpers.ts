import type { Exam } from '../types';

export function stripVietnameseTones(input: string): string {
  return (input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export function getExamTimestampMs(exam: Pick<Exam, 'createdAt' | 'updatedAt'>): number {
  const candidates = [exam.createdAt, exam.updatedAt];
  for (const ts of candidates) {
    if (!ts) continue;
    if (typeof ts === 'number' && Number.isFinite(ts)) return ts;
    if (typeof ts === 'string') {
      const parsed = Date.parse(ts);
      if (Number.isFinite(parsed)) return parsed;
    }
    if (typeof ts === 'object') {
      const obj = ts as { toMillis?: () => number; seconds?: number };
      if (typeof obj.toMillis === 'function') {
        try {
          const ms = obj.toMillis();
          if (Number.isFinite(ms)) return ms;
        } catch {
          // ignore
        }
      }
      if (typeof obj.seconds === 'number' && Number.isFinite(obj.seconds)) {
        return obj.seconds * 1000;
      }
    }
  }
  return 0;
}

const ROMAN_OR_NUM_TERM = '(?:ii|2|i|1)';

function normalizeChapterHeading(rawNum: string, rawSub?: string): string {
  const num = rawNum.trim();
  const sub = (rawSub || '')
    .replace(/^[\s:–—-]+/, '')
    .replace(/\s*[-–—]\s*đ[ềe]\s*(s[ốo]\s*)?\d+.*$/i, '')
    .replace(/\s*\(.*?\)\s*$/, '')
    .trim();
  if (sub && sub.length >= 2 && sub.length <= 48) {
    const formattedSub = sub.charAt(0).toUpperCase() + sub.slice(1);
    return `Chương ${num}: ${formattedSub}`;
  }
  return `Chương ${num}`;
}

/**
 * Extracts a clean, normalized "Chủ đề / Kì thi" group label from `exam.category`,
 * `exam.topic`, or heuristically from `exam.title` / `exam.examCode`.
 */
export function extractExamCategory(exam: Pick<Exam, 'category' | 'topic' | 'title' | 'examCode' | 'questions'>): string {
  const explicitCategory = (exam.category || '').trim();
  if (explicitCategory) return explicitCategory;

  const explicitTopic = (exam.topic || '').trim();
  if (explicitTopic) return explicitTopic;

  const title = (exam.title || '').trim();
  const norm = stripVietnameseTones(title);
  const codeNorm = stripVietnameseTones(exam.examCode || '');

  // 1. Mock / National THPT Exams
  if (
    /\bthi\s*thu\b/.test(norm) ||
    /\btot\s*nghiep\b/.test(norm) ||
    /\bthpt\s*(qg|quoc\s*gia)?\b/.test(norm)
  ) {
    return 'Thi thử THPT';
  }

  // 2. Midterm (Giữa kì I / II)
  if (/\bgiua\s*(hoc\s*)?k[iy]\s*(ii|2)\b/.test(norm) || /\bgk\s*2\b/.test(norm) || /gk2/.test(codeNorm)) {
    return 'Giữa kì II';
  }
  if (/\bgiua\s*(hoc\s*)?k[iy]\s*(i|1)\b/.test(norm) || /\bgk\s*1\b/.test(norm) || /gk1/.test(codeNorm)) {
    return 'Giữa kì I';
  }

  // 3. Semester / Final (Học kì I / II, Cuối kì I / II)
  if (
    new RegExp(`\\b(?:on\\s*tap\\s*)?(?:cuoi\\s*)?(?:hoc\\s*)?k[iy]\\s*(?:ii|2)\\b`).test(norm) ||
    /\b(?:hk|ck)\s*2\b/.test(norm) ||
    /(?:hk2|ck2)/.test(codeNorm)
  ) {
    return 'Ôn tập Học kì II';
  }
  if (
    new RegExp(`\\b(?:on\\s*tap\\s*)?(?:cuoi\\s*)?(?:hoc\\s*)?k[iy]\\s*(?:i|1)\\b`).test(norm) ||
    /\b(?:hk|ck)\s*1\b/.test(norm) ||
    /(?:hk1|ck1)/.test(codeNorm)
  ) {
    return 'Ôn tập Học kì I';
  }
  if (new RegExp(`\\b(?:hoc\\s*ky|ki\\s*thi)\\s*${ROMAN_OR_NUM_TERM}\\b`).test(norm)) {
    return norm.includes('2') || /\bii\b/.test(norm) ? 'Ôn tập Học kì II' : 'Ôn tập Học kì I';
  }

  // 4. Explicit "Chương X: ..." or "Chủ đề X: ..." in title
  const chapterMatch = title.match(/chương\s*(\d+|[IVX]+)\s*(?:[:–—-]\s*([^\n|()]+))?/i);
  if (chapterMatch) {
    return normalizeChapterHeading(chapterMatch[1], chapterMatch[2]);
  }

  const themeMatch = title.match(/ch[ủu]\s*[đd][ềe]\s*(\d+|[IVX]+)?\s*[:–—-]\s*([^\n|()]+)/i);
  if (themeMatch && themeMatch[2]) {
    const clean = themeMatch[2]
      .replace(/\s*[-–—]\s*đ[ềe]\s*(s[ốo]\s*)?\d+.*$/i, '')
      .trim();
    if (clean.length >= 2) {
      return themeMatch[1] ? `Chủ đề ${themeMatch[1]}: ${clean}` : clean;
    }
  }

  // 5. Quick tests (15 phút / 1 tiết)
  if (/\b15\s*(phut|p)\b/.test(norm)) return 'Kiểm tra 15 phút';
  if (/\b(1\s*tiet|45\s*phut)\b/.test(norm)) return 'Kiểm tra 1 tiết';

  // 6. Common Physics Curriculum topics inferred from title
  if (/dao\s*dong/.test(norm)) return 'Chương 1: Dao động cơ';
  if (/song\s*(co|am|anh\s*sang|dung)|giao\s*thoa/.test(norm)) return 'Sóng cơ & Giao thoa';
  if (/dien\s*xoay\s*chieu|mach\s*rlc/.test(norm)) return 'Điện xoay chiều';
  if (/khi\s*li\s*tuong|nhiet\s*hoc|vat\s*li\s*nhiet|nhiet\s*nong\s*chay/.test(norm)) {
    return 'Vật lí nhiệt & Khí lí tưởng';
  }
  if (/tu\s*truong|cam\s*ung\s*dien\s*tu|suat\s*dien\s*dong/.test(norm)) {
    return 'Từ trường & Cảm ứng điện từ';
  }
  if (/hat\s*nhan|phong\s*xa/.test(norm)) return 'Vật lí hạt nhân';
  if (/dong\s*luc\s*hoc|newton|dong\s*luong|co\s*nang|roi\s*tu\s*do|chuyen\s*dong/.test(norm)) {
    return 'Cơ học & Định luật bảo toàn';
  }
  if (/dien\s*truong|tinh\s*dien|dien\s*tich|tu\s*dien|mach\s*dien/.test(norm)) {
    return 'Điện học & Mạch điện';
  }

  // 7. Fall back to dominant question.topic if present
  if (Array.isArray(exam.questions) && exam.questions.length > 0) {
    const counts = new Map<string, number>();
    for (const q of exam.questions) {
      const qt = (q.topic || '').trim();
      if (qt) {
        counts.set(qt, (counts.get(qt) || 0) + 1);
      }
    }
    let bestTopic = '';
    let bestCount = 0;
    for (const [k, v] of counts.entries()) {
      if (v > bestCount) {
        bestTopic = k;
        bestCount = v;
      }
    }
    if (bestTopic) return bestTopic;
  }

  return 'Khác / Tổng hợp';
}
