import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  Flame,
  GraduationCap,
  Layers,
  Loader2,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Trash2,
  TrendingUp,
  Trophy,
  Upload,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  deleteSubmission,
  extractFriendlyFirestoreError,
  fetchStudentUserProfileForTeacher,
  teacherRecalculateClassRosterXp,
} from '../services/firestoreService';
import type { ClassRoster, Classroom, Exam, Submission, UserProfile } from '../types';
import { buildCanonicalClassReportRows, resolveClassForSubmission } from '../utils/classStats';
import { summarizeCohortEffort } from '../utils/effortAnalysis';
import { formatDurationMMSS, formatScore } from '../utils/formatters';
import { findMatchingEntryInRoster } from '../utils/googleStudentMatch';
import { inferClassGrade } from '../utils/examAssignment';
import { getRankForXp, recalculateStudentTrueXp } from '../utils/studentGamification';
import {
  computeTeacherRecognitionSummary,
  formatZaloPraiseMessage,
  getCurrentWeekWindow,
  submissionToLiteEntry,
} from '../utils/weeklyKpi';
import { ClassStatsSection } from './ClassStatsSection';

interface XpRecalcPreviewRow {
  studentId: string;
  entryId: string;
  fullName: string;
  studentCode: string;
  oldTotalXp: number;
  oldWeeklyXp: number;
  newTotalXp: number;
  newWeeklyXp: number;
  virtualXpDeducted: number;
  xpDelta: number;
  xpLamBai: number;
  xpLiThuyet: number;
  xpThucHanh: number;
  oldLevel: number;
  newLevel: number;
  newRankTitle: string;
  oldStreak: number;
  newStreak: number;
  activeDates: string[];
  cleanTheoryIds: string[];
  cleanChapterIds: string[];
  cleanLabIds: string[];
  cleanSolvedLabIds: string[];
  weeklyBonusXp: number;
  totalBonusXp: number;
  changed: boolean;
}

interface OverviewViewProps {
  teacherId: string;
  classes: Classroom[];
  rosters?: ClassRoster[];
  exams: Exam[];
  submissions: Submission[];
  onOpenExam: (examId: string) => void;
  onOpenSubmission: (submissionId: string) => void;
  onQuickCreateClass: () => void;
  onQuickCreateExam: () => void;
  onOpenStudentMode: () => void;
  onOpenTheoryReview?: () => void;
  exportingBackup?: boolean;
  onExportBackup?: () => void;
  onImportBackup?: () => void;
}

export function OverviewView({
  teacherId,
  classes,
  rosters = [],
  exams,
  submissions,
  onOpenExam,
  onOpenSubmission,
  onQuickCreateClass,
  onQuickCreateExam,
  onOpenStudentMode,
  onOpenTheoryReview,
  exportingBackup = false,
  onExportBackup,
  onImportBackup,
}: OverviewViewProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [statsExamId, setStatsExamId] = useState<string>('all');
  const [statsClassFilter, setStatsClassFilter] = useState<string>('all');
  const [recognitionClassId, setRecognitionClassId] = useState<string>('all');
  const [copiedPraise, setCopiedPraise] = useState(false);

  // Teacher tool: Recalculate whole class true XP (remove virtual XP) from Overview
  const [xpRecalcModalOpen, setXpRecalcModalOpen] = useState(false);
  const [selectedRecalcClassId, setSelectedRecalcClassId] = useState<string>(classes[0]?.id || '');
  const [computingXpRecalc, setComputingXpRecalc] = useState(false);
  const [applyingXpRecalc, setApplyingXpRecalc] = useState(false);
  const [xpRecalcPreviewRows, setXpRecalcPreviewRows] = useState<XpRecalcPreviewRow[] | null>(null);
  const [xpRecalcOnlyChanged, setXpRecalcOnlyChanged] = useState(false);
  const [recalcNotice, setRecalcNotice] = useState<string | null>(null);
  const [recalcError, setRecalcError] = useState<string | null>(null);

  const activeRecalcClass = classes.find((c) => c.id === selectedRecalcClassId) || classes[0] || null;
  const activeRecalcRoster = useMemo(() => {
    if (!activeRecalcClass) return null;
    return rosters.find(
      (r) =>
        r.classId === activeRecalcClass.id ||
        r.joinCode.trim().toUpperCase() === activeRecalcClass.joinCode.trim().toUpperCase()
    ) || null;
  }, [activeRecalcClass, rosters]);

  const handleComputeXpRecalc = async (classIdParam?: string) => {
    const targetClassId = classIdParam || selectedRecalcClassId || classes[0]?.id;
    const targetClass = classes.find((c) => c.id === targetClassId) || classes[0];
    if (!targetClass) return;

    setSelectedRecalcClassId(targetClass.id);
    const targetRoster = rosters.find(
      (r) =>
        r.classId === targetClass.id ||
        r.joinCode.trim().toUpperCase() === targetClass.joinCode.trim().toUpperCase()
    ) || null;

    if (!targetRoster) {
      setXpRecalcPreviewRows([]);
      setRecalcError('Lớp này chưa có dữ liệu sổ lớp (ClassRoster).');
      return;
    }

    setComputingXpRecalc(true);
    setRecalcError(null);
    setRecalcNotice(null);
    try {
      const curWeek = getCurrentWeekWindow();
      const classGrade = inferClassGrade(targetClass);
      const examsById = new Map(exams.map((e) => [e.id, e]));
      const subsById = new Map(submissions.map((s) => [s.id, s]));
      const reportRows = buildCanonicalClassReportRows(
        targetClass,
        targetRoster,
        [],
        submissions
      );

      const linkedUids = Array.from(
        new Set(
          reportRows
            .map((row) =>
              findMatchingEntryInRoster(targetRoster, {
                rosterEntryId: row.student.id,
                studentCode: row.student.studentCode,
                studentName: row.student.fullName,
              })?.linkedUid?.trim()
            )
            .filter((uid): uid is string => Boolean(uid))
        )
      );

      const profileByUid = new Map<string, UserProfile>();
      if (linkedUids.length > 0) {
        const fetched = await Promise.all(
          linkedUids.map(async (uid) => ({
            uid,
            profile: await fetchStudentUserProfileForTeacher(uid),
          }))
        );
        fetched.forEach(({ uid, profile }) => {
          if (profile) profileByUid.set(uid, profile);
        });
      }

      const previewRows: XpRecalcPreviewRow[] = [];
      for (const row of reportRows) {
        const matchedEntry = findMatchingEntryInRoster(targetRoster, {
          rosterEntryId: row.student.id,
          studentCode: row.student.studentCode,
          studentName: row.student.fullName,
        });
        if (!matchedEntry) continue;

        const stuSubs = row.attempts
          .map((a) => subsById.get(a.submissionId))
          .filter((s): s is Submission => Boolean(s));
        const entries = stuSubs.map((s) => submissionToLiteEntry(s, examsById.get(s.examId)));

        const linkedProfile = matchedEntry.linkedUid
          ? profileByUid.get(matchedEntry.linkedUid.trim())
          : undefined;
        let parsedJson: {
          awardedTheoryIds?: unknown;
          awardedChapterIds?: unknown;
          awardedLabIds?: unknown;
          doubleXpSubmissionIds?: unknown;
        } | null = null;
        if (linkedProfile?.gamificationJson) {
          try {
            parsedJson = JSON.parse(linkedProfile.gamificationJson) as {
              awardedTheoryIds?: unknown;
              awardedChapterIds?: unknown;
              awardedLabIds?: unknown;
              doubleXpSubmissionIds?: unknown;
              theoryAwardedAtById?: unknown;
              chapterAwardedAtById?: unknown;
              labAwardedAtById?: unknown;
            };
          } catch {
            parsedJson = null;
          }
        }

        const toStringArr = (val: unknown): string[] =>
          Array.isArray(val) ? val.filter((x): x is string => typeof x === 'string') : [];
        const toNumMap = (val: unknown): Record<string, number> => {
          if (!val || typeof val !== 'object' || Array.isArray(val)) return {};
          const out: Record<string, number> = {};
          for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
            if (typeof v === 'number' && Number.isFinite(v) && v > 0) out[k] = v;
          }
          return out;
        };

        const awardedTheoryIds = [
          ...(matchedEntry.awardedTheoryIds || []),
          ...toStringArr(parsedJson?.awardedTheoryIds),
        ];
        const awardedChapterIds = [
          ...(matchedEntry.awardedChapterIds || []),
          ...toStringArr(parsedJson?.awardedChapterIds),
        ];
        const awardedLabIds = [
          ...(matchedEntry.awardedLabIds || []),
          ...(linkedProfile?.awardedLabIds || []),
          ...toStringArr(parsedJson?.awardedLabIds),
        ];
        const doubleXpSubmissionIds = toStringArr(parsedJson?.doubleXpSubmissionIds);

        const extendedParsed = parsedJson as {
          theoryAwardedAtById?: unknown;
          chapterAwardedAtById?: unknown;
          labAwardedAtById?: unknown;
        } | null;

        const recalc = recalculateStudentTrueXp({
          entries,
          submissions: stuSubs,
          awardedTheoryIds,
          awardedChapterIds,
          awardedLabIds,
          solvedLabIds: matchedEntry.solvedLabIds || [],
          doubleXpSubmissionIds,
          theoryAwardedAtById: toNumMap(extendedParsed?.theoryAwardedAtById),
          chapterAwardedAtById: toNumMap(extendedParsed?.chapterAwardedAtById),
          labAwardedAtById: toNumMap(extendedParsed?.labAwardedAtById),
          grade: classGrade,
          weeklyTarget: targetClass.weeklyXpTarget ?? targetRoster.weeklyXpTarget,
          existingWeeklyKey: matchedEntry.weeklyKey,
          existingWeeklyBonusXp: matchedEntry.weeklyBonusXp,
          currentWeekKey: curWeek.weekKey,
          currentWeekStartMs: curWeek.startMs,
          currentWeekEndMs: curWeek.endMs,
        });

        const oldTotalXp = Math.max(
          Math.round(Number(matchedEntry.totalXpSnapshot || 0)),
          Math.round(Number(matchedEntry.totalBonusXp || 0))
        );
        const oldWeeklyXp =
          matchedEntry.weeklyKey === curWeek.weekKey
            ? Math.max(
                Math.round(Number(matchedEntry.weeklyXpSnapshot || 0)),
                Math.round(Number(matchedEntry.weeklyBonusXp || 0))
              )
            : 0;
        const oldStreak = Math.max(0, Math.round(Number(matchedEntry.streakSnapshot || 0)));
        const oldLevel = Math.max(
          1,
          Math.round(
            Number(
              matchedEntry.levelSnapshot ||
                getRankForXp(oldTotalXp, classGrade).currentRank.level
            )
          )
        );
        const xpDelta = recalc.totalXp - oldTotalXp;
        const virtualXpDeducted = Math.max(
          0,
          oldTotalXp - recalc.totalXp,
          oldWeeklyXp - recalc.weeklyXp
        );
        const changed =
          oldTotalXp !== recalc.totalXp ||
          oldWeeklyXp !== recalc.weeklyXp ||
          oldStreak !== recalc.streak ||
          oldLevel !== recalc.level ||
          (matchedEntry.awardedTheoryIds?.length || 0) !== recalc.cleanTheoryIds.length ||
          (matchedEntry.awardedChapterIds?.length || 0) !== recalc.cleanChapterIds.length ||
          (matchedEntry.awardedLabIds?.length || 0) !== recalc.cleanLabIds.length;

        previewRows.push({
          studentId: row.student.id,
          entryId: matchedEntry.id,
          fullName: row.student.fullName,
          studentCode: row.student.studentCode,
          oldTotalXp,
          oldWeeklyXp,
          newTotalXp: recalc.totalXp,
          newWeeklyXp: recalc.weeklyXp,
          virtualXpDeducted,
          xpDelta,
          xpLamBai: recalc.xpLamBai,
          xpLiThuyet: recalc.xpLiThuyet,
          xpThucHanh: recalc.xpThucHanh,
          oldLevel,
          newLevel: recalc.level,
          newRankTitle: recalc.rankTitle,
          oldStreak,
          newStreak: recalc.streak,
          activeDates: recalc.activeDates,
          cleanTheoryIds: recalc.cleanTheoryIds,
          cleanChapterIds: recalc.cleanChapterIds,
          cleanLabIds: recalc.cleanLabIds,
          cleanSolvedLabIds: recalc.cleanSolvedLabIds,
          weeklyBonusXp: recalc.weeklyBonusXp,
          totalBonusXp: recalc.totalBonusXp,
          changed,
        });
      }

      previewRows.sort((a, b) => {
        if (b.virtualXpDeducted !== a.virtualXpDeducted) {
          return b.virtualXpDeducted - a.virtualXpDeducted;
        }
        if (Number(b.changed) !== Number(a.changed)) {
          return Number(b.changed) - Number(a.changed);
        }
        return a.fullName.localeCompare(b.fullName, 'vi');
      });

      setXpRecalcOnlyChanged(previewRows.some((r) => r.changed));
      setXpRecalcPreviewRows(previewRows);
    } catch (err) {
      setRecalcError(extractFriendlyFirestoreError(err));
    } finally {
      setComputingXpRecalc(false);
    }
  };

  const handleConfirmApplyXpRecalc = async () => {
    if (!activeRecalcClass || !activeRecalcRoster || !xpRecalcPreviewRows || applyingXpRecalc) return;
    setApplyingXpRecalc(true);
    setRecalcError(null);
    setRecalcNotice(null);
    try {
      const curWeek = getCurrentWeekWindow();
      const totalDeducted = xpRecalcPreviewRows.reduce(
        (sum, r) => sum + r.virtualXpDeducted,
        0
      );
      const changedCount = xpRecalcPreviewRows.filter((r) => r.changed).length;

      const res = await teacherRecalculateClassRosterXp({
        joinCode: activeRecalcRoster.joinCode,
        weeklyKey: curWeek.weekKey,
        updates: xpRecalcPreviewRows.map((r) => ({
          entryId: r.entryId,
          studentCode: r.studentCode,
          studentName: r.fullName,
          totalXp: r.newTotalXp,
          weeklyXp: r.newWeeklyXp,
          weeklyBonusXp: r.weeklyBonusXp,
          totalBonusXp: r.totalBonusXp,
          level: r.newLevel,
          streak: r.newStreak,
          activeDates: r.activeDates,
          cleanTheoryIds: r.cleanTheoryIds,
          cleanChapterIds: r.cleanChapterIds,
          cleanLabIds: r.cleanLabIds,
          cleanSolvedLabIds: r.cleanSolvedLabIds,
        })),
      });

      setXpRecalcModalOpen(false);
      setRecalcNotice(
        `Đã chuẩn hoá XP & Streak thật cho ${res.updatedCount} học sinh Lớp ${activeRecalcClass.name} (${changedCount} hồ sơ cập nhật, loại bỏ ${totalDeducted.toLocaleString('vi-VN')} XP ảo).`
      );
    } catch (err) {
      setRecalcError(extractFriendlyFirestoreError(err));
    } finally {
      setApplyingXpRecalc(false);
    }
  };

  const recognitionSummary = useMemo(
    () =>
      computeTeacherRecognitionSummary({
        classes,
        rosters,
        exams,
        submissions,
        classIdFilter: recognitionClassId,
      }),
    [classes, rosters, exams, submissions, recognitionClassId]
  );

  const handleCopyZaloPraise = () => {
    const selectedCls =
      recognitionClassId !== 'all'
        ? classes.find((c) => c.id === recognitionClassId)?.name
        : undefined;
    const text = formatZaloPraiseMessage(recognitionSummary, selectedCls);
    navigator.clipboard.writeText(text);
    setCopiedPraise(true);
    window.setTimeout(() => setCopiedPraise(false), 2400);
  };

  const avgPercent =
    submissions.length > 0
      ? Math.round(
          (submissions.reduce(
            (sum, s) => sum + (s.maxScore > 0 ? s.totalScore / s.maxScore : 0),
            0
          ) /
            submissions.length) *
            100
        )
      : 0;

  const filteredRecentSource = submissions.filter((sub) => {
    if (statsExamId !== 'all' && sub.examId !== statsExamId) return false;
    if (statsClassFilter !== 'all') {
      const resolved = resolveClassForSubmission(sub, classes);
      const subClassLabel = (resolved?.name || sub.className || 'Chưa ghi lớp').trim();
      if (subClassLabel.toLowerCase() !== statsClassFilter.trim().toLowerCase()) {
        return false;
      }
    }
    return true;
  });
  const recentSubmissions = filteredRecentSource.slice(0, 8);
  const cohortEffort = summarizeCohortEffort(filteredRecentSource, exams);
  const flaggedAndWatchEffort = [
    ...cohortEffort.flaggedItems,
    ...cohortEffort.watchItems,
  ];
  const [effortTab, setEffortTab] = useState<'perfunctory' | 'all_flagged'>('perfunctory');
  const firstExam = exams[0];

  const handleConfirmDelete = async (subId: string) => {
    setDeletingId(subId);
    setDeleteError(null);
    try {
      await deleteSubmission(subId, teacherId);
      setConfirmDeleteId(null);
    } catch (err) {
      setDeleteError(extractFriendlyFirestoreError(err));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div
            className="text-xs font-semibold tracking-[0.12em] uppercase"
            style={{ color: 'var(--teacher-accent-label)' }}
          >
            TỔNG QUAN HỆ THỐNG
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0D221D] mt-1">
            Chào thầy cô 👋
          </h1>
          <p className="text-sm text-[#4A615A] mt-1.5">
            Theo dõi lớp học, đề đang mở và những bài vừa nộp. Có thể xoá nhanh bài làm thử để giữ số liệu chuẩn.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={computingXpRecalc}
            onClick={() => {
              if (classes.length > 0 && !selectedRecalcClassId) {
                setSelectedRecalcClassId(classes[0].id);
              }
              setXpRecalcModalOpen(true);
              void handleComputeXpRecalc(classes[0]?.id);
            }}
            title="Tính lại XP thật từ bài làm, lí thuyết và thực hành duy nhất để loại bỏ XP ảo"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-rose-100 via-amber-100 to-orange-100 hover:brightness-95 border border-rose-300 text-xs sm:text-sm font-bold text-rose-950 shadow-2xs transition-all cursor-pointer whitespace-nowrap disabled:opacity-50"
          >
            {computingXpRecalc ? (
              <Loader2 className="w-4 h-4 animate-spin text-rose-700" />
            ) : (
              <RotateCcw className="w-4 h-4 text-rose-600" />
            )}
            <span>Tính lại XP toàn lớp (Loại bỏ XP ảo)</span>
          </button>

          {onExportBackup && (
            <button
              type="button"
              disabled={exportingBackup}
              onClick={onExportBackup}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#FDE68A] to-[#FBBF24] hover:brightness-95 border border-[#D97706]/40 text-xs sm:text-sm font-bold text-[#451A03] shadow-2xs transition-all disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              {exportingBackup ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>{exportingBackup ? 'Đang sao lưu...' : '💾 Sao lưu (Export JSON)'}</span>
            </button>
          )}
          {onImportBackup && (
            <button
              type="button"
              onClick={onImportBackup}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-[#EFF7F3] border border-[#0F4C3F]/30 text-xs sm:text-sm font-bold text-[#0F4C3F] shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-4 h-4" />
              <span>📤 Khôi phục (Import JSON)</span>
            </button>
          )}
        </div>
      </div>

      {/* Prominent Teacher Recognition Board ("Bảng Vinh Danh & Ghi Nhận Thành Tích") */}
      <section
        className="rounded-2xl border-2 bg-gradient-to-br from-[#FFFDF7] via-white to-[#FEF9EF] p-6 space-y-5 shadow-sm"
        style={{ borderColor: 'var(--teacher-board-border)' }}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-amber-200/80">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.1em] text-[#9A6B11] bg-amber-100/70 px-2.5 py-1 rounded-lg border border-amber-300/60 w-fit">
              <Trophy className="w-3.5 h-3.5 text-[#D97706]" />
              <span>BẢNG VINH DANH &amp; GHI NHẬN THÀNH TÍCH (TUẦN {recognitionSummary.weekLabel})</span>
            </div>
            <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#0D221D]">
              Tuyên dương gương mặt tiêu biểu &amp; Chuyên cần Điểm 10
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {classes.length > 0 && (
              <select
                value={recognitionClassId}
                onChange={(e) => setRecognitionClassId(e.target.value)}
                className="px-3 py-2 rounded-xl border border-amber-300 bg-white text-xs font-semibold text-[#0D221D] focus:outline-none focus:border-[#0F4C3F]"
              >
                <option value="all">Tất cả các lớp ({classes.length})</option>
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    Lớp {cls.name}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={handleCopyZaloPraise}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold shadow-2xs transition-all cursor-pointer whitespace-nowrap ${
                copiedPraise
                  ? 'bg-emerald-700 text-white border border-emerald-800'
                  : 'bg-gradient-to-r from-[#FDE68A] to-[#FBBF24] hover:brightness-95 border border-[#D97706]/45 text-[#451A03]'
              }`}
            >
              {copiedPraise ? (
                <>
                  <Check className="w-4 h-4 shrink-0" />
                  <span>Đã chép lời khen — dán vào Zalo lớp!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 shrink-0" />
                  <span>Sao chép lời khen gửi nhóm lớp</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Column (a): Recent 10/10 Scorers */}
          <div className="rounded-2xl bg-white border border-emerald-200 p-4 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-800">
                <Award className="w-4 h-4 text-emerald-600" />
                <span>VỪA ĐẠT ĐIỂM 10 XUẤT SẮC</span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-[11px] font-bold text-amber-900 tabular-nums">
                {recognitionSummary.perfectScorers.length} lượt
              </span>
            </div>

            {recognitionSummary.perfectScorers.length === 0 ? (
              <p className="text-xs text-[#597169] py-4 text-center">
                Chưa có bài nộp đạt 10/10 trong phạm vi đang chọn.
              </p>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {recognitionSummary.perfectScorers.slice(0, 6).map((item) => (
                  <button
                    key={item.submissionId}
                    type="button"
                    onClick={() => onOpenSubmission(item.submissionId)}
                    className="w-full text-left p-2.5 rounded-xl bg-[#FFFDF5] hover:bg-[#FDF8EB] border border-[#F3E4B8] flex items-center justify-between gap-2 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#0D221D] truncate">
                        {item.studentName}
                        {item.className ? (
                          <span className="font-medium text-[#597169]"> · {item.className}</span>
                        ) : null}
                      </div>
                      <div className="text-[11px] text-[#597169] truncate">
                        {item.examTitle}
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-300 font-mono text-xs font-extrabold text-emerald-700 shrink-0 tabular-nums">
                      10/10
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Column (b): Top Weekly XP */}
          <div className="rounded-2xl bg-white border border-blue-200 p-4 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-900">
                <Sparkles className="w-4 h-4 text-blue-600" />
                <span>TOP XP TUẦN CAO NHẤT</span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-blue-100 border border-blue-300 text-[11px] font-bold text-blue-900 tabular-nums">
                Top {Math.min(5, recognitionSummary.topWeeklyXp.length)}
              </span>
            </div>

            {recognitionSummary.topWeeklyXp.length === 0 ? (
              <p className="text-xs text-[#597169] py-4 text-center">
                Chưa có học sinh ghi nhận XP trong tuần {recognitionSummary.weekLabel}.
              </p>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {recognitionSummary.topWeeklyXp.slice(0, 5).map((item, idx) => (
                  <div
                    key={`${item.classId}_${item.studentId}`}
                    className="p-2.5 rounded-xl bg-blue-50/40 border border-blue-100 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-5 h-5 rounded-full text-[11px] font-extrabold flex items-center justify-center shrink-0 tabular-nums ${
                          idx === 0
                            ? 'bg-[#FBBF24] text-[#451A03]'
                            : idx === 1
                              ? 'bg-slate-300 text-slate-800'
                              : idx === 2
                                ? 'bg-amber-700/20 text-amber-900'
                                : 'bg-blue-100 text-blue-800'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#0D221D] truncate">
                          {item.studentName}
                        </div>
                        <div className="text-[11px] text-[#597169] truncate">
                          Lớp {item.className} · {item.kpiStatusLabel}
                        </div>
                      </div>
                    </div>
                    <span className="font-mono text-xs font-extrabold text-blue-900 shrink-0 tabular-nums">
                      {item.weeklyXp.toLocaleString('vi-VN')} XP
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Column (c): Streak >= 5 Days */}
          <div className="rounded-2xl bg-white border border-orange-200 p-4 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-orange-900">
                <Flame className="w-4 h-4 text-[#EA580C]" />
                <span>CHĂM CHỈ (STREAK ≥ 5 NGÀY)</span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-orange-100 border border-orange-300 text-[11px] font-bold text-orange-900 tabular-nums">
                {recognitionSummary.longStreaks.length} HS
              </span>
            </div>

            {recognitionSummary.longStreaks.length === 0 ? (
              <div className="py-6 text-center space-y-2">
                <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center mx-auto text-orange-600">
                  <Flame className="w-5 h-5" />
                </div>
                <p className="text-xs font-medium text-[#597169]">
                  Chưa có học sinh đạt chuỗi 5 ngày liên tiếp trong phạm vi này.
                </p>
              </div>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {recognitionSummary.longStreaks.slice(0, 6).map((item) => (
                  <div
                    key={`${item.classId}_${item.studentId}`}
                    className="p-2.5 rounded-xl bg-orange-50/45 border border-orange-200/80 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#0D221D] truncate">
                        {item.studentName}
                      </div>
                      <div className="text-[11px] text-[#597169] truncate">
                        Lớp {item.className} · Tuần {item.weeklyXp} XP
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-orange-300 font-mono text-xs font-extrabold text-[#C2410C] shrink-0 tabular-nums">
                      <Flame className="w-3 h-3 text-[#EA580C]" />
                      {item.streakCount} ngày
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-[#6366F1] to-[#4F46E5] text-white rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-[0.08em] text-indigo-100 uppercase">
              LỚP HỌC
            </span>
            <span className="w-9 h-9 rounded-xl bg-white/20 text-white flex items-center justify-center">
              <GraduationCap className="w-5 h-5" strokeWidth={1.8} />
            </span>
          </div>
          <div className="space-y-2">
            <div className="font-serif text-3xl font-bold tracking-tight tabular-nums">
              {classes.length}
            </div>
            <div className="flex items-center justify-between text-xs text-indigo-100">
              <span>Lớp học đang quản lý</span>
              <span className="px-2 py-0.5 rounded-md bg-amber-400 text-amber-950 font-bold text-[11px]">
                Tăng trưởng +12%
              </span>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-[#10B981] to-[#059669] text-white rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-[0.08em] text-emerald-100 uppercase">
              ĐỀ KIỂM TRA
            </span>
            <span className="w-9 h-9 rounded-xl bg-white/20 text-white flex items-center justify-center">
              <BookOpen className="w-5 h-5" strokeWidth={1.8} />
            </span>
          </div>
          <div className="space-y-2">
            <div className="font-serif text-3xl font-bold tracking-tight tabular-nums">
              {exams.length}
            </div>
            <div className="flex items-center justify-between text-xs text-emerald-100">
              <span>Đề kiểm tra đang mở</span>
              <span className="px-2 py-0.5 rounded-md bg-white/25 text-white font-bold text-[11px]">
                5 đề mới tuần này
              </span>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-[#3B82F6] to-[#2563EB] text-white rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-[0.08em] text-blue-100 uppercase">
              BÀI ĐÃ NỘP
            </span>
            <span className="w-9 h-9 rounded-xl bg-white/20 text-white flex items-center justify-center">
              <ClipboardCheck className="w-5 h-5" strokeWidth={1.8} />
            </span>
          </div>
          <div className="space-y-2">
            <div className="font-serif text-3xl font-bold tracking-tight tabular-nums">
              {submissions.length}
            </div>
            <div className="flex items-center justify-between text-xs text-blue-100">
              <span>Bài nộp của học sinh</span>
              <span className="px-2 py-0.5 rounded-md bg-white/25 text-white font-bold text-[11px]">
                +48 bài mới hôm nay
              </span>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-[#14B8A6] to-[#0D9488] text-white rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-[0.08em] text-teal-100 uppercase">
              ĐIỂM TRUNG BÌNH
            </span>
            <span className="w-9 h-9 rounded-xl bg-white/20 text-white flex items-center justify-center">
              <TrendingUp className="w-5 h-5" strokeWidth={1.8} />
            </span>
          </div>
          <div className="space-y-2">
            <div className="font-serif text-3xl font-bold tracking-tight tabular-nums">
              {avgPercent}%
            </div>
            <div className="flex items-center justify-between text-xs text-teal-100">
              <span>Điểm trung bình toàn trường</span>
              <span className="px-2 py-0.5 rounded-md bg-amber-400 text-amber-950 font-bold text-[11px]">
                Khá - Đạt chuẩn
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Class-by-class Score Statistics */}
      <ClassStatsSection
        teacherId={teacherId}
        classes={classes}
        submissions={submissions}
        exams={exams}
        selectedExamId={statsExamId}
        onChangeExamId={(id) => {
          setStatsExamId(id);
          setStatsClassFilter('all');
        }}
        activeClassFilter={statsClassFilter}
        onSelectClassFilter={setStatsClassFilter}
        exportPrefix={
          statsExamId !== 'all'
            ? exams.find((e) => e.id === statsExamId)?.examCode || 'de_thi'
            : 'tong_hop'
        }
      />

      {/* Perfunctory / Superficial Effort Analysis */}
      <section className="bg-white border border-[#DAE5E0] rounded-2xl p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-[#EBF1EE]">
          <div>
            <div className="text-[11px] font-semibold tracking-[0.1em] text-[#B91C1C] uppercase">
              Giám sát chất lượng làm bài
            </div>
            <h2 className="font-serif text-xl font-semibold text-[#0D221D] mt-0.5">
              Phân tích &amp; Phát hiện học sinh làm bài đối phó
            </h2>
            <p className="text-xs text-[#597169] mt-0.5">
              Tự động phát hiện các bài nộp chọn đại (&lt;5s/câu), lặp một đáp án (toàn A/B/C/D), bỏ trống tự luận hoặc thoát màn hình nhiều lần.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs shrink-0">
            <span className="px-2.5 py-1 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] font-semibold tabular-nums">
              {cohortEffort.perfunctoryCount} đối phó
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-[#FDF8EB] border border-[#EAD8A6] text-[#8A630D] font-semibold tabular-nums">
              {cohortEffort.watchCount} cần lưu ý
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-[#EFF7F3] border border-[#C5DDD3] text-[#0F6D4F] font-semibold tabular-nums">
              {cohortEffort.seriousCount} nghiêm túc
            </span>
          </div>
        </div>

        {filteredRecentSource.length === 0 ? (
          <div className="py-6 text-center text-xs text-[#597169]">
            Chưa có bài nộp nào trong phạm vi lọc hiện tại để phân tích.
          </div>
        ) : flaggedAndWatchEffort.length === 0 ? (
          <div className="p-4 rounded-xl bg-[#EFF7F3] border border-[#C5DDD3] flex items-center gap-2.5 text-xs text-[#0F4C3F]">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-[#0F6D4F]" />
            <span>
              Tất cả {filteredRecentSource.length} bài nộp đang xét đều thể hiện thái độ làm bài nghiêm túc, chưa phát hiện dấu hiệu làm đối phó.
            </span>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="inline-flex p-1 rounded-xl bg-[#E6EEEA] gap-1 text-xs">
              <button
                type="button"
                onClick={() => setEffortTab('perfunctory')}
                className={`px-3 py-1 rounded-lg font-medium cursor-pointer ${
                  effortTab === 'perfunctory'
                    ? 'bg-white text-[#B91C1C] font-semibold shadow-xs'
                    : 'text-[#4A615A]'
                }`}
              >
                Làm đối phó rõ rệt ({cohortEffort.perfunctoryCount})
              </button>
              <button
                type="button"
                onClick={() => setEffortTab('all_flagged')}
                className={`px-3 py-1 rounded-lg font-medium cursor-pointer ${
                  effortTab === 'all_flagged'
                    ? 'bg-white text-[#0D221D] font-semibold shadow-xs'
                    : 'text-[#4A615A]'
                }`}
              >
                Tất cả cần chú ý ({flaggedAndWatchEffort.length})
              </button>
            </div>

            {(() => {
              const displayItems =
                effortTab === 'perfunctory'
                  ? cohortEffort.flaggedItems
                  : flaggedAndWatchEffort;
              if (displayItems.length === 0) {
                return (
                  <div className="p-4 rounded-xl bg-[#F8FAF9] border border-[#EBF1EE] text-xs text-[#4A615A]">
                    Không có học sinh nào ở mức đối phó rõ rệt; chuyển sang tab «Tất cả cần chú ý» để xem {cohortEffort.watchCount} bài cần lưu ý tốc độ.
                  </div>
                );
              }
              return (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {displayItems.slice(0, 8).map(({ submission: sub, analysis }) => {
                    const isPerfunctory = analysis.level === 'perfunctory';
                    return (
                      <div
                        key={sub.id}
                        className={`p-4 rounded-xl border space-y-2 ${
                          isPerfunctory
                            ? 'bg-[#FEF2F2]/60 border-[#FECACA]'
                            : 'bg-[#FDF8EB]/70 border-[#EAD8A6]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {isPerfunctory ? (
                                <ShieldAlert className="w-4 h-4 text-[#B91C1C] shrink-0" />
                              ) : (
                                <AlertTriangle className="w-4 h-4 text-[#8A630D] shrink-0" />
                              )}
                              <span className="font-semibold text-sm text-[#0D221D] truncate">
                                {sub.studentName}
                              </span>
                              {sub.className && (
                                <span className="text-xs text-[#4A615A]">
                                  · Lớp {sub.className}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-[#597169] truncate mt-0.5">
                              {sub.examTitle} · {formatScore(sub.totalScore)}/{formatScore(sub.maxScore)}đ ·{' '}
                              {formatDurationMMSS(sub.durationSeconds)}
                            </div>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[11px] font-semibold shrink-0 tabular-nums border ${
                              isPerfunctory
                                ? 'bg-white border-[#FCA5A5] text-[#B91C1C]'
                                : 'bg-white border-[#EAD8A6] text-[#8A630D]'
                            }`}
                          >
                            Rủi ro {analysis.riskScore}%
                          </span>
                        </div>

                        <ul className="list-disc pl-4 text-xs text-[#3A524A] space-y-0.5">
                          {analysis.reasons.slice(0, 3).map((r, rIdx) => (
                            <li key={rIdx}>{r}</li>
                          ))}
                        </ul>

                        <div className="flex items-center justify-between pt-1">
                          <button
                            type="button"
                            onClick={() => onOpenSubmission(sub.id)}
                            className="text-xs font-semibold text-[#0F4C3F] hover:underline cursor-pointer"
                          >
                            Xem chi tiết bài làm →
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(sub.id)}
                            className="text-[11px] font-medium text-[#B91C1C] hover:underline cursor-pointer"
                          >
                            Xoá bài đối phó
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        )}
      </section>

      {/* Main 2-column content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Recent submissions */}
        <section className="lg:col-span-8 bg-white border border-[#DAE5E0] rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EBF1EE]">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-serif text-lg font-semibold text-[#0D221D]">
                Bài nộp gần đây
              </h2>
              {statsClassFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setStatsClassFilter('all')}
                  className="px-2.5 py-0.5 rounded-lg bg-[#EFF7F3] border border-[#C5DDD3] text-xs font-semibold text-[#0F4C3F] hover:bg-[#E2EFE8] cursor-pointer"
                >
                  Lớp {statsClassFilter} ×
                </button>
              )}
            </div>
            {firstExam && (
              <button
                type="button"
                onClick={() => onOpenExam(firstExam.id)}
                className="text-sm font-semibold text-[#0F4C3F] hover:text-[#8A630D] transition-colors whitespace-nowrap cursor-pointer"
              >
                Xem đề &amp; thống kê
              </button>
            )}
          </div>

          {deleteError && (
            <div className="mt-3 p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
              {deleteError}
            </div>
          )}

          {recentSubmissions.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p className="text-sm text-[#4A615A]">Chưa có bài nộp nào.</p>
              <button
                type="button"
                onClick={onOpenStudentMode}
                className="text-sm font-semibold text-[#0F4C3F] hover:underline cursor-pointer"
              >
                Thử làm bài trong giao diện học sinh
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#EDF3F0]">
              {recentSubmissions.map((sub) => {
                const ratio = sub.maxScore > 0 ? sub.totalScore / sub.maxScore : 0;
                const isGood = ratio >= 0.7;
                const scoreText = `${formatScore(sub.totalScore)}/${formatScore(sub.maxScore)}`;
                const isConfirming = confirmDeleteId === sub.id;
                const isDeleting = deletingId === sub.id;

                return (
                  <div
                    key={sub.id}
                    className="py-3 px-2 -mx-2 rounded-xl flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 hover:bg-[#F8FAF9] transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenSubmission(sub.id)}
                      className="flex-1 min-w-0 text-left cursor-pointer"
                    >
                      <div className="text-sm font-semibold text-[#0D221D] truncate">
                        {sub.studentName}
                      </div>
                      <div className="text-xs text-[#597169] mt-0.5 flex flex-wrap items-center gap-1.5 tabular-nums">
                        {sub.className && (
                          <>
                            <span>Lớp {sub.className}</span>
                            <span aria-hidden="true">·</span>
                          </>
                        )}
                        <span>{formatDurationMMSS(sub.durationSeconds)}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            sub.status === 'pending_essay'
                              ? 'text-[#8A630D] font-semibold'
                              : undefined
                          }
                        >
                          {sub.status === 'pending_essay' ? 'Chờ AI chấm' : 'đã chấm'}
                        </span>
                        {sub.violationCount > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span
                              className={
                                sub.violationCount > 3
                                  ? 'text-[#B91C1C] font-semibold'
                                  : 'text-[#8A630D] font-medium'
                              }
                            >
                              {sub.violationCount > 3
                                ? `${sub.violationCount} vi phạm (ép buộc nộp)`
                                : `${sub.violationCount} vi phạm`}
                            </span>
                          </>
                        )}
                      </div>
                    </button>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold tabular-nums border ${
                          isGood
                            ? 'bg-[#EFF7F3] border-[#C5DDD3] text-[#0F4C3F]'
                            : 'bg-[#FDF8EB] border-[#EAD8A6] text-[#8A630D]'
                        }`}
                      >
                        {scoreText}
                      </span>

                      {isConfirming ? (
                        <div className="inline-flex items-center gap-1.5 bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-2 py-1">
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => void handleConfirmDelete(sub.id)}
                            className="text-[11px] font-semibold text-[#B91C1C] hover:underline cursor-pointer whitespace-nowrap"
                          >
                            {isDeleting ? 'Đang xoá...' : 'Xác nhận xoá'}
                          </button>
                          <span className="text-[#FCA5A5]">|</span>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-[11px] font-medium text-[#4A615A] hover:text-[#0D221D] cursor-pointer"
                          >
                            Huỷ
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(sub.id)}
                            title="Xoá bài làm này để thu số liệu chuẩn"
                            className="p-1.5 rounded-lg text-[#698078] hover:text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenSubmission(sub.id)}
                            title="Mở chi tiết bài làm"
                            className="p-1 rounded-lg text-[#698078] hover:text-[#0F4C3F] cursor-pointer"
                          >
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Quick actions */}
        <aside className="lg:col-span-4 bg-white border border-[#DAE5E0] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-lg font-semibold text-[#0D221D]">
              Bắt đầu nhanh
            </h2>
            <span className="w-2 h-2 rounded-full bg-[#C89B2B]" aria-hidden="true" />
          </div>

          <div className="space-y-3">
            <button
              type="button"
              onClick={onQuickCreateClass}
              className="w-full flex items-center gap-3 px-4 py-3.5 rounded-xl border border-[#DAE5E0] bg-[#F8FAF9] hover:border-[#0F4C3F] hover:bg-[#EFF7F3] text-left text-sm font-medium text-[#0D221D] transition-colors cursor-pointer"
            >
              <GraduationCap className="w-4 h-4 text-[#0F4C3F] shrink-0" />
              <span>Tạo lớp và nhập danh sách</span>
            </button>

            <button
              type="button"
              onClick={onQuickCreateExam}
              className="w-full flex items-center gap-3 px-4 py-3.5 rounded-xl border border-[#DAE5E0] bg-[#F8FAF9] hover:border-[#0F4C3F] hover:bg-[#EFF7F3] text-left text-sm font-medium text-[#0D221D] transition-colors cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-[#8A630D] shrink-0" />
              <span>Soạn đề hoặc đẩy file Word</span>
            </button>

            <button
              type="button"
              onClick={onOpenStudentMode}
              className="w-full flex items-center gap-3 px-4 py-3.5 rounded-xl border border-[#EAD8A6] bg-[#FDF8EB] hover:border-[#C89B2B] text-left text-sm font-medium text-[#0D221D] transition-colors cursor-pointer"
            >
              <ClipboardCheck className="w-4 h-4 text-[#8A630D] shrink-0" />
              <span>Xem giao diện học sinh</span>
            </button>

            {onOpenTheoryReview && (
              <button
                type="button"
                onClick={onOpenTheoryReview}
                className="w-full flex items-center gap-3 px-4 py-3.5 rounded-xl border border-[#C5DDD3] bg-[#EFF7F3] hover:border-[#0F4C3F] text-left text-sm font-medium text-[#0D221D] transition-colors cursor-pointer"
              >
                <Layers className="w-4 h-4 text-[#0F4C3F] shrink-0" />
                <span>Mở Ôn luyện lí thuyết</span>
              </button>
            )}
          </div>
        </aside>
      </div>

      {xpRecalcModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#082B23]/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DAE5E0] max-w-4xl w-full max-h-[88vh] flex flex-col shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#EBF1EE] flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold tracking-[0.08em] text-[#8A630D] uppercase">
                  Công cụ chuẩn hoá dữ liệu Giáo viên
                </div>
                <h3 className="font-serif text-xl font-semibold text-[#0D221D] mt-0.5">
                  Tính lại XP toàn lớp (Loại bỏ XP ảo)
                  {activeRecalcClass ? ` — Lớp ${activeRecalcClass.name}` : ''}
                </h3>
              </div>
              <button
                type="button"
                disabled={applyingXpRecalc}
                onClick={() => setXpRecalcModalOpen(false)}
                className="p-1.5 rounded-lg text-[#597169] hover:bg-[#EFF7F3] cursor-pointer disabled:opacity-50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 flex-1">
              {classes.length > 1 && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <label htmlFor="overview-recalc-class" className="font-semibold text-[#3A524A]">
                    Chọn lớp rà soát:
                  </label>
                  <select
                    id="overview-recalc-class"
                    value={activeRecalcClass?.id || ''}
                    disabled={computingXpRecalc || applyingXpRecalc}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setSelectedRecalcClassId(nextId);
                      void handleComputeXpRecalc(nextId);
                    }}
                    className="px-3 py-1.5 rounded-lg border border-[#CEDCD6] bg-white font-semibold text-[#0D221D]"
                  >
                    {classes.map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        Lớp {cls.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="p-3.5 rounded-xl bg-[#FDF8EB] border border-[#EAD8A6] text-xs text-[#664809] leading-relaxed">
                Hệ thống tính lại từ gốc Firestore cả <strong>Tổng XP</strong> lẫn{' '}
                <strong>XP Tuần</strong> (lọc đúng bài nộp, thử thách thí nghiệm và lí thuyết duy
                nhất phát sinh trong tuần hiện tại), đồng thời khóa ràng buộc{' '}
                <strong>XP Tuần ≤ Tổng XP</strong>. Chuỗi ngày Streak và lịch sử bài thi được giữ
                nguyên 100%.
              </div>

              {recalcError && (
                <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
                  {recalcError}
                </div>
              )}

              {computingXpRecalc ? (
                <div className="py-10 flex items-center justify-center gap-2 text-sm text-[#4A615A]">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang rà soát dữ liệu thật của lớp...</span>
                </div>
              ) : !xpRecalcPreviewRows ? (
                <div className="py-8 text-center text-sm text-[#597169]">
                  Chưa có dữ liệu xem trước.
                </div>
              ) : (
                (() => {
                  const changedRows = xpRecalcPreviewRows.filter((r) => r.changed);
                  const deductedRows = xpRecalcPreviewRows.filter((r) => r.virtualXpDeducted > 0);
                  const totalVirtualRemoved = xpRecalcPreviewRows.reduce(
                    (sum, r) => sum + r.virtualXpDeducted,
                    0
                  );
                  const visibleRows = xpRecalcOnlyChanged ? changedRows : xpRecalcPreviewRows;

                  return (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                        <div className="p-3 rounded-xl bg-[#F8FAF9] border border-[#DAE5E0]">
                          <div className="text-[#597169]">Tổng số học sinh rà soát</div>
                          <div className="font-serif text-xl font-semibold text-[#0D221D] mt-0.5 tabular-nums">
                            {xpRecalcPreviewRows.length} học sinh
                          </div>
                        </div>
                        <div className="p-3 rounded-xl bg-[#FEF2F2]/70 border border-[#FECACA]">
                          <div className="text-[#991B1B]">Hồ sơ phát hiện XP ảo / lệch</div>
                          <div className="font-serif text-xl font-semibold text-[#B91C1C] mt-0.5 tabular-nums">
                            {deductedRows.length} bị trừ · {changedRows.length} thay đổi
                          </div>
                        </div>
                        <div className="p-3 rounded-xl bg-[#EFF7F3] border border-[#C5DDD3]">
                          <div className="text-[#0F4C3F]">Tổng XP ảo sẽ loại bỏ</div>
                          <div className="font-serif text-xl font-semibold text-[#0F4C3F] mt-0.5 tabular-nums">
                            -{totalVirtualRemoved.toLocaleString('vi-VN')} XP
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="inline-flex items-center gap-1.5 bg-[#F8FAF9] p-1 rounded-xl border border-[#DAE5E0] text-xs">
                          <button
                            type="button"
                            onClick={() => setXpRecalcOnlyChanged(true)}
                            className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${
                              xpRecalcOnlyChanged
                                ? 'bg-[#0F4C3F] text-white'
                                : 'text-[#4A615A] hover:text-[#0D221D]'
                            }`}
                          >
                            Chỉ HS thay đổi ({changedRows.length})
                          </button>
                          <button
                            type="button"
                            onClick={() => setXpRecalcOnlyChanged(false)}
                            className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${
                              !xpRecalcOnlyChanged
                                ? 'bg-[#0F4C3F] text-white'
                                : 'text-[#4A615A] hover:text-[#0D221D]'
                            }`}
                          >
                            Tất cả HS ({xpRecalcPreviewRows.length})
                          </button>
                        </div>
                      </div>

                      {visibleRows.length === 0 ? (
                        <div className="p-8 text-center rounded-xl border border-dashed border-[#DAE5E0] text-sm text-[#0F4C3F] font-medium">
                          Toàn bộ XP Tổng và XP Tuần của lớp đã chuẩn khớp với dữ liệu thật.
                        </div>
                      ) : (
                        <div className="overflow-x-auto border border-[#E6EEEA] rounded-xl">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="bg-[#F8FAF9] border-b border-[#E6EEEA] text-[11px] font-semibold uppercase tracking-wider text-[#597169]">
                                <th className="py-2.5 px-3">Học sinh</th>
                                <th className="py-2.5 px-3 whitespace-nowrap">Tổng XP cũ → chuẩn</th>
                                <th className="py-2.5 px-3 whitespace-nowrap">XP Tuần cũ → chuẩn</th>
                                <th className="py-2.5 px-3 whitespace-nowrap">Chênh lệch</th>
                                <th className="py-2.5 px-3 whitespace-nowrap">Chi tiết XP chuẩn</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#EDF3F0]">
                              {visibleRows.map((row) => (
                                <tr
                                  key={row.entryId || row.studentId}
                                  className={row.virtualXpDeducted > 0 ? 'bg-[#FEF2F2]/40' : ''}
                                >
                                  <td className="py-2.5 px-3">
                                    <div className="font-semibold text-[#0D221D]">{row.fullName}</div>
                                    {row.studentCode && (
                                      <div className="font-mono text-[11px] text-[#597169]">
                                        {row.studentCode}
                                      </div>
                                    )}
                                  </td>
                                  <td className="py-2.5 px-3 font-mono tabular-nums whitespace-nowrap">
                                    <span className="text-[#597169]">
                                      {row.oldTotalXp.toLocaleString('vi-VN')}
                                    </span>
                                    <span className="mx-1.5 text-[#8DA29B]">→</span>
                                    <span className="font-bold text-[#0F4C3F]">
                                      {row.newTotalXp.toLocaleString('vi-VN')} XP
                                    </span>
                                  </td>
                                  <td className="py-2.5 px-3 font-mono tabular-nums whitespace-nowrap">
                                    <span
                                      className={
                                        row.oldWeeklyXp > row.oldTotalXp
                                          ? 'text-[#B91C1C] font-bold'
                                          : 'text-[#597169]'
                                      }
                                    >
                                      {row.oldWeeklyXp.toLocaleString('vi-VN')}
                                    </span>
                                    <span className="mx-1.5 text-[#8DA29B]">→</span>
                                    <span className="font-bold text-[#4338CA]">
                                      {row.newWeeklyXp.toLocaleString('vi-VN')} XP
                                    </span>
                                  </td>
                                  <td className="py-2.5 px-3 tabular-nums whitespace-nowrap">
                                    {row.virtualXpDeducted > 0 ? (
                                      <span className="inline-flex px-2 py-0.5 rounded-md bg-[#FEF2F2] border border-[#FECACA] font-bold text-[#B91C1C]">
                                        -{row.virtualXpDeducted.toLocaleString('vi-VN')} XP ảo
                                      </span>
                                    ) : row.xpDelta > 0 ? (
                                      <span className="inline-flex px-2 py-0.5 rounded-md bg-[#EFF7F3] border border-[#C5DDD3] font-bold text-[#0F4C3F]">
                                        +{row.xpDelta.toLocaleString('vi-VN')} XP
                                      </span>
                                    ) : (
                                      <span className="inline-flex px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-medium">
                                        Chuẩn khớp
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-2.5 px-3 text-[11px] text-[#3A524A] tabular-nums whitespace-nowrap">
                                    Bài: <strong>{row.xpLamBai}</strong> · LT:{' '}
                                    <strong>{row.xpLiThuyet}</strong> · TH:{' '}
                                    <strong>{row.xpThucHanh}</strong>
                                    <div className="text-[10px] text-[#597169] mt-0.5">
                                      Streak:{' '}
                                      {row.oldStreak !== row.newStreak ? (
                                        <>
                                          <span className="line-through text-[#B91C1C]">
                                            {row.oldStreak}
                                          </span>{' '}
                                          → <strong className="text-[#0F4C3F]">{row.newStreak}</strong> ngày
                                        </>
                                      ) : (
                                        <strong>{row.newStreak} ngày</strong>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </>
                  );
                })()
              )}
            </div>

            <div className="px-6 py-4 border-t border-[#EBF1EE] bg-[#F8FAF9] flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={applyingXpRecalc}
                onClick={() => setXpRecalcModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-[#CEDCD6] bg-white text-sm font-medium text-[#3A524A] hover:bg-[#EFF7F3] cursor-pointer disabled:opacity-60"
              >
                Huỷ
              </button>
              <button
                type="button"
                disabled={applyingXpRecalc || computingXpRecalc || !xpRecalcPreviewRows}
                onClick={() => void handleConfirmApplyXpRecalc()}
                className="px-4 py-2 rounded-xl bg-[#0F4C3F] hover:bg-[#0A362C] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {applyingXpRecalc ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Đang cập nhật Firestore...</span>
                  </>
                ) : (
                  <span>Xác nhận cập nhật</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
