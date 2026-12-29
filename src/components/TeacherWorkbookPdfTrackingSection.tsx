import {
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
  WorkbookPdfPart,
  WorkbookPdfProgressSummary,
  WorkbookPdfSubmission,
} from '../types';
import { buildWorkbookPdfPartDeepLink } from '../utils/workbookParser';

interface TeacherWorkbookPdfTrackingSectionProps {
  pdfParts: WorkbookPdfPart[];
  pdfProgressRows: WorkbookPdfProgressSummary[];
  rosters: ClassRoster[];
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
  status: PartRowStatus;
  score?: number;
  possiblePoints?: number;
  accuracyPct?: number;
  correctCount?: number;
  answeredCount?: number;
  totalQuestions?: number;
  workImageCount: number;
  workImageUrls: string[];
  textNote?: string;
  teacherScore?: number;
  teacherFeedback?: string;
  submittedAtIso?: string;
}

export function TeacherWorkbookPdfTrackingSection({
  pdfParts,
  pdfProgressRows,
  rosters,
  initialPartId,
  copiedLinkId,
  onCopyLink,
  onNotice,
}: TeacherWorkbookPdfTrackingSectionProps) {
  const [selectedPartId, setSelectedPartId] = useState<string>(
    initialPartId || pdfParts[0]?.partId || ''
  );
  const [statusFilter, setStatusFilter] = useState<'all' | PartRowStatus>('all');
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

  // Per-part overview cards so teachers immediately see submitted vs owed across ALL parts
  const partSummaries = useMemo(() => {
    return pdfParts.map((part) => {
      const partRows = pdfProgressRows.filter((r) => r.partId === part.partId);
      const roster = part.classJoinCode
        ? rosters.find(
            (r) =>
              r.joinCode.trim().toUpperCase() === part.classJoinCode!.trim().toUpperCase()
          )
        : part.classId
          ? rosters.find((r) => r.classId === part.classId)
          : undefined;

      const submittedUids = new Set(
        partRows.filter((r) => r.status === 'submitted').map((r) => r.studentUid)
      );
      const draftUids = new Set(
        partRows.filter((r) => r.status === 'draft').map((r) => r.studentUid)
      );
      const totalExpected = roster
        ? Math.max(roster.studentEntries.length, partRows.length)
        : partRows.length;
      const owedCount = Math.max(0, totalExpected - submittedUids.size - draftUids.size);

      return {
        part,
        submittedCount: submittedUids.size,
        draftCount: draftUids.size,
        owedCount,
        totalExpected,
      };
    });
  }, [pdfParts, pdfProgressRows, rosters]);

  // Student rows for selected partId
  const studentRows = useMemo<PartStudentRow[]>(() => {
    if (!activePart) return [];
    const partProgress = pdfProgressRows.filter((r) => r.partId === activePart.partId);
    const roster = activePart.classJoinCode
      ? rosters.find(
          (r) =>
            r.joinCode.trim().toUpperCase() === activePart.classJoinCode!.trim().toUpperCase()
        )
      : activePart.classId
        ? rosters.find((r) => r.classId === activePart.classId)
        : undefined;

    const map = new Map<string, PartStudentRow>();

    if (roster) {
      roster.studentEntries.forEach((entry) => {
        const key = entry.linkedUid || `code_${entry.studentCode || entry.id}`;
        map.set(key, {
          key,
          studentUid: entry.linkedUid,
          studentName: entry.fullName,
          studentCode: entry.studentCode,
          classJoinCode: roster.joinCode,
          status: 'owed',
          workImageCount: 0,
          workImageUrls: [],
        });
      });
    }

    partProgress.forEach((prog) => {
      let matchKey = prog.studentUid;
      if (!map.has(matchKey) && prog.studentCode) {
        const codeKey = `code_${prog.studentCode}`;
        if (map.has(codeKey)) matchKey = codeKey;
      }

      const status: PartRowStatus = prog.status === 'submitted' ? 'submitted' : 'draft';
      map.set(matchKey, {
        key: matchKey,
        studentUid: prog.studentUid,
        studentName: prog.studentName,
        studentCode: prog.studentCode,
        classJoinCode: prog.classJoinCode,
        status,
        score: prog.score,
        possiblePoints: prog.possiblePoints,
        accuracyPct: prog.accuracyPct,
        correctCount: prog.correctCount,
        answeredCount: prog.answeredCount,
        totalQuestions: prog.totalQuestions,
        workImageCount: prog.workImageCount ?? (prog.workImageUrls?.length || 0),
        workImageUrls: prog.workImageUrls || [],
        textNote: prog.textNote,
        teacherScore: prog.teacherScore,
        teacherFeedback: prog.teacherFeedback,
        submittedAtIso: prog.submittedAtIso,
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
  }, [activePart, pdfProgressRows, rosters]);

  const counts = useMemo(() => {
    let submitted = 0;
    let draft = 0;
    let owed = 0;
    studentRows.forEach((r) => {
      if (r.status === 'submitted') submitted += 1;
      else if (r.status === 'draft') draft += 1;
      else owed += 1;
    });
    return { submitted, draft, owed, total: studentRows.length };
  }, [studentRows]);

  const filteredRows = useMemo(() => {
    const q = searchStudent.trim().toLowerCase();
    return studentRows.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.studentName.toLowerCase().includes(q) ||
        (r.studentCode || '').toLowerCase().includes(q)
      );
    });
  }, [studentRows, statusFilter, searchStudent]);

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
          r.classJoinCode || activePart.className || '',
          statusText,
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
          {partSummaries.map(({ part, submittedCount, draftCount, owedCount }) => {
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
                      {part.className ? ` · ${part.className}` : ''}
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

                <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold tabular-nums">
                  <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                    Đã nộp: {submittedCount}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                    Bản nháp: {draftCount}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-800 border border-rose-200">
                    Còn nợ: {owedCount}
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

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100 tabular-nums">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                <div className="text-xs font-semibold text-slate-500">Tổng theo dõi</div>
                <div className="text-xl font-extrabold text-slate-900 mt-0.5">{counts.total}</div>
              </div>
              <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3">
                <div className="text-xs font-semibold text-emerald-800">Đã nộp phần này</div>
                <div className="text-xl font-extrabold text-emerald-900 mt-0.5">
                  {counts.submitted}
                </div>
              </div>
              <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-3">
                <div className="text-xs font-semibold text-amber-800">Đang làm nháp</div>
                <div className="text-xl font-extrabold text-amber-900 mt-0.5">{counts.draft}</div>
              </div>
              <div className="rounded-xl bg-rose-50/70 border border-rose-200 p-3">
                <div className="text-xs font-semibold text-rose-800">Còn nợ phần này</div>
                <div className="text-xl font-extrabold text-rose-900 mt-0.5">{counts.owed}</div>
              </div>
            </div>
          </div>

          {/* Student List for activePart */}
          <div className="rounded-2xl bg-white border border-slate-200/90 p-5 space-y-4 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.14)]">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: `Tất cả (${counts.total})` },
                    { id: 'submitted', label: `Đã nộp (${counts.submitted})` },
                    { id: 'draft', label: `Bản nháp (${counts.draft})` },
                    { id: 'owed', label: `Còn nợ (${counts.owed})` },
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

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-bold text-slate-500">
                    <th className="py-2.5 pr-3">Học sinh</th>
                    <th className="py-2.5 px-2.5">Trạng thái phần</th>
                    <th className="py-2.5 px-2.5 whitespace-nowrap">Điểm / Tỉ lệ đúng</th>
                    <th className="py-2.5 px-2.5 whitespace-nowrap">Ảnh bài làm &amp; Ghi chú</th>
                    <th className="py-2.5 px-2.5 whitespace-nowrap">GV chấm</th>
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
                        <td className="py-3 px-2.5 whitespace-nowrap">
                          {row.status === 'submitted' ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">
                              <CheckCircle2 className="w-3 h-3" />
                              Đã nộp
                            </span>
                          ) : row.status === 'draft' ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold">
                              <Clock className="w-3 h-3" />
                              Bản nháp
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold">
                              Còn nợ
                            </span>
                          )}
                          {row.submittedAtIso && (
                            <div className="text-[10px] text-slate-400 mt-1 tabular-nums">
                              {new Date(row.submittedAtIso).toLocaleString('vi-VN')}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-2.5 tabular-nums whitespace-nowrap">
                          {typeof row.accuracyPct === 'number' || typeof row.score === 'number' ? (
                            <div>
                              <div className="text-sm font-extrabold text-[#1E1B4B]">
                                {typeof row.accuracyPct === 'number' ? `${row.accuracyPct}%` : '—'}
                              </div>
                              {typeof row.score === 'number' && (
                                <div className="text-[11px] text-slate-500">
                                  {row.score}/{row.possiblePoints ?? 10} đ
                                  {typeof row.correctCount === 'number' &&
                                  typeof row.totalQuestions === 'number'
                                    ? ` (${row.correctCount}/${row.totalQuestions})`
                                    : ''}
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-3 px-2.5 max-w-[220px]">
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
                        <td className="py-3 px-2.5 tabular-nums whitespace-nowrap">
                          {typeof row.teacherScore === 'number' ? (
                            <span className="inline-flex px-2 py-0.5 rounded bg-indigo-50 border border-indigo-200 text-indigo-900 text-xs font-extrabold">
                              {row.teacherScore} đ
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400">Chưa chấm</span>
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
                            <span>Xem &amp; Chấm</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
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
