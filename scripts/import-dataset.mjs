import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { circuitZhNames } from '../src/names.js';
import { correctRace, correctVictory } from '../src/data/corrections.js';

const rawDir = '/Users/sherlockzang/.gemini/antigravity/scratch/hamilton-data-collection/output';
const outDir = resolve(new URL('../src/data', import.meta.url).pathname);

const loadRaw = async name => JSON.parse(await readFile(resolve(rawDir, name), 'utf8'));

const [rawRaces, rawWins, rawCircuits, rawSeasonStats, rawSources] = await Promise.all([
  loadRaw('races.json'),
  loadRaw('wins.json'),
  loadRaw('circuits.json'),
  loadRaw('seasonStats.json'),
  loadRaw('sources.json')
]);

const extraSources = Object.fromEntries(
  Object.entries(rawSources).map(([key, src]) => {
    const yearMatch = key.match(/^wiki(\d{4})$/);
    if (yearMatch) {
      const y = yearMatch[1];
      return [key, {
        ...src,
        scope: [`${y} Grand Prix calendar, qualifying, sprints and standings`, `${y} 赛季大奖赛赛程、排位、冲刺赛与年度积分榜`]
      }];
    }
    const zhScopes = {
      f1db: ['2007–2026 F1 race results, qualifying, grids, sprints, fastest laps & standings', '2007–2026 全量 F1 正赛、排位、发车、冲刺赛、最快圈速与积分榜主库'],
      openf1: ['2023–2026 official session results and sprint/starting-grid telemetry', '2023–2026 现代赛季官方分站赛果与冲刺赛/发车顺位交叉核验'],
      wikiHamilton: ['2007–2026 F1 career summary & biographical timeline', '2007–2026 生涯总表与官方生平经历'],
      wikiAchieve: ['106 Grand Prix wins, 209 podiums, 105 poles and major awards', '106 场分站胜场、209 次领奖台、105 杆位与重大奖项汇编'],
      wikiWinners: ['All-time Grand Prix win totals cross-check', 'F1 历史分站胜场榜单交叉核验'],
      wikiPoles: ['All-time Formula One pole position cross-check', 'F1 历史杆位榜单交叉核验'],
      wikiRecords: ['All-time Formula One driver records and prior benchmarks', 'F1 历史车手纪录与前纪录保持者对照']
    };
    return [key, {
      ...src,
      scope: zhScopes[key] || [Array.isArray(src.scope) ? src.scope.join('; ') : String(src.scope || ''), Array.isArray(src.scope) ? src.scope.join('；') : String(src.scope || '')]
    }];
  })
);

const circuits = Object.fromEntries(
  Object.entries(rawCircuits).map(([id, c]) => [
    id,
    {
      ...c,
      zhName: circuitZhNames[c.fullName] || circuitZhNames[c.name] || c.name
    }
  ])
);

const races = rawRaces.map(correctRace).map(r => {
  if (r.id === '2026-06-14-barcelona-catalunya' || r.id === '2026-11-01-mexico') {
    return { ...r, milestone: true };
  }
  return r;
});

const wins = rawWins.map(correctVictory).map(w => {
  if (w.number === 106) return { ...w, milestone: true };
  return w;
});

const seasonStats = rawSeasonStats.map(row => ({
  ...row,
  dnfs: races.filter(race => race.season === row.season && race.team === row.team && race.dnf).length
}));

await mkdir(outDir, { recursive: true });
await Promise.all([
  writeFile(resolve(outDir, 'races.json'), JSON.stringify(races, null, 2) + '\n'),
  writeFile(resolve(outDir, 'wins.json'), JSON.stringify(wins, null, 2) + '\n'),
  writeFile(resolve(outDir, 'circuits.json'), JSON.stringify(circuits, null, 2) + '\n'),
  writeFile(resolve(outDir, 'seasonStats.json'), JSON.stringify(seasonStats, null, 2) + '\n'),
  writeFile(resolve(outDir, 'extraSources.json'), JSON.stringify(extraSources, null, 2) + '\n')
]);

console.log(`Imported ${races.length} races, ${wins.length} wins, ${Object.keys(circuits).length} circuits, ${rawSeasonStats.length} seasons into src/data/`);
