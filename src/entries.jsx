import { useEffect, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { byRace, circuits, races, records, reviewed, snapshot, teams, wins } from './archive.js';
import { ChartFrame, RaceWeekendChart } from './charts.jsx';
import { circuitLabel, gpLabel, gridDisplay, padded, pointsLabel, posDisplay, seasonLabel, teamZhNames, useLocale, winLabel } from './locale.jsx';
import { ArchivePhoto } from './media.jsx';
import { PosterButton } from './posterTrigger.jsx';
import {
  byDate, circuitPath, gridBand, raceFilters, racePath, racePredicate, raceSources, raceTotals, scoped, seasonPath, selected, winFilters, winPath, winPredicate
} from './model.js';
import { Link, useRoute } from './router.jsx';
import {
  ActiveFilters, CircuitLink, ConstructorBadge, Dialog, Empty, ExportMenu, FilterRail, FinishBadge, gridBandChoices, NextLink, Notice, PageHeader, PrevNext,
  RaceRow, Rows, Season, Section, Segment, Select, SelectedNote, SortedRows, SourceNote, Stats, Team, TeamFlag, WinNo, WinRow,
  raceExport, raceMilestoneLabel, winExport
} from './ui.jsx';
import './entries.css';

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

function EntrySearch({ winsPage = false }) {
  const { t } = useLocale();
  const { params, setParams } = useRoute();
  const label = winsPage ? t('Search wins', '搜索胜场') : t('Search races', '搜索比赛');
  return <label className="entry-search">
    <Search size={16} aria-hidden="true" /><span className="sr-only">{label}</span>
    <input type="search" value={params.get('q') || ''} onChange={event => setParams({ q: event.target.value, page: null }, { replace: true })}
      placeholder={winsPage ? t('Win number, circuit, constructor', '胜场编号、赛道、车队') : t('Grand Prix, circuit, chassis, season', '大奖赛、赛道、赛车、赛季')} />
  </label>;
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
          <span className="fixture-team driver-team"><TeamFlag id={row.country} /><span>{gpLabel(row.gp, zh, hant)}</span></span>
          {milestone && <span className="milestone-tag"><span aria-hidden="true">◆</span> {milestone}</span>}
        </span>;
      }
    },
    { key: 'team', label: t('Constructor', '车队'), value: row => teams[row.team]?.name, render: row => <Team id={row.team} /> },
    { key: 'circuit', label: t('Circuit', '赛道'), value: row => circuits[row.circuit]?.name, render: row => <CircuitLink id={row.circuit} /> },
    { key: 'grid', label: t('Grid', '起步'), numeric: true, value: row => row.grid ?? 99, render: row => gridDisplay(row.grid, t) },
    { key: 'position', label: t('Finish', '名次'), numeric: true, value: row => row.position ?? 99, render: row => <FinishBadge row={row} /> },
    { key: 'points', label: t('Pts', '积分'), numeric: true, value: row => row.points, render: row => <strong>{pointsLabel(row.points)}</strong> },
    { key: 'notes', label: t('Notes', '标记'), optional: true, render: row => <RaceFlags row={row} /> },
    { key: 'season', label: t('Season', '赛季'), optional: true, value: row => row.season, render: row => <Season id={row.season} /> },
    { key: 'round', label: t('Round', '轮次'), optional: true, numeric: true, value: row => row.round },
    { key: 'chassis', label: t('Chassis', '赛车底盘'), optional: true, value: row => row.chassis },
    { key: 'sprint', label: t('Sprint', '冲刺赛'), optional: true, value: row => row.sprintPosition ?? 99, render: row => row.sprintPosition != null ? `P${row.sprintPosition} (${pointsLabel(row.sprintPoints)} ${t('pts', '分')})` : '—' },
    { key: 'teammate', label: t('Teammate', '队友'), optional: true, value: row => row.teammate },
    { key: 'status', label: t('Status', '状态'), optional: true, value: row => row.status },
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
  return <section className="selection-strip" aria-label={t('Summary of selection', '当前选择摘要')}>
    <h2 className="label">{t('Summary of selection', '当前选择摘要')}</h2>
    <dl>{cells.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
  </section>;
}

export function Races() {
  const { t, date, num } = useLocale();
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
    <PageHeader title={t('Race centre', '比赛中心')}
      meta={<>{t(`Formula One race entries through ${date(lastRaceDate)}`, `F1 大奖赛正赛记录收录至 ${date(lastRaceDate)}`)} · <Link href="/data/coverage">{t('Coverage', '覆盖范围')}</Link></>}
      action={<EntrySearch />} />
    <div className="entries-layout matches-layout">
      <div className="entry-filters match-filter-tools">
        <Segment label={t('Constructor scope', '车队范围')} value={teamFilter ?? 'all'}
          items={[['all', t('All eras', '全部车队')], ['mclaren', 'McLaren'], ['mercedes', 'Mercedes'], ['ferrari', 'Ferrari']]}
          onChange={value => setParams({ team: value === 'all' ? null : value, page: null })} />
        <FilterRail values={params} setValues={setParams} data={races} predicate={racePredicate} />
      </div>
      <div className="entry-results">
        <ActiveFilters values={params} setValues={setParams} count={num(data.length)} noun={t('Grands Prix', '场大奖赛')} />
        {data.length ? <SortedRows data={data} columns={columns} defaultSort="-date" caption={t('Selected Grands Prix', '精选 F1 大奖赛')}
          preference="races" mobile={row => <RaceRow row={row} />} onSelect={row => navigate(racePath(row))}
          rowClass={row => (row.milestone || wins.some(w => w.race === row.id && w.milestone)) ? 'entry-milestone' : ''}
          extra={<NextLink href={scopeLink('/lab', params, raceFilters)}>{t('Open in Lab', '在分析平台打开')}</NextLink>} />
          : <Empty action={<ClearSelection />}>{t('The archived races contain no results for these filters.', '档案中没有符合当前筛选条件的比赛。')}</Empty>}
        {!!data.length && <div className="result-actions"><ExportMenu rows={data.map(raceExport)} name="races" asOf={lastRaceDate} /></div>}
        <SourceNote ids={raceSources(data)} asOf={reviewed} selectedScope />
        {!!data.length && <details className="selection-details">
          <summary>{t('Selection statistics', '所选比赛统计')}</summary><SelectionSummary rows={data} />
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

export function RaceDetail({ row }) {
  const { t, zh, hant, date, num } = useLocale();
  const c = circuits[row.circuit];
  const winRecord = wins.find(w => w.race === row.id);
  const posText = posDisplay(row.position, row.positionText, t);
  const raceLabel = item => `${date(item.date, true)} · ${gpLabel(item.gp, zh, hant)}`;
  const seasonRaces = byDate.filter(r => r.season === row.season && r.date <= row.date);
  const posClass = row.win ? 'gp-pos-win' : row.podium ? 'gp-pos-podium' : row.dnf || row.finishType === 'dsq' ? 'gp-pos-dnf' : '';
  const delta = row.grid != null && row.grid > 0 && row.position != null ? row.grid - row.position : null;
  const deltaText = delta == null ? null : delta > 0 ? `+${delta}` : delta < 0 ? `${delta}` : '0';
  return <article className="match-detail">
    <div className="page-head">
      <div className="detail-overline">
        <span><Season id={row.season} /> · {t(`Round ${row.round}`, `第 ${row.round} 站`)} · {date(row.date)}</span>
        <span className="poster-overline-right"><span className="catalogue">{row.code}</span><PosterButton spec={{ kind: 'race', raceId: row.id }} label={t('Race poster', '生成海报')} /></span>
      </div>
      <div className="gp-hero">
        <div className="gp-hero-main">
          <div className="gp-hero-flag-row">
            <TeamFlag id={row.country} />
            <h1>{row.season} {gpLabel(row.gp, zh, hant)}</h1>
          </div>
          <p className="gp-hero-circuit"><CircuitLink id={row.circuit} bilingual /></p>
          <div className="gp-hero-car">
            <ConstructorBadge id={row.team} />
            <Team id={row.team} />
            {row.chassis && <span className="meta catalogue">· {row.chassis}</span>}
            {row.pole && <span className="gp-pill">{t('Pole', '杆位')}</span>}
            {row.fastestLap && <span className="gp-pill">{t('Fastest Lap', '最快圈速')}</span>}
            {row.grandChelem && <span className="gp-pill gp-pill-brass">◆ {t('Grand Chelem', '大满贯')}</span>}
          </div>
        </div>
        <div className={'gp-hero-result ' + posClass}>
          <span className="label">{t('Classification', '正赛排名')}</span>
          <strong>{posText}</strong>
          <span className="meta">{row.dnf && row.position != null ? t('DNF', '退赛') + ' · ' + (row.dnfReason || row.status) : row.status}</span>
          <span className="gp-hero-delta num">
            {t('Grid', '起步')} {gridDisplay(row.grid, t)} → {posText}
            {deltaText != null && deltaText !== '0' && <> ({deltaText})</>}
            {' · '}{pointsLabel(row.points)} {t('pts', '分')}
          </span>
        </div>
      </div>
    </div>

    <div className="entry-detail-grid">
      <Section label={t('Race outcome & context', '正赛赛果与节点')}>
        <Stats items={[
          [t('Qualifying', '排位赛'), row.qualifying != null ? 'P' + row.qualifying : '—'],
          [t('Starting grid', '发车顺位'), gridDisplay(row.grid, t)],
          [t('Finish', '正赛成绩'), posText],
          [t('Points', '获得积分'), pointsLabel(row.points)],
          [t('Laps', '完成圈数'), row.laps != null ? `${num(row.laps)}${row.raceLaps ? '/' + num(row.raceLaps) : ''}` : '—']
        ]} hideMissing />
        {winRecord && <p style={{ marginTop: 'var(--space-4)' }}><WinNo win={winRecord} /> · <Link href={winPath(winRecord)}>{t('Open victory entry', '打开分站胜场档案')} →</Link></p>}
        <RelatedRecords row={row} />
      </Section>

      <Section label={t('Weekend dossier', '分站档案信息')} className="entry-aside">
        <Facts fields={[
          [t('Grand Prix', '大奖赛'), gpLabel(row.gp, zh, hant)],
          [t('Circuit', '赛道'), <CircuitLink id={row.circuit} bilingual />],
          [t('Season', '赛季'), <Season id={row.season} />],
          [t('Constructor', '车队'), <Team id={row.team} />],
          [t('Chassis / Engine', '底盘 / 引擎'), [row.chassis, row.engine].filter(Boolean).join(' · ') || null],
          [t('Time / Gap', '完赛用时 / 差距'), row.timeOrGap || row.dnfReason || null],
          [t('Sprint result', '冲刺赛成绩'), row.sprintPosition != null ? `P${row.sprintPosition} (${pointsLabel(row.sprintPoints)} ${t('pts', '分')})` : null],
          [t('Fastest lap time', '个人最快圈速'), row.fastestLapTime],
          [t('Laps led', '领跑圈数'), row.lapsLed != null ? num(row.lapsLed) : null]
        ]} />
        <SourceNote ids={row.sources} asOf={row.date} />
      </Section>
    </div>

    <Section label={t('Weekend position flow', '排位至正赛名次轨迹')}>
      <RaceWeekendChart row={row} />
    </Section>

    {row.id === '2024-07-07-great-britain' && <ArchivePhoto id="mercedes" />}
    {row.id === '2026-06-14-barcelona-catalunya' && <ArchivePhoto id="ferrari" />}

    <Section label={t('Context', '档案关联')}>
      <p>{t(`Round ${row.round} of the ${row.season} Formula One World Championship (${seasonRaces.length} races held through this date).`, `${row.season} 赛季第 ${row.round} 站（截至本站已进行 ${seasonRaces.length} 站）。`)}</p>
      <div className="tools">
        <NextLink href={seasonPath(row.season)}>{row.season} {t('season', '赛季')}</NextLink>
        <NextLink href={circuitPath(row.circuit)}>{circuitLabel(c?.name, zh, hant)}</NextLink>
        <NextLink href={scoped('/races', 'team', row.team)}>{teams[row.team]?.name} {t('races', '全部参赛')}</NextLink>
      </div>
    </Section>

    <PrevNext rows={byDate} active={row.id} path={racePath} label={raceLabel} />
  </article>;
}

function useWinColumns() {
  const { t, zh, hant, date } = useLocale();
  return [
    { key: 'number', label: 'Win', value: row => row.number, render: row => <WinNo win={row} /> },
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

function WinJump({ grid }) {
  const { t } = useLocale();
  const { navigate } = useRoute();
  const [number, setNumber] = useState('');
  const [notice, setNotice] = useState('');
  const jump = event => {
    event.preventDefault();
    const value = Number(number.trim());
    if (!/^\d{1,3}$/.test(number.trim()) || value < 1) {
      setNotice(t('Enter a number from 1 to 999.', '请输入 1 至 999 的胜场编号。'));
      return;
    }
    navigate('/wins/' + value);
  };
  const toggle = (event, value) => {
    if (!grid || !event.altKey) return;
    event.preventDefault();
    const node = document.getElementById('win-slot-' + value);
    if (node) {
      node.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      node.focus({ preventScroll: true });
    }
  };
  return <div className="goal-jump">
    <form onSubmit={jump} className="goal-jump-form"><label htmlFor="win-jump">{t('Go to Win No.', '按胜场编号直达')}</label>
      <input id="win-jump" inputMode="numeric" pattern="[0-9]{1,3}" placeholder={String(wins.length).padStart(3, '0')} value={number} onChange={event => { setNumber(event.target.value); setNotice(''); }} required />
      <button type="submit" className="button primary">{t('Go to win', '查看胜场')}<ArrowRight size={16} aria-hidden="true" /></button>
      {notice && <span className="meta" role="status">{notice}</span>}
    </form>
    <div className="milestone-buttons" aria-label={t('Milestone victories', '里程碑分站胜利')}>{milestoneWinNumbers.map(value => <Link key={value} href={'/wins/' + value}
      onClick={event => toggle(event, value)}><span className="brass" aria-hidden="true">◆</span> {winLabel(value)}</Link>)}</div>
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
  const trueEnd = end ?? Math.ceil(Math.max(wins.length, ...numberedWins.keys()) / 25) * 25;
  const occupied = [...numberedWins.keys()].filter(v => v >= start && v <= trueEnd).sort((a, b) => a - b);
  const initial = focused ?? occupied[0];
  const nodes = Array.from({ length: trueEnd - start + 1 }, (_, i) => start + i);
  const bands = Array.from({ length: Math.ceil(nodes.length / 25) }, (_, i) => nodes.slice(i * 25, (i + 1) * 25));

  function keydown(event, number) {
    const index = occupied.indexOf(number);
    const step = { ArrowLeft: -1, ArrowRight: 1 };
    const columns = matchMedia('(min-width: 64rem)').matches ? 25 : 20;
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
    ? [['mclaren', 'McLaren'], ['mercedes', 'Mercedes'], ['ferrari', 'Ferrari']]
    : colour === 'grid'
      ? gridBandChoices(t).map(([k, lbl], idx) => ['cell-cat-' + (idx + 1), lbl])
      : [['cell-cat-3', t('Grand Chelem', '大满贯')], ['cell-cat-2', t('From pole', '杆位夺冠')], ['cell-cat-6', t('Non-pole win', '非杆位夺冠')]];

  return <div className="ledger-grid-module">
    <div className="goal-grid-head">
      <ul className="grid-legend">
        {legendItems.map(([cls, lbl]) => <li key={lbl}><i className={cls} aria-hidden="true" />{lbl}</li>)}
        <li><i className="cell-gap" aria-hidden="true" />{t('Future slot', '预留空位')}</li>
        <li><i className="cell-filtered" aria-hidden="true" />{t('Outside filters', '筛选范围外')}</li>
      </ul>
    </div>
    <div className="goal-grid" role="group" aria-label={t('Numbered victory grid', '分站胜场编号方格矩阵')}>
      {bands.map(numbers => <div className="goal-grid-row" key={numbers[0]}>
        <span className="goal-grid-start catalogue" aria-hidden="true">{String(numbers[0]).padStart(3, '0')}</span>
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
        <span className="goal-grid-end catalogue" aria-hidden="true">{String(numbers.at(-1)).padStart(3, '0')}</span>
      </div>)}
    </div>
    <Dialog open={!!preview} close={() => setPreview(null)} title={preview ? winLabel(preview.number) : t('Win preview', '胜场预览')} className="entry-drawer">
      {preview && <><WinRow win={preview} /><SourceNote ids={preview.sources} asOf={winMatch(preview).date} /><NextLink href={winPath(preview)}>{t('Open full victory entry', '打开完整胜场档案')}</NextLink></>}
    </Dialog>
  </div>;
}

function WinCharts({ data }) {
  const { t, zh, hant } = useLocale();
  const { params, setParams } = useRoute();
  const series = [{ key: 'wins', label: t('Wins', '胜场'), color: 'cat1' }];
  const byTeam = ['mclaren', 'mercedes', 'ferrari'].map(k => ({
    id: k, label: teams[k].name, wins: data.filter(w => winMatch(w).team === k).length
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
  const { t, date, num } = useLocale();
  const { params, setParams, navigate } = useRoute();
  const view = ['grid', 'charts'].includes(params.get('view')) ? params.get('view') : 'ledger';
  const colour = ['grid', 'chelem'].includes(params.get('colour')) ? params.get('colour') : 'team';
  const columns = useWinColumns();
  const data = wins.filter(w => winPredicate(w, params)).toSorted((a, b) => b.number - a.number);
  useEntryShortcuts({ filterKeys: winFilters, change: setParams, view });
  return <div className="entries-page">
    <PageHeader title={t('Grand Prix wins', '分站胜场档案')}
      meta={<>{t(`${wins.length} Formula One victories through ${date(lastWinDate)}`, `F1 生涯 ${wins.length} 场分站冠军 · 收录至 ${date(lastWinDate)}`)} · <Link href="/data/coverage">{t('Coverage', '覆盖范围')}</Link></>}
      action={<EntrySearch winsPage />} />
    <WinJump grid={view === 'grid'} />
    <div className="entries-layout">
      <div className="entry-filters"><FilterRail values={params} setValues={setParams} data={wins} predicate={winPredicate} winsMode /></div>
      <div className="entry-results">
        <ActiveFilters values={params} setValues={setParams} count={num(data.length)} noun={t('victories', '场胜利')} keys={winFilters} />
        <div className="goal-view-tools">
          <Segment label={t('Win archive view', '胜场档案视图')} value={view} onChange={value => setParams({ view: value === 'ledger' ? null : value, page: null })} items={[
            ['ledger', t('Ledger', '列表')], ['grid', t('Grid', '方格矩阵')], ['charts', t('Charts', '图表')]
          ]} />
          <ExportMenu rows={data.map(winExport)} name="wins" asOf={lastWinDate} />
        </div>
        {data.length === 0 && <Empty action={<ClearSelection keys={winFilters} />}>{t('No victories match these filters.', '没有符合当前筛选条件的胜场。')}</Empty>}
        {data.length > 0 && view === 'ledger' && <SortedRows data={data} columns={columns} defaultSort="-number"
          caption={t('Numbered Formula One Grand Prix victories', 'F1 生涯编号分站冠军列表')} rowClass={row => row.milestone ? 'entry-milestone' : ''}
          preference="wins" mobile={w => <WinRow win={w} />} onSelect={row => navigate(winPath(row))} />}
        {view === 'grid' && <>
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
    <PageHeader eyebrow={t('Victory archive', '胜场档案')} title={winLabel(number)}
      description={t(`Victory No. ${number} falls beyond Lewis Hamilton’s verified total of ${wins.length} Grand Prix wins.`, `第 ${number} 胜超出当前截至 ${date(lastRaceDate)} 已核实的 ${wins.length} 场分站冠军总计。`)}
      meta={t(`Verified through ${date(lastRaceDate)}.`, `数据核对截至 ${date(lastRaceDate)}。`)} />
    <div className="tools">
      <NextLink href="/wins">{t('Return to the victory archive', '返回胜场档案')}</NextLink>
      {latest && <NextLink href={winPath(latest)}>{t('Latest verified victory', '最新一场胜利')} · {winLabel(latest.number)}</NextLink>}
    </div>
    <SourceNote ids={snapshot.sources} asOf={snapshot.date} />
  </article>;
}

export function WinDetail({ win }) {
  const { t, zh, hant, num, date } = useLocale();
  const row = winMatch(win);
  const c = circuits[row.circuit];
  const label = item => `${winLabel(item.number)} · ${gpLabel(winMatch(item).gp, zh, hant)}`;
  const start = Math.floor((win.number - 1) / 25) * 25 + 1;
  return <article className="goal-detail">
    <div className="page-head">
      <div className="detail-overline"><span className="label">{t('Grand Prix victory', 'F1 分站冠军')}</span><span className="poster-overline-right"><span className="catalogue">LH-W-{String(win.number).padStart(3, '0')}</span><PosterButton spec={{ kind: 'win', winNumber: win.number }} label={t('Win poster', '生成海报')} /></span></div>
      <h1 className="goal-detail-number"><span className="label">Win</span><strong aria-label={t('Victory number ' + win.number, '第 ' + win.number + ' 场 F1 分站冠军')}>{String(win.number).padStart(3, '0')}</strong></h1>
      {win.milestone && <div className="label brass"><span aria-hidden="true">◆</span> {t('Milestone victory', '里程碑胜利')}</div>}
      <p className="goal-dek"><TeamFlag id={row.country} /> {gpLabel(row.gp, zh, hant)} · <Link href={racePath(row)}>{date(row.date)}</Link></p>
      <p className="meta"><CircuitLink id={row.circuit} bilingual /> · <Team id={row.team} /> · {row.chassis || '—'}</p>
    </div>

    <div className="entry-detail-grid">
      <Section label={t('The victory', '夺冠详情')}>
        <div className="goal-scoreboard">
          <div className="goal-scores">
            <div><span className="label">{t('Starting grid', '发车顺位')}</span><strong>{gridDisplay(row.grid, t)}</strong></div>
            <ArrowRight aria-hidden="true" size={20} />
            <div><span className="label">{t('Finish', '正赛完赛')}</span><strong>P1</strong></div>
          </div>
          <p className="meta">{row.timeOrGap ? t('Race time', '完赛用时') + ' ' + row.timeOrGap : ''} {win.margin ? ' · ' + t('Margin over P2', '领先亚军') + ' ' + win.margin : ''}</p>
        </div>
        <RelatedRecords row={row} />
        <NextLink href={racePath(row)}>{t('Open full Grand Prix dossier', '打开完整分站比赛档案')}</NextLink>
      </Section>

      <Section label={t('Catalogue entry', '档案条目')} className="entry-aside">
        <Facts fields={[
          [t('Career win No.', '生涯胜场编号'), winLabel(win.number)],
          [t('Constructor', '车队'), <Team id={row.team} />],
          [t('Constructor win No.', '该车队第几胜'), win.teamNumber != null ? `#${win.teamNumber}` : null],
          [t('Season', '赛季'), <Season id={row.season} />],
          [t('Season win No.', '当季第几胜'), win.seasonNumber != null ? `#${win.seasonNumber}` : null],
          [t('Circuit win No.', '该赛道第几胜'), win.circuitNumber != null ? `#${win.circuitNumber}` : null],
          [t('Pole position', '杆位发车'), row.pole ? t('Yes', '是') : t('No', '否')],
          [t('Fastest lap', '最快圈速'), row.fastestLap ? t('Yes', '是') : t('No', '否')],
          [t('Grand Chelem', '大满贯'), win.grandChelem ? t('Yes (Pole + Win + FL + Led every lap)', '是（杆位+冠军+最快圈+全程领跑）') : t('No', '否')],
          [t('Runner-up (P2)', '本站亚军'), win.p2Driver],
          [t('Winning margin', '夺冠优势'), win.margin]
        ]} />
        <SourceNote ids={win.sources} asOf={row.date} />
      </Section>
    </div>

    <Section label={t('In sequence', '生涯胜场序列')}>
      <WinGrid data={wins} start={start} end={Math.min(Math.ceil(wins.length / 25) * 25, start + 24)} active={win.number} />
    </Section>
    <PrevNext rows={winOrder} active={win.id} path={winPath} label={label} />
  </article>;
}
