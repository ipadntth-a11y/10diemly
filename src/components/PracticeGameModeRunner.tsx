import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  BookOpen,
  CheckCircle2,
  Flame,
  Heart,
  Rocket,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  XCircle,
  Zap,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Exam, ExamQuestion, StudentAnswer } from '../types';
import { gradeQuestionFromDraft, type AnswerDraftSnapshot } from '../utils/examScoring';
import {
  playGameSound,
  readGameSoundPreference,
  writeGameSoundPreference,
} from '../utils/gameAudio';
import {
  checkNumericEssayAnswer,
  type EssayGameVariant,
} from '../utils/practiceEssaySmart';
import type { StudentAvatarConfig } from '../utils/studentAvatar';
import { MathText } from './MathText';
import { StudentAvatarSvg } from './StudentAvatarSvg';

export type PracticeGameModeId =
  | 'classic'
  | 'speed_combo'
  | 'survival_3_hearts'
  | 'physics_race';

export interface PracticeGameFinishSummary {
  savedXp: number;
  isDoubleXp?: boolean;
  isRedoReduced?: boolean;
  score10: number;
  totalScore: number;
  maxScore: number;
  wrongCount: number;
}

interface PracticeGameModeRunnerProps {
  exam: Exam;
  mode: Exclude<PracticeGameModeId, 'classic'>;
  essayVariants?: Record<string, EssayGameVariant>;
  convertWarning?: string;
  studentName: string;
  avatarConfig?: StudentAvatarConfig | null;
  equippedFrameId?: string | null;
  onFinishSave: (params: {
    exam: Exam;
    answers: StudentAnswer[];
    durationSeconds: number;
  }) => PracticeGameFinishSummary;
  onSwitchMode: () => void;
  onExit: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];
const TF_LETTERS = ['a', 'b', 'c', 'd'];

function getComboMultiplier(streak: number): number {
  if (streak >= 5) return 5;
  if (streak >= 3) return 3;
  if (streak >= 2) return 2;
  return 1;
}

function getTimerSecondsForQuestion(q: ExamQuestion, variant?: EssayGameVariant): number {
  if (variant?.format === 'ordering') return 60;
  if (variant?.format === 'numeric') return 45;
  if (q.type === 'mcq' || variant?.format === 'mcq') return 35;
  return 45;
}

function buildShuffledIndices(length: number, seedKey: string): number[] {
  const arr = Array.from({ length }, (_, i) => i);
  if (length <= 1) return arr;
  let hash = 0;
  for (let i = 0; i < seedKey.length; i += 1) {
    hash = (hash * 31 + seedKey.charCodeAt(i)) >>> 0;
  }
  for (let i = arr.length - 1; i > 0; i -= 1) {
    hash = (Math.imul(hash, 1664525) + 1013904223) >>> 0;
    const j = hash % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  // Ensure it's not accidentally left in exact sorted order
  if (arr.every((v, i) => v === i)) {
    const tmp = arr[0];
    arr[0] = arr[arr.length - 1];
    arr[arr.length - 1] = tmp;
  }
  return arr;
}

function makeEmptyDraft(questionId: string, timeSpent: number): AnswerDraftSnapshot {
  return {
    mcqSelections: {},
    tfSelections: {},
    shortAnswers: {},
    shortBoxes: {},
    shortAnswerImages: {},
    questionSeconds: { [questionId]: timeSpent },
  };
}

export function PracticeGameModeRunner({
  exam,
  mode,
  essayVariants = {},
  convertWarning,
  studentName: _studentName,
  avatarConfig,
  equippedFrameId: _equippedFrameId,
  onFinishSave,
  onSwitchMode,
  onExit,
}: PracticeGameModeRunnerProps) {
  // Build playable list: native auto-gradable questions + AI-converted essay variants
  const { playableQuestions, convertedMetaById, skippedEssayCount } = useMemo(() => {
    const list: ExamQuestion[] = [];
    const meta: Record<string, { variant: EssayGameVariant; originalQ: ExamQuestion }> = {};
    let skipped = 0;

    for (const q of exam.questions) {
      if (q.type !== 'essay') {
        list.push(q);
        continue;
      }
      const variant = essayVariants[q.id];
      if (!variant) {
        skipped += 1;
        continue;
      }
      meta[q.id] = { variant, originalQ: q };
      if (variant.format === 'mcq' && variant.options && variant.options.length === 4) {
        list.push({
          ...q,
          type: 'mcq',
          prompt: variant.gamePrompt,
          options: variant.options,
          correctOption: variant.correctOption ?? 0,
          explanation: variant.explanation || q.explanation,
        });
      } else if (variant.format === 'numeric') {
        list.push({
          ...q,
          type: 'short_answer',
          prompt: variant.gamePrompt,
          correctAnswer: variant.numericAnswer || q.correctAnswer || '',
          explanation: variant.explanation || q.explanation,
        });
      } else if (variant.format === 'ordering' && variant.correctOrderSteps && variant.correctOrderSteps.length >= 2) {
        list.push({
          ...q,
          type: 'short_answer',
          prompt: variant.gamePrompt,
          explanation: variant.explanation || q.explanation,
        });
      } else {
        skipped += 1;
      }
    }

    return { playableQuestions: list, convertedMetaById: meta, skippedEssayCount: skipped };
  }, [exam.questions, essayVariants]);

  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => readGameSoundPreference());
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answersById, setAnswersById] = useState<Record<string, StudentAnswer>>({});

  // Current question input state
  const [selectedMcq, setSelectedMcq] = useState<number | null>(null);
  const [tfPicks, setTfPicks] = useState<(boolean | null)[]>([null, null, null, null]);
  const [shortDraft, setShortDraft] = useState('');
  const [orderingIds, setOrderingIds] = useState<number[]>(() => {
    const first = playableQuestions[0];
    const v = first ? convertedMetaById[first.id]?.variant : undefined;
    if (v?.format === 'ordering' && v.correctOrderSteps) {
      return buildShuffledIndices(v.correctOrderSteps.length, first.id);
    }
    return [];
  });
  const [showFullEssaySolution, setShowFullEssaySolution] = useState(false);

  // Per-question feedback state
  const [revealed, setRevealed] = useState(false);
  const [lastResult, setLastResult] = useState<'correct' | 'wrong' | null>(null);
  const [cardAnim, setCardAnim] = useState<'none' | 'pop' | 'shake'>('none');

  // Game mode mechanics state
  const [comboStreak, setComboStreak] = useState(0);
  const [maxComboStreak, setMaxComboStreak] = useState(0);
  const [gamePoints, setGamePoints] = useState(0);
  const [comboBanner, setComboBanner] = useState<string | null>(null);
  const [hearts, setHearts] = useState(3);
  const [lifeline5050Used, setLifeline5050Used] = useState(false);
  const [eliminatedOptions, setEliminatedOptions] = useState<number[]>([]);
  const [raceStage, setRaceStage] = useState(0);
  const [rocketBoostTick, setRocketBoostTick] = useState(0);

  // Timer state (used for speed_combo energy bar & overall duration)
  const startedAtRef = useRef<number>(Date.now());
  const qStartedAtRef = useRef<number>(Date.now());
  const [timeLeft, setTimeLeft] = useState<number>(() =>
    playableQuestions[0]
      ? getTimerSecondsForQuestion(
          playableQuestions[0],
          convertedMetaById[playableQuestions[0].id]?.variant
        )
      : 30
  );
  const [totalTimeForQ, setTotalTimeForQ] = useState<number>(() =>
    playableQuestions[0]
      ? getTimerSecondsForQuestion(
          playableQuestions[0],
          convertedMetaById[playableQuestions[0].id]?.variant
        )
      : 30
  );

  // End screen state
  const [finished, setFinished] = useState<'none' | 'completed' | 'out_of_hearts'>('none');
  const [saveSummary, setSaveSummary] = useState<PracticeGameFinishSummary | null>(null);
  const [showWrongList, setShowWrongList] = useState(true);

  const currentQ = playableQuestions[currentIdx] || null;
  const currentConvertedMeta = currentQ ? convertedMetaById[currentQ.id] : undefined;
  const currentVariant = currentConvertedMeta?.variant;
  const comboMultiplier = getComboMultiplier(comboStreak);

  const toggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      writeGameSoundPreference(next);
      return next;
    });
  };

  const resetCurrentInputs = useCallback(
    (nextQ?: ExamQuestion) => {
      setSelectedMcq(null);
      setTfPicks([null, null, null, null]);
      setShortDraft('');
      setRevealed(false);
      setLastResult(null);
      setEliminatedOptions([]);
      setCardAnim('none');
      setShowFullEssaySolution(false);
      const nextVariant = nextQ ? convertedMetaById[nextQ.id]?.variant : undefined;
      if (nextQ && nextVariant?.format === 'ordering' && nextVariant.correctOrderSteps) {
        setOrderingIds(buildShuffledIndices(nextVariant.correctOrderSteps.length, nextQ.id));
      } else {
        setOrderingIds([]);
      }
      qStartedAtRef.current = Date.now();
      const limitSec = nextQ ? getTimerSecondsForQuestion(nextQ, nextVariant) : 30;
      setTotalTimeForQ(limitSec);
      setTimeLeft(limitSec);
    },
    [convertedMetaById]
  );

  const finalizeGame = useCallback(
    (finalMap: Record<string, StudentAnswer>, reason: 'completed' | 'out_of_hearts') => {
      const durationSec = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
      const fullAnswers: StudentAnswer[] = exam.questions.map((q) => {
        if (finalMap[q.id]) return finalMap[q.id];
        const empty = makeEmptyDraft(q.id, 0);
        return gradeQuestionFromDraft(q, empty);
      });
      const summary = onFinishSave({
        exam,
        answers: fullAnswers,
        durationSeconds: durationSec,
      });
      setSaveSummary(summary);
      setFinished(reason);
      playGameSound(reason === 'completed' ? 'finish' : 'gameover', soundEnabled);
    },
    [exam, onFinishSave, soundEnabled]
  );

  const evaluateCurrentAnswer = useCallback(
    (override?: { mcq?: number | null; timedOut?: boolean }) => {
      if (!currentQ || revealed || finished !== 'none') return;
      const qTimeSpent = Math.max(1, Math.round((Date.now() - qStartedAtRef.current) / 1000));
      const draft = makeEmptyDraft(currentQ.id, qTimeSpent);

      let graded: StudentAnswer;
      if (currentVariant?.format === 'ordering' && currentVariant.correctOrderSteps) {
        const isExactOrder =
          !override?.timedOut &&
          orderingIds.length === currentVariant.correctOrderSteps.length &&
          orderingIds.every((val, i) => val === i);
        graded = {
          questionId: currentQ.id,
          type: currentConvertedMeta?.originalQ.type || currentQ.type,
          textAnswer: override?.timedOut
            ? ''
            : orderingIds.map((idx, pos) => `${pos + 1}. ${currentVariant.correctOrderSteps?.[idx] || ''}`).join(' | '),
          timeSpentSeconds: qTimeSpent,
          score: isExactOrder ? currentQ.maxScore : 0,
          maxScore: currentQ.maxScore,
          isCorrect: isExactOrder,
        };
      } else if (currentVariant?.format === 'numeric') {
        const rawText = override?.timedOut ? '' : shortDraft.trim();
        const check = checkNumericEssayAnswer(rawText, currentVariant.numericAnswer || '', {
          absTolerance: currentVariant.tolerance ?? 0.05,
          relTolerance: 0.02,
        });
        graded = {
          questionId: currentQ.id,
          type: currentConvertedMeta?.originalQ.type || currentQ.type,
          textAnswer: rawText,
          timeSpentSeconds: qTimeSpent,
          score: check.isMatch ? currentQ.maxScore : 0,
          maxScore: currentQ.maxScore,
          isCorrect: check.isMatch,
        };
      } else {
        if (currentQ.type === 'mcq') {
          const picked = override?.mcq !== undefined ? override.mcq : selectedMcq;
          if (picked !== null) {
            draft.mcqSelections[currentQ.id] = picked;
          }
        } else if (currentQ.type === 'true_false') {
          draft.tfSelections[currentQ.id] = tfPicks;
        } else {
          draft.shortAnswers[currentQ.id] = override?.timedOut ? '' : shortDraft.trim();
        }
        const rawGraded = gradeQuestionFromDraft(currentQ, draft);
        graded = currentConvertedMeta
          ? { ...rawGraded, type: currentConvertedMeta.originalQ.type }
          : rawGraded;
      }

      const isRight = Boolean(graded.isCorrect);

      const nextMap = { ...answersById, [currentQ.id]: graded };
      setAnswersById(nextMap);
      setRevealed(true);
      setLastResult(isRight ? 'correct' : 'wrong');

      if (isRight) {
        const nextStreak = comboStreak + 1;
        const mult = getComboMultiplier(nextStreak);
        setComboStreak(nextStreak);
        setMaxComboStreak((m) => Math.max(m, nextStreak));
        setGamePoints((p) => p + 100 * mult);
        setCardAnim('pop');

        if (mode === 'speed_combo' && nextStreak >= 2) {
          setComboBanner(
            nextStreak >= 5
              ? `🔥 SIÊU COMBO ×5! (${nextStreak} câu đúng liên tiếp)`
              : nextStreak >= 3
                ? `⚡ COMBO ×3! Giữ phong độ nhé!`
                : `✨ COMBO ×2! Tiếp tục nào!`
          );
          playGameSound('combo', soundEnabled);
        } else if (mode === 'physics_race') {
          setRaceStage((s) => Math.min(playableQuestions.length, s + 1));
          setRocketBoostTick((t) => t + 1);
          playGameSound('boost', soundEnabled);
        } else {
          playGameSound('correct', soundEnabled);
        }
      } else {
        setComboStreak(0);
        setComboBanner(null);
        setCardAnim('shake');
        playGameSound('wrong', soundEnabled);
        if (mode === 'survival_3_hearts') {
          const nextHearts = Math.max(0, hearts - 1);
          setHearts(nextHearts);
          if (nextHearts === 0) {
            // Brief pause so the student sees the answer & heart drop, then summary
            setTimeout(() => {
              finalizeGame(nextMap, 'out_of_hearts');
            }, 1150);
          }
        }
      }
    },
    [
      currentQ,
      revealed,
      finished,
      selectedMcq,
      tfPicks,
      shortDraft,
      answersById,
      comboStreak,
      mode,
      soundEnabled,
      playableQuestions.length,
      hearts,
      finalizeGame,
      currentVariant,
      currentConvertedMeta,
      orderingIds,
    ]
  );

  // Speed combo countdown timer
  useEffect(() => {
    if (mode !== 'speed_combo' || revealed || finished !== 'none' || !currentQ) return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [mode, revealed, finished, currentQ, currentIdx]);

  // Trigger timeout evaluation cleanly when energy bar hits 0
  useEffect(() => {
    if (mode === 'speed_combo' && timeLeft === 0 && !revealed && finished === 'none' && currentQ) {
      evaluateCurrentAnswer({ timedOut: true });
    }
  }, [mode, timeLeft, revealed, finished, currentQ, evaluateCurrentAnswer]);

  const handleNext = () => {
    if (finished !== 'none') return;
    if (currentIdx + 1 >= playableQuestions.length) {
      finalizeGame(answersById, 'completed');
      return;
    }
    const nextIdx = currentIdx + 1;
    setCurrentIdx(nextIdx);
    setComboBanner(null);
    resetCurrentInputs(playableQuestions[nextIdx]);
  };

  const handleUse5050 = () => {
    if (!currentQ || currentQ.type !== 'mcq' || lifeline5050Used || revealed) return;
    const correctIdx = currentQ.correctOption;
    const optsCount = currentQ.options?.length || 4;
    const wrongIndices: number[] = [];
    for (let i = 0; i < optsCount; i += 1) {
      if (i !== correctIdx) wrongIndices.push(i);
    }
    if (wrongIndices.length < 2) return;
    // Deterministically shuffle & eliminate 2 wrong answers
    const shuffled = [...wrongIndices].sort(() => Math.random() - 0.5).slice(0, 2);
    setEliminatedOptions(shuffled);
    setLifeline5050Used(true);
    playGameSound('lifeline', soundEnabled);
  };

  const handleRestart = () => {
    setCurrentIdx(0);
    setAnswersById({});
    setComboStreak(0);
    setMaxComboStreak(0);
    setGamePoints(0);
    setComboBanner(null);
    setHearts(3);
    setLifeline5050Used(false);
    setRaceStage(0);
    setRocketBoostTick(0);
    setFinished('none');
    setSaveSummary(null);
    startedAtRef.current = Date.now();
    resetCurrentInputs(playableQuestions[0]);
  };

  const wrongQuestions = useMemo(
    () =>
      playableQuestions
        .map((q) => ({ q, ans: answersById[q.id] }))
        .filter((item) => item.ans && !item.ans.isCorrect),
    [playableQuestions, answersById]
  );

  const answeredCount = Object.keys(answersById).length;
  const correctCount = Object.values(answersById).filter((a) => a.isCorrect).length;

  const modeMeta =
    mode === 'speed_combo'
      ? {
          title: 'Combo Tốc độ',
          emoji: '⚡',
          barClass: 'from-amber-400 via-orange-500 to-rose-500',
          accentText: 'text-orange-700',
        }
      : mode === 'survival_3_hearts'
        ? {
            title: 'Thử thách 3 Tim',
            emoji: '❤️',
            barClass: 'from-rose-400 to-red-600',
            accentText: 'text-rose-700',
          }
        : {
            title: 'Đường đua Vật lí',
            emoji: '🚀',
            barClass: 'from-sky-400 via-indigo-500 to-violet-600',
            accentText: 'text-indigo-700',
          };

  if (playableQuestions.length === 0) {
    return (
      <div className="bg-white rounded-3xl border border-indigo-100 p-8 text-center space-y-4">
        <div className="text-base font-extrabold text-[#1E1B4B]">
          Đề này chưa có câu trắc nghiệm / đúng-sai / trả lời ngắn để chơi Game Mode
        </div>
        <p className="text-xs text-slate-500">
          Em hãy chuyển sang chế độ Cổ điển để làm toàn bộ câu tự luận nhé.
        </p>
        <div className="flex justify-center gap-2">
          <button
            type="button"
            onClick={onSwitchMode}
            className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer"
          >
            Chọn lại chế độ
          </button>
          <button
            type="button"
            onClick={onExit}
            className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
          >
            Quay lại
          </button>
        </div>
      </div>
    );
  }

  // End summary screen
  if (finished !== 'none') {
    const isCompleted = finished === 'completed';
    const accuracyPct =
      answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;

    return (
      <div className="space-y-5 animate-game-pop">
        <div
          className={`relative overflow-hidden rounded-3xl border-2 p-6 sm:p-8 text-center space-y-4 shadow-lg ${
            isCompleted
              ? 'bg-gradient-to-br from-[#FEF3C7] via-[#FFFDF7] to-[#EDE9FE] border-amber-300'
              : 'bg-gradient-to-br from-[#FFE4E6] via-[#FFF1F2] to-[#FFFFFF] border-rose-300'
          }`}
        >
          {/* Mini fireworks sparks on race completion */}
          {isCompleted && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
              {[
                { left: '15%', top: '30%', x: '-26px', y: '-38px', c: 'bg-amber-400' },
                { left: '28%', top: '20%', x: '22px', y: '-42px', c: 'bg-rose-400' },
                { left: '72%', top: '22%', x: '-24px', y: '-40px', c: 'bg-violet-400' },
                { left: '84%', top: '32%', x: '28px', y: '-36px', c: 'bg-emerald-400' },
                { left: '50%', top: '16%', x: '0px', y: '-46px', c: 'bg-sky-400' },
              ].map((s, idx) => (
                <span
                  key={idx}
                  className={`w-2.5 h-2.5 rounded-full absolute animate-game-spark ${s.c}`}
                  style={{
                    left: s.left,
                    top: s.top,
                    animationDelay: `${idx * 0.18}s`,
                    ['--spark-x' as string]: s.x,
                    ['--spark-y' as string]: s.y,
                  }}
                />
              ))}
            </div>
          )}

          <div className="relative z-10 text-4xl sm:text-5xl">
            {isCompleted ? (mode === 'physics_race' ? '🏁🚀' : '🎉🏆') : '💔💪'}
          </div>
          <div className="relative z-10 space-y-1">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1E1B4B]">
              {isCompleted
                ? mode === 'physics_race'
                  ? 'Về đích xuất sắc!'
                  : 'Hoàn thành thử thách!'
                : 'Hết tim mất rồi — Cố lên lần sau nhé!'}
            </h2>
            <p className="text-xs sm:text-sm text-[#475569]">
              {exam.title} · Chế độ {modeMeta.emoji} {modeMeta.title}
            </p>
          </div>

          <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-w-2xl mx-auto pt-2 tabular-nums">
            <div className="bg-white/90 rounded-2xl border border-indigo-100 p-3">
              <div className="text-[11px] font-bold text-slate-500">Điểm quy đổi</div>
              <div className="text-xl font-extrabold text-[#4F46E5]">
                {(saveSummary?.score10 ?? 0).toFixed(2)}/10
              </div>
            </div>
            <div className="bg-white/90 rounded-2xl border border-emerald-100 p-3">
              <div className="text-[11px] font-bold text-slate-500">Đúng / Đã làm</div>
              <div className="text-xl font-extrabold text-emerald-700">
                {correctCount}/{playableQuestions.length} ({accuracyPct}%)
              </div>
            </div>
            <div className="bg-white/90 rounded-2xl border border-amber-200 p-3">
              <div className="text-[11px] font-bold text-slate-500">XP thật cộng thêm</div>
              <div className="text-xl font-extrabold text-[#B45309] inline-flex items-center gap-1 justify-center">
                <Award className="w-4 h-4" />
                <span>+{saveSummary?.savedXp ?? 0} XP</span>
              </div>
              {saveSummary?.isRedoReduced && (
                <div className="text-[10px] font-semibold text-amber-700">Làm lại (20%)</div>
              )}
              {(saveSummary?.savedXp ?? 0) === 0 && (saveSummary?.score10 ?? 0) < 5 && (
                <div className="text-[10px] font-semibold text-slate-500">Cần ≥ 5,0đ</div>
              )}
            </div>
            <div className="bg-white/90 rounded-2xl border border-violet-100 p-3">
              <div className="text-[11px] font-bold text-slate-500">
                {mode === 'survival_3_hearts'
                  ? 'Tim còn lại'
                  : mode === 'physics_race'
                    ? 'Chặng về đích'
                    : 'Combo cao nhất'}
              </div>
              <div className="text-xl font-extrabold text-[#6D28D9]">
                {mode === 'survival_3_hearts'
                  ? `${hearts}/3 ❤️`
                  : mode === 'physics_race'
                    ? `${raceStage}/${playableQuestions.length} 🚀`
                    : `×${getComboMultiplier(maxComboStreak)} (${maxComboStreak})`}
              </div>
            </div>
          </div>

          <p className="relative z-10 text-xs font-semibold text-emerald-800 bg-emerald-50/90 border border-emerald-200 rounded-xl px-3.5 py-2 inline-block">
            ✅ Đã tự động lưu câu sai vào Sổ tay câu sai, tính XP thật &amp; cập nhật Streak hôm nay!
          </p>

          <div className="relative z-10 flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#FF8A00] to-[#EA580C] text-white text-xs sm:text-sm font-extrabold cursor-pointer shadow-xs"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Chơi lại chế độ này</span>
            </button>
            <button
              type="button"
              onClick={onSwitchMode}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-indigo-200 text-xs sm:text-sm font-bold text-[#4338CA] hover:bg-indigo-50 cursor-pointer"
            >
              <span>Đổi chế độ chơi</span>
            </button>
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1E1B4B] text-white text-xs sm:text-sm font-bold cursor-pointer"
            >
              <span>Về danh sách đề</span>
            </button>
          </div>
        </div>

        {/* Wrong Questions Review */}
        {wrongQuestions.length > 0 && (
          <section className="bg-white rounded-3xl border border-indigo-100 p-4 sm:p-6 space-y-3">
            <button
              type="button"
              onClick={() => setShowWrongList((v) => !v)}
              className="w-full flex items-center justify-between text-left cursor-pointer"
            >
              <div className="text-sm sm:text-base font-extrabold text-[#1E1B4B]">
                Ôn lại các câu chưa đúng ({wrongQuestions.length} câu)
              </div>
              <span className="text-xs font-bold text-[#4F46E5]">
                {showWrongList ? 'Thu gọn' : 'Mở xem'}
              </span>
            </button>
            {showWrongList && (
              <div className="space-y-3 pt-1">
                {wrongQuestions.map(({ q, ans }) => (
                  <div
                    key={q.id}
                    className="p-3.5 rounded-2xl border border-rose-200 bg-rose-50/40 space-y-2 text-xs sm:text-sm"
                  >
                    <div className="font-bold text-[#1E1B4B] overflow-x-auto max-w-full">
                      <span>Câu {q.index}: </span>
                      <MathText text={q.prompt} inline />
                    </div>
                    <div className="text-xs text-rose-700 font-semibold">
                      Đáp án đúng:{' '}
                      <span className="font-extrabold text-emerald-800">
                        {q.type === 'mcq' && q.correctOption !== undefined
                          ? `${OPTION_LETTERS[q.correctOption]}. ${q.options?.[q.correctOption] || ''}`
                          : q.type === 'short_answer'
                            ? q.correctAnswer || 'Xem lời giải'
                            : q.statements
                                ?.map((st, idx) => `${TF_LETTERS[idx]}) ${st.isTrue ? 'Đ' : 'S'}`)
                                .join(' · ')}
                      </span>
                      {ans?.textAnswer ? ` · Em nhập: ${ans.textAnswer}` : ''}
                    </div>
                    {q.explanation && (
                      <div className="text-xs text-[#334155] bg-white rounded-xl border border-indigo-100 p-2.5 overflow-x-auto max-w-full">
                        <MathText text={q.explanation} />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    );
  }

  const racePct =
    playableQuestions.length > 0
      ? Math.min(100, Math.round((raceStage / playableQuestions.length) * 100))
      : 0;
  const energyPct =
    totalTimeForQ > 0 ? Math.max(0, Math.min(100, Math.round((timeLeft / totalTimeForQ) * 100))) : 0;

  return (
    <div className="space-y-4">
      {/* Top Game HUD Bar */}
      <div className="rounded-2xl bg-white border border-indigo-100 p-3 sm:p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onExit}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer shrink-0"
              aria-label="Thoát Game Mode"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className={`text-xs sm:text-sm font-extrabold truncate ${modeMeta.accentText}`}>
                {modeMeta.emoji} {modeMeta.title} · Câu {currentIdx + 1}/{playableQuestions.length}
              </div>
              <div className="text-[11px] text-slate-500 truncate">{exam.title}</div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {mode === 'speed_combo' && (
              <div
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-extrabold tabular-nums ${
                  comboMultiplier >= 3
                    ? 'bg-orange-100 text-orange-800 border border-orange-300 animate-game-pop'
                    : 'bg-indigo-50 text-[#4338CA] border border-indigo-200'
                }`}
              >
                <Flame className="w-3.5 h-3.5 text-orange-500" />
                <span>×{comboMultiplier}</span>
              </div>
            )}

            {mode === 'survival_3_hearts' && (
              <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 border border-rose-200">
                {[0, 1, 2].map((i) => (
                  <Heart
                    key={i}
                    className={`w-4 h-4 transition-all duration-300 ${
                      i < hearts
                        ? 'text-rose-500 fill-rose-500 scale-100'
                        : 'text-slate-300 scale-75'
                    }`}
                  />
                ))}
              </div>
            )}

            <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-xs font-extrabold text-[#B45309] tabular-nums">
              <Zap className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
              <span>{gamePoints}</span>
            </span>

            <button
              type="button"
              onClick={toggleSound}
              aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
              title={soundEnabled ? 'Đang bật âm thanh' : 'Đang tắt âm thanh'}
              className="p-2 rounded-xl border border-indigo-100 bg-[#F5F7FF] hover:bg-indigo-100 text-[#4338CA] cursor-pointer"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
            </button>
          </div>
        </div>

        {/* Mode-specific Visual Strip */}
        {mode === 'speed_combo' && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] font-bold tabular-nums">
              <span className="text-[#475569]">Thanh năng lượng thời gian</span>
              <span className={timeLeft <= 7 ? 'text-rose-600 animate-pulse' : 'text-orange-700'}>
                {timeLeft}s
              </span>
            </div>
            <div className="h-3 rounded-full bg-slate-100 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 bg-gradient-to-r ${
                  timeLeft <= 7 ? 'from-rose-500 to-red-600' : modeMeta.barClass
                }`}
                style={{ width: `${energyPct}%` }}
              />
            </div>
          </div>
        )}

        {mode === 'physics_race' && (
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between text-[11px] font-bold text-[#4338CA] tabular-nums">
              <span className="inline-flex items-center gap-1">
                <Rocket className="w-3.5 h-3.5 text-[#EA580C]" />
                <span>Đường đua mini · Chặng {raceStage}/{playableQuestions.length}</span>
              </span>
              <span>Đích 🏁</span>
            </div>
            <div className="relative h-11 rounded-2xl bg-gradient-to-r from-[#DBEAFE] via-[#E0E7FF] to-[#FEF3C7] border border-indigo-200 px-3 flex items-center overflow-hidden">
              {/* Dashed track line */}
              <div className="absolute left-4 right-8 top-1/2 -translate-y-1/2 border-t-2 border-dashed border-indigo-400/70" />
              {/* Checkpoints */}
              <div className="absolute right-2.5 top-1/2 -translate-y-1/2 text-lg select-none">🏁</div>
              {/* Moving Avatar / Rocket */}
              <div
                key={rocketBoostTick}
                className={`absolute top-1/2 -translate-y-1/2 transition-all duration-500 ease-out flex items-center gap-1 ${
                  rocketBoostTick > 0 ? 'animate-game-rocket' : ''
                }`}
                style={{ left: `calc(8px + ${(racePct / 100) * 78}%)` }}
              >
                <div className="w-8 h-8 rounded-full bg-white border-2 border-[#4F46E5] overflow-hidden shadow-md flex items-center justify-center">
                  {avatarConfig ? (
                    <StudentAvatarSvg
                      config={avatarConfig}
                      className="w-8 h-8"
                    />
                  ) : (
                    <span className="text-base">🚀</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {(convertWarning || skippedEssayCount > 0) && (
          <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-1.5">
            {convertWarning ||
              `Có ${skippedEssayCount} câu tự luận chưa có biến thể chơi nhanh nên tạm bỏ qua ở lượt này. Em có thể chọn chế độ Cổ điển để làm đầy đủ nhé.`}
          </div>
        )}
      </div>

      {/* Combo Celebratory Toast */}
      {comboBanner && (
        <div className="rounded-2xl bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 text-white px-4 py-2.5 text-center text-xs sm:text-sm font-extrabold shadow-md animate-game-pop">
          {comboBanner}
        </div>
      )}

      {/* Question Card */}
      {currentQ && (
        <div
          key={`${currentQ.id}-${cardAnim}`}
          className={`rounded-3xl bg-white border-2 p-5 sm:p-7 shadow-[0_12px_30px_-14px_rgba(79,70,229,0.2)] space-y-5 transition-colors ${
            revealed
              ? lastResult === 'correct'
                ? 'border-emerald-400'
                : 'border-rose-400'
              : 'border-indigo-100'
          } ${
            cardAnim === 'pop'
              ? 'animate-game-pop'
              : cardAnim === 'shake'
                ? 'animate-game-shake'
                : ''
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-xs font-extrabold text-[#4338CA]">
                Câu {currentQ.index} ·{' '}
                {currentVariant?.format === 'ordering'
                  ? 'Sắp xếp bước giải'
                  : currentVariant?.format === 'numeric'
                    ? 'Điền kết quả số'
                    : currentQ.type === 'mcq'
                      ? 'Trắc nghiệm'
                      : currentQ.type === 'true_false'
                        ? 'Đúng / Sai'
                        : 'Trả lời ngắn'}
              </span>
              {currentVariant && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-[11px] font-extrabold text-amber-800">
                  <Sparkles className="w-3 h-3 text-amber-600" />
                  <span>Đã chuyển đổi để chơi nhanh</span>
                </span>
              )}
            </div>

            {mode === 'survival_3_hearts' && currentQ.type === 'mcq' && (
              <button
                type="button"
                disabled={lifeline5050Used || revealed}
                onClick={handleUse5050}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 border border-amber-300 text-xs font-extrabold text-[#92400E] disabled:opacity-40 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{lifeline5050Used ? 'Đã dùng 50/50' : 'Trợ giúp 50/50 (1)'}</span>
              </button>
            )}
          </div>

          {/* Question Prompt — large readable text + safe mobile KaTeX scrolling */}
          <div className="text-base sm:text-lg font-bold text-[#1E1B4B] leading-relaxed overflow-x-auto max-w-full">
            <MathText text={currentQ.prompt} className="leading-relaxed" />
          </div>

          {currentQ.imageUrls && currentQ.imageUrls.length > 0 && (
            <div className="flex flex-col items-center gap-2">
              {currentQ.imageUrls.map((url, imgIdx) => (
                <img
                  key={`${currentQ.id}_img_${imgIdx}`}
                  src={url}
                  alt={`Minh họa câu ${currentQ.index}`}
                  className="max-h-56 w-auto mx-auto rounded-xl border border-indigo-100 object-contain bg-white"
                />
              ))}
            </div>
          )}

          {/* Answer Input Area */}
          {currentQ.type === 'mcq' && currentQ.options && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {currentQ.options.map((opt, idx) => {
                const isEliminated = eliminatedOptions.includes(idx);
                const isPicked = selectedMcq === idx;
                const isRightOpt = currentQ.correctOption === idx;

                let cls =
                  'bg-[#FAFBFD] border-indigo-100 hover:border-[#6D28D9] hover:bg-indigo-50/50 text-[#1E1B4B]';
                if (isEliminated) {
                  cls = 'opacity-30 pointer-events-none bg-slate-100 border-slate-200 line-through';
                } else if (revealed) {
                  if (isRightOpt) {
                    cls = 'bg-emerald-50 border-emerald-500 text-emerald-950 ring-2 ring-emerald-200';
                  } else if (isPicked && !isRightOpt) {
                    cls = 'bg-rose-50 border-rose-500 text-rose-950';
                  } else {
                    cls = 'bg-slate-50 border-slate-200 text-slate-500';
                  }
                } else if (isPicked) {
                  cls = 'bg-indigo-50 border-[#4F46E5] ring-2 ring-indigo-200 text-[#1E1B4B]';
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={revealed || isEliminated}
                    onClick={() => {
                      setSelectedMcq(idx);
                      evaluateCurrentAnswer({ mcq: idx });
                    }}
                    className={`w-full text-left p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-start gap-3 text-sm sm:text-base font-semibold min-h-[58px] overflow-x-auto ${cls}`}
                  >
                    <span className="w-7 h-7 rounded-lg bg-white border border-current/20 flex items-center justify-center text-xs font-extrabold shrink-0 mt-0.5">
                      {OPTION_LETTERS[idx]}
                    </span>
                    <div className="min-w-0 flex-1 overflow-x-auto">
                      <MathText text={opt} inline />
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {currentQ.type === 'true_false' && currentQ.statements && (
            <div className="space-y-2.5">
              {currentQ.statements.map((st, sIdx) => {
                const pick = tfPicks[sIdx];
                const right = pick === st.isTrue;
                return (
                  <div
                    key={sIdx}
                    className={`p-3.5 rounded-2xl border-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      revealed
                        ? right
                          ? 'bg-emerald-50 border-emerald-300'
                          : 'bg-rose-50 border-rose-300'
                        : 'bg-[#FAFBFD] border-indigo-100'
                    }`}
                  >
                    <div className="text-sm sm:text-base font-medium text-[#1E1B4B] flex items-start gap-2 overflow-x-auto max-w-full">
                      <span className="font-mono font-extrabold text-[#4F46E5] shrink-0">
                        {TF_LETTERS[sIdx]})
                      </span>
                      <MathText text={st.text} inline />
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {([true, false] as const).map((val) => {
                        const active = pick === val;
                        return (
                          <button
                            key={String(val)}
                            type="button"
                            disabled={revealed}
                            onClick={() =>
                              setTfPicks((prev) => {
                                const next = [...prev];
                                next[sIdx] = val;
                                return next;
                              })
                            }
                            className={`px-3.5 py-2 rounded-xl border text-xs font-extrabold cursor-pointer ${
                              active
                                ? val
                                  ? 'bg-emerald-600 border-emerald-600 text-white'
                                  : 'bg-rose-600 border-rose-600 text-white'
                                : 'bg-white border-slate-200 text-slate-700 hover:border-indigo-300'
                            }`}
                          >
                            {val ? 'Đúng' : 'Sai'}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {!revealed && (
                <button
                  type="button"
                  onClick={() => evaluateCurrentAnswer()}
                  className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white text-sm font-extrabold cursor-pointer shadow-xs"
                >
                  Chốt đáp án
                </button>
              )}
            </div>
          )}

          {currentQ.type === 'short_answer' && currentVariant?.format === 'ordering' && currentVariant.correctOrderSteps && (
            <div className="space-y-2.5">
              <div className="text-xs font-bold text-slate-600">
                Chạm mũi tên lên/xuống để sắp xếp các bước giải theo đúng thứ tự Vật lí từ bước 1 đến cuối:
              </div>
              <div className="space-y-2">
                {orderingIds.map((stepOriginalIdx, pos) => {
                  const text = currentVariant.correctOrderSteps?.[stepOriginalIdx] || '';
                  const isPosRight = stepOriginalIdx === pos;
                  return (
                    <div
                      key={`${currentQ.id}_step_${stepOriginalIdx}`}
                      className={`p-3 sm:p-3.5 rounded-2xl border-2 flex items-center gap-3 transition-colors ${
                        revealed
                          ? isPosRight
                            ? 'bg-emerald-50 border-emerald-400'
                            : 'bg-rose-50 border-rose-400'
                          : 'bg-[#FAFBFD] border-indigo-100'
                      }`}
                    >
                      <span
                        className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black shrink-0 ${
                          revealed
                            ? isPosRight
                              ? 'bg-emerald-600 text-white'
                              : 'bg-rose-600 text-white'
                            : 'bg-indigo-100 text-[#4338CA]'
                        }`}
                      >
                        {pos + 1}
                      </span>
                      <div className="flex-1 min-w-0 text-sm sm:text-base font-semibold text-[#1E1B4B] overflow-x-auto">
                        <MathText text={text} inline />
                      </div>
                      {!revealed && (
                        <div className="flex flex-col gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={pos === 0}
                            onClick={() =>
                              setOrderingIds((prev) => {
                                const next = [...prev];
                                const tmp = next[pos - 1];
                                next[pos - 1] = next[pos];
                                next[pos] = tmp;
                                return next;
                              })
                            }
                            aria-label="Di chuyển lên"
                            className="w-8 h-7 rounded-lg border border-indigo-200 bg-white hover:bg-indigo-50 text-[#4338CA] flex items-center justify-center disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={pos === orderingIds.length - 1}
                            onClick={() =>
                              setOrderingIds((prev) => {
                                const next = [...prev];
                                const tmp = next[pos + 1];
                                next[pos + 1] = next[pos];
                                next[pos] = tmp;
                                return next;
                              })
                            }
                            aria-label="Di chuyển xuống"
                            className="w-8 h-7 rounded-lg border border-indigo-200 bg-white hover:bg-indigo-50 text-[#4338CA] flex items-center justify-center disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {!revealed && (
                <button
                  type="button"
                  onClick={() => evaluateCurrentAnswer()}
                  className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white text-sm font-extrabold cursor-pointer shadow-xs"
                >
                  Chốt thứ tự
                </button>
              )}

              {revealed && lastResult === 'wrong' && (
                <div className="p-3 rounded-xl bg-white border border-emerald-200 space-y-1.5 text-xs">
                  <div className="font-extrabold text-emerald-700">Thứ tự đúng:</div>
                  {currentVariant.correctOrderSteps.map((s, idx) => (
                    <div key={idx} className="flex gap-1.5 text-[#1E1B4B]">
                      <span className="font-black text-emerald-700 shrink-0">{idx + 1}.</span>
                      <MathText text={s} inline />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {currentQ.type === 'short_answer' && currentVariant?.format !== 'ordering' && (
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="flex-1 flex items-center gap-2">
                  <input
                    type="text"
                    inputMode={currentVariant?.format === 'numeric' ? 'decimal' : 'text'}
                    disabled={revealed}
                    value={shortDraft}
                    onChange={(e) => setShortDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !revealed) {
                        e.preventDefault();
                        evaluateCurrentAnswer();
                      }
                    }}
                    placeholder={
                      currentVariant?.format === 'numeric'
                        ? `Nhập kết quả số (VD: 12,5 hoặc 12.5${currentVariant.unit ? ` ${currentVariant.unit}` : ''})`
                        : 'Nhập đáp án của em (VD: 12,5 hoặc -3)'
                    }
                    className="flex-1 min-w-0 px-4 py-3.5 rounded-2xl border-2 border-indigo-200 bg-[#FAFBFD] text-base font-bold text-[#1E1B4B] focus:outline-none focus:border-[#4F46E5]"
                  />
                  {currentVariant?.format === 'numeric' && currentVariant.unit && (
                    <span className="text-sm font-extrabold text-[#4338CA] shrink-0">
                      {currentVariant.unit}
                    </span>
                  )}
                </div>
                {!revealed && (
                  <button
                    type="button"
                    onClick={() => evaluateCurrentAnswer()}
                    className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white text-sm font-extrabold cursor-pointer shadow-xs shrink-0"
                  >
                    Kiểm tra
                  </button>
                )}
              </div>
              {revealed && (currentQ.correctAnswer || currentVariant?.numericAnswer) && (
                <div className="text-sm font-bold text-emerald-800">
                  Đáp án chuẩn:{' '}
                  <MathText
                    text={
                      currentVariant?.format === 'numeric'
                        ? `${currentVariant.numericAnswer}${currentVariant.unit ? ` ${currentVariant.unit}` : ''}`
                        : currentQ.correctAnswer || ''
                    }
                    inline
                  />
                </div>
              )}
            </div>
          )}

          {/* Feedback & Explanation after Answering */}
          {revealed && (
            <div
              className={`rounded-2xl border p-4 space-y-2 ${
                lastResult === 'correct'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                  : 'bg-rose-50 border-rose-200 text-rose-950'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 text-sm font-extrabold">
                  {lastResult === 'correct' ? (
                    <>
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      <span>
                        Chính xác! +{100 * comboMultiplier} điểm
                        {mode === 'physics_race' ? ' · 🚀 Tiến lên 1 chặng!' : ''}
                      </span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-5 h-5 text-rose-600" />
                      <span>
                        {mode === 'speed_combo' && timeLeft === 0
                          ? 'Hết giờ mất rồi!'
                          : 'Chưa đúng rồi!'}{' '}
                        {mode === 'survival_3_hearts' && hearts > 0 ? '(-1 tim ❤️)' : ''}
                      </span>
                    </>
                  )}
                </div>
              </div>

              {currentConvertedMeta ? (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => setShowFullEssaySolution((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-indigo-200 hover:bg-indigo-50 text-[#4338CA] text-xs font-extrabold cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>
                      {showFullEssaySolution
                        ? 'Ẩn lời giải tự luận đầy đủ'
                        : 'Xem lời giải tự luận đầy đủ'}
                    </span>
                  </button>

                  {showFullEssaySolution && (
                    <div className="text-xs sm:text-sm text-[#1E1B4B] bg-white rounded-xl border border-indigo-200 p-3.5 space-y-2 overflow-x-auto max-w-full">
                      <div>
                        <span className="text-[11px] font-extrabold text-amber-700 block mb-0.5">
                          Đề tự luận gốc:
                        </span>
                        <MathText text={currentConvertedMeta.originalQ.prompt} />
                      </div>
                      {currentConvertedMeta.originalQ.correctAnswer && (
                        <div>
                          <span className="font-extrabold text-emerald-700">Đáp án gốc: </span>
                          <MathText text={currentConvertedMeta.originalQ.correctAnswer} inline />
                        </div>
                      )}
                      <div>
                        <span className="text-[11px] font-extrabold text-[#4F46E5] block mb-0.5">
                          Cách trình bày tự luận chuẩn:
                        </span>
                        <MathText
                          text={
                            currentConvertedMeta.originalQ.explanation ||
                            currentVariant?.explanation ||
                            'Chưa có hướng dẫn chi tiết.'
                          }
                        />
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                currentQ.explanation && (
                  <div className="text-xs sm:text-sm text-[#1E1B4B] bg-white/90 rounded-xl border border-indigo-100 p-3 overflow-x-auto max-w-full">
                    <div className="text-[11px] font-extrabold text-[#4F46E5] mb-1">
                      Giải thích nhanh:
                    </div>
                    <MathText text={currentQ.explanation} />
                  </div>
                )
              )}

              {!(mode === 'survival_3_hearts' && hearts === 0) && (
                <div className="pt-1 flex justify-end">
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white text-xs sm:text-sm font-extrabold cursor-pointer shadow-xs"
                  >
                    <span>
                      {currentIdx + 1 >= playableQuestions.length ? 'Xem tổng kết' : 'Câu tiếp theo'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
