import assert from 'node:assert/strict';
import test from 'node:test';

import { isBalanced, replaceSlot } from '../src/domain/equation.js';
import {
  PROBLEM_BANK,
  createSessionProblemSelector,
  isAnswerCorrect,
  selectSessionProblems,
  validateProblemBank,
} from '../src/domain/problem-bank.js';

test('36개 ID가 고유하고 모든 단계·유형 조합에 4문항씩 있다', () => {
  assert.equal(PROBLEM_BANK.length, 36);
  assert.equal(new Set(PROBLEM_BANK.map(({ id }) => id)).size, 36);
  assert.deepEqual(validateProblemBank(PROBLEM_BANK), []);

  for (const level of ['support', 'core', 'challenge']) {
    for (const kind of ['judge', 'fill', 'repair']) {
      assert.equal(
        PROBLEM_BANK.filter((problem) => problem.level === level && problem.kind === kind).length,
        4,
      );
    }

    const judges = PROBLEM_BANK.filter((problem) => (
      problem.level === level && problem.kind === 'judge'
    ));
    assert.equal(judges.filter(({ answer }) => answer).length, 2);
    assert.equal(judges.filter(({ answer }) => !answer).length, 2);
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

test('반대 난수 경계에서는 두 번째 후보와 반대 판단 패턴을 선택한다', () => {
  const selected = selectSessionProblems(PROBLEM_BANK, () => 0.999999);

  assert.deepEqual(
    selected.map(({ id }) => id),
    [
      'support-judge-4',
      'support-fill-4',
      'support-repair-4',
      'core-judge-3',
      'core-fill-4',
      'core-repair-4',
      'challenge-judge-4',
      'challenge-fill-4',
      'challenge-repair-4',
    ],
  );
  assert.deepEqual(
    selected.filter(({ kind }) => kind === 'judge').map(({ answer }) => answer),
    [false, true, false],
  );
});

test('연속 네 세션은 각 단계·유형에서 같은 문항을 반복하지 않는다', () => {
  const selectNextSession = createSessionProblemSelector(PROBLEM_BANK, () => 0.4);
  const sessions = Array.from({ length: 4 }, () => selectNextSession());

  for (let position = 0; position < 9; position += 1) {
    const ids = sessions.map((session) => session[position].id);
    assert.equal(new Set(ids).size, 4, `${position + 1}번째 위치가 반복됨: ${ids.join(', ')}`);
  }

  for (const session of sessions) {
    const judgeAnswers = session.filter(({ kind }) => kind === 'judge').map(({ answer }) => answer);
    assert.notEqual(judgeAnswers[0], judgeAnswers[1]);
    assert.equal(judgeAnswers[0], judgeAnswers[2]);
  }
});

test('문항 순환 상태를 복원해도 다음 세션 선택이 이어진다', () => {
  const uninterrupted = createSessionProblemSelector(PROBLEM_BANK, () => 0.4);
  uninterrupted();
  const savedState = uninterrupted.getState();
  const expectedNext = uninterrupted().map(({ id }) => id);

  const restored = createSessionProblemSelector(PROBLEM_BANK, () => 0.4, savedState);
  assert.deepEqual(restored().map(({ id }) => id), expectedNext);
});

test('여러 결정적 난수열에서도 세 단계·세 유형 구성은 유지된다', () => {
  const sequences = [
    [0.2, 0.8, 0.1, 0.7, 0.3, 0.9, 0.4],
    [0.8, 0.1, 0.9, 0.2, 0.7, 0.3, 0.6],
    [0.49, 0.51, 0.49, 0.51, 0.49, 0.51, 0.49],
  ];

  for (const sequence of sequences) {
    let index = 0;
    const selected = selectSessionProblems(
      PROBLEM_BANK,
      () => sequence[index++ % sequence.length],
    );

    assert.equal(selected.length, 9);
    for (const level of ['support', 'core', 'challenge']) {
      assert.equal(selected.filter((problem) => problem.level === level).length, 3);
    }
    for (const kind of ['judge', 'fill', 'repair']) {
      assert.equal(selected.filter((problem) => problem.kind === kind).length, 3);
    }

    const judgeAnswers = selected
      .filter(({ kind }) => kind === 'judge')
      .map(({ answer }) => answer);
    assert.notEqual(judgeAnswers[0], judgeAnswers[1]);
    assert.equal(judgeAnswers[0], judgeAnswers[2]);
  }
});

test('문항 유형별 필수 구조가 깨지면 문제 은행 검증이 실패한다', () => {
  const invalidIdBank = structuredClone(PROBLEM_BANK);
  invalidIdBank[0].id = '';
  assert.ok(validateProblemBank(invalidIdBank).some((error) => error.includes('문제 ID')));

  const invalidJudgeBank = structuredClone(PROBLEM_BANK);
  invalidJudgeBank[0].choices = [true, 42];
  assert.ok(validateProblemBank(invalidJudgeBank).some((error) => error.includes('선택지 형식')));

  const invalidFillBank = structuredClone(PROBLEM_BANK);
  invalidFillBank.find(({ id }) => id === 'support-fill-1').left.second = 0;
  assert.ok(validateProblemBank(invalidFillBank).some((error) => error.includes('빈칸 문제 대상 자리')));

  const invalidRepairBank = structuredClone(PROBLEM_BANK);
  const invalidRepair = invalidRepairBank.find(({ id }) => id === 'support-repair-1');
  invalidRepair.right.first = invalidRepair.answer;
  assert.ok(validateProblemBank(invalidRepairBank).some((error) => error.includes('고치기 문제 대상 자리')));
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
