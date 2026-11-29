import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  FileText,
  Layers,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  VAT_LI_12_THEORY_CHAPTERS,
  type TheoryChapter,
  type TheoryForm,
  type TheoryTopic,
} from '../data/vatLi12TheoryData';
import type { ReferenceMaterial } from '../types';
import { MathText } from './MathText';
import { TheoryDiagram } from './TheoryDiagramSvg';

interface TheoryReviewViewProps {
  referenceMaterials?: ReferenceMaterial[];
  roleLabel?: 'teacher' | 'student';
}

const MASTERED_STORAGE_KEY = 'diem10_theory_mastered_forms_v1';

function loadMasteredFormIds(): Set<string> {
  try {
    const raw = localStorage.getItem(MASTERED_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((x): x is string => typeof x === 'string'));
    }
    return new Set();
  } catch {
    return new Set();
  }
}

function saveMasteredFormIds(ids: Set<string>): void {
  try {
    localStorage.setItem(MASTERED_STORAGE_KEY, JSON.stringify(Array.from(ids)));
  } catch {
    // Ignore storage error
  }
}

function formMatchesQuery(form: TheoryForm, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  if (
    form.code.toLowerCase().includes(q) ||
    form.title.toLowerCase().includes(q) ||
    form.recognition.toLowerCase().includes(q) ||
    form.sourceLabel.toLowerCase().includes(q)
  ) {
    return true;
  }
  if (form.corePoints.some((pt) => pt.toLowerCase().includes(q))) return true;
  if (form.pitfalls.some((pt) => pt.toLowerCase().includes(q))) return true;
  if (
    form.formulas.some(
      (f) =>
        f.label.toLowerCase().includes(q) ||
        f.variables.toLowerCase().includes(q) ||
        (f.condition || '').toLowerCase().includes(q)
    )
  ) {
    return true;
  }
  if (
    form.tables?.some(
      (tb) =>
        tb.title.toLowerCase().includes(q) ||
        tb.rows.some((row) => row.some((cell) => cell.toLowerCase().includes(q)))
    )
  ) {
    return true;
  }
  return false;
}

function topicMatchesQuery(topic: TheoryTopic, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  if (
    topic.order.toLowerCase().includes(q) ||
    topic.title.toLowerCase().includes(q) ||
    topic.summary.toLowerCase().includes(q)
  ) {
    return true;
  }
  return topic.forms.some((f) => formMatchesQuery(f, q));
}

export function TheoryReviewView({
  referenceMaterials = [],
  roleLabel = 'teacher',
}: TheoryReviewViewProps) {
  const [selectedChapterId, setSelectedChapterId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTopicId, setSelectedTopicId] = useState<string>(
    VAT_LI_12_THEORY_CHAPTERS[0]?.topics[0]?.id || ''
  );
  const [activeFormFilterId, setActiveFormFilterId] = useState<string | null>(null);
  const [masteredIds, setMasteredIds] = useState<Set<string>>(() => loadMasteredFormIds());
  const [showRefSummaries, setShowRefSummaries] = useState(false);

  const allFormsCount = useMemo(
    () =>
      VAT_LI_12_THEORY_CHAPTERS.reduce(
        (sum, ch) => sum + ch.topics.reduce((ts, t) => ts + t.forms.length, 0),
        0
      ),
    []
  );

  const filteredChapters = useMemo(() => {
    const baseChapters: TheoryChapter[] =
      selectedChapterId === 'all'
        ? VAT_LI_12_THEORY_CHAPTERS
        : VAT_LI_12_THEORY_CHAPTERS.filter((ch) => ch.id === selectedChapterId);

    const q = searchQuery.trim();
    if (!q) return baseChapters;

    return baseChapters
      .map((ch) => {
        const matchedTopics = ch.topics
          .filter((t) => topicMatchesQuery(t, q))
          .map((t) => {
            const matchedForms = t.forms.filter((f) => formMatchesQuery(f, q));
            return {
              ...t,
              forms: matchedForms.length > 0 ? matchedForms : t.forms,
            };
          });
        return { ...ch, topics: matchedTopics };
      })
      .filter((ch) => ch.topics.length > 0);
  }, [selectedChapterId, searchQuery]);

  const flatVisibleTopics = useMemo(
    () =>
      filteredChapters.flatMap((ch) =>
        ch.topics.map((topic) => ({
          chapter: ch,
          topic,
        }))
      ),
    [filteredChapters]
  );

  useEffect(() => {
    if (flatVisibleTopics.length === 0) return;
    const stillVisible = flatVisibleTopics.some(
      (entry) => entry.topic.id === selectedTopicId
    );
    if (!stillVisible) {
      setSelectedTopicId(flatVisibleTopics[0].topic.id);
      setActiveFormFilterId(null);
    }
  }, [flatVisibleTopics, selectedTopicId]);

  const activeEntryIndex = useMemo(
    () => flatVisibleTopics.findIndex((entry) => entry.topic.id === selectedTopicId),
    [flatVisibleTopics, selectedTopicId]
  );

  const activeEntry =
    activeEntryIndex >= 0
      ? flatVisibleTopics[activeEntryIndex]
      : flatVisibleTopics[0] || null;

  const visibleForms = useMemo(() => {
    if (!activeEntry) return [];
    if (!activeFormFilterId) return activeEntry.topic.forms;
    const single = activeEntry.topic.forms.find((f) => f.id === activeFormFilterId);
    return single ? [single] : activeEntry.topic.forms;
  }, [activeEntry, activeFormFilterId]);

  const toggleMastered = (formId: string) => {
    setMasteredIds((prev) => {
      const next = new Set(prev);
      if (next.has(formId)) {
        next.delete(formId);
      } else {
        next.add(formId);
      }
      saveMasteredFormIds(next);
      return next;
    });
  };

  // Optional pure-theory summaries from Teacher's Reference Bank (strictly knowledgeSummary only, NEVER questions)
  const theorySummariesFromBank = useMemo(
    () =>
      referenceMaterials.filter(
        (m) => m.isActiveForAi && (m.knowledgeSummary || '').trim().length > 0
      ),
    [referenceMaterials]
  );

  return (
    <div className="space-y-6">
      {/* Editorial Header */}
      <header className="bg-white border border-[#DAE5E0] rounded-2xl p-5 sm:p-6 space-y-5 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="text-xs font-semibold uppercase tracking-[0.1em] text-[#8A630D]">
              Ôn luyện kiến thức lí thuyết · Thuần lí thuyết &amp; công thức
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0D221D]">
              Hệ thống Lí thuyết theo Chủ đề &amp; Dạng bài
            </h1>
            <p className="text-sm text-[#4A615A] max-w-3xl leading-relaxed">
              {roleLabel === 'teacher'
                ? 'Tài liệu trình chiếu & ôn tập lí thuyết thuần túy (không chứa câu hỏi bài tập), phân chia theo từng Chương, Chủ đề và Dạng kiến thức kèm đồ thị tương tác và lỗi sai cần tránh.'
                : 'Học nhanh toàn bộ khái niệm, định luật, công thức chuẩn đơn vị SI, nhận dạng đồ thị và lỗi sai cần tránh theo từng Chủ đề & Dạng bài — không làm bài tập.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="px-4 py-2.5 rounded-xl bg-[#EFF7F3] border border-[#C5DDD3] text-right">
              <div className="text-[11px] font-medium text-[#4A615A]">
                Tiến độ ghi nhớ lí thuyết
              </div>
              <div className="font-serif text-xl font-semibold text-[#0F4C3F] tabular-nums">
                {masteredIds.size}/{allFormsCount} dạng
              </div>
            </div>
          </div>
        </div>

        {/* Chapter Filter + Search Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-4 border-t border-[#EDF3F0]">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setSelectedChapterId('all');
                setActiveFormFilterId(null);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                selectedChapterId === 'all'
                  ? 'bg-[#0F4C3F] border-[#0F4C3F] text-[#F7E5A9]'
                  : 'bg-[#F8FAF9] border-[#CEDCD6] text-[#3A524A] hover:bg-[#EFF7F3]'
              }`}
            >
              Tất cả ({VAT_LI_12_THEORY_CHAPTERS.length} chương)
            </button>

            {VAT_LI_12_THEORY_CHAPTERS.map((ch) => {
              const active = selectedChapterId === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => {
                    setSelectedChapterId(ch.id);
                    setActiveFormFilterId(null);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#0F4C3F] border-[#0F4C3F] text-[#F7E5A9]'
                      : 'bg-[#F8FAF9] border-[#CEDCD6] text-[#3A524A] hover:bg-[#EFF7F3]'
                  }`}
                >
                  {ch.code}: {ch.title}
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-72 shrink-0">
            <Search className="w-4 h-4 text-[#698078] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm định luật, công thức, dạng..."
              className="w-full pl-9 pr-8 py-2 rounded-xl border border-[#CEDCD6] bg-[#F8FAF9] text-xs text-[#0D221D] focus:outline-none focus:border-[#0F4C3F] focus:bg-white"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Xóa từ khóa tìm kiếm"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#698078] hover:text-[#0D221D] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Split Workspace */}
      {flatVisibleTopics.length === 0 ? (
        <div className="bg-white border border-[#DAE5E0] rounded-2xl p-10 text-center space-y-2">
          <BookOpen className="w-8 h-8 text-[#8BB5A8] mx-auto" />
          <div className="font-serif text-lg font-semibold text-[#0D221D]">
            Không tìm thấy chủ đề lí thuyết phù hợp
          </div>
          <p className="text-xs text-[#4A615A]">
            Thử nhập từ khóa ngắn hơn (ví dụ: Boyle, Charles, nhiệt dung, động năng, phóng xạ) hoặc chọn Tất cả chương.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT NAVIGATION RAIL: Chương -> Chủ đề -> Dạng bài */}
          <aside className="lg:col-span-4 bg-white border border-[#DAE5E0] rounded-2xl p-4 space-y-4 lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:overflow-y-auto">
            <div className="flex items-center justify-between pb-2.5 border-b border-[#EDF3F0]">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0F4C3F]">
                <Layers className="w-4 h-4 text-[#C89B2B]" />
                <span>Mục lục Chủ đề &amp; Dạng</span>
              </div>
              <span className="text-[11px] text-[#597169] tabular-nums">
                {flatVisibleTopics.length} chủ đề
              </span>
            </div>

            <div className="space-y-4">
              {filteredChapters.map((chapter) => (
                <div key={chapter.id} className="space-y-2">
                  <div className="px-2 text-[11px] font-bold uppercase tracking-wider text-[#8A630D]">
                    {chapter.code} · {chapter.title}
                  </div>

                  <div className="space-y-1.5">
                    {chapter.topics.map((topic) => {
                      const isTopicSelected = activeEntry?.topic.id === topic.id;
                      const doneInTopic = topic.forms.filter((f) =>
                        masteredIds.has(f.id)
                      ).length;

                      return (
                        <div key={topic.id} className="space-y-1">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedTopicId(topic.id);
                              setActiveFormFilterId(null);
                            }}
                            className={`w-full text-left px-3 py-2.5 rounded-xl border transition-colors cursor-pointer ${
                              isTopicSelected
                                ? 'bg-[#EFF7F3] border-[#0F4C3F] text-[#0D221D]'
                                : 'bg-[#F8FAF9] border-[#EBF1EE] text-[#3A524A] hover:bg-white hover:border-[#CEDCD6]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                              <span
                                className={
                                  isTopicSelected ? 'text-[#0F4C3F]' : 'text-[#597169]'
                                }
                              >
                                {topic.order}
                              </span>
                              <span className="tabular-nums text-[#597169]">
                                {doneInTopic}/{topic.forms.length} dạng
                              </span>
                            </div>
                            <div className="text-xs font-semibold mt-0.5 leading-snug">
                              {topic.title}
                            </div>
                          </button>

                          {/* Nested Forms inside active Topic */}
                          {isTopicSelected && (
                            <div className="pl-3 space-y-1 pt-0.5">
                              {topic.forms.map((form) => {
                                const isFormDone = masteredIds.has(form.id);
                                const isFormFocused = activeFormFilterId === form.id;
                                return (
                                  <button
                                    key={form.id}
                                    type="button"
                                    onClick={() =>
                                      setActiveFormFilterId((prev) =>
                                        prev === form.id ? null : form.id
                                      )
                                    }
                                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left text-[11px] transition-colors cursor-pointer ${
                                      isFormFocused
                                        ? 'bg-[#0F4C3F] text-[#F7E5A9] font-semibold'
                                        : 'text-[#3A524A] hover:bg-[#EFF7F3]'
                                    }`}
                                  >
                                    <span className="truncate">
                                      <strong className="mr-1">{form.code}:</strong>
                                      {form.title}
                                    </span>
                                    {isFormDone && (
                                      <CheckCircle2
                                        className={`w-3.5 h-3.5 shrink-0 ${
                                          isFormFocused ? 'text-[#E5C665]' : 'text-[#0F6D4F]'
                                        }`}
                                      />
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </aside>

          {/* RIGHT READING CANVAS: Selected Topic & its Theory Forms */}
          {activeEntry && (
            <section className="lg:col-span-8 space-y-5 min-w-0">
              {/* Topic Banner */}
              <div className="bg-white border border-[#DAE5E0] rounded-2xl p-5 sm:p-6 space-y-3 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-[#8A630D]">
                    {activeEntry.chapter.code}: {activeEntry.chapter.title} ·{' '}
                    {activeEntry.topic.order} · {activeEntry.topic.forms.length} dạng kiến thức
                  </div>
                  {activeFormFilterId && (
                    <button
                      type="button"
                      onClick={() => setActiveFormFilterId(null)}
                      className="text-xs font-semibold text-[#0F4C3F] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Hiện toàn bộ {activeEntry.topic.forms.length} dạng của chủ đề
                    </button>
                  )}
                </div>

                <h2 className="font-serif text-2xl font-semibold text-[#0D221D]">
                  {activeEntry.topic.title}
                </h2>
                <p className="text-sm text-[#4A615A] leading-relaxed">
                  {activeEntry.topic.summary}
                </p>
                <div className="text-[11px] text-[#597169] pt-1 border-t border-[#EDF3F0]">
                  Nguồn biên soạn: {activeEntry.chapter.sourceNote}
                </div>
              </div>

              {/* Forms List inside Topic */}
              {visibleForms.map((form) => {
                const isMastered = masteredIds.has(form.id);
                return (
                  <article
                    key={form.id}
                    className="bg-white border border-[#DAE5E0] rounded-2xl p-5 sm:p-6 space-y-5 shadow-2xs"
                  >
                    {/* Form Header */}
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-[#EDF3F0]">
                      <div className="space-y-1">
                        <div className="text-xs font-semibold text-[#0F4C3F]">
                          {form.code} · {form.sourceLabel}
                        </div>
                        <h3 className="font-serif text-xl font-semibold text-[#0D221D]">
                          {form.title}
                        </h3>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleMastered(form.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                          isMastered
                            ? 'bg-[#EFF7F3] border-[#0F6D4F] text-[#0F6D4F]'
                            : 'bg-[#F8FAF9] border-[#CEDCD6] text-[#4A615A] hover:border-[#0F4C3F] hover:text-[#0F4C3F]'
                        }`}
                      >
                        {isMastered ? (
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                        ) : (
                          <Circle className="w-4 h-4 shrink-0" />
                        )}
                        <span>{isMastered ? 'Đã nắm lí thuyết' : 'Đánh dấu đã nắm'}</span>
                      </button>
                    </div>

                    {/* Dấu hiệu nhận dạng */}
                    <div className="p-3.5 rounded-xl bg-[#FDF8EB] border border-[#EAD8A6] text-xs sm:text-sm text-[#4F3B0B] leading-relaxed">
                      <span className="font-bold text-[#8A630D] mr-1.5">
                        Nhận dạng &amp; trọng tâm:
                      </span>
                      <MathText text={form.recognition} inline />
                    </div>

                    {/* Kiến thức lí thuyết cốt lõi */}
                    <div className="space-y-2.5">
                      <div className="text-xs font-bold uppercase tracking-wider text-[#0F4C3F]">
                        1. Nội dung lí thuyết trọng tâm
                      </div>
                      <ul className="space-y-2.5 text-sm text-[#0D221D] leading-relaxed">
                        {form.corePoints.map((pt, idx) => (
                          <li key={idx} className="flex items-start gap-2.5">
                            <span className="w-5 h-5 rounded-md bg-[#EFF7F3] text-[#0F4C3F] font-mono text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                              {idx + 1}
                            </span>
                            <MathText text={pt} className="flex-1 leading-relaxed" />
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Hệ thống công thức & Đơn vị */}
                    {form.formulas.length > 0 && (
                      <div className="space-y-3">
                        <div className="text-xs font-bold uppercase tracking-wider text-[#0F4C3F]">
                          2. Công thức &amp; Đơn vị chuẩn
                        </div>
                        <div className="space-y-2.5">
                          {form.formulas.map((f, fIdx) => (
                            <div
                              key={fIdx}
                              className="p-4 rounded-xl bg-[#F8FAF9] border border-[#DAE5E0] space-y-2"
                            >
                              <div className="text-xs font-semibold text-[#0F4C3F]">
                                {f.label}
                              </div>
                              <div className="p-3 rounded-lg bg-white border border-[#E5ECE9] overflow-x-auto text-[#0D221D]">
                                <MathText text={`$$${f.latex}$$`} />
                              </div>
                              <div className="text-xs text-[#3A524A] space-y-0.5 leading-relaxed">
                                <div>
                                  <strong className="text-[#0D221D]">Đại lượng &amp; đơn vị:</strong>{' '}
                                  <MathText text={f.variables} inline />
                                </div>
                                {f.condition && (
                                  <div>
                                    <strong className="text-[#8A630D]">Điều kiện áp dụng:</strong>{' '}
                                    <MathText text={f.condition} inline />
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Interactive Diagram */}
                    {form.diagram && <TheoryDiagram kind={form.diagram} />}

                    {/* Tables */}
                    {form.tables &&
                      form.tables.map((tb, tIdx) => (
                        <div key={tIdx} className="space-y-2">
                          <div className="text-xs font-bold uppercase tracking-wider text-[#0F4C3F]">
                            {tb.title}
                          </div>
                          <div className="overflow-x-auto border border-[#DAE5E0] rounded-xl">
                            <table className="w-full text-left border-collapse text-xs">
                              <thead>
                                <tr className="bg-[#EFF7F3] text-[#0A362C] border-b border-[#DAE5E0]">
                                  {tb.headers.map((h, hIdx) => (
                                    <th key={hIdx} className="px-3.5 py-2.5 font-semibold">
                                      {h}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[#EDF3F0] bg-white">
                                {tb.rows.map((row, rIdx) => (
                                  <tr key={rIdx} className="hover:bg-[#F8FAF9]">
                                    {row.map((cell, cIdx) => (
                                      <td
                                        key={cIdx}
                                        className={`px-3.5 py-2.5 text-[#0D221D] leading-relaxed ${
                                          cIdx === 0 ? 'font-semibold' : ''
                                        }`}
                                      >
                                        <MathText text={cell} inline />
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      ))}

                    {/* Lỗi sai hay gặp */}
                    {form.pitfalls.length > 0 && (
                      <div className="p-4 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] space-y-2">
                        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#92400E]">
                          <AlertTriangle className="w-4 h-4 shrink-0" />
                          <span>Lỗi sai hay gặp &amp; Cách tránh</span>
                        </div>
                        <ul className="space-y-1.5 text-xs text-[#78350F] leading-relaxed list-disc pl-5">
                          {form.pitfalls.map((p, pIdx) => (
                            <li key={pIdx}>
                              <MathText text={p} inline />
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </article>
                );
              })}

              {/* Prev / Next Topic Footer Navigation */}
              <div className="flex items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  disabled={activeEntryIndex <= 0}
                  onClick={() => {
                    if (activeEntryIndex > 0) {
                      setSelectedTopicId(flatVisibleTopics[activeEntryIndex - 1].topic.id);
                      setActiveFormFilterId(null);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#CEDCD6] bg-white text-xs font-semibold text-[#0D221D] hover:bg-[#EFF7F3] disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Chủ đề trước</span>
                </button>

                <div className="text-xs text-[#597169] tabular-nums hidden sm:block">
                  Chủ đề {activeEntryIndex + 1} / {flatVisibleTopics.length}
                </div>

                <button
                  type="button"
                  disabled={
                    activeEntryIndex < 0 ||
                    activeEntryIndex >= flatVisibleTopics.length - 1
                  }
                  onClick={() => {
                    if (
                      activeEntryIndex >= 0 &&
                      activeEntryIndex < flatVisibleTopics.length - 1
                    ) {
                      setSelectedTopicId(flatVisibleTopics[activeEntryIndex + 1].topic.id);
                      setActiveFormFilterId(null);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0F4C3F] text-white text-xs font-semibold hover:bg-[#0A362C] disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Chủ đề tiếp theo</span>
                  <ChevronRight className="w-4 h-4 text-[#E5C665]" />
                </button>
              </div>
            </section>
          )}
        </div>
      )}

      {/* Optional Supplementary Theory Notes from Teacher's Reference Bank (strictly knowledgeSummary only, no exercises) */}
      {theorySummariesFromBank.length > 0 && (
        <section className="bg-white border border-[#DAE5E0] rounded-2xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#C89B2B] shrink-0" />
              <div>
                <h2 className="font-serif text-lg font-semibold text-[#0D221D]">
                  Ghi chú lí thuyết bổ sung từ Kho chuẩn của Giáo viên ({theorySummariesFromBank.length})
                </h2>
                <p className="text-xs text-[#597169]">
                  Chỉ hiển thị phần tóm tắt kiến thức lí thuyết cốt lõi từ tài liệu đã nạp (đã ẩn toàn bộ câu hỏi bài tập).
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowRefSummaries((v) => !v)}
              className="px-3.5 py-1.5 rounded-xl border border-[#CEDCD6] bg-[#F8FAF9] text-xs font-semibold text-[#0F4C3F] hover:bg-[#EFF7F3] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {showRefSummaries ? 'Thu gọn ghi chú' : 'Xem ghi chú kho chuẩn'}
            </button>
          </div>

          {showRefSummaries && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
              {theorySummariesFromBank.map((mat) => (
                <div
                  key={mat.id}
                  className="p-4 rounded-xl bg-[#F8FAF9] border border-[#DAE5E0] space-y-2"
                >
                  <div className="flex items-start gap-2">
                    <FileText className="w-4 h-4 text-[#0F4C3F] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#0D221D] truncate">
                        {mat.title}
                      </div>
                      <div className="text-[11px] text-[#597169]">
                        {mat.subject} · {mat.topic}
                      </div>
                    </div>
                  </div>
                  <MathText
                    text={mat.knowledgeSummary}
                    className="text-xs text-[#3A524A] leading-relaxed whitespace-pre-line"
                  />
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
