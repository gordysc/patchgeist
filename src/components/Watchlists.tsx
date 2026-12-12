import { useEffect, useRef, useState } from 'preact/hooks';
import { ArrowRight, Check, Link, Pencil, Plus, Rss, Trash2 } from 'lucide-preact';
import { base, byId, projects, watchPath } from '../catalog';
import { readFilters } from '../client/reader';
import { followedIds, normalizedList, type Watchlist } from '../model';
import { mixRSS } from '../subscriptions';
import curated from '../data/watchlists.json';
import { useLibrary, loadLibrary, saveLibrary } from '../client/library';
import { Dialog, ProjectChoices, ProjectLogo } from './ReaderUI';

export default function Watchlists() {
  const { follows, lists, temporary } = useLibrary();
  const [name, setName] = useState('');
  const [ids, setIds] = useState<string[]>([]);
  const [editing, setEditing] = useState<number | null>(null);
  const [remove, setRemove] = useState<number | null>(null);
  const firstField = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const { watch } = readFilters(new URLSearchParams(location.search), projects);
    if (watch) {
      setName(watch.name);
      setIds(watch.projects);
      firstField.current?.select();
    }
  }, []);
  const current = normalizedList({ name, projects: ids }, projects);
  const following = followedIds(projects, follows);
  const duplicate =
    current && lists.some((l, i) => i !== editing && l.name.toLowerCase() === current.name.toLowerCase());
  function reset() {
    setName('');
    setIds([]);
    setEditing(null);
  }
  function start(index: number) {
    const list = lists[index];
    setEditing(index);
    setName(list.name);
    setIds(list.projects);
    firstField.current?.focus();
  }
  function showList(list: Watchlist, index?: number) {
    const href = watchPath(list),
      rss = mixRSS(list.projects);
    return (
      <article key={href} class="collection">
        <h3>
          <a href={href}>
            {list.name}
            <ArrowRight size={17} />
          </a>
        </h3>
        <div class="members">
          {list.projects.map((id) => {
            const project = byId.get(id)!;
            return (
              <span key={id}>
                <ProjectLogo project={project} />
                {project.name}
              </span>
            );
          })}
        </div>
        <div class="list-actions">
          <button data-copy={href}>
            <Link size={15} />
            Copy link
          </button>
          <a href={rss || base + 'feeds/?projects=' + list.projects.join(',')}>
            <Rss size={15} />
            {rss ? 'RSS' : 'Subscriptions'}
          </a>
          {index !== undefined && (
            <>
              <button aria-label={'Edit ' + list.name} onClick={() => start(index)}>
                <Pencil size={15} />
                Edit
              </button>
              <button aria-label={'Remove ' + list.name} onClick={() => setRemove(index)}>
                <Trash2 size={15} />
              </button>
            </>
          )}
        </div>
      </article>
    );
  }
  return (
    <div class="lists-layout">
      <div>
        {temporary && <p class="notice">Enable browser storage to keep your watchlists when you leave.</p>}
        {!!lists.length && (
          <section>
            <h2>Saved on this device</h2>
            {lists.map((list, i) => showList(list, i))}
          </section>
        )}
        <section>
          <h2>Community watchlists</h2>
          {curated.map((list) => showList(list))}
          <a
            class="contribute"
            href="https://github.com/gordysc/patchgeist/blob/main/CONTRIBUTING.md#share-a-watchlist"
          >
            <Plus size={16} />
            Suggest a watchlist
          </a>
        </section>
      </div>
      <form
        class="compose"
        onSubmit={(e) => {
          e.preventDefault();
          if (!current || duplicate) return;
          const library = loadLibrary();
          const next = library.lists.slice();
          next[editing ?? next.length] = current;
          saveLibrary({ ...library, lists: next });
          reset();
          document.querySelector('.lists-layout section')?.scrollIntoView({ block: 'start' });
        }}
      >
        <h2>{editing !== null ? 'Edit watchlist' : 'Create a watchlist'}</h2>
        <p>Save it in this browser. Shared links include the name and projects you choose.</p>
        <label htmlFor="list-name">Name</label>
        <input
          id="list-name"
          ref={firstField}
          required
          maxLength={48}
          value={name}
          placeholder="My daily tools"
          onInput={(e) => setName(e.currentTarget.value)}
        />
        {duplicate && <p role="alert">Choose a different name for this list.</p>}
        <ProjectChoices ids={ids} change={setIds} />
        {following.length > 0 && (
          <button class="use-follows" type="button" onClick={() => setIds(following)}>
            Use my followed projects
          </button>
        )}
        <div class="action-row">
          <button type="submit" class="primary" disabled={!current || !!duplicate}>
            <Check size={16} />
            Save watchlist
          </button>
          {editing !== null ? (
            <button type="button" onClick={reset}>
              Cancel
            </button>
          ) : (
            current && <a href={watchPath(current)}>Preview</a>
          )}
        </div>
      </form>
      {remove !== null && lists[remove] && (
        <Dialog title="Remove watchlist?" id="remove-list" close={() => setRemove(null)}>
          <p>Remove “{lists[remove].name}” from this browser? Shared links will keep working.</p>
          <div class="action-row">
            <button onClick={() => setRemove(null)}>Cancel</button>
            <button
              class="primary"
              onClick={() => {
                saveLibrary({ follows, lists: lists.filter((_, i) => i !== remove) });
                setRemove(null);
                reset();
              }}
            >
              Remove watchlist
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
