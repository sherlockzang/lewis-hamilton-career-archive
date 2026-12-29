import { ChevronRight } from 'lucide-react';
import { byRace, chapters, eraTotals, honours, races, records, reviewed, seasonStats, teams, wins } from './archive.js';
import { ChartFrame } from './charts.jsx';
import { pointsLabel, useLocale } from './locale.jsx';
import { ArchivePhoto } from './media.jsx';
import { raceSources, scoped, seasonPath, teammateHeadToHead, total } from './model.js';
import { Link, useRoute } from './router.jsx';
import { ConstructorBadge, NextLink, PageHeader, Rows, Section, Segment, SourceNote, Stats, Team } from './ui.jsx';
import { PeriodHonours, PeriodRaces, PeriodRecords, PeriodTabs, PeriodWins, StatRows } from './seasons.jsx';
import './eras.css';

const eraRaces = id => races.filter(row => row.team === id).toSorted((a, b) => b.date.localeCompare(a.date));
const eraWins = id => wins.filter(w => byRace[w.race]?.team === id).toSorted((a, b) => b.number - a.number);

export function Career() {
  const { t, num } = useLocale();
  const { navigate } = useRoute();
  const published = chapters.map(ch => ({ ...ch, ...eraTotals[ch.id] }));
  const rate = row => row.starts ? num(100 * row.wins / row.starts, 1) + '%' : '—';
  const metrics = [
    ['titles', t('WDC', '车手冠军')], ['starts', t('Starts', '发车')], ['wins', t('Wins', '分站胜利')],
    ['poles', t('Poles', '杆位')], ['podiums', t('Podiums', '领奖台')], ['points', t('Points', '车手积分')]
  ];
  return <div className="periods era-index">
    <PageHeader title={t('Constructors', '车队')} action={<NextLink href="/seasons/compare?s=2008,2020,2026">{t('Compare seasons', '比较赛季')}</NextLink>} />
    <section aria-label={t('Hamilton by team', '各车队时期的车手成绩')}>
      <Rows id="constructor-eras" caption={t('Hamilton by team', '各车队时期的车手成绩')} rows={published}
        onSelect={row => navigate(row.url)} columns={[
          { key: 'team', label: t('Team', '车队'), render: row => <><Team id={row.id} /><small className="era-span">{row.date}</small></> },
          ...metrics.map(([key, label]) => ({ key, label, numeric: true, render: row => key === 'points' ? pointsLabel(row[key]) : num(row[key]) })),
          { key: 'win-rate', label: t('Win %', '胜率'), numeric: true, render: rate }
        ]} mobile={row => <Link href={row.url} className="era-summary">
          <span className="era-summary-head"><Team id={row.id} plain /><span className="meta">{row.date}</span><ChevronRight size={16} aria-hidden="true" /></span>
          <span className="era-summary-stats">{metrics.map(([key, label]) => <span key={key}>
            <span className="meta">{label}</span><strong>{key === 'points' ? pointsLabel(row[key]) : num(row[key])}</strong>
          </span>)}</span>
          <span className="era-rate"><span className={row.id} aria-hidden="true"><i style={{ width: 100 * row.wins / row.starts + '%' }} /></span>
            {t('Win rate', '胜率')} {rate(row)}</span>
        </Link>} />
      <SourceNote ids={raceSources(published)} />
    </section>
    <TeammateH2H rows={races} showTeam />
  </div>;
}

function EraSeasons({ id, rows }) {
  const { t } = useLocale();
  const { params, setParams, navigate } = useRoute();
  const metric = ['wins', 'poles', 'podiums', 'points'].includes(params.get('metric')) ? params.get('metric') : 'wins';
  const sorted = rows.toSorted((a, b) => a.season.localeCompare(b.season));
  const metrics = [['wins', t('Wins', '胜场')], ['poles', t('Poles', '杆位')], ['podiums', t('Podiums', '领奖台')], ['points', t('Points', '积分')]];
  const label = metrics.find(([key]) => key === metric)[1];
  return <>
    <div className="period-tools">
      <Segment label={t('Metric', '指标')} items={metrics}
        value={metric} onChange={v => setParams({ metric: v === 'wins' ? null : v })} />
    </div>
    <ChartFrame id={'era-seasons-' + id} title={label} subtitle={t(teams[id]?.name)}
      rows={sorted.map(r => ({ id: r.season, label: r.season, val: r[metric] }))}
      series={[{ key: 'val', label, color: id }]} ids={raceSources(sorted)}
      onPoint={pt => navigate(seasonPath(pt.id))} />
  </>;
}

function TeammateH2H({ rows, showTeam = false }) {
  const { t } = useLocale();
  const { navigate } = useRoute();
  // Sum both drivers over the same weekends. Standings can include a substitute's weekend.
  const grouped = Object.entries(Object.groupBy(rows.filter(r => r.teammate), r => r.teammate))
    .map(([name, list]) => {
      const seasons = [...new Set(list.map(r => r.season))].sort();
      const team = list[0].team;
      return {
        id: team + '-' + name, name, team,
        seasons: seasons.length === 1 ? seasons[0] : seasons[0] + '–' + seasons.at(-1),
        starts: list.length,
        ...teammateHeadToHead(list),
        hamilton: pointsLabel(total(list, 'points')),
        teammate: pointsLabel(total(list, 'teammatePoints')),
        href: '/races?' + new URLSearchParams({ team, q: name })
      };
    }).sort((a, b) => a.seasons.localeCompare(b.seasons));
  const metrics = [
    ['qualifying', t('Qualifying', '排位赛')],
    ['grid', t('GP grid', '正赛发车')],
    ['finish', t('Both finished', '双车完赛')]
  ];
  const driver = row => <span className="era-pair-name">
    {showTeam && <ConstructorBadge id={row.team} />}
    <span>{row.name}<small className="era-span">{row.seasons} · {row.starts} {t('weekends', '站')}</small></span>
  </span>;
  return <Section label={t('Teammate head-to-head', '同队车手对比')} id="era-teammates">
    <p className="meta era-pair-key">{t('Each pair lists Hamilton first, then his teammate. Qualifying, grid and race figures count how often each driver was ahead.',
      '每组数字先列 Hamilton，再列队友。排位、发车和正赛分别统计排名靠前的次数。')}</p>
    <Rows id="teammate-results" caption={t('Shared weekends only', '两人共同参赛的周末')} rows={grouped}
      onSelect={row => navigate(row.href)} columns={[
        { key: 'name', label: t('Teammate', '队友'), render: row => <Link className="era-pair-link" href={row.href}>{driver(row)}</Link> },
        ...metrics.map(([key, label]) => ({ key, label, numeric: true, value: row => row[key] })),
        { key: 'hamilton', label: t('Hamilton pts', 'Hamilton 积分'), numeric: true, value: r => r.hamilton },
        { key: 'teammate', label: t('Teammate pts', '队友积分'), numeric: true, value: r => r.teammate }
      ]} mobile={row => <Link href={row.href} className="era-pair-link">
        <span className="era-pair-head">{driver(row)}<ChevronRight size={16} aria-hidden="true" /></span>
        <span className="era-pair-scores">{metrics.map(([key, label]) => <span key={key}>
          <span className="meta">{label}</span><strong>{row[key] ?? '—'}</strong>
        </span>)}</span>
        <span className="era-pair-points"><span className="meta">{t('Shared weekend points', '同场积分')}</span>
          <strong>{row.hamilton} / {row.teammate}</strong></span>
      </Link>} />
    <details className="era-method source-note">
      <summary>{t('How the comparisons work', '同场比较怎么算')}</summary>
      <p>{t('Qualifying uses the session result. The Grand Prix grid reflects starting penalties, with pit-lane starters behind numbered positions. Ties and missing results are omitted. The race comparison requires both drivers to finish.',
        '排位赛看排位成绩，正赛发车看发车顺位（含罚退），维修区发车排在有编号的发车位之后。平局或任一方缺少记录时跳过该项。正赛只比较两人都完赛的分站。')}</p>
      <p>{t('Points include the Grand Prix and Sprint on shared weekends, including weekends with a retirement. Weekends missed by either driver are excluded.',
        '积分按两人共同参赛的周末累计，包括正赛、冲刺赛以及退赛周末获得的积分。任一方缺席的分站不计。')}</p>
      {rows.some(r => r.season === '2020') && <p>{t('Hamilton missed the 2020 Sakhir Grand Prix. Bottas scored 219 points on their shared weekends that season and 223 in the championship.',
        'Hamilton 缺席了 2020 年萨基尔站。该赛季 Bottas 在两人共同参赛的分站获得 219 分，全年车手榜积分为 223 分。')}</p>}
    </details>
    <SourceNote ids={raceSources(rows)} asOf={reviewed} />
  </Section>;
}

export function Era({ id }) {
  const { t, zh, num, date } = useLocale();
  const chapter = chapters.find(row => row.id === id);
  const stats = eraTotals[id];
  if (!chapter || !stats) return null;
  const rows = eraRaces(id);
  const winRows = eraWins(id);
  const recordsHere = records.filter(row => row.team === id);
  const honoursHere = honours.filter(row => row.team === id);
  const seasonRows = seasonStats.filter(row => row.team === id);
  const label = t(chapter.name);
  const tabs = [
    ['era-overview', t('Overview', '概览')],
    ['era-teammates', t('Teammates', '队友对比')],
    ['era-seasons', t('Seasons', '赛季')],
    ['era-wins', t('Wins', '分站冠军')],
    ['era-races', t('Races', '分站')],
    ...(recordsHere.length ? [['era-records', t('Records', '纪录')]] : []),
    ...(honoursHere.length ? [['era-honours', t('Honours', '荣誉')]] : [])
  ];
  return <div className="periods">
    <div className="era-top">
      <PageHeader eyebrow={<>{zh && <><span lang="en">{teams[id].name}</span> · </>}{chapter.date}</>} title={label} detail era={id}
        description={t(chapter.intro)} meta={t('Official era summary as of', '统计截至') + ' ' + date(stats.asOf || reviewed)} />
      <ArchivePhoto id={id} />
    </div>
    <PeriodTabs items={tabs} />
    <Section label={t('Hamilton’s results', '车手成绩')} id="era-overview">
      <Stats items={[
        [t('World titles', '车手总冠军'), num(stats.titles)],
        [t('Starts', '正赛发车'), num(stats.starts)],
        [t('Wins', '胜场'), num(stats.wins)],
        [t('Poles', '杆位'), num(stats.poles)],
        [t('Podiums', '领奖台'), num(stats.podiums)],
        [t('Fastest laps', '最快圈'), num(stats.fastestLaps)],
        [t('DNFs', '退赛'), num(stats.dnfs)],
        [t('Points', '累计积分'), pointsLabel(stats.points)]
      ]} ids={stats.sources} asOf={stats.asOf || reviewed} />
    </Section>
    <TeammateH2H rows={rows} />
    <Section label={t('Season by season', '历年赛季')} id="era-seasons" action={<NextLink href={scoped('/seasons', 'team', id)}>{t('All seasons', '全部赛季')}</NextLink>}>
      <EraSeasons id={id} rows={seasonRows} />
    </Section>
    <Section label={t('Season totals', '赛季数据')}>
      <StatRows data={seasonRows.toSorted((a, b) => b.season.localeCompare(a.season))} />
    </Section>
    <Section label={t('Grand Prix wins', '分站冠军')} id="era-wins" action={<NextLink href={scoped('/wins', 'team', id)}>{t('All wins', '查看全部胜场')}</NextLink>}>
      <PeriodWins rows={winRows.slice(0, 10)} />
    </Section>
    <Section label={t('Recent Grands Prix', '最近分站')} id="era-races" action={<NextLink href={scoped('/races', 'team', id)}>{t('All races', '查看全部分站')}</NextLink>}>
      <PeriodRaces rows={rows.slice(0, 8)} />
    </Section>
    {!!recordsHere.length && <Section label={t('Records set here', '该时期的纪录')} id="era-records"><PeriodRecords items={recordsHere} /></Section>}
    {!!honoursHere.length && <Section label={t('Honours', '荣誉')} id="era-honours" action={<NextLink href={scoped('/honours', 'team', id)}>{t('Honours cabinet', '查看荣誉')}</NextLink>}>
      <PeriodHonours items={honoursHere} />
    </Section>}
    <Section label={t('Other teams', '其他车队')} action={<NextLink href="/career">{t('All teams', '全部车队')}</NextLink>}>
      <div className="tools">{chapters.filter(c => c.id !== id).map(c => <Team key={c.id} id={c.id} />)}</div>
    </Section>
  </div>;
}
