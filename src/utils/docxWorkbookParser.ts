import JSZip from 'jszip';
import type {
  WorkbookAnswerSource,
  WorkbookInteractivePin,
  WorkbookQuestion,
  WorkbookQuestionType,
} from '../types';
import { getDefaultQuestionXpConfig } from './questionXp';

export interface DocxExtractedImage {
  rId: string;
  fileName: string;
  dataUrl: string;
  mappedQuestionCode: string;
  mappedQuestionOriginId?: string;
}

export interface DocxUnderlineStats {
  totalGradable: number;
  underlineDetectedCount: number;
  explicitAnswerCount: number;
  missingAnswerCount: number;
  duplicateCodeCount: number;
  duplicateCodes: string[];
}

export interface DocxWorkbookParseResult {
  fileName: string;
  detectedGrade: string;
  detectedSemester: string;
  knowledgeSummary: string;
  questions: WorkbookQuestion[];
  questionImagesMap: Record<string, string>;
  extractedImages: DocxExtractedImage[];
  answerKey: Record<string, string | boolean[]>;
  pins: WorkbookInteractivePin[];
  totalPages: number;
  underlineStats: DocxUnderlineStats;
  warnings: string[];
}

function getMimeFromFileName(name: string): string {
  const lower = name.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.gif')) return 'image/gif';
  return 'image/jpeg';
}

async function compressImageDataUrl(
  rawDataUrl: string,
  maxWidth = 820,
  quality = 0.76
): Promise<string> {
  if (typeof document === 'undefined' || !rawDataUrl.startsWith('data:image/')) {
    return rawDataUrl;
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const out = canvas.toDataURL('image/jpeg', quality);
        resolve(out.length < rawDataUrl.length ? out : rawDataUrl);
      } catch {
        resolve(rawDataUrl);
      }
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}

function normalizeCodeToken(raw: string): string {
  return raw
    .trim()
    .replace(/[^a-zA-Z0-9\-_.]/g, '')
    .replace(/^[-_.]+|[-_.]+$/g, '')
    .slice(0, 48);
}

function detectGradeAndSemester(fullText: string): { grade: string; semester: string } {
  let grade = '12';
  let semester = 'HK2';

  const gMatch = fullText.match(/(?:lớp|khối|vật\s*l[íý])\s*(10|11|12)/i);
  if (gMatch) {
    grade = gMatch[1];
  } else if (/\b10\b/.test(fullText)) {
    grade = '10';
  } else if (/\b11\b/.test(fullText)) {
    grade = '11';
  } else if (/\b12\b/.test(fullText)) {
    grade = '12';
  }

  const sMatch = fullText.match(/(?:học kì|học kỳ|hk)\s*([12iI])/i);
  if (sMatch) {
    const rawS = sMatch[1].toUpperCase();
    semester = rawS === '1' || rawS === 'I' ? 'HK1' : 'HK2';
  } else if (/học kì 1|học kỳ 1|hk1/i.test(fullText)) {
    semester = 'HK1';
  } else if (/học kì 2|học kỳ 2|hk2/i.test(fullText)) {
    semester = 'HK2';
  }

  return { grade, semester };
}

function detectQuestionStart(line: string): {
  code?: string;
  labelNumber?: number;
  bodyText: string;
} | null {
  const trimmed = line.trim();
  if (!trimmed) return null;

  // Match explicit physics code e.g. B14-TN-001 or B14-DS-02
  const codeMatch = trimmed.match(/^([A-Za-z]\d{1,3}[_-](?:TN|DS|TLN|VD)[_-]\d{1,4})[:.\s-]*(.*)$/i);
  if (codeMatch) {
    return {
      code: normalizeCodeToken(codeMatch[1].toUpperCase()),
      bodyText: (codeMatch[2] || '').trim(),
    };
  }

  // Match "Câu 1:" / "Câu 12." / "Bài 3:"
  const cauMatch = trimmed.match(/^(?:Câu|Bài)\s+(\d{1,3})(?:\s*\(([^)]+)\))?\s*[:.\-–]\s*(.*)$/i);
  if (cauMatch) {
    const num = Number(cauMatch[1]);
    const explicitTag = cauMatch[2] ? normalizeCodeToken(cauMatch[2].toUpperCase()) : '';
    return {
      code: explicitTag || `CAU-${String(num).padStart(2, '0')}`,
      labelNumber: num,
      bodyText: (cauMatch[3] || '').trim(),
    };
  }

  return null;
}

function stripAnswerPrefix(raw: string): string {
  return raw.replace(/^(?:ĐA|Đáp\s*án|ĐS|Key)\s*[:.\-]\s*/i, '').trim();
}

function parseInlineAnswerHint(line: string): {
  kind: 'TN' | 'DS' | 'TLN' | null;
  value?: string | boolean[];
  normalizedDraft?: string;
} {
  const cleaned = line.trim();
  const ansMatch = cleaned.match(/^(?:Đáp\s*án|ĐA|ĐS|Key)\s*[:.\-]\s*(.+)$/i);
  if (!ansMatch) return { kind: null };
  const rawVal = stripAnswerPrefix(ansMatch[1]);
  const upper = rawVal.toUpperCase();

  if (/^[A-D]$/.test(upper)) {
    return { kind: 'TN', value: upper, normalizedDraft: upper };
  }

  const tokens = rawVal
    .split(/[,;|/\-\s]+/)
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
  if (
    tokens.length === 4 &&
    tokens.every((t) => ['đ', 'd', 'đúng', 'dung', 't', 'true', 's', 'sai', 'f', 'false'].includes(t))
  ) {
    const bools = tokens.map((t) => ['đ', 'd', 'đúng', 'dung', 't', 'true'].includes(t));
    return {
      kind: 'DS',
      value: bools,
      normalizedDraft: bools.map((v) => (v ? 'Đ' : 'S')).join(''),
    };
  }

  return { kind: 'TLN', value: rawVal.slice(0, 64), normalizedDraft: rawVal.slice(0, 64) };
}

interface ParagraphRunSpan {
  text: string;
  underlined: boolean;
  start: number;
  end: number;
}

function isRunElementUnderlined(rEl: Element): boolean {
  const rPr = rEl.getElementsByTagName('w:rPr')[0];
  if (!rPr) return false;
  const uEl = rPr.getElementsByTagName('w:u')[0];
  if (!uEl) return false;
  const val = (uEl.getAttribute('w:val') ?? uEl.getAttribute('val') ?? '').trim().toLowerCase();
  return val !== 'none' && val !== 'false' && val !== '0';
}

function extractParagraphRuns(p: Element): {
  trimmedText: string;
  runs: ParagraphRunSpan[];
  hasAnyUnderline: boolean;
} {
  const rNodes = Array.from(p.getElementsByTagName('w:r'));
  const rawRuns: { text: string; underlined: boolean }[] = [];
  let joined = '';

  rNodes.forEach((rEl) => {
    const tNodes = Array.from(rEl.getElementsByTagName('w:t'));
    const txt = tNodes.map((t) => t.textContent || '').join('');
    if (!txt) return;
    rawRuns.push({ text: txt, underlined: isRunElementUnderlined(rEl) });
    joined += txt;
  });

  if (!rawRuns.length) {
    const fallbackText = Array.from(p.getElementsByTagName('w:t'))
      .map((n) => n.textContent || '')
      .join('');
    const trimmed = fallbackText.trim();
    return { trimmedText: trimmed, runs: [], hasAnyUnderline: false };
  }

  const leadingTrim = joined.length - joined.trimStart().length;
  const trimmedText = joined.trim();
  const runs: ParagraphRunSpan[] = [];
  let cursor = -leadingTrim;
  let hasAnyUnderline = false;

  rawRuns.forEach((r) => {
    const start = cursor;
    const end = cursor + r.text.length;
    cursor = end;
    if (r.underlined && r.text.trim().length > 0) hasAnyUnderline = true;
    runs.push({ text: r.text, underlined: r.underlined, start, end });
  });

  return { trimmedText, runs, hasAnyUnderline };
}

function isSpanUnderlined(runs: ParagraphRunSpan[], start: number, end: number): boolean {
  if (!runs.length || end <= start) return false;
  for (const r of runs) {
    const overlapStart = Math.max(start, r.start);
    const overlapEnd = Math.min(end, r.end);
    if (overlapEnd <= overlapStart || !r.underlined) continue;
    const slice = r.text.slice(overlapStart - r.start, overlapEnd - r.start);
    if (slice.trim().length > 0) return true;
  }
  return false;
}

function extractUnderlinedSnippets(runs: ParagraphRunSpan[], start: number, end: number): string[] {
  const parts: string[] = [];
  let current = '';
  for (const r of runs) {
    const overlapStart = Math.max(start, r.start);
    const overlapEnd = Math.min(end, r.end);
    if (overlapEnd <= overlapStart) continue;
    const slice = r.text.slice(overlapStart - r.start, overlapEnd - r.start);
    if (r.underlined) {
      current += slice;
    } else if (current.trim()) {
      parts.push(current.trim());
      current = '';
    }
  }
  if (current.trim()) parts.push(current.trim());
  return parts
    .map((s) => stripAnswerPrefix(s))
    .filter((s) => s.length > 0 && !/^(?:Câu|Bài)\s*\d+[:.\-]?$/i.test(s));
}

export async function parseDocxWorkbookFile(
  file: File,
  defaults?: { grade?: string; semester?: string; chapter?: string }
): Promise<DocxWorkbookParseResult> {
  const warnings: string[] = [];
  const arrayBuffer = await file.arrayBuffer();
  const zip = await JSZip.loadAsync(arrayBuffer);

  const docXmlFile = zip.file('word/document.xml');
  if (!docXmlFile) {
    throw new Error('File DOCX không hợp lệ (không tìm thấy word/document.xml).');
  }

  const relsXmlText = (await zip.file('word/_rels/document.xml.rels')?.async('string')) || '';
  const relMap = new Map<string, string>();
  if (relsXmlText) {
    const relDoc = new DOMParser().parseFromString(relsXmlText, 'application/xml');
    const relEls = Array.from(relDoc.getElementsByTagName('Relationship'));
    relEls.forEach((rel) => {
      const id = rel.getAttribute('Id') || '';
      const target = rel.getAttribute('Target') || '';
      if (id && target) {
        const cleanTarget = target.replace(/^\/+/, '');
        const normalizedTarget = cleanTarget.startsWith('word/')
          ? cleanTarget
          : `word/${cleanTarget}`;
        relMap.set(id, normalizedTarget);
      }
    });
  }

  // Extract media blobs & compress
  const mediaDataUrlMap = new Map<string, string>();
  const mediaEntries = Object.keys(zip.files).filter((p) =>
    p.toLowerCase().startsWith('word/media/')
  );

  for (const mediaPath of mediaEntries.slice(0, 120)) {
    const entry = zip.file(mediaPath);
    if (!entry) continue;
    try {
      const base64 = await entry.async('base64');
      const mime = getMimeFromFileName(mediaPath);
      const rawUrl = `data:${mime};base64,${base64}`;
      const compressed = await compressImageDataUrl(rawUrl, 760, 0.72);
      mediaDataUrlMap.set(mediaPath, compressed);
    } catch {
      warnings.push(`Không thể giải mã ảnh ${mediaPath}.`);
    }
  }

  const docXmlText = await docXmlFile.async('string');
  const docDom = new DOMParser().parseFromString(docXmlText, 'application/xml');
  const paragraphs = Array.from(docDom.getElementsByTagName('w:p'));

  const allParagraphTexts: string[] = [];
  paragraphs.forEach((p) => {
    const tNodes = Array.from(p.getElementsByTagName('w:t'));
    const t = tNodes.map((n) => n.textContent || '').join('').trim();
    if (t) allParagraphTexts.push(t);
  });
  const fullDocumentText = allParagraphTexts.join('\n');
  const detectedMeta = detectGradeAndSemester(fullDocumentText);

  // Separate theory / lead-in summary from question list
  const summaryLines: string[] = [];
  let inTheorySection = false;

  interface DraftQuestionBlock {
    code: string;
    lines: string[];
    imageRIds: string[];
    options: string[];
    subStatements: { id: 'a' | 'b' | 'c' | 'd'; text: string }[];
    underlinedOptionLetters: string[];
    underlinedSubIds: ('a' | 'b' | 'c' | 'd')[];
    underlinedTlnDrafts: string[];
    explicitAnswer?: string | boolean[];
    explicitType?: WorkbookQuestionType;
  }

  const blocks: DraftQuestionBlock[] = [];
  let current: DraftQuestionBlock | null = null;
  let fallbackCounter = 0;

  const ensureBlock = (): DraftQuestionBlock => {
    if (!current) {
      fallbackCounter += 1;
      current = {
        code: `CAU-${String(fallbackCounter).padStart(2, '0')}`,
        lines: [],
        imageRIds: [],
        options: [],
        subStatements: [],
        underlinedOptionLetters: [],
        underlinedSubIds: [],
        underlinedTlnDrafts: [],
      };
      blocks.push(current);
    }
    return current;
  };

  for (const p of paragraphs) {
    const { trimmedText: rawText, runs, hasAnyUnderline } = extractParagraphRuns(p);

    const blips = Array.from(p.getElementsByTagName('a:blip'));
    const vImages = Array.from(p.getElementsByTagName('v:imagedata'));
    const rIds: string[] = [];
    blips.forEach((b) => {
      const rid = b.getAttribute('r:embed') || b.getAttribute('r:link');
      if (rid) rIds.push(rid);
    });
    vImages.forEach((v) => {
      const rid = v.getAttribute('r:id');
      if (rid) rIds.push(rid);
    });

    if (!rawText && rIds.length === 0) continue;

    if (rawText) {
      const lower = rawText.toLowerCase();
      const isTheoryOrHeaderKeyword =
        lower.includes('kiến thức cần nhớ') ||
        lower.includes('tóm tắt lý thuyết') ||
        lower.includes('họ và tên') ||
        lower.includes('trường:') ||
        lower.includes('lớp:') ||
        lower.includes('thời gian:') ||
        /^(?:bài tập vật l[íý]|phiếu bài tập|đề cương|đề ôn tập|chuyên đề|chủ đề|mục tiêu|yêu cầu cần đạt|hướng dẫn chung)/i.test(
          rawText
        );

      if (isTheoryOrHeaderKeyword) {
        inTheorySection = true;
        summaryLines.push(rawText);
        continue;
      }

      const start = detectQuestionStart(rawText);
      if (start) {
        inTheorySection = false;
        fallbackCounter += 1;
        const code = start.code || `CAU-${String(fallbackCounter).padStart(2, '0')}`;
        current = {
          code,
          lines: start.bodyText ? [start.bodyText] : [],
          imageRIds: [],
          options: [],
          subStatements: [],
          underlinedOptionLetters: [],
          underlinedSubIds: [],
          underlinedTlnDrafts: [],
        };
        blocks.push(current);
        if (hasAnyUnderline && start.bodyText) {
          const bodyIdx = rawText.indexOf(start.bodyText);
          if (bodyIdx >= 0) {
            const snips = extractUnderlinedSnippets(runs, bodyIdx, bodyIdx + start.bodyText.length);
            current.underlinedTlnDrafts.push(...snips);
          }
        }
        rIds.forEach((rid) => current?.imageRIds.push(rid));
        continue;
      }

      if (inTheorySection && (lower.includes('phần i') || lower.includes('trắc nghiệm'))) {
        summaryLines.push(rawText);
        inTheorySection = false;
        continue;
      }
      if (inTheorySection) {
        summaryLines.push(rawText);
        continue;
      }

      // Any opening lead-in / title text before the first question marker belongs in the top banner
      // unless it explicitly contains MCQ options (A./B.), Đ/S statements (a)/b)), or an answer hint.
      const looksLikeOptionOrAns =
        /^[A-Da-d][.)]\s+/.test(rawText) ||
        /^(?:Đáp\s*án|ĐA|ĐS|Key)\s*[:.\-]\s*/i.test(rawText);
      if (!current && !looksLikeOptionOrAns && rIds.length === 0) {
        summaryLines.push(rawText);
        continue;
      }

      const blk = ensureBlock();
      const ansHint = parseInlineAnswerHint(rawText);
      if (ansHint.kind && ansHint.value !== undefined) {
        blk.explicitType = ansHint.kind;
        blk.explicitAnswer = ansHint.value;
      } else {
        // Case-sensitive: lowercase a)/b)/c)/d) are Đúng/Sai sub-statements
        const subMatch = rawText.match(/^([a-d])[.)]\s*(.*)$/);
        // Case-sensitive: uppercase A./B./C./D. are MCQ options (keep empty slots too)
        const optMatch = rawText.match(/^([A-D])[.)]\s*(.*)$/);

        const setOptionSlot = (letter: string, text: string) => {
          const slotIdx = ['A', 'B', 'C', 'D'].indexOf(letter.toUpperCase());
          if (slotIdx < 0) return;
          while (blk.options.length <= slotIdx) blk.options.push('');
          blk.options[slotIdx] = text.trim();
        };

        // Inline multiple sub-statements on a single line: a) ... b) ... c) ... d) ...
        const inlineSubMatches = Array.from(
          rawText.matchAll(/(?:^|\s)([a-d])[.)]\s+([\s\S]+?)(?=\s+[a-d][.)]\s+|$)/g)
        );
        // Inline multiple MCQ options on a single line: A. ... B. ... C. ... D. ... (preserve empty options)
        const inlineMcqMatches = Array.from(
          rawText.matchAll(/(?:^|\s)([A-D])[.)](?:\s+([\s\S]*?))?(?=\s+[A-D][.)](?:\s|$)|$)/g)
        );

        if (inlineSubMatches.length >= 2 && !optMatch) {
          inlineSubMatches.forEach((m) => {
            const id = m[1] as 'a' | 'b' | 'c' | 'd';
            const text = (m[2] || '').trim();
            if (!blk.subStatements.some((s) => s.id === id)) {
              blk.subStatements.push({ id, text });
            }
            const mStart = (m.index ?? 0) + (m[0].startsWith(' ') ? 1 : 0);
            const mEnd = mStart + m[0].trimStart().length;
            if (isSpanUnderlined(runs, mStart, mEnd) && !blk.underlinedSubIds.includes(id)) {
              blk.underlinedSubIds.push(id);
            }
          });
        } else if (inlineMcqMatches.length >= 2 && !subMatch) {
          inlineMcqMatches.forEach((m) => {
            const letter = m[1].toUpperCase();
            const cleanOpt = (m[2] || '').trim();
            setOptionSlot(letter, cleanOpt);
            const mStart = (m.index ?? 0) + (m[0].startsWith(' ') ? 1 : 0);
            const mEnd = mStart + m[0].trimStart().length;
            if (
              isSpanUnderlined(runs, mStart, mEnd) &&
              !blk.underlinedOptionLetters.includes(letter)
            ) {
              blk.underlinedOptionLetters.push(letter);
            }
          });
        } else if (subMatch) {
          const id = subMatch[1] as 'a' | 'b' | 'c' | 'd';
          const text = (subMatch[2] || '').trim();
          if (!blk.subStatements.some((s) => s.id === id)) {
            blk.subStatements.push({ id, text });
          }
          if (hasAnyUnderline && !blk.underlinedSubIds.includes(id)) {
            blk.underlinedSubIds.push(id);
          }
        } else if (optMatch) {
          const letter = optMatch[1].toUpperCase();
          setOptionSlot(letter, optMatch[2] || '');
          if (hasAnyUnderline && !blk.underlinedOptionLetters.includes(letter)) {
            blk.underlinedOptionLetters.push(letter);
          }
        } else {
          blk.lines.push(rawText);
          if (hasAnyUnderline) {
            const snips = extractUnderlinedSnippets(runs, 0, rawText.length);
            blk.underlinedTlnDrafts.push(...snips);
          }
        }
      }
      rIds.forEach((rid) => blk.imageRIds.push(rid));
    } else if (rIds.length > 0) {
      const blk = ensureBlock();
      rIds.forEach((rid) => blk.imageRIds.push(rid));
    }
  }

  const questionImagesMap: Record<string, string> = {};
  const extractedImages: DocxExtractedImage[] = [];
  const usedRIds = new Set<string>();

  const questions: WorkbookQuestion[] = [];
  const answerKey: Record<string, string | boolean[]> = {};
  const grade = defaults?.grade || detectedMeta.grade;
  const semester = defaults?.semester || detectedMeta.semester;
  const chapter = defaults?.chapter || 'Tài liệu DOCX tải lên';

  blocks.forEach((blk, idx) => {
    const rawPromptText = blk.lines.join('\n').trim();
    if (!rawPromptText && blk.imageRIds.length === 0) return;

    const looksLikeDsPrompt =
      /đúng\s*(?:hay|hoặc|\/)\s*sai|phát biểu[\s\S]{0,60}(?:đúng|sai)|mệnh đề[\s\S]{0,60}(?:đúng|sai)|chọn\s*đ\/s/i.test(
        rawPromptText
      );

    let finalSubStatements = [...blk.subStatements];
    let finalOptions = [...blk.options];
    let promptText = rawPromptText;

    // Fallback: extract embedded a) b) c) d) lines inside prompt text if parser kept them in lines
    if (finalSubStatements.length < 2 && /(?:^|\n)\s*a[.)]\s+/m.test(rawPromptText)) {
      const extracted: { id: 'a' | 'b' | 'c' | 'd'; text: string }[] = [];
      const keptLines: string[] = [];
      rawPromptText.split(/\r?\n/).forEach((line) => {
        const m = line.trim().match(/^([a-d])[.)]\s+(.+)$/);
        if (m) {
          extracted.push({ id: m[1] as 'a' | 'b' | 'c' | 'd', text: m[2].trim() });
        } else {
          keptLines.push(line);
        }
      });
      if (extracted.length >= 2) {
        finalSubStatements = extracted;
        promptText = keptLines.join('\n').trim() || rawPromptText;
      }
    }

    // If prompt asks Đúng/Sai and has 4 options captured as A-D, map them into a-d statements
    if (
      finalSubStatements.length < 2 &&
      finalOptions.length === 4 &&
      (looksLikeDsPrompt || Array.isArray(blk.explicitAnswer))
    ) {
      finalSubStatements = finalOptions.slice(0, 4).map((text, sIdx) => ({
        id: (['a', 'b', 'c', 'd'] as const)[sIdx],
        text,
      }));
      finalOptions = [];
    }

    let type: WorkbookQuestionType = blk.explicitType || 'TN';
    if (finalSubStatements.length >= 2 || Array.isArray(blk.explicitAnswer)) {
      type = 'DS';
    } else if (finalOptions.length >= 2) {
      type = 'TN';
    } else if (blk.explicitType) {
      type = blk.explicitType;
    } else {
      type = 'TLN';
    }

    const originId = `orig_${blk.code || 'Q'}_${idx + 1}`;
    const page = Math.floor(idx / 4) + 1;

    const imageDataUrls: string[] = [];
    blk.imageRIds.forEach((rid) => {
      usedRIds.add(rid);
      const target = relMap.get(rid);
      const dataUrl = target ? mediaDataUrlMap.get(target) : undefined;
      if (dataUrl) {
        imageDataUrls.push(dataUrl);
        extractedImages.push({
          rId: rid,
          fileName: target?.split('/').pop() || `${rid}.jpg`,
          dataUrl,
          mappedQuestionCode: blk.code,
          mappedQuestionOriginId: originId,
        });
      }
    });

    if (imageDataUrls.length > 0) {
      questionImagesMap[blk.code] = imageDataUrls[0];
    }

    let resolvedAnswerKey: string | boolean[] = '';
    let answerSource: WorkbookAnswerSource = 'none';
    let answerVerified = false;
    let answerDraft: string | undefined;

    if (blk.explicitAnswer !== undefined) {
      resolvedAnswerKey = blk.explicitAnswer;
      answerSource = 'explicit';
      answerVerified = true;
      answerDraft = Array.isArray(blk.explicitAnswer)
        ? blk.explicitAnswer.map((v) => (v ? 'Đ' : 'S')).join('')
        : stripAnswerPrefix(String(blk.explicitAnswer)).toUpperCase();
    } else if (type === 'TN' && blk.underlinedOptionLetters.length > 0) {
      const picked = stripAnswerPrefix(blk.underlinedOptionLetters[0]).toUpperCase().slice(0, 1);
      if (/^[A-D]$/.test(picked)) {
        resolvedAnswerKey = picked;
        answerSource = 'underline';
        answerVerified = false;
        answerDraft = picked;
        if (blk.underlinedOptionLetters.length > 1) {
          warnings.push(
            `${blk.code}: phát hiện nhiều phương án gạch chân (${blk.underlinedOptionLetters.join('/')}), tạm lấy ${picked}.`
          );
        }
      }
    } else if (type === 'DS' && (blk.underlinedSubIds.length > 0 || blk.underlinedOptionLetters.length > 0)) {
      const letters = ['a', 'b', 'c', 'd'] as const;
      const mappedTrueIds = new Set<string>(
        blk.underlinedSubIds.length > 0
          ? blk.underlinedSubIds
          : blk.underlinedOptionLetters.map((l) =>
              ({ A: 'a', B: 'b', C: 'c', D: 'd' }[l] || '')
            )
      );
      const bools = letters.map((id) => mappedTrueIds.has(id));
      resolvedAnswerKey = bools;
      answerSource = 'underline';
      answerVerified = false;
      answerDraft = bools.map((v) => (v ? 'Đ' : 'S')).join('');
    } else if (type === 'TLN' && blk.underlinedTlnDrafts.length > 0) {
      const draftVal = stripAnswerPrefix(blk.underlinedTlnDrafts[blk.underlinedTlnDrafts.length - 1]);
      if (draftVal) {
        resolvedAnswerKey = draftVal;
        answerSource = 'underline';
        answerVerified = false;
        answerDraft = draftVal;
      }
    }

    if (answerSource !== 'none') {
      answerKey[blk.code] = resolvedAnswerKey;
    }

    questions.push({
      id: blk.code,
      originId,
      grade,
      semester,
      chapter,
      lesson: `Trang ${page}`,
      type,
      page,
      topic: chapter,
      prompt: promptText || `Câu ${idx + 1} (${blk.code})`,
      ...(imageDataUrls[0] ? { imageUrl: imageDataUrls[0] } : {}),
      ...(imageDataUrls.length > 0 ? { images: imageDataUrls } : {}),
      ...(type === 'TN'
        ? {
            options: [0, 1, 2, 3].map((sIdx) => finalOptions[sIdx] ?? ''),
          }
        : {}),
      ...(finalSubStatements.length > 0
        ? { subQuestions: finalSubStatements.slice(0, 4) }
        : {}),
      answerKey: resolvedAnswerKey,
      answerSource,
      answerVerified,
      ...(answerDraft ? { answerDraft } : {}),
      points: type === 'DS' ? 1 : type === 'TLN' ? 0.5 : 0.25,
      xpConfig: getDefaultQuestionXpConfig(type),
    });
  });

  // Include any unreferenced media images
  relMap.forEach((target, rId) => {
    if (usedRIds.has(rId)) return;
    const dataUrl = mediaDataUrlMap.get(target);
    if (!dataUrl) return;
    extractedImages.push({
      rId,
      fileName: target.split('/').pop() || `${rId}.jpg`,
      dataUrl,
      mappedQuestionCode: '',
    });
  });

  const codeCounts = new Map<string, number>();
  let underlineDetectedCount = 0;
  let explicitAnswerCount = 0;
  let missingAnswerCount = 0;

  questions.forEach((q) => {
    if (q.isNoteBlock) return;
    const key = q.id.trim().toUpperCase();
    if (key) codeCounts.set(key, (codeCounts.get(key) || 0) + 1);
    if (q.answerSource === 'underline') underlineDetectedCount += 1;
    else if (q.answerSource === 'explicit') explicitAnswerCount += 1;
    else missingAnswerCount += 1;
  });

  const duplicateCodes: string[] = [];
  codeCounts.forEach((cnt, code) => {
    if (cnt > 1) duplicateCodes.push(code);
  });

  const underlineStats: DocxUnderlineStats = {
    totalGradable: questions.filter((q) => !q.isNoteBlock).length,
    underlineDetectedCount,
    explicitAnswerCount,
    missingAnswerCount,
    duplicateCodeCount: duplicateCodes.length,
    duplicateCodes,
  };

  if (questions.length === 0) {
    warnings.push(
      'Không tự tách được câu hỏi chuẩn "Câu 1:" hoặc mã "B14-TN-001" trong file DOCX. Hãy kiểm tra định dạng hoặc ghim ô thủ công.'
    );
  } else if (underlineDetectedCount === 0 && explicitAnswerCount === 0) {
    warnings.push(
      'Không phát hiện đáp án gạch chân hoặc dòng "Đáp án:" trong file DOCX. Hãy dùng nút "Nạp file đáp án (.csv)" hoặc gói JSON chuẩn khớp theo cột Cau.'
    );
  }

  return {
    fileName: file.name,
    detectedGrade: detectedMeta.grade,
    detectedSemester: detectedMeta.semester,
    knowledgeSummary: summaryLines.join('\n\n').trim(),
    questions,
    questionImagesMap,
    extractedImages,
    answerKey,
    pins: [], // Default to empty pins (Preview mode without auto-generated overlapping pins)
    totalPages: Math.max(1, Math.ceil(questions.length / 4)),
    underlineStats,
    warnings,
  };
}
