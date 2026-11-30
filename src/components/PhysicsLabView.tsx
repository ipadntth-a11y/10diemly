import {
  Award,
  Box,
  CheckCircle2,
  FlaskConical,
  HelpCircle,
  Microscope,
  MonitorPlay,
  Plus,
  Sparkles,
  Trash2,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  EXPERIMENT_CATEGORY_LABELS,
  VAT_LI_12_EXPERIMENT_QUESTIONS,
  type ExperimentCategoryId,
  type ExperimentQuestionItem,
} from '../data/vatLi12ExperimentBank';
import { normalizeShortNumeric } from '../services/firestoreService';
import type { QuestionType, StudentJournalEntry } from '../types';
import {
  CUSTOM_LABS_UPDATED_EVENT,
  deleteCustomVirtualLab,
  loadCustomVirtualLabs,
  normalizeCustomLabKind,
  type CustomVirtualLabRecord,
} from '../utils/customVirtualLabs';
import {
  computeStudentProgression,
  LAB_UPDATED_EVENT,
  loadMasteredFormIds,
  loadSolvedLabIds,
  saveSolvedLabIds,
  THEORY_UPDATED_EVENT,
} from '../utils/studentGamification';
import { MathText } from './MathText';
import {
  LAB_SIM_META,
  PhysicsLabSimStage,
  type LabSimId,
} from './PhysicsLabSimulators';
import {
  CustomHtmlLabUploadForm,
  getVirtualHtmlIcon,
  HTML_SIMULATIONS,
  HTML_VIRTUAL_LABS,
  HtmlLabStageFrame,
  mapCustomLabToItem,
  VirtualHtmlLabSection,
  type VirtualHtmlSimItem,
} from './VirtualHtmlLabSection';

interface PhysicsLabViewProps {
  roleLabel?: 'teacher' | 'student';
  entries?: StudentJournalEntry[];
  initialLabTab?: 'sim' | 'virtual' | 'practice';
  onOpenProgress?: () => void;
}

function normalizeShortCompare(raw: string): string {
  return normalizeShortNumeric(raw);
}

function ExperimentChartPreview({
  chart,
}: {
  chart: NonNullable<ExperimentQuestionItem['chartHint']>;
}) {
  const w = 360;
  const h = 150;
  const padL = 42;
  const padR = 20;
  const padT = 18;
  const padB = 26;

  const xs = chart.points.map((p) => p.x);
  const ys = chart.points.map((p) => p.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const spanX = Math.max(1, maxX - minX);
  const spanY = Math.max(0.0001, maxY - minY);

  const mapped = chart.points.map((p) => {
    const cx = padL + ((p.x - minX) / spanX) * (w - padL - padR);
    const cy = padT + (1 - (p.y - minY) / spanY) * (h - padT - padB);
    return { ...p, cx, cy };
  });

  return (
    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
      <div className="text-[11px] font-bold text-slate-700">{chart.title}</div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full max-w-md h-auto bg-white rounded-lg border border-slate-100">
        <line x1={padL} y1={padT} x2={padL} y2={h - padB} stroke="#475569" strokeWidth="1.5" />
        <line x1={padL} y1={h - padB} x2={w - padR} y2={h - padB} stroke="#475569" strokeWidth="1.5" />
        <text x={padL - 5} y={padT + 4} textAnchor="end" fontSize="9" fill="#475569">
          {maxY}
        </text>
        <text x={padL - 5} y={h - padB} textAnchor="end" fontSize="9" fill="#475569">
          {minY}
        </text>
        <text x={w - padR} y={h - 6} textAnchor="end" fontSize="9" fill="#475569">
          {chart.xLabel}: {maxX}
        </text>
        <text x={padL + 6} y={padT + 8} fontSize="9" fill="#0F4C3F" fontWeight="bold">
          {chart.yLabel}
        </text>

        <polyline
          fill="none"
          stroke="#0284C7"
          strokeWidth="2.5"
          points={mapped.map((m) => `${m.cx.toFixed(1)},${m.cy.toFixed(1)}`).join(' ')}
        />
        {mapped.map((m, idx) => (
          <g key={idx}>
            <circle cx={m.cx} cy={m.cy} r={m.label ? 4.5 : 3} fill={m.label ? '#DC2626' : '#0284C7'} />
            {m.label && (
              <text
                x={m.cx + 5}
                y={m.cy - 6}
                fontSize="9.5"
                fontWeight="bold"
                fill="#B91C1C"
              >
                {m.label}({m.x}; {m.y})
              </text>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}

export function PhysicsLabView({
  roleLabel = 'teacher',
  entries = [],
  initialLabTab = 'sim',
  onOpenProgress,
}: PhysicsLabViewProps) {
  const [labTab, setLabTab] = useState<'sim' | 'virtual' | 'practice'>(initialLabTab);
  const [activeSimId, setActiveSimId] = useState<string>('virtual_sim_flux_3d');

  useEffect(() => {
    setLabTab(initialLabTab);
  }, [initialLabTab]);
  const [customRecords, setCustomRecords] = useState<CustomVirtualLabRecord[]>([]);
  const [showSimUploadPanel, setShowSimUploadPanel] = useState(false);
  const [confirmDeleteSimId, setConfirmDeleteSimId] = useState<string | null>(null);

  const [categoryFilter, setCategoryFilter] = useState<ExperimentCategoryId>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | Exclude<QuestionType, 'essay'>>('all');

  const [mcqDrafts, setMcqDrafts] = useState<Record<string, number>>({});
  const [tfDrafts, setTfDrafts] = useState<Record<string, (boolean | null)[]>>({});
  const [shortDrafts, setShortDrafts] = useState<Record<string, string>>({});
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});
  const [solvedLabIds, setSolvedLabIds] = useState<Set<string>>(() => loadSolvedLabIds());
  const [masteredTheoryIds, setMasteredTheoryIds] = useState<Set<string>>(() =>
    loadMasteredFormIds()
  );
  const [xpBanner, setXpBanner] = useState<{
    title: string;
    xpGained: number;
    newRankTitle?: string;
  } | null>(null);

  useEffect(() => {
    const sync = () => {
      setSolvedLabIds(loadSolvedLabIds());
      setMasteredTheoryIds(loadMasteredFormIds());
    };
    window.addEventListener(LAB_UPDATED_EVENT, sync);
    window.addEventListener(THEORY_UPDATED_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(LAB_UPDATED_EVENT, sync);
      window.removeEventListener(THEORY_UPDATED_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    const fetchCustom = () => {
      loadCustomVirtualLabs()
        .then((rows) => {
          if (mounted) setCustomRecords(rows);
        })
        .catch(() => {
          // Safe fallback
        });
    };
    fetchCustom();
    window.addEventListener(CUSTOM_LABS_UPDATED_EVENT, fetchCustom);
    return () => {
      mounted = false;
      window.removeEventListener(CUSTOM_LABS_UPDATED_EVENT, fetchCustom);
    };
  }, []);

  const customSimItems = useMemo(
    () =>
      customRecords
        .filter((r) => normalizeCustomLabKind(r) === 'simulation')
        .map(mapCustomLabToItem),
    [customRecords]
  );

  const customVirtualLabCount = useMemo(
    () =>
      customRecords.filter((r) => normalizeCustomLabKind(r) === 'virtual_lab').length,
    [customRecords]
  );

  const totalSimCount =
    HTML_SIMULATIONS.length + LAB_SIM_META.length + customSimItems.length;
  const totalVirtualLabCount = HTML_VIRTUAL_LABS.length + customVirtualLabCount;

  const activeHtmlSim = useMemo(() => {
    const allHtmlSims = [...HTML_SIMULATIONS, ...customSimItems];
    return allHtmlSims.find((s) => s.id === activeSimId) || null;
  }, [activeSimId, customSimItems]);

  const activeReactSimId = useMemo<LabSimId | null>(() => {
    const found = LAB_SIM_META.find((m) => m.id === activeSimId);
    return found ? found.id : null;
  }, [activeSimId]);

  const progression = useMemo(
    () => computeStudentProgression(entries, masteredTheoryIds, solvedLabIds),
    [entries, masteredTheoryIds, solvedLabIds]
  );

  const filteredQuestions = useMemo(
    () =>
      VAT_LI_12_EXPERIMENT_QUESTIONS.filter((q) => {
        if (categoryFilter !== 'all' && q.category !== categoryFilter) return false;
        if (typeFilter !== 'all' && q.type !== typeFilter) return false;
        return true;
      }),
    [categoryFilter, typeFilter]
  );

  const isQuestionCorrect = (q: ExperimentQuestionItem): boolean => {
    if (q.type === 'mcq') {
      return mcqDrafts[q.id] === q.correctOption;
    }
    if (q.type === 'true_false') {
      const ans = tfDrafts[q.id] || [];
      return (q.statements || []).every((st, idx) => ans[idx] === st.isTrue);
    }
    if (q.type === 'short_answer') {
      return (
        normalizeShortCompare(shortDrafts[q.id] || '') ===
        normalizeShortCompare(q.correctAnswer || '')
      );
    }
    return false;
  };

  const handleCheckQuestion = (q: ExperimentQuestionItem) => {
    setCheckedIds((prev) => ({ ...prev, [q.id]: true }));
    if (roleLabel !== 'student') return;

    if (isQuestionCorrect(q) && !solvedLabIds.has(q.id)) {
      const nextSolved = new Set(solvedLabIds);
      nextSolved.add(q.id);
      const prevProg = computeStudentProgression(entries, masteredTheoryIds, solvedLabIds);
      const nextProg = computeStudentProgression(entries, masteredTheoryIds, nextSolved);
      setSolvedLabIds(nextSolved);
      saveSolvedLabIds(nextSolved);

      const xpGained = Math.max(15, nextProg.totalXp - prevProg.totalXp);
      const newRankTitle =
        nextProg.currentRank.level > prevProg.currentRank.level
          ? nextProg.currentRank.title
          : undefined;

      setXpBanner({
        title: `${q.sourceOrder} (${q.topicTag})`,
        xpGained,
        newRankTitle,
      });
    }
  };

  const handleMarkVirtualDone = (sim: VirtualHtmlSimItem) => {
    if (roleLabel !== 'student' || solvedLabIds.has(sim.id)) return;
    const nextSolved = new Set(solvedLabIds);
    nextSolved.add(sim.id);
    const prevProg = computeStudentProgression(entries, masteredTheoryIds, solvedLabIds);
    const nextProg = computeStudentProgression(entries, masteredTheoryIds, nextSolved);
    setSolvedLabIds(nextSolved);
    saveSolvedLabIds(nextSolved);

    const xpGained = Math.max(15, nextProg.totalXp - prevProg.totalXp);
    const newRankTitle =
      nextProg.currentRank.level > prevProg.currentRank.level
        ? nextProg.currentRank.title
        : undefined;

    setXpBanner({
      title: sim.shortTitle,
      xpGained,
      newRankTitle,
    });
  };

  const simByCategory = (cat: ExperimentQuestionItem['category']): LabSimId => {
    if (cat === 'specific_heat') return 'specific_heat';
    if (cat === 'latent_fusion') return 'latent_fusion';
    if (cat === 'latent_vapor') return 'latent_vapor';
    return 'internal_energy';
  };

  const solvedQuestionCount = useMemo(
    () => VAT_LI_12_EXPERIMENT_QUESTIONS.filter((q) => solvedLabIds.has(q.id)).length,
    [solvedLabIds]
  );

  const solvedPct = Math.round(
    (solvedQuestionCount / VAT_LI_12_EXPERIMENT_QUESTIONS.length) * 100
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <header
        className={`rounded-3xl p-5 sm:p-6 space-y-5 ${
          roleLabel === 'student'
            ? 'bg-gradient-to-br from-[#D8F3FF]/90 via-[#E8EAFF]/90 to-[#EAE0FF]/90 border-2 border-white shadow-[0_14px_34px_-14px_rgba(79,70,229,0.24)]'
            : 'bg-white border border-slate-200 rounded-2xl shadow-2xs'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div
              className={`text-xs font-extrabold uppercase tracking-[0.08em] flex items-center gap-1.5 ${
                roleLabel === 'student' ? 'text-[#6D28D9]' : 'text-[#0F4C3F]'
              }`}
            >
              <Microscope
                className={`w-4 h-4 ${
                  roleLabel === 'student' ? 'text-[#FF5500]' : 'text-[#C89B2B]'
                }`}
              />
              <span>Mô Phỏng, Phòng Thí Nghiệm Ảo &amp; Thực Hành Vật Lí 12</span>
            </div>
            <h1
              className={`text-2xl sm:text-3xl text-balance ${
                roleLabel === 'student'
                  ? 'font-extrabold text-[#1E1B4B]'
                  : 'font-serif font-semibold text-slate-900'
              }`}
            >
              Mô Phỏng Trực Quan &amp; Phòng Thí Nghiệm Ảo
            </h1>
            <p
              className={`text-sm max-w-3xl leading-relaxed ${
                roleLabel === 'student' ? 'text-[#312E81]/85 font-medium' : 'text-slate-600'
              }`}
            >
              {roleLabel === 'teacher'
                ? `Tách biệt rõ ràng ${totalSimCount} mô phỏng trực quan (Từ thông 3D & Nhiệt học – Khí lí tưởng), ${totalVirtualLabCount} phòng thí nghiệm ảo tương tác (Chất khí & Từ trường) và ${VAT_LI_12_EXPERIMENT_QUESTIONS.length} câu hỏi thí nghiệm chuẩn SGK để trình chiếu giảng dạy.`
                : `Khám phá ${totalSimCount} mô phỏng trực quan, thực nghiệm trong ${totalVirtualLabCount} phòng thí nghiệm ảo và giải ${VAT_LI_12_EXPERIMENT_QUESTIONS.length} câu thực hành thí nghiệm (+15 XP mỗi mục hoàn thành) để thăng cấp danh hiệu!`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {roleLabel === 'student' && (
              <div className="px-4 py-2.5 rounded-2xl border border-white bg-white/90 min-w-[215px] shadow-2xs">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#6D28D9]">
                  <Award className="w-3.5 h-3.5 text-[#FF7A00] shrink-0" />
                  <span>
                    Cấp {progression.currentRank.level} · {progression.currentRank.title}
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-2 mt-0.5">
                  <div className="text-xl font-extrabold text-[#FF5500] tabular-nums">
                    {progression.totalXp} XP
                  </div>
                  {onOpenProgress && (
                    <button
                      type="button"
                      onClick={onOpenProgress}
                      className="text-[11px] font-bold text-[#5B21B6] hover:underline cursor-pointer"
                    >
                      Xem danh hiệu
                    </button>
                  )}
                </div>
                <div className="w-full h-1.5 rounded-full bg-indigo-50 mt-1.5 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#FF8A00] to-[#6D28D9] transition-all duration-300"
                    style={{ width: `${progression.levelProgressPct}%` }}
                  />
                </div>
              </div>
            )}

            <div
              className={`px-4 py-2.5 rounded-2xl border min-w-[185px] ${
                roleLabel === 'student'
                  ? 'bg-white/90 border-white shadow-2xs'
                  : 'bg-gradient-to-br from-[#EFF7F3] to-[#FDF8EB] border-[#C5DDD3]'
              }`}
            >
              <div
                className={`flex items-center justify-between gap-2 text-[11px] font-bold ${
                  roleLabel === 'student' ? 'text-[#4338CA]' : 'text-[#0F4C3F]'
                }`}
              >
                <span>Thực hành đã vượt qua</span>
                <span className="tabular-nums">{solvedPct}%</span>
              </div>
              <div
                className={`text-xl tabular-nums mt-0.5 ${
                  roleLabel === 'student'
                    ? 'font-extrabold text-[#1E1B4B]'
                    : 'font-serif font-semibold text-[#0A362C]'
                }`}
              >
                {solvedQuestionCount}/{VAT_LI_12_EXPERIMENT_QUESTIONS.length} câu
              </div>
              <div
                className={`w-full h-1.5 rounded-full mt-1.5 overflow-hidden ${
                  roleLabel === 'student' ? 'bg-indigo-100' : 'bg-[#DCECE4]'
                }`}
              >
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    roleLabel === 'student'
                      ? 'bg-gradient-to-r from-[#7C3AED] to-[#4F46E5]'
                      : 'bg-[#0F4C3F]'
                  }`}
                  style={{ width: `${solvedPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Sub-mode switcher: Mô phỏng riêng, PTN Ảo riêng, Thực hành bài tập riêng */}
        <div
          className={`flex flex-wrap items-center justify-between gap-3 pt-4 border-t ${
            roleLabel === 'student' ? 'border-white/70' : 'border-slate-100'
          }`}
        >
          <div
            className={`inline-flex flex-wrap p-1 rounded-2xl border gap-1 ${
              roleLabel === 'student'
                ? 'bg-white/80 border-white shadow-2xs'
                : 'bg-slate-100 border-slate-200'
            }`}
          >
            <button
              type="button"
              onClick={() => setLabTab('sim')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                labTab === 'sim'
                  ? roleLabel === 'student'
                    ? 'bg-gradient-to-r from-[#FF8A00] to-[#FF5500] text-white shadow-sm'
                    : 'bg-[#0F4C3F] text-white shadow-2xs'
                  : 'text-[#312E81] hover:bg-indigo-50/80'
              }`}
            >
              <MonitorPlay className="w-3.5 h-3.5" />
              <span>Mô Phỏng Trực Quan ({totalSimCount} bài)</span>
            </button>
            <button
              type="button"
              onClick={() => setLabTab('virtual')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                labTab === 'virtual'
                  ? roleLabel === 'student'
                    ? 'bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white shadow-sm'
                    : 'bg-[#0F4C3F] text-white shadow-2xs'
                  : 'text-[#312E81] hover:bg-indigo-50/80'
              }`}
            >
              <FlaskConical className="w-3.5 h-3.5" />
              <span>Phòng Thí Nghiệm Ảo · PTN Ảo ({totalVirtualLabCount} bài)</span>
            </button>
            <button
              type="button"
              onClick={() => setLabTab('practice')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                labTab === 'practice'
                  ? roleLabel === 'student'
                    ? 'bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white shadow-sm'
                    : 'bg-[#0F4C3F] text-white shadow-2xs'
                  : 'text-[#312E81] hover:bg-indigo-50/80'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                Thực Hành Bài Tập Thí Nghiệm ({VAT_LI_12_EXPERIMENT_QUESTIONS.length} câu)
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* XP Reward Banner for Students */}
      {roleLabel === 'student' && xpBanner && (
        <div className="rounded-2xl border border-amber-300 bg-gradient-to-r from-amber-50 via-white to-emerald-50 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-100 border border-amber-300 text-amber-800 flex items-center justify-center shrink-0">
              <Trophy className="w-5 h-5" />
            </div>
            <div className="space-y-0.5 text-xs">
              <div className="font-bold text-slate-900">
                <span className="text-emerald-700 tabular-nums">+{xpBanner.xpGained} XP thực hành</span>{' '}
                · Hoàn thành xuất sắc {xpBanner.title}
              </div>
              {xpBanner.newRankTitle ? (
                <div className="text-amber-900 font-semibold">
                  Chúc mừng bạn đã thăng cấp danh hiệu mới: {xpBanner.newRankTitle}!
                </div>
              ) : (
                <div className="text-slate-600 tabular-nums">
                  Tổng kinh nghiệm hiện tại: <strong>{progression.totalXp} XP</strong>
                  {progression.nextRank
                    ? ` · Còn ${progression.xpNeededForNext} XP lên "${progression.nextRank.title}"`
                    : ''}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onOpenProgress && (
              <button
                type="button"
                onClick={onOpenProgress}
                className="px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 cursor-pointer"
              >
                Xem bảng danh hiệu
              </button>
            )}
            <button
              type="button"
              onClick={() => setXpBanner(null)}
              aria-label="Đóng thông báo XP"
              className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {labTab === 'sim' ? (
        <div className="space-y-4">
          {/* Top Action Bar for Simulations */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-600">
              Đang có <strong className="text-slate-900">{totalSimCount}</strong> mô phỏng trực quan ({HTML_SIMULATIONS.length + LAB_SIM_META.length} bài chuẩn + {customSimItems.length} bài tự thêm)
            </div>

            <button
              type="button"
              onClick={() => setShowSimUploadPanel((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                showSimUploadPanel
                  ? 'bg-slate-100 border-slate-300 text-slate-800'
                  : 'bg-[#FDF8EB] border-[#D9BA64] text-[#7D580A] hover:bg-[#FAF0D4]'
              }`}
            >
              {showSimUploadPanel ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              <span>
                {showSimUploadPanel ? 'Đóng khung thêm mô phỏng' : 'Thêm mô phỏng từ file HTML'}
              </span>
            </button>
          </div>

          {showSimUploadPanel && (
            <CustomHtmlLabUploadForm
              defaultKind="simulation"
              onCancel={() => setShowSimUploadPanel(false)}
              onSaved={(record) => {
                setShowSimUploadPanel(false);
                if (normalizeCustomLabKind(record) === 'virtual_lab') {
                  setLabTab('virtual');
                } else {
                  setActiveSimId(record.id);
                }
              }}
            />
          )}

          {/* Unified Selector Cards for all Simulations */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {/* Built-in HTML 3D Simulation + Custom HTML Simulations */}
            {[...HTML_SIMULATIONS, ...customSimItems].map((sim) => {
              const active = sim.id === activeSimId;
              const done = solvedLabIds.has(sim.id);
              return (
                <div
                  key={sim.id}
                  className={`rounded-2xl border transition-all flex flex-col justify-between ${
                    active
                      ? roleLabel === 'student'
                        ? 'bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] border-transparent text-white shadow-sm'
                        : 'bg-[#0F4C3F] border-[#0F4C3F] text-white shadow-sm'
                      : roleLabel === 'student'
                        ? 'bg-white border-indigo-100 text-[#1E1B4B] hover:border-[#7C3AED]/50 hover:bg-[#F6F8FF]'
                        : 'bg-white border-slate-200 text-slate-800 hover:border-[#0F4C3F]/50 hover:bg-slate-50/70'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveSimId(sim.id)}
                    className="text-left p-4 flex-1 flex flex-col justify-between gap-2 cursor-pointer w-full"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 font-bold text-xs sm:text-sm leading-snug">
                        {getVirtualHtmlIcon(sim)}
                        <span>{sim.shortTitle}</span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {sim.isCustom ? (
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                              active
                                ? 'bg-amber-400/20 text-amber-200 border border-amber-300/40'
                                : 'bg-amber-50 text-amber-800 border border-amber-200'
                            }`}
                          >
                            Tự thêm
                          </span>
                        ) : (
                          <span
                            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold ${
                              active
                                ? 'bg-sky-400/20 text-sky-100 border border-sky-300/40'
                                : 'bg-sky-50 text-sky-800 border border-sky-200'
                            }`}
                          >
                            <Box className="w-2.5 h-2.5" />
                            <span>3D HTML</span>
                          </span>
                        )}
                        {roleLabel === 'student' && done && (
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              active
                                ? 'bg-emerald-400/20 text-emerald-100 border border-emerald-300/40'
                                : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            }`}
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>+15 XP</span>
                          </span>
                        )}
                      </div>
                    </div>
                    <div
                      className={`text-[11px] font-mono truncate ${
                        active
                          ? roleLabel === 'student'
                            ? 'text-amber-200'
                            : 'text-[#E5C665]'
                          : 'text-slate-500'
                      }`}
                    >
                      {sim.formula}
                    </div>
                  </button>

                  {sim.isCustom && (
                    <div
                      className={`px-4 py-2 border-t flex items-center justify-end gap-2 text-[11px] ${
                        active ? 'border-white/15' : 'border-slate-100'
                      }`}
                    >
                      {confirmDeleteSimId === sim.id ? (
                        <>
                          <span className={active ? 'text-rose-200' : 'text-rose-700'}>
                            Xoá mô phỏng này?
                          </span>
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteCustomVirtualLab(sim.id);
                              setConfirmDeleteSimId(null);
                              if (activeSimId === sim.id) {
                                setActiveSimId('virtual_sim_flux_3d');
                              }
                            }}
                            className="px-2 py-0.5 rounded bg-rose-600 text-white font-semibold hover:bg-rose-700 cursor-pointer"
                          >
                            Xác nhận
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteSimId(null)}
                            className={`px-2 py-0.5 rounded cursor-pointer ${
                              active
                                ? 'text-slate-200 hover:bg-white/10'
                                : 'text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            Huỷ
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteSimId(sim.id)}
                          className={`inline-flex items-center gap-1 cursor-pointer ${
                            active
                              ? 'text-slate-200 hover:text-rose-200'
                              : 'text-slate-500 hover:text-rose-700'
                          }`}
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Xoá mô phỏng</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Built-in Thermal & Gas Law Interactive 3D Simulations (2..7) */}
            {LAB_SIM_META.map((sim) => {
              const active = sim.id === activeSimId;
              return (
                <button
                  key={sim.id}
                  type="button"
                  onClick={() => setActiveSimId(sim.id)}
                  className={`text-left p-4 rounded-2xl border transition-all flex flex-col justify-between gap-2 cursor-pointer ${
                    active
                      ? roleLabel === 'student'
                        ? 'bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] border-transparent text-white shadow-sm'
                        : 'bg-[#0F4C3F] border-[#0F4C3F] text-white shadow-sm'
                      : roleLabel === 'student'
                        ? 'bg-white border-indigo-100 text-[#1E1B4B] hover:border-[#7C3AED]/50 hover:bg-[#F6F8FF]'
                        : 'bg-white border-slate-200 text-slate-800 hover:border-[#0F4C3F]/50 hover:bg-slate-50/70'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 font-bold text-xs sm:text-sm leading-snug">
                      <Box className="w-4 h-4 shrink-0" />
                      <span>{sim.shortTitle}</span>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                        active
                          ? 'bg-sky-400/20 text-sky-100 border border-sky-300/40'
                          : 'bg-sky-50 text-sky-800 border border-sky-200'
                      }`}
                    >
                      <Box className="w-2.5 h-2.5" />
                      <span>3D Three.js</span>
                    </span>
                  </div>
                  <div
                    className={`text-[11px] font-mono truncate ${
                      active
                        ? roleLabel === 'student'
                          ? 'text-amber-200'
                          : 'text-[#E5C665]'
                        : 'text-slate-500'
                    }`}
                  >
                    {sim.formulaLabel}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Simulation Stage */}
          {activeHtmlSim ? (
            <HtmlLabStageFrame
              item={activeHtmlSim}
              roleLabel={roleLabel}
              isCompleted={solvedLabIds.has(activeHtmlSim.id)}
              onMarkVirtualDone={handleMarkVirtualDone}
              resetLabel="Đặt lại mô phỏng"
            />
          ) : (
            <PhysicsLabSimStage activeSim={activeReactSimId || 'specific_heat'} />
          )}
        </div>
      ) : labTab === 'virtual' ? (
        <VirtualHtmlLabSection
          roleLabel={roleLabel}
          solvedLabIds={solvedLabIds}
          onMarkVirtualDone={handleMarkVirtualDone}
          onSwitchedToSimulation={(savedId) => {
            setActiveSimId(savedId);
            setLabTab('sim');
          }}
        />
      ) : (
        <div className="space-y-5">
          {/* Category & Type Filter Bar */}
          <div
            className={`bg-white border rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${
              roleLabel === 'student' ? 'border-indigo-100' : 'border-slate-200'
            }`}
          >
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(EXPERIMENT_CATEGORY_LABELS) as ExperimentCategoryId[]).map(
                (cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-3 py-1.5 rounded-full border text-xs font-bold cursor-pointer transition-colors ${
                      categoryFilter === cat
                        ? roleLabel === 'student'
                          ? 'bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] border-transparent text-white shadow-2xs'
                          : 'bg-[#0F4C3F] border-[#0F4C3F] text-white'
                        : roleLabel === 'student'
                          ? 'bg-[#F5F7FF] border-indigo-100 text-[#312E81] hover:bg-indigo-50'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {EXPERIMENT_CATEGORY_LABELS[cat]}
                  </button>
                )
              )}
            </div>

            <div
              className={`inline-flex p-1 rounded-xl border gap-1 text-xs shrink-0 ${
                roleLabel === 'student'
                  ? 'bg-[#F5F7FF] border-indigo-100'
                  : 'bg-slate-100 border-slate-200'
              }`}
            >
              {(
                [
                  { id: 'all', label: 'Tất cả dạng' },
                  { id: 'mcq', label: 'Trắc nghiệm (14)' },
                  { id: 'true_false', label: 'Đúng / Sai (12)' },
                  { id: 'short_answer', label: 'Trả lời ngắn (5)' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTypeFilter(t.id)}
                  className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                    typeFilter === t.id
                      ? roleLabel === 'student'
                        ? 'bg-white text-[#5B21B6] shadow-2xs'
                        : 'bg-white text-[#0F4C3F] shadow-2xs'
                      : 'text-slate-600'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Questions List */}
          <div className="space-y-4">
            {filteredQuestions.map((q) => {
              const isChecked = Boolean(checkedIds[q.id]);
              const isRight = isChecked && isQuestionCorrect(q);
              const isSolvedBefore = solvedLabIds.has(q.id);

              return (
                <article
                  key={q.id}
                  className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4 shadow-2xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="px-2.5 py-0.5 rounded-md bg-[#EFF7F3] border border-[#C5DDD3] font-bold text-[#0F4C3F]">
                        {q.sourceOrder}
                      </span>
                      <span className="font-semibold text-slate-700">{q.topicTag}</span>
                      {isSolvedBefore && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold text-[11px]">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Đã vượt qua (+15 XP)</span>
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveSimId(simByCategory(q.category));
                        setLabTab('sim');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-sky-200 bg-sky-50 text-[11px] font-semibold text-sky-900 hover:bg-sky-100 cursor-pointer"
                    >
                      <FlaskConical className="w-3 h-3" />
                      <span>Mở mô phỏng liên quan</span>
                    </button>
                  </div>

                  <MathText
                    text={q.prompt}
                    className="text-sm text-slate-900 leading-relaxed whitespace-pre-line"
                  />

                  {q.tableData && (
                    <div className="overflow-x-auto border border-slate-200 rounded-xl">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-slate-100 text-slate-800">
                          <tr>
                            {q.tableData.headers.map((h, i) => (
                              <th key={i} className="px-3 py-2 font-bold">
                                <MathText text={h} inline />
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 bg-white">
                          {q.tableData.rows.map((row, rIdx) => (
                            <tr key={rIdx}>
                              {row.map((cell, cIdx) => (
                                <td key={cIdx} className="px-3 py-2 text-slate-800">
                                  <MathText text={cell} inline />
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {q.chartHint && <ExperimentChartPreview chart={q.chartHint} />}

                  {/* Question Type Interactive Inputs */}
                  {q.type === 'mcq' && q.options && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {q.options.map((opt, oIdx) => {
                        const letter = ['A', 'B', 'C', 'D'][oIdx];
                        const chosen = mcqDrafts[q.id] === oIdx;
                        const isOptCorrect = q.correctOption === oIdx;
                        let style =
                          'border-slate-200 bg-slate-50/70 hover:border-[#0F4C3F]/50 text-slate-800';
                        if (isChecked) {
                          if (isOptCorrect) {
                            style = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-semibold';
                          } else if (chosen) {
                            style = 'border-rose-400 bg-rose-50 text-rose-900';
                          }
                        } else if (chosen) {
                          style = 'border-[#0F4C3F] bg-[#EFF7F3] text-[#0F4C3F] font-semibold';
                        }

                        return (
                          <button
                            key={oIdx}
                            type="button"
                            onClick={() => {
                              setMcqDrafts((p) => ({ ...p, [q.id]: oIdx }));
                              setCheckedIds((p) => ({ ...p, [q.id]: false }));
                            }}
                            className={`text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm flex items-start gap-2 cursor-pointer transition-colors ${style}`}
                          >
                            <span className="font-bold shrink-0">{letter}.</span>
                            <MathText text={opt} inline className="flex-1" />
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {q.type === 'true_false' && q.statements && (
                    <div className="space-y-2">
                      {q.statements.map((st, sIdx) => {
                        const letter = ['a', 'b', 'c', 'd'][sIdx];
                        const currentVal = (tfDrafts[q.id] || [])[sIdx] ?? null;
                        return (
                          <div
                            key={sIdx}
                            className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div className="text-xs sm:text-sm text-slate-800 flex items-start gap-1.5 flex-1">
                              <span className="font-bold shrink-0">{letter})</span>
                              <MathText text={st.text} inline />
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {([true, false] as const).map((boolVal) => {
                                const selected = currentVal === boolVal;
                                return (
                                  <button
                                    key={String(boolVal)}
                                    type="button"
                                    onClick={() => {
                                      setTfDrafts((prev) => {
                                        const arr = [...(prev[q.id] || [null, null, null, null])];
                                        arr[sIdx] = boolVal;
                                        return { ...prev, [q.id]: arr };
                                      });
                                      setCheckedIds((p) => ({ ...p, [q.id]: false }));
                                    }}
                                    className={`px-3 py-1 rounded-lg border text-xs font-bold cursor-pointer ${
                                      selected
                                        ? boolVal
                                          ? 'bg-emerald-600 border-emerald-600 text-white'
                                          : 'bg-rose-600 border-rose-600 text-white'
                                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                                    }`}
                                  >
                                    {boolVal ? 'Đúng' : 'Sai'}
                                  </button>
                                );
                              })}
                              {isChecked && (
                                <span
                                  className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                                    currentVal === st.isTrue
                                      ? 'bg-emerald-100 text-emerald-900'
                                      : 'bg-rose-100 text-rose-900'
                                  }`}
                                >
                                  Đ/A: {st.isTrue ? 'Đúng' : 'Sai'}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {q.type === 'short_answer' && (
                    <div className="flex flex-wrap items-center gap-3">
                      <input
                        type="text"
                        value={shortDrafts[q.id] || ''}
                        onChange={(e) => {
                          setShortDrafts((p) => ({ ...p, [q.id]: e.target.value }));
                          setCheckedIds((p) => ({ ...p, [q.id]: false }));
                        }}
                        placeholder="Nhập kết quả số (VD: 4383 hoặc 3,36)..."
                        className="w-64 px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50 text-sm font-mono font-semibold text-slate-900 focus:outline-none focus:border-[#0F4C3F] focus:bg-white"
                      />
                      {isChecked && (
                        <span className="text-xs font-bold text-[#0F4C3F]">
                          Đáp số chuẩn: <span className="font-mono">{q.correctAnswer}</span>
                        </span>
                      )}
                    </div>
                  )}

                  {/* Action & Explanation */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => handleCheckQuestion(q)}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-white text-xs font-bold cursor-pointer ${
                        roleLabel === 'student'
                          ? 'bg-gradient-to-r from-[#FF8A00] to-[#FF5500] hover:brightness-105 shadow-2xs'
                          : 'bg-[#0F4C3F] hover:bg-[#0A362C]'
                      }`}
                    >
                      <HelpCircle
                        className={`w-3.5 h-3.5 ${
                          roleLabel === 'student' ? 'text-white' : 'text-[#E5C665]'
                        }`}
                      />
                      <span>
                        {roleLabel === 'student'
                          ? 'Kiểm tra đáp án (+15 XP nếu đúng)'
                          : 'Kiểm tra & Xem lời giải'}
                      </span>
                    </button>

                    {isChecked && (
                      <div
                        className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                          isRight ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {isRight ? (
                          <>
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Chính xác hoàn toàn!</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-4 h-4" />
                            <span>Chưa đúng — xem hướng dẫn xử lí số liệu bên dưới</span>
                          </>
                        )}
                      </div>
                    )}
                  </div>

                  {isChecked && (
                    <div className="p-4 rounded-xl bg-[#EFF7F3] border border-[#C5DDD3] text-xs sm:text-sm text-[#0D221D] space-y-1.5">
                      <div className="font-bold text-[#0F4C3F] text-xs uppercase tracking-wider">
                        Hướng dẫn &amp; Lời giải chi tiết
                      </div>
                      <MathText text={q.explanation} className="leading-relaxed whitespace-pre-line" />
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
