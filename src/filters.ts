export {};

const one = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const all = (s: string) => [...document.querySelectorAll<HTMLElement>(s)];
const search = one<HTMLInputElement>('#search');
const days = all('.day');

const dateButton = one('#clear-date');
const more = one('.more');
const empty = one('.empty');
const step = 3;
let limit = step;

const picker = one<HTMLDialogElement>('#dates');
const available = days.map((day) => day.dataset.date!);
const { latest = '', earliest = '' } = one('#results').dataset;
const params = new URLSearchParams(location.search);
const iso = (date: Date) => date.toISOString().slice(0, 10);
const shift = (day: string, n: number) => iso(new Date(Date.parse(day) + n * 86400000));
const format = (day: string, dateStyle: 'medium' | 'full') =>
  new Date(day).toLocaleDateString('en-US', { dateStyle, timeZone: 'UTC' });
// A requested day can have updates elsewhere in the archive but none for this project.
const requested = params.get('date') ?? '';
let date =
  /^\d{4}-\d{2}-\d{2}$/.test(requested) &&
  requested >= earliest &&
  requested <= latest &&
  Number.isFinite(Date.parse(requested)) &&
  iso(new Date(requested)) === requested
    ? requested
    : '';
let range = !date && ['7', '30'].includes(params.get('days') ?? '') ? Number(params.get('days')) : 0;
let month = (date || latest || '').slice(0, 7);

function update(reset = true) {
  if (reset) limit = step;
  const query = search.value.trim().toLowerCase();
  const first = range && latest ? shift(latest, 1 - range) : '';
  let count = 0;
  for (const day of days) {
    let found = false;
    for (const entry of day.querySelectorAll('article')) {
      const matches = entry.textContent.toLowerCase().includes(query);
      const fullMatch = entry.dataset.rest?.toLowerCase().includes(query);
      entry.hidden = Boolean(
        (date && day.dataset.date !== date) || day.dataset.date! < first || (!matches && !fullMatch),
      );
      entry.classList.toggle('match-in-full', !matches && !!fullMatch);
      if (!entry.hidden) found = true;
    }
    day.hidden = !found || ++count > limit;
  }
  dateButton.hidden = !(date || range);
  one('#clear-date span').textContent = date ? format(date, 'medium') : 'Last ' + range + ' days';
  more.hidden = count <= limit;
  for (const link of document.querySelectorAll<HTMLAnchorElement>('.filters a, #switcher a')) {
    link.search = date ? '?date=' + date : range ? '?days=' + range : '';
  }
  empty.hidden = count > 0;
}

function revealLink() {
  const entry = document.getElementById(location.hash.slice(1));
  if (entry?.matches('article')) {
    range = 0;
    date = search.value = '';
    limit = Math.max(step, days.indexOf(entry.closest('.day')!) + 1);
    update(false);
    entry.scrollIntoView({ block: 'center' });
  } else update();
}
window.addEventListener('hashchange', revealLink);
revealLink();
more.onclick = () => {
  limit += step;
  update(false);
};
search.oninput = () => update();
dateButton.onclick = () => apply();
one('#clear').onclick = () => {
  search.value = '';
  apply();
  search.focus();
};
document.addEventListener('keydown', (e) => {
  if (
    e.key === '/' &&
    !e.ctrlKey &&
    !e.metaKey &&
    e.target !== search &&
    !document.querySelector('dialog[open]')
  ) {
    e.preventDefault();
    search.focus();
  }
});

function apply(value = '', span = 0) {
  date = value;
  range = span;
  const url = new URL(location.href);
  url.hash = '';
  url.searchParams.delete('date');
  url.searchParams.delete('days');
  if (date) url.searchParams.set('date', date);
  if (range) url.searchParams.set('days', String(range));
  history.replaceState(null, '', url);
  picker.close();
  update();
  one('.calendar').focus();
}

const grid = one('.grid');
const prev = one<HTMLButtonElement>('#prev');
const next = one<HTMLButtonElement>('#next');
const presets = all('.presets button') as HTMLButtonElement[];
for (const button of presets) button.onclick = () => apply('', Number(button.value));

function renderMonth() {
  const start = new Date(month + '-01');
  one('.month strong').textContent = start.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
  prev.disabled = month <= earliest.slice(0, 7);
  next.disabled = month >= latest.slice(0, 7);
  for (const button of presets)
    button.setAttribute('aria-pressed', String(!date && range === Number(button.value)));
  const first = range ? shift(latest, 1 - range) : '';
  grid.replaceChildren();
  for (let i = 0; i < 31; i++) {
    const day = shift(iso(start), i);
    if (!day.startsWith(month)) break;
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = String(i + 1);
    if (!i) button.style.gridColumnStart = String(start.getUTCDay() + 1);
    button.disabled = !available.includes(day);
    button.dataset.day = day;
    button.setAttribute('aria-label', format(day, 'full'));
    button.setAttribute(
      'aria-pressed',
      String(date === day || (!!range && day >= first && day <= latest && !button.disabled)),
    );
    button.onclick = () => apply(day);
    grid.append(button);
  }
}

function changeMonth(step: number) {
  const start = new Date(month + '-01');
  start.setUTCMonth(start.getUTCMonth() + step);
  month = iso(start).slice(0, 7);
  renderMonth();
}
prev.onclick = () => changeMonth(-1);
next.onclick = () => changeMonth(1);
one('.calendar').onclick = () => {
  month = (date || latest).slice(0, 7);
  renderMonth();
  picker.showModal();
  const focusDay =
    grid.querySelector<HTMLButtonElement>('[data-day="' + (date || latest) + '"]:enabled') ??
    grid.querySelector<HTMLButtonElement>('button:enabled');
  focusDay?.focus({ focusVisible: false } as FocusOptions);
};
grid.onkeydown = (e) => {
  const arrow: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
  const day = (e.target as HTMLElement).dataset.day;
  if (!day || !arrow[e.key]) return;
  e.preventDefault();
  const change = arrow[e.key];
  const target = shift(day, change);
  const nextDay = change < 0 ? available.find((d) => d <= target) : available.findLast((d) => d >= target);
  if (!nextDay) return;
  if (!nextDay.startsWith(month)) {
    month = nextDay.slice(0, 7);
    renderMonth();
  }
  grid.querySelector<HTMLButtonElement>('[data-day="' + nextDay + '"]')?.focus();
};
