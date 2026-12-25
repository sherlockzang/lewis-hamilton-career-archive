import { raceStatus } from './status.js';
import {
  byRace, circuits, eraTotals, honours, races, records, seasonStats, snapshot, teams, wins
} from './archive.js';
import { toHant } from './hant.js';
import { circuitZhNames, gpZhNames, teamZhNames } from './names.js';
import { countryCodes } from './flags.js';

export const POSTER_FORMATS = [
  { id: '3:4', width: 1080, height: 1440, label: ['3:4 Portrait', '3:4 竖版卡片'] },
  { id: '9:16', width: 1080, height: 1920, label: ['9:16 Story', '9:16 手机长图'] },
  { id: '1:1', width: 1080, height: 1080, label: ['1:1 Square', '1:1 社交方图'] }
];

export const POSTER_THEMES = [
  { id: 'broadsheet', label: ['Daylight', '通透战报'] },
  { id: 'noir', label: ['Pitch Noir', '黑白胶片'] },
  { id: 'club', label: ['Team Print', '车队专刊'] }
];

export const POSTER_PHOTOS = [
  { id: 'cover', file: 'hamilton-cover.webp', focusX: 0.7, cropY: 0.16, span: 0.6, credit: 'Lauren Hurley / No 10, OGL v3.0', label: ['Downing Street', '唐宁街 10 号'] },
  { id: 'ferrari', file: 'hamilton-ferrari.webp', focusX: 0.5, cropY: 0.48, span: 0.78, credit: 'Jen Ross, CC BY 4.0', label: ['Ferrari SF-25', '法拉利战车'] },
  { id: 'mercedes', file: 'hamilton-mercedes.webp', focusX: 0.5, cropY: 0.42, span: 0.78, credit: 'fuji.tim, CC BY-SA 2.0', label: ['Mercedes W13', '梅赛德斯 W13'] },
  { id: 'mclaren', file: 'hamilton-mclaren.webp', focusX: 0.5, cropY: 0.48, span: 0.8, credit: 'Mark McArdle, CC BY-SA 2.0', label: ['McLaren 2007', '迈凯伦新秀'] },
  { id: 'podium', file: 'hamilton-podium.webp', focusX: 0.5, cropY: 0.2, span: 0.68, credit: 'pedrik, CC BY 2.0', label: ['Podium Trophy', '高举奖杯'] }
];

const ERA_PHOTO = { mclaren: 'mclaren', mercedes: 'mercedes', ferrari: 'ferrari' };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const teamName = (id, zh) => (zh ? teamZhNames[id] : teams[id]?.name) ?? teams[id]?.name ?? id;
const gpName = (gp, zh) => (zh && gpZhNames[gp]) || gp;
const circuitName = (id, zh) => {
  const c = circuits[id];
  if (!c) return id;
  return zh ? (circuitZhNames[c.name] || c.zhName || c.shortName || c.name) : (c.shortName || c.name);
};
const eraOf = team => teams[team]?.era ?? 'mercedes';
const longDate = (date, zh) => {
  const [y, m, d] = date.split('-').map(Number);
  return zh ? `${y} 年 ${m} 月 ${d} 日` : `${d} ${MONTHS[m - 1]} ${y}`;
};
const list = (items, zh) => (zh ? items.join('、') : items.length > 1 ? `${items.slice(0, -1).join(', ')} and ${items.at(-1)}` : items[0] ?? '');
const groupBy = (rows, key) => rows.reduce((map, row) => map.set(key(row), [...(map.get(key(row)) ?? []), row]), new Map());
const sorted = (rows, cmp) => [...rows].sort(cmp);
const ptsText = val => val == null ? '0' : val.toLocaleString('en-GB', { maximumFractionDigits: 1 });

function winField() {
  const seasons = [...new Set(races.map(r => r.season))].sort();
  const bySeason = groupBy(sorted(wins, (a, b) => a.number - b.number), w => byRace[w.race]?.season);
  return seasons.map(yr => ({
    label: yr.slice(2),
    dots: (bySeason.get(yr) ?? []).map(w => ({ number: w.number, era: eraOf(byRace[w.race]?.team) }))
  }));
}

function careerPoster(zh) {
  const era = id => ({ era: id, value: eraTotals[id].wins, label: teamName(id, zh) });
  return {
    era: 'mercedes',
    photo: 'cover',
    hero: { value: String(snapshot.wins), unit: zh ? '胜' : 'wins' },
    title: zh
      ? `Lewis Hamilton，${snapshot.starts} 场 F1 正赛 · ${snapshot.titles} 座世界冠军`
      : `Lewis Hamilton in ${snapshot.starts} Grands Prix · ${snapshot.titles} World Titles`,
    graphic: { type: 'field', groups: winField(), counts: true, legend: ['mclaren', 'mercedes', 'ferrari'].map(era) },
    note: zh
      ? `${snapshot.poles} 个杆位 · ${snapshot.podiums} 次领奖台 · ${ptsText(snapshot.points)} 总积分`
      : `${snapshot.poles} poles · ${snapshot.podiums} podiums · ${ptsText(snapshot.points)} pts`,
    filename: `lewis-hamilton-career-${snapshot.date}.png`
  };
}

function racePoster(spec, zh) {
  const row = byRace[spec.raceId] ?? sorted(races, (a, b) => a.date.localeCompare(b.date)).at(-1);
  const pos = row.position != null ? `P${row.position}` : row.finishType === 'dsq' ? (zh ? '取消成绩' : 'DSQ') : (zh ? '退赛' : 'DNF');
  const grid = row.grid === 0 ? (zh ? '维修区' : 'PL') : row.grid != null ? `P${row.grid}` : '—';
  const badges = [
    row.pole ? (zh ? '杆位' : 'Pole') : null,
    row.fastestLap ? (zh ? '最快圈速' : 'Fastest Lap') : null,
    row.grandChelem ? (zh ? '大满贯' : 'Grand Chelem') : null
  ].filter(Boolean);
  const gp = gpName(row.gp, zh);
  const circ = circuitName(row.circuit, zh);
  const mate = row.chassis ? `${teamName(row.team, zh)} ${row.chassis}` : teamName(row.team, zh);
  const mark = records.find(r => r.race === row.id);
  const code = countryCodes[row.country];
  return {
    era: eraOf(row.team),
    photo: ERA_PHOTO[eraOf(row.team)],
    hero: { prefix: zh ? `第 ${row.round} 站` : `Rd ${row.round}`, value: pos, unit: zh ? `${ptsText(row.points)} 分` : `${ptsText(row.points)} pts` },
    title: zh ? `${row.season} ${gp}，${grid} 起步，${row.position != null ? '完赛 ' : ''}${pos}` : `${row.season} ${gp}, ${grid} to ${pos}`,
    detail: [longDate(row.date, zh), circ, mate, row.timeOrGap || raceStatus(row.dnfReason || row.status, (en, cn) => zh ? cn : en)].filter(Boolean).join(zh ? '，' : ', '),
    graphic: {
      type: 'scoreboard',
      sides: [
        {
          name: gp,
          score: pos,
          crest: code ? `flags/${code}.svg` : null,
          flag: Boolean(code),
          meta: [row.season + (zh ? ` 年第 ${row.round} 站` : ` Round ${row.round}`), circ].join(' · ')
        },
        {
          name: mate,
          score: ptsText(row.points),
          crest: null,
          flag: false,
          meta: [zh ? `发车 ${grid}` : `Grid ${grid}`, ...badges].join(' · ')
        }
      ],
      extra: row.win && row.winNumber ? (zh ? `生涯第 ${row.winNumber} 胜` : `Career Win #${row.winNumber}`) : ''
    },
    note: mark ? (zh ? mark.title[1] : mark.title[0]) : badges.join(' · '),
    filename: `lewis-hamilton-race-${row.id}.png`
  };
}

function winPoster(spec, zh) {
  const win = wins.find(w => w.number === spec.winNumber || w.id === spec.winId) ?? sorted(wins, (a, b) => a.number - b.number).at(-1);
  const row = byRace[win.race];
  const gp = gpName(row.gp, zh);
  const grid = row.grid === 0 ? (zh ? '维修区' : 'PL') : `P${row.grid}`;
  return {
    era: eraOf(row.team),
    photo: win.number === 106 ? 'ferrari' : ERA_PHOTO[eraOf(row.team)],
    hero: { prefix: zh ? '第' : 'Win', value: String(win.number), unit: zh ? '胜' : '' },
    title: zh
      ? `${row.season} ${gp}，${grid} 起步夺冠${win.margin ? `（${win.margin}）` : ''}`
      : `${row.season} ${gp}, ${grid} to P1${win.margin ? ` (${win.margin})` : ''}`,
    detail: [longDate(row.date, zh), circuitName(row.circuit, zh), teamName(row.team, zh), win.p2Driver ? (zh ? `亚军 ${win.p2Driver}` : `P2 ${win.p2Driver}`) : ''].filter(Boolean).join(zh ? '，' : ', '),
    graphic: { type: 'field', groups: winField(), focus: win.number },
    note: win.grandChelem
      ? (zh ? '大满贯胜利：杆位、全程领跑、最快圈速与冠军' : 'Grand Chelem: pole, led every lap, fastest lap and victory')
      : (row.pole ? (zh ? '杆位发车夺冠' : 'Victory from pole position') : ''),
    filename: `lewis-hamilton-win-${String(win.number).padStart(3, '0')}.png`
  };
}

function seasonPoster(spec, zh) {
  const id = spec.seasonId ?? '2020';
  const stat = seasonStats.find(s => s.season === id);
  const yrRaces = sorted(races.filter(r => r.season === id), (a, b) => a.date.localeCompare(b.date));
  const groups = yrRaces.map(r => ({
    label: String(r.round),
    dots: Array.from({ length: Math.max(0, Math.round(r.points / 5)) }, () => ({ era: eraOf(r.team) }))
  }));
  const wdc = stat?.championshipPos === 1
    ? (zh ? 'F1 世界车手总冠军' : 'World Drivers’ Champion')
    : stat?.championshipPos ? (zh ? `年度积分榜第 ${stat.championshipPos}` : `P${stat.championshipPos} in WDC`) : '';
  return {
    era: eraOf(stat?.team ?? 'mercedes'),
    photo: ERA_PHOTO[eraOf(stat?.team ?? 'mercedes')],
    hero: { value: ptsText(stat?.points ?? 0), unit: zh ? '分' : 'pts' },
    title: zh
      ? `${id} 赛季 · ${teamName(stat?.team, true)} ${stat?.chassis || ''} · ${stat?.wins ?? 0} 胜 ${stat?.poles ?? 0} 杆 ${stat?.podiums ?? 0} 台`
      : `${id} · ${teamName(stat?.team, false)} ${stat?.chassis || ''} · ${stat?.wins ?? 0} wins, ${stat?.poles ?? 0} poles, ${stat?.podiums ?? 0} podiums`,
    graphic: {
      type: 'tally',
      rows: [
        { era: eraOf(stat?.team), label: zh ? '分站冠军' : 'Wins', value: stat?.wins ?? 0 },
        { era: eraOf(stat?.team), label: zh ? '杆位' : 'Poles', value: stat?.poles ?? 0 },
        { era: eraOf(stat?.team), label: zh ? '领奖台' : 'Podiums', value: stat?.podiums ?? 0 }
      ]
    },
    detail: wdc,
    note: wdc,
    filename: `lewis-hamilton-season-${id}.png`
  };
}

function honoursPoster(zh) {
  const grouped = sorted([...groupBy(honours, row => row.title)].map(([title, rows]) => ({
    value: String(rows.length),
    label: zh ? (rows[0].zhTitle || title) : title,
    detail: rows.map(r => r.season).sort().slice(-3).join(zh ? '、' : ', '),
    era: rows[0].team ? eraOf(rows[0].team) : undefined
  })), (a, b) => Number(b.value) - Number(a.value));
  return {
    era: 'mercedes',
    photo: 'podium',
    hero: { value: String(snapshot.titles), unit: zh ? '冠' : 'titles' },
    title: zh
      ? `${snapshot.titles} 座世界冠军，共收录 ${honours.length} 项荣誉与勋章`
      : `${snapshot.titles} World Championships · ${honours.length} honours & royal orders`,
    graphic: { type: 'list', rows: grouped.slice(0, 7) },
    note: zh ? '2021 年受封 Knight Bachelor 爵士' : 'Knighted (Knight Bachelor) in 2021',
    filename: `lewis-hamilton-honours-${snapshot.date}.png`
  };
}

function recordsPoster(zh) {
  const marks = records.slice(0, 8);
  return {
    era: 'ferrari',
    photo: 'cover',
    hero: { value: String(records.length), unit: zh ? '项纪录' : 'records' },
    title: zh ? 'Lewis Hamilton 保持的 F1 历史纪录' : 'Formula One records held by Lewis Hamilton',
    graphic: {
      type: 'list',
      rows: marks.map(r => ({
        value: ptsText(r.value),
        label: zh ? r.title[1] : r.title[0],
        era: r.team ? eraOf(r.team) : undefined
      }))
    },
    note: zh ? '数据经 F1DB、FIA 与 OpenF1 核对' : 'Reconciled against F1DB, FIA & OpenF1',
    filename: `lewis-hamilton-records-${snapshot.date}.png`
  };
}

const convert = (value, key) => {
  if (['filename', 'crest', 'era', 'type', 'kind', 'photo'].includes(key)) return value;
  if (typeof value === 'string') return toHant(value);
  if (Array.isArray(value)) return value.map(item => convert(item));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([name, item]) => [name, convert(item, name)]));
  return value;
};

export function buildPosterPayload(spec = {}, locale = 'zh-CN') {
  const zh = String(locale).startsWith('zh');
  const hant = zh && !['zh', 'zh-CN'].includes(locale);
  const kind = spec?.kind ?? 'career';
  const payload = {
    kind,
    ...(kind === 'race' ? racePoster(spec, zh)
      : kind === 'win' ? winPoster(spec, zh)
        : kind === 'season' ? seasonPoster(spec, zh)
          : kind === 'honours' ? honoursPoster(zh)
            : kind === 'records' ? recordsPoster(zh)
              : careerPoster(zh)),
    source: zh ? `Lewis Hamilton Career Archive，数据截至 ${snapshot.date}` : `Lewis Hamilton Career Archive, data to ${snapshot.date}`
  };
  return { ...(hant ? convert(payload) : payload), zh, hant };
}

/* ---------- Look ---------- */

const LIGHT_DOTS = { mclaren: '#B84A00', mercedes: '#00756D', ferrari: '#C8102E' };
const LIGHT_ACCENT = { mclaren: '#B84A00', mercedes: '#006B63', ferrari: '#B91C1C' };
const THEMES = {
  broadsheet: era => ({ bg: '#F5F5F3', ink: '#161616', muted: '#50504C', line: '#D9D9D3', off: '#DEDED8', dots: LIGHT_DOTS, accent: LIGHT_ACCENT[era] || '#161616' }),
  noir: () => ({
    bg: '#0E0E0E', ink: '#F4F4F2', muted: '#ABABA8', line: 'rgba(244,244,242,0.22)', off: 'rgba(244,244,242,0.17)', accent: '#F4F4F2',
    dots: { mclaren: '#FB923C', mercedes: '#5EEAD4', ferrari: '#F87171' }
  }),
  club: era => ({
    ...({
      mclaren: { bg: '#F3ECE4', ink: '#2B1B10', muted: '#6F5849', line: '#DFCFC0', off: '#E2D4C6' },
      mercedes: { bg: '#E4EFEE', ink: '#0E2425', muted: '#446365', line: '#C4D7D5', off: '#CCDCD9' },
      ferrari: { bg: '#F1E5E6', ink: '#3B1218', muted: '#754F55', line: '#DCC4C7', off: '#E0CACE' }
    }[era] || { bg: '#E4EFEE', ink: '#0E2425', muted: '#446365', line: '#C4D7D5', off: '#CCDCD9' }),
    dots: LIGHT_DOTS, accent: LIGHT_ACCENT[era] || '#161616'
  })
};

const DISPLAY = '"Sofia Sans Extra Condensed", "IBM Plex Sans Condensed", sans-serif';
const textFont = hant => `"IBM Plex Sans", ${hant
  ? '"PingFang TC", "Noto Sans TC", "Microsoft JhengHei"'
  : '"PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei"'}, system-ui, sans-serif`;

const assetUrl = path => `${import.meta.env?.BASE_URL ?? '/'}${path}`;

function loadImage(url) {
  if (!url || typeof Image === 'undefined') return Promise.resolve(null);
  return new Promise(resolve => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = url;
  });
}

function makePen(ctx, pal, family) {
  const font = (size, weight = 400, face = family) => `${weight} ${size}px ${face}`;
  const width = (text, face) => { ctx.font = face; return ctx.measureText(text).width; };
  const write = (text, x, y, face, color, align = 'left') => {
    ctx.font = face; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
    ctx.fillText(text, x, y); ctx.textAlign = 'left';
  };
  const digitHeight = size => {
    ctx.font = font(size, 700, DISPLAY);
    return ctx.measureText('0').actualBoundingBoxAscent || size * 0.68;
  };
  const wrap = (text, face, max, lines = 2) => {
    ctx.font = face;
    const tokens = String(text).match(/[\u4e00-\u9fff][，。、；：）」]*|[^\u4e00-\u9fff\s]+\s*|\s+/g) ?? [];
    const out = [''];
    for (const token of tokens) {
      if (out.at(-1) && ctx.measureText((out.at(-1) + token).trimEnd()).width > max) out.push('');
      out[out.length - 1] += token;
    }
    const rows = out.map(row => row.trim()).filter(Boolean);
    if (rows.length <= lines) return rows;
    let last = rows[lines - 1];
    while (last.length > 1 && ctx.measureText(last + '…').width > max) last = last.slice(0, -1);
    return [...rows.slice(0, lines - 1), last + '…'];
  };
  const dot = (x, y, r, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };
  const rule = (x, y, w) => { ctx.fillStyle = pal.line; ctx.fillRect(x, y, w, 2); };
  return { ctx, pal, font, width, write, digitHeight, wrap, dot, rule };
}

function drawField(pen, graphic, box, s) {
  const { ctx, pal } = pen;
  const { groups, counts, legend, focus } = graphic;
  const labelFace = pen.font(Math.round(21 * s), 500);
  const legendH = legend ? 52 * s : 0;
  const axisH = 38 * s;
  const countSize = Math.round(28 * s);
  const countH = counts ? countSize + 4 * s : 6 * s;
  const area = box.h - legendH - axisH - countH;
  const most = Math.max(...groups.map(group => group.dots.length), 1);
  let across = 1, pitch = 0;
  for (let n = 1; n <= 6; n++) {
    const size = Math.min(box.w / (groups.length * n + (groups.length - 1) * 0.75), area / Math.ceil(most / n), 40 * s);
    if (size > pitch + 0.2) { pitch = size; across = n; }
  }
  const block = across * pitch;
  const step = groups.length > 1 ? Math.min((box.w - block) / (groups.length - 1), block * 2.5) : 0;
  const base = box.y + countH + area;
  const labelW = Math.max(...groups.map(group => pen.width(group.label, labelFace))) + 10 * s;
  const every = Math.max(1, Math.ceil(labelW / (step || labelW)));
  let ring = null;
  groups.forEach((group, index) => {
    const x = box.x + index * step;
    group.dots.forEach((item, i) => {
      const cx = x + (i % across + 0.5) * pitch;
      const cy = base - (Math.floor(i / across) + 0.5) * pitch;
      const later = focus != null && item.number > focus;
      ctx.globalAlpha = focus != null && item.number < focus ? 0.42 : 1;
      pen.dot(cx, cy, pitch * 0.39, later ? pal.off : pal.dots[item.era]);
      ctx.globalAlpha = 1;
      if (item.number === focus) ring = { cx, cy, color: pal.dots[item.era] };
    });
    if (!group.dots.length) pen.dot(x + block / 2, base - pitch / 2, pitch * 0.14, pal.off);
    if ((groups.length - 1 - index) % every === 0) {
      const half = pen.width(group.label, labelFace) / 2;
      const middle = Math.min(Math.max(x + block / 2, box.x + half), box.x + box.w - half);
      pen.write(group.label, middle, base + 28 * s, labelFace, pal.muted, 'center');
    }
    if (counts && group.dots.length) {
      const top = base - Math.ceil(group.dots.length / across) * pitch;
      pen.write(String(group.dots.length), x + block / 2, top - 7 * s, pen.font(countSize, 700, DISPLAY), pal.ink, 'center');
    }
  });
  if (ring) {
    const r = Math.max(pitch * 0.85, 11 * s);
    pen.dot(ring.cx, ring.cy, r + 5 * s, pal.bg);
    pen.dot(ring.cx, ring.cy, r, ring.color);
  }
  if (legend) {
    let x = box.x;
    const y = box.y + box.h - 6 * s;
    const face = pen.font(Math.round(25 * s), 500);
    for (const item of legend) {
      pen.dot(x + 9 * s, y - 9 * s, 9 * s, pal.dots[item.era]);
      const text = `${item.label} ${item.value}`;
      pen.write(text, x + 28 * s, y, face, pal.ink);
      x += 28 * s + pen.width(text, face) + 34 * s;
    }
  }
}

function drawTally(pen, graphic, box, s) {
  const { pal } = pen;
  const rowH = box.h / graphic.rows.length;
  const maxVal = Math.max(1, ...graphic.rows.map(row => row.value));
  const pitch = Math.min(box.w / maxVal, 30 * s);
  graphic.rows.forEach((row, index) => {
    const y = box.y + rowH * index + (rowH - 62 * s) / 2;
    pen.write(`${row.label} ${row.value}`, box.x, y + 24 * s, pen.font(Math.round(27 * s), 500), pal.ink);
    for (let i = 0; i < row.value; i++) pen.dot(box.x + (i + 0.5) * pitch, y + 50 * s, pitch * 0.39, pal.dots[row.era] || pal.accent);
  });
}

function drawList(pen, graphic, box, s) {
  const { pal } = pen;
  const rowH = Math.min(Math.max(box.h / graphic.rows.length, 58 * s), 86 * s);
  const rows = graphic.rows.slice(0, Math.max(1, Math.floor(box.h / rowH)));
  const size = Math.round(52 * s);
  const numberFace = pen.font(size, 700, DISPLAY);
  const indent = Math.max(...rows.map(row => pen.width(row.value, numberFace))) + 24 * s;
  const digit = pen.digitHeight(size);
  rows.forEach((row, index) => {
    const y = box.y + rowH * index;
    if (index) pen.rule(box.x, y, box.w);
    const mid = y + rowH / 2;
    pen.write(row.value, box.x, mid + digit / 2, numberFace, row.era ? pal.dots[row.era] : pal.accent);
    const detailFace = pen.font(Math.round(22 * s), 400);
    const detailW = row.detail ? pen.width(row.detail, detailFace) : 0;
    const labelFace = pen.font(Math.round(28 * s), 600);
    pen.write(pen.wrap(row.label, labelFace, box.w - indent - (detailW ? detailW + 24 * s : 0), 1)[0] ?? '', box.x + indent, mid + 10 * s, labelFace, pal.ink);
    if (detailW) pen.write(row.detail, box.x + box.w, mid + 9 * s, detailFace, pal.muted, 'right');
  });
}

function planScoreboard(pen, graphic, w, s, extra) {
  const scoreSize = Math.round(140 * s);
  const scoreFace = pen.font(scoreSize, 700, DISPLAY);
  const digit = pen.digitHeight(scoreSize);
  const scoreW = Math.max(...graphic.sides.map(side => pen.width(side.score, scoreFace)));
  const indent = 92 * s;
  const sides = graphic.sides.map(side => ({ ...side, h: Math.max(digit, 96 * s) + 38 * s + extra / 2 }));
  const extraH = graphic.extra ? 40 * s : 0;
  return {
    h: sides[0].h + sides[1].h + extraH,
    draw(x, y, images) {
      const { ctx, pal } = pen;
      sides.forEach((side, index) => {
        if (index) pen.rule(x, y, w);
        const mid = y + side.h / 2;
        const crest = images[index];
        const textX = crest ? x + indent : x;
        if (crest) {
          const boxW = 70 * s, boxH = 52 * s;
          ctx.drawImage(crest, x, mid - boxH / 2, boxW, boxH);
          ctx.strokeStyle = pal.line; ctx.lineWidth = 2; ctx.strokeRect(x + 1, mid - boxH / 2 + 1, boxW - 2, boxH - 2);
        }
        let size = 48;
        while (size > 30 && pen.width(side.name, pen.font(Math.round(size * s), 600)) > w - (crest ? indent : 0) - scoreW - 30 * s) size -= 2;
        pen.write(side.name, textX, mid - 6 * s, pen.font(Math.round(size * s), 600), pal.ink);
        if (side.meta) pen.write(side.meta, textX, mid + 30 * s, pen.font(Math.round(24 * s), 400), pal.muted);
        pen.write(side.score, x + w, mid + digit / 2, scoreFace, index === 0 ? pal.ink : pal.accent, 'right');
        y += side.h;
      });
      if (graphic.extra) pen.write(graphic.extra, x + w, y + 24 * s, pen.font(Math.round(26 * s), 600), pal.accent, 'right');
    }
  };
}

function planContent(pen, payload, w, s, graphicH) {
  const { pal } = pen;
  const board = payload.graphic.type === 'scoreboard' ? planScoreboard(pen, payload.graphic, w, s, graphicH) : null;
  const heroSize = Math.round(186 * s);
  const heroH = payload.hero ? pen.digitHeight(heroSize) : 0;
  const titleFace = pen.font(Math.round(33 * s), 600);
  const detailFace = pen.font(Math.round(26 * s), 400);
  const noteFace = pen.font(Math.round(27 * s), 600);
  const title = pen.wrap(payload.title, titleFace, w, 2);
  const detail = payload.detail ? pen.wrap(payload.detail, detailFace, w, 2) : [];
  const noteText = Array.isArray(payload.note) ? list(payload.note, payload.zh) : payload.note;
  const note = noteText ? pen.wrap(noteText, noteFace, w, 2) : [];
  const textH = title.length * 45 * s + detail.length * 38 * s;
  const noteH = note.length ? (20 + note.length * 36) * s : 0;
  const h = board ? board.h + 22 * s + textH + noteH : heroH + 26 * s + textH + 26 * s + graphicH + noteH;
  const drawText = (x, y) => {
    title.forEach((line, i) => pen.write(line, x, y + (i * 45 + 34) * s, titleFace, pal.ink));
    y += title.length * 45 * s;
    detail.forEach((line, i) => pen.write(line, x, y + (i * 38 + 28) * s, detailFace, pal.muted));
    return y + detail.length * 38 * s;
  };
  return {
    h,
    draw(x, y, images) {
      if (board) {
        board.draw(x, y, images);
        y = drawText(x, y + board.h + 22 * s);
      } else {
        const baseline = y + heroH;
        const unitFace = pen.font(Math.round(54 * s), 600);
        let cursor = x;
        if (payload.hero.prefix) { pen.write(payload.hero.prefix, cursor, baseline, unitFace, pal.ink); cursor += pen.width(payload.hero.prefix, unitFace) + 18 * s; }
        const face = pen.font(heroSize, 700, DISPLAY);
        pen.write(payload.hero.value, cursor, baseline, face, pal.ink);
        cursor += pen.width(payload.hero.value, face) + 18 * s;
        pen.write(payload.hero.unit, cursor, baseline, unitFace, pal.ink);
        y = drawText(x, baseline + 26 * s) + 26 * s;
        ({ field: drawField, tally: drawTally, list: drawList })[payload.graphic.type](pen, payload.graphic, { x, y, w, h: graphicH }, s);
        y += graphicH;
      }
      note.forEach((line, i) => pen.write(line, x, y + (48 + i * 36) * s, noteFace, pal.accent));
    }
  };
}

function drawPhoto(ctx, image, spec, box, mono) {
  const scale = Math.max(box.w / image.naturalWidth, box.h / image.naturalHeight);
  const w = image.naturalWidth * scale;
  const h = image.naturalHeight * scale;
  const left = Math.min(0, Math.max(box.w - w, box.w / 2 - w * spec.focusX));
  const top = (box.h - h) * spec.cropY;
  const layer = document.createElement('canvas');
  layer.width = Math.round(box.w);
  layer.height = Math.round(box.h);
  const pencil = layer.getContext('2d');
  pencil.imageSmoothingQuality = 'high';
  pencil.drawImage(image, left, top, w, h);
  if (mono) {
    const frame = pencil.getImageData(0, 0, layer.width, layer.height);
    const data = frame.data;
    let seed = 1337;
    for (let i = 0; i < data.length; i += 4) {
      const light = Math.min(1, Math.max(0, (0.34 * data[i] + 0.52 * data[i + 1] + 0.14 * data[i + 2]) / 255));
      const curve = light * 0.4 + light * light * (3 - 2 * light) * 0.6;
      seed = (seed * 16807) % 2147483647;
      data[i] = data[i + 1] = data[i + 2] = 8 + curve * 236 + (seed % 15) - 7;
    }
    pencil.putImageData(frame, 0, 0);
  }
  ctx.drawImage(layer, box.x, box.y);
}

const DISPLAY_SAMPLE = '0123456789–/';

export async function renderPosterCanvas(spec, options = {}, locale = 'zh-CN') {
  const format = POSTER_FORMATS.find(item => item.id === options.format) ?? POSTER_FORMATS[0];
  const theme = THEMES[options.theme] ? options.theme : 'broadsheet';
  const payload = buildPosterPayload(spec, locale);
  const pal = THEMES[theme](payload.era);
  const family = textFont(payload.hant);

  const board = payload.graphic.type === 'scoreboard';
  const auto = payload.photo ?? ERA_PHOTO[payload.era] ?? 'cover';
  const wanted = options.photoId && options.photoId !== 'auto' ? options.photoId : auto;
  const photoSpec = options.customPhotoUrl
    ? { url: options.customPhotoUrl, focusX: 0.5, cropY: 0.25, span: 0.5 }
    : options.showPhoto === false || options.photoId === 'none' ? null : POSTER_PHOTOS.find(photo => photo.id === wanted) ?? POSTER_PHOTOS[0];
  const crests = payload.graphic.sides?.map(side => side.crest && assetUrl(side.crest)) ?? [];
  const face = weight => document.fonts.load(`${weight} 30px "IBM Plex Sans"`, JSON.stringify(payload)).catch(() => null);
  const [photo, ...images] = await Promise.all([
    photoSpec && loadImage(photoSpec.url ?? assetUrl(`photos/${photoSpec.file}`)),
    ...crests.map(loadImage),
    document.fonts.load(`700 100px ${DISPLAY}`, DISPLAY_SAMPLE).catch(() => null), face(400), face(500), face(600)
  ]);

  const { width: W, height: H } = format;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const pen = makePen(ctx, pal, family);
  const s = format.id === '1:1' ? 0.84 : (format.id === '9:16' ? 1.18 : 1) * (board && !photo ? 1.12 : 1);
  const margin = Math.round(64 * (s > 1 ? 1 : s));
  const inner = W - margin * 2;
  const footH = 58 * s;

  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, W, H);

  const share = { field: 0.23, tally: 0.2, list: 0.31 }[payload.graphic.type] ?? 0;
  const chrome = 50 * s + footH + 22 * s;
  const tallest = photo ? W / photoSpec.span * photo.naturalHeight / photo.naturalWidth : 0;
  let graphicH = H * share;
  let plan = planContent(pen, payload, inner, s, graphicH);
  if (share) {
    const spare = H - chrome - plan.h - tallest;
    graphicH += photo ? Math.max(0, spare) : H - chrome - plan.h - 30 * s;
    plan = planContent(pen, payload, inner, s, graphicH);
  } else if (photo) {
    plan = planContent(pen, payload, inner, s, Math.min(Math.max(0, H - chrome - plan.h - tallest), 100 * s));
  }

  const footer = (y, color = pal.muted) => {
    const small = pen.font(Math.round(20 * Math.min(s, 1)), 400);
    const credit = photo && photoSpec.credit ? (payload.zh ? `${payload.hant ? '攝影' : '摄影'} ` : 'Photo ') + photoSpec.credit : '';
    const room = inner - (credit ? pen.width(credit, small) + 28 * s : 0);
    pen.write(pen.wrap(payload.source, small, room, 1)[0], margin, y, small, color);
    if (credit) pen.write(credit, W - margin, y, small, color, 'right');
  };

  const photoH = Math.round(H - chrome - plan.h);
  if (!photo) {
    plan.draw(margin, 72 * s + Math.max(0, (H - chrome - plan.h - 22 * s) / 2) * (share ? 0 : 1), images);
    footer(H - 40 * s);
  } else if (theme === 'club') {
    footer(48 * s);
    plan.draw(margin, 96 * s, images);
    drawPhoto(ctx, photo, photoSpec, { x: 0, y: H - photoH, w: W, h: photoH });
  } else if (theme === 'noir') {
    const reach = Math.round(Math.max(photoH, Math.min(Math.max(photoH + 170 * s, H * 0.62), tallest)));
    drawPhoto(ctx, photo, photoSpec, { x: 0, y: 0, w: W, h: reach }, true);
    const shade = ctx.createLinearGradient(0, Math.min(photoH - 260 * s, reach - 430 * s), 0, reach);
    shade.addColorStop(0, 'rgba(14,14,14,0)');
    shade.addColorStop(0.55, 'rgba(14,14,14,0.78)');
    shade.addColorStop(0.9, 'rgba(14,14,14,1)');
    shade.addColorStop(1, 'rgba(14,14,14,1)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, W, reach + 1);
    plan.draw(margin, photoH + 50 * s, images);
    footer(H - 40 * s);
  } else {
    drawPhoto(ctx, photo, photoSpec, { x: 0, y: 0, w: W, h: photoH });
    plan.draw(margin, photoH + 50 * s, images);
    footer(H - 40 * s);
  }
  return { canvas, payload };
}

export async function renderPosterBlob(spec, options = {}, locale = 'zh-CN') {
  const { canvas, payload } = await renderPosterCanvas(spec, options, locale);
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  return { blob, payload };
}
