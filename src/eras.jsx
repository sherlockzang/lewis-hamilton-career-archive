import { ArrowRight } from 'lucide-react';
import { byRace, chapters, eraTotals, honours, races, records, reviewed, seasonStats, teams, wins } from './archive.js';
import { Barcode, ChartFrame } from './charts.jsx';
import { pointsLabel, seasonLabel, useLocale } from './locale.jsx';
import { ArchivePhoto } from './media.jsx';
import { ConstructorBadge } from './ui.jsx';
import { raceSources, scoped, seasonPath, teammateHeadToHead } from './model.js';
import { Link, useRoute } from './router.jsx';
import { NextLink, PageHeader, Rows, Section, Segment, SourceNote, Stats, Team } from './ui.jsx';
import { PeriodHonours, PeriodRaces, PeriodRecords, PeriodTabs, PeriodWins, StatRows } from './seasons.jsx';

const eraRaces = id => races.filter(row => row.team === id).toSorted((a, b) => b.date.localeCompare(a.date));
const eraWins = id => wins.filter(w => byRace[w.race]?.team === id).toSorted((a, b) => b.number - a.number);

function ChapterLinks({ items }) {
  const { t, num } = useLocale();
  return <ul className="period-entries">{items.map(chapter => {
    const total = eraTotals[chapter.id];
    return <li key={chapter.id}><Link href={chapter.url} className={'period-chapter-row ' + chapter.id}>
      <div><strong><ConstructorBadge id={chapter.id} /> {t(chapter.name)}</strong><p className="meta">{chapter.date} · {num(total.starts)} {t('starts', '场')} · {num(total.wins)} {t('wins', '胜')} · {num(total.poles)} {t('poles', '杆')} · {num(total.titles)} {t('WDC', '冠')}</p></div>
      <ArrowRight aria-hidden="true" size={18} />
    </Link></li>;
  })}</ul>;
}

export function Career() {
  const { t, num, date } = useLocale();
  const published = chapters.map(ch => ({ ...ch, ...eraTotals[ch.id], label: t(ch.name) }));
  return <div className="periods">
    <PageHeader title={t('Constructor career', '车队')} detail
      description={t('Three iconic Formula One teams across twenty seasons: maiden glory at McLaren, a six-title dynasty at Mercedes, and a new chapter in Ferrari red.', '效力过的三支 F1 车队，点选查看各时期详情。')} />
    <Section label={t('Constructor summary', '数据总览')}>
      <Rows caption={t('Formula One constructor era summary', 'F1 车队时期生涯统计')} rows={published} columns={[
        { key: 'team', label: t('Constructor', '车队'), render: row => <Link href={row.url} className={'team ' + row.id}>{row.label}</Link> },
        { key: 'span', label: t('Span', '时期'), value: row => row.date },
        { key: 'starts', label: t('Starts', '发车'), numeric: true, render: row => num(row.starts) },
        { key: 'wins', label: t('Wins', '胜场'), numeric: true, render: row => num(row.wins) },
        { key: 'poles', label: t('Poles', '杆位'), numeric: true, render: row => num(row.poles) },
        { key: 'podiums', label: t('Podiums', '领奖台'), numeric: true, render: row => num(row.podiums) },
        { key: 'points', label: t('Points', '积分'), numeric: true, render: row => pointsLabel(row.points) },
        { key: 'titles', label: t('WDC', '世界冠军'), numeric: true, render: row => num(row.titles) },
        { key: 'source', label: t('Source', '来源'), render: row => <SourceNote ids={row.sources} asOf={row.asOf || reviewed} /> }
      ]} />
    </Section>
    <Section label={t('Chapters in the archive', '各时期')} action={<NextLink href="/timeline">{t('Career timeline', '生涯时间线')}</NextLink>}>
      <ChapterLinks items={chapters} />
    </Section>
    <Section label={t('Compare peak seasons across eras', '比较赛季')} action={<NextLink href="/seasons/compare?s=2008,2020,2026">{t('Season comparison', '赛季比较')}</NextLink>}>
      <p>{t('Compare 2008 (McLaren), 2020 (Mercedes) and 2026 (Ferrari) side by side.', '并列比较三支车队时期的代表赛季：2008、2020 与 2026。')}</p>
    </Section>
  </div>;
}

function EraSeasons({ id, rows }) {
  const { t } = useLocale();
  const { params, setParams, navigate } = useRoute();
  const metric = ['wins', 'poles', 'podiums', 'points'].includes(params.get('metric')) ? params.get('metric') : 'wins';
  const sorted = rows.toSorted((a, b) => a.season.localeCompare(b.season));
  return <>
    <div className="period-tools">
      <Segment label={t('Metric', '指标')} items={[['wins', t('Wins', '胜场')], ['poles', t('Poles', '杆位')], ['podiums', t('Podiums', '领奖台')], ['points', t('Points', '积分')]]}
        value={metric} onChange={v => setParams({ metric: v === 'wins' ? null : v })} />
    </div>
    <ChartFrame id={'era-seasons-' + id} title={t('Season by season', '按赛季统计')} subtitle={t(teams[id]?.name)}
      rows={sorted.map(r => ({ id: r.season, label: r.season, val: r[metric] }))}
      series={[{ key: 'val', label: t(metric), color: id }]} ids={raceSources(sorted)}
      onPoint={pt => navigate(seasonPath(pt.id))} />
  </>;
}

function TeammateH2H({ rows, seasonRows }) {
  const { t } = useLocale();
  const grouped = Object.entries(Object.groupBy(rows.filter(r => r.teammate), r => r.teammate)).map(([name, list]) => {
    const headToHead = teammateHeadToHead(list);
    const seasons = [...new Set(list.map(r => r.season))].sort();
    return {
      id: name, teammate: name,
      seasons: seasons.length > 1 ? `${seasons[0]}–${seasons.at(-1)}` : seasons[0],
      races: list.length,
      qualH2H: headToHead.qualifying ?? '—',
      gridH2H: headToHead.grid ?? '—',
      raceH2H: headToHead.finish ?? '—',
      pts: pointsLabel(list.reduce((s, r) => s + (r.points ?? 0), 0)),
      tmPts: pointsLabel(seasonRows.filter(s => s.teammate === name).reduce((sum, s) => sum + (s.teammatePoints ?? 0), 0))
    };
  });
  return <Rows caption={t('Teammate head-to-head', '队友交锋记录')} rows={grouped} columns={[
    { key: 'teammate', label: t('Teammate', '队友'), value: r => r.teammate },
    { key: 'seasons', label: t('Seasons', '赛季'), value: r => r.seasons },
    { key: 'races', label: t('Races together', '同队场次'), numeric: true, value: r => r.races },
    { key: 'qualH2H', label: t('Qualifying H2H', '排位赛交锋'), numeric: true, value: r => r.qualH2H },
    { key: 'gridH2H', label: t('GP grid H2H', '正赛发车交锋'), numeric: true, value: r => r.gridH2H },
    { key: 'raceH2H', label: t('Two-car finish H2H', '双车完赛胜负'), numeric: true, value: r => r.raceH2H },
    { key: 'pts', label: t('Hamilton pts', 'Hamilton 积分'), numeric: true, value: r => r.pts },
    { key: 'tmPts', label: t('Teammate pts', '队友积分'), numeric: true, value: r => r.tmPts }
  ]} />;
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
    ['era-seasons', t('Seasons', '赛季')],
    ['era-teammates', t('Teammates', '队友对比')],
    ['era-wins', t('Wins', '胜场')],
    ['era-races', t('Races', '比赛')],
    ['era-records', t('Records', '纪录')],
    ['era-honours', t('Honours', '荣誉')]
  ];
  return <div className="periods">
    <div className="era-top">
      <PageHeader eyebrow={<>{zh && <><span lang="en">{teams[id].name}</span> · </>}{chapter.date}</>} title={label} detail era={id}
        description={t(chapter.intro)} meta={t('Official era summary as of', '统计截至') + ' ' + date(stats.asOf || reviewed)} />
      <ArchivePhoto id={id} />
    </div>
    <PeriodTabs items={tabs} />
    <Section label={t('Era ledger', '数据总览')} id="era-overview">
      <Stats items={[
        [t('Starts', '正赛发车'), num(stats.starts)],
        [t('Wins', '胜场'), num(stats.wins)],
        [t('Poles', '杆位'), num(stats.poles)],
        [t('Podiums', '领奖台'), num(stats.podiums)],
        [t('DNFs', '退赛'), num(stats.dnfs)],
        [t('Points', '累计积分'), pointsLabel(stats.points)],
        [t('World titles', '车手总冠军'), num(stats.titles)]
      ]} ids={stats.sources} asOf={stats.asOf || reviewed} />
    </Section>
    <Section label={t('Career barcode', '各赛季战绩')}><Barcode rows={races} highlight={id} id={'barcode-' + id} /></Section>
    <Section label={t('Season by season', '历年赛季')} id="era-seasons" action={<NextLink href={scoped('/seasons', 'team', id)}>{t('All seasons', '全部赛季')}</NextLink>}>
      <EraSeasons id={id} rows={seasonRows} />
    </Section>
    <Section label={t('Season totals', '赛季数据')}>
      <StatRows data={seasonRows.toSorted((a, b) => b.season.localeCompare(a.season))} />
    </Section>
    <Section label={t('Teammate head-to-head', '队友对比')} id="era-teammates">
      <p className="meta">{t('Scores show Hamilton ahead–behind. Pit-lane starts rank behind numbered grid positions. Ties and unavailable pairings are excluded. The race comparison requires both drivers to finish.', '比分为 Hamilton 领先–落后的次数。维修区发车排在有编号的发车位之后。平局及缺少任一方数据的场次不计。正赛交锋只比较双方均完赛的场次。')}</p>
      <TeammateH2H rows={rows} seasonRows={seasonRows} />
      <SourceNote ids={['f1db']} asOf={reviewed} />
    </Section>
    <Section label={t('Victories', '胜场')} id="era-wins" action={<NextLink href={scoped('/wins', 'team', id)}>{t('Open win archive', '查看全部胜场')}</NextLink>}>
      <PeriodWins rows={winRows.slice(0, 10)} />
    </Section>
    <Section label={t('Recent Grands Prix', '最近比赛')} id="era-races" action={<NextLink href={scoped('/races', 'team', id)}>{t('Open race centre', '查看全部比赛')}</NextLink>}>
      <PeriodRaces rows={rows.slice(0, 8)} />
    </Section>
    <Section label={t('Records set here', '该时期的纪录')} id="era-records"><PeriodRecords items={recordsHere} /></Section>
    <Section label={t('Honours', '荣誉')} id="era-honours" action={<NextLink href={scoped('/honours', 'team', id)}>{t('Honours cabinet', '查看荣誉')}</NextLink>}>
      <PeriodHonours items={honoursHere} />
    </Section>
    <Section label={t('Other chapters', '其他时期')}><ChapterLinks items={chapters.filter(c => c.id !== id)} /></Section>
  </div>;
}
