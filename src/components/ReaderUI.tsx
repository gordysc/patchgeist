import { useLayoutEffect, useRef } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import {
  ArrowUpRight,
  Check,
  GitCommitHorizontal,
  Sparkles,
  Star,
  Tag,
  TriangleAlert,
  Wrench,
  X,
  Zap,
} from 'lucide-preact';
import { logoPath, projects } from '../catalog';
import { commitsPath, releasePath, sourceUrl, type Highlight, type Project, type Entry } from '../model';
import { toggleFollow } from '../client/library';

export function ProjectLogo({ project }: { project: Project }) {
  const src = logoPath(project);
  return src ? (
    <img class={'logo ' + project.id} src={src} alt="" />
  ) : (
    <span class="logo fallback" aria-hidden="true">
      {project.name[0]}
    </span>
  );
}

export function StarButton({
  target,
  name,
  active,
  compact = false,
}: {
  target: string;
  name: string;
  active: boolean;
  compact?: boolean;
}) {
  const label = (active ? 'Unfollow ' : 'Follow ') + name;
  return (
    <button
      type="button"
      class={compact ? 'square star' : 'action star'}
      title={label}
      aria-label={label}
      aria-pressed={active}
      onClick={() => toggleFollow(target)}
    >
      <Star size={compact ? 17 : 16} fill={active ? 'currentColor' : 'none'} aria-hidden="true" />
      {!compact && (active ? 'Unfollow' : 'Follow')}
    </button>
  );
}

export function ChangeLabel({ kind }: { kind: Highlight['kind'] }) {
  const Icon = { New: Sparkles, Improved: Zap, Fixed: Wrench, Breaking: TriangleAlert }[kind];
  return (
    <span class={'kind ' + kind}>
      <Icon size={14} aria-hidden="true" /> {kind}
    </span>
  );
}

export function Changes({
  repo,
  items,
  entry,
  detail = false,
}: {
  repo: string;
  items: Highlight[];
  entry: Entry;
  detail?: boolean;
}) {
  const mixed = !!entry.commitCount && !!entry.releases;
  // On detail pages each release has its own heading outside the warnings section.
  const groupedByVersion = detail && items[0].tag && items[0].kind !== 'Breaking';
  const showTags = !groupedByVersion && (mixed || (entry.releases?.length ?? 0) > 1);
  return (
    <ul class="changes">
      {items.map((item) => {
        const n = entry.highlights.indexOf(item) + 1;
        const label = item.tag ? 'View release ' + item.tag + ' on GitHub' : 'View commit on GitHub';
        return (
          <li
            key={n}
            id={detail ? 'change-' + n : undefined}
            data-kind={item.kind}
            data-stage={item.tag ? 'release' : 'commit'}
            data-tags={item.tags?.join(' ')}
          >
            <a href={sourceUrl(repo, item)} target="_blank" rel="noopener" title={label}>
              <ChangeLabel kind={item.kind} />
              <span>
                {item.text}
                {showTags && <small class="tag-reference">{item.tag ?? 'Development'}</small>}
              </span>
              <ArrowUpRight size={15} class="go" aria-hidden="true" />
            </a>
          </li>
        );
      })}
    </ul>
  );
}

export function Sources({
  entry,
  repo,
  date,
  full = false,
  matches,
}: {
  entry: Entry;
  repo: string;
  date: string;
  full?: boolean;
  matches?: Highlight[];
}) {
  const tags = (entry.releases ?? []).filter((tag) => !matches || matches.some((row) => row.tag === tag));
  const showCommits = !matches || matches.some((row) => row.sha);
  const visible = full ? tags : tags.slice(0, 1);
  return (
    <div class={'entry-sources' + (full ? ' source-list' : '')}>
      {showCommits && entry.commitCount && (
        <a
          class="commits"
          href={commitsPath(repo, date)}
          target="_blank"
          rel="noopener"
          title="Default branch activity. These changes may be unreleased."
        >
          <GitCommitHorizontal size={17} aria-hidden="true" />
          {entry.commitCount} {entry.commitCount === 1 ? 'commit' : 'commits'}
        </a>
      )}
      {tags.length > 0 && (
        <div class={full ? 'versions release-list' : 'versions commits'}>
          {visible.map((tag) => (
            <a
              key={tag}
              href={releasePath(repo, tag)}
              target="_blank"
              rel="noopener"
              title={'Release notes for ' + tag}
            >
              <Tag size={14} aria-hidden="true" />
              {tag}
              {full && <ArrowUpRight size={14} />}
            </a>
          ))}
          {tags.length > visible.length && <span title={tags.slice(1).join(', ')}>+{tags.length - 1}</span>}
        </div>
      )}
    </div>
  );
}

export function Dialog({
  id,
  title,
  children,
  close,
}: {
  id: string;
  title: string;
  children: ComponentChildren;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      id={id}
      class="reader-dialog"
      aria-labelledby={id + '-title'}
      onCancel={close}
      onClick={(e) => {
        if (e.currentTarget === e.target && !e.currentTarget.matches(':hover')) close();
      }}
    >
      <button type="button" class="square close" aria-label="Close" onClick={close}>
        <X size={20} />
      </button>
      <h2 id={id + '-title'}>{title}</h2>
      {children}
    </dialog>
  );
}

export const toggle = <T,>(array: T[], key: T) =>
  array.includes(key) ? array.filter((k) => k !== key) : [...array, key];
export function ProjectChoices({ ids, change }: { ids: string[]; change: (values: string[]) => void }) {
  return (
    <div class="choices" role="group" aria-label="Select projects">
      {projects.map((p) => (
        <button
          type="button"
          key={p.id}
          aria-pressed={ids.includes(p.id)}
          onClick={() => change(toggle(ids, p.id))}
        >
          <ProjectLogo project={p} />
          {p.name}
          {ids.includes(p.id) && <Check size={15} aria-hidden="true" />}
        </button>
      ))}
    </div>
  );
}
