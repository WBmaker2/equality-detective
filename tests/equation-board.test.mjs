import assert from 'node:assert/strict';
import test from 'node:test';

import { PROBLEM_BANK } from '../src/domain/problem-bank.js';
import { equationBoardMarkup } from '../src/ui/equation-board.js';

test('답을 제출하기 전에는 화면 읽기 문장으로 판단 결과를 노출하지 않는다', () => {
  const trueProblem = PROBLEM_BANK.find(({ id }) => id === 'support-judge-1');
  const answeringMarkup = equationBoardMarkup(trueProblem, null, false);

  assert.match(answeringMarkup, /왼쪽 식은 오 더하기 삼입니다/);
  assert.match(answeringMarkup, /등호 오른쪽 식은 팔입니다/);
  assert.doesNotMatch(answeringMarkup, /같습니다|같지 않습니다/);
});

test('답을 제출한 뒤에는 양쪽 계산 결과의 관계를 설명한다', () => {
  const trueProblem = PROBLEM_BANK.find(({ id }) => id === 'support-judge-1');
  const falseProblem = PROBLEM_BANK.find(({ id }) => id === 'support-judge-2');

  assert.match(equationBoardMarkup(trueProblem, true, true), /같습니다/);
  assert.match(equationBoardMarkup(falseProblem, false, true), /같지 않습니다/);
});
