const dialogs = document.querySelectorAll('dialog');
const appleSMS = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

for (const link of document.querySelectorAll('a[data-subject]')) {
  const text = 'Алена, добрый день! Хочу обсудить ' + link.dataset.subject + '.';
  link.href += (appleSMS ? '&' : '?') + 'body=' + encodeURIComponent(text);
}

for (const button of document.querySelectorAll('button[aria-controls]')) {
  const dialog = document.getElementById(button.getAttribute('aria-controls'));
  button.addEventListener('click', () => {
    dialog.showModal();
    dialog.scrollTop = 0;
  });
}

for (const dialog of dialogs) {
  dialog.querySelector('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog || event.target.closest('a[href^="#"]')) {
      dialog.close();
    }
  });
}

const copy = document.querySelector('.copy-number');
const statusText = document.querySelector('.call [role="status"]');
let reset;
copy.addEventListener('click', async () => {
  const phone = document.querySelector('.call a');
  try {
    await navigator.clipboard.writeText(phone.href.slice(4));
    statusText.textContent = 'Номер скопирован';
  } catch {
    const selected = window.getSelection();
    selected.selectAllChildren(phone);
    statusText.textContent = 'Скопируйте выделенный номер';
  }
  clearTimeout(reset);
  reset = setTimeout(() => { statusText.textContent = ''; }, 3200);
});
