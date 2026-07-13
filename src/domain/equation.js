const EDITABLE_SLOTS = new Set([
  'left.first',
  'left.second',
  'right.first',
  'right.second',
]);

function assertSide(side) {
  if (!side || typeof side !== 'object') {
    throw new TypeError('식의 한쪽은 객체여야 합니다.');
  }
}

function displayValue(value) {
  return value === null ? '?' : String(value);
}

export function valueOfSide(side) {
  assertSide(side);

  if (side.first === null) return null;
  if (side.operator === null || side.operator === undefined) return side.first;
  if (side.second === null) return null;

  if (side.operator === '+') return side.first + side.second;
  if (side.operator === '-') return side.first - side.second;

  throw new TypeError(`지원하지 않는 연산자입니다: ${side.operator}`);
}

export function isBalanced(equation) {
  const leftValue = valueOfSide(equation.left);
  const rightValue = valueOfSide(equation.right);

  return leftValue !== null && rightValue !== null && leftValue === rightValue;
}

export function replaceSlot(equation, slot, value) {
  if (!EDITABLE_SLOTS.has(slot)) {
    throw new TypeError(`바꿀 수 없는 자리입니다: ${slot}`);
  }

  const [sideName, fieldName] = slot.split('.');

  return {
    ...equation,
    left: { ...equation.left },
    right: { ...equation.right },
    [sideName]: {
      ...equation[sideName],
      [fieldName]: value,
    },
  };
}

export function formatSide(side) {
  assertSide(side);

  if (side.operator === null || side.operator === undefined) {
    return displayValue(side.first);
  }

  if (side.operator !== '+' && side.operator !== '-') {
    throw new TypeError(`지원하지 않는 연산자입니다: ${side.operator}`);
  }

  return `${displayValue(side.first)} ${side.operator} ${displayValue(side.second)}`;
}

export function formatEquation(equation) {
  return `${formatSide(equation.left)} = ${formatSide(equation.right)}`;
}
