import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Code2,
  Film,
  Link2,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { ChangeEvent } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  makePhysicsLifeVideoId,
  sanitizeVideoQuizQuestions,
  savePhysicsLifeVideo,
} from '../services/physicsLifeVideoService';
import { extractFriendlyFirestoreError } from '../services/firestoreService';
import type {
  PhysicsLifeVideo,
  PhysicsLifeVideoSourceKind,
  VideoQuizQuestion,
} from '../types';
import {
  buildYouTubeEmbedUrl,
  extractVideoKeyframesFromFile,
  extractYouTubeVideoId,
  fileToBase64,
  formatSecondsMmSs,
  sanitizeVideoHttpUrl,
  saveLocalPhysicsVideoBlob,
} from '../utils/physicsLifeLocalVideos';

const TOPICS = [
  'Đời sống hằng ngày',
  'Cơ học & Chuyển động',
  'Nhiệt học & Năng lượng',
  'Điện - Từ trường',
  'Quang học & Sóng',
  'Vật lí Hạt nhân',
];

const INLINE_VIDEO_MAX_BYTES = 10 * 1024 * 1024; // 10 MB raw (~13.3 MB base64)
const LOCAL_FILE_MAX_BYTES = 80 * 1024 * 1024; // 80 MB local preview + keyframe extraction
const AUTO_QUIZ_ENDPOINT = '/api/ai/video-auto-quiz';
const AUTO_QUIZ_TIMEOUT_MS = 75_000;

const QUESTION_TYPE_META: Record<string, { label: string; className: string }> = {
  hien_tuong: {
    label: 'Hiện tượng',
    className: 'bg-sky-50 border-sky-200 text-sky-800',
  },
  du_doan: {
    label: 'Dự đoán',
    className: 'bg-violet-50 border-violet-200 text-violet-800',
  },
  dung_sai: {
    label: 'Đúng / Sai',
    className: 'bg-teal-50 border-teal-200 text-teal-800',
  },
  bay_sai_lam: {
    label: 'Bẫy sai lầm',
    className: 'bg-rose-50 border-rose-200 text-rose-800',
  },
  cong_thuc_si: {
    label: 'Công thức / SI',
    className: 'bg-amber-50 border-amber-200 text-amber-800',
  },
};

function stripHtmlSnippet(raw: string): string {
  return raw
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 220);
}

interface PhysicsLifeAutoQuizStudioProps {
  teacherId: string;
  defaultGrade?: '10' | '11' | '12';
  editingVideo?: PhysicsLifeVideo | null;
  onClose: () => void;
  onSaved: (saved: PhysicsLifeVideo) => void;
}

export function PhysicsLifeAutoQuizStudio({
  teacherId,
  defaultGrade = '12',
  editingVideo = null,
  onClose,
  onSaved,
}: PhysicsLifeAutoQuizStudioProps) {
  const [inputMode, setInputMode] = useState<'link' | 'file'>(() =>
    editingVideo?.sourceKind === 'uploaded_file' ? 'file' : 'link'
  );
  const [videoUrl, setVideoUrl] = useState(() =>
    editingVideo && editingVideo.sourceKind !== 'uploaded_file' ? editingVideo.videoUrl : ''
  );
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string>('');
  const [grade, setGrade] = useState<'10' | '11' | '12'>(editingVideo?.grade || defaultGrade);
  const [topic, setTopic] = useState(editingVideo?.topic || TOPICS[0]);
  const [title, setTitle] = useState(editingVideo?.title || '');
  const [description, setDescription] = useState(editingVideo?.description || '');
  const [durationSec, setDurationSec] = useState<number>(editingVideo?.durationSec || 60);
  const [xpReward, setXpReward] = useState<number>(editingVideo?.xpReward ?? 25);
  const [questionCount, setQuestionCount] = useState<4 | 5>(5);

  const [questions, setQuestions] = useState<VideoQuizQuestion[]>(
    editingVideo?.questions || []
  );
  const [questionTypesById, setQuestionTypesById] = useState<Record<string, string>>({});
  const [videoSummary, setVideoSummary] = useState<string>('');
  const [analyzedMode, setAnalyzedMode] = useState<string>('');
  const [showJsonMode, setShowJsonMode] = useState(false);
  const [jsonDraftText, setJsonDraftText] = useState('');
  const [jsonParseError, setJsonParseError] = useState<string | null>(null);

  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    };
  }, [localPreviewUrl]);

  const ytId = useMemo(
    () => (inputMode === 'link' ? extractYouTubeVideoId(videoUrl) : null),
    [inputMode, videoUrl]
  );

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('video/')) {
      setErrorMsg('Vui lòng chọn tệp video hợp lệ (.mp4, .webm hoặc .mov).');
      return;
    }
    if (file.size > LOCAL_FILE_MAX_BYTES) {
      setErrorMsg('Tệp video quá lớn (tối đa 80 MB). Thầy/cô hãy chọn video ngắn hoặc dán link YouTube/MP4.');
      return;
    }
    if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    const preview = URL.createObjectURL(file);
    setSelectedFile(file);
    setLocalPreviewUrl(preview);
    setErrorMsg(null);
    setStatusMsg(`Đã chọn tệp "${file.name}" (${(file.size / (1024 * 1024)).toFixed(1)} MB).`);

    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').slice(0, 120));
    }

    const probe = document.createElement('video');
    probe.preload = 'metadata';
    probe.src = preview;
    probe.onloadedmetadata = () => {
      if (Number.isFinite(probe.duration) && probe.duration > 1) {
        setDurationSec(Math.round(probe.duration));
      }
      probe.src = '';
    };
  };

  const handleGenerateAutoQuiz = async () => {
    if (isGenerating) return;
    setErrorMsg(null);
    setStatusMsg(null);
    setJsonParseError(null);

    if (inputMode === 'link') {
      const cleanUrl = sanitizeVideoHttpUrl(videoUrl);
      if (!cleanUrl && !title.trim() && !description.trim()) {
        setErrorMsg('Vui lòng dán link video (YouTube/MP4) hoặc nhập mô tả video trước khi gọi AI.');
        return;
      }
    } else if (!selectedFile && !editingVideo && !title.trim() && !description.trim()) {
      setErrorMsg('Vui lòng chọn tệp video ngắn hoặc nhập mô tả nội dung video.');
      return;
    }

    setIsGenerating(true);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), AUTO_QUIZ_TIMEOUT_MS);
    const method = 'POST';

    try {
      let videoBase64 = '';
      let videoMimeType = '';
      let frames: Array<{ timestampSec: number; base64: string; mimeType: 'image/jpeg' }> = [];
      let detectedDuration = durationSec;

      if (inputMode === 'file' && selectedFile) {
        if (selectedFile.size <= INLINE_VIDEO_MAX_BYTES) {
          setStatusMsg('Đang tải tệp video ngắn để Gemini phân tích trực tiếp hình ảnh & âm thanh...');
          videoBase64 = await fileToBase64(selectedFile);
          videoMimeType = selectedFile.type || 'video/mp4';
        } else {
          setStatusMsg('Video > 10 MB — đang trích xuất 6 khung hình theo mốc thời gian cho Gemini...');
          const extracted = await extractVideoKeyframesFromFile(selectedFile, 6);
          detectedDuration = extracted.durationSec;
          frames = extracted.frames;
          setDurationSec(extracted.durationSec);
        }
      } else {
        setStatusMsg('Gemini đang phân tích video và soạn đa dạng câu hỏi Vật lí đời sống...');
      }

      const resp = await fetch(AUTO_QUIZ_ENDPOINT, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        signal: controller.signal,
        body: JSON.stringify({
          videoUrl: inputMode === 'link' ? sanitizeVideoHttpUrl(videoUrl) : '',
          title: title.trim(),
          description: description.trim(),
          grade,
          topic,
          durationSec: detectedDuration,
          questionCount,
          ...(videoBase64 ? { videoBase64, videoMimeType } : {}),
          ...(frames.length > 0 ? { frames } : {}),
        }),
      });

      const contentType = (resp.headers.get('content-type') || '').toLowerCase();
      const rawText = await resp.text();
      let data: {
        error?: string;
        videoTitle?: string;
        videoSummary?: string;
        analyzedMode?: string;
        youtubeAuthor?: string;
        questions?: Array<VideoQuizQuestion & { questionType?: string }>;
      } = {};

      if (rawText && contentType.includes('application/json')) {
        try {
          data = JSON.parse(rawText) as typeof data;
        } catch {
          data = {};
        }
      } else if (rawText) {
        try {
          data = JSON.parse(rawText) as typeof data;
        } catch {
          // Non-JSON response (often HTML error page or SPA rewrite)
        }
      }

      if (!resp.ok) {
        const serverDetail =
          data.error ||
          (rawText ? stripHtmlSnippet(rawText) : '') ||
          resp.statusText ||
          'Không rõ nguyên nhân';
        const hint =
          resp.status === 405
            ? ' Nguyên nhân thường gặp: trên Vercel, rewrite tĩnh đã chặn POST hoặc chưa deploy serverless function tại api/ai/video-auto-quiz.ts.'
            : resp.status === 404
              ? ' Không tìm thấy route API trên máy chủ.'
              : '';
        throw new Error(
          `[${method} ${AUTO_QUIZ_ENDPOINT} → HTTP ${resp.status}] ${serverDetail}${hint}`
        );
      }

      if (!Array.isArray(data.questions)) {
        const snippet = rawText ? stripHtmlSnippet(rawText) : 'phản hồi rỗng';
        throw new Error(
          `[${method} ${AUTO_QUIZ_ENDPOINT} → HTTP ${resp.status}] Máy chủ trả về dữ liệu không phải JSON hợp lệ (${contentType || 'unknown'}): ${snippet}`
        );
      }

      const rawTypeMap: Record<string, string> = {};
      data.questions.forEach((item) => {
        if (item && typeof item.id === 'string' && typeof item.questionType === 'string') {
          rawTypeMap[item.id] = item.questionType;
        }
      });

      const generated = sanitizeVideoQuizQuestions(data.questions, 10);
      if (generated.length === 0) {
        throw new Error('AI chưa sinh được câu hỏi hợp lệ. Thầy/cô bổ sung mô tả video rồi thử lại nhé.');
      }

      setQuestions(generated);
      setQuestionTypesById(rawTypeMap);
      setJsonDraftText(
        JSON.stringify(
          generated.map((q) => ({
            ...q,
            ...(rawTypeMap[q.id] ? { questionType: rawTypeMap[q.id] } : {}),
          })),
          null,
          2
        )
      );
      setShowJsonMode(false);
      if (!title.trim() && data.videoTitle) {
        setTitle(data.videoTitle);
      }
      if (data.videoSummary) {
        setVideoSummary(data.videoSummary);
        if (!description.trim()) {
          setDescription(data.videoSummary);
        }
      }
      setAnalyzedMode(data.analyzedMode || 'metadata');
      setStatusMsg(
        `Đã tự soạn ${generated.length} câu hỏi đa dạng (Khối ${grade}) và đổ thẳng vào Bước 2! Thầy/cô kiểm tra bản nháp rồi bấm «Duyệt đăng».`
      );
    } catch (err) {
      let msg = '';
      if (err instanceof DOMException && err.name === 'AbortError') {
        msg = `[${method} ${AUTO_QUIZ_ENDPOINT}] Quá thời gian chờ (${Math.round(AUTO_QUIZ_TIMEOUT_MS / 1000)}s). Vui lòng thử lại hoặc giảm dung lượng video.`;
      } else {
        msg = err instanceof Error ? err.message : String(err);
      }
      setErrorMsg(msg || `[${method} ${AUTO_QUIZ_ENDPOINT}] Không thể kết nối AI Auto-Quiz lúc này.`);
      setStatusMsg(null);
    } finally {
      window.clearTimeout(timeoutId);
      setIsGenerating(false);
    }
  };

  const toggleJsonView = () => {
    if (!showJsonMode) {
      setJsonDraftText(JSON.stringify(questions, null, 2));
      setJsonParseError(null);
      setShowJsonMode(true);
    } else {
      setShowJsonMode(false);
    }
  };

  const applyJsonDraft = () => {
    setJsonParseError(null);
    try {
      const parsed = JSON.parse(jsonDraftText);
      const list = Array.isArray(parsed)
        ? parsed
        : parsed && typeof parsed === 'object' && Array.isArray((parsed as { questions?: unknown }).questions)
          ? (parsed as { questions: unknown[] }).questions
          : null;
      if (!list) {
        setJsonParseError('JSON phải là mảng câu hỏi [...] hoặc object có thuộc tính "questions".');
        return;
      }
      const cleaned = sanitizeVideoQuizQuestions(list, 10);
      if (cleaned.length === 0) {
        setJsonParseError('Không tìm thấy câu hỏi hợp lệ nào trong JSON.');
        return;
      }
      setQuestions(cleaned);
      setShowJsonMode(false);
      setStatusMsg(`Đã áp dụng ${cleaned.length} câu hỏi từ JSON.`);
    } catch (err) {
      setJsonParseError(`Cú pháp JSON chưa hợp lệ: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const updateQuestionField = (
    idx: number,
    patch: Partial<VideoQuizQuestion>
  ) => {
    setQuestions((prev) =>
      prev.map((q, i) => (i === idx ? { ...q, ...patch } : q))
    );
  };

  const updateOption = (qIdx: number, optIdx: number, val: string) => {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx) return q;
        const nextOpts = [...q.options];
        nextOpts[optIdx] = val;
        return { ...q, options: nextOpts };
      })
    );
  };

  const addBlankQuestion = () => {
    if (questions.length >= 10) return;
    const lastTs = questions[questions.length - 1]?.timestampSec ?? 0;
    const nextTs = Math.min(durationSec, lastTs + 15);
    setQuestions((prev) => [
      ...prev,
      {
        id: `vq_${Date.now().toString(36)}_${prev.length}`,
        timestampSec: nextTs,
        question: '',
        options: ['', '', '', ''],
        answerIndex: 0,
        explanation: '',
      },
    ]);
  };

  const removeQuestion = (idx: number) => {
    setQuestions((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async (isPublished: boolean) => {
    if (isSaving) return;
    setErrorMsg(null);

    const safeTitle = title.trim();
    if (!safeTitle) {
      setErrorMsg('Vui lòng nhập tiêu đề video trước khi lưu.');
      return;
    }

    let sourceKind: PhysicsLifeVideoSourceKind = 'youtube';
    let finalVideoUrl = '';

    if (inputMode === 'link') {
      const cleanUrl = sanitizeVideoHttpUrl(videoUrl);
      if (!cleanUrl) {
        setErrorMsg('Vui lòng nhập đường dẫn video hợp lệ (bắt đầu bằng https:// hoặc http://).');
        return;
      }
      sourceKind = extractYouTubeVideoId(cleanUrl) ? 'youtube' : 'direct_url';
      finalVideoUrl = cleanUrl;
    } else {
      sourceKind = 'uploaded_file';
      if (!selectedFile && !editingVideo) {
        setErrorMsg('Vui lòng chọn tệp video ngắn trước khi lưu.');
        return;
      }
      finalVideoUrl = editingVideo?.videoUrl || '';
    }

    const cleanedQuestions = sanitizeVideoQuizQuestions(questions, 10);
    if (isPublished && cleanedQuestions.length === 0) {
      setErrorMsg('Cần có ít nhất 1 câu hỏi hợp lệ trước khi duyệt đăng. Hãy bấm «Tự soạn câu hỏi từ video» hoặc thêm câu hỏi thủ công.');
      return;
    }

    setIsSaving(true);
    try {
      const targetId = editingVideo?.id || makePhysicsLifeVideoId();
      if (inputMode === 'file' && selectedFile) {
        await saveLocalPhysicsVideoBlob(targetId, selectedFile);
        finalVideoUrl = `local://${targetId}`;
      } else if (inputMode === 'file' && editingVideo?.sourceKind === 'uploaded_file') {
        finalVideoUrl = editingVideo.videoUrl || `local://${targetId}`;
      }

      const saved = await savePhysicsLifeVideo({
        id: targetId,
        teacherId,
        grade,
        title: safeTitle,
        topic,
        description: description.trim() || videoSummary.trim(),
        sourceKind,
        videoUrl: finalVideoUrl,
        durationSec,
        xpReward,
        isPublished,
        questions: cleanedQuestions,
        isExistingDoc: Boolean(editingVideo),
      });

      onSaved(saved);
    } catch (err) {
      const msg = extractFriendlyFirestoreError(err);
      setErrorMsg(`Không thể lưu video lên Firebase: ${msg}`);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-[#0F4C3F] to-[#115E59] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Auto-Quiz · Vật lí &amp; Đời sống</span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold truncate">
              {editingVideo ? 'Chỉnh sửa Video Tương Tác' : 'Đăng video ngắn & Tự soạn câu hỏi bằng Gemini'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer shrink-0"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {/* Step 1: Video input & metadata */}
          <section className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                Bước 1 · Chọn nguồn video &amp; Khối lớp
              </div>
              <div className="inline-flex p-1 rounded-xl bg-white border border-slate-200 gap-1 text-xs">
                <button
                  type="button"
                  onClick={() => setInputMode('link')}
                  className={`px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                    inputMode === 'link'
                      ? 'bg-[#0F4C3F] text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Link2 className="w-3.5 h-3.5" />
                  <span>Link YouTube / MP4</span>
                </button>
                <button
                  type="button"
                  onClick={() => setInputMode('file')}
                  className={`px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                    inputMode === 'file'
                      ? 'bg-[#0F4C3F] text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Tải tệp video</span>
                </button>
              </div>
            </div>

            {inputMode === 'link' ? (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  Đường dẫn video (YouTube, YouTube Shorts, hoặc link trực tiếp .mp4/.webm)
                </label>
                <input
                  type="url"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://youtube.com/shorts/... hoặc https://www.youtube.com/watch?v=..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-[#0F4C3F]"
                />
              </div>
            ) : (
              <div className="space-y-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-4 py-2.5 rounded-xl bg-white border-2 border-dashed border-[#0F4C3F]/50 text-[#0F4C3F] text-xs font-bold inline-flex items-center gap-2 hover:bg-teal-50/50 cursor-pointer"
                  >
                    <Film className="w-4 h-4" />
                    <span>
                      {selectedFile
                        ? `Đổi video (${selectedFile.name})`
                        : 'Chọn tệp video ngắn (.mp4 / .webm / .mov)'}
                    </span>
                  </button>
                  <span className="text-[11px] text-slate-500 leading-snug max-w-md">
                    Video ≤ 10 MB được gửi trực tiếp cho Gemini phân tích hình ảnh &amp; âm thanh; video lớn hơn sẽ tự trích khung hình. Lưu ý: tệp tải lên lưu cục bộ trên máy này — nên dùng link YouTube/MP4 để mọi học sinh xem online.
                  </span>
                </div>
              </div>
            )}

            {/* Quick Live Preview */}
            {(ytId || (inputMode === 'link' && sanitizeVideoHttpUrl(videoUrl) && /\.(mp4|webm|mov)(\?|$)/i.test(videoUrl)) || localPreviewUrl) && (
              <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-950 max-w-md aspect-video">
                {ytId ? (
                  <iframe
                    src={buildYouTubeEmbedUrl(ytId)}
                    title="Xem trước video"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full h-full border-0"
                  />
                ) : (
                  <video
                    src={inputMode === 'file' ? localPreviewUrl : sanitizeVideoHttpUrl(videoUrl)}
                    controls
                    className="w-full h-full object-contain"
                  />
                )}
              </div>
            )}

            {/* Grade, Topic, Duration, XP */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600">Khối lớp</label>
                <select
                  value={grade}
                  onChange={(e) => setGrade(e.target.value as '10' | '11' | '12')}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-900"
                >
                  <option value="10">Khối 10</option>
                  <option value="11">Khối 11</option>
                  <option value="12">Khối 12</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600">Chủ đề</label>
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-900"
                >
                  {TOPICS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600">Thời lượng (giây)</label>
                <input
                  type="number"
                  min={10}
                  max={3600}
                  value={durationSec}
                  onChange={(e) =>
                    setDurationSec(Math.max(10, Math.min(3600, Number(e.target.value) || 60)))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-900 tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600">Thưởng XP khi hoàn thành</label>
                <input
                  type="number"
                  min={0}
                  max={200}
                  value={xpReward}
                  onChange={(e) =>
                    setXpReward(Math.max(0, Math.min(200, Number(e.target.value) || 0)))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-900 tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600">
                  Tiêu đề video (để trống AI tự gợi ý)
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={200}
                  placeholder="Ví dụ: Vì sao máy bay cất cánh được? (Nguyên lí Bernoulli)"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm text-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600">
                  Mô tả / ghi chú thêm cho Gemini (không bắt buộc)
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={1200}
                  placeholder="Tóm tắt hiện tượng chính trong video để AI đặt câu hỏi sát hơn..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm text-slate-900"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2 text-xs text-slate-700 font-semibold">
                <span>Số câu AI tự soạn:</span>
                {([4, 5] as const).map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setQuestionCount(cnt)}
                    className={`px-2.5 py-1 rounded-lg border font-bold cursor-pointer ${
                      questionCount === cnt
                        ? 'bg-amber-500 border-amber-500 text-white'
                        : 'bg-white border-slate-300 text-slate-700'
                    }`}
                  >
                    {cnt} câu
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={isGenerating}
                onClick={() => void handleGenerateAutoQuiz()}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-105 text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 shadow-sm cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Gemini đang phân tích video...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Tự soạn câu hỏi từ video (AI Auto-Quiz)</span>
                  </>
                )}
              </button>
            </div>
          </section>

          {/* Status / Error Feedback */}
          {errorMsg && (
            <div
              role="alert"
              className="p-3.5 rounded-2xl bg-rose-50 border border-rose-300 text-rose-900 text-xs sm:text-sm font-medium flex items-start gap-2.5"
            >
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="flex-1">{errorMsg}</div>
            </div>
          )}

          {statusMsg && !errorMsg && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-950 text-xs sm:text-sm font-medium flex items-start gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="flex-1">
                {statusMsg}
                {analyzedMode && (
                  <span className="ml-2 text-[11px] font-bold text-emerald-800">
                    (Chế độ:{' '}
                    {analyzedMode === 'inline_video'
                      ? 'Phân tích video trực tiếp'
                      : analyzedMode === 'keyframes'
                        ? 'Phân tích khung hình trích xuất'
                        : 'Phân tích metadata & ngữ cảnh'}
                    )
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Step 2: Draft Review & Edit */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                  Bước 2 · Bản nháp câu hỏi tương tác ({questions.length} câu)
                </div>
                <p className="text-[11px] text-slate-500">
                  Chỉnh nhanh mốc thời gian (giây), nội dung, đáp án đúng (0–3) hoặc giải thích rồi bấm «Duyệt đăng».
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={toggleJsonView}
                  className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Code2 className="w-3.5 h-3.5" />
                  <span>{showJsonMode ? 'Chỉnh trực quan' : 'Xem / sửa JSON'}</span>
                </button>
                <button
                  type="button"
                  onClick={addBlankQuestion}
                  disabled={questions.length >= 10}
                  className="px-3 py-1.5 rounded-xl border border-teal-300 bg-teal-50 text-xs font-bold text-teal-900 hover:bg-teal-100 inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm câu</span>
                </button>
              </div>
            </div>

            {showJsonMode ? (
              <div className="space-y-2">
                <textarea
                  value={jsonDraftText}
                  onChange={(e) => setJsonDraftText(e.target.value)}
                  rows={14}
                  className="w-full p-3.5 rounded-2xl border border-slate-300 bg-slate-950 text-emerald-300 font-mono text-xs leading-relaxed focus:outline-none focus:border-teal-500"
                />
                {jsonParseError && (
                  <div className="text-xs font-bold text-rose-700">{jsonParseError}</div>
                )}
                <button
                  type="button"
                  onClick={applyJsonDraft}
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer hover:bg-slate-800"
                >
                  Áp dụng JSON vào bản nháp
                </button>
              </div>
            ) : questions.length === 0 ? (
              <div className="p-8 rounded-2xl border-2 border-dashed border-slate-200 text-center space-y-2 text-slate-500">
                <Sparkles className="w-7 h-7 mx-auto text-amber-500" />
                <div className="text-sm font-bold text-slate-700">
                  Chưa có câu hỏi bản nháp nào
                </div>
                <div className="text-xs">
                  Bấm <strong>«Tự soạn câu hỏi từ video (AI Auto-Quiz)»</strong> phía trên để Gemini tạo ngay 4–5 câu hỏi Vật lí đời sống kèm timestampSec!
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {questions.map((q, qIdx) => (
                  <div
                    key={q.id}
                    className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 shadow-2xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-1 rounded-lg bg-[#0F4C3F] text-white text-xs font-extrabold">
                          Câu {qIdx + 1}
                        </span>
                        {questionTypesById[q.id] && QUESTION_TYPE_META[questionTypesById[q.id]] && (
                          <span
                            className={`px-2 py-0.5 rounded-lg border text-[11px] font-bold ${
                              QUESTION_TYPE_META[questionTypesById[q.id]].className
                            }`}
                          >
                            {QUESTION_TYPE_META[questionTypesById[q.id]].label}
                          </span>
                        )}
                        <label className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
                          <Clock className="w-3.5 h-3.5 text-amber-600" />
                          <span>Mốc giây:</span>
                          <input
                            type="number"
                            min={0}
                            max={36000}
                            value={q.timestampSec}
                            onChange={(e) =>
                              updateQuestionField(qIdx, {
                                timestampSec: Math.max(0, Math.round(Number(e.target.value) || 0)),
                              })
                            }
                            className="w-14 bg-white border border-amber-300 rounded px-1.5 py-0.5 text-xs font-mono text-center"
                          />
                          <span className="text-[11px] text-amber-800 font-mono">
                            ({formatSecondsMmSs(q.timestampSec)})
                          </span>
                        </label>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeQuestion(qIdx)}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                        title="Xoá câu này"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-600">Nội dung câu hỏi</label>
                      <input
                        type="text"
                        value={q.question}
                        onChange={(e) => updateQuestionField(qIdx, { question: e.target.value })}
                        placeholder="Nhập câu hỏi Vật lí đời sống..."
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm font-medium text-slate-900"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {q.options.map((opt, optIdx) => {
                        const isRight = q.answerIndex === optIdx;
                        return (
                          <div
                            key={optIdx}
                            className={`flex items-center gap-2 p-2 rounded-xl border ${
                              isRight
                                ? 'bg-emerald-50 border-emerald-400'
                                : 'bg-slate-50 border-slate-200'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => updateQuestionField(qIdx, { answerIndex: optIdx })}
                              className={`w-7 h-7 rounded-lg text-xs font-extrabold shrink-0 cursor-pointer ${
                                isRight
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-white border border-slate-300 text-slate-600 hover:border-emerald-400'
                              }`}
                              title="Chọn làm đáp án đúng"
                            >
                              {String.fromCharCode(65 + optIdx)}
                            </button>
                            <input
                              type="text"
                              value={opt}
                              onChange={(e) => updateOption(qIdx, optIdx, e.target.value)}
                              placeholder={`Lựa chọn ${String.fromCharCode(65 + optIdx)}...`}
                              className="flex-1 min-w-0 bg-transparent text-xs text-slate-900 focus:outline-none"
                            />
                          </div>
                        );
                      })}
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-600">
                        Giải thích ngắn (hiện sau khi học sinh trả lời)
                      </label>
                      <input
                        type="text"
                        value={q.explanation}
                        onChange={(e) => updateQuestionField(qIdx, { explanation: e.target.value })}
                        placeholder="Giải thích ngắn gọn nguyên lí Vật lí..."
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-800 bg-slate-50/70"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Footer Actions */}
        <div className="px-5 sm:px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            Hủy
          </button>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={isSaving}
              onClick={() => void handleSave(false)}
              className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-xs sm:text-sm font-bold cursor-pointer disabled:opacity-60"
            >
              Lưu bản nháp
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={() => void handleSave(true)}
              className="px-5 py-2.5 rounded-xl bg-[#0F4C3F] hover:bg-[#0A362C] text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 shadow-sm cursor-pointer disabled:opacity-60"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang lưu...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Duyệt đăng vào Video Tương Tác</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
