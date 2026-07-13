import { replaceSlot, valueOfSide } from '../domain/equation.js';

const KOREAN_DIGITS = ['영', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];
const OPERATOR_WORDS = { '+': '더하기', '-': '빼기' };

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
  const relation = hasBothValues
    ? `${spokenSide(equation.left)}는 ${spokenSide(equation.right)}와 ${leftValue === rightValue ? '같습니다' : '같지 않습니다'}.`
    : `${spokenSide(equation.left)}는 ${spokenSide(equation.right)}와 같은지 확인합니다.`;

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
