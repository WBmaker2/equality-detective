import { valueOfSide } from '../domain/equation.js';
import { completedEquation } from './equation-board.js';

const LEVEL_SPEECH = Object.freeze({
  support: '도움',
  core: '기본',
  challenge: '도전',
});

const KIND_SPEECH = Object.freeze({
  judge: '같을까요',
  fill: '빈칸 채우기',
  repair: '틀린 식 고치기',
});

function spokenValue(value) {
  return value === null ? '빈칸' : String(value);
}

function spokenSide(side) {
  if (side.operator === null || side.operator === undefined) return spokenValue(side.first);
  const operator = side.operator === '+' ? '더하기' : '빼기';
  return `${spokenValue(side.first)} ${operator} ${spokenValue(side.second)}`;
}

function answerSpeech(answer) {
  if (answer === true) return '같아요';
  if (answer === false) return '같지 않아요';
  return String(answer);
}

export function problemSpeechText(problem) {
  return [
    `${LEVEL_SPEECH[problem.level]} 단계, ${KIND_SPEECH[problem.kind]} 문제입니다.`,
    `왼쪽은 ${spokenSide(problem.left)}입니다.`,
    `오른쪽은 ${spokenSide(problem.right)}입니다.`,
    problem.prompt,
  ].join(' ');
}

export function feedbackSpeechText(session) {
  const problem = session.problems[session.index];
  const attempt = session.attempts.at(-1);
  if (!problem || !attempt) return '';

  const equation = completedEquation(problem, attempt.answer);
  const leftValue = valueOfSide(equation.left);
  const rightValue = valueOfSide(equation.right);
  const relation = leftValue === rightValue ? '같아요' : '같지 않아요';
  const correction = attempt.correct
    ? ''
    : problem.kind === 'judge'
      ? `정답은 ${answerSpeech(problem.answer)}입니다.`
      : `정답은 ${problem.answer}입니다.`;

  return [
    attempt.correct ? '맞았어요.' : '다시 살펴봐요.',
    `왼쪽 계산값은 ${leftValue}, 오른쪽 계산값은 ${rightValue}입니다.`,
    `두 값은 ${relation}.`,
    correction,
  ].filter(Boolean).join(' ');
}

export function canUseSpeech(windowObject = globalThis.window) {
  return Boolean(windowObject?.speechSynthesis && windowObject?.SpeechSynthesisUtterance);
}

export function speakKorean(text, {
  windowObject = globalThis.window,
  onStart = () => {},
  onEnd = () => {},
  onError = () => {},
} = {}) {
  if (!text || !canUseSpeech(windowObject)) return false;

  windowObject.speechSynthesis.cancel();
  const utterance = new windowObject.SpeechSynthesisUtterance(text);
  utterance.lang = 'ko-KR';
  utterance.rate = 0.92;
  utterance.pitch = 1;
  utterance.addEventListener('start', onStart);
  utterance.addEventListener('end', onEnd);
  utterance.addEventListener('error', onError);
  windowObject.speechSynthesis.speak(utterance);
  return true;
}

export function stopSpeaking(windowObject = globalThis.window) {
  if (windowObject?.speechSynthesis) windowObject.speechSynthesis.cancel();
}
