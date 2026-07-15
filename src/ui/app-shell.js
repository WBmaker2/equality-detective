export function appShellMarkup(screenMarkup, dialogMarkup = '', { classroomMode = false } = {}) {
  return `
    <div class="app-shell">
      <header class="site-header">
        <a class="brand" href="#app-main" aria-label="등호 수사대 학습 화면">
          <span class="brand__mark" aria-hidden="true">=</span>
          <span>등호 수사대</span>
        </a>
        <button
          id="classroom-mode-toggle"
          class="classroom-mode-toggle"
          type="button"
          data-action="toggle-classroom-mode"
          aria-pressed="${classroomMode}"
        >
          <span aria-hidden="true">${classroomMode ? '−' : '+'}</span>
          수업 모드
        </button>
      </header>
      <main id="app-main" class="main-content" tabindex="-1">
        ${screenMarkup}
      </main>
      <footer class="site-footer">
        <p>진행 위치·수업 설정만 이 탭에 임시 저장합니다.</p>
        <button
          class="update-trigger"
          type="button"
          data-action="open-updates"
          aria-label="업데이트 내역"
        >
          <span class="update-trigger__full">업데이트 내역</span>
          <span class="update-trigger__short" aria-hidden="true">업데이트</span>
        </button>
      </footer>
      <div id="dialog-root">${dialogMarkup}</div>
    </div>
  `;
}
