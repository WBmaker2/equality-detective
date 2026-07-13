import { expect, test } from '@playwright/test';

const APP_ORIGIN = 'http://127.0.0.1:4174';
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

let runtimeFailures = [];

function watchRuntimeFailures(page) {
  page.on('pageerror', (error) => runtimeFailures.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') runtimeFailures.push(`console: ${message.text()}`);
  });
  page.on('requestfailed', (request) => {
    runtimeFailures.push(`requestfailed: ${request.url()} ${request.failure()?.errorText ?? ''}`);
  });
  page.on('response', (response) => {
    if (response.status() >= 400) {
      runtimeFailures.push(`http ${response.status()}: ${response.url()}`);
    }
  });
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.protocol.startsWith('http') && url.origin !== APP_ORIGIN) {
      runtimeFailures.push(`external request: ${request.url()}`);
    }
  });
}

async function openApp(page) {
  await page.goto('/');
  await expect(page).toHaveTitle('등호 수사대');
  await expect(page.getByRole('heading', { name: '등호는 양쪽 값이 같다는 뜻!' })).toBeVisible();
}

async function startInvestigation(page) {
  await page.getByRole('button', { name: '수사 시작' }).click();
  await expect(page.locator('[data-problem-id]')).toBeVisible();
}

async function currentProblemId(page) {
  return page.locator('[data-problem-id]').getAttribute('data-problem-id');
}

async function answerCurrentProblem(page, { wrong = false } = {}) {
  const problemId = await currentProblemId(page);
  const correctIndex = CORRECT_CHOICE_INDEX[problemId];
  const choiceIndex = wrong ? (correctIndex === 0 ? 1 : 0) : correctIndex;

  expect(choiceIndex, `알 수 없는 문제 ID: ${problemId}`).not.toBeUndefined();
  await page.locator(`input[data-choice-index="${choiceIndex}"]`).check();
  await page.getByRole('button', { name: '답 확인' }).click();
  await expect(page.locator('#answer-feedback')).toBeFocused();
  return problemId;
}

async function completeCurrentSession(page, wrongProblemIds = new Set()) {
  const total = Number(await page.locator('progress').getAttribute('max'));
  for (let index = 0; index < total; index += 1) {
    const problemId = await currentProblemId(page);
    await answerCurrentProblem(page, { wrong: wrongProblemIds.has(problemId) });
    await page.getByRole('button', {
      name: index === total - 1 ? '결과 보기' : '다음 사건',
    }).click();
  }
  await expect(page.locator('#summary-title')).toBeFocused();
}

async function expectNoHorizontalOverflow(page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
}

test.beforeEach(async ({ page }) => {
  runtimeFailures = [];
  watchRuntimeFailures(page);
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
});

test.afterEach(async () => {
  expect(runtimeFailures).toEqual([]);
});

test('키보드만으로 시작하고 첫 답을 제출한 뒤 다음 문제로 이동한다', async ({ page }) => {
  await openApp(page);

  await page.keyboard.press('Tab');
  await expect(page.locator('.skip-link')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('.brand')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: '수사 시작' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#problem-title')).toBeFocused();

  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => document.activeElement?.getAttribute('name'))).toBe('answer');
  await page.keyboard.press('Space');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: '답 확인' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#answer-feedback')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: '다음 사건' })).toBeFocused();
  await page.keyboard.press('Enter');

  await expect(page.locator('[data-problem-id="support-fill-1"]')).toBeVisible();
  await expect(page.locator('#problem-title')).toBeFocused();
});

test('피드백 상태의 재제출은 시도를 중복 기록하지 않는다', async ({ page }) => {
  await openApp(page);
  await startInvestigation(page);
  await answerCurrentProblem(page);

  await page.locator('form[data-action="submit-answer"]').evaluate((form) => {
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });
  const state = await page.evaluate(async () => {
    const { getAppState } = await import('/src/main.js');
    const appState = getAppState();
    return {
      phase: appState.session.phase,
      attempts: appState.session.attempts.length,
    };
  });

  expect(state).toEqual({ phase: 'feedback', attempts: 1 });
});

test('9문항 결과를 보고 오답만 다시 풀어 해결한다', async ({ page }) => {
  await openApp(page);
  await startInvestigation(page);
  await completeCurrentSession(page, new Set(['support-judge-1']));

  await expect(page.locator('.total-result')).toContainText('8');
  await expect(page.locator('.total-result')).toContainText('/ 9');
  await expect(page.locator('.kind-results')).toContainText('2 / 3');
  await page.getByRole('button', { name: '틀린 문제 다시 풀기' }).click();
  await expect(page.locator('.progress-block__labels')).toContainText('다시 풀기 1 / 1');

  await completeCurrentSession(page);
  await expect(page.locator('.total-result')).toContainText('1 / 1');
  await expect(page.getByText('모두 해결했어요!', { exact: false })).toBeVisible();
  await expect(page.getByRole('button', { name: '틀린 문제 다시 풀기' })).toHaveCount(0);
});

test('거짓 판단 답을 불리언으로 제출해 정확히 채점한다', async ({ page }) => {
  await openApp(page);
  await startInvestigation(page);

  for (let index = 0; index < 3; index += 1) {
    await answerCurrentProblem(page);
    await page.getByRole('button', { name: '다음 사건' }).click();
  }
  await expect(page.locator('[data-problem-id="core-judge-2"]')).toBeVisible();
  await page.locator('input[data-choice-index="1"]').check();
  await page.getByRole('button', { name: '답 확인' }).click();

  await expect(page.locator('.feedback--correct')).toContainText('맞았어요!');
  const selectedAnswer = await page.evaluate(async () => {
    const { getAppState } = await import('/src/main.js');
    return getAppState().session.attempts.at(-1).answer;
  });
  expect(selectedAnswer).toBe(false);
});

test('업데이트 내역을 Escape로 닫으면 트리거로 포커스가 돌아간다', async ({ page }) => {
  await openApp(page);
  const trigger = page.getByRole('button', { name: '업데이트 내역' });
  await trigger.click();

  await expect(page.locator('#update-history-dialog')).toBeVisible();
  await expect(page.getByRole('button', { name: '닫기' })).toBeFocused();
  await expect(page.locator('body')).toHaveClass(/dialog-open/);
  await page.keyboard.press('Escape');

  await expect(page.locator('#update-history-dialog')).not.toBeVisible();
  await expect(trigger).toBeFocused();
  await expect(page.locator('body')).not.toHaveClass(/dialog-open/);
});

test('320px와 375px의 모든 주요 상태에서 가로 넘침이 없다', async ({ page }) => {
  for (const width of [320, 375]) {
    await page.setViewportSize({ width, height: 812 });
    await openApp(page);
    await expectNoHorizontalOverflow(page);

    await page.getByRole('button', { name: '업데이트 내역' }).click();
    await expectNoHorizontalOverflow(page);
    await page.keyboard.press('Escape');
    await startInvestigation(page);
    await expect(page.locator('#calculation-hint')).toBeVisible();
    await expectNoHorizontalOverflow(page);

    await answerCurrentProblem(page);
    await expectNoHorizontalOverflow(page);
    await page.getByRole('button', { name: '다음 사건' }).click();

    for (let index = 1; index < 9; index += 1) {
      const problemId = await currentProblemId(page);
      if (problemId === 'core-judge-2') {
        await page.getByRole('button', { name: '계산 힌트 보기' }).click();
        await expectNoHorizontalOverflow(page);
      }
      await answerCurrentProblem(page);
      await page.getByRole('button', { name: index === 8 ? '결과 보기' : '다음 사건' }).click();
    }
    await expectNoHorizontalOverflow(page);
  }
});

test('모션 감소 환경에서도 9문항과 대화상자가 동작한다', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
  expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);

  await startInvestigation(page);
  await completeCurrentSession(page);
  await expect(page.locator('.total-result')).toContainText('9 / 9');
  await page.getByRole('button', { name: '업데이트 내역' }).click();
  await expect(page.locator('#update-history-dialog')).toBeVisible();
  await page.getByRole('button', { name: '닫기' }).click();
  await expect(page.getByRole('button', { name: '업데이트 내역' })).toBeFocused();
});

test('새로고침하면 초기 화면이며 브라우저 저장소를 사용하지 않는다', async ({ page, context }) => {
  await openApp(page);
  await startInvestigation(page);
  await answerCurrentProblem(page);
  await page.reload();

  await expect(page.getByRole('heading', { name: '등호는 양쪽 값이 같다는 뜻!' })).toBeVisible();
  const storage = await page.evaluate(async () => ({
    local: localStorage.length,
    session: sessionStorage.length,
    databases: (await indexedDB.databases()).length,
  }));
  expect(storage).toEqual({ local: 0, session: 0, databases: 0 });
  expect(await context.cookies()).toEqual([]);
});
