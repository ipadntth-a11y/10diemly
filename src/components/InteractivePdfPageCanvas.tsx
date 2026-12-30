import {
  AlertTriangle,
  ArrowUpToLine,
  Camera,
  CheckCircle2,
  FileText,
  Image as ImageIcon,
  Loader2,
  Lock,
  Merge,
  MessageSquare,
  Move,
  StickyNote,
  Trash2,
  XCircle,
  ZoomIn,
} from 'lucide-react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { useEffect, useRef, useState } from 'react';
import type {
  WorkbookAnswerRecord,
  WorkbookInteractivePin,
  WorkbookInteractivePinType,
  WorkbookQuestion,
  WorkbookQuestionType,
} from '../types';
import {
  formatPinAnswerKey,
  getDefaultPinDimensions,
  gradeInteractivePin,
  parseTfAnswerKey,
} from '../utils/interactiveWorkbookPackage';
import type { LoadedPdfHandle } from '../utils/pdfPageRenderer';
import {
  buildOverriddenXpConfig,
  getDefaultQuestionXpConfig,
  resolveQuestionXpConfig,
} from '../utils/questionXp';
import { resolveWorkbookQuestionImages } from '../utils/workbookImages';
import { MathText } from './MathText';
import { resolveEffectiveWorkbookQuestion } from './WorkbookQuestionCard';

interface InteractivePdfPageCanvasProps {
  pageNumber: number;
  totalPages: number;
  pdfHandle: LoadedPdfHandle | null;
  fallbackPdfUrl?: string | null;
  pins: WorkbookInteractivePin[];
  role: 'teacher' | 'student';
  activeTool?: 'select' | WorkbookInteractivePinType;
  selectedPinId?: string | null;
  studentAnswers?: Record<string, WorkbookAnswerRecord>;
  partAnswerKey?: Record<string, string | boolean[]>;
  isLocked?: boolean;
  showComparison?: boolean;
  uploadingPinId?: string | null;
  onSelectPin?: (pinId: string | null) => void;
  onCreatePin?: (pin: WorkbookInteractivePin) => void;
  onUpdatePin?: (pinId: string, patch: Partial<WorkbookInteractivePin>) => void;
  onDeletePin?: (pinId: string) => void;
  onStudentUpdatePin?: (
    pin: WorkbookInteractivePin,
    patch: Partial<WorkbookAnswerRecord>
  ) => void;
  onTriggerWorkPhoto?: (pin: WorkbookInteractivePin) => void;
  onAskTeacher?: (pin: WorkbookInteractivePin) => void;
  onZoomPageImage?: (dataUrl: string, title: string) => void;
  extractedQuestions?: WorkbookQuestion[];
  questionImagesMap?: Record<string, string>;
  knowledgeSummary?: string;
  duplicateQuestionCodes?: Set<string>;
  showInlineQuestionEditor?: boolean;
  onUpdateKnowledgeSummary?: (next: string) => void;
  onUpdateExtractedQuestion?: (globalIndex: number, patch: Partial<WorkbookQuestion>) => void;
  onDeleteExtractedQuestion?: (globalIndex: number) => void;
  onMergeExtractedQuestionWithPrev?: (globalIndex: number) => void;
  onPromoteQuestionToBanner?: (globalIndex: number) => void;
  isTetTheme?: boolean;
  hidePageLabel?: boolean;
}

type DragState = {
  pinId: string;
  mode: 'move' | 'resize';
  startX: number;
  startY: number;
  origX: number;
  origY: number;
  origW: number;
  origH: number;
  containerW: number;
  containerH: number;
};

export function InteractivePdfPageCanvas({
  pageNumber,
  totalPages,
  pdfHandle,
  fallbackPdfUrl,
  pins,
  role,
  activeTool = 'select',
  selectedPinId,
  studentAnswers = {},
  partAnswerKey,
  isLocked = false,
  showComparison = false,
  uploadingPinId,
  onSelectPin,
  onCreatePin,
  onUpdatePin,
  onDeletePin,
  onStudentUpdatePin,
  onTriggerWorkPhoto,
  onAskTeacher,
  onZoomPageImage,
  extractedQuestions,
  questionImagesMap,
  knowledgeSummary,
  duplicateQuestionCodes,
  showInlineQuestionEditor = false,
  onUpdateKnowledgeSummary,
  onUpdateExtractedQuestion,
  onDeleteExtractedQuestion,
  onMergeExtractedQuestionWithPrev,
  onPromoteQuestionToBanner,
  isTetTheme = false,
  hidePageLabel = false,
}: InteractivePdfPageCanvasProps) {
  const [renderedPage, setRenderedPage] = useState<{
    dataUrl: string;
    aspectRatio: number;
  } | null>(null);
  const [rendering, setRendering] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragState | null>(null);

  useEffect(() => {
    let active = true;
    if (!pdfHandle || pageNumber < 1 || pageNumber > totalPages) {
      setRenderedPage(null);
      setRendering(false);
      setRenderError(null);
      return;
    }
    setRendering(true);
    setRenderError(null);
    pdfHandle
      .renderPageImage(pageNumber, 1.65)
      .then((res) => {
        if (!active) return;
        setRenderedPage({ dataUrl: res.dataUrl, aspectRatio: res.aspectRatio });
      })
      .catch((err) => {
        if (!active) return;
        setRenderError(err instanceof Error ? err.message : 'Không render được trang PDF.');
      })
      .finally(() => {
        if (active) setRendering(false);
      });
    return () => {
      active = false;
    };
  }, [pdfHandle, pageNumber, totalPages]);

  const pagePins = pins.filter((p) => p.page === pageNumber);
  const pageQuestionEntries = (extractedQuestions || [])
    .map((q, globalIndex) => ({ q, globalIndex }))
    .filter(({ q, globalIndex }) => (q.page || Math.floor(globalIndex / 4) + 1) === pageNumber);
  const showBannerOnThisPage = Boolean(
    pageNumber === 1 && knowledgeSummary && knowledgeSummary.trim().length > 0
  );
  const isVirtualDocxPage =
    !renderedPage && !renderError && (pageQuestionEntries.length > 0 || showBannerOnThisPage);
  const isInlineEditable = Boolean(role === 'teacher' && showInlineQuestionEditor && onUpdateExtractedQuestion);
  const [editingBanner, setEditingBanner] = useState(false);
  const resolveEffectivePinType = (pin: WorkbookInteractivePin): WorkbookInteractivePinType => {
    const matched = (extractedQuestions || []).find(
      (q) => q.id.trim().toLowerCase() === pin.questionCode.trim().toLowerCase()
    );
    if (matched && resolveEffectiveWorkbookQuestion(matched).effectiveType === 'DS') {
      return 'box_tf';
    }
    return pin.type;
  };

  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (role !== 'teacher') return;
    if (activeTool === 'select') {
      if (e.target === e.currentTarget) {
        onSelectPin?.(null);
      }
      return;
    }
    if (!onCreatePin || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dims = getDefaultPinDimensions(activeTool);
    const clickXPct = ((e.clientX - rect.left) / rect.width) * 100;
    const clickYPct = ((e.clientY - rect.top) / rect.height) * 100;
    const xPct = Math.max(1, Math.min(98 - dims.wPct, Math.round((clickXPct - dims.wPct / 2) * 10) / 10));
    const yPct = Math.max(1, Math.min(98 - dims.hPct, Math.round((clickYPct - dims.hPct / 2) * 10) / 10));

    const nextNum = pins.length + 1;
    const newPin: WorkbookInteractivePin = {
      pinId: `pin_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      questionCode: `Câu ${nextNum}`,
      page: pageNumber,
      type: activeTool,
      xPct,
      yPct,
      wPct: dims.wPct,
      hPct: dims.hPct,
      points: activeTool === 'circle_abcd' ? 0.25 : 1,
      answerKey:
        activeTool === 'circle_abcd'
          ? 'A'
          : activeTool === 'box_tf'
            ? [true, false, true, false]
            : '',
    };
    onCreatePin(newPin);
    onSelectPin?.(newPin.pinId);
  };

  const startDrag = (
    e: ReactPointerEvent<HTMLElement>,
    pin: WorkbookInteractivePin,
    mode: 'move' | 'resize'
  ) => {
    if (role !== 'teacher' || !stageRef.current) return;
    e.stopPropagation();
    e.preventDefault();
    onSelectPin?.(pin.pinId);
    const rect = stageRef.current.getBoundingClientRect();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      pinId: pin.pinId,
      mode,
      startX: e.clientX,
      startY: e.clientY,
      origX: pin.xPct,
      origY: pin.yPct,
      origW: pin.wPct,
      origH: pin.hPct,
      containerW: Math.max(1, rect.width),
      containerH: Math.max(1, rect.height),
    };
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    const st = dragRef.current;
    if (!st || !onUpdatePin) return;
    const dxPct = ((e.clientX - st.startX) / st.containerW) * 100;
    const dyPct = ((e.clientY - st.startY) / st.containerH) * 100;

    if (st.mode === 'move') {
      const nextX = Math.max(0, Math.min(100 - st.origW, Math.round((st.origX + dxPct) * 10) / 10));
      const nextY = Math.max(0, Math.min(100 - st.origH, Math.round((st.origY + dyPct) * 10) / 10));
      onUpdatePin(st.pinId, { xPct: nextX, yPct: nextY });
    } else {
      const nextW = Math.max(12, Math.min(100 - st.origX, Math.round((st.origW + dxPct) * 10) / 10));
      const nextH = Math.max(4.5, Math.min(100 - st.origY, Math.round((st.origH + dyPct) * 10) / 10));
      onUpdatePin(st.pinId, { wPct: nextW, hPct: nextH });
    }
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  if (pageNumber > totalPages) {
    return (
      <div className="rounded-xl border border-dashed border-[#D6C7AC] bg-[#FFFDF9]/80 p-8 text-center flex flex-col items-center justify-center min-h-[420px] text-xs text-[#6B5439]">
        <FileText className="w-8 h-8 mb-2 opacity-50" />
        <span className="font-bold">Hết trang PDF (Tổng {totalPages} trang)</span>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {/* Zoom bar for PDF page (omit redundant page label when parent already shows it) */}
      {(!hidePageLabel || (renderedPage && onZoomPageImage)) && (
        <div className={`flex flex-wrap items-center gap-2 ${hidePageLabel ? 'justify-end' : 'justify-between'}`}>
          {!hidePageLabel && (
            <span className="text-[11px] font-bold text-[#6B5439] tabular-nums">
              Trang {pageNumber}/{totalPages} · {pagePins.length} ô ghim
            </span>
          )}
          {renderedPage && onZoomPageImage && (
            <button
              type="button"
              onClick={() => onZoomPageImage(renderedPage.dataUrl, `Trang PDF ${pageNumber}/${totalPages}`)}
              className="min-h-[36px] md:min-h-[32px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#EEF2F9] hover:bg-[#DCE7F8] border border-[#C7D7F5] text-[#1D4ED8] text-xs font-extrabold cursor-pointer transition-colors"
            >
              <ZoomIn className="w-3.5 h-3.5" />
              <span>Phóng to hình / PDF</span>
            </button>
          )}
        </div>
      )}

      {/* Interactive PDF / DOCX Stage (100% proportional % overlay) */}
      <div
        ref={stageRef}
        onClick={handleStageClick}
        className={`relative w-full rounded-xl border shadow-xs ${
          isTetTheme
            ? 'border-[#DFBA67] bg-[#FFFDF6]'
            : 'border-[#C7B89E] bg-white'
        } ${
          isVirtualDocxPage
            ? 'min-h-[540px] max-h-[76vh] lg:max-h-[720px] overflow-y-auto overscroll-contain'
            : 'overflow-hidden select-none'
        } ${
          role === 'teacher' && activeTool !== 'select' && !isInlineEditable ? 'cursor-crosshair' : ''
        }`}
        style={
          isVirtualDocxPage
            ? undefined
            : {
                aspectRatio: renderedPage ? `${renderedPage.aspectRatio}` : '1 / 1.414',
              }
        }
      >
        {rendering ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#FFFDF7] text-xs font-bold text-[#5B4B3A]">
            <Loader2 className="w-5 h-5 animate-spin text-[#19325A]" />
            <span>Đang dựng trang PDF {pageNumber}...</span>
          </div>
        ) : renderedPage ? (
          <img
            src={renderedPage.dataUrl}
            alt={`Trang PDF ${pageNumber}`}
            draggable={false}
            className="w-full h-full object-contain pointer-events-none block"
          />
        ) : renderError && fallbackPdfUrl ? (
          <iframe
            src={`${fallbackPdfUrl}#page=${pageNumber}&toolbar=0&navpanes=0&view=FitH`}
            title={`Trang PDF ${pageNumber}`}
            className="w-full h-full bg-white"
          />
        ) : isVirtualDocxPage ? (
          <div
            className={`w-full p-3.5 sm:p-4 pb-6 space-y-3 ${
              isTetTheme ? 'bg-[#FFFDF5]' : 'bg-[#FFFDF8]'
            }`}
          >
            {/* Opening Banner (Page 1) */}
            {showBannerOnThisPage && knowledgeSummary && (
              <div
                onClick={(e) => e.stopPropagation()}
                className={`rounded-xl border px-3.5 py-2.5 space-y-1.5 ${
                  isTetTheme
                    ? 'border-[#E6C068] bg-gradient-to-r from-[#FFF6DC] to-[#FFFDF4] text-[#7B110D]'
                    : 'border-amber-300 bg-gradient-to-r from-amber-50 to-[#FFFDF7] text-[#4A2611]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wide text-amber-800">
                    <StickyNote className="w-3.5 h-3.5 text-amber-600" />
                    <span>Mở đầu / Banner đầu trang</span>
                  </span>
                  {isInlineEditable && onUpdateKnowledgeSummary && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditingBanner((v) => !v)}
                        className="px-2 py-0.5 rounded bg-white/90 hover:bg-white border border-amber-300 text-[10px] font-bold text-amber-900 cursor-pointer"
                      >
                        {editingBanner ? 'Xong' : 'Sửa'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateKnowledgeSummary('')}
                        className="px-2 py-0.5 rounded bg-white/90 hover:bg-rose-50 border border-rose-200 text-[10px] font-bold text-rose-700 cursor-pointer"
                      >
                        Ẩn
                      </button>
                    </div>
                  )}
                </div>
                {editingBanner && isInlineEditable && onUpdateKnowledgeSummary ? (
                  <textarea
                    value={knowledgeSummary}
                    onChange={(e) => onUpdateKnowledgeSummary(e.target.value)}
                    rows={3}
                    className="w-full rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-xs font-medium text-[#162B4D] focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                ) : (
                  <div className="text-xs font-bold leading-relaxed whitespace-pre-line">
                    <MathText text={knowledgeSummary} />
                  </div>
                )}
              </div>
            )}

            {pageQuestionEntries.map(({ q, globalIndex }) => {
              const imgSrc = resolveWorkbookQuestionImages(q, questionImagesMap)[0];
              const isNote = Boolean(q.isNoteBlock);
              const resolvedQ = resolveEffectiveWorkbookQuestion(q);
              const effectiveType: WorkbookQuestionType = isNote ? 'TLN' : resolvedQ.effectiveType;
              const normalizedCode = (q.id || '').trim().toUpperCase();
              const isDuplicate =
                !isNote && Boolean(normalizedCode && duplicateQuestionCodes?.has(normalizedCode));
              const tnAnswer =
                typeof q.answerKey === 'string' ? q.answerKey.trim().toUpperCase() : '';
              const hasDsKey = Array.isArray(q.answerKey) && q.answerKey.length > 0;
              const dsAnswerArr =
                effectiveType === 'DS' && hasDsKey
                  ? parseTfAnswerKey(q.answerKey || '')
                  : [false, false, false, false];
              const tlnAnswerText =
                typeof q.answerKey === 'string' ? q.answerKey.trim() : '';
              const hasAnyAnswer =
                effectiveType === 'TN'
                  ? /^[A-D]$/.test(tnAnswer)
                  : effectiveType === 'DS'
                    ? hasDsKey
                    : Boolean(tlnAnswerText || q.answerDraft);
              const isUnderlineDraft =
                !isNote && hasAnyAnswer && q.answerSource === 'underline' && !q.answerVerified;
              const isMissingAnswer = !isNote && (!hasAnyAnswer || q.answerSource === 'none');
              const isVerifiedAnswer = !isNote && hasAnyAnswer && Boolean(q.answerVerified);

              return (
                <div
                  key={`${q.id}_${globalIndex}`}
                  onClick={(e) => {
                    if (isInlineEditable) e.stopPropagation();
                  }}
                  className={`rounded-xl border p-3 space-y-2 transition-colors ${
                    isDuplicate
                      ? 'border-rose-400 bg-rose-50/40 ring-1 ring-rose-300'
                      : isNote
                        ? 'border-dashed border-amber-400 bg-amber-50/65'
                        : isTetTheme
                          ? 'border-[#EAD2A1] bg-white/95'
                          : 'border-[#E3D5BA] bg-white'
                  }`}
                >
                  {/* Teacher Inline Quick-Edit Toolbar */}
                  {isInlineEditable ? (
                    <div className="flex flex-wrap items-center gap-1.5 pb-2 border-b border-dashed border-[#E6D8BC]">
                      {/* Editable Question Code */}
                      <div className="inline-flex items-center gap-1">
                        <input
                          type="text"
                          value={q.id}
                          disabled={isNote}
                          onChange={(e) =>
                            onUpdateExtractedQuestion?.(globalIndex, { id: e.target.value })
                          }
                          aria-label="Mã câu hỏi"
                          className={`w-[92px] px-2 py-1 rounded-md border text-[11px] font-black focus:outline-none focus:ring-2 ${
                            isDuplicate
                              ? 'border-rose-500 bg-rose-50 text-rose-800 focus:ring-rose-300'
                              : isNote
                                ? 'border-amber-300 bg-amber-100/70 text-amber-900'
                                : isTetTheme
                                  ? 'border-[#D9A74A] bg-[#FFF8E8] text-[#7B110D] focus:ring-amber-300'
                                  : 'border-[#C7B89E] bg-[#F8FAFC] text-[#19325A] focus:ring-indigo-300'
                          }`}
                        />
                        {isDuplicate && (
                          <span
                            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-rose-600 text-white text-[10px] font-extrabold whitespace-nowrap"
                            title="Mã câu bị trùng với thẻ khác"
                          >
                            <AlertTriangle className="w-3 h-3" />
                            <span>Trùng</span>
                          </span>
                        )}
                      </div>

                      {/* Type Dropdown */}
                      <select
                        value={isNote ? 'NOTE' : effectiveType}
                        onChange={(e) => {
                          const val = e.target.value as 'NOTE' | WorkbookQuestionType;
                          if (val === 'NOTE') {
                            onUpdateExtractedQuestion?.(globalIndex, { isNoteBlock: true });
                            return;
                          }
                          const nextPatch: Partial<WorkbookQuestion> = {
                            isNoteBlock: false,
                            type: val,
                            points: val === 'DS' ? 1 : val === 'TLN' ? 0.5 : 0.25,
                            xpConfig: getDefaultQuestionXpConfig(val),
                          };
                          if (val === 'TN') {
                            nextPatch.answerKey =
                              typeof q.answerKey === 'string' && /^[A-D]$/i.test(q.answerKey.trim())
                                ? q.answerKey.trim().toUpperCase()
                                : 'A';
                            if (!q.options || q.options.length < 4) {
                              const baseOpts =
                                q.options && q.options.length > 0
                                  ? q.options
                                  : q.subQuestions && q.subQuestions.length > 0
                                    ? q.subQuestions.map((sq) => sq.text)
                                    : [];
                              nextPatch.options = [0, 1, 2, 3].map((i) => baseOpts[i] ?? '');
                            }
                          } else if (val === 'DS') {
                            nextPatch.answerKey = Array.isArray(q.answerKey)
                              ? q.answerKey
                              : [true, false, true, false];
                            if (!q.subQuestions || q.subQuestions.length < 4) {
                              const baseSubs =
                                q.subQuestions && q.subQuestions.length > 0
                                  ? q.subQuestions
                                  : q.options && q.options.length > 0
                                    ? q.options.slice(0, 4).map((txt, sIdx) => ({
                                        id: (['a', 'b', 'c', 'd'] as const)[sIdx],
                                        text: txt.replace(/^[A-D][.)]\s*/, ''),
                                      }))
                                    : [];
                              nextPatch.subQuestions = (['a', 'b', 'c', 'd'] as const).map(
                                (id, sIdx) => ({
                                  id,
                                  text: baseSubs[sIdx]?.text ?? '',
                                })
                              );
                            }
                          } else {
                            nextPatch.answerKey =
                              typeof q.answerKey === 'string' && !/^[A-D]$/i.test(q.answerKey.trim())
                                ? q.answerKey
                                : '';
                          }
                          onUpdateExtractedQuestion?.(globalIndex, nextPatch);
                        }}
                        aria-label="Đổi loại thẻ"
                        className="px-2 py-1 rounded-md border border-[#D4C4A6] bg-white text-[10px] font-extrabold text-[#4A2611] cursor-pointer"
                      >
                        <option value="NOTE">Ghi chú/Dẫn đề</option>
                        <option value="TN">TN (A/B/C/D)</option>
                        <option value="DS">DS (Đúng/Sai)</option>
                        <option value="TLN">TLN (Đáp số)</option>
                      </select>

                      {/* Quick Answer Selector */}
                      {!isNote && effectiveType === 'TN' && (
                        <div className="inline-flex items-center gap-0.5 rounded-md bg-slate-100 p-0.5 border border-slate-200">
                          {(['A', 'B', 'C', 'D'] as const).map((ltr) => {
                            const active = tnAnswer === ltr;
                            return (
                              <button
                                key={ltr}
                                type="button"
                                onClick={() =>
                                  onUpdateExtractedQuestion?.(globalIndex, {
                                    answerKey: ltr,
                                    answerDraft: ltr,
                                    answerSource: 'manual',
                                    answerVerified: true,
                                  })
                                }
                                title={`Chọn đáp án đúng ${ltr}`}
                                className={`w-6 h-6 rounded text-[10px] font-black transition-colors cursor-pointer ${
                                  active
                                    ? isUnderlineDraft
                                      ? 'bg-sky-500 text-white ring-1 ring-sky-300'
                                      : 'bg-emerald-600 text-white shadow-2xs'
                                    : 'bg-white text-[#162B4D] hover:bg-emerald-50'
                                }`}
                              >
                                {ltr}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {!isNote && effectiveType === 'DS' && (
                        <div className="flex flex-wrap items-center gap-0.5">
                          {(['a', 'b', 'c', 'd'] as const).map((lbl, idx) => {
                            const isTrue = dsAnswerArr[idx];
                            return (
                              <button
                                key={lbl}
                                type="button"
                                onClick={() => {
                                  const next = [...dsAnswerArr];
                                  next[idx] = !isTrue;
                                  onUpdateExtractedQuestion?.(globalIndex, {
                                    answerKey: next,
                                    answerDraft: next.map((v) => (v ? 'Đ' : 'S')).join(''),
                                    answerSource: 'manual',
                                    answerVerified: true,
                                  });
                                }}
                                className={`px-1.5 py-0.5 rounded border text-[10px] font-black cursor-pointer transition-colors ${
                                  !hasDsKey
                                    ? 'bg-white border-[#D4C4A6] text-[#6B5439] hover:border-emerald-400'
                                    : isTrue
                                      ? isUnderlineDraft
                                        ? 'bg-sky-500 border-sky-500 text-white'
                                        : 'bg-emerald-600 border-emerald-600 text-white'
                                      : 'bg-rose-50 border-rose-300 text-rose-800'
                                }`}
                                title={`Bấm đổi Đ/S ý ${lbl})`}
                              >
                                {lbl}:{!hasDsKey ? '?' : isTrue ? 'Đ' : 'S'}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {!isNote && effectiveType === 'TLN' && (
                        <div className="inline-flex items-center gap-1">
                          <input
                            type="text"
                            value={tlnAnswerText || q.answerDraft || ''}
                            onChange={(e) =>
                              onUpdateExtractedQuestion?.(globalIndex, {
                                answerKey: e.target.value,
                                answerDraft: e.target.value,
                                answerSource: 'manual',
                                answerVerified: Boolean(e.target.value.trim()),
                              })
                            }
                            placeholder="Đáp số..."
                            className={`w-[92px] px-2 py-1 rounded-md border text-[10px] font-bold tabular-nums focus:outline-none ${
                              isUnderlineDraft
                                ? 'border-dashed border-sky-500 bg-sky-50 text-sky-950'
                                : tlnAnswerText
                                  ? 'border-emerald-500 bg-emerald-50 text-emerald-950'
                                  : 'border-[#D4C4A6] bg-white text-[#162B4D]'
                            }`}
                          />
                        </div>
                      )}

                      {/* Answer Verification Status Badge */}
                      {isUnderlineDraft && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateExtractedQuestion?.(globalIndex, {
                              answerVerified: true,
                              ...(effectiveType === 'TLN' && !tlnAnswerText && q.answerDraft
                                ? { answerKey: q.answerDraft }
                                : {}),
                            })
                          }
                          title="Đáp án tạm đọc từ gạch chân — bấm để xác nhận"
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-sky-100 hover:bg-emerald-100 border border-sky-300 hover:border-emerald-400 text-sky-900 hover:text-emerald-900 text-[10px] font-extrabold cursor-pointer whitespace-nowrap transition-colors"
                        >
                          <span>Gạch chân · Nháp</span>
                          <span className="underline">✓ Chốt</span>
                        </button>
                      )}
                      {isMissingAnswer && (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-amber-100 border border-amber-300 text-amber-900 text-[10px] font-extrabold whitespace-nowrap">
                          Thiếu ĐA
                        </span>
                      )}
                      {!isUnderlineDraft && isVerifiedAnswer && q.answerSource === 'csv' && (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-300 text-emerald-800 text-[10px] font-extrabold whitespace-nowrap">
                          CSV ✓
                        </span>
                      )}

                      {/* Quick single-number XP override (strictly decoupled from grading/competency) */}
                      {!isNote && (() => {
                        const xpCfg = resolveQuestionXpConfig(effectiveType, q.xpConfig);
                        return (
                          <div className="inline-flex items-center gap-1 rounded-md border border-amber-300/90 bg-amber-50/80 px-1.5 py-0.5">
                            <span
                              className="text-[10px] font-black text-amber-900"
                              title={`XP mặc định (${effectiveType}: ${getDefaultQuestionXpConfig(effectiveType).baseXp} XP) · Làm lại ×${xpCfg.retryMultiplier} · Vá hổng +${xpCfg.remediationBonusXp} · Tối đa ${xpCfg.maxXpPerQuestion}`}
                            >
                              XP
                            </span>
                            <input
                              type="number"
                              min={0}
                              max={200}
                              step={1}
                              value={xpCfg.baseXp}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                onUpdateExtractedQuestion?.(globalIndex, {
                                  xpConfig: buildOverriddenXpConfig(
                                    effectiveType,
                                    q.xpConfig,
                                    Number.isFinite(val) ? val : 0
                                  ),
                                });
                              }}
                              aria-label={`Cấu hình XP cho ${q.id}`}
                              title="Ghi đè XP cơ bản cho câu này"
                              className="w-[44px] px-1 py-0.5 rounded border border-amber-300 bg-white text-[10px] font-black text-[#162B4D] tabular-nums text-center focus:outline-none focus:ring-1 focus:ring-amber-400"
                            />
                            {effectiveType === 'DS' && (
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateExtractedQuestion?.(globalIndex, {
                                    xpConfig: {
                                      ...xpCfg,
                                      awardOnPartialDs: !xpCfg.awardOnPartialDs,
                                    },
                                  })
                                }
                                title="Bật/tắt chia XP theo số ý đúng cho câu Đúng/Sai"
                                className={`px-1 py-0.5 rounded text-[9px] font-extrabold cursor-pointer transition-colors whitespace-nowrap ${
                                  xpCfg.awardOnPartialDs
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-white border border-amber-300 text-amber-900'
                                }`}
                              >
                                {xpCfg.awardOnPartialDs ? 'Chia ý' : 'Cả câu'}
                              </button>
                            )}
                          </div>
                        );
                      })()}

                      {/* Merge / Promote / Delete Actions */}
                      <div className="ml-auto inline-flex items-center gap-1">
                        {onPromoteQuestionToBanner && (isNote || globalIndex === 0) && (
                          <button
                            type="button"
                            onClick={() => onPromoteQuestionToBanner(globalIndex)}
                            title="Chuyển đoạn này lên banner đầu trang"
                            className="inline-flex items-center gap-0.5 px-1.5 py-1 rounded-md border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-[10px] font-bold cursor-pointer whitespace-nowrap"
                          >
                            <ArrowUpToLine className="w-3 h-3" />
                            <span>Banner</span>
                          </button>
                        )}
                        {onMergeExtractedQuestionWithPrev && globalIndex > 0 && (
                          <button
                            type="button"
                            onClick={() => onMergeExtractedQuestionWithPrev(globalIndex)}
                            title="Gộp thẻ này vào thẻ ngay phía trên"
                            className="inline-flex items-center gap-0.5 px-1.5 py-1 rounded-md border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-[10px] font-bold cursor-pointer whitespace-nowrap"
                          >
                            <Merge className="w-3 h-3" />
                            <span>Gộp</span>
                          </button>
                        )}
                        {onDeleteExtractedQuestion && (
                          <button
                            type="button"
                            onClick={() => onDeleteExtractedQuestion(globalIndex)}
                            title="Xóa thẻ này"
                            className="inline-flex items-center gap-0.5 px-1.5 py-1 rounded-md border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[10px] font-bold cursor-pointer whitespace-nowrap"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Xóa</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[11px] font-black ${
                          isNote
                            ? 'bg-amber-200 text-amber-950'
                            : isTetTheme
                              ? 'bg-[#B91C1C] text-[#FEF3C7]'
                              : 'bg-[#19325A] text-white'
                        }`}
                      >
                        {isNote ? 'Ghi chú / Dẫn đề' : q.id}
                      </span>
                      <span className="text-[10px] font-bold text-[#6B5439] uppercase">
                        {isNote
                          ? 'Chỉ xem'
                          : effectiveType === 'DS'
                            ? 'Đúng / Sai'
                            : effectiveType === 'TLN'
                              ? 'Tự luận'
                              : 'Trắc nghiệm'}
                      </span>
                    </div>
                  )}

                  {/* Question Prompt (editable directly in Teacher Draft/Preview) */}
                  {isInlineEditable ? (
                    <textarea
                      rows={isNote ? 2 : 2}
                      value={q.prompt}
                      onChange={(e) =>
                        onUpdateExtractedQuestion?.(globalIndex, { prompt: e.target.value })
                      }
                      placeholder={isNote ? 'Nhập nội dung ghi chú / dẫn đề...' : `Nhập đề bài cho ${q.id}...`}
                      className="w-full rounded-lg border border-[#D8C5A2] bg-white/95 px-2.5 py-1.5 text-xs sm:text-[13px] leading-relaxed text-[#162B4D] font-medium focus:outline-none focus:ring-2 focus:ring-indigo-300 resize-y"
                    />
                  ) : (
                    <div className="text-xs sm:text-[13px] leading-relaxed text-[#162B4D] font-medium">
                      <MathText text={isNote ? q.prompt : resolvedQ.displayPrompt} />
                    </div>
                  )}

                  {/* Illustration Image (compact max-h-44 object-contain) */}
                  {imgSrc && (
                    <div className="relative inline-block max-w-full">
                      <img
                        src={imgSrc}
                        alt={`Hình ${q.id}`}
                        className="max-h-44 w-auto max-w-full rounded-lg border border-[#E5D5B8] bg-white object-contain"
                      />
                      {onZoomPageImage && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onZoomPageImage(imgSrc, `Hình câu ${q.id}`);
                          }}
                          className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#EEF2F9] text-[#1D4ED8] text-[10px] font-bold cursor-pointer"
                        >
                          <ZoomIn className="w-3 h-3" />
                          <span>Phóng to hình</span>
                        </button>
                      )}
                    </div>
                  )}

                  {/* MCQ Options — always keep all 4 slots A/B/C/D visible even when empty */}
                  {!isNote && effectiveType === 'TN' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] text-[#3B2F23]">
                      {(['A', 'B', 'C', 'D'] as const).map((letter, optIdx) => {
                        const rawOpt = resolvedQ.options[optIdx] ?? '';
                        const cleanOptText = rawOpt.replace(/^[A-D][.)]\s*/i, '');
                        const isEmptyOpt = !cleanOptText.trim();
                        const isCorrectOpt = isInlineEditable && tnAnswer === letter;
                        if (isInlineEditable) {
                          return (
                            <div
                              key={letter}
                              className={`rounded-lg px-2 py-1.5 border flex items-center gap-1.5 transition-colors ${
                                isCorrectOpt
                                  ? isUnderlineDraft
                                    ? 'bg-sky-50 border-dashed border-sky-500 text-sky-950'
                                    : 'bg-emerald-50 border-emerald-500 text-emerald-950'
                                  : isEmptyOpt
                                    ? 'bg-amber-50/70 border-dashed border-amber-400'
                                    : 'bg-[#FAF5EA] border-[#E0D2B8]'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateExtractedQuestion?.(globalIndex, {
                                    answerKey: letter,
                                    answerDraft: letter,
                                    answerSource: 'manual',
                                    answerVerified: true,
                                  })
                                }
                                title={`Chọn ${letter} là đáp án đúng`}
                                className={`w-6 h-6 rounded text-[10px] font-black shrink-0 cursor-pointer transition-colors ${
                                  isCorrectOpt
                                    ? isUnderlineDraft
                                      ? 'bg-sky-500 text-white'
                                      : 'bg-emerald-600 text-white'
                                    : 'bg-white border border-[#D4C4A6] text-[#162B4D] hover:bg-emerald-50'
                                }`}
                              >
                                {letter}
                              </button>
                              <input
                                type="text"
                                value={cleanOptText}
                                onChange={(e) => {
                                  const nextOpts = [0, 1, 2, 3].map((i) =>
                                    (q.options?.[i] ?? '').replace(/^[A-D][.)]\s*/i, '')
                                  );
                                  nextOpts[optIdx] = e.target.value;
                                  onUpdateExtractedQuestion?.(globalIndex, { options: nextOpts });
                                }}
                                placeholder={`Nhập phương án ${letter}...`}
                                aria-label={`Nội dung phương án ${letter} của ${q.id}`}
                                className="min-w-0 flex-1 bg-transparent text-[11px] font-medium text-[#162B4D] placeholder:text-amber-700/70 focus:outline-none focus:bg-white focus:px-1 rounded"
                              />
                              {isCorrectOpt && isUnderlineDraft && (
                                <span className="text-[9px] font-black text-sky-700 uppercase shrink-0">
                                  nháp
                                </span>
                              )}
                            </div>
                          );
                        }
                        return (
                          <div
                            key={letter}
                            className="rounded-lg px-2.5 py-1.5 border bg-[#FAF5EA] border-[#E8DCC6]"
                          >
                            <strong className="mr-1">{letter}.</strong>
                            {isEmptyOpt ? (
                              <span className="italic text-[#8A7557]">
                                (Chưa có chữ — đối chiếu phiếu gốc)
                              </span>
                            ) : (
                              <MathText text={cleanOptText} inline />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* True/False Sub-Statements (always keep a/b/c/d slots editable in draft mode) */}
                  {!isNote && effectiveType === 'DS' && (
                    <div className="space-y-1 text-[11px] text-[#3B2F23]">
                      {(['a', 'b', 'c', 'd'] as const).map((subId, sIdx) => {
                        const existingSq =
                          resolvedQ.subQuestions.find((sq) => sq.id === subId) ||
                          resolvedQ.subQuestions[sIdx];
                        const sqText = existingSq?.text ?? '';
                        const isTrue = dsAnswerArr[sIdx];
                        return (
                          <div
                            key={subId}
                            className={`rounded-lg px-2.5 py-1.5 flex items-start justify-between gap-2 border ${
                              hasDsKey && isTrue && isUnderlineDraft
                                ? 'bg-sky-50/80 border-dashed border-sky-300'
                                : !sqText.trim() && isInlineEditable
                                  ? 'bg-amber-50/70 border-dashed border-amber-400'
                                  : 'bg-[#FAF5EA] border-transparent'
                            }`}
                          >
                            <div className="min-w-0 flex-1 flex items-center gap-1.5">
                              <strong className="shrink-0">{subId})</strong>
                              {isInlineEditable ? (
                                <input
                                  type="text"
                                  value={sqText}
                                  onChange={(e) => {
                                    const nextSubs = (['a', 'b', 'c', 'd'] as const).map(
                                      (id, i) => ({
                                        id,
                                        text:
                                          i === sIdx
                                            ? e.target.value
                                            : q.subQuestions?.find((x) => x.id === id)?.text ??
                                              resolvedQ.subQuestions[i]?.text ??
                                              '',
                                      })
                                    );
                                    onUpdateExtractedQuestion?.(globalIndex, {
                                      subQuestions: nextSubs,
                                    });
                                  }}
                                  placeholder={`Nhập mệnh đề ${subId}...`}
                                  className="min-w-0 flex-1 bg-transparent text-[11px] text-[#162B4D] placeholder:text-amber-700/70 focus:outline-none focus:bg-white focus:px-1 rounded"
                                />
                              ) : sqText.trim() ? (
                                <MathText text={sqText} inline />
                              ) : (
                                <span className="italic text-[#8A7557]">
                                  (Chưa có chữ — đối chiếu phiếu gốc)
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1 shrink-0 text-[10px] font-black">
                              <button
                                type="button"
                                disabled={!isInlineEditable}
                                onClick={
                                  isInlineEditable
                                    ? () => {
                                        const next = [...dsAnswerArr];
                                        next[sIdx] = true;
                                        onUpdateExtractedQuestion?.(globalIndex, {
                                          answerKey: next,
                                          answerDraft: next.map((v) => (v ? 'Đ' : 'S')).join(''),
                                          answerSource: 'manual',
                                          answerVerified: true,
                                        });
                                      }
                                    : undefined
                                }
                                className={`px-1.5 py-0.5 rounded border ${
                                  isInlineEditable && hasDsKey && isTrue
                                    ? isUnderlineDraft
                                      ? 'bg-sky-500 border-sky-500 text-white cursor-pointer'
                                      : 'bg-emerald-600 border-emerald-600 text-white cursor-pointer'
                                    : 'border-[#D8C5A2] bg-white text-[#6B5439]'
                                } ${isInlineEditable ? 'cursor-pointer' : ''}`}
                              >
                                Đ
                              </button>
                              <button
                                type="button"
                                disabled={!isInlineEditable}
                                onClick={
                                  isInlineEditable
                                    ? () => {
                                        const next = [...dsAnswerArr];
                                        next[sIdx] = false;
                                        onUpdateExtractedQuestion?.(globalIndex, {
                                          answerKey: next,
                                          answerDraft: next.map((v) => (v ? 'Đ' : 'S')).join(''),
                                          answerSource: 'manual',
                                          answerVerified: true,
                                        });
                                      }
                                    : undefined
                                }
                                className={`px-1.5 py-0.5 rounded border ${
                                  isInlineEditable && hasDsKey && !isTrue
                                    ? 'bg-rose-600 border-rose-600 text-white cursor-pointer'
                                    : 'border-[#D8C5A2] bg-white text-[#6B5439]'
                                } ${isInlineEditable ? 'cursor-pointer' : ''}`}
                              >
                                S
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Reserve subtle space only when interactive pins are overlaid */}
                  {pagePins.length > 0 && <div className="hidden md:block h-10" aria-hidden="true" />}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center bg-[#FAF6EC] text-xs text-[#6B5439]">
            <FileText className="w-8 h-8 opacity-55" />
            <div className="font-bold">
              {renderError || 'Chưa nạp file PDF/DOCX đề — hãy bấm "Tải PDF đề", "Nạp DOCX" hoặc dán URL PDF.'}
            </div>
            {role === 'teacher' && activeTool !== 'select' && (
              <div className="text-[11px] text-[#1D4ED8] font-semibold">
                Vẫn có thể bấm vào khung trang để thử đặt ô ghim theo tọa độ %.
              </div>
            )}
          </div>
        )}

        {/* Overlay Pins (desktop/tablet >= 768px in student mode, all sizes in teacher mode) */}
        <div
          className={`absolute inset-0 ${
            role === 'student' ? 'hidden md:block pointer-events-none' : 'pointer-events-none'
          }`}
        >
          {pagePins.map((pin) => {
            const effectivePinType = resolveEffectivePinType(pin);
            const normalizedPin =
              effectivePinType === pin.type ? pin : { ...pin, type: effectivePinType };
            const isSelected = selectedPinId === pin.pinId;
            const rec = studentAnswers[pin.pinId] || studentAnswers[pin.questionCode];
            const grade =
              role === 'student'
                ? gradeInteractivePin(normalizedPin, rec, partAnswerKey)
                : null;

            if (role === 'teacher') {
              const typeBadge =
                effectivePinType === 'circle_abcd'
                  ? 'TN'
                  : effectivePinType === 'box_tf'
                    ? 'Đ/S'
                    : 'Tự luận';
              const keyLabel = formatPinAnswerKey(effectivePinType, pin.answerKey);

              return (
                <div
                  key={pin.pinId}
                  onPointerDown={(e) => startDrag(e, pin, 'move')}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectPin?.(pin.pinId);
                  }}
                  style={{
                    left: `${pin.xPct}%`,
                    top: `${pin.yPct}%`,
                    width: `${pin.wPct}%`,
                    height: `${pin.hPct}%`,
                  }}
                  className={`pointer-events-auto absolute rounded-lg border-2 flex flex-col justify-between p-1 cursor-move transition-shadow ${
                    isSelected
                      ? 'border-indigo-600 bg-indigo-500/20 ring-2 ring-indigo-500/50 z-20'
                      : 'border-amber-500/90 bg-amber-300/25 hover:bg-amber-300/35 z-10'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 text-[10px] font-black leading-none">
                    <span className="px-1 py-0.5 rounded bg-[#19325A] text-white truncate">
                      <Move className="w-2.5 h-2.5 inline mr-0.5" />
                      {pin.questionCode} · {typeBadge}
                    </span>
                    {onDeletePin && isSelected && (
                      <button
                        type="button"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeletePin(pin.pinId);
                        }}
                        aria-label="Xóa ô ghim"
                        className="p-0.5 rounded bg-rose-600 text-white cursor-pointer"
                      >
                        <Trash2 className="w-2.5 h-2.5" />
                      </button>
                    )}
                  </div>

                  {keyLabel && (
                    <div className="text-[10px] font-extrabold text-emerald-950 bg-white/85 px-1 rounded w-fit max-w-full truncate">
                      ĐA: {keyLabel}
                    </div>
                  )}

                  {/* Bottom-right Resize Handle */}
                  <div
                    onPointerDown={(e) => startDrag(e, pin, 'resize')}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    title="Kéo để thay đổi kích thước ô"
                    className="absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 rounded-full bg-indigo-700 border-2 border-white shadow cursor-nwse-resize"
                  />
                </div>
              );
            }

            // Student Interactive Pin Overlay on PDF Page (Desktop/Tablet)
            return (
              <div
                key={pin.pinId}
                style={{
                  left: `${pin.xPct}%`,
                  top: `${pin.yPct}%`,
                  width: `${pin.wPct}%`,
                  minHeight: `${pin.hPct}%`,
                }}
                className={`pointer-events-auto absolute rounded-lg border px-1.5 py-1 shadow-sm backdrop-blur-[1px] flex flex-col justify-center gap-1 ${
                  showComparison && grade
                    ? grade.isCorrect
                      ? 'border-emerald-600 bg-emerald-50/92'
                      : grade.isPartial
                        ? 'border-amber-500 bg-amber-50/92'
                        : grade.needsTeacherReview
                          ? 'border-sky-500 bg-sky-50/92'
                          : 'border-rose-500 bg-rose-50/92'
                    : 'border-[#1D4ED8]/60 bg-[#FFFDF7]/92'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-[10px] font-black text-[#19325A]">
                  <span className="truncate">{pin.questionCode}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    {showComparison && grade && (
                      <span
                        className={`px-1 rounded text-[9px] font-black text-white ${
                          grade.isCorrect
                            ? 'bg-emerald-600'
                            : grade.isPartial
                              ? 'bg-amber-500'
                              : grade.needsTeacherReview
                                ? 'bg-sky-600'
                                : 'bg-rose-600'
                        }`}
                      >
                        {grade.isCorrect
                          ? 'ĐÚNG'
                          : grade.isPartial
                            ? '1 PHẦN'
                            : grade.needsTeacherReview
                              ? 'GV CHẤM'
                              : 'SAI'}
                      </span>
                    )}
                    {onAskTeacher && (
                      <button
                        type="button"
                        onClick={() => onAskTeacher(pin)}
                        className="px-1 py-0.5 rounded bg-indigo-100 hover:bg-indigo-200 text-indigo-800 text-[9px] font-bold cursor-pointer"
                        title="Hỏi giáo viên câu này"
                      >
                        Hỏi GV
                      </button>
                    )}
                  </div>
                </div>

                {effectivePinType === 'circle_abcd' && (
                  <div className="grid grid-cols-4 gap-1">
                    {(['A', 'B', 'C', 'D'] as const).map((letter) => {
                      const sel = (rec?.selectedOption || '').toUpperCase() === letter;
                      const isKey =
                        showComparison &&
                        typeof (pin.answerKey ?? partAnswerKey?.[pin.questionCode]) === 'string' &&
                        String(pin.answerKey ?? partAnswerKey?.[pin.questionCode])
                          .trim()
                          .toUpperCase() === letter;
                      return (
                        <button
                          key={letter}
                          type="button"
                          disabled={isLocked}
                          onClick={() =>
                            onStudentUpdatePin?.(normalizedPin, { selectedOption: letter })
                          }
                          className={`h-6 rounded-full border text-[11px] font-black transition-colors ${
                            isLocked ? 'cursor-not-allowed' : 'cursor-pointer'
                          } ${
                            sel
                              ? showComparison && grade && !grade.isCorrect
                                ? 'bg-rose-600 border-rose-600 text-white'
                                : 'bg-[#19325A] border-[#19325A] text-white'
                              : isKey
                                ? 'bg-emerald-100 border-emerald-600 text-emerald-900'
                                : 'bg-white border-[#B9A789] text-[#162B4D] hover:border-[#1D4ED8]'
                          }`}
                        >
                          {letter}
                        </button>
                      );
                    })}
                  </div>
                )}

                {effectivePinType === 'box_tf' && (
                  <div className="grid grid-cols-1 gap-0.5 text-[10px]">
                    {(['a', 'b', 'c', 'd'] as const).map((lbl, idx) => {
                      const tfArr = rec?.tfAnswers || [null, null, null, null];
                      const val = tfArr[idx];
                      const toggle = (choice: boolean) => {
                        if (isLocked) return;
                        const next = [...tfArr];
                        while (next.length < 4) next.push(null);
                        next[idx] = choice;
                        onStudentUpdatePin?.(pin, { tfAnswers: next });
                      };
                      return (
                        <div
                          key={lbl}
                          className="flex items-center justify-between gap-0.5 bg-white/90 rounded px-1 py-0.5 border border-[#E2D4BA]"
                        >
                          <span className="font-black text-[#19325A]">{lbl})</span>
                          <div className="flex items-center gap-0.5">
                            <button
                              type="button"
                              disabled={isLocked}
                              onClick={() => toggle(true)}
                              className={`px-1 rounded font-black cursor-pointer ${
                                val === true
                                  ? 'bg-[#1D4ED8] text-white'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              Đ
                            </button>
                            <button
                              type="button"
                              disabled={isLocked}
                              onClick={() => toggle(false)}
                              className={`px-1 rounded font-black cursor-pointer ${
                                val === false
                                  ? 'bg-rose-600 text-white'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              S
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {effectivePinType === 'work_photo' && (
                  <div className="flex flex-wrap items-center gap-1">
                    {!isLocked && onTriggerWorkPhoto && (
                      <button
                        type="button"
                        disabled={uploadingPinId === pin.pinId}
                        onClick={() => onTriggerWorkPhoto(pin)}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold cursor-pointer"
                      >
                        {uploadingPinId === pin.pinId ? (
                          <Loader2 className="w-2.5 h-2.5 animate-spin" />
                        ) : (
                          <Camera className="w-2.5 h-2.5" />
                        )}
                        <span>{rec?.imageUrl ? 'Đổi ảnh' : 'Ảnh bài làm'}</span>
                      </button>
                    )}
                    {rec?.imageUrl && onZoomPageImage && (
                      <button
                        type="button"
                        onClick={() =>
                          onZoomPageImage(rec.imageUrl!, `Bài làm ${pin.questionCode}`)
                        }
                        className="inline-flex items-center gap-0.5 px-1 py-0.5 rounded bg-blue-50 text-blue-800 text-[10px] font-bold cursor-pointer"
                      >
                        <ImageIcon className="w-2.5 h-2.5" />
                        <span>Xem</span>
                      </button>
                    )}
                    <input
                      type="text"
                      disabled={isLocked}
                      value={rec?.textAnswer || ''}
                      onChange={(e) =>
                        onStudentUpdatePin?.(pin, { textAnswer: e.target.value })
                      }
                      placeholder="Đáp số..."
                      className="flex-1 min-w-[60px] px-1.5 py-0.5 rounded border border-[#C7B89E] bg-white text-[10px] font-bold text-[#162B4D] tabular-nums"
                    />
                  </div>
                )}

                {showComparison && grade && !grade.isCorrect && (
                  <div className="text-[9px] font-extrabold text-emerald-900 bg-emerald-100/90 px-1 rounded truncate">
                    ĐA: <MathText text={grade.formattedCorrect} inline />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Responsive Student Interactive List Below PDF (Always crisp & >=44px touch targets on Mobile < 768px, also helpful summary on Desktop) */}
      {role === 'student' && pagePins.length > 0 && (
        <div className="space-y-2.5 pt-1 md:hidden">
          {pagePins.map((pin) => {
            const effectivePinType = resolveEffectivePinType(pin);
            const normalizedPin =
              effectivePinType === pin.type ? pin : { ...pin, type: effectivePinType };
            const rec = studentAnswers[pin.pinId] || studentAnswers[pin.questionCode];
            const grade = gradeInteractivePin(normalizedPin, rec, partAnswerKey);
            return (
              <div
                key={`mob-${pin.pinId}`}
                className={`rounded-xl border p-3 space-y-2.5 bg-white shadow-xs ${
                  showComparison
                    ? grade.isCorrect
                      ? 'border-emerald-400 bg-emerald-50/40'
                      : grade.isPartial
                        ? 'border-amber-400 bg-amber-50/40'
                        : 'border-rose-300 bg-rose-50/35'
                    : 'border-[#DFCFAF]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-md bg-[#FEF08A] border border-[#CA8A04] text-[#422006] text-xs font-black">
                      {pin.questionCode}
                    </span>
                    <span className="text-xs font-bold text-[#5B4B3A] tabular-nums">
                      Trang {pin.page}
                    </span>
                    {isLocked && <Lock className="w-3.5 h-3.5 text-slate-500" />}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {showComparison && (
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-black text-white ${
                          grade.isCorrect
                            ? 'bg-emerald-600'
                            : grade.isPartial
                              ? 'bg-amber-500'
                              : grade.needsTeacherReview
                                ? 'bg-sky-600'
                                : 'bg-rose-600'
                        }`}
                      >
                        {grade.isCorrect ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <XCircle className="w-3 h-3" />
                        )}
                        <span>
                          {grade.isCorrect
                            ? 'ĐÚNG'
                            : grade.isPartial
                              ? 'ĐÚNG 1 PHẦN'
                              : grade.needsTeacherReview
                                ? 'CHỜ GV CHẤM'
                                : 'SAI'}
                        </span>
                      </span>
                    )}
                    {onAskTeacher && (
                      <button
                        type="button"
                        onClick={() => onAskTeacher(pin)}
                        className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-bold cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Hỏi GV</span>
                      </button>
                    )}
                  </div>
                </div>

                {effectivePinType === 'circle_abcd' && (
                  <div className="grid grid-cols-4 gap-2">
                    {(['A', 'B', 'C', 'D'] as const).map((letter) => {
                      const sel = (rec?.selectedOption || '').toUpperCase() === letter;
                      return (
                        <button
                          key={letter}
                          type="button"
                          disabled={isLocked}
                          onClick={() =>
                            onStudentUpdatePin?.(normalizedPin, { selectedOption: letter })
                          }
                          className={`min-h-[44px] rounded-xl border text-base font-black transition-colors ${
                            sel
                              ? showComparison && !grade.isCorrect
                                ? 'bg-rose-600 border-rose-600 text-white'
                                : 'bg-[#19325A] border-[#19325A] text-white'
                              : 'bg-[#FFFDF7] border-[#D6C7AC] text-[#162B4D]'
                          }`}
                        >
                          {letter}
                        </button>
                      );
                    })}
                  </div>
                )}

                {effectivePinType === 'box_tf' && (
                  <div className="grid grid-cols-1 gap-2">
                    {(['a', 'b', 'c', 'd'] as const).map((lbl, idx) => {
                      const tfArr = rec?.tfAnswers || [null, null, null, null];
                      const val = tfArr[idx];
                      const toggle = (choice: boolean) => {
                        if (isLocked) return;
                        const next = [...tfArr];
                        while (next.length < 4) next.push(null);
                        next[idx] = choice;
                        onStudentUpdatePin?.(normalizedPin, { tfAnswers: next });
                      };
                      return (
                        <div
                          key={lbl}
                          className="flex items-center justify-between gap-2 rounded-xl border border-[#E2D4BA] bg-[#FFFDF7] px-3 py-1.5"
                        >
                          <span className="text-sm font-black text-[#19325A]">Ý {lbl})</span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={isLocked}
                              onClick={() => toggle(true)}
                              className={`min-h-[44px] min-w-[64px] px-3 rounded-xl border text-sm font-black ${
                                val === true
                                  ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                                  : 'bg-white border-[#D6C7AC] text-[#162B4D]'
                              }`}
                            >
                              Đúng
                            </button>
                            <button
                              type="button"
                              disabled={isLocked}
                              onClick={() => toggle(false)}
                              className={`min-h-[44px] min-w-[64px] px-3 rounded-xl border text-sm font-black ${
                                val === false
                                  ? 'bg-rose-600 border-rose-600 text-white'
                                  : 'bg-white border-[#D6C7AC] text-[#162B4D]'
                              }`}
                            >
                              Sai
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {effectivePinType === 'work_photo' && (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {!isLocked && onTriggerWorkPhoto && (
                        <button
                          type="button"
                          disabled={uploadingPinId === pin.pinId}
                          onClick={() => onTriggerWorkPhoto(normalizedPin)}
                          className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer"
                        >
                          {uploadingPinId === pin.pinId ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Camera className="w-4 h-4" />
                          )}
                          <span>{rec?.imageUrl ? 'Đổi ảnh bài làm' : 'Tải ảnh bài làm'}</span>
                        </button>
                      )}
                      {rec?.imageUrl && onZoomPageImage && (
                        <button
                          type="button"
                          onClick={() =>
                            onZoomPageImage(rec.imageUrl!, `Bài làm ${pin.questionCode}`)
                          }
                          className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-xs font-bold cursor-pointer"
                        >
                          <ImageIcon className="w-4 h-4" />
                          <span>Phóng to ảnh bài làm</span>
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      disabled={isLocked}
                      value={rec?.textAnswer || ''}
                      onChange={(e) =>
                        onStudentUpdatePin?.(normalizedPin, { textAnswer: e.target.value })
                      }
                      placeholder="Nhập đáp số phụ (tùy chọn)..."
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#C7B89E] bg-white text-sm font-bold text-[#162B4D] tabular-nums"
                    />
                  </div>
                )}

                {showComparison && (
                  <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs font-extrabold text-emerald-950">
                    Đáp án đúng:{' '}
                    <span className="tabular-nums">
                      <MathText text={grade.formattedCorrect} inline />
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
