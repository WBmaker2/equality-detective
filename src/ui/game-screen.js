import { isBalanced, valueOfSide } from '../domain/equation.js';
import {
  completedEquation,
  equationBoardMarkup,
  hintMarkup,
} from './equation-board.js';
import { KIND_LABELS } from './summary-screen.js';

export const LEVEL_LABELS = {
  support: '도움',
  core: '기본',
  challenge: '도전',
};

function choiceLabel(choice) {
  if (choice === true) return '같아요';
  if (choice === false) return '같지 않아요';
  return String(choice);
}

function stageTransitionMarkup(session) {
  if (session.mode === 'retry') return '';

  const transitions = {
    3: {
      title: '기본 단계 시작!',
      message: '이제 필요할 때 계산 힌트를 열어 보세요.',
    },
    6: {
      title: '도전 단계 시작!',
      message: '먼저 혼자 계산하고, 어려우면 힌트를 눌러도 괜찮아요.',
    },
  };
  const transition = transitions[session.index];
  if (!transition) return '';

  return `
    <p class="stage-transition-note">
      <strong>${transition.title}</strong>
      <span>${transition.message}</span>
    </p>
  `;
}

function readAloudButtonMarkup({ action, idleLabel, isSpeaking, canReadAloud }) {
  return `
    <button
      class="read-aloud-button"
      type="button"
      data-action="${action}"
      aria-pressed="${isSpeaking}"
      ${canReadAloud ? '' : 'disabled'}
    >
      ${isSpeaking ? '읽는 중 · 멈추기' : idleLabel}
    </button>
  `;
}

function hintSectionMarkup(problem, hintStep, isFeedback) {
  if (problem.level === 'support') return hintMarkup(problem);
  if (isFeedback) return '';

  const hintVisible = hintStep > 0;
  const comparisonVisible = hintStep > 1;

  return `
    <div class="hint-control">
      <button
        id="hint-toggle"
        class="button button--hint"
        type="button"
        data-action="${hintVisible ? 'hide-hint' : 'show-hint'}"
        aria-expanded="${hintVisible}"
        aria-controls="calculation-hint"
      >
        ${hintVisible ? '계산 힌트 닫기' : '계산 힌트 보기'}
      </button>
      ${hintVisible ? `
        ${hintMarkup(problem, { showComparison: comparisonVisible })}
        <button
          id="comparison-hint-toggle"
          class="button button--hint"
          type="button"
          data-action="${comparisonVisible ? 'hide-comparison-hint' : 'show-comparison-hint'}"
          aria-expanded="${comparisonVisible}"
          aria-controls="comparison-hint"
        >
          ${comparisonVisible ? '값 비교 힌트 닫기' : '값 비교 힌트 보기'}
        </button>
      ` : ''}
    </div>
  `;
}

function answerChoicesMarkup(session, problem) {
  return problem.choices.map((choice, index) => {
    const selected = session.selectedAnswer === choice;
    return `
      <div class="choice">
        <input
          id="choice-${index}"
          type="radio"
          name="answer"
          value="${index}"
          data-choice-index="${index}"
          ${selected ? 'checked' : ''}
          ${session.phase === 'feedback' ? 'disabled' : ''}
        >
        <label for="choice-${index}">
          <span class="choice__indicator" aria-hidden="true"></span>
          <span>${choiceLabel(choice)}</span>
        </label>
      </div>
    `;
  }).join('');
}

function feedbackMarkup(session, problem, canReadAloud, speakingKind) {
  const attempt = session.attempts.at(-1);
  const equation = completedEquation(problem, attempt.answer);
  const leftValue = valueOfSide(equation.left);
  const rightValue = valueOfSide(equation.right);
  const balanced = leftValue === rightValue;
  const explanation = balanced
    ? `양쪽 값이 모두 ${leftValue}이므로 같은 식이에요. 등호는 양쪽 값이 같다는 뜻이에요.`
    : `왼쪽 값은 ${leftValue}, 오른쪽 값은 ${rightValue}이므로 같지 않아요. 등호는 양쪽 값이 같을 때 사용해요.`;
  const correction = attempt.correct
    ? ''
    : problem.kind === 'judge'
      ? `이 식은 실제로 ${isBalanced(problem) ? '같아요' : '같지 않아요'}.`
      : `정답은 ${problem.answer}이에요.`;
  const isLast = session.index === session.problems.length - 1;

  return `
    <section
      id="answer-feedback"
      class="feedback feedback--${attempt.correct ? 'correct' : 'incorrect'}"
      role="status"
      aria-live="polite"
      tabindex="-1"
    >
      <p class="feedback__result">
        <span aria-hidden="true">${attempt.correct ? '✓' : '!'}</span>
        ${attempt.correct ? '맞았어요!' : '다시 살펴봐요.'}
      </p>
      <p>${explanation}</p>
      ${correction ? `<p class="feedback__correction">${correction}</p>` : ''}
      ${readAloudButtonMarkup({
        action: 'read-feedback',
        idleLabel: '해설 읽어 주기',
        isSpeaking: speakingKind === 'feedback',
        canReadAloud,
      })}
    </section>
    <button class="button button--primary" type="button" data-action="next">
      ${isLast ? '결과 보기' : '다음 사건'}
    </button>
  `;
}

export function gameScreenMarkup(session, {
  hintStep = 0,
  classroomMode = false,
  canReadAloud = true,
  speakingKind = null,
} = {}) {
  const problem = session.problems[session.index];
  const problemNumber = session.index + 1;
  const total = session.problems.length;
  const isFeedback = session.phase === 'feedback';

  return `
    <section class="screen game-screen" aria-labelledby="problem-title" data-problem-id="${problem.id}">
      <div class="progress-block">
        <div class="progress-block__labels">
          <span>${session.mode === 'retry' ? '다시 풀기' : '문제'} ${problemNumber} / ${total}</span>
          <span class="progress-block__tools">
            <span>${LEVEL_LABELS[problem.level]} 단계${classroomMode ? ' · 고정 순서' : ''}</span>
            <button class="stop-investigation" type="button" data-action="request-stop">
              수사 중단
            </button>
          </span>
        </div>
        <progress aria-label="학습 진행" value="${problemNumber}" max="${total}"></progress>
      </div>

      ${stageTransitionMarkup(session)}

      <div class="problem-heading">
        <p class="level-label level-label--${problem.level}">
          ${LEVEL_LABELS[problem.level]} · ${KIND_LABELS[problem.kind]}
        </p>
        <div class="problem-heading__title-row">
          <h1 id="problem-title" tabindex="-1">${KIND_LABELS[problem.kind]}</h1>
          ${readAloudButtonMarkup({
            action: 'read-problem',
            idleLabel: '문제 읽어 주기',
            isSpeaking: speakingKind === 'problem',
            canReadAloud,
          })}
        </div>
      </div>

      ${equationBoardMarkup(problem, session.selectedAnswer, isFeedback)}

      ${!isFeedback && problem.level !== 'support' ? `
        <button class="answer-jump-button" type="button" data-action="jump-to-answers">
          <span>답 고르기로 이동</span>
          <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
            <path d="M5 8l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>
      ` : ''}

      ${hintSectionMarkup(problem, hintStep, isFeedback)}

      <form class="answer-form" data-action="submit-answer">
        <fieldset id="answer-options" ${isFeedback ? 'disabled' : ''}>
          <legend>${problem.prompt}</legend>
          <div class="choice-grid choice-grid--${problem.kind}">
            ${answerChoicesMarkup(session, problem)}
          </div>
        </fieldset>
        ${!isFeedback ? `
          <button
            class="button button--primary"
            type="submit"
            ${session.selectedAnswer === null ? 'disabled' : ''}
          >
            답 확인
          </button>
        ` : ''}
      </form>
      ${isFeedback ? feedbackMarkup(session, problem, canReadAloud, speakingKind) : ''}
      <p id="speech-status" class="sr-only" aria-live="polite">
        ${canReadAloud ? '읽어 주기 준비됨' : '이 브라우저는 읽어 주기를 지원하지 않습니다.'}
      </p>
    </section>
  `;
}
