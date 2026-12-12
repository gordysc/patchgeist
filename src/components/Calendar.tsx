import { ChevronLeft, ChevronRight } from 'lucide-preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { shift, displayDate } from '../model';
import { Dialog } from './ReaderUI';

interface Props {
  dates: string[];
  latest: string;
  earliest: string;
  date: string;
  days: number;
  close: () => void;
  choose: (date: string, days: number) => void;
}

export default function Calendar({ dates, date, days, latest, earliest, close, choose }: Props) {
  const selected = date >= earliest && date <= latest ? date : dates[0] || latest;
  const [month, setMonth] = useState(selected.slice(0, 7));
  const grid = useRef<HTMLDivElement>(null);
  const focusDate = useRef(selected);
  const start = month + '-01';
  const first = days ? shift(latest, 1 - days) : '';
  const cells = Array.from({ length: 31 }, (_, i) => shift(start, i)).filter((day) => day.startsWith(month));
  function move(delta: number) {
    const d = new Date(start);
    d.setUTCMonth(d.getUTCMonth() + delta);
    setMonth(d.toISOString().slice(0, 7));
  }
  function focus() {
    if (!focusDate.current) return;
    grid.current
      ?.querySelector<HTMLButtonElement>('[data-day="' + focusDate.current + '"]:enabled')
      ?.focus({ preventScroll: true });
    focusDate.current = '';
  }
  useEffect(() => {
    const frame = requestAnimationFrame(focus);
    return () => cancelAnimationFrame(frame);
  }, [month]);
  function arrow(key: string, day: string) {
    const changes: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (!Object.hasOwn(changes, key)) return false;
    const change = changes[key],
      target = shift(day, change);
    const dest = change < 0 ? dates.find((d) => d <= target) : dates.findLast((d) => d >= target);
    if (dest) {
      focusDate.current = dest;
      if (dest.startsWith(month)) focus();
      else setMonth(dest.slice(0, 7));
    }
    return true;
  }
  return (
    <Dialog id="dates" title="Filter by date" close={close}>
      <div class="presets">
        {[0, 7, 30].map((n) => (
          <button key={n} value={n} aria-pressed={!date && days === n} onClick={() => choose('', n)}>
            {n ? 'Last ' + n + ' days' : 'All dates'}
          </button>
        ))}
      </div>
      <div class="month">
        <button
          class="square"
          id="prev"
          aria-label="Previous month"
          disabled={month <= earliest.slice(0, 7)}
          onClick={() => move(-1)}
        >
          <ChevronLeft size={18} />
        </button>
        <strong aria-live="polite">
          {new Date(start).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })}
        </strong>
        <button
          class="square"
          id="next"
          aria-label="Next month"
          disabled={month >= latest.slice(0, 7)}
          onClick={() => move(1)}
        >
          <ChevronRight size={18} />
        </button>
      </div>
      <div class="week" aria-hidden="true">
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <div class="grid" ref={grid} role="group" aria-label="Choose a day with updates">
        {cells.map((day, i) => (
          <button
            key={day}
            data-day={day}
            disabled={!dates.includes(day)}
            aria-label={displayDate(day)}
            aria-pressed={date === day || !!(first && day >= first && dates.includes(day))}
            style={i ? {} : { gridColumnStart: new Date(start).getUTCDay() + 1 }}
            onKeyDown={(e) => {
              if (arrow(e.key, day)) e.preventDefault();
            }}
            onClick={() => choose(day, 0)}
          >
            {i + 1}
          </button>
        ))}
      </div>
      <div class="legend">
        <i /> Updates available
      </div>
    </Dialog>
  );
}
