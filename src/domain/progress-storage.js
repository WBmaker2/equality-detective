import { isAnswerCorrect } from './problem-bank.js';

export const PROGRESS_STORAGE_KEY = 'equality-detective-tab-progress';
const STORAGE_VERSION = 1;
const PHASES = new Set(['answering', 'feedback', 'summary']);
const MODES = new Set(['standard', 'retry']);

function safeStorage(storage) {
  if (storage) return storage;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function normalizedSession(rawSession, bank) {
  if (!rawSession || typeof rawSession !== 'object') return null;
  if (!MODES.has(rawSession.mode) || !PHASES.has(rawSession.phase)) return null;
  if (!Array.isArray(rawSession.problemIds) || rawSession.problemIds.length === 0) return null;

  const problemsById = new Map(bank.map((problem) => [problem.id, problem]));
  const problems = rawSession.problemIds.map((id) => problemsById.get(id));
  if (problems.some((problem) => !problem)) return null;
  if (!Number.isInteger(rawSession.index)
    || rawSession.index < 0
    || rawSession.index >= problems.length) return null;
  if (!Array.isArray(rawSession.attempts)) return null;

  const attempts = rawSession.attempts.map((attempt, index) => {
    const problem = problems[index];
    if (!attempt || attempt.problemId !== problem?.id) return null;
    if (!problem.choices.some((choice) => choice === attempt.answer)) return null;
    return {
      problemId: problem.id,
      kind: problem.kind,
      answer: attempt.answer,
      correct: isAnswerCorrect(problem, attempt.answer),
    };
  });
  if (attempts.some((attempt) => !attempt)) return null;

  const expectedAttempts = rawSession.phase === 'answering'
    ? rawSession.index
    : rawSession.phase === 'feedback'
      ? rawSession.index + 1
      : problems.length;
  if (attempts.length !== expectedAttempts) return null;
  if (rawSession.phase === 'summary' && rawSession.index !== problems.length - 1) return null;

  const currentProblem = problems[rawSession.index];
  const selectedAnswer = rawSession.selectedAnswer ?? null;
  if (selectedAnswer !== null
    && !currentProblem.choices.some((choice) => choice === selectedAnswer)) return null;
  if (rawSession.phase === 'feedback'
    && selectedAnswer !== attempts.at(-1)?.answer) return null;
  if (rawSession.phase === 'summary' && selectedAnswer !== null) return null;

  return {
    mode: rawSession.mode,
    phase: rawSession.phase,
    problems,
    index: rawSession.index,
    selectedAnswer,
    attempts,
  };
}

function serializableSession(session) {
  if (!session) return null;
  return {
    mode: session.mode,
    phase: session.phase,
    problemIds: session.problems.map(({ id }) => id),
    index: session.index,
    selectedAnswer: session.selectedAnswer,
    attempts: session.attempts.map(({ problemId, answer }) => ({ problemId, answer })),
  };
}

export function saveTabState(state, storage = null) {
  const target = safeStorage(storage);
  if (!target) return false;

  const payload = {
    version: STORAGE_VERSION,
    view: state.session ? 'game' : 'start',
    session: serializableSession(state.session),
    hintStep: Number.isInteger(state.hintStep) ? state.hintStep : 0,
    classroomMode: state.classroomMode === true,
    selectorState: state.selectorState ?? null,
  };

  try {
    target.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function loadTabState(bank, storage = null) {
  const target = safeStorage(storage);
  if (!target) return null;

  try {
    const rawValue = target.getItem(PROGRESS_STORAGE_KEY);
    if (!rawValue) return null;
    const payload = JSON.parse(rawValue);
    if (payload?.version !== STORAGE_VERSION) throw new TypeError('저장 버전 오류');

    const session = normalizedSession(payload.session, bank);
    if (payload.session && !session) throw new TypeError('학습 기록 오류');
    return {
      view: session ? 'game' : 'start',
      session,
      hintStep: session?.phase === 'answering' && [0, 1, 2].includes(payload.hintStep)
        ? payload.hintStep
        : 0,
      classroomMode: payload.classroomMode === true,
      selectorState: payload.selectorState ?? null,
    };
  } catch {
    try {
      target.removeItem(PROGRESS_STORAGE_KEY);
    } catch {
      // 저장소가 차단된 환경에서는 메모리 상태로 계속 진행합니다.
    }
    return null;
  }
}
