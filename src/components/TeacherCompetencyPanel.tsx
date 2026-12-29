import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  Lock,
  Save,
  Search,
  Settings2,
  ShieldAlert,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  CANONICAL_CURRICULUM_TRACKS,
  getTrackIdForGrade,
} from '../data/curriculumTracks';
import {
  loadCurriculumTrack,
  saveCurriculumTrackForTeacher,
  subscribeTeacherCompetencySnapshots,
} from '../services/competencyService';
import type {
  CompetencyFlag,
  CompetencySnapshotDoc,
  CurriculumTrack,
  GradeKey,
  GradeTrackId,
} from '../types';
import {
  computeCompetencyFlags,
  getCompetencyFlagMeta,
  getCompetencyPositionLabel,
  getSortedNodes,
} from '../utils/competencyTrack';

interface TeacherCompetencyPanelProps {
  teacherId: string;
  onNotice?: (notice: { type: 'success' | 'error'; text: string }) => void;
}

export function TeacherCompetencyPanel({
  teacherId,
  onNotice,
}: TeacherCompetencyPanelProps) {
  const [snapshots, setSnapshots] = useState<CompetencySnapshotDoc[]>([]);
  const [tracksById, setTracksById] = useState<Record<GradeTrackId, CurriculumTrack>>(() => ({
    ...CANONICAL_CURRICULUM_TRACKS,
  }));
  const [gradeFilter, setGradeFilter] = useState<'all' | GradeKey>('all');
  const [flagFilter, setFlagFilter] = useState<'all' | CompetencyFlag>('all');
  const [searchText, setSearchText] = useState('');
  const [showConfig, setShowConfig] = useState(false);
  const [configGrade, setConfigGrade] = useState<GradeKey>('12');
  const [savingConfig, setSavingConfig] = useState(false);

  // Local editable settings for selected grade track
  const activeConfigTrack = tracksById[getTrackIdForGrade(configGrade)];
  const [expectedNodeDraft, setExpectedNodeDraft] = useState<number>(
    activeConfigTrack.expectedNodeOrder || 3
  );
  const [thresholdDraft, setThresholdDraft] = useState<number>(
    activeConfigTrack.unlockThresholdPct || 70
  );
  const [maxAwayDraft, setMaxAwayDraft] = useState<number>(
    activeConfigTrack.diagnosticMaxAwayCount || 3
  );

  useEffect(() => {
    const unsub = subscribeTeacherCompetencySnapshots(teacherId, setSnapshots);
    return () => unsub();
  }, [teacherId]);

  useEffect(() => {
    let active = true;
    async function loadAllTracks() {
      const ids: GradeTrackId[] = ['VL10_2026_2027', 'VL11_2026_2027', 'VL12_2026_2027'];
      const results = await Promise.all(ids.map((id) => loadCurriculumTrack(id)));
      if (!active) return;
      setTracksById({
        VL10_2026_2027: results[0],
        VL11_2026_2027: results[1],
        VL12_2026_2027: results[2],
      });
    }
    void loadAllTracks();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const t = tracksById[getTrackIdForGrade(configGrade)];
    setExpectedNodeDraft(t.expectedNodeOrder || 3);
    setThresholdDraft(t.unlockThresholdPct || 70);
    setMaxAwayDraft(t.diagnosticMaxAwayCount || 3);
  }, [configGrade, tracksById]);

  const enrichedRows = useMemo(() => {
    return snapshots.map((row) => {
      const trackId = getTrackIdForGrade(row.grade);
      const track = tracksById[trackId] || CANONICAL_CURRICULUM_TRACKS[trackId];
      const liveFlags = computeCompetencyFlags(row.competencyTrack, row.xpProfile, track);
      const positionLabel = getCompetencyPositionLabel(track, row.competencyTrack);
      const sortedNodes = getSortedNodes(track);
      return {
        ...row,
        track,
        sortedNodes,
        liveFlags,
        positionLabel,
      };
    });
  }, [snapshots, tracksById]);

  const filteredRows = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return enrichedRows.filter((row) => {
      if (gradeFilter !== 'all' && row.grade !== gradeFilter) return false;
      if (flagFilter !== 'all' && !row.liveFlags.includes(flagFilter)) return false;
      if (q) {
        const hay = `${row.studentName} ${row.studentCode || ''} ${row.classJoinCode || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [enrichedRows, gradeFilter, flagFilter, searchText]);

  const kpi = useMemo(() => {
    const base =
      gradeFilter === 'all'
        ? enrichedRows
        : enrichedRows.filter((r) => r.grade === gradeFilter);
    return {
      total: base.length,
      pending: base.filter((r) => r.liveFlags.includes('diagnostic_pending')).length,
      xpMismatch: base.filter((r) => r.liveFlags.includes('xp_high_rank_low')).length,
      behind: base.filter((r) => r.liveFlags.includes('behind_track')).length,
      lowMastery: base.filter((r) => r.liveFlags.includes('low_mastery')).length,
      poorConduct: base.filter((r) => r.liveFlags.includes('poor_conduct')).length,
    };
  }, [enrichedRows, gradeFilter]);

  const handleSaveTrackSettings = async () => {
    const trackId = getTrackIdForGrade(configGrade);
    const base = tracksById[trackId];
    const maxOrder = Math.max(1, base.nodes.length);
    const clampedExpected = Math.max(1, Math.min(maxOrder, Math.round(expectedNodeDraft || 1)));
    const clampedThreshold = Math.max(10, Math.min(100, Math.round(thresholdDraft || 70)));
    const clampedMaxAway = Math.max(1, Math.min(10, Math.round(maxAwayDraft || 3)));

    const updated: CurriculumTrack = {
      ...base,
      expectedNodeOrder: clampedExpected,
      unlockThresholdPct: clampedThreshold,
      diagnosticMaxAwayCount: clampedMaxAway,
      nodes: base.nodes.map((n) => ({
        ...n,
        unlockThresholdPct: clampedThreshold,
      })),
    };

    setSavingConfig(true);
    try {
      await saveCurriculumTrackForTeacher(teacherId, updated);
      setTracksById((prev) => ({
        ...prev,
        [trackId]: updated,
      }));
      onNotice?.({
        type: 'success',
        text: `Đã lưu ngưỡng mở nấc (${clampedThreshold}%), tiến độ chuẩn (Nấc ${clampedExpected}) & giới hạn rời màn hình (${clampedMaxAway} lần) cho Khối ${configGrade}.`,
      });
      setShowConfig(false);
    } catch (err) {
      onNotice?.({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể lưu cấu hình lộ trình năng lực.',
      });
    } finally {
      setSavingConfig(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* KPI Summary Row */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-2xs">
          <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
            Học sinh theo dõi
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1 tabular-nums">{kpi.total}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Tách riêng trục XP và Năng lực
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            setFlagFilter((prev) => (prev === 'diagnostic_pending' ? 'all' : 'diagnostic_pending'))
          }
          className={`text-left rounded-2xl border p-4 cursor-pointer transition-colors ${
            flagFilter === 'diagnostic_pending'
              ? 'bg-slate-900 border-slate-900 text-white'
              : 'bg-slate-50 border-slate-200 hover:border-slate-300 text-slate-900'
          }`}
        >
          <div className="text-[11px] font-bold uppercase tracking-wide opacity-75">
            Chưa chẩn đoán
          </div>
          <div className="text-2xl font-black mt-1 tabular-nums">{kpi.pending}</div>
          <div className="text-[11px] opacity-75 mt-0.5 flex items-center gap-1">
            <Lock className="w-3 h-3" /> Khóa nấc
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            setFlagFilter((prev) => (prev === 'xp_high_rank_low' ? 'all' : 'xp_high_rank_low'))
          }
          className={`text-left rounded-2xl border p-4 cursor-pointer transition-colors ${
            flagFilter === 'xp_high_rank_low'
              ? 'bg-rose-700 border-rose-800 text-white'
              : 'bg-rose-50 border-rose-200 hover:border-rose-300 text-rose-950'
          }`}
        >
          <div className="text-[11px] font-bold uppercase tracking-wide opacity-80">
            XP cao · Nấc thấp
          </div>
          <div className="text-2xl font-black mt-1 tabular-nums">{kpi.xpMismatch}</div>
          <div className="text-[11px] opacity-80 mt-0.5 flex items-center gap-1">
            <AlertTriangle className="w-3 h-3" /> Hổng nền tảng
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            setFlagFilter((prev) => (prev === 'behind_track' ? 'all' : 'behind_track'))
          }
          className={`text-left rounded-2xl border p-4 cursor-pointer transition-colors ${
            flagFilter === 'behind_track'
              ? 'bg-amber-600 border-amber-700 text-white'
              : 'bg-amber-50 border-amber-200 hover:border-amber-300 text-amber-950'
          }`}
        >
          <div className="text-[11px] font-bold uppercase tracking-wide opacity-80">
            Chậm tiến độ
          </div>
          <div className="text-2xl font-black mt-1 tabular-nums">{kpi.behind}</div>
          <div className="text-[11px] opacity-80 mt-0.5">
            Giao phiếu vá
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            setFlagFilter((prev) => (prev === 'low_mastery' ? 'all' : 'low_mastery'))
          }
          className={`text-left rounded-2xl border p-4 cursor-pointer transition-colors ${
            flagFilter === 'low_mastery'
              ? 'bg-orange-600 border-orange-700 text-white'
              : 'bg-orange-50 border-orange-200 hover:border-orange-300 text-orange-950'
          }`}
        >
          <div className="text-[11px] font-bold uppercase tracking-wide opacity-80">
            Yếu kiến thức
          </div>
          <div className="text-2xl font-black mt-1 tabular-nums">{kpi.lowMastery}</div>
          <div className="text-[11px] opacity-80 mt-0.5">
            Cần luyện câu tương tự
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            setFlagFilter((prev) => (prev === 'poor_conduct' ? 'all' : 'poor_conduct'))
          }
          className={`text-left rounded-2xl border p-4 cursor-pointer transition-colors ${
            flagFilter === 'poor_conduct'
              ? 'bg-red-700 border-red-800 text-white'
              : 'bg-red-50 border-red-200 hover:border-red-300 text-red-950'
          }`}
        >
          <div className="text-[11px] font-bold uppercase tracking-wide opacity-80">
            Ý thức kém
          </div>
          <div className="text-2xl font-black mt-1 tabular-nums">{kpi.poorConduct}</div>
          <div className="text-[11px] opacity-80 mt-0.5">
            Cần nhắc nhở ngay
          </div>
        </button>
      </div>

      {/* Filters & Track Threshold Config */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl bg-slate-100 p-0.5 border border-slate-200">
              {(['all', '10', '11', '12'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGradeFilter(g)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    gradeFilter === g
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {g === 'all' ? 'Tất cả khối' : `Khối ${g}`}
                </button>
              ))}
            </div>

            <select
              value={flagFilter}
              onChange={(e) => setFlagFilter(e.target.value as 'all' | CompetencyFlag)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 cursor-pointer"
            >
              <option value="all">Tất cả trạng thái cờ</option>
              <option value="diagnostic_pending">Chưa chẩn đoán đầu vào</option>
              <option value="xp_high_rank_low">Cảnh báo XP cao nhưng nấc thấp</option>
              <option value="behind_track">Chậm tiến độ chuẩn lớp</option>
              <option value="low_mastery">Yếu kiến thức / hổng nền</option>
              <option value="poor_conduct">Ý thức kém</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Tìm tên, mã HS, mã lớp..."
                className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-800 w-52 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowConfig((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-900 text-xs font-bold cursor-pointer"
            >
              <Settings2 className="w-3.5 h-3.5" />
              <span>Cấu hình chuẩn qua nấc</span>
            </button>
          </div>
        </div>

        {showConfig && (
          <div className="rounded-xl bg-[#FDF4FF] border border-[#F0ABFC] p-4 flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className="block text-[11px] font-extrabold text-[#7E22CE] mb-1">
                  Chọn khối áp dụng
                </label>
                <select
                  value={configGrade}
                  onChange={(e) => setConfigGrade(e.target.value as GradeKey)}
                  className="px-3 py-1.5 rounded-lg border border-purple-200 bg-white text-xs font-bold text-slate-900"
                >
                  <option value="10">Khối 10</option>
                  <option value="11">Khối 11</option>
                  <option value="12">Khối 12</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-extrabold text-[#7E22CE] mb-1">
                  Nấc chuẩn hiện tại (1–{activeConfigTrack.nodes.length})
                </label>
                <input
                  type="number"
                  min={1}
                  max={activeConfigTrack.nodes.length}
                  value={expectedNodeDraft}
                  onChange={(e) => setExpectedNodeDraft(Number(e.target.value))}
                  className="w-24 px-3 py-1.5 rounded-lg border border-purple-200 bg-white text-xs font-bold text-slate-900 tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-extrabold text-[#7E22CE] mb-1">
                  Ngưỡng mở khóa (%)
                </label>
                <input
                  type="number"
                  min={10}
                  max={100}
                  value={thresholdDraft}
                  onChange={(e) => setThresholdDraft(Number(e.target.value))}
                  className="w-24 px-3 py-1.5 rounded-lg border border-purple-200 bg-white text-xs font-bold text-slate-900 tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-extrabold text-[#7E22CE] mb-1">
                  Giới hạn rời màn hình (tự nộp)
                </label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={maxAwayDraft}
                  onChange={(e) => setMaxAwayDraft(Number(e.target.value))}
                  className="w-24 px-3 py-1.5 rounded-lg border border-purple-200 bg-white text-xs font-bold text-slate-900 tabular-nums"
                />
              </div>
            </div>

            <button
              type="button"
              disabled={savingConfig}
              onClick={() => void handleSaveTrackSettings()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#9333EA] hover:bg-[#7E22CE] disabled:opacity-60 text-white text-xs font-extrabold cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{savingConfig ? 'Đang lưu...' : 'Lưu chuẩn lộ trình'}</span>
            </button>
          </div>
        )}

        {/* Dual-axis Competency Table */}
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase tracking-wide text-[11px]">
                <th className="py-3 px-3.5 font-extrabold">Học sinh</th>
                <th className="py-3 px-3.5 font-extrabold text-[#1D4ED8] bg-blue-50/50">
                  <span className="inline-flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" /> Cấp XP (Độ siêng)
                  </span>
                </th>
                <th className="py-3 px-3.5 font-extrabold text-[#A21CAF] bg-fuchsia-50/50">
                  <span className="inline-flex items-center gap-1">
                    <Compass className="w-3.5 h-3.5" /> Vị trí bài học (Năng lực)
                  </span>
                </th>
                <th className="py-3 px-3.5 font-extrabold">Điểm chẩn đoán theo nấc</th>
                <th className="py-3 px-3.5 font-extrabold text-amber-800 bg-amber-50/50 whitespace-nowrap">
                  <span className="inline-flex items-center gap-1">
                    <ShieldAlert className="w-3.5 h-3.5" /> awayCount
                  </span>
                </th>
                <th className="py-3 px-3.5 font-extrabold">Câu cần vá</th>
                <th className="py-3 px-3.5 font-extrabold">Cờ cảnh báo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500 font-medium">
                    Chưa có dữ liệu năng lực khớp bộ lọc. Khi học sinh hoàn thành bài chẩn đoán hoặc
                    cập nhật nấc trên Vở bài tập / Tiến độ, bảng sẽ tự động đồng bộ.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => {
                  const remediationCount = row.competencyTrack.remediationQueue?.length || 0;
                  return (
                    <tr key={row.id} className="hover:bg-slate-50/80 align-top">
                      <td className="py-3 px-3.5">
                        <div className="font-extrabold text-slate-900">{row.studentName}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5 flex flex-wrap gap-x-2">
                          <span>Khối {row.grade}</span>
                          {row.classJoinCode && <span className="font-mono">{row.classJoinCode}</span>}
                          {row.studentCode && <span className="font-mono">Mã: {row.studentCode}</span>}
                        </div>
                      </td>

                      {/* Axis 1: XP / Effort */}
                      <td className="py-3 px-3.5 bg-blue-50/25">
                        <div className="font-extrabold text-[#1E3A8A] tabular-nums">
                          Cấp {row.xpProfile.xpTier} · {row.xpProfile.totalXp.toLocaleString('vi-VN')} XP
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Chuỗi {row.xpProfile.streakDays} ngày
                        </div>
                      </td>

                      {/* Axis 2: Academic Node */}
                      <td className="py-3 px-3.5 bg-fuchsia-50/25">
                        <div className="font-extrabold text-[#701A75]">{row.positionLabel}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                          Vững: {row.competencyTrack.masteredNodeIds?.length || 0} · Tạm đạt:{' '}
                          {row.competencyTrack.provisionalNodeIds?.length || 0}
                        </div>
                      </td>

                      {/* Node-by-node diagnostic % breakdown */}
                      <td className="py-3 px-3.5">
                        {row.competencyTrack.diagnosticStatus !== 'completed' ? (
                          <span className="text-slate-400 italic">Chưa hoàn thành</span>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {row.sortedNodes.map((n) => {
                              const pct = row.competencyTrack.diagnosticScoreByNode?.[n.nodeId];
                              const passed =
                                typeof pct === 'number' &&
                                pct >= (n.unlockThresholdPct || row.track.unlockThresholdPct);
                              return (
                                <span
                                  key={n.nodeId}
                                  title={n.title}
                                  className={`px-1.5 py-0.5 rounded border text-[10px] font-bold tabular-nums ${
                                    typeof pct !== 'number'
                                      ? 'bg-slate-50 border-slate-200 text-slate-400'
                                      : passed
                                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                        : 'bg-rose-50 border-rose-200 text-rose-800'
                                  }`}
                                >
                                  N{n.order}: {typeof pct === 'number' ? `${pct}%` : '—'}
                                </span>
                              );
                            })}
                          </div>
                        )}
                      </td>

                      {/* Diagnostic anti-cheat awayCount */}
                      <td className="py-3 px-3.5 bg-amber-50/20 whitespace-nowrap">
                        {row.competencyTrack.diagnosticStatus !== 'completed' ? (
                          <span className="text-slate-400">—</span>
                        ) : (() => {
                          const away = Math.max(0, Math.floor(Number(row.competencyTrack.diagnosticAwayCount) || 0));
                          const limit = Math.max(1, Math.round(row.track.diagnosticMaxAwayCount || 3));
                          const autoSub = Boolean(row.competencyTrack.diagnosticAutoSubmitted);
                          if (autoSub || away >= limit) {
                            return (
                              <span
                                title={`Tự nộp & khóa bài khi rời màn hình ${away}/${limit} lần`}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 border border-rose-200 text-rose-800 font-extrabold text-[11px] tabular-nums"
                              >
                                <ShieldAlert className="w-3 h-3 shrink-0" />
                                {away}/{limit} · Tự nộp
                              </span>
                            );
                          }
                          if (away > 0) {
                            return (
                              <span
                                title={`Rời tab hoặc thoát toàn màn hình ${away}/${limit} lần trong lúc làm chẩn đoán`}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-900 font-extrabold text-[11px] tabular-nums"
                              >
                                {away}/{limit} lần
                              </span>
                            );
                          }
                          return (
                            <span
                              title="Hoàn thành liên tục, không rời màn hình"
                              className="inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold text-[11px] tabular-nums"
                            >
                              0 lần
                            </span>
                          );
                        })()}
                      </td>

                      {/* Remediation queue */}
                      <td className="py-3 px-3.5">
                        {remediationCount > 0 ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-900 font-extrabold tabular-nums">
                            <Wrench className="w-3 h-3" /> {remediationCount} câu
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Trống
                          </span>
                        )}
                      </td>

                      {/* Flags */}
                      <td className="py-3 px-3.5">
                        {row.liveFlags.length === 0 ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold text-[11px]">
                            Đúng tiến độ
                          </span>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {row.liveFlags.map((flag) => {
                              const meta = getCompetencyFlagMeta(flag);
                              return (
                                <span
                                  key={flag}
                                  title={meta.description}
                                  className={`px-2 py-0.5 rounded-md border text-[11px] font-extrabold ${meta.toneClass}`}
                                >
                                  {meta.label}
                                </span>
                              );
                            })}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
