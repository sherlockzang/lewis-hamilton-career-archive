import { byRace, circuits, competitions, races, seasonStats, teams, wins } from './archive.js';
import { toHans } from './hant.js';
import { circuitZhNames, gpZhNames, teamZhNames } from './names.js';

export const selected = (params, key) => (params.get(key) || '').split(',').filter(Boolean);
export const sum = (rows, key) => rows.reduce((total, row) => total + (row[key] ?? 0), 0);
export const total = (rows, key) => rows.length && rows.every(row => row[key] != null) ? sum(rows, key) : null;
export const normalise = value => toHans(String(value ?? '')).normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().trim();

export const aliases = [
  [/迈凯伦|麥拉倫|\bmcl\b/gi, 'mclaren'],
  [/梅赛德斯|奔驰|賓士|\bmer\b/gi, 'mercedes'],
  [/法拉利|跃马|\bfer\b/gi, 'ferrari'],
  [/银石/gi, 'silverstone'],
  [/蒙扎|蒙札/gi, 'monza'],
  [/铃鹿/gi, 'suzuka'],
  [/斯帕/gi, 'spa-francorchamps'],
  [/摩纳哥/gi, 'monaco'],
  [/英特拉格斯|圣保罗|巴西/gi, 'interlagos'],
  [/巴塞罗那|加泰罗尼亚|西班牙/gi, 'barcelona'],
  [/杆位/gi, 'pole'],
  [/分站冠军|冠军/gi, 'win'],
  [/领奖台/gi, 'podium'],
  [/最快圈速|最快圈/gi, 'fastest'],
  [/退赛/gi, 'dnf'],
  [/大满贯/gi, 'grand chelem'],
  [/冲刺赛/gi, 'sprint']
];

export const searchTerm = value => normalise(aliases.reduce((query, [rule, replacement]) => query.replace(rule, replacement), toHans(String(value || ''))));

// P1 is a finishing position. It must not match P10 or P12.
export const hasTerm = (text, word) => /^p\d{1,2}$/.test(word) ? text.split(/\s+/).includes(word) : text.includes(word);

export function winNumberQuery(value) {
  const text = normalise(value);
  const match = text.match(/^(?:(?:#|no\.?|win|第)\s*)?(\d{1,3})(?:\s*(?:胜|场胜利)|st|nd|rd|th)?$/);
  return Number(match?.[1]) || null;
}

export function circuitText(c) {
  return [c?.id, c?.name, c?.shortName, c?.fullName, c?.locality, c?.zhName, circuitZhNames[c?.name]].join(' ');
}

const indexedRaces = new WeakMap();
const carsBySeason = new Map(seasonStats.map(stat => [stat.season, stat]));
export const raceCar = row => carsBySeason.get(row.season);

// Round numbers come from the calendar, not the index in a driver's list of starts.
export const roundCode = row => 'R' + String(row.round).padStart(2, '0');
export function findRound(query) {
  const match = normalise(query).match(/^(\d{4})\s*(?:年|赛季)?\s*(?:r|rd\.?|round|第)\s*0?(\d{1,2})\s*(?:站|轮)?$/);
  if (match) return races.find(row => row.season === match[1] && +row.round === +match[2]) ?? null;
  return undefined;
}

export function weekendContext(row) {
  const starts = byDate.filter(r => r.season === row.season && r.round <= row.round);
  const atTrack = byDate.filter(r => r.circuit === row.circuit);
  return {
    car: raceCar(row), points: sum(starts, 'points'), startNo: starts.length,
    wins: starts.filter(r => r.win).length, podiums: starts.filter(r => r.podium).length,
    previous: atTrack[atTrack.findIndex(r => r.id === row.id) - 1]
  };
}

export const raceText = row => {
  if (indexedRaces.has(row)) return indexedRaces.get(row);
  const c = circuits[row.circuit];
  const text = normalise([
    row.gp, gpZhNames[row.gp],
    circuitText(c), row.country, row.teammate,
    teams[row.team]?.name, teamZhNames[row.team],
    row.chassis, row.date, row.season, row.code, roundCode(row), '第' + row.round + '站',
    row.grid === 0 ? 'pit lane 维修区发车' : '',
    row.finishType === 'dsq' ? 'dsq disqualified 取消成绩' : '',
    row.position != null ? 'p' + row.position : '',
    row.pole ? 'pole' : '',
    row.win ? 'win' : '',
    row.podium ? 'podium' : '',
    row.fastestLap ? 'fastest lap' : '',
    row.grandChelem ? 'grand chelem grand slam' : '',
    row.dnf ? 'dnf retired ' + (row.dnfReason || '') : '',
    hasSprint(row) ? 'sprint 冲刺赛' : ''
  ].join(' '));
  indexedRaces.set(row, text);
  return text;
};

export const raceFilters = ['q', 'team', 'season', 'circuit', 'country', 'tier', 'pole', 'fl', 'sprint', 'milestone', 'from', 'to'];
export const winFilters = [...raceFilters, 'gridBand', 'chelem'];

export function finishTier(row) {
  if (row.finishType === 'dns') return 'dns';
  if (row.finishType === 'dsq') return 'dsq';
  if (row.dnf) return 'dnf';
  if (row.win) return 'win';
  if (row.podium) return 'podium';
  if (row.gpPoints > 0) return 'points';
  return 'outside';
}

export function gridBand(grid) {
  if (grid == null) return 'unknown';
  if (grid === 0) return 'back';
  if (grid === 1) return 'pole';
  if (grid === 2) return 'front';
  if (grid <= 5) return 'top5';
  if (grid <= 10) return 'mid';
  return 'back';
}

export const milestoneRaces = new Set([
  ...wins.filter(w => w.milestone).map(w => w.race),
  ...races.filter(r => r.milestone).map(r => r.id)
]);

// A translated name can contain an alias, e.g. 银石赛道. Keep the whole name searchable.
export const matchesTokens = (text, query) => !query || query.split(/\s+/).every(token =>
  hasTerm(text, token) || hasTerm(text, searchTerm(token.replace(/(.+)赛道$/, '$1'))));

export function resultTiers(row) {
  const tiers = [];
  if (row.win) tiers.push('win');
  if (row.podium) tiers.push('podium');
  if ((row.gpPoints ?? row.points ?? 0) > 0) tiers.push('points');
  else if (row.classified && !row.dnf && row.finishType !== 'dsq') tiers.push('outside');
  if (row.dnf) tiers.push('dnf');
  if (['dsq', 'dns'].includes(row.finishType)) tiers.push(row.finishType);
  return tiers;
}

export function racePredicate(row, params) {
  const query = normalise(params.get('q'));
  const round = query ? findRound(query) : undefined;
  if (round !== undefined && round?.id !== row.id) return false;
  const roundOnly = query.match(/^(?:r|rd\.?|round|第)\s*0?(\d{1,2})\s*(?:站|轮)?$/);
  if (roundOnly && Number(roundOnly[1]) !== row.round) return false;
  const choices = key => selected(params, key);
  const includes = (key, value) => !choices(key).length || choices(key).includes(String(value));
  const tierChoices = choices('tier');
  const tierMatch = !tierChoices.length || resultTiers(row).some(tier => tierChoices.includes(tier));
  const sprintChoices = choices('sprint');
  const sprintMatch = !sprintChoices.length || sprintChoices.some(s => {
    if (s === '1') return hasSprint(row);
    if (s === 'win') return row.sprintPosition === 1;
    if (s === 'points') return (row.sprintPoints ?? 0) > 0;
    return false;
  });

  return (round != null || !!roundOnly || matchesTokens(raceText(row), query)) &&
    (!choices('team').length || choices('team').includes(row.team)) &&
    ['season', 'circuit', 'country'].every(key => includes(key, row[key])) &&
    tierMatch &&
    sprintMatch &&
    includes('pole', +(Boolean(row.pole))) &&
    includes('fl', +(Boolean(row.fastestLap))) &&
    includes('milestone', +milestoneRaces.has(row.id)) &&
    (!params.get('from') || row.date >= params.get('from')) &&
    (!params.get('to') || row.date <= params.get('to'));
}

export function winPredicate(row, params) {
  const query = normalise(params.get('q'));
  const number = winNumberQuery(query);
  if (number && row.number !== number) return false;
  const raceParams = new URLSearchParams(params);
  raceParams.delete('q');
  const race = byRace[row.race];
  if (!race) return false;
  const band = gridBand(race.grid);
  const chelemOk = !selected(params, 'chelem').length || selected(params, 'chelem').includes(String(+(Boolean(row.grandChelem || race.grandChelem))));
  const bandOk = !selected(params, 'gridBand').length || selected(params, 'gridBand').includes(band);
  return racePredicate(race, raceParams) && chelemOk && bandOk &&
    (number !== null || matchesTokens([raceText(race), row.id, normalise(row.p2Driver)].join(' '), query));
}

export function sortRows(rows, rule, columns) {
  const ordering = (rule || '').split(',').slice(0, 2).map(part => [columns[part.replace(/^-/, '')], part.startsWith('-') ? -1 : 1]).filter(([field]) => field);
  return rows.toSorted((a, b) => {
    for (const [value, direction] of ordering) {
      const first = value(a);
      const second = value(b);
      if (first == null || second == null) {
        if (first == null && second != null) return 1;
        if (second == null && first != null) return -1;
        continue;
      }
      const diff = typeof first === 'number' ? first - second : String(first).localeCompare(String(second), undefined, { numeric: true });
      if (diff) return diff * direction;
    }
    return 0;
  });
}

export function paginate(rows, params) {
  const per = [10, 25, 50, 100].includes(Number(params.get('per'))) ? Number(params.get('per')) : 25;
  const max = Math.max(1, Math.ceil(rows.length / per));
  const page = Math.max(1, Math.min(max, Math.floor(Number(params.get('page'))) || 1));
  const start = (page - 1) * per;
  return { rows: rows.slice(start, start + per), page, max, start, per, count: rows.length };
}

function comparePositions(rows, positions) {
  let ahead = 0;
  let behind = 0;
  for (const row of rows) {
    const [hamilton, teammate] = positions(row);
    if (hamilton == null || teammate == null) continue;
    if (hamilton < teammate) ahead++;
    if (hamilton > teammate) behind++;
  }
  return ahead + behind ? `${ahead}–${behind}` : null;
}

const gridRank = position => position === 0 ? Infinity : position;

// Only compare a numbered grid slot with a finish. A driver may retire yet still be classified.
export function gridChange(row) {
  if (!(row.grid > 0 && row.position > 0) || row.dnf || ['dns', 'dsq', 'dnf'].includes(row.finishType)) return null;
  return row.grid - row.position;
}

export const hasSprint = row => row.sprintGrid != null || row.sprintPosition != null || !!row.sprintPositionText;

export function teammateHeadToHead(rows) {
  return {
    qualifying: comparePositions(rows, row => [row.qualifying, row.teammateQualifying]),
    grid: comparePositions(rows, row => [gridRank(row.grid), gridRank(row.teammateGrid)]),
    finish: comparePositions(
      rows.filter(row => !row.dnf && !row.teammateClassifiedRetirement),
      row => [row.position, row.teammatePosition]
    )
  };
}

export function raceTotals(rows) {
  const starts = rows.filter(r => r.finishType !== 'dns').length;
  const winsCount = rows.filter(r => r.win).length;
  const podiums = rows.filter(r => r.podium).length;
  const poles = rows.filter(r => r.pole).length;
  const fastestLaps = rows.filter(r => r.fastestLap).length;
  const dnfs = rows.filter(r => r.dnf).length;
  const dsqs = rows.filter(r => r.finishType === 'dsq').length;
  const points = sum(rows, 'points');
  const finRows = rows.filter(r => r.position != null);
  const gridRows = rows.filter(r => r.grid != null && r.grid > 0);
  return {
    entries: rows.length,
    starts,
    wins: winsCount,
    podiums,
    poles,
    fastestLaps,
    dnfs,
    dsqs,
    points,
    ppr: starts > 0 ? points / starts : null,
    winRate: starts > 0 ? (winsCount / starts) * 100 : null,
    podiumRate: starts > 0 ? (podiums / starts) * 100 : null,
    avgFinish: finRows.length ? sum(finRows, 'position') / finRows.length : null,
    avgGrid: gridRows.length ? sum(gridRows, 'grid') / gridRows.length : null
  };
}

export const raceSources = rows => [...new Set(rows.flatMap(row => row.sources || []))];
export const byDate = races.toSorted((a, b) => a.date.localeCompare(b.date) || (a.round ?? 0) - (b.round ?? 0));
export const racePath = row => '/races/' + row.id;
export const winPath = row => '/wins/' + (row.number ?? `entry-${row.id}`);
export const circuitPath = id => '/circuits/' + id;
export const seasonPath = id => '/seasons/' + id;
export const scoped = (path, key, value) => path + '?' + new URLSearchParams({ [key]: value });

export function csv(rows, state = '', dataThrough = '') {
  const safe = value => {
    if (value == null) return '';
    const str = String(value);
    const content = typeof value === 'string' && /^[=+@\-\t\r]/.test(str) ? "'" + str : str;
    return '"' + content.replaceAll('"', '""') + '"';
  };
  const fields = [...new Set(rows.flatMap(Object.keys))];
  const meta = '# Lewis Hamilton Career Archive | selected records | exported ' + new Date().toISOString() + ' | data_through: ' + dataThrough + ' | query: ' + state.replace(/[\r\n]/g, ' ');
  return '\ufeff' + [meta, fields.join(','), ...rows.map(row => fields.map(key => safe(row[key])).join(','))].join('\r\n');
}
