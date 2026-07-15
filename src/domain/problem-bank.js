import { isBalanced, replaceSlot, valueOfSide } from './equation.js';
import { KINDS, LEVELS } from './problem-schema.js';
import { CHALLENGE_PROBLEMS } from './problems/challenge.js';
import { CORE_PROBLEMS } from './problems/core.js';
import { SUPPORT_PROBLEMS } from './problems/support.js';

const EDITABLE_SLOTS = new Set([
  'left.first',
  'left.second',
  'right.first',
  'right.second',
]);

export const PROBLEM_BANK = Object.freeze([
  ...SUPPORT_PROBLEMS,
  ...CORE_PROBLEMS,
  ...CHALLENGE_PROBLEMS,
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
      if (counts.get(key) !== 4) errors.push(`조합 문항 수 오류: ${key}`);
    }

    const judgeAnswers = judgesByLevel.get(level);
    const trueCount = judgeAnswers.filter(Boolean).length;
    if (judgeAnswers.length !== 4 || trueCount !== 2) {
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
      const eligible = kind === 'judge'
        ? candidates.filter(({ answer }) => answer === expectedJudgeAnswer)
        : candidates;
      selected.push(randomItem(eligible, random));
      if (kind === 'judge') expectedJudgeAnswer = !expectedJudgeAnswer;
    }
  }

  return selected;
}

function shuffled(items, random) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.min(index, Math.floor(random() * (index + 1)));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

export function createSessionProblemSelector(bank, random = Math.random, initialState = null) {
  const errors = validateProblemBank(bank);
  if (errors.length > 0) throw new TypeError(errors.join('\n'));

  const queues = new Map();
  let sessionNumber = Number.isInteger(initialState?.sessionNumber)
    && initialState.sessionNumber >= 0
    ? initialState.sessionNumber
    : 0;

  function belongsToQueue(key, problemItem) {
    const [level, kind, answerKey] = key.split(':');
    if (problemItem?.level !== level || problemItem?.kind !== kind) return false;
    if (kind === 'judge') return String(problemItem.answer) === answerKey;
    return answerKey === 'all';
  }

  if (initialState?.queues && typeof initialState.queues === 'object') {
    for (const [key, ids] of Object.entries(initialState.queues)) {
      if (!Array.isArray(ids)) continue;
      const candidates = ids.map((id) => bank.find((problemItem) => problemItem.id === id));
      if (candidates.every((problemItem) => belongsToQueue(key, problemItem))
        && new Set(ids).size === ids.length) queues.set(key, candidates);
    }
  }

  function take(level, kind, expectedJudgeAnswer = null) {
    const key = `${level}:${kind}:${expectedJudgeAnswer ?? 'all'}`;
    if (!queues.get(key)?.length) {
      const candidates = bank.filter((item) => item.level === level
        && item.kind === kind
        && (kind !== 'judge' || item.answer === expectedJudgeAnswer));
      queues.set(key, shuffled(candidates, random));
    }
    return queues.get(key).pop();
  }

  function selectNextSession() {
    let expectedJudgeAnswer = sessionNumber % 2 === 0;
    const selected = [];

    for (const level of LEVELS) {
      for (const kind of KINDS) {
        selected.push(take(level, kind, kind === 'judge' ? expectedJudgeAnswer : null));
        if (kind === 'judge') expectedJudgeAnswer = !expectedJudgeAnswer;
      }
    }

    sessionNumber += 1;
    return selected;
  }

  selectNextSession.getState = () => ({
    sessionNumber,
    queues: Object.fromEntries([...queues].map(([key, items]) => (
      [key, items.map(({ id }) => id)]
    ))),
  });

  return selectNextSession;
}

const validationErrors = validateProblemBank(PROBLEM_BANK);
if (validationErrors.length > 0) {
  throw new TypeError(`문제 은행 검증 실패:\n${validationErrors.join('\n')}`);
}
