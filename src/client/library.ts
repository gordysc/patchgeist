import { useEffect, useState } from 'preact/hooks';
import { projects } from '../catalog';
import { normalizedList, ownerOf, type Watchlist } from '../model';

interface Library {
  follows: string[];
  lists: Watchlist[];
}
const key = 'patchgeist.library.v1';
const allowed = new Set(projects.flatMap((p) => [p.id, '@' + ownerOf(p.repo)]));
const initial: Library = { follows: [], lists: [] };
let temporary: Library | undefined;
export function loadLibrary(): Library {
  if (temporary) return temporary;
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (!Array.isArray(value?.follows) || !Array.isArray(value.lists)) return initial;
    return {
      follows: [
        ...new Set<string>(
          value.follows.filter((item: unknown) => typeof item === 'string' && allowed.has(item)),
        ),
      ],
      lists: value.lists.map((list: unknown) => normalizedList(list, projects)).filter(Boolean),
    };
  } catch {
    return initial;
  }
}
export function saveLibrary(value: Library) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    temporary = undefined;
  } catch {
    temporary = value;
  }
  window.dispatchEvent(new Event('patchgeist-library'));
}
export function toggleFollow(id: string) {
  const current = loadLibrary();
  const follows = current.follows.includes(id)
    ? current.follows.filter((x) => x !== id)
    : [...current.follows, id];
  saveLibrary({ ...current, follows });
}
export function useLibrary() {
  const [library, setLibrary] = useState(initial);
  useEffect(() => {
    const refresh = () => setLibrary(loadLibrary());
    refresh();
    window.addEventListener('patchgeist-library', refresh);
    window.addEventListener('storage', refresh);
    window.addEventListener('pageshow', refresh);
    return () => {
      window.removeEventListener('patchgeist-library', refresh);
      window.removeEventListener('storage', refresh);
      window.removeEventListener('pageshow', refresh);
    };
  }, []);
  return { ...library, temporary: !!temporary };
}
