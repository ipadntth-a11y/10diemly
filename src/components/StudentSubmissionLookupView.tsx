import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Eye,
  EyeOff,
  FileText,
  HelpCircle,
  KeyRound,
  Loader2,
  Lock,
  RefreshCw,
  Search,
  Sparkles,
  Users,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  extractFriendlyFirestoreError,
  fetchSubmissionsForRosterStudent,
  listOpenClassRosters,
  lookupClassRosterByJoinCode,
  normalizeJoinCode,
  requestStudentPinResetInRoster,
} from '../services/firestoreService';
import type {
  ClassRoster,
  ClassRosterEntry,
  Exam,
  StudentReviewSummary,
  Submission,
} from '../types';
import { formatDurationMMSS, formatScore, formatTimestamp } from '../utils/formatters';
import {
  computeSubmissionScoreBreakdown,
  isValidFourDigitPin,
  normalizeFourDigitPin,
  verifyStudentPin,
} from '../utils/studentPin';
import { MathText } from './MathText';

interface StudentSubmissionLookupViewProps {
  examsById: Map<string, Exam>;
  initialRoster?: ClassRoster | null;
  initialEntry?: ClassRosterEntry | null;
  onBackToExamSetup: () => void;
}

export function StudentSubmissionLookupView({
  examsById,
  initialRoster = null,
  initialEntry = null,
  onBackToExamSetup,
}: StudentSubmissionLookupViewProps) {
  const [rosters, setRosters] = useState<ClassRoster[]>(() =>
    initialRoster ? [initialRoster] : []
  );
  const [loadingRosters, setLoadingRosters] = useState(true);
  const [selectedJoinCode, setSelectedJoinCode] = useState<string>(
    initialRoster?.joinCode || ''
  );
  const [joinCodeSearchInput, setJoinCodeSearchInput] = useState('');
  const [lookingUpJoinCode, setLookingUpJoinCode] = useState(false);

  const [studentSearch, setStudentSearch] = useState('');
  const [selectedEntryId, setSelectedEntryId] = useState<string>(
    initialEntry?.id || ''
  );
  const [pinInput, setPinInput] = useState('');
  const [showPin, setShowPin] = useState(false);

  const [authError, setAuthError] = useState<string | null>(null);
  const [resetNotice, setResetNotice] = useState<string | null>(null);
  const [requestingReset, setRequestingReset] = useState(false);
  const [verifying, setVerifying] = useState(false);

  // Verified session state
  const [verifiedContext, setVerifiedContext] = useState<{
    roster: ClassRoster;
    entry: ClassRosterEntry;
  } | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [journalReviewsBySubId, setJournalReviewsBySubId] = useState<
    Map<string, StudentReviewSummary>
  >(new Map());
  const [loadingSubmissions, setLoadingSubmissions] = useState(false);
  const [expandedSubIds, setExpandedSubIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let active = true;
    const loadRosters = async () => {
      setLoadingRosters(true);
      try {
        const list = await listOpenClassRosters();
        if (!active) return;
        const merged = [...list];
        if (
          initialRoster &&
          !merged.some(
            (r) =>
              normalizeJoinCode(r.joinCode) ===
              normalizeJoinCode(initialRoster.joinCode)
          )
        ) {
          merged.unshift(initialRoster);
        }
        setRosters(merged);
        if (!selectedJoinCode && merged.length > 0) {
          setSelectedJoinCode(initialRoster?.joinCode || merged[0].joinCode);
        }
      } finally {
        if (active) setLoadingRosters(false);
      }
    };
    void loadRosters();
    return () => {
      active = false;
    };
  }, [initialRoster]);

  useEffect(() => {
    if (initialRoster?.joinCode) {
      setSelectedJoinCode(initialRoster.joinCode);
    }
    if (initialEntry?.id) {
      setSelectedEntryId(initialEntry.id);
    }
  }, [initialRoster?.joinCode, initialEntry?.id]);

  const selectedRoster = useMemo(
    () =>
      rosters.find(
        (r) =>
          normalizeJoinCode(r.joinCode) === normalizeJoinCode(selectedJoinCode)
      ) || null,
    [rosters, selectedJoinCode]
  );

  const filteredEntries = useMemo(() => {
    if (!selectedRoster) return [];
    const q = studentSearch.trim().toLowerCase();
    if (!q) return selectedRoster.studentEntries;
    return selectedRoster.studentEntries.filter(
      (s) =>
        s.fullName.toLowerCase().includes(q) ||
        (s.studentCode || '').toLowerCase().includes(q)
    );
  }, [selectedRoster, studentSearch]);

  const selectedEntry = useMemo(
    () =>
      selectedRoster?.studentEntries.find((e) => e.id === selectedEntryId) ||
      null,
    [selectedRoster, selectedEntryId]
  );

  const handleFindByJoinCode = async () => {
    const clean = normalizeJoinCode(joinCodeSearchInput);
    if (clean.length < 3) {
      setAuthError('Vui lòng nhập mã lớp hợp lệ (tối thiểu 3 ký tự).');
      return;
    }
    setLookingUpJoinCode(true);
    setAuthError(null);
    try {
      const hit = await lookupClassRosterByJoinCode(clean);
      if (!hit) {
        setAuthError(`Không tìm thấy lớp có mã "${clean}".`);
        return;
      }
      setRosters((prev) => {
        const idx = prev.findIndex(
          (r) => normalizeJoinCode(r.joinCode) === normalizeJoinCode(hit.joinCode)
        );
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = hit;
          return next;
        }
        return [hit, ...prev];
      });
      setSelectedJoinCode(hit.joinCode);
      setSelectedEntryId('');
      setJoinCodeSearchInput('');
    } finally {
      setLookingUpJoinCode(false);
    }
  };

  const loadStudentSubmissions = async (
    roster: ClassRoster,
    entry: ClassRosterEntry
  ) => {
    setLoadingSubmissions(true);
    try {
      const res = await fetchSubmissionsForRosterStudent({ roster, entry });
      setSubmissions(res.submissions);
      setJournalReviewsBySubId(res.journalReviewsBySubId);
      if (res.submissions.length > 0) {
        setExpandedSubIds({ [res.submissions[0].id]: true });
      }
    } finally {
      setLoadingSubmissions(false);
    }
  };

  const handleVerifyAndLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setResetNotice(null);

    if (!selectedRoster) {
      setAuthError('Vui lòng chọn lớp của bạn.');
      return;
    }
    if (!selectedEntry) {
      setAuthError('Vui lòng chọn đúng họ và tên của bạn trong lớp.');
      return;
    }

    const cleanPin = normalizeFourDigitPin(pinInput);
    if (!isValidFourDigitPin(cleanPin)) {
      setAuthError('Mã PIN phải gồm đúng 4 chữ số (ví dụ: 1234).');
      return;
    }

    setVerifying(true);
    try {
      // Refresh latest roster from Firestore so PIN changes/resets by teacher apply immediately
      const freshRoster =
        (await lookupClassRosterByJoinCode(selectedRoster.joinCode)) ||
        selectedRoster;
      setRosters((prev) =>
        prev.map((r) =>
          normalizeJoinCode(r.joinCode) ===
          normalizeJoinCode(freshRoster.joinCode)
            ? freshRoster
            : r
        )
      );
      const freshEntry =
        freshRoster.studentEntries.find((item) => item.id === selectedEntry.id) ||
        selectedEntry;

      if (!freshEntry.pinHash) {
        setAuthError(
          `Học sinh "${freshEntry.fullName}" chưa đặt mã PIN 4 số (hoặc mã PIN vừa được giáo viên xoá để đặt lại). Mã PIN được tạo ở lần nộp bài đầu tiên.`
        );
        return;
      }

      const ok = await verifyStudentPin(
        cleanPin,
        freshEntry.pinHash,
        `${freshRoster.joinCode}:${freshEntry.id}`
      );
      if (!ok) {
        setAuthError(
          'Mã PIN không chính xác. Vui lòng kiểm tra lại hoặc bấm "Quên mã PIN" để báo giáo viên đặt lại.'
        );
        return;
      }

      setVerifiedContext({ roster: freshRoster, entry: freshEntry });
      setPinInput('');
      await loadStudentSubmissions(freshRoster, freshEntry);
    } catch (err) {
      setAuthError(extractFriendlyFirestoreError(err));
    } finally {
      setVerifying(false);
    }
  };

  const handleForgotPin = async () => {
    setAuthError(null);
    setResetNotice(null);

    if (!selectedRoster || !selectedEntry) {
      setAuthError(
        'Vui lòng chọn Lớp và Họ và tên của bạn trước khi bấm "Quên mã PIN".'
      );
      return;
    }

    setRequestingReset(true);
    try {
      const updatedRoster = await requestStudentPinResetInRoster({
        joinCode: selectedRoster.joinCode,
        entryId: selectedEntry.id,
        studentCode: selectedEntry.studentCode,
        studentName: selectedEntry.fullName,
      });
      if (updatedRoster) {
        setRosters((prev) =>
          prev.map((r) =>
            normalizeJoinCode(r.joinCode) ===
            normalizeJoinCode(updatedRoster.joinCode)
              ? updatedRoster
              : r
          )
        );
      }
      setResetNotice(
        `Đã gửi yêu cầu đặt lại mã PIN cho "${selectedEntry.fullName}" tới giáo viên lớp ${selectedRoster.className}. Khi thầy/cô đặt lại xong trong Cổng giáo viên, bạn có thể đặt PIN mới hoặc dùng PIN mới được cấp.`
      );
    } catch (err) {
      setAuthError(extractFriendlyFirestoreError(err));
    } finally {
      setRequestingReset(false);
    }
  };

  const summaryStats = useMemo(() => {
    if (submissions.length === 0) {
      return { count: 0, avgScore10: 0, aiGradedCount: 0 };
    }
    let totalScore10 = 0;
    let aiGradedCount = 0;
    submissions.forEach((s) => {
      const b = computeSubmissionScoreBreakdown(s, examsById.get(s.examId));
      totalScore10 += b.score10;
      const hasAi =
        Boolean(s.aiAnalysis) ||
        Boolean(journalReviewsBySubId.get(s.id)) ||
        (s.answers || []).some((a) => Boolean(a.aiFeedback));
      if (hasAi) aiGradedCount += 1;
    });
    return {
      count: submissions.length,
      avgScore10: Number((totalScore10 / submissions.length).toFixed(2)),
      aiGradedCount,
    };
  }, [submissions, examsById, journalReviewsBySubId]);

  if (verifiedContext) {
    const { roster, entry } = verifiedContext;
    return (
      <div className="max-w-4xl mx-auto space-y-5">
        <div className="bg-white border border-indigo-100 rounded-2xl p-5 sm:p-6 shadow-[0_8px_24px_rgba(79,70,229,0.06)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs font-bold uppercase tracking-[0.08em] text-[#6D28D9]">
                Hồ sơ bài đã nộp (Đã xác thực PIN)
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#1E1B4B]">
                {entry.fullName}
              </h1>
              <p className="text-xs text-[#475569]">
                Lớp <strong className="text-[#1E1B4B]">{roster.className}</strong> ·{' '}
                {roster.subject}
                {entry.studentCode ? ` · Mã HS: ${entry.studentCode}` : ''}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={loadingSubmissions}
                onClick={() => void loadStudentSubmissions(roster, entry)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-indigo-200 bg-white text-xs font-bold text-[#4338CA] hover:bg-indigo-50 whitespace-nowrap cursor-pointer disabled:opacity-60"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${loadingSubmissions ? 'animate-spin' : ''}`}
                />
                <span>Làm mới</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setVerifiedContext(null);
                  setSubmissions([]);
                  setAuthError(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-indigo-200 bg-[#F5F7FF] text-xs font-bold text-[#1E1B4B] hover:bg-indigo-100 whitespace-nowrap cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5 text-[#5B21B6]" />
                <span>Đổi học sinh / Khoá lại</span>
              </button>
              <button
                type="button"
                onClick={onBackToExamSetup}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white text-xs font-bold hover:opacity-95 whitespace-nowrap cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Quay lại làm bài</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-indigo-100 tabular-nums">
            <div className="p-3.5 rounded-xl bg-[#F5F7FF] border border-indigo-100">
              <div className="text-[11px] font-semibold text-[#475569]">
                Số bài đã nộp
              </div>
              <div className="text-xl font-extrabold text-[#1E1B4B] mt-0.5">
                {summaryStats.count} bài
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-[#F5F7FF] border border-indigo-100">
              <div className="text-[11px] font-semibold text-[#475569]">
                Điểm trung bình (thang 10)
              </div>
              <div className="text-xl font-extrabold text-[#4338CA] mt-0.5">
                {summaryStats.count > 0
                  ? `${summaryStats.avgScore10.toFixed(2)}/10`
                  : '—'}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-[#F5F7FF] border border-indigo-100">
              <div className="text-[11px] font-semibold text-[#475569]">
                Bài có nhận xét chi tiết AI
              </div>
              <div className="text-xl font-extrabold text-[#047857] mt-0.5">
                {summaryStats.aiGradedCount} bài
              </div>
            </div>
          </div>
        </div>

        {loadingSubmissions ? (
          <div className="bg-white border border-indigo-100 rounded-2xl p-10 text-center space-y-2">
            <Loader2 className="w-6 h-6 animate-spin text-[#5B21B6] mx-auto" />
            <div className="text-sm font-semibold text-[#1E1B4B]">
              Đang tải danh sách bài đã nộp &amp; nhận xét AI...
            </div>
          </div>
        ) : submissions.length === 0 ? (
          <div className="bg-white border border-indigo-100 rounded-2xl p-10 text-center space-y-3">
            <FileText className="w-8 h-8 text-[#6366F1] mx-auto" />
            <h2 className="text-lg font-extrabold text-[#1E1B4B]">
              Chưa tìm thấy bài đã nộp nào
            </h2>
            <p className="text-sm text-[#475569] max-w-md mx-auto">
              Bạn chưa có bài kiểm tra nào được lưu cho tên{' '}
              <strong>{entry.fullName}</strong> ở Lớp{' '}
              <strong>{roster.className}</strong>.
            </p>
            <button
              type="button"
              onClick={onBackToExamSetup}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white text-xs font-bold hover:opacity-95 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Làm bài kiểm tra ngay</span>
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {submissions.map((sub) => {
              const exam = examsById.get(sub.examId);
              const breakdown = computeSubmissionScoreBreakdown(sub, exam);
              const journalAi = journalReviewsBySubId.get(sub.id);
              const isExpanded = Boolean(expandedSubIds[sub.id]);
              const essayAnswers = (sub.answers || []).filter(
                (a) => a.type === 'essay'
              );
              const hasEssayFeedback = essayAnswers.some((a) =>
                Boolean(a.aiFeedback)
              );

              return (
                <article
                  key={sub.id}
                  className="bg-white border border-indigo-100 rounded-2xl p-5 sm:p-6 space-y-4 shadow-[0_6px_22px_rgba(79,70,229,0.05)]"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-indigo-100">
                    <div className="space-y-1">
                      <div className="text-xs font-semibold text-[#6D28D9]">
                        {sub.submittedAt
                          ? `Nộp lúc ${formatTimestamp(sub.submittedAt)}`
                          : 'Bài làm vừa nộp'}
                        {' · '}
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Clock className="w-3 h-3" />
                          {formatDurationMMSS(sub.durationSeconds)}
                        </span>
                      </div>
                      <h2 className="text-lg font-extrabold text-[#1E1B4B]">
                        {sub.examTitle || exam?.title || 'Đề kiểm tra Vật lí'}
                      </h2>
                      <div className="text-xs font-medium text-[#475569]">
                        Trạng thái:{' '}
                        <strong
                          className={
                            sub.status === 'graded'
                              ? 'text-[#047857]'
                              : 'text-[#B45309]'
                          }
                        >
                          {sub.status === 'graded'
                            ? 'Đã chấm hoàn tất'
                            : 'Đang chờ chấm tự luận'}
                        </strong>
                      </div>
                    </div>

                    <div className="text-left sm:text-right shrink-0 tabular-nums">
                      <div className="text-[11px] font-semibold text-[#475569]">
                        Tổng điểm quy đổi
                      </div>
                      <div className="text-2xl font-extrabold text-[#4338CA]">
                        {breakdown.score10.toFixed(2)}/10
                      </div>
                      <div className="text-xs text-[#475569]">
                        ({formatScore(breakdown.totalScore)}/
                        {formatScore(breakdown.maxScore)} điểm đề)
                      </div>
                    </div>
                  </div>

                  {/* Score Split: Trắc nghiệm vs Tự luận */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 tabular-nums">
                    <div className="p-3.5 rounded-xl bg-[#EEF2FF]/70 border border-indigo-100 space-y-1">
                      <div className="text-xs font-bold text-[#312E81]">
                        Điểm Trắc nghiệm &amp; Khách quan
                      </div>
                      {breakdown.objectiveCount > 0 || breakdown.objectiveMax > 0 ? (
                        <>
                          <div className="text-lg font-extrabold text-[#1E1B4B]">
                            {formatScore(breakdown.objectiveEarned)} /{' '}
                            {formatScore(breakdown.objectiveMax)} điểm
                          </div>
                          <div className="text-[11px] text-[#475569] flex flex-wrap gap-x-3 gap-y-0.5">
                            {breakdown.mcqMax > 0 && (
                              <span>
                                Nhiều lựa chọn: {formatScore(breakdown.mcqEarned)}/
                                {formatScore(breakdown.mcqMax)}
                              </span>
                            )}
                            {breakdown.tfMax > 0 && (
                              <span>
                                Đúng/Sai: {formatScore(breakdown.tfEarned)}/
                                {formatScore(breakdown.tfMax)}
                              </span>
                            )}
                            {breakdown.shortMax > 0 && (
                              <span>
                                Trả lời ngắn: {formatScore(breakdown.shortEarned)}/
                                {formatScore(breakdown.shortMax)}
                              </span>
                            )}
                          </div>
                        </>
                      ) : (
                        <div className="text-xs text-[#64748B]">
                          Đề không có câu trắc nghiệm
                        </div>
                      )}
                    </div>

                    <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-1">
                      <div className="text-xs font-bold text-[#92400E]">
                        Điểm Tự luận
                      </div>
                      {breakdown.hasEssay ? (
                        <>
                          <div className="text-lg font-extrabold text-[#1E1B4B]">
                            {formatScore(breakdown.essayEarned)} /{' '}
                            {formatScore(breakdown.essayMax)} điểm
                          </div>
                          <div className="text-[11px] text-[#78350F]">
                            {breakdown.essayPending && !hasEssayFeedback
                              ? 'Đang chờ giáo viên / AI chấm chi tiết'
                              : `${breakdown.essayCount} câu tự luận`}
                          </div>
                        </>
                      ) : (
                        <div className="text-xs text-[#78350F]">
                          Đề không có câu tự luận
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Overall AI & Teacher Feedback */}
                  {(sub.aiAnalysis || sub.teacherComment || journalAi) && (
                    <div className="space-y-2.5">
                      {sub.teacherComment && (
                        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 space-y-1">
                          <div className="font-bold text-[#047857]">
                            Nhận xét của Giáo viên
                          </div>
                          <MathText
                            text={sub.teacherComment}
                            className="whitespace-pre-line leading-relaxed"
                          />
                        </div>
                      )}

                      {sub.aiAnalysis && (
                        <div className="p-3.5 rounded-xl bg-[#F5F3FF] border border-violet-200 text-xs text-[#2E1065] space-y-1">
                          <div className="font-bold text-[#5B21B6] flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Phân tích &amp; nhận xét AI</span>
                          </div>
                          <MathText
                            text={sub.aiAnalysis}
                            className="whitespace-pre-line leading-relaxed"
                          />
                        </div>
                      )}

                      {journalAi && (
                        <div className="p-3.5 rounded-xl bg-[#F5F7FF] border border-indigo-200 text-xs text-[#1E1B4B] space-y-1.5">
                          <div className="font-bold text-[#4338CA] flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Tổng hợp AI sau bài làm</span>
                          </div>
                          {journalAi.overallComment && (
                            <p className="leading-relaxed">
                              {journalAi.overallComment}
                            </p>
                          )}
                          {journalAi.strengths && (
                            <p>
                              <strong className="text-[#047857]">
                                Điểm mạnh:{' '}
                              </strong>
                              {journalAi.strengths}
                            </p>
                          )}
                          {journalAi.weaknesses && (
                            <p>
                              <strong className="text-[#B45309]">
                                Cần cải thiện:{' '}
                              </strong>
                              {journalAi.weaknesses}
                            </p>
                          )}
                          {journalAi.studyPlan && (
                            <p>
                              <strong className="text-[#4338CA]">
                                Gợi ý ôn tập:{' '}
                              </strong>
                              {journalAi.studyPlan}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Per-question toggle (shows Essay AI feedback & MC details) */}
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedSubIds((prev) => ({
                          ...prev,
                          [sub.id]: !prev[sub.id],
                        }))
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-200 bg-[#F5F7FF] text-xs font-bold text-[#4338CA] hover:bg-indigo-100 cursor-pointer whitespace-nowrap"
                    >
                      {isExpanded ? (
                        <>
                          <ChevronUp className="w-3.5 h-3.5" />
                          <span>Ẩn chi tiết từng câu &amp; nhận xét AI</span>
                        </>
                      ) : (
                        <>
                          <ChevronDown className="w-3.5 h-3.5" />
                          <span>
                            Xem chi tiết {sub.answers?.length || 0} câu &amp; nhận
                            xét AI tự luận
                          </span>
                        </>
                      )}
                    </button>

                    {isExpanded && (
                      <div className="mt-3 space-y-2.5">
                        {(sub.answers || []).map((ans, idx) => {
                          const q =
                            exam?.questions.find(
                              (item) => item.id === ans.questionId
                            ) || exam?.questions[idx];
                          const qNumber = q?.index ?? idx + 1;
                          const typeLabel =
                            ans.type === 'mcq'
                              ? 'Trắc nghiệm'
                              : ans.type === 'true_false'
                                ? 'Đúng / Sai'
                                : ans.type === 'short_answer'
                                  ? 'Trả lời ngắn'
                                  : 'Tự luận';

                          const studentDisplay =
                            ans.type === 'mcq'
                              ? ans.selectedOption !== null &&
                                ans.selectedOption !== undefined
                                ? `Chọn ${String.fromCharCode(65 + ans.selectedOption)}`
                                : 'Bỏ trống'
                              : ans.type === 'true_false'
                                ? (ans.statementAnswers || [])
                                    .map(
                                      (v, sIdx) =>
                                        `${String.fromCharCode(97 + sIdx)}) ${v === true ? 'Đ' : v === false ? 'S' : '—'}`
                                    )
                                    .join(' · ') || 'Bỏ trống'
                                : ans.textAnswer?.trim() ||
                                  (ans.recognizedText?.trim()
                                    ? '(Nộp ảnh viết tay)'
                                    : 'Chưa có nội dung');

                          return (
                            <div
                              key={`${sub.id}_${ans.questionId}_${idx}`}
                              className="p-3.5 rounded-xl border border-indigo-100 bg-[#FAFBFD] space-y-2 text-xs"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-bold text-[#1E1B4B]">
                                  Câu {qNumber} · {typeLabel}
                                </span>
                                <span
                                  className={`font-mono font-bold tabular-nums ${
                                    ans.score >= ans.maxScore && ans.maxScore > 0
                                      ? 'text-[#047857]'
                                      : ans.score > 0
                                        ? 'text-[#B45309]'
                                        : 'text-[#B91C1C]'
                                  }`}
                                >
                                  {formatScore(ans.score)} /{' '}
                                  {formatScore(ans.maxScore)} điểm
                                </span>
                              </div>

                              {q?.prompt && (
                                <MathText
                                  text={q.prompt}
                                  className="text-[#334155] leading-relaxed"
                                />
                              )}

                              <div className="text-[#475569]">
                                <span className="font-semibold">Bài làm: </span>
                                <MathText text={studentDisplay} inline />
                              </div>

                              {ans.recognizedText && (
                                <div className="p-2.5 rounded-lg bg-white border border-indigo-100 text-[#334155] space-y-0.5">
                                  <div className="font-semibold text-[#4338CA]">
                                    AI đọc từ ảnh viết tay:
                                  </div>
                                  <MathText
                                    text={ans.recognizedText}
                                    className="whitespace-pre-line leading-relaxed"
                                  />
                                </div>
                              )}

                              {ans.aiBreakdown && ans.aiBreakdown.length > 0 && (
                                <div className="p-2.5 rounded-lg bg-white border border-indigo-100 space-y-1">
                                  <div className="font-semibold text-[#4338CA]">
                                    Chi tiết tiêu chí AI chấm:
                                  </div>
                                  {ans.aiBreakdown.map((b, bIdx) => (
                                    <div
                                      key={bIdx}
                                      className="flex items-start justify-between gap-2"
                                    >
                                      <div className="flex items-start gap-1.5 text-[#1E1B4B]">
                                        {b.met ? (
                                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                                        ) : (
                                          <XCircle className="w-3.5 h-3.5 text-[#DC2626] shrink-0 mt-0.5" />
                                        )}
                                        <MathText text={b.criterion} inline />
                                      </div>
                                      <span className="font-mono font-bold tabular-nums shrink-0">
                                        {b.score}/{b.maxScore}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              )}

                              {ans.aiFeedback && (
                                <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[#92400E]">
                                  <span className="font-bold">
                                    Nhận xét AI:{' '}
                                  </span>
                                  <MathText text={ans.aiFeedback} inline />
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white border border-indigo-100 rounded-2xl p-6 sm:p-8 space-y-6 shadow-[0_8px_28px_rgba(79,70,229,0.06)]">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-indigo-100">
          <div>
            <div className="text-xs font-bold tracking-[0.08em] text-[#6D28D9] uppercase">
              Tra cứu không cần đăng nhập Google
            </div>
            <h1 className="text-2xl font-extrabold text-[#1E1B4B] mt-1">
              Xem lại kết quả &amp; nhận xét AI
            </h1>
            <p className="text-sm text-[#475569] mt-1">
              Chọn Lớp, Họ tên của bạn và nhập Mã PIN 4 số đã đặt khi nộp bài để xem điểm trắc nghiệm, tự luận và nhận xét AI.
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToExamSetup}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-indigo-200 bg-[#F5F7FF] text-xs font-bold text-[#4338CA] hover:bg-indigo-100 whitespace-nowrap cursor-pointer self-start"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại làm bài</span>
          </button>
        </div>

        <form onSubmit={handleVerifyAndLookup} className="space-y-5">
          {/* Step 1: Select Class */}
          <div className="space-y-2">
            <label
              htmlFor="lookup-class-select"
              className="block text-xs font-bold text-[#1E1B4B]"
            >
              Bước 1: Chọn Lớp của bạn *
            </label>
            {loadingRosters && rosters.length === 0 ? (
              <div className="text-xs text-[#475569] flex items-center gap-2 py-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#5B21B6]" />
                <span>Đang tải danh sách lớp...</span>
              </div>
            ) : (
              <select
                id="lookup-class-select"
                value={selectedJoinCode}
                onChange={(e) => {
                  setSelectedJoinCode(e.target.value);
                  setSelectedEntryId('');
                  setAuthError(null);
                  setResetNotice(null);
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-indigo-200 bg-white text-sm text-[#1E1B4B] focus:outline-none focus:border-[#4F46E5]"
              >
                <option value="">-- Chọn lớp học --</option>
                {rosters.map((r) => (
                  <option key={r.joinCode} value={r.joinCode}>
                    Lớp {r.className} · {r.subject} (Mã: {r.joinCode})
                  </option>
                ))}
              </select>
            )}

            <div className="flex gap-2">
              <div className="relative flex-1">
                <Users className="w-3.5 h-3.5 text-[#6366F1] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={joinCodeSearchInput}
                  onChange={(e) => setJoinCodeSearchInput(e.target.value)}
                  placeholder="Hoặc nhập nhanh Mã lớp (VD: 10E1_2627)..."
                  className="w-full pl-8 pr-3 py-2 rounded-xl border border-indigo-200 bg-[#F5F7FF] text-xs font-mono uppercase text-[#1E1B4B] focus:outline-none focus:border-[#4F46E5]"
                />
              </div>
              <button
                type="button"
                disabled={lookingUpJoinCode}
                onClick={() => void handleFindByJoinCode()}
                className="px-3.5 py-2 rounded-xl border border-indigo-200 bg-white text-xs font-bold text-[#4338CA] hover:bg-indigo-50 whitespace-nowrap cursor-pointer disabled:opacity-60"
              >
                {lookingUpJoinCode ? 'Đang tìm...' : 'Tìm lớp'}
              </button>
            </div>
          </div>

          {/* Step 2: Select Student Name */}
          {selectedRoster && (
            <div className="space-y-2 p-4 rounded-2xl bg-[#F5F7FF] border border-indigo-100">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-bold text-[#1E1B4B]">
                  Bước 2: Chọn Họ và tên của bạn ({selectedRoster.studentEntries.length} HS) *
                </label>
                <div className="relative w-full sm:w-52">
                  <Search className="w-3.5 h-3.5 text-[#6366F1] absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    placeholder="Tìm tên hoặc mã HS..."
                    className="w-full pl-8 pr-2.5 py-1.5 rounded-lg border border-indigo-200 bg-white text-xs text-[#1E1B4B] focus:outline-none focus:border-[#4F46E5]"
                  />
                </div>
              </div>

              {filteredEntries.length === 0 ? (
                <div className="p-3 rounded-xl bg-white border border-indigo-100 text-xs text-[#475569] text-center">
                  Không tìm thấy học sinh phù hợp trong lớp {selectedRoster.className}.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-52 overflow-y-auto pr-1">
                  {filteredEntries.map((stu, idx) => {
                    const isPicked = selectedEntryId === stu.id;
                    return (
                      <button
                        key={stu.id}
                        type="button"
                        onClick={() => {
                          setSelectedEntryId(stu.id);
                          setAuthError(null);
                          setResetNotice(null);
                        }}
                        className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                          isPicked
                            ? 'bg-[#EDE9FE] border-[#6D28D9] ring-1 ring-[#6D28D9]/35'
                            : 'bg-white border-indigo-100 hover:border-indigo-300'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#1E1B4B] truncate">
                            {idx + 1}. {stu.fullName}
                          </div>
                          <div className="text-[11px] text-[#475569] flex items-center gap-1.5">
                            {stu.studentCode && (
                              <span className="font-mono text-[#5B21B6]">
                                {stu.studentCode}
                              </span>
                            )}
                            <span>·</span>
                            <span
                              className={
                                stu.pinHash
                                  ? 'text-[#047857] font-semibold'
                                  : 'text-[#64748B]'
                              }
                            >
                              {stu.pinHash ? 'Đã có PIN' : 'Chưa đặt PIN'}
                            </span>
                          </div>
                        </div>
                        {isPicked && (
                          <CheckCircle2 className="w-4 h-4 text-[#6D28D9] shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Step 3: Enter 4-digit PIN */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="lookup-pin-input"
                className="block text-xs font-bold text-[#1E1B4B]"
              >
                Bước 3: Nhập Mã PIN 4 chữ số *
              </label>
              <button
                type="button"
                disabled={requestingReset}
                onClick={() => void handleForgotPin()}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#B45309] hover:text-[#92400E] underline cursor-pointer disabled:opacity-60"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>
                  {requestingReset
                    ? 'Đang gửi yêu cầu...'
                    : 'Quên mã PIN? Báo giáo viên đặt lại'}
                </span>
              </button>
            </div>

            <div className="relative">
              <KeyRound className="w-4 h-4 text-[#6366F1] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="lookup-pin-input"
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                maxLength={4}
                autoComplete="off"
                value={pinInput}
                onChange={(e) => {
                  setPinInput(normalizeFourDigitPin(e.target.value));
                  if (authError) setAuthError(null);
                }}
                placeholder="Nhập 4 chữ số (VD: 1234)"
                className="w-full pl-10 pr-11 py-3 rounded-xl border border-indigo-200 bg-white text-base font-mono tracking-[0.35em] text-[#1E1B4B] tabular-nums focus:outline-none focus:border-[#4F46E5]"
              />
              <button
                type="button"
                onClick={() => setShowPin((prev) => !prev)}
                aria-label={showPin ? 'Ẩn mã PIN' : 'Hiện mã PIN'}
                className="p-1.5 rounded-lg text-[#64748B] hover:text-[#1E1B4B] absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
              >
                {showPin ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>

            {selectedEntry && !selectedEntry.pinHash && (
              <p className="text-[11px] text-[#B45309]">
                Lưu ý: <strong>{selectedEntry.fullName}</strong> chưa có mã PIN. Hãy nộp một bài làm để đặt mã PIN 4 số lần đầu.
              </p>
            )}
          </div>

          {authError && (
            <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C] flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          {resetNotice && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>{resetNotice}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={verifying}
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] hover:opacity-95 text-white text-sm font-extrabold transition-all disabled:opacity-60 cursor-pointer shadow-sm"
          >
            {verifying ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Đang xác thực mã PIN...</span>
              </>
            ) : (
              <>
                <Lock className="w-4 h-4" />
                <span>Xem kết quả &amp; nhận xét AI</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
