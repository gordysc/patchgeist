import { ArrowRight, ArrowUpRight, Link } from 'lucide-preact';
import { dayPath, repoPath } from '../catalog';
import { preview, type Project, type Entry, type Highlight } from '../model';
import { ProjectLogo, StarButton, Sources, Changes } from './ReaderUI';

interface Props {
  project: Project;
  entry: Entry;
  date: string;
  items: Highlight[];
  active: boolean;
  filtered: boolean;
}

export default function UpdateCard({ project, entry, date, items, active, filtered }: Props) {
  const url = dayPath(project.repo, date);
  const shown = filtered ? items : preview(items);
  const target = filtered ? url + '#change-' + (entry.highlights.indexOf(shown[0]) + 1) : url;
  const hiddenMatch = filtered && !shown.some((row) => preview(entry.highlights).includes(row));
  return (
    <article
      data-project={project.id}
      id={project.id + '-' + date}
      class={hiddenMatch ? 'match-in-full' : ''}
    >
      <div class="project">
        <a
          href={repoPath(project.repo)}
          aria-label={project.name + ' history'}
          title={project.name + ' history'}
        >
          <ProjectLogo project={project} />
        </a>
        <h3>
          <a href={url}>{project.name}</a>
        </h3>
        <StarButton target={project.id} name={project.name} active={active} compact />
        <a class="repo" href={'https://github.com/' + project.repo} target="_blank" rel="noopener">
          {project.repo} <ArrowUpRight size={14} />
        </a>
        <Sources entry={entry} repo={project.repo} date={date} matches={filtered ? items : undefined} />
        <button
          class="share square"
          data-copy={url}
          title="Copy link"
          aria-label={'Copy link to ' + project.name + ' on ' + date}
        >
          <Link size={17} />
        </button>
      </div>
      <Changes items={shown} entry={entry} repo={project.repo} />
      <div class="view-details">
        <a href={target}>
          {shown.length !== entry.highlights.length
            ? 'View all ' + entry.highlights.length + ' changes'
            : 'View changelog'}{' '}
          <ArrowRight size={16} />
        </a>
        {filtered && (
          <span>
            {shown.length} {shown.length === 1 ? 'match' : 'matches'}
          </span>
        )}
      </div>
    </article>
  );
}
