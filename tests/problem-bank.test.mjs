import assert from 'node:assert/strict';
import test from 'node:test';

import { isBalanced, replaceSlot } from '../src/domain/equation.js';
import {
  PROBLEM_BANK,
  isAnswerCorrect,
  selectSessionProblems,
  validateProblemBank,
} from '../src/domain/problem-bank.js';

test('18개 ID가 고유하고 모든 단계·유형 조합에 2문항씩 있다', () => {
  assert.equal(PROBLEM_BANK.length, 18);
  assert.equal(new Set(PROBLEM_BANK.map(({ id }) => id)).size, 18);
  assert.deepEqual(validateProblemBank(PROBLEM_BANK), []);

  for (const level of ['support', 'core', 'challenge']) {
    for (const kind of ['judge', 'fill', 'repair']) {
      assert.equal(
        PROBLEM_BANK.filter((problem) => problem.level === level && problem.kind === kind).length,
        2,
      );
    }
  }
});

test('고정 난수로 유형별 한 문항과 번갈아 나오는 판단 정답을 선택한다', () => {
  const selected = selectSessionProblems(PROBLEM_BANK, () => 0);

  assert.deepEqual(
    selected.map(({ id }) => id),
    [
      'support-judge-1',
      'support-fill-1',
      'support-repair-1',
      'core-judge-2',
      'core-fill-1',
      'core-repair-1',
      'challenge-judge-1',
      'challenge-fill-1',
      'challenge-repair-1',
    ],
  );
  assert.deepEqual(
    selected.filter(({ kind }) => kind === 'judge').map(({ answer }) => answer),
    [true, false, true],
  );
});

test('판단 문제는 불리언 정답으로 채점한다', () => {
  const [trueProblem, falseProblem] = PROBLEM_BANK.filter(({ kind }) => kind === 'judge');

  assert.equal(isAnswerCorrect(trueProblem, true), true);
  assert.equal(isAnswerCorrect(trueProblem, false), false);
  assert.equal(isAnswerCorrect(falseProblem, false), true);
  assert.equal(isAnswerCorrect(falseProblem, 0), false);
});

test('빈칸·고치기 문제는 수 정답으로 채점하고 완성된 등식이 성립한다', () => {
  const choiceProblems = PROBLEM_BANK.filter(({ kind }) => kind !== 'judge');

  for (const problem of choiceProblems) {
    assert.equal(typeof problem.answer, 'number');
    assert.equal(isAnswerCorrect(problem, problem.answer), true);
    assert.equal(isAnswerCorrect(problem, String(problem.answer)), false);
    assert.equal(isBalanced(replaceSlot(problem, problem.slot, problem.answer)), true);
  }
});
