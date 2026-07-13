import assert from 'node:assert/strict';
import test from 'node:test';

import {
  formatEquation,
  formatSide,
  isBalanced,
  replaceSlot,
  valueOfSide,
} from '../src/domain/equation.js';

test('덧셈이 있는 식의 한쪽 값을 계산한다', () => {
  assert.equal(valueOfSide({ first: 8, operator: '+', second: 4 }), 12);
});

test('뺄셈이 있는 식의 한쪽 값을 계산한다', () => {
  assert.equal(valueOfSide({ first: 35, operator: '-', second: 16 }), 19);
});

test('연산자가 없으면 첫 번째 수를 값으로 사용한다', () => {
  assert.equal(valueOfSide({ first: 7, operator: null, second: null }), 7);
});

test('빈칸이 남아 있으면 계산하지 않는다', () => {
  assert.equal(valueOfSide({ first: 3, operator: '+', second: null }), null);
  assert.equal(formatSide({ first: 3, operator: '+', second: null }), '3 + ?');
});

test('수식 피연산자는 정수 또는 빈칸만 허용한다', () => {
  assert.throws(
    () => valueOfSide({ operator: null, second: null }),
    /첫 번째 수는 정수 또는 빈칸/,
  );
  assert.throws(
    () => valueOfSide({ first: '8', operator: '+', second: 4 }),
    /첫 번째 수는 정수 또는 빈칸/,
  );
  assert.throws(
    () => valueOfSide({ first: 8, operator: '+', second: 1.5 }),
    /두 번째 수는 정수 또는 빈칸/,
  );
  assert.throws(
    () => valueOfSide({ first: 8, operator: null }),
    /두 번째 수는 정수 또는 빈칸/,
  );
  assert.throws(
    () => valueOfSide({ first: 8, operator: '*', second: 4 }),
    /지원하지 않는 연산자/,
  );
});

test('지정한 자리만 바꾼 새 등식의 균형을 확인한다', () => {
  const original = {
    left: { first: 3, operator: '+', second: null },
    right: { first: 7, operator: null, second: null },
  };
  const completed = replaceSlot(original, 'left.second', 4);

  assert.notEqual(completed, original);
  assert.deepEqual(original.left, { first: 3, operator: '+', second: null });
  assert.deepEqual(completed.left, { first: 3, operator: '+', second: 4 });
  assert.equal(isBalanced(completed), true);
  assert.equal(formatEquation(completed), '3 + 4 = 7');
});
