export {};

const one = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;

const theme = one('.theme');
const html = document.documentElement;
theme.setAttribute('aria-pressed', String(html.dataset.theme === 'dark'));
let glare: number;
theme.onclick = () => {
  html.dataset.theme = html.dataset.theme === 'dark' ? 'light' : 'dark';
  window.clearTimeout(glare);
  html.classList.toggle('glare', html.dataset.theme === 'light');
  glare = window.setTimeout(() => html.classList.remove('glare'), 1900);
  theme.setAttribute('aria-pressed', String(html.dataset.theme === 'dark'));
  try {
    localStorage.setItem('theme', html.dataset.theme);
  } catch {}
};

for (const dialog of document.querySelectorAll<HTMLDialogElement>('dialog:not(.reader-dialog)')) {
  const close = one<HTMLTemplateElement>('#close').content.firstElementChild!.cloneNode(
    true,
  ) as HTMLButtonElement;
  close.onclick = () => dialog.close();
  dialog.prepend(close);
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog && !dialog.matches(':hover')) dialog.close();
  });
}
const status = one('#feedback');
let timeout: number;
document.addEventListener('click', async (event) => {
  const button =
    event.target instanceof Element
      ? event.target.closest<HTMLElement>('[data-copy],[data-snippet],[data-dialog]')
      : null;
  if (!button) return;
  if (button.dataset.dialog) {
    const dialog = document.getElementById(button.dataset.dialog);
    if (dialog instanceof HTMLDialogElement) dialog.showModal();
    return;
  }
  const snippet = button.dataset.snippet;
  const value = snippet ?? new URL(button.dataset.copy!, location.href).href;
  try {
    await navigator.clipboard.writeText(value);
    (button.closest('dialog') ?? document.body).append(status);
    status.hidden = false;
    status.textContent = snippet ? 'Copied to clipboard' : 'Link copied';
    clearTimeout(timeout);
    timeout = window.setTimeout(() => {
      status.hidden = true;
    }, 1800);
  } catch {
    window.prompt('Copy to clipboard', value);
  }
});
document.addEventListener('keydown', (event) => {
  if (
    event.key !== '/' ||
    event.ctrlKey ||
    event.metaKey ||
    event.altKey ||
    document.querySelector('dialog[open]') ||
    event.target instanceof HTMLInputElement ||
    event.target instanceof HTMLTextAreaElement
  )
    return;
  event.preventDefault();
  const field = document.querySelector<HTMLInputElement>('#search');
  if (field) field.focus();
  else location.assign(one<HTMLAnchorElement>('header .brand').href + '?search=1');
});
