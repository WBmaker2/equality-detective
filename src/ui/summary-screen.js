import { summarizeSession } from '../domain/session.js';
import { missedCaseReviewMarkup } from './missed-case-review.js';

export const KIND_LABELS = Object.freeze({
  judge: '같을까요?',
  fill: '빈칸을 채워요',
  repair: '틀린 식을 고쳐요',
});

function kindResultsMarkup(byKind) {
  return Object.entries(KIND_LABELS)
    .filter(([kind]) => byKind[kind].total > 0)
    .map(([kind, label]) => {
      const result = byKind[kind];
      return `
        <li>
          <span>${label}</span>
          <strong aria-label="${label} ${result.total}문제 중 ${result.correct}문제 정답">
            ${result.correct} / ${result.total}
          </strong>
        </li>
      `;
    })
    .join('');
}

export function summaryScreenMarkup(session) {
  const summary = summarizeSession(session);
  const isRetry = summary.mode === 'retry';
  const perfect = summary.incorrect === 0;
  const title = isRetry ? '다시 푼 결과' : '수사 결과';
  const message = perfect
    ? '모두 해결했어요! 양쪽을 따로 계산해 비교하는 방법을 기억해요.'
    : '놓친 사건만 다시 살펴보면 돼요. 양쪽 값을 하나씩 확인해 보세요.';

  return `
    <section class="screen summary-screen" aria-labelledby="summary-title">
      <p class="case-label">${isRetry ? `다시 푼 문제 ${summary.total}개` : '오늘의 수사 기록'}</p>
      <h1 id="summary-title" tabindex="-1">${title}</h1>

      <div class="total-result" aria-label="전체 ${summary.total}문제 중 ${summary.correct}문제 정답">
        <span>전체 정답</span>
        <strong>${summary.correct} <small>/ ${summary.total}</small></strong>
      </div>

      <section class="kind-results" aria-labelledby="kind-results-title">
        <h2 id="kind-results-title">활동별로 살펴보기</h2>
        <ul>${kindResultsMarkup(summary.byKind)}</ul>
      </section>

      <p class="summary-message ${perfect ? 'summary-message--perfect' : ''}">
        <span aria-hidden="true">${perfect ? '✓' : '='}</span>
        ${message}
      </p>

      ${summary.incorrect > 0 ? `
        <div class="summary-quick-action">
          <p>틀린 사건을 바로 다시 해결해 볼까요?</p>
          <button class="button button--primary" type="button" data-action="retry-wrong">
            틀린 문제 ${summary.incorrect}개 바로 다시 풀기
          </button>
        </div>
      ` : ''}

      ${missedCaseReviewMarkup(session)}

      <div class="summary-actions">
        ${summary.incorrect > 0 ? `
          <button class="button button--primary" type="button" data-action="retry-wrong">
            틀린 문제 ${summary.incorrect}개 다시 풀기
          </button>
        ` : `
          <button class="button button--primary" type="button" data-action="restart">
            처음부터 다시 하기
          </button>
        `}
        <button class="button button--secondary" type="button" data-action="go-home">
          처음 화면으로
        </button>
      </div>
    </section>
  `;
}
