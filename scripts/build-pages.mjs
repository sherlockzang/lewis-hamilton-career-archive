import { spawnSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  byCode, byRace, circuits, eraTotals, honours, races, records, seasonStats, snapshot, teams, wins
} from '../src/archive.js';
import { circuitZhNames, gpZhNames, teamZhNames } from '../src/names.js';

const repository = process.argv[2] || 'lewis-hamilton-career-archive';
if (!/^[a-z0-9][a-z0-9.-]*$/i.test(repository)) throw new Error('Pass the GitHub repository name.');
const base = repository.endsWith('.github.io') ? '/' : '/' + repository + '/';
const root = fileURLToPath(new URL('../', import.meta.url));
const build = spawnSync('npm', ['run', 'build', '--', '--base', base], { cwd: root, stdio: 'inherit' });
if (build.error) throw build.error;
if (build.status !== 0) process.exit(build.status || 1);

const output = join(root, 'dist');
const template = await readFile(join(output, 'index.html'), 'utf8');
const siteOrigin = 'https://sherlockzang.github.io';
const sitePrefix = siteOrigin + base.replace(/\/$/, '');
const defaultImage = `${siteOrigin}${base}photos/hamilton-cover.webp`;
const brand = 'Lewis Hamilton Career Archive';
const defaultDesc = `An independent trilingual F1 archive of Sir Lewis Hamilton’s career (2007–2026): ${races.length} starts, ${wins.length} wins, ${snapshot.poles} poles, ${snapshot.podiums} podiums and 7 World Championships.`;

const escapeHtml = value => String(value ?? '')
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;');

const photo = name => `${base}photos/${name}.webp`;
const heroPreload = [
  ['(max-width: 47.99rem)', `${photo('hamilton-cover-mobile-small')} 640w, ${photo('hamilton-cover-mobile')} 1080w`, '100vw'],
  ['(min-width: 48rem)', `${photo('hamilton-cover-small')} 660w, ${photo('hamilton-cover')} 1320w`, '(max-width: 48rem) 100vw, 50vw']
].map(([media, srcset, sizes]) =>
  `<link rel="preload" as="image" type="image/webp" fetchpriority="high" media="${media}" imagesrcset="${srcset}" imagesizes="${sizes}">`
).join('\n    ');

const teamImage = {
  mclaren: siteOrigin + photo('hamilton-mclaren'),
  mercedes: siteOrigin + photo('hamilton-mercedes'),
  ferrari: siteOrigin + photo('hamilton-ferrari')
};

const staticMeta = {
  '/': { title: brand, description: defaultDesc },
  '/journey': { title: `The Road Here · 来时路 · ${brand}`, description: `1985–2026：从斯蒂夫尼奇卡丁车起点到七座世界冠军、${wins.length} 胜与法拉利新篇。` },
  '/honours': { title: `Honours · 荣誉 · ${brand}`, description: `7 座 F1 世界冠军、Knight Bachelor 爵士封号及全部 ${honours.length} 项荣誉与勋章。` },
  '/records': { title: `Records · 纪录 · ${brand}`, description: `${records.length} 项 F1 历史纪录与里程碑、胜场阶梯及大满贯档案。` },
  '/races': { title: `Races · 比赛 · ${brand}`, description: `2007–2026 全部 ${races.length} 场 F1 正赛的排位、发车、完赛与积分记录。` },
  '/wins': { title: `Wins · 胜场 · ${brand}`, description: `全部 ${wins.length} 场 F1 分站冠军逐场编号记录。` },
  '/seasons': { title: `Seasons · 赛季 · ${brand}`, description: '20 个完整 F1 赛季的积分榜、胜场、杆位、领奖台与队友对比。' },
  '/seasons/compare': { title: `Season Comparison · 赛季比较 · ${brand}`, description: '并列比较最多三个 F1 赛季的表现与效率。' },
  '/circuits': { title: `Circuits · 赛道 · ${brand}`, description: `征战过的 ${Object.keys(circuits).length} 条 F1 赛道的出场、胜场与杆位统计。` },
  '/lab': { title: `Analytics Lab · 数据分析 · ${brand}`, description: '自定义筛选与图表分析平台，支持导出 PNG/SVG/CSV。' },
  '/timeline': { title: `Timeline · 时间线 · ${brand}`, description: '1985 年至今的关键节点、转会、退赛与里程碑。' },
  '/career': { title: `Constructors · 车队 · ${brand}`, description: '迈凯伦、梅赛德斯与法拉利三段车队生涯总览。' },
  '/career/mclaren': { title: `McLaren · 迈凯伦 · ${brand}`, description: `迈凯伦时期（2007–2012）：${eraTotals.mclaren.starts} 场 ${eraTotals.mclaren.wins} 胜 1 冠。`, image: teamImage.mclaren },
  '/career/mercedes': { title: `Mercedes · 梅赛德斯 · ${brand}`, description: `梅赛德斯时期（2013–2024）：${eraTotals.mercedes.starts} 场 ${eraTotals.mercedes.wins} 胜 6 冠。`, image: teamImage.mercedes },
  '/career/ferrari': { title: `Ferrari · 法拉利 · ${brand}`, description: `法拉利时期（2025–2026）：${eraTotals.ferrari.starts} 场 ${eraTotals.ferrari.wins} 胜 ${eraTotals.ferrari.poles} 杆。`, image: teamImage.ferrari },
  '/data': { title: `Data · 数据说明 · ${brand}`, description: defaultDesc },
  '/data/coverage': { title: `Coverage · 收录情况 · ${brand}`, description: defaultDesc },
  '/data/sources': { title: `Sources · 数据来源 · ${brand}`, description: defaultDesc },
  '/data/issues': { title: `Conflicts & Gaps · 数据差异 · ${brand}`, description: defaultDesc },
  '/data/changelog': { title: `Changelog · 更新记录 · ${brand}`, description: defaultDesc },
  '/data/methodology': { title: `Methodology · 统计说明 · ${brand}`, description: defaultDesc },
  '/sources': { title: `Sources · 数据来源 · ${brand}`, description: defaultDesc },
  '/about': { title: `About · 关于本站 · ${brand}`, description: defaultDesc },
  '/stats': { title: `Seasons · 赛季 · ${brand}`, description: defaultDesc }
};

function metaFor(route) {
  if (staticMeta[route]) return staticMeta[route];
  const [, section, id] = route.split('/');
  if (section === 'races' && id) {
    const r = byRace[id] || byCode[id];
    if (r) {
      return {
        title: `${r.season} ${r.gp} · ${brand}`,
        image: teamImage[r.team],
        description: `${r.date} ${gpZhNames[r.gp] || r.gp}（${teamZhNames[r.team] || teams[r.team]?.name}）：发车 P${r.grid ?? '—'}，完赛 ${r.positionText}，积分 ${r.points}。`
      };
    }
  }
  if (section === 'wins' && id) {
    const w = wins.find(item => String(item.number) === id || `entry-${item.id}` === id);
    if (w) {
      const r = byRace[w.race];
      return {
        title: `Win #${w.number} · ${r?.season} ${r?.gp} · ${brand}`,
        image: teamImage[r?.team],
        description: `Lewis Hamilton 生涯第 ${w.number} 胜：${r?.date} ${gpZhNames[r?.gp] || r?.gp}，代表${teamZhNames[r?.team] || r?.team}。`
      };
    }
  }
  if (section === 'circuits' && id && circuits[id]) {
    const c = circuits[id];
    return {
      title: `${c.shortName || c.name} · ${brand}`,
      description: `${circuitZhNames[c.name] || c.zhName || c.name} 历史战绩与历次参赛记录。`
    };
  }
  if (section === 'seasons' && id) {
    const s = seasonStats.find(item => item.season === id);
    if (s) {
      return {
        title: `${id} Season · ${brand}`,
        image: teamImage[s.team],
        description: `${id} 赛季（${teamZhNames[s.team] || teams[s.team]?.name}）：${s.starts} 场 ${s.wins} 胜 ${s.poles} 杆 ${s.points} 分，年度第 ${s.championshipPos}。`
      };
    }
  }
  if (section === 'records' && id) {
    const rec = records.find(item => item.id === id);
    if (rec) return { title: `${rec.title[0]} · ${brand}`, image: teamImage[rec.team], description: `${rec.detail[1]} ${rec.detail[0]}` };
  }
  return staticMeta['/'];
}

const publicUrl = route => route === '/' ? `${siteOrigin}${base}` : `${sitePrefix}${route}/`;
const canonicalRoute = route => {
  const [, section, id] = route.split('/');
  return section === 'races' && byCode[id] ? `/races/${byCode[id].id}` : route;
};

function renderHtml(route) {
  const { title, description, image = defaultImage } = metaFor(route);
  const canonical = publicUrl(canonicalRoute(route));
  const ogTags = [
    `<link rel="canonical" href="${escapeHtml(canonical)}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="${escapeHtml(brand)}">`,
    `<meta property="og:title" content="${escapeHtml(title)}">`,
    `<meta property="og:description" content="${escapeHtml(description)}">`,
    `<meta property="og:url" content="${escapeHtml(canonical)}">`,
    `<meta property="og:image" content="${escapeHtml(image)}">`,
    `<meta name="twitter:card" content="summary_large_image">`
  ].join('\n    ');

  return template
    .replace(/<title>[\s\S]*?<\/title>/, `${route === '/' ? heroPreload + '\n    ' : ''}<title>${escapeHtml(title)}</title>`)
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${escapeHtml(description)}">`)
    .replace('</head>', `    ${ogTags}\n  </head>`);
}

const routes = new Set([
  '/journey', '/timeline', '/races', '/wins', '/career', '/career/mclaren', '/career/mercedes', '/career/ferrari',
  '/seasons', '/seasons/compare', '/stats', '/circuits', '/lab', '/honours', '/records',
  '/data', '/data/coverage', '/data/sources', '/data/issues', '/data/changelog', '/data/methodology', '/sources', '/about',
  ...races.map(row => '/races/' + row.id),
  ...races.map(row => '/races/' + row.code),
  ...wins.map(w => '/wins/' + w.number),
  ...Object.keys(circuits).map(id => '/circuits/' + id),
  ...records.map(row => '/records/' + row.id),
  ...[...seasonStats, ...races].map(row => '/seasons/' + row.season)
]);

await writeFile(join(output, 'index.html'), renderHtml('/'));
await Promise.all([...routes].map(async route => {
  if (!/^\/[a-z\d-]+(?:\/[a-z\d-]+)*$/i.test(route)) throw new Error('Invalid archive route: ' + route);
  const folder = join(output, route.slice(1));
  await mkdir(folder, { recursive: true });
  await writeFile(join(folder, 'index.html'), renderHtml(route));
}));
await writeFile(join(output, '404.html'), renderHtml('/'));
await writeFile(join(output, '.nojekyll'), '');
console.log(`Prepared ${routes.size + 1} Pages entry points at ${base}`);
