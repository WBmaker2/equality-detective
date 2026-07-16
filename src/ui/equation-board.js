import { replaceSlot, valueOfSide } from '../domain/equation.js';

const KOREAN_DIGITS = ['영', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];
const OPERATOR_WORDS = { '+': '더하기', '-': '빼기' };

function hasFinalConsonant(text) {
  const lastCharacter = text.at(-1);
  const codePoint = lastCharacter?.charCodeAt(0) ?? 0;
  return codePoint >= 0xac00 && codePoint <= 0xd7a3 && (codePoint - 0xac00) % 28 !== 0;
}

function withParticle(text, consonantParticle, vowelParticle) {
  return `${text}${hasFinalConsonant(text) ? consonantParticle : vowelParticle}`;
}

function numberToKorean(value) {
  if (value === null) return '빈칸';
  if (value < 10) return KOREAN_DIGITS[value];

  const tens = Math.floor(value / 10);
  const ones = value % 10;
  const tensWord = tens === 1 ? '십' : `${KOREAN_DIGITS[tens]}십`;
  return ones === 0 ? tensWord : `${tensWord}${KOREAN_DIGITS[ones]}`;
}

function spokenSide(side) {
  if (side.operator === null || side.operator === undefined) {
    return numberToKorean(side.first);
  }
  return `${numberToKorean(side.first)} ${OPERATOR_WORDS[side.operator]} ${numberToKorean(side.second)}`;
}

function valueMarkup(problem, sideName, fieldName, value) {
  const isTarget = problem.kind !== 'judge' && problem.slot === `${sideName}.${fieldName}`;
  const classes = ['equation-term'];
  if (isTarget) classes.push('equation-term--target');
  if (isTarget && problem.kind === 'repair') classes.push('equation-term--repair');
  return `<span class="${classes.join(' ')}">${value === null ? '?' : value}</span>`;
}

function sideMarkup(problem, sideName, side) {
  const first = valueMarkup(problem, sideName, 'first', side.first);
  if (side.operator === null || side.operator === undefined) return first;

  const second = valueMarkup(problem, sideName, 'second', side.second);
  return `${first}<span class="equation-operator">${side.operator}</span>${second}`;
}

export function completedEquation(problem, selectedAnswer) {
  if (problem.kind === 'judge' || selectedAnswer === null || selectedAnswer === undefined) {
    return problem;
  }
  return replaceSlot(problem, problem.slot, selectedAnswer);
}

export function equationBoardMarkup(problem, selectedAnswer, showValues = false) {
  const equation = completedEquation(problem, selectedAnswer);
  const leftValue = valueOfSide(equation.left);
  const rightValue = valueOfSide(equation.right);
  const hasBothValues = leftValue !== null && rightValue !== null;
  const spokenLeft = spokenSide(equation.left);
  const spokenRight = spokenSide(equation.right);
  const relation = showValues && hasBothValues
    ? `${withParticle(spokenLeft, '은', '는')} ${withParticle(spokenRight, '과', '와')} ${leftValue === rightValue ? '같습니다' : '같지 않습니다'}.`
    : `왼쪽 식은 ${spokenLeft}입니다. 등호 오른쪽 식은 ${spokenRight}입니다.`;

  return `
    <div class="equation-board">
      <p class="sr-only">${relation}</p>
      <div class="evidence-card" aria-hidden="true">
        <span class="evidence-card__label">왼쪽 증거</span>
        <div class="equation-expression">${sideMarkup(problem, 'left', equation.left)}</div>
        ${showValues && leftValue !== null
          ? `<strong class="evidence-card__value">계산값 ${leftValue}</strong>`
          : ''}
      </div>
      <span class="equals-sign" aria-hidden="true">=</span>
      <div class="evidence-card" aria-hidden="true">
        <span class="evidence-card__label">오른쪽 증거</span>
        <div class="equation-expression">${sideMarkup(problem, 'right', equation.right)}</div>
        ${showValues && rightValue !== null
          ? `<strong class="evidence-card__value">계산값 ${rightValue}</strong>`
          : ''}
      </div>
    </div>
  `;
}

export function renderQuantity(value) {
  if (!Number.isInteger(value) || value < 0 || value > 99) {
    throw new TypeError('수 모형은 0부터 99까지의 정수만 표시할 수 있습니다.');
  }

  const tens = Math.floor(value / 10);
  const ones = value % 10;
  const tensMarkup = Array.from(
    { length: tens },
    () => '<span class="quantity-ten"></span>',
  ).join('');
  const onesMarkup = Array.from(
    { length: ones },
    () => '<span class="quantity-one"></span>',
  ).join('');

  return `
    <span class="quantity-model" aria-hidden="true">
      ${tensMarkup}
      ${onesMarkup}
      ${value === 0 ? '<span class="quantity-zero">0</span>' : ''}
    </span>
  `;
}

function calculationStep(sideName, side) {
  const label = sideName === 'left' ? '왼쪽' : '오른쪽';
  if (side.operator === null || side.operator === undefined) {
    if (side.first === null) return `${label}은 빈칸에 수를 넣은 뒤 확인해요.`;
    const objectParticle = hasFinalConsonant(numberToKorean(side.first)) ? '을' : '를';
    return `${label}은 ${side.first}${objectParticle} 그대로 확인해요.`;
  }

  const first = side.first === null ? '빈칸' : side.first;
  const second = side.second === null ? '빈칸' : side.second;
  const operator = side.operator === '+' ? '더하기' : '빼기';
  const secondWord = side.second === null ? '빈칸' : numberToKorean(side.second);
  const objectParticle = hasFinalConsonant(secondWord) ? '을' : '를';
  return `${label}은 ${first} ${operator} ${second}${objectParticle} 먼저 계산해요.`;
}

function quantitySideMarkup(sideName, side) {
  const values = [side.first];
  if (side.operator !== null && side.operator !== undefined) values.push(side.second);
  const knownValues = values.filter((value) => value !== null);

  return `
    <div class="quantity-side">
      <strong>${sideName === 'left' ? '왼쪽 수' : '오른쪽 수'}</strong>
      <div class="quantity-side__groups">
        ${knownValues.map((value) => `
          <span class="quantity-group">
            <span class="quantity-number">${value}</span>
            ${renderQuantity(value)}
          </span>
        `).join('')}
      </div>
    </div>
  `;
}

function comparisonHintMarkup(problem) {
  const leftValue = valueOfSide(problem.left);
  const rightValue = valueOfSide(problem.right);
  const valueText = (value) => value === null ? '아직 계산 전' : value;

  return `
    <div id="comparison-hint" class="comparison-hint" tabindex="-1">
      <p class="hint-label">값 비교 단서</p>
      <div class="comparison-hint__values">
        <p><span>왼쪽 계산값</span><strong>${valueText(leftValue)}</strong></p>
        <p><span>오른쪽 계산값</span><strong>${valueText(rightValue)}</strong></p>
      </div>
      <p class="hint-reminder">두 계산값을 보고 답은 직접 골라 보세요.</p>
    </div>
  `;
}

export function hintMarkup(problem, { showComparison = false } = {}) {
  const supportModels = problem.level === 'support'
    ? `
      <div class="quantity-comparison">
        ${quantitySideMarkup('left', problem.left)}
        ${quantitySideMarkup('right', problem.right)}
      </div>
    `
    : '';
  const reminderMarkup = problem.level === 'support'
    ? `
      <p class="hint-reminder hint-reminder--desktop">계산한 두 값을 마지막에 비교해 보세요.</p>
      <button
        class="hint-answer-jump"
        type="button"
        data-action="jump-to-answers"
        aria-label="답 고르기로 이동"
      >
        <span>계산한 두 값을 비교한 뒤 아래에서 답을 골라 보세요</span>
        <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
          <path d="M5 8l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </button>
    `
    : '<p class="hint-reminder">계산한 두 값을 마지막에 비교해 보세요.</p>';

  return `
    <aside
      id="calculation-hint"
      class="calculation-hint"
      aria-labelledby="calculation-hint-title"
      tabindex="-1"
    >
      <p class="hint-label">계산 단서</p>
      <h2 id="calculation-hint-title">양쪽을 따로 살펴봐요</h2>
      <ul class="calculation-steps">
        <li>${calculationStep('left', problem.left)}</li>
        <li>${calculationStep('right', problem.right)}</li>
      </ul>
      ${supportModels}
      ${reminderMarkup}
      ${showComparison ? comparisonHintMarkup(problem) : ''}
    </aside>
  `;
}
