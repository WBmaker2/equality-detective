export function appShellMarkup(screenMarkup, dialogMarkup = '') {
  return `
    <div class="app-shell">
      <header class="site-header">
        <a class="brand" href="#app-main" aria-label="등호 수사대 학습 화면">
          <span class="brand__mark" aria-hidden="true">=</span>
          <span>등호 수사대</span>
        </a>
      </header>
      <main id="app-main" class="main-content" tabindex="-1">
        ${screenMarkup}
      </main>
      <footer class="site-footer">
        <p>기록을 저장하지 않는 학습 도구입니다.</p>
      </footer>
      <button
        class="update-trigger"
        type="button"
        data-action="open-updates"
        aria-label="업데이트 내역"
      >
        <span class="update-trigger__full">업데이트 내역</span>
        <span class="update-trigger__short" aria-hidden="true">업데이트</span>
      </button>
      <div id="dialog-root">${dialogMarkup}</div>
    </div>
  `;
}
