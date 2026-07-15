export const LEVELS = Object.freeze(['support', 'core', 'challenge']);
export const KINDS = Object.freeze(['judge', 'fill', 'repair']);

const PROMPTS = Object.freeze({
  judge: '양쪽을 각각 계산해 같은 식인지 판단하세요.',
  fill: '양쪽 값이 같도록 빈칸에 들어갈 수를 고르세요.',
  repair: '양쪽 값이 같도록 강조된 수를 고쳐 보세요.',
});

export function side(first, operator = null, second = null) {
  return Object.freeze({ first, operator, second });
}

export function problem({ id, level, kind, left, right, slot = null, choices, answer }) {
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
