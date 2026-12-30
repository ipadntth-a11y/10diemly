import {
  AlertTriangle,
  Award,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Image as ImageIcon,
  Layers,
  Loader2,
  Save,
  Search,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { isRemoteHttpUrl } from '../services/driveUploadService';
import {
  gradeStudentPdfSubmission,
  loadStudentPdfSubmission,
} from '../services/workbookService';
import type {
  ClassRoster,
  Classroom,
  WorkbookAttemptRecord,
  WorkbookConductLevel,
  WorkbookPdfPart,
  WorkbookPdfProgressSummary,
  WorkbookPdfSubmission,
} from '../types';
import { evaluateWorkbookConductAndAlerts } from '../utils/competencyTrack';
import { buildWorkbookPdfPartDeepLink } from '../utils/workbookParser';
import {
  computeAttemptSummaryStats,
  resolveNormalizedAttempts,
  resolveTargetClassLabels,
  resolveTargetRosters,
} from '../utils/workbookTargets';

interface TeacherWorkbookPdfTrackingSectionProps {
  pdfParts: WorkbookPdfPart[];
  pdfProgressRows: WorkbookPdfProgressSummary[];
  rosters: ClassRoster[];
  classes?: Classroom[];
  initialPartId?: string;
  copiedLinkId: string | null;
  onCopyLink: (url: string, key: string) => void;
  onNotice: (notice: { type: 'success' | 'error'; text: string }) => void;
}

type PartRowStatus = 'submitted' | 'draft' | 'owed';

interface PartStudentRow {
  key: string;
  studentUid?: string;
  studentName: string;
  studentCode?: string;
  classJoinCode?: string;
  className?: string;
  status: PartRowStatus;
  score?: number;
  possiblePoints?: number;
  accuracyPct?: number;
  correctCount?: number;
  answeredCount?: number;
  totalQuestions?: number;
  unansweredQuestionIds: string[];
  wrongQuestionIds: string[];
  conductLevel: WorkbookConductLevel;
  conductReasons: string[];
  awayCount: number;
  workImageCount: number;
  workImageUrls: string[];
  textNote?: string;
  teacherScore?: number;
  teacherFeedback?: string;
  submittedAtIso?: string;
  attempts: WorkbookAttemptRecord[];
  attemptCount: number;
  firstAttemptAccuracyPct?: number;
  latestAttemptAccuracyPct?: number;
}

export function TeacherWorkbookPdfTrackingSection({
  pdfParts,
  pdfProgressRows,
  rosters,
  classes = [],
  initialPartId,
  copiedLinkId,
  onCopyLink,
  onNotice,
}: TeacherWorkbookPdfTrackingSectionProps) {
  const [selectedPartId, setSelectedPartId] = useState<string>(
    initialPartId || pdfParts[0]?.partId || ''
  );
  const [statusFilter, setStatusFilter] = useState<'all' | PartRowStatus>('all');
  const [conductFilter, setConductFilter] = useState<'all' | WorkbookConductLevel>('all');
  const [rosterFilterJoinCode, setRosterFilterJoinCode] = useState<string>('all');
  const [searchStudent, setSearchStudent] = useState('');

  const [detailModal, setDetailModal] = useState<{
    row: PartStudentRow;
    part: WorkbookPdfPart;
    loading: boolean;
    submission: WorkbookPdfSubmission | null;
    scoreDraft: string;
    feedbackDraft: string;
    savingGrade: boolean;
  } | null>(null);

  useEffect(() => {
    if (initialPartId && pdfParts.some((p) => p.partId === initialPartId)) {
      setSelectedPartId(initialPartId);
    }
  }, [initialPartId, pdfParts]);

  useEffect(() => {
    if (!selectedPartId && pdfParts.length > 0) {
      setSelectedPartId(pdfParts[0].partId);
    } else if (selectedPartId && !pdfParts.some((p) => p.partId === selectedPartId) && pdfParts.length > 0) {
      setSelectedPartId(pdfParts[0].partId);
    }
  }, [pdfParts, selectedPartId]);

  const activePart = useMemo(
    () => pdfParts.find((p) => p.partId === selectedPartId) || pdfParts[0] || null,
    [pdfParts, selectedPartId]
  );

  useEffect(() => {
    setRosterFilterJoinCode('all');
  }, [selectedPartId]);

  // Per-part overview cards so teachers immediately see submitted vs owed across ALL parts
  const partSummaries = useMemo(() => {
    return pdfParts.map((part) => {
      const partRows = pdfProgressRows.filter((r) => r.partId === part.partId);
      const targetRosters = resolveTargetRosters(part, rosters);
      const rosterTotal = targetRosters.reduce((sum, r) => sum + r.studentEntries.length, 0);

      const submittedUids = new Set(
        partRows.filter((r) => r.status === 'submitted').map((r) => r.studentUid)
      );
      const draftUids = new Set(
        partRows.filter((r) => r.status === 'draft').map((r) => r.studentUid)
      );
      const totalExpected = rosterTotal > 0 ? Math.max(rosterTotal, partRows.length) : partRows.length;
      const owedCount = Math.max(0, totalExpected - submittedUids.size - draftUids.size);
      const attemptStats = computeAttemptSummaryStats(partRows);

      return {
        part,
        targetLabels: resolveTargetClassLabels(part, classes),
        submittedCount: submittedUids.size,
        draftCount: draftUids.size,
        owedCount,
        totalExpected,
        totalAttempts: attemptStats.totalAttempts,
      };
    });
  }, [pdfParts, pdfProgressRows, rosters, classes]);

  const activePartQuestionCodes = useMemo(() => {
    if (!activePart) return [];
    const fromPins = (activePart.pins || []).map((p) => p.questionCode);
    const fromExtracted = (activePart.extractedQuestions || []).map((q) => q.id);
    const fromLinked = activePart.linkedQuestionIds || [];
    return Array.from(new Set([...fromPins, ...fromExtracted, ...fromLinked])).filter(Boolean);
  }, [activePart]);

  const activeTargetRosters = useMemo(
    () => resolveTargetRosters(activePart, rosters),
    [activePart, rosters]
  );

  // Student rows for selected partId (aggregating across ALL target classes)
  const studentRows = useMemo<PartStudentRow[]>(() => {
    if (!activePart) return [];
    const partProgress = pdfProgressRows.filter((r) => r.partId === activePart.partId);
    const dueIso = activePart.dueAt || activePart.deadlineAtIso;
    const expectedTotal = Math.max(activePartQuestionCodes.length, 0);
    const map = new Map<string, PartStudentRow>();

    activeTargetRosters.forEach((roster) => {
      roster.studentEntries.forEach((entry) => {
        const key = entry.linkedUid || `code_${entry.studentCode || entry.id}`;
        if (map.has(key)) return;
        const evalRes = evaluateWorkbookConductAndAlerts({
          totalQuestions: expectedTotal,
          answeredCount: 0,
          correctCount: 0,
          status: 'not_started',
          dueAtIso: dueIso,
        });
        map.set(key, {
          key,
          studentUid: entry.linkedUid,
          studentName: entry.fullName,
          studentCode: entry.studentCode,
          classJoinCode: roster.joinCode,
          className: roster.className,
          status: 'owed',
          unansweredQuestionIds: [],
          wrongQuestionIds: [],
          conductLevel: evalRes.conductLevel,
          conductReasons: evalRes.conductReasons,
          awayCount: 0,
          workImageCount: 0,
          workImageUrls: [],
          attempts: [],
          attemptCount: 0,
        });
      });
    });

    const classNameByJoin = new Map(
      rosters.map((r) => [r.joinCode.trim().toUpperCase(), r.className])
    );

    partProgress.forEach((prog) => {
      let matchKey = prog.studentUid;
      if (!map.has(matchKey) && prog.studentCode) {
        const codeKey = `code_${prog.studentCode}`;
        if (map.has(codeKey)) matchKey = codeKey;
      }

      const prevRow = map.get(matchKey);
      const status: PartRowStatus = prog.status === 'submitted' ? 'submitted' : 'draft';
      const unansweredIds = prog.unansweredQuestionIds || [];
      const wrongIds = prog.wrongQuestionIds || [];
      const totalQ = prog.totalQuestions ?? expectedTotal;
      const evalRes = evaluateWorkbookConductAndAlerts({
        totalQuestions: totalQ,
        answeredCount: prog.answeredCount ?? Math.max(0, totalQ - unansweredIds.length),
        correctCount: prog.correctCount ?? 0,
        unansweredCount: unansweredIds.length,
        wrongCount: wrongIds.length,
        status: status === 'submitted' ? 'submitted' : 'draft',
        dueAtIso: dueIso,
        submittedAtIso: prog.submittedAtIso,
        awayCount: prog.awayCount || 0,
      });

      const normalizedAttempts = resolveNormalizedAttempts(prog);
      const attemptCount =
        normalizedAttempts.length > 0 ? normalizedAttempts.length : prog.attemptCount || 0;
      const firstAttemptAccuracyPct =
        normalizedAttempts.length > 0
          ? normalizedAttempts[0].accuracyRate
          : prog.firstAttemptAccuracyPct;
      const latestAttemptAccuracyPct =
        normalizedAttempts.length > 0
          ? normalizedAttempts[normalizedAttempts.length - 1].accuracyRate
          : prog.latestAttemptAccuracyPct;
      const joinCode = prog.classJoinCode || prevRow?.classJoinCode;
      const resolvedClassName =
        prevRow?.className || (joinCode ? classNameByJoin.get(joinCode.trim().toUpperCase()) : undefined);

      map.set(matchKey, {
        key: matchKey,
        studentUid: prog.studentUid,
        studentName: prog.studentName,
        studentCode: prog.studentCode,
        classJoinCode: joinCode,
        className: resolvedClassName,
        status,
        score: prog.score,
        possiblePoints: prog.possiblePoints,
        accuracyPct: prog.accuracyPct,
        correctCount: prog.correctCount,
        answeredCount: prog.answeredCount,
        totalQuestions: prog.totalQuestions,
        unansweredQuestionIds: unansweredIds,
        wrongQuestionIds: wrongIds,
        conductLevel: prog.conductLevel || evalRes.conductLevel,
        conductReasons:
          prog.conductReasons && prog.conductReasons.length > 0
            ? prog.conductReasons
            : evalRes.conductReasons,
        awayCount: prog.awayCount || 0,
        workImageCount: prog.workImageCount ?? (prog.workImageUrls?.length || 0),
        workImageUrls: prog.workImageUrls || [],
        textNote: prog.textNote,
        teacherScore: prog.teacherScore,
        teacherFeedback: prog.teacherFeedback,
        submittedAtIso: prog.submittedAtIso,
        attempts: normalizedAttempts,
        attemptCount,
        firstAttemptAccuracyPct,
        latestAttemptAccuracyPct,
      });
    });

    const rank: Record<PartRowStatus, number> = {
      submitted: 0,
      draft: 1,
      owed: 2,
    };

    return Array.from(map.values()).sort(
      (a, b) => rank[a.status] - rank[b.status] || a.studentName.localeCompare(b.studentName, 'vi')
    );
  }, [activePart, activePartQuestionCodes, activeTargetRosters, pdfProgressRows, rosters]);

  const classFilteredStudentRows = useMemo(() => {
    if (rosterFilterJoinCode === 'all') return studentRows;
    const upper = rosterFilterJoinCode.trim().toUpperCase();
    return studentRows.filter((r) => (r.classJoinCode || '').trim().toUpperCase() === upper);
  }, [studentRows, rosterFilterJoinCode]);

  const counts = useMemo(() => {
    let submitted = 0;
    let draft = 0;
    let owed = 0;
    let good = 0;
    let slowWeak = 0;
    let poorConduct = 0;
    let totalAttempts = 0;
    let firstSum = 0;
    let firstCnt = 0;
    let latestSum = 0;
    let latestCnt = 0;
    classFilteredStudentRows.forEach((r) => {
      if (r.status === 'submitted') submitted += 1;
      else if (r.status === 'draft') draft += 1;
      else owed += 1;
      if (r.conductLevel === 'good') good += 1;
      else if (r.conductLevel === 'slow_weak') slowWeak += 1;
      else poorConduct += 1;
      totalAttempts += r.attemptCount;
      if (typeof r.firstAttemptAccuracyPct === 'number') {
        firstSum += r.firstAttemptAccuracyPct;
        firstCnt += 1;
      }
      if (typeof r.latestAttemptAccuracyPct === 'number') {
        latestSum += r.latestAttemptAccuracyPct;
        latestCnt += 1;
      }
    });
    return {
      submitted,
      draft,
      owed,
      total: classFilteredStudentRows.length,
      good,
      slowWeak,
      poorConduct,
      totalAttempts,
      avgFirstPct: firstCnt > 0 ? Math.round((firstSum / firstCnt) * 10) / 10 : null,
      avgLatestPct: latestCnt > 0 ? Math.round((latestSum / latestCnt) * 10) / 10 : null,
    };
  }, [classFilteredStudentRows]);

  const poorConductStudents = useMemo(
    () => classFilteredStudentRows.filter((r) => r.conductLevel === 'poor_conduct'),
    [classFilteredStudentRows]
  );

  // Class-wide aggregation of blank & wrong questions to reteach in class
  const topClassGapQuestions = useMemo(() => {
    const submittedOrDraft = classFilteredStudentRows.filter((r) => r.status !== 'owed');
    if (submittedOrDraft.length === 0) return [];
    const stats = new Map<string, { code: string; blankCount: number; wrongCount: number }>();

    submittedOrDraft.forEach((row) => {
      row.unansweredQuestionIds.forEach((code) => {
        const cur = stats.get(code) || { code, blankCount: 0, wrongCount: 0 };
        cur.blankCount += 1;
        stats.set(code, cur);
      });
      row.wrongQuestionIds.forEach((code) => {
        const cur = stats.get(code) || { code, blankCount: 0, wrongCount: 0 };
        cur.wrongCount += 1;
        stats.set(code, cur);
      });
    });

    return Array.from(stats.values())
      .map((item) => ({
        ...item,
        totalStudentsAffected: item.blankCount + item.wrongCount,
        participantCount: submittedOrDraft.length,
      }))
      .sort((a, b) => b.totalStudentsAffected - a.totalStudentsAffected || b.wrongCount - a.wrongCount)
      .slice(0, 10);
  }, [classFilteredStudentRows]);

  const filteredRows = useMemo(() => {
    const q = searchStudent.trim().toLowerCase();
    return classFilteredStudentRows.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (conductFilter !== 'all' && r.conductLevel !== conductFilter) return false;
      if (!q) return true;
      return (
        r.studentName.toLowerCase().includes(q) ||
        (r.studentCode || '').toLowerCase().includes(q)
      );
    });
  }, [classFilteredStudentRows, statusFilter, conductFilter, searchStudent]);

  const handleOpenDetail = async (row: PartStudentRow) => {
    if (!activePart || !row.studentUid) {
      onNotice({
        type: 'error',
        text: 'Học sinh này chưa nộp bài qua tài khoản Google nên chưa có bản ghi chi tiết.',
      });
      return;
    }

    setDetailModal({
      row,
      part: activePart,
      loading: true,
      submission: null,
      scoreDraft: typeof row.teacherScore === 'number' ? String(row.teacherScore) : '',
      feedbackDraft: row.teacherFeedback || '',
      savingGrade: false,
    });

    try {
      const sub = await loadStudentPdfSubmission(row.studentUid, activePart.partId);
      setDetailModal((prev) =>
        prev
          ? {
              ...prev,
              loading: false,
              submission: sub,
              scoreDraft:
                typeof sub?.teacherScore === 'number'
                  ? String(sub.teacherScore)
                  : prev.scoreDraft,
              feedbackDraft: sub?.teacherFeedback || prev.feedbackDraft,
            }
          : null
      );
    } catch {
      setDetailModal((prev) => (prev ? { ...prev, loading: false } : null));
    }
  };

  const handleSaveTeacherGrade = async () => {
    if (!detailModal || !detailModal.row.studentUid) return;
    const scoreNum = detailModal.scoreDraft.trim() ? Number(detailModal.scoreDraft) : undefined;
    if (
      scoreNum !== undefined &&
      (!Number.isFinite(scoreNum) || scoreNum < 0 || scoreNum > 100)
    ) {
      onNotice({ type: 'error', text: 'Điểm giáo viên chấm phải nằm trong khoảng 0 – 100.' });
      return;
    }

    setDetailModal((prev) => (prev ? { ...prev, savingGrade: true } : null));
    try {
      await gradeStudentPdfSubmission({
        studentUid: detailModal.row.studentUid,
        partId: detailModal.part.partId,
        teacherScore: scoreNum,
        teacherFeedback: detailModal.feedbackDraft,
      });
      onNotice({
        type: 'success',
        text: `Đã lưu nhận xét & điểm cho ${detailModal.row.studentName} (${detailModal.part.title}).`,
      });
      setDetailModal(null);
    } catch (err) {
      onNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể lưu điểm phần bài này.',
      });
      setDetailModal((prev) => (prev ? { ...prev, savingGrade: false } : null));
    }
  };

  const handleExportPartCsv = () => {
    if (!activePart) return;
    const escapeCsv = (val: unknown) => {
      const str = String(val ?? '');
      if (str.includes('"') || str.includes(',') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };
    const headers = [
      'STT',
      'Ma phan (partId)',
      'Ten phan',
      'Ho va ten',
      'Ma HS',
      'Lop',
      'Trang thai',
      'So luot lam',
      'Ti le lan 1 (%)',
      'Ti le lan gan nhat (%)',
      'Diem tu dong',
      'Diem toi da',
      'Ti le dung (%)',
      'So anh bai lam',
      'Diem GV cham',
      'Nhan xet GV',
      'Thoi gian nop',
    ];
    const lines = [headers.map(escapeCsv).join(',')];
    filteredRows.forEach((r, idx) => {
      const statusText =
        r.status === 'submitted' ? 'Đã nộp' : r.status === 'draft' ? 'Bản nháp' : 'Còn nợ';
      lines.push(
        [
          idx + 1,
          activePart.partId,
          activePart.title,
          r.studentName,
          r.studentCode || '',
          r.className || r.classJoinCode || activePart.className || '',
          statusText,
          r.attemptCount,
          r.firstAttemptAccuracyPct !== undefined ? `${r.firstAttemptAccuracyPct}%` : '',
          r.latestAttemptAccuracyPct !== undefined ? `${r.latestAttemptAccuracyPct}%` : '',
          r.score ?? '',
          r.possiblePoints ?? '',
          r.accuracyPct !== undefined ? `${r.accuracyPct}%` : '',
          r.workImageCount,
          r.teacherScore ?? '',
          r.teacherFeedback || '',
          r.submittedAtIso ? new Date(r.submittedAtIso).toLocaleString('vi-VN') : '',
        ]
          .map(escapeCsv)
          .join(',')
      );
    });
    const blob = new Blob(['\uFEFF' + lines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bao_cao_pdf_phan_${activePart.partId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (pdfParts.length === 0) {
    return (
      <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center space-y-2.5">
        <Layers className="w-9 h-9 text-indigo-400 mx-auto" />
        <div className="text-base font-bold text-slate-800">
          Chưa có Phần PDF độc lập nào để theo dõi
        </div>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          Hãy tạo ít nhất 1 Phần PDF trong mục &ldquo;Tải PDF từng phần&rdquo; ở tab Giao bài &amp; Tạo Link để theo dõi học sinh đã nộp và còn nợ theo từng phần.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Cross-part Overview Grid grouped by partId */}
      <div className="rounded-2xl bg-white border border-slate-200/90 p-5 space-y-3 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.14)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-[#1E1B4B] flex items-center gap-2">
            <Layers className="w-4 h-4 text-indigo-700" />
            <span>Tổng quan tiến độ theo từng Phần PDF ({pdfParts.length} phần)</span>
          </h3>
          <span className="text-xs text-slate-500">
            Bấm vào 1 phần để xem chi tiết học sinh đã nộp / còn nợ
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {partSummaries.map(({ part, targetLabels, submittedCount, draftCount, owedCount, totalAttempts }) => {
            const isSelected = activePart?.partId === part.partId;
            return (
              <button
                key={part.partId}
                type="button"
                onClick={() => setSelectedPartId(part.partId)}
                className={`text-left rounded-xl border p-3.5 space-y-2 transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-indigo-50/70 border-indigo-500 ring-1 ring-indigo-500'
                    : 'bg-slate-50/60 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-extrabold text-[#1E1B4B] truncate">
                      {part.title}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      Lớp {part.grade} · {part.chapter} · {part.totalPages} tr.
                      {targetLabels.length > 0 ? ` · ${targetLabels.join(', ')}` : ''}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-extrabold shrink-0 ${
                      part.mode === 'assessment'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-blue-100 text-blue-800'
                    }`}
                  >
                    {part.mode === 'assessment' ? 'Kiểm tra' : 'Luyện tập'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold tabular-nums">
                  <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                    Đã nộp: {submittedCount}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                    Nháp: {draftCount}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-800 border border-rose-200">
                    Còn nợ: {owedCount}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200">
                    {totalAttempts} lượt
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {activePart && (
        <>
          {/* Selected partId controls + metrics */}
          <div className="rounded-2xl bg-white border border-slate-200/90 p-5 space-y-4 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.14)]">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
              <div className="min-w-0 space-y-0.5">
                <div className="text-xs font-bold uppercase tracking-wide text-indigo-700">
                  Đang theo dõi phần · {activePart.partId}
                </div>
                <div className="text-base sm:text-lg font-extrabold text-[#1E1B4B]">
                  {activePart.title}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportPartCsv}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-bold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Xuất CSV phần này</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onCopyLink(
                      buildWorkbookPdfPartDeepLink({
                        partId: activePart.partId,
                        assignId: activePart.assignId,
                      }),
                      `track_pdf_${activePart.partId}`
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-800 text-xs font-bold cursor-pointer"
                >
                  {copiedLinkId === `track_pdf_${activePart.partId}` ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {copiedLinkId === `track_pdf_${activePart.partId}`
                      ? 'Đã chép link'
                      : 'Sao chép Link Phần'}
                  </span>
                </button>
              </div>
            </div>

            {activeTargetRosters.length > 1 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
                <span className="text-[11px] font-bold text-slate-500 mr-1">Lọc theo lớp:</span>
                <button
                  type="button"
                  onClick={() => setRosterFilterJoinCode('all')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                    rosterFilterJoinCode === 'all'
                      ? 'bg-[#2563EB] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Tất cả ({studentRows.length})
                </button>
                {activeTargetRosters.map((r) => (
                  <button
                    key={`rf-${r.joinCode}`}
                    type="button"
                    onClick={() => setRosterFilterJoinCode(r.joinCode)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                      rosterFilterJoinCode === r.joinCode
                        ? 'bg-[#2563EB] text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {r.className} ({r.studentEntries.length})
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 pt-2 border-t border-slate-100 tabular-nums">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                <div className="text-xs font-semibold text-slate-500">Tổng HS</div>
                <div className="text-xl font-extrabold text-slate-900 mt-0.5">{counts.total}</div>
              </div>
              <div className="rounded-xl bg-blue-50/70 border border-blue-200 p-3">
                <div className="text-xs font-semibold text-blue-800">Tổng lượt</div>
                <div className="text-xl font-extrabold text-blue-900 mt-0.5">{counts.totalAttempts}</div>
              </div>
              <div className="rounded-xl bg-indigo-50/60 border border-indigo-200 p-3">
                <div className="text-xs font-semibold text-indigo-800">TB Lần 1 → Cuối</div>
                <div className="text-sm font-extrabold text-indigo-950 mt-1.5">
                  {counts.avgFirstPct !== null ? `${counts.avgFirstPct}%` : '—'} →{' '}
                  {counts.avgLatestPct !== null ? `${counts.avgLatestPct}%` : '—'}
                </div>
              </div>
              <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3">
                <div className="text-xs font-semibold text-emerald-800">Đã nộp</div>
                <div className="text-xl font-extrabold text-emerald-900 mt-0.5">
                  {counts.submitted}
                </div>
              </div>
              <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-3">
                <div className="text-xs font-semibold text-amber-800">Đang làm</div>
                <div className="text-xl font-extrabold text-amber-900 mt-0.5">{counts.draft}</div>
              </div>
              <div className="rounded-xl bg-rose-50/70 border border-rose-200 p-3">
                <div className="text-xs font-semibold text-rose-800">Chưa nộp</div>
                <div className="text-xl font-extrabold text-rose-900 mt-0.5">{counts.owed}</div>
              </div>
              <div className="rounded-xl bg-amber-50/60 border border-amber-200 p-3">
                <div className="text-xs font-semibold text-amber-800">Chậm / Yếu</div>
                <div className="text-xl font-extrabold text-amber-900 mt-0.5">{counts.slowWeak}</div>
              </div>
              <div className="rounded-xl bg-red-50 border border-red-300 p-3">
                <div className="text-xs font-semibold text-red-800">Ý thức kém</div>
                <div className="text-xl font-extrabold text-red-900 mt-0.5">{counts.poorConduct}</div>
              </div>
            </div>

            {poorConductStudents.length > 0 && (
              <div className="rounded-xl border-2 border-red-300 bg-red-50 p-3.5 space-y-2">
                <div className="flex items-center gap-2 text-xs font-extrabold text-red-900 uppercase tracking-wide">
                  <ShieldAlert className="w-4 h-4 text-red-700 shrink-0" />
                  <span>
                    Cảnh báo ý thức kém ({poorConductStudents.length} HS cần nhắc nhở trực tiếp)
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {poorConductStudents.map((st) => (
                    <div
                      key={`poor-${st.key}`}
                      className="rounded-lg bg-white border border-red-200 px-2.5 py-1.5 text-xs text-red-950"
                    >
                      <strong>{st.studentName}</strong>
                      {st.conductReasons[0] ? (
                        <span className="text-red-700"> · {st.conductReasons[0]}</span>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,0.75fr)] gap-5 items-start">
            {/* Student List for activePart */}
            <div className="rounded-2xl bg-white border border-slate-200/90 p-5 space-y-4 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.14)]">
              <div className="space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'all', label: `Tất cả (${counts.total})` },
                        { id: 'submitted', label: `Đã nộp (${counts.submitted})` },
                        { id: 'draft', label: `Bản nháp (${counts.draft})` },
                        { id: 'owed', label: `Chưa nộp (${counts.owed})` },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setStatusFilter(tab.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                          statusFilter === tab.id
                            ? 'bg-[#1E1B4B] text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchStudent}
                      onChange={(e) => setSearchStudent(e.target.value)}
                      placeholder="Tìm tên hoặc mã HS..."
                      className="pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs sm:text-sm w-full sm:w-52"
                    />
                  </div>
                </div>

                {/* Conduct Filter */}
                <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
                  <span className="text-[11px] font-bold text-slate-500 mr-1">
                    Phân loại ý thức &amp; tiến độ:
                  </span>
                  {(
                    [
                      { id: 'all', label: 'Tất cả' },
                      { id: 'good', label: `Tốt (${counts.good})` },
                      { id: 'slow_weak', label: `Chậm / Yếu (${counts.slowWeak})` },
                      { id: 'poor_conduct', label: `Ý thức kém (${counts.poorConduct})` },
                    ] as const
                  ).map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setConductFilter(c.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                        conductFilter === c.id
                          ? 'bg-[#19325A] text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-bold text-slate-500">
                      <th className="py-2.5 pr-3">Học sinh</th>
                      <th className="py-2.5 px-2.5">Trạng thái &amp; Ý thức</th>
                      <th className="py-2.5 px-2.5 whitespace-nowrap">Đúng / Sai</th>
                      <th className="py-2.5 px-2.5">Câu bỏ trống &amp; Câu sai</th>
                      <th className="py-2.5 px-2.5 whitespace-nowrap">Ảnh bài làm</th>
                      <th className="py-2.5 pl-2.5 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredRows.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-xs text-slate-500">
                          Chưa có học sinh nào phù hợp bộ lọc.
                        </td>
                      </tr>
                    ) : (
                      filteredRows.map((row) => (
                        <tr key={row.key} className="hover:bg-slate-50/80 align-top">
                          <td className="py-3 pr-3">
                            <div className="font-bold text-slate-900">{row.studentName}</div>
                            <div className="text-xs text-slate-500 tabular-nums">
                              {row.studentCode || 'Google HS'}
                              {row.classJoinCode ? ` · ${row.classJoinCode}` : ''}
                            </div>
                          </td>
                          <td className="py-3 px-2.5 whitespace-nowrap space-y-1">
                            <div>
                              {row.status === 'submitted' ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">
                                  <CheckCircle2 className="w-3 h-3" />
                                  Đã nộp
                                </span>
                              ) : row.status === 'draft' ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold">
                                  <Clock className="w-3 h-3" />
                                  Đang làm
                                </span>
                              ) : (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold">
                                  Chưa nộp
                                </span>
                              )}
                            </div>
                            <div>
                              {row.conductLevel === 'good' ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 text-[10px] font-extrabold">
                                  <Award className="w-3 h-3" /> Tốt
                                </span>
                              ) : row.conductLevel === 'slow_weak' ? (
                                <span
                                  title={row.conductReasons.join(' ')}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 text-amber-950 text-[10px] font-extrabold"
                                >
                                  <AlertTriangle className="w-3 h-3" /> Chậm · Yếu
                                </span>
                              ) : (
                                <span
                                  title={row.conductReasons.join(' ')}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-600 text-white text-[10px] font-extrabold"
                                >
                                  <ShieldAlert className="w-3 h-3" /> Ý thức kém
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-2.5 tabular-nums whitespace-nowrap">
                            {typeof row.accuracyPct === 'number' || typeof row.correctCount === 'number' ? (
                              <div className="space-y-0.5">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-sm font-extrabold text-[#1E1B4B]">
                                    {typeof row.accuracyPct === 'number' ? `${row.accuracyPct}%` : '—'}
                                  </span>
                                  {row.attemptCount > 0 && (
                                    <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200 text-[10px] font-extrabold">
                                      {row.attemptCount} lượt
                                    </span>
                                  )}
                                </div>
                                {typeof row.correctCount === 'number' &&
                                  typeof row.totalQuestions === 'number' && (
                                    <div className="text-[11px] text-slate-600 font-semibold">
                                      Đúng {row.correctCount}/{row.totalQuestions} câu
                                    </div>
                                  )}
                                {row.attemptCount > 1 &&
                                  typeof row.firstAttemptAccuracyPct === 'number' &&
                                  typeof row.latestAttemptAccuracyPct === 'number' && (
                                    <div className="text-[10px] font-bold text-emerald-700">
                                      L1: {row.firstAttemptAccuracyPct}% → L{row.attemptCount}: {row.latestAttemptAccuracyPct}%
                                    </div>
                                  )}
                              </div>
                            ) : (
                              <span className="text-xs text-slate-400">—</span>
                            )}
                          </td>
                          <td className="py-3 px-2.5 min-w-[210px] space-y-1.5">
                            {row.status === 'owed' ? (
                              <span className="text-[11px] text-rose-700 font-semibold">
                                Chưa mở/nộp bài này
                              </span>
                            ) : (
                              <>
                                <div className="text-[11px]">
                                  <span className="font-bold text-slate-600">Ko làm: </span>
                                  {row.unansweredQuestionIds.length === 0 ? (
                                    <span className="text-emerald-700 font-bold">Đủ hết</span>
                                  ) : (
                                    <span className="text-amber-900 font-bold">
                                      {row.unansweredQuestionIds.slice(0, 6).join(', ')}
                                      {row.unansweredQuestionIds.length > 6
                                        ? ` (+${row.unansweredQuestionIds.length - 6})`
                                        : ''}
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px]">
                                  <span className="font-bold text-slate-600">Làm sai: </span>
                                  {row.wrongQuestionIds.length === 0 ? (
                                    <span className="text-emerald-700 font-bold">0 câu</span>
                                  ) : (
                                    <span className="text-rose-700 font-bold">
                                      {row.wrongQuestionIds.slice(0, 6).join(', ')}
                                      {row.wrongQuestionIds.length > 6
                                        ? ` (+${row.wrongQuestionIds.length - 6})`
                                        : ''}
                                    </span>
                                  )}
                                </div>
                                {row.awayCount > 0 && (
                                  <div className="text-[10px] text-red-700 font-bold">
                                    Thoát màn hình: {row.awayCount} lần
                                  </div>
                                )}
                              </>
                            )}
                          </td>
                          <td className="py-3 px-2.5 max-w-[160px]">
                            <div className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                              <ImageIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span>{row.workImageCount} ảnh</span>
                            </div>
                            {row.textNote && (
                              <div className="text-[11px] text-slate-500 truncate mt-0.5">
                                {row.textNote}
                              </div>
                            )}
                          </td>
                          <td className="py-3 pl-2.5 text-right whitespace-nowrap">
                            <button
                              type="button"
                              disabled={!row.studentUid || row.status === 'owed'}
                              onClick={() => void handleOpenDetail(row)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 disabled:opacity-40 text-indigo-800 text-xs font-bold cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Xem &amp; Chữa</span>
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Class-Wide Reteach Summary: Top Blank & Wrong Questions */}
            <div className="rounded-2xl bg-white border border-slate-200/90 p-5 space-y-4 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.14)]">
              <div className="space-y-0.5 pb-2 border-b border-slate-100">
                <h3 className="text-sm font-extrabold text-[#1E1B4B] flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600" />
                  <span>Top câu bỏ trống &amp; làm sai để sửa trên lớp</span>
                </h3>
                <p className="text-xs text-slate-500">
                  Thống kê tổng hợp trên bài đã nộp / đang làm của phần này.
                </p>
              </div>

              {topClassGapQuestions.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-500">
                  Chưa ghi nhận câu bỏ trống hay làm sai nào.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {topClassGapQuestions.map((item, idx) => {
                    const pct = Math.min(
                      100,
                      Math.round((item.totalStudentsAffected / Math.max(1, item.participantCount)) * 100)
                    );
                    return (
                      <div
                        key={item.code}
                        className="rounded-xl border border-slate-200 p-3 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-[#1E1B4B]">
                            #{idx + 1} · {item.code}
                          </span>
                          <span className="text-[11px] font-bold text-rose-700 tabular-nums">
                            {item.wrongCount} sai · {item.blankCount} bỏ trống
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full bg-rose-500 rounded-full"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* Detail & Grading Modal */}
      {detailModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/55 flex items-center justify-center p-4">
          <div className="bg-[#FFFDF9] rounded-2xl border border-[#E6DFD1] max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#ECE4D5]">
              <div>
                <div className="text-xs font-bold uppercase tracking-wide text-indigo-700 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5" />
                  <span>{detailModal.part.title}</span>
                </div>
                <h3 className="text-lg font-extrabold text-[#1E1B4B] flex items-center gap-2 mt-0.5">
                  <Users className="w-5 h-5 text-indigo-700" />
                  <span>{detailModal.row.studentName}</span>
                  {detailModal.row.studentCode && (
                    <span className="text-sm font-semibold text-slate-500 tabular-nums">
                      ({detailModal.row.studentCode})
                    </span>
                  )}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDetailModal(null)}
                className="p-1.5 rounded-lg hover:bg-slate-200/60 text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {detailModal.loading ? (
              <div className="py-10 flex items-center justify-center gap-2 text-sm font-semibold text-slate-600">
                <Loader2 className="w-5 h-5 animate-spin text-indigo-700" />
                <span>Đang tải bài nộp của phần này...</span>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 tabular-nums">
                  <span>
                    Trạng thái:{' '}
                    <strong className="text-emerald-700">
                      {detailModal.row.status === 'submitted' ? 'Đã nộp' : 'Bản nháp'}
                    </strong>
                  </span>
                  {typeof detailModal.row.accuracyPct === 'number' && (
                    <>
                      <span>·</span>
                      <span>
                        Tỉ lệ đúng: <strong className="text-indigo-800">{detailModal.row.accuracyPct}%</strong>
                      </span>
                    </>
                  )}
                  {typeof detailModal.row.score === 'number' && (
                    <>
                      <span>·</span>
                      <span>
                        Điểm tự động: <strong>{detailModal.row.score}/{detailModal.row.possiblePoints ?? 10}</strong>
                      </span>
                    </>
                  )}
                </div>

                {/* Per-attempt history list (Lần 1, Lần 2, ...) */}
                {(() => {
                  const history = detailModal.submission
                    ? resolveNormalizedAttempts(detailModal.submission)
                    : detailModal.row.attempts;
                  if (history.length === 0) return null;
                  return (
                    <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-xs font-extrabold uppercase tracking-wide text-blue-950">
                          Lịch sử các lần làm ({history.length} lượt)
                        </div>
                        {history.length > 1 && (
                          <div className="text-[11px] font-bold text-emerald-800 tabular-nums">
                            Tiến bộ: {history[0].accuracyRate}% → {history[history.length - 1].accuracyRate}%
                          </div>
                        )}
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs tabular-nums">
                          <thead>
                            <tr className="border-b border-blue-200/80 text-[11px] font-bold text-blue-900/75">
                              <th className="py-1.5 pr-2">Lần làm</th>
                              <th className="py-1.5 px-2">Đúng / Tổng</th>
                              <th className="py-1.5 px-2">Tỉ lệ đúng</th>
                              <th className="py-1.5 px-2">Thời gian nộp</th>
                              <th className="py-1.5 pl-2 text-right">Thoát MH</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-blue-100">
                            {history.map((att) => (
                              <tr key={`att-${att.attemptNumber}`} className="text-slate-800">
                                <td className="py-1.5 pr-2 font-extrabold text-[#1E1B4B]">
                                  Lần {att.attemptNumber}
                                </td>
                                <td className="py-1.5 px-2 font-semibold">
                                  {att.correctCount}/{att.totalQuestions} câu
                                </td>
                                <td className="py-1.5 px-2">
                                  <span
                                    className={`inline-flex px-2 py-0.5 rounded font-extrabold text-[11px] ${
                                      att.accuracyRate >= 80
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : att.accuracyRate >= 50
                                          ? 'bg-amber-100 text-amber-900'
                                          : 'bg-rose-100 text-rose-800'
                                    }`}
                                  >
                                    {att.accuracyRate}%
                                  </span>
                                </td>
                                <td className="py-1.5 px-2 text-slate-600">
                                  {att.submittedAtIso
                                    ? new Date(att.submittedAtIso).toLocaleString('vi-VN')
                                    : '—'}
                                </td>
                                <td className="py-1.5 pl-2 text-right font-bold">
                                  {typeof att.awayCount === 'number' && att.awayCount > 0 ? (
                                    <span className="text-red-700">{att.awayCount} lần</span>
                                  ) : (
                                    <span className="text-slate-400">0</span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  );
                })()}

                {(detailModal.submission?.textNote || detailModal.row.textNote) && (
                  <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-1">
                    <div className="text-xs font-bold text-slate-600">Ghi chú / Đáp án học sinh gửi:</div>
                    <div className="text-sm text-slate-900 whitespace-pre-wrap">
                      {detailModal.submission?.textNote || detailModal.row.textNote}
                    </div>
                  </div>
                )}

                {(() => {
                  const urls =
                    detailModal.submission?.workImageUrls || detailModal.row.workImageUrls || [];
                  if (urls.length === 0) return null;
                  return (
                    <div className="space-y-2">
                      <div className="text-xs font-bold text-slate-700">
                        Ảnh bài làm / Đáp án đã tải lên ({urls.length}):
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {urls.map((url, idx) =>
                          isRemoteHttpUrl(url) ? (
                            <a
                              key={idx}
                              href={url}
                              target="_blank"
                              rel="noreferrer"
                              className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-bold"
                            >
                              <span className="inline-flex items-center gap-1.5 truncate">
                                <ImageIcon className="w-4 h-4 shrink-0" />
                                <span>Ảnh bài làm #{idx + 1}</span>
                              </span>
                              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                            </a>
                          ) : null
                        )}
                      </div>
                    </div>
                  );
                })()}

                {/* Teacher grading controls */}
                <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 space-y-3">
                  <div className="text-xs font-extrabold uppercase tracking-wide text-indigo-900">
                    Chấm điểm &amp; Nhận xét riêng phần này
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-[140px_1fr] gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Điểm GV (0–100)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step="0.25"
                        value={detailModal.scoreDraft}
                        onChange={(e) =>
                          setDetailModal((prev) =>
                            prev ? { ...prev, scoreDraft: e.target.value } : null
                          )
                        }
                        placeholder="VD: 8.5"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm font-bold tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Nhận xét gửi học sinh
                      </label>
                      <input
                        type="text"
                        value={detailModal.feedbackDraft}
                        onChange={(e) =>
                          setDetailModal((prev) =>
                            prev ? { ...prev, feedbackDraft: e.target.value } : null
                          )
                        }
                        placeholder="VD: Trình bày rõ ràng, chú ý đổi đơn vị T và cm..."
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setDetailModal(null)}
                      className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 cursor-pointer"
                    >
                      Đóng
                    </button>
                    <button
                      type="button"
                      disabled={detailModal.savingGrade}
                      onClick={() => void handleSaveTeacherGrade()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-800 disabled:opacity-55 text-white text-xs font-bold cursor-pointer"
                    >
                      {detailModal.savingGrade ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Save className="w-3.5 h-3.5" />
                      )}
                      <span>Lưu điểm &amp; Nhận xét</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
