import assert from 'node:assert/strict';
import test from 'node:test';

import { PROBLEM_BANK } from '../src/domain/problem-bank.js';
import { equationBoardMarkup, hintMarkup } from '../src/ui/equation-board.js';

test('답을 제출하기 전에는 화면 읽기 문장으로 판단 결과를 노출하지 않는다', () => {
  const trueProblem = PROBLEM_BANK.find(({ id }) => id === 'support-judge-1');
  const answeringMarkup = equationBoardMarkup(trueProblem, null, false);

  assert.match(answeringMarkup, /왼쪽 식은 오 더하기 삼입니다/);
  assert.match(answeringMarkup, /등호 오른쪽 식은 팔입니다/);
  assert.doesNotMatch(answeringMarkup, /같습니다|같지 않습니다/);
});

test('두 번째 힌트는 좌우 계산값을 보여 주되 정답 관계를 말하지 않는다', () => {
  const judgeProblem = PROBLEM_BANK.find(({ id }) => id === 'core-judge-2');
  const markup = hintMarkup(judgeProblem, { showComparison: true });

  assert.match(markup, /왼쪽 계산값<\/span><strong>19/);
  assert.match(markup, /오른쪽 계산값<\/span><strong>20/);
  assert.doesNotMatch(markup, /같습니다|같지 않습니다/);
});

test('빈칸이 있는 쪽의 비교 힌트는 아직 계산 전이라고 안내한다', () => {
  const fillProblem = PROBLEM_BANK.find(({ id }) => id === 'core-fill-1');
  const markup = hintMarkup(fillProblem, { showComparison: true });

  assert.match(markup, /왼쪽 계산값<\/span><strong>아직 계산 전/);
  assert.match(markup, /오른쪽 계산값<\/span><strong>42/);
});

test('답을 제출한 뒤에는 양쪽 계산 결과의 관계를 설명한다', () => {
  const trueProblem = PROBLEM_BANK.find(({ id }) => id === 'support-judge-1');
  const falseProblem = PROBLEM_BANK.find(({ id }) => id === 'support-judge-2');

  assert.match(equationBoardMarkup(trueProblem, true, true), /같습니다/);
  assert.match(equationBoardMarkup(falseProblem, false, true), /같지 않습니다/);
});
