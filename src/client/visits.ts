import { readingCheckpoint } from '../model';
const key = 'patchgeist.lastVisit';
const snapshot = 'patchgeist.visitStart';

export function beginVisit(latest: string) {
  try {
    const last = localStorage.getItem(key);
    const [until, since] = (sessionStorage.getItem(snapshot) ?? '').split('/');
    // Keep the prior visit's cutoff across page transitions in this tab.
    const cutoff = readingCheckpoint(until === latest ? since : last, latest);
    sessionStorage.setItem(snapshot, latest + '/' + cutoff);
    if (!last || last < latest) localStorage.setItem(key, latest);
    return cutoff;
  } catch {
    return latest;
  }
}
export function markRead(latest: string) {
  try {
    sessionStorage.setItem(snapshot, latest + '/' + latest);
    localStorage.setItem(key, latest);
  } catch {
    /* The UI still works for this page when storage is blocked. */
  }
}
