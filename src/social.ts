import { GlobalFonts, createCanvas, loadImage, type Canvas, type SKRSContext2D } from '@napi-rs/canvas';
import type { summarize } from './wrapped';
import { base, logoPath } from './catalog';
import { displayDate, preview, type Entry, type Kind, type Project } from './model';

const font = 'node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2';
if (!GlobalFonts.registerFromPath(font, 'DM Sans'))
  throw new Error('Could not load DM Sans for share images');
const assets = new Map<string, ReturnType<typeof loadImage>>();
function asset(file: string) {
  if (!assets.has(file)) assets.set(file, loadImage('public/' + file));
  return assets.get(file)!;
}
function setFont(ctx: SKRSContext2D, weight: number, size: number, spacing = 0) {
  ctx.font = weight + ' ' + size + 'px "DM Sans"';
  ctx.letterSpacing = spacing + 'px';
}
function lines(ctx: SKRSContext2D, text: string, width: number, max: number) {
  const output: string[] = [];
  for (const word of text.split(/\s+/)) {
    const last = output.at(-1);
    if (last && ctx.measureText(last + ' ' + word).width <= width)
      output[output.length - 1] = last + ' ' + word;
    else if (output.length < max) output.push(word);
    else {
      output[max - 1] = last!.replace(/[,.:;!?]+$/, '') + '…';
      break;
    }
  }
  return output;
}
const palette: Record<Kind, [string, string]> = {
  New: ['#1b514b', '#8bffda'],
  Improved: ['#283f70', '#b0d3ff'],
  Fixed: ['#683f3a', '#ffcf91'],
  Breaking: ['#692846', '#ffc2da'],
};

async function nightScene(project?: Project) {
  const canvas = createCanvas(1200, 630);
  const ctx = canvas.getContext('2d');
  const logo = project && logoPath(project);
  const [manor, ghost, icon] = await Promise.all([
    asset('manor-night.png'),
    asset('courier.svg'),
    logo ? asset(logo.slice(base.length)) : undefined,
  ]);
  const sky = ctx.createLinearGradient(0, 0, 0, 630);
  sky.addColorStop(0, '#160f34');
  sky.addColorStop(0.7, '#382663');
  sky.addColorStop(1, '#64458c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1200, 630);
  const art = createCanvas(1200, 186);
  const scene = art.getContext('2d');
  scene.imageSmoothingEnabled = false;
  scene.drawImage(manor, 0, 0, 1200, 186);
  const fade = scene.createLinearGradient(0, 0, 0, 186);
  fade.addColorStop(0, 'transparent');
  fade.addColorStop(0.57, 'white');
  scene.globalCompositeOperation = 'destination-in';
  scene.fillStyle = fade;
  scene.fillRect(0, 0, 1200, 186);
  ctx.drawImage(art, 0, 444);
  for (let i = 1; i < 92; i++) {
    const x = (i * 311) % 1198,
      y = (i * i * 103) % 506;
    if (x > 45 && x < 1040 && y > 40 && y < 462) continue;
    ctx.fillStyle = i % 2 ? '#a693da' : '#ffeebb';
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.fillStyle = '#fff4ba';
  for (const [x, y] of [
    [935, 232],
    [1146, 199],
    [1091, 351],
    [915, 128],
  ]) {
    ctx.fillRect(x - 2, y - 10, 4, 20);
    ctx.fillRect(x - 9, y - 2, 18, 4);
    ctx.fillRect(x - 5, y - 5, 10, 10);
  }
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(ghost, 960, 142, 168, 168);
  ctx.imageSmoothingEnabled = true;
  return { canvas, ctx, icon };
}

async function png(canvas: Canvas) {
  const bytes = await canvas.encode('png');
  return new Response(new Uint8Array(bytes), { headers: { 'Content-Type': 'image/png' } });
}

export async function socialImage(project: Project, date?: string, entry?: Entry) {
  const { canvas, ctx, icon } = await nightScene(project);
  setFont(ctx, 820, 40, -1.8);
  ctx.fillStyle = '#f6f1ff';
  ctx.fillText('Patchgeist', 68, 82);
  setFont(ctx, 560, 31, -0.8);
  ctx.fillStyle = '#e3d8ff';
  ctx.textAlign = 'right';
  ctx.fillText(date ? displayDate(date) : 'Daily changelog', 1132, 82);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#544477';
  ctx.fillRect(68, 114, 1064, 2);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(68, 159, 100, 100, 23);
  ctx.clip();
  ctx.fillStyle = project.id === 'rune' ? '#112237' : '#faf7ff';
  ctx.fillRect(68, 159, 100, 100);
  if (icon) {
    const inset = project.id === 'rune' ? 16 : 0;
    ctx.imageSmoothingEnabled = project.id !== 'rune';
    ctx.drawImage(icon, 68 + inset, 159 + inset, 100 - 2 * inset, 100 - 2 * inset);
  } else {
    setFont(ctx, 800, 74);
    ctx.fillStyle = '#452976';
    ctx.fillText(project.name[0], 90, 236);
  }
  ctx.restore();
  let titleSize = 80;
  do {
    setFont(ctx, 810, titleSize, -titleSize * 0.05);
    titleSize -= 2;
  } while (ctx.measureText(project.name).width > 710 && titleSize > 30);
  ctx.fillStyle = '#fff';
  ctx.fillText(project.name, 195, 214, 710);
  setFont(ctx, 540, 28, -0.4);
  ctx.fillStyle = '#cbb8f8';
  const count = entry?.highlights.length;
  const byline = count
    ? count + (count === 1 ? ' change' : ' changes') + '  ·  ' + project.repo
    : project.repo;
  ctx.fillText(byline, 198, 258, 685);
  if (entry) {
    let y = 324;
    for (const row of preview(entry.highlights).slice(0, 2)) {
      const [fill, ink] = palette[row.kind];
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.roundRect(68, y - 25, 136, 41, 9);
      ctx.fill();
      setFont(ctx, 720, 24, -0.4);
      ctx.fillStyle = ink;
      ctx.textAlign = 'center';
      ctx.fillText(row.kind, 136, y + 4);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#fff';
      let size = 32;
      let words: string[];
      do {
        setFont(ctx, 520, size--, -0.45);
        words = lines(ctx, row.text, 796, 2);
      } while (words.at(-1)?.endsWith('…') && size >= 25);
      words.forEach((line, i) => ctx.fillText(line, 228, y + 6 + i * 39, 796));
      y += words.length * 39 + 27;
    }
  } else {
    setFont(ctx, 560, 40, -1);
    ctx.fillStyle = '#fff';
    lines(ctx, project.description, 850, 3).forEach((line, i) => ctx.fillText(line, 68, 340 + i * 51, 850));
  }
  return png(canvas);
}

export async function wrappedImage(
  year: string,
  range: string,
  stats: ReturnType<typeof summarize>,
  project?: Project,
) {
  const { canvas, ctx, icon } = await nightScene(project);
  setFont(ctx, 800, 40, -1.6);
  ctx.fillStyle = '#ffe9a5';
  ctx.fillText('Patchgeist Wrapped ' + year, 68, 85);
  setFont(ctx, 550, 28);
  ctx.fillStyle = '#e3d8ff';
  ctx.textAlign = 'right';
  ctx.fillText(range, 1132, 83);
  ctx.textAlign = 'left';
  if (icon) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(68, 139, 82, 82, 18);
    ctx.clip();
    const rune = project?.id === 'rune';
    ctx.fillStyle = rune ? '#112237' : '#faf7ff';
    ctx.fillRect(68, 139, 82, 82);
    if (rune) ctx.drawImage(icon, 80, 151, 58, 58);
    else ctx.drawImage(icon, 68, 139, 82, 82);
    ctx.restore();
  }
  ctx.fillStyle = 'white';
  setFont(ctx, 840, 90, -4);
  ctx.fillText(project?.name ?? 'The year in code', icon ? 174 : 68, 212, 730);
  const figures = [
    [stats.count, 'Highlights', '#8bffda'],
    [stats.releases, 'Stable releases', '#ffe9a5'],
    [stats.active, 'Active days', '#ffc2da'],
  ] as const;
  figures.forEach(([value, label, color], i) => {
    const x = 68 + i * 285;
    setFont(ctx, 820, 75, -3);
    ctx.fillStyle = color;
    ctx.fillText(value.toLocaleString('en-US'), x, 336, 265);
    setFont(ctx, 580, 28);
    ctx.fillStyle = '#f6f1ff';
    ctx.fillText(label, x, 376);
  });
  const peak = Math.max(...stats.months.map((m) => m.count));
  stats.months.forEach(({ count }, i) => {
    const height = count ? Math.max(1, Math.round((count / peak) * 78)) : 2;
    ctx.fillStyle = !count ? '#776398' : count === peak ? '#ffe9a5' : '#c6aaff';
    ctx.fillRect(68 + i * 49, 499 - height, 37, height);
  });
  setFont(ctx, 680, 28);
  ctx.fillStyle = 'white';
  ctx.fillText('patchgeist.com/wrapped', 68, 561);
  return png(canvas);
}
