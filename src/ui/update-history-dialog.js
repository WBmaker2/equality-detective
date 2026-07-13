const registeredDialogs = new WeakSet();
const dialogStates = new WeakMap();

function entriesMarkup(entries) {
  return entries.map((entry) => `
    <article class="update-entry">
      <time datetime="${entry.date}">${entry.date.replaceAll('-', '. ')}</time>
      <h2>${entry.title}</h2>
      <ul>
        ${entry.items.map((item) => `<li>${item}</li>`).join('')}
      </ul>
    </article>
  `).join('');
}

export function updateHistoryDialogMarkup(entries) {
  return `
    <dialog id="update-history-dialog" aria-labelledby="update-history-title">
      <div class="dialog-panel">
        <header class="dialog-header">
          <div>
            <p class="dialog-eyebrow">등호 수사대 기록</p>
            <h1 id="update-history-title">업데이트 내역</h1>
          </div>
          <button class="dialog-close" type="button" data-action="close-updates">닫기</button>
        </header>
        <div class="update-list">${entriesMarkup(entries)}</div>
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
    closeUpdateHistory(dialog);
  });
  dialog.addEventListener('close', () => restoreAfterClose(dialog));
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) closeUpdateHistory(dialog);
  });
}

export function openUpdateHistory(dialog, trigger) {
  if (!(dialog instanceof HTMLDialogElement) || dialog.open) return;

  registerDialog(dialog);
  dialogStates.set(dialog, {
    trigger,
    bodyAlreadyLocked: document.body.classList.contains('dialog-open'),
  });
  document.body.classList.add('dialog-open');
  dialog.showModal();

  queueMicrotask(() => dialog.querySelector('[data-action="close-updates"]')?.focus());
}

export function closeUpdateHistory(dialog) {
  if (dialog instanceof HTMLDialogElement && dialog.open) dialog.close();
}
