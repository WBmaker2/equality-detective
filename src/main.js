import { CHANGELOG } from './content/changelog.js';
import { PROBLEM_BANK, selectSessionProblems } from './domain/problem-bank.js';
import {
  advanceSession,
  createRetrySession,
  createSession,
  selectAnswer,
  submitAnswer,
} from './domain/session.js';
import { appShellMarkup } from './ui/app-shell.js';
import { gameScreenMarkup } from './ui/game-screen.js';
import { startScreenMarkup } from './ui/start-screen.js';
import { summaryScreenMarkup } from './ui/summary-screen.js';
import {
  closeUpdateHistory,
  openUpdateHistory,
  updateHistoryDialogMarkup,
} from './ui/update-history-dialog.js';

const app = document.querySelector('#app');

let view = 'start';
let session = null;
let hintVisible = false;
let lastFocusedElement = null;

function currentScreenMarkup() {
  if (view === 'start') return startScreenMarkup();
  if (session.phase === 'summary') return summaryScreenMarkup(session);
  return gameScreenMarkup(session, { hintVisible });
}

function render(focusSelector = null) {
  app.innerHTML = appShellMarkup(
    currentScreenMarkup(),
    updateHistoryDialogMarkup(CHANGELOG),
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
  session = createSession(selectSessionProblems(PROBLEM_BANK));
  view = 'game';
  hintVisible = false;
  render('#problem-title');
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

  if (action === 'next' && session) {
    const nextSession = advanceSession(session);
    if (nextSession === session) return;
    session = nextSession;
    hintVisible = false;
    render(session.phase === 'summary' ? '#summary-title' : '#problem-title');
    return;
  }

  if (action === 'show-hint' && session?.phase === 'answering') {
    hintVisible = true;
    render('#calculation-hint');
    return;
  }

  if (action === 'hide-hint' && session?.phase === 'answering') {
    hintVisible = false;
    render('#hint-toggle');
    return;
  }

  if (action === 'retry-wrong' && session?.phase === 'summary') {
    const retrySession = createRetrySession(session);
    if (retrySession === session) return;
    session = retrySession;
    hintVisible = false;
    render('#problem-title');
    return;
  }

  if (action === 'restart') {
    startSession();
    return;
  }

  if (action === 'go-home') {
    view = 'start';
    session = null;
    hintVisible = false;
    render('#start-title');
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

render();

export function getAppState() {
  return { view, session, hintVisible, lastFocusedElement };
}
