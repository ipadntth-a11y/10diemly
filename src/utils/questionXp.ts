import type {
  QuestionXpConfig,
  WorkbookInteractivePinType,
  WorkbookQuestion,
  WorkbookQuestionType,
} from '../types';

export const DEFAULT_QUESTION_XP_CONFIG: Record<WorkbookQuestionType, QuestionXpConfig> = {
  TN: {
    baseXp: 5,
    retryMultiplier: 0.5,
    remediationBonusXp: 2,
    maxXpPerQuestion: 8,
    awardOnPartialDs: false,
  },
  DS: {
    baseXp: 12,
    retryMultiplier: 0.5,
    remediationBonusXp: 4,
    maxXpPerQuestion: 16,
    awardOnPartialDs: true,
  },
  TLN: {
    baseXp: 10,
    retryMultiplier: 0.5,
    remediationBonusXp: 4,
    maxXpPerQuestion: 15,
    awardOnPartialDs: false,
  },
};

export function pinTypeToQuestionType(pinType: WorkbookInteractivePinType): WorkbookQuestionType {
  if (pinType === 'box_tf') return 'DS';
  if (pinType === 'work_photo') return 'TLN';
  return 'TN';
}

function clampNonNegative(val: unknown, fallback: number): number {
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0) return fallback;
  return num;
}

export function getDefaultQuestionXpConfig(type: WorkbookQuestionType): QuestionXpConfig {
  const base = DEFAULT_QUESTION_XP_CONFIG[type] || DEFAULT_QUESTION_XP_CONFIG.TN;
  return { ...base };
}

export function resolveQuestionXpConfig(
  type: WorkbookQuestionType,
  override?: Partial<QuestionXpConfig> | null
): QuestionXpConfig {
  const defaults = getDefaultQuestionXpConfig(type);
  if (!override || typeof override !== 'object') return defaults;

  const baseXp = Math.round(clampNonNegative(override.baseXp, defaults.baseXp));
  const retryMultiplierRaw = Number(override.retryMultiplier);
  const retryMultiplier =
    Number.isFinite(retryMultiplierRaw) && retryMultiplierRaw >= 0 && retryMultiplierRaw <= 2
      ? Math.round(retryMultiplierRaw * 100) / 100
      : defaults.retryMultiplier;
  const remediationBonusXp = Math.round(
    clampNonNegative(override.remediationBonusXp, defaults.remediationBonusXp)
  );
  const hasExplicitMax =
    override.maxXpPerQuestion !== undefined && Number.isFinite(Number(override.maxXpPerQuestion));
  const maxXpPerQuestion = hasExplicitMax
    ? Math.max(baseXp, Math.round(clampNonNegative(override.maxXpPerQuestion, defaults.maxXpPerQuestion)))
    : Math.max(defaults.maxXpPerQuestion, baseXp + remediationBonusXp);

  const awardOnPartialDs =
    typeof override.awardOnPartialDs === 'boolean'
      ? override.awardOnPartialDs
      : type === 'DS'
        ? true
        : defaults.awardOnPartialDs;

  return {
    baseXp,
    retryMultiplier,
    remediationBonusXp,
    maxXpPerQuestion,
    awardOnPartialDs,
  };
}

/**
 * Helper for teachers quickly overriding just the single baseXp value on Preview.
 * Keeps retryMultiplier, remediationBonusXp, and awardOnPartialDs intact and lifts
 * maxXpPerQuestion so the override is never silently clipped by the default cap.
 */
export function buildOverriddenXpConfig(
  type: WorkbookQuestionType,
  currentOverride: Partial<QuestionXpConfig> | undefined,
  nextBaseXp: number
): QuestionXpConfig {
  const current = resolveQuestionXpConfig(type, currentOverride);
  const cleanBase = Math.max(0, Math.min(200, Math.round(Number.isFinite(nextBaseXp) ? nextBaseXp : current.baseXp)));
  const defaults = getDefaultQuestionXpConfig(type);
  return {
    ...current,
    baseXp: cleanBase,
    maxXpPerQuestion: Math.max(defaults.maxXpPerQuestion, cleanBase + current.remediationBonusXp),
  };
}

export function attachDefaultXpConfig(question: WorkbookQuestion): WorkbookQuestion {
  if (question.isNoteBlock) return question;
  return {
    ...question,
    xpConfig: resolveQuestionXpConfig(question.type, question.xpConfig),
  };
}

export interface ComputeQuestionXpParams {
  type: WorkbookQuestionType;
  xpConfig?: Partial<QuestionXpConfig> | null;
  isCorrect: boolean;
  isPartial?: boolean;
  correctStatementsCount?: number;
  totalStatementsCount?: number;
  attemptNumber?: number;
  alreadyEarnedXp?: number;
  isRemediationClear?: boolean;
  awardOnPartialDs?: boolean;
}

export interface QuestionXpAwardResult {
  xpEarned: number;
  cumulativeXp: number;
  remainingXp: number;
  config: QuestionXpConfig;
  reason: 'first_full' | 'partial_ds' | 'retry' | 'remediation_bonus' | 'capped' | 'incorrect';
}

/**
 * Computes incremental XP earned for a single question attempt.
 * Strictly isolated from grading points (earnedPoints), accuracyPct, competency track,
 * roadmap unlocks, and remediationQueue completion.
 */
export function computeQuestionXpAward(params: ComputeQuestionXpParams): QuestionXpAwardResult {
  const config = resolveQuestionXpConfig(params.type, params.xpConfig);
  const alreadyEarned = Math.max(0, Math.round(clampNonNegative(params.alreadyEarnedXp, 0)));
  const attemptNumber = Math.max(1, Math.floor(Number(params.attemptNumber) || 1));
  const remainingBefore = Math.max(0, config.maxXpPerQuestion - alreadyEarned);

  if (remainingBefore <= 0) {
    return {
      xpEarned: 0,
      cumulativeXp: alreadyEarned,
      remainingXp: 0,
      config,
      reason: 'capped',
    };
  }

  let rawXp = 0;
  let reason: QuestionXpAwardResult['reason'] = 'incorrect';
  const allowPartialDs =
    typeof params.awardOnPartialDs === 'boolean'
      ? params.awardOnPartialDs
      : Boolean(config.awardOnPartialDs);

  if (params.type === 'DS') {
    const totalSub = Math.max(1, Math.floor(Number(params.totalStatementsCount) || 4));
    const rightSub = Math.max(
      0,
      Math.min(
        totalSub,
        params.isCorrect
          ? totalSub
          : Math.floor(Number(params.correctStatementsCount) || 0)
      )
    );
    if (params.isCorrect) {
      rawXp = config.baseXp;
      reason = attemptNumber > 1 ? 'retry' : 'first_full';
    } else if (allowPartialDs && (params.isPartial || rightSub > 0) && rightSub > 0) {
      rawXp = Math.round((config.baseXp * rightSub) / totalSub);
      reason = attemptNumber > 1 ? 'retry' : 'partial_ds';
    }
  } else if (params.isCorrect) {
    rawXp = config.baseXp;
    reason = attemptNumber > 1 ? 'retry' : 'first_full';
  }

  // Apply retry multiplier on repeat attempts (attemptNumber >= 2)
  if (rawXp > 0 && attemptNumber > 1) {
    rawXp = Math.round(rawXp * config.retryMultiplier);
  }

  // Add remediation bonus strictly when clearing a remediation item correctly
  if (params.isRemediationClear && params.isCorrect && config.remediationBonusXp > 0) {
    rawXp += config.remediationBonusXp;
    reason = 'remediation_bonus';
  }

  const xpEarned = Math.max(0, Math.min(remainingBefore, Math.round(rawXp)));
  const cumulativeXp = alreadyEarned + xpEarned;

  if (xpEarned === 0 && reason !== 'incorrect') {
    reason = remainingBefore <= 0 ? 'capped' : 'retry';
  }

  return {
    xpEarned,
    cumulativeXp,
    remainingXp: Math.max(0, config.maxXpPerQuestion - cumulativeXp),
    config,
    reason,
  };
}

export interface QuestionXpLedgerEntry {
  earnedXp: number;
  attempts: number;
}

export type QuestionXpLedger = Record<string, QuestionXpLedgerEntry>;

export function loadQuestionXpLedger(storageKey: string): QuestionXpLedger {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    const out: QuestionXpLedger = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (!v || typeof v !== 'object') continue;
      const entry = v as Partial<QuestionXpLedgerEntry>;
      out[k] = {
        earnedXp: Math.max(0, Math.round(Number(entry.earnedXp) || 0)),
        attempts: Math.max(0, Math.floor(Number(entry.attempts) || 0)),
      };
    }
    return out;
  } catch {
    return {};
  }
}

export function saveQuestionXpLedger(storageKey: string, ledger: QuestionXpLedger): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify(ledger));
  } catch {
    // ignore storage quota errors
  }
}
