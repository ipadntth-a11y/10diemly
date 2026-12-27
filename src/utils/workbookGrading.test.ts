import assert from 'node:assert/strict';
import test from 'node:test';
import {
  countAnsweredWorkbookQuestions,
  VAT_LI_12_CHUONG_3_SAMPLE_QUESTIONS,
} from '../data/vatLi12Chuong3WorkbookSample';
import type { WorkbookQuestion } from '../types';
import {
  gradeWorkbookQuestion,
  parseFlexibleNumericValue,
  parseOptionLetterSet,
} from './workbookGrading';
import { parseWorkbookAnswerKeyPatches } from './workbookParser';

const byId = new Map<string, WorkbookQuestion>(
  VAT_LI_12_CHUONG_3_SAMPLE_QUESTIONS.map((q) => [q.id, q])
);

function mustGetQuestion(id: string): WorkbookQuestion {
  const q = byId.get(id);
  assert.ok(q, `Missing expected question ${id}`);
  return q;
}

test('VL12_C3 bank has exact 491 questions, exact type split, zero duplicates, zero PENDING keys, and stays < 800KB UTF-8', () => {
  const all = VAT_LI_12_CHUONG_3_SAMPLE_QUESTIONS;
  assert.equal(all.length, 491);

  const ids = new Set<string>();
  let tnCount = 0;
  let dsCount = 0;
  let tlnCount = 0;

  for (const q of all) {
    assert.equal(ids.has(q.id), false, `Duplicate question id: ${q.id}`);
    ids.add(q.id);
    if (q.type === 'TN') tnCount += 1;
    else if (q.type === 'DS') dsCount += 1;
    else if (q.type === 'TLN') tlnCount += 1;
  }

  assert.equal(tnCount, 331);
  assert.equal(dsCount, 48);
  assert.equal(tlnCount, 112);

  const answeredStats = countAnsweredWorkbookQuestions(all);
  assert.equal(answeredStats.total, 491);
  assert.equal(answeredStats.withValidKey, 491);
  assert.equal(answeredStats.pendingCount, 0);

  const payloadBytes = Buffer.byteLength(JSON.stringify(all), 'utf8');
  assert.ok(payloadBytes < 800_000, `Expected payload < 800000 bytes, got ${payloadBytes}`);
});

test('parseFlexibleNumericValue handles Vietnamese decimals, units, scientific notation, roots, and rejects trig/equations', () => {
  assert.equal(parseFlexibleNumericValue('0,02cos(100πt)'), null);
  assert.equal(parseFlexibleNumericValue('2πsin(100πt)'), null);
  assert.equal(parseFlexibleNumericValue('I0=√2 A'), null);
  assert.equal(parseFlexibleNumericValue('e'), null);

  assert.ok(Math.abs((parseFlexibleNumericValue('2,5.10^-5') ?? NaN) - 2.5e-5) < 1e-12);
  assert.ok(Math.abs((parseFlexibleNumericValue('2,5.10⁻⁵ T') ?? NaN) - 2.5e-5) < 1e-12);
  assert.ok(Math.abs((parseFlexibleNumericValue('50 μT') ?? NaN) - 50) < 1e-9);
  assert.ok(Math.abs((parseFlexibleNumericValue('20sqrt(6)') ?? NaN) - 20 * Math.sqrt(6)) < 1e-9);
  assert.ok(Math.abs((parseFlexibleNumericValue('√3/15 N') ?? NaN) - Math.sqrt(3) / 15) < 1e-9);
  assert.ok(Math.abs((parseFlexibleNumericValue('1250 vòng/m') ?? NaN) - 1250) < 1e-9);
  assert.ok(Math.abs((parseFlexibleNumericValue('30°') ?? NaN) - 30) < 1e-9);
});

test('parseOptionLetterSet and multi-letter TN grading accept any valid option', () => {
  assert.equal(parseOptionLetterSet('ba'), 'AB');
  assert.equal(parseOptionLetterSet('PENDING'), 'PENDING');
  assert.equal(parseOptionLetterSet('d, b'), 'BD');

  const q1 = mustGetQuestion('B15-TN-068');
  assert.equal(gradeWorkbookQuestion(q1, { selectedOption: 'A' }).isCorrect, true);
  assert.equal(gradeWorkbookQuestion(q1, { selectedOption: 'B' }).isCorrect, true);
  assert.equal(gradeWorkbookQuestion(q1, { selectedOption: 'C' }).isCorrect, false);

  const q2 = mustGetQuestion('B16-TN-065');
  assert.equal(gradeWorkbookQuestion(q2, { selectedOption: 'B' }).isCorrect, true);
  assert.equal(gradeWorkbookQuestion(q2, { selectedOption: 'D' }).isCorrect, true);
  assert.equal(gradeWorkbookQuestion(q2, { selectedOption: 'A' }).isCorrect, false);
});

test('DS grading applies GDPT 2018 partial credit accurately', () => {
  const b14ds1 = mustGetQuestion('B14-DS-001');
  assert.ok(Array.isArray(b14ds1.answerKey) && b14ds1.answerKey.length === 4);

  const full = gradeWorkbookQuestion(b14ds1, { tfAnswers: [...b14ds1.answerKey] });
  assert.equal(full.isCorrect, true);
  assert.equal(full.isPartial, false);
  assert.equal(full.earnedPoints, b14ds1.points);

  const wrongOne = [...b14ds1.answerKey];
  wrongOne[0] = !wrongOne[0];
  const threeOfFour = gradeWorkbookQuestion(b14ds1, { tfAnswers: wrongOne });
  assert.equal(threeOfFour.isCorrect, false);
  assert.equal(threeOfFour.isPartial, true);
  assert.equal(threeOfFour.earnedPoints, Math.round(b14ds1.points * 0.5 * 1000) / 1000);

  const b16ds14 = mustGetQuestion('B16-DS-014');
  assert.ok(Array.isArray(b16ds14.answerKey) && b16ds14.answerKey.length >= 4);
  const full16 = gradeWorkbookQuestion(b16ds14, { tfAnswers: b16ds14.answerKey.slice(0, 4) });
  assert.equal(full16.isCorrect, true);
});

test('TLN grading handles multi-part pipes, per-slot alternatives, zero-guard, partial credit, symbolic expressions, and review flags', () => {
  const tln001 = mustGetQuestion('B15-TLN-001');
  const full001 = gradeWorkbookQuestion(tln001, { textAnswer: '0,18 N | 0 | 0,13 N' });
  assert.equal(full001.isCorrect, true);
  assert.equal(full001.earnedPoints, tln001.points);

  const partial001 = gradeWorkbookQuestion(tln001, { textAnswer: '0,18 | 0 | 99' });
  assert.equal(partial001.isCorrect, false);
  assert.equal(partial001.isPartial, true);
  assert.ok(partial001.earnedPoints > 0 && partial001.earnedPoints < tln001.points);

  // Scientific notation & zero-guard
  const tln011 = mustGetQuestion('B15-TLN-011');
  assert.equal(
    gradeWorkbookQuestion(tln011, { textAnswer: '2.10^-5 N | 4.10⁻⁶ N' }).isCorrect,
    true
  );
  const zeroWrong = gradeWorkbookQuestion(tln011, { textAnswer: '0 | 0' });
  assert.equal(zeroWrong.isCorrect, false);
  assert.equal(zeroWrong.earnedPoints, 0);

  // Per-slot `||` inside `|` sequence
  const tln049 = mustGetQuestion('B15-TLN-049');
  assert.equal(
    gradeWorkbookQuestion(tln049, { textAnswer: '50 μT | 33,3 μT | 140 μT | 65,6 μT' }).isCorrect,
    true
  );
  assert.equal(
    gradeWorkbookQuestion(tln049, { textAnswer: '5e-5 | 3.33e-5 | 1.4e-4 | 6.56e-5' }).isCorrect,
    true
  );
  assert.equal(
    gradeWorkbookQuestion(tln049, { textAnswer: '0 | 0 | 0 | 0' }).isCorrect,
    false
  );

  // Descriptive open-ended question flags teacher review when student submits non-exact text
  const tln035 = mustGetQuestion('B15-TLN-035');
  const openRes = gradeWorkbookQuestion(tln035, {
    textAnswer: 'Thanh lăn sang bên phải và cần đổi chiều dòng điện',
  });
  assert.equal(openRes.isCorrect, false);
  assert.equal(openRes.needsTeacherReview, true);

  // Outer `||` sequences with different lengths
  const tln026 = mustGetQuestion('B16-TLN-026');
  assert.equal(gradeWorkbookQuestion(tln026, { textAnswer: '0,4 | 15' }).isCorrect, true);
  assert.equal(gradeWorkbookQuestion(tln026, { textAnswer: '2 | 0,4 | 15 | 0,004' }).isCorrect, true);

  // Symbolic AC expressions
  const tln007 = mustGetQuestion('B17-TLN-007');
  assert.equal(
    gradeWorkbookQuestion(tln007, {
      textAnswer: 'Φ = 0,02cos(100πt) | e = 2πsin(100πt)',
    }).isCorrect,
    true
  );
  assert.equal(
    gradeWorkbookQuestion(tln007, {
      textAnswer: '0,02cos(100πt) | 2πcos(100πt - π/2)',
    }).isCorrect,
    true
  );
});

test('parseWorkbookAnswerKeyPatches parses JSON arrays, flat maps, and CSV cleanly', () => {
  const jsonArr = parseWorkbookAnswerKeyPatches(
    JSON.stringify([
      { id: 'B15-TN-068', answerKey: 'BA' },
      { id: 'B14-DS-001', type: 'DS', answerKey: 'ĐĐSS' },
      { id: 'B15-TLN-001', answerKey: '0.18 | 0 | 0.13', tolerance: 0.01, unit: 'N' },
    ]),
    'json'
  );
  assert.equal(jsonArr.patches.length, 3);
  assert.equal(jsonArr.patches[0].answerKey, 'AB');
  assert.deepEqual(jsonArr.patches[1].answerKey, [true, true, false, false]);
  assert.equal(jsonArr.patches[2].tolerance, 0.01);

  const flatJson = parseWorkbookAnswerKeyPatches(
    JSON.stringify({ 'B14-TN-001': 'C', 'B16-TN-065': 'db' }),
    'json'
  );
  assert.equal(flatJson.patches.length, 2);
  assert.equal(flatJson.patches[1].answerKey, 'BD');

  const csvRes = parseWorkbookAnswerKeyPatches(
    [
      'id,type,answerKey,tolerance,unit,explanation',
      'B14-TN-001,TN,C,,,Đồng không nhiễm từ',
      'B14-DS-001,DS,"true,true,false,false",,',
      'B15-TLN-002,TLN,0.8,0.02,T,"B = F/(Il)"',
    ].join('\n'),
    'csv'
  );
  assert.equal(csvRes.patches.length, 3);
  assert.equal(csvRes.patches[0].answerKey, 'C');
  assert.deepEqual(csvRes.patches[1].answerKey, [true, true, false, false]);
  assert.equal(csvRes.patches[2].unit, 'T');
});
