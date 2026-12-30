import {
  AlertTriangle,
  BookOpen,
  CalendarClock,
  Camera,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CircleDot,
  Copy,
  Download,
  Eye,
  FileJson,
  FileSpreadsheet,
  FileText,
  FileUp,
  Image as ImageIcon,
  Layers,
  Loader2,
  Lock,
  Menu,
  MousePointer2,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { ChangeEvent } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useAppTheme } from '../contexts/AppThemeContext';
import { saveWorkbookPdfPart } from '../services/workbookService';
import type {
  Classroom,
  WorkbookAssignmentMode,
  WorkbookInteractivePin,
  WorkbookInteractivePinType,
  WorkbookPdfPart,
  WorkbookPdfPartAttemptMode,
  WorkbookQuestion,
} from '../types';
import { parseDocxWorkbookFile, type DocxExtractedImage } from '../utils/docxWorkbookParser';
import {
  applyAnswerCsvToPins,
  applyAnswerCsvToQuestions,
  buildAnswerCsvFromQuestions,
  buildInteractiveAnswerKeyMap,
  buildInteractiveWorkbookPackageJson,
  clearWorkbookPartLocalCache,
  formatPinAnswerKey,
  parseInteractiveAnswerCsv,
  parseInteractiveWorkbookPackageJson,
  parseTfAnswerKey,
  SAMPLE_INTERACTIVE_ANSWERS_CSV,
} from '../utils/interactiveWorkbookPackage';
import { fileToDataUrl, loadPdfFromSource, type LoadedPdfHandle } from '../utils/pdfPageRenderer';
import {
  buildOverriddenXpConfig,
  pinTypeToQuestionType,
  resolveQuestionXpConfig,
} from '../utils/questionXp';
import {
  buildTargetClassFields,
  resolveTargetClassIds,
} from '../utils/workbookTargets';
import { MultiClassTargetSelector } from './MultiClassTargetSelector';
import { downloadTextFile } from '../utils/workbookImages';
import {
  buildWorkbookExplanationsMap,
  toWorkbookExplanationInput,
} from '../utils/workbookExplanation';
import { buildWorkbookPdfPartDeepLink } from '../utils/workbookParser';
import { InteractivePdfPageCanvas } from './InteractivePdfPageCanvas';
import { StudentWorkbookPdfPartRunner } from './StudentWorkbookPdfPartRunner';
import {
  SaveToTetThemeButton,
  TetWorkbookLanternsOverlay,
  TetWorkbookPageHeader,
  TetWorkbookSpine,
} from './TetWorkbookChrome';
import { ZoomableMediaModal } from './ZoomableMediaModal';

interface TeacherInteractiveWorkbookStudioProps {
  teacherId: string;
  classes: Classroom[];
  pdfParts: WorkbookPdfPart[];
  initialPart?: WorkbookPdfPart | null;
  onPartSaved?: (partId: string) => void;
}

function ensureQuestionsOriginIds(questions: WorkbookQuestion[]): WorkbookQuestion[] {
  const used = new Set<string>();
  return questions.map((q, idx) => {
    const candidate = (q.originId || '').trim();
    if (candidate && !used.has(candidate)) {
      used.add(candidate);
      return q;
    }
    const base = `orig_${(q.id || 'Q').trim() || 'Q'}_${idx + 1}`;
    let unique = base;
    let suffix = 1;
    while (used.has(unique)) {
      suffix += 1;
      unique = `${base}_${suffix}`;
    }
    used.add(unique);
    return { ...q, originId: unique };
  });
}

function buildDocxImagesFromPart(
  questions: WorkbookQuestion[],
  qMap: Record<string, string>
): DocxExtractedImage[] {
  const list: DocxExtractedImage[] = [];
  const seenUrlByOrigin = new Set<string>();
  const addedUrls = new Set<string>();

  const findQuestionForCode = (code: string, dataUrl?: string): WorkbookQuestion | undefined => {
    const norm = code.trim().toUpperCase();
    if (dataUrl) {
      const exactByImg = questions.find(
        (q) =>
          q.id.trim().toUpperCase() === norm &&
          (q.imageUrl === dataUrl || q.images?.includes(dataUrl))
      );
      if (exactByImg) return exactByImg;
    }
    return questions.find((q) => q.id.trim().toUpperCase() === norm);
  };

  Object.entries(qMap).forEach(([code, dataUrl], idx) => {
    if (!dataUrl) return;
    const matchedQ = findQuestionForCode(code, dataUrl);
    const originKey = `${matchedQ?.originId || code}::${dataUrl}`;
    if (seenUrlByOrigin.has(originKey)) return;
    seenUrlByOrigin.add(originKey);
    addedUrls.add(dataUrl);
    list.push({
      rId: `saved_${idx}`,
      fileName: `${code}.jpg`,
      dataUrl,
      mappedQuestionCode: matchedQ?.id || code,
      ...(matchedQ?.originId ? { mappedQuestionOriginId: matchedQ.originId } : {}),
    });
  });

  questions.forEach((q, qIdx) => {
    const urls = Array.from(
      new Set(
        [q.imageUrl, q.image, ...(q.images || [])].filter((u): u is string =>
          Boolean(u && u.trim())
        )
      )
    );
    urls.forEach((url, uIdx) => {
      if (addedUrls.has(url)) return;
      addedUrls.add(url);
      list.push({
        rId: `qimg_${qIdx}_${uIdx}`,
        fileName: `${q.id || `Q${qIdx + 1}`}.jpg`,
        dataUrl: url,
        mappedQuestionCode: q.id,
        ...(q.originId ? { mappedQuestionOriginId: q.originId } : {}),
      });
    });
  });

  return list;
}

function syncQuestionsAndImageMap(
  rawQuestions: WorkbookQuestion[],
  rawImages: DocxExtractedImage[]
): {
  questions: WorkbookQuestion[];
  images: DocxExtractedImage[];
  imageMap: Record<string, string>;
} {
  const questions = ensureQuestionsOriginIds(rawQuestions);
  const byOriginId = new Map<string, WorkbookQuestion>();
  const byNormCode = new Map<string, WorkbookQuestion>();
  questions.forEach((q) => {
    if (q.originId) byOriginId.set(q.originId, q);
    const norm = (q.id || '').trim().toUpperCase();
    if (norm && !byNormCode.has(norm)) byNormCode.set(norm, q);
  });

  const managedUrls = new Set(rawImages.map((img) => img.dataUrl).filter(Boolean));
  const urlsByOrigin = new Map<string, string[]>();
  const imageMap: Record<string, string> = {};

  const images: DocxExtractedImage[] = rawImages.map((img) => {
    let targetQ: WorkbookQuestion | undefined;
    if (img.mappedQuestionOriginId) {
      targetQ = byOriginId.get(img.mappedQuestionOriginId);
    }
    if (!targetQ && !img.mappedQuestionOriginId && img.mappedQuestionCode.trim()) {
      targetQ = byNormCode.get(img.mappedQuestionCode.trim().toUpperCase());
    }

    if (targetQ && targetQ.originId) {
      const nextCode = targetQ.id;
      const bucket = urlsByOrigin.get(targetQ.originId) || [];
      if (!bucket.includes(img.dataUrl)) {
        bucket.push(img.dataUrl);
        urlsByOrigin.set(targetQ.originId, bucket);
      }
      if (nextCode.trim() && !imageMap[nextCode.trim()]) {
        imageMap[nextCode.trim()] = img.dataUrl;
      }
      return {
        ...img,
        mappedQuestionCode: nextCode,
        mappedQuestionOriginId: targetQ.originId,
      };
    }

    const manualCode = img.mappedQuestionCode.trim();
    if (!img.mappedQuestionOriginId && manualCode && !imageMap[manualCode]) {
      imageMap[manualCode] = img.dataUrl;
    }
    return img;
  });

  const syncedQuestions = questions.map((q) => {
    const mappedUrls = (q.originId && urlsByOrigin.get(q.originId)) || [];
    const externalUrls = [q.imageUrl, q.image, ...(q.images || [])].filter(
      (u): u is string => Boolean(u && u.trim() && !managedUrls.has(u))
    );
    const mergedUrls = Array.from(new Set([...mappedUrls, ...externalUrls]));
    if (mergedUrls.length > 0) {
      return {
        ...q,
        imageUrl: mergedUrls[0],
        images: mergedUrls,
      };
    }
    if (q.imageUrl || q.image || (q.images && q.images.length > 0)) {
      const nextQ = { ...q };
      delete nextQ.imageUrl;
      delete nextQ.image;
      delete nextQ.images;
      return nextQ;
    }
    return q;
  });

  return { questions: syncedQuestions, images, imageMap };
}

export function TeacherInteractiveWorkbookStudio({
  teacherId,
  classes,
  pdfParts,
  initialPart,
  onPartSaved,
}: TeacherInteractiveWorkbookStudioProps) {
  const { effectiveTheme } = useAppTheme();
  const isTetTheme = effectiveTheme === 'tet';

  const [partId, setPartId] = useState<string>(
    () => initialPart?.partId || `part_${Date.now().toString(36)}`
  );
  const [assignId, setAssignId] = useState<string>(
    () => initialPart?.assignId || `assign_${Date.now().toString(36)}`
  );
  const [draftRevision, setDraftRevision] = useState<number>(
    () => Number(initialPart?.revision || initialPart?.publishedSnapshot?.revision || 0)
  );
  const [publishedSnapshot, setPublishedSnapshot] = useState<WorkbookPdfPart['publishedSnapshot']>(
    () =>
      initialPart?.publishedSnapshot ||
      (initialPart?.revision
        ? {
            revision: initialPart.revision,
            publishedAtIso: new Date().toISOString(),
            assignId: initialPart.assignId,
            title: initialPart.title,
          }
        : undefined)
  );
  const [title, setTitle] = useState<string>(
    () => initialPart?.title || 'Vở Bài Tập Tương Tác Vật Lí · Phần 1'
  );
  const [grade, setGrade] = useState<string>(initialPart?.grade || '12');
  const [semester, setSemester] = useState<string>(initialPart?.semester || 'HK2');
  const [chapter, setChapter] = useState<string>(
    initialPart?.chapter || 'Chuyên đề Vật lí'
  );
  const [selectedClassIds, setSelectedClassIds] = useState<string[]>(() =>
    resolveTargetClassIds(initialPart, classes)
  );
  const [dueAtLocal, setDueAtLocal] = useState<string>(() => {
    const raw = initialPart?.dueAt || initialPart?.deadlineAtIso;
    return raw ? new Date(raw).toISOString().slice(0, 16) : '';
  });
  const [mode, setMode] = useState<WorkbookAssignmentMode>(initialPart?.mode || 'practice');
  const [attemptMode, setAttemptMode] = useState<WorkbookPdfPartAttemptMode>(
    initialPart?.attemptMode || 'unlimited'
  );
  const [sourceFileType, setSourceFileType] = useState<'pdf' | 'docx'>(
    initialPart?.sourceFileType === 'docx' ? 'docx' : 'pdf'
  );
  const [pdfUrlInput, setPdfUrlInput] = useState<string>(initialPart?.pdfUrl || '');
  const [pdfFileName, setPdfFileName] = useState<string>(
    initialPart?.pdfMeta?.fileName || ''
  );
  const [localPdfDataUrl, setLocalPdfDataUrl] = useState<string>(
    initialPart?.pdfMeta?.pdfDataUrl || ''
  );
  const [totalPages, setTotalPages] = useState<number>(initialPart?.totalPages || 2);
  const [pageAspectRatio, setPageAspectRatio] = useState<number | undefined>(
    initialPart?.pdfMeta?.pageAspectRatio
  );
  const [pins, setPins] = useState<WorkbookInteractivePin[]>(initialPart?.pins || []);
  const [initialSynced] = useState(() => {
    const baseQs = ensureQuestionsOriginIds(initialPart?.extractedQuestions || []);
    const baseImgs = buildDocxImagesFromPart(baseQs, initialPart?.questionImagesMap || {});
    return syncQuestionsAndImageMap(baseQs, baseImgs);
  });
  const [extractedQuestions, setExtractedQuestions] = useState<WorkbookQuestion[]>(
    () => initialSynced.questions
  );
  const [knowledgeSummary, setKnowledgeSummary] = useState<string>(
    initialPart?.knowledgeSummary || ''
  );
  const [questionImagesMap, setQuestionImagesMap] = useState<Record<string, string>>(
    () => initialSynced.imageMap
  );
  const [docxImages, setDocxImages] = useState<DocxExtractedImage[]>(() => initialSynced.images);
  const [showDocxImageMapper, setShowDocxImageMapper] = useState(
    () => initialSynced.images.length > 0
  );

  const [pdfHandle, setPdfHandle] = useState<LoadedPdfHandle | null>(null);
  const [loadingPdf, setLoadingPdf] = useState(false);
  const [parsingDocx, setParsingDocx] = useState(false);
  const [pairStartPage, setPairStartPage] = useState<number>(1);
  const [flipDirection, setFlipDirection] = useState<'next' | 'prev' | null>(null);
  const [activeTool, setActiveTool] = useState<'select' | WorkbookInteractivePinType>('circle_abcd');
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showStudentPreview, setShowStudentPreview] = useState(false);
  const [savingCloud, setSavingCloud] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [savedShareLink, setSavedShareLink] = useState<string | null>(
    initialPart?.partId
      ? buildWorkbookPdfPartDeepLink({
          partId: initialPart.partId,
          assignId: initialPart.assignId,
        })
      : null
  );
  const [zoomMedia, setZoomMedia] = useState<{ src: string; title: string } | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const pdfFileInputRef = useRef<HTMLInputElement | null>(null);
  const docxFileInputRef = useRef<HTMLInputElement | null>(null);
  const csvFileInputRef = useRef<HTMLInputElement | null>(null);
  const jsonFileInputRef = useRef<HTMLInputElement | null>(null);

  // Sync when initialPart prop changes
  useEffect(() => {
    if (!initialPart) return;
    setPartId(initialPart.partId);
    setAssignId(initialPart.assignId || `assign_${Date.now().toString(36)}`);
    setTitle(initialPart.title);
    setGrade(initialPart.grade || '12');
    setSemester(initialPart.semester || 'HK2');
    setChapter(initialPart.chapter || 'Chuyên đề Vật lí');
    setSelectedClassIds(resolveTargetClassIds(initialPart, classes));
    const rawDue = initialPart.dueAt || initialPart.deadlineAtIso;
    setDueAtLocal(rawDue ? new Date(rawDue).toISOString().slice(0, 16) : '');
    setMode(initialPart.mode || 'practice');
    setAttemptMode(initialPart.attemptMode || 'unlimited');
    setSourceFileType(initialPart.sourceFileType === 'docx' ? 'docx' : 'pdf');
    setPdfUrlInput(initialPart.pdfUrl || '');
    setPdfFileName(initialPart.pdfMeta?.fileName || '');
    setLocalPdfDataUrl(initialPart.pdfMeta?.pdfDataUrl || '');
    setTotalPages(initialPart.totalPages || 2);
    setPageAspectRatio(initialPart.pdfMeta?.pageAspectRatio);
    setPins(initialPart.pins || []);
    const baseQs = ensureQuestionsOriginIds(initialPart.extractedQuestions || []);
    const baseImgs = buildDocxImagesFromPart(baseQs, initialPart.questionImagesMap || {});
    const synced = syncQuestionsAndImageMap(baseQs, baseImgs);
    setExtractedQuestions(synced.questions);
    setKnowledgeSummary(initialPart.knowledgeSummary || '');
    setQuestionImagesMap(synced.imageMap);
    setDocxImages(synced.images);
    setShowDocxImageMapper(synced.images.length > 0);
    setPairStartPage(1);
    setSelectedPinId(null);
    setSavedShareLink(
      buildWorkbookPdfPartDeepLink({
        partId: initialPart.partId,
        assignId: initialPart.assignId,
      })
    );
  }, [initialPart]);

  // Load PDF handle whenever source changes
  useEffect(() => {
    let active = true;
    let handleToCleanup: LoadedPdfHandle | null = null;
    async function openPdf() {
      const cleanUrl = pdfUrlInput.trim();
      if (!localPdfDataUrl && (!cleanUrl || cleanUrl.startsWith('docx://'))) {
        setPdfHandle(null);
        return;
      }
      setLoadingPdf(true);
      try {
        const handle = await loadPdfFromSource(
          localPdfDataUrl ? { dataUrl: localPdfDataUrl } : { url: cleanUrl }
        );
        if (!active) {
          await handle.destroy();
          return;
        }
        handleToCleanup = handle;
        setPdfHandle(handle);
        setTotalPages(handle.numPages);
        setPairStartPage((prev) => Math.max(1, Math.min(handle.numPages, prev)));
        const first = await handle.renderPageImage(1, 0.7).catch(() => null);
        if (active && first) {
          setPageAspectRatio(first.aspectRatio);
        }
      } catch (err) {
        if (!active) return;
        setPdfHandle(null);
        setNotice({
          type: 'error',
          text:
            err instanceof Error
              ? err.message
              : 'Không đọc được file PDF từ URL này (có thể file Google Drive chưa bật chia sẻ công khai).',
        });
      } finally {
        if (active) setLoadingPdf(false);
      }
    }
    void openPdf();
    return () => {
      active = false;
      if (handleToCleanup) {
        void handleToCleanup.destroy();
      }
    };
  }, [localPdfDataUrl, pdfUrlInput]);

  const answerKeyMap = useMemo(() => buildInteractiveAnswerKeyMap(pins), [pins]);
  const duplicateQuestionCodes = useMemo(() => {
    const counts = new Map<string, number>();
    extractedQuestions.forEach((q) => {
      if (q.isNoteBlock) return;
      const key = (q.id || '').trim().toUpperCase();
      if (!key) return;
      counts.set(key, (counts.get(key) || 0) + 1);
    });
    const dupes = new Set<string>();
    counts.forEach((count, key) => {
      if (count > 1) dupes.add(key);
    });
    return dupes;
  }, [extractedQuestions]);
  const answerAuditStats = useMemo(() => {
    let totalGradable = 0;
    let underlineDraftCount = 0;
    let verifiedCount = 0;
    let missingCount = 0;
    extractedQuestions.forEach((q) => {
      if (q.isNoteBlock) return;
      totalGradable += 1;
      const hasAns =
        q.type === 'DS'
          ? Array.isArray(q.answerKey) && q.answerKey.length > 0
          : q.type === 'TN'
            ? typeof q.answerKey === 'string' && /^[A-D]$/i.test(q.answerKey.trim())
            : Boolean(
                (typeof q.answerKey === 'string' && q.answerKey.trim()) ||
                  (q.answerDraft && q.answerDraft.trim())
              );
      if (!hasAns || q.answerSource === 'none') {
        missingCount += 1;
      } else if (q.answerVerified) {
        verifiedCount += 1;
      } else {
        underlineDraftCount += 1;
      }
    });
    return {
      totalGradable,
      underlineDraftCount,
      verifiedCount,
      missingCount,
      duplicateCount: duplicateQuestionCodes.size,
    };
  }, [extractedQuestions, duplicateQuestionCodes]);
  const selectedPin = useMemo(
    () => pins.find((p) => p.pinId === selectedPinId) || null,
    [pins, selectedPinId]
  );

  const handleLoadPdfFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setLoadingPdf(true);
    setNotice(null);
    setMobileMenuOpen(false);
    try {
      const dataUrl = await fileToDataUrl(file);
      setSourceFileType('pdf');
      setPdfFileName(file.name);
      setLocalPdfDataUrl(dataUrl);
      setPairStartPage(1);
      setNotice({
        type: 'success',
        text: `Đã nạp PDF đề "${file.name}". Nếu PDF dạng ảnh scan không có text layer, hãy nạp file đáp án (.csv) hoặc gói (.json) khớp theo mã câu (Cau) để đối chiếu chính xác.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể đọc file PDF.',
      });
    } finally {
      setLoadingPdf(false);
    }
  };

  const handleLoadDocxFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setParsingDocx(true);
    setNotice(null);
    setMobileMenuOpen(false);
    try {
      const parsed = await parseDocxWorkbookFile(file, {
        grade: grade.trim() || '12',
        semester: semester.trim() || 'HK2',
        chapter: chapter.trim() || 'Tài liệu DOCX',
      });
      setSourceFileType('docx');
      setPdfFileName(parsed.fileName);
      setLocalPdfDataUrl('');
      setPdfUrlInput('docx://extracted');
      setTotalPages(parsed.totalPages);
      setPairStartPage(1);
      const synced = syncQuestionsAndImageMap(parsed.questions, parsed.extractedImages);
      setExtractedQuestions(synced.questions);
      setKnowledgeSummary(parsed.knowledgeSummary || '');
      setQuestionImagesMap(synced.imageMap);
      setDocxImages(synced.images);
      setShowDocxImageMapper(synced.images.length > 0);
      if (parsed.detectedGrade) setGrade(parsed.detectedGrade);
      if (parsed.detectedSemester) setSemester(parsed.detectedSemester);
      setPins([]); // Default to preview mode (empty pins)
      if (!title.trim() || title.includes('Phần 1') || title.includes('Phần mới')) {
        setTitle(file.name.replace(/\.docx$/i, ''));
      }
      const st = parsed.underlineStats;
      setNotice({
        type: parsed.questions.length > 0 ? 'success' : 'error',
        text:
          parsed.questions.length > 0
            ? st.underlineDetectedCount > 0 || st.explicitAnswerCount > 0
              ? `Đã nạp DOCX "${parsed.fileName}": ${st.totalGradable} câu · ${st.underlineDetectedCount} gạch chân (nháp) · ${st.missingAnswerCount} thiếu ĐA${
                  st.duplicateCodeCount > 0 ? ` · ${st.duplicateCodeCount} trùng mã` : ''
                }. Vui lòng kiểm tra bảng đối chiếu trước khi xác nhận.`
              : `Đã nạp DOCX "${parsed.fileName}" (${st.totalGradable} câu) nhưng chưa phát hiện đáp án gạch chân. Hãy dùng "Nạp CSV đối chiếu" hoặc chọn trực tiếp trên thẻ Preview.`
            : parsed.warnings[0] || 'Không tách được câu hỏi từ DOCX.',
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể đọc file DOCX.',
      });
    } finally {
      setParsingDocx(false);
    }
  };

  const handleAutoArrangeNonOverlappingPins = () => {
    const gradableQuestions = extractedQuestions.filter((q) => !q.isNoteBlock);
    if (gradableQuestions.length === 0) {
      setNotice({ type: 'error', text: 'Chưa có câu hỏi trích xuất từ DOCX để căn ô.' });
      return;
    }
    const newPins: WorkbookInteractivePin[] = [];
    gradableQuestions.forEach((q, idx) => {
      const page = q.page || Math.floor(idx / 4) + 1;
      const slotInPage = idx % 4;
      const yPct = 14 + slotInPage * 22; // Non-overlapping vertical positions (14%, 36%, 58%, 80%)
      const pinType = q.type === 'DS' ? 'box_tf' : q.type === 'TLN' ? 'work_photo' : 'circle_abcd';
      newPins.push({
        pinId: `pin_auto_${idx + 1}_${q.id}`,
        questionCode: q.id,
        page,
        type: pinType,
        xPct: 8,
        yPct,
        wPct: pinType === 'work_photo' ? 84 : 76,
        hPct: pinType === 'box_tf' ? 19 : pinType === 'work_photo' ? 16 : 12,
        points: q.points || (pinType === 'box_tf' ? 1 : pinType === 'work_photo' ? 0.5 : 0.25),
        xpConfig: resolveQuestionXpConfig(q.type, q.xpConfig),
        answerKey: q.answerKey,
        ...(q.answerSource ? { answerSource: q.answerSource } : {}),
        ...(typeof q.answerVerified === 'boolean' ? { answerVerified: q.answerVerified } : {}),
        ...(q.answerDraft ? { answerDraft: q.answerDraft } : {}),
      });
    });
    setPins(newPins);
    setNotice({
      type: 'success',
      text: `Đã tự căn ${newPins.length} ô ghim không chồng lấn trên các trang sổ!`,
    });
  };

  const handleClearAllPins = () => {
    setPins([]);
    setNotice({
      type: 'success',
      text: 'Đã xóa toàn bộ ô ghim (trở về chế độ Preview sạch).',
    });
  };

  const handleRemapDocxImage = (
    rId: string,
    nextValue: string,
    mode: 'originId' | 'code' = 'code'
  ) => {
    const cleaned = nextValue.trim();
    const updatedImages = docxImages.map((img) => {
      if (img.rId !== rId) return img;
      if (!cleaned) {
        return {
          ...img,
          mappedQuestionCode: '',
          mappedQuestionOriginId: undefined,
        };
      }
      if (mode === 'originId') {
        const targetQ = extractedQuestions.find((q) => q.originId === cleaned);
        return {
          ...img,
          mappedQuestionOriginId: cleaned,
          mappedQuestionCode: targetQ?.id || img.mappedQuestionCode,
        };
      }
      const matchedByCode = extractedQuestions.find(
        (q) => q.id.trim().toUpperCase() === cleaned.toUpperCase()
      );
      return {
        ...img,
        mappedQuestionCode: cleaned,
        mappedQuestionOriginId: matchedByCode?.originId,
      };
    });
    const synced = syncQuestionsAndImageMap(extractedQuestions, updatedImages);
    setDocxImages(synced.images);
    setQuestionImagesMap(synced.imageMap);
    setExtractedQuestions(synced.questions);
  };

  const handleDownloadSampleCsv = () => {
    downloadTextFile('mau-dap-an-vo-tuong-tac.csv', SAMPLE_INTERACTIVE_ANSWERS_CSV, 'text/csv;charset=utf-8');
    setMobileMenuOpen(false);
    setNotice({
      type: 'success',
      text: 'Đã tải file mẫu đáp án (Cau,Loai,DapAn,Trang).',
    });
  };

  const handleImportAnswerCsv = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setMobileMenuOpen(false);
    try {
      const text = await file.text();
      const { rows, warnings } = parseInteractiveAnswerCsv(text);
      if (rows.length === 0) {
        setNotice({
          type: 'error',
          text: warnings[0] || 'Không tìm thấy dòng đáp án hợp lệ (Cau,Loai,DapAn,Trang).',
        });
        return;
      }
      const applied = applyAnswerCsvToPins(pins, rows, totalPages);
      setPins(applied.pins);
      let matchedQuestionCount = 0;
      if (extractedQuestions.length > 0) {
        const appliedQ = applyAnswerCsvToQuestions(extractedQuestions, rows);
        setExtractedQuestions(appliedQ.questions);
        matchedQuestionCount = appliedQ.matchedCount;
      }
      setNotice({
        type: 'success',
        text: `Đã nạp ${rows.length} đáp án từ CSV (${
          extractedQuestions.length > 0
            ? `khớp ${matchedQuestionCount} thẻ Preview, `
            : ''
        }cập nhật ${applied.updatedCount} ô, tạo mới ${applied.createdCount} ô).${
          warnings.length > 0 ? ` Lưu ý: ${warnings[0]}` : ''
        }`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể đọc file CSV đáp án.',
      });
    }
  };

  const handleConfirmAllAnswers = () => {
    let confirmedCount = 0;
    const nextQuestions = extractedQuestions.map((q) => {
      if (q.isNoteBlock) return q;
      const hasAns =
        q.type === 'DS'
          ? Array.isArray(q.answerKey) && q.answerKey.length > 0
          : q.type === 'TN'
            ? typeof q.answerKey === 'string' && /^[A-D]$/i.test(q.answerKey.trim())
            : Boolean(
                (typeof q.answerKey === 'string' && q.answerKey.trim()) ||
                  (q.answerDraft && q.answerDraft.trim())
              );
      if (!hasAns) return q;
      confirmedCount += 1;
      return {
        ...q,
        ...(q.type === 'TLN' && !q.answerKey && q.answerDraft ? { answerKey: q.answerDraft } : {}),
        answerVerified: true,
      };
    });
    setExtractedQuestions(nextQuestions);
    setPins((prev) =>
      prev.map((p) => {
        const matched = nextQuestions.find((q) => q.id === p.questionCode);
        if (!matched || !matched.answerVerified) return p;
        return {
          ...p,
          answerKey: matched.answerKey,
          answerVerified: true,
        };
      })
    );
    const extras: string[] = [];
    if (answerAuditStats.missingCount > 0) extras.push(`${answerAuditStats.missingCount} câu thiếu ĐA`);
    if (answerAuditStats.duplicateCount > 0) extras.push(`${answerAuditStats.duplicateCount} mã bị trùng`);
    setNotice({
      type: extras.length > 0 ? 'error' : 'success',
      text: `Đã xác nhận ${confirmedCount} đáp án.${
        extras.length > 0 ? ` Lưu ý còn: ${extras.join(', ')}.` : ' Sẵn sàng xuất gói JSON hoặc giao bài!'
      }`,
    });
  };

  const handleExportExtractedCsv = () => {
    const csv =
      extractedQuestions.length > 0
        ? buildAnswerCsvFromQuestions(extractedQuestions)
        : [
            'Cau,Loai,DapAn,Trang',
            ...pins.map((p) =>
              [
                p.questionCode,
                p.type === 'box_tf' ? 'DS' : p.type === 'work_photo' ? 'TLN' : 'TN',
                formatPinAnswerKey(p.type, p.answerKey),
                String(p.page),
              ].join(',')
            ),
          ].join('\n');
    const safeName = (partId || 'dap-an').replace(/[^a-zA-Z0-9_-]/g, '_');
    downloadTextFile(`dap-an-${safeName}.csv`, csv, 'text/csv;charset=utf-8');
    setNotice({
      type: 'success',
      text: `Đã xuất file CSV chuẩn (${
        extractedQuestions.filter((q) => !q.isNoteBlock).length || pins.length
      } câu).`,
    });
  };

  const handleExportPackageJson = () => {
    const explanations = buildWorkbookExplanationsMap(
      extractedQuestions
        .filter((q) => !q.isNoteBlock)
        .map((q) => toWorkbookExplanationInput(q))
    );
    pins.forEach((p) => {
      if (!explanations[p.questionCode]) {
        const pinType = pinTypeToQuestionType(p.type);
        const mapped = buildWorkbookExplanationsMap([
          {
            id: p.questionCode,
            type: pinType,
            stem: '',
            correctAnswer: p.answerKey ?? '',
            unit: p.unit,
          },
        ]);
        if (mapped[p.questionCode]) {
          explanations[p.questionCode] = mapped[p.questionCode];
        }
      }
    });
    const nextExportRev = Math.max(draftRevision, publishedSnapshot?.revision || 0) + 1;
    const pkg = buildInteractiveWorkbookPackageJson({
      partId,
      revision: nextExportRev,
      title: title.trim() || 'Vở Bài Tập Tương Tác Vật Lí',
      grade,
      semester,
      chapter,
      explanations,
      pdfMeta: {
        ...(pdfFileName ? { fileName: pdfFileName } : {}),
        ...(pdfUrlInput.trim() ? { pdfUrl: pdfUrlInput.trim() } : {}),
        ...(localPdfDataUrl && localPdfDataUrl.length <= 12 * 1024 * 1024
          ? { pdfDataUrl: localPdfDataUrl }
          : {}),
        totalPages,
        ...(pageAspectRatio ? { pageAspectRatio } : {}),
      },
      pins,
      mode,
      attemptMode,
    });
    const clearedCount = clearWorkbookPartLocalCache(partId);
    setDraftRevision(nextExportRev);
    const safeName = (partId || 'vo-tuong-tac').replace(/[^a-zA-Z0-9_-]/g, '_');
    downloadTextFile(`${safeName}-r${nextExportRev}.json`, JSON.stringify(pkg, null, 2), 'application/json;charset=utf-8');
    setMobileMenuOpen(false);
    setNotice({
      type: 'success',
      text: `Đã xuất gói JSON bản r${nextExportRev} (${pins.length} ô ghim, ${Object.keys(pkg.answerKey).length} đáp án, ${Object.keys(explanations).length} giải thích${clearedCount > 0 ? `, đã xóa ${clearedCount} cache cũ` : ''}). Bản nháp vẫn mở để tiếp tục sửa!`,
    });
  };

  const handleImportPackageJson = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setMobileMenuOpen(false);
    try {
      const text = await file.text();
      const pkg = parseInteractiveWorkbookPackageJson(text);
      clearWorkbookPartLocalCache(pkg.partId);
      setPartId(pkg.partId);
      const importedRev = Number(pkg.revision || 0);
      setDraftRevision(importedRev);
      setPublishedSnapshot(
        importedRev > 0
          ? {
              revision: importedRev,
              publishedAtIso: pkg.updatedAtIso || new Date().toISOString(),
              title: pkg.title,
              questionCount: pkg.extractedQuestions?.length || 0,
              pinCount: pkg.pins.length,
            }
          : undefined
      );
      setTitle(pkg.title);
      if (pkg.grade) setGrade(pkg.grade);
      if (pkg.semester) setSemester(pkg.semester);
      if (pkg.chapter) setChapter(pkg.chapter);
      setMode(pkg.mode);
      setAttemptMode(pkg.attemptMode);
      setTotalPages(pkg.pdfMeta.totalPages);
      setPageAspectRatio(pkg.pdfMeta.pageAspectRatio);
      setPdfFileName(pkg.pdfMeta.fileName || '');
      setPdfUrlInput(pkg.pdfMeta.pdfUrl || '');
      setLocalPdfDataUrl(pkg.pdfMeta.pdfDataUrl || '');
      setPins(pkg.pins);
      if (Array.isArray(pkg.extractedQuestions) && pkg.extractedQuestions.length > 0) {
        const paddedQs = ensureQuestionsOriginIds(pkg.extractedQuestions).map((q) =>
          !q.isNoteBlock && q.type === 'TN'
            ? { ...q, options: [0, 1, 2, 3].map((i) => q.options?.[i] ?? '') }
            : q
        );
        const imgs = buildDocxImagesFromPart(paddedQs, pkg.questionImagesMap || {});
        const synced = syncQuestionsAndImageMap(paddedQs, imgs);
        setExtractedQuestions(synced.questions);
        setDocxImages(synced.images);
        setQuestionImagesMap(synced.imageMap);
        setShowDocxImageMapper(synced.images.length > 0);
      }
      setPairStartPage(1);
      setSelectedPinId(null);
      setNotice({
        type: 'success',
        text: `Đã nhập gói "${pkg.title}"${importedRev > 0 ? ` (bản r${importedRev})` : ''} (${pkg.pins.length} ô ghim · ${pkg.pdfMeta.totalPages} trang). Bản nháp mở để chỉnh sửa trực tiếp!`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'File JSON gói bài tập không hợp lệ.',
      });
    }
  };

  const handleSaveToCloudPart = async () => {
    const cleanPdfUrl = pdfUrlInput.trim() || (sourceFileType === 'docx' ? 'docx://extracted' : '');
    if (!cleanPdfUrl) {
      setNotice({
        type: 'error',
        text: 'Vui lòng nạp DOCX, dán URL file PDF (Google Drive/HTTPS) hoặc dùng nút "Xuất gói (.json)".',
      });
      return;
    }
    setSavingCloud(true);
    setNotice(null);
    try {
      const targetFields = buildTargetClassFields(selectedClassIds, classes);
      const nextAssignId = `assign_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
      const nextRevision = Math.max(draftRevision, publishedSnapshot?.revision || 0) + 1;
      const dueIso = dueAtLocal ? new Date(dueAtLocal).toISOString() : undefined;
      const trimmedQuestionImagesMap = Object.keys(questionImagesMap).length > 0 ? questionImagesMap : undefined;
      const trimmedExtractedQuestions =
        extractedQuestions.length > 0
          ? extractedQuestions.slice(0, 120).map((q) =>
              !q.isNoteBlock && q.type === 'TN'
                ? { ...q, options: [0, 1, 2, 3].map((i) => q.options?.[i] ?? '') }
                : q
            )
          : undefined;

      const savedId = await saveWorkbookPdfPart({
        partId,
        assignId: nextAssignId,
        revision: nextRevision,
        teacherId,
        grade: grade.trim() || '12',
        semester: semester.trim() || 'HK2',
        chapter: chapter.trim() || 'Chuyên đề Vật lí',
        title: title.trim() || 'Vở Bài Tập Tương Tác Vật Lí',
        sourceFileType,
        pdfUrl: cleanPdfUrl,
        totalPages,
        mode,
        attemptMode,
        pins,
        answerKey: answerKeyMap,
        ...(trimmedQuestionImagesMap ? { questionImagesMap: trimmedQuestionImagesMap } : {}),
        ...(trimmedExtractedQuestions ? { extractedQuestions: trimmedExtractedQuestions } : {}),
        ...(knowledgeSummary.trim() ? { knowledgeSummary: knowledgeSummary.trim() } : {}),
        pdfMeta: {
          ...(pdfFileName ? { fileName: pdfFileName } : {}),
          pdfUrl: cleanPdfUrl,
          totalPages,
          ...(pageAspectRatio ? { pageAspectRatio } : {}),
        },
        ...targetFields,
        ...(dueIso ? { dueAt: dueIso, deadlineAtIso: dueIso } : {}),
        isPublished: true,
      });
      const clearedOld = clearWorkbookPartLocalCache(partId);
      const clearedSaved = savedId !== partId ? clearWorkbookPartLocalCache(savedId) : 0;
      const link = buildWorkbookPdfPartDeepLink({ partId: savedId, assignId: nextAssignId });
      setPartId(savedId);
      setAssignId(nextAssignId);
      setDraftRevision(nextRevision);
      setPublishedSnapshot({
        revision: nextRevision,
        publishedAtIso: new Date().toISOString(),
        assignId: nextAssignId,
        title: title.trim() || 'Vở Bài Tập Tương Tác Vật Lí',
        questionCount: trimmedExtractedQuestions?.length || 0,
        pinCount: pins.length,
      });
      setSavedShareLink(link);
      onPartSaved?.(savedId);
      const targetLabel =
        targetFields.targetClassNames && targetFields.targetClassNames.length > 0
          ? `lớp ${targetFields.targetClassNames.join(', ')}`
          : 'tất cả HS có link';
      const totalCleared = clearedOld + clearedSaved;
      setNotice({
        type: 'success',
        text: `Đã xuất bản r${nextRevision} (${pins.length} ô ghim · mã giao ${nextAssignId}) cho ${targetLabel}${totalCleared > 0 ? ` · đã xóa ${totalCleared} cache cũ` : ''}. Bản nháp vẫn chỉnh sửa tự do!`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể lưu Phần Vở Bài Tập tương tác.',
      });
    } finally {
      setSavingCloud(false);
    }
  };

  const liveSyncedPreview = useMemo(
    () => syncQuestionsAndImageMap(extractedQuestions, docxImages),
    [extractedQuestions, docxImages]
  );

  // Always preserve 4 TN option slots in live draftState so empty options remain editable/visible
  const previewQuestions = useMemo(
    () =>
      liveSyncedPreview.questions.map((q) =>
        !q.isNoteBlock && q.type === 'TN'
          ? { ...q, options: [0, 1, 2, 3].map((i) => q.options?.[i] ?? '') }
          : q
      ),
    [liveSyncedPreview.questions]
  );

  // Live draftState snapshot (never locked by publishedSnapshot)
  const draftStatePart = useMemo<WorkbookPdfPart>(() => {
    const targetFields = buildTargetClassFields(selectedClassIds, classes);
    const dueIso = dueAtLocal ? new Date(dueAtLocal).toISOString() : undefined;
    const liveImageMap = { ...questionImagesMap, ...liveSyncedPreview.imageMap };
    return {
      partId,
      assignId,
      revision: Math.max(1, draftRevision),
      ...(publishedSnapshot ? { publishedSnapshot } : {}),
      teacherId: 'preview_teacher',
      grade: grade.trim() || '12',
      semester: semester.trim() || 'HK2',
      chapter: chapter.trim() || 'Chuyên đề Vật lí',
      title: title.trim() || 'Vở Bài Tập Tương Tác Vật Lí',
      sourceFileType,
      pdfUrl: pdfUrlInput.trim() || 'docx://extracted',
      totalPages,
      mode,
      attemptMode,
      pins,
      answerKey: answerKeyMap,
      ...(Object.keys(liveImageMap).length > 0 ? { questionImagesMap: liveImageMap } : {}),
      ...(previewQuestions.length > 0 ? { extractedQuestions: previewQuestions } : {}),
      ...(knowledgeSummary.trim() ? { knowledgeSummary: knowledgeSummary.trim() } : {}),
      pdfMeta: {
        ...(pdfFileName ? { fileName: pdfFileName } : {}),
        ...(pdfUrlInput.trim() ? { pdfUrl: pdfUrlInput.trim() } : {}),
        ...(localPdfDataUrl ? { pdfDataUrl: localPdfDataUrl } : {}),
        totalPages,
        ...(pageAspectRatio ? { pageAspectRatio } : {}),
      },
      ...targetFields,
      ...(dueIso ? { dueAt: dueIso, deadlineAtIso: dueIso } : {}),
      isPublished: true,
    };
  }, [
    partId,
    assignId,
    draftRevision,
    publishedSnapshot,
    grade,
    semester,
    chapter,
    title,
    sourceFileType,
    pdfUrlInput,
    totalPages,
    mode,
    attemptMode,
    pins,
    answerKeyMap,
    questionImagesMap,
    liveSyncedPreview.imageMap,
    previewQuestions,
    knowledgeSummary,
    pdfFileName,
    localPdfDataUrl,
    pageAspectRatio,
    classes,
    selectedClassIds,
    dueAtLocal,
  ]);

  const leftPage = pairStartPage;
  const rightPage = pairStartPage + 1;
  const canGoPrev = pairStartPage > 1;
  const canGoNextDesktop = pairStartPage + 2 <= totalPages;
  const canGoNextMobile = pairStartPage + 1 <= totalPages;

  const updatePin = (targetPinId: string, patch: Partial<WorkbookInteractivePin>) => {
    setPins((prev) => prev.map((p) => (p.pinId === targetPinId ? { ...p, ...patch } : p)));
  };

  const deletePin = (targetPinId: string) => {
    setPins((prev) => prev.filter((p) => p.pinId !== targetPinId));
    if (selectedPinId === targetPinId) setSelectedPinId(null);
  };

  const reindexExtractedPages = (list: WorkbookQuestion[]) => {
    const nextPages = Math.max(1, Math.ceil(list.length / 4));
    setTotalPages((prev) => (sourceFileType === 'docx' ? nextPages : Math.max(prev, nextPages)));
    return list.map((q, idx) => ({
      ...q,
      page: sourceFileType === 'docx' ? Math.floor(idx / 4) + 1 : q.page || Math.floor(idx / 4) + 1,
    }));
  };

  const handleUpdateExtractedQuestion = (globalIndex: number, patch: Partial<WorkbookQuestion>) => {
    const target = extractedQuestions[globalIndex];
    if (!target) return;
    const oldId = target.id;
    const nextId = patch.id !== undefined ? patch.id : oldId;

    const updatedRaw = extractedQuestions.map((q, idx) =>
      idx === globalIndex ? { ...q, ...patch } : q
    );
    const synced = syncQuestionsAndImageMap(updatedRaw, docxImages);
    setExtractedQuestions(synced.questions);
    setDocxImages(synced.images);
    setQuestionImagesMap(synced.imageMap);

    if (nextId !== oldId && oldId && nextId.trim()) {
      setPins((prev) =>
        prev.map((p) =>
          p.questionCode === oldId
            ? {
                ...p,
                questionCode: nextId.trim(),
                ...(patch.answerKey !== undefined ? { answerKey: patch.answerKey } : {}),
              }
            : p
        )
      );
    } else if (patch.answerKey !== undefined) {
      setPins((prev) =>
        prev.map((p) =>
          p.questionCode === oldId ? { ...p, answerKey: patch.answerKey } : p
        )
      );
    }
  };

  const handleDeleteExtractedQuestion = (globalIndex: number) => {
    const target = extractedQuestions[globalIndex];
    if (!target) return;
    const filtered = reindexExtractedPages(
      extractedQuestions.filter((_, idx) => idx !== globalIndex)
    );
    const updatedImages = docxImages.map((img) =>
      target.originId && img.mappedQuestionOriginId === target.originId
        ? { ...img, mappedQuestionCode: '', mappedQuestionOriginId: undefined }
        : img
    );
    const synced = syncQuestionsAndImageMap(filtered, updatedImages);
    setExtractedQuestions(synced.questions);
    setDocxImages(synced.images);
    setQuestionImagesMap(synced.imageMap);
    const detachedCount = docxImages.filter(
      (img) => target.originId && img.mappedQuestionOriginId === target.originId
    ).length;
    if (detachedCount > 0) setShowDocxImageMapper(true);
    setNotice({
      type: 'success',
      text: `Đã xóa thẻ "${target.id}"${
        detachedCount > 0
          ? ` (${detachedCount} ảnh vẫn được giữ lại ở mục Map ảnh để bạn gán lại)`
          : ''
      }.`,
    });
  };

  const handleMergeExtractedQuestionWithPrev = (globalIndex: number) => {
    if (globalIndex <= 0) return;
    const prevQ = extractedQuestions[globalIndex - 1];
    const currQ = extractedQuestions[globalIndex];
    if (!prevQ || !currQ) return;

    const mergedPrompt = [prevQ.prompt, currQ.prompt].filter(Boolean).join('\n');
    const mergedOptions = [
      ...(prevQ.options || []),
      ...(currQ.options || []),
    ].slice(0, 4);
    const mergedSubQuestions = [
      ...(prevQ.subQuestions || []),
      ...(currQ.subQuestions || []),
    ].slice(0, 4);
    const mergedImages = [
      ...(prevQ.images || (prevQ.imageUrl ? [prevQ.imageUrl] : [])),
      ...(currQ.images || (currQ.imageUrl ? [currQ.imageUrl] : [])),
    ];

    const merged: WorkbookQuestion = {
      ...prevQ,
      prompt: mergedPrompt,
      ...(mergedOptions.length > 0 ? { options: mergedOptions } : {}),
      ...(mergedSubQuestions.length > 0 ? { subQuestions: mergedSubQuestions } : {}),
      ...(mergedImages[0] ? { imageUrl: mergedImages[0], images: mergedImages } : {}),
    };

    const nextList = reindexExtractedPages(
      extractedQuestions.flatMap((q, idx) => {
        if (idx === globalIndex - 1) return [merged];
        if (idx === globalIndex) return [];
        return [q];
      })
    );
    const updatedImages = docxImages.map((img) => {
      const belongsToMerged =
        (currQ.originId && img.mappedQuestionOriginId === currQ.originId) ||
        (!img.mappedQuestionOriginId &&
          currQ.id &&
          img.mappedQuestionCode.trim().toUpperCase() === currQ.id.trim().toUpperCase());
      if (!belongsToMerged) return img;
      return {
        ...img,
        mappedQuestionOriginId: prevQ.originId,
        mappedQuestionCode: prevQ.id,
      };
    });
    const synced = syncQuestionsAndImageMap(nextList, updatedImages);
    setExtractedQuestions(synced.questions);
    setDocxImages(synced.images);
    setQuestionImagesMap(synced.imageMap);
    setNotice({
      type: 'success',
      text: `Đã gộp "${currQ.id}" vào thẻ "${prevQ.id}".`,
    });
  };

  const handlePromoteQuestionToBanner = (globalIndex: number) => {
    const target = extractedQuestions[globalIndex];
    if (!target) return;
    const text = (target.prompt || '').trim();
    if (text) {
      setKnowledgeSummary((prev) => (prev.trim() ? `${prev.trim()}\n${text}` : text));
    }
    const filtered = reindexExtractedPages(
      extractedQuestions.filter((_, idx) => idx !== globalIndex)
    );
    const detachedCount = docxImages.filter(
      (img) => target.originId && img.mappedQuestionOriginId === target.originId
    ).length;
    const updatedImages = docxImages.map((img) =>
      target.originId && img.mappedQuestionOriginId === target.originId
        ? { ...img, mappedQuestionCode: '', mappedQuestionOriginId: undefined }
        : img
    );
    const synced = syncQuestionsAndImageMap(filtered, updatedImages);
    setExtractedQuestions(synced.questions);
    setDocxImages(synced.images);
    setQuestionImagesMap(synced.imageMap);
    if (detachedCount > 0) setShowDocxImageMapper(true);
    setNotice({
      type: 'success',
      text: `Đã chuyển "${target.id}" lên banner đầu trang${
        detachedCount > 0
          ? ` (${detachedCount} ảnh vẫn được giữ lại ở mục Map ảnh để bạn gán lại cho đúng câu)`
          : ''
      }.`,
    });
  };

  const renderAdminActionButtons = (inDrawer = false) => (
    <div className={inDrawer ? 'flex flex-col gap-2' : 'hidden md:flex flex-wrap items-center gap-2 min-w-0'}>
      <button
        type="button"
        onClick={() => pdfFileInputRef.current?.click()}
        className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap cursor-pointer transition-colors ${
          isTetTheme
            ? 'bg-[#B91C1C] hover:bg-[#991B1B] text-[#FFFBEB] border border-[#EAB851]'
            : 'bg-[#19325A] hover:bg-[#1E40AF] text-white'
        }`}
      >
        <FileUp className="w-3.5 h-3.5 shrink-0" />
        <span>Tải PDF đề</span>
      </button>

      <button
        type="button"
        disabled={parsingDocx}
        onClick={() => docxFileInputRef.current?.click()}
        className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#DFB963] bg-[#FFF4D2] hover:bg-[#FCE8B2] text-[#7B110D] text-xs font-extrabold whitespace-nowrap cursor-pointer transition-colors disabled:opacity-60"
      >
        {parsingDocx ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
        ) : (
          <FileText className="w-3.5 h-3.5 shrink-0 text-[#B45309]" />
        )}
        <span>Nạp DOCX (tách ảnh)</span>
      </button>

      <button
        type="button"
        onClick={() => {
          setMobileMenuOpen(false);
          setShowStudentPreview(true);
        }}
        className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-extrabold whitespace-nowrap cursor-pointer transition-colors"
      >
        <Eye className="w-3.5 h-3.5 shrink-0 text-emerald-700" />
        <span>Xem thử góc nhìn HS</span>
      </button>

      <button
        type="button"
        onClick={handleDownloadSampleCsv}
        className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#D4C4A6] bg-[#FAF3E4] hover:bg-[#EFE1C6] text-[#4A2611] text-xs font-bold whitespace-nowrap cursor-pointer transition-colors"
      >
        <FileSpreadsheet className="w-3.5 h-3.5 shrink-0 text-amber-700" />
        <span>Mẫu đáp án (.csv)</span>
      </button>

      <button
        type="button"
        onClick={() => csvFileInputRef.current?.click()}
        className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors"
      >
        <Upload className="w-3.5 h-3.5 shrink-0 text-emerald-700" />
        <span>Nạp file đáp án</span>
      </button>

      <button
        type="button"
        onClick={handleExportPackageJson}
        className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-900 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors"
      >
        <Download className="w-3.5 h-3.5 shrink-0 text-indigo-700" />
        <span>Xuất gói (.json)</span>
      </button>

      <button
        type="button"
        onClick={() => jsonFileInputRef.current?.click()}
        className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors"
      >
        <FileJson className="w-3.5 h-3.5 shrink-0 text-slate-600" />
        <span>Nhập gói (.json)</span>
      </button>

      <button
        type="button"
        disabled={savingCloud}
        onClick={() => void handleSaveToCloudPart()}
        className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-55 text-white text-xs font-extrabold whitespace-nowrap cursor-pointer transition-colors"
      >
        {savingCloud ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
        ) : (
          <Save className="w-3.5 h-3.5 shrink-0" />
        )}
        <span>Lưu &amp; Giao bài</span>
      </button>
    </div>
  );

  return (
    <div
      className={`space-y-4 ${
        isTetTheme ? 'tet-workbook-desk rounded-[26px] p-3 sm:p-5 border border-[#DFB963]/70' : ''
      }`}
    >
      {isTetTheme && <TetWorkbookLanternsOverlay />}

      <input
        ref={pdfFileInputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={(e) => void handleLoadPdfFile(e)}
      />
      <input
        ref={docxFileInputRef}
        type="file"
        accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        className="hidden"
        onChange={(e) => void handleLoadDocxFile(e)}
      />
      <input
        ref={csvFileInputRef}
        type="file"
        accept=".csv,text/csv"
        className="hidden"
        onChange={(e) => void handleImportAnswerCsv(e)}
      />
      <input
        ref={jsonFileInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={(e) => void handleImportPackageJson(e)}
      />

      {/* Tet Festive Header Banner */}
      {isTetTheme && (
        <div className="tet-workbook-header rounded-2xl px-4 py-3 text-[#FFFDF5] shadow-md">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-[#FFF7DF] border-2 border-[#EAB851] flex items-center justify-center shrink-0 shadow-xs text-lg">
                🏮
              </div>
              <div className="min-w-0">
                <div className="text-sm sm:text-base font-black tracking-wide truncate">
                  10điểmly · VỞ BÀI TẬP TƯƠNG TÁC VẬT LÍ
                </div>
                <div className="text-[11px] font-bold text-[#FDE68A] truncate">
                  🌸 Xuân Đinh Mùi 2027 · Học Vui Tết Đón Điểm 10 · Studio Giáo Viên
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <SaveToTetThemeButton teacherId={teacherId} />
            </div>
          </div>
        </div>
      )}

      {/* Studio Header Bar (flex-wrap gap-2 min-w-0 — never overflows/clips right edge) */}
      <div
        className={`rounded-2xl p-4 shadow-xs space-y-3 ${
          isTetTheme
            ? 'bg-[#FFFDF6] border border-[#E2BA64]'
            : 'bg-[#FFFDF7] border border-[#DFCFAF]'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3 min-w-0">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div
                className={`flex flex-wrap items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.06em] ${
                  isTetTheme ? 'text-[#9A1B16]' : 'text-[#9A5B13]'
                }`}
              >
                <Layers className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Vở Bài Tập Tương Tác Vật Lí · Studio Giáo Viên ({sourceFileType === 'docx' ? 'DOCX' : 'PDF'})
                </span>
              </div>
              {!isTetTheme && <SaveToTetThemeButton teacherId={teacherId} compact />}
            </div>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold text-[#5B4B3A] min-w-0">
              <span className="truncate max-w-full font-bold text-[#162B4D]">
                {pdfFileName || (pdfUrlInput && !pdfUrlInput.startsWith('docx://') ? 'PDF từ liên kết' : 'Chưa tải PDF/DOCX đề')}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{totalPages} trang</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{pins.length} ô ghim</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums text-emerald-700 font-bold">
                {Object.keys(answerKeyMap).length} đáp án
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-bold text-[#1D4ED8]">
                {mode === 'assessment' ? 'Kiểm tra' : 'Luyện tập'} /{' '}
                {attemptMode === 'once' ? '1 lượt khóa' : 'Nhiều lần'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="px-1.5 py-0.5 rounded bg-amber-100 border border-amber-300 text-amber-950 font-extrabold text-[10px]">
                Nháp r{Math.max(1, draftRevision + (publishedSnapshot ? 1 : 0))} (luôn sửa được)
              </span>
              {publishedSnapshot && (
                <span className="px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-300 text-emerald-800 font-extrabold text-[10px]">
                  Đã xuất r{publishedSnapshot.revision}
                </span>
              )}
            </div>
          </div>

          {/* Mobile Menu Trigger (< 768px) */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="md:hidden min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#19325A] text-white text-xs font-extrabold cursor-pointer shrink-0"
          >
            <Menu className="w-4 h-4" />
            <span>Menu GV</span>
          </button>

          {/* Desktop/Tablet Wrapped Action Bar */}
          {renderAdminActionButtons(false)}
        </div>

        {/* Metadata, Class, dueAt & Part Loader Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-2.5 border-t border-[#EFE3CE]">
          <div>
            <label className="block text-[11px] font-bold text-[#5B4B3A] mb-1">
              Chọn Phần có sẵn hoặc tạo mới
            </label>
            <select
              value={pdfParts.some((p) => p.partId === partId) ? partId : '__new__'}
              onChange={(e) => {
                const val = e.target.value;
                if (val === '__new__') {
                  setPartId(`part_${Date.now().toString(36)}`);
                  setAssignId(`assign_${Date.now().toString(36)}`);
                  setDraftRevision(0);
                  setPublishedSnapshot(undefined);
                  setTitle('Vở Bài Tập Tương Tác Vật Lí · Phần mới');
                  setPins([]);
                  setExtractedQuestions([]);
                  setKnowledgeSummary('');
                  setQuestionImagesMap({});
                  setDocxImages([]);
                  setSourceFileType('pdf');
                  setLocalPdfDataUrl('');
                  setPdfUrlInput('');
                  setPdfFileName('');
                  setDueAtLocal('');
                  setSavedShareLink(null);
                  return;
                }
                const found = pdfParts.find((p) => p.partId === val);
                if (found) {
                  setPartId(found.partId);
                  setAssignId(found.assignId || `assign_${Date.now().toString(36)}`);
                  const rev = Number(found.revision || found.publishedSnapshot?.revision || 0);
                  setDraftRevision(rev);
                  setPublishedSnapshot(
                    found.publishedSnapshot ||
                      (rev > 0
                        ? {
                            revision: rev,
                            publishedAtIso: new Date().toISOString(),
                            assignId: found.assignId,
                            title: found.title,
                          }
                        : undefined)
                  );
                  setTitle(found.title);
                  setGrade(found.grade || '12');
                  setSemester(found.semester || 'HK2');
                  setChapter(found.chapter || 'Chuyên đề Vật lí');
                  setSelectedClassIds(resolveTargetClassIds(found, classes));
                  const rawDue = found.dueAt || found.deadlineAtIso;
                  setDueAtLocal(rawDue ? new Date(rawDue).toISOString().slice(0, 16) : '');
                  setMode(found.mode);
                  setAttemptMode(found.attemptMode);
                  setSourceFileType(found.sourceFileType === 'docx' ? 'docx' : 'pdf');
                  setPdfUrlInput(found.pdfUrl || '');
                  setLocalPdfDataUrl('');
                  setPdfFileName(found.pdfMeta?.fileName || '');
                  setTotalPages(found.totalPages || 2);
                  setPins(found.pins || []);
                  const baseQs = ensureQuestionsOriginIds(found.extractedQuestions || []);
                  const baseImgs = buildDocxImagesFromPart(baseQs, found.questionImagesMap || {});
                  const synced = syncQuestionsAndImageMap(baseQs, baseImgs);
                  setExtractedQuestions(synced.questions);
                  setKnowledgeSummary(found.knowledgeSummary || '');
                  setQuestionImagesMap(synced.imageMap);
                  setDocxImages(synced.images);
                  setShowDocxImageMapper(synced.images.length > 0);
                  setPairStartPage(1);
                  setSavedShareLink(
                    buildWorkbookPdfPartDeepLink({
                      partId: found.partId,
                      assignId: found.assignId,
                    })
                  );
                }
              }}
              className="w-full px-2.5 py-2 rounded-xl border border-[#D6C7AC] bg-white text-xs font-bold text-[#162B4D]"
            >
              <option value="__new__">+ Tạo gói phần tương tác mới</option>
              {pdfParts.map((p) => (
                <option key={p.partId} value={p.partId}>
                  {p.title} ({p.pins?.length || 0} ô)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#5B4B3A] mb-1">
              Tiêu đề phần bài tập
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-2.5 py-2 rounded-xl border border-[#D6C7AC] bg-white text-xs font-bold text-[#162B4D]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#5B4B3A] mb-1">
              URL PDF online (hoặc DOCX tự tách)
            </label>
            <input
              type="text"
              value={pdfUrlInput}
              onChange={(e) => {
                setLocalPdfDataUrl('');
                if (!e.target.value.startsWith('docx://')) setSourceFileType('pdf');
                setPdfUrlInput(e.target.value);
              }}
              placeholder="https://... hoặc /assets/..."
              className="w-full px-2.5 py-2 rounded-xl border border-[#D6C7AC] bg-white text-xs font-mono text-[#162B4D]"
            />
          </div>

          <MultiClassTargetSelector
            classes={classes}
            selectedClassIds={selectedClassIds}
            onChangeClassIds={setSelectedClassIds}
            label="Giao cho lớp (HS chỉ thấy bài lớp mình)"
            compact
            variant="tet"
          />

          <div>
            <label className="flex items-center gap-1 text-[11px] font-bold text-[#5B4B3A] mb-1">
              <CalendarClock className="w-3.5 h-3.5 text-[#9A1B16]" />
              <span>Hạn nộp (dueAt)</span>
            </label>
            <input
              type="datetime-local"
              value={dueAtLocal}
              onChange={(e) => setDueAtLocal(e.target.value)}
              className="w-full px-2.5 py-2 rounded-xl border border-[#D6C7AC] bg-white text-xs font-bold text-[#162B4D]"
            />
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <div>
              <label className="block text-[11px] font-bold text-[#5B4B3A] mb-1">Chế độ</label>
              <button
                type="button"
                onClick={() => {
                  const next = mode === 'practice' ? 'assessment' : 'practice';
                  setMode(next);
                  if (next === 'assessment') setAttemptMode('once');
                }}
                className={`w-full px-2 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1 cursor-pointer ${
                  mode === 'assessment'
                    ? 'bg-rose-50 border-rose-300 text-rose-800'
                    : 'bg-blue-50 border-blue-200 text-[#1D4ED8]'
                }`}
              >
                {mode === 'assessment' ? (
                  <ShieldCheck className="w-3.5 h-3.5" />
                ) : (
                  <BookOpen className="w-3.5 h-3.5" />
                )}
                <span>{mode === 'assessment' ? 'Kiểm tra' : 'Luyện tập'}</span>
              </button>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#5B4B3A] mb-1">Số lượt</label>
              <button
                type="button"
                onClick={() =>
                  setAttemptMode((prev) => (prev === 'once' ? 'unlimited' : 'once'))
                }
                className={`w-full px-2 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1 cursor-pointer ${
                  attemptMode === 'once'
                    ? 'bg-rose-700 border-rose-700 text-white'
                    : 'bg-[#19325A] border-[#19325A] text-white'
                }`}
              >
                {attemptMode === 'once' && <Lock className="w-3 h-3" />}
                <span>{attemptMode === 'once' ? '1 lượt' : 'Nhiều lần'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Collapsible DOCX Extracted Images Map Editor */}
        {docxImages.length > 0 && (
          <div className="rounded-xl border border-[#E6C577] bg-[#FFF8E4] p-3 space-y-2">
            <button
              type="button"
              onClick={() => setShowDocxImageMapper((v) => !v)}
              className="w-full flex items-center justify-between gap-2 text-xs font-extrabold text-[#7B110D] cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-[#B45309]" />
                <span>
                  Ảnh tách từ DOCX &amp; Map theo mã câu ({docxImages.length} ảnh ·{' '}
                  {Object.keys(questionImagesMap).length} mã đã gắn)
                </span>
              </span>
              {showDocxImageMapper ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
            {showDocxImageMapper && (() => {
              const selectableQuestions = extractedQuestions.filter((q) => !q.isNoteBlock && q.originId);
              const mappedCountByOrigin = new Map<string, number>();
              docxImages.forEach((d) => {
                if (d.mappedQuestionOriginId) {
                  mappedCountByOrigin.set(
                    d.mappedQuestionOriginId,
                    (mappedCountByOrigin.get(d.mappedQuestionOriginId) || 0) + 1
                  );
                }
              });

              return (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-2 border-t border-[#EED79B]">
                  {docxImages.map((img) => {
                    const isMapped = Boolean(
                      img.mappedQuestionOriginId &&
                        selectableQuestions.some((q) => q.originId === img.mappedQuestionOriginId)
                    );
                    const hasManualCode = !selectableQuestions.length && Boolean(img.mappedQuestionCode.trim());
                    return (
                      <div
                        key={img.rId}
                        className={`rounded-lg bg-white border p-2 flex items-center gap-2.5 transition-colors ${
                          isMapped || hasManualCode
                            ? 'border-emerald-300'
                            : 'border-dashed border-amber-400 bg-amber-50/40'
                        }`}
                      >
                        <img
                          src={img.dataUrl}
                          alt={img.fileName}
                          onClick={() => setZoomMedia({ src: img.dataUrl, title: img.fileName })}
                          className="w-14 h-14 rounded border border-slate-200 object-contain bg-slate-50 cursor-zoom-in shrink-0"
                        />
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[10px] font-bold text-slate-500 truncate">
                              {img.fileName}
                            </span>
                            {(isMapped || img.mappedQuestionCode.trim()) && (
                              <span className="text-[10px] font-extrabold text-emerald-700 shrink-0">
                                {img.mappedQuestionCode}
                              </span>
                            )}
                          </div>
                          {selectableQuestions.length > 0 ? (
                            <select
                              aria-label={`Chọn mã câu cho ảnh ${img.fileName}`}
                              value={isMapped ? img.mappedQuestionOriginId || '' : ''}
                              onChange={(e) =>
                                handleRemapDocxImage(img.rId, e.target.value, 'originId')
                              }
                              className={`w-full px-2 py-1.5 rounded border text-xs font-bold focus:outline-none focus:ring-2 cursor-pointer ${
                                isMapped
                                  ? 'border-emerald-300 bg-emerald-50/40 text-[#162B4D] focus:ring-emerald-200'
                                  : 'border-amber-400 bg-white text-amber-950 focus:ring-amber-200'
                              }`}
                            >
                              <option value="">— Chưa gán câu —</option>
                              {selectableQuestions.map((q) => {
                                const snippet = (q.prompt || '')
                                  .replace(/\s+/g, ' ')
                                  .trim()
                                  .slice(0, 38);
                                const imgCount = q.originId
                                  ? mappedCountByOrigin.get(q.originId) || 0
                                  : 0;
                                const isCurrent = img.mappedQuestionOriginId === q.originId;
                                return (
                                  <option key={q.originId} value={q.originId}>
                                    {q.id || '(chưa mã)'}
                                    {snippet ? ` · ${snippet}${q.prompt.length > 38 ? '…' : ''}` : ''}
                                    {imgCount > 0 && !isCurrent ? ` (${imgCount} ảnh)` : ''}
                                  </option>
                                );
                              })}
                            </select>
                          ) : (
                            <input
                              type="text"
                              value={img.mappedQuestionCode}
                              onChange={(e) => handleRemapDocxImage(img.rId, e.target.value, 'code')}
                              placeholder="Mã câu (VD: CAU-33)"
                              className="w-full px-2 py-1 rounded border border-[#D6C7AC] text-xs font-bold text-[#162B4D]"
                            />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        )}

        {/* Pinning Tool Palette (Wrapped in Tet Ribbon when active) */}
        <div
          className={`flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#EFE3CE] ${
            isTetTheme ? 'tet-workbook-ribbon rounded-xl px-3 py-2 text-[#FFFBEB]' : ''
          }`}
        >
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <span
              className={`text-[11px] font-extrabold uppercase mr-1 ${
                isTetTheme ? 'text-[#FDE68A]' : 'text-[#6B5439]'
              }`}
            >
              Ghim nhanh ô tương tác:
            </span>
            {(
              [
                { id: 'select', label: 'Chọn / Kéo', icon: MousePointer2 },
                { id: 'circle_abcd', label: '+ Ô A/B/C/D', icon: CircleDot },
                { id: 'box_tf', label: '+ Ô Đúng/Sai', icon: CheckSquare },
                { id: 'work_photo', label: '+ Ảnh bài làm', icon: Camera },
              ] as const
            ).map((tool) => {
              const Icon = tool.icon;
              const isActive = activeTool === tool.id;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => setActiveTool(tool.id)}
                  className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                    isActive
                      ? isTetTheme
                        ? 'bg-[#FFF5D4] border-[#FBBF24] text-[#7B110D] shadow-xs'
                        : 'bg-[#19325A] border-[#19325A] text-white shadow-xs'
                      : isTetTheme
                        ? 'bg-[#88140F]/70 border-[#E5B856]/55 text-[#FFFBEB] hover:bg-[#9D1A14]'
                        : 'bg-white border-[#D6C7AC] text-[#162B4D] hover:bg-[#FAF3E4]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tool.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={handleAutoArrangeNonOverlappingPins}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-indigo-300 bg-indigo-50 hover:bg-indigo-100 text-indigo-900 text-xs font-bold cursor-pointer transition-colors whitespace-nowrap"
            >
              <span>✨ Tự căn ô không chồng lấn</span>
            </button>
            <button
              type="button"
              onClick={handleClearAllPins}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-900 text-xs font-bold cursor-pointer transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-700" />
              <span>Xóa toàn bộ ô ghim lỗi</span>
            </button>
          </div>

          {savedShareLink && (
            <div className="flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard.writeText(savedShareLink);
                  setCopiedLink(true);
                  window.setTimeout(() => setCopiedLink(false), 1800);
                }}
                className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FFF8E6] border border-[#E5B856] text-[#7B110D] text-xs font-bold cursor-pointer"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedLink ? 'Đã chép link HS' : 'Chép link HS'}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {notice && (
        <div
          className={`px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold flex items-center justify-between gap-3 ${
            notice.type === 'success'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
              : 'bg-rose-50 border-rose-300 text-rose-950'
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-xs font-bold underline cursor-pointer shrink-0"
          >
            Đóng
          </button>
        </div>
      )}

      {/* Answer Verification & Audit Summary Panel (after DOCX load or when PDF has no pins yet) */}
      {extractedQuestions.some((q) => !q.isNoteBlock) && (
        <div
          className={`rounded-2xl border p-3.5 space-y-2.5 shadow-2xs ${
            answerAuditStats.duplicateCount > 0
              ? 'border-rose-300 bg-rose-50/75'
              : answerAuditStats.underlineDraftCount > 0 || answerAuditStats.missingCount > 0
                ? 'border-sky-300 bg-sky-50/70'
                : 'border-emerald-300 bg-emerald-50/65'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold text-[#162B4D]">
              <span>Bảng kiểm đếm đáp án (không tự khóa chấm mù):</span>
              <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 tabular-nums">
                {answerAuditStats.totalGradable} câu
              </span>
              <span className="px-2 py-0.5 rounded-md bg-sky-100 border border-sky-300 text-sky-900 tabular-nums">
                {answerAuditStats.underlineDraftCount} gạch chân (nháp)
              </span>
              <span className="px-2 py-0.5 rounded-md bg-emerald-100 border border-emerald-300 text-emerald-900 tabular-nums">
                {answerAuditStats.verifiedCount} đã xác nhận
              </span>
              {answerAuditStats.missingCount > 0 && (
                <span className="px-2 py-0.5 rounded-md bg-amber-100 border border-amber-300 text-amber-900 tabular-nums">
                  {answerAuditStats.missingCount} thiếu ĐA
                </span>
              )}
              {answerAuditStats.duplicateCount > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-600 text-white tabular-nums">
                  <AlertTriangle className="w-3 h-3" />
                  <span>
                    {answerAuditStats.duplicateCount} trùng mã ({Array.from(duplicateQuestionCodes).join(', ')})
                  </span>
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={handleConfirmAllAnswers}
                className="min-h-[34px] inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer transition-colors"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Xác nhận tất cả</span>
              </button>
              <button
                type="button"
                onClick={handleExportExtractedCsv}
                className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-amber-300 bg-white hover:bg-amber-50 text-amber-900 text-xs font-bold cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Xuất CSV chuẩn</span>
              </button>
              <button
                type="button"
                onClick={() => csvFileInputRef.current?.click()}
                className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-sky-300 bg-white hover:bg-sky-50 text-sky-900 text-xs font-bold cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Nạp CSV đối chiếu</span>
              </button>
              <button
                type="button"
                onClick={handleExportPackageJson}
                className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-indigo-200 bg-white hover:bg-indigo-50 text-indigo-900 text-xs font-bold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Xuất JSON</span>
              </button>
            </div>
          </div>

          {answerAuditStats.underlineDraftCount === 0 && answerAuditStats.verifiedCount === 0 && (
            <div className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>
                Chưa phát hiện đáp án gạch chân. Bạn có thể bấm &quot;Nạp CSV đối chiếu&quot; (Cau,Loai,DapAn,Trang) hoặc chọn trực tiếp đáp án trên từng thẻ Preview.
              </span>
            </div>
          )}
        </div>
      )}

      {sourceFileType === 'pdf' && extractedQuestions.length === 0 && (pdfHandle || localPdfDataUrl) && pins.length === 0 && (
        <div className="px-4 py-2.5 rounded-xl border border-amber-300 bg-amber-50 text-amber-950 text-xs font-bold flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              File PDF có thể không có text layer / gạch chân để tự đọc đáp án. Vui lòng nạp file đáp án (.csv) hoặc gói (.json) khớp theo mã câu (Cau).
            </span>
          </span>
          <button
            type="button"
            onClick={() => csvFileInputRef.current?.click()}
            className="px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-amber-900 text-xs font-extrabold cursor-pointer hover:bg-amber-100"
          >
            Nạp CSV ngay
          </button>
        </div>
      )}

      {/* Selected Pin Quick Inspector */}
      {selectedPin && (
        <div className="rounded-2xl bg-indigo-50/90 border border-indigo-200 p-3.5 flex flex-wrap items-end gap-3">
          <div className="min-w-[110px]">
            <label className="block text-[10px] font-extrabold uppercase text-indigo-900 mb-1">
              Mã câu
            </label>
            <input
              type="text"
              value={selectedPin.questionCode}
              onChange={(e) => updatePin(selectedPin.pinId, { questionCode: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-indigo-200 bg-white text-xs font-bold text-[#162B4D]"
            />
          </div>

          <div className="min-w-[120px]">
            <label className="block text-[10px] font-extrabold uppercase text-indigo-900 mb-1">
              Loại ô
            </label>
            <select
              value={selectedPin.type}
              onChange={(e) => {
                const nextType = e.target.value as WorkbookInteractivePinType;
                updatePin(selectedPin.pinId, {
                  type: nextType,
                  answerKey:
                    nextType === 'circle_abcd'
                      ? 'A'
                      : nextType === 'box_tf'
                        ? [true, false, true, false]
                        : '',
                });
              }}
              className="w-full px-2.5 py-1.5 rounded-lg border border-indigo-200 bg-white text-xs font-bold text-[#162B4D]"
            >
              <option value="circle_abcd">TN (A/B/C/D)</option>
              <option value="box_tf">Đúng/Sai (a-d)</option>
              <option value="work_photo">Ảnh bài làm + Đáp số</option>
            </select>
          </div>

          <div className="w-20">
            <label className="block text-[10px] font-extrabold uppercase text-indigo-900 mb-1">
              Điểm
            </label>
            <input
              type="number"
              step="0.25"
              min="0"
              value={selectedPin.points ?? 0.25}
              onChange={(e) =>
                updatePin(selectedPin.pinId, { points: Number(e.target.value) || 0 })
              }
              className="w-full px-2 py-1.5 rounded-lg border border-indigo-200 bg-white text-xs font-bold tabular-nums"
            />
          </div>

          <div className="w-20">
            <label className="block text-[10px] font-extrabold uppercase text-amber-900 mb-1">
              XP
            </label>
            <input
              type="number"
              step="1"
              min="0"
              max="200"
              value={
                resolveQuestionXpConfig(
                  pinTypeToQuestionType(selectedPin.type),
                  selectedPin.xpConfig
                ).baseXp
              }
              onChange={(e) => {
                const qType = pinTypeToQuestionType(selectedPin.type);
                const val = Number(e.target.value);
                updatePin(selectedPin.pinId, {
                  xpConfig: buildOverriddenXpConfig(
                    qType,
                    selectedPin.xpConfig,
                    Number.isFinite(val) ? val : 0
                  ),
                });
              }}
              className="w-full px-2 py-1.5 rounded-lg border border-amber-300 bg-amber-50/70 text-xs font-bold tabular-nums"
            />
          </div>

          <div className="flex-1 min-w-[200px]">
            <label className="block text-[10px] font-extrabold uppercase text-indigo-900 mb-1">
              Đáp án chuẩn ({selectedPin.type === 'box_tf' ? 'a/b/c/d' : selectedPin.questionCode})
            </label>
            {selectedPin.type === 'circle_abcd' ? (
              <div className="flex items-center gap-1.5">
                {(['A', 'B', 'C', 'D'] as const).map((ltr) => (
                  <button
                    key={ltr}
                    type="button"
                    onClick={() => updatePin(selectedPin.pinId, { answerKey: ltr })}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-black cursor-pointer ${
                      String(selectedPin.answerKey || '').toUpperCase() === ltr
                        ? 'bg-[#19325A] border-[#19325A] text-white'
                        : 'bg-white border-indigo-200 text-[#162B4D]'
                    }`}
                  >
                    {ltr}
                  </button>
                ))}
              </div>
            ) : selectedPin.type === 'box_tf' ? (
              <div className="flex flex-wrap items-center gap-1.5">
                {(['a', 'b', 'c', 'd'] as const).map((lbl, idx) => {
                  const arr = parseTfAnswerKey(selectedPin.answerKey || '');
                  const cur = arr[idx];
                  return (
                    <button
                      key={lbl}
                      type="button"
                      onClick={() => {
                        const next = [...arr];
                        next[idx] = !cur;
                        updatePin(selectedPin.pinId, { answerKey: next });
                      }}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-black cursor-pointer ${
                        cur
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-rose-50 border-rose-300 text-rose-800'
                      }`}
                    >
                      {lbl}) {cur ? 'Đ' : 'S'}
                    </button>
                  );
                })}
              </div>
            ) : (
              <input
                type="text"
                value={typeof selectedPin.answerKey === 'string' ? selectedPin.answerKey : ''}
                onChange={(e) => updatePin(selectedPin.pinId, { answerKey: e.target.value })}
                placeholder="Đáp số chuẩn (để trống nếu chấm tay)"
                className="w-full px-2.5 py-1.5 rounded-lg border border-indigo-200 bg-white text-xs font-bold"
              />
            )}
          </div>

          <div className="text-[11px] font-mono text-indigo-800 tabular-nums">
            x:{selectedPin.xPct}% y:{selectedPin.yPct}% ({selectedPin.wPct}×{selectedPin.hPct}%)
          </div>

          <button
            type="button"
            onClick={() => deletePin(selectedPin.pinId)}
            className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Xóa ô</span>
          </button>
        </div>
      )}

      {/* 2-Page Spiral Notebook Spread (Desktop >=1024px) / 1-Column (Mobile <1024px) */}
      <div
        className={`book-spread-stage relative rounded-[22px] p-2 sm:p-3 lg:p-3.5 ${
          isTetTheme
            ? 'tet-workbook-bezel'
            : 'bg-[#19325A] shadow-[0_24px_56px_-18px_rgba(32,20,8,0.5)] border-2 border-[#C7A14A]/55'
        }`}
      >
        <div
          key={`studio-spread-${leftPage}`}
          className={`grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_32px_minmax(0,1fr)] items-stretch rounded-[14px] overflow-hidden border ${
            flipDirection === 'next'
              ? 'book-flip-next'
              : flipDirection === 'prev'
                ? 'book-flip-prev'
                : ''
          } ${
            isTetTheme
              ? 'border-[#E6C577] bg-[#8E140F]'
              : 'border-[#C7B390] bg-[#FAF3E4]'
          }`}
        >
          {/* Left Page (always odd page) */}
          <section
            className={`min-w-0 ${
              isTetTheme ? 'tet-workbook-page' : 'bg-[#FFFDF7]'
            }`}
          >
            {isTetTheme ? (
              <TetWorkbookPageHeader
                leftText={`Vật Lí ${grade} · ${semester}`}
                rightText={`Trang ${leftPage}/${totalPages}`}
              />
            ) : (
              <div className="px-4 py-2 border-b border-[#D8CBB2] bg-[#FAF3E4]/65 flex items-center justify-between gap-2 text-[11px] font-extrabold text-[#6B5439]">
                <span className="truncate uppercase">Vật Lí {grade} · {semester}</span>
                <span className="tabular-nums shrink-0">Trang {leftPage}/{totalPages}</span>
              </div>
            )}
            <div className="p-3 sm:p-4 space-y-2.5">
              {loadingPdf && (
                <div className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1D4ED8]">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Đang tải PDF...
                </div>
              )}

              <InteractivePdfPageCanvas
                pageNumber={leftPage}
                totalPages={totalPages}
                pdfHandle={pdfHandle}
                fallbackPdfUrl={pdfUrlInput && !pdfUrlInput.startsWith('docx://') ? pdfUrlInput : null}
                pins={pins}
                role="teacher"
                activeTool={activeTool}
                selectedPinId={selectedPinId}
                onSelectPin={setSelectedPinId}
                onCreatePin={(pin) => setPins((prev) => [...prev, pin])}
                onUpdatePin={updatePin}
                onDeletePin={deletePin}
                onZoomPageImage={(src, lbl) => setZoomMedia({ src, title: lbl })}
                extractedQuestions={extractedQuestions}
                questionImagesMap={questionImagesMap}
                knowledgeSummary={knowledgeSummary}
                duplicateQuestionCodes={duplicateQuestionCodes}
                showInlineQuestionEditor
                onUpdateKnowledgeSummary={setKnowledgeSummary}
                onUpdateExtractedQuestion={handleUpdateExtractedQuestion}
                onDeleteExtractedQuestion={handleDeleteExtractedQuestion}
                onMergeExtractedQuestionWithPrev={handleMergeExtractedQuestionWithPrev}
                onPromoteQuestionToBanner={handlePromoteQuestionToBanner}
                isTetTheme={isTetTheme}
                hidePageLabel
              />
            </div>
          </section>

          {/* Center Spiral Wire Spine (hidden on mobile/tablet < 1024px) */}
          {isTetTheme ? (
            <TetWorkbookSpine />
          ) : (
            <div
              aria-hidden="true"
              className="hidden lg:flex flex-col items-center justify-between py-4 bg-gradient-to-r from-[#DCD0B8] via-[#BFA987] to-[#DCD0B8] border-x border-[#B5A07D]/60 select-none"
            >
              {Array.from({ length: 18 }).map((_, idx) => (
                <div key={idx} className="relative w-full flex items-center justify-center h-5">
                  <span className="w-1.5 h-2 rounded-full bg-[#4A3621]/55 -ml-0.5" />
                  <span className="w-7 h-2 rounded-full border border-[#64748B] bg-gradient-to-b from-[#F8FAFC] via-[#94A3B8] to-[#CBD5E1] shadow-2xs mx-[-3px]" />
                  <span className="w-1.5 h-2 rounded-full bg-[#4A3621]/55 -mr-0.5" />
                </div>
              ))}
            </div>
          )}

          {/* Right Page (always even page) */}
          <section
            className={`min-w-0 border-t lg:border-t-0 ${
              isTetTheme
                ? 'tet-workbook-page border-[#E7CFA0]'
                : 'bg-[#FFFDF7] border-[#D8CBB2]'
            }`}
          >
            {isTetTheme ? (
              <TetWorkbookPageHeader
                leftText={chapter || 'Vở bài tập Vật lí'}
                rightText={rightPage <= totalPages ? `Trang ${rightPage}/${totalPages}` : 'Hết phần'}
              />
            ) : (
              <div className="px-4 py-2 border-b border-[#D8CBB2] bg-[#FAF3E4]/65 flex items-center justify-between gap-2 text-[11px] font-extrabold text-[#6B5439]">
                <span className="truncate uppercase">{chapter || 'Vở bài tập Vật lí'}</span>
                <span className="tabular-nums shrink-0">
                  {rightPage <= totalPages ? `Trang ${rightPage}/${totalPages}` : 'Hết phần'}
                </span>
              </div>
            )}
            <div className="p-3 sm:p-4 space-y-2.5">
              <InteractivePdfPageCanvas
                pageNumber={rightPage}
                totalPages={totalPages}
                pdfHandle={pdfHandle}
                fallbackPdfUrl={pdfUrlInput && !pdfUrlInput.startsWith('docx://') ? pdfUrlInput : null}
                pins={pins}
                role="teacher"
                activeTool={activeTool}
                selectedPinId={selectedPinId}
                onSelectPin={setSelectedPinId}
                onCreatePin={(pin) => setPins((prev) => [...prev, pin])}
                onUpdatePin={updatePin}
                onDeletePin={deletePin}
                onZoomPageImage={(src, lbl) => setZoomMedia({ src, title: lbl })}
                extractedQuestions={extractedQuestions}
                questionImagesMap={questionImagesMap}
                knowledgeSummary={knowledgeSummary}
                duplicateQuestionCodes={duplicateQuestionCodes}
                showInlineQuestionEditor
                onUpdateKnowledgeSummary={setKnowledgeSummary}
                onUpdateExtractedQuestion={handleUpdateExtractedQuestion}
                onDeleteExtractedQuestion={handleDeleteExtractedQuestion}
                onMergeExtractedQuestionWithPrev={handleMergeExtractedQuestionWithPrev}
                onPromoteQuestionToBanner={handlePromoteQuestionToBanner}
                isTetTheme={isTetTheme}
                hidePageLabel
              />
            </div>
          </section>
        </div>
      </div>

      {/* Pairwise Page Flip Footer */}
      <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
        <button
          type="button"
          disabled={!canGoPrev}
          onClick={() => {
            setFlipDirection('prev');
            setPairStartPage((p) => {
              const oddBase = p % 2 === 0 ? p - 1 : p;
              return Math.max(1, oddBase - 2);
            });
          }}
          className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#DFCFAF] bg-[#FFFDF7] hover:bg-[#FAF3E4] disabled:opacity-45 text-xs font-extrabold text-[#4A2611] cursor-pointer transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Lật trước</span>
        </button>

        <span className="px-3.5 py-1.5 rounded-full bg-[#FFFDF7] border border-[#DFCFAF] text-xs font-black text-[#19325A] tabular-nums">
          Trang {leftPage}
          {rightPage <= totalPages ? `–${rightPage}` : ''} / {totalPages}
        </span>

        <button
          type="button"
          disabled={!canGoNextDesktop && !canGoNextMobile}
          onClick={() => {
            setFlipDirection('next');
            setPairStartPage((p) => {
              const oddBase = p % 2 === 0 ? p - 1 : p;
              return oddBase + 2 <= totalPages ? oddBase + 2 : oddBase;
            });
          }}
          className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#DFCFAF] bg-[#FFFDF7] hover:bg-[#FAF3E4] disabled:opacity-45 text-xs font-extrabold text-[#4A2611] cursor-pointer transition-colors"
        >
          <span>Lật sau</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Mobile Teacher Admin Menu Drawer (< 768px) */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex justify-end md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Menu quản trị giáo viên"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs h-full bg-[#FFFDF7] border-l border-[#DFCFAF] shadow-2xl p-4 flex flex-col gap-4 overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#EFE3CE]">
              <span className="text-sm font-black text-[#19325A]">Menu Quản trị GV</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl hover:bg-[#FAF3E4] text-[#4A2611] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {renderAdminActionButtons(true)}

            <div className="pt-2 border-t border-[#EFE3CE]">
              <MultiClassTargetSelector
                classes={classes}
                selectedClassIds={selectedClassIds}
                onChangeClassIds={setSelectedClassIds}
                label="Giao cho lớp (chọn nhiều lớp hoặc cả khối)"
                variant="tet"
              />
            </div>
          </aside>
        </div>
      )}

      {/* Teacher Student-Perspective Preview Modal (Zero DB Writes) */}
      {showStudentPreview && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs overflow-y-auto p-2 sm:p-5"
          onClick={() => setShowStudentPreview(false)}
        >
          <div
            className="max-w-6xl mx-auto rounded-2xl bg-[#FFFDF7] border-2 border-[#E2BA64] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-[#7B110D] text-[#FFFDF5] flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-extrabold">
                <Eye className="w-4 h-4 text-[#FDE68A] shrink-0" />
                <span>Xem thử góc nhìn Học sinh · Đọc trực tiếp bản nháp (Có thể sửa · Không khóa · Không ghi DB)</span>
              </div>
              <button
                type="button"
                onClick={() => setShowStudentPreview(false)}
                className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-extrabold cursor-pointer whitespace-nowrap"
              >
                Đóng xem thử
              </button>
            </div>
            <div className="p-3 sm:p-5">
              <StudentWorkbookPdfPartRunner
                part={draftStatePart}
                linkedQuestions={previewQuestions}
                studentKey={`preview_${teacherId}_${draftStatePart.partId}`}
                studentName="Học sinh xem thử"
                isTeacherPreview={true}
                isPreviewEditable={true}
                onUpdateDraftQuestion={handleUpdateExtractedQuestion}
                onBackToWorkbookBank={() => setShowStudentPreview(false)}
              />
            </div>
          </div>
        </div>
      )}

      <ZoomableMediaModal
        src={zoomMedia?.src || null}
        title={zoomMedia?.title}
        onClose={() => setZoomMedia(null)}
      />
    </div>
  );
}
