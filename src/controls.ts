export {};

const one = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const all = (s: string) => [...document.querySelectorAll<HTMLElement>(s)];
const theme = one('.theme');
const html = document.documentElement;
theme.setAttribute('aria-pressed', String(html.dataset.theme === 'dark'));
theme.onclick = () => {
  html.dataset.theme = html.dataset.theme === 'dark' ? 'light' : 'dark';
  theme.setAttribute('aria-pressed', String(html.dataset.theme === 'dark'));
  try {
    localStorage.setItem('theme', html.dataset.theme);
  } catch {}
};

for (const dialog of document.querySelectorAll('dialog')) {
  const close = one<HTMLTemplateElement>('#close').content.firstElementChild!.cloneNode(
    true,
  ) as HTMLButtonElement;
  close.onclick = () => dialog.close();
  dialog.prepend(close);
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog && !dialog.matches(':hover')) dialog.close();
  });
}
for (const button of all('[data-dialog]'))
  button.onclick = () => one<HTMLDialogElement>('#' + button.dataset.dialog).showModal();
const status = one('[role=status]');
let timeout: number;
for (const button of all('[data-copy]'))
  button.onclick = async () => {
    const url = new URL(button.dataset.copy!, location.origin + location.pathname).href;
    try {
      await navigator.clipboard.writeText(url);
      (button.closest('dialog') ?? document.body).append(status);
      status.hidden = false;
      status.textContent = 'Link copied';
      clearTimeout(timeout);
      timeout = window.setTimeout(() => {
        status.hidden = true;
      }, 1800);
    } catch {
      window.prompt('Copy this link', url);
    }
  };
