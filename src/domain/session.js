import { isAnswerCorrect } from './problem-bank.js';

const MODES = new Set(['standard', 'retry']);
const KINDS = ['judge', 'fill', 'repair'];

export function createSession(problems, mode = 'standard') {
  if (!Array.isArray(problems) || problems.length === 0) {
    throw new TypeError('세션에는 한 문제 이상이 필요합니다.');
  }
  if (!MODES.has(mode)) {
    throw new TypeError(`허용되지 않은 세션 모드입니다: ${mode}`);
  }

  return {
    mode,
    phase: 'answering',
    problems: [...problems],
    index: 0,
    selectedAnswer: null,
    attempts: [],
  };
}

function isAvailableChoice(session, answer) {
  const currentProblem = session.problems[session.index];
  return currentProblem?.choices.some((choice) => choice === answer) ?? false;
}

export function selectAnswer(session, answer) {
  if (session.phase !== 'answering' || answer === null || answer === undefined) {
    return session;
  }
  if (!isAvailableChoice(session, answer)) return session;
  if (session.selectedAnswer === answer) return session;

  return {
    ...session,
    selectedAnswer: answer,
  };
}

export function submitAnswer(session, answer = session.selectedAnswer) {
  if (session.phase !== 'answering' || answer === null || answer === undefined) {
    return session;
  }
  if (!isAvailableChoice(session, answer)) return session;

  const currentProblem = session.problems[session.index];
  const attempt = {
    problemId: currentProblem.id,
    kind: currentProblem.kind,
    answer,
    correct: isAnswerCorrect(currentProblem, answer),
  };

  return {
    ...session,
    phase: 'feedback',
    selectedAnswer: answer,
    attempts: [...session.attempts, attempt],
  };
}

export function advanceSession(session) {
  if (session.phase !== 'feedback') return session;

  if (session.index === session.problems.length - 1) {
    return {
      ...session,
      phase: 'summary',
      selectedAnswer: null,
    };
  }

  return {
    ...session,
    phase: 'answering',
    index: session.index + 1,
    selectedAnswer: null,
  };
}

export function summarizeSession(session) {
  const byKind = Object.fromEntries(KINDS.map((kind) => [kind, { correct: 0, total: 0 }]));

  for (const problem of session.problems) {
    byKind[problem.kind].total += 1;
  }
  for (const attempt of session.attempts) {
    if (attempt.correct) byKind[attempt.kind].correct += 1;
  }

  const correct = session.attempts.filter(({ correct: isCorrect }) => isCorrect).length;
  const incorrect = session.attempts.filter(({ correct: isCorrect }) => !isCorrect).length;

  return {
    mode: session.mode,
    total: session.problems.length,
    answered: session.attempts.length,
    correct,
    incorrect,
    byKind,
  };
}

export function createRetrySession(session) {
  if (session.phase !== 'summary') return session;

  const incorrectIds = new Set(
    session.attempts
      .filter(({ correct }) => !correct)
      .map(({ problemId }) => problemId),
  );
  if (incorrectIds.size === 0) return session;

  const incorrectProblems = session.problems.filter(({ id }) => incorrectIds.has(id));
  return createSession(incorrectProblems, 'retry');
}
