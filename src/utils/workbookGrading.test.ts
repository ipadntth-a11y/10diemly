import assert from 'node:assert/strict';
import test from 'node:test';
import { VAT_LI_12_CHUONG_3_SAMPLE_QUESTIONS } from '../data/vatLi12Chuong3WorkbookSample';
import {
  computeTopMissedQuestions,
  computeWorkbookSummary,
  gradeWorkbookQuestion,
  parseFlexibleNumericValue,
} from './workbookGrading';
import {
  buildWorkbookDeepLink,
  filterQuestionsForAssignment,
  parseWorkbookDeepLinkFromLocation,
  parseWorkbookQuestionsFromCsv,
  parseWorkbookQuestionsFromJson,
  SAMPLE_WORKBOOK_CSV_TEMPLATE,
} from './workbookParser';

test('grades TN question accurately', () => {
  const q = VAT_LI_12_CHUONG_3_SAMPLE_QUESTIONS.find((x) => x.id === 'B14-TN-001')!;
  const correct = gradeWorkbookQuestion(q, { selectedOption: 'C' });
  assert.equal(correct.isAnswered, true);
  assert.equal(correct.isCorrect, true);
  assert.equal(correct.earnedPoints, 0.25);

  const wrong = gradeWorkbookQuestion(q, { selectedOption: 'a' });
  assert.equal(wrong.isAnswered, true);
  assert.equal(wrong.isCorrect, false);
  assert.equal(wrong.earnedPoints, 0);

  const pending = gradeWorkbookQuestion({ ...q, answerKey: 'PENDING' }, { selectedOption: 'A' });
  assert.equal(pending.isAnswered, true);
  assert.equal(pending.isCorrect, false);
  assert.equal(pending.needsTeacherReview, true);
});

test('grades DS question using GDPT 2018 0.1/0.25/0.5/1.0 scale', () => {
  const q = VAT_LI_12_CHUONG_3_SAMPLE_QUESTIONS.find((x) => x.id === 'B14-DS-001')!;
  // answerKey is [true, true, false, true]
  assert.equal(gradeWorkbookQuestion(q, { tfAnswers: [true, false, true, false] }).earnedPoints, 0.1);
  assert.equal(gradeWorkbookQuestion(q, { tfAnswers: [true, true, true, false] }).earnedPoints, 0.25);
  assert.equal(gradeWorkbookQuestion(q, { tfAnswers: [true, true, false, false] }).earnedPoints, 0.5);

  const full = gradeWorkbookQuestion(q, { tfAnswers: [true, true, false, true] });
  assert.equal(full.earnedPoints, 1);
  assert.equal(full.isCorrect, true);
  assert.equal(full.isPartial, false);
});

test('grades TLN numeric input with Vietnamese commas, units, tolerance and Drive photo flag', () => {
  const q = VAT_LI_12_CHUONG_3_SAMPLE_QUESTIONS.find((x) => x.id === 'B15-TLN-001')!;
  // answerKey: 0.08, tolerance: 0.005
  const commaOk = gradeWorkbookQuestion(q, { textAnswer: '0,082 N' });
  assert.equal(commaOk.isCorrect, true);
  assert.equal(commaOk.earnedPoints, 0.5);

  const outOfRangeWithPhoto = gradeWorkbookQuestion(q, {
    textAnswer: '0,12',
    imageUrl: 'https://drive.google.com/file/d/abc/view',
  });
  assert.equal(outOfRangeWithPhoto.isCorrect, false);
  assert.equal(outOfRangeWithPhoto.needsTeacherReview, true);

  const sci = parseFlexibleNumericValue('3,2*10^-4');
  assert.ok(sci !== null && Math.abs(sci - 0.00032) < 1e-12);
  assert.equal(parseFlexibleNumericValue('1/4'), 0.25);
});

test('parses CSV and JSON templates into normalized WorkbookQuestion items', () => {
  const csvParsed = parseWorkbookQuestionsFromCsv(SAMPLE_WORKBOOK_CSV_TEMPLATE);
  assert.equal(csvParsed.questions.length, 3);
  assert.equal(csvParsed.questions[0].id, 'B14-TN-001');
  assert.equal(csvParsed.questions[1].type, 'DS');
  assert.deepEqual(csvParsed.questions[1].answerKey, [true, true, false, true]);
  assert.equal(csvParsed.questions[2].type, 'TLN');
  assert.equal(csvParsed.questions[2].tolerance, 0.005);

  const jsonText = JSON.stringify({ questions: csvParsed.questions });
  const jsonParsed = parseWorkbookQuestionsFromJson(jsonText);
  assert.equal(jsonParsed.questions.length, 3);
});

test('filters assignment scope by page range & builds/parses /vo-bai-tap deep link', () => {
  const scoped = filterQuestionsForAssignment(VAT_LI_12_CHUONG_3_SAMPLE_QUESTIONS, {
    fromPage: 4,
    toPage: 8,
  });
  assert.ok(scoped.length >= 4);
  assert.ok(scoped.every((q) => q.page >= 4 && q.page <= 8));

  const link = buildWorkbookDeepLink({
    origin: 'https://10diemly.vercel.app',
    book: 'VL12_C3',
    fromPage: 4,
    toPage: 10,
    assignId: 'assign_01',
  });
  assert.equal(
    link,
    'https://10diemly.vercel.app/vo-bai-tap?book=VL12_C3&fromPage=4&toPage=10&assignId=assign_01'
  );

  const url = new URL(link);
  const parsed = parseWorkbookDeepLinkFromLocation(url.pathname, url.search);
  assert.deepEqual(parsed, {
    book: 'VL12_C3',
    fromPage: 4,
    toPage: 10,
    assignId: 'assign_01',
    lesson: undefined,
  });
});

test('computes workbook summary and top missed questions accurately', () => {
  const q1 = VAT_LI_12_CHUONG_3_SAMPLE_QUESTIONS.find((x) => x.id === 'B14-TN-001')!;
  const q2 = VAT_LI_12_CHUONG_3_SAMPLE_QUESTIONS.find((x) => x.id === 'B14-DS-001')!;
  const summary = computeWorkbookSummary([q1, q2], {
    [q1.id]: {
      questionId: q1.id,
      type: 'TN',
      selectedOption: 'C',
      isCorrect: true,
      earnedPoints: 0.25,
      maxPoints: 0.25,
      updatedAtIso: '2026-01-01T00:00:00Z',
    },
    [q2.id]: {
      questionId: q2.id,
      type: 'DS',
      tfAnswers: [true, false, false, false],
      isCorrect: false,
      earnedPoints: 0.25,
      maxPoints: 1,
      updatedAtIso: '2026-01-01T00:00:00Z',
    },
  });
  assert.equal(summary.totalAnswered, 2);
  assert.equal(summary.totalCorrect, 1);
  assert.equal(summary.totalWrong, 1);
  assert.equal(summary.totalEarnedPoints, 0.5);

  const topMissed = computeTopMissedQuestions(
    {
      id: 'a1',
      teacherId: 't1',
      bookId: 'VL12_C3',
      title: 'Test',
      grade: '12',
      chapter: 'C3',
      questionIds: [q1.id, q2.id],
      isPublished: true,
    },
    [q1, q2],
    [
      {
        id: 's1__VL12_C3',
        teacherId: 't1',
        bookId: 'VL12_C3',
        studentUid: 's1',
        studentName: 'An',
        submittedAssignIds: ['a1'],
        inProgressAssignIds: [],
        questionOutcomes: {
          [q1.id]: { isCorrect: true, earnedPoints: 0.25, maxPoints: 0.25, updatedAtIso: '' },
          [q2.id]: { isCorrect: false, earnedPoints: 0.25, maxPoints: 1, updatedAtIso: '' },
        },
        totalAnswered: 2,
        totalCorrect: 1,
        totalEarnedPoints: 0.5,
        totalPossiblePoints: 1.25,
      },
    ]
  );
  assert.equal(topMissed.length, 1);
  assert.equal(topMissed[0].questionId, q2.id);
  assert.equal(topMissed[0].wrongCount, 1);
});

import {
  buildDefaultAssignmentPolicy,
  computeModeScoresSummary,
  evaluateWorkbookGapAlert,
} from './workbookGrading';

test('builds default assignment policies for practice and assessment modes', () => {
  const practice = buildDefaultAssignmentPolicy('practice');
  assert.equal(practice.allowRetry, true);
  assert.equal(practice.showHints, true);
  assert.equal(practice.maxAttempts, null);
  assert.equal(practice.scoreWeight, 'xp_only');

  const assessment = buildDefaultAssignmentPolicy('assessment', {
    durationMinutes: 45,
    requireWorkImageForTLN: true,
  });
  assert.equal(assessment.allowRetry, false);
  assert.equal(assessment.showHints, false);
  assert.equal(assessment.maxAttempts, 1);
  assert.equal(assessment.scoreWeight, 'graded');
  assert.equal(assessment.durationMinutes, 45);
  assert.equal(assessment.requireWorkImageForTLN, true);
});

test('computes practiceScorePct and assessmentScorePct independently without cross-overwrite', () => {
  const q1 = VAT_LI_12_CHUONG_3_SAMPLE_QUESTIONS.find((x) => x.id === 'B14-TN-001')!;
  const q2 = VAT_LI_12_CHUONG_3_SAMPLE_QUESTIONS.find((x) => x.id === 'B14-DS-001')!;

  const summary = computeModeScoresSummary([q1, q2], {
    practice: {
      [q1.id]: {
        questionId: q1.id,
        type: 'TN',
        mode: 'practice',
        selectedOption: 'C',
        isCorrect: true,
        earnedPoints: 0.25,
        maxPoints: 0.25,
        updatedAtIso: '2026-01-01T00:00:00Z',
      },
      [q2.id]: {
        questionId: q2.id,
        type: 'DS',
        mode: 'practice',
        tfAnswers: [true, true, false, true],
        isCorrect: true,
        earnedPoints: 1,
        maxPoints: 1,
        updatedAtIso: '2026-01-01T00:00:00Z',
      },
    },
    assessment: {
      [q1.id]: {
        questionId: q1.id,
        type: 'TN',
        mode: 'assessment',
        selectedOption: 'A',
        isCorrect: false,
        earnedPoints: 0,
        maxPoints: 0.25,
        updatedAtIso: '2026-01-02T00:00:00Z',
      },
    },
  });

  assert.equal(summary.practiceScorePct, 100);
  assert.equal(summary.practiceAnsweredCount, 2);
  assert.equal(summary.assessmentScorePct, 0);
  assert.equal(summary.assessmentAnsweredCount, 1);
});

test('evaluates workbook gap alert flags with N >= 5 threshold', () => {
  const insufficient = evaluateWorkbookGapAlert({
    practiceScorePct: 95,
    assessmentScorePct: 40,
    practiceAnsweredCount: 6,
    assessmentAnsweredCount: 4,
  });
  assert.equal(insufficient.flag, 'insufficient_data');
  assert.equal(insufficient.gap, null);

  const highGap = evaluateWorkbookGapAlert({
    practiceScorePct: 88,
    assessmentScorePct: 45,
    practiceAnsweredCount: 7,
    assessmentAnsweredCount: 5,
  });
  assert.equal(highGap.flag, 'high_gap');
  assert.equal(highGap.gap, 43);

  const lowBoth = evaluateWorkbookGapAlert({
    practiceScorePct: 40,
    assessmentScorePct: 35,
    practiceAnsweredCount: 5,
    assessmentAnsweredCount: 5,
  });
  assert.equal(lowBoth.flag, 'low_both');

  const consistentHigh = evaluateWorkbookGapAlert({
    practiceScorePct: 92,
    assessmentScorePct: 85,
    practiceAnsweredCount: 8,
    assessmentAnsweredCount: 6,
  });
  assert.equal(consistentHigh.flag, 'consistent_high');
  assert.equal(consistentHigh.gap, 7);

  const normal = evaluateWorkbookGapAlert({
    practiceScorePct: 75,
    assessmentScorePct: 60,
    practiceAnsweredCount: 5,
    assessmentAnsweredCount: 5,
  });
  assert.equal(normal.flag, 'none');
});

