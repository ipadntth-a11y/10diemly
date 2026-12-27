import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CANONICAL_CURRICULUM_TRACKS,
  getDiagnosticQuestionsForTrack,
} from '../data/curriculumTracks';
import {
  clearRemediationItem,
  completeNodeCheckpoint,
  completeNodeMiniCheck,
  computeCompetencyFlags,
  createInitialCompetencyTrack,
  evaluateDiagnosticSubmission,
  getNodeLockStates,
  resolveXpProfile,
} from './competencyTrack';

test('XP never unlocks curriculum nodes before diagnostic is completed', () => {
  const track = CANONICAL_CURRICULUM_TRACKS.VL12_2026_2027;
  const initial = createInitialCompetencyTrack(track);
  const veryHighXp = resolveXpProfile(10000, 30);

  const states = getNodeLockStates(track, initial);
  assert.equal(states.every((s) => !s.isAccessible && s.status === 'locked'), true);
  assert.equal(states[0].lockReason, 'Hoàn thành bài chẩn đoán đầu vào');

  const flags = computeCompetencyFlags(initial, veryHighXp, track);
  assert.equal(flags.includes('diagnostic_pending'), true);
});

test('Diagnostic evaluation marks passing prefix provisional, stops at first failed node, locks subsequent nodes', () => {
  const track = CANONICAL_CURRICULUM_TRACKS.VL12_2026_2027;
  const questions = getDiagnosticQuestionsForTrack('VL12_2026_2027');

  // Pass B14 completely, fail B15, pass B16-B19 (should still remain LOCKED after B15!)
  const responses = {
    'D12-B14-TN1': { selectedOption: 'B' },
    'D12-B14-DS1': { tfAnswers: [true, true, false, true] },
    'D12-B15-TN1': { selectedOption: 'A' }, // wrong
    'D12-B15-TLN1': { textAnswer: '9.9' }, // wrong
    'D12-B16-DS1': { tfAnswers: [true, true, false, true] },
    'D12-B16-TLN1': { textAnswer: '2' },
    'D12-B17-TN1': { selectedOption: 'A' },
    'D12-B17-TLN1': { textAnswer: '4' },
    'D12-B18-TN1': { selectedOption: 'B' },
    'D12-B19-DS1': { tfAnswers: [true, true, false, true] },
  };

  const highXp = resolveXpProfile(2600, 12); // Tier 5
  const result = evaluateDiagnosticSubmission({
    track,
    questions,
    responses,
    completedAtIso: '2026-12-27T02:00:00.000Z',
    xpProfile: highXp,
  });

  const c = result.competencyTrack;
  assert.equal(c.diagnosticStatus, 'completed');
  assert.deepEqual(c.provisionalNodeIds, ['VL12_C3_B14']);
  assert.equal(c.currentNodeId, 'VL12_C3_B15');
  assert.deepEqual(c.unlockedNodeIds, ['VL12_C3_B14', 'VL12_C3_B15']);
  assert.deepEqual(c.remediationQueue, ['D12-B15-TN1', 'D12-B15-TLN1']);
  assert.equal(c.flags.includes('xp_high_rank_low'), true);
  assert.equal(c.flags.includes('behind_track'), true);

  const states = getNodeLockStates(track, c);
  assert.equal(states[0].status, 'provisional');
  assert.equal(states[1].status, 'current');
  assert.equal(states[2].status, 'locked');
  assert.equal(states[5].status, 'locked');
});

test('Sequential unlock requires BOTH >=70% checkpoint AND empty remediation queue for current node', () => {
  const track = CANONICAL_CURRICULUM_TRACKS.VL12_2026_2027;
  const questions = getDiagnosticQuestionsForTrack('VL12_2026_2027');
  const nodeLookup = (qId: string) => questions.find((q) => q.id === qId)?.nodeId || null;

  const evalRes = evaluateDiagnosticSubmission({
    track,
    questions,
    responses: {
      'D12-B14-TN1': { selectedOption: 'B' },
      'D12-B14-DS1': { tfAnswers: [true, true, false, true] },
      'D12-B15-TN1': { selectedOption: 'A' },
      'D12-B15-TLN1': { textAnswer: '0.4' }, // only 1 wrong in B15
    },
  });

  // High checkpoint score but remediation queue not cleared -> BLOCKED
  const blockedByRem = completeNodeCheckpoint({
    track,
    competency: evalRes.competencyTrack,
    nodeId: 'VL12_C3_B15',
    assessmentScorePct: 90,
    questionNodeLookup: nodeLookup,
  });
  assert.equal(blockedByRem.passed, false);
  assert.equal(blockedByRem.unlockedNextNodeId, null);

  // Clear remediation item, fail checkpoint (<70%) -> BLOCKED
  const cleared = clearRemediationItem({
    track,
    competency: evalRes.competencyTrack,
    questionId: 'D12-B15-TN1',
  });
  const blockedByScore = completeNodeCheckpoint({
    track,
    competency: cleared,
    nodeId: 'VL12_C3_B15',
    assessmentScorePct: 60,
    questionNodeLookup: nodeLookup,
  });
  assert.equal(blockedByScore.passed, false);

  // Clear remediation + score >=70% -> UNLOCKS B16!
  const unlocked = completeNodeCheckpoint({
    track,
    competency: cleared,
    nodeId: 'VL12_C3_B15',
    assessmentScorePct: 80,
    questionNodeLookup: nodeLookup,
  });
  assert.equal(unlocked.passed, true);
  assert.equal(unlocked.unlockedNextNodeId, 'VL12_C3_B16');
  assert.equal(unlocked.competencyTrack.currentNodeId, 'VL12_C3_B16');
  assert.equal(unlocked.competencyTrack.masteredNodeIds.includes('VL12_C3_B15'), true);
});

test('Provisional node graduates to mastered only after passing mini-check', () => {
  const track = CANONICAL_CURRICULUM_TRACKS.VL12_2026_2027;
  const questions = getDiagnosticQuestionsForTrack('VL12_2026_2027');
  const evalRes = evaluateDiagnosticSubmission({
    track,
    questions,
    responses: {
      'D12-B14-TN1': { selectedOption: 'B' },
      'D12-B14-DS1': { tfAnswers: [true, true, false, true] },
    },
  });

  const failedMini = completeNodeMiniCheck({
    track,
    competency: evalRes.competencyTrack,
    nodeId: 'VL12_C3_B14',
    miniCheckScorePct: 50,
  });
  assert.equal(failedMini.graduated, false);
  assert.equal(failedMini.competencyTrack.provisionalNodeIds.includes('VL12_C3_B14'), true);

  const passedMini = completeNodeMiniCheck({
    track,
    competency: failedMini.competencyTrack,
    nodeId: 'VL12_C3_B14',
    miniCheckScorePct: 100,
  });
  assert.equal(passedMini.graduated, true);
  assert.equal(passedMini.competencyTrack.provisionalNodeIds.includes('VL12_C3_B14'), false);
  assert.equal(passedMini.competencyTrack.masteredNodeIds.includes('VL12_C3_B14'), true);
});
