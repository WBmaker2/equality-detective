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

let runtimeFailures = [];

function watchRuntimeFailures(page, appOrigin) {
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
    if (url.protocol.startsWith('http') && url.origin !== appOrigin) {
      runtimeFailures.push(`external request: ${request.url()}`);
    }
  });
}

async function openApp(page, { resetTab = false } = {}) {
  await page.goto('/');
  if (resetTab) {
    await page.evaluate(() => sessionStorage.clear());
    await page.reload();
  }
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

async function expectNoClippedContent(page) {
  const result = await page.evaluate(() => {
    const viewportWidth = document.documentElement.clientWidth;
    const documentWidth = Math.max(
      document.documentElement.scrollWidth,
      document.body.scrollWidth,
    );
    const selectors = [
      '.site-header',
      '.main-content',
      '.site-footer',
      '.screen',
      '.equation-board',
      '.choice-grid',
      '.feedback',
      '.update-trigger',
      '#update-history-dialog[open]',
    ];
    const violations = [];

    for (const selector of selectors) {
      for (const element of document.querySelectorAll(selector)) {
        const style = getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        if (style.display === 'none' || style.visibility === 'hidden' || rect.width === 0) continue;
        if (rect.left < -1 || rect.right > viewportWidth + 1) {
          violations.push({ selector, left: rect.left, right: rect.right, viewportWidth });
        }
      }
    }

    return { documentWidth, viewportWidth, violations };
  });

  expect(result.documentWidth, JSON.stringify(result)).toBeLessThanOrEqual(result.viewportWidth + 1);
  expect(result.violations).toEqual([]);
}

async function expectReadableHelperText(page) {
  const tooSmall = await page.evaluate(() => {
    const selectors = [
      '.case-label',
      '.level-label',
      '.tutorial-example__number',
      '.evidence-card__label',
      '.evidence-card__value',
      '.activity-preview li span',
      '.progress-block__labels',
      '.hint-label',
      '.hint-reminder',
      '.quantity-side > strong',
      '.quantity-number',
      '.dialog-eyebrow',
      '.dialog-close',
      '.update-entry time',
      '.update-trigger',
      '.site-footer',
    ];

    return selectors.flatMap((selector) => [...document.querySelectorAll(selector)]
      .filter((element) => {
        const rect = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0;
      })
      .map((element) => ({
        selector,
        text: element.textContent.trim(),
        size: Number.parseFloat(getComputedStyle(element).fontSize),
      })))
      .filter(({ size }) => size < 15);
  });

  expect(tooSmall).toEqual([]);
}

async function expectUpdateTriggerNotToOverlapFocus(page) {
  const geometry = await page.evaluate(() => {
    const focused = document.activeElement?.getBoundingClientRect();
    const trigger = document.querySelector('.update-trigger')?.getBoundingClientRect();
    if (!focused || !trigger) return null;

    const horizontallyAligned = focused.left < trigger.right && focused.right > trigger.left;
    const overlap = horizontallyAligned
      && focused.top < trigger.bottom
      && focused.bottom > trigger.top;

    return {
      overlap,
      clearance: horizontallyAligned ? trigger.top - focused.bottom : null,
    };
  });

  expect(geometry?.overlap).toBe(false);
  if (geometry?.clearance !== null) expect(geometry.clearance).toBeGreaterThanOrEqual(8);
}

async function expectUpdateTriggerNotToOverlap(page, selectors) {
  const overlaps = await page.evaluate((targetSelectors) => {
    const trigger = document.querySelector('.update-trigger');
    if (!trigger) return [{ selector: '.update-trigger', reason: 'missing' }];

    const triggerRect = trigger.getBoundingClientRect();
    return targetSelectors.flatMap((selector) => [...document.querySelectorAll(selector)]
      .filter((element) => {
        const rect = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0;
      })
      .map((element) => {
        const rect = element.getBoundingClientRect();
        const width = Math.max(0, Math.min(triggerRect.right, rect.right)
          - Math.max(triggerRect.left, rect.left));
        const height = Math.max(0, Math.min(triggerRect.bottom, rect.bottom)
          - Math.max(triggerRect.top, rect.top));
        return { selector, intersection: Math.round(width * height) };
      })
      .filter(({ intersection }) => intersection > 0));
  }, selectors);

  expect(overlaps).toEqual([]);
}

test.beforeEach(async ({ page, baseURL }) => {
  runtimeFailures = [];
  watchRuntimeFailures(page, new URL(baseURL).origin);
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
  await expect(page.getByRole('button', { name: '수업 모드' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: '수사 시작' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#problem-title')).toBeFocused();

  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: '문제 읽어 주기' })).toBeFocused();
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => document.activeElement?.getAttribute('name'))).toBe('answer');
  await page.keyboard.press('Space');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: '답 확인' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#answer-feedback')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: '해설 읽어 주기' })).toBeFocused();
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
  await expect(page.locator('.kind-results li').filter({ hasText: '같을까요?' })).toContainText('2 / 3');
  await expect(page.locator('.kind-results li').filter({ hasText: '빈칸을 채워요' })).toContainText('3 / 3');
  await expect(page.locator('.kind-results li').filter({ hasText: '틀린 식을 고쳐요' })).toContainText('3 / 3');
  await page.getByRole('button', { name: '틀린 문제 1개 다시 풀기' }).click();
  await expect(page.locator('.progress-block__labels')).toContainText('다시 풀기 1 / 1');

  await completeCurrentSession(page, new Set(['support-judge-1']));
  await expect(page.locator('.total-result')).toContainText('0 / 1');
  await expect(page.getByRole('button', { name: '틀린 문제 1개 다시 풀기' })).toBeVisible();

  await page.getByRole('button', { name: '틀린 문제 1개 다시 풀기' }).click();
  await expect(page.locator('.progress-block__labels')).toContainText('다시 풀기 1 / 1');
  await completeCurrentSession(page);
  await expect(page.locator('.total-result')).toContainText('1 / 1');
  await expect(page.getByText('모두 해결했어요!', { exact: false })).toBeVisible();
  await expect(page.getByRole('button', { name: /틀린 문제 .* 다시 풀기/ })).toHaveCount(0);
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
  await page.setViewportSize({ width: 320, height: 480 });
  await openApp(page);
  const trigger = page.getByRole('button', { name: '업데이트 내역' });
  await trigger.click();

  await expect(page.locator('#update-history-dialog')).toBeVisible();
  await expect(page.getByRole('button', { name: '닫기' })).toBeFocused();
  await expect(page.locator('body')).toHaveClass(/dialog-open/);
  const listMetrics = await page.locator('.update-list').evaluate((element) => ({
    clientHeight: element.clientHeight,
    scrollHeight: element.scrollHeight,
    overflowY: getComputedStyle(element).overflowY,
  }));
  expect(listMetrics.scrollHeight).toBeGreaterThan(listMetrics.clientHeight);
  expect(listMetrics.overflowY).toBe('auto');
  await page.keyboard.press('Escape');

  await expect(page.locator('#update-history-dialog')).not.toBeVisible();
  await expect(trigger).toBeFocused();
  await expect(page.locator('body')).not.toHaveClass(/dialog-open/);
});

test('320px와 375px의 모든 주요 상태에서 잘림이 없고 보조 글자가 15px 이상이다', async ({ page }) => {
  for (const width of [320, 375]) {
    await page.setViewportSize({ width, height: 812 });
    await openApp(page, { resetTab: true });
    await expectNoClippedContent(page);
    await expectReadableHelperText(page);

    await page.getByRole('button', { name: '업데이트 내역' }).click();
    await expectNoClippedContent(page);
    await expectReadableHelperText(page);
    await page.keyboard.press('Escape');
    await startInvestigation(page);
    await expect(page.locator('#calculation-hint')).toBeVisible();
    await expectNoClippedContent(page);
    await expectReadableHelperText(page);

    await answerCurrentProblem(page);
    await expectNoClippedContent(page);
    await expectReadableHelperText(page);
    await page.getByRole('button', { name: '다음 사건' }).click();

    for (let index = 1; index < 9; index += 1) {
      const problemId = await currentProblemId(page);
      if (problemId === 'core-judge-2') {
        await page.getByRole('button', { name: '계산 힌트 보기' }).click();
        await expectNoClippedContent(page);
        await expectReadableHelperText(page);
      }
      await answerCurrentProblem(page);
      await page.getByRole('button', { name: index === 8 ? '결과 보기' : '다음 사건' }).click();
    }
    await expectNoClippedContent(page);
    await expectReadableHelperText(page);
  }
});

test('1280px 화면의 200% 확대에 해당하는 640px CSS 뷰포트에서도 다시 흐른다', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 720 });
  await openApp(page);
  await expectNoClippedContent(page);
  await expectReadableHelperText(page);

  await startInvestigation(page);
  await expectNoClippedContent(page);
  await answerCurrentProblem(page);
  await expectNoClippedContent(page);
});

test('작은 화면에서 키보드 포커스를 고정 업데이트 버튼이 가리지 않는다', async ({ page }) => {
  for (const width of [320, 375]) {
    await page.setViewportSize({ width, height: 480 });
    await openApp(page, { resetTab: true });
    await startInvestigation(page);

    await page.locator('input[data-choice-index="0"]').focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: '답 확인' })).toBeFocused();
    await expectUpdateTriggerNotToOverlapFocus(page);
  }
});

test('모바일의 업데이트 버튼이 시작·힌트·피드백·결과 콘텐츠를 가리지 않는다', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await openApp(page);
  await expectUpdateTriggerNotToOverlap(page, ['.tutorial-example', '.start-button']);

  await startInvestigation(page);
  await expectUpdateTriggerNotToOverlap(page, ['.calculation-hint', '.choice', '.button--primary']);
  await answerCurrentProblem(page, { wrong: true });
  await expectUpdateTriggerNotToOverlap(page, ['.feedback', '[data-action="next"]']);

  await page.getByRole('button', { name: '다음 사건' }).click();
  for (let index = 1; index < 9; index += 1) {
    await answerCurrentProblem(page);
    await page.getByRole('button', { name: index === 8 ? '결과 보기' : '다음 사건' }).click();
  }
  await expectUpdateTriggerNotToOverlap(page, ['.summary-message', '.summary-actions .button']);
});

test('375px 시작 화면에서 예시와 수사 시작을 첫 화면에 함께 보여 준다', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await openApp(page);

  const layout = await page.evaluate(() => {
    const example = document.querySelector('.tutorial-example');
    const startButton = document.querySelector('.start-button');
    return {
      exampleTop: example.getBoundingClientRect().top,
      buttonBottom: startButton.getBoundingClientRect().bottom,
      viewportHeight: innerHeight,
    };
  });

  expect(layout.exampleTop).toBeLessThan(layout.viewportHeight);
  expect(layout.buttonBottom).toBeLessThanOrEqual(layout.viewportHeight);
});

test('도움 단계 첫 화면에서 답 선택 위치를 안내한다', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await openApp(page);
  await startInvestigation(page);

  await expect(page.getByText('아래에서 답을 골라 보세요')).toBeVisible();
  const choiceTop = await page.locator('.choice-grid').evaluate((element) => (
    element.getBoundingClientRect().top
  ));
  expect(choiceTop).toBeLessThan(812);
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

test('새로고침하면 같은 피드백 화면을 복원하고 장기 저장소는 사용하지 않는다', async ({ page, context }) => {
  await openApp(page);
  await startInvestigation(page);
  await answerCurrentProblem(page);
  await page.reload();

  await expect(page.locator('#answer-feedback')).toBeFocused();
  await expect(page.locator('[data-problem-id="support-judge-1"]')).toBeVisible();
  const storage = await page.evaluate(async () => ({
    local: localStorage.length,
    session: sessionStorage.length,
    databases: (await indexedDB.databases()).length,
  }));
  expect(storage).toEqual({ local: 0, session: 1, databases: 0 });
  expect(await context.cookies()).toEqual([]);
});
