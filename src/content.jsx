import { useId, useState } from 'react';
import { ArrowRight, Award, ChevronDown, ChevronRight, Crown, Flame, Medal, Target, Trophy } from 'lucide-react';
import { Barcode, ChartFrame } from './charts.jsx';
import { releases } from './changelog.js';
import { byRace, chapters, circuits, eraTotals, honours, issues, player, races, records, reviewed, seasonStats, snapshot, sources, teams, timeline, wins } from './archive.js';
import { circuitLabel, gpLabel, gridDisplay, pointsLabel, raceOutcome, seasonLabel, teamZhNames, useLocale, winLabel } from './locale.jsx';
import { ArchivePhoto } from './media.jsx';
import { finishTier, seasonPath, byDate, circuitPath, circuitText, matchesTokens, normalise, raceFilters, racePath, racePredicate, raceSources, raceTotals, scoped, winPath } from './model.js';
import { Link, useRoute } from './router.jsx';
import { ActiveFilters, ArchiveHeader, CircuitLink, Empty, MoreButton, NextLink, Notice, PageHeader, RaceRow, Rows, Section, Segment, Select, SelectedNote, ShowMore, SortedRows, SourceNote, Stats, Team, TeamFlag, TeamMark, WinNo } from './ui.jsx';
import { PosterButton } from './posterTrigger.jsx';
import './circuits.css';

const recentDate = byDate.at(-1)?.date;
const coverage = (rows, key) => rows.filter(row => row[key] != null).length;

function Chapters() {
  const { t, num } = useLocale();
  return <ul className="chapters">{chapters.toReversed().map(row => {
    const total = eraTotals[row.id];
    return <li key={row.id}>
      <Link href={row.url} className={'chapter ' + row.id}>
        <span className="chapter-name"><TeamMark id={row.id} /><span><strong>{t(row.name)}</strong><small>{row.date}</small></span></span>
        {total && <span className="chapter-stat">
          <strong>{num(total.wins)} {t('W', '胜')}</strong>
          <small>{num(total.starts)} {t('starts', '场')} · {num(total.titles)} {t('WDC', '次车手冠军')}</small>
        </span>}
        <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </li>;
  })}</ul>;
}

function SeasonFocus() {
  const { t, teamName } = useLocale();
  const { params, setParams } = useRoute();
  const stats = seasonStats.toSorted((a, b) => b.season.localeCompare(a.season));
  const active = stats.find(s => s.season === params.get('year')) || stats[0];
  const latest = byDate.filter(r => r.season === active.season).slice(-3).reverse();
  return <section className="season-focus" aria-label={t('Season results', '赛季成绩')}>
    <div className="focus-heading">
      <label className="season-trigger">
        <select aria-label={t('Choose season', '选择赛季')} value={active.season}
          onChange={e => setParams({ year: e.target.value }, { replace: true })}>
          {stats.map(s => <option key={s.season} value={s.season}>{s.season} · {teamName(s.team)}</option>)}
        </select>
        <strong>{active.season} {t('season', '赛季')}</strong><ChevronDown size={18} />
      </label>
      <NextLink href={seasonPath(active.season)}>{t('Full calendar', '逐站赛历')}</NextLink>
    </div>
    <div className="focus-car">
      <Team id={active.team} /><span>{active.chassis} · #{active.carNumber}</span>
      <strong>{active.championshipPos === 1 ? t('World champion', '车手世界冠军') : t('WDC P', '年度 P') + active.championshipPos}</strong>
      <span>{pointsLabel(active.points)} {t('pts', '分')}</span>
    </div>
    <ul className="compact-list">{latest.map(row => <li key={row.id}><RaceRow row={row} /></li>)}</ul>
  </section>;
}

export function Home() {
  const { t, num } = useLocale();
  const champions = seasonStats.filter(stat => stat.championshipPos === 1);
  const destinations = [
    ['/races', t('Races', '大奖赛'), t('Qualifying, grid & results', '排位、发车与赛果')],
    ['/circuits', t('Circuits', '赛道'), t(`${Object.keys(circuits).length} tracks`, `${Object.keys(circuits).length} 条赛道`)],
    ['/wins', t('Wins', '分站冠军'), t('Winning margins', '亚军与夺冠优势')],
    ['/seasons', t('Seasons', '赛季'), t('Standings & comparisons', '车手排名与赛季比较')],
    ['/career', t('Constructors', '车队与队友'), t('Head-to-heads', '同场排位与正赛对比')],
    ['/lab', t('Analytics', '数据分析'), t('Grid to finish', '发车与名次变化')],
    ['/journey', t('Journey', '来时路'), t('Stevenage to Ferrari', '从童年到七冠')],
    ['/records', t('Records', '纪录'), t('Milestones & Grand Chelems', '里程碑与大满贯')]
  ];
  return <>
    <section className="home-intro">
      <div className="home-intro-text">
        <div className="home-eyebrow-row">
          <p className="label">{t('Formula One · Driver archive', 'F1 车手生涯档案')}</p>
          <PosterButton spec={{ kind: 'career' }} variant="hero" label={t('Share poster', '分享海报')} />
        </div>
        <h1 lang="en">{player.name}</h1>
        <Link className="title-count" href="/honours">
          <strong>{snapshot.titles}×</strong>{t('World Drivers’ Champion', 'F1 车手世界冠军')}<ChevronRight size={17} />
        </Link>
        <nav className="champion-years" aria-label={t('Championship seasons', '夺冠赛季')}>
          {champions.map(s => <Link key={s.season} className={s.team} href={seasonPath(s.season)}>{s.season}</Link>)}
        </nav>
        <div className="driver-totals">
          {[
            ['/races', snapshot.starts, t('Starts', '正赛发车')],
            ['/wins', snapshot.wins, t('GP wins', '分站冠军')],
            ['/races?pole=1', snapshot.poles, t('Poles', '杆位')],
            ['/races?tier=podium', snapshot.podiums, t('Podiums', '领奖台')]
          ].map(([url, count, label]) => <Link key={url} href={url}><strong>{num(count)}</strong>{label}</Link>)}
        </div>
      </div>
      <ArchivePhoto id="cover" hero />
    </section>
    <div className="home-sections">
      <SeasonFocus />
      <Section label={t('Team eras', '车队生涯')} action={<NextLink href="/career">{t('Teammates', '队友对比')}</NextLink>}><Chapters /></Section>
    </div>
    <nav className="home-destinations" aria-label={t('Explore the archive', '浏览全站')}>
      {destinations.map(([href, label, description]) => <Link className="destination" key={href} href={href}>
        <strong>{label}</strong><small>{description}</small><ArrowRight size={15} className="destination-arrow" aria-hidden="true" />
      </Link>)}
    </nav>
    <Section label={t('Season results', '各赛季战绩')} action={<NextLink href="/data/coverage">{t('Archive coverage', '收录情况')}</NextLink>}>
      <Barcode rows={races} />
    </Section>
  </>;
}

export function Timeline() {
  const { t, zh, hant, date, num } = useLocale();
  const { params, setParams } = useRoute();
  const scope = params.get('team') || 'all';
  const kind = params.get('type') || '';
  const order = params.get('order') || 'desc';
  const zoom = params.get('zoom') || 'career';
  const glyph = { transfer: '▲', debut: '○', junior: '□', honour: '■', record: '◇', milestone: '◆', setback: '▽', dnf: '╳', race: '●' };
  const labels = {
    debut: t('Debut', '首秀'),
    junior: t('Karting & junior', '卡丁与青年赛'),
    transfer: t('Team change', '更换车队'),
    honour: t('Honour', '荣誉'),
    record: t('Record', '纪录'),
    milestone: t('Milestone', '里程碑'),
    setback: t('Title heartbreak & drought', '争议与低谷'),
    dnf: t('Mechanical DNF', '重大退赛'),
    race: t('Grand Prix', '大奖赛')
  };
  const raceEvents = races.map(row => ({
    ...row, id: 'race-' + row.id, type: 'race',
    title: [row.season + ' ' + row.gp, row.season + ' ' + gpLabel(row.gp, zh, hant)],
    text: [`${teams[row.team]?.name} · ${raceOutcome(row, t)} · ${pointsLabel(row.points)} pts`, `${teamZhNames[row.team] || teams[row.team]?.name} · ${raceOutcome(row, t)} · ${pointsLabel(row.points)} 分`],
    url: racePath(row)
  }));
  const events = (zoom === 'career' && kind !== 'race' ? timeline : [...timeline, ...raceEvents])
    .filter(row => (!kind || kind === row.type) && (scope === 'all' || row.team === scope))
    .toSorted((a, b) => (order === 'asc' ? 1 : -1) * a.date.localeCompare(b.date));
  const groups = Object.groupBy(events, row => row.date.slice(0, zoom === 'month' && row.date.length >= 7 ? 7 : 4));
  const groupKeys = Object.keys(groups).sort((a, b) => (order === 'asc' ? 1 : -1) * a.localeCompare(b));
  const years = [...new Set(groupKeys.map(key => key.slice(0, 4)))];
  function jump(year) {
    const id = groupKeys.find(key => key.startsWith(year));
    const section = document.getElementById('timeline-' + id);
    section?.focus({ preventScroll: true });
    section?.scrollIntoView({ block: 'start' });
  }
  return <>
    <PageHeader title={t('Timeline', '时间线')}
      meta={num(events.length) + ' ' + t(events.length === 1 ? 'event' : 'events', '个事件')}
      action={<NextLink href="/journey">{t('The Road Here', '阅读来时路')}</NextLink>} />
    {years.length > 1 && <Section className="timeline-rail" label={t('Jump to year', '按年份跳转')}>
      <div className="timeline-rail-wrap" key={order + scope + kind + zoom}>
        <div className="timeline-rail-grid">
          {years.map(year => <div key={year}>
            <div className={'timeline-band ' + (year < 2007 ? 'early' : year < 2013 ? 'mclaren' : year < 2025 ? 'mercedes' : 'ferrari')} aria-hidden="true" />
            <button className="timeline-jump" onClick={() => jump(year)}>{year}</button>
          </div>)}
        </div>
      </div>
    </Section>}
    <div className="tools page-pad timeline-tools timeline-filters">
      <Segment label={t('Constructor scope', '车队范围')} value={scope}
        items={[['all', t('All', '全部')], ['mclaren', t('McLaren')], ['mercedes', t('Mercedes')], ['ferrari', t('Ferrari')]]}
        onChange={team => setParams({ team: team === 'all' ? null : team })} />
      <Select label={t('Type', '类型')} value={kind} all={t('All types', '全部类型')} choices={Object.entries(labels)} onChange={type => setParams({ type })} />
      <details className="menu timeline-options">
        <summary>{t('Display', '显示选项')} <ChevronDown size={14} aria-hidden="true" /></summary>
        <div className="popup">
          <Select label={t('Display', '显示内容')} value={zoom} choices={[['career', t('Key events', '仅大事')], ['season', t('Include races', '含全部分站')], ['month', t('By month with races', '含分站，按月分组')]]} onChange={zoom => setParams({ zoom })} />
          <Select label={t('Order', '顺序')} value={order} choices={[['desc', t('Newest first', '最新在前')], ['asc', t('Oldest first', '最早在前')]]} onChange={order => setParams({ order })} />
        </div>
      </details>
    </div>
    {events.length ? groupKeys.map(key => <section className="timeline-year" key={key} tabIndex={-1} id={'timeline-' + key}>
      <h3>{date(key)}</h3>
      <ol className="compact-list">{groups[key].map(row => <li id={'e-' + row.date + '-' + row.id} className="timeline-event" key={row.id}>
        <span className={'event-glyph ' + (['record', 'milestone', 'honour'].includes(row.type) ? 'brass' : '')} aria-hidden="true">{glyph[row.type]}</span>
        <span className="meta catalogue">{date(row.date, true)} · {labels[row.type]}</span>
        <div className="event-title"><Link href={row.url}>{t(row.title)}</Link></div>
        <p className="meta">{t(row.text)}</p>
        <SourceNote ids={row.sources} asOf={row.date} />
      </li>)}</ol>
    </section>) : <Empty action={<button className="text-button" onClick={() => setParams({ team: null, type: null, zoom: null })}>{t('Clear all', '清除全部')}</button>} />}
    <Section className="section-gap" label={t('Career race barcode', '各赛季战绩')}><Barcode rows={races} id="timeline-barcode" /></Section>
  </>;
}

export function Circuits({ id }) {
  const { t, zh, hant, num, date, teamName } = useLocale();
  const { params, setParams, navigate } = useRoute();
  const scope = params.get('scope') || '';
  const view = params.get('view') === 'scatter' ? 'scatter' : 'table';
  const minimum = Math.max(1, Number(params.get('min-starts')) || 1);
  const query = normalise(params.get('q'));
  const filter = new URLSearchParams(params);
  filter.delete('q');
  const filtered = races.filter(row => racePredicate(row, filter));
  const grouped = Object.groupBy(filtered, row => row.circuit);
  const ranking = Object.entries(grouped)
    .map(([cid, rows]) => {
      const meta = circuits[cid] || { id: cid, name: cid };
      const tot = raceTotals(rows);
      return {
        ...meta, id: cid, label: zh ? circuitLabel(meta.name, true, hant) : (meta.shortName || meta.name),
        rows, ...tot,
        first: rows.map(r => r.date).sort()[0],
        last: rows.map(r => r.date).sort().at(-1)
      };
    })
    .filter(row => {
      if (row.starts < minimum) return false;
      if (scope === 'won' && row.wins < 1) return false;
      if (scope === 'unwon' && row.wins > 0) return false;
      if (!query) return true;
      const events = [...new Set(row.rows.map(r => r.gp))];
      const text = normalise([circuitText(row), row.country?.replaceAll('-', ' '),
        ...events, ...events.map(gp => gpLabel(gp, true))].join(' '));
      return matchesTokens(text, query);
    });
  const maximum = Math.max(1, ...ranking.map(row => row.wins));
  const columns = [
    { key: 'circuit', label: t('Circuit', '赛道'), value: row => row.label, render: row => <CircuitLink id={row.id} mark /> },
    { key: 'starts', label: t('Starts', '发车'), value: row => row.starts, numeric: true },
    { key: 'wins', label: t('Wins', '胜场'), value: row => row.wins, numeric: true, render: row => <>{row.wins}<span className="inline-statbar" aria-hidden="true"><i style={{ width: 100 * row.wins / maximum + '%' }} /></span></> },
    { key: 'poles', label: t('Poles', '杆位'), value: row => row.poles, numeric: true },
    { key: 'podiums', label: t('Podiums', '领奖台'), value: row => row.podiums, numeric: true },
    { key: 'fastestLaps', label: t('FL', '最快圈'), value: row => row.fastestLaps, numeric: true },
    { key: 'points', label: t('Points', '积分'), value: row => row.points, numeric: true, render: row => pointsLabel(row.points) },
    { key: 'first', label: t('First raced', '首次出战'), value: row => row.first, render: row => <Link href={racePath(row.rows.find(r => r.date === row.first))}>{date(row.first, true)}</Link> }
  ];

  if (id) {
    const c = circuits[id];
    const rows = races.filter(row => row.circuit === id).toSorted((a, b) => a.date.localeCompare(b.date));
    const stats = raceTotals(rows);
    const finPositions = rows.map(r => r.position).filter(p => p != null);
    const bestPos = finPositions.length ? Math.min(...finPositions) : null;
    const circuitWins = wins.filter(w => byRace[w.race]?.circuit === id);
    return <>
      <PageHeader eyebrow={zh ? <span lang="en">{c.name}</span> : undefined}
        title={circuitLabel(c.name, zh, hant)}
        description={<><TeamFlag id={c.country} /> <span lang="en">{c.locality}</span></>}
        number={<>{stats.wins} <small>{t('wins at this circuit', '场胜利')}</small></>} detail />
      <SelectedNote />
      <Section label={t('Circuit ledger', '数据总览')}>
        <Stats items={[
          [t('Starts', '发车'), stats.starts],
          [t('Wins', '胜场'), stats.wins],
          [t('Poles', '杆位'), stats.poles],
          [t('Podiums', '领奖台'), stats.podiums],
          [t('Fastest laps', '最快圈'), stats.fastestLaps],
          [t('Best finish', '最高完赛'), bestPos != null ? 'P' + bestPos : '—'],
          [t('Total points', '累计积分'), pointsLabel(stats.points)],
          [t('Win rate', '胜率'), stats.winRate != null ? num(stats.winRate, 1) + '%' : '—']
        ]} ids={raceSources(rows)} asOf={rows.at(-1)?.date} selectedScope />
      </Section>
      <Section label={t('Grand Prix strip', '历次比赛')} action={<NextLink href={scoped('/races', 'circuit', id)}>{t('Open in Race Centre', '在比赛列表查看')}</NextLink>}>
        <ul className="opponent-strip">{rows.map(row => <li key={row.id}>
          <Link href={racePath(row)} title={`${date(row.date, true)} · ${row.gp}`}>
            <span className={'result ' + 'finish-' + finishTier(row)}>{raceOutcome(row, t)}</span>
            <small>{row.season}</small>
          </Link>
        </li>)}</ul>
        <ShowMore className="compact-list" first={6} items={rows.toReversed()} noun={t('races', '场')}>{row => <li key={row.id}><RaceRow row={row} /></li>}</ShowMore>
        <SourceNote ids={raceSources(rows)} asOf={rows.at(-1)?.date} selectedScope />
      </Section>
      <Section label={t('Victories at this circuit', '在此夺冠')} action={<NextLink href={scoped('/wins', 'circuit', id)}>{t('Open in Victory Archive', '在胜场列表查看')}</NextLink>}>
        {circuitWins.length
          ? <ul className="ruled-list">{circuitWins.map(w => {
              const r = byRace[w.race];
              return <li key={w.id}><WinNo win={w} /> · <Link href={racePath(r)}>{date(r.date, true)} · <Team id={r.team} plain /></Link>{w.margin ? ' · ' + w.margin : ''}</li>;
            })}</ul>
          : <p className="meta">{t('No Formula One victory recorded at this circuit in the archive.', 'Hamilton 尚未在这条赛道夺冠。')}</p>}
      </Section>
    </>;
  }

  const countLabel = ranking.length + ' ' + t(ranking.length === 1 ? 'circuit' : 'circuits', '条赛道');
  const filterKeys = [...raceFilters, 'min-starts'];
  const moreCount = [params.get('team'), minimum > 1].filter(Boolean).length;
  const sortKey = params.get('sort')?.split(',')[0].replace(/^-/, '');
  const detail = row => {
    if (sortKey === 'first') return t('First raced', '首次出战') + ' · ' + date(row.first, true);
    if (sortKey === 'points') return pointsLabel(row.points) + ' ' + t('pts', '分');
    if (sortKey === 'podiums') return row.podiums + ' ' + t(row.podiums === 1 ? 'podium' : 'podiums', '次领奖台');
    if (sortKey === 'fastestLaps') return row.fastestLaps + ' ' + t(row.fastestLaps === 1 ? 'fastest lap' : 'fastest laps', '次最快圈');
    return row.poles + ' ' + t(row.poles === 1 ? 'pole' : 'poles', '次杆位');
  };
  return <>
    <ArchiveHeader title={t('Circuits', '赛道')} through={recentDate}
      label={t('Find a circuit', '搜索赛道')} placeholder={t('Circuit, city or Grand Prix', '搜索赛道、城市或大奖赛')} />
    <section aria-label={t('Circuit records', '各赛道战绩')}>
      <div className="tools opponent-tools">
        <Segment label={t('Circuit outcome', '胜场筛选')} items={[['', t('All', '全部')], ['won', t('Won', '曾夺冠')], ['unwon', t('Winless', '未夺冠')]]} value={scope} onChange={scope => setParams({ scope, page: null })} />
        <Segment label={t('Circuit view', '赛道视图')} items={[['table', t('Table', '数据表')], ['scatter', t('Scatter', '散点图')]]} value={view} onChange={view => setParams({ view })} />
        <details className="menu more-filters">
          <summary>{t('More filters', '更多筛选')}{moreCount > 0 && ' · ' + moreCount}<ChevronDown size={14} aria-hidden="true" /></summary>
          <div className="popup">
            <Select label={t('Constructor', '车队')} value={params.get('team')} all={t('All constructors', '全部车队')} choices={Object.keys(teams).map(id => [id, teamName(id)])} onChange={team => setParams({ team, page: null })} />
            <Select label={t('Minimum starts', '最少发车')} value={String(minimum)} choices={[1, 2, 3, 5, 10].map(n => [String(n), String(n)])} onChange={n => setParams({ 'min-starts': n === '1' ? null : n, page: null })} />
          </div>
        </details>
      </div>
      <ActiveFilters keys={filterKeys} values={params} setValues={setParams} inlineSearch />
      {view === 'scatter' && ranking.length > 0 && <p className="meta" aria-live="polite">{countLabel}</p>}
      {ranking.length === 0 ? <Empty action={<button className="text-button" onClick={() => setParams(Object.fromEntries([...filterKeys, 'scope', 'page'].map(key => [key, null])))}>{t('Reset filters', '重置筛选')}</button>}>
        {t('Try another circuit name or fewer filters.', '可换个赛道名称，或减少筛选条件。')}</Empty> : view === 'scatter' ?
        <ChartFrame id="circuits-scatter" title={t('Wins by circuit and race starts', '按赛道查看胜场与发车次数')} subtitle={t('Selected Grands Prix · horizontal axis: starts', '所选大奖赛 · 横轴为发车次数')}
          ids={raceSources(filtered)} asOf={recentDate} selectedScope kind="scatter"
          rows={ranking.map(row => ({ ...row, x: row.starts }))}
          series={[{ key: 'wins', label: t('Wins', '胜场') }]} onPoint={row => navigate(circuitPath(row.id))} />
        : <SortedRows data={ranking} columns={columns} caption={t('Circuit ranking', '赛道战绩排名')} defaultSort="-wins" countLabel={countLabel}
            onSelect={row => navigate(circuitPath(row.id))}
            mobile={row => <Link href={circuitPath(row.id)} className="circuit-row">
              <TeamFlag id={row.country} />
              <span>{row.label}<span className="meta">{row.starts} {t(row.starts === 1 ? 'start' : 'starts', '场')} · {detail(row)}</span></span>
              <strong>{row.wins} {t(row.wins === 1 ? 'win' : 'wins', '胜')}</strong>
              <ChevronRight size={16} aria-hidden="true" />
            </Link>} />}
      <SourceNote ids={raceSources(filtered)} asOf={recentDate} selectedScope />
    </section>
  </>;
}

function CrownEmblem() {
  const gid = useId().replace(/:/g, '');
  const orbId = 'crown-orb-' + gid;
  const bandId = 'crown-band-' + gid;
  return <svg className="crown-emblem" viewBox="0 0 180 210" role="img" aria-hidden="true">
    <defs>
      <radialGradient id={orbId} cx="40%" cy="32%" r="68%">
        <stop offset="0%" stopColor="var(--hero-text)" stopOpacity="0.96" />
        <stop offset="48%" stopColor="var(--hero-brass)" />
        <stop offset="100%" stopColor="var(--hero-brass)" stopOpacity="0.65" />
      </radialGradient>
      <linearGradient id={bandId} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="var(--hero-brass)" stopOpacity="0.9" />
        <stop offset="100%" stopColor="var(--hero-brass)" stopOpacity="0.45" />
      </linearGradient>
    </defs>
    <circle cx="90" cy="84" r="68" fill="none" stroke="var(--hero-brass)" strokeOpacity="0.24" strokeWidth="1" />
    <circle cx="90" cy="84" r="57" fill="none" stroke="var(--hero-brass)" strokeOpacity="0.4" strokeWidth="1" strokeDasharray="3 5" />
    <path d="M52 108 L44 58 L69 78 L90 42 L111 78 L136 58 L128 108 Z" fill={`url(#${orbId})`} />
    <circle cx="44" cy="54" r="4" fill="var(--hero-brass)" />
    <circle cx="90" cy="37" r="5" fill="var(--hero-text)" />
    <circle cx="136" cy="54" r="4" fill="var(--hero-brass)" />
    <rect x="48" y="114" width="84" height="10" rx="2" fill={`url(#${bandId})`} />
    <text x="90" y="146" textAnchor="middle" fill="var(--hero-brass)" fontSize="22" fontWeight="700" letterSpacing="2">7×</text>
    <rect x="34" y="158" width="112" height="24" rx="3" fill="var(--hero-background)" stroke="var(--hero-brass)" strokeOpacity="0.6" strokeWidth="1.2" />
    <text x="90" y="174" textAnchor="middle" fill="var(--hero-brass)" fontSize="10.5" fontWeight="600" letterSpacing="2.4">2008 – 2020</text>
  </svg>;
}

function SevenTitlesShowcase({ wdcHonours }) {
  const { t, zh, num } = useLocale();
  const years = wdcHonours.map(h => h.season).sort();
  return <article className="ballon-showcase seven-crowns-showcase" id="seven-world-titles" aria-labelledby="crown-showcase-title">
    <div className="ballon-copy">
      <div className="ballon-header-row">
        <div className="ballon-heading">
          <h2 id="crown-showcase-title">{zh ? t('7× World Drivers’ Champion', '七届 F1 世界车手总冠军') : '7× F1 World Champion'}</h2>
          <span className="ballon-en"><span lang="en">Sir Lewis Hamilton</span> · {t('2008 – 2020 · Knight Bachelor (2021)', '2008 – 2020 · 2021 年授爵')}</span>
        </div>
        <div className="ballon-visual-mobile"><CrownEmblem /></div>
      </div>
      <p className="ballon-dek">
        {t(
          'One world title with McLaren-Mercedes decided on the final corner at Interlagos (2008) followed by six championships in seven years with Mercedes-AMG Petronas (2014–2020), matching Michael Schumacher’s all-time Formula One benchmark.',
          '2008 年代表迈凯伦在巴西最后一弯逆转封王，2014–2020 年间率梅赛德斯七年六冠，追平 Michael Schumacher 的 F1 历史最多世界冠军纪录，并在 2021 年获封爵士。'
        )}
      </p>
      <dl className="ballon-metrics">
        <div>
          <dt>{t('World titles', '世界冠军')}</dt>
          <dd><span className="ballon-num">{num(years.length)}</span><small>{t('McLaren 1 · Mercedes 6', '迈凯伦 1 · 梅赛德斯 6')}</small></dd>
        </div>
        <div>
          <dt>{t('Wins / Poles', '胜场 / 杆位')}</dt>
          <dd><span className="ballon-num">{num(snapshot.wins)} / {num(snapshot.poles)}</span><small>{t('All-time No. 1', '均居历史第一')}</small></dd>
        </div>
        <div>
          <dt>{t('Royal honour', '爵位')}</dt>
          <dd><span className="ballon-num">{t('Sir', '爵士')}</span><small>{t('Knight Bachelor · 2021', '2021 年授爵 · 2009 年 MBE')}</small></dd>
        </div>
      </dl>
      <div className="ballon-foot">
        <Link className="ballon-cta" href="/seasons/2020">{t('Explore 2020 seventh-title season', '查看 2020 七冠赛季')} <ArrowRight size={15} aria-hidden="true" /></Link>
        <SourceNote ids={['f1Driver', 'wikiAchieve']} asOf={snapshot.date} />
      </div>
    </div>
    <div className="ballon-visual-desktop">
      <CrownEmblem />
    </div>
  </article>;
}

function groupHonours(list) {
  const map = new Map();
  list.forEach(row => {
    const key = `${row.type}|${row.team || 'none'}|${row.title}`;
    if (!map.has(key)) map.set(key, { ...row, entries: [] });
    map.get(key).entries.push(row);
  });
  return [...map.values()].map(group => ({
    ...group,
    entries: group.entries.toSorted((a, b) => b.season.localeCompare(a.season)),
    sources: [...new Set(group.entries.flatMap(entry => entry.sources))]
  }));
}

export function Legacy({ mode, id }) {
  const { t, zh, hant, date, num } = useLocale();
  const { params, setParams } = useRoute();
  const [showAllDrives, setShowAllDrives] = useState(false);

  if (id) {
    const row = records.find(r => r.id === id);
    const race = row?.race ? byRace[row.race] : null;
    const unit = row?.unit ? t(row.unit) : '';
    return <>
      <PageHeader eyebrow={row.type === 'record' ? t('Record', '纪录') : t('Milestone', '里程碑')}
        title={t(row.title)} description={t(row.detail)}
        number={<>{row.valueLabel || num(row.value, Number.isInteger(row.value) ? 0 : 1)}{unit && <small> {unit}</small>}</>} detail />
      <Section label={t('Catalogue record', '纪录信息')}>
        <p className="meta">
          {row.team && <><Team id={row.team} /> · </>}
          {date(row.date)}
          {row.benchmark && <> · <span className="brass">{t(row.benchmark)}</span></>}
        </p>
        {race && <RaceRow row={race} />}
        <SourceNote ids={row.sources} asOf={row.date} />
      </Section>
    </>;
  }

  if (mode === 'honours') {
    const teamFilter = params.get('team') || '';
    const groups = ['wdc', 'championship', 'individual', 'order'];
    const labels = {
      wdc: t('F1 World Championships', 'F1 世界冠军'),
      championship: t('Championship top-3 finishes', '年度前三'),
      individual: t('Major awards, FIA & junior titles', '个人荣誉'),
      order: t('State honours', '国家勋章')
    };
    const icons = { wdc: Crown, championship: Medal, individual: Award, order: Medal };
    const filteredHonours = honours.filter(row => !teamFilter || row.team === teamFilter);
    const wdcAll = honours.filter(row => row.type === 'wdc');
    const countOf = type => filteredHonours.filter(row => row.type === type).length;
    const teamChoices = ['mclaren', 'mercedes', 'ferrari'].map(k => [k, t(teams[k].name)]);

    return <>
      <PageHeader title={t('Honours & Awards', '荣誉')}
        description={t('Seven Formula One World Championships, top-three championship finishes, Laureus, BBC SPOTY, FIA annual trophies, junior single-seater titles and British Royal Honours.', '7 座 F1 世界冠军、年度前三、个人奖项与国家勋章。')}
        number={<>{num(filteredHonours.length)} <small>{t('honours recorded', '项荣誉')}</small></>}
        action={<div className="tools"><PosterButton spec={{ kind: 'honours' }} label={t('Honours poster', '生成海报')} /><NextLink href="/records">{t('Records & achievements', '查看纪录')}</NextLink></div>} />
      {(!teamFilter || teamFilter === 'mercedes' || teamFilter === 'mclaren') && <Section label={t('Pinnacle honours', '代表荣誉')}>
        <SevenTitlesShowcase wdcHonours={wdcAll} />
      </Section>}
      <Section label={t('Cabinet summary', '荣誉概览')}>
        <Stats items={[
          [t('World titles', '世界冠军'), countOf('wdc')],
          [t('WDC top-3 medals', '年度前三'), countOf('championship')],
          [t('Individual & FIA awards', '个人荣誉'), countOf('individual')],
          [t('State honours', '国家勋章'), countOf('order')]
        ]} />
      </Section>
      <div className="tools page-pad timeline-tools honours-filters">
        <Select label={t('Constructor', '车队')} value={teamFilter} all={t('All constructors & career awards', '全部车队')} choices={teamChoices} onChange={team => setParams({ team })} />
        {teamFilter && <button className="text-button" onClick={() => setParams({ team: null })}>{t('Clear filter', '清除筛选')}</button>}
      </div>
      <nav className="section-tabs" aria-label={t('Honours sections', '荣誉分区')}>
        {groups.filter(key => countOf(key) > 0).map(key => <a key={key} href={'#honours-' + key}>{labels[key]} ({countOf(key)})</a>)}
      </nav>
      {groups.filter(key => filteredHonours.some(row => row.type === key)).map(key => {
        const Icon = icons[key];
        const cards = groupHonours(filteredHonours.filter(row => row.type === key));
        return <Section key={key} id={'honours-' + key} label={labels[key]}>
          <div className="honour-grid">
            {cards.map(card => {
              const latest = card.entries[0];
              const isSeason = /^\d{4}$/.test(card.season) && seasonStats.some(s => s.season === card.season);
              return <article className={'honour-card ' + (card.team ? teams[card.team].era : '')} id={card.id} key={card.id}>
                {card.entries.slice(1).map(extra => <span className="sr-only" id={extra.id} key={extra.id} />)}
                <div className="honour-card-head">
                  <span className="honour-icon brass" aria-hidden="true"><Icon size={18} /></span>
                  <span className="meta">{card.team ? <Team id={card.team} /> : t('Career / Royal', '其他')}</span>
                  {card.entries.length > 1 && <span className="honour-count brass">×{card.entries.length}</span>}
                </div>
                <h3>{zh && card.zhTitle ? t(card.title, card.zhTitle) : card.title}</h3>
                {zh && card.zhTitle && <p className="meta honour-sub" lang="en">{card.title}</p>}
                {card.note && card.entries.length === 1 && <p className="meta">{t(card.note)}</p>}
                <ul className="honour-seasons">
                  {card.entries.map(entry => {
                    const stat = /^\d{4}$/.test(entry.season) ? seasonStats.find(s => s.season === entry.season && (!entry.team || s.team === entry.team)) : null;
                    return <li key={entry.id}>
                      {stat ? <Link href={'/seasons/' + entry.season}>{entry.season}</Link> : <span>{entry.season}</span>}
                      {entry.shared && <small className="meta">{t('Joint / Shared', '共同获奖')}</small>}
                      {entry.provisional && <small className="meta">{t('Provisional (Rd 15)', '进行中排名')}</small>}
                      {stat && <small className="meta">{stat.wins} {t('W', '胜')} / {stat.poles} {t('P', '杆')}</small>}
                    </li>;
                  })}
                </ul>
                <SourceNote ids={card.sources} asOf={latest.asOf || reviewed} />
              </article>;
            })}
          </div>
        </Section>;
      })}
    </>;
  }

  // Records & Achievements Wall
  const type = params.get('type') || 'all';
  const team = params.get('team') || '';
  const rows = records.filter(row => (type === 'all' || type === row.type) && (!team || team === row.team));

  const grandChelems = wins.filter(w => w.grandChelem).map(w => ({ win: w, race: byRace[w.race] })).filter(x => x.race);
  const hatTricks = wins.filter(w => !w.grandChelem && byRace[w.race]?.pole && byRace[w.race]?.fastestLap).map(w => ({ win: w, race: byRace[w.race] })).filter(x => x.race);
  const combinedClassic = [...grandChelems.map(x => ({ ...x, tag: 'slam' })), ...hatTricks.map(x => ({ ...x, tag: 'hattrick' }))]
    .sort((a, b) => b.race.date.localeCompare(a.race.date));
  const visibleClassic = showAllDrives ? combinedClassic : combinedClassic.slice(0, 8);

  const winningCircuits = new Set(races.filter(r => r.win).map(r => r.circuit)).size;
  const totalPoles = races.filter(r => r.pole).length;
  const totalPodiums = races.filter(r => r.podium).length;
  const totalFl = races.filter(r => r.fastestLap).length;

  const achievements = [
    { id: 'all-time-wins', icon: Trophy, value: wins.length, unit: t('wins', '胜'), title: t('All-time Grand Prix wins', 'F1 历史胜场第一'), note: t(`Surpassed Michael Schumacher’s 91 · McL 21 · MER 84 · FER ${wins.filter(w => byRace[w.race]?.team === 'ferrari').length}`, `超越 Michael Schumacher 的 91 胜（McLaren 21 · Mercedes 84 · Ferrari ${wins.filter(w => byRace[w.race]?.team === 'ferrari').length}）`), href: '/wins', era: 'mercedes' },
    { id: 'all-time-poles', icon: Target, value: totalPoles, unit: t('poles', '杆'), title: t('All-time pole positions', 'F1 历史杆位第一'), note: t('Surpassed Michael Schumacher’s 68 · 105th pole in 2026 Mexico City', '打破 Michael Schumacher 68 杆纪录 · 2026 墨西哥城夺第 105 杆'), href: '/races?pole=1', era: 'ferrari' },
    { id: 'all-time-podiums', icon: Medal, value: totalPodiums, unit: t('podiums', '次登台'), title: t('All-time podium finishes', 'F1 历史领奖台第一'), note: t('First driver to reach 200 Grand Prix podiums. The China 2025 Sprint win is recorded separately.', '首位达到 200 次正赛领奖台的车手。2025 中国站冲刺赛首胜单独统计。'), href: '/races?tier=podium', era: 'mercedes' },
    { id: 'grand-chelems', icon: Crown, value: grandChelems.length, unit: t('slams', '次大满贯'), title: t('Grand Chelems (Career slams)', '大满贯'), note: t(`Pole + Win + FL + Led every lap · +${hatTricks.length} F1 hat-tricks`, `单场包揽杆位、夺冠、最快圈与全程领跑 · 另有 ${hatTricks.length} 次帽子戏法`), href: '#classic-drives', era: 'mercedes' },
    { id: 'circuits-won', icon: Flame, value: winningCircuits, unit: `/ ${Object.keys(circuits).length}`, title: t('Circuits conquered', '夺冠过的赛道'), note: t(`Won at ${winningCircuits} distinct Grands Prix circuits (all-time record)`, `在 ${winningCircuits} 条不同赛道斩获冠军（F1 历史第一）`), href: '/circuits?scope=won', era: 'mclaren' },
    { id: 'fastest-laps', icon: Award, value: totalFl, unit: t('FLs', '次最快圈'), title: t('Fastest laps & 5× DHL Award', '最快圈速与 5 届 DHL 奖'), note: t(`${totalFl} career fastest laps · ${num(snapshot.points, 1)} career championship points`, `生涯累计 ${totalFl} 次最快圈 · 总积分 ${num(snapshot.points, 1)} 分`), href: '/races?fl=1', era: 'ferrari' }
  ];

  // Win milestone ladder (#1, #25, #50, #75, #100, latest)
  let prevStartIdx = 0;
  const milestoneNums = [1, 25, 50, 75, 100, wins.length].filter((n, i, a) => n <= wins.length && a.indexOf(n) === i);
  const winLadder = milestoneNums.map(n => {
    const w = wins.find(item => item.number === n);
    if (!w) return null;
    const r = byRace[w.race];
    const startIndex = byDate.findIndex(item => item.id === r.id) + 1;
    const span = prevStartIdx ? startIndex - prevStartIdx : null;
    prevStartIdx = startIndex;
    return { n, win: w, race: r, startIndex, span };
  }).filter(Boolean);

  return <>
    <PageHeader title={t('Records & Achievements', '纪录')}
      number={<>{records.length} <small>{t('official marks', '项纪录与里程碑')}</small></>}
      description={t('All-time Formula One records with historical benchmarks alongside live achievements, win milestone ladder and Grand Chelems.', 'F1 历史纪录，以及 403 场比赛中的里程碑。')}
      action={<div className="tools"><PosterButton spec={{ kind: 'records' }} label={t('Records poster', '生成海报')} /><NextLink href="/honours">{t('Honours cabinet', '查看荣誉')}</NextLink></div>} />
    <nav className="section-tabs" aria-label={t('Achievements sections', '成就分区')}>
      <a href="#achievements-wall">{t('Achievements', '生涯亮点')}</a>
      <a href="#win-ladder">{t('Win milestone ladder', '胜场里程碑')}</a>
      <a href="#record-book">{t('Record book', '全部纪录')}</a>
      <a href="#classic-drives">{t('Grand Chelems & hat-tricks', '大满贯与帽子戏法')} ({combinedClassic.length})</a>
    </nav>

    <Section id="achievements-wall" label={t('Career achievements', '生涯亮点')}>
      <div className="achievement-grid">
        {achievements.map(item => {
          const Icon = item.icon;
          return <Link className={'achievement-card ' + item.era} key={item.id} href={item.href}>
            <div className="achievement-top">
              <span className="honour-icon brass" aria-hidden="true"><Icon size={18} /></span>
              <span className="achievement-val">{num(item.value)} <small>{item.unit}</small></span>
            </div>
            <h3>{item.title}</h3>
            <p className="meta">{item.note}</p>
          </Link>;
        })}
      </div>
    </Section>

    <Section id="win-ladder" label={t('Career win milestone ladder', '胜场里程碑')}>
      <ol className="century-ladder">
        {winLadder.map(({ n, win, race, startIndex, span }) => <li key={n} className={teams[race.team].era}>
          <Link href={winPath(win)}>
            <span className="century-no">{t(`#${n}`, `第 ${n} 胜`)}</span>
            <strong className="meta">{date(race.date, true)}</strong>
            <span className="century-opp"><Team id={race.team} plain /> <span>{gpLabel(race.gp, zh, hant)}</span></span>
            <span className="meta">{t(`Start ${startIndex}`, `生涯第 ${startIndex} 场`)}{span != null && <><br />{t(`${span} starts after the last`, `距上一个里程碑 ${span} 场`)}</>}</span>
          </Link>
        </li>)}
      </ol>
    </Section>

    <Section id="record-book" label={t('Official F1 record book', '全部纪录')}>
      <div className="tools">
        <Segment label={t('Record type', '纪录类型')} items={[['all', t('All', '全部')], ['record', t('F1 Records', 'F1 历史纪录')], ['milestone', t('Milestones', '里程碑')]]} value={type} onChange={type => setParams({ type: type === 'all' ? null : type })} />
        <Select label={t('Constructor', '车队')} value={team} all={t('All constructors', '全部车队')} choices={['mclaren', 'mercedes', 'ferrari'].map(k => [k, t(teams[k].name)])} onChange={team => setParams({ team })} />
      </div>
      {rows.length === 0 && <Empty action={<button className="text-button" onClick={() => setParams({ type: null, team: null })}>{t('Clear all', '清除全部')}</button>} />}
      <div className="record-grid">
        {rows.map(row => <article className={'record-card ' + (row.team ? teams[row.team].era : '')} key={row.id}>
          <div className="record-card-top">
            <span className="meta">{row.type === 'record' ? t('Record', '纪录') : t('Milestone', '里程碑')} · {date(row.date, true)}</span>
            <strong className="record-card-val">{row.valueLabel || num(row.value, Number.isInteger(row.value) ? 0 : 1)} <small>{row.unit ? t(row.unit) : ''}</small></strong>
          </div>
          <h3><Link href={'/records/' + row.id}>{t(row.title)}</Link></h3>
          {row.benchmark && <p className="record-benchmark brass">{t(row.benchmark)}</p>}
          <p className="meta">{t(row.detail)}</p>
          <div className="record-card-foot">
            {row.team ? <Team id={row.team} /> : <span className="meta">{t('Career-wide', '全生涯纪录')}</span>}
            {row.race && byRace[row.race] && <Link className="meta" href={racePath(byRace[row.race])}>{t('View race', '查看比赛')}</Link>}
          </div>
          <SourceNote ids={row.sources} asOf={row.date} />
        </article>)}
      </div>
    </Section>

    <Section id="classic-drives" label={t('Grand Chelems & F1 hat-tricks', '大满贯与帽子戏法')}
      action={<span className="meta">{grandChelems.length} {t('Grand Chelems', '次大满贯')} · {hatTricks.length} {t('other hat-tricks (Pole + Win + FL)', '次帽子戏法')}</span>}>
      <p className="meta scope-note">{t('A Formula One Grand Chelem requires pole position, race victory, fastest lap and leading every single lap of the Grand Prix from start to finish.', '大满贯（Grand Chelem）：同一场比赛拿下杆位、冠军与最快圈，并且全程领跑。帽子戏法：拿下杆位、冠军与最快圈。')}</p>
      <ul className="chelem-list">
        {visibleClassic.map(({ win, race, tag }) => <li key={win.id} className={tag === 'slam' ? 'milestone-row' : ''}>
          <Link href={winPath(win)} className="chelem-row">
            <span className="catalogue meta">{date(race.date, true)}</span>
            <span className="chelem-main">
              <strong><TeamFlag id={race.country} /> {race.season} {gpLabel(race.gp, zh, hant)} · {winLabel(win.number)}</strong>
              <span className="meta">{circuitLabel(circuits[race.circuit]?.name, zh, hant)} · {t(teams[race.team]?.name)} · {gridDisplay(race.grid, t)} → P1{win.p2Driver ? ' · P2 ' + win.p2Driver : ''}</span>
            </span>
            <span className={'chelem-badge' + (tag === 'slam' ? ' slam' : '')}>{tag === 'slam' ? t('Grand Chelem', '大满贯') : t('Pole + Win + FL', '杆位+冠军+最快圈')}</span>
          </Link>
        </li>)}
      </ul>
      {combinedClassic.length > 8 && <MoreButton open={showAllDrives} total={combinedClassic.length} noun={t('drives', '场')} onClick={() => setShowAllDrives(v => !v)} />}
    </Section>
  </>;
}

function Methodology() {
  const { t } = useLocale();
  return <div className="prose">
    {[
      [t('Grands Prix vs starts vs classifications', '参赛、正赛发车与完赛分类'), t('Only Championship Formula One World Championship Grands Prix entered from Australia 2007 onward are counted. Starting on the grid (403 starts in 403 entries) excludes the 2020 Sakhir Grand Prix missed due to COVID-19. Drivers who retire late may still receive an official classification. The archive preserves their numerical position and their DNF status, and records disqualifications separately.', '仅统计自 2007 年澳大利亚站起的 FIA F1 世界锦标赛正式大奖赛（2020 年萨基尔站因新冠缺席，故生涯 403 次报名参赛全部发车，共 403 场）。比赛末段退赛仍可能获得分类名次；档案同时保留官方名次与退赛状态，另行统计取消成绩。')],
      [t('Points systems across F1 eras', '跨时代积分制度演变与冲刺赛分离'), t('Formula One awarded 10–8–6–5–4–3–2–1 points from 2007 to 2009 and switched to 25–18–15–12–10–8–6–4–2–1 from 2010 onward (with double points at 2014 Abu Dhabi, half points at 2009 Malaysia and 2021 Belgium, fastest-lap bonus point in 2019–2024, and Sprint race points since 2021). Every Grand Prix record keeps GP points, Sprint points and combined points in distinct fields.', 'F1 于 2007–2009 年采用 10-8-6 前八积分制，2010 年起改为 25-18-15 前十积分制，并历经 2009 马来/2021 比利时半数积分、2014 阿布扎比双倍积分、2019–2024 最快圈速附加分，以及 2021 年起增设的冲刺赛积分。档案将正赛积分（gpPoints）、冲刺赛积分（sprintPoints）与总积分（points）分字段存储。')],
      [t('Pole positions vs grid starts', '官方杆位与正赛发车顺位'), t('Grand Prix poles follow the official rule for each season. On 2021 Sprint weekends the Sprint and grid penalties determined Grand Prix pole. In 2022 Friday qualifying awarded pole honours while the Sprint still helped set the race grid. Separate Sprint qualifying poles are excluded from Grand Prix pole totals. The grid records where each driver actually started.', '大奖赛杆位按各赛季规则统计。2021 年由冲刺赛结果和罚退决定正赛杆位；2022 年由周五排位第一获得杆位荣誉，发车顺位仍由冲刺赛和罚退决定。冲刺排位赛杆位不计入大奖赛杆位。')],
      [t('2026 complete season', '2026 完整赛季收官'), t('Archive data covers all 23 completed Grands Prix of the 2026 season through the Abu Dhabi Grand Prix (6 December 2026), including the cancelled Saudi Arabian round and Malaysia (Sepang) substituting for Bahrain on 4 October 2026. Final standings: Hamilton P5 (283 points), Ferrari P2 (545 points).', '已完整收录 2026 赛季截至第 23 站阿布扎比收官战（2026-12-06）全部 23 场正式比赛（含沙特站取消及 10 月 4 日马来西亚雪邦替代巴林站的变更）。最终成绩：Hamilton 第 5 名（283 分），法拉利车队第 2 名（545 分）。')],
      [t('Cross-source reconciliation & missing values', '多源核对与暂缺字段'), t('Race entries, margins, fastest laps, sprints and constructor standings are cross-reconciled between F1DB v2026.23.0, English Wikipedia GP/career tables and OpenF1 (2023–2026). Missing telemetry or historical fields remain null (displayed as —) rather than imputed, and confirmed zero counts display as 0.', '全部数据以 F1DB v2026.23.0、英文维基百科与 OpenF1 官方接口（2023–2026）交叉核对。暂无记录的字段保留 null（显示 —），已核实为零的值显示 0。')]
    ].map(([title, copy]) => <section key={title}><h3>{title}</h3><p>{copy}</p></section>)}
  </div>;
}

const tabs = { overview: ['Overview', '概览'], coverage: ['Coverage', '收录情况'], sources: ['Sources', '数据来源'], issues: ['Conflicts & gaps', '数据差异'], changelog: ['Changelog', '更新记录'], methodology: ['Methodology', '统计说明'] };

export function DataPage({ id = 'overview', about = false }) {
  const { t, num, date } = useLocale();
  const { params } = useRoute();
  const requested = (params.get('ids') || '').split(',').filter(key => sources[key]);
  const sourceRows = Object.entries(sources).filter(([key]) => !requested.length || requested.includes(key)).map(([sid, row]) => ({ id: sid, ...row }));
  const years = [...new Set([...seasonStats, ...races].map(row => row.season))].sort().reverse();
  const metrics = [
    ['starts', t('Grands Prix', '已收录分站')],
    ['grid', t('Grid pos', '发车顺位')],
    ['qualifying', t('Qualifying', '排位赛')],
    ['points', t('Points', '积分')],
    ['teammate', t('Teammate H2H', '队友对比')],
    ['fastestLapTime', t('Fastest lap / status', '完赛状态')]
  ];
  const scopeRows = years.map(yr => ({ id: yr, rows: races.filter(row => row.season === yr) }));
  return <>
    <PageHeader title={about ? t('About the archive', '关于本站') : id === 'overview' ? t('About this data', '数据说明') : t(tabs[id])}
      description={t('Authoritative F1 sources, statistical definitions, reconciliation decisions and current archive coverage.', '数据来源、统计方法与尚缺的内容。')}
      number={<>{num(races.length)} <small>{t('Grand Prix dossiers', '场比赛')}</small></>} />
    <nav className="section-tabs" aria-label={t('Data sections', '数据分区')}>
      {Object.entries(tabs).map(([value, name]) => <Link key={value} href={value === 'overview' ? '/data' : '/data/' + value} aria-current={!about && value === id ? 'page' : undefined}>{t(name)}</Link>)}
    </nav>
    {about && <Section label={t('About', '关于')}><p className="ownership-note">{t('Lewis Hamilton Career Archive is an independent, non-commercial historical ledger of Sir Lewis Hamilton’s Formula One World Championship career from Australia 2007 through the 2026 Abu Dhabi finale.', '本站为车迷制作的非商业网站，记录 Lewis Hamilton 自 2007 年澳大利亚站至 2026 年阿布扎比收官战的全部 F1 正式赛事。')}</p></Section>}
    {!about && id === 'overview' && <>
      <Section label={t('Status ledger', '收录概况')}>
        <Stats items={[
          [t('Grand Prix starts', '正赛发车'), races.length],
          [t('Indexed victories', '胜场记录'), wins.length],
          [t('Pole positions', '杆位次数'), races.filter(r => r.pole).length],
          [t('Career DNFs', '生涯退赛'), snapshot.dnfs],
          [t('Reconciled seasons', '已核对赛季'), years.length],
          [t('Authoritative sources', '数据来源'), Object.keys(sources).length],
          [t('Documented rulings', '数据差异'), issues.length]
        ]} />
        <SourceNote ids={[]} asOf={reviewed} selectedScope />
      </Section>
      <Section label={t('What is covered', '收录内容')}><SelectedNote />
        <div className="prose">
          <p>{t(`The archive indexes all ${races.length} Championship Formula One Grands Prix and all ${wins.length} victories across 20 complete seasons (2007–2026), reconciled against F1DB v2026.23.0, English Wikipedia and OpenF1.`, `已完整收录 2007 至 2026 年共 20 个完整赛季的全部 ${races.length} 场 F1 正赛与 ${wins.length} 场分站冠军，并与 F1DB v2026.23.0、英文维基百科及 OpenF1 核对。`)}</p>
          <NextLink href="/data/coverage">{t('Coverage matrix', '各赛季收录情况')}</NextLink>
        </div>
      </Section>
    </>}
    {!about && id === 'coverage' && <Section label={t('Coverage by season', '各赛季收录情况')}>
      <Notice>{t('Fractions show populated fields among indexed Grands Prix in each season. A dash shows unrecorded telemetry (e.g. modern pit stop or fastest-lap clock in pre-telemetry fields).', '分数表示该赛季已收录正赛中该字段完整度；— 表示无该项记录或未设该字段。')}</Notice>
      <Rows rows={scopeRows} columns={[{ key: 'season', label: t('Season', '赛季'), render: row => <Link href={'/seasons/' + row.id}>{seasonLabel(row.id)}</Link> }, ...metrics.map(([key, label]) => ({
        key, label, numeric: true, render: row => {
          const count = key === 'fastestLapTime' ? row.rows.filter(r => r.status != null).length : coverage(row.rows, key);
          if (key === 'starts') return row.rows.length || '—';
          return count ? <span className={'coverage-cell ' + (count === row.rows.length ? 'coverage-full' : 'coverage-partial')}>{count}/{row.rows.length}</span> : '—';
        }
      }))]} caption={t('Known fields by season', '各赛季字段覆盖')} />
      <SourceNote ids={raceSources(races)} asOf={recentDate} selectedScope />
    </Section>}
    {!about && id === 'sources' && <Section label={t('Source register', '来源登记')} action={requested.length > 0 && <NextLink href="/data/sources">{t('View all sources', '查看全部来源')}</NextLink>}>
      <Rows rows={sourceRows} columns={[
        { key: 'publisher', label: t('Publisher', '发布方'), value: row => row.publisher },
        { key: 'source', label: t('Source', '来源'), render: row => <a href={row.url} target="_blank" rel="noreferrer">{row.title} ↗</a> },
        { key: 'scope', label: t('Use in archive', '采录范围'), value: row => t(row.scope) },
        { key: 'date', label: t('Checked', '核对日期'), value: row => date(row.checked, true) }
      ]} mobile={row => <div className="match-row"><div className="match-row-text"><strong>{row.publisher}</strong><a href={row.url} target="_blank" rel="noreferrer">{row.title} ↗</a><span className="meta">{t(row.scope)} · {date(row.checked, true)}</span></div></div>} />
    </Section>}
    {!about && id === 'issues' && <Section label={t('Documented discrepancies & FIA rulings', '已记录争议、裁决与口径说明')}>
      {issues.map(row => <article className="record-item" key={row.id} id={row.id}>
        <span className="catalogue meta">{row.id} · {row.status === 'open' ? t('In progress', '进行中') : t('Reconciled', '已核平')}</span>
        <h3>{t(row.title)}</h3><p>{t(row.text)}</p><SourceNote ids={row.sources} />
      </article>)}
      <article className="record-item">
        <h3>{t('Season completeness & junior categories', '赛季完整性与青年赛说明')}</h3>
        <p>{t('All 23 Grands Prix of the 2026 World Championship are complete through Abu Dhabi (6 December 2026). Junior single-seater categories (Formula Renault UK, F3 Euro Series, GP2) appear in Journey / Honours context rather than the 403-race F1 statistical ledger.', '2026 赛季全部 23 站已完整收录至阿布扎比收官战（2026-12-06）。卡丁车、英国雷诺方程式、F3 欧锦赛与 GP2 夺冠战绩收录于《来时路》与《荣誉》，不混入 403 场 F1 统计主表。')}</p>
        <NextLink href="/data/coverage">{t('Open coverage matrix', '查看收录情况')}</NextLink>
      </article>
    </Section>}
    {!about && id === 'changelog' && <Section label={t('Releases', '版本记录')}>
      {releases.map(release => <article className="record-item" key={release.version} id={'v' + release.version}>
        <h3 className="catalogue">v{release.version} · {date(release.date)}</h3>
        <p className="meta">{t(release.summary)}</p>
        {release.changes && <div className="prose"><ul>{release.changes.map(change => <li key={change[0]}>{t(change)}</li>)}</ul></div>}
        {release.teammateChanges && <Rows rows={release.teammateChanges} columns={[
          { key: 'id', label: t('Teammate', '队友'), value: row => row.id },
          { key: 'before', label: t('Previous combined H2H', '原排位 / 发车交锋'), value: row => row.before },
          { key: 'qualifying', label: t('Qualifying H2H', '排位赛交锋'), value: row => row.qualifying },
          { key: 'grid', label: t('GP grid H2H', '正赛发车交锋'), value: row => row.grid },
          { key: 'finish', label: t('Two-car finish H2H, before → after', '双方完赛交锋（更新前 → 更新后）'), value: row => row.finish }
        ]} caption={t('Hamilton ahead–behind against each teammate', '汉密尔顿对各队友交锋（领先–落后）')} />}
        {release.sources && <SourceNote ids={release.sources} asOf={release.date} selectedScope />}
      </article>)}
    </Section>}
    {(about || id === 'methodology') && <Section label={t('Counting rules', '统计规则')}><Methodology /></Section>}
  </>;
}

export function NotFound() {
  const { t } = useLocale();
  return <><PageHeader title={t('Page not found', '找不到该页面')} number="404" />
    <Empty title={t('Search or return to the overview', '搜索档案或返回首页')} action={<NextLink href="/">{t('Back to overview', '返回首页')}</NextLink>}>
      {t('Use the archive search to find a Grand Prix, win number, circuit or season.', '可使用全站搜索查找大奖赛、胜场编号、赛道或赛季。')}
    </Empty></>;
}
