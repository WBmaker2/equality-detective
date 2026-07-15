import { formatEquation, valueOfSide } from '../domain/equation.js';
import { completedEquation } from './equation-board.js';

function answerLabel(answer) {
  if (answer === true) return '같아요';
  if (answer === false) return '같지 않아요';
  return String(answer);
}

export function incorrectReviewItems(session) {
  const problemsById = new Map(session.problems.map((problem) => [problem.id, problem]));

  return session.attempts
    .filter(({ correct }) => !correct)
    .map((attempt) => {
      const problem = problemsById.get(attempt.problemId);
      if (!problem) return null;

      const attemptedEquation = completedEquation(problem, attempt.answer);
      const leftValue = valueOfSide(attemptedEquation.left);
      const rightValue = valueOfSide(attemptedEquation.right);
      const actualRelation = leftValue === rightValue ? '같아요' : '같지 않아요';

      return {
        id: problem.id,
        equation: formatEquation(attemptedEquation),
        selectedAnswer: answerLabel(attempt.answer),
        leftValue,
        rightValue,
        actualRelation,
        correction: problem.kind === 'judge'
          ? `실제로는 ${answerLabel(problem.answer)}.`
          : `정답은 ${problem.answer}.`,
      };
    })
    .filter(Boolean);
}

export function missedCaseReviewMarkup(session) {
  const items = incorrectReviewItems(session);
  if (items.length === 0) return '';

  return `
    <section class="missed-cases" aria-labelledby="missed-cases-title">
      <div class="missed-cases__heading">
        <p class="case-label">오답 복기</p>
        <h2 id="missed-cases-title">다시 볼 사건 ${items.length}개</h2>
      </div>
      <ol class="missed-case-list">
        ${items.map((item, index) => `
          <li class="missed-case">
            <p class="missed-case__number">사건 ${index + 1}</p>
            <p class="missed-case__equation">${item.equation}</p>
            <dl>
              <div><dt>내가 고른 답</dt><dd>${item.selectedAnswer}</dd></div>
              <div><dt>계산 결과</dt><dd>왼쪽 ${item.leftValue} · 오른쪽 ${item.rightValue}</dd></div>
              <div><dt>두 값의 관계</dt><dd>${item.actualRelation}</dd></div>
            </dl>
            <p class="missed-case__correction">${item.correction}</p>
          </li>
        `).join('')}
      </ol>
    </section>
  `;
}
