import assert from 'node:assert/strict';
import test from 'node:test';

import { PROBLEM_BANK } from '../src/domain/problem-bank.js';
import { createSession } from '../src/domain/session.js';
import { appShellMarkup } from '../src/ui/app-shell.js';
import { gameScreenMarkup } from '../src/ui/game-screen.js';

test('수업 모드 토글은 눌림 상태를 접근성 속성으로 알린다', () => {
  const offMarkup = appShellMarkup('', '', { classroomMode: false });
  const onMarkup = appShellMarkup('', '', { classroomMode: true });

  assert.match(offMarkup, /aria-pressed="false"/);
  assert.match(onMarkup, /aria-pressed="true"/);
});

test('수업 모드 문제 화면은 고정 순서를 진행 정보에 표시한다', () => {
  const problem = PROBLEM_BANK.find(({ id }) => id === 'support-judge-1');
  const markup = gameScreenMarkup(createSession([problem]), { classroomMode: true });

  assert.match(markup, /도움 단계 · 고정 순서/);
});
