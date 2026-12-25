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
import type { PhysicsLifeVideo, VideoQuizQuestion } from '../types';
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
  const triggeredIdsRef = useRef<Set<string>>(new Set());
  const [activePromptQuestion, setActivePromptQuestion] = useState<VideoQuizQuestion | null>(null);
  const [answersByQuestionId, setAnswersByQuestionId] = useState<Record<string, number>>({});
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
    setActivePromptQuestion(null);
    setAnswersByQuestionId({});
    setCompletionBanner(null);
  }, [activeVideo?.id]);

  const completedSet = useMemo(() => new Set(awardedVideoIds), [awardedVideoIds]);

  const answeredCount = useMemo(() => {
    if (!activeVideo) return 0;
    return activeVideo.questions.filter((q) => typeof answersByQuestionId[q.id] === 'number').length;
  }, [activeVideo, answersByQuestionId]);

  const correctCount = useMemo(() => {
    if (!activeVideo) return 0;
    return activeVideo.questions.filter((q) => answersByQuestionId[q.id] === q.answerIndex).length;
  }, [activeVideo, answersByQuestionId]);

  const handleVideoTimeUpdate = () => {
    const el = videoElRef.current;
    if (!el || !activeVideo || activePromptQuestion) return;
    const t = el.currentTime;
    const nextDue = activeVideo.questions.find(
      (q) =>
        !triggeredIdsRef.current.has(q.id) &&
        typeof answersByQuestionId[q.id] !== 'number' &&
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
    nextAnswers: Record<string, number>
  ) => {
    if (roleLabel !== 'student' || savingXp) return;
    const total = video.questions.length;
    if (total === 0) return;

    const right = video.questions.filter((q) => nextAnswers[q.id] === q.answerIndex).length;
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

  const handleSelectAnswer = (q: VideoQuizQuestion, optIdx: number) => {
    if (!activeVideo) return;
    if (typeof answersByQuestionId[q.id] === 'number') return; // Lock answered choice

    const nextAnswers = { ...answersByQuestionId, [q.id]: optIdx };
    setAnswersByQuestionId(nextAnswers);

    const allDone = activeVideo.questions.every(
      (item) => typeof nextAnswers[item.id] === 'number'
    );
    if (allDone && roleLabel === 'student') {
      void finalizeStudentVideoCompletion(activeVideo, nextAnswers);
    }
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
                      key={activeVideo.id}
                      src={buildYouTubeEmbedUrl(activeYtId)}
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
                  {activePromptQuestion && (
                    <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto z-20">
                      <div className="bg-white rounded-2xl border-2 border-amber-400 shadow-2xl w-full max-w-xl p-4 sm:p-5 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 text-xs font-extrabold">
                            <Clock className="w-3.5 h-3.5" />
                            <span>Mốc {formatSecondsMmSs(activePromptQuestion.timestampSec)}</span>
                          </span>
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
                          <MathText text={activePromptQuestion.question} inline />
                        </div>

                        <div className="grid grid-cols-1 gap-2">
                          {activePromptQuestion.options.map((opt, optIdx) => {
                            const chosen = answersByQuestionId[activePromptQuestion.id];
                            const hasAnswered = typeof chosen === 'number';
                            const isRightOpt = optIdx === activePromptQuestion.answerIndex;
                            let cls =
                              'bg-slate-50 border-slate-200 text-slate-800 hover:border-amber-400';
                            if (hasAnswered) {
                              if (isRightOpt) {
                                cls = 'bg-emerald-50 border-emerald-500 text-emerald-950 font-bold';
                              } else if (chosen === optIdx) {
                                cls = 'bg-rose-50 border-rose-400 text-rose-900';
                              } else {
                                cls = 'bg-slate-50 border-slate-200 text-slate-400';
                              }
                            }
                            return (
                              <button
                                key={optIdx}
                                type="button"
                                disabled={hasAnswered}
                                onClick={() => handleSelectAnswer(activePromptQuestion, optIdx)}
                                className={`text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm flex items-start gap-2 cursor-pointer transition-colors disabled:cursor-default ${cls}`}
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

                        {typeof answersByQuestionId[activePromptQuestion.id] === 'number' && (
                          <div className="p-3 rounded-xl bg-teal-50 border border-teal-200 text-xs text-teal-950 space-y-2">
                            <div>
                              <strong>Giải thích: </strong>
                              <MathText text={activePromptQuestion.explanation} inline />
                            </div>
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
                  )}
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
                      {activeVideo.questions.map((q, idx) => {
                        const ans = answersByQuestionId[q.id];
                        const done = typeof ans === 'number';
                        const right = done && ans === q.answerIndex;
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
                        {activeVideo.questions.map((q, qIdx) => {
                          const chosen = answersByQuestionId[q.id];
                          const hasAnswered = typeof chosen === 'number';
                          const isRight = hasAnswered && chosen === q.answerIndex;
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
                                <span className="text-xs font-extrabold text-[#0F4C3F] inline-flex items-center gap-1.5">
                                  <span>Câu {qIdx + 1}</span>
                                  <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 font-mono text-[11px]">
                                    {formatSecondsMmSs(q.timestampSec)}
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

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {q.options.map((opt, optIdx) => {
                                  const isRightOpt = optIdx === q.answerIndex;
                                  let cls =
                                    'bg-white border-slate-200 text-slate-800 hover:border-teal-400';
                                  if (hasAnswered) {
                                    if (isRightOpt) {
                                      cls = 'bg-emerald-50 border-emerald-500 text-emerald-950 font-semibold';
                                    } else if (chosen === optIdx) {
                                      cls = 'bg-rose-50 border-rose-400 text-rose-900';
                                    }
                                  }
                                  return (
                                    <button
                                      key={optIdx}
                                      type="button"
                                      disabled={hasAnswered}
                                      onClick={() => handleSelectAnswer(q, optIdx)}
                                      className={`text-left px-3 py-2 rounded-xl border text-xs flex items-start gap-2 cursor-pointer transition-colors disabled:cursor-default ${cls}`}
                                    >
                                      <span className="font-extrabold shrink-0">
                                        {String.fromCharCode(65 + optIdx)}.
                                      </span>
                                      <MathText text={opt} inline className="flex-1" />
                                    </button>
                                  );
                                })}
                              </div>

                              {hasAnswered && (
                                <div className="p-2.5 rounded-xl bg-white/90 border border-slate-200 text-xs text-slate-700 leading-relaxed">
                                  <strong className={isRight ? 'text-emerald-700' : 'text-rose-700'}>
                                    {isRight ? 'Chính xác! ' : 'Chưa đúng. '}
                                  </strong>
                                  <MathText text={q.explanation} inline />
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
