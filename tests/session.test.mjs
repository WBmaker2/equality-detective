import assert from 'node:assert/strict';
import test from 'node:test';

import { PROBLEM_BANK, selectSessionProblems } from '../src/domain/problem-bank.js';
import {
  advanceSession,
  createRetrySession,
  createSession,
  selectAnswer,
  submitAnswer,
  summarizeSession,
} from '../src/domain/session.js';

const problems = selectSessionProblems(PROBLEM_BANK, () => 0);

function finishSession(problemList, answerFor) {
  let session = createSession(problemList);
  for (const problem of problemList) {
    session = submitAnswer(session, answerFor(problem));
    session = advanceSession(session);
  }
  return session;
}

test('첫 문제를 푸는 새 세션을 만들고 전달받은 배열을 복사한다', () => {
  const mutableProblems = [...problems];
  const session = createSession(mutableProblems);
  mutableProblems.pop();

  assert.equal(session.mode, 'standard');
  assert.equal(session.phase, 'answering');
  assert.equal(session.index, 0);
  assert.equal(session.selectedAnswer, null);
  assert.deepEqual(session.attempts, []);
  assert.equal(session.problems.length, 9);
  assert.notEqual(session.problems, mutableProblems);
});

test('답 제출은 원본을 바꾸지 않고 한 번의 시도를 기록한다', () => {
  const falseProblem = PROBLEM_BANK.find(({ id }) => id === 'core-judge-2');
  const original = createSession([falseProblem]);
  const selected = selectAnswer(original, false);
  const submitted = submitAnswer(selected);

  assert.equal(original.selectedAnswer, null);
  assert.deepEqual(original.attempts, []);
  assert.notEqual(selected, original);
  assert.equal(submitted.phase, 'feedback');
  assert.deepEqual(submitted.attempts, [{
    problemId: 'core-judge-2',
    kind: 'judge',
    answer: false,
    correct: true,
  }]);
});

test('피드백 상태에서 다시 제출하면 같은 객체를 반환한다', () => {
  const submitted = submitAnswer(createSession(problems), problems[0].answer);

  assert.equal(submitAnswer(submitted, problems[0].answer), submitted);
  assert.equal(submitted.attempts.length, 1);
});

test('다음 문제에서는 선택을 초기화하고 마지막 뒤에는 결과 상태가 된다', () => {
  let session = createSession(problems.slice(0, 2));
  session = selectAnswer(session, problems[0].answer);
  session = advanceSession(submitAnswer(session));

  assert.equal(session.phase, 'answering');
  assert.equal(session.index, 1);
  assert.equal(session.selectedAnswer, null);

  session = submitAnswer(session, problems[1].answer);
  session = advanceSession(session);
  assert.equal(session.phase, 'summary');
  assert.equal(session.index, 1);
  assert.equal(session.selectedAnswer, null);
});

test('전체·유형별 점수를 계산하고 오답만 원래 순서로 재도전한다', () => {
  const completed = finishSession(problems, (problem) => (
    problem.id === problems[0].id ? !problem.answer : problem.answer
  ));
  const summary = summarizeSession(completed);
  const retry = createRetrySession(completed);

  assert.deepEqual(summary, {
    mode: 'standard',
    total: 9,
    answered: 9,
    correct: 8,
    incorrect: 1,
    byKind: {
      judge: { correct: 2, total: 3 },
      fill: { correct: 3, total: 3 },
      repair: { correct: 3, total: 3 },
    },
  });
  assert.equal(retry.mode, 'retry');
  assert.equal(retry.phase, 'answering');
  assert.deepEqual(retry.problems.map(({ id }) => id), [problems[0].id]);
  assert.deepEqual(retry.attempts, []);
});

test('재도전에서 다시 틀린 문제는 맞힐 때까지 다시 도전할 수 있다', () => {
  const [problem] = problems;
  const firstSummary = finishSession([problem], ({ answer }) => !answer);
  const firstRetry = createRetrySession(firstSummary);

  let repeatedWrong = submitAnswer(firstRetry, !problem.answer);
  repeatedWrong = advanceSession(repeatedWrong);
  const secondRetry = createRetrySession(repeatedWrong);

  assert.equal(repeatedWrong.phase, 'summary');
  assert.equal(summarizeSession(repeatedWrong).incorrect, 1);
  assert.equal(secondRetry.mode, 'retry');
  assert.deepEqual(secondRetry.problems.map(({ id }) => id), [problem.id]);

  const solved = advanceSession(submitAnswer(secondRetry, problem.answer));
  assert.equal(summarizeSession(solved).correct, 1);
  assert.equal(createRetrySession(solved), solved);
});

test('답이 없거나 허용되지 않은 상태 전이에서는 같은 객체를 반환한다', () => {
  const session = createSession(problems);
  const submitted = submitAnswer(session, null);
  const advanced = advanceSession(session);
  const completedPerfectly = finishSession(problems, ({ answer }) => answer);

  assert.equal(submitted, session);
  assert.equal(advanced, session);
  assert.equal(createRetrySession(completedPerfectly), completedPerfectly);
});
