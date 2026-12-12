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

let date = '';

function update(reset = true) {
  if (reset) limit = step;
  const query = search.value.trim().toLowerCase();
  let count = 0;
  for (const day of days) {
    let found = false;
    for (const entry of day.querySelectorAll('article')) {
      entry.hidden = !!((date && day.dataset.date !== date) ||

        !entry.textContent.toLowerCase().includes(query));
      const details = entry.querySelector('details');
      if (details && query) details.open = !entry.hidden && details.textContent.toLowerCase().includes(query);
      if (!entry.hidden) found = true;
    }
    day.hidden = !found || ++count > limit;
  }
  dateButton.hidden = !date;
  one('#clear-date span').textContent = date;
  more.hidden = count <= limit;
  empty.hidden = count > 0;
}

function revealLink() {
  const entry = document.getElementById(location.hash.slice(1));
  if (entry?.matches('article')) {
    date = search.value = '';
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
one('#clear').onclick = () => { date = search.value = ''; update(); search.focus(); };
document.addEventListener('keydown', e => {
  if (e.key === '/' && !e.ctrlKey && !e.metaKey && e.target !== search && !document.querySelector('dialog[open]')) {
    e.preventDefault();
    search.focus();
  }
});

for (const button of all('[data-day]')) button.onclick = () => {
  date = button.dataset.day!;
  button.closest('dialog')!.close();
  update();
};
