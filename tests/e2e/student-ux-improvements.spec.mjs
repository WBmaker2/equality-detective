import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
});

test('읽어 주기는 읽는 중 상태를 보이고 같은 버튼으로 멈춘다', async ({ page }) => {
  await page.addInitScript(() => {
    window.__speechEvents = [];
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
        cancel() {
          window.__speechEvents.push('cancel');
        },
        speak(utterance) {
          window.__speechEvents.push(utterance.text);
          utterance.listeners.start?.();
        },
      },
    });
  });

  await page.goto('/');
  await page.getByRole('button', { name: '수사 시작' }).click();
  const idleButton = page.getByRole('button', { name: '문제 읽어 주기' });
  await idleButton.click();

  const stopButton = page.getByRole('button', { name: '읽는 중 · 멈추기' });
  await expect(stopButton).toBeVisible();
  await expect(stopButton).toHaveAttribute('aria-pressed', 'true');
  await stopButton.click();

  await expect(page.getByRole('button', { name: '문제 읽어 주기' })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  await expect.poll(() => page.evaluate(() => (
    window.__speechEvents.filter((event) => event === 'cancel').length
  ))).toBeGreaterThan(1);
});

test('작은 화면에서 답 고르기로 이동하면 첫 선택지에 초점이 간다', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await page.getByRole('button', { name: '수사 시작' }).click();

  const jumpButton = page.getByRole('button', { name: '답 고르기로 이동' });
  await expect(jumpButton).toBeVisible();
  await jumpButton.click();

  await expect(page.locator('input[data-choice-index="0"]')).toBeFocused();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
});

test('4번째와 7번째 문제에서 새 단계 안내를 보여 준다', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '수사 시작' }).click();

  for (let index = 0; index < 3; index += 1) {
    await page.locator('input[data-choice-index="0"]').check();
    await page.getByRole('button', { name: '답 확인' }).click();
    await page.getByRole('button', { name: '다음 사건' }).click();
  }
  await expect(page.locator('.stage-transition-note')).toContainText('기본 단계 시작!');

  for (let index = 0; index < 3; index += 1) {
    await page.locator('input[data-choice-index="0"]').check();
    await page.getByRole('button', { name: '답 확인' }).click();
    await page.getByRole('button', { name: '다음 사건' }).click();
  }
  await expect(page.locator('.stage-transition-note')).toContainText('도전 단계 시작!');
});
