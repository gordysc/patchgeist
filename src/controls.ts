export {};

const one = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const all = (s: string) => [...document.querySelectorAll<HTMLElement>(s)];
const search = one<HTMLInputElement>('#search');
const days = all('.day');
const filters = all('[data-filter]');
const dateButton = one('#clear-date');
const more = one('.more');
const empty = one('.empty');
const step = 3;
let limit = step;
let project = '';
let date = '';

function update(reset = true) {
  if (reset) limit = step;
  const query = search.value.trim().toLowerCase();
  let count = 0;
  for (const day of days) {
    let found = false;
    for (const entry of day.querySelectorAll('article')) {
      entry.hidden = !!((date && day.dataset.date !== date) ||
        (project && project !== entry.dataset.project) ||
        !entry.textContent.toLowerCase().includes(query));
      if (!entry.hidden) found = true;
    }
    day.hidden = !found || ++count > limit;
  }
  for (const button of filters) button.setAttribute('aria-pressed', String(button.dataset.filter === project));
  dateButton.hidden = !date;
  one('#clear-date span').textContent = date;
  more.hidden = count <= limit;
  empty.hidden = count > 0;
}

function revealLink() {
  const entry = document.getElementById(location.hash.slice(1));
  if (entry?.matches('article')) {
    project = date = search.value = '';
    limit = Math.max(step, days.indexOf(entry.closest('.day')!) + 1);
    update(false);
    entry.scrollIntoView({ block: 'center' });
  } else update();
}
window.addEventListener('hashchange', revealLink);
revealLink();
more.onclick = () => { limit += step; update(false); };
search.oninput = () => update();
dateButton.onclick = () => { date = ''; update(); };
one('#clear').onclick = () => { project = date = search.value = ''; update(); search.focus(); };
for (const button of filters) button.onclick = () => { project = button.dataset.filter!; update(); };
document.addEventListener('keydown', e => {
  if (e.key === '/' && !e.ctrlKey && !e.metaKey && e.target !== search && !document.querySelector('dialog[open]')) {
    e.preventDefault();
    search.focus();
  }
});

const theme = one('.theme');
const html = document.documentElement;
theme.setAttribute('aria-pressed', String(html.dataset.theme === 'dark'));
theme.onclick = () => {
  html.dataset.theme = html.dataset.theme === 'dark' ? 'light' : 'dark';
  theme.setAttribute('aria-pressed', String(html.dataset.theme === 'dark'));
  try { localStorage.setItem('theme', html.dataset.theme); } catch {}
};

for (const dialog of document.querySelectorAll('dialog')) {
  const close = one<HTMLTemplateElement>('#close').content.firstElementChild!.cloneNode(true) as HTMLButtonElement;
  close.onclick = () => dialog.close();
  dialog.prepend(close);
  dialog.addEventListener('click', e => {
    if (e.target === dialog && !dialog.matches(':hover')) dialog.close();
  });
}
for (const button of all('[data-dialog]')) button.onclick = () => one<HTMLDialogElement>('#' + button.dataset.dialog).showModal();
for (const button of all('[data-day], [data-show]')) button.onclick = () => {
  if ('day' in button.dataset) date = button.dataset.day!;
  else {
    project = button.dataset.show!;
    date = search.value = '';
  }
  button.closest('dialog')!.close();
  update();
};

const status = one('[role=status]');
let timeout: number;
for (const button of all('[data-copy]')) button.onclick = async () => {
  const url = new URL(button.dataset.copy!, location.origin + location.pathname).href;
  try {
    await navigator.clipboard.writeText(url);
    (button.closest('dialog') ?? document.body).append(status);
    status.hidden = false;
    status.textContent = 'Link copied';
    clearTimeout(timeout);
    timeout = window.setTimeout(() => { status.hidden = true; }, 1800);
  } catch {
    window.prompt('Copy this link', url);
  }
};
