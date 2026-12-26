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
  VideoQuizQuestionType,
  VideoQuizTrueFalseItem,
} from '../types';
import {
  buildYouTubeEmbedUrl,
  extractYouTubeVideoId,
  fileToBase64,
  formatSecondsMmSs,
  loadLocalPhysicsVideoBlob,
  sanitizeVideoHttpUrl,
  saveLocalPhysicsVideoBlob,
} from '../utils/physicsLifeLocalVideos';
import {
  normalizeQuestion,
  switchQuestionType,
  VIDEO_QUIZ_TYPES,
  VIDEO_QUIZ_TYPE_META,
} from '../utils/videoQuizQuestions';

const TOPICS = [
  'Đời sống hằng ngày',
  'Cơ học & Chuyển động',
  'Nhiệt học & Năng lượng',
  'Điện - Từ trường',
  'Quang học & Sóng',
  'Vật lí Hạt nhân',
];

const INLINE_VIDEO_MAX_BYTES = 15 * 1024 * 1024; // 15 MB inlineData ceiling (~20 MB base64)
const LOCAL_FILE_MAX_BYTES = 80 * 1024 * 1024; // 80 MB local playback limit
const AUTO_QUIZ_ENDPOINT = '/api/ai/video-auto-quiz';
const AUTO_QUIZ_TIMEOUT_MS = 90_000;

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
  const [questionCount, setQuestionCount] = useState<3 | 4 | 5>(5);

  const [questions, setQuestions] = useState<VideoQuizQuestion[]>(() =>
    (editingVideo?.questions || []).map((q, idx) =>
      normalizeQuestion(q, idx, editingVideo?.durationSec || 36000)
    )
  );
  const [newPhraseDraftByQId, setNewPhraseDraftByQId] = useState<Record<string, string>>({});
  const [videoSummary, setVideoSummary] = useState<string>('');
  const [analyzedMode, setAnalyzedMode] = useState<string>('');
  const [showJsonMode, setShowJsonMode] = useState(false);
  const [jsonDraftText, setJsonDraftText] = useState('');
  const [jsonParseError, setJsonParseError] = useState<string | null>(null);

  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [ytSeekState, setYtSeekState] = useState<{ startSec: number; nonce: number }>({
    startSec: 0,
    nonce: 0,
  });
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewContainerRef = useRef<HTMLDivElement | null>(null);
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const previewIframeRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    return () => {
      if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    };
  }, [localPreviewUrl]);

  // Load existing local video preview when editing an uploaded video
  useEffect(() => {
    if (editingVideo?.sourceKind !== 'uploaded_file' || selectedFile || localPreviewUrl) return;
    let active = true;
    loadLocalPhysicsVideoBlob(editingVideo.id)
      .then((blob) => {
        if (!active || !blob) return;
        const url = URL.createObjectURL(blob);
        setLocalPreviewUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [editingVideo?.id, editingVideo?.sourceKind, selectedFile, localPreviewUrl]);

  const ytId = useMemo(
    () => (inputMode === 'link' ? extractYouTubeVideoId(videoUrl) : null),
    [inputMode, videoUrl]
  );

  const directLinkUrl = useMemo(
    () => (inputMode === 'link' && !ytId ? sanitizeVideoHttpUrl(videoUrl) : ''),
    [inputMode, ytId, videoUrl]
  );

  const hasPreviewPlayer = Boolean(ytId || directLinkUrl || localPreviewUrl);

  const seekPreviewToTimestamp = (sec: number) => {
    const clampedSec = Math.max(0, Math.min(durationSec, Math.round(sec)));
    if (previewContainerRef.current) {
      previewContainerRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    if (ytId) {
      try {
        previewIframeRef.current?.contentWindow?.postMessage(
          JSON.stringify({ event: 'command', func: 'seekTo', args: [clampedSec, true] }),
          '*'
        );
        previewIframeRef.current?.contentWindow?.postMessage(
          JSON.stringify({ event: 'command', func: 'playVideo', args: [] }),
          '*'
        );
      } catch {
        // Fallback to updating embed URL below
      }
      setYtSeekState((prev) => ({ startSec: clampedSec, nonce: prev.nonce + 1 }));
      setStatusMsg(`Đang tua video preview tới mốc ${formatSecondsMmSs(clampedSec)}...`);
      return;
    }

    const vid = previewVideoRef.current;
    if (vid) {
      try {
        vid.currentTime = clampedSec;
        void vid.play().catch(() => {});
        setStatusMsg(`Đang phát video preview tại mốc ${formatSecondsMmSs(clampedSec)}.`);
      } catch {
        setErrorMsg(`Trình duyệt chưa sẵn sàng tua tới mốc ${formatSecondsMmSs(clampedSec)}.`);
      }
    }
  };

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

    const cleanUrl = inputMode === 'link' ? sanitizeVideoHttpUrl(videoUrl) : '';
    let activeBlob: Blob | null = selectedFile;
    let activeMime = selectedFile?.type || 'video/mp4';

    // Strict input media guardrail: never allow metadata-only calls
    if (inputMode === 'link') {
      if (!cleanUrl) {
        setErrorMsg(
          'Thiếu đường dẫn video hợp lệ (YouTube hoặc link tệp .mp4/.webm trực tiếp). Hệ thống dừng lại để tránh đoán câu hỏi từ tiêu đề/mô tả.'
        );
        return;
      }
    } else {
      if (!activeBlob && editingVideo?.sourceKind === 'uploaded_file') {
        activeBlob = await loadLocalPhysicsVideoBlob(editingVideo.id);
        if (activeBlob && activeBlob.type) {
          activeMime = activeBlob.type;
        }
      }
      if (!activeBlob) {
        setErrorMsg(
          'Chưa có tệp video media hợp lệ ở trạng thái sẵn sàng. Vui lòng chọn tệp video ngắn (.mp4 / .webm / .mov ≤ 15 MB) trước khi gọi AI.'
        );
        return;
      }
      if (!activeMime.startsWith('video/')) {
        setErrorMsg('Định dạng tệp không phải video hợp lệ (.mp4, .webm hoặc .mov).');
        return;
      }
      if (activeBlob.size > INLINE_VIDEO_MAX_BYTES) {
        setErrorMsg(
          `Tệp video có dung lượng ${(activeBlob.size / (1024 * 1024)).toFixed(1)} MB vượt quá giới hạn phân tích trực tiếp 15 MB. Thầy/cô vui lòng nén video ≤ 15 MB hoặc dán link video trực tiếp (hệ thống không đoán câu hỏi từ khung hình rời hay tiêu đề).`
        );
        return;
      }
    }

    setIsGenerating(true);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), AUTO_QUIZ_TIMEOUT_MS);
    const method = 'POST';

    try {
      let videoBase64 = '';
      let videoMimeType = '';

      if (inputMode === 'file' && activeBlob) {
        setStatusMsg('Đang đọc toàn bộ dữ liệu video (inlineData) để Gemini xem hình & nghe tiếng...');
        const fileForRead =
          activeBlob instanceof File
            ? activeBlob
            : new File([activeBlob], 'video.mp4', { type: activeMime });
        videoBase64 = await fileToBase64(fileForRead);
        videoMimeType = activeMime;
        if (!videoBase64 || videoBase64.length < 128) {
          throw new Error(
            'Không đọc được dữ liệu video inlineData từ tệp đã chọn. Hệ thống dừng lại để không đoán câu hỏi.'
          );
        }
      } else {
        setStatusMsg('Đang nạp video media (fileData) cho Gemini xem hình ảnh & lời nói...');
      }

      const resp = await fetch(AUTO_QUIZ_ENDPOINT, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        signal: controller.signal,
        body: JSON.stringify({
          videoUrl: cleanUrl,
          title: title.trim(),
          description: description.trim(),
          grade,
          topic,
          durationSec,
          questionCount,
          ...(videoBase64 ? { videoBase64, videoMimeType } : {}),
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

      if (rawText && (contentType.includes('application/json') || rawText.trim().startsWith('{'))) {
        try {
          data = JSON.parse(rawText) as typeof data;
        } catch {
          data = {};
        }
      }

      if (!resp.ok) {
        const serverDetail =
          data.error ||
          (rawText ? stripHtmlSnippet(rawText) : '') ||
          resp.statusText ||
          'Không rõ nguyên nhân';
        const hint =
          resp.status === 413
            ? ' Tệp video vượt giới hạn kích thước request máy chủ (~4.5 MB trên Vercel). Hãy dùng video ≤ 3 MB hoặc dán link tệp MP4/YouTube.'
            : resp.status === 405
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

      const generated = sanitizeVideoQuizQuestions(
        data.questions,
        10,
        durationSec > 0 ? durationSec : 36000
      );
      if (generated.length === 0) {
        throw new Error(
          'AI không tìm thấy đủ căn cứ hình ảnh/lời nói hợp lệ trong video để đặt câu hỏi. Thầy/cô vui lòng kiểm tra lại video.'
        );
      }

      setQuestions(generated);
      setJsonDraftText(JSON.stringify(generated, null, 2));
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
      setAnalyzedMode(data.analyzedMode || 'inlineData');
      setStatusMsg(
        `Đã xem video thật và tự soạn ${generated.length} câu hỏi có trích dẫn căn cứ + mốc giây (Khối ${grade}). Bấm vào mốc giây (vd 00:12) trên từng thẻ để tua video kiểm tra nhanh!`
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
      const cleaned = sanitizeVideoQuizQuestions(
        list,
        10,
        durationSec > 0 ? durationSec : 36000
      );
      if (cleaned.length === 0) {
        setJsonParseError('Không tìm thấy câu hỏi hợp lệ nào trong JSON (mỗi câu cần có nội dung "question").');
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

  const handleChangeQuestionType = (idx: number, nextType: VideoQuizQuestionType) => {
    setQuestions((prev) =>
      prev.map((q, i) => (i === idx ? switchQuestionType(q, nextType, durationSec) : q))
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

  const updateTfItem = (
    qIdx: number,
    tfIdx: number,
    patch: Partial<VideoQuizTrueFalseItem>
  ) => {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx) return q;
        const current =
          q.tfItems && q.tfItems.length > 0
            ? q.tfItems
            : [{ id: `${q.id}_tf_0`, text: q.question || '', isTrue: q.correctBool ?? true }];
        const nextItems = current.map((item, j) => (j === tfIdx ? { ...item, ...patch } : item));
        return {
          ...q,
          tfItems: nextItems,
          correctBool: nextItems[0]?.isTrue ?? true,
        };
      })
    );
  };

  const addTfItem = (qIdx: number) => {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx) return q;
        const current = q.tfItems || [];
        if (current.length >= 4) return q;
        const nextItems: VideoQuizTrueFalseItem[] = [
          ...current,
          {
            id: `${q.id}_tf_${Date.now().toString(36)}_${current.length}`,
            text: '',
            isTrue: true,
          },
        ];
        return { ...q, tfItems: nextItems, correctBool: nextItems[0]?.isTrue ?? true };
      })
    );
  };

  const removeTfItem = (qIdx: number, tfIdx: number) => {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx) return q;
        const current = q.tfItems || [];
        if (current.length <= 1) return q;
        const nextItems = current.filter((_, j) => j !== tfIdx);
        return { ...q, tfItems: nextItems, correctBool: nextItems[0]?.isTrue ?? true };
      })
    );
  };

  const addAcceptedPhrase = (qIdx: number, qId: string) => {
    const raw = (newPhraseDraftByQId[qId] || '').trim();
    if (!raw) return;
    const parts = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) return;

    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx) return q;
        const existing = q.acceptedAnswers || [];
        const seen = new Set(existing.map((x) => x.toLowerCase()));
        const next = [...existing];
        for (const p of parts) {
          if (!seen.has(p.toLowerCase()) && next.length < 12) {
            seen.add(p.toLowerCase());
            next.push(p.slice(0, 140));
          }
        }
        return { ...q, acceptedAnswers: next };
      })
    );
    setNewPhraseDraftByQId((prev) => ({ ...prev, [qId]: '' }));
  };

  const removeAcceptedPhrase = (qIdx: number, phraseIdx: number) => {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx) return q;
        const existing = q.acceptedAnswers || [];
        if (existing.length <= 1) return q;
        return {
          ...q,
          acceptedAnswers: existing.filter((_, j) => j !== phraseIdx),
        };
      })
    );
  };

  const addBlankQuestion = () => {
    if (questions.length >= 10) return;
    const lastTs = questions[questions.length - 1]?.timestampSec ?? 0;
    const nextTs = Math.max(0, Math.min(durationSec, lastTs + 15));
    const nextType = VIDEO_QUIZ_TYPES[questions.length % VIDEO_QUIZ_TYPES.length];
    const blank = normalizeQuestion(
      {
        id: `vq_${Date.now().toString(36)}_${questions.length}`,
        type: nextType,
        timestampSec: nextTs,
        evidenceQuote: '',
        question: '',
        options: ['', '', '', ''],
        answerIndex: 0,
        correctBool: true,
        tfItems: [{ id: `tf_${Date.now().toString(36)}`, text: '', isTrue: true }],
        correctNumber: 0,
        unit: '',
        tolerance: 0.05,
        acceptedAnswers: ['đáp án mẫu'],
        explanation: '',
      },
      questions.length,
      durationSec
    );
    setQuestions((prev) => [...prev, blank]);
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

    const cleanedQuestions = sanitizeVideoQuizQuestions(
      questions,
      10,
      durationSec > 0 ? durationSec : 36000
    );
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
                    Bắt buộc dùng video media thật ≤ 15 MB để gửi trực tiếp (`inlineData`) cho Gemini xem hình &amp; nghe lời nói (tuyệt đối không đoán từ tiêu đề/mô tả). Nên dùng link YouTube hoặc MP4 trực tiếp để mọi học sinh xem online.
                  </span>
                </div>
              </div>
            )}

            {/* Quick Live Preview (with click-to-seek support from Step 2 cards) */}
            {hasPreviewPlayer && (
              <div
                ref={previewContainerRef}
                className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-950 max-w-md aspect-video"
              >
                {ytId ? (
                  <iframe
                    key={`${ytId}_${ytSeekState.nonce}`}
                    ref={previewIframeRef}
                    src={buildYouTubeEmbedUrl(ytId, {
                      startSec: ytSeekState.startSec,
                      autoplay: ytSeekState.nonce > 0,
                    })}
                    title="Xem trước video"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full h-full border-0"
                  />
                ) : (
                  <video
                    ref={previewVideoRef}
                    src={inputMode === 'file' ? localPreviewUrl : directLinkUrl}
                    controls
                    playsInline
                    onLoadedMetadata={(e) => {
                      const d = e.currentTarget.duration;
                      if (Number.isFinite(d) && d > 1) {
                        setDurationSec(Math.round(d));
                      }
                    }}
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
                {([3, 4, 5] as const).map((cnt) => (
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
                    (Media: {analyzedMode === 'fileData' ? 'fileData trực tuyến' : 'inlineData tệp video'})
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
                  Chọn định dạng trả lời trên từng thẻ (MCQ / Đúng-Sai / Điền số / Điền từ), chỉnh mốc giây (0–{durationSec}s) hoặc giải thích rồi bấm «Duyệt đăng».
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
                  Bấm <strong>«Tự soạn câu hỏi từ video (AI Auto-Quiz)»</strong> phía trên để Gemini tạo ngay câu hỏi Vật lí đời sống đa định dạng kèm timestampSec!
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {questions.map((rawQ, qIdx) => {
                  const q = normalizeQuestion(rawQ, qIdx, durationSec);
                  const formatMeta = VIDEO_QUIZ_TYPE_META[q.type];
                  const pedMeta = q.questionType ? QUESTION_TYPE_META[q.questionType] : null;
                  const tfList =
                    q.tfItems && q.tfItems.length > 0
                      ? q.tfItems
                      : [{ id: `${q.id}_tf_0`, text: q.question || '', isTrue: q.correctBool ?? true }];
                  const acceptedList = q.acceptedAnswers || ['đáp án mẫu'];

                  return (
                    <div
                      key={q.id}
                      className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 shadow-2xs"
                    >
                      {/* Card Header */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2.5 py-1 rounded-lg bg-[#0F4C3F] text-white text-xs font-extrabold">
                            Câu {qIdx + 1}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-lg border text-[11px] font-bold ${formatMeta.badgeClass}`}
                          >
                            {formatMeta.shortLabel}
                          </span>
                          {pedMeta && (
                            <span
                              className={`px-2 py-0.5 rounded-lg border text-[11px] font-semibold ${pedMeta.className}`}
                            >
                              {pedMeta.label}
                            </span>
                          )}
                          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
                            <Clock className="w-3.5 h-3.5 text-amber-600" />
                            <span>Mốc giây:</span>
                            <input
                              type="number"
                              min={0}
                              max={durationSec}
                              value={q.timestampSec}
                              onChange={(e) =>
                                updateQuestionField(qIdx, {
                                  timestampSec: Math.max(
                                    0,
                                    Math.min(durationSec, Math.round(Number(e.target.value) || 0))
                                  ),
                                })
                              }
                              aria-label={`Mốc giây câu ${qIdx + 1}`}
                              className="w-14 bg-white border border-amber-300 rounded px-1.5 py-0.5 text-xs font-mono text-center"
                            />
                            <button
                              type="button"
                              disabled={!hasPreviewPlayer}
                              onClick={() => seekPreviewToTimestamp(q.timestampSec)}
                              title={
                                hasPreviewPlayer
                                  ? `Tua video preview tới mốc ${formatSecondsMmSs(q.timestampSec)}`
                                  : 'Chưa có trình phát video preview'
                              }
                              className="px-2 py-0.5 rounded-md bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-mono font-extrabold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                              {formatSecondsMmSs(q.timestampSec)}
                            </button>
                          </div>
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

                      {/* Per-card 4-Type Selector */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-bold text-slate-600 mr-1">
                          Loại câu hỏi:
                        </span>
                        {VIDEO_QUIZ_TYPES.map((t) => {
                          const active = q.type === t;
                          return (
                            <button
                              key={t}
                              type="button"
                              onClick={() => handleChangeQuestionType(qIdx, t)}
                              className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors ${
                                active
                                  ? 'bg-slate-900 border-slate-900 text-white'
                                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                              }`}
                            >
                              {VIDEO_QUIZ_TYPE_META[t].shortLabel}
                            </button>
                          );
                        })}
                      </div>

                      {/* Question Prompt */}
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-600">
                          Nội dung câu hỏi
                        </label>
                        <input
                          type="text"
                          value={q.question}
                          onChange={(e) => updateQuestionField(qIdx, { question: e.target.value })}
                          placeholder="Nhập câu hỏi Vật lí đời sống..."
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm font-medium text-slate-900"
                        />
                      </div>

                      {/* Grounded Evidence Quote */}
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-sky-900">
                          Căn cứ trong video (lời thoại / chi tiết hình ảnh tại {formatSecondsMmSs(q.timestampSec)})
                        </label>
                        <input
                          type="text"
                          value={q.evidenceQuote || ''}
                          onChange={(e) =>
                            updateQuestionField(qIdx, { evidenceQuote: e.target.value })
                          }
                          placeholder="Ví dụ: Người nói nhắc tới hiện tượng dòng điện xoáy làm nóng đáy nồi..."
                          className="w-full px-3 py-1.5 rounded-xl border border-sky-200 bg-sky-50/50 text-xs text-sky-950"
                        />
                      </div>

                      {/* Type-specific Answer Area */}
                      {q.type === 'mcq' && (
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
                      )}

                      {q.type === 'true_false' && (
                        <div className="space-y-2 rounded-xl border border-teal-200 bg-teal-50/40 p-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] font-bold text-teal-900">
                              {tfList.length > 1
                                ? `Chùm ${tfList.length} nhận định Đúng / Sai`
                                : 'Nhận định Đúng / Sai'}
                            </span>
                            {tfList.length < 4 && (
                              <button
                                type="button"
                                onClick={() => addTfItem(qIdx)}
                                className="px-2.5 py-1 rounded-lg bg-white border border-teal-300 text-[11px] font-bold text-teal-800 hover:bg-teal-50 inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                                <span>Thêm nhận định</span>
                              </button>
                            )}
                          </div>
                          <div className="space-y-2">
                            {tfList.map((item, tfIdx) => (
                              <div
                                key={item.id}
                                className="flex flex-wrap sm:flex-nowrap items-center gap-2 bg-white p-2 rounded-xl border border-slate-200"
                              >
                                <span className="text-[11px] font-extrabold text-slate-500 w-5 text-center shrink-0">
                                  {String.fromCharCode(97 + tfIdx)})
                                </span>
                                <input
                                  type="text"
                                  value={item.text}
                                  onChange={(e) =>
                                    updateTfItem(qIdx, tfIdx, { text: e.target.value })
                                  }
                                  placeholder="Nhập phát biểu Đúng/Sai để học sinh đánh giá..."
                                  className="flex-1 min-w-0 text-xs text-slate-900 focus:outline-none"
                                />
                                <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => updateTfItem(qIdx, tfIdx, { isTrue: true })}
                                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                                      item.isTrue
                                        ? 'bg-emerald-600 text-white'
                                        : 'text-slate-600 hover:bg-white'
                                    }`}
                                  >
                                    Đúng
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => updateTfItem(qIdx, tfIdx, { isTrue: false })}
                                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                                      !item.isTrue
                                        ? 'bg-rose-600 text-white'
                                        : 'text-slate-600 hover:bg-white'
                                    }`}
                                  >
                                    Sai
                                  </button>
                                </div>
                                {tfList.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => removeTfItem(qIdx, tfIdx)}
                                    className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                                    title="Xoá nhận định này"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {q.type === 'number_fill' && (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 rounded-xl border border-amber-200 bg-amber-50/40 p-3">
                          <div className="space-y-1">
                            <label className="text-[11px] font-bold text-amber-900 block">
                              Đáp án số chuẩn
                            </label>
                            <input
                              type="number"
                              step="any"
                              value={q.correctNumber ?? 0}
                              onChange={(e) => {
                                const v = Number(e.target.value);
                                updateQuestionField(qIdx, {
                                  correctNumber: Number.isFinite(v) ? v : 0,
                                });
                              }}
                              className="w-full px-3 py-1.5 rounded-lg border border-amber-300 bg-white text-xs font-mono font-bold text-slate-900"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[11px] font-bold text-amber-900 block">
                              Đơn vị chuẩn SI (tuỳ chọn)
                            </label>
                            <input
                              type="text"
                              value={q.unit ?? ''}
                              onChange={(e) =>
                                updateQuestionField(qIdx, { unit: e.target.value.slice(0, 32) })
                              }
                              placeholder="Ví dụ: m/s, N, J, kg..."
                              className="w-full px-3 py-1.5 rounded-lg border border-amber-300 bg-white text-xs font-semibold text-slate-900"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[11px] font-bold text-amber-900 block">
                              Sai số chấp nhận (±)
                            </label>
                            <input
                              type="number"
                              min={0}
                              step="any"
                              value={q.tolerance ?? 0.05}
                              onChange={(e) => {
                                const v = Number(e.target.value);
                                updateQuestionField(qIdx, {
                                  tolerance: Number.isFinite(v) ? Math.max(0, v) : 0.05,
                                });
                              }}
                              className="w-full px-3 py-1.5 rounded-lg border border-amber-300 bg-white text-xs font-mono text-slate-900"
                            />
                          </div>
                        </div>
                      )}

                      {q.type === 'text_fill' && (
                        <div className="space-y-2 rounded-xl border border-violet-200 bg-violet-50/40 p-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] font-bold text-violet-900">
                              Các từ / cụm từ đáp án được chấp nhận (không phân biệt hoa/thường)
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {acceptedList.map((phrase, pIdx) => (
                              <span
                                key={`${q.id}_phrase_${pIdx}`}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-violet-300 text-xs font-bold text-violet-900"
                              >
                                <span>{phrase}</span>
                                {acceptedList.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => removeAcceptedPhrase(qIdx, pIdx)}
                                    className="text-violet-400 hover:text-rose-600 cursor-pointer"
                                    title="Xoá đáp án này"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                )}
                              </span>
                            ))}
                          </div>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={newPhraseDraftByQId[q.id] || ''}
                              onChange={(e) =>
                                setNewPhraseDraftByQId((prev) => ({
                                  ...prev,
                                  [q.id]: e.target.value,
                                }))
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  addAcceptedPhrase(qIdx, q.id);
                                }
                              }}
                              placeholder="Thêm biến thể đáp án (hoặc nhập cách nhau bằng dấu phẩy)..."
                              className="flex-1 px-3 py-1.5 rounded-lg border border-violet-300 bg-white text-xs text-slate-900"
                            />
                            <button
                              type="button"
                              onClick={() => addAcceptedPhrase(qIdx, q.id)}
                              className="px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold cursor-pointer shrink-0"
                            >
                              + Thêm
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Explanation */}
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
                  );
                })}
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
