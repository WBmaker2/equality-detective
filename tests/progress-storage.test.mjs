import assert from 'node:assert/strict';
import test from 'node:test';

import { PROBLEM_BANK, selectSessionProblems } from '../src/domain/problem-bank.js';
import {
  PROGRESS_STORAGE_KEY,
  loadTabState,
  saveTabState,
} from '../src/domain/progress-storage.js';
import { createSession, selectAnswer, submitAnswer } from '../src/domain/session.js';

function memoryStorage({ blocked = false } = {}) {
  const values = new Map();
  return {
    getItem: (key) => {
      if (blocked) throw new Error('blocked');
      return values.get(key) ?? null;
    },
    setItem: (key, value) => {
      if (blocked) throw new Error('blocked');
      values.set(key, value);
    },
    removeItem: (key) => values.delete(key),
    values,
  };
}

const problems = selectSessionProblems(PROBLEM_BANK, () => 0);

test('문제 ID와 선택 상태만 저장하고 검수된 문제 객체로 복원한다', () => {
  const storage = memoryStorage();
  const selected = selectAnswer(createSession(problems), true);

  assert.equal(saveTabState({
    session: selected,
    hintStep: 1,
    classroomMode: true,
    selectorState: { sessionNumber: 1, queues: {} },
  }, storage), true);

  const raw = JSON.parse(storage.values.get(PROGRESS_STORAGE_KEY));
  assert.deepEqual(raw.session.problemIds, problems.map(({ id }) => id));
  assert.equal(raw.session.problems, undefined);

  const restored = loadTabState(PROBLEM_BANK, storage);
  assert.equal(restored.session.problems[0], PROBLEM_BANK[0]);
  assert.equal(restored.session.selectedAnswer, true);
  assert.equal(restored.hintStep, 1);
  assert.equal(restored.classroomMode, true);
});

test('제출 기록의 정오를 저장값이 아니라 문제 은행으로 다시 계산한다', () => {
  const storage = memoryStorage();
  const submitted = submitAnswer(createSession([problems[0]]), false);
  saveTabState({ session: submitted, hintStep: 0, classroomMode: false }, storage);

  const raw = JSON.parse(storage.values.get(PROGRESS_STORAGE_KEY));
  raw.session.attempts[0].correct = true;
  storage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(raw));

  const restored = loadTabState(PROBLEM_BANK, storage);
  assert.equal(restored.session.attempts[0].correct, false);
});

test('손상된 기록은 지우고 저장소가 차단되면 저장 없이 계속한다', () => {
  const storage = memoryStorage();
  storage.setItem(PROGRESS_STORAGE_KEY, '{broken');

  assert.equal(loadTabState(PROBLEM_BANK, storage), null);
  assert.equal(storage.getItem(PROGRESS_STORAGE_KEY), null);
  assert.equal(saveTabState({ session: null }, memoryStorage({ blocked: true })), false);
  assert.equal(loadTabState(PROBLEM_BANK, memoryStorage({ blocked: true })), null);
});
