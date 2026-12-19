import {
  Award,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  ExternalLink,
  Flame,
  Gift,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
  Ticket,
  Trophy,
  Unlink,
  User,
  X,
  Zap,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type {
  ClassRosterEntry,
  Classroom,
  Exam,
  StudentJournalEntry,
  StudentRecord,
  Submission,
} from '../types';
import {
  doesSubmissionMatchStudentInClass,
  getSubmissionScore10,
} from '../utils/classStats';
import { analyzeSubmissionEffort } from '../utils/effortAnalysis';
import { formatScore } from '../utils/formatters';
import { analyzeStudentLongitudinalProgress } from '../utils/longitudinalAnalytics';
import { inferClassGrade, normalizeGradeKey } from '../utils/examAssignment';
import { getNameFrameMeta, SPECIAL_NAME_FRAMES } from '../utils/mysteryRewards';
import {
  computeStudentProgression,
  getRankForXp,
} from '../utils/studentGamification';
import {
  normalizeAttendanceBonusScore,
  resolveKpiTier,
  type ClassStudentKpiRow,
} from '../utils/weeklyKpi';
import { LongitudinalStudentPanel } from './LongitudinalStudentPanel';

interface TeacherStudentDetailModalProps {
  student: StudentRecord;
  classroom: Classroom;
  rosterEntry: ClassRosterEntry | null;
  kpiRow: ClassStudentKpiRow | null;
  allClassSubmissions: Submission[];
  exams: Exam[];
  onClose: () => void;
  onOpenSubmission?: (submissionId: string) => void;
  onUnlinkGoogle?: (entry: ClassRosterEntry) => Promise<void>;
  onOpenAiKeySettings?: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'HS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[parts.length - 1][0] || ''}`.toUpperCase();
}

function getLevelAvatarBorderClass(level: number): {
  ringClass: string;
  tierLabel: string;
} {
  if (level >= 10) {
    return {
      ringClass: 'ring-3 ring-[#F59E0B] ring-offset-2 ring-offset-amber-50',
      tierLabel: 'Ánh kim Giáng sinh (Cấp 10+)',
    };
  }
  if (level >= 8) {
    return {
      ringClass: 'ring-3 ring-[#EAB308] ring-offset-2 ring-offset-white',
      tierLabel: 'Viền Vàng (Cấp 8+)',
    };
  }
  if (level >= 5) {
    return {
      ringClass: 'ring-2 ring-[#94A3B8] ring-offset-2 ring-offset-white',
      tierLabel: 'Viền Bạc (Cấp 5+)',
    };
  }
  if (level >= 2) {
    return {
      ringClass: 'ring-2 ring-[#D97706] ring-offset-2 ring-offset-white',
      tierLabel: 'Viền Đồng (Cấp 2+)',
    };
  }
  return {
    ringClass: 'ring-1 ring-[#CEDCD6]',
    tierLabel: 'Cơ bản (Cấp 1)',
  };
}

function copyTextSafely(text: string): Promise<boolean> {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    return navigator.clipboard
      .writeText(text)
      .then(() => true)
      .catch(() => false);
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return Promise.resolve(ok);
  } catch {
    return Promise.resolve(false);
  }
}

export function TeacherStudentDetailModal({
  student,
  classroom,
  rosterEntry,
  kpiRow,
  allClassSubmissions,
  exams,
  onClose,
  onOpenSubmission,
  onUnlinkGoogle,
  onOpenAiKeySettings,
}: TeacherStudentDetailModalProps) {
  const [copiedParentReport, setCopiedParentReport] = useState(false);
  const [unlinking, setUnlinking] = useState(false);

  const examsById = useMemo(() => new Map(exams.map((e) => [e.id, e])), [exams]);

  const studentSubmissions = useMemo(() => {
    return allClassSubmissions
      .filter((sub) => doesSubmissionMatchStudentInClass(sub, student, classroom))
      .sort((a, b) => {
        const ta =
          typeof (a.submittedAt as { toMillis?: () => number })?.toMillis === 'function'
            ? (a.submittedAt as { toMillis: () => number }).toMillis()
            : Date.parse(String(a.submittedAt || '')) || 0;
        const tb =
          typeof (b.submittedAt as { toMillis?: () => number })?.toMillis === 'function'
            ? (b.submittedAt as { toMillis: () => number }).toMillis()
            : Date.parse(String(b.submittedAt || '')) || 0;
        return tb - ta;
      });
  }, [allClassSubmissions, student, classroom]);

  const classExamAvg = useMemo(() => {
    const map: Record<string, number | null> = {};
    const accum = new Map<string, { sum: number; count: number }>();
    for (const sub of allClassSubmissions) {
      if (String(sub.aiAnalysis || '').startsWith('[OFFLINE_CHECK_NO_SCORE]')) continue;
      const s10 = getSubmissionScore10(sub);
      const cur = accum.get(sub.examId) || { sum: 0, count: 0 };
      cur.sum += s10;
      cur.count += 1;
      accum.set(sub.examId, cur);
    }
    accum.forEach((v, examId) => {
      map[examId] = v.count > 0 ? Number((v.sum / v.count).toFixed(2)) : null;
    });
    return map;
  }, [allClassSubmissions]);

  const longitudinalAnalysis = useMemo(
    () =>
      analyzeStudentLongitudinalProgress({
        submissions: studentSubmissions,
        examsById,
        classExamAvg,
      }),
    [studentSubmissions, examsById, classExamAvg]
  );

  const gamification = useMemo(() => {
    const entries: StudentJournalEntry[] = studentSubmissions.map((sub) => {
      const ex = examsById.get(sub.examId);
      const eff = analyzeSubmissionEffort(sub, ex);
      const tsMs =
        typeof (sub.submittedAt as { toMillis?: () => number })?.toMillis === 'function'
          ? (sub.submittedAt as { toMillis: () => number }).toMillis()
          : Date.parse(String(sub.submittedAt || '')) || Date.now();
      return {
        submissionId: sub.id,
        examId: sub.examId,
        examCode: ex?.examCode || '',
        examTitle: sub.examTitle,
        subject: ex?.subject || classroom.subject || 'Vật lí',
        teacherId: sub.teacherId,
        studentUid: sub.studentUid,
        studentName: sub.studentName,
        className: sub.className,
        totalScore: Number(sub.totalScore || 0),
        maxScore: Number(sub.maxScore || 10),
        score10: getSubmissionScore10(sub),
        durationSeconds: sub.durationSeconds || 0,
        violationCount: sub.violationCount || 0,
        status: sub.status,
        teacherComment: sub.teacherComment || '',
        effortLevel: eff.level,
        effortRiskScore: eff.riskScore,
        effortReasons: eff.reasons,
        typeStats: [],
        submittedAtIso: new Date(tsMs).toISOString(),
      };
    });

    const streakCount = Math.max(0, Math.round(Number(kpiRow?.effectiveStreakCount ?? 0)));

    const computedProg = computeStudentProgression(
      entries,
      new Set<string>(rosterEntry?.awardedTheoryIds || []),
      new Set<string>(rosterEntry?.solvedLabIds || []),
      undefined,
      streakCount,
      studentSubmissions,
      undefined,
      new Set<string>(rosterEntry?.awardedLabIds || []),
      undefined,
      new Set<string>(rosterEntry?.awardedTheoryIds || []),
      new Set<string>(rosterEntry?.awardedChapterIds || []),
      new Set<string>(rosterEntry?.awardedLabIds || [])
    );

    const studentGrade =
      inferClassGrade(classroom) ||
      normalizeGradeKey(classroom.name) ||
      normalizeGradeKey(student.studentCode) ||
      undefined;

    const totalXp = Math.max(
      0,
      Math.round(Number(kpiRow?.totalXp ?? computedProg.totalXp))
    );
    const rankInfo = getRankForXp(totalXp, studentGrade);

    const resolvedWeeklyXp = Math.min(
      Math.max(0, Math.round(Number(kpiRow?.weeklyXp ?? 0))),
      totalXp
    );
    const resolvedWeeklyTarget = Math.max(
      1,
      Math.round(Number(kpiRow?.weeklyTarget ?? classroom.weeklyXpTarget ?? 100))
    );
    const resolvedAttendanceBonus = normalizeAttendanceBonusScore(
      kpiRow?.attendanceBonusScore ?? classroom.attendanceBonusScore
    );
    const isKpiMet = Number(resolvedWeeklyXp) >= Number(resolvedWeeklyTarget);
    const resolvedNeedsMakeup = !isKpiMet && Boolean(kpiRow?.needsMakeup);
    const resolvedConvertedScore = isKpiMet ? resolvedAttendanceBonus : 0;
    const resolvedTier = resolveKpiTier(resolvedWeeklyXp, resolvedWeeklyTarget);

    const syncedBadgeSet = new Set(rosterEntry?.unlockedBadgeIds || []);
    const mergedBadges = computedProg.badges.map((b) => ({
      ...b,
      unlocked: b.unlocked || syncedBadgeSet.has(b.id) || (b.id === 'all_rounder_500' && totalXp >= 500),
    }));

    return {
      totalXp,
      weeklyXp: resolvedWeeklyXp,
      weeklyTarget: resolvedWeeklyTarget,
      streakCount,
      convertedAttendanceScore: resolvedConvertedScore,
      attendanceAchieved: isKpiMet,
      needsMakeup: resolvedNeedsMakeup,
      kpiStatusLabel: resolvedTier.label,
      rankInfo,
      badges: mergedBadges,
      unlockedBadgesCount: mergedBadges.filter((b) => b.unlocked).length,
      doubleXpCards: rosterEntry?.doubleXpCards ?? 0,
      unlockedFrameIds: rosterEntry?.unlockedFrameIds ?? [],
      equippedFrame: getNameFrameMeta(rosterEntry?.equippedFrameId),
      vouchers: rosterEntry?.voucherSummaries ?? [],
    };
  }, [studentSubmissions, examsById, classroom, student.studentCode, kpiRow, rosterEntry]);

  const gradedSubs = studentSubmissions.filter(
    (s) => !String(s.aiAnalysis || '').startsWith('[OFFLINE_CHECK_NO_SCORE]')
  );
  const avgScore10 =
    gradedSubs.length > 0
      ? gradedSubs.reduce((sum, s) => sum + getSubmissionScore10(s), 0) / gradedSubs.length
      : null;

  const parentReportText = useMemo(() => {
    const lines: string[] = [
      `[10diemly] BÁO CÁO HỌC TẬP HỌC SINH`,
      `- Học sinh: ${student.fullName} (Lớp ${classroom.name}${student.studentCode ? ` · Mã: ${student.studentCode}` : ''})`,
      `- Kết quả làm bài: ${
        avgScore10 !== null
          ? `Điểm TB ${avgScore10.toFixed(2)}/10 qua ${gradedSubs.length} bài kiểm tra`
          : 'Chưa có bài kiểm tra chấm điểm'
      }`,
      `- Xu hướng tiến bộ: ${longitudinalAnalysis.trendLabel} (${longitudinalAnalysis.trendDetail})`,
      `- Chuyên cần & KPI tuần: ${gamification.weeklyXp}/${gamification.weeklyTarget} XP (${gamification.kpiStatusLabel}) · Streak ${gamification.streakCount} ngày · Cộng chuyên cần: ${
        gamification.attendanceAchieved ? `+${gamification.convertedAttendanceScore} điểm` : '0 điểm'
      }`,
      `- Cấp độ & Danh hiệu: Cấp ${gamification.rankInfo.currentRank.level} (${gamification.rankInfo.currentRank.title}) · Tổng ${gamification.totalXp.toLocaleString('vi-VN')} XP · ${gamification.unlockedBadgesCount}/${gamification.badges.length} huy hiệu`,
    ];

    if (longitudinalAnalysis.regressedSkills.length > 0) {
      lines.push(
        `- Cần ôn lại ngay (dạng bài tái sai): ${longitudinalAnalysis.regressedSkills
          .map((r) => `${r.skillTag} (${r.latestExamTitle})`)
          .join('; ')}`
      );
    } else if (longitudinalAnalysis.recurringMistakes.length > 0) {
      lines.push(
        `- Lỗi cần lưu ý: ${longitudinalAnalysis.recurringMistakes
          .slice(0, 2)
          .map((m) => m.label)
          .join('; ')}`
      );
    } else {
      lines.push(`- Nhận xét chung: Con giữ nhịp học tập tốt, gia đình tiếp tục động viên con duy trì chuỗi ôn luyện đều đặn.`);
    }

    return lines.join('\n');
  }, [
    student.fullName,
    student.studentCode,
    classroom.name,
    avgScore10,
    gradedSubs.length,
    longitudinalAnalysis,
    gamification,
  ]);

  const handleCopyParentReport = async () => {
    const ok = await copyTextSafely(parentReportText);
    if (ok) {
      setCopiedParentReport(true);
      window.setTimeout(() => setCopiedParentReport(false), 2600);
    }
  };

  const levelBorder = getLevelAvatarBorderClass(gamification.rankInfo.currentRank.level);
  const linkedEmailDisplay = rosterEntry?.linkedEmail || rosterEntry?.email || student.email || '';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Hồ sơ chi tiết học sinh ${student.fullName}`}
      className="fixed inset-0 z-50 bg-[#082B23]/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      <div className="bg-[#F8FAFC] border border-[#DAE5E0] rounded-3xl max-w-5xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden my-auto">
        {/* Sticky Modal Header */}
        <div className="bg-white border-b border-[#E6EEEA] px-5 sm:px-7 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shrink-0">
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            <div
              className={`w-13 h-13 rounded-2xl bg-gradient-to-br from-[#0F4C3F] to-[#0D9488] text-white font-extrabold text-base flex items-center justify-center shrink-0 shadow-xs ${
                gamification.equippedFrame
                  ? gamification.equippedFrame.avatarRingClass
                  : levelBorder.ringClass
              }`}
            >
              {getInitials(student.fullName)}
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#0D221D] truncate">
                  {student.fullName}
                </h2>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg border text-xs font-bold ${gamification.rankInfo.currentRank.badgeBgClass} ${gamification.rankInfo.currentRank.badgeBorderClass} ${gamification.rankInfo.currentRank.badgeTextClass}`}
                >
                  <Crown className="w-3.5 h-3.5" />
                  <span>
                    Cấp {gamification.rankInfo.currentRank.level} ·{' '}
                    {gamification.rankInfo.currentRank.title}
                  </span>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#4A615A]">
                <span>Lớp {classroom.name}</span>
                {student.studentCode && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono font-semibold text-[#0F4C3F]">
                      Mã HS: {student.studentCode}
                    </span>
                  </>
                )}
                {(student.parentName || student.parentPhone) && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Phone className="w-3 h-3 text-[#597169]" />
                      <span>
                        PH: {student.parentName || 'Chưa ghi tên'}
                        {student.parentPhone ? ` (${student.parentPhone})` : ''}
                      </span>
                    </span>
                  </>
                )}
                {rosterEntry?.linkedUid || linkedEmailDisplay ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                      <Mail className="w-3 h-3" />
                      <span>Google: {linkedEmailDisplay || rosterEntry?.linkedUid}</span>
                      {rosterEntry && onUnlinkGoogle && (rosterEntry.linkedUid || rosterEntry.linkedEmail) && (
                        <button
                          type="button"
                          disabled={unlinking}
                          onClick={async () => {
                            if (
                              !confirm(
                                `Hủy liên kết tài khoản Google của em ${student.fullName}?`
                              )
                            ) {
                              return;
                            }
                            setUnlinking(true);
                            try {
                              await onUnlinkGoogle(rosterEntry);
                            } finally {
                              setUnlinking(false);
                            }
                          }}
                          className="ml-1 inline-flex items-center gap-0.5 text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer disabled:opacity-50"
                        >
                          <Unlink className="w-3 h-3" />
                          <span>{unlinking ? 'Đang hủy...' : 'Hủy liên kết'}</span>
                        </button>
                      )}
                    </span>
                  </>
                ) : (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#8DA29B]">Chưa liên kết Google</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleCopyParentReport()}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs ${
                copiedParentReport
                  ? 'bg-emerald-600 text-white'
                  : 'bg-gradient-to-r from-[#FF8A00] to-[#F59E0B] hover:brightness-95 text-white'
              }`}
            >
              {copiedParentReport ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Đã sao chép báo cáo phụ huynh!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Sao chép báo cáo nhanh gửi phụ huynh</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng hồ sơ học sinh"
              className="p-2 rounded-xl border border-[#DAE5E0] bg-white text-[#4A615A] hover:text-[#0D221D] hover:bg-[#F2F6F4] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {/* (a) KPI, XP, Level, Rank Title, Streak, Attendance Score */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0F4C3F]">
                <User className="w-3.5 h-3.5" />
                <span>Tổng quan tiến độ, XP &amp; Chuyên cần</span>
              </div>
              <span className="text-xs text-[#597169] tabular-nums">
                {avgScore10 !== null
                  ? `Điểm TB: ${avgScore10.toFixed(2)}/10 · ${gradedSubs.length} bài đã chấm`
                  : 'Chưa có điểm bài kiểm tra'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {/* Total XP & Level */}
              <div className="bg-white border border-[#DAE5E0] rounded-2xl p-4 space-y-2 shadow-2xs">
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#5B21B6]">
                  <span>Tổng XP &amp; Cấp độ</span>
                  <Trophy className="w-3.5 h-3.5 text-[#7C3AED]" />
                </div>
                <div className="text-2xl font-extrabold text-[#FF5500] tabular-nums">
                  {gamification.totalXp.toLocaleString('vi-VN')} XP
                </div>
                <div className="text-xs font-semibold text-[#1E1B4B]">
                  Cấp {gamification.rankInfo.currentRank.level} ·{' '}
                  {gamification.rankInfo.currentRank.title}
                </div>
                <div className="h-2 rounded-full bg-indigo-50 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#7C3AED] to-[#4F46E5]"
                    style={{ width: `${gamification.rankInfo.levelProgressPct}%` }}
                  />
                </div>
                <div className="text-[11px] text-[#597169] tabular-nums">
                  {gamification.rankInfo.nextRank
                    ? `Còn ${gamification.rankInfo.xpNeededForNext.toLocaleString('vi-VN')} XP lên Cấp ${gamification.rankInfo.nextRank.level}`
                    : 'Đạt cấp độ huyền thoại'}
                </div>
              </div>

              {/* Weekly XP / Weekly KPI */}
              <div className="bg-white border border-[#DAE5E0] rounded-2xl p-4 space-y-2 shadow-2xs">
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#0F4C3F]">
                  <span>XP Tuần / KPI Tuần</span>
                  <Sparkles className="w-3.5 h-3.5 text-[#0D9488]" />
                </div>
                <div className="text-2xl font-extrabold text-[#0D221D] tabular-nums">
                  {gamification.weeklyXp.toLocaleString('vi-VN')}{' '}
                  <span className="text-sm font-bold text-[#597169]">
                    / {gamification.weeklyTarget.toLocaleString('vi-VN')} XP
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span
                    className={`px-2 py-0.5 rounded-md border font-semibold ${
                      gamification.attendanceAchieved
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-amber-50 border-amber-200 text-[#9A3412]'
                    }`}
                  >
                    {gamification.kpiStatusLabel}
                  </span>
                  {gamification.needsMakeup && (
                    <span className="px-2 py-0.5 rounded-md bg-[#FEF2F2] border border-[#FECACA] font-bold text-[#B91C1C]">
                      Cần làm bài bù
                    </span>
                  )}
                </div>
              </div>

              {/* Streak */}
              <div className="bg-white border border-[#DAE5E0] rounded-2xl p-4 space-y-2 shadow-2xs">
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#B45309]">
                  <span>Chuỗi chuyên cần</span>
                  <Flame className="w-3.5 h-3.5 text-[#EA580C]" />
                </div>
                <div className="text-2xl font-extrabold text-[#EA580C] tabular-nums">
                  {gamification.streakCount} ngày
                </div>
                <div className="text-xs text-[#4A615A]">
                  {gamification.rankInfo.currentRank.level >= 5
                    ? 'Đã mở khóa Thẻ Bảo vệ Streak (Cấp 5+)'
                    : 'Duy trì học/làm bài mỗi ngày để tăng chuỗi'}
                </div>
              </div>

              {/* Attendance Bonus Score */}
              <div className="bg-white border border-[#DAE5E0] rounded-2xl p-4 space-y-2 shadow-2xs">
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                  <span>Điểm chuyên cần quy đổi</span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                </div>
                <div
                  className={`text-2xl font-extrabold tabular-nums ${
                    gamification.attendanceAchieved ? 'text-emerald-700' : 'text-[#64748B]'
                  }`}
                >
                  {gamification.attendanceAchieved
                    ? `+${gamification.convertedAttendanceScore} điểm`
                    : '0 điểm'}
                </div>
                <div className="text-xs text-[#4A615A]">
                  {gamification.attendanceAchieved
                    ? 'Đã đạt điều kiện cộng vào cột điểm chuyên cần'
                    : `Cần đạt ${gamification.weeklyTarget} XP trong tuần để nhận thưởng`}
                </div>
              </div>
            </div>
          </section>

          {/* (b) Badges & Gift Bag */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Honor Badges */}
            <div className="lg:col-span-7 bg-white border border-[#DAE5E0] rounded-2xl p-5 space-y-3.5 shadow-2xs">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#5B21B6]">
                  <Award className="w-4 h-4 text-[#FF7A00]" />
                  <span>
                    Huy hiệu danh dự ({gamification.unlockedBadgesCount}/{gamification.badges.length})
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {gamification.badges.map((badge) => (
                  <div
                    key={badge.id}
                    className={`p-3 rounded-xl border flex items-start gap-2.5 text-xs ${
                      badge.unlocked
                        ? badge.toneClass
                        : 'bg-slate-50/75 border-slate-200 text-slate-500'
                    }`}
                  >
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border ${
                        badge.unlocked
                          ? 'bg-white/90 border-black/10'
                          : 'bg-white border-slate-200 text-slate-400'
                      }`}
                    >
                      {badge.unlocked ? (
                        <Award className="w-4 h-4" />
                      ) : (
                        <Lock className="w-3.5 h-3.5" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-bold truncate">{badge.title}</div>
                      <div className="text-[11px] opacity-85 truncate">
                        {badge.unlocked ? 'Đã đạt' : badge.progressLabel}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Gift Bag & Unlocked Privileges */}
            <div className="lg:col-span-5 bg-white border border-[#DAE5E0] rounded-2xl p-5 space-y-3.5 shadow-2xs">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#B45309]">
                <Gift className="w-4 h-4 text-[#FF5500]" />
                <span>Túi quà &amp; Vật phẩm sưu tầm</span>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="p-3 rounded-xl bg-amber-50/75 border border-amber-200 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Zap className="w-4 h-4 text-[#FF5500] shrink-0" />
                    <span className="font-bold text-[#1E1B4B]">Thẻ nhân đôi XP (×2 XP)</span>
                  </div>
                  <span className="font-mono font-extrabold text-[#B45309] tabular-nums shrink-0">
                    {gamification.doubleXpCards} thẻ
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-[#F5F7FF] border border-indigo-100 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#1E1B4B] inline-flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-[#4F46E5]" />
                      <span>Khung viền Avatar &amp; Danh hiệu</span>
                    </span>
                    <span className="font-mono text-[11px] font-bold text-[#5B21B6] tabular-nums">
                      {gamification.unlockedFrameIds.length}/{SPECIAL_NAME_FRAMES.length} khung đặc biệt
                    </span>
                  </div>
                  <div className="text-[11px] text-[#475569]">
                    Viền theo cấp: <strong>{levelBorder.tierLabel}</strong>
                    {gamification.equippedFrame && (
                      <>
                        {' · '}Đang đeo:{' '}
                        <strong className="text-[#5B21B6]">
                          {gamification.equippedFrame.name}
                        </strong>
                      </>
                    )}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-emerald-50/75 border border-emerald-200 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-emerald-950 inline-flex items-center gap-1.5">
                      <Ticket className="w-4 h-4 text-emerald-700" />
                      <span>Phiếu thưởng chuyên cần</span>
                    </span>
                    <span className="font-mono font-bold text-emerald-800 tabular-nums">
                      {gamification.vouchers.length} phiếu
                    </span>
                  </div>
                  {gamification.vouchers.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {gamification.vouchers.map((v) => (
                        <span
                          key={v.code}
                          title={v.title}
                          className="px-2 py-0.5 rounded-md bg-white border border-emerald-300 font-mono text-[11px] font-bold text-emerald-900"
                        >
                          {v.code}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <div className="text-[11px] text-emerald-800/80">
                      Chưa ghi nhận phiếu thưởng nào (nhận khi mở Hộp quà bí ẩn hoặc đổi điểm Cấp 10+).
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* (c) Longitudinal Score Chart & Regressed Skills Warnings */}
          <LongitudinalStudentPanel
            studentId={student.id}
            studentName={student.fullName}
            className={classroom.name}
            overallAvg10={avgScore10}
            classOverallAvg10={null}
            missingExamCount={0}
            analysis={longitudinalAnalysis}
            onOpenSubmission={(subId) => {
              onClose();
              onOpenSubmission?.(subId);
            }}
            onOpenAiKeySettings={onOpenAiKeySettings}
          />

          {/* Compact Submitted Exams History List for Quick Drilldown */}
          <section className="bg-white border border-[#DAE5E0] rounded-2xl p-5 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-serif text-base font-semibold text-[#0D221D]">
                Danh sách các bài đã nộp ({studentSubmissions.length})
              </h3>
            </div>

            {studentSubmissions.length === 0 ? (
              <div className="py-4 text-xs text-[#597169] text-center">
                Học sinh chưa có bài nộp nào trong lớp này.
              </div>
            ) : (
              <div className="divide-y divide-[#EDF3F0]">
                {studentSubmissions.map((sub) => {
                  const ex = examsById.get(sub.examId);
                  const s10 = getSubmissionScore10(sub);
                  const effort = analyzeSubmissionEffort(sub, ex);
                  const isOfflineNoScore = String(sub.aiAnalysis || '').startsWith(
                    '[OFFLINE_CHECK_NO_SCORE]'
                  );
                  return (
                    <div
                      key={sub.id}
                      className="py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="font-semibold text-[#0D221D] truncate">
                          {ex?.title || sub.examTitle || 'Bài kiểm tra'}
                        </div>
                        <div className="text-[11px] text-[#597169] flex flex-wrap items-center gap-2">
                          <span>
                            {sub.status === 'pending_essay' ? 'Chờ chấm tự luận' : 'Đã chấm'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            Thái độ:{' '}
                            <strong
                              className={
                                effort.level === 'perfunctory'
                                  ? 'text-[#B91C1C]'
                                  : effort.level === 'watch'
                                    ? 'text-[#B45309]'
                                    : 'text-[#0F6D4F]'
                              }
                            >
                              {effort.level === 'perfunctory'
                                ? 'Đối phó'
                                : effort.level === 'watch'
                                  ? 'Lưu ý'
                                  : 'Nghiêm túc'}
                            </strong>
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span
                          className={`font-mono font-bold tabular-nums ${
                            isOfflineNoScore
                              ? 'text-[#0F4C3F]'
                              : s10 >= 6.5
                                ? 'text-[#0F6D4F]'
                                : s10 >= 5
                                  ? 'text-[#B45309]'
                                  : 'text-[#B91C1C]'
                          }`}
                        >
                          {isOfflineNoScore ? 'Đã làm (ngoài HT)' : `${formatScore(s10)}/10`}
                        </span>
                        {onOpenSubmission && (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onOpenSubmission(sub.id);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#CEDCD6] bg-[#F8FAF9] hover:bg-[#EFF7F3] font-semibold text-[#0F4C3F] cursor-pointer"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>Xem bài</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
