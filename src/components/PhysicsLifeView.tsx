import {
  Award,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Film,
  Flame,
  Pencil,
  Play,
  Plus,
  Sparkles,
  Trash2,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  deletePhysicsLifeVideo,
  subscribePublishedPhysicsLifeVideos,
  subscribeTeacherPhysicsLifeVideos,
  togglePublishPhysicsLifeVideo,
} from '../services/physicsLifeVideoService';
import { awardLabIdToUserProfile, extractFriendlyFirestoreError } from '../services/firestoreService';
import type {
  PhysicsLifeVideo,
  VideoQuizQuestion,
  VideoQuizStudentResponse,
} from '../types';
import {
  awardPhysicsVideoCompletion,
  type StudentRewardState,
} from '../utils/mysteryRewards';
import {
  buildYouTubeEmbedUrl,
  buildYouTubeThumbnailUrl,
  deleteLocalPhysicsVideoBlob,
  extractYouTubeVideoId,
  formatSecondsMmSs,
  loadLocalPhysicsVideoBlob,
  sanitizeVideoHttpUrl,
} from '../utils/physicsLifeLocalVideos';
import {
  gradeVideoQuizResponse,
  normalizeQuestion,
  parseNumericStudentInput,
  VIDEO_QUIZ_TYPE_META,
} from '../utils/videoQuizQuestions';
import { MathText } from './MathText';
import { PhysicsLifeAutoQuizStudio } from './PhysicsLifeAutoQuizStudio';

interface PhysicsLifeViewProps {
  roleLabel: 'teacher' | 'student';
  teacherId?: string;
  userId?: string;
  studentKey?: string;
  studentGrade?: '10' | '11' | '12' | null;
  awardedVideoIds?: string[];
  onVideoCompleted?: (nextState: StudentRewardState, videoId: string) => void;
  onOpenProgress?: () => void;
}

export function PhysicsLifeView({
  roleLabel,
  teacherId,
  userId,
  studentKey = 'guest',
  studentGrade = null,
  awardedVideoIds = [],
  onVideoCompleted,
  onOpenProgress,
}: PhysicsLifeViewProps) {
  const [videos, setVideos] = useState<PhysicsLifeVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [gradeFilter, setGradeFilter] = useState<'all' | '10' | '11' | '12'>(
    roleLabel === 'student' && studentGrade ? studentGrade : 'all'
  );
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [selectedVideoId, setSelectedVideoId] = useState<string>('');
  const [localVideoBlobUrl, setLocalVideoBlobUrl] = useState<string>('');

  // Teacher studio modal
  const [studioOpen, setStudioOpen] = useState(false);
  const [editingVideo, setEditingVideo] = useState<PhysicsLifeVideo | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Toast feedback
  const [toast, setToast] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Interactive Quiz playback state for active video
  const videoElRef = useRef<HTMLVideoElement | null>(null);
  const ytIframeRef = useRef<HTMLIFrameElement | null>(null);
  const [ytJumpState, setYtJumpState] = useState<{ startSec: number; nonce: number }>({
    startSec: 0,
    nonce: 0,
  });
  const triggeredIdsRef = useRef<Set<string>>(new Set());
  const [activePromptQuestion, setActivePromptQuestion] = useState<VideoQuizQuestion | null>(null);
  const [responsesByQuestionId, setResponsesByQuestionId] = useState<
    Record<string, VideoQuizStudentResponse>
  >({});
  const [draftTextByQId, setDraftTextByQId] = useState<Record<string, string>>({});
  const [draftTfByQId, setDraftTfByQId] = useState<Record<string, Record<string, boolean>>>({});
  const [completionBanner, setCompletionBanner] = useState<{
    videoTitle: string;
    correctCount: number;
    totalCount: number;
    xpGained: number;
    alreadyAwarded: boolean;
    streak: number;
  } | null>(null);
  const [savingXp, setSavingXp] = useState(false);

  const showToast = (type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 5000);
  };

  useEffect(() => {
    setLoading(true);
    if (roleLabel === 'teacher' && teacherId) {
      return subscribeTeacherPhysicsLifeVideos(
        teacherId,
        (rows) => {
          setVideos(rows);
          setLoading(false);
        },
        (err) => {
          setLoading(false);
          showToast('error', `Không tải được danh sách video: ${extractFriendlyFirestoreError(err)}`);
        }
      );
    }
    return subscribePublishedPhysicsLifeVideos(
      (rows) => {
        setVideos(rows);
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        showToast('error', `Không tải được danh sách video: ${extractFriendlyFirestoreError(err)}`);
      }
    );
  }, [roleLabel, teacherId]);

  const filteredVideos = useMemo(
    () =>
      videos.filter((v) => {
        if (gradeFilter !== 'all' && v.grade !== gradeFilter) return false;
        if (roleLabel === 'teacher') {
          if (statusFilter === 'published' && !v.isPublished) return false;
          if (statusFilter === 'draft' && v.isPublished) return false;
        }
        return true;
      }),
    [videos, gradeFilter, statusFilter, roleLabel]
  );

  const activeVideo = useMemo(
    () =>
      videos.find((v) => v.id === selectedVideoId) ||
      filteredVideos[0] ||
      null,
    [videos, filteredVideos, selectedVideoId]
  );

  // Load IndexedDB blob when playing an uploaded local file
  useEffect(() => {
    let active = true;
    let objUrl = '';
    setLocalVideoBlobUrl('');

    if (activeVideo?.sourceKind === 'uploaded_file') {
      loadLocalPhysicsVideoBlob(activeVideo.id)
        .then((blob) => {
          if (!active || !blob) return;
          objUrl = URL.createObjectURL(blob);
          setLocalVideoBlobUrl(objUrl);
        })
        .catch(() => {});
    }

    return () => {
      active = false;
      if (objUrl) URL.revokeObjectURL(objUrl);
    };
  }, [activeVideo?.id, activeVideo?.sourceKind]);

  // Reset quiz progress when switching videos
  useEffect(() => {
    triggeredIdsRef.current = new Set();
    setYtJumpState({ startSec: 0, nonce: 0 });
    setActivePromptQuestion(null);
    setResponsesByQuestionId({});
    setDraftTextByQId({});
    setDraftTfByQId({});
    setCompletionBanner(null);
  }, [activeVideo?.id]);

  const completedSet = useMemo(() => new Set(awardedVideoIds), [awardedVideoIds]);

  const answeredCount = useMemo(() => {
    if (!activeVideo) return 0;
    return activeVideo.questions.filter(
      (q) => gradeVideoQuizResponse(q, responsesByQuestionId[q.id]).isAnswered
    ).length;
  }, [activeVideo, responsesByQuestionId]);

  const correctCount = useMemo(() => {
    if (!activeVideo) return 0;
    return activeVideo.questions.filter(
      (q) => gradeVideoQuizResponse(q, responsesByQuestionId[q.id]).isCorrect
    ).length;
  }, [activeVideo, responsesByQuestionId]);

  const handleVideoTimeUpdate = () => {
    const el = videoElRef.current;
    if (!el || !activeVideo || activePromptQuestion) return;
    const t = el.currentTime;
    const nextDue = activeVideo.questions.find(
      (q) =>
        !triggeredIdsRef.current.has(q.id) &&
        !gradeVideoQuizResponse(q, responsesByQuestionId[q.id]).isAnswered &&
        t >= q.timestampSec &&
        t <= q.timestampSec + 2.5
    );
    if (nextDue) {
      triggeredIdsRef.current.add(nextDue.id);
      el.pause();
      setActivePromptQuestion(nextDue);
    }
  };

  const handleJumpToTimestamp = (q: VideoQuizQuestion) => {
    setActivePromptQuestion(q);
    triggeredIdsRef.current.add(q.id);
    if (activeYtId) {
      try {
        ytIframeRef.current?.contentWindow?.postMessage(
          JSON.stringify({ event: 'command', func: 'seekTo', args: [q.timestampSec, true] }),
          '*'
        );
      } catch {
        // Fallback via embed URL state
      }
      setYtJumpState((prev) => ({ startSec: q.timestampSec, nonce: prev.nonce + 1 }));
    }
    if (videoElRef.current) {
      try {
        videoElRef.current.currentTime = q.timestampSec;
        videoElRef.current.pause();
      } catch {
        // Ignore seek error
      }
    }
  };

  const finalizeStudentVideoCompletion = async (
    video: PhysicsLifeVideo,
    nextResponses: Record<string, VideoQuizStudentResponse>
  ) => {
    if (roleLabel !== 'student' || savingXp) return;
    const total = video.questions.length;
    if (total === 0) return;

    const right = video.questions.filter(
      (q) => gradeVideoQuizResponse(q, nextResponses[q.id]).isCorrect
    ).length;
    setSavingXp(true);
    try {
      const outcome = awardPhysicsVideoCompletion({
        studentKey,
        videoId: video.id,
        xpReward: video.xpReward || 25,
      });

      if (userId && outcome.awardedNow) {
        await awardLabIdToUserProfile(
          userId,
          `video_${video.id}`,
          JSON.stringify(outcome.state),
          { throwOnError: false }
        );
      }

      onVideoCompleted?.(outcome.state, video.id);
      setCompletionBanner({
        videoTitle: video.title,
        correctCount: right,
        totalCount: total,
        xpGained: outcome.xpGained,
        alreadyAwarded: !outcome.awardedNow,
        streak: outcome.streak,
      });
      if (outcome.xpGained > 0) {
        showToast(
          'success',
          `Hoàn thành video "${video.title}" · +${outcome.xpGained} XP (Chuỗi ${outcome.streak} ngày)!`
        );
      }
    } catch (err) {
      showToast('error', `Không thể lưu XP video: ${extractFriendlyFirestoreError(err)}`);
    } finally {
      setSavingXp(false);
    }
  };

  const commitStudentResponse = (
    rawQ: VideoQuizQuestion,
    response: VideoQuizStudentResponse
  ) => {
    if (!activeVideo) return;
    const q = normalizeQuestion(rawQ, 0, activeVideo.durationSec || 36000);
    if (gradeVideoQuizResponse(q, responsesByQuestionId[q.id]).isAnswered) return;

    if (q.type === 'number_fill' && parseNumericStudentInput(response.textAnswer) === null) {
      showToast('error', 'Vui lòng nhập một giá trị số hợp lệ trước khi kiểm tra.');
      return;
    }
    if (!gradeVideoQuizResponse(q, response).isAnswered) {
      showToast('error', 'Vui lòng hoàn thành đầy đủ đáp án trước khi kiểm tra.');
      return;
    }

    const nextResponses: Record<string, VideoQuizStudentResponse> = {
      ...responsesByQuestionId,
      [q.id]: response,
    };
    setResponsesByQuestionId(nextResponses);

    const allDone = activeVideo.questions.every(
      (item) => gradeVideoQuizResponse(item, nextResponses[item.id]).isAnswered
    );
    if (allDone && roleLabel === 'student') {
      void finalizeStudentVideoCompletion(activeVideo, nextResponses);
    }
  };

  const renderInteractiveWidget = (rawQ: VideoQuizQuestion, inOverlay: boolean) => {
    const q = normalizeQuestion(rawQ, 0, activeVideo?.durationSec || 36000);
    const response = responsesByQuestionId[q.id];
    const graded = gradeVideoQuizResponse(q, response);
    const hasAnswered = graded.isAnswered;

    if (q.type === 'mcq') {
      const chosen = response?.selectedOption;
      return (
        <div className={inOverlay ? 'grid grid-cols-1 gap-2' : 'grid grid-cols-1 sm:grid-cols-2 gap-2'}>
          {q.options.map((opt, optIdx) => {
            const isRightOpt = optIdx === q.answerIndex;
            let cls = inOverlay
              ? 'bg-slate-50 border-slate-200 text-slate-800 hover:border-amber-400'
              : 'bg-white border-slate-200 text-slate-800 hover:border-teal-400';
            if (hasAnswered) {
              if (isRightOpt) {
                cls = 'bg-emerald-50 border-emerald-500 text-emerald-950 font-semibold';
              } else if (chosen === optIdx) {
                cls = 'bg-rose-50 border-rose-400 text-rose-900';
              } else if (inOverlay) {
                cls = 'bg-slate-50 border-slate-200 text-slate-400';
              }
            }
            return (
              <button
                key={optIdx}
                type="button"
                disabled={hasAnswered}
                onClick={() => commitStudentResponse(q, { selectedOption: optIdx })}
                className={`text-left px-3 py-2.5 rounded-xl border text-xs sm:text-sm flex items-start gap-2 cursor-pointer transition-colors disabled:cursor-default ${cls}`}
              >
                <span className="font-extrabold shrink-0">
                  {String.fromCharCode(65 + optIdx)}.
                </span>
                <MathText text={opt} inline className="flex-1" />
                {hasAnswered && isRightOpt && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                )}
              </button>
            );
          })}
        </div>
      );
    }

    if (q.type === 'true_false') {
      const tfItems =
        q.tfItems && q.tfItems.length > 0
          ? q.tfItems
          : [{ id: `${q.id}_tf_0`, text: q.question, isTrue: q.correctBool ?? true }];

      if (tfItems.length <= 1) {
        const expected = tfItems[0].isTrue;
        const chosen = response?.boolAnswer;
        const showSubStatement =
          tfItems[0].text.trim() &&
          tfItems[0].text.trim().toLowerCase() !== q.question.trim().toLowerCase();

        return (
          <div className="space-y-2.5">
            {showSubStatement && (
              <div className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm text-slate-800">
                <MathText text={tfItems[0].text} inline />
              </div>
            )}
            <div className="grid grid-cols-2 gap-2.5">
              {([true, false] as const).map((val) => {
                const isRightVal = val === expected;
                let cls = 'bg-white border-slate-200 text-slate-800 hover:border-teal-400';
                if (hasAnswered) {
                  if (isRightVal) {
                    cls = 'bg-emerald-50 border-emerald-500 text-emerald-950 font-extrabold';
                  } else if (chosen === val) {
                    cls = 'bg-rose-50 border-rose-400 text-rose-900';
                  } else {
                    cls = 'bg-slate-50 border-slate-200 text-slate-400';
                  }
                }
                return (
                  <button
                    key={String(val)}
                    type="button"
                    disabled={hasAnswered}
                    onClick={() => commitStudentResponse(q, { boolAnswer: val })}
                    className={`px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors disabled:cursor-default ${cls}`}
                  >
                    <span>{val ? 'Đúng' : 'Sai'}</span>
                    {hasAnswered && isRightVal && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        );
      }

      const currentDraft = draftTfByQId[q.id] || {};
      const activeMap = hasAnswered ? response?.tfAnswers || {} : currentDraft;
      const allPicked = tfItems.every((it) => typeof activeMap[it.id] === 'boolean');

      return (
        <div className="space-y-2">
          {tfItems.map((item, tfIdx) => {
            const pick = activeMap[item.id];
            const itemCorrect = hasAnswered && pick === item.isTrue;
            return (
              <div
                key={item.id}
                className={`p-2.5 rounded-xl border flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 ${
                  hasAnswered
                    ? itemCorrect
                      ? 'bg-emerald-50/70 border-emerald-300'
                      : 'bg-rose-50/70 border-rose-300'
                    : 'bg-white border-slate-200'
                }`}
              >
                <div className="flex items-start gap-2 text-xs text-slate-800 flex-1 min-w-0">
                  <span className="font-extrabold text-slate-500 shrink-0">
                    {String.fromCharCode(97 + tfIdx)})
                  </span>
                  <MathText text={item.text} inline className="flex-1" />
                </div>
                <div className="inline-flex items-center gap-1 shrink-0">
                  {([true, false] as const).map((val) => {
                    const selected = pick === val;
                    let btnCls = selected
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100';
                    if (hasAnswered) {
                      if (val === item.isTrue) {
                        btnCls = 'bg-emerald-600 border-emerald-600 text-white';
                      } else if (selected && val !== item.isTrue) {
                        btnCls = 'bg-rose-600 border-rose-600 text-white';
                      } else {
                        btnCls = 'bg-slate-100 border-slate-200 text-slate-400';
                      }
                    }
                    return (
                      <button
                        key={String(val)}
                        type="button"
                        disabled={hasAnswered}
                        onClick={() =>
                          setDraftTfByQId((prev) => ({
                            ...prev,
                            [q.id]: {
                              ...(prev[q.id] || {}),
                              [item.id]: val,
                            },
                          }))
                        }
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer disabled:cursor-default ${btnCls}`}
                      >
                        {val ? 'Đúng' : 'Sai'}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
          {!hasAnswered && (
            <button
              type="button"
              disabled={!allPicked}
              onClick={() => commitStudentResponse(q, { tfAnswers: currentDraft })}
              className="px-4 py-2 rounded-xl bg-[#0F4C3F] hover:bg-[#0A362C] text-white text-xs font-extrabold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Kiểm tra đáp án ({tfItems.filter((it) => typeof currentDraft[it.id] === 'boolean').length}/{tfItems.length})
            </button>
          )}
        </div>
      );
    }

    if (q.type === 'number_fill') {
      const val = hasAnswered ? response?.textAnswer || '' : draftTextByQId[q.id] || '';
      return (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              inputMode="decimal"
              disabled={hasAnswered}
              value={val}
              onChange={(e) =>
                setDraftTextByQId((prev) => ({ ...prev, [q.id]: e.target.value }))
              }
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !hasAnswered) {
                  e.preventDefault();
                  commitStudentResponse(q, { textAnswer: val });
                }
              }}
              placeholder="Nhập giá trị số (ví dụ: 9.8)..."
              className="flex-1 min-w-[150px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-mono font-bold text-slate-900 disabled:bg-slate-100"
            />
            {q.unit && (
              <span className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-xs font-extrabold text-amber-900 shrink-0">
                {q.unit}
              </span>
            )}
            {!hasAnswered && (
              <button
                type="button"
                disabled={!val.trim()}
                onClick={() => commitStudentResponse(q, { textAnswer: val })}
                className="px-4 py-2 rounded-xl bg-[#0F4C3F] hover:bg-[#0A362C] text-white text-xs font-extrabold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
              >
                Kiểm tra
              </button>
            )}
          </div>
          {hasAnswered && !graded.isCorrect && (
            <div className="text-xs font-bold text-emerald-800">
              Đáp án chuẩn: {q.correctNumber}
              {q.unit ? ` ${q.unit}` : ''}
              {typeof q.tolerance === 'number' && q.tolerance > 0 ? ` (±${q.tolerance})` : ''}
            </div>
          )}
        </div>
      );
    }

    // text_fill
    const val = hasAnswered ? response?.textAnswer || '' : draftTextByQId[q.id] || '';
    return (
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            disabled={hasAnswered}
            value={val}
            onChange={(e) =>
              setDraftTextByQId((prev) => ({ ...prev, [q.id]: e.target.value }))
            }
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !hasAnswered) {
                e.preventDefault();
                commitStudentResponse(q, { textAnswer: val });
              }
            }}
            placeholder="Nhập từ / cụm từ Vật lí ngắn..."
            className="flex-1 min-w-[180px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-slate-900 disabled:bg-slate-100"
          />
          {!hasAnswered && (
            <button
              type="button"
              disabled={!val.trim()}
              onClick={() => commitStudentResponse(q, { textAnswer: val })}
              className="px-4 py-2 rounded-xl bg-[#0F4C3F] hover:bg-[#0A362C] text-white text-xs font-extrabold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
            >
              Kiểm tra
            </button>
          )}
        </div>
        {hasAnswered && !graded.isCorrect && q.acceptedAnswers && q.acceptedAnswers.length > 0 && (
          <div className="text-xs font-bold text-emerald-800">
            Đáp án chấp nhận: {q.acceptedAnswers.slice(0, 4).join(' / ')}
          </div>
        )}
      </div>
    );
  };

  const handleContinueVideo = () => {
    setActivePromptQuestion(null);
    if (videoElRef.current) {
      void videoElRef.current.play().catch(() => {});
    }
  };

  const handleTogglePublish = async (video: PhysicsLifeVideo) => {
    try {
      await togglePublishPhysicsLifeVideo(video, !video.isPublished);
      showToast(
        'success',
        !video.isPublished
          ? `Đã duyệt đăng "${video.title}" vào danh sách Video Tương Tác!`
          : `Đã chuyển "${video.title}" về Bản nháp.`
      );
    } catch (err) {
      showToast('error', `Lỗi cập nhật trạng thái: ${extractFriendlyFirestoreError(err)}`);
    }
  };

  const handleDeleteVideo = async (video: PhysicsLifeVideo) => {
    try {
      await deletePhysicsLifeVideo(video.id);
      if (video.sourceKind === 'uploaded_file') {
        await deleteLocalPhysicsVideoBlob(video.id);
      }
      if (selectedVideoId === video.id) {
        setSelectedVideoId('');
      }
      setConfirmDeleteId(null);
      showToast('success', 'Đã xoá video thành công.');
    } catch (err) {
      showToast('error', `Không thể xoá video: ${extractFriendlyFirestoreError(err)}`);
    }
  };

  const activeYtId =
    activeVideo?.sourceKind === 'youtube' ? extractYouTubeVideoId(activeVideo.videoUrl) : null;
  const activeDirectUrl =
    activeVideo?.sourceKind === 'direct_url'
      ? sanitizeVideoHttpUrl(activeVideo.videoUrl)
      : activeVideo?.sourceKind === 'uploaded_file'
        ? localVideoBlobUrl
        : '';

  return (
    <div className="space-y-5 relative">
      {/* Toast */}
      {toast && (
        <div
          role={toast.type === 'error' ? 'alert' : 'status'}
          className={`fixed top-4 right-4 z-[70] max-w-md rounded-2xl border-2 p-3.5 shadow-xl flex items-center gap-2.5 text-xs sm:text-sm font-bold ${
            toast.type === 'error'
              ? 'bg-rose-50 border-rose-400 text-rose-950'
              : 'bg-emerald-50 border-emerald-400 text-emerald-950'
          }`}
        >
          {toast.type === 'error' ? (
            <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          )}
          <span className="flex-1">{toast.text}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="p-1 rounded-lg hover:bg-black/5 cursor-pointer"
            aria-label="Đóng thông báo"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header */}
      <header
        className={`rounded-3xl p-5 sm:p-6 space-y-4 ${
          roleLabel === 'student'
            ? 'bg-gradient-to-br from-[#FFF3E0]/95 via-[#FFE8D6]/90 to-[#FDF2F8]/95 border-2 border-white shadow-[0_14px_34px_-14px_rgba(234,88,12,0.22)]'
            : 'bg-white border border-slate-200 rounded-2xl shadow-2xs'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div
              className={`text-xs font-extrabold uppercase tracking-[0.08em] flex items-center gap-1.5 ${
                roleLabel === 'student' ? 'text-[#C2410C]' : 'text-[#0F4C3F]'
              }`}
            >
              <Film className="w-4 h-4 text-amber-500" />
              <span>Vật lí &amp; Đời sống · Video Tương Tác</span>
            </div>
            <h1
              className={`text-2xl sm:text-3xl text-balance ${
                roleLabel === 'student'
                  ? 'font-extrabold text-[#431407]'
                  : 'font-serif font-semibold text-slate-900'
              }`}
            >
              Khám phá Vật lí qua Video ngắn thú vị
            </h1>
            <p
              className={`text-sm max-w-3xl leading-relaxed ${
                roleLabel === 'student' ? 'text-[#7C2D12]/85 font-medium' : 'text-slate-600'
              }`}
            >
              {roleLabel === 'teacher'
                ? 'Tải video ngắn hoặc dán link YouTube/MP4 để Gemini AI tự soạn 4–5 câu hỏi gắn mốc thời gian (timestampSec). Duyệt bản nháp và đăng ngay cho học sinh luyện tập.'
                : 'Xem các video hiện tượng Vật lí thú vị trong đời sống, trả lời câu hỏi bật lên đúng khoảnh khắc để nhận XP và giữ chuỗi ngày học tập!'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {roleLabel === 'student' && (
              <div className="px-4 py-2.5 rounded-2xl border border-white bg-white/95 shadow-2xs min-w-[180px]">
                <div className="text-[11px] font-bold text-amber-700 flex items-center gap-1">
                  <Award className="w-3.5 h-3.5" />
                  <span>Video đã chinh phục</span>
                </div>
                <div className="flex items-baseline justify-between gap-2 mt-0.5">
                  <span className="text-xl font-extrabold text-[#EA580C] tabular-nums">
                    {videos.filter((v) => completedSet.has(v.id)).length}/{videos.length}
                  </span>
                  {onOpenProgress && (
                    <button
                      type="button"
                      onClick={onOpenProgress}
                      className="text-[11px] font-bold text-[#9A3412] hover:underline cursor-pointer"
                    >
                      Xem XP
                    </button>
                  )}
                </div>
              </div>
            )}

            {roleLabel === 'teacher' && (
              <button
                type="button"
                onClick={() => {
                  setEditingVideo(null);
                  setStudioOpen(true);
                }}
                className="px-4 py-2.5 rounded-xl bg-[#0F4C3F] hover:bg-[#0A362C] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Đăng video &amp; AI Auto-Quiz</span>
              </button>
            )}
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="inline-flex p-1 rounded-xl bg-white/90 border border-slate-200 gap-1 text-xs">
            {(['all', '12', '11', '10'] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGradeFilter(g)}
                className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer transition-colors ${
                  gradeFilter === g
                    ? roleLabel === 'student'
                      ? 'bg-[#EA580C] text-white'
                      : 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {g === 'all' ? 'Tất cả khối' : `Khối ${g}`}
              </button>
            ))}
          </div>

          {roleLabel === 'teacher' && (
            <div className="inline-flex p-1 rounded-xl bg-white/90 border border-slate-200 gap-1 text-xs">
              {(
                [
                  { id: 'all', label: `Tất cả (${videos.length})` },
                  {
                    id: 'published',
                    label: `Đã duyệt đăng (${videos.filter((v) => v.isPublished).length})`,
                  },
                  {
                    id: 'draft',
                    label: `Bản nháp (${videos.filter((v) => !v.isPublished).length})`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                    statusFilter === tab.id
                      ? 'bg-[#0F4C3F] text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </header>

      {/* Completion Banner */}
      {completionBanner && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-50 to-amber-50 border-2 border-emerald-300 text-emerald-950 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Trophy className="w-7 h-7 text-amber-500 shrink-0" />
            <div>
              <div className="font-extrabold text-sm">
                {completionBanner.xpGained > 0
                  ? `Xuất sắc! Hoàn thành video "${completionBanner.videoTitle}" (+${completionBanner.xpGained} XP)`
                  : `Đã ôn lại video "${completionBanner.videoTitle}"`}
              </div>
              <div className="text-xs text-emerald-800 flex flex-wrap items-center gap-2 mt-0.5">
                <span>
                  Đúng {completionBanner.correctCount}/{completionBanner.totalCount} câu hỏi tương tác.
                </span>
                {completionBanner.xpGained > 0 ? (
                  <span className="inline-flex items-center gap-1 font-bold text-orange-700">
                    <Flame className="w-3.5 h-3.5" />
                    Đã cập nhật chuỗi học tập: {completionBanner.streak} ngày liên tiếp!
                  </span>
                ) : (
                  <span>Video này đã được cộng XP trước đó rồi.</span>
                )}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCompletionBanner(null)}
            className="text-xs font-bold text-emerald-800 hover:underline cursor-pointer"
          >
            Đóng
          </button>
        </div>
      )}

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">
          Đang tải danh sách Video Tương Tác...
        </div>
      ) : filteredVideos.length === 0 ? (
        <div className="bg-white border border-dashed border-slate-300 rounded-3xl p-10 text-center space-y-3">
          <Film className="w-10 h-10 mx-auto text-amber-500" />
          <div className="text-base font-bold text-slate-800">
            {roleLabel === 'teacher'
              ? 'Chưa có video nào trong danh sách'
              : 'Cô/Thầy chưa đăng video Vật lí & Đời sống nào cho khối này'}
          </div>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {roleLabel === 'teacher'
              ? 'Hãy bấm nút bên dưới để dán link YouTube/MP4 hoặc tải video ngắn, Gemini AI sẽ tự soạn bộ 4–5 câu hỏi tương tác theo mốc thời gian.'
              : 'Hãy quay lại sau hoặc thử chọn «Tất cả khối» để xem thêm các video thú vị khác nhé.'}
          </p>
          {roleLabel === 'teacher' && (
            <button
              type="button"
              onClick={() => {
                setEditingVideo(null);
                setStudioOpen(true);
              }}
              className="px-5 py-2.5 rounded-xl bg-[#0F4C3F] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Tạo Video Tương Tác đầu tiên</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left: Interactive Video Player Stage */}
          <section className="xl:col-span-8 space-y-4">
            {activeVideo && (
              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
                <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 bg-slate-50/90 flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                      <span className="px-2 py-0.5 rounded-md bg-slate-900 text-white">
                        Khối {activeVideo.grade}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200">
                        {activeVideo.topic || 'Đời sống'}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 tabular-nums">
                        +{activeVideo.xpReward} XP
                      </span>
                      {roleLabel === 'teacher' && (
                        <span
                          className={`px-2 py-0.5 rounded-md ${
                            activeVideo.isPublished
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {activeVideo.isPublished ? 'Đã duyệt đăng' : 'Bản nháp'}
                        </span>
                      )}
                      {roleLabel === 'student' && completedSet.has(activeVideo.id) && (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Đã nhận XP
                        </span>
                      )}
                    </div>
                    <h2 className="text-base sm:text-lg font-extrabold text-slate-900 mt-1">
                      {activeVideo.title}
                    </h2>
                  </div>

                  {roleLabel === 'teacher' && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleTogglePublish(activeVideo)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                          activeVideo.isPublished
                            ? 'bg-slate-200 text-slate-800 hover:bg-slate-300'
                            : 'bg-emerald-600 text-white hover:bg-emerald-700'
                        }`}
                      >
                        {activeVideo.isPublished ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5" /> Ẩn về nháp
                          </>
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5" /> Duyệt đăng
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingVideo(activeVideo);
                          setStudioOpen(true);
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] font-bold text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" /> Sửa
                      </button>
                    </div>
                  )}
                </div>

                {/* Video Viewport + Interactive Overlay Question */}
                <div className="relative bg-slate-950 aspect-video w-full">
                  {activeYtId ? (
                    <iframe
                      key={`${activeVideo.id}_${ytJumpState.nonce}`}
                      ref={ytIframeRef}
                      src={buildYouTubeEmbedUrl(activeYtId, {
                        startSec: ytJumpState.startSec,
                        autoplay: ytJumpState.nonce > 0,
                      })}
                      title={activeVideo.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                      allowFullScreen
                      className="w-full h-full border-0"
                    />
                  ) : activeDirectUrl ? (
                    <video
                      key={activeVideo.id}
                      ref={videoElRef}
                      src={activeDirectUrl}
                      controls
                      playsInline
                      onTimeUpdate={handleVideoTimeUpdate}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center p-6 text-slate-300 text-center space-y-2">
                      <Film className="w-8 h-8 text-slate-500" />
                      <div className="text-sm font-semibold">
                        {activeVideo.sourceKind === 'uploaded_file'
                          ? 'Video này được tải cục bộ trên thiết bị giáo viên. Học sinh vẫn có thể trả lời các câu hỏi bên dưới.'
                          : 'Chưa tải được nguồn video này.'}
                      </div>
                    </div>
                  )}

                  {/* Auto-paused Interactive Quiz Overlay (Direct Video) */}
                  {activePromptQuestion && (() => {
                    const normOverlayQ = normalizeQuestion(
                      activePromptQuestion,
                      0,
                      activeVideo.durationSec || 36000
                    );
                    const overlayGraded = gradeVideoQuizResponse(
                      normOverlayQ,
                      responsesByQuestionId[normOverlayQ.id]
                    );
                    const typeMeta = VIDEO_QUIZ_TYPE_META[normOverlayQ.type];
                    return (
                      <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto z-20">
                        <div className="bg-white rounded-2xl border-2 border-amber-400 shadow-2xl w-full max-w-xl p-4 sm:p-5 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 text-xs font-extrabold">
                                <Clock className="w-3.5 h-3.5" />
                                <span>Mốc {formatSecondsMmSs(normOverlayQ.timestampSec)}</span>
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-lg border text-[11px] font-bold ${typeMeta.badgeClass}`}
                              >
                                {typeMeta.shortLabel}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={handleContinueVideo}
                              className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
                              aria-label="Đóng câu hỏi"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="text-sm sm:text-base font-bold text-slate-900 leading-snug">
                            <MathText text={normOverlayQ.question} inline />
                          </div>

                          {renderInteractiveWidget(normOverlayQ, true)}

                          {overlayGraded.isAnswered && (
                            <div className="p-3 rounded-xl bg-teal-50 border border-teal-200 text-xs text-teal-950 space-y-2">
                              <div>
                                <strong className={overlayGraded.isCorrect ? 'text-emerald-700' : 'text-rose-700'}>
                                  {overlayGraded.isCorrect ? 'Chính xác! ' : 'Chưa đúng. '}
                                </strong>
                                <MathText text={normOverlayQ.explanation} inline />
                              </div>
                              {normOverlayQ.evidenceQuote && (
                                <div className="text-[11px] text-teal-800 italic">
                                  Căn cứ tại {formatSecondsMmSs(normOverlayQ.timestampSec)}: &ldquo;{normOverlayQ.evidenceQuote}&rdquo;
                                </div>
                              )}
                              <button
                                type="button"
                                onClick={handleContinueVideo}
                                className="px-4 py-1.5 rounded-lg bg-[#0F4C3F] text-white font-bold cursor-pointer hover:bg-[#0A362C] inline-flex items-center gap-1.5"
                              >
                                <Play className="w-3.5 h-3.5" />
                                <span>Tiếp tục xem video</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* Description + Progress Bar */}
                <div className="p-4 sm:p-5 space-y-4">
                  {activeVideo.description && (
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {activeVideo.description}
                    </p>
                  )}

                  {/* Timeline Checkpoints */}
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                        Câu hỏi tương tác theo mốc thời gian ({answeredCount}/{activeVideo.questions.length} đã trả lời)
                      </div>
                      {activeVideo.questions.length > 0 && answeredCount > 0 && (
                        <div className="text-xs font-bold text-emerald-700 tabular-nums">
                          Đúng {correctCount}/{answeredCount} câu
                        </div>
                      )}
                    </div>

                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-amber-500 to-emerald-500 transition-all"
                        style={{
                          width: `${
                            activeVideo.questions.length > 0
                              ? Math.round((answeredCount / activeVideo.questions.length) * 100)
                              : 0
                          }%`,
                        }}
                      />
                    </div>

                    {/* Checkpoint Pills */}
                    <div className="flex flex-wrap gap-2">
                      {activeVideo.questions.map((rawQ, idx) => {
                        const q = normalizeQuestion(rawQ, idx, activeVideo.durationSec || 36000);
                        const graded = gradeVideoQuizResponse(q, responsesByQuestionId[q.id]);
                        const done = graded.isAnswered;
                        const right = graded.isCorrect;
                        return (
                          <button
                            key={q.id}
                            type="button"
                            onClick={() => handleJumpToTimestamp(q)}
                            className={`px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                              done
                                ? right
                                  ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
                                  : 'bg-rose-50 border-rose-300 text-rose-900'
                                : 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100'
                            }`}
                          >
                            <Clock className="w-3.5 h-3.5" />
                            <span>
                              Câu {idx + 1} · {formatSecondsMmSs(q.timestampSec)}
                            </span>
                            {done && (right ? '✓' : '✕')}
                          </button>
                        );
                      })}
                    </div>

                    {/* Full interactive question cards below player (easy for YouTube & mobile!) */}
                    {activeVideo.questions.length > 0 && (
                      <div className="space-y-3 pt-2">
                        {activeVideo.questions.map((rawQ, qIdx) => {
                          const q = normalizeQuestion(rawQ, qIdx, activeVideo.durationSec || 36000);
                          const graded = gradeVideoQuizResponse(q, responsesByQuestionId[q.id]);
                          const hasAnswered = graded.isAnswered;
                          const isRight = graded.isCorrect;
                          const typeMeta = VIDEO_QUIZ_TYPE_META[q.type];
                          return (
                            <div
                              key={q.id}
                              className={`p-3.5 sm:p-4 rounded-2xl border space-y-2.5 ${
                                hasAnswered
                                  ? isRight
                                    ? 'bg-emerald-50/50 border-emerald-300'
                                    : 'bg-rose-50/50 border-rose-300'
                                  : 'bg-slate-50/70 border-slate-200'
                              }`}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-xs font-extrabold text-[#0F4C3F] inline-flex items-center gap-1.5 flex-wrap">
                                  <span>Câu {qIdx + 1}</span>
                                  <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 font-mono text-[11px]">
                                    {formatSecondsMmSs(q.timestampSec)}
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded-md border text-[11px] font-bold ${typeMeta.badgeClass}`}
                                  >
                                    {typeMeta.shortLabel}
                                  </span>
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleJumpToTimestamp(q)}
                                  className="text-[11px] font-bold text-teal-700 hover:underline cursor-pointer"
                                >
                                  Mở đúng mốc này
                                </button>
                              </div>

                              <div className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                                <MathText text={q.question} inline />
                              </div>

                              {renderInteractiveWidget(q, false)}

                              {hasAnswered && (
                                <div className="p-2.5 rounded-xl bg-white/90 border border-slate-200 text-xs text-slate-700 leading-relaxed space-y-1">
                                  <div>
                                    <strong className={isRight ? 'text-emerald-700' : 'text-rose-700'}>
                                      {isRight ? 'Chính xác! ' : 'Chưa đúng. '}
                                    </strong>
                                    <MathText text={q.explanation} inline />
                                  </div>
                                  {q.evidenceQuote && (
                                    <div className="text-[11px] text-slate-500 italic">
                                      Căn cứ video ({formatSecondsMmSs(q.timestampSec)}): &ldquo;{q.evidenceQuote}&rdquo;
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Right: Video Library List */}
          <aside className="xl:col-span-4 space-y-3">
            <div className="text-xs font-extrabold uppercase tracking-wider text-slate-600 px-1">
              Danh sách Video Tương Tác ({filteredVideos.length})
            </div>

            <div className="space-y-2.5 max-h-[82vh] overflow-y-auto pr-1">
              {filteredVideos.map((v) => {
                const selected = activeVideo?.id === v.id;
                const done = completedSet.has(v.id);
                const thumbYtId =
                  v.sourceKind === 'youtube' ? extractYouTubeVideoId(v.videoUrl) : null;

                return (
                  <div
                    key={v.id}
                    className={`rounded-2xl border p-3 transition-all ${
                      selected
                        ? roleLabel === 'student'
                          ? 'bg-orange-50 border-orange-400 shadow-xs'
                          : 'bg-[#EFF7F3] border-[#0F4C3F] shadow-xs'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedVideoId(v.id)}
                      className="w-full text-left flex gap-3 cursor-pointer"
                    >
                      <div className="w-24 aspect-video rounded-xl overflow-hidden bg-slate-900 shrink-0 relative flex items-center justify-center">
                        {thumbYtId ? (
                          <img
                            src={buildYouTubeThumbnailUrl(thumbYtId)}
                            alt={v.title}
                            className="w-full h-full object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <Film className="w-6 h-6 text-amber-300" />
                        )}
                        <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/75 text-white text-[9px] font-mono">
                          {formatSecondsMmSs(v.durationSec || 60)}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="text-xs font-extrabold text-slate-900 line-clamp-2 leading-snug">
                          {v.title}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                          <span className="text-slate-500">Khối {v.grade}</span>
                          <span className="text-slate-400">·</span>
                          <span className="text-teal-700">{v.questions.length} câu</span>
                          <span className="text-slate-400">·</span>
                          <span className="text-amber-700 tabular-nums">+{v.xpReward} XP</span>
                        </div>
                        {roleLabel === 'teacher' ? (
                          <span
                            className={`inline-block text-[10px] font-bold px-1.5 py-0.5 rounded ${
                              v.isPublished
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            {v.isPublished ? 'Đã duyệt đăng' : 'Bản nháp'}
                          </span>
                        ) : done ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700">
                            <CheckCircle2 className="w-3 h-3" /> Đã hoàn thành · Đã nhận XP
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold text-orange-700">
                            Chưa xem · Trả lời để nhận XP
                          </span>
                        )}
                      </div>
                    </button>

                    {roleLabel === 'teacher' && (
                      <div className="flex flex-wrap items-center justify-end gap-1.5 pt-2 mt-2 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => void handleTogglePublish(v)}
                          className={`px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${
                            v.isPublished
                              ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                              : 'bg-emerald-600 text-white hover:bg-emerald-700'
                          }`}
                        >
                          {v.isPublished ? 'Chuyển nháp' : 'Duyệt đăng'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingVideo(v);
                            setStudioOpen(true);
                          }}
                          className="px-2 py-1 rounded-lg text-[10px] font-bold text-slate-600 hover:bg-slate-100 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" /> Sửa
                        </button>
                        {confirmDeleteId === v.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => void handleDeleteVideo(v)}
                              className="px-2 py-1 rounded-lg bg-rose-600 text-white text-[10px] font-bold cursor-pointer"
                            >
                              Xoá
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 rounded-lg bg-slate-200 text-slate-700 text-[10px] font-bold cursor-pointer"
                            >
                              Huỷ
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(v.id)}
                            className="px-2 py-1 rounded-lg text-[10px] font-bold text-rose-600 hover:bg-rose-50 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" /> Xoá
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </aside>
        </div>
      )}

      {/* Teacher Studio Modal */}
      {studioOpen && roleLabel === 'teacher' && teacherId && (
        <PhysicsLifeAutoQuizStudio
          teacherId={teacherId}
          defaultGrade={gradeFilter === 'all' ? '12' : gradeFilter}
          editingVideo={editingVideo}
          onClose={() => {
            setStudioOpen(false);
            setEditingVideo(null);
          }}
          onSaved={(saved) => {
            setStudioOpen(false);
            setEditingVideo(null);
            setSelectedVideoId(saved.id);
            showToast(
              'success',
              saved.isPublished
                ? `Đã duyệt đăng "${saved.title}" vào danh sách Video Tương Tác!`
                : `Đã lưu bản nháp "${saved.title}".`
            );
          }}
        />
      )}
    </div>
  );
}
