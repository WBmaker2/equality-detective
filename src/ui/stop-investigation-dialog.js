const registeredDialogs = new WeakSet();
const dialogStates = new WeakMap();

export function stopInvestigationDialogMarkup() {
  return `
    <dialog id="stop-investigation-dialog" aria-labelledby="stop-investigation-title">
      <div class="stop-dialog-panel">
        <p class="dialog-eyebrow">잠깐 확인해요</p>
        <h1 id="stop-investigation-title">수사를 중단할까요?</h1>
        <p>처음 화면으로 가면 지금까지 푼 기록을 지워요. 계속 풀면 이 탭에서 이어갈 수 있어요.</p>
        <div class="stop-dialog-actions">
          <button class="button button--primary" type="button" data-action="continue-investigation">
            계속 풀기
          </button>
          <button class="button button--secondary" type="button" data-action="confirm-stop">
            수사 중단하기
          </button>
        </div>
      </div>
    </dialog>
  `;
}

function restoreAfterClose(dialog) {
  const state = dialogStates.get(dialog);
  if (!state) return;
  if (!state.bodyAlreadyLocked) document.body.classList.remove('dialog-open');
  dialogStates.delete(dialog);

  queueMicrotask(() => {
    if (state.trigger?.isConnected) state.trigger.focus();
  });
}

function registerDialog(dialog) {
  if (registeredDialogs.has(dialog)) return;
  registeredDialogs.add(dialog);

  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeStopInvestigation(dialog);
  });
  dialog.addEventListener('close', () => restoreAfterClose(dialog));
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) closeStopInvestigation(dialog);
  });
}

export function openStopInvestigation(dialog, trigger) {
  if (!(dialog instanceof HTMLDialogElement) || dialog.open) return;

  registerDialog(dialog);
  dialogStates.set(dialog, {
    trigger,
    bodyAlreadyLocked: document.body.classList.contains('dialog-open'),
  });
  document.body.classList.add('dialog-open');
  dialog.showModal();
  queueMicrotask(() => dialog.querySelector('[data-action="continue-investigation"]')?.focus());
}

export function closeStopInvestigation(dialog) {
  if (dialog instanceof HTMLDialogElement && dialog.open) dialog.close();
}
