import assert from 'node:assert/strict';
import test from 'node:test';

import { PROBLEM_BANK } from '../src/domain/problem-bank.js';
import { createSession, submitAnswer } from '../src/domain/session.js';
import {
  incorrectReviewItems,
  missedCaseReviewMarkup,
} from '../src/ui/missed-case-review.js';

test('오답의 식과 학생 선택, 좌우 계산값, 실제 관계를 만든다', () => {
  const problem = PROBLEM_BANK.find(({ id }) => id === 'support-judge-1');
  const session = submitAnswer(createSession([problem]), false);

  assert.deepEqual(incorrectReviewItems(session), [{
    id: 'support-judge-1',
    equation: '5 + 3 = 8',
    selectedAnswer: '같지 않아요',
    leftValue: 8,
    rightValue: 8,
    actualRelation: '같아요',
    correction: '실제로는 같아요.',
  }]);
  assert.match(missedCaseReviewMarkup(session), /다시 볼 사건 1개/);
});

test('모두 맞힌 세션에는 오답 목록을 표시하지 않는다', () => {
  const problem = PROBLEM_BANK.find(({ id }) => id === 'support-fill-1');
  const session = submitAnswer(createSession([problem]), problem.answer);

  assert.deepEqual(incorrectReviewItems(session), []);
  assert.equal(missedCaseReviewMarkup(session), '');
});
