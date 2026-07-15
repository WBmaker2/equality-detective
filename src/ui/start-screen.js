import { equationBoardMarkup } from './equation-board.js';

const TUTORIALS = [
  {
    id: 'tutorial-1',
    kind: 'judge',
    left: { first: 8, operator: '+', second: 4 },
    right: { first: 12, operator: null, second: null },
    slot: null,
  },
  {
    id: 'tutorial-2',
    kind: 'judge',
    left: { first: 8, operator: '+', second: 4 },
    right: { first: 7, operator: '+', second: 5 },
    slot: null,
  },
];

export function startScreenMarkup() {
  const tutorialMarkup = TUTORIALS.map((example, index) => `
    <li class="tutorial-example">
      <span class="tutorial-example__number">예시 ${index + 1}</span>
      ${equationBoardMarkup(example, null, true)}
    </li>
  `).join('');

  return `
    <section class="screen start-screen" aria-labelledby="start-title">
      <div class="start-screen__intro">
        <p class="case-label">오늘의 사건</p>
        <h1 id="start-title" tabindex="-1">등호는 양쪽 값이<br>같다는 뜻!</h1>
        <p class="start-screen__lead">
          왼쪽과 오른쪽을 따로 계산해 같은 값인지 확인해 보세요.
        </p>
      </div>

      <ol class="tutorial-list" aria-label="등호의 뜻을 보여 주는 두 가지 예시">
        ${tutorialMarkup}
      </ol>

      <button class="button button--primary start-button" type="button" data-action="start">
        수사 시작
      </button>

      <div class="activity-preview" aria-labelledby="activity-title">
        <h2 id="activity-title">세 가지 사건을 해결해요</h2>
        <ul>
          <li><span aria-hidden="true">01</span> 같을까요?</li>
          <li><span aria-hidden="true">02</span> 빈칸을 채워요</li>
          <li><span aria-hidden="true">03</span> 틀린 식을 고쳐요</li>
        </ul>
      </div>
    </section>
  `;
}
