import { shift, type Update, type Highlight } from './model.ts';

type EditionDay = { date: string; entries: Update[] };
export type Story = { date: string; entry: Update; item: Highlight; index: number };
export type Edition = {
  start: string;
  end: string;
  weekly: boolean;
  stories: Story[];
  count: number;
  warnings: Story[];
  versions: number;
};

export function weight({ item, index }: Story) {
  const { kind, text, tag } = item;
  let score = { New: 6, Improved: 3, Fixed: 4, Breaking: 6 }[kind];
  if (tag) score += 4;
  if (
    /\b(search|keyboard|shortcut|workspace|faster|drag|chat|offline|screen reader|voice|paste|mobile|messages?|review|compare|switch|attachments?)\b/i.test(
      text,
    )
  )
    score += 3;
  if (/\b(prevents?|no longer)\b.*\b(los[et]|crash|hang|stuck|disappear)/i.test(text)) score += 4;
  if (/\b(protocol|experimental|dependencies|config|extension|API)\b|[_{}]/i.test(text)) score -= 3;
  if (text.length > 135) score -= 2;
  if (/^(A new version is available|The release links to|Review the upstream)/.test(text)) score -= 20;
  return score - Math.min(index, 10) * 0.08;
}

// All prose comes from linked archive highlights. Select different projects
// before a second pick, skipping repeated stories across release and commit days.
export function edition(days: EditionDay[], end: string, weekly = false): Edition {
  const start = weekly ? shift(end, -6) : end;
  const pool: Story[] = [];
  let versions = 0;
  for (const { date, entries } of days) {
    if (date < start || date > end) continue;
    for (const entry of entries) {
      versions += entry.releases?.length ?? 0;
      entry.highlights.forEach((item, index) => pool.push({ date, entry, item, index }));
    }
  }
  const priorities = pool.map((story) => ({ story, score: weight(story) })).sort((a, b) => b.score - a.score);
  const stories: Story[] = [];
  const texts = new Set<string>();
  const represented = new Set<string>();
  const take = (story: Story) => {
    if (texts.has(story.item.text)) return;
    texts.add(story.item.text);
    stories.push(story);
    represented.add(story.entry.id);
  };
  const covered = new Set<string>();
  for (const { story, score } of priorities) {
    const tags = story.item.tags ?? [];
    if (score < 0 || represented.has(story.entry.id) || tags.some((tag) => covered.has(tag))) continue;
    take(story);
    tags.forEach((tag) => covered.add(tag));
    if (!weekly && stories.length === 5) break;
  }
  for (const { story, score } of priorities) {
    if (!weekly && stories.length === 5) break;
    if (score >= 0 && !represented.has(story.entry.id)) take(story);
  }
  for (const { story } of priorities) {
    if (stories.length >= (weekly ? Math.max(1, represented.size) : 5)) break;
    take(story);
  }
  const warnings = pool.filter((row) => row.item.kind === 'Breaking');
  return { start, end, weekly, stories, count: pool.length, warnings, versions };
}
