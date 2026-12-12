import { useEffect, useRef, useState } from 'preact/hooks';
import {
  ArrowRight,
  Bookmark,
  CalendarDays,
  Check,
  ChevronDown,
  Clock3,
  Filter,
  LayoutGrid,
  Link,
  MailOpen,
  Rss,
  Search,
  Star,
  Tags,
  TriangleAlert,
  X,
} from 'lucide-preact';
import { base, byId, orgPath, projects, repoPath, watchPath } from '../catalog';
import { displayDate, followedIds, ownerOf, type Watchlist } from '../model';
import { labels } from '../tags';
import { mixRSS, warningRSS, topicRSS } from '../subscriptions';
import { loadLibrary, saveLibrary, useLibrary } from '../client/library';
import { beginVisit, markRead } from '../client/visits';
import { readFilters, defaults, queryString, type Filters } from '../client/reader';
import { useArchive, type ArchiveProps } from '../client/useArchive';
import { Dialog, ProjectLogo, toggle } from './ReaderUI';
import UpdateCard from './UpdateCard';
import FilterDialog from './FilterDialog';
import Calendar from './Calendar';

interface Props extends ArchiveProps {
  selected?: string;
  owner?: string;
  brief?: { name: string; text: string; count: number };
  warningCount: number;
}

const step = 3;
type Popup = 'calendar' | 'filters' | 'switcher' | null;
export default function Reader(props: Props) {
  const { selected, owner, latest, earliest, brief, warningCount, index } = props;
  const current = selected ? byId.get(selected) : undefined;
  const home = !current && !owner;
  const { follows, lists, temporary } = useLibrary();
  const [state, setState] = useState<Filters>(defaults);
  const [popup, setPopup] = useState<Popup>(null);
  const [limit, setLimit] = useState(step);
  const [checkpoint, setCheckpoint] = useState(latest);
  const [celebrate, setCelebrate] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const { date, days, query, kinds, tags, source, watch, following, unread } = state;
  const ids =
    watch?.projects ??
    (following
      ? followedIds(projects, follows)
      : current
        ? [current.id]
        : projects.filter((p) => !owner || ownerOf(p.repo) === owner).map((p) => p.id));
  const result = useArchive(props, state, ids, checkpoint, days === 7 ? 7 : limit);
  const since = index
    .filter((row) => row.date > checkpoint)
    .reduce((sum, row) => sum + row.ids.filter((id) => ids.includes(id)).length, 0);
  const options = tags.length + kinds.length + Number(source !== 'all');
  const hasFilters = !!(options || query.trim() || date || days || unread);
  const jump = queryString({ ...state, watch: null, unread: false, following: false });
  const activeList = watch ?? (following && ids.length ? { name: 'My watchlist', projects: ids } : null);
  const share = queryString({ ...state, watch: activeList }, false);
  const followedOwners = following ? follows.filter((id) => id.startsWith('@')) : [];
  const feedUrl = activeList ? mixRSS(activeList.projects) : '';
  const quiet = latest && result.dates.length > 0 && result.dates[0] !== latest;
  const hideBrief = !!(hasFilters || watch || following);
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const filters = readFilters(params, projects, home);
    setState(filters);
    if (home) setCheckpoint(beginVisit(latest));
    if (params.has('search')) search.current?.focus();
    const hash = location.hash.slice(1);
    if (hash) {
      const i = index.findIndex((day) => day.ids.some((id) => id + '-' + day.date === hash));
      if (i >= 0) {
        setLimit(Math.max(step, i + 1));
        setState(defaults);
      }
    }
  }, []);
  useEffect(() => {
    if (location.hash && !result.loading) {
      document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: 'center' });
    }
  }, [result.loading, limit]);

  function close() {
    setPopup(null);
  }
  function apply(changes: Partial<Filters>) {
    close();
    setLimit(step);
    const next = { ...state, ...changes };
    setState(next);
    history.replaceState(null, '', location.pathname + queryString(next));
    setCelebrate(false);
  }
  function clear() {
    apply({ ...defaults, following, watch });
  }
  function finish() {
    markRead(latest);
    setCheckpoint(latest);
    setCelebrate(true);
  }
  function saveList(list: Watchlist) {
    const library = loadLibrary();
    saveLibrary({ ...library, lists: [...library.lists, list] });
  }
  const saved = watch && lists.some((list) => watchPath(list) === watchPath(watch));
  const nameTaken = watch && lists.some((l) => l.name.toLowerCase() === watch.name.toLowerCase());
  const label = current?.name ?? (owner ? '@' + owner : 'All projects');
  return (
    <>
      {brief && !hideBrief && !quiet && (
        <a href={base + 'digests/'} class="brief-strip">
          <span>
            <MailOpen size={18} />
            Daily Brief
          </span>
          <span>
            <b>{brief.name}</b> {brief.text}
          </span>
          <strong>
            {brief.count > 1 ? 'Read all ' + brief.count : 'Read brief'}
            <ArrowRight size={16} />
          </strong>
        </a>
      )}
      <div class="controls">
        <div class="scope">
          <button
            class="action selector"
            aria-haspopup="dialog"
            aria-label={'Choose a project, ' + label}
            onClick={() => setPopup('switcher')}
          >
            {current ? <ProjectLogo project={current} /> : <LayoutGrid size={16} />}
            <span>{label}</span>
            <ChevronDown size={16} />
          </button>
          {home && (
            <button
              class="action"
              aria-pressed={following}
              onClick={() => apply({ following: !following, watch: null })}
            >
              <Star size={16} fill={following ? 'currentColor' : 'none'} />
              Following
            </button>
          )}
          {!home && (
            <a href={base + jump} class="all-updates">
              All projects
            </a>
          )}
        </div>
        <div class="tools">
          <label class="search">
            <Search size={17} />
            <input
              id="search"
              ref={search}
              type="search"
              maxLength={150}
              value={query}
              placeholder={home ? 'Search updates' : 'Search this feed'}
              aria-label="Search updates"
              onInput={(e) => apply({ query: e.currentTarget.value })}
            />
            <kbd>/</kbd>
          </label>
          <button
            class="square calendar"
            disabled={!index.length}
            title="Filter by date"
            aria-label="Filter by date"
            aria-haspopup="dialog"
            onClick={() => setPopup('calendar')}
          >
            <CalendarDays size={19} />
          </button>
          <button
            class="action filter-button"
            title="Filter changes"
            aria-haspopup="dialog"
            onClick={() => setPopup('filters')}
          >
            <Filter size={16} aria-hidden="true" />
            <span>Filters</span>
            {options > 0 && (
              <b>
                {options}
                <span class="visually-hidden"> active</span>
              </b>
            )}
          </button>
        </div>
      </div>

      {activeList && (
        <div class="list-strip">
          <strong>{following ? 'Following' : activeList.name}</strong>
          <span>
            {ids.length} {ids.length === 1 ? 'project' : 'projects'}
          </span>
          {watch &&
            !saved &&
            (nameTaken ? (
              <a href={watchPath(watch, base + 'watchlists/')}>Save under another name</a>
            ) : (
              <button onClick={() => saveList(watch)}>
                <Bookmark size={15} />
                Save watchlist
              </button>
            ))}
          <a href={base + (following ? 'projects/' : 'watchlists/')}>
            {following ? 'Manage follows' : saved ? 'Saved lists' : 'All lists'}
          </a>
          <button data-copy={watchPath(activeList)}>
            <Link size={15} />
            Share list
          </button>
          {feedUrl && (
            <a href={feedUrl}>
              <Rss size={15} />
              RSS
            </a>
          )}
          {watch && (
            <button class="square" aria-label="Close watchlist" onClick={() => apply({ watch: null })}>
              <X size={16} />
            </button>
          )}
          {followedOwners.length > 0 && (
            <span class="via">
              Includes all tracked projects from{' '}
              {followedOwners.map((id, i) => (
                <span key={id}>
                  {i ? ', ' : ''}
                  <a href={orgPath(id.slice(1))}>{id}</a>
                </span>
              ))}
            </span>
          )}
        </div>
      )}
      {temporary && (
        <p class="notice">Browser storage is off. Changes will last until you leave this page.</p>
      )}
      {!hasFilters && (
        <div class="quick-tags">
          <button onClick={() => setPopup('filters')}>
            <Tags size={16} />
            Topics
            <ChevronDown size={13} />
          </button>
          {['voice', 'mobile', 'models', 'git', 'performance'].map((id) => (
            <button key={id} onClick={() => apply({ tags: [id] })}>
              {labels[id]}
            </button>
          ))}
          {warningCount > 0 && (
            <button class="warning-link" onClick={() => apply({ kinds: ['Breaking'] })}>
              <TriangleAlert size={15} />
              Breaking changes
            </button>
          )}
        </div>
      )}
      {hasFilters && (
        <div class="active-filters">
          {(date || days > 0) && (
            <button id="clear-date" onClick={() => apply({ date: '', days: 0 })}>
              <span>{date ? displayDate(date, 'medium') : 'Last ' + days + ' days'}</span>
              <X size={14} />
            </button>
          )}
          {tags.map((id) => (
            <button key={id} onClick={() => apply({ tags: toggle(tags, id) })}>
              {labels[id]}
              <X size={14} />
            </button>
          ))}
          {kinds.map((kind) => (
            <button key={kind} onClick={() => apply({ kinds: toggle(kinds, kind) })}>
              {kind}
              <X size={14} />
            </button>
          ))}
          {source !== 'all' && (
            <button onClick={() => apply({ source: 'all' })}>
              {source === 'commits' ? 'Development' : 'Releases'}
              <X size={14} />
            </button>
          )}
          {unread && (
            <button onClick={() => apply({ unread: false })}>
              Since last visit
              <X size={14} />
            </button>
          )}
          {!date && !days && (
            <button class="narrow" onClick={() => apply({ days: 7 })}>
              <Clock3 size={14} />
              Last 7 days
            </button>
          )}
          {!home && <a href={base + jump}>Search all projects</a>}
          <button class="reset" onClick={clear}>
            Clear filters
          </button>
        </div>
      )}
      {home && since > 0 && (
        <div class="since">
          <span>
            <Clock3 size={16} />
            {since} {since === 1 ? 'update' : 'updates'} since your last visit
          </span>
          {!unread && (
            <button onClick={() => apply({ ...defaults, following, watch, unread: true })}>
              Show updates
            </button>
          )}
          {!following && !watch && (
            <button onClick={finish}>
              <Check size={15} />
              Mark caught up
            </button>
          )}
        </div>
      )}
      {celebrate && (
        <div class="celebrate" aria-live="polite">
          <img width="50" height="50" src={base + 'courier.svg'} alt="" />
          You’re all caught up!
          <button onClick={clear}>{unread ? 'Show all updates' : 'Dismiss'}</button>
        </div>
      )}
      {hasFilters && (
        <div class="result-count">
          <span aria-live="polite">
            {result.loading
              ? 'Searching the archive…'
              : result.error
                ? 'Some updates are unavailable'
                : result.total + ' ' + (result.total === 1 ? 'change' : 'changes')}
          </span>
          {tags.length === 1 && home && !activeList && !kinds.length && source === 'all' && !query && (
            <a href={topicRSS(tags[0])} title={'Subscribe to all ' + labels[tags[0]] + ' changes'}>
              <Rss size={15} />
              {labels[tags[0]]} RSS
            </a>
          )}
          {kinds.includes('Breaking') && (
            <a href={warningRSS}>
              <Rss size={15} />
              Breaking alerts
            </a>
          )}
          {(!following || ids.length > 0) && !unread && (
            <button data-copy={(current ? repoPath(current.repo) : owner ? orgPath(owner) : base) + share}>
              <Link size={15} />
              Copy view
            </button>
          )}
        </div>
      )}
      {!hasFilters && quiet && (
        <div class="quiet">
          <img width="62" src={base + 'sleeping.svg'} alt="" />
          No updates on {displayDate(latest, 'medium')}. Here’s the latest activity.
        </div>
      )}
      {result.error && (
        <p class="notice" role="alert">
          Couldn’t load older changes. <button onClick={result.retry}>Try again</button>
        </p>
      )}
      <div id="results" aria-busy={result.loading}>
        {result.days.map(({ date: day, entries }, i) => (
          <section key={day} class="day" data-date={day}>
            <div class="dateline">
              <h2>
                <time dateTime={day}>{displayDate(day)}</time>
              </h2>
              {home && day > checkpoint ? (
                <span class="latest">Unread</span>
              ) : (
                !hasFilters && !i && <span class="latest">Latest</span>
              )}
            </div>
            {entries.map(({ entry, items, project }) => (
              <UpdateCard
                key={project.id}
                entry={entry}
                project={project}
                items={items}
                date={day}
                active={follows.includes(project.id)}
                filtered={result.selective}
              />
            ))}
          </section>
        ))}
      </div>
      {!result.days.length && !result.loading && !result.error && !celebrate && (
        <div class="empty">
          <img src={base + 'sleeping.svg'} width="108" alt="" />
          {following && !ids.length ? (
            <>
              <h2>Your feed is waiting</h2>
              <p>Follow a project or organization to see its updates here.</p>
              <a class="primary" href={base + 'projects/'}>
                Explore projects
              </a>
            </>
          ) : (
            <>
              <h2>
                {unread && !since
                  ? 'You’re all caught up'
                  : hasFilters
                    ? 'No matching updates'
                    : 'No updates yet'}
              </h2>
              {hasFilters && (
                <button class="primary" id="clear" onClick={clear}>
                  Clear filters
                </button>
              )}
            </>
          )}
        </div>
      )}
      {result.hasMore && (
        <button class="more" disabled={result.loading} onClick={() => setLimit(limit + step)}>
          {result.loading ? 'Loading…' : 'Show older updates'} <ChevronDown size={16} />
        </button>
      )}
      {popup === 'calendar' && (
        <Calendar
          dates={result.dates}
          latest={latest}
          earliest={earliest}
          date={date}
          days={days}
          close={close}
          choose={(date, days) => apply({ date, days })}
        />
      )}
      {popup === 'filters' && <FilterDialog filters={state} close={close} apply={apply} />}
      {popup === 'switcher' && (
        <Dialog id="switcher" title="Choose a project" close={close}>
          <nav class="switch-options" aria-label="All project feeds">
            <a href={base + jump} aria-current={home && !watch && !following ? 'page' : undefined}>
              <LayoutGrid size={20} />
              All projects
            </a>
            {projects.map((p) => (
              <a
                key={p.id}
                href={repoPath(p.repo) + jump}
                aria-current={p.id === selected ? 'page' : undefined}
              >
                <ProjectLogo project={p} />
                {p.name}
              </a>
            ))}
          </nav>
          <div class="action-row">
            <a href={base + '?view=following'}>Following</a>
            <a href={base + 'orgs/'}>Organizations</a>
            <a href={base + 'watchlists/'}>Watchlists</a>
          </div>
        </Dialog>
      )}
    </>
  );
}
