import assert from 'node:assert/strict';
import test from 'node:test';

import { PROBLEM_BANK, selectSessionProblems } from '../src/domain/problem-bank.js';
import { createSession, selectAnswer, submitAnswer } from '../src/domain/session.js';
import { CHANGELOG } from '../src/content/changelog.js';
import { gameScreenMarkup } from '../src/ui/game-screen.js';
import { stopInvestigationDialogMarkup } from '../src/ui/stop-investigation-dialog.js';
import { summaryScreenMarkup } from '../src/ui/summary-screen.js';

test('문제 화면은 읽는 중 상태와 모바일 답 이동 동작을 표시한다', () => {
  const problem = PROBLEM_BANK.find(({ id }) => id === 'support-judge-1');
  const session = createSession([problem]);
  const markup = gameScreenMarkup(session, { speakingKind: 'problem' });

  assert.match(markup, /aria-pressed="true"/);
  assert.match(markup, /읽는 중 · 멈추기/);
  assert.match(markup, /data-action="jump-to-answers"/);
  assert.match(markup, /id="answer-options"/);
});

test('기본·도전 단계 첫 문제에 난이도 변화 안내를 표시한다', () => {
  const problems = selectSessionProblems(PROBLEM_BANK, () => 0);
  const coreSession = { ...createSession(problems), index: 3 };
  const challengeSession = { ...createSession(problems), index: 6 };

  assert.match(gameScreenMarkup(coreSession), /기본 단계 시작!/);
  assert.match(gameScreenMarkup(coreSession), /계산 힌트를 열어 보세요/);
  assert.match(gameScreenMarkup(challengeSession), /도전 단계 시작!/);
  assert.match(gameScreenMarkup(challengeSession), /먼저 혼자 계산하고/);
});

test('오답 결과 위쪽에 바로 다시 풀기 버튼을 추가한다', () => {
  const problem = PROBLEM_BANK.find(({ id }) => id === 'support-judge-1');
  const selected = selectAnswer(createSession([problem]), false);
  const session = { ...submitAnswer(selected), phase: 'summary' };
  const markup = summaryScreenMarkup(session);

  assert.match(markup, /summary-quick-action/);
  assert.match(markup, /틀린 문제 1개 바로 다시 풀기/);
  assert.match(markup, /틀린 문제 1개 다시 풀기/);
});

test('중단·업데이트 안내는 학생 친화적인 표현을 사용한다', () => {
  assert.match(stopInvestigationDialogMarkup(), /처음 화면으로 가면 지금까지 푼 기록을 지워요/);
  assert.doesNotMatch(stopInvestigationDialogMarkup(), /저장되지 않아요/);
  assert.equal(CHANGELOG[0].date, '2026-07-16');
  assert.equal(CHANGELOG.some(({ title }) => title.includes('GitHub Pages')), false);
  assert.equal(CHANGELOG.some(({ items }) => items.some((item) => /main 브랜치|Node\.js/.test(item))), false);
});
