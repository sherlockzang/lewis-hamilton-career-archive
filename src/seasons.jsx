import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { byRace, honours, races, records, reviewed, seasonStats, teams, wins } from './archive.js';
import { ChartFrame } from './charts.jsx';
import { pointsLabel, seasonLabel, useLocale } from './locale.jsx';
import { racePath, raceSources, scoped, seasonPath, selected, sum } from './model.js';
import { Link, useRoute } from './router.jsx';
import { Empty, NextLink, Notice, PageHeader, PrevNext, RaceRow, Rows, Season, Section, ShowMore, Segment, Select, SelectedNote, SortedRows, SourceNote, Stats, Team, WinRow } from './ui.jsx';
import { PosterButton } from './posterTrigger.jsx';
import './periods.css';

export const seasonIds = [...new Set([...seasonStats, ...races].map(row => row.season))].sort();
const selectedSeasons = params => [...new Set(selected(params, 's'))].filter(id => seasonIds.includes(id)).slice(0, 3);
const withPicks = (href, picks) => picks.length ? href + '?' + new URLSearchParams({ s: picks.join(',') }) : href;
const seasonRaces = id => races.filter(row => row.season === id).toSorted((a, b) => a.date.localeCompare(b.date));
const seasonWins = id => wins.filter(w => byRace[w.race]?.season === id).toSorted((a, b) => a.number - b.number);
const winRate = row => row?.starts > 0 && row.wins != null ? (row.wins / row.starts) * 100 : null;
const podiumRate = row => row?.starts > 0 && row.podiums != null ? (row.podiums / row.starts) * 100 : null;
const ppr = row => row?.starts > 0 && row.points != null ? row.points / row.starts : null;

// Points keep a decimal only when there is one (387.5, but 347).
const figure = (value, digits, num) => num(value, digits === 'pts' ? (Number.isInteger(value) ? 0 : 1) : digits);

const cols = t => [
  ['starts', t('Starts', '发车'), row => row.starts],
  ['wins', t('Wins', '胜场'), row => row.wins],
  ['poles', t('Poles', '杆位'), row => row.poles],
  ['podiums', t('Podiums', '领奖台'), row => row.podiums],
  ['fastestLaps', t('Fastest laps', '最快圈'), row => row.fastestLaps],
  ['dnfs', t('DNFs', '退赛'), row => row.dnfs],
  ['dsqs', t('Disqualifications', '取消成绩'), row => row.dsqs],
  ['points', t('Points', '积分'), row => row.points, 'pts'],
  ['championshipPos', t('WDC rank', '年度排名'), row => row.championshipPos],
  ['winRate', t('Win %', '胜率 %'), winRate, 1],
  ['podiumRate', t('Podium %', '登台率 %'), podiumRate, 1],
  ['ppr', t('Pts / start', '场均积分'), ppr, 2]
];

export function PeriodTabs({ items }) {
  const { t } = useLocale();
  const tabs = useRef(null);
  const [active, setActive] = useState(() => location.hash.slice(1) || items[0]?.[0]);
  const signature = items.map(([id]) => id).join('|');
  useEffect(() => {
    const ids = signature.split('|');
    const observe = new IntersectionObserver(entries => {
      const latest = entries.find(entry => entry.isIntersecting);
      if (latest) setActive(latest.target.id);
    }, { rootMargin: '-22% 0px -65% 0px' });
    ids.forEach(id => {
      const el = document.getElementById(id);
      if (el) observe.observe(el);
    });
    setActive(ids.includes(location.hash.slice(1)) ? location.hash.slice(1) : ids[0]);
    return () => observe.disconnect();
  }, [signature]);
  useEffect(() => {
    const nav = tabs.current;
    const current = nav.querySelector('[aria-current]');
    if (!current) return;
    const bounds = nav.getBoundingClientRect();
    const link = current.getBoundingClientRect();
    if (link.left < bounds.left || link.right > bounds.right) {
      nav.scrollLeft += link.left - bounds.left - (bounds.width - link.width) / 2;
    }
  }, [active, t]);
  return <nav className="period-tabs" ref={tabs} aria-label={t('On this page', '页内导航')}>
    {items.map(([id, name]) => <Link key={id} href={'#' + id} aria-current={active === id ? 'location' : undefined} onClick={() => setActive(id)}>{name}</Link>)}
  </nav>;
}

export function StatRows({ data, index = false, picks = [], toggle }) {
  const { t, num } = useLocale();
  const columns = [
    ...(index ? [{
      key: 'pick', label: t('Compare', '比较'), render: row => <label className="season-picker">
        <input type="checkbox" checked={picks.includes(row.season)} disabled={picks.length >= 3 && !picks.includes(row.season)}
          aria-label={t('Compare season ', '比较赛季 ') + seasonLabel(row.season)} onChange={() => toggle(row.season)} />
      </label>
    }] : []),
    { key: 'season', label: t('Season', '赛季'), value: row => row.season, render: row => <Season id={row.season} /> },
    { key: 'team', label: t('Constructor', '车队'), value: row => teams[row.team]?.name, render: row => <Team id={row.team} /> },
    { key: 'chassis', label: t('Chassis', '底盘'), value: row => row.chassis },
    { key: 'starts', label: t('Starts', '发车'), numeric: true, value: row => row.starts },
    { key: 'wins', label: t('Wins', '胜'), numeric: true, value: row => row.wins, render: row => row.wins ? <strong>{num(row.wins)}</strong> : num(row.wins) },
    { key: 'poles', label: t('Poles', '杆位'), numeric: true, value: row => row.poles },
    { key: 'podiums', label: t('Podiums', '领奖台'), numeric: true, value: row => row.podiums },
    { key: 'fastestLaps', label: t('FL', '最快圈'), numeric: true, value: row => row.fastestLaps },
    { key: 'dnfs', label: t('DNFs', '退赛'), numeric: true, value: row => row.dnfs },
    { key: 'dsqs', label: t('DSQs', '取消成绩'), numeric: true, value: row => row.dsqs },
    { key: 'points', label: t('Points', '积分'), numeric: true, value: row => row.points, render: row => <strong>{pointsLabel(row.points)}</strong> },
    { key: 'championshipPos', label: t('WDC', '年度排名'), numeric: true, value: row => row.championshipPos, render: row => row.championshipPos === 1 ? <span className="brass">★ P1</span> : row.championshipPos != null ? `P${row.championshipPos}` : '—' },
    { key: 'source', label: t('Source', '来源'), render: row => <SourceNote ids={row.sources} asOf={row.asOf || reviewed} /> }
  ];
  const caption = t('Formula One season statistics', '各赛季统计');
  const mobile = row => <div className={'period-mobile-row' + (index ? ' has-pick' : '')}>
    {index && columns[0].render(row)}
    <div className="period-mobile-name"><strong><Season id={row.season} /></strong> <Team id={row.team} /></div>
    <div className="period-mobile-values"><strong>{num(row.wins)} {t(row.wins === 1 ? 'win' : 'wins', '胜')}</strong> <span className="meta">{pointsLabel(row.points)} {t('pts', '分')}</span></div>
    <p className="period-mobile-meta meta">{[row.chassis, row.championshipPos === 1 ? t('World champion', '世界冠军') : row.championshipPos != null && t(`Championship P${row.championshipPos}`, `年度第 ${row.championshipPos}`), t(row.poles === 1 ? '1 pole' : `${num(row.poles)} poles`, `${num(row.poles)} 个杆位`)].filter(Boolean).join(' · ')}</p>
    <div className="period-mobile-more"><details className="period-mobile-facts"><summary>{t('All statistics', '完整数据')}</summary><dl>{cols(t).map(([key, label, value, digits]) => <div key={key}><dt>{label}</dt><dd>{figure(value(row), digits, num)}</dd></div>)}</dl></details>
      <SourceNote ids={row.sources} asOf={row.asOf || reviewed} /></div>
  </div>;
  if (!data.length) return <Empty title={t('No official totals for this selection', '此范围暂无官方总计')}><Link href="/data/coverage">{t('See what is covered', '查看收录情况')}</Link></Empty>;
  return index ? <SortedRows data={data} columns={columns} defaultSort="-season" caption={caption} mobile={mobile}
    countLabel={t(data.length === 1 ? '1 season' : `${data.length} seasons`, `${data.length} 个赛季`)} />
    : <Rows rows={data} columns={columns} caption={caption} mobile={mobile} />;
}

function SeasonStrip({ metric, rows, team, activeSeason }) {
  const { num, t, teamName } = useLocale();
  const list = useRef(null);
  const max = Math.max(1, ...rows.map(row => row[metric] ?? 0));
  useLayoutEffect(() => {
    const strip = list.current;
    const active = strip.querySelector('[aria-current="true"]')?.parentElement;
    strip.scrollLeft = active ? active.offsetLeft - (strip.clientWidth - active.offsetWidth) / 2 : strip.scrollWidth;
  }, [activeSeason, team]);
  return <>
    <div className="season-strip-meta">
      <p className="meta">{t('★ marks title-winning seasons', '★ 为夺得年度总冠军的赛季')}</p>
      <p className="meta season-strip-legend" aria-hidden="true">
        {(team ? [team] : Object.keys(teams)).map(id =>
          <span key={id}><i className={'season-strip-swatch ' + teams[id].era} />{teamName(id)}</span>)}
      </p>
    </div>
    <ol className="season-strip" aria-label={t('Season strip', '各赛季战绩')} ref={list}>
      {rows.map(stat => {
        const id = stat.season;
        const val = stat[metric];
        const era = teams[stat.team]?.era;
        const display = metric === 'points' ? pointsLabel(val) : num(val);
        return <li key={id}>
          <Link href={seasonPath(id)} className={era} aria-current={activeSeason === id ? 'true' : undefined}
            title={`${id} · ${teamName(stat.team)} · ${display}`}>
            <span className="season-strip-year">{id}</span>
            <span className="sr-only">{teamName(stat.team)}</span>
            <span className="season-strip-graph" aria-hidden="true">
              {val > 0 && <span className="season-strip-bar" style={{ '--period-ratio': val / max }} />}
            </span>
            <strong className="num">{display}</strong>
            <small>{stat?.championshipPos === 1 ? <span className="season-strip-wdc-dot">★ P1</span> : stat?.championshipPos ? `P${stat.championshipPos}` : '—'}</small>
          </Link>
        </li>;
      })}
    </ol>
  </>;
}

export function Seasons() {
  const { t, teamName } = useLocale();
  const { params, setParams } = useRoute();
  const team = Object.hasOwn(teams, params.get('team')) ? params.get('team') : '';
  const metric = ['wins', 'poles', 'podiums', 'points'].includes(params.get('m')) ? params.get('m') : 'wins';
  const available = seasonStats.filter(row => !team || row.team === team).sort((a, b) => a.season.localeCompare(b.season));
  const season = available.find(row => row.season === params.get('season'))?.season || '';
  const rows = available.filter(row => !season || row.season === season);
  const picks = selectedSeasons(params);
  const comparisonLabel = picks.length > 1
    ? t(`Compare selected (${picks.length})`, `比较所选（${picks.length}）`)
    : picks.length === 1 ? t('Add a season', '添加对比赛季') : t('Season comparison', '赛季比较');
  const changeTeam = next => {
    const compatible = !next || seasonStats.some(row => row.team === next && row.season === season);
    setParams({ team: next, season: compatible ? season : null, page: null });
  };
  const toggle = id => {
    const next = picks.includes(id) ? picks.filter(v => v !== id) : [...picks, id].slice(0, 3);
    setParams({ s: next });
  };
  return <div className="periods">
    <PageHeader title={t('Seasons', '赛季')} />
    <Section label={t('Season strip', '各赛季战绩')} action={<Link className="meta" href="/data/coverage">{t('Coverage', '收录情况')}</Link>}>
      <div className="period-tools">
        <Segment label={t('Strip metric', '数据项')} items={[['wins', t('Wins', '胜场')], ['poles', t('Poles', '杆位')], ['podiums', t('Podiums', '领奖台')], ['points', t('Points', '积分')]]}
          value={metric} onChange={m => setParams({ m: m === 'wins' ? null : m })} />
      </div>
      <SeasonStrip metric={metric} rows={available} team={team} activeSeason={season} />
      <SourceNote ids={raceSources(available)} asOf={reviewed} />
    </Section>
    <Section className={picks.length ? 'has-comparison' : ''} label={t('All seasons', '赛季数据')}
      action={<NextLink href={withPicks('/seasons/compare', picks)}>{comparisonLabel}</NextLink>}>
      <div className="meta seasons-hint" aria-live="polite">{picks.length
        ? <>{t('Selected', '已选')}{picks.map(id =>
          <button key={id} type="button" className="chip" aria-label={t('Remove ', '移除 ') + id} onClick={() => toggle(id)}>
            {id}<X size={13} aria-hidden="true" />
          </button>)}</>
        : t('Select two or three seasons to compare.', '勾选两至三个赛季即可比较。')}</div>
      <div className="period-tools seasons-tools">
        <Segment label={t('Constructor', '车队')} items={[['', t('All', '全部')], ...Object.keys(teams).map(id => [id, teamName(id)])]}
          value={team} onChange={changeTeam} />
        <Select label={t('Season', '赛季')} value={season} all={t('All seasons', '所有赛季')}
          choices={available.toReversed().map(({ season: id }) => [id, id])} onChange={v => setParams({ season: v, page: null })} />
        {(team || season) && <button type="button" className="text-button" onClick={() => setParams({ team: null, season: null, page: null })}>
          {t('Clear filters', '清除筛选')}
        </button>}
      </div>
      <StatRows data={rows} index picks={picks} toggle={toggle} />
    </Section>
  </div>;
}

export function PeriodRaces({ rows, note = true }) {
  const { t } = useLocale();
  return <>
    {note && <SelectedNote />}
    {rows.length ? <ul className="period-entries">{rows.map(row => <li key={row.id}><RaceRow row={row} /></li>)}</ul>
      : <Empty title={t('No race entries in this scope', '此范围暂无比赛记录')}><Link href="/data/coverage">{t('See coverage', '查看收录情况')}</Link></Empty>}
    {!!rows.length && <SourceNote ids={raceSources(rows)} selectedScope />}
  </>;
}

export function PeriodWins({ rows }) {
  const { t } = useLocale();
  return <>
    <SelectedNote kind="wins" />
    {rows.length ? <ul className="period-entries">{rows.map(w => <li key={w.id}><WinRow win={w} /></li>)}</ul>
      : <Empty title={t('No victories in this scope', '此范围暂无分站胜利')} />}
    {!!rows.length && <SourceNote ids={raceSources(rows)} selectedScope />}
  </>;
}

export function PeriodRecords({ items }) {
  const { t, date } = useLocale();
  return <ul className="period-entries">{items.map(row => <li className="period-fact" key={row.id}>
    <div className="label brass"><span aria-hidden="true">{row.type === 'milestone' ? '◆' : '◇'}</span> {date(row.date)}</div>
    <h3><Link href={'/records/' + row.id}>{t(row.title)}</Link></h3><p>{t(row.detail)}</p>
    <SourceNote ids={row.sources} asOf={row.date} />
  </li>)}</ul>;
}

export function PeriodHonours({ items }) {
  const { t } = useLocale();
  return <ShowMore items={items} first={6} className="period-entries period-honours" noun={t('honours', '项')}>{row => <li className="period-fact" key={row.id}>
    <h3><Link href={'/honours#' + row.id}>{t(row.title, row.zhTitle || row.title)}</Link></h3>
    <p className="meta"><Season id={row.season} /></p>
    {row.team && <Team id={row.team} />}
    <SourceNote ids={row.sources} />
  </li>}</ShowMore>;
}

function SeasonProgression({ seasons, samples, id = 'season-pace' }) {
  const { t } = useLocale();
  const { params, setParams, navigate } = useRoute();
  const metric = params.get('pace') === 'wins' ? 'wins' : 'points';
  const series = seasons.map((s, i) => ({ key: s, label: s, color: 'cat' + (i + 1) }));
  const maxLen = Math.max(0, ...samples.map(list => list.length));
  const data = Array.from({ length: maxLen }, (_, idx) => {
    const item = { id: String(idx + 1), label: t(`Rd ${idx + 1}`, `第 ${idx + 1} 站`), shortLabel: t(`Rd ${idx + 1}`, String(idx + 1)) };
    seasons.forEach((s, i) => {
      const slice = samples[i].slice(0, idx + 1);
      item[s] = idx < samples[i].length ? (metric === 'wins' ? slice.filter(r => r.win).length : sum(slice, 'points')) : null;
    });
    return item;
  });
  if (!maxLen) return <Empty title={t('Race-by-race data unavailable', '暂无逐场数据')} />;
  return <>
    <div className="period-tools">
      <Segment label={t('Cumulative metric', '累计指标')} items={[['points', t('Cumulative points', '累计积分')], ['wins', t('Cumulative wins', '累计胜场')]]}
        value={metric} onChange={pace => setParams({ pace: pace === 'wins' ? pace : null })} />
    </div>
    <ChartFrame id={id} title={metric === 'wins' ? t('Cumulative Grand Prix wins by round', '累计胜场') : t('Cumulative Drivers’ Championship points by round', '累计积分')}
      subtitle={t('Points systems changed in 2010 (10→25 pts/win) and with Sprints (2021–2026).', '2010 年起每胜由 10 分改为 25 分，2021 年起增加冲刺赛积分。')}
      rows={data} series={series} kind="step" ids={raceSources(samples.flat())} selectedScope
      onPoint={seasons.length === 1 ? pt => { const r = samples[0][Number(pt.id) - 1]; if (r) navigate(racePath(r)); } : undefined} />
  </>;
}

export function SeasonDetail({ id }) {
  const { t, num, date } = useLocale();
  const stat = seasonStats.find(r => r.season === id);
  const racesHere = seasonRaces(id);
  const winsHere = seasonWins(id);
  const acc = honours.filter(r => r.season === id);
  const rec = records.filter(r => r.race && byRace[r.race]?.season === id);
  const tabs = [['period-overview', t('Overview', '概览')], ['period-wins', t('Wins', '胜场')], ['period-races', t('Races', '比赛')], ['period-compare', t('Compare', '比较')]];
  const teammate = stat?.teammate;
  return <div className="periods">
    <PageHeader title={id} detail era={stat ? teams[stat.team]?.era : undefined}
      description={stat ? t(`${teams[stat.team]?.name} · ${stat.chassis || ''} · ${num(stat.wins)} wins, ${num(stat.poles)} poles and ${pointsLabel(stat.points)} points (WDC P${stat.championshipPos}).`, `${teams[stat.team]?.name} · ${stat.chassis || ''} · ${num(stat.wins)} 胜、${num(stat.poles)} 杆、${pointsLabel(stat.points)} 分（年度第 ${stat.championshipPos}）。`) : ''}
      action={<PosterButton spec={{ kind: 'season', seasonId: id }} label={t('Season poster', '生成海报')} />}
      meta={<>{stat && <Team id={stat.team} />} · {stat?.status === 'complete' ? t('Completed season', '赛季已结束') : t('In progress', '进行中')} · {t('As of', '截至')} {date(stat?.asOf || reviewed)}</>} />
    <PeriodTabs items={tabs} />
    <Section id="period-overview" label={t('Season ledger', '数据总览')}>
      {stat && <Stats items={[
        [t('WDC position', '车手排名'), stat.championshipPos === 1 ? '★ P1' : `P${stat.championshipPos}`],
        [t('Points', '总积分'), pointsLabel(stat.points)],
        [t('Starts', '正赛发车'), num(stat.starts)],
        [t('Wins', '胜场'), num(stat.wins)],
        [t('Poles', '杆位'), num(stat.poles)],
        [t('Podiums', '领奖台'), num(stat.podiums)],
        [t('DNFs', '退赛'), num(stat.dnfs)],
        [t('Disqualifications', '取消成绩'), num(stat.dsqs)]
      ]} ids={stat.sources} asOf={stat.asOf || reviewed} />}
      {teammate && <Notice>
        {t(`Teammate benchmark: ${teammate} — ${pointsLabel(stat.teammatePoints)} pts (WDC P${stat.teammatePos ?? '—'}).`, `队友：${teammate} — ${pointsLabel(stat.teammatePoints)} 分（年度第 ${stat.teammatePos ?? '—'}）。`)}
      </Notice>}
    </Section>
    <Section label={t('Championship trajectory', '赛季走势')}><SeasonProgression seasons={[id]} samples={[racesHere]} /></Section>
    <Section id="period-wins" label={t('Victories this season', '本赛季胜场')} action={<NextLink href={scoped('/wins', 'season', id)}>{t('Open in Win Archive', '在胜场列表查看')}</NextLink>}>
      <PeriodWins rows={winsHere} />
    </Section>
    <Section id="period-races" label={t('All Grands Prix', '本赛季比赛')} action={<NextLink href={scoped('/races', 'season', id)}>{t('Open in Race Centre', '在比赛列表查看')}</NextLink>}>
      <PeriodRaces rows={racesHere} />
    </Section>
    {(rec.length > 0 || acc.length > 0) && <Section label={t('Honours and records', '本赛季荣誉与纪录')}><PeriodRecords items={rec} /><PeriodHonours items={acc} /></Section>}
    <Section id="period-compare" label={t('Compare seasons', '比较赛季')}>
      <NextLink href={'/seasons/compare?' + new URLSearchParams({ s: [id, id === '2020' ? '2008' : '2020'].join(',') })}>{t('Open in season comparison', '打开赛季比较')}</NextLink>
    </Section>
    <PrevNext rows={seasonIds.map(s => ({ id: s }))} active={id} path={row => seasonPath(row.id)} label={row => row.id} />
  </div>;
}

export function SeasonCompare() {
  const { t, num, zh } = useLocale();
  const { params, setParams, navigate } = useRoute();
  const ids = params.has('s') ? selectedSeasons(params) : ['2008', '2020', '2026'];
  const stats = ids.map(id => seasonStats.find(r => r.season === id));
  const samples = ids.map(id => seasonRaces(id));
  const update = next => setParams({ s: next.length ? next : 'none' });
  const visibleRows = cols(t);
  return <div className="periods">
    <PageHeader title={t('Season comparison', '赛季比较')}
      description={t('Compare up to three Formula One seasons side by side across wins, poles, podiums, points and reliability.', '并列比较最多三个赛季。')}
      meta={t('Note: F1 changed from 10-8-6 points (2007–2009) to 25-18-15 (2010–present) and added Sprints from 2021.', '积分规则有过变化：2010 年起每胜由 10 分改为 25 分，2021 年起增加冲刺赛积分。')} />
    <Section label={t('Statistics', '数据比较')} action={<NextLink href={withPicks('/seasons', params.has('s') ? ids : [])}>{t('All seasons', '全部赛季')}</NextLink>}>
      {ids.length < 3 && <div className="period-tools">
        <Select label={t('Add a season', '添加赛季')} all={t('Choose a season', '选择赛季')} choices={seasonIds.filter(id => !ids.includes(id)).toReversed().map(id => [id, id])} value="" onChange={id => { if (id) update([...ids, id]); }} />
      </div>}
      {ids.length ? <div className="period-compare-wrap" role="region" aria-label={t('Season comparison table', '赛季比较表')} tabIndex={0}>
        <table className={'period-compare' + (ids.length === 3 ? ' period-compare-three' : '')}>
          <caption className="sr-only">{t('Season comparison table', '赛季比较表')}</caption>
          <thead><tr><th scope="col">{t('Metric', '数据项')}</th>{ids.map((id, i) => <th scope="col" key={id}>
            <div className="period-compare-heading"><Season id={id} /><button type="button" className="icon-button" aria-label={t('Remove ', '移除 ') + id} onClick={() => update(ids.filter(item => item !== id))}><X size={14} /></button></div>
            {stats[i] && <div className="meta"><Team id={stats[i].team} /><br />{stats[i].chassis || ''}</div>}
          </th>)}</tr></thead>
          <tbody>
            {visibleRows.map(([key, label, value, digits]) => {
              const numbers = stats.map(r => r ? value(r) : null);
              const comparable = numbers.filter(Number.isFinite);
              const best = comparable.length > 1 && key !== 'starts' ? (['dnfs', 'dsqs', 'championshipPos'].includes(key) ? Math.min(...comparable) : Math.max(...comparable)) : null;
              const singleBest = comparable.filter(n => n === best).length === 1;
              return <tr key={key}><th scope="row">{key === 'dsqs' && !zh ? <abbr title={label}>DSQs</abbr> : label}</th>
                {numbers.map((n, i) => <td key={ids[i]} className={n === best && singleBest ? 'period-best' : ''}>
                  {key === 'championshipPos' && n != null ? `P${n}` : figure(n, digits, num)}
                  {n === best && singleBest && <span className="sr-only">{t('Best', '最佳')}</span>}
                </td>)}
              </tr>;
            })}
            <tr className="period-teammates"><th scope="row">{t('Teammate', '队友')}</th>
              {stats.map((r, i) => <td key={ids[i]}>{r?.teammate ? <>
                {r.teammate} <small>{pointsLabel(r.teammatePoints)} {t('pts', '分')}</small>
              </> : '—'}</td>)}
            </tr>
          </tbody>
        </table>
      </div> : <Empty title={t('Choose a season to compare', '选择要比较的赛季')} />}
    </Section>
    {ids.length > 0 && <Section label={t('Season totals', '赛季总计')}>
      <ChartFrame id="compare-season-wins" title={t('Wins, poles and podiums', '胜场、杆位与领奖台对比')}
        rows={ids.map((id, i) => ({ id, label: id, wins: stats[i]?.wins ?? 0, poles: stats[i]?.poles ?? 0, podiums: stats[i]?.podiums ?? 0 }))}
        series={[{ key: 'wins', label: t('Wins', '胜场'), color: 'cat1' }, { key: 'poles', label: t('Poles', '杆位'), color: 'cat2' }, { key: 'podiums', label: t('Podiums', '领奖台'), color: 'cat3' }]}
        ids={raceSources(stats.filter(Boolean))} onPoint={r => navigate(seasonPath(r.id))} />
    </Section>}
    {ids.length > 0 && <Section label={t('Round-by-round progression', '逐站累计走势')}><SeasonProgression seasons={ids} samples={samples} id="compare-pace" /></Section>}
  </div>;
}
