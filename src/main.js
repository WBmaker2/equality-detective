import { CHANGELOG } from './content/changelog.js';
import {
  PROBLEM_BANK,
  createSessionProblemSelector,
  selectSessionProblems,
} from './domain/problem-bank.js';
import { loadTabState, saveTabState } from './domain/progress-storage.js';
import {
  advanceSession,
  createRetrySession,
  createSession,
  selectAnswer,
  submitAnswer,
} from './domain/session.js';
import { appShellMarkup } from './ui/app-shell.js';
import { gameScreenMarkup } from './ui/game-screen.js';
import {
  canUseSpeech,
  feedbackSpeechText,
  problemSpeechText,
  speakKorean,
  stopSpeaking,
} from './ui/speech-reader.js';
import { startScreenMarkup } from './ui/start-screen.js';
import {
  closeStopInvestigation,
  openStopInvestigation,
  stopInvestigationDialogMarkup,
} from './ui/stop-investigation-dialog.js';
import { summaryScreenMarkup } from './ui/summary-screen.js';
import {
  closeUpdateHistory,
  openUpdateHistory,
  updateHistoryDialogMarkup,
} from './ui/update-history-dialog.js';

const app = document.querySelector('#app');
const restoredState = loadTabState(PROBLEM_BANK);
const speechSupported = canUseSpeech();

let view = restoredState?.view ?? 'start';
let session = restoredState?.session ?? null;
let hintStep = restoredState?.hintStep ?? 0;
let classroomMode = restoredState?.classroomMode ?? false;
let lastFocusedElement = null;
let activeSpeechKind = null;
let speechRequestId = 0;
const selectNextSessionProblems = createSessionProblemSelector(
  PROBLEM_BANK,
  Math.random,
  restoredState?.selectorState,
);

function currentScreenMarkup() {
  if (view === 'start') return startScreenMarkup();
  if (session.phase === 'summary') return summaryScreenMarkup(session);
  return gameScreenMarkup(session, {
    hintStep,
    classroomMode,
    canReadAloud: speechSupported,
    speakingKind: activeSpeechKind,
  });
}

function persistTabState() {
  saveTabState({
    session,
    hintStep,
    classroomMode,
    selectorState: selectNextSessionProblems.getState(),
  });
}

function render(focusSelector = null) {
  document.body.classList.toggle('classroom-mode', classroomMode);
  persistTabState();
  app.innerHTML = appShellMarkup(
    currentScreenMarkup(),
    `${updateHistoryDialogMarkup(CHANGELOG)}${stopInvestigationDialogMarkup()}`,
    { classroomMode },
  );
  if (!focusSelector) return;

  const focusTarget = app.querySelector(focusSelector);
  if (focusTarget instanceof HTMLElement) {
    focusTarget.focus({ preventScroll: true });
    if (['#problem-title', '#summary-title', '#start-title'].includes(focusSelector)) {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    } else {
      focusTarget.scrollIntoView({ block: 'nearest' });
    }
  }
}

function startSession() {
  clearSpeech();
  const problems = classroomMode
    ? selectSessionProblems(PROBLEM_BANK, () => 0)
    : selectNextSessionProblems();
  session = createSession(problems);
  view = 'game';
  hintStep = 0;
  render('#problem-title');
}

function goHome() {
  clearSpeech();
  view = 'start';
  session = null;
  hintStep = 0;
  render('#start-title');
}

function updateSpeechStatus(message) {
  const status = app.querySelector('#speech-status');
  if (status) status.textContent = message;
}

function clearSpeech() {
  speechRequestId += 1;
  activeSpeechKind = null;
  stopSpeaking();
}

function readText(text, label, kind, focusSelector) {
  if (activeSpeechKind === kind) {
    clearSpeech();
    render(focusSelector);
    updateSpeechStatus(`${label} 읽기를 멈췄습니다.`);
    return;
  }

  speechRequestId += 1;
  const currentRequestId = speechRequestId;
  activeSpeechKind = kind;
  render(focusSelector);

  const finishReading = (message) => {
    if (currentRequestId !== speechRequestId) return;
    activeSpeechKind = null;
    render(focusSelector);
    updateSpeechStatus(message);
  };
  const started = speakKorean(text, {
    onStart: () => updateSpeechStatus(`${label} 읽는 중`),
    onEnd: () => finishReading(`${label} 읽기 완료`),
    onError: () => finishReading(`${label}을 읽지 못했습니다.`),
  });
  if (!started) finishReading('이 브라우저는 읽어 주기를 지원하지 않습니다.');
}

app.addEventListener('change', (event) => {
  const input = event.target.closest('input[name="answer"][data-choice-index]');
  if (!input || !session || session.phase !== 'answering') return;

  const choiceIndex = Number(input.dataset.choiceIndex);
  if (!Number.isInteger(choiceIndex)) return;
  const answer = session.problems[session.index].choices[choiceIndex];
  if (answer === undefined) return;
  session = selectAnswer(session, answer);
  render(`#choice-${choiceIndex}`);
});

app.addEventListener('submit', (event) => {
  const form = event.target.closest('form[data-action="submit-answer"]');
  if (!form) return;

  event.preventDefault();
  const submittedSession = submitAnswer(session);
  if (submittedSession === session) return;
  clearSpeech();
  session = submittedSession;
  render('#answer-feedback');
});

app.addEventListener('click', (event) => {
  const actionTarget = event.target.closest('[data-action]');
  if (!actionTarget) return;

  const { action } = actionTarget.dataset;
  if (action === 'start') {
    startSession();
    return;
  }

  if (action === 'toggle-classroom-mode') {
    classroomMode = !classroomMode;
    render('#classroom-mode-toggle');
    return;
  }

  if (action === 'read-problem' && session) {
    readText(
      problemSpeechText(session.problems[session.index]),
      '문제',
      'problem',
      '[data-action="read-problem"]',
    );
    return;
  }

  if (action === 'read-feedback' && session?.phase === 'feedback') {
    readText(
      feedbackSpeechText(session),
      '해설',
      'feedback',
      '[data-action="read-feedback"]',
    );
    return;
  }

  if (action === 'jump-to-answers' && session?.phase === 'answering') {
    const answerOptions = app.querySelector('#answer-options');
    const firstChoice = answerOptions?.querySelector('input[name="answer"]');
    answerOptions?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    firstChoice?.focus({ preventScroll: true });
    return;
  }

  if (action === 'next' && session) {
    clearSpeech();
    const nextSession = advanceSession(session);
    if (nextSession === session) return;
    session = nextSession;
    hintStep = 0;
    render(session.phase === 'summary' ? '#summary-title' : '#problem-title');
    return;
  }

  if (action === 'show-hint' && session?.phase === 'answering') {
    hintStep = 1;
    render('#calculation-hint');
    return;
  }

  if (action === 'hide-hint' && session?.phase === 'answering') {
    hintStep = 0;
    render('#hint-toggle');
    return;
  }

  if (action === 'show-comparison-hint' && session?.phase === 'answering') {
    hintStep = 2;
    render('#comparison-hint');
    return;
  }

  if (action === 'hide-comparison-hint' && session?.phase === 'answering') {
    hintStep = 1;
    render('#comparison-hint-toggle');
    return;
  }

  if (action === 'retry-wrong' && session?.phase === 'summary') {
    const retrySession = createRetrySession(session);
    if (retrySession === session) return;
    clearSpeech();
    session = retrySession;
    hintStep = 0;
    render('#problem-title');
    return;
  }

  if (action === 'restart') {
    startSession();
    return;
  }

  if (action === 'go-home') {
    goHome();
    return;
  }

  if (action === 'request-stop' && session) {
    const untouched = session.index === 0
      && session.attempts.length === 0
      && session.selectedAnswer === null;
    if (untouched) {
      goHome();
      return;
    }
    openStopInvestigation(app.querySelector('#stop-investigation-dialog'), actionTarget);
    return;
  }

  if (action === 'continue-investigation') {
    closeStopInvestigation(app.querySelector('#stop-investigation-dialog'));
    return;
  }

  if (action === 'confirm-stop') {
    closeStopInvestigation(app.querySelector('#stop-investigation-dialog'));
    setTimeout(goHome, 0);
    return;
  }

  if (action === 'open-updates') {
    lastFocusedElement = actionTarget;
    openUpdateHistory(app.querySelector('#update-history-dialog'), actionTarget);
    return;
  }

  if (action === 'close-updates') {
    closeUpdateHistory(app.querySelector('#update-history-dialog'));
  }
});

const restoredFocus = session
  ? session.phase === 'summary'
    ? '#summary-title'
    : session.phase === 'feedback'
      ? '#answer-feedback'
      : '#problem-title'
  : null;
render(restoredFocus);

export function getAppState() {
  return {
    view,
    session,
    hintStep,
    hintVisible: hintStep > 0,
    classroomMode,
    lastFocusedElement,
    activeSpeechKind,
  };
}
