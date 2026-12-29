import type {
  CompetencyFlag,
  CurriculumNode,
  CurriculumTrack,
  DiagnosticQuestionItem,
  StudentCompetencyTrack,
  XpProfile,
} from '../types';
import { STUDENT_RANK_TIERS } from './studentGamification';
import { gradeWorkbookQuestion, type WorkbookResponseInput } from './workbookGrading';

export const HIGH_XP_TIER_THRESHOLD = 3;

export interface ResolvedNodeLockState {
  node: CurriculumNode;
  status: 'locked' | 'current' | 'provisional' | 'mastered';
  isAccessible: boolean;
  lockReason: string;
  diagnosticScorePct: number | null;
  checkpointScorePct: number | null;
  miniCheckScorePct: number | null;
  pendingRemediationIds: string[];
}

export function resolveXpProfile(totalXp: number, streakDays = 0): XpProfile {
  const safeXp = Math.max(0, Math.round(Number(totalXp) || 0));
  const safeStreak = Math.max(0, Math.floor(Number(streakDays) || 0));
  let tier = STUDENT_RANK_TIERS[0];
  for (const candidate of STUDENT_RANK_TIERS) {
    if (safeXp >= candidate.minXp) {
      tier = candidate;
    }
  }
  return {
    totalXp: safeXp,
    xpTier: tier.level,
    xpTierTitle: tier.title,
    streakDays: safeStreak,
  };
}

export function getSortedNodes(track: CurriculumTrack): CurriculumNode[] {
  return [...track.nodes].sort((a, b) => a.order - b.order);
}

export function createInitialCompetencyTrack(
  track: CurriculumTrack
): StudentCompetencyTrack {
  const sorted = getSortedNodes(track);
  const firstNodeId = sorted[0]?.nodeId || '';
  return {
    trackId: track.trackId,
    diagnosticStatus: 'locked',
    diagnosticCompletedAt: null,
    diagnosticAwayCount: 0,
    diagnosticAutoSubmitted: false,
    diagnosticScoreByNode: {},
    currentNodeId: firstNodeId,
    unlockedNodeIds: [],
    masteredNodeIds: [],
    provisionalNodeIds: [],
    remediationQueue: [],
    flags: ['diagnostic_pending'],
    checkpointScoresByNode: {},
    miniCheckScoresByNode: {},
  };
}

export function isDiagnosticCompleted(
  competency: StudentCompetencyTrack | null | undefined
): boolean {
  return Boolean(competency && competency.diagnosticStatus === 'completed');
}

function parseDiagnosticDsKey(raw: string): boolean[] {
  const parts = raw
    .split(/[|,;\s]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  const out: boolean[] = [];
  for (const part of parts) {
    const val = part.includes(':') ? part.split(':').pop()!.trim() : part;
    const upper = val.toUpperCase();
    if (upper === 'Đ' || upper === 'D' || upper === 'T' || upper === 'TRUE' || upper === '1') {
      out.push(true);
    } else if (upper === 'S' || upper === 'F' || upper === 'FALSE' || upper === '0') {
      out.push(false);
    }
  }
  return out;
}

function gradeDiagnosticQuestion(
  q: DiagnosticQuestionItem,
  response?: WorkbookResponseInput
) {
  const answerKey: string | boolean[] =
    q.type === 'DS' ? parseDiagnosticDsKey(q.answerKey) : q.answerKey;
  return gradeWorkbookQuestion(
    {
      id: q.id,
      grade: '12',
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
    response || {}
  );
}

export function evaluateDiagnosticSubmission(params: {
  track: CurriculumTrack;
  questions: DiagnosticQuestionItem[];
  responses: Record<string, WorkbookResponseInput>;
  completedAtIso?: string;
  xpProfile?: XpProfile;
  awayCount?: number;
  autoSubmitted?: boolean;
}): {
  competencyTrack: StudentCompetencyTrack;
  overallScorePct: number;
  nodeResults: Array<{
    nodeId: string;
    scorePct: number;
    passed: boolean;
    wrongQuestionIds: string[];
  }>;
  questionOutcomes: Record<string, { isCorrect: boolean; earnedPoints: number; maxPoints: number }>;
} {
  const { track, questions, responses, xpProfile } = params;
  const completedAtIso = params.completedAtIso || new Date().toISOString();
  const safeAwayCount = Math.max(0, Math.min(500, Math.floor(Number(params.awayCount) || 0)));
  const safeAutoSubmitted = Boolean(params.autoSubmitted);
  const sorted = getSortedNodes(track);

  const earnedByNode = new Map<string, number>();
  const possibleByNode = new Map<string, number>();
  const wrongByNode = new Map<string, string[]>();
  const questionOutcomes: Record<
    string,
    { isCorrect: boolean; earnedPoints: number; maxPoints: number }
  > = {};

  let totalEarned = 0;
  let totalPossible = 0;

  for (const q of questions) {
    const graded = gradeDiagnosticQuestion(q, responses[q.id]);
    questionOutcomes[q.id] = {
      isCorrect: graded.isCorrect,
      earnedPoints: graded.earnedPoints,
      maxPoints: graded.maxPoints,
    };
    totalEarned += graded.earnedPoints;
    totalPossible += graded.maxPoints;

    earnedByNode.set(q.nodeId, (earnedByNode.get(q.nodeId) || 0) + graded.earnedPoints);
    possibleByNode.set(q.nodeId, (possibleByNode.get(q.nodeId) || 0) + graded.maxPoints);

    if (!graded.isCorrect) {
      const list = wrongByNode.get(q.nodeId) || [];
      list.push(q.id);
      wrongByNode.set(q.nodeId, list);
    }
  }

  const diagnosticScoreByNode: Record<string, number> = {};
  const nodeResults: Array<{
    nodeId: string;
    scorePct: number;
    passed: boolean;
    wrongQuestionIds: string[];
  }> = [];

  for (const node of sorted) {
    const possible = possibleByNode.get(node.nodeId) || 0;
    const earned = earnedByNode.get(node.nodeId) || 0;
    const threshold = node.unlockThresholdPct ?? track.unlockThresholdPct ?? 70;
    const scorePct = possible > 0 ? Math.round((earned / possible) * 100) : 0;
    diagnosticScoreByNode[node.nodeId] = scorePct;
    nodeResults.push({
      nodeId: node.nodeId,
      scorePct,
      passed: possible > 0 && scorePct >= threshold,
      wrongQuestionIds: wrongByNode.get(node.nodeId) || [],
    });
  }

  // Strictly enforce sequential gate:
  // - Passed prefix nodes enter provisionalNodeIds and unlock the next node.
  // - First failed node becomes currentNodeId; its wrong IDs go into remediationQueue.
  // - All nodes AFTER currentNodeId remain LOCKED until currentNodeId is passed.
  const provisionalNodeIds: string[] = [];
  const unlockedNodeIds: string[] = [];
  const remediationQueue: string[] = [];
  let currentNodeId = sorted[sorted.length - 1]?.nodeId || '';
  let hitFailure = false;

  for (let i = 0; i < sorted.length; i += 1) {
    const node = sorted[i];
    const res = nodeResults[i];
    if (!hitFailure) {
      unlockedNodeIds.push(node.nodeId);
      if (res.passed) {
        provisionalNodeIds.push(node.nodeId);
      } else {
        hitFailure = true;
        currentNodeId = node.nodeId;
        remediationQueue.push(...res.wrongQuestionIds);
      }
    }
  }

  if (!hitFailure && sorted.length > 0) {
    // Passed every diagnostic node: unlock all as provisional, focus last node for mini-check confirmation
    currentNodeId = sorted[sorted.length - 1].nodeId;
  }

  const baseTrack: StudentCompetencyTrack = {
    trackId: track.trackId,
    diagnosticStatus: 'completed',
    diagnosticCompletedAt: completedAtIso,
    diagnosticAwayCount: safeAwayCount,
    diagnosticAutoSubmitted: safeAutoSubmitted,
    diagnosticScoreByNode,
    currentNodeId,
    unlockedNodeIds: Array.from(new Set(unlockedNodeIds)),
    masteredNodeIds: [],
    provisionalNodeIds: Array.from(new Set(provisionalNodeIds)),
    remediationQueue: Array.from(new Set(remediationQueue)),
    flags: [],
    checkpointScoresByNode: {},
    miniCheckScoresByNode: {},
  };

  baseTrack.flags = computeCompetencyFlags(baseTrack, xpProfile, track);

  return {
    competencyTrack: baseTrack,
    overallScorePct: totalPossible > 0 ? Math.round((totalEarned / totalPossible) * 100) : 0,
    nodeResults,
    questionOutcomes,
  };
}

export function getRemediationIdsForNode(
  competency: StudentCompetencyTrack,
  nodeId: string,
  questionNodeLookup?: (questionId: string) => string | null
): string[] {
  const queue = competency.remediationQueue || [];
  if (questionNodeLookup) {
    return queue.filter((qId) => questionNodeLookup(qId) === nodeId);
  }
  const shortMatch = nodeId.split('_').pop() || nodeId;
  return queue.filter(
    (qId) => qId.includes(nodeId) || qId.includes(`-${shortMatch}-`) || qId.includes(`_${shortMatch}_`)
  );
}

export function clearRemediationItem(params: {
  track: CurriculumTrack;
  competency: StudentCompetencyTrack;
  questionId: string;
  xpProfile?: XpProfile;
}): StudentCompetencyTrack {
  const { track, competency, questionId, xpProfile } = params;
  const nextQueue = (competency.remediationQueue || []).filter((id) => id !== questionId);
  const updated: StudentCompetencyTrack = {
    ...competency,
    remediationQueue: nextQueue,
  };
  updated.flags = computeCompetencyFlags(updated, xpProfile, track);
  return updated;
}

export function canUnlockNextNode(params: {
  node: CurriculumNode;
  assessmentScorePct: number;
  remainingRemediationForNode: number;
}): { allowed: boolean; reason: string } {
  const threshold = params.node.unlockThresholdPct ?? 70;
  if (params.remainingRemediationForNode > 0) {
    return {
      allowed: false,
      reason: `Cần hoàn thành ${params.remainingRemediationForNode} câu vá lỗ hổng của nấc này trước.`,
    };
  }
  if (params.assessmentScorePct < threshold) {
    return {
      allowed: false,
      reason: `Điểm chốt đạt ${params.assessmentScorePct}% (cần tối thiểu ${threshold}%).`,
    };
  }
  return {
    allowed: true,
    reason: 'Đủ điều kiện mở khóa nấc tiếp theo.',
  };
}

export function completeNodeCheckpoint(params: {
  track: CurriculumTrack;
  competency: StudentCompetencyTrack;
  nodeId: string;
  assessmentScorePct: number;
  questionNodeLookup?: (questionId: string) => string | null;
  xpProfile?: XpProfile;
}): {
  competencyTrack: StudentCompetencyTrack;
  unlockedNextNodeId: string | null;
  passed: boolean;
  message: string;
} {
  const { track, competency, nodeId, assessmentScorePct, questionNodeLookup, xpProfile } = params;
  const sorted = getSortedNodes(track);
  const idx = sorted.findIndex((n) => n.nodeId === nodeId);
  if (idx === -1) {
    return {
      competencyTrack: competency,
      unlockedNextNodeId: null,
      passed: false,
      message: 'Không tìm thấy nấc học tương ứng.',
    };
  }
  if (competency.diagnosticStatus !== 'completed') {
    return {
      competencyTrack: competency,
      unlockedNextNodeId: null,
      passed: false,
      message: 'Cần hoàn thành bài chẩn đoán đầu vào trước.',
    };
  }

  const node = sorted[idx];
  const pendingRem = getRemediationIdsForNode(competency, nodeId, questionNodeLookup);
  const gate = canUnlockNextNode({
    node,
    assessmentScorePct,
    remainingRemediationForNode: pendingRem.length,
  });

  const checkpointScoresByNode = {
    ...(competency.checkpointScoresByNode || {}),
    [nodeId]: Math.max(
      competency.checkpointScoresByNode?.[nodeId] || 0,
      Math.round(assessmentScorePct)
    ),
  };

  if (!gate.allowed) {
    const updated: StudentCompetencyTrack = {
      ...competency,
      checkpointScoresByNode,
    };
    updated.flags = computeCompetencyFlags(updated, xpProfile, track);
    return {
      competencyTrack: updated,
      unlockedNextNodeId: null,
      passed: false,
      message: gate.reason,
    };
  }

  const nextNode = sorted[idx + 1] || null;
  const masteredNodeIds = Array.from(new Set([...(competency.masteredNodeIds || []), nodeId]));
  const provisionalNodeIds = (competency.provisionalNodeIds || []).filter((id) => id !== nodeId);
  const unlockedNodeIds = Array.from(
    new Set([
      ...(competency.unlockedNodeIds || []),
      nodeId,
      ...(nextNode ? [nextNode.nodeId] : []),
    ])
  );

  const updated: StudentCompetencyTrack = {
    ...competency,
    checkpointScoresByNode,
    masteredNodeIds,
    provisionalNodeIds,
    unlockedNodeIds,
    currentNodeId: nextNode ? nextNode.nodeId : nodeId,
  };
  updated.flags = computeCompetencyFlags(updated, xpProfile, track);

  return {
    competencyTrack: updated,
    unlockedNextNodeId: nextNode?.nodeId || null,
    passed: true,
    message: nextNode
      ? `Đã vượt nấc "${node.title}" và mở khóa nấc ${nextNode.order}: "${nextNode.title}".`
      : `Chúc mừng! Bạn đã làm chủ toàn bộ nấc cuối "${node.title}".`,
  };
}

export function completeNodeMiniCheck(params: {
  track: CurriculumTrack;
  competency: StudentCompetencyTrack;
  nodeId: string;
  miniCheckScorePct: number;
  xpProfile?: XpProfile;
}): {
  competencyTrack: StudentCompetencyTrack;
  graduated: boolean;
  message: string;
} {
  const { track, competency, nodeId, miniCheckScorePct, xpProfile } = params;
  const node = track.nodes.find((n) => n.nodeId === nodeId);
  const threshold = node?.unlockThresholdPct ?? track.unlockThresholdPct ?? 70;
  const passed = Math.round(miniCheckScorePct) >= threshold;

  const miniCheckScoresByNode = {
    ...(competency.miniCheckScoresByNode || {}),
    [nodeId]: Math.max(
      competency.miniCheckScoresByNode?.[nodeId] || 0,
      Math.round(miniCheckScorePct)
    ),
  };

  if (!passed) {
    const updated: StudentCompetencyTrack = {
      ...competency,
      miniCheckScoresByNode,
    };
    updated.flags = computeCompetencyFlags(updated, xpProfile, track);
    return {
      competencyTrack: updated,
      graduated: false,
      message: `Mini-check đạt ${Math.round(miniCheckScorePct)}% (cần ≥${threshold}% để xác nhận vững chắc).`,
    };
  }

  const masteredNodeIds = Array.from(new Set([...(competency.masteredNodeIds || []), nodeId]));
  const provisionalNodeIds = (competency.provisionalNodeIds || []).filter((id) => id !== nodeId);
  const updated: StudentCompetencyTrack = {
    ...competency,
    miniCheckScoresByNode,
    masteredNodeIds,
    provisionalNodeIds,
  };
  updated.flags = computeCompetencyFlags(updated, xpProfile, track);

  return {
    competencyTrack: updated,
    graduated: true,
    message: `Đã xác nhận vững nấc "${node?.title || nodeId}"!`,
  };
}

export function computeCompetencyFlags(
  competency: StudentCompetencyTrack,
  xpProfile: XpProfile | null | undefined,
  track: CurriculumTrack
): CompetencyFlag[] {
  const flags = new Set<CompetencyFlag>();
  const sorted = getSortedNodes(track);

  if (competency.diagnosticStatus !== 'completed') {
    flags.add('diagnostic_pending');
  }

  const currentOrder =
    sorted.find((n) => n.nodeId === competency.currentNodeId)?.order ?? 1;
  const expectedOrder = track.expectedNodeOrder || 3;

  if (competency.diagnosticStatus === 'completed' && currentOrder < expectedOrder) {
    flags.add('behind_track');
  }

  // Flag students who have high XP tier (very active) yet low diagnostic or stalled node progress
  const tier = xpProfile?.xpTier || 1;
  const scores = Object.values(competency.diagnosticScoreByNode || {});
  const avgDiagPct =
    scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : null;
  const lowDiag = avgDiagPct !== null && avgDiagPct < (track.unlockThresholdPct || 70);
  const stalledLow = currentOrder < expectedOrder || (competency.remediationQueue || []).length >= 2;
  if (
    tier >= HIGH_XP_TIER_THRESHOLD &&
    competency.diagnosticStatus === 'completed' &&
    (lowDiag || stalledLow)
  ) {
    flags.add('xp_high_rank_low');
  }

  if ((competency.remediationQueue || []).length >= 3 || lowDiag) {
    flags.add('low_mastery');
  }

  if ((competency.diagnosticAwayCount || 0) >= 3) {
    flags.add('poor_conduct');
  }

  return Array.from(flags);
}

export function enqueueRemediationItems(params: {
  track: CurriculumTrack;
  competency: StudentCompetencyTrack;
  questionIds: string[];
  xpProfile?: XpProfile | null;
}): StudentCompetencyTrack {
  const { track, competency, questionIds, xpProfile } = params;
  const clean = questionIds.map((id) => id.trim()).filter(Boolean);
  if (clean.length === 0) return competency;
  const nextQueue = Array.from(new Set([...(competency.remediationQueue || []), ...clean])).slice(0, 80);
  const updated: StudentCompetencyTrack = {
    ...competency,
    remediationQueue: nextQueue,
  };
  updated.flags = computeCompetencyFlags(updated, xpProfile, track);
  return updated;
}

export interface WorkbookConductEvaluation {
  conductLevel: 'good' | 'slow_weak' | 'poor_conduct';
  conductReasons: string[];
  flags: CompetencyFlag[];
  isOverdue: boolean;
  skipRatePct: number;
  accuracyPct: number;
  praiseTitle: string;
  praiseMessage: string;
  warningTitle: string;
  warningMessage: string;
}

export function evaluateWorkbookConductAndAlerts(params: {
  totalQuestions: number;
  answeredCount: number;
  correctCount: number;
  unansweredCount?: number;
  wrongCount?: number;
  status: 'not_started' | 'in_progress' | 'draft' | 'submitted';
  dueAtIso?: string;
  submittedAtIso?: string;
  awayCount?: number;
}): WorkbookConductEvaluation {
  const total = Math.max(0, params.totalQuestions);
  const answered = Math.max(0, params.answeredCount);
  const correct = Math.max(0, params.correctCount);
  const unanswered =
    typeof params.unansweredCount === 'number'
      ? Math.max(0, params.unansweredCount)
      : Math.max(0, total - answered);
  const wrong =
    typeof params.wrongCount === 'number'
      ? Math.max(0, params.wrongCount)
      : Math.max(0, answered - correct);
  const skipRatePct = total > 0 ? Math.round((unanswered / total) * 100) : 0;
  const accuracyPct = total > 0 ? Math.round((correct / total) * 100) : 0;

  const dueMs = params.dueAtIso ? new Date(params.dueAtIso).getTime() : NaN;
  const refMs = params.submittedAtIso ? new Date(params.submittedAtIso).getTime() : Date.now();
  const isOverdue = Number.isFinite(dueMs) && dueMs > 0 && refMs > dueMs;
  const isSubmitted = params.status === 'submitted';
  const awayCount = Math.max(0, Math.floor(params.awayCount || 0));

  const reasons: string[] = [];
  const flags = new Set<CompetencyFlag>();

  const poorByOverdueUnsubmitted = isOverdue && !isSubmitted;
  const poorByHighSkip = isSubmitted && total >= 3 && skipRatePct >= 40;
  const poorByEmptySubmit = isSubmitted && total > 0 && answered === 0;
  const poorByAway = awayCount >= 3;

  if (poorByOverdueUnsubmitted) {
    reasons.push('Quá hạn nộp bài nhưng chưa hoàn thành nộp bài.');
    flags.add('behind_track');
  }
  if (poorByHighSkip || poorByEmptySubmit) {
    reasons.push(`Bỏ trống ${unanswered}/${total} câu (${skipRatePct}%).`);
    flags.add('poor_conduct');
  }
  if (poorByAway) {
    reasons.push(`Thoát khỏi màn hình làm bài ${awayCount} lần.`);
    flags.add('poor_conduct');
  }

  if (poorByOverdueUnsubmitted || poorByHighSkip || poorByEmptySubmit || poorByAway) {
    flags.add('poor_conduct');
    return {
      conductLevel: 'poor_conduct',
      conductReasons: reasons,
      flags: Array.from(flags),
      isOverdue,
      skipRatePct,
      accuracyPct,
      praiseTitle: '',
      praiseMessage: '',
      warningTitle: 'CẢNH BÁO Ý THỨC LÀM BÀI CHƯA TỐT',
      warningMessage: reasons.join(' '),
    };
  }

  const isLowMastery =
    (answered >= 3 && accuracyPct < 55) || (wrong >= 3 && accuracyPct < 65);
  const isSlowBehind =
    isOverdue || (isSubmitted && skipRatePct >= 15) || (!isSubmitted && total > 0 && answered === 0 && Boolean(params.dueAtIso));

  if (isLowMastery) {
    flags.add('low_mastery');
    reasons.push(`Làm sai ${wrong} câu (độ chính xác ${accuracyPct}%).`);
  }
  if (isSlowBehind) {
    flags.add('behind_track');
    if (isOverdue) reasons.push('Nộp bài sau hạn quy định.');
    if (skipRatePct >= 15) reasons.push(`Còn bỏ trống ${unanswered} câu.`);
  }

  if (isLowMastery || isSlowBehind) {
    return {
      conductLevel: 'slow_weak',
      conductReasons: reasons,
      flags: Array.from(flags),
      isOverdue,
      skipRatePct,
      accuracyPct,
      praiseTitle: '',
      praiseMessage: '',
      warningTitle: 'Cần ôn tập & bổ sung lỗ hổng kiến thức',
      warningMessage: reasons.join(' '),
    };
  }

  return {
    conductLevel: 'good',
    conductReasons: ['Hoàn thành bài đúng tiến độ, thái độ nghiêm túc.'],
    flags: [],
    isOverdue: false,
    skipRatePct,
    accuracyPct,
    praiseTitle: 'Xuất sắc! Phong độ rất ổn định',
    praiseMessage:
      answered > 0
        ? `Bạn đang duy trì tốt nhịp độ học (đúng ${correct}/${total} câu, không bỏ sót bài). Tiếp tục giữ phong độ nhé!`
        : 'Bạn không có bài tập quá hạn hay tồn đọng. Bắt đầu khai bút làm bài ngay để nhận +10 XP!',
    warningTitle: '',
    warningMessage: '',
  };
}

export function getNodeLockStates(
  track: CurriculumTrack,
  competency: StudentCompetencyTrack,
  questionNodeLookup?: (questionId: string) => string | null
): ResolvedNodeLockState[] {
  const sorted = getSortedNodes(track);
  const unlockedSet = new Set(competency.unlockedNodeIds || []);
  const masteredSet = new Set(competency.masteredNodeIds || []);
  const provisionalSet = new Set(competency.provisionalNodeIds || []);

  return sorted.map((node, index) => {
    const pendingRem = getRemediationIdsForNode(competency, node.nodeId, questionNodeLookup);
    const diagScore =
      node.nodeId in (competency.diagnosticScoreByNode || {})
        ? competency.diagnosticScoreByNode[node.nodeId]
        : null;
    const checkpointScore =
      competency.checkpointScoresByNode && node.nodeId in competency.checkpointScoresByNode
        ? competency.checkpointScoresByNode[node.nodeId]
        : null;
    const miniCheckScore =
      competency.miniCheckScoresByNode && node.nodeId in competency.miniCheckScoresByNode
        ? competency.miniCheckScoresByNode[node.nodeId]
        : null;

    if (competency.diagnosticStatus !== 'completed') {
      return {
        node,
        status: 'locked',
        isAccessible: false,
        lockReason: 'Hoàn thành bài chẩn đoán đầu vào',
        diagnosticScorePct: diagScore,
        checkpointScorePct: checkpointScore,
        miniCheckScorePct: miniCheckScore,
        pendingRemediationIds: pendingRem,
      };
    }

    if (masteredSet.has(node.nodeId)) {
      return {
        node,
        status: 'mastered',
        isAccessible: true,
        lockReason: '',
        diagnosticScorePct: diagScore,
        checkpointScorePct: checkpointScore,
        miniCheckScorePct: miniCheckScore,
        pendingRemediationIds: pendingRem,
      };
    }

    if (provisionalSet.has(node.nodeId)) {
      return {
        node,
        status: 'provisional',
        isAccessible: true,
        lockReason: '',
        diagnosticScorePct: diagScore,
        checkpointScorePct: checkpointScore,
        miniCheckScorePct: miniCheckScore,
        pendingRemediationIds: pendingRem,
      };
    }

    if (competency.currentNodeId === node.nodeId || unlockedSet.has(node.nodeId)) {
      return {
        node,
        status: 'current',
        isAccessible: true,
        lockReason: '',
        diagnosticScorePct: diagScore,
        checkpointScorePct: checkpointScore,
        miniCheckScorePct: miniCheckScore,
        pendingRemediationIds: pendingRem,
      };
    }

    const prevNode = sorted[index - 1];
    const threshold = prevNode?.unlockThresholdPct ?? track.unlockThresholdPct ?? 70;
    return {
      node,
      status: 'locked',
      isAccessible: false,
      lockReason: prevNode
        ? `Đạt ≥${threshold}% chốt Nấc ${prevNode.order} & sạch câu vá lỗ hổng`
        : 'Hoàn thành bài chẩn đoán đầu vào',
      diagnosticScorePct: diagScore,
      checkpointScorePct: checkpointScore,
      miniCheckScorePct: miniCheckScore,
      pendingRemediationIds: pendingRem,
    };
  });
}

export function getCompetencyPositionLabel(
  track: CurriculumTrack,
  competency: StudentCompetencyTrack | null | undefined
): string {
  const sorted = getSortedNodes(track);
  const total = sorted.length;
  if (!competency || competency.diagnosticStatus !== 'completed') {
    return `Chưa chẩn đoán · 0/${total} nấc`;
  }
  const currentIdx = sorted.findIndex((n) => n.nodeId === competency.currentNodeId);
  const order = currentIdx >= 0 ? sorted[currentIdx].order : 1;
  const masteredCount = competency.masteredNodeIds?.length || 0;
  if (masteredCount >= total && total > 0) {
    return `Hoàn tất ${total}/${total} nấc · Vững chắc`;
  }
  const hasRem = (competency.remediationQueue || []).length > 0;
  if (hasRem) {
    return `Nấc ${order}/${total} · Đang vá lỗ hổng`;
  }
  if ((competency.provisionalNodeIds || []).includes(competency.currentNodeId)) {
    return `Nấc ${order}/${total} · Chờ mini-check`;
  }
  return `Nấc ${order}/${total} · Đang chinh phục`;
}

export function getCompetencyFlagMeta(flag: CompetencyFlag): {
  label: string;
  description: string;
  toneClass: string;
} {
  switch (flag) {
    case 'diagnostic_pending':
      return {
        label: 'Chưa chẩn đoán',
        description: 'Học sinh chưa hoàn thành bài kiểm tra chẩn đoán đầu vào bắt buộc.',
        toneClass: 'bg-amber-50 text-amber-900 border-amber-300',
      };
    case 'xp_high_rank_low':
      return {
        label: 'XP cao · Nấc thấp',
        description: 'Mức độ tương tác/XP cao nhưng vị trí năng lực còn thấp hoặc vướng lỗ hổng.',
        toneClass: 'bg-rose-50 text-rose-800 border-rose-300',
      };
    case 'behind_track':
      return {
        label: 'Chậm tiến độ',
        description: 'Chưa hoàn thành hoặc nộp trễ hạn so với mốc tiến độ dự kiến của lớp.',
        toneClass: 'bg-orange-50 text-orange-900 border-orange-300',
      };
    case 'low_mastery':
      return {
        label: 'Yếu kiến thức',
        description: 'Tỉ lệ làm đúng thấp hoặc còn nhiều câu tương tự cần vá lỗ hổng.',
        toneClass: 'bg-amber-50 text-amber-900 border-amber-300',
      };
    case 'poor_conduct':
      return {
        label: 'Ý thức kém',
        description: 'Quá hạn chưa nộp, bỏ trống nhiều câu hoặc rời màn hình làm bài nhiều lần.',
        toneClass: 'bg-red-50 text-red-900 border-red-400',
      };
  }
}

export function normalizeLoadedCompetencyTrack(
  raw: StudentCompetencyTrack | null | undefined,
  track: CurriculumTrack,
  xpProfile?: XpProfile | null
): StudentCompetencyTrack {
  if (!raw || raw.trackId !== track.trackId) {
    return createInitialCompetencyTrack(track);
  }
  const normalized: StudentCompetencyTrack = {
    trackId: track.trackId,
    diagnosticStatus:
      raw.diagnosticStatus === 'completed' || raw.diagnosticStatus === 'in_progress'
        ? raw.diagnosticStatus
        : 'locked',
    diagnosticCompletedAt: raw.diagnosticCompletedAt || null,
    diagnosticAwayCount: Math.max(0, Math.min(500, Math.floor(Number(raw.diagnosticAwayCount) || 0))),
    diagnosticAutoSubmitted: Boolean(raw.diagnosticAutoSubmitted),
    diagnosticScoreByNode: raw.diagnosticScoreByNode || {},
    currentNodeId: raw.currentNodeId || track.nodes[0]?.nodeId || '',
    unlockedNodeIds: Array.isArray(raw.unlockedNodeIds) ? raw.unlockedNodeIds : [],
    masteredNodeIds: Array.isArray(raw.masteredNodeIds) ? raw.masteredNodeIds : [],
    provisionalNodeIds: Array.isArray(raw.provisionalNodeIds) ? raw.provisionalNodeIds : [],
    remediationQueue: Array.isArray(raw.remediationQueue) ? raw.remediationQueue : [],
    flags: [],
    checkpointScoresByNode: raw.checkpointScoresByNode || {},
    miniCheckScoresByNode: raw.miniCheckScoresByNode || {},
  };
  normalized.flags = computeCompetencyFlags(normalized, xpProfile, track);
  return normalized;
}
