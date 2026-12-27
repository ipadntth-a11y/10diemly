import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Lock,
  ShieldCheck,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  findDiagnosticQuestionById,
  getDiagnosticQuestionsForTrack,
  getNodeAssessmentQuestions,
  getRemediationQuestionForWrongId,
} from '../data/curriculumTracks';
import type {
  CurriculumNode,
  CurriculumTrack,
  DiagnosticQuestionItem,
  StudentCompetencyTrack,
  XpProfile,
} from '../types';
import {
  clearRemediationItem,
  completeNodeCheckpoint,
  completeNodeMiniCheck,
  getNodeLockStates,
} from '../utils/competencyTrack';
import { gradeWorkbookQuestion, type WorkbookResponseInput } from '../utils/workbookGrading';
import { MathText } from './MathText';

interface CompetencyTrackPanelProps {
  track: CurriculumTrack;
  competency: StudentCompetencyTrack;
  xpProfile: XpProfile;
  onUpdateCompetency: (next: StudentCompetencyTrack, noticeText?: string) => Promise<void> | void;
  onSelectNodeForWorkbook?: (node: CurriculumNode) => void;
}

type ActiveModalState = {
  kind: 'remediation' | 'checkpoint' | 'mini_check';
  node: CurriculumNode;
  questions: DiagnosticQuestionItem[];
  targetWrongId?: string;
} | null;

export function CompetencyTrackPanel({
  track,
  competency,
  xpProfile,
  onUpdateCompetency,
  onSelectNodeForWorkbook,
}: CompetencyTrackPanelProps) {
  const [modal, setModal] = useState<ActiveModalState>(null);
  const [responses, setResponses] = useState<Record<string, WorkbookResponseInput>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const diagnosticQuestions = useMemo(
    () => getDiagnosticQuestionsForTrack(track.trackId),
    [track.trackId]
  );
  const questionNodeLookup = (qId: string) =>
    diagnosticQuestions.find((q) => q.id === qId)?.nodeId ||
    findDiagnosticQuestionById(track.trackId, qId)?.nodeId ||
    null;

  const lockStates = useMemo(
    () => getNodeLockStates(track, competency, questionNodeLookup),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [track, competency]
  );

  const openRemediation = (node: CurriculumNode, wrongId: string) => {
    const q = getRemediationQuestionForWrongId(track.trackId, wrongId);
    if (!q) return;
    setResponses({});
    setFeedback(null);
    setModal({ kind: 'remediation', node, questions: [q], targetWrongId: wrongId });
  };

  const openCheckpoint = (node: CurriculumNode, kind: 'checkpoint' | 'mini_check') => {
    const list = getNodeAssessmentQuestions(node.nodeId);
    const fallback = diagnosticQuestions.filter((q) => q.nodeId === node.nodeId);
    const qList = list.length > 0 ? list : fallback;
    if (qList.length === 0) return;
    setResponses({});
    setFeedback(null);
    setModal({ kind, node, questions: qList });
  };

  const scoreQuestionList = (questions: DiagnosticQuestionItem[]) => {
    let earned = 0;
    let max = 0;
    for (const q of questions) {
      const answerKey: string | boolean[] =
        q.type === 'DS'
          ? q.answerKey
              .split(/[|,;\s]+/)
              .map((p) => (p.includes(':') ? p.split(':').pop()!.trim() : p).toUpperCase())
              .filter(Boolean)
              .map((tok) => tok === 'Đ' || tok === 'D' || tok === 'TRUE')
          : q.answerKey;
      const g = gradeWorkbookQuestion(
        {
          id: q.id,
          grade: track.grade,
          semester: 'HK2',
          chapter: '',
          lesson: q.nodeId,
          type: q.type,
          page: 1,
          topic: q.nodeId,
          prompt: q.prompt,
          options: q.options,
          subQuestions: q.subQuestions?.map((s, idx) => ({
            id: (['a', 'b', 'c', 'd'][idx] || 'a') as 'a' | 'b' | 'c' | 'd',
            text: s.statement,
          })),
          answerKey,
          tolerance: q.tolerance,
          points: q.points,
        },
        responses[q.id] || {}
      );
      earned += g.earnedPoints;
      max += g.maxPoints;
    }
    return max > 0 ? Math.round((earned / max) * 100) : 0;
  };

  const handleSubmitModal = async () => {
    if (!modal) return;
    const scorePct = scoreQuestionList(modal.questions);

    if (modal.kind === 'remediation' && modal.targetWrongId) {
      if (scorePct >= 100) {
        const next = clearRemediationItem({
          track,
          competency,
          questionId: modal.targetWrongId,
          xpProfile,
        });
        await onUpdateCompetency(next, `Đã vá xong câu lỗi thuộc Nấc ${modal.node.order}!`);
        setModal(null);
      } else {
        setFeedback(`Chưa chính xác. Gợi ý: ${modal.questions[0].explain}`);
      }
      return;
    }

    if (modal.kind === 'checkpoint') {
      const res = completeNodeCheckpoint({
        track,
        competency,
        nodeId: modal.node.nodeId,
        assessmentScorePct: scorePct,
        questionNodeLookup,
        xpProfile,
      });
      await onUpdateCompetency(res.competencyTrack, res.message);
      if (res.passed) {
        setModal(null);
      } else {
        setFeedback(res.message);
      }
      return;
    }

    if (modal.kind === 'mini_check') {
      const res = completeNodeMiniCheck({
        track,
        competency,
        nodeId: modal.node.nodeId,
        miniCheckScorePct: scorePct,
        xpProfile,
      });
      await onUpdateCompetency(res.competencyTrack, res.message);
      if (res.graduated) {
        setModal(null);
      } else {
        setFeedback(res.message);
      }
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-extrabold text-[#162B4D]">
            Cây lộ trình năng lực · {track.title}
          </h3>
          <p className="text-xs text-[#6E563B]">
            Mỗi nấc chỉ mở khi đạt ≥{track.unlockThresholdPct}% bài chốt và hoàn thành hết câu vá lỗ hổng của nấc trước.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
        {lockStates.map((item) => {
          const { node, status, isAccessible, lockReason, pendingRemediationIds } = item;
          const cardTone =
            status === 'mastered'
              ? 'bg-emerald-50/80 border-emerald-300'
              : status === 'provisional'
                ? 'bg-fuchsia-50/80 border-fuchsia-300'
                : status === 'current'
                  ? 'bg-[#FFFDF7] border-[#A855F7] ring-2 ring-purple-100'
                  : 'bg-[#F3EFE6]/90 border-[#D8CCB8] opacity-85';

          return (
            <div
              key={node.nodeId}
              className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-all ${cardTone}`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-black uppercase tracking-wide text-[#5B4B3A]">
                    Nấc {node.order}/{lockStates.length} · {node.lessonRange}
                  </span>
                  {status === 'mastered' ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-extrabold">
                      <CheckCircle2 className="w-3 h-3" /> Vững chắc
                    </span>
                  ) : status === 'provisional' ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-fuchsia-100 text-fuchsia-800 text-[10px] font-extrabold">
                      <Sparkles className="w-3 h-3" /> Tạm đạt
                    </span>
                  ) : status === 'current' ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-100 text-purple-800 text-[10px] font-extrabold">
                      Đang học
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-200 text-slate-700 text-[10px] font-extrabold">
                      <Lock className="w-3 h-3" /> Đang khóa
                    </span>
                  )}
                </div>

                <div>
                  <div className="text-sm font-extrabold text-[#162B4D] leading-snug">
                    {node.title}
                  </div>
                  <div className="text-[11px] text-[#6E563B] mt-0.5">
                    {node.chapter}
                    {node.pageRange ? ` · Trang ${node.pageRange}` : ''}
                  </div>
                </div>

                <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-semibold text-[#475569] tabular-nums">
                  {item.diagnosticScorePct !== null && (
                    <span>Chẩn đoán: <strong>{item.diagnosticScorePct}%</strong></span>
                  )}
                  {item.checkpointScorePct !== null && (
                    <span>Chốt nấc: <strong>{item.checkpointScorePct}%</strong></span>
                  )}
                  {item.miniCheckScorePct !== null && (
                    <span>Mini-check: <strong>{item.miniCheckScorePct}%</strong></span>
                  )}
                </div>

                {!isAccessible && (
                  <div className="rounded-xl bg-white/80 border border-[#DFD3C0] px-2.5 py-2 text-[11px] font-semibold text-[#5B4B3A] flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span>{lockReason}</span>
                  </div>
                )}

                {pendingRemediationIds.length > 0 && isAccessible && (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 p-2.5 space-y-1.5">
                    <div className="text-[11px] font-extrabold text-amber-900 flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Cần vá {pendingRemediationIds.length} câu lỗi trước khi mở nấc sau:
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {pendingRemediationIds.map((wId) => (
                        <button
                          key={wId}
                          type="button"
                          onClick={() => openRemediation(node, wId)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-amber-300 text-amber-900 hover:bg-amber-100 text-[11px] font-bold cursor-pointer"
                        >
                          <Wrench className="w-3 h-3" />
                          Vá {wId}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {isAccessible && (
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-black/5">
                  {onSelectNodeForWorkbook && (
                    <button
                      type="button"
                      onClick={() => onSelectNodeForWorkbook(node)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-[#D4C3A3] hover:bg-[#FAF4E8] text-[#162B4D] text-[11px] font-bold cursor-pointer"
                    >
                      <span>Mở bài tập</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  )}

                  {status === 'provisional' && (
                    <button
                      type="button"
                      onClick={() => openCheckpoint(node, 'mini_check')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#A21CAF] hover:bg-[#86198F] text-white text-[11px] font-extrabold cursor-pointer"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Mini-check xác nhận</span>
                    </button>
                  )}

                  {status === 'current' && (
                    <button
                      type="button"
                      onClick={() => openCheckpoint(node, 'checkpoint')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-[#7E22CE] to-[#DB2777] hover:from-[#6B21A8] hover:to-[#BE185D] text-white text-[11px] font-extrabold cursor-pointer"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Chốt nấc {node.order}</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Interactive Modal for Remediation / Checkpoint / Mini-Check */}
      {modal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FFFDF7] border-2 border-[#E2CFAF] rounded-3xl shadow-2xl w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden">
            <div className="bg-[#162B4D] text-white px-5 py-3.5 flex items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                  {modal.kind === 'remediation'
                    ? 'Vá lỗ hổng (câu tương tự)'
                    : modal.kind === 'mini_check'
                      ? 'Mini-check xác nhận nấc tạm đạt'
                      : 'Bài chốt qua nấc (mode = assessment)'}
                </div>
                <div className="text-sm font-extrabold">
                  Nấc {modal.node.order}: {modal.node.title}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModal(null)}
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto flex-1">
              {modal.questions.map((q, idx) => {
                const resp = responses[q.id] || {};
                return (
                  <div
                    key={q.id}
                    className="rounded-2xl bg-white border border-[#E5D7BE] p-4 space-y-2.5"
                  >
                    <div className="text-xs font-extrabold text-[#7E22CE]">
                      Câu {idx + 1} · {q.type}
                    </div>
                    <div className="text-sm font-semibold text-[#162B4D]">
                      <MathText text={q.prompt} />
                    </div>
                    {q.type === 'TN' && q.options && (
                      <div className="grid grid-cols-1 gap-2">
                        {q.options.map((opt) => {
                          const letter = opt.trim().charAt(0).toUpperCase();
                          const picked = resp.selectedOption === letter;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() =>
                                setResponses((prev) => ({
                                  ...prev,
                                  [q.id]: { ...prev[q.id], selectedOption: letter },
                                }))
                              }
                              className={`text-left px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                                picked
                                  ? 'bg-[#EEF2FF] border-[#2563EB] text-[#1D4ED8]'
                                  : 'bg-[#FFFDF9] border-[#E2D6C0] text-[#334155]'
                              }`}
                            >
                              <MathText text={opt} />
                            </button>
                          );
                        })}
                      </div>
                    )}
                    {q.type === 'DS' && q.subQuestions && (
                      <div className="space-y-2">
                        {q.subQuestions.map((sub, sIdx) => {
                          const tfArr = Array.isArray(resp.tfAnswers)
                            ? resp.tfAnswers
                            : q.subQuestions!.map(() => null);
                          const val = tfArr[sIdx] ?? null;
                          const setTf = (choice: boolean) => {
                            const next = [...tfArr];
                            next[sIdx] = choice;
                            setResponses((prev) => ({
                              ...prev,
                              [q.id]: { ...prev[q.id], tfAnswers: next },
                            }));
                          };
                          return (
                            <div
                              key={sub.label}
                              className="rounded-xl bg-[#FAF6EC] border border-[#E6DAC2] px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                            >
                              <div className="text-xs text-[#1E293B]">
                                <strong className="mr-1 text-[#162B4D]">{sub.label})</strong>
                                <MathText text={sub.statement} />
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => setTf(true)}
                                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-extrabold cursor-pointer ${
                                    val === true
                                      ? 'bg-emerald-600 border-emerald-700 text-white'
                                      : 'bg-white border-slate-300 text-slate-700 hover:bg-emerald-50'
                                  }`}
                                >
                                  Đúng
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setTf(false)}
                                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-extrabold cursor-pointer ${
                                    val === false
                                      ? 'bg-rose-600 border-rose-700 text-white'
                                      : 'bg-white border-slate-300 text-slate-700 hover:bg-rose-50'
                                  }`}
                                >
                                  Sai
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                    {q.type === 'TLN' && (
                      <input
                        type="text"
                        value={resp.textAnswer || ''}
                        onChange={(e) =>
                          setResponses((prev) => ({
                            ...prev,
                            [q.id]: { ...prev[q.id], textAnswer: e.target.value },
                          }))
                        }
                        placeholder="Nhập đáp số"
                        className="w-full sm:w-56 px-3 py-2 rounded-xl border border-[#D4C3A3] text-sm font-bold text-[#162B4D]"
                      />
                    )}
                  </div>
                );
              })}

              {feedback && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-bold text-rose-800">
                  {feedback}
                </div>
              )}
            </div>

            <div className="bg-[#FAF4E8] border-t border-[#E5D7BE] px-5 py-3 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setModal(null)}
                className="px-4 py-2 rounded-xl border border-[#D4C3A3] bg-white text-xs font-bold text-[#4A2611] cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="button"
                onClick={() => void handleSubmitModal()}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#7E22CE] to-[#DB2777] text-white text-xs font-extrabold cursor-pointer"
              >
                Chấm & cập nhật nấc
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
