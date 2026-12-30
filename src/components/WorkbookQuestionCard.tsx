import {
  ArrowRight,
  Camera,
  CheckCircle2,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Loader2,
  Lock,
  MessageSquare,
  Save,
  Sparkles,
  XCircle,
  ZoomIn,
} from 'lucide-react';
import { useState } from 'react';
import { isRemoteHttpUrl } from '../services/driveUploadService';
import type {
  WorkbookAnswerRecord,
  WorkbookAssignmentMode,
  WorkbookQuestion,
} from '../types';
import {
  parseOptionLetterSet,
  type WorkbookResponseInput,
} from '../utils/workbookGrading';
import {
  formatExplanationSummary,
  resolveQuestionExplanation,
} from '../utils/workbookExplanation';
import {
  questionReferencesFigure,
  resolveWorkbookQuestionImages,
} from '../utils/workbookImages';
import { MathText } from './MathText';

interface WorkbookQuestionCardProps {
  question: WorkbookQuestion;
  displayIndex: number;
  totalScopedCount: number;
  draft: WorkbookResponseInput | undefined;
  savedRecord: WorkbookAnswerRecord | undefined;
  isLocked: boolean;
  isSubmittedLocked: boolean;
  canRevealCorrectness: boolean;
  showComparisonFeedback: boolean;
  effectiveMode: WorkbookAssignmentMode;
  requireWorkImageForTLN?: boolean;
  isSaving: boolean;
  isUploadingPhoto: boolean;
  lessonLockReason?: string | null;
  onOpenRoadmap?: () => void;
  onJumpToPdfPage: (page: number) => void;
  onUpdateDraft: (questionId: string, patch: Partial<WorkbookResponseInput>) => void;
  onSaveSingle: (question: WorkbookQuestion) => void;
  onTriggerPhotoUpload: (question: WorkbookQuestion) => void;
  onZoomImage: (url: string) => void;
  onAskTeacher?: (question: WorkbookQuestion) => void;
  hideScore?: boolean;
  hideSingleGradeButton?: boolean;
  questionImagesMap?: Record<string, string> | null;
}

export function resolveEffectiveWorkbookQuestion(question: WorkbookQuestion): {
  effectiveType: WorkbookQuestion['type'];
  displayPrompt: string;
  options: string[];
  subQuestions: { id: 'a' | 'b' | 'c' | 'd'; text: string }[];
} {
  const letters = ['a', 'b', 'c', 'd'] as const;
  const rawPrompt = String(question.prompt || '');
  const rawSubs = question.subQuestions || [];
  const rawOpts = question.options || [];

  const hasDsPromptClue =
    /đúng\s*(?:hay|hoặc|\/)\s*sai|phát biểu[\s\S]{0,60}(?:đúng|sai)|mệnh đề[\s\S]{0,60}(?:đúng|sai)|chọn\s*đ\/s/i.test(
      rawPrompt
    );

  // Extract inline/multiline a) b) c) d) statements from prompt when subQuestions are missing
  let extractedSubs: { id: 'a' | 'b' | 'c' | 'd'; text: string }[] = [];
  let cleanedPrompt = rawPrompt;
  if (rawSubs.length < 2 && /(?:^|\n)\s*a[.)]\s+/m.test(rawPrompt)) {
    const found: { id: 'a' | 'b' | 'c' | 'd'; text: string }[] = [];
    const kept: string[] = [];
    rawPrompt.split(/\r?\n/).forEach((line) => {
      const m = line.trim().match(/^([a-d])[.)]\s+(.+)$/);
      if (m) {
        found.push({ id: m[1] as 'a' | 'b' | 'c' | 'd', text: m[2].trim() });
      } else {
        kept.push(line);
      }
    });
    if (found.length >= 2) {
      extractedSubs = found.slice(0, 4);
      cleanedPrompt = kept.join('\n').trim() || rawPrompt;
    }
  }

  const isDs =
    question.type === 'DS' ||
    Array.isArray(question.answerKey) ||
    rawSubs.length >= 2 ||
    extractedSubs.length >= 2 ||
    (hasDsPromptClue && rawOpts.length >= 2);

  if (isDs) {
    const subQuestions =
      rawSubs.length >= 2
        ? rawSubs.slice(0, 4)
        : extractedSubs.length >= 2
          ? extractedSubs
          : rawOpts.slice(0, 4).map((opt, idx) => ({
              id: letters[idx],
              text: opt.replace(/^[a-dA-D][.)]\s*/, '').trim(),
            }));
    return {
      effectiveType: 'DS',
      displayPrompt: cleanedPrompt,
      options: [],
      subQuestions,
    };
  }

  return {
    effectiveType: question.type,
    displayPrompt: rawPrompt,
    options: rawOpts,
    subQuestions: rawSubs,
  };
}

export function formatWorkbookCorrectAnswer(question: WorkbookQuestion): string {
  const { effectiveType } = resolveEffectiveWorkbookQuestion(question);
  if (effectiveType === 'TN') {
    const raw = typeof question.answerKey === 'string' ? question.answerKey.trim() : '';
    if (!raw || raw.toUpperCase() === 'PENDING') {
      return 'Đang chờ GV công bố';
    }
    return raw.toUpperCase();
  }
  if (effectiveType === 'DS') {
    const arr = Array.isArray(question.answerKey) ? question.answerKey : [];
    if (arr.length === 0) return 'Đang chờ GV công bố';
    return arr
      .slice(0, 4)
      .map((val, idx) => `${['a', 'b', 'c', 'd'][idx]}) ${val ? 'Đ' : 'S'}`)
      .join(' · ');
  }
  const raw = typeof question.answerKey === 'string' ? question.answerKey.trim() : '';
  if (!raw || raw.toUpperCase() === 'PENDING') {
    return 'GV chấm theo bài làm';
  }
  return question.unit && !raw.includes(question.unit)
    ? `${raw} ${question.unit}`
    : raw;
}

export function getWorkbookShortReason(question: WorkbookQuestion): string {
  const detail = resolveQuestionExplanation(question);
  return formatExplanationSummary(detail);
}

export function WorkbookQuestionCard({
  question,
  displayIndex,
  totalScopedCount,
  draft,
  savedRecord,
  isLocked,
  isSubmittedLocked,
  canRevealCorrectness,
  showComparisonFeedback,
  effectiveMode,
  requireWorkImageForTLN = false,
  isSaving,
  isUploadingPhoto,
  lessonLockReason,
  onOpenRoadmap,
  onJumpToPdfPage,
  onUpdateDraft,
  onSaveSingle,
  onTriggerPhotoUpload,
  onZoomImage,
  onAskTeacher,
  hideScore = false,
  hideSingleGradeButton = false,
  questionImagesMap,
}: WorkbookQuestionCardProps) {
  const [failedImageUrls, setFailedImageUrls] = useState<Record<string, boolean>>({});
  const resolvedQ = resolveEffectiveWorkbookQuestion(question);
  const effectiveType = resolvedQ.effectiveType;

  if (lessonLockReason) {
    return (
      <article className="rounded-xl bg-[#F3EFE6]/90 border border-dashed border-[#D2C2A6] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-white border border-[#D8CCB8] flex items-center justify-center shrink-0 text-slate-600">
            <Lock className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-black text-[#162B4D] truncate">
              {question.id} · Đang khóa tuần tự ({question.lesson})
            </div>
            <p className="text-[11px] font-semibold text-[#5B4B3A] line-clamp-2">
              {lessonLockReason}
            </p>
          </div>
        </div>
        {onOpenRoadmap && (
          <button
            type="button"
            onClick={onOpenRoadmap}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#7E22CE] to-[#DB2777] text-white text-[11px] font-extrabold shrink-0 cursor-pointer"
          >
            <span>Mở lộ trình</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        )}
      </article>
    );
  }

  const showResultBadge = canRevealCorrectness && (Boolean(savedRecord) || showComparisonFeedback);
  const isCorrect = Boolean(savedRecord?.isCorrect);
  const isPartial = Boolean(savedRecord?.isPartial);
  const needsTeacherReview = Boolean(savedRecord?.needsTeacherReview);
  const isUnansweredAtSubmit = showComparisonFeedback && !savedRecord;

  const formattedCorrect = formatWorkbookCorrectAnswer(question);
  const structuredExplanation = resolveQuestionExplanation(question);
  const shortReason = structuredExplanation.shortExplanation;

  const cardBorderCls = showResultBadge
    ? isCorrect
      ? 'border-emerald-400 bg-emerald-50/25'
      : isPartial
        ? 'border-amber-400 bg-amber-50/25'
        : needsTeacherReview
          ? 'border-sky-300 bg-sky-50/25'
          : 'border-rose-300 bg-rose-50/25'
    : 'border-[#E0D2B8] bg-white/90';

  const correctKeySet = parseOptionLetterSet(
    typeof question.answerKey === 'string' ? question.answerKey : ''
  );

  return (
    <article
      className={`rounded-xl border p-3 sm:p-3.5 space-y-2.5 shadow-[0_2px_8px_-4px_rgba(74,42,16,0.16)] transition-colors ${cardBorderCls}`}
    >
      {/* Card Header: Code Tag + Result Badge + PDF Sync + Points */}
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="px-2 py-0.5 rounded bg-[#FEF08A] border border-[#CA8A04] text-[#422006] text-[11px] font-black tabular-nums">
            {question.id}
          </span>
          <button
            type="button"
            onClick={() => onJumpToPdfPage(question.page)}
            className="text-[11px] font-bold text-[#1D4ED8] hover:underline tabular-nums cursor-pointer"
            title="Đồng bộ tới đúng trang PDF gốc"
          >
            Tr.{question.page} PDF
          </button>

          {showResultBadge && (
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wide ${
                isCorrect
                  ? 'bg-emerald-600 text-white'
                  : isPartial
                    ? 'bg-amber-500 text-white'
                    : needsTeacherReview
                      ? 'bg-sky-600 text-white'
                      : 'bg-rose-600 text-white'
              }`}
            >
              {isCorrect ? (
                <>
                  <CheckCircle2 className="w-3 h-3" />
                  <span>ĐÚNG</span>
                </>
              ) : isPartial ? (
                <>
                  <Sparkles className="w-3 h-3" />
                  <span>ĐÚNG 1 PHẦN</span>
                </>
              ) : needsTeacherReview ? (
                <span>CẦN GV XEM</span>
              ) : (
                <>
                  <XCircle className="w-3 h-3" />
                  <span>{isUnansweredAtSubmit ? 'SAI (CHƯA LÀM)' : 'SAI'}</span>
                </>
              )}
            </span>
          )}

          {!canRevealCorrectness && savedRecord && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-100 text-[#1D4ED8] text-[10px] font-black">
              <Lock className="w-2.5 h-2.5" />
              <span>Đã lưu</span>
            </span>
          )}

          {isSubmittedLocked && (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-600">
              <Lock className="w-2.5 h-2.5" />
              <span>Đã khóa</span>
            </span>
          )}
        </div>

        <span className="text-[11px] font-extrabold text-[#5B4B3A] tabular-nums">
          Câu {displayIndex}/{totalScopedCount}
          {!hideScore && (
            <>
              {' · '}
              {showResultBadge
                ? `${savedRecord?.earnedPoints ?? 0}/${question.points} đ`
                : `${question.points} đ`}
            </>
          )}
        </span>
      </div>

      {/* Prompt */}
      <div className="text-[13px] sm:text-sm font-semibold text-[#162B4D] leading-snug">
        <MathText text={resolvedQ.displayPrompt} />
      </div>

      {/* Standardized Question Image Rendering (imageUrl / image / images[]) + onError + PDF Fallback */}
      {(() => {
        const candidateImages = resolveWorkbookQuestionImages(question, questionImagesMap);
        const validImages = candidateImages.filter((url) => !failedImageUrls[url]);
        const hasBrokenImage = candidateImages.length > 0 && validImages.length < candidateImages.length;
        const refsFigure = questionReferencesFigure(question.prompt);
        const showPdfFallbackBanner =
          validImages.length === 0 && (refsFigure || hasBrokenImage);

        return (
          <>
            {validImages.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {validImages.map((imgSrc, imgIdx) => (
                  <div
                    key={`${question.id}-img-${imgIdx}`}
                    className="rounded-lg border border-[#DFD2BA] bg-white p-1.5 w-fit space-y-1.5"
                  >
                    <img
                      src={imgSrc}
                      alt={`Hình minh họa ${question.id}${validImages.length > 1 ? ` (${imgIdx + 1})` : ''}`}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="max-h-48 rounded object-contain cursor-zoom-in"
                      onClick={() => onZoomImage(imgSrc)}
                      onError={() =>
                        setFailedImageUrls((prev) =>
                          prev[imgSrc] ? prev : { ...prev, [imgSrc]: true }
                        )
                      }
                    />
                    <button
                      type="button"
                      onClick={() => onZoomImage(imgSrc)}
                      className="w-full min-h-[36px] sm:min-h-0 inline-flex items-center justify-center gap-1 px-2 py-1 rounded-md bg-[#FAF3E4] hover:bg-[#EFE1C6] text-[#19325A] text-[11px] font-bold cursor-pointer transition-colors"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                      <span>Phóng to hình</span>
                    </button>
                  </div>
                ))}
              </div>
            )}

            {showPdfFallbackBanner && (
              <div className="rounded-lg border border-amber-300/90 bg-amber-50/90 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950">
                <div className="flex items-center gap-2 min-w-0">
                  <ImageIcon className="w-4 h-4 text-amber-700 shrink-0" />
                  <span className="font-semibold">
                    {hasBrokenImage
                      ? 'Không tải được ảnh riêng của câu này'
                      : 'Chưa có ảnh riêng cho câu này'}
                    {question.page > 0 ? ` · hình nằm ở trang ${question.page} PDF.` : '.'}
                  </span>
                </div>
                {question.page > 0 && (
                  <button
                    type="button"
                    onClick={() => onJumpToPdfPage(question.page)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-extrabold shrink-0 cursor-pointer transition-colors"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Xem trang PDF {question.page}</span>
                  </button>
                )}
              </div>
            )}
          </>
        );
      })()}

      {/* TYPE: TN — Compact 2-column options + Bubble Row */}
      {effectiveType === 'TN' && (
        <div className="space-y-1.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {(['A', 'B', 'C', 'D'] as const).map((letter, idx) => {
              const rawOpt = resolvedQ.options[idx] ?? '';
              const cleanOptText = rawOpt.replace(/^[A-D][.)]\s*/i, '');
              const isEmptyOpt = !cleanOptText.trim();
              const isSelected = (draft?.selectedOption || '') === letter;
              const isKeyOption =
                correctKeySet !== 'PENDING' && correctKeySet.includes(letter);

              let optCls = isEmptyOpt
                ? 'border-dashed border-[#D6C7AC] bg-[#FFFDF9] hover:border-[#1D4ED8] text-[#162B4D]'
                : 'border-[#DFD2BA] bg-[#FFFDF9] hover:border-[#1D4ED8] text-[#162B4D]';
              if (showResultBadge && isSelected) {
                optCls = isCorrect
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-950 font-semibold'
                  : 'border-rose-500 bg-rose-50 text-rose-950 font-semibold';
              } else if (showResultBadge && isKeyOption) {
                optCls =
                  'border-emerald-500 bg-emerald-50/80 text-emerald-950 font-semibold';
              } else if (isSelected) {
                optCls =
                  'border-[#1D4ED8] bg-blue-50 text-[#1E3A8A] ring-1 ring-[#1D4ED8]/60 font-semibold';
              }

              return (
                <button
                  key={letter}
                  type="button"
                  disabled={isLocked}
                  onClick={() => onUpdateDraft(question.id, { selectedOption: letter })}
                  className={`w-full min-h-[44px] sm:min-h-0 text-left px-3 sm:px-2.5 py-2 sm:py-1.5 rounded-lg border text-sm sm:text-xs leading-snug transition-all flex items-start gap-2 ${optCls} ${
                    isLocked ? 'cursor-not-allowed opacity-90' : 'cursor-pointer'
                  }`}
                >
                  <span
                    className={`w-6 h-6 sm:w-5 sm:h-5 rounded text-xs sm:text-[11px] font-black flex items-center justify-center shrink-0 border ${
                      isSelected
                        ? showResultBadge && !isCorrect
                          ? 'bg-rose-600 border-rose-600 text-white'
                          : 'bg-[#19325A] border-[#19325A] text-white'
                        : showResultBadge && isKeyOption
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-[#FAF3E4] border-[#D6C7AC] text-[#4A2611]'
                    }`}
                  >
                    {letter}
                  </span>
                  <span className="flex-1 min-w-0 break-words">
                    {isEmptyOpt ? (
                      <span className="italic text-[#8A7557]">
                        (Xem phương án {letter} trên phiếu đề)
                      </span>
                    ) : (
                      <MathText text={cleanOptText} />
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Compact Worksheet Answer Bubble Strip: [ ] A [ ] B [ ] C [ ] D */}
          <div className="rounded-md bg-[#FAF3E4] border border-[#E0D2B8] px-2.5 py-1 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-[11px] font-extrabold text-[#19325A]">
            <span>Tô đáp án:</span>
            <div className="flex items-center gap-1.5 sm:gap-3">
              {['A', 'B', 'C', 'D'].map((letter) => {
                const isSelected = (draft?.selectedOption || '') === letter;
                const isKeyOption =
                  showResultBadge &&
                  correctKeySet !== 'PENDING' &&
                  correctKeySet.includes(letter);
                return (
                  <button
                    key={letter}
                    type="button"
                    disabled={isLocked}
                    onClick={() => onUpdateDraft(question.id, { selectedOption: letter })}
                    className={`inline-flex items-center justify-center min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 gap-1 ${
                      isLocked ? 'cursor-not-allowed opacity-85' : 'cursor-pointer'
                    }`}
                  >
                    <span
                      className={`w-5 h-5 sm:w-4 sm:h-4 rounded-xs border flex items-center justify-center text-[11px] sm:text-[10px] ${
                        isSelected
                          ? showResultBadge && !isCorrect
                            ? 'bg-rose-600 border-rose-600 text-white'
                            : 'bg-[#19325A] border-[#19325A] text-white'
                          : isKeyOption
                            ? 'bg-emerald-100 border-emerald-600 text-emerald-800'
                            : 'bg-white border-[#8C7454]'
                      }`}
                    >
                      {isSelected ? '✓' : isKeyOption ? '•' : ''}
                    </span>
                    <span>{letter}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TYPE: DS — Compact 4-Column Interactive Table */}
      {effectiveType === 'DS' && (
        <div className="overflow-x-auto rounded-lg border border-[#D4C5AA] bg-white">
          <table className="w-full text-left border-collapse text-sm sm:text-xs">
            <thead>
              <tr className="bg-[#EFE3CC] text-[#19325A] border-b border-[#D4C5AA]">
                <th className="px-2 py-1.5 font-black text-center w-8">Ý</th>
                <th className="px-2 py-1.5 font-black">Mệnh đề</th>
                <th className="px-1.5 py-1.5 font-black text-center w-12">Đúng</th>
                <th className="px-1.5 py-1.5 font-black text-center w-12">Sai</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE2CD]">
              {resolvedQ.subQuestions.map((sub, idx) => {
                const tfArr = draft?.tfAnswers || [null, null, null, null];
                const val = tfArr[idx];
                const expectedArr = Array.isArray(question.answerKey)
                  ? question.answerKey
                  : [];
                const expectedVal = expectedArr[idx];
                const isSubWrong =
                  showResultBadge &&
                  typeof expectedVal === 'boolean' &&
                  val !== expectedVal;

                const setSubChoice = (choice: boolean) => {
                  if (isLocked) return;
                  const next = [...tfArr];
                  while (next.length < 4) next.push(null);
                  next[idx] = choice;
                  onUpdateDraft(question.id, { tfAnswers: next });
                };

                return (
                  <tr
                    key={sub.id}
                    className={isSubWrong ? 'bg-rose-50/45' : 'hover:bg-[#FFFBF2]'}
                  >
                    <td className="px-2 py-2 text-center font-black text-[#19325A] align-top">
                      {sub.id})
                    </td>
                    <td className="px-2 py-2 text-[#162B4D] leading-snug align-top">
                      <MathText text={sub.text} />
                    </td>
                    <td className="px-1 py-1 text-center align-middle">
                      <button
                        type="button"
                        disabled={isLocked}
                        aria-label={`${question.id} ý ${sub.id} Đúng`}
                        onClick={() => setSubChoice(true)}
                        className={`min-h-[44px] min-w-[44px] sm:min-h-[28px] sm:min-w-[28px] px-1.5 rounded border inline-flex items-center justify-center font-black text-xs sm:text-[11px] transition-colors ${
                          isLocked ? 'cursor-not-allowed opacity-90' : 'cursor-pointer'
                        } ${
                          val === true
                            ? showResultBadge && expectedVal === false
                              ? 'bg-rose-100 border-rose-500 text-rose-800'
                              : 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                            : showResultBadge && expectedVal === true
                              ? 'bg-emerald-50 border-emerald-500 text-emerald-700'
                              : 'bg-[#FAF6EC] border-[#BFA988] text-[#5B4B3A] hover:border-[#1D4ED8] hover:text-[#1D4ED8]'
                        }`}
                      >
                        Đ
                      </button>
                    </td>
                    <td className="px-1 py-1 text-center align-middle">
                      <button
                        type="button"
                        disabled={isLocked}
                        aria-label={`${question.id} ý ${sub.id} Sai`}
                        onClick={() => setSubChoice(false)}
                        className={`min-h-[44px] min-w-[44px] sm:min-h-[28px] sm:min-w-[28px] px-1.5 rounded border inline-flex items-center justify-center font-black text-xs sm:text-[11px] transition-colors ${
                          isLocked ? 'cursor-not-allowed opacity-90' : 'cursor-pointer'
                        } ${
                          val === false
                            ? showResultBadge && expectedVal === true
                              ? 'bg-rose-100 border-rose-500 text-rose-800'
                              : 'bg-rose-600 border-rose-600 text-white'
                            : showResultBadge && expectedVal === false
                              ? 'bg-emerald-50 border-emerald-500 text-emerald-700'
                              : 'bg-[#FAF6EC] border-[#BFA988] text-[#5B4B3A] hover:border-rose-500 hover:text-rose-600'
                        }`}
                      >
                        S
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* TYPE: TLN — Compact Scratchpad + ĐÁP SỐ Box + Drive Upload */}
      {effectiveType === 'TLN' && (
        <div className="rounded-lg border border-[#D4C5AA] bg-[#FFFDF9] p-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-[#19325A]">
              ✎ Bài làm &amp; Đáp số
            </span>
            <button
              type="button"
              disabled={isLocked || isUploadingPhoto}
              onClick={() => onTriggerPhotoUpload(question)}
              className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-0 px-3 sm:px-2 py-1 sm:py-0.5 rounded border border-[#1D4ED8]/35 bg-blue-50 hover:bg-blue-100 text-[#1D4ED8] text-xs sm:text-[10px] font-bold cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed"
            >
              {isUploadingPhoto ? (
                <Loader2 className="w-3.5 h-3.5 sm:w-3 sm:h-3 animate-spin" />
              ) : (
                <Camera className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
              )}
              <span>
                {isUploadingPhoto
                  ? 'Đang tải...'
                  : effectiveMode === 'assessment' && requireWorkImageForTLN
                    ? 'Tải ảnh (Bắt buộc)'
                    : 'Tải ảnh'}
              </span>
            </button>
          </div>
          <textarea
            rows={2}
            disabled={isLocked}
            value={draft?.scratchpad || ''}
            onChange={(e) => onUpdateDraft(question.id, { scratchpad: e.target.value })}
            placeholder="Tóm tắt công thức / các bước biến đổi..."
            className="w-full px-2.5 py-1.5 rounded border border-[#E2D6BE] bg-[#FFFDF6] disabled:bg-slate-100 disabled:text-slate-600 text-xs text-[#162B4D] focus:outline-none focus:ring-1 focus:ring-[#2563EB]/40"
          />
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-black uppercase text-[#9A3412]">ĐÁP SỐ:</span>
            <input
              type="text"
              disabled={isLocked}
              value={draft?.textAnswer || ''}
              onChange={(e) => onUpdateDraft(question.id, { textAnswer: e.target.value })}
              placeholder={
                typeof question.answerKey === 'string' && question.answerKey.includes('|')
                  ? 'Ngăn cách bằng | (vd: 0,18 | 0 | 0,13)'
                  : 'Nhập số (vd: 0,08)'
              }
              className="flex-1 min-w-[140px] px-2.5 py-1 rounded border border-[#19325A]/45 bg-white disabled:bg-slate-100 disabled:text-slate-600 text-xs font-extrabold text-[#162B4D] tabular-nums focus:outline-none focus:border-[#2563EB]"
            />
            {question.unit && (
              <span className="px-2 py-1 rounded bg-[#F5E7CE] border border-[#D9BC8A] text-[11px] font-black text-[#4A2611]">
                {question.unit}
              </span>
            )}
          </div>
          {draft?.imageUrl && (
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-800">
              <ImageIcon className="w-3 h-3" />
              <span>Đã đính kèm ảnh bài làm</span>
              {isRemoteHttpUrl(draft.imageUrl) && (
                <a
                  href={draft.imageUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-0.5 underline text-[#2563EB]"
                >
                  <span>Mở</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          )}
        </div>
      )}

      {/* Inline Single-Attempt Comparison Feedback: Badge + Correct Answer + Structured Lý do (strictly after grading/submission) */}
      {showResultBadge && (
        <div
          className={`rounded-lg px-2.5 py-2 border text-[11px] sm:text-xs space-y-1 ${
            isCorrect
              ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
              : isPartial
                ? 'bg-amber-50 border-amber-200 text-amber-950'
                : needsTeacherReview
                  ? 'bg-sky-50 border-sky-200 text-sky-950'
                  : 'bg-rose-50 border-rose-200 text-rose-950'
          }`}
        >
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-extrabold">
            <span>
              Đáp án đúng:{' '}
              <span className="text-[#19325A] tabular-nums">
                <MathText text={formattedCorrect} inline />
              </span>
            </span>
            {structuredExplanation.formulaOrRule && (
              <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-white/80 border border-current/15 text-[10px] font-bold text-[#19325A]">
                <MathText text={structuredExplanation.formulaOrRule} inline />
              </span>
            )}
          </div>
          <div className="text-[11px] font-medium leading-relaxed break-words">
            <span className="font-bold">Lý do: </span>
            <MathText text={shortReason} />
          </div>
          {structuredExplanation.commonTrap && (
            <div className="text-[11px] leading-relaxed text-[#7C2D12] bg-white/60 rounded px-2 py-1 border border-amber-200/70 break-words">
              <span className="font-bold">Bẫy hay sai: </span>
              <MathText text={structuredExplanation.commonTrap} />
            </div>
          )}
        </div>
      )}

      {/* Inline Quick Save + Hỏi GV Footer */}
      {((!isLocked && !hideSingleGradeButton) || onAskTeacher) && (
        <div className="flex flex-wrap items-center justify-end gap-2 pt-0.5">
          {onAskTeacher && (
            <button
              type="button"
              onClick={() => onAskTeacher(question)}
              className="inline-flex items-center gap-1 min-h-[40px] sm:min-h-0 px-3 sm:px-2.5 py-1.5 sm:py-1 rounded-lg border border-[#2563EB]/30 bg-blue-50 hover:bg-blue-100 text-[#1D4ED8] text-xs sm:text-[11px] font-bold cursor-pointer transition-colors"
            >
              <MessageSquare className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
              <span>Hỏi GV</span>
            </button>
          )}
          {!isLocked && !hideSingleGradeButton && (
            <button
              type="button"
              disabled={isSaving}
              onClick={() => onSaveSingle(question)}
              className="inline-flex items-center gap-1 min-h-[40px] sm:min-h-0 px-3 sm:px-2.5 py-1.5 sm:py-1 rounded-lg bg-[#19325A]/90 hover:bg-[#19325A] disabled:opacity-55 text-white text-xs sm:text-[11px] font-bold cursor-pointer transition-colors"
            >
              {isSaving ? (
                <Loader2 className="w-3.5 h-3.5 sm:w-3 sm:h-3 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
              )}
              <span>{effectiveMode === 'assessment' ? 'Lưu câu' : 'Chấm câu này'}</span>
            </button>
          )}
        </div>
      )}
    </article>
  );
}
