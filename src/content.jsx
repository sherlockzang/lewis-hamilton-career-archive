import { useId, useState } from 'react';
import { ArrowRight, Award, ChevronDown, Crown, Flame, Medal, Target, Trophy } from 'lucide-react';
import { Barcode, ChartFrame } from './charts.jsx';
import { releases } from './changelog.js';
import { byRace, chapters, circuits, eraTotals, honours, issues, player, races, records, reviewed, seasonStats, snapshot, sources, teams, timeline, wins } from './archive.js';
import { circuitLabel, gpLabel, gridDisplay, pointsLabel, raceOutcome, seasonLabel, teamZhNames, useLocale, winLabel } from './locale.jsx';
import { ArchivePhoto } from './media.jsx';
import { byDate, circuitPath, racePath, racePredicate, raceSources, raceTotals, scoped, searchTerm, winPath } from './model.js';
import { Link, useRoute } from './router.jsx';
import { ActiveFilters, CircuitLink, Empty, NextLink, Notice, PageHeader, RaceRow, Rows, Section, Segment, Select, SelectedNote, SortedRows, SourceNote, Stats, Team, TeamFlag, WinNo } from './ui.jsx';

const recentDate = byDate.at(-1)?.date;
const coverage = (rows, key) => rows.filter(row => row[key] != null).length;

function Chapters() {
  const { t, num } = useLocale();
  return <ul className="chapters">{chapters.toReversed().map(row => {
    const total = eraTotals[row.id];
    return <li key={row.id}>
      <Link href={row.url} className={'chapter ' + row.id}>
        <span><strong>{t(row.name)}</strong><small>{row.date}</small></span>
        {total && <span className="chapter-stat">
          <strong>{num(total.wins)} {t('W', '胜')}</strong>
          <small>{num(total.starts)} {t('starts', '场')} · {num(total.titles)} {t('WDC', '冠')}</small>
        </span>}
        <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </li>;
  })}</ul>;
}

export function Home() {
  const { t, date, num } = useLocale();
  const latest = byDate.toReversed().slice(0, 4);
  const latestWin = wins.toSorted((a, b) => a.number - b.number).at(-1);
  const seasonCount = new Set(seasonStats.map(r => r.season)).size;
  const destinations = [
    ['/journey', t('The Road Here', '汉密尔顿的来时路'), t('From 1985 Stevenage to 7 titles, Silverstone 2024 & Ferrari', '1985 斯蒂夫尼奇起点、低谷反弹、银石再登顶与披上红衣')],
    ['/honours', t('Honours cabinet', '荣誉陈列柜'), t('7 World Championships, Knighthood & FIA trophies', '7 座世界冠军、爵士封号与官方/王室荣誉殿堂')],
    ['/records', t('Records & feats', '纪录与成就墙'), t(`${num(records.length)} F1 marks, Grand Chelems & classic drives`, `${records.length} 项 F1 历史纪录、大满贯与经典胜场档案`)],
    ['/races', t('Race centre', '比赛中心'), t(`${num(races.length)} Grands Prix across ${seasonCount} F1 seasons`, `${races.length} 场大奖赛逐站发车、完赛与积分检索`)],
    ['/wins', t('Victory archive', '胜场档案'), t(`${num(wins.length)} numbered Grand Prix victories`, `#001 至 #${wins.length} 全部 F1 分站冠军逐场记录`)],
    ['/seasons', t('Season stats', '赛季统计'), t('Standings, points systems & teammate comparison', '20 赛季积分榜、战绩条带与多赛季对比')]
  ];
  return <>
    <section className="home-intro">
      <div className="home-intro-text">
        <p className="label">{t('Formula One career archive', 'F1 职业生涯数据档案')}</p>
        <h1 lang="en">{player.name}</h1>
        <p className="dek">{t('Seven World Championships, every Grand Prix start, pole position and season across twenty Formula One campaigns.', '七座世界车手总冠军、二十个 F1 赛季的每一场正赛出场、杆位、领奖台与完备生涯总账。')}</p>
        <div className="home-milestone">
          <strong className="home-total">{num(snapshot.wins)}</strong>
          <div>
            <p>{t('Grand Prix victories as of ', 'F1 分站冠军 · 截至 ')}{date(snapshot.date)}</p>
            {latestWin && <NextLink href={winPath(latestWin)}>{t(`View win No. ${latestWin.number}`, `查看第 ${latestWin.number} 胜`)}</NextLink>}
          </div>
        </div>
        <dl className="home-era-bar" aria-label={t('Career headline totals', '生涯核心总计')}>
          <div><dt>{t('WDC', '总冠军')}</dt><dd>{num(snapshot.titles)}</dd></div>
          <div><dt>{t('Poles', '杆位')}</dt><dd>{num(snapshot.poles)}</dd></div>
          <div><dt>{t('Podiums', '领奖台')}</dt><dd>{num(snapshot.podiums)}</dd></div>
          <div><dt>{t('Starts', '正赛')}</dt><dd>{num(snapshot.starts)}</dd></div>
        </dl>
      </div>
      <ArchivePhoto id="cover" hero />
    </section>
    <nav className="home-destinations" aria-label={t('Explore the archive', '浏览档案')}>
      {destinations.map(([href, label, description]) => <Link className="destination" key={href} href={href}>
        <strong>{label}</strong>
        <small>{description}</small>
        <ArrowRight size={15} className="destination-arrow" aria-hidden="true" />
      </Link>)}
    </nav>
    <div className="home-sections">
      <Section label={t('Recent Grands Prix', '最近参赛分站')} action={<NextLink href="/races">{t('All races', '全部比赛')}</NextLink>}>
        <ul className="compact-list">{latest.map(row => <li key={row.id}><RaceRow row={row} /></li>)}</ul>
      </Section>
      <Section label={t('Constructor eras', '车队时期')} action={<NextLink href="/timeline">{t('Timeline', '查看时间线')}</NextLink>}><Chapters /></Section>
    </div>
    <Section label={t('Career race barcode', '全生涯比赛条码')} action={<NextLink href="/data/coverage">{t('Archive coverage', '档案覆盖范围')}</NextLink>}>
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
    transfer: t('Team move', '转会'),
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
  const years = [...new Set([
    ...timeline.map(r => Number(r.date.slice(0, 4))),
    ...Array.from({ length: Number((recentDate || '2026').slice(0, 4)) - 2006 }, (_, i) => 2007 + i)
  ])].sort((a, b) => a - b);
  function jump(year) {
    const id = groupKeys.find(key => key.startsWith(String(year)));
    if (id) document.getElementById('timeline-' + id)?.scrollIntoView();
  }
  return <>
    <PageHeader eyebrow={t('Career timeline', '生涯时间线')} title={t('1985 to the present', '从 1985 年至今')}
      description={t('Follow Stevenage karting, junior championships, McLaren, the Mercedes dynasty, major setbacks, records and Scuderia Ferrari.', '沿时间线查阅斯蒂夫尼奇卡丁起点、青年锦标赛、McLaren 首冠、Mercedes 王朝、重大退赛与挫折、历史纪录与法拉利篇章。')}
      number={<>{num(events.length)} <small>{t('events in view', '条事件')}</small></>}
      action={<NextLink href="/journey">{t('Read “The Road Here”', '阅读《汉密尔顿的来时路》')}</NextLink>} />
    <Section className="timeline-rail" label={t('Career rail', '生涯索引')}>
      <div className="timeline-rail-wrap">
        <div className="timeline-rail-grid" style={{ gridTemplateColumns: 'repeat(' + years.length + ', minmax(0, 1fr))' }}>
          {years.map(year => <div key={year}>
            <div className={'timeline-band ' + (year < 2007 ? '' : year < 2013 ? 'mclaren' : year < 2025 ? 'mercedes' : 'ferrari')} aria-hidden="true" />
            <button className="timeline-jump" disabled={!groupKeys.some(key => key.startsWith(String(year)))} onClick={() => jump(year)}>{year}</button>
          </div>)}
        </div>
      </div>
    </Section>
    <div className="tools page-pad">
      <Segment label={t('Constructor scope', '车队范围')} value={scope}
        items={[['all', t('All', '全部')], ['mclaren', 'McLaren'], ['mercedes', 'Mercedes'], ['ferrari', 'Ferrari']]}
        onChange={team => setParams({ team: team === 'all' ? null : team })} />
      <Select label={t('Type', '类型')} value={kind} all={t('All types', '全部类型')} choices={Object.entries(labels)} onChange={type => setParams({ type })} />
      <details className="menu timeline-options">
        <summary>{t('Display', '显示选项')} <ChevronDown size={14} aria-hidden="true" /></summary>
        <div className="popup">
          <Select label={t('Zoom', '时间粒度')} value={zoom} choices={[['career', t('Career', '生涯')], ['season', t('Include races', '含全部分站')], ['month', t('Month', '月份')]]} onChange={zoom => setParams({ zoom })} />
          <Select label={t('Order', '顺序')} value={order} choices={[['desc', t('Newest first', '最新优先')], ['asc', t('Oldest first', '最早优先')]]} onChange={order => setParams({ order })} />
        </div>
      </details>
    </div>
    {events.length ? groupKeys.map(key => <section className="timeline-year" key={key} id={'timeline-' + key}>
      <h3>{date(key)}</h3>
      <ol className="compact-list">{groups[key].map(row => <li id={'e-' + row.date + '-' + row.id} className="timeline-event" key={row.id}>
        <span className={'event-glyph ' + (['record', 'milestone', 'honour'].includes(row.type) ? 'brass' : '')} aria-hidden="true">{glyph[row.type]}</span>
        <span className="meta catalogue">{date(row.date, true)} · {labels[row.type]}</span>
        <div className="event-title"><Link href={row.url}>{t(row.title)}</Link></div>
        <p className="meta">{t(row.text)}</p>
        <SourceNote ids={row.sources} asOf={row.date} />
      </li>)}</ol>
    </section>) : <Empty action={<button className="text-button" onClick={() => setParams({ team: null, type: null, zoom: null })}>{t('Clear all', '清除全部')}</button>} />}
    <Section className="section-gap" label={t('Career race barcode', '全生涯比赛条码')}><Barcode rows={races} id="timeline-barcode" /></Section>
  </>;
}

export function Circuits({ id }) {
  const { t, zh, hant, num, date } = useLocale();
  const { params, setParams, navigate } = useRoute();
  const scope = params.get('scope') || '';
  const view = params.get('view') === 'scatter' ? 'scatter' : 'table';
  const minimum = Math.max(1, Number(params.get('min-starts')) || 1);
  const query = searchTerm(params.get('q'));
  const filter = new URLSearchParams(params);
  filter.delete('q');
  const filtered = races.filter(row => racePredicate(row, filter));
  const grouped = Object.groupBy(filtered, row => row.circuit);
  const ranking = Object.entries(grouped)
    .map(([cid, rows]) => {
      const meta = circuits[cid] || { id: cid, name: cid };
      const tot = raceTotals(rows);
      return {
        id: cid, name: meta.name, zhName: meta.zhName, country: meta.country, locality: meta.locality,
        rows, ...tot,
        first: rows.map(r => r.date).sort()[0],
        last: rows.map(r => r.date).sort().at(-1)
      };
    })
    .filter(row => {
      if (row.entries < minimum) return false;
      if (scope === 'won' && row.wins < 1) return false;
      if (scope === 'unwon' && row.wins > 0) return false;
      if (!query) return true;
      return searchTerm([row.name, row.zhName, row.country, row.locality].filter(Boolean).join(' ')).includes(query);
    });
  const maximum = Math.max(1, ...ranking.map(row => row.wins));
  const columns = [
    { key: 'circuit', label: t('Circuit', '赛道'), value: row => row.name, render: row => <CircuitLink id={row.id} mark bilingual /> },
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
      <PageHeader eyebrow={t('Circuit dossier', '赛道档案')}
        title={<span lang="en">{c.name}</span>}
        description={[circuitLabel(c.name, true, hant), c.locality, c.country].filter(Boolean).join(' · ')}
        number={<>{stats.wins} <small>{t('wins at this circuit', '场该赛道分站胜利')}</small></>} detail />
      <SelectedNote />
      <Section label={t('Circuit ledger', '赛道生涯总账')}>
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
      <Section label={t('Grand Prix strip', '历次分站序列')} action={<NextLink href={scoped('/races', 'circuit', id)}>{t('Open in Race Centre', '在比赛中心查看')}</NextLink>}>
        <ul className="opponent-strip">{rows.map(row => <li key={row.id}>
          <Link href={racePath(row)} title={`${date(row.date, true)} · ${row.gp}`}>
            <span className={'result ' + (row.win ? 'result-W' : (row.dnf || row.finishType === 'dsq') ? 'result-L' : 'result-D')}>{raceOutcome(row, t)}</span>
            <small>{row.season}</small>
          </Link>
        </li>)}</ul>
        <ul className="compact-list">{rows.toReversed().map(row => <li key={row.id}><RaceRow row={row} /></li>)}</ul>
        <SourceNote ids={raceSources(rows)} asOf={rows.at(-1)?.date} selectedScope />
      </Section>
      <Section label={t('Victories at this circuit', '该赛道冠军列表')} action={<NextLink href={scoped('/wins', 'circuit', id)}>{t('Open in Victory Archive', '在胜场档案查看')}</NextLink>}>
        {circuitWins.length
          ? <ul className="ruled-list">{circuitWins.map(w => {
              const r = byRace[w.race];
              return <li key={w.id}><WinNo win={w} /> · <Link href={racePath(r)}>{date(r.date, true)} · <Team id={r.team} /></Link>{w.margin ? ' · ' + w.margin : ''}</li>;
            })}</ul>
          : <p className="meta">{t('No Formula One victory recorded at this circuit in the archive.', '汉密尔顿尚未在此赛道夺得 F1 分站冠军。')}</p>}
      </Section>
    </>;
  }

  return <>
    <PageHeader eyebrow={t('Analysis', '分析')} title={t('Circuits', '赛道档案')}
      description={t('Every Formula One circuit Lewis Hamilton has raced on across twenty seasons.', '查阅刘易斯·汉密尔顿二十个赛季出战过的每一条 F1 赛道战绩。')}
      number={<>{ranking.length} <small>{t('circuits in view', '条赛道')}</small></>} />
    <SelectedNote />
    <Section label={t('Circuit-by-circuit record', '分赛道统计')}>
      <div className="tools page-pad">
        <input aria-label={t('Find a circuit', '搜索赛道')} placeholder={t('Find a circuit', '搜索赛道或城市')} value={params.get('q') || ''} onChange={event => setParams({ q: event.target.value, page: null }, { replace: true })} />
        <Select label={t('Constructor', '车队')} value={params.get('team')} all={t('All constructors', '全部车队')} choices={Object.entries(teams).map(([id, team]) => [id, team.name])} onChange={team => setParams({ team, page: null })} />
        <Select label={t('Minimum starts', '最少发车')} value={String(minimum)} choices={[1, 2, 3, 5, 10].map(n => [String(n), String(n)])} onChange={n => setParams({ 'min-starts': n, page: null })} />
        <Segment label={t('Circuit outcome', '胜场筛选')} items={[['', t('All', '全部')], ['won', t('Won', '曾夺冠')], ['unwon', t('Winless', '未夺冠')]]} value={scope} onChange={scope => setParams({ scope, page: null })} />
        <Segment label={t('Circuit view', '赛道视图')} items={[['table', t('Table', '数据表')], ['scatter', t('Scatter', '散点图')]]} value={view} onChange={view => setParams({ view })} />
      </div>
      <ActiveFilters keys={['team', 'q', 'circuit', 'scope', 'min-starts']} values={params} setValues={setParams} count={ranking.length} noun={t('circuits', '条赛道')} />
      {ranking.length === 0 ? <Empty>{t('Try removing a constructor or start-count filter.', '可清除车队或最少发车筛选后重试。')}</Empty> : view === 'scatter' ?
        <ChartFrame id="circuits-scatter" title={t('Wins by circuit and race starts', '按赛道查看胜场与发车次数')} subtitle={t('Selected Grands Prix · horizontal axis: starts', '所选大奖赛 · 横轴为发车次数')}
          ids={raceSources(filtered)} asOf={recentDate} selectedScope kind="scatter"
          rows={ranking.map(row => ({ ...row, label: row.name, x: row.starts }))}
          series={[{ key: 'wins', label: t('Wins', '胜场') }]} onPoint={row => navigate(circuitPath(row.id))} />
        : <SortedRows data={ranking} columns={columns} caption={t('Circuit ranking', '赛道战绩排名')} defaultSort="-wins"
            mobile={row => <div className="match-row"><CircuitLink id={row.id} mark bilingual /><span>{row.starts} {t('S', '场')} · {row.wins} {t('W', '胜')} · {row.poles} {t('P', '杆')}</span></div>} />}
      <SourceNote ids={raceSources(filtered)} asOf={recentDate} selectedScope />
    </Section>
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
  return <article className="crown-showcase" id="seven-world-titles" aria-labelledby="crown-showcase-title">
    <div className="crown-copy">
      <div className="crown-eyebrow">
        <Crown size={14} aria-hidden="true" />
        <span>{t('Joint all-time F1 record · Knight Bachelor (2021)', 'F1 历史并列最多世界冠军 · 大英帝国下级勋位爵士（2021）')}</span>
      </div>
      <div className="crown-header-row">
        <div className="crown-heading">
          <h2 id="crown-showcase-title">{zh ? t('7× World Drivers’ Champion', '七届 F1 世界车手总冠军') : '7× F1 World Champion'}</h2>
          {zh && <span className="crown-en" lang="en">Sir Lewis Hamilton · Seven World Championships</span>}
        </div>
        <div className="crown-visual-mobile"><CrownEmblem /></div>
      </div>
      <p className="crown-dek">
        {t(
          'One world title with McLaren-Mercedes decided on the final corner at Interlagos (2008) followed by six championships in seven years with Mercedes-AMG Petronas (2014–2020), matching Michael Schumacher’s all-time Formula One benchmark.',
          '2008 年代表迈凯伦在巴西最后一弯逆转封王，随后 2014–2020 年间率梅赛德斯七年六冠（两度卫冕、四连冠），追平迈克尔·舒马赫保持的 F1 历史最多世界冠军纪录，并在 2021 年获封爵士。'
        )}
      </p>
      <ul className="crown-years" aria-label={t('Championship seasons', '夺冠赛季')}>
        {years.map(y => <li key={y}><Link href={'/seasons/' + y}>{y}</Link></li>)}
      </ul>
      <dl className="crown-metrics">
        <div>
          <dt>{t('World titles', '世界冠军')}</dt>
          <dd><span className="crown-num">{num(years.length)}</span><small>{t('McLaren 1 · Mercedes 6', 'McLaren 1 · Mercedes 6')}</small></dd>
        </div>
        <div>
          <dt>{t('All-time wins / poles', '历史胜场 / 杆位')}</dt>
          <dd><span className="crown-num">{num(snapshot.wins)} / {num(snapshot.poles)}</span><small>{t('Both F1 all-time No. 1', '均居 F1 历史第一')}</small></dd>
        </div>
        <div>
          <dt>{t('Royal honour', '王室爵位')}</dt>
          <dd><span className="crown-num">Kt</span><small>{t('Knight Bachelor · 2021', '2021 年授爵（2009 MBE）')}</small></dd>
        </div>
      </dl>
      <div className="crown-foot">
        <Link className="crown-cta" href="/seasons/2020">{t('Explore 2020 seventh-title season', '查看 2020 七冠赛季')} <ArrowRight size={15} aria-hidden="true" /></Link>
        <SourceNote ids={['f1Driver', 'wikiAchieve']} asOf={snapshot.date} />
      </div>
    </div>
    <div className="crown-visual-desktop">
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
      <PageHeader eyebrow={<span className="brass">{row.type === 'record' ? '◇ ' + t('F1 Record', 'F1 历史纪录') : '◆ ' + t('Milestone', '生涯里程碑')}</span>}
        title={t(row.title)} description={t(row.detail)}
        number={<>{row.valueLabel || num(row.value)}{unit && <small> {unit}</small>}</>} detail />
      <Section label={t('Catalogue record', '档案条目')}>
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
      championship: t('Championship top-3 finishes', '年度积分榜前三（亚军 / 季军）'),
      individual: t('Major awards, FIA & junior titles', '个人大奖、FIA 年度奖与青年锦标赛'),
      order: t('British Royal Honours', '英国王室勋章与爵位')
    };
    const icons = { wdc: Crown, championship: Medal, individual: Trophy, order: Award };
    const filteredHonours = honours.filter(row => !teamFilter || row.team === teamFilter);
    const wdcAll = honours.filter(row => row.type === 'wdc');
    const countOf = type => filteredHonours.filter(row => row.type === type).length;
    const teamChoices = ['mclaren', 'mercedes', 'ferrari'].map(k => [k, teams[k].name]);

    return <>
      <PageHeader eyebrow={t('Legacy · Trophy cabinet', '成就 · 荣誉陈列柜')} title={t('Honours & Awards', '荣誉与奖项')}
        description={t('Seven Formula One World Championships, top-three championship finishes, Laureus, BBC SPOTY, FIA annual trophies, junior single-seater titles and British Royal Honours.', '完整收录 7 座 F1 世界冠军、年度积分榜前三、劳伦斯奖、BBC 年度体育人物、DHL 最快圈速奖、FIA 杆位奖、青年时期冠军及英国王室授勋。')}
        number={<>{num(filteredHonours.length)} <small>{t('honours recorded', '项已收录荣誉')}</small></>}
        action={<NextLink href="/records">{t('Records & achievements', '纪录与成就墙')}</NextLink>} />
      {(!teamFilter || teamFilter === 'mercedes' || teamFilter === 'mclaren') && <Section label={t('Pinnacle honours', '巅峰加冕')}>
        <SevenTitlesShowcase wdcHonours={wdcAll} />
      </Section>}
      <Section label={t('Cabinet summary', '陈列概览')}>
        <Stats items={[
          [t('World titles', '世界冠军'), countOf('wdc')],
          [t('WDC top-3 medals', '年度前三'), countOf('championship')],
          [t('Individual & FIA awards', '个人与 FIA 奖项'), countOf('individual')],
          [t('Royal honours', '王室勋章'), countOf('order')]
        ]} />
      </Section>
      <div className="tools page-pad">
        <Select label={t('Constructor', '按车队筛选')} value={teamFilter} all={t('All constructors & career awards', '全部车队及个人奖项')} choices={teamChoices} onChange={team => setParams({ team })} />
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
                  <span className="meta">{card.team ? <Team id={card.team} /> : t('Career / Royal', '生涯 / 王室')}</span>
                  {card.entries.length > 1 && <span className="honour-count brass">×{card.entries.length}</span>}
                </div>
                <h3>{zh && card.zhTitle ? t(card.title, card.zhTitle) : card.title}</h3>
                {zh && card.zhTitle && <p className="meta honour-sub" lang="en">{card.title}</p>}
                {card.note && <p className="meta">{t(card.note)}</p>}
                <ul className="honour-seasons">
                  {card.entries.map(entry => {
                    const stat = /^\d{4}$/.test(entry.season) ? seasonStats.find(s => s.season === entry.season && (!entry.team || s.team === entry.team)) : null;
                    return <li key={entry.id}>
                      {stat ? <Link href={'/seasons/' + entry.season}>{entry.season}</Link> : <span>{entry.season}</span>}
                      {entry.shared && <small className="meta">{t('Joint / Shared', '共同获奖')}</small>}
                      {entry.provisional && <small className="meta">{t('Provisional (Rd 21)', '进行中排名')}</small>}
                      {stat && <small className="meta">{stat.wins}{t('W', '胜')}/{stat.poles}{t('P', '杆')}</small>}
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
    { id: 'all-time-wins', icon: Trophy, value: wins.length, unit: t('wins', '胜'), title: t('All-time Grand Prix wins', 'F1 历史胜场第一'), note: t(`Surpassed Michael Schumacher’s 91 · McL 21 · MER 84 · FER ${wins.filter(w => byRace[w.race]?.team === 'ferrari').length}`, `超越舒马赫 91 胜纪录（McLaren 21 · Mercedes 84 · Ferrari ${wins.filter(w => byRace[w.race]?.team === 'ferrari').length}）`), href: '/wins', era: 'mercedes' },
    { id: 'all-time-poles', icon: Target, value: totalPoles, unit: t('poles', '杆'), title: t('All-time pole positions', 'F1 历史杆位之王'), note: t('Surpassed Schumacher’s 68 · 105th pole in 2026 Mexico City', '打破舒马赫 68 杆纪录 · 2026 墨西哥城夺第 105 杆'), href: '/races?pole=1', era: 'ferrari' },
    { id: 'all-time-podiums', icon: Medal, value: totalPodiums, unit: t('podiums', '次登台'), title: t('All-time podium finishes', 'F1 历史领奖台之王'), note: t('First driver to reach 200 Grand Prix podiums. The China 2025 Sprint win is recorded separately.', '首位达到 200 次正赛领奖台的车手。2025 中国站冲刺赛首胜单独统计。'), href: '/races?tier=podium', era: 'mercedes' },
    { id: 'grand-chelems', icon: Crown, value: grandChelems.length, unit: t('slams', '次大满贯'), title: t('Grand Chelems (Career slams)', '大满贯统治力'), note: t(`Pole + Win + FL + Led every lap · +${hatTricks.length} F1 hat-tricks`, `单场包揽杆位、夺冠、最快圈与全程领跑 · 另有 ${hatTricks.length} 次帽子戏法`), href: '#classic-drives', era: 'mercedes' },
    { id: 'circuits-won', icon: Flame, value: winningCircuits, unit: `/ ${Object.keys(circuits).length}`, title: t('Circuits conquered', '征服全球赛道'), note: t(`Won at ${winningCircuits} distinct Grands Prix circuits (all-time record)`, `在 ${winningCircuits} 条不同赛道斩获冠军（F1 历史第一）`), href: '/circuits?scope=won', era: 'mclaren' },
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
    <PageHeader eyebrow={t('Legacy · Hall of records', '成就 · 纪录与成就墙')} title={t('Records & Achievements', '纪录与生涯成就')}
      number={<>{records.length} <small>{t('official marks', '项官方纪录与里程碑')}</small></>}
      description={t('All-time Formula One records with historical benchmarks alongside live achievements, win milestone ladder and Grand Chelems.', '对照迈克尔·舒马赫等前纪录保持者的 F1 官方历史纪录册，以及由全量逐场数据实时生成的成就徽章、胜场里程碑阶梯与大满贯档案。')}
      action={<NextLink href="/honours">{t('Honours cabinet', '荣誉陈列柜')}</NextLink>} />
    <nav className="section-tabs" aria-label={t('Achievements sections', '成就分区')}>
      <a href="#achievements-wall">{t('Achievements', '成就徽章')}</a>
      <a href="#win-ladder">{t('Win milestone ladder', '胜场里程碑阶梯')}</a>
      <a href="#record-book">{t('Record book', '历史纪录册')}</a>
      <a href="#classic-drives">{t('Grand Chelems & hat-tricks', '大满贯与统治战绩')} ({combinedClassic.length})</a>
    </nav>

    <Section id="achievements-wall" label={t('Career achievements', '实时数据成就徽章')}>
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

    <Section id="win-ladder" label={t('Career win milestone ladder', 'F1 胜场里程碑阶梯')}>
      <ol className="century-ladder">
        {winLadder.map(({ n, win, race, startIndex, span }) => <li key={n} className={teams[race.team].era}>
          <Link href={winPath(win)}>
            <span className="century-no brass">Win #{String(n).padStart(3, '0')}</span>
            <strong className="catalogue">{date(race.date, true)}</strong>
            <span className="century-opp"><TeamFlag id={race.country} /> {gpLabel(race.gp, zh, hant)}</span>
            <span className="meta">{t(`Start #${startIndex}`, `第 ${startIndex} 场出赛`)}{span != null && <> · +{span}{t(' races', ' 场')}</>} · <Team id={race.team} /></span>
          </Link>
        </li>)}
      </ol>
    </Section>

    <Section id="record-book" label={t('Official F1 record book', '官方 F1 纪录册')}>
      <div className="tools">
        <Segment label={t('Record type', '纪录类型')} items={[['all', t('All', '全部')], ['record', t('F1 Records', 'F1 历史纪录')], ['milestone', t('Milestones', '里程碑')]]} value={type} onChange={type => setParams({ type: type === 'all' ? null : type })} />
        <Select label={t('Constructor', '车队')} value={team} all={t('All constructors', '全部车队')} choices={['mclaren', 'mercedes', 'ferrari'].map(k => [k, teams[k].name])} onChange={team => setParams({ team })} />
      </div>
      {rows.length === 0 && <Empty action={<button className="text-button" onClick={() => setParams({ type: null, team: null })}>{t('Clear all', '清除全部')}</button>} />}
      <div className="record-grid">
        {rows.map(row => <article className={'record-card ' + (row.team ? teams[row.team].era : '')} key={row.id}>
          <div className="record-card-top">
            <span className="brass catalogue">{row.type === 'record' ? '◇ ' + t('Record', '纪录') : '◆ ' + t('Milestone', '里程碑')} · {date(row.date, true)}</span>
            <strong className="record-card-val">{row.valueLabel || num(row.value)} <small>{row.unit ? t(row.unit) : ''}</small></strong>
          </div>
          <h3><Link href={'/records/' + row.id}>{t(row.title)}</Link></h3>
          {row.benchmark && <p className="record-benchmark brass">{t(row.benchmark)}</p>}
          <p className="meta">{t(row.detail)}</p>
          <div className="record-card-foot">
            {row.team ? <Team id={row.team} /> : <span className="meta">{t('Career-wide', '全生涯纪录')}</span>}
            {row.race && byRace[row.race] && <Link className="meta" href={racePath(byRace[row.race])}>{t('View race', '查看分站')} →</Link>}
          </div>
          <SourceNote ids={row.sources} asOf={row.date} />
        </article>)}
      </div>
    </Section>

    <Section id="classic-drives" label={t('Grand Chelems & F1 hat-tricks', '大满贯（Grand Chelem）与分站帽子戏法')}
      action={<span className="meta">{grandChelems.length} {t('Grand Chelems', '次大满贯')} · {hatTricks.length} {t('other hat-tricks (Pole + Win + FL)', '次分站戴帽')}</span>}>
      <p className="meta scope-note">{t('A Formula One Grand Chelem requires pole position, race victory, fastest lap and leading every single lap of the Grand Prix from start to finish.', 'F1 大满贯（Grand Chelem）指单场大奖赛包揽杆位发车、分站冠军、正赛最快圈速，并从第 1 圈至冲线全场每一圈均处于领跑位置。')}</p>
      <ul className="chelem-list">
        {visibleClassic.map(({ win, race, tag }) => <li key={win.id} className={tag === 'slam' ? 'milestone-row' : ''}>
          <Link href={winPath(win)} className="chelem-row">
            <span className="catalogue meta">{date(race.date, true)}</span>
            <span className="chelem-main">
              <strong><TeamFlag id={race.country} /> {race.season} {gpLabel(race.gp, zh, hant)} · {winLabel(win.number)}</strong>
              <span className="meta">{circuitLabel(circuits[race.circuit]?.name, zh, hant)} · {teams[race.team]?.name} · {gridDisplay(race.grid, t)} → P1{win.p2Driver ? ' · P2 ' + win.p2Driver : ''}</span>
            </span>
            <span className={'chelem-badge' + (tag === 'slam' ? ' slam' : '')}>{tag === 'slam' ? t('Grand Chelem', '大满贯') : t('Pole + Win + FL', '杆位+冠军+最快圈')}</span>
          </Link>
        </li>)}
      </ul>
      {combinedClassic.length > 8 && <div className="chelem-more">
        <button type="button" className="button ghost" onClick={() => setShowAllDrives(v => !v)}>
          {showAllDrives ? t('Show recent 8', '收起至最近 8 场') : t(`Show all ${combinedClassic.length} drives`, `展开全部 ${combinedClassic.length} 场统治级胜场`)}
        </button>
      </div>}
    </Section>
  </>;
}

function Methodology() {
  const { t } = useLocale();
  return <div className="prose">
    {[
      [t('Grands Prix vs starts vs classifications', '参赛、正赛发车与 FIA 完赛分类口径'), t('Only Championship Formula One World Championship Grands Prix entered from Australia 2007 onward are counted. Starting on the grid (401 starts in 401 entries) excludes the 2020 Sakhir Grand Prix missed due to COVID-19. Drivers who retire late may still receive an official classification. The archive preserves their numerical position and their DNF status, and records disqualifications separately.', '仅统计自 2007 年澳大利亚大奖赛起的 FIA F1 世界锦标赛正式大奖赛分站（2020 年萨基尔站因新冠缺席，故生涯 401 次报名参赛全部发车，总计 401 场）。车手在比赛末段退赛后仍可能获得分类名次。档案同时保留官方名次和退赛状态，另行统计取消成绩。')],
      [t('Points systems across F1 eras', '跨时代积分制度演变与冲刺赛分离'), t('Formula One awarded 10–8–6–5–4–3–2–1 points from 2007 to 2009 and switched to 25–18–15–12–10–8–6–4–2–1 from 2010 onward (with double points at 2014 Abu Dhabi, half points at 2009 Malaysia and 2021 Belgium, fastest-lap bonus point in 2019–2024, and Sprint race points since 2021). Every Grand Prix record keeps GP points, Sprint points and combined points in distinct fields.', 'F1 于 2007–2009 年采用 10-8-6 前八积分制，2010 年起改为 25-18-15 前十积分制，并历经 2009 马来/2021 比利时半数积分、2014 阿布扎比双倍积分、2019–2024 最快圈速附加分，以及 2021 年起增设的冲刺赛积分。档案将正赛积分（gpPoints）、冲刺赛积分（sprintPoints）与总积分（points）分字段清晰存储。')],
      [t('Pole positions vs grid starts', '官方杆位（Pole）与正赛发车顺位'), t('Grand Prix poles follow the official rule for each season. On 2021 Sprint weekends the Sprint and grid penalties determined Grand Prix pole. In 2022 Friday qualifying awarded pole honours while the Sprint still helped set the race grid. Separate Sprint qualifying poles are excluded from Grand Prix pole totals. The grid records where each driver actually started.', '大奖赛杆位按各赛季规则统计。2021 年，冲刺赛结果和罚退决定正赛杆位。2022 年由周五排位第一获得杆位荣誉，冲刺赛结果仍用于排列正赛发车顺位。单独举行的冲刺排位赛杆位不计入大奖赛杆位。发车顺位记录正赛实际起步位置，维修区发车以 PL 标示。')],
      [t('2026 season cut-off', '2026 赛季统计截止场次'), t('Archive data covers all 21 completed Grands Prix of the 2026 season through the Las Vegas Grand Prix (22 November 2026), including the cancelled Saudi Arabian round and Malaysia (Sepang) substituting for Bahrain on 4 October 2026. Qatar and Abu Dhabi are outside this snapshot. The 2026 standings shown are provisional.', '当前赛果快照涵盖 2026 赛季截至第 21 站拉斯维加斯大奖赛（2026-11-22）全部已完赛分站（含沙特站取消及 10 月 4 日马来西亚雪邦替代巴林站的赛历变更）。卡塔尔站及阿布扎比站在快照范围之外，2026 年车手积分榜显示暂定排名。')],
      [t('Cross-source reconciliation & missing values', '多源交叉核平与缺失值规范'), t('Race entries, margins, fastest laps, sprints and constructor standings are cross-reconciled between F1DB v2026.21.0, English Wikipedia GP/career tables and OpenF1 (2023–2026). Missing telemetry or historical fields remain null (displayed as —) rather than imputed, and confirmed zero counts display as 0.', '全部数据以 F1DB v2026.21.0、英文维基百科各赛季与成就词条、以及 OpenF1 官方计时接口（2023–2026）进行交叉核平。未经证实或官方缺省的历史字段统一保留 null（界面显示 —），已核实为零的值明确显示 0。')]
    ].map(([title, copy]) => <section key={title}><h3>{title}</h3><p>{copy}</p></section>)}
  </div>;
}

const tabs = { overview: ['Overview', '概览'], coverage: ['Coverage', '覆盖范围'], sources: ['Sources', '来源'], issues: ['Conflicts & gaps', '差异与缺漏'], changelog: ['Changelog', '更新记录'], methodology: ['Methodology', '统计口径'] };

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
    <PageHeader eyebrow={t('Data transparency', '数据透明度')} title={about ? t('About the archive', '关于档案') : id === 'overview' ? t('About this data', '关于数据') : t(tabs[id])}
      description={t('Authoritative F1 sources, statistical definitions, reconciliation decisions and current archive coverage.', '查看权威 F1 数据来源、统计口径、差异核平决定与当前覆盖边界。')}
      number={<>{num(races.length)} <small>{t('Grand Prix dossiers', '场大奖赛完整入档')}</small></>} />
    <nav className="section-tabs" aria-label={t('Data sections', '数据分区')}>
      {Object.entries(tabs).map(([value, name]) => <Link key={value} href={value === 'overview' ? '/data' : '/data/' + value} aria-current={!about && value === id ? 'page' : undefined}>{t(name)}</Link>)}
    </nav>
    {about && <Section label={t('About', '关于')}><p className="ownership-note">{t('Lewis Hamilton Career Archive is an independent, non-commercial historical ledger of Sir Lewis Hamilton’s Formula One World Championship career from Australia 2007 through Las Vegas 2026.', 'Lewis Hamilton Career Archive 是面向车迷与数据研究者的独立、非商业 F1 生涯数据档案，严谨记录汉密尔顿自 2007 澳大利亚首秀至 2026 拉斯维加斯站的全部赛事历程。')}</p></Section>}
    {!about && id === 'overview' && <>
      <Section label={t('Status ledger', '档案状态')}>
        <Stats items={[
          [t('Grand Prix starts', '正赛发车'), races.length],
          [t('Indexed victories', '已编号胜场'), wins.length],
          [t('Pole positions', '杆位次数'), races.filter(r => r.pole).length],
          [t('Career DNFs', '生涯退赛'), snapshot.dnfs],
          [t('Reconciled seasons', '核平赛季数'), years.length],
          [t('Authoritative sources', '权威来源'), Object.keys(sources).length],
          [t('Documented rulings', '口径与差异说明'), issues.length]
        ]} />
        <SourceNote ids={[]} asOf={reviewed} selectedScope />
      </Section>
      <Section label={t('What is covered', '覆盖范围')}><SelectedNote />
        <div className="prose">
          <p>{t(`The archive indexes all ${races.length} Championship Formula One Grands Prix and all ${wins.length} victories across 20 seasons (2007–2026 Rd 21), reconciled against F1DB v2026.21.0, English Wikipedia and OpenF1.`, `本档案完整收录 2007 至 2026 赛季第 21 站全部 ${races.length} 场 F1 世界锦标赛正赛与 ${wins.length} 场分站冠军，并与 F1DB v2026.21.0、Wikipedia 赛季与成就词条及 OpenF1 官方接口逐一核平。`)}</p>
          <NextLink href="/data/coverage">{t('Coverage matrix', '查看逐赛季覆盖表')}</NextLink>
        </div>
      </Section>
    </>}
    {!about && id === 'coverage' && <Section label={t('Coverage by season', '赛季覆盖表')}>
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
        <h3>{t('Remaining 2026 calendar & telemetry limits', '2026 赛历余下两站与字段说明')}</h3>
        <p>{t('The archive’s 2026 results run through Las Vegas. Rounds 22 (Qatar) and 23 (Abu Dhabi) are outside this snapshot. Junior single-seater categories (Formula Renault UK, F3 Euro Series, GP2) appear in Narrative / Honours context rather than the 401-race F1 statistical ledger.', '2026 年赛果收录至拉斯维加斯站，第 22 站卡塔尔与第 23 站阿布扎比暂未入账。卡丁车、英国雷诺方程式、F3 欧锦赛与 GP2 夺冠战绩收录于《来时路》与《荣誉陈列柜》，不混入 401 场 F1 统计主表。')}</p>
        <NextLink href="/data/coverage">{t('Open coverage matrix', '查看覆盖表')}</NextLink>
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
  return <><PageHeader eyebrow={t('Archive', '档案')} title={t('Page not found', '找不到该页面')} number="404" />
    <Empty title={t('Search or return to the overview', '搜索档案或返回首页')} action={<NextLink href="/">{t('Back to overview', '返回首页')}</NextLink>}>
      {t('Use the archive search to find a Grand Prix, win number, circuit or season.', '可使用全站搜索查找大奖赛、胜场编号、赛道或赛季。')}
    </Empty></>;
}
