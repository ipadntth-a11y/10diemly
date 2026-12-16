import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Minus,
  Repeat,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  generateTeacherLongitudinalFeedbackWithAi,
  type TeacherLongitudinalReportOutput,
} from '../services/geminiService';
import { formatScore } from '../utils/formatters';
import type {
  ScoreTrendStatus,
  StudentLongitudinalAnalysis,
} from '../utils/longitudinalAnalytics';

interface LongitudinalStudentPanelProps {
  studentId: string;
  studentName: string;
  className: string;
  overallAvg10: number | null;
  classOverallAvg10: number | null;
  missingExamCount: number;
  analysis: StudentLongitudinalAnalysis;
  onOpenSubmission: (submissionId: string) => void;
  onOpenAiKeySettings?: () => void;
}

function trendBadgeStyle(status: ScoreTrendStatus): {
  bg: string;
  text: string;
  border: string;
  icon: typeof TrendingUp;
} {
  if (status === 'improving') {
    return {
      bg: 'bg-[#EFF7F3]',
      text: 'text-[#0F6D4F]',
      border: 'border-[#C5DDD3]',
      icon: TrendingUp,
    };
  }
  if (status === 'declining') {
    return {
      bg: 'bg-[#FEF2F2]',
      text: 'text-[#B91C1C]',
      border: 'border-[#FECACA]',
      icon: TrendingDown,
    };
  }
  if (status === 'stagnant') {
    return {
      bg: 'bg-[#FFFBEB]',
      text: 'text-[#9A3412]',
      border: 'border-[#FDE68A]',
      icon: Minus,
    };
  }
  if (status === 'stable') {
    return {
      bg: 'bg-sky-50',
      text: 'text-sky-800',
      border: 'border-sky-200',
      icon: CheckCircle2,
    };
  }
  return {
    bg: 'bg-[#F8FAF9]',
    text: 'text-[#597169]',
    border: 'border-[#DAE5E0]',
    icon: Minus,
  };
}

export function LongitudinalStudentPanel({
  studentId,
  studentName,
  className,
  overallAvg10,
  classOverallAvg10,
  missingExamCount,
  analysis,
  onOpenSubmission,
  onOpenAiKeySettings,
}: LongitudinalStudentPanelProps) {
  const { timeline, trendStatus, trendLabel, trendDetail, regressedSkills, recurringMistakes } =
    analysis;

  const [selectedPointIdx, setSelectedPointIdx] = useState<number>(() =>
    Math.max(0, timeline.length - 1)
  );
  const [aiReportsByStudent, setAiReportsByStudent] = useState<
    Record<string, TeacherLongitudinalReportOutput>
  >({});
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [copiedMessage, setCopiedMessage] = useState(false);

  const reportCacheKey = `${studentId}::${timeline.length}::${
    timeline[timeline.length - 1]?.submissionId || 'none'
  }`;
  const currentAiReport = aiReportsByStudent[reportCacheKey] || null;

  useEffect(() => {
    setSelectedPointIdx(Math.max(0, timeline.length - 1));
    setAiError(null);
    setCopiedMessage(false);
  }, [studentId, timeline.length]);

  const activePoint = timeline[selectedPointIdx] || timeline[timeline.length - 1] || null;
  const trendStyle = trendBadgeStyle(trendStatus);
  const TrendIcon = trendStyle.icon;

  // SVG Chart geometry
  const svgW = 680;
  const svgH = 225;
  const padL = 40;
  const padR = 26;
  const padT = 24;
  const padB = 42;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const getX = (idx: number, total: number) => {
    if (total <= 1) return padL + plotW / 2;
    return padL + (idx / (total - 1)) * plotW;
  };
  const getY = (score10: number) => {
    const clamped = Math.max(0, Math.min(10, score10));
    return padT + plotH - (clamped / 10) * plotH;
  };

  const studentPolylinePoints = timeline
    .map((pt, i) => `${getX(i, timeline.length).toFixed(1)},${getY(pt.score10).toFixed(1)}`)
    .join(' ');

  const studentAreaPath =
    timeline.length >= 2
      ? `M ${getX(0, timeline.length).toFixed(1)},${(padT + plotH).toFixed(1)} ` +
        timeline
          .map((pt, i) => `L ${getX(i, timeline.length).toFixed(1)},${getY(pt.score10).toFixed(1)}`)
          .join(' ') +
        ` L ${getX(timeline.length - 1, timeline.length).toFixed(1)},${(padT + plotH).toFixed(1)} Z`
      : '';

  const classAvgSegments = timeline
    .map((pt, i) =>
      pt.classAvg10 !== null
        ? `${getX(i, timeline.length).toFixed(1)},${getY(pt.classAvg10).toFixed(1)}`
        : null
    )
    .filter((v): v is string => v !== null);

  const handleGenerateAiReport = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const output = await generateTeacherLongitudinalFeedbackWithAi({
        studentName,
        className,
        overallAvg10,
        classOverallAvg10,
        trendLabel,
        trendDetail,
        timeline: timeline.map((p) => ({
          examTitle: p.examTitle,
          dateLabel: p.dateLabel,
          score10: p.score10,
          classAvg10: p.classAvg10,
        })),
        regressedSkills: regressedSkills.map((r) => ({
          skillTag: r.skillTag,
          previousExamTitle: r.previousExamTitle,
          latestExamTitle: r.latestExamTitle,
          previousScoreLabel: r.previousScoreLabel,
          latestScoreLabel: r.latestScoreLabel,
        })),
        recurringMistakes: recurringMistakes.map((m) => ({
          label: m.label,
          occurrenceCount: m.occurrenceCount,
          latestFeedbackSnippet: m.latestFeedbackSnippet,
        })),
        missingExamCount,
      });
      setAiReportsByStudent((prev) => ({
        ...prev,
        [reportCacheKey]: output,
      }));
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : 'Không thể tạo nhận xét tổng hợp tiến bộ bằng AI.'
      );
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* 1. Score Trend Header & Interactive Line Chart */}
      <div className="bg-white border border-[#DAE5E0] rounded-2xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0F4C3F]">
              Theo dõi tiến bộ theo chiều dọc · {timeline.length} bài đã nộp
            </div>
            <h3 className="font-serif text-lg font-semibold text-[#0D221D] mt-0.5">
              Xu hướng điểm số qua chuỗi bài kiểm tra
            </h3>
            <p className="text-xs text-[#4A615A] mt-0.5">{trendDetail}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start md:self-center">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold ${trendStyle.bg} ${trendStyle.text} ${trendStyle.border}`}
            >
              <TrendIcon className="w-3.5 h-3.5" />
              <span>Xu hướng: {trendLabel}</span>
              {analysis.deltaLatestVsPrior !== null && (
                <span className="font-mono tabular-nums ml-0.5">
                  ({analysis.deltaLatestVsPrior >= 0 ? '+' : ''}
                  {analysis.deltaLatestVsPrior.toFixed(2)}đ)
                </span>
              )}
            </span>
          </div>
        </div>

        {timeline.length === 0 ? (
          <div className="p-6 rounded-xl bg-[#F8FAF9] border border-[#E2EAE6] text-center text-xs text-[#597169]">
            Học sinh chưa có bài nộp nào để vẽ biểu đồ tiến bộ theo thời gian.
          </div>
        ) : (
          <div className="space-y-3">
            {/* Legend */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#4A615A]">
              <div className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-[#0F4C3F] inline-block" />
                  <span>Điểm của {studentName.split(' ').slice(-1)[0]}</span>
                </span>
                {classAvgSegments.length >= 2 && (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 border-t border-dashed border-slate-400 inline-block" />
                    <span>Trung bình lớp</span>
                  </span>
                )}
              </div>
              <span className="text-[#597169]">
                Bấm vào điểm tròn trên biểu đồ để xem chi tiết từng bài
              </span>
            </div>

            {/* Responsive SVG Line Chart */}
            <div className="w-full overflow-x-auto">
              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                className="w-full min-w-[460px] h-56 select-none"
                role="img"
                aria-label={`Biểu đồ đường điểm số theo thời gian của ${studentName}`}
              >
                <defs>
                  <linearGradient id={`scoreArea_${studentId}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0F4C3F" stopOpacity="0.18" />
                    <stop offset="100%" stopColor="#0F4C3F" stopOpacity="0.01" />
                  </linearGradient>
                </defs>

                {/* Y-axis horizontal gridlines */}
                {[0, 2.5, 5, 7.5, 10].map((tick) => {
                  const y = getY(tick);
                  return (
                    <g key={tick}>
                      <line
                        x1={padL}
                        y1={y}
                        x2={svgW - padR}
                        y2={y}
                        stroke={tick === 5 ? '#E2C984' : '#E6EEEA'}
                        strokeDasharray={tick === 0 ? undefined : '4 4'}
                        strokeWidth={1}
                      />
                      <text
                        x={padL - 8}
                        y={y + 3.5}
                        textAnchor="end"
                        className="fill-[#597169] text-[10px] font-mono"
                      >
                        {tick % 1 === 0 ? tick : tick.toFixed(1)}
                      </text>
                    </g>
                  );
                })}

                {/* Area under student curve */}
                {studentAreaPath && (
                  <path d={studentAreaPath} fill={`url(#scoreArea_${studentId})`} />
                )}

                {/* Class average dashed line */}
                {classAvgSegments.length >= 2 && (
                  <polyline
                    fill="none"
                    stroke="#94A3B8"
                    strokeWidth={1.75}
                    strokeDasharray="5 4"
                    points={classAvgSegments.join(' ')}
                  />
                )}

                {/* Student main score line */}
                {timeline.length >= 2 && (
                  <polyline
                    fill="none"
                    stroke="#0F4C3F"
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={studentPolylinePoints}
                  />
                )}

                {/* Data nodes */}
                {timeline.map((pt, idx) => {
                  const cx = getX(idx, timeline.length);
                  const cy = getY(pt.score10);
                  const isActive = idx === selectedPointIdx;
                  const nodeFill =
                    pt.status === 'pending_essay'
                      ? '#D97706'
                      : pt.score10 >= 8
                        ? '#0F6D4F'
                        : pt.score10 >= 5
                          ? '#0F4C3F'
                          : '#DC2626';
                  const shortTitle =
                    pt.examTitle.length > 14
                      ? `${pt.examTitle.slice(0, 12)}…`
                      : pt.examTitle;

                  return (
                    <g
                      key={pt.submissionId}
                      onClick={() => setSelectedPointIdx(idx)}
                      className="cursor-pointer"
                    >
                      {isActive && (
                        <circle
                          cx={cx}
                          cy={cy}
                          r={10}
                          fill={nodeFill}
                          fillOpacity={0.14}
                        />
                      )}
                      <circle
                        cx={cx}
                        cy={cy}
                        r={isActive ? 6 : 4.5}
                        fill="#FFFFFF"
                        stroke={nodeFill}
                        strokeWidth={isActive ? 3 : 2.25}
                      />
                      <text
                        x={cx}
                        y={Math.max(12, cy - 10)}
                        textAnchor="middle"
                        className={`text-[10.5px] font-mono font-bold ${
                          isActive ? 'fill-[#0D221D]' : 'fill-[#3A524A]'
                        }`}
                      >
                        {formatScore(pt.score10)}
                      </text>
                      <text
                        x={cx}
                        y={svgH - 20}
                        textAnchor="middle"
                        className="fill-[#597169] text-[9.5px]"
                      >
                        {pt.dateLabel}
                      </text>
                      {timeline.length <= 8 && (
                        <text
                          x={cx}
                          y={svgH - 7}
                          textAnchor="middle"
                          className="fill-[#698078] text-[8.5px]"
                        >
                          {shortTitle}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Selected attempt detail bar */}
            {activePoint && (
              <div className="p-3 rounded-xl bg-[#F8FAF9] border border-[#DAE5E0] flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="space-y-0.5 min-w-0">
                  <div className="font-semibold text-[#0D221D] truncate">
                    Bài #{timeline.indexOf(activePoint) + 1}: {activePoint.examTitle}
                  </div>
                  <div className="text-[#4A615A] tabular-nums">
                    Ngày nộp: <strong>{activePoint.dateLabel}</strong> · Điểm đạt được:{' '}
                    <strong className="text-[#0F4C3F] font-mono">
                      {formatScore(activePoint.score10)}/10
                    </strong>
                    {activePoint.classAvg10 !== null && (
                      <>
                        {' '}
                        · TB lớp:{' '}
                        <strong className="font-mono">
                          {formatScore(activePoint.classAvg10)}
                        </strong>
                      </>
                    )}
                    {activePoint.status === 'pending_essay' && (
                      <span className="text-amber-700 font-semibold"> · Đang chờ AI chấm tự luận</span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenSubmission(activePoint.submissionId)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CEDCD6] bg-white text-[#0F4C3F] font-semibold hover:bg-[#EFF7F3] shrink-0 cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Xem chi tiết bài làm</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 2. Regression Warnings ("Hôm trước làm được – Hôm nay lại sai") & Chronic Mistakes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Regression Alerts */}
        <div
          className={`rounded-2xl border p-5 space-y-3 ${
            regressedSkills.length > 0
              ? 'bg-[#FFF7ED] border-[#FDBA74]'
              : 'bg-white border-[#DAE5E0]'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              {regressedSkills.length > 0 ? (
                <AlertTriangle className="w-4 h-4 text-[#EA580C] shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-[#0F6D4F] shrink-0" />
              )}
              <h4
                className={`font-serif text-base font-semibold ${
                  regressedSkills.length > 0 ? 'text-[#9A3412]' : 'text-[#0D221D]'
                }`}
              >
                Cảnh báo “Hôm trước làm được – Hôm nay lại sai”
              </h4>
            </div>
            {regressedSkills.length > 0 && (
              <span className="text-xs font-mono font-bold text-[#C2410C] tabular-nums shrink-0">
                {regressedSkills.length} kỹ năng tái sai
              </span>
            )}
          </div>

          {regressedSkills.length === 0 ? (
            <p className="text-xs text-[#4A615A] leading-relaxed">
              Chưa ghi nhận kỹ năng/dạng bài nào bị tái sai (từng làm đúng ở đề trước nhưng sai ở lần gần nhất).
              <span className="block text-[11px] text-[#698078] mt-1">
                Mẹo: Gắn thẻ Dạng bài cho câu hỏi trong đề thi để hệ thống đối chiếu chéo chính xác giữa các bài kiểm tra.
              </span>
            </p>
          ) : (
            <div className="space-y-2.5">
              {regressedSkills.map((item) => (
                <div
                  key={item.skillKey}
                  className="p-3 rounded-xl bg-white/90 border border-[#FED7AA] space-y-1 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#9A3412]">{item.skillTag}</span>
                    <span className="text-[11px] font-mono font-semibold text-[#C2410C] tabular-nums">
                      {item.previousScoreLabel} → {item.latestScoreLabel}
                    </span>
                  </div>
                  <div className="text-[11.5px] text-[#431407] leading-relaxed">
                    <span className="text-[#0F6D4F] font-medium">Trước đó đúng</span> ở{' '}
                    <strong>{item.previousExamTitle}</strong> ({item.previousDateLabel}), nhưng{' '}
                    <span className="text-[#B91C1C] font-medium">làm sai lại</span> ở{' '}
                    <strong>{item.latestExamTitle}</strong> ({item.latestDateLabel}
                    {item.latestQuestionIndices.length > 0
                      ? ` · Câu ${item.latestQuestionIndices.join(', ')}`
                      : ''}
                    ).
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Chronic Recurring Mistakes (>= 2 times) */}
        <div className="bg-white border border-[#DAE5E0] rounded-2xl p-5 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <Repeat
                className={`w-4 h-4 shrink-0 ${
                  recurringMistakes.length > 0 ? 'text-[#B91C1C]' : 'text-[#0F6D4F]'
                }`}
              />
              <h4 className="font-serif text-base font-semibold text-[#0D221D]">
                Lỗi cố hữu lặp lại (≥ 2 lần qua các bài)
              </h4>
            </div>
            {recurringMistakes.length > 0 && (
              <span className="text-xs font-mono font-bold text-[#B91C1C] tabular-nums shrink-0">
                {recurringMistakes.length} lỗi lặp
              </span>
            )}
          </div>

          {recurringMistakes.length === 0 ? (
            <p className="text-xs text-[#4A615A] leading-relaxed">
              Không phát hiện dạng bài hay lỗi trình bày tự luận nào bị lặp lại từ 2 lần trở lên qua chuỗi bài nộp.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {recurringMistakes.map((mistake) => (
                <div
                  key={mistake.id}
                  className="p-3 rounded-xl bg-[#FEF2F2]/60 border border-[#FECACA] space-y-1 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#7F1D1D]">{mistake.label}</span>
                    <span className="text-[11px] font-mono font-bold text-[#B91C1C] tabular-nums shrink-0">
                      Sai {mistake.occurrenceCount} lần
                    </span>
                  </div>
                  <div className="text-[11px] text-[#597169]">
                    {mistake.kind === 'ai_feedback'
                      ? 'Từ nhận xét chấm tự luận/AI'
                      : 'Dạng bài sai lặp lại'}{' '}
                    · Xuất hiện tại: {mistake.examTitles.join(' · ')}
                  </div>
                  {mistake.latestFeedbackSnippet && (
                    <div className="text-[11.5px] text-[#3A524A] bg-white/80 rounded-lg px-2.5 py-1.5 border border-[#FECACA]/70 italic">
                      “{mistake.latestFeedbackSnippet}”
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 3. Teacher AI Longitudinal Summary Generator */}
      <div className="bg-gradient-to-br from-[#F8FAF9] to-[#FDF8EB]/70 border border-[#DAE5E0] rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8A630D]">
              Báo cáo sư phạm hỗ trợ giáo viên
            </div>
            <h4 className="font-serif text-base font-semibold text-[#0D221D]">
              AI tổng hợp nhận xét quá trình tiến bộ của {studentName}
            </h4>
          </div>
          <button
            type="button"
            disabled={aiLoading || timeline.length === 0}
            onClick={handleGenerateAiReport}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F4C3F] text-white text-xs font-semibold hover:bg-[#0A362C] disabled:opacity-55 cursor-pointer shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#E5C665]" />
            <span>
              {aiLoading
                ? 'AI đang tổng hợp chuỗi bài...'
                : currentAiReport
                  ? 'Tạo lại nhận xét AI'
                  : 'AI viết nhận xét tổng hợp tiến bộ'}
            </span>
          </button>
        </div>

        {aiError && (
          <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C] flex flex-wrap items-center justify-between gap-2">
            <span>{aiError}</span>
            {onOpenAiKeySettings && (
              <button
                type="button"
                onClick={onOpenAiKeySettings}
                className="px-2.5 py-1 rounded-lg border border-[#FECACA] bg-white font-semibold text-[#B91C1C] hover:bg-rose-50 cursor-pointer"
              >
                Cài đặt khóa AI
              </button>
            )}
          </div>
        )}

        {currentAiReport && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
            <div className="p-3.5 rounded-xl bg-white border border-[#DAE5E0] space-y-1">
              <div className="font-bold text-[#0F4C3F]">1. Tổng quan phong độ</div>
              <p className="text-[#0D221D] leading-relaxed">{currentAiReport.summary}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-white border border-[#DAE5E0] space-y-1">
              <div className="font-bold text-[#0F4C3F]">2. Chẩn đoán xu hướng điểm</div>
              <p className="text-[#0D221D] leading-relaxed">{currentAiReport.trendDiagnosis}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-white border border-[#DAE5E0] space-y-1">
              <div className="font-bold text-[#9A3412]">3. Kiến thức tái sai &amp; lỗi cố hữu</div>
              <p className="text-[#0D221D] leading-relaxed">{currentAiReport.regressionAnalysis}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-white border border-[#DAE5E0] space-y-1">
              <div className="font-bold text-[#0F4C3F]">4. Đề xuất kèm cặp tuần tới</div>
              <p className="text-[#0D221D] leading-relaxed">{currentAiReport.remedialActions}</p>
            </div>

            {currentAiReport.teacherMessageToStudent && (
              <div className="md:col-span-2 p-3.5 rounded-xl bg-[#EFF7F3] border border-[#C5DDD3] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#0A362C]">
                    Lời nhắn gợi ý gửi học sinh / phụ huynh
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(currentAiReport.teacherMessageToStudent);
                      setCopiedMessage(true);
                      window.setTimeout(() => setCopiedMessage(false), 2000);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#C5DDD3] bg-white text-[11px] font-semibold text-[#0F4C3F] hover:bg-[#F8FAF9] cursor-pointer"
                  >
                    {copiedMessage ? (
                      <>
                        <Check className="w-3 h-3 text-[#0F6D4F]" />
                        <span>Đã chép</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Sao chép lời nhắn</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-[#0D221D] leading-relaxed">
                  {currentAiReport.teacherMessageToStudent}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
