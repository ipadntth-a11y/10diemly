import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ExternalLink,
  FileCode2,
  Globe,
  KeyRound,
  Link2,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import {
  buildCurriculumTreeForGrade,
  isPhetUrl,
  normalizePhetLanguageUrl,
  sanitizeEmbedUrl,
  sanitizeWorksheetQuestions,
  type CurriculumLabNode,
} from '../data/physicsLabCurriculum';
import { generateLabWorksheetWithAi } from '../services/geminiService';
import { saveVirtualLabDoc } from '../services/virtualLabService';
import type { LabSourceKind, LabWorksheetQuestion, VirtualLabDoc } from '../types';
import {
  extractHtmlTitle,
  saveCustomVirtualLab,
} from '../utils/customVirtualLabs';

interface LabWorksheetEditorModalProps {
  teacherId: string;
  defaultGrade: '10' | '11' | '12';
  initialChapterId?: string;
  initialLessonId?: string;
  editingLab?: CurriculumLabNode | null;
  existingOverrideDoc?: VirtualLabDoc | null;
  onClose: () => void;
  onSaved: (savedLab: VirtualLabDoc) => void;
  onOpenAiKeySettings?: () => void;
}

const MAX_FIRESTORE_HTML_BYTES = 240_000;

function makeBlankQuestion(type: LabWorksheetQuestion['type'], index: number): LabWorksheetQuestion {
  const id = `labq_${index}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
  if (type === 'true_false') {
    return {
      id,
      type: 'true_false',
      prompt: 'Quan sát số liệu trong mô phỏng và đánh giá các nhận định sau:',
      statements: [
        { text: 'Nhận định a', isTrue: true },
        { text: 'Nhận định b', isTrue: false },
        { text: 'Nhận định c', isTrue: true },
        { text: 'Nhận định d', isTrue: false },
      ],
      explanation: 'Giải thích dựa trên số liệu quan sát từ mô phỏng.',
    };
  }
  if (type === 'short_answer') {
    return {
      id,
      type: 'short_answer',
      prompt: 'Từ số liệu đọc được trên đồng hồ đo của mô phỏng, tính giá trị đại lượng cần tìm:',
      correctAnswer: '10',
      explanation: 'Áp dụng công thức với các thông số vừa thiết lập trên mô phỏng.',
    };
  }
  return {
    id,
    type: 'mcq',
    prompt: 'Khi thay đổi thông số điều khiển trong mô phỏng, đại lượng đo thay đổi như thế nào?',
    options: [
      'Phương án A (đáp án đúng)',
      'Phương án B',
      'Phương án C',
      'Phương án D',
    ],
    correctOption: 0,
    explanation: 'Quan sát sự biến thiên trực tiếp trên mô phỏng để kết luận.',
  };
}

export function LabWorksheetEditorModal({
  teacherId,
  defaultGrade,
  initialChapterId,
  initialLessonId,
  editingLab = null,
  existingOverrideDoc = null,
  onClose,
  onSaved,
  onOpenAiKeySettings,
}: LabWorksheetEditorModalProps) {
  const targetDocToUpdate = existingOverrideDoc || (editingLab && !editingLab.isBuiltin ? editingLab : null);
  const initialData = existingOverrideDoc || editingLab;

  const [grade, setGrade] = useState<'10' | '11' | '12'>(
    initialData?.grade || defaultGrade || '12'
  );
  const treeForGrade = useMemo(() => buildCurriculumTreeForGrade(grade, []), [grade]);

  const [chapterId, setChapterId] = useState<string>(
    initialData?.chapterId || initialChapterId || treeForGrade[0]?.id || ''
  );
  const activeChapter = useMemo(
    () => treeForGrade.find((c) => c.id === chapterId) || treeForGrade[0],
    [treeForGrade, chapterId]
  );

  const [lessonId, setLessonId] = useState<string>(
    initialData?.lessonId || initialLessonId || activeChapter?.lessons[0]?.id || ''
  );

  useEffect(() => {
    const ch = treeForGrade.find((c) => c.id === chapterId) || treeForGrade[0];
    if (!ch) return;
    if (ch.id !== chapterId) {
      setChapterId(ch.id);
    }
    if (!ch.lessons.some((l) => l.id === lessonId)) {
      setLessonId(ch.lessons[0]?.id || '');
    }
  }, [treeForGrade, chapterId, lessonId]);

  const activeLesson = useMemo(
    () => activeChapter?.lessons.find((l) => l.id === lessonId) || activeChapter?.lessons[0],
    [activeChapter, lessonId]
  );

  const [sourceKind, setSourceKind] = useState<LabSourceKind>(
    initialData?.sourceKind || 'phet'
  );
  const [title, setTitle] = useState<string>(initialData?.title || '');
  const [shortTitle, setShortTitle] = useState<string>(initialData?.shortTitle || '');
  const [embedUrl, setEmbedUrl] = useState<string>(initialData?.embedUrl || '');
  const [htmlContent, setHtmlContent] = useState<string>(initialData?.htmlContent || '');
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [formula, setFormula] = useState<string>(initialData?.formula || '');
  const [description, setDescription] = useState<string>(initialData?.description || '');
  const [xpReward, setXpReward] = useState<number>(initialData?.xpReward ?? 30);
  const [isPublished, setIsPublished] = useState<boolean>(initialData?.isPublished !== false);
  const [questions, setQuestions] = useState<LabWorksheetQuestion[]>(() =>
    initialData?.questions && initialData.questions.length > 0
      ? sanitizeWorksheetQuestions(initialData.questions)
      : [makeBlankQuestion('mcq', 1), makeBlankQuestion('mcq', 2), makeBlankQuestion('true_false', 3), makeBlankQuestion('short_answer', 4)]
  );

  const [aiCount, setAiCount] = useState<number>(4);
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiNotice, setAiNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    if (!file.name.toLowerCase().endsWith('.html') && !file.name.toLowerCase().endsWith('.htm')) {
      setErrorMsg('Vui lòng chọn tệp mô phỏng định dạng .html hoặc .htm.');
      return;
    }
    try {
      const content = await file.text();
      setHtmlContent(content);
      setUploadedFileName(file.name);
      if (!title.trim()) {
        setTitle(extractHtmlTitle(content, file.name));
      }
      if (!shortTitle.trim()) {
        setShortTitle(file.name.replace(/\.html?$/i, '').slice(0, 60));
      }
    } catch {
      setErrorMsg('Không thể đọc nội dung tệp HTML này.');
    }
  };

  const handleGenerateWithAi = async () => {
    const effectiveTitle = title.trim() || activeLesson?.title || 'Thí nghiệm mô phỏng Vật lí';
    setAiGenerating(true);
    setErrorMsg(null);
    setAiNotice(null);
    try {
      const res = await generateLabWorksheetWithAi({
        grade,
        chapterTitle: activeChapter?.title || '',
        lessonTitle: activeLesson?.title || '',
        labTitle: effectiveTitle,
        formula: formula.trim(),
        description: description.trim(),
        embedUrl: embedUrl.trim(),
        questionCount: aiCount,
      });
      setQuestions(sanitizeWorksheetQuestions(res.questions));
      setAiNotice(
        `Đã tự sinh ${res.questions.length} câu hỏi thực hành qua ${res.generatedBy?.laneLabel || 'AI'}. Thầy/cô có thể sửa trực tiếp bên dưới trước khi lưu.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể sinh câu hỏi bằng AI.');
    } finally {
      setAiGenerating(false);
    }
  };

  const updateQuestion = (index: number, patch: Partial<LabWorksheetQuestion>) => {
    setQuestions((prev) =>
      prev.map((q, idx) => (idx === index ? { ...q, ...patch } : q))
    );
  };

  const changeQuestionType = (index: number, nextType: LabWorksheetQuestion['type']) => {
    setQuestions((prev) =>
      prev.map((q, idx) => {
        if (idx !== index) return q;
        const fresh = makeBlankQuestion(nextType, idx + 1);
        return {
          ...fresh,
          id: q.id,
          prompt: q.prompt || fresh.prompt,
          explanation: q.explanation || fresh.explanation,
        };
      })
    );
  };

  const moveQuestion = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= questions.length) return;
    setQuestions((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const handleSave = async () => {
    setErrorMsg(null);
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setErrorMsg('Vui lòng nhập tên thí nghiệm mô phỏng.');
      return;
    }
    if (sourceKind === 'phet' || sourceKind === 'html_url') {
      const cleanUrl = sanitizeEmbedUrl(embedUrl);
      if (!cleanUrl) {
        setErrorMsg('Vui lòng dán đường link mô phỏng PhET hoặc URL HTML5.');
        return;
      }
      if (sourceKind === 'phet' && !isPhetUrl(cleanUrl)) {
        setErrorMsg('Đường link PhET chuẩn phải bắt đầu từ https://phet.colorado.edu/sims/html/...');
        return;
      }
    }
    if (sourceKind === 'html_file' && !htmlContent.trim()) {
      setErrorMsg('Vui lòng tải lên tệp .html mô phỏng.');
      return;
    }

    const validQuestions = sanitizeWorksheetQuestions(questions);
    if (validQuestions.length === 0) {
      setErrorMsg('Vui lòng tạo ít nhất 1 câu hỏi phiếu thực hành (nên từ 3–5 câu).');
      return;
    }

    setSaving(true);
    try {
      const { makeVirtualLabId } = await import('../services/virtualLabService');
      const labId = targetDocToUpdate?.id || makeVirtualLabId('vlab');
      let firestoreHtml = htmlContent;
      // If HTML file exceeds Firestore single-doc limit (~240KB), store full payload in local IndexedDB
      // keyed by the same labId while keeping metadata + worksheet synced in Firestore.
      if (sourceKind === 'html_file' && htmlContent.length > MAX_FIRESTORE_HTML_BYTES) {
        await saveCustomVirtualLab({
          id: labId,
          fileName: uploadedFileName || `${cleanTitle}.html`,
          title: cleanTitle,
          shortTitle: shortTitle.trim() || cleanTitle.slice(0, 50),
          kind: 'virtual_lab',
          tag: `Vật lí ${grade} · ${activeLesson?.title || 'HTML5'}`,
          formula: formula.trim(),
          description: description.trim(),
          htmlContent,
          createdAt: Date.now(),
        });
        firestoreHtml = '';
      }

      const saved = await saveVirtualLabDoc({
        id: labId,
        isExistingDoc: Boolean(targetDocToUpdate?.id),
        teacherId,
        grade,
        chapterId: activeChapter?.id || chapterId,
        lessonId: activeLesson?.id || lessonId,
        overrideTargetId:
          editingLab?.isBuiltin
            ? editingLab.id
            : targetDocToUpdate?.overrideTargetId,
        title: cleanTitle,
        shortTitle: shortTitle.trim() || cleanTitle.slice(0, 60),
        sourceKind,
        embedUrl:
          sourceKind === 'phet' || sourceKind === 'html_url'
            ? sanitizeEmbedUrl(embedUrl)
            : initialData?.embedUrl,
        htmlContent: sourceKind === 'html_file' ? firestoreHtml : undefined,
        builtinSimId:
          sourceKind === 'threejs_builtin'
            ? initialData?.builtinSimId
            : undefined,
        formula: formula.trim(),
        description: description.trim(),
        xpReward: Number.isFinite(xpReward) ? Math.min(Math.max(xpReward, 0), 200) : 30,
        isPublished,
        questions: validQuestions,
      });

      onSaved(saved);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Không thể lưu thí nghiệm lên hệ thống. Vui lòng thử lại.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50/80">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
              {editingLab?.isBuiltin
                ? 'Tùy chỉnh bài thực hành & câu hỏi'
                : targetDocToUpdate
                  ? 'Chỉnh sửa thí nghiệm & phiếu thực hành'
                  : 'Thêm thí nghiệm PhET / HTML5 vào cây bài học'}
            </div>
            <h2 className="text-lg font-bold text-slate-900">
              {editingLab?.isBuiltin
                ? editingLab.title
                : 'Cấu hình mô phỏng & Phiếu thực hành nhận XP'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 transition-colors cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-5 overflow-y-auto space-y-6">
          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex flex-wrap items-center justify-between gap-2">
              <span>{errorMsg}</span>
              {onOpenAiKeySettings && errorMsg.toLowerCase().includes('api') && (
                <button
                  type="button"
                  onClick={onOpenAiKeySettings}
                  className="px-3 py-1 rounded-lg bg-white border border-rose-300 text-rose-800 text-xs font-bold flex items-center gap-1.5 hover:bg-rose-100 cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  Cài đặt khóa AI
                </button>
              )}
            </div>
          )}

          {aiNotice && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{aiNotice}</span>
            </div>
          )}

          {/* 1. Cây chương trình Khối -> Chương -> Bài học */}
          <section className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              1. Gắn vào cây chương trình (Khối → Chương → Bài học)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Khối lớp
                </label>
                <select
                  value={grade}
                  onChange={(e) => setGrade(e.target.value as '10' | '11' | '12')}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="12">Vật lí 12 (GDPT 2018)</option>
                  <option value="11">Vật lí 11 (GDPT 2018)</option>
                  <option value="10">Vật lí 10 (GDPT 2018)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Chương
                </label>
                <select
                  value={activeChapter?.id || ''}
                  onChange={(e) => setChapterId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  {treeForGrade.map((ch) => (
                    <option key={ch.id} value={ch.id}>
                      {ch.code}: {ch.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Bài học
                </label>
                <select
                  value={activeLesson?.id || ''}
                  onChange={(e) => setLessonId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  {(activeChapter?.lessons || []).map((ls) => (
                    <option key={ls.id} value={ls.id}>
                      {ls.order} · {ls.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* 2. Nguồn mô phỏng PhET / HTML5 / 3D */}
          <section className="space-y-3 pt-2 border-t border-slate-100">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              2. Nguồn mô phỏng tương tác (PhET / Link HTML5 / Tệp HTML)
            </h3>

            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'phet', label: 'Link PhET Colorado', icon: Globe },
                  { id: 'html_url', label: 'Link HTML5 / Web 3D tự tạo', icon: Link2 },
                  { id: 'html_file', label: 'Tải file .html', icon: FileCode2 },
                  ...(initialData?.sourceKind === 'threejs_builtin'
                    ? [{ id: 'threejs_builtin' as const, label: 'Mô phỏng 3D tích hợp sẵn', icon: Sparkles }]
                    : []),
                ] as Array<{ id: LabSourceKind; label: string; icon: typeof Globe }>
              ).map((item) => {
                const Icon = item.icon;
                const active = sourceKind === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSourceKind(item.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-colors cursor-pointer ${
                      active
                        ? 'bg-teal-700 text-white border-teal-700'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            {(sourceKind === 'phet' || sourceKind === 'html_url') && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-slate-700">
                    {sourceKind === 'phet'
                      ? 'Đường link nhúng PhET (https://phet.colorado.edu/sims/html/...)'
                      : 'Đường link trang web / HTML5 mô phỏng'}
                  </label>
                  {sourceKind === 'phet' && embedUrl && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setEmbedUrl(
                            normalizePhetLanguageUrl(
                              embedUrl,
                              embedUrl.includes('_en.') ? 'vi' : 'en'
                            )
                          )
                        }
                        className="text-[11px] font-bold text-teal-700 hover:underline cursor-pointer"
                      >
                        Đổi _vi / _en
                      </button>
                      <a
                        href={sanitizeEmbedUrl(embedUrl)}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 inline-flex items-center gap-1"
                      >
                        Kiểm tra link <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  )}
                </div>
                <input
                  type="url"
                  value={embedUrl}
                  onChange={(e) => setEmbedUrl(e.target.value)}
                  placeholder={
                    sourceKind === 'phet'
                      ? 'https://phet.colorado.edu/sims/html/gas-properties/latest/gas-properties_vi.html'
                      : 'https://example.com/mo-phong-vat-li.html'
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
                {sourceKind === 'phet' && (
                  <p className="text-[11px] text-slate-500">
                    Mẹo: Dán trực tiếp link từ PhET dạng <code className="bg-slate-100 px-1 rounded">https://phet.colorado.edu/sims/html/.../_vi.html</code> hoặc <code className="bg-slate-100 px-1 rounded">_en.html</code> để nhúng tương tác toàn màn hình.
                  </p>
                )}
              </div>
            )}

            {sourceKind === 'html_file' && (
              <div className="p-3.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 space-y-2">
                <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-800 hover:bg-slate-100 cursor-pointer">
                  <Upload className="w-4 h-4 text-teal-700" />
                  <span>{htmlContent ? 'Chọn lại file .html khác' : 'Chọn file .html từ máy tính'}</span>
                  <input
                    type="file"
                    accept=".html,.htm,text/html"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
                {htmlContent && (
                  <div className="text-xs text-emerald-700 font-semibold">
                    Đã nạp {uploadedFileName || 'HTML5'} ({Math.round(htmlContent.length / 1024)} KB)
                    {htmlContent.length > MAX_FIRESTORE_HTML_BYTES
                      ? ' — File lớn hơn 240 KB sẽ được lưu cục bộ trên trình duyệt này.'
                      : ' — Đồng bộ trực tiếp cho toàn bộ học sinh qua đám mây.'}
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tên thí nghiệm hiển thị
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ví dụ: PhET — Tính chất chất khí (Gas Properties)"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Công thức / Trọng tâm
                  </label>
                  <input
                    type="text"
                    value={formula}
                    onChange={(e) => setFormula(e.target.value)}
                    placeholder="pV = nRT"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Thưởng XP (mặc định +30)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={200}
                    value={xpReward}
                    onChange={(e) => setXpReward(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Hướng dẫn thao tác thực hành cho học sinh
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Hướng dẫn học sinh kéo thanh trượt hoặc thay đổi biến số nào trên mô phỏng trước khi trả lời phiếu thực hành..."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="w-4 h-4 accent-teal-700 rounded"
              />
              <span>Hiển thị ngay cho học sinh thực hành &amp; nhận +{xpReward || 30} XP</span>
            </label>
          </section>

          {/* 3. Phiếu thực hành 3-5 câu hỏi quan sát số liệu */}
          <section className="space-y-3 pt-3 border-t border-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  3. Phiếu thực hành quan sát số liệu ({questions.length} câu · Đạt ≥ 80% nhận +{xpReward || 30} XP)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Nên giữ từ 3–5 câu tự chấm nhanh để học sinh vừa kéo mô phỏng vừa ghi nhận kết quả.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={aiCount}
                  onChange={(e) => setAiCount(Number(e.target.value))}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 bg-white"
                >
                  <option value={3}>3 câu</option>
                  <option value={4}>4 câu</option>
                  <option value={5}>5 câu</option>
                </select>
                <button
                  type="button"
                  disabled={aiGenerating}
                  onClick={() => void handleGenerateWithAi()}
                  className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  {aiGenerating ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>{aiGenerating ? 'Đang sinh câu hỏi...' : `AI tự sinh ${aiCount} câu thực hành`}</span>
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {questions.map((q, qIdx) => (
                <div
                  key={q.id}
                  className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-800">
                        Câu {qIdx + 1}
                      </span>
                      <select
                        value={q.type}
                        onChange={(e) =>
                          changeQuestionType(
                            qIdx,
                            e.target.value as LabWorksheetQuestion['type']
                          )
                        }
                        className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700"
                      >
                        <option value="mcq">Trắc nghiệm 4 lựa chọn</option>
                        <option value="true_false">Đúng / Sai (4 ý)</option>
                        <option value="short_answer">Trả lời ngắn (điền số)</option>
                      </select>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveQuestion(qIdx, -1)}
                        disabled={qIdx === 0}
                        className="p-1.5 rounded-lg text-slate-500 hover:bg-white disabled:opacity-30 cursor-pointer"
                        title="Đưa lên"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveQuestion(qIdx, 1)}
                        disabled={qIdx === questions.length - 1}
                        className="p-1.5 rounded-lg text-slate-500 hover:bg-white disabled:opacity-30 cursor-pointer"
                        title="Đưa xuống"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setQuestions((prev) => prev.filter((_, i) => i !== qIdx))
                        }
                        disabled={questions.length <= 1}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 disabled:opacity-30 cursor-pointer"
                        title="Xoá câu này"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <textarea
                    rows={2}
                    value={q.prompt}
                    onChange={(e) => updateQuestion(qIdx, { prompt: e.target.value })}
                    placeholder="Nội dung câu hỏi quan sát số liệu từ mô phỏng (hỗ trợ LaTeX $...$)..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />

                  {q.type === 'mcq' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {(q.options || ['', '', '', '']).map((opt, oIdx) => (
                        <div
                          key={oIdx}
                          className={`flex items-center gap-2 p-2 rounded-xl border bg-white ${
                            q.correctOption === oIdx
                              ? 'border-emerald-400 ring-1 ring-emerald-200'
                              : 'border-slate-200'
                          }`}
                        >
                          <input
                            type="radio"
                            name={`mcq_correct_${q.id}`}
                            checked={q.correctOption === oIdx}
                            onChange={() => updateQuestion(qIdx, { correctOption: oIdx })}
                            className="accent-emerald-600 cursor-pointer"
                            title="Chọn làm đáp án đúng"
                          />
                          <span className="text-xs font-bold text-slate-500">
                            {'ABCD'[oIdx]}.
                          </span>
                          <input
                            type="text"
                            value={opt}
                            onChange={(e) => {
                              const nextOpts = [...(q.options || ['', '', '', ''])];
                              nextOpts[oIdx] = e.target.value;
                              updateQuestion(qIdx, { options: nextOpts });
                            }}
                            className="flex-1 text-xs text-slate-800 focus:outline-none"
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  {q.type === 'true_false' && (
                    <div className="space-y-1.5">
                      {(q.statements || []).map((st, sIdx) => (
                        <div
                          key={sIdx}
                          className="flex items-center gap-2 p-2 rounded-xl border border-slate-200 bg-white"
                        >
                          <span className="text-xs font-bold text-slate-500 w-5">
                            {'abcd'[sIdx]})
                          </span>
                          <input
                            type="text"
                            value={st.text}
                            onChange={(e) => {
                              const nextSt = [...(q.statements || [])];
                              nextSt[sIdx] = { ...nextSt[sIdx], text: e.target.value };
                              updateQuestion(qIdx, { statements: nextSt });
                            }}
                            className="flex-1 text-xs text-slate-800 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const nextSt = [...(q.statements || [])];
                              nextSt[sIdx] = { ...nextSt[sIdx], isTrue: !nextSt[sIdx].isTrue };
                              updateQuestion(qIdx, { statements: nextSt });
                            }}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                              st.isTrue
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                                : 'bg-rose-50 text-rose-700 border-rose-300'
                            }`}
                          >
                            {st.isTrue ? 'Đúng' : 'Sai'}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {q.type === 'short_answer' && (
                    <div className="flex items-center gap-3">
                      <label className="text-xs font-semibold text-slate-700 shrink-0">
                        Đáp số chuẩn:
                      </label>
                      <input
                        type="text"
                        value={q.correctAnswer || ''}
                        onChange={(e) =>
                          updateQuestion(qIdx, { correctAnswer: e.target.value })
                        }
                        placeholder="Ví dụ: 2,5 hoặc 300"
                        className="w-40 px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-sm font-bold text-emerald-700 tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-500"
                      />
                    </div>
                  )}

                  <input
                    type="text"
                    value={q.explanation}
                    onChange={(e) => updateQuestion(qIdx, { explanation: e.target.value })}
                    placeholder="Giải thích / hướng dẫn kiểm chứng trên mô phỏng..."
                    className="w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-600 focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              ))}
            </div>

            {questions.length < 10 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    setQuestions((prev) => [
                      ...prev,
                      makeBlankQuestion('mcq', prev.length + 1),
                    ])
                  }
                  className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Trắc nghiệm
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setQuestions((prev) => [
                      ...prev,
                      makeBlankQuestion('true_false', prev.length + 1),
                    ])
                  }
                  className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Đúng/Sai 4 ý
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setQuestions((prev) => [
                      ...prev,
                      makeBlankQuestion('short_answer', prev.length + 1),
                    ])
                  }
                  className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Trả lời ngắn
                </button>
              </div>
            )}
          </section>
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50/80 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            Huỷ
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="px-5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{saving ? 'Đang lưu...' : 'Lưu thí nghiệm & Phiếu thực hành'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
