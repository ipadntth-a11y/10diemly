import {
  AlertTriangle,
  ArrowDownRight,
  ArrowLeft,
  ArrowUpRight,
  Check,
  ClipboardList,
  Clock,
  Copy,
  Edit3,
  Eye,
  Minus,
  Plus,
  Send,
  ShieldAlert,
  Trash2,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type {
  ClassRoster,
  Classroom,
  WorkbookAssignment,
  WorkbookPdfPart,
  WorkbookPdfProgressSummary,
} from '../types';
import { evaluateWorkbookConductAndAlerts } from '../utils/competencyTrack';
import {
  buildWorkbookDeepLink,
  buildWorkbookPdfPartDeepLink,
} from '../utils/workbookParser';
import {
  computeAttemptSummaryStats,
  resolveTargetClassLabels,
  resolveTargetRosters,
} from '../utils/workbookTargets';
import { TeacherWorkbookPdfTrackingSection } from './TeacherWorkbookPdfTrackingSection';

interface TeacherWorkbookAssignedTabProps {
  pdfParts: WorkbookPdfPart[];
  pdfProgressRows: WorkbookPdfProgressSummary[];
  assignments: WorkbookAssignment[];
  classes: Classroom[];
  rosters: ClassRoster[];
  initialTrackingPartId?: string | null;
  copiedLinkId: string | null;
  deletingAssignId: string | null;
  onCopyLink: (url: string, key: string) => void;
  onDeleteAssignment: (id: string) => void;
  onOpenPartInStudio: (partId: string) => void;
  onGoCreateNew: () => void;
  onNotice: (notice: { type: 'success' | 'error'; text: string }) => void;
}

interface ClassProgressBreakdown {
  key: string;
  className: string;
  joinCode: string;
  submitted: number;
  total: number;
  pct: number;
}

export function TeacherWorkbookAssignedTab({
  pdfParts,
  pdfProgressRows,
  assignments,
  classes,
  rosters,
  initialTrackingPartId,
  copiedLinkId,
  deletingAssignId,
  onCopyLink,
  onDeleteAssignment,
  onOpenPartInStudio,
  onGoCreateNew,
  onNotice,
}: TeacherWorkbookAssignedTabProps) {
  const [trackingPartId, setTrackingPartId] = useState<string | null>(
    initialTrackingPartId || null
  );
  const [classFilter, setClassFilter] = useState<string>('all');
  const [modeFilter, setModeFilter] = useState<'all' | 'practice' | 'assessment'>('all');

  const partAnalytics = useMemo(() => {
    const nowMs = Date.now();
    return pdfParts.map((part) => {
      const partProgress = pdfProgressRows.filter((r) => r.partId === part.partId);
      const targetRosters = resolveTargetRosters(part, rosters);
      const targetLabels = resolveTargetClassLabels(part, classes);
      const dueIso = part.dueAt || part.deadlineAtIso;
      const dueMs = dueIso ? new Date(dueIso).getTime() : NaN;
      const isPastDue = Number.isFinite(dueMs) && nowMs > dueMs;

      const byUid = new Map<string, WorkbookPdfProgressSummary>();
      const byCode = new Map<string, WorkbookPdfProgressSummary>();
      partProgress.forEach((p) => {
        if (p.studentUid) byUid.set(p.studentUid, p);
        if (p.studentCode) byCode.set(p.studentCode.trim().toUpperCase(), p);
      });

      // Per-class submission breakdown using rosters
      const classBreakdowns: ClassProgressBreakdown[] = targetRosters.map((roster) => {
        const total = roster.studentEntries.length;
        let submitted = 0;
        roster.studentEntries.forEach((entry) => {
          const hit =
            (entry.linkedUid && byUid.get(entry.linkedUid)) ||
            (entry.studentCode && byCode.get(entry.studentCode.trim().toUpperCase()));
          if (hit && hit.status === 'submitted') submitted += 1;
        });
        const pct = total > 0 ? Math.round((submitted / total) * 100) : 0;
        return {
          key: roster.classId || roster.joinCode,
          className: roster.className,
          joinCode: roster.joinCode,
          submitted,
          total,
          pct,
        };
      });

      // Compute alert / overdue count across target rosters + submitted progress
      const seenKeys = new Set<string>();
      let overdueOrAlertCount = 0;
      const expectedTotalQ = Math.max(
        (part.pins || []).length,
        (part.extractedQuestions || []).length,
        (part.linkedQuestionIds || []).length
      );

      targetRosters.forEach((roster) => {
        roster.studentEntries.forEach((entry) => {
          const key = entry.linkedUid || `code_${entry.studentCode || entry.id}`;
          seenKeys.add(key);
          const prog =
            (entry.linkedUid && byUid.get(entry.linkedUid)) ||
            (entry.studentCode && byCode.get(entry.studentCode.trim().toUpperCase()));
          if (!prog) {
            if (isPastDue) overdueOrAlertCount += 1;
            return;
          }
          const evalRes = evaluateWorkbookConductAndAlerts({
            totalQuestions: prog.totalQuestions ?? expectedTotalQ,
            answeredCount:
              prog.answeredCount ??
              Math.max(0, (prog.totalQuestions ?? expectedTotalQ) - (prog.unansweredQuestionIds?.length || 0)),
            correctCount: prog.correctCount ?? 0,
            unansweredCount: prog.unansweredQuestionIds?.length || 0,
            wrongCount: prog.wrongQuestionIds?.length || 0,
            status: prog.status === 'submitted' ? 'submitted' : 'draft',
            dueAtIso: dueIso,
            submittedAtIso: prog.submittedAtIso,
            awayCount: prog.awayCount || 0,
          });
          const level = prog.conductLevel || evalRes.conductLevel;
          if (level === 'poor_conduct' || level === 'slow_weak') {
            overdueOrAlertCount += 1;
          }
        });
      });

      // Include any submissions not matched to a roster entry
      partProgress.forEach((prog) => {
        const alreadyCounted =
          seenKeys.has(prog.studentUid) ||
          (prog.studentCode && seenKeys.has(`code_${prog.studentCode}`));
        if (alreadyCounted) return;
        const evalRes = evaluateWorkbookConductAndAlerts({
          totalQuestions: prog.totalQuestions ?? expectedTotalQ,
          answeredCount:
            prog.answeredCount ??
            Math.max(0, (prog.totalQuestions ?? expectedTotalQ) - (prog.unansweredQuestionIds?.length || 0)),
          correctCount: prog.correctCount ?? 0,
          unansweredCount: prog.unansweredQuestionIds?.length || 0,
          wrongCount: prog.wrongQuestionIds?.length || 0,
          status: prog.status === 'submitted' ? 'submitted' : 'draft',
          dueAtIso: dueIso,
          submittedAtIso: prog.submittedAtIso,
          awayCount: prog.awayCount || 0,
        });
        const level = prog.conductLevel || evalRes.conductLevel;
        if (level === 'poor_conduct' || level === 'slow_weak') {
          overdueOrAlertCount += 1;
        }
      });

      const submittedUnique = partProgress.filter((r) => r.status === 'submitted').length;
      const totalExpectedStudents =
        classBreakdowns.reduce((sum, cb) => sum + cb.total, 0) || partProgress.length;
      const attemptStats = computeAttemptSummaryStats(partProgress);

      return {
        part,
        targetLabels,
        targetRosters,
        classBreakdowns,
        submittedUnique,
        totalExpectedStudents,
        isPastDue,
        dueIso,
        overdueOrAlertCount,
        ...attemptStats,
      };
    });
  }, [pdfParts, pdfProgressRows, rosters, classes]);

  const globalSummary = useMemo(() => {
    const overallAttempts = computeAttemptSummaryStats(pdfProgressRows);
    const totalAlerts = partAnalytics.reduce((sum, item) => sum + item.overdueOrAlertCount, 0);
    return {
      totalItems: pdfParts.length + assignments.length,
      totalAttempts: overallAttempts.totalAttempts,
      avgFirstAttemptPct: overallAttempts.avgFirstAttemptPct,
      avgLatestAttemptPct: overallAttempts.avgLatestAttemptPct,
      deltaPct: overallAttempts.deltaPct,
      totalAlerts,
    };
  }, [pdfParts.length, assignments.length, pdfProgressRows, partAnalytics]);

  const filteredAnalytics = useMemo(() => {
    return partAnalytics.filter((item) => {
      if (modeFilter !== 'all' && item.part.mode !== modeFilter) return false;
      if (classFilter === 'all') return true;
      if (classFilter === '__link_only__') return item.targetLabels.length === 0;
      const matchedRoster = item.targetRosters.some(
        (r) => r.classId === classFilter || r.joinCode === classFilter
      );
      const matchedTargetId = (item.part.targetClasses || []).includes(classFilter);
      return matchedRoster || matchedTargetId || item.part.classId === classFilter;
    });
  }, [partAnalytics, modeFilter, classFilter]);

  // Focused tracking view
  if (trackingPartId && pdfParts.some((p) => p.partId === trackingPartId)) {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setTrackingPartId(null)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Quay lại danh sách Bài tập đã giao</span>
          </button>
        </div>

        <TeacherWorkbookPdfTrackingSection
          pdfParts={pdfParts}
          pdfProgressRows={pdfProgressRows}
          rosters={rosters}
          classes={classes}
          initialPartId={trackingPartId}
          copiedLinkId={copiedLinkId}
          onCopyLink={onCopyLink}
          onNotice={onNotice}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Global KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 tabular-nums">
        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.12)]">
          <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
            <ClipboardList className="w-3.5 h-3.5 text-indigo-600" />
            <span>Tổng bài đã giao</span>
          </div>
          <div className="text-2xl font-extrabold text-[#1E1B4B] mt-1">
            {globalSummary.totalItems}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {pdfParts.length} phần PDF/DOCX{assignments.length > 0 ? ` · ${assignments.length} bài sách` : ''}
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.12)]">
          <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
            <Send className="w-3.5 h-3.5 text-blue-600" />
            <span>Tổng lượt làm bài</span>
          </div>
          <div className="text-2xl font-extrabold text-blue-700 mt-1">
            {globalSummary.totalAttempts}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Tính cộng dồn tất cả các lần nộp
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.12)]">
          <div className="text-xs font-semibold text-slate-500">
            Tỉ lệ đúng TB: Lần 1 → Gần nhất
          </div>
          <div className="flex flex-wrap items-baseline gap-2 mt-1">
            <span className="text-lg font-bold text-slate-600">
              {globalSummary.avgFirstAttemptPct !== null
                ? `${globalSummary.avgFirstAttemptPct}%`
                : '—'}
            </span>
            <span className="text-slate-400 text-sm">→</span>
            <span className="text-2xl font-extrabold text-emerald-700">
              {globalSummary.avgLatestAttemptPct !== null
                ? `${globalSummary.avgLatestAttemptPct}%`
                : '—'}
            </span>
          </div>
          {globalSummary.deltaPct !== null && (
            <div
              className={`inline-flex items-center gap-0.5 text-[11px] font-bold mt-0.5 ${
                globalSummary.deltaPct > 0
                  ? 'text-emerald-700'
                  : globalSummary.deltaPct < 0
                    ? 'text-rose-700'
                    : 'text-slate-500'
              }`}
            >
              {globalSummary.deltaPct > 0 ? (
                <ArrowUpRight className="w-3.5 h-3.5" />
              ) : globalSummary.deltaPct < 0 ? (
                <ArrowDownRight className="w-3.5 h-3.5" />
              ) : (
                <Minus className="w-3.5 h-3.5" />
              )}
              <span>
                {globalSummary.deltaPct > 0 ? '+' : ''}
                {globalSummary.deltaPct}% so với Lần 1
              </span>
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-white border border-rose-200/80 p-4 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.12)]">
          <div className="text-xs font-semibold text-rose-700 flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Quá hạn / Cảnh báo</span>
          </div>
          <div className="text-2xl font-extrabold text-rose-700 mt-1">
            {globalSummary.totalAlerts}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Lượt chưa nộp quá hạn, yếu hoặc ý thức kém
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: 'Tất cả chế độ' },
              { id: 'practice', label: 'Luyện tập' },
              { id: 'assessment', label: 'Kiểm tra' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setModeFilter(m.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                modeFilter === m.id
                  ? 'bg-[#1E1B4B] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs font-bold text-slate-600 shrink-0">Lọc lớp:</label>
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800"
          >
            <option value="all">Tất cả lớp</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.joinCode})
              </option>
            ))}
            <option value="__link_only__">Link riêng (chưa gắn lớp)</option>
          </select>
        </div>
      </div>

      {/* Assigned PDF / Interactive Workbook Parts */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm sm:text-base font-extrabold text-[#1E1B4B] flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-[#2563EB]" />
            <span>Bài tập tương tác đã giao ({filteredAnalytics.length})</span>
          </h2>
        </div>

        {filteredAnalytics.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center space-y-3">
            <ClipboardList className="w-9 h-9 text-slate-300 mx-auto" />
            <div className="text-sm font-bold text-slate-700">
              {pdfParts.length === 0
                ? 'Chưa có bài tập tương tác nào được giao.'
                : 'Không có bài tập nào khớp bộ lọc hiện tại.'}
            </div>
            {pdfParts.length === 0 && (
              <button
                type="button"
                onClick={onGoCreateNew}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Tạo phần PDF / DOCX đầu tiên</span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {filteredAnalytics.map((item) => {
              const { part } = item;
              const partLink = buildWorkbookPdfPartDeepLink({
                partId: part.partId,
                assignId: part.assignId,
              });
              const copyKey = `assigned_${part.partId}`;
              return (
                <div
                  key={part.partId}
                  className="rounded-2xl bg-white border border-slate-200 hover:border-indigo-300 p-5 space-y-4 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.14)] transition-colors"
                >
                  {/* Header */}
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm sm:text-base font-extrabold text-[#1E1B4B]">
                          {part.title}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold ${
                            part.mode === 'assessment'
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : 'bg-blue-50 text-[#1D4ED8] border border-blue-200'
                          }`}
                        >
                          {part.mode === 'assessment' ? 'Kiểm tra' : 'Luyện tập'}
                        </span>
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-slate-100 text-slate-700">
                          {part.attemptMode === 'once' ? '1 lượt nộp' : 'Nhiều lần'}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                        <span>
                          Lớp {part.grade} · {part.semester} · {part.chapter}
                        </span>
                        {item.dueIso && (
                          <span
                            className={`inline-flex items-center gap-1 font-bold ${
                              item.isPastDue ? 'text-rose-700' : 'text-amber-800'
                            }`}
                          >
                            <Clock className="w-3 h-3" />
                            <span>
                              Hạn: {new Date(item.dueIso).toLocaleString('vi-VN')}
                              {item.isPastDue ? ' (Đã quá hạn)' : ''}
                            </span>
                          </span>
                        )}
                      </div>
                    </div>

                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold shrink-0 ${
                        part.isPublished
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-slate-100 text-slate-600 border border-slate-200'
                      }`}
                    >
                      {part.isPublished ? 'Đang mở' : 'Đang khóa'}
                    </span>
                  </div>

                  {/* Target class chips */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    {item.targetLabels.length === 0 ? (
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-bold">
                        Tất cả HS có link
                      </span>
                    ) : (
                      item.targetLabels.map((lbl) => (
                        <span
                          key={`${part.partId}-lbl-${lbl}`}
                          className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-800 border border-indigo-200 text-[11px] font-bold"
                        >
                          {lbl}
                        </span>
                      ))
                    )}
                  </div>

                  {/* Key metrics grid */}
                  <div className="grid grid-cols-3 gap-2.5 tabular-nums">
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5">
                      <div className="text-[10px] font-bold text-slate-500">Tổng lượt làm</div>
                      <div className="text-lg font-extrabold text-[#1E1B4B] mt-0.5">
                        {item.totalAttempts}
                      </div>
                    </div>

                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5">
                      <div className="text-[10px] font-bold text-slate-500">
                        TB Lần 1 → Gần nhất
                      </div>
                      <div className="text-sm font-extrabold text-[#1E1B4B] mt-1 flex flex-wrap items-center gap-1">
                        <span className="text-slate-600">
                          {item.avgFirstAttemptPct !== null ? `${item.avgFirstAttemptPct}%` : '—'}
                        </span>
                        <span className="text-slate-400">→</span>
                        <span className="text-emerald-700">
                          {item.avgLatestAttemptPct !== null ? `${item.avgLatestAttemptPct}%` : '—'}
                        </span>
                      </div>
                    </div>

                    <div
                      className={`rounded-xl border p-2.5 ${
                        item.overdueOrAlertCount > 0
                          ? 'bg-rose-50 border-rose-200'
                          : 'bg-emerald-50/50 border-emerald-200'
                      }`}
                    >
                      <div
                        className={`text-[10px] font-bold ${
                          item.overdueOrAlertCount > 0 ? 'text-rose-700' : 'text-emerald-800'
                        }`}
                      >
                        Quá hạn / Cảnh báo
                      </div>
                      <div
                        className={`text-lg font-extrabold mt-0.5 flex items-center gap-1 ${
                          item.overdueOrAlertCount > 0 ? 'text-rose-700' : 'text-emerald-800'
                        }`}
                      >
                        {item.overdueOrAlertCount > 0 && (
                          <AlertTriangle className="w-4 h-4 shrink-0" />
                        )}
                        <span>{item.overdueOrAlertCount}</span>
                      </div>
                    </div>
                  </div>

                  {/* Per-class submission progress bars */}
                  <div className="space-y-2 pt-1">
                    <div className="text-[11px] font-bold text-slate-600">
                      Tiến độ nộp theo lớp
                    </div>
                    {item.classBreakdowns.length > 0 ? (
                      <div className="space-y-1.5">
                        {item.classBreakdowns.map((cb) => (
                          <div key={`${part.partId}-cb-${cb.key}`} className="space-y-1">
                            <div className="flex items-center justify-between text-xs tabular-nums">
                              <span className="font-bold text-slate-800">
                                {cb.className} ({cb.joinCode})
                              </span>
                              <span className="font-bold text-slate-600">
                                {cb.submitted}/{cb.total} HS ({cb.pct}%)
                              </span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all ${
                                  cb.pct >= 80
                                    ? 'bg-emerald-500'
                                    : cb.pct >= 40
                                      ? 'bg-blue-500'
                                      : 'bg-amber-500'
                                }`}
                                style={{ width: `${cb.pct}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-xs text-slate-500 tabular-nums">
                        Đã nộp: <strong className="text-emerald-700">{item.submittedUnique}</strong> HS
                        {item.targetLabels.length > 0 ? ' (chưa có danh sách sĩ số khớp lớp)' : ' qua link riêng'}
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => onCopyLink(partLink, copyKey)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-xs font-bold cursor-pointer"
                    >
                      {copiedLinkId === copyKey ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedLinkId === copyKey ? 'Đã chép link' : 'Sao chép link'}</span>
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenPartInStudio(part.partId)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Sửa bài</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setTrackingPartId(part.partId)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold cursor-pointer shadow-2xs"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Theo dõi</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Legacy Custom Book Assignments (if any) */}
      {assignments.length > 0 && (
        <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.12)]">
          <h3 className="text-sm font-extrabold text-[#1E1B4B] flex items-center gap-2 pb-2 border-b border-slate-100">
            <ClipboardList className="w-4 h-4 text-slate-600" />
            <span>Bài giao theo sách cũ ({assignments.length})</span>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {assignments.map((ass) => {
              const deepLink = buildWorkbookDeepLink({
                book: ass.bookId,
                fromPage: ass.fromPage,
                toPage: ass.toPage,
                assignId: ass.id,
              });
              const isCopied = copiedLinkId === ass.id;
              const isDeleting = deletingAssignId === ass.id;
              const labels = resolveTargetClassLabels(ass, classes);
              return (
                <div
                  key={ass.id}
                  className="rounded-xl border border-slate-200 p-3.5 space-y-2 bg-slate-50/50"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-extrabold text-sm text-[#1E1B4B] truncate">
                        {ass.title}
                      </div>
                      <div className="text-xs text-slate-600 flex flex-wrap items-center gap-1.5 mt-0.5">
                        <span className="font-semibold text-[#2563EB]">
                          {ass.questionIds.length} câu
                        </span>
                        <span>·</span>
                        <span>{ass.mode === 'assessment' ? 'Kiểm tra' : 'Luyện tập'}</span>
                        {labels.length > 0 && (
                          <>
                            <span>·</span>
                            <span className="font-semibold text-emerald-800">
                              {labels.join(', ')}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={() => onDeleteAssignment(ass.id)}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                      title="Xoá bài giao này"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70">
                    <span className="font-mono text-[11px] text-slate-500 truncate">
                      {deepLink}
                    </span>
                    <button
                      type="button"
                      onClick={() => onCopyLink(deepLink, ass.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#2563EB] text-white text-xs font-bold cursor-pointer shrink-0"
                    >
                      {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{isCopied ? 'Đã chép' : 'Link HS'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
