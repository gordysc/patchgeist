import { GitCommitHorizontal, Tag } from 'lucide-preact';
import { kinds } from '../model';
import { topics } from '../tags';
import { Dialog, ChangeLabel, toggle } from './ReaderUI';
import type { Filters } from '../client/reader';
import { useState } from 'preact/hooks';
export default function FilterDialog({
  filters,
  close,
  apply,
}: {
  filters: Filters;
  close: () => void;
  apply: (options: Partial<Filters>) => void;
}) {
  const [choice, setChoice] = useState(filters);
  return (
    <Dialog id="filter-options" title="Filter changes" close={close}>
      <div class="filter-fields">
        <fieldset>
          <legend>Change type</legend>
          <div class="option-row">
            {kinds.map((kind) => (
              <button
                key={kind}
                aria-pressed={choice.kinds.includes(kind)}
                onClick={() => setChoice({ ...choice, kinds: toggle(choice.kinds, kind) })}
              >
                <ChangeLabel kind={kind} />
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Source</legend>
          <div class="option-row">
            {(['all', 'releases', 'commits'] as const).map((value) => (
              <button
                key={value}
                aria-pressed={choice.source === value}
                onClick={() => setChoice({ ...choice, source: value })}
              >
                {value === 'all' ? (
                  'Both'
                ) : value === 'releases' ? (
                  <>
                    <Tag size={15} />
                    Releases
                  </>
                ) : (
                  <>
                    <GitCommitHorizontal size={16} />
                    Development
                  </>
                )}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>
            Topics <small>Match all selected tags</small>
          </legend>
          <div class="option-row">
            {topics.map(([id, label]) => (
              <button
                key={id}
                aria-pressed={choice.tags.includes(id)}
                onClick={() => setChoice({ ...choice, tags: toggle(choice.tags, id) })}
              >
                {label}
              </button>
            ))}
          </div>
        </fieldset>
      </div>
      <div class="action-row">
        <button onClick={() => setChoice({ ...choice, kinds: [], source: 'all', tags: [] })}>Reset</button>
        <button
          class="primary"
          onClick={() => apply({ tags: choice.tags, kinds: choice.kinds, source: choice.source })}
        >
          Apply filters
        </button>
      </div>
    </Dialog>
  );
}
