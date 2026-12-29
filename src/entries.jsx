import { useEffect, useState } from 'react';
import { ArrowRight, ChartColumn, ChevronDown } from 'lucide-react';
import { byRace, circuits, races, records, reviewed, seasonStats, snapshot, teams, wins } from './archive.js';
import { ChartFrame } from './charts.jsx';
import { circuitLabel, gpLabel, gridDisplay, padded, pointsLabel, posDisplay, raceOutcome, raceStatus, seasonLabel, teamZhNames, useLocale, winLabel } from './locale.jsx';
import { ArchivePhoto } from './media.jsx';
import { PosterButton } from './posterTrigger.jsx';
import {
  byDate, circuitPath, finishTier, gridBand, gridChange, hasSprint, roundCode, weekendContext, raceFilters, racePath, racePredicate, raceSources, raceTotals, scoped, seasonPath, selected, winFilters, winNumberQuery, winPath, winPredicate
} from './model.js';
import { Link, useRoute } from './router.jsx';
import {
  ActiveFilters, ArchiveHeader, CircuitLink, ConstructorBadge, Dialog, Empty, ExportMenu, FilterRail, FinishBadge, gridBandChoices, NextLink, Notice, PageHeader, PrevNext,
  RaceRow, Rows, Season, Section, Segment, Select, SelectedNote, SortedRows, SourceNote, Stats, Team, TeamFlag, WinNo, WinRow,
  raceExport, raceMilestoneLabel, winExport
} from './ui.jsx';
import './entries.css';
import './weekend.css';

const winOrder = wins.toSorted((a, b) => a.number - b.number);
const numberedWins = new Map(wins.filter(w => w.number != null).map(w => [w.number, w]));
const lastRaceDate = byDate.at(-1)?.date;
const lastWinRace = winOrder.at(-1) ? byRace[winOrder.at(-1).race] : null;
const lastWinDate = lastWinRace?.date;
const milestoneWinNumbers = wins.filter(w => w.milestone && w.number != null).map(w => w.number).toSorted((a, b) => b - a);
const winMatch = w => byRace[w.race];

function useEntryShortcuts({ filterKeys, change, view }) {
  useEffect(() => {
    const onKey = event => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey ||
          event.target.closest('a,button,input,select,textarea,summary,[contenteditable]') || document.querySelector('dialog[open]')) return;
      if (event.key === 'x') {
        change(Object.fromEntries([...filterKeys, 'page'].map(key => [key, null])));
      } else if (event.key === 'f') {
        const trigger = document.querySelector('.entry-filters .filter-compact button');
        if (trigger?.getClientRects().length) trigger.click();
        else document.querySelector('.entry-filters .filter-rail summary')?.focus();
      } else if (['j', 'k'].includes(event.key) && !event.target.closest('.dataset')) {
        const items = [...document.querySelectorAll('.entry-results [data-row-id]')].filter(item => item.getClientRects().length);
        const row = event.key === 'j' ? items[0] : items.at(-1);
        if (!row) return;
        row.querySelector('a,button')?.focus();
      } else if (event.key === 'v' && view) {
        const views = ['ledger', 'grid', 'charts'];
        change({ view: views[(views.indexOf(view) + 1) % views.length], page: null });
      } else {
        return;
      }
      event.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [change, filterKeys, view]);
}

function ClearSelection({ keys = raceFilters }) {
  const { t } = useLocale();
  const { setParams } = useRoute();
  return <button className="button secondary" onClick={() => setParams(Object.fromEntries([...keys, 'page'].map(key => [key, null])))}>{t('Clear all filters', '清除全部筛选')}</button>;
}

function RaceFlags({ row }) {
  const { t } = useLocale();
  const notes = [
    ...(row.milestone || wins.some(w => w.race === row.id && w.milestone) ? [['◆', t('Milestone', '里程碑'), 'brass']] : []),
    ...(row.grandChelem ? [['GS', t('Grand Chelem', '大满贯'), 'brass']] : []),
    ...(row.pole ? [['P1', t('Pole', '杆位'), '']] : []),
    ...(row.fastestLap ? [['FL', t('Fastest lap', '最快圈'), '']] : []),
    ...(row.sprintPosition != null ? [['SP', t('Sprint', '冲刺赛'), '']] : [])
  ];
  return notes.length ? <span className="match-notes">{notes.map(([glyph, label, style]) => <span key={glyph} className={style} title={label}><span aria-hidden="true">{glyph}</span><span className="sr-only">{label}</span></span>)}</span> : '—';
}

function useRaceColumns() {
  const { t, zh, hant, date, num } = useLocale();
  return [
    { key: 'date', label: t('Date', '日期'), value: row => row.date, render: row => <Link className="entry-date" href={racePath(row)}>{date(row.date, true)}</Link> },
    {
      key: 'gp', label: t('Grand Prix', '大奖赛'), value: row => row.gp,
      render: row => {
        const milestone = raceMilestoneLabel(row.id, t);
        return <span className="fixture-comp-cell">
          <span className="fixture-team driver-team"><TeamFlag id={row.country} /><span><small className="round-code">{roundCode(row)}</small> {gpLabel(row.gp, zh, hant)}</span></span>
          {milestone && <span className="milestone-tag"><span aria-hidden="true">◆</span> {milestone}</span>}
        </span>;
      }
    },
    { key: 'team', label: t('Constructor', '车队'), value: row => teams[row.team]?.name, render: row => <Team id={row.team} /> },
    { key: 'circuit', label: t('Circuit', '赛道'), value: row => circuits[row.circuit]?.name, render: row => <CircuitLink id={row.circuit} /> },
    { key: 'qualifying', label: t('Qualifying', '排位'), numeric: true, value: row => row.qualifying, render: row => posDisplay(row.qualifying, null, t) },
    { key: 'grid', label: t('Grid', '发车'), numeric: true, value: row => row.grid || null, render: row => gridDisplay(row.grid, t) },
    { key: 'position', label: t('Race', '正赛'), numeric: true, value: row => row.position, render: row => <FinishBadge row={row} /> },
    { key: 'delta', label: t('Change', '升降'), numeric: true, value: gridChange, render: row => {
      const delta = gridChange(row);
      return delta == null ? '—' : (delta > 0 ? '+' : '') + delta;
    } },
    { key: 'gpPoints', label: t('GP pts', '正赛积分'), optional: true, numeric: true, value: row => row.gpPoints, render: row => pointsLabel(row.gpPoints) },
    { key: 'points', label: t('Total pts', '周末积分'), numeric: true, value: row => row.points, render: row => <strong>{pointsLabel(row.points)}</strong> },
    { key: 'notes', label: t('Notes', '标记'), optional: true, render: row => <RaceFlags row={row} /> },
    { key: 'season', label: t('Season', '赛季'), optional: true, value: row => row.season, render: row => <Season id={row.season} /> },
    { key: 'round', label: t('Round', '轮次'), optional: true, numeric: true, value: row => row.round },
    { key: 'chassis', label: t('Chassis', '赛车底盘'), optional: true, value: row => row.chassis },
    { key: 'sprint', label: t('Sprint', '冲刺赛'), value: row => row.sprintPosition, render: row => hasSprint(row) ? `P${row.sprintPosition} · ${pointsLabel(row.sprintPoints)} ${t('pts', '分')}` : '—' },
    { key: 'teammate', label: t('Teammate', '队友'), optional: true, value: row => row.teammate },
    { key: 'status', label: t('Status', '状态'), optional: true, value: row => raceStatus(row.status, t) },
    { key: 'open', label: <span className="sr-only">{t('Open', '详情')}</span>, numeric: true, render: () => <ArrowRight size={15} className="row-open-arrow" aria-hidden="true" /> }
  ];
}

function SelectionSummary({ rows }) {
  const { t, num } = useLocale();
  const stats = raceTotals(rows);
  const cells = [
    [t('Starts', '发车'), stats.starts],
    [t('Wins', '胜场'), stats.wins],
    [t('Podiums', '领奖台'), stats.podiums],
    [t('Poles', '杆位'), stats.poles],
    [t('Fastest laps', '最快圈'), stats.fastestLaps],
    [t('Points', '总积分'), pointsLabel(stats.points)],
    [t('Win %', '胜率'), stats.winRate != null ? num(stats.winRate, 1) + '%' : '—'],
    [t('Avg finish', '场均完赛'), stats.avgFinish != null ? num(stats.avgFinish, 2) : '—']
  ];
  return <section className="selection-strip" aria-label={t('Summary of selection', '所选比赛合计')}>
    <h2 className="label">{t('Summary of selection', '所选比赛合计')}</h2>
    <dl>{cells.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
  </section>;
}

export function Races() {
  const { t, num } = useLocale();
  const { params, setParams, navigate } = useRoute();
  const columns = useRaceColumns();
  const data = races.filter(row => racePredicate(row, params));
  const teamFilter = params.get('team');
  const scopeLink = (route, p, keys) => {
    const carried = new URLSearchParams([...p].filter(([key]) => keys.includes(key)));
    return carried.size ? route + '?' + carried.toString() : route;
  };
  useEntryShortcuts({ filterKeys: raceFilters, change: setParams });
  return <div className="entries-page matches-page">
    <ArchiveHeader title={t('Races', '大奖赛')} through={lastRaceDate} label={t('Search races', '搜索比赛')} seasonPicker
      placeholder={t('Race, circuit or car', '搜分站、赛道或赛车')} />
    <div className="entries-layout matches-layout">
      <div className="entry-filters match-filter-tools">
        <Segment label={t('Constructor scope', '车队范围')} value={teamFilter ?? 'all'}
          items={[['all', t('All', '全部')], ['mclaren', t('McLaren')], ['mercedes', t('Mercedes')], ['ferrari', t('Ferrari')]]}
          onChange={value => {
            const years = selected(params, 'season');
            const retained = years.filter(year => seasonStats.some(s => s.season === year && s.team === value));
            setParams({ team: value === 'all' ? null : value, ...(value !== 'all' && years.length ? { season: retained } : {}), page: null });
          }} />
        <FilterRail values={params} setValues={setParams} data={races} predicate={racePredicate} quickTeam />
      </div>
      <div className="entry-results">
        <ActiveFilters values={params} setValues={setParams} inlineSearch quickTeam />
        {data.length ? <SortedRows data={data} columns={columns} defaultSort={selected(params, 'season').length === 1 ? 'date' : '-date'} caption={t('Selected Grands Prix', '已选大奖赛')}
          countLabel={num(data.length) + ' ' + t(data.length === 1 ? 'race' : 'races', '场比赛')}
          preference="races" mobile={row => <RaceRow row={row} />} onSelect={row => navigate(racePath(row))}
          rowClass={row => (row.milestone || wins.some(w => w.race === row.id && w.milestone)) ? 'entry-milestone' : ''}
          extra={<Link className="chart-link" href={scopeLink('/lab', params, raceFilters)}><ChartColumn size={16} aria-hidden="true" />{t('Open in Lab', '生成图表')}</Link>} />
          : <Empty action={<ClearSelection />}>{t('The archived races contain no results for these filters.', '档案中没有符合当前筛选条件的比赛。')}</Empty>}
        {!!data.length && <div className="result-actions"><ExportMenu rows={data.map(raceExport)} name="races" asOf={lastRaceDate} /></div>}
        <SourceNote ids={raceSources(data)} asOf={reviewed} selectedScope />
        {!!data.length && <details className="selection-details">
          <summary>{t('Selection statistics', '所选比赛合计')}<ChevronDown size={16} aria-hidden="true" /></summary><SelectionSummary rows={data} />
        </details>}
      </div>
    </div>
  </div>;
}

function Facts({ fields, hideMissing = true }) {
  const { t } = useLocale();
  const isEmpty = value => value == null || value === '' || value === '—';
  const shown = hideMissing ? fields.filter(([, value]) => !isEmpty(value)) : fields;
  const omitted = hideMissing ? fields.filter(([, value]) => isEmpty(value)).map(([key]) => key) : [];
  return <>
    <dl className="entry-facts">{shown.map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{value ?? '—'}</dd></div>)}</dl>
    {omitted.length > 0 && <p className="meta stat-omitted">{t('Not recorded: ', '暂未收录：')}{omitted.join(t(', ', '、'))}</p>}
  </>;
}

function RelatedRecords({ row }) {
  const { t } = useLocale();
  const related = records.filter(record => record.race === row.id);
  return related.length > 0 && <ul className="entry-related">{related.map(record => <li key={record.id}>
    <span className="brass" aria-hidden="true">{record.type === 'milestone' ? '◆' : '◇'}</span>{' '}
    <Link href={'/records/' + record.id}>{t(record.title)}</Link>
  </li>)}</ul>;
}

function SessionLine({ items, sprint = false }) {
  return <dl className={'session-line' + (sprint ? ' sprint-line' : '')}>
    {items.map(([label, value, cls]) => <div key={label}><dt>{label}</dt><dd className={cls}>{value}</dd></div>)}
  </dl>;
}

function WeekendHeader({ row, win }) {
  const { t, zh, hant, date } = useLocale();
  const { car } = weekendContext(row);
  const change = gridChange(row);
  const status = row.dnf || row.finishType === 'dsq' ? raceStatus(row.dnfReason || row.status, t) : null;
  return <header className={'weekend-head ' + row.team}>
    <div className="weekend-top">
      <div><Season id={row.season} /> <b>{roundCode(row)}</b> <time dateTime={row.date}>{date(row.date, true)}</time></div>
      <PosterButton spec={win ? { kind: 'win', winNumber: win.number } : { kind: 'race', raceId: row.id }}
        label={win ? t('Win poster', '胜场海报') : t('Race poster', '分站海报')} />
    </div>
    <div className="gp-hero-flag-row"><TeamFlag id={row.country} /><h1>{gpLabel(row.gp, zh, hant)}</h1></div>
    <div className="weekend-scope">
      <CircuitLink id={row.circuit} bilingual />
      <Team id={row.team} />
      <span>{row.chassis}{car?.carNumber != null && ' · #' + car.carNumber}</span>
    </div>
    {win && <div className="victory-banner">
      <strong>{t(`Career win #${win.number}`, `生涯第 ${win.number} 胜`)}</strong>
      {win.p2Driver && <span>P2 · {win.p2Driver} {win.margin}</span>}
    </div>}
    <SessionLine items={[
      [t('Qualifying', '排位赛'), posDisplay(row.qualifying, null, t)],
      [t('Grid', '正赛发车'), gridDisplay(row.grid, t)],
      [t('Grand Prix', '正赛结果'), posDisplay(row.position, row.positionText, t), 'finish-' + finishTier(row)],
      [t('GP points', '正赛积分'), pointsLabel(row.gpPoints)]
    ]} />
    <div className="session-notes">
      {status ? <span className="finish-dnf">{row.dnf && row.position != null && t('Classified retirement · ', '退赛，保留排名 · ')}{status}</span>
        : change != null && change !== 0 && <span>{change > 0
          ? t(`Gained ${change} ${change === 1 ? 'place' : 'places'}`, `上升 ${change} 位`)
          : t(`Lost ${-change} ${-change === 1 ? 'place' : 'places'}`, `下降 ${-change} 位`)}</span>}
      {row.pole && <span>{t('Official pole', '官方杆位')}</span>}
      {row.fastestLap && <span>{t('Fastest lap', '全场最快圈')}</span>}
      {row.grandChelem && <span className="brass">{t('Grand Chelem', '大满贯')}</span>}
    </div>
    {hasSprint(row) && <SessionLine sprint items={[
        [t('Sprint grid', '冲刺发车'), gridDisplay(row.sprintGrid, t)],
        [t('Sprint finish', '冲刺结果'), posDisplay(row.sprintPosition, row.sprintPositionText, t)],
        [t('Sprint pts', '冲刺积分'), pointsLabel(row.sprintPoints)],
        [t('Weekend pts', '周末总积分'), pointsLabel(row.points)]
      ]} />}
  </header>;
}

function TeamComparison({ row }) {
  const { t } = useLocale();
  const teammatePosition = posDisplay(row.teammatePosition, row.teammatePositionText, t);
  const versus = [
    [t('Qualifying', '排位赛'), posDisplay(row.qualifying, null, t), posDisplay(row.teammateQualifying, null, t)],
    [t('Grid', '正赛发车'), gridDisplay(row.grid, t), gridDisplay(row.teammateGrid, t)],
    [t('Grand Prix', '正赛结果'), raceOutcome(row, t), teammatePosition + (row.teammateClassifiedRetirement ? t(' · DNF', ' · 退赛') : '')],
    [t('Weekend pts', '周末积分'), pointsLabel(row.points), pointsLabel(row.teammatePoints)]
  ];
  return <table className="garage-table">
    <caption className="sr-only">{t('Teammates this weekend', '同一周末的队友成绩')}</caption>
    <thead><tr><th scope="col">{t('Session', '项目')}</th><th scope="col">Hamilton</th><th scope="col">{row.teammate}</th></tr></thead>
    <tbody>{versus.map(([label, driver, teammate]) => <tr key={label}>
      <th scope="row">{label}</th><td>{driver}</td><td>{teammate}</td>
    </tr>)}</tbody>
  </table>;
}

export function RaceDetail({ row }) {
  const { t, zh, hant, date, num } = useLocale();
  const c = circuits[row.circuit];
  const victory = wins.find(w => w.race === row.id);
  const raceLabel = item => `${item.season} ${roundCode(item)} · ${gpLabel(item.gp, zh, hant)}`;
  const context = weekendContext(row);
  return <article className="weekend">
    <WeekendHeader row={row} />
    {victory && <Link className="race-victory" href={winPath(victory)}>
      <strong>{t(`Career win #${victory.number}`, `生涯第 ${victory.number} 胜`)}</strong>
      {victory.p2Driver && <span>P2 · {victory.p2Driver} {victory.margin}</span>}
      <ArrowRight aria-hidden="true" size={16} />
    </Link>}
    <RelatedRecords row={row} />
    <div className="entry-detail-grid">
      <Section label={t('Teammates', '队友对比')}><TeamComparison row={row} /></Section>
      <Section label={t('Race data', '正赛数据')}>
        <Facts fields={[
          [t('Laps', '完成圈数'), row.laps != null ? `${num(row.laps)} / ${num(row.raceLaps)}` : null],
          ...(!row.dnf && row.finishType !== 'dsq' ? [[row.win ? t('Race time', '完赛用时') : t('Gap to winner', '与冠军差距'), row.timeOrGap]] : []),
          [t('Personal best lap', '个人最快圈'), row.fastestLapTime],
          [t('Lap time rank', '最快圈排名'), row.fastestLapRank ? 'P' + row.fastestLapRank : null],
          [t('Engine', '动力单元'), row.engine],
          [t('Archive ID', '分站编号'), row.code]
        ]} />
      </Section>
    </div>
    <Section label={t(`${row.season} after round ${row.round}`, `${row.season} 赛季 · 第 ${row.round} 站后`)}
      action={<NextLink href={seasonPath(row.season)}>{t('Full season', '完整赛季')}</NextLink>}>
      <Stats items={[
        [t('Starts', '发车'), context.startNo],
        [t('Wins', '分站冠军'), context.wins],
        [t('Podiums', '领奖台'), context.podiums],
        [t('Points', '累计积分'), pointsLabel(context.points)]
      ]} />
      <div className="tools">
        <NextLink href={circuitPath(row.circuit)}>{circuitLabel(c?.name, zh, hant)} · {t('All visits', '历年战绩')}</NextLink>
        {context.previous && <NextLink href={racePath(context.previous)}>{t('Previous visit', '上次出赛')} · {date(context.previous.date, true)}</NextLink>}
        <NextLink href={scoped('/races', 'team', row.team)}>{t(teams[row.team]?.name)} · {t('Races', '全部分站')}</NextLink>
      </div>
    </Section>
    <SourceNote ids={row.sources} asOf={row.date} />
    {row.id === '2024-07-07-great-britain' && <ArchivePhoto id="mercedes" />}
    {row.id === '2026-06-14-barcelona-catalunya' && <ArchivePhoto id="ferrari" />}
    <PrevNext rows={byDate} active={row.id} path={racePath} label={raceLabel} />
  </article>;
}

function useWinColumns() {
  const { t, zh, hant, date } = useLocale();
  return [
    { key: 'number', label: t('No.', '次序'), value: row => row.number, render: row => <WinNo win={row} /> },
    { key: 'date', label: t('Date', '日期'), value: row => winMatch(row).date, render: row => <Link className="entry-date" href={racePath(winMatch(row))}>{date(winMatch(row).date, true)}</Link> },
    { key: 'gp', label: t('Grand Prix', '大奖赛'), value: row => winMatch(row).gp, render: row => <span className="fixture-team driver-team"><TeamFlag id={winMatch(row).country} /><span>{gpLabel(winMatch(row).gp, zh, hant)}</span></span> },
    { key: 'circuit', label: t('Circuit', '赛道'), value: row => circuits[winMatch(row).circuit]?.name, render: row => <CircuitLink id={winMatch(row).circuit} bilingual /> },
    { key: 'team', label: t('Constructor', '车队'), value: row => teams[winMatch(row).team]?.name, render: row => <Team id={winMatch(row).team} /> },
    { key: 'grid', label: t('Grid', '起步'), numeric: true, value: row => winMatch(row).grid, render: row => gridDisplay(winMatch(row).grid, t) },
    { key: 'margin', label: t('Margin', '领先优势'), value: row => row.margin, render: row => row.margin || '—' },
    { key: 'p2', label: t('Runner-up', '亚军'), optional: true, value: row => row.p2Driver },
    { key: 'flags', label: t('Feats', '荣誉标记'), optional: true, render: row => [winMatch(row).pole ? 'Pole' : null, winMatch(row).fastestLap ? 'FL' : null, row.grandChelem ? t('Grand Chelem', '大满贯') : null].filter(Boolean).join(' · ') || '—' }
  ];
}

function WinMilestones({ grid }) {
  const { t } = useLocale();
  const toggle = (event, value) => {
    if (!grid || !event.altKey) return;
    event.preventDefault();
    const node = document.getElementById('win-slot-' + value);
    if (node) {
      node.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      node.focus({ preventScroll: true });
    }
  };
  return <div className="milestone-row-label">
    <span className="meta">{t('Milestones', '里程碑')}</span>
    <div className="milestone-buttons" role="group" aria-label={t('Milestone victories', '里程碑分站胜利')}>
      {milestoneWinNumbers.map(value => <Link key={value} href={'/wins/' + value}
        onClick={event => toggle(event, value)}>{winLabel(value)}</Link>)}
    </div>
  </div>;
}

function winGridColour(win, colour) {
  const r = winMatch(win);
  if (colour === 'team') return teams[r.team].era;
  if (colour === 'grid') return 'cell-cat-' + (['pole', 'front', 'top5', 'mid', 'back'].indexOf(gridBand(r.grid)) + 1);
  if (colour === 'chelem') return win.grandChelem ? 'cell-cat-3' : r.pole ? 'cell-cat-2' : 'cell-cat-6';
  return 'cell-cat-1';
}

function WinGrid({ data, start = 1, end, colour = 'team', active = null }) {
  const { t, zh, hant, date } = useLocale();
  const [preview, setPreview] = useState(null);
  const [focused, setFocused] = useState(active);
  const fits = new Set(data.map(w => w.id));
  const trueEnd = end ?? Math.max(...numberedWins.keys());
  const occupied = [...numberedWins.keys()].filter(v => v >= start && v <= trueEnd).sort((a, b) => a - b);
  const initial = focused ?? occupied[0];
  const nodes = Array.from({ length: trueEnd - start + 1 }, (_, i) => start + i);
  const bands = Array.from({ length: Math.ceil(nodes.length / 25) }, (_, i) => nodes.slice(i * 25, (i + 1) * 25));

  function keydown(event, number) {
    const index = occupied.indexOf(number);
    const step = { ArrowLeft: -1, ArrowRight: 1 };
    const columns = 25;
    let target;
    if (event.key === 'Home') target = occupied[0];
    if (event.key === 'End') target = occupied.at(-1);
    if (event.key in step) target = occupied[index + step[event.key]];
    if (event.key === 'ArrowDown') target = occupied.find(v => v >= number + columns);
    if (event.key === 'ArrowUp') target = occupied.findLast(v => v <= number - columns);
    if (!target) return;
    event.preventDefault();
    document.getElementById('win-slot-' + target)?.focus();
  }

  const legendItems = colour === 'team'
    ? [['mclaren', t('McLaren')], ['mercedes', t('Mercedes')], ['ferrari', t('Ferrari')]]
    : colour === 'grid'
      ? gridBandChoices(t).map(([k, lbl], idx) => ['cell-cat-' + (idx + 1), lbl])
      : [['cell-cat-3', t('Grand Chelem', '大满贯')], ['cell-cat-2', t('From pole', '杆位夺冠')], ['cell-cat-6', t('Non-pole win', '非杆位夺冠')]];

  return <div className="ledger-grid-module">
    <div className="goal-grid-head">
      <ul className="grid-legend">
        {legendItems.map(([cls, lbl]) => <li key={lbl}><i className={cls} aria-hidden="true" />{lbl}</li>)}
        {fits.size < wins.length && <li><i className="cell-filtered" aria-hidden="true" />{t('Outside filters', '不符合筛选')}</li>}
      </ul>
    </div>
    <div className="goal-grid" role="group" aria-label={t('Numbered victory grid', '胜场网格')}>
      {bands.map(numbers => <div className="goal-grid-row" key={numbers[0]}>
        <span className="goal-grid-start catalogue" aria-hidden="true">{numbers[0]}</span>
        <div className="goal-grid-cells">{numbers.map(number => {
          const w = numberedWins.get(number);
          if (!w) return <span key={number} id={'win-slot-' + number} tabIndex={-1} className="goal-cell cell-gap" title={winLabel(number)} />;
          const r = winMatch(w);
          const label = [winLabel(number), r.season, gpLabel(r.gp, zh, hant), date(r.date, true)].join(' · ');
          return <button type="button" key={number} id={'win-slot-' + number} aria-label={label} title={label}
            tabIndex={initial === number ? 0 : -1} aria-current={active === number ? 'true' : undefined}
            onFocus={() => setFocused(number)} onKeyDown={event => keydown(event, number)} onClick={() => setPreview(w)}
            className={`goal-cell ${fits.has(w.id) ? winGridColour(w, colour) : 'cell-filtered'}${w.milestone ? ' cell-milestone' : ''}`} />;
        })}</div>
        <span className="goal-grid-end catalogue" aria-hidden="true">{numbers.at(-1)}</span>
      </div>)}
    </div>
    <Dialog open={!!preview} close={() => setPreview(null)} title={preview ? winLabel(preview.number) : t('Win preview', '胜场预览')} className="entry-drawer">
      {preview && <><WinRow win={preview} /><SourceNote ids={preview.sources} asOf={winMatch(preview).date} /><NextLink href={winPath(preview)}>{t('Open full victory entry', '查看胜场详情')}</NextLink></>}
    </Dialog>
  </div>;
}

function WinCharts({ data }) {
  const { t, zh, hant } = useLocale();
  const { params, setParams } = useRoute();
  const series = [{ key: 'wins', label: t('Wins', '胜场'), color: 'cat1' }];
  const byTeam = ['mclaren', 'mercedes', 'ferrari'].map(k => ({
    id: k, label: t(teams[k].name), wins: data.filter(w => winMatch(w).team === k).length
  }));
  const byGrid = gridBandChoices(t).map(([k, label]) => ({
    id: k, label, wins: data.filter(w => gridBand(winMatch(w).grid) === k).length
  }));
  const circuitCounts = Object.entries(Object.groupBy(data, w => winMatch(w).circuit))
    .map(([cid, list]) => ({ id: cid, label: circuitLabel(circuits[cid]?.shortName || circuits[cid]?.name, zh, hant) || cid, wins: list.length }))
    .sort((a, b) => b.wins - a.wins).slice(0, 12);
  const bySeason = Object.entries(Object.groupBy(data, w => winMatch(w).season))
    .map(([s, list]) => ({ id: s, label: s, wins: list.length }))
    .sort((a, b) => a.id.localeCompare(b.id));
  const toggle = (param, row) => {
    const values = selected(params, param);
    setParams({ [param]: values.includes(row.id) ? values.filter(v => v !== row.id) : [...values, row.id], page: null });
  };
  return <div className="goal-charts"><Section label={t('Victory distributions', '分站冠军分布')}>
    <ChartFrame id="win-chart-team" title={t('Grand Prix wins by constructor', '按车队统计分站冠军')} subtitle={t('Selected victories', '当前筛选胜场')} rows={byTeam} series={series} ids={raceSources(data)} asOf={reviewed} selectedScope onPoint={row => toggle('team', row)} />
    <ChartFrame id="win-chart-grid" title={t('Wins by starting grid band', '按发车顺位统计胜场')} subtitle={t('Selected victories', '当前筛选胜场')} rows={byGrid} series={series} ids={raceSources(data)} asOf={reviewed} selectedScope onPoint={row => toggle('gridBand', row)} />
    <ChartFrame id="win-chart-circuit" title={t('Top circuits by wins', '夺冠最多赛道排行（前 12）')} subtitle={t('Selected victories', '当前筛选胜场')} rows={circuitCounts} series={series} ids={raceSources(data)} asOf={reviewed} selectedScope onPoint={row => toggle('circuit', row)} />
    <ChartFrame id="win-chart-season" title={t('Wins by season', '分赛季分站冠军数')} subtitle={t('Selected victories', '当前筛选胜场')} rows={bySeason} series={series} ids={raceSources(data)} asOf={reviewed} selectedScope onPoint={row => toggle('season', row)} />
  </Section></div>;
}

export function Wins() {
  const { t, num } = useLocale();
  const { params, setParams, navigate } = useRoute();
  const view = ['grid', 'charts'].includes(params.get('view')) ? params.get('view') : 'ledger';
  const colour = ['grid', 'chelem'].includes(params.get('colour')) ? params.get('colour') : 'team';
  const columns = useWinColumns();
  const data = wins.filter(w => winPredicate(w, params)).toSorted((a, b) => b.number - a.number);
  useEntryShortcuts({ filterKeys: winFilters, change: setParams, view });
  const countLabel = num(data.length) + ' ' + t(data.length === 1 ? 'win' : 'wins', '场胜利');
  const download = <ExportMenu rows={data.map(winExport)} name="wins" asOf={lastWinDate} />;
  return <div className="entries-page wins-page">
    <ArchiveHeader title={t('Grand Prix wins', '分站冠军')} through={lastWinDate} winNumber={winNumberQuery(params.get('q'))}
      label={t('Search wins', '搜索胜场')} placeholder={t('Circuit, team or #100', '搜赛道、车队或胜场编号，如 #100')} />
    <WinMilestones grid={view === 'grid'} />
    <div className="entries-layout">
      <div className="entry-filters">
        <Segment label={t('Win archive view', '胜场视图')} value={view} onChange={value => setParams({ view: value === 'ledger' ? null : value, page: null })} items={[
          ['ledger', t('Ledger', '列表')], ['grid', t('Grid', '网格')], ['charts', t('Charts', '图表')]
        ]} />
        <FilterRail values={params} setValues={setParams} data={wins} predicate={winPredicate} winsMode hide={['tier']} />
      </div>
      <div className="entry-results">
        <ActiveFilters values={params} setValues={setParams} keys={winFilters} inlineSearch />
        {(view !== 'ledger' || !data.length) && <div className="tools list-tools">
          <strong className="result-count" aria-live="polite">{countLabel}</strong>{!!data.length && download}
        </div>}
        {data.length === 0 && <Empty action={<ClearSelection keys={winFilters} />}>{t('No victories match these filters.', '没有符合当前筛选条件的胜场。')}</Empty>}
        {data.length > 0 && view === 'ledger' && <SortedRows data={data} columns={columns} defaultSort="-number"
          caption={t('Numbered Formula One Grand Prix victories', 'F1 生涯编号分站冠军列表')} rowClass={row => row.milestone ? 'entry-milestone' : ''}
          countLabel={countLabel} extra={download} preference="wins" mobile={w => <WinRow win={w} />} onSelect={row => navigate(winPath(row))} />}
        {data.length > 0 && view === 'grid' && <>
          <div className="grid-tools"><Select label={t('Colour by', '着色方式')} value={colour}
            choices={[['team', t('Constructor', '车队')], ['grid', t('Starting grid', '发车顺位')], ['chelem', t('Pole & Grand Chelem', '杆位与大满贯')]]}
            onChange={value => setParams({ colour: value === 'team' ? null : value })} /></div>
          <WinGrid data={data} colour={colour} />
        </>}
        {data.length > 0 && view === 'charts' && <WinCharts data={data} />}
        <SourceNote ids={raceSources(data)} asOf={reviewed} selectedScope />
      </div>
    </div>
  </div>;
}

export function WinNotFound({ number }) {
  const { t, date } = useLocale();
  const latest = numberedWins.get(wins.length);
  return <article className="goal-detail">
    <PageHeader eyebrow={t('Victory archive', '胜场')} title={winLabel(number)}
      description={t(`Victory No. ${number} falls beyond Lewis Hamilton’s verified total of ${wins.length} Grand Prix wins.`, `第 ${number} 胜超出当前截至 ${date(lastRaceDate)} 已核实的 ${wins.length} 场分站冠军总计。`)}
      meta={t(`Verified through ${date(lastRaceDate)}.`, `数据核对截至 ${date(lastRaceDate)}。`)} />
    <div className="tools">
      <NextLink href="/wins">{t('Return to the victory archive', '返回胜场')}</NextLink>
      {latest && <NextLink href={winPath(latest)}>{t('Latest verified victory', '最新一场胜利')} · {winLabel(latest.number)}</NextLink>}
    </div>
    <SourceNote ids={snapshot.sources} asOf={snapshot.date} />
  </article>;
}

export function WinDetail({ win }) {
  const { t, zh, hant } = useLocale();
  const row = winMatch(win);
  const label = item => `#${item.number} · ${winMatch(item).season} ${gpLabel(winMatch(item).gp, zh, hant)}`;
  const start = Math.floor((win.number - 1) / 25) * 25 + 1;
  return <article className="weekend">
    <WeekendHeader row={row} win={win} />
    <div className="entry-detail-grid">
      <Section label={t('Winning drive', '夺冠表现')}>
        <Facts fields={[
          [t('Race time', '完赛用时'), row.timeOrGap],
          [t('Personal best lap', '个人最快圈'), row.fastestLapTime],
          [t('Laps', '完成圈数'), row.laps],
          [t('Teammate', '队友'), row.teammate]
        ]} />
        <RelatedRecords row={row} />
        <NextLink href={racePath(row)}>{t('Open full Grand Prix dossier', '查看分站详情与队友对比')}</NextLink>
      </Section>
      <Section label={t('Victory milestones', '分站冠军里程碑')}>
        <Facts fields={[
          [t('Season win', '赛季胜场序号'), <Link href={scoped('/wins', 'season', row.season)}>{row.season} · #{win.seasonNumber}</Link>],
          [t('With this team', '效力车队期间'), <Link href={scoped('/wins', 'team', row.team)}>{t(teams[row.team].name)} · #{win.teamNumber}</Link>],
          [t('At this track', '同一赛道'), <Link href={scoped('/wins', 'circuit', row.circuit)}>{circuitLabel(circuits[row.circuit].name, zh, hant)} · #{win.circuitNumber}</Link>]
        ]} />
        <SourceNote ids={win.sources} asOf={row.date} />
      </Section>
    </div>
    <details className="selection-details">
      <summary>{t('Nearby wins', '相邻胜场')}<ChevronDown size={16} aria-hidden="true" /></summary>
      <WinGrid data={wins} start={start} end={Math.min(wins.length, start + 24)} active={win.number} />
    </details>
    <PrevNext rows={winOrder} active={win.id} path={winPath} label={label} />
  </article>;
}
