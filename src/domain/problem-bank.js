import { isBalanced, replaceSlot, valueOfSide } from './equation.js';

const LEVELS = Object.freeze(['support', 'core', 'challenge']);
const KINDS = Object.freeze(['judge', 'fill', 'repair']);
const EDITABLE_SLOTS = new Set([
  'left.first',
  'left.second',
  'right.first',
  'right.second',
]);

const PROMPTS = Object.freeze({
  judge: '양쪽을 각각 계산해 같은 식인지 판단하세요.',
  fill: '양쪽 값이 같도록 빈칸에 들어갈 수를 고르세요.',
  repair: '양쪽 값이 같도록 강조된 수를 고쳐 보세요.',
});

function side(first, operator = null, second = null) {
  return Object.freeze({ first, operator, second });
}

function problem({ id, level, kind, left, right, slot = null, choices, answer }) {
  return Object.freeze({
    id,
    level,
    kind,
    prompt: PROMPTS[kind],
    left,
    right,
    slot,
    choices: Object.freeze([...choices]),
    answer,
  });
}

export const PROBLEM_BANK = Object.freeze([
  problem({
    id: 'support-judge-1', level: 'support', kind: 'judge',
    left: side(5, '+', 3), right: side(8), choices: [true, false], answer: true,
  }),
  problem({
    id: 'support-judge-2', level: 'support', kind: 'judge',
    left: side(7), right: side(5, '+', 3), choices: [true, false], answer: false,
  }),
  problem({
    id: 'support-fill-1', level: 'support', kind: 'fill',
    left: side(3, '+', null), right: side(7), slot: 'left.second',
    choices: [3, 4, 5], answer: 4,
  }),
  problem({
    id: 'support-fill-2', level: 'support', kind: 'fill',
    left: side(null), right: side(6, '+', 2), slot: 'left.first',
    choices: [7, 8, 9], answer: 8,
  }),
  problem({
    id: 'support-repair-1', level: 'support', kind: 'repair',
    left: side(4, '+', 3), right: side(9), slot: 'right.first',
    choices: [7, 8, 9], answer: 7,
  }),
  problem({
    id: 'support-repair-2', level: 'support', kind: 'repair',
    left: side(10), right: side(6, '+', 3), slot: 'right.second',
    choices: [3, 4, 5], answer: 4,
  }),
  problem({
    id: 'core-judge-1', level: 'core', kind: 'judge',
    left: side(28, '+', 14), right: side(20, '+', 22), choices: [true, false], answer: true,
  }),
  problem({
    id: 'core-judge-2', level: 'core', kind: 'judge',
    left: side(35, '-', 16), right: side(10, '+', 10), choices: [true, false], answer: false,
  }),
  problem({
    id: 'core-fill-1', level: 'core', kind: 'fill',
    left: side(null, '+', 15), right: side(28, '+', 14), slot: 'left.first',
    choices: [26, 27, 28], answer: 27,
  }),
  problem({
    id: 'core-fill-2', level: 'core', kind: 'fill',
    left: side(46, '-', null), right: side(19, '+', 8), slot: 'left.second',
    choices: [18, 19, 20], answer: 19,
  }),
  problem({
    id: 'core-repair-1', level: 'core', kind: 'repair',
    left: side(39, '+', 14), right: side(30, '+', 22), slot: 'right.second',
    choices: [22, 23, 24], answer: 23,
  }),
  problem({
    id: 'core-repair-2', level: 'core', kind: 'repair',
    left: side(54, '-', 25), right: side(14, '+', 14), slot: 'right.second',
    choices: [14, 15, 16], answer: 15,
  }),
  problem({
    id: 'challenge-judge-1', level: 'challenge', kind: 'judge',
    left: side(68, '-', 27), right: side(20, '+', 21), choices: [true, false], answer: true,
  }),
  problem({
    id: 'challenge-judge-2', level: 'challenge', kind: 'judge',
    left: side(73, '-', 28), right: side(20, '+', 26), choices: [true, false], answer: false,
  }),
  problem({
    id: 'challenge-fill-1', level: 'challenge', kind: 'fill',
    left: side(null, '-', 24), right: side(18, '+', 17), slot: 'left.first',
    choices: [58, 59, 60], answer: 59,
  }),
  problem({
    id: 'challenge-fill-2', level: 'challenge', kind: 'fill',
    left: side(90, '-', null), right: side(32, '+', 21), slot: 'left.second',
    choices: [36, 37, 38], answer: 37,
  }),
  problem({
    id: 'challenge-repair-1', level: 'challenge', kind: 'repair',
    left: side(76, '-', 38), right: side(19, '+', 20), slot: 'right.second',
    choices: [18, 19, 20], answer: 19,
  }),
  problem({
    id: 'challenge-repair-2', level: 'challenge', kind: 'repair',
    left: side(47, '+', 28), right: side(90, '-', 14), slot: 'right.second',
    choices: [14, 15, 16], answer: 15,
  }),
]);

export function isAnswerCorrect(problemItem, answer) {
  return answer === problemItem.answer;
}

function valuesAreInRange(problemItem) {
  const numericChoices = problemItem.kind === 'judge' ? [] : problemItem.choices;
  const rawValues = [
    problemItem.left?.first,
    problemItem.left?.second,
    problemItem.right?.first,
    problemItem.right?.second,
    ...numericChoices,
  ].filter((value) => value !== null);

  if (!rawValues.every((value) => typeof value === 'number' && Number.isInteger(value)
    && value >= 0 && value <= 99)) {
    return false;
  }

  const equations = [problemItem];
  if (problemItem.kind !== 'judge' && EDITABLE_SLOTS.has(problemItem.slot)) {
    equations.push(replaceSlot(problemItem, problemItem.slot, problemItem.answer));
  }

  return equations.every((equation) => {
    const values = [valueOfSide(equation.left), valueOfSide(equation.right)]
      .filter((value) => value !== null);
    return values.every((value) => Number.isInteger(value) && value >= 0 && value <= 99);
  });
}

function valueAtSlot(problemItem) {
  if (!EDITABLE_SLOTS.has(problemItem.slot)) return undefined;
  const [sideName, fieldName] = problemItem.slot.split('.');
  return problemItem[sideName]?.[fieldName];
}

function choicesMatchKind(problemItem) {
  if (!Array.isArray(problemItem.choices)) return false;

  if (problemItem.kind === 'judge') {
    return problemItem.choices.length === 2
      && problemItem.choices.filter((choice) => choice === true).length === 1
      && problemItem.choices.filter((choice) => choice === false).length === 1;
  }

  return problemItem.choices.length === 3
    && new Set(problemItem.choices).size === 3
    && problemItem.choices.every((choice) => Number.isInteger(choice));
}

export function validateProblemBank(bank) {
  const errors = [];
  if (!Array.isArray(bank)) return ['문제 은행은 배열이어야 합니다.'];

  const ids = new Set();
  const counts = new Map();
  const judgesByLevel = new Map(LEVELS.map((level) => [level, []]));

  for (const problemItem of bank) {
    if (!problemItem || typeof problemItem !== 'object') {
      errors.push('모든 문제는 객체여야 합니다.');
      continue;
    }

    if (typeof problemItem.id !== 'string' || problemItem.id.trim() === '') {
      errors.push('문제 ID는 비어 있지 않은 문자열이어야 합니다.');
    } else {
      if (ids.has(problemItem.id)) errors.push(`중복 ID: ${problemItem.id}`);
      ids.add(problemItem.id);
    }

    if (typeof problemItem.prompt !== 'string' || problemItem.prompt.trim() === '') {
      errors.push(`문제 안내 문구 오류: ${problemItem.id}`);
    }

    if (!LEVELS.includes(problemItem.level)) errors.push(`허용되지 않은 단계: ${problemItem.id}`);
    if (!KINDS.includes(problemItem.kind)) errors.push(`허용되지 않은 유형: ${problemItem.id}`);

    const key = `${problemItem.level}:${problemItem.kind}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);

    if (!choicesMatchKind(problemItem)) errors.push(`선택지 형식 오류: ${problemItem.id}`);

    const answerCount = Array.isArray(problemItem.choices)
      ? problemItem.choices.filter((choice) => choice === problemItem.answer).length
      : 0;
    if (answerCount !== 1) errors.push(`정답 선택지 오류: ${problemItem.id}`);

    try {
      if (problemItem.kind === 'judge') {
        if (problemItem.slot !== null) errors.push(`판단 문제 자리 오류: ${problemItem.id}`);
        if (typeof problemItem.answer !== 'boolean') {
          errors.push(`판단 정답 형식 오류: ${problemItem.id}`);
        } else if (isBalanced(problemItem) !== problemItem.answer) {
          errors.push(`판단 정답 불일치: ${problemItem.id}`);
        }
        judgesByLevel.get(problemItem.level)?.push(problemItem.answer);
      } else if (problemItem.kind === 'fill' || problemItem.kind === 'repair') {
        if (!Number.isInteger(problemItem.answer) || !EDITABLE_SLOTS.has(problemItem.slot)) {
          errors.push(`선택형 문제 형식 오류: ${problemItem.id}`);
        } else {
          const currentValue = valueAtSlot(problemItem);
          if (problemItem.kind === 'fill' && currentValue !== null) {
            errors.push(`빈칸 문제 대상 자리 오류: ${problemItem.id}`);
          }
          if (problemItem.kind === 'repair'
            && (!Number.isInteger(currentValue) || currentValue === problemItem.answer)) {
            errors.push(`고치기 문제 대상 자리 오류: ${problemItem.id}`);
          }
          if (!isBalanced(replaceSlot(problemItem, problemItem.slot, problemItem.answer))) {
            errors.push(`완성해도 성립하지 않는 문제: ${problemItem.id}`);
          }
        }
      }

      if (!valuesAreInRange(problemItem)) errors.push(`0~99 범위 오류: ${problemItem.id}`);
    } catch (error) {
      errors.push(`계산할 수 없는 문제: ${problemItem.id} (${error.message})`);
    }
  }

  for (const level of LEVELS) {
    for (const kind of KINDS) {
      const key = `${level}:${kind}`;
      if (counts.get(key) !== 2) errors.push(`조합 문항 수 오류: ${key}`);
    }

    const judgeAnswers = judgesByLevel.get(level);
    if (judgeAnswers.length !== 2 || !judgeAnswers.includes(true) || !judgeAnswers.includes(false)) {
      errors.push(`판단 참·거짓 구성 오류: ${level}`);
    }
  }

  return errors;
}

function randomItem(items, random) {
  const index = Math.min(items.length - 1, Math.floor(random() * items.length));
  return items[Math.max(0, index)];
}

export function selectSessionProblems(bank, random = Math.random) {
  const errors = validateProblemBank(bank);
  if (errors.length > 0) throw new TypeError(errors.join('\n'));

  let expectedJudgeAnswer = random() < 0.5;
  const selected = [];

  for (const level of LEVELS) {
    for (const kind of KINDS) {
      const candidates = bank.filter((item) => item.level === level && item.kind === kind);
      if (kind === 'judge') {
        selected.push(candidates.find(({ answer }) => answer === expectedJudgeAnswer));
        expectedJudgeAnswer = !expectedJudgeAnswer;
      } else {
        selected.push(randomItem(candidates, random));
      }
    }
  }

  return selected;
}

const validationErrors = validateProblemBank(PROBLEM_BANK);
if (validationErrors.length > 0) {
  throw new TypeError(`문제 은행 검증 실패:\n${validationErrors.join('\n')}`);
}
