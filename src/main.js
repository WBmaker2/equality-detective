import { PROBLEM_BANK, selectSessionProblems } from './domain/problem-bank.js';
import {
  advanceSession,
  createSession,
  selectAnswer,
  submitAnswer,
} from './domain/session.js';
import { appShellMarkup } from './ui/app-shell.js';
import { gameScreenMarkup } from './ui/game-screen.js';
import { startScreenMarkup } from './ui/start-screen.js';

const app = document.querySelector('#app');

let view = 'start';
let session = null;
let hintVisible = false;
let lastFocusedElement = null;

function currentScreenMarkup() {
  if (view === 'start') return startScreenMarkup();
  if (session.phase === 'summary') {
    return `
      <section class="screen summary-screen" aria-labelledby="summary-title">
        <h1 id="summary-title" tabindex="-1">수사를 마쳤어요</h1>
        <p>결과를 정리했어요.</p>
      </section>
    `;
  }
  return gameScreenMarkup(session, { hintVisible });
}

function render(focusSelector = null) {
  app.innerHTML = appShellMarkup(currentScreenMarkup());
  if (!focusSelector) return;

  const focusTarget = app.querySelector(focusSelector);
  if (focusTarget instanceof HTMLElement) {
    focusTarget.focus({ preventScroll: true });
    focusTarget.scrollIntoView({ block: 'nearest' });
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
  const answer = session.problems[session.index].choices[choiceIndex];
  session = selectAnswer(session, answer);
  render(`#choice-${choiceIndex}`);
});

app.addEventListener('submit', (event) => {
  const form = event.target.closest('form[data-action="submit-answer"]');
  if (!form) return;

  event.preventDefault();
  session = submitAnswer(session);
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
    session = advanceSession(session);
    hintVisible = false;
    render(session.phase === 'summary' ? '#summary-title' : '#problem-title');
    return;
  }

  if (action === 'open-updates') {
    lastFocusedElement = actionTarget;
  }
});

render();

export function getAppState() {
  return { view, session, hintVisible, lastFocusedElement };
}
