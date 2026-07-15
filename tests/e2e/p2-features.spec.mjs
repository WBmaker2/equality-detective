import { expect, test } from '@playwright/test';

test('선택과 힌트 상태를 새로고침 뒤 같은 탭에서 복원한다', async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.goto('/');
  await page.getByRole('button', { name: '수사 시작' }).click();
  await page.locator('input[data-choice-index="0"]').check();
  await page.reload();

  await expect(page.locator('[data-problem-id="support-judge-1"]')).toBeVisible();
  await expect(page.locator('input[data-choice-index="0"]')).toBeChecked();
  await expect(page.locator('#problem-title')).toBeFocused();
  expect(await page.evaluate(() => sessionStorage.length)).toBe(1);
});

test('수업 모드는 화면을 확대하고 새 세션의 문제 순서를 고정한다', async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = () => 0.999999;
  });
  await page.goto('/');
  const toggle = page.getByRole('button', { name: '수업 모드' });
  await toggle.click();

  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('body')).toHaveClass(/classroom-mode/);
  const fontSize = await page.locator('body').evaluate((element) => (
    Number.parseFloat(getComputedStyle(element).fontSize)
  ));
  expect(fontSize).toBe(22);

  await page.getByRole('button', { name: '수사 시작' }).click();
  await expect(page.locator('[data-problem-id="support-judge-1"]')).toBeVisible();
  await expect(page.locator('.progress-block__labels')).toContainText('고정 순서');
});

test('문제와 피드백은 버튼을 눌렀을 때만 한국어로 읽는다', async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = () => 0;
    window.__spokenTexts = [];
    class FakeUtterance {
      constructor(text) {
        this.text = text;
        this.listeners = {};
      }

      addEventListener(name, listener) {
        this.listeners[name] = listener;
      }
    }
    Object.defineProperty(window, 'SpeechSynthesisUtterance', {
      configurable: true,
      value: FakeUtterance,
    });
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: {
        cancel() {},
        speak(utterance) {
          window.__spokenTexts.push(utterance.text);
          utterance.listeners.start?.();
          utterance.listeners.end?.();
        },
      },
    });
  });
  await page.goto('/');
  await page.getByRole('button', { name: '수사 시작' }).click();
  expect(await page.evaluate(() => window.__spokenTexts)).toEqual([]);

  await page.getByRole('button', { name: '문제 읽어 주기' }).click();
  await expect.poll(() => page.evaluate(() => window.__spokenTexts.length)).toBe(1);
  expect((await page.evaluate(() => window.__spokenTexts[0]))).toContain('왼쪽은 5 더하기 3');

  await page.locator('input[data-choice-index="1"]').check();
  await page.getByRole('button', { name: '답 확인' }).click();
  await page.getByRole('button', { name: '해설 읽어 주기' }).click();
  await expect.poll(() => page.evaluate(() => window.__spokenTexts.length)).toBe(2);
  expect((await page.evaluate(() => window.__spokenTexts[1]))).toContain('정답은 같아요');
});

test('375px 수업 모드에서도 가로 스크롤이 생기지 않는다', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await page.getByRole('button', { name: '수업 모드' }).click();
  await page.getByRole('button', { name: '수사 시작' }).click();

  const widths = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
  }));
  expect(widths.document).toBeLessThanOrEqual(widths.viewport + 1);
});
