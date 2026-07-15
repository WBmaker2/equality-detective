import assert from 'node:assert/strict';
import test from 'node:test';

import { PROBLEM_BANK } from '../src/domain/problem-bank.js';
import { createSession, submitAnswer } from '../src/domain/session.js';
import {
  feedbackSpeechText,
  problemSpeechText,
  speakKorean,
} from '../src/ui/speech-reader.js';

test('문제의 단계·유형과 양쪽 식을 자연스러운 한국어 문장으로 만든다', () => {
  const problem = PROBLEM_BANK.find(({ id }) => id === 'core-judge-2');
  const text = problemSpeechText(problem);

  assert.match(text, /기본 단계, 같을까요 문제/);
  assert.match(text, /왼쪽은 35 빼기 16/);
  assert.match(text, /오른쪽은 10 더하기 10/);
});

test('오답 피드백은 좌우 계산값, 실제 관계와 정답을 포함한다', () => {
  const problem = PROBLEM_BANK.find(({ id }) => id === 'support-judge-1');
  const session = submitAnswer(createSession([problem]), false);
  const text = feedbackSpeechText(session);

  assert.match(text, /다시 살펴봐요/);
  assert.match(text, /왼쪽 계산값은 8, 오른쪽 계산값은 8/);
  assert.match(text, /두 값은 같아요/);
  assert.match(text, /정답은 같아요/);
});

test('새 발화를 시작하기 전에 기존 발화를 취소하고 한국어 설정을 적용한다', () => {
  const events = [];
  class FakeUtterance {
    constructor(text) {
      this.text = text;
      this.listeners = {};
    }

    addEventListener(name, listener) {
      this.listeners[name] = listener;
    }
  }
  const windowObject = {
    SpeechSynthesisUtterance: FakeUtterance,
    speechSynthesis: {
      cancel: () => events.push('cancel'),
      speak: (utterance) => events.push(utterance),
    },
  };

  assert.equal(speakKorean('문제입니다.', { windowObject }), true);
  assert.equal(events[0], 'cancel');
  assert.equal(events[1].text, '문제입니다.');
  assert.equal(events[1].lang, 'ko-KR');
  assert.equal(events[1].rate, 0.92);
});
