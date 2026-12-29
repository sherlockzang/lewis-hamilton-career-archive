import assert from 'node:assert/strict';
import test from 'node:test';
import { byCode, byRace, chapters, circuits, eraTotals, honours, issues, races, records, reviewed, seasonStats, snapshot, sources, teams, timeline, wins } from '../src/archive.js';
import { csv, findRound, finishTier, gridBand, gridChange, hasSprint, paginate, racePredicate, raceTotals, searchTerm, sortRows, teammateHeadToHead, weekendContext, winPredicate } from '../src/model.js';
import { toHans, toHant } from '../src/hant.js';
import { buildPosterPayload } from '../src/poster.js';

function unique(rows, key) {
  assert.equal(new Set(rows.map(row => row[key])).size, rows.length, 'Duplicate ' + key);
}

function iso(date) {
  assert.match(date, /^\d{4}(?:-\d{2}(?:-\d{2})?)?$/);
  if (date.length === 10) assert.equal(new Date(date + 'T00:00:00Z').toISOString().slice(0, 10), date);
}

function refs(row) {
  assert.ok(row.sources?.length, 'Missing sources on ' + row.id);
  row.sources.forEach(id => assert.ok(Object.hasOwn(sources, id), 'Unknown source ' + id + ' on ' + row.id));
}

const nonNegative = (row, keys) => keys.forEach(key => {
  if (row[key] != null) assert.ok(Number.isFinite(row[key]) && row[key] >= 0, key + ' in ' + row.id);
});

test('all structured records resolve, are unique and use valid sources and nonnegative fields', () => {
  unique(races, 'id');
  unique(races, 'code');
  unique(wins, 'id');
  unique(wins, 'number');
  for (const items of [records, timeline, honours, seasonStats, issues]) unique(items, 'id');
  iso(reviewed);
  for (const source of Object.values(sources)) {
    assert.equal(new URL(source.url).protocol, 'https:');
    iso(source.checked);
  }
  for (const row of [...races, ...wins, ...records, ...timeline, ...honours, ...seasonStats]) {
    refs(row);
    if (row.date) iso(row.date);
    if (row.team) assert.ok(Object.hasOwn(teams, row.team), 'Unknown team ' + row.team);
    if (row.circuit) assert.ok(Object.hasOwn(circuits, row.circuit), 'Unknown circuit ' + row.circuit);
    if (row.race) assert.ok(Object.hasOwn(byRace, row.race), 'Unknown race ' + row.race);
    nonNegative(row, ['round', 'grid', 'qualifying', 'position', 'gpPoints', 'sprintPoints', 'points', 'laps', 'raceLaps', 'starts', 'wins', 'poles', 'podiums', 'fastestLaps', 'dnfs', 'number']);
  }
});

test('full career ledger matches reconciled 2007-2026 complete 23-round F1 totals and edge cases', () => {
  assert.equal(races.length, 403);
  assert.equal(races.filter(r => r.finishType !== 'dns').length, snapshot.starts);
  assert.equal(wins.length, 106);
  assert.equal(wins.length, snapshot.wins);
  assert.equal(races.filter(r => r.win).length, wins.length);
  assert.equal(races.filter(r => r.pole).length, snapshot.poles);
  assert.equal(races.filter(r => r.podium).length, snapshot.podiums);
  assert.equal(races.filter(r => r.fastestLap).length, snapshot.fastestLaps);
  assert.equal(wins.filter(w => w.grandChelem).length, snapshot.grandChelems);

  // Every win maps bijectively to a winning race
  for (let i = 0; i < wins.length; i++) {
    const w = wins[i];
    const r = byRace[w.race];
    assert.ok(r, w.id);
    assert.equal(r.win, true, w.race);
    assert.equal(r.winNumber, w.number, w.race);
    assert.equal(byCode[r.code].id, r.id);
  }

  // Points reconciliation across races, seasons and constructor eras
  const racePoints = races.reduce((sum, r) => sum + r.points, 0);
  const seasonPoints = seasonStats.reduce((sum, s) => sum + s.points, 0);
  const eraPoints = chapters.reduce((sum, ch) => sum + eraTotals[ch.id].points, 0);
  assert.equal(racePoints, 5301.5);
  assert.equal(seasonPoints, 5301.5);
  assert.equal(eraPoints, 5301.5);
  assert.equal(chapters.reduce((sum, ch) => sum + eraTotals[ch.id].starts, 0), races.length);
  assert.equal(chapters.reduce((sum, ch) => sum + eraTotals[ch.id].wins, 0), wins.length);

  // Specific FIA rulings and calendar quirks
  const spain2012 = byRace['2012-05-13-spain'];
  assert.equal(spain2012.qualifying, null);
  assert.equal(spain2012.grid, 24);
  assert.equal(spain2012.pole, false);

  const spa2021 = byRace['2021-08-29-belgium'];
  assert.equal(spa2021.gpPoints, 7.5);

  for (const dsqId of ['2009-03-29-australia', '2023-10-22-united-states', '2025-03-23-china']) {
    const r = byRace[dsqId];
    assert.equal(r.finishType, 'dsq');
    assert.equal(r.position, null);
    assert.equal(r.gpPoints, 0);
  }
  assert.equal(byRace['2023-10-22-united-states'].sprintPoints, 7);
  assert.equal(byRace['2025-03-23-china'].sprintPosition, 1);
  assert.equal(byRace['2025-03-23-china'].sprintPoints, 8);

  assert.equal(races.filter(r => r.season === '2020').length, 16);
  const bahrain2026 = byRace['2026-10-04-bahrain'];
  assert.equal(bahrain2026.circuit, 'sepang');
  assert.equal(bahrain2026.country, 'malaysia');
  const mexico2026 = byRace['2026-11-01-mexico'];
  assert.equal(mexico2026.pole, true);
  assert.equal(mexico2026.position, 2);
  assert.equal(byRace['2026-11-29-qatar'].position, 6);
  assert.equal(byRace['2026-12-06-abu-dhabi'].position, 6);
  assert.equal(races.filter(r => r.season === '2026').length, 23);
  assert.equal(seasonStats.find(s => s.season === '2026').status, 'complete');
  assert.equal(seasonStats.find(s => s.season === '2026').championshipPos, 5);
  assert.equal(honours.some(h => h.id === 'wdc-2026-p3'), false);
});

test('classified retirements retain their official position and count consistently', () => {
  for (const [id, position] of [
    ['2009-09-13-italy', 12],
    ['2010-05-09-spain', 14],
    ['2012-06-24-europe', 19],
    ['2022-11-20-abu-dhabi', 18]
  ]) {
    const row = byRace[id];
    assert.equal(row.position, position);
    assert.equal(row.classified, true);
    assert.equal(row.dnf, true);
    assert.ok(racePredicate(row, new URLSearchParams('tier=dnf')));
    assert.ok(!racePredicate(row, new URLSearchParams('tier=outside')));
  }
  assert.equal(raceTotals(races).dnfs, 35);
  assert.equal(snapshot.dnfs, 35);
  for (const row of seasonStats) {
    const totals = raceTotals(races.filter(race => race.season === row.season));
    assert.equal(row.dnfs, totals.dnfs, row.season);
    assert.equal(row.dsqs, totals.dsqs, row.season);
  }
  for (const [id, era] of Object.entries(eraTotals)) {
    assert.equal(era.dnfs, raceTotals(races.filter(race => race.team === id)).dnfs);
  }
  assert.equal(wins.find(win => win.number === 105).margin, '+0.647');
});

test('teammate comparisons use the same session for each driver', () => {
  assert.deepEqual(teammateHeadToHead(races.filter(row => row.teammate === 'Heikki Kovalainen')), {
    qualifying: '26–9', grid: '25–10', finish: '15–7'
  });
  const pitLane = byRace['2014-07-27-hungary'];
  assert.equal(teammateHeadToHead([pitLane]).grid, '0–1');
  assert.equal(teammateHeadToHead([byRace['2009-09-13-italy']]).finish, null);
  assert.equal(teammateHeadToHead([byRace['2008-09-07-belgium']]).finish, null);
});

test('filters, pagination, sorting and race totals preserve zero vs null', () => {
  const filters = new URLSearchParams('team=ferrari&tier=podium');
  const ferrariPodiums = races.filter(row => racePredicate(row, filters));
  assert.equal(ferrariPodiums.length, 7);
  assert.ok(ferrariPodiums.every(row => row.team === 'ferrari' && row.podium));
  assert.equal(wins.filter(row => winPredicate(row, new URLSearchParams('chelem=1'))).length, 6);
  assert.equal(gridBand(0), 'back');
  assert.equal(gridBand(1), 'pole');
  assert.deepEqual(sortRows([{ n: null }, { n: 0 }, { n: 2 }], '-n', { n: row => row.n }).map(row => row.n), [2, 0, null]);
  assert.equal(paginate(races, new URLSearchParams('page=99&per=10')).page, Math.ceil(races.length / 10));
  const emptyTotals = raceTotals([]);
  assert.equal(emptyTotals.ppr, null);
  assert.equal(emptyTotals.wins, 0);
});

test('victory numbers stay distinct from years, circuits and Grand Prix names', () => {
  const findRaces = q => races.filter(row => racePredicate(row, new URLSearchParams({ q })));
  const findWins = q => wins.filter(row => winPredicate(row, new URLSearchParams({ q })));
  for (const q of ['100', '#100', '＃１００', 'Win 100', '100th', '第１００勝', '第100胜']) {
    assert.deepEqual(findWins(q).map(w => w.number), [100]);
  }
  assert.deepEqual(findWins('2020'), wins.filter(w => byRace[w.race].season === '2020'));
  for (const q of ['银石赛道', '銀石賽道', 'Silverstone Circuit']) {
    assert.deepEqual(findRaces(q), races.filter(row => row.circuit === 'silverstone'));
  }
  assert.deepEqual(findRaces('摩纳哥大奖赛'), races.filter(row => row.gp === 'Monaco Grand Prix'));
  assert.deepEqual(findRaces('分站冠军'), races.filter(row => row.win));
  assert.deepEqual(findRaces('最快圈速'), races.filter(row => row.fastestLap));
});

test('official rounds, missed rounds and championship totals stay aligned', () => {
  assert.equal(findRound('2020 R16'), null);
  const finale = findRound('2020 第17站');
  assert.equal(finale.id, '2020-12-13-abu-dhabi');
  assert.equal(weekendContext(finale).startNo, 16);
  for (const season of seasonStats) {
    const entries = races.filter(r => r.season === season.season).sort((a, b) => a.round - b.round);
    const final = weekendContext(entries.at(-1));
    assert.equal(final.points, season.points);
    assert.equal(final.startNo, season.starts);
    assert.equal(final.wins, season.wins);
    assert.equal(final.podiums, season.podiums);
    assert.equal(final.car.carNumber, season.carNumber);
  }
  for (const race of races) {
    assert.equal(findRound(race.season + ' R' + race.round), race);
    assert.equal(race.gpPoints + (race.sprintPoints ?? 0), race.points);
    assert.equal(hasSprint(race), race.sprintPoints != null);
    if (race.dnf || race.finishType === 'dsq' || race.grid === 0) assert.equal(gridChange(race), null);
  }
  assert.equal(gridChange(byRace['2021-11-14-sao-paulo']), 9);
});

test('Grand Prix classifications and Sprint results remain separate on race posters', () => {
  const china = findRound('2025 R02');
  assert.equal(finishTier(china), 'dsq');
  assert.equal(racePredicate(china, new URLSearchParams('tier=points')), false);
  assert.equal(racePredicate(china, new URLSearchParams('sprint=win')), true);
  const graphic = buildPosterPayload({ kind: 'race', raceId: china.id }, 'en-GB').graphic;
  assert.equal(graphic.type, 'weekend');
  assert.equal(graphic.finish, 'DSQ');
  assert.equal(graphic.gpPoints, '0');
  assert.equal(graphic.sprint.finish, 'P1');
  assert.equal(graphic.points, '8');
  const britain = byRace['2021-07-18-great-britain'];
  assert.deepEqual([britain.qualifying, britain.grid, britain.position, britain.pole], [1, 2, 1, false]);
  const together = races.filter(r => r.teammate === 'Valtteri Bottas');
  assert.equal(together.length, 100);
  assert.equal(together.reduce((n, race) => n + race.teammatePoints, 0), 1323);
});

test('CSV preserves empty cells and neutralises spreadsheet formulas', () => {
  const result = csv([{ id: '=1+1', fastest_lap_time: null, wins: 0, title: 'a"b' }], '?team=ferrari');
  assert.ok(result.startsWith('\ufeff# Lewis Hamilton Career Archive'));
  assert.ok(result.endsWith('"\'=1+1",,"0","a""b"'));
});

test('Traditional Chinese conversion and F1 search aliases resolve accurately', () => {
  assert.equal(toHant('无隶属关系 · 杆位与冲刺赛'), '無隸屬關係 · 桿位與衝刺賽');
  assert.equal(toHans('銀石賽道 · 邁凱倫'), '银石赛道 · 迈凯伦');
  assert.equal(searchTerm('法拉利'), 'ferrari');
  assert.equal(searchTerm('銀石'), 'silverstone');
  assert.equal(searchTerm('桿位'), 'pole');
  assert.ok(races.some(row => racePredicate(row, new URLSearchParams('q=銀石'))));
  assert.ok(races.some(row => racePredicate(row, new URLSearchParams('q=法拉利'))));
});

test('shareable poster payloads build cleanly for all 6 F1 kinds across 3 locales', () => {
  const specs = [
    { kind: 'career' },
    { kind: 'race', raceId: '2026-06-14-barcelona-catalunya' },
    { kind: 'win', winNumber: 106 },
    { kind: 'season', seasonId: '2026' },
    { kind: 'honours' },
    { kind: 'records' }
  ];
  for (const locale of ['zh-CN', 'zh-TW', 'en-GB']) {
    for (const spec of specs) {
      const payload = buildPosterPayload(spec, locale);
      assert.equal(payload.kind, spec.kind);
      assert.ok(payload.title && payload.filename.endsWith('.png'));
      assert.ok(payload.hero?.value);
      assert.ok(payload.graphic?.type);
    }
  }
  const careerEn = buildPosterPayload({ kind: 'career' }, 'en-GB');
  assert.equal(careerEn.hero.value, '106');
  assert.ok(careerEn.title.includes('403'));
  const season26 = buildPosterPayload({ kind: 'season', seasonId: '2026' }, 'zh-CN');
  assert.equal(season26.hero.value, '283');
});

test('a finishing position matches exactly', () => {
  const findRaces = q => races.filter(row => racePredicate(row, new URLSearchParams({ q })));
  assert.deepEqual(findRaces('P1'), races.filter(row => row.position === 1));
  assert.deepEqual(findRaces('2008 P1'), races.filter(row => row.season === '2008' && row.position === 1));
});
