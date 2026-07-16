import { expect, test } from '@playwright/test';

const CORRECT_CHOICE_INDEX = Object.freeze({
  'support-judge-1': 0,
  'support-fill-1': 1,
  'support-repair-1': 0,
  'core-judge-2': 1,
  'core-fill-1': 1,
  'core-repair-1': 1,
  'challenge-judge-1': 0,
  'challenge-fill-1': 1,
  'challenge-repair-1': 1,
});

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.goto('/');
  await page.getByRole('button', { name: '수사 시작' }).click();
});

async function problemId(page) {
  return page.locator('[data-problem-id]').getAttribute('data-problem-id');
}

async function answer(page, { wrong = false } = {}) {
  const id = await problemId(page);
  const correct = CORRECT_CHOICE_INDEX[id];
  expect(correct, `알 수 없는 문제 ID: ${id}`).not.toBeUndefined();
  const choice = wrong ? (correct === 0 ? 1 : 0) : correct;
  await page.locator(`input[data-choice-index="${choice}"]`).check();
  await page.getByRole('button', { name: '답 확인' }).click();
}

async function next(page, isLast = false) {
  await page.getByRole('button', { name: isLast ? '결과 보기' : '다음 사건' }).click();
}

test('결과에서 오답의 선택과 계산 관계를 복기한다', async ({ page }) => {
  for (let index = 0; index < 9; index += 1) {
    await answer(page, { wrong: index === 0 });
    await next(page, index === 8);
  }

  const review = page.locator('.missed-cases');
  await expect(review.getByRole('heading', { name: '다시 볼 사건 1개' })).toBeVisible();
  await expect(review).toContainText('5 + 3 = 8');
  await expect(review).toContainText('내가 고른 답같지 않아요');
  await expect(review).toContainText('왼쪽 8 · 오른쪽 8');
  await expect(review).toContainText('실제로는 같아요');
  await expect(page.getByRole('button', { name: '틀린 문제 1개 바로 다시 풀기' })).toBeVisible();
  await expect(page.getByRole('button', { name: '틀린 문제 1개 다시 풀기' })).toBeVisible();
});

test('기본 단계에서 계산과 값 비교 힌트를 차례로 열고 닫는다', async ({ page }) => {
  for (let index = 0; index < 3; index += 1) {
    await answer(page);
    await next(page);
  }

  await expect(page.locator('[data-problem-id="core-judge-2"]')).toBeVisible();
  await page.getByRole('button', { name: '계산 힌트 보기' }).click();
  await expect(page.locator('#calculation-hint')).toBeFocused();
  await expect(page.locator('#comparison-hint')).toHaveCount(0);

  await page.getByRole('button', { name: '값 비교 힌트 보기' }).click();
  await expect(page.locator('#comparison-hint')).toBeFocused();
  await expect(page.locator('#comparison-hint')).toContainText('왼쪽 계산값19');
  await expect(page.locator('#comparison-hint')).toContainText('오른쪽 계산값20');
  await expect(page.locator('#comparison-hint')).not.toContainText('같지 않아요');

  await page.getByRole('button', { name: '값 비교 힌트 닫기' }).click();
  await expect(page.getByRole('button', { name: '값 비교 힌트 보기' })).toBeFocused();
  await page.getByRole('button', { name: '계산 힌트 닫기' }).click();
  await expect(page.getByRole('button', { name: '계산 힌트 보기' })).toBeFocused();
});

test('첫 선택 전에는 바로 나가고 선택 뒤에는 중단 여부를 확인한다', async ({ page }) => {
  await page.getByRole('button', { name: '수사 중단' }).click();
  await expect(page.getByRole('heading', { name: '등호는 양쪽 값이 같다는 뜻!' })).toBeVisible();

  await page.getByRole('button', { name: '수사 시작' }).click();
  await page.locator('input[data-choice-index="0"]').check();
  const stopButton = page.getByRole('button', { name: '수사 중단' });
  await stopButton.click();
  await expect(page.locator('#stop-investigation-dialog')).toBeVisible();
  await expect(page.locator('#stop-investigation-dialog')).toContainText(
    '처음 화면으로 가면 지금까지 푼 기록을 지워요',
  );
  await expect(page.getByRole('button', { name: '계속 풀기' })).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(page.locator('#stop-investigation-dialog')).not.toBeVisible();
  await expect(stopButton).toBeFocused();

  await stopButton.click();
  await page.getByRole('button', { name: '수사 중단하기' }).click();
  await expect(page.getByRole('heading', { name: '등호는 양쪽 값이 같다는 뜻!' })).toBeFocused();
});
