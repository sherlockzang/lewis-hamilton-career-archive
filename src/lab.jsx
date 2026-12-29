import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { ChevronDown, Columns2, Redo2, Undo2 } from 'lucide-react';
import { races, reviewed, teams } from './archive.js';
import { ChartFrame } from './charts.jsx';
import { gpLabel, gridDisplay, pointsLabel, raceOutcome, seasonLabel, useLocale } from './locale.jsx';
import { byDate, gridChange, hasSprint, normalise, paginate, raceFilters, racePath, racePredicate, raceSources, raceTotals, selected, sortRows, sum } from './model.js';
import { useRoute, Link } from './router.jsx';
import { ActiveFilters, Dialog, Empty, ExportMenu, Field, FilterRail, Pager, RaceRow, Rows, Segment, Select, SortControl, SourceNote, Team, raceExport } from './ui.jsx';
import './lab.css';

const metric = (label, group, unit, precision, short) => ({ label, group, unit, precision, short });
const metrics = {
  points: metric(['Total points', '总积分'], 'output', 'points', 1, 'PTS'),
  gp_points: metric(['Grand Prix points', '正赛积分'], 'output', 'points', 1, 'GP PTS'),
  sprint_points: metric(['Sprint points', '冲刺赛积分'], 'output', 'points', 1, 'SP PTS'),
  wins: metric(['Wins', '分站冠军'], 'output', 'count', 0, 'W'),
  podiums: metric(['Podiums', '领奖台'], 'output', 'count', 0, 'POD'),
  poles: metric(['Pole positions', '杆位'], 'output', 'count', 0, 'POLE'),
  fastest_laps: metric(['Fastest laps', '最快圈速'], 'output', 'count', 0, 'FL'),
  dnfs: metric(['DNFs', '退赛'], 'output', 'count', 0, 'DNF'),
  qualifying: metric(['Qualifying', '排位赛'], 'position', 'pos', 2, 'QUAL'),
  grid: metric(['Starting grid', '发车位'], 'position', 'pos', 2, 'GRID'),
  finish: metric(['GP classification', '正赛名次'], 'position', 'pos', 2, 'FIN'),
  pos_gained: metric(['Positions gained', '正赛净升位'], 'delta', 'delta', 2, 'Δ POS'),
  sprint_finish: metric(['Sprint finish', '冲刺赛名次'], 'position', 'pos', 2, 'SP FIN'),
  sprint_wins: metric(['Sprint wins', '冲刺赛冠军'], 'output', 'count', 0, 'SP W'),
  ppr: metric(['Points per start', '场均积分'], 'rate', 'rate', 2, 'PTS/R'),
  win_rate: metric(['Win rate (%)', '胜率 (%)'], 'rate', 'percentage', 1, 'WIN%'),
  podium_rate: metric(['Podium rate (%)', '登台率 (%)'], 'rate', 'percentage', 1, 'POD%'),
  starts: metric(['Race starts', '正赛发车'], 'volume', 'match', 0, 'STR')
};
const groups = {
  position: ['Weekend positions', '比赛周末名次'],
  delta: ['Race gains', '正赛升降'],
  output: ['Results and points', '赛果与积分'],
  rate: ['Efficiency', '效率'],
  volume: ['Starts', '发车']
};
const unitLabels = {
  points: ['Championship points', '锦标赛积分'],
  count: ['Count', '次数'],
  pos: ['Position', '名次'],
  delta: ['Positions gained', '净升位'],
  rate: ['Points per race start', '场均积分'],
  percentage: ['Percentage (%)', '百分比 (%)'],
  match: ['Race starts', '正赛发车']
};
const modes = {
  none: ['None', '无'],
  season: ['Seasons', '赛季'],
  era: ['Constructors', '车队时期'],
  custom: ['Custom A/B', '自定义 A/B']
};
const views = {
  bars: ['Bars', '柱状'],
  line: ['Line', '折线'],
  step: ['Cumulative', '累计'],
  scatter: ['Scatter', '散点'],
  heatmap: ['Heatmap', '热力图'],
  table: ['Table', '表格']
};
const viewKeys = ['metric', 'group', 'view', 'roll', 'x', 'compare', 'b', 'brushFrom', 'brushTo', 'sort', 'pin', 'name', 'size', 'compareValues'];
const weekendPositions = ['qualifying', 'grid', 'finish'];
const presets = {
  positions: { label: ['Qualifying → grid → race', '排位 → 发车 → 正赛'], params: { metric: weekendPositions, view: 'line' } },
  split: { label: ['Grand Prix and Sprint points', '正赛与冲刺赛积分'], params: { metric: 'gp_points,sprint_points', view: 'bars' } },
  gained: { label: ['Positions gained in the race', '从发车到完赛的净升位'], params: { metric: 'pos_gained', view: 'bars' } },
  wins: { label: ['Cumulative wins & poles', '累计胜场与杆位'], params: { metric: 'wins,poles', view: 'step' } },
  points: { label: ['Points by season', '分赛季积分'], params: { metric: 'points', view: 'bars', group: 'season' } },
  rolling: { label: ['Rolling points per race', '滚动场均积分'], params: { metric: 'ppr', view: 'line', roll: '10m' } },
  eras: { label: ['McLaren vs Mercedes vs Ferrari', '三大车队时期对比'], params: { metric: 'podium_rate', view: 'bars', group: 'era' } },
  heatmap: { label: ['Finish tier × season', '完赛名次分布热力图'], params: { view: 'heatmap', metric: 'wins' } }
};
const palette = ['cat1', 'cat2', 'cat3', 'cat4', 'cat5', 'cat6'];
const allParameters = [...raceFilters, ...viewKeys];
const metricList = params => [...new Set(selected(params, 'metric').filter(key => Object.hasOwn(metrics, key)))];
const rollingOptions = ['5m', '10m', '20m', '38m', '180d', '365d'];

function valueFor(rows, key) {
  if (!rows.length) return null;
  const starts = rows.filter(r => r.finishType !== 'dns').length;
  if (key === 'starts') return starts;
  if (key === 'points') return sum(rows, 'points');
  if (key === 'gp_points') return sum(rows, 'gpPoints');
  if (key === 'sprint_points' || key === 'sprint_wins') {
    const sprints = rows.filter(hasSprint);
    if (!sprints.length) return null;
    return key === 'sprint_wins' ? sprints.filter(r => r.sprintPosition === 1).length : sum(sprints, 'sprintPoints');
  }
  if (key === 'wins') return rows.filter(r => r.win).length;
  if (key === 'podiums') return rows.filter(r => r.podium).length;
  if (key === 'poles') return rows.filter(r => r.pole).length;
  if (key === 'fastest_laps') return rows.filter(r => r.fastestLap).length;
  if (key === 'dnfs') return rows.filter(r => r.dnf).length;
  if (metrics[key].unit === 'pos') {
    const field = { qualifying: 'qualifying', grid: 'grid', finish: 'position', sprint_finish: 'sprintPosition' }[key];
    const valid = rows.filter(r => r[field] > 0);
    return valid.length ? sum(valid, field) / valid.length : null;
  }
  if (key === 'pos_gained') {
    const changes = rows.map(gridChange).filter(Number.isFinite);
    return changes.length ? changes.reduce((sum, change) => sum + change, 0) / changes.length : null;
  }
  if (key === 'ppr') return starts > 0 ? sum(rows, 'points') / starts : null;
  if (key === 'win_rate') return starts > 0 ? (rows.filter(r => r.win).length / starts) * 100 : null;
  if (key === 'podium_rate') return starts > 0 ? (rows.filter(r => r.podium).length / starts) * 100 : null;
  return null;
}

function formatMetric(rows, key, num, t) {
  if (rows.length === 1 && key === 'grid') return gridDisplay(rows[0].grid, t);
  if (rows.length === 1 && key === 'finish') return raceOutcome(rows[0], t);
  const value = valueFor(rows, key);
  if (value == null) return '—';
  const { unit, precision } = metrics[key];
  const prefix = unit === 'pos' ? 'P' : unit === 'delta' && value > 0 ? '+' : '';
  return prefix + num(value, Number.isInteger(value) ? 0 : precision) + (unit === 'percentage' ? '%' : '');
}

function rollWindow(rows, index, roll) {
  if (!roll) return { rows: [rows[index]], partial: false };
  const size = Number(roll.slice(0, -1));
  if (roll.endsWith('m')) {
    const sample = rows.slice(Math.max(0, index - size + 1), index + 1);
    return { rows: sample, partial: sample.length < size, used: sample.length, target: size };
  }
  const current = Date.parse(rows[index].date);
  const days = 86400000;
  const earliest = current - (size - 1) * days;
  const sample = rows.slice(0, index + 1).filter(row => Date.parse(row.date) >= earliest);
  const coveredDays = Math.round((current - Date.parse(rows[0].date)) / days) + 1;
  return { rows: sample, partial: coveredDays < size, used: Math.min(size, coveredDays), target: size, days: true };
}

function category(row, group) {
  if (group === 'season') return row.season;
  return teams[row.team]?.era || row.team;
}

function categoryLabel(key, group, t) {
  if (group === 'era') return t ? t(teams[key]?.name || key) : teams[key]?.name || key;
  return seasonLabel(key);
}

function pointsFor(rows, settings, labelPoint) {
  const { roll, view, group } = settings;
  if (roll || view === 'step' || group === 'none') {
    return rows.map((row, i) => {
      const window = roll ? rollWindow(rows, i, roll) : {
        rows: view === 'step' ? rows.slice(0, i + 1) : [row],
        partial: false
      };
      return { id: row.id, date: row.date, round: row.round, season: row.season, label: labelPoint(row, i), matchIds: [row.id], ...window };
    });
  }
  return [...Map.groupBy(rows, row => category(row, group))].map(([key, list]) => ({
    id: 'group-' + key, label: labelPoint(key, null, group), matchIds: list.map(row => row.id), rows: list
  }));
}

function closestIndex(rows, value, edge) {
  const index = rows.findIndex(row => edge === 'start' ? row.date >= value : row.date > value);
  if (!value || index < 0) return edge === 'start' ? value ? rows.length - 1 : 0 : rows.length - 1;
  return edge === 'start' ? index : Math.max(0, index - 1);
}

function subset(rows, from, to) {
  return rows.filter(row => (!from || row.date >= from) && (!to || row.date <= to));
}

function paramsWith(params, changes) {
  const next = new URLSearchParams(params);
  Object.entries(changes).forEach(([key, value]) => {
    if (value == null || String(value) === '') next.delete(key);
    else next.set(key, String(value));
  });
  return next;
}

function useMedia(query) {
  const [matches, setMatches] = useState(() => matchMedia(query).matches);
  useEffect(() => {
    const media = matchMedia(query);
    const change = () => setMatches(media.matches);
    media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, [query]);
  return matches;
}

function useQueryHistory(params, navigate) {
  const state = new URLSearchParams(params);
  state.delete('lang');
  const current = state.toString();
  const [past, setPast] = useState([]);
  const [future, setFuture] = useState([]);
  const run = (query, replace = false) => navigate('/lab?' + query, { scroll: false, replace });
  const update = (changes, replace = false) => {
    const next = paramsWith(state, changes).toString();
    if (next === current) return;
    if (!replace) {
      setPast(items => [...items.slice(-49), current]);
      setFuture([]);
    }
    run(next, replace);
  };
  const undo = () => {
    if (!past.length) return;
    setPast(past.slice(0, -1));
    setFuture([current, ...future]);
    run(past.at(-1), true);
  };
  const redo = () => {
    if (!future.length) return;
    setFuture(future.slice(1));
    setPast([...past.slice(-49), current]);
    run(future[0], true);
  };
  return { update, undo, redo, canUndo: past.length > 0, canRedo: future.length > 0 };
}

function Presets({ params, setValues }) {
  const { t } = useLocale();
  const { update } = setValues;
  const [dialog, setDialog] = useState(false);
  const [name, setName] = useState('');
  const [saved, setSaved] = useState(() => {
    try { return JSON.parse(localStorage.getItem('lh-lab-presets')) || {}; }
    catch { return {}; }
  });
  const clear = Object.fromEntries(allParameters.map(key => [key, null]));
  const save = event => {
    event.preventDefault();
    const label = name.trim();
    if (!label) return;
    const query = paramsWith(params, { name: label, lang: null }).toString();
    const next = { ...saved, [label]: query };
    try { localStorage.setItem('lh-lab-presets', JSON.stringify(next)); } catch {}
    setSaved(next);
    update({ name: label });
    setDialog(false);
  };
  return <><details className="menu lab-presets"><summary>{t('Presets', '常用图表')} <ChevronDown size={14} aria-hidden="true" /></summary><div className="popup">
    {Object.entries(presets).map(([key, item]) => <button key={key} onClick={e => {
      // Keep the current race filters when changing the chart.
      update({ ...Object.fromEntries(viewKeys.map(k => [k, null])), ...item.params });
      e.currentTarget.closest('details').open = false;
    }}>{t(item.label)}</button>)}
    {Object.entries(saved).map(([label, query]) => <button key={label} onClick={e => { update({ ...clear, ...Object.fromEntries(new URLSearchParams(query)) }); e.currentTarget.closest('details').open = false; }}>{label}</button>)}
    <button onClick={e => { e.currentTarget.closest('details').open = false; setName(params.get('name') || ''); setDialog(true); }}>{t('Save current view', '保存当前视图')}</button>
  </div></details>
  <Dialog open={dialog} close={() => setDialog(false)} title={t('Save current view', '保存当前视图')} initialFocus="input">
    <form className="lab-save" onSubmit={save}><Field label={t('View name', '视图名称')} value={name} onChange={e => setName(e.target.value)} required maxLength={60} />
      <button className="button primary" type="submit">{t('Save view', '保存视图')}</button></form>
  </Dialog></>;
}

function MetricPicker({ labels, max, update }) {
  const { t } = useLocale();
  const [query, setQuery] = useState('');
  const search = normalise(query);
  const options = Object.entries(metrics).filter(([, item]) => normalise([...item.label, item.short].join(' ')).includes(search));
  const summary = labels.length === 1 ? t(metrics[labels[0]].label)
    : labels.join() === weekendPositions.join() ? t('Qual · Grid · GP', '排位 · 发车 · 正赛')
    : labels.join() === 'gp_points,sprint_points' ? t('GP + Sprint pts', '正赛分 · 冲刺分')
    : t(`${labels.length} metrics`, `已选 ${labels.length} 项`);
  function change(key) {
    const next = labels.includes(key) ? labels.filter(item => item !== key) : [...labels, key];
    if (next.length && next.length <= max) update({ metric: next });
  }
  return <div className="lab-metrics"><span className="label">{t('Metrics', '数据项')}</span><div className="tools">
    <details className="menu lab-picker" onToggle={event => { if (!event.currentTarget.open) setQuery(''); }}><summary>{summary} <ChevronDown size={14} aria-hidden="true" /></summary><div className="popup">
      <Field label={t('Find a metric', '查找指标')} type="search" value={query} onChange={e => setQuery(e.target.value)} />
      <p className="meta" role="status">{options.length ? t(`${labels.length} of ${max} selected`, `已选 ${labels.length} / ${max} 项`) : t('No matching metrics', '没有匹配的指标')}</p>
      {Object.entries(groups).map(([group, title]) => {
        const results = options.filter(([, item]) => item.group === group);
        if (!results.length) return null;
        return <fieldset key={group}><legend className="label">{t(title)}</legend>{results.map(([key, item]) => <label key={key}><input type="checkbox" checked={labels.includes(key)}
          disabled={labels.includes(key) ? labels.length === 1 : labels.length >= max} onChange={() => change(key)} /><span>{t(item.label)}</span></label>)}</fieldset>;
      })}
    </div></details>
  </div></div>;
}

function TimelineBrush({ rows, from, to, update }) {
  const { t, date } = useLocale();
  const dates = [...new Set(rows.map(row => row.date))].map(d => ({ date: d }));
  if (dates.length < 2) return null;
  const fromIndex = closestIndex(dates, from, 'start');
  const toIndex = closestIndex(dates, to, 'end');
  const start = dates[fromIndex].date;
  const end = dates[toIndex].date;
  const maxMarks = 80;
  const markDates = dates.length > maxMarks
    ? Array.from({ length: maxMarks }, (_, i) => dates[Math.round(i * (dates.length - 1) / (maxMarks - 1))])
    : dates;
  return <div className="lab-brush">
    <div className="tools lab-brush-head"><span className="label">{t('Timeline selection', '时间范围')}</span><output>{date(start, true)} – {date(end, true)}</output>
      {(from || to) && <button className="text-button" onClick={() => update({ brushFrom: null, brushTo: null })}>{t('Clear selection', '清除选择')}</button>}</div>
    <div className="lab-brush-track" aria-hidden="true">{markDates.map(({ date: day }) =>
      <span key={day} className={(day >= start && day <= end ? 'brush-include ' : '') + 'brush-mark'} />)}</div>
    <div className="lab-brush-fields">
      <label><span>{t('Selection start', '起点')}</span><input type="range" min={0} max={dates.length - 1} value={fromIndex}
        aria-valuetext={date(start)} onChange={event => update({ brushFrom: dates[Math.min(Number(event.target.value), toIndex)].date })} /></label>
      <label><span>{t('Selection end', '终点')}</span><input type="range" min={0} max={dates.length - 1} value={toIndex}
        aria-valuetext={date(end)} onChange={event => update({ brushTo: dates[Math.max(Number(event.target.value), fromIndex)].date })} /></label>
    </div>
  </div>;
}

const finishedIn = (from, to = Infinity) => row => !row.dnf && row.position != null && row.position >= from && row.position <= to;

const finishBuckets = [
  ['P1', finishedIn(1, 1)],
  ['P2–3', finishedIn(2, 3)],
  ['P4–6', finishedIn(4, 6)],
  ['P7–10', finishedIn(7, 10)],
  ['P11+', finishedIn(11)],
  ['DNF', r => r.dnf],
  ['DSQ', r => r.finishType === 'dsq']
];

function FinishHeatmap({ rows, ids, onPoint }) {
  const { t } = useLocale();
  const { params, setParams } = useRoute();
  const table = params.get('table-lab-heatmap') === '1';
  const seasons = [...new Set(rows.map(row => row.season))];
  const cells = seasons.map(season => {
    const group = rows.filter(r => r.season === season);
    return finishBuckets.map(([, pred]) => {
      const matched = group.filter(pred);
      return { count: matched.length, ids: matched.map(r => r.id) };
    });
  });
  const maximum = Math.max(1, ...cells.flatMap(row => row.map(c => c.count)));
  return <section className="lab-heatmap" aria-label={t('Finish results by season', '按赛季统计完赛名次分布')}>
    <div className="tools lab-chart-heading"><h2>{t('Finish tier × season', '按赛季统计完赛名次分布')}</h2>
      <button className="button secondary" aria-pressed={table} onClick={() => setParams({ 'table-lab-heatmap': table ? null : 1 })}>{table ? t('View as chart', '查看图表') : t('View as table', '查看数据表')}</button></div>
    <p className="meta">{t('Count of Grand Prix finishes in each result bracket per season. Click a cell to inspect.', '统计各赛季在对应完赛名次区间的场次数量，点击单元格可定位对应分站。')}</p>
    <div className="table-wrap" role="region" tabIndex={0} aria-label={t('Finish tier × season', '按赛季统计完赛名次分布')}>
      <table className={table ? '' : 'heatmap-table'}><thead><tr><th scope="col">{t('Season', '赛季')}</th>{finishBuckets.map(([lbl]) => <th scope="col" key={lbl}>{lbl}</th>)}</tr></thead>
      <tbody>{seasons.map((season, i) => <tr key={season}><th scope="row">{season}</th>{cells[i].map(({ count, ids: linked }, j) => {
        const level = count === 0 ? 0 : Math.ceil(5 * count / maximum);
        return <td key={finishBuckets[j][0]} className={!table ? 'heat-' + level : ''}>{linked.length ? <button type="button" aria-label={`${season} · ${finishBuckets[j][0]} · ${count}`} onClick={() => onPoint(linked.at(-1))}>{count}</button> : count}</td>;
      })}</tr>)}</tbody></table>
    </div>
    <SourceNote ids={ids} selectedScope />
  </section>;
}

function Inspector({ current, hovered, rows, chosen, custom, comparison, onClear }) {
  const { t, date, num } = useLocale();
  const inspect = hovered || current;
  const totals = raceTotals(rows);
  return <div className="lab-inspector-body">
    <div className="inspector-piece">
      <h2 className="label">{t('Selection', '当前选择')}</h2>
      <p className="inspector-value num">{num(rows.length)}</p>
      <p className="meta">{t('Grands Prix', '场大奖赛')} {rows.length > 0 && <>· {date(rows[0].date, true)} – {date(rows.at(-1).date, true)}</>}</p>
      <dl className="inspector-grid">
        <dt>{t('Wins', '分站冠军')}</dt><dd>{rows.length ? num(totals.wins) : '—'}</dd>
        <dt>{t('Poles', '杆位')}</dt><dd>{rows.length ? num(totals.poles) : '—'}</dd>
        <dt>{t('Podiums', '领奖台')}</dt><dd>{rows.length ? num(totals.podiums) : '—'}</dd>
        <dt>{t('Points', '总积分')}</dt><dd>{rows.length ? pointsLabel(totals.points) : '—'}</dd>
        {custom && <><dt>{t('Scope A / B', 'A 组 / B')}</dt><dd>{comparison.map(scope => scope.rows.length).join(' / ')}</dd></>}
        {chosen.filter(key => !['wins', 'poles', 'podiums', 'points'].includes(key)).map(key => <div key={key} className="inspector-grid-row">
          <dt>{t(metrics[key].label)}</dt><dd>{formatMetric(rows, key, num, t)}</dd>
        </div>)}
      </dl>
    </div>
    <div className="inspector-piece">
      <h2 className="label">{t('Hovered / pinned', '悬停 / 固定记录')}</h2>
      <div className="lab-pinned" aria-live="polite">{inspect ? <RaceRow row={inspect} />
        : <p className="meta">{t('Choose a point or race row to inspect it.', '选择图表数据点或比赛行以查看详情。')}</p>}</div>
      {current && <button className="text-button" onClick={onClear}>{t('Clear pinned race', '取消固定比赛')}</button>}
    </div>
    <div className="inspector-piece">
      <h2 className="label">{t('Data scope', '数据口径')}</h2>
      <p className="meta">{t('Race classifications include drivers who retired but were classified. Position gains exclude retirements, disqualifications and pit-lane starts.', '正赛名次保留退赛后仍获官方排名的记录。净升位不计退赛、取消成绩和维修区起步。')}</p>
      <Link href="/data/methodology">{t('Methodology', '统计口径')}</Link>
    </div>
  </div>;
}

function LabTable({ rows, labels, groupNames, hovered, pin, activate, setHover, sort, onSort, rolling }) {
  const { t, zh, hant, date, num } = useLocale();
  const [page, setPage] = useState(1);
  const [per, setPer] = useState(25);
  const valuesFor = row => rolling.get(row.id) || [row];
  const columns = [
    { key: 'date', label: t('Date', '日期'), value: row => row.date, render: row => <button className="text-button" aria-pressed={pin === row.id} onClick={() => activate(row.id)}>{date(row.date, true)}</button> },
    { key: 'gp', label: t('Grand Prix', '大奖赛'), value: row => row.gp, render: row => <Link href={racePath(row)}>R{row.round} · {gpLabel(row.gp, zh, hant)}</Link> },
    { key: 'team', label: t('Team', '车队'), value: row => row.team, render: row => <Team id={row.team} plain /> },
    ...(groupNames ? [{ key: 'scope', label: t('Scope', '范围'), value: row => groupNames(row.id) }] : []),
    ...labels.map(key => ({ key, label: t(metrics[key].short, metrics[key].label[1]), numeric: true, value: row => valueFor(valuesFor(row), key), render: row => formatMetric(valuesFor(row), key, num, t) }))
  ];
  const sortKeys = Object.fromEntries(columns.map(col => [col.key, col.value]));
  const order = Object.hasOwn(sortKeys, sort.replace(/^-/, '')) ? sort : '-date';
  const sorted = sortRows(rows, order, sortKeys);
  const pinIndex = pin ? sorted.findIndex(row => row.id === pin) : -1;
  // Switch pages before a chart click scrolls to its race. Ordinary paging must not follow the pin again.
  useLayoutEffect(() => setPage(1), [rows.length, order]);
  useLayoutEffect(() => {
    if (pinIndex >= 0) setPage(Math.floor(pinIndex / per) + 1);
  }, [pin, pinIndex, per, rows.length, order]);
  const info = paginate(sorted, new URLSearchParams({ page, per }));
  function turnPage(changes) {
    if (changes.per != null) setPer(Number(changes.per));
    setPage(changes.page ?? 1);
    requestAnimationFrame(() => {
      const section = document.getElementById('lab-data');
      if (!section) return;
      const table = section.querySelector('.table-wrap');
      if (table) table.scrollTop = 0;
      section.focus({ preventScroll: true });
      section.scrollIntoView({ block: 'start' });
    });
  }
  return <>
    <div className="tools lab-data-head">
      <h2 className="label">{t('Race data', '逐场数据')} · {num(rows.length)}</h2>
      {rows.length > 1 && <SortControl columns={columns} order={order} onChange={onSort} />}
    </div>
    <Rows id="lab-data-table" caption={t('Lab race data', '逐场数据')} rows={info.rows} columns={columns} sort={order} selectedId={pin}
      rowClass={row => hovered === row.id ? 'lab-hover-row' : undefined} onSelect={row => activate(row.id)} onHover={row => setHover(row?.id || null)}
      onSort={value => onSort(value.split(',')[0])} compact mobile={row => <div className="lab-mobile-record">
        <button type="button" aria-pressed={pin === row.id} onClick={() => activate(row.id)}>
          <span className="lab-record-meta"><span><time dateTime={row.date}>{date(row.date, true)}</time> · R{row.round}</span><Team id={row.team} plain /></span>
          <strong>{gpLabel(row.gp, zh, hant)}</strong>
          <span className="lab-record-stats num">{labels.map(key => <span key={key}>{t(metrics[key].short, metrics[key].label[1])} <b>{formatMetric(valuesFor(row), key, num, t)}</b></span>)}</span>
        </button>
      </div>} />
    <Pager info={info} setParams={turnPage} />
  </>;
}

function uniqueRaces(groups) {
  return [...new Map(groups.flatMap(({ rows }) => rows.map(row => [row.id, row]))).values()].sort((a, b) => a.date.localeCompare(b.date));
}

function buildChartData(comparison, settings, chosen, { t, date, zh, hant }) {
  const { compare, group, x, roll, view } = settings;
  const overlay = compare !== 'none' && (comparison.length > 1 || compare === 'custom');
  const grouped = group !== 'none' && !roll && view !== 'step';
  const byRound = overlay && compare === 'season' && x === 'match' && !grouped;
  const byOrdinal = overlay && (x === 'match' || compare === 'custom' && grouped);
  const label = (row, i, cluster) => {
    if (cluster !== undefined) return categoryLabel(row, cluster, t);
    if (byRound) return t('Round ' + row.round, '第 ' + row.round + ' 站');
    if (byOrdinal) return t('Start ' + (i + 1), '第 ' + (i + 1) + ' 次发车');
    const when = x === 'date' ? date(row.date, true) : row.season + ' R' + row.round;
    return when + ' · ' + gpLabel(row.gp, zh, hant);
  };
  const oneSeason = new Set(comparison.flatMap(scope => scope.rows.map(row => row.season))).size === 1;
  const allGroups = comparison.map(({ label: scope, rows }, groupIndex) => ({
    label: scope,
    points: pointsFor(rows, settings, label).map((point, i) => ({
      ...point,
      alignment: byOrdinal ? String(byRound ? point.round : i + 1).padStart(6, '0') : point.date || point.rows.at(-1)?.date,
      shortLabel: grouped ? point.label : byRound ? 'R' + point.round : byOrdinal ? String(i + 1)
        : x === 'date' ? point.date : (oneSeason ? '' : point.season + ' ') + 'R' + point.round,
      groupIndex
    }))
  }));
  const shortNames = { qualifying: t('Qualifying', '排位赛'), grid: t('Grid', '发车位'), finish: t('GP result', '正赛名次') };
  const units = Map.groupBy(chosen, key => metrics[key].unit);
  return [...units].map(([unit, keys]) => {
    const series = allGroups.flatMap((scope, scopeIndex) => keys.map((key, keyIndex) => ({
      key: scopeIndex + ':' + key,
      label: (overlay ? scope.label + ' · ' : '') + (shortNames[key] || t(metrics[key].label)),
      color: palette[(scopeIndex * keys.length + keyIndex) % palette.length]
    })));
    const chart = new Map();
    for (const { points } of allGroups) {
      points.forEach((point, i) => {
        const id = overlay ? point.alignment : point.id;
        const row = chart.get(id) || { id, label: point.label, shortLabel: point.shortLabel, matchIds: [], partial: false };
        row.matchIds.push(...point.matchIds);
        row.partial ||= point.partial;
        for (const key of keys) row[point.groupIndex + ':' + key] = valueFor(point.rows, key);
        if (view === 'scatter' && (byRound || (oneSeason && !grouped && x === 'match'))) row.x = point.round;
        chart.set(id, row);
      });
    }
    const rows = [...chart.values()].sort((a, b) => overlay ? a.id.localeCompare(b.id) : 0);
    // The scatter chart requires numerical x values. Aligned dates share one chronological index.
    if (view === 'scatter') rows.forEach((row, i) => { row.x ??= i + 1; });
    return { unit, rows, series, keys };
  });
}

export function Lab() {
  const locale = useLocale();
  const { t, num } = locale;
  const { params, navigate } = useRoute();
  const small = useMedia('(max-width: 767px)');
  const wide = useMedia('(min-width: 1280px)');
  const history = useQueryHistory(params, navigate);
  const { update, undo, redo } = history;
  const [editing, setEditing] = useState('a');
  const [hover, setHover] = useState(null);
  const [queryCollapsed, setQueryCollapsed] = useState(true);
  const [inspectorCollapsed, setInspectorCollapsed] = useState(true);
  const [inspectorDialog, setInspectorDialog] = useState(false);
  const chart = useRef(null);
  const inspectorId = useId();
  const queryId = useId();
  const compare = Object.hasOwn(modes, params.get('compare')) ? params.get('compare') : 'none';
  const maxMetrics = 4;
  const chosen = metricList(params).slice(0, maxMetrics);
  if (!chosen.length) chosen.push(...(compare === 'none' ? weekendPositions : ['finish']));
  const custom = compare === 'custom';
  const positionsOnly = chosen.every(key => metrics[key].unit === 'pos');
  const requestedView = Object.hasOwn(views, params.get('view')) ? params.get('view') : 'bars';
  const view = positionsOnly && requestedView === 'bars' ? 'line' : requestedView;
  const x = params.get('x') === 'date' ? 'date' : 'match';
  const roll = rollingOptions.includes(params.get('roll')) ? params.get('roll') : null;
  const brushFrom = params.get('brushFrom');
  const brushTo = params.get('brushTo');
  const pin = params.get('pin');
  const chartSize = Number(params.get('size'));
  const scopeB = new URLSearchParams(params.get('b') || '');
  const a = byDate.filter(row => racePredicate(row, params));
  const b = custom ? byDate.filter(row => racePredicate(row, scopeB)) : [];
  // Group a long career into seasons. A single race weekend or a comparison should stay readable per race.
  const defaultGroup = ['bars', 'line'].includes(view) && compare === 'none' && x === 'match' && !roll && a.length > 36 ? 'season' : 'none';
  const group = ['season', 'era', 'none'].includes(params.get('group')) ? params.get('group') : defaultGroup;
  const settings = { x, compare, group, roll, view };
  const comparative = compare !== 'none' && !custom;
  const categorySets = comparative ? Map.groupBy(a, row => category(row, compare)) : new Map();
  const categoryKeys = [...categorySets.keys()];
  const explicitComparands = selected(params, 'compareValues').filter(key => categorySets.has(key)).slice(0, 3);
  const comparands = explicitComparands.length ? explicitComparands : categoryKeys.slice(-3);
  const comparison = custom ? [{ label: 'A', rows: a }, { label: 'B', rows: b }]
    : comparative ? comparands.map(key => ({ label: categoryLabel(key, compare, t), rows: categorySets.get(key) }))
    : [{ label: '', rows: a }];
  const fullMatches = uniqueRaces(comparison);
  const data = subset(fullMatches, brushFrom, brushTo);
  const subscopes = comparison.map(scope => ({ ...scope, rows: subset(scope.rows, brushFrom, brushTo) }));
  const chartData = ['heatmap', 'table'].includes(view) ? [] : buildChartData(subscopes, settings, chosen, locale);
  const hoverRecord = data.find(row => row.id === hover);
  const pinned = data.find(row => row.id === pin);
  const activeParams = custom && editing === 'b' ? scopeB : params;
  const rawScope = custom && editing === 'b' ? b : a;
  const sourceIds = raceSources(data.length ? data : fullMatches);
  const grouped = group !== 'none' && view !== 'step' && !roll;
  const drillSeason = grouped && group === 'season' && compare === 'none' && !params.has('season');
  const scatterIndex = view === 'scatter' && (grouped || x === 'date' || compare !== 'season' && new Set(data.map(row => row.season)).size > 1);
  const xLabel = scatterIndex ? t('Sequence in selection', '所选范围内的序号')
    : grouped ? t(modes[group]) : x === 'date' ? t('Race date', '比赛日期')
    : custom || compare === 'era' ? t('Start within selection', '所选范围内的发车顺序') : t('Grand Prix round', '大奖赛轮次');
  const windowsFor = scopes => {
    const windows = new Map();
    if (roll && !custom) scopes.forEach(scope => scope.rows.forEach((row, i) => windows.set(row.id, rollWindow(scope.rows, i, roll).rows)));
    return windows;
  };
  const versions = windowsFor(subscopes);
  const dataExport = (rows, windows = versions) => rows.map(row => {
    const scope = compare !== 'none' ? comparison.filter(set => set.rows.some(item => item.id === row.id)).map(set => set.label).join(',') : undefined;
    const measure = windows.get(row.id) || [row];
    const base = raceExport(row);
    const derived = Object.fromEntries(chosen.map(key => [roll && !custom ? 'rolling_' + key : key, valueFor(measure, key)])
      .filter(([field]) => !Object.hasOwn(base, field)));
    return { ...base, ...(scope ? { scope } : {}), ...derived };
  });
  const activeSort = params.get('sort') || '-date';

  function editFilters(changes) {
    const valid = Object.fromEntries(Object.entries(changes).filter(([key]) => raceFilters.includes(key)));
    if (!custom || editing === 'a') return update({ ...valid, brushFrom: null, brushTo: null, pin: null });
    update({ b: paramsWith(scopeB, valid).toString(), brushFrom: null, brushTo: null, pin: null });
  }
  const setCompare = value => {
    setEditing('a');
    update({ compare: value === 'none' ? null : value, compareValues: null, brushFrom: null, brushTo: null, pin: null });
  };
  function pinMatch(point, scroll = false) {
    if (drillSeason && point?.id?.startsWith('group-')) {
      update({ season: point.id.slice(6), group: null, pin: null });
      setHover(null);
      return;
    }
    const id = typeof point === 'string' ? point : point.matchIds?.find(id => data.some(row => row.id === id));
    if (!id || !data.some(row => row.id === id)) return;
    update({ pin: pin === id ? null : id }, true);
    if (scroll && pin !== id) requestAnimationFrame(() => {
      const elements = [...document.querySelectorAll('#lab-data [data-row-id]')];
      elements.find(element => element.dataset.rowId === id && element.getClientRects().length)?.scrollIntoView({ block: 'nearest' });
    });
  }
  function handleHover(point) {
    setHover(point?.matchIds?.find(id => data.some(row => row.id === id)) ?? null);
  }
  useEffect(() => {
    const keyboard = event => {
      if (document.querySelector('dialog[open]') || event.target.closest('input,textarea,select,[contenteditable]')) return;
      if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 'z') {
        event.preventDefault(); event.shiftKey ? redo() : undo();
      } else if (!event.metaKey && !event.ctrlKey && event.key === ']') setInspectorCollapsed(v => !v);
      else if (!event.metaKey && !event.ctrlKey && event.key === '[') setQueryCollapsed(v => !v);
    };
    addEventListener('keydown', keyboard);
    return () => removeEventListener('keydown', keyboard);
  }, [undo, redo]);

  const inspector = <Inspector current={pinned} hovered={hoverRecord} rows={data} chosen={chosen} custom={custom} comparison={subscopes} onClear={() => update({ pin: null }, true)} />;
  const firstChart = chartData[0];
  const exportable = !['heatmap', 'table'].includes(view) && firstChart?.rows.some(row => firstChart.series.some(ser => Number.isFinite(row[ser.key])));
  const filterActions = (values, change) => <div className="lab-scope-controls">
    <Field label={t('Find a Grand Prix', '查找大奖赛')} type="search" value={values.get('q') || ''} onChange={e => change({ q: e.target.value })} />
  </div>;

  return <div className="lab-page">
    <a className="skip button primary" href="#lab-chart">{t('Skip to chart', '跳到图表')}</a>
    <a className="skip button primary" href="#lab-data">{t('Skip to data', '跳到数据')}</a>
    <div className="lab-toolbar">
      <div className="lab-heading">
        <h1>{t('Analytics Lab', '数据分析')}</h1>
        <span className="meta">{num(data.length)} {t(data.length === 1 ? 'Grand Prix' : 'Grands Prix', '场大奖赛')} · <Link href="/data/coverage">{t('Coverage', '收录情况')}</Link></span>
        {params.get('name') && <p className="meta">{params.get('name')}</p>}
      </div>
      <div className="tools lab-tools">
        <button className="button secondary lab-toggle-query" aria-controls={queryId} aria-expanded={!queryCollapsed}
          onClick={() => setQueryCollapsed(value => !value)}><Columns2 size={16} aria-hidden="true" />{t('Filters', '筛选')}</button>
        <Presets params={params} setValues={history} />
        <button className="icon-button" aria-label={t('Undo', '撤销')} title={t('Undo', '撤销')} disabled={!history.canUndo} onClick={undo}><Undo2 size={18} /></button>
        <button className="icon-button" aria-label={t('Redo', '重做')} title={t('Redo', '重做')} disabled={!history.canRedo} onClick={redo}><Redo2 size={18} /></button>
        <ExportMenu rows={dataExport(data)} fullRows={data.length < fullMatches.length ? dataExport(fullMatches, windowsFor(comparison)) : undefined} chart={exportable ? chart : undefined}
          name="lab" asOf={data.at(-1)?.date || reviewed} chartMeta={{ title: t('Analytics Lab', '数据分析'), subtitle: chosen.map(key => t(metrics[key].label)).join(' · ') }} />
        <button className="button secondary lab-inspector-toggle" aria-controls={wide ? inspectorId : undefined}
          aria-expanded={wide ? !inspectorCollapsed : inspectorDialog}
          onClick={() => wide ? setInspectorCollapsed(value => !value) : setInspectorDialog(true)}>{t('Inspector', '数据详情')}</button>
      </div>
    </div>
    <div className={'lab-workbench' + (queryCollapsed ? ' query-collapsed' : '') + (inspectorCollapsed ? ' inspector-collapsed' : '')}>
      <div id={queryId} className="lab-query">
        <FilterRail title={custom ? t('Filter scope ', '筛选分组 ') + editing.toUpperCase() : t('Filter races', '筛选比赛')} values={activeParams} setValues={editFilters} data={races} predicate={racePredicate} lab specialised={filterActions} />
      </div>
      <section id="lab-chart" className="lab-canvas" aria-label={t('Chart canvas', '图表画布')} tabIndex={-1}>
        <h2 className="sr-only">{t('Chart canvas', '图表画布')}</h2>
        <div className="lab-controls">
          <MetricPicker labels={chosen} max={maxMetrics} update={update} />
          <Select label={t('Chart type', '图表类型')} value={view} choices={Object.entries(views).filter(([key]) => !positionsOnly || key !== 'bars').map(([key, value]) => [key, t(value)])} onChange={value => update({ view: value, ...(value === 'step' ? { roll: null } : {}) })} />
          <details className="lab-chart-options" open={x !== 'match' || group !== defaultGroup || !!roll || compare !== 'none' ? true : undefined}>
            <summary>{t('Chart options', '图表设置')} <ChevronDown size={14} aria-hidden="true" /></summary>
            <div className="lab-selects">
              {!!chartData.length && <Select label={t('X-axis', '横轴')} value={x} choices={[['match', t('Grand Prix', '分站')], ['date', t('Date', '日期')]]} onChange={value => update({ x: value === 'match' ? null : value })} />}
              {!!chartData.length && view !== 'step' && <Select label={t('Group by', '分组方式')} value={roll ? 'none' : group} choices={[['none', t('Per race', '逐场显示')], ['season', t('Season', '赛季')], ['era', t('Constructor', '车队')]]}
                onChange={value => update({ group: value, roll: null })} />}
              {view !== 'heatmap' && <Select label={t('Rolling window', '滚动统计')} value={roll} all={t('Off', '关闭')} choices={rollingOptions.map(value => [value, value.endsWith('m') ? t(value.slice(0, -1) + ' races', value.slice(0, -1) + ' 场') : t(value.slice(0, -1) + ' days', value.slice(0, -1) + ' 天')])}
                onChange={value => update({ roll: value, group: null, ...(value && ['bars', 'step'].includes(view) ? { view: 'line' } : {}) })} />}
              <Select label={t('Compare', '比较')} value={compare} choices={Object.entries(modes).map(([key, name]) => [key, t(name)])} onChange={setCompare} />
            </div>
            {comparative && categoryKeys.length > 1 && <fieldset className="lab-comparands">
              <legend className="label">{t('Compare up to three', '最多比较三组')}</legend>
              {categoryKeys.toReversed().map(key => <label key={key}>
                <input type="checkbox" checked={comparands.includes(key)} disabled={comparands.includes(key) ? comparands.length <= 1 : comparands.length >= 3}
                  onChange={() => update({ compareValues: comparands.includes(key) ? comparands.filter(item => item !== key) : [...comparands, key], brushFrom: null, brushTo: null, pin: null })} />
                {categoryLabel(key, compare, t)}
              </label>)}
            </fieldset>}
          </details>
          {custom && <Segment label={t('Edit scope', '编辑分组')} items={[['a', t('Scope A', 'A 组')], ['b', t('Scope B', 'B 组')]]} value={editing} onChange={setEditing} />}
        </div>
        <ActiveFilters keys={raceFilters} values={activeParams} count={rawScope.length !== data.length ? rawScope.length : null} noun={t('races in scope', '场符合筛选')} setValues={editFilters} />
        {!fullMatches.length ? <Empty title={t('No races in this query', '此查询没有比赛')}
          action={<button className="text-button" onClick={() => editFilters(Object.fromEntries(raceFilters.map(key => [key, null])))}>{t('Clear query filters', '清除查询筛选')}</button>}>
          {t('The current filter combination matches no archived Grands Prix.', '当前筛选条件未匹配到已收录大奖赛。')}</Empty> :
          view === 'heatmap' ? <FinishHeatmap rows={data} ids={sourceIds} onPoint={value => pinMatch(value, true)} /> :
          view === 'table' ? null :
          chartData.map(({ unit, rows, series, keys }, i) => {
            const active = rows.find(row => row.matchIds.includes(hoverRecord?.id || pinned?.id))?.id;
            const isPos = unit === 'pos';
            const split = keys.length === 2 && keys.includes('gp_points') && keys.includes('sprint_points');
            const title = keys.join() === weekendPositions.join() ? t('Race weekend', '比赛周末名次')
              : split ? t('Points breakdown', '积分构成') : keys.map(key => t(metrics[key].label)).join(' · ');
            const average = grouped || roll || view === 'step';
            const subtitle = unit === 'delta' ? t('Grid minus finish · excludes DNFs, DSQs and pit starts', '发车位减完赛名次，不计退赛、取消成绩和维修区起步')
              : isPos && drillSeason ? t('Season averages · select a year for each round', '赛季平均名次，点选年份查看各站')
              : isPos && average ? t('Average of recorded positions · P1 at the top', '按有效名次取平均，P1 在最上方')
              : split ? t('Sprint points are blank outside Sprint weekends.', '无冲刺赛时，冲刺赛积分显示为 —。') : undefined;
            return <ChartFrame id={`lab-${unit}`} key={unit + keys.join() + group} title={title} subtitle={subtitle}
              rows={rows} series={series} kind={split && view === 'bars' && comparison.length === 1 ? 'stack' : isPos && view === 'bars' ? 'line' : view} ids={sourceIds} asOf={reviewed} selectedScope
              invert={isPos} minValue={isPos ? 1 : undefined} formatY={isPos ? v => 'P' + (Number.isInteger(v) ? v : v.toFixed(1)) : unit === 'delta' ? v => (v > 0 ? '+' : '') + num(v, Number.isInteger(v) ? 0 : 1) : undefined}
              chartRef={i === 0 ? chart : undefined} active={active} onPoint={row => pinMatch(row, true)} onHover={handleHover}
              height={chartData.length > 1 ? 160 : chartSize >= 240 && chartSize <= 560 && !small ? chartSize : small ? 240 : 360}
              xLabel={xLabel}
              yLabel={chartData.length > 1 ? t(unitLabels[unit]) : null} noExport />;
          })}
        {fullMatches.length > 0 && <TimelineBrush rows={fullMatches} from={brushFrom} to={brushTo} update={update} />}
        <section id="lab-data" className="lab-data" tabIndex={-1}>
          {data.length > 0 ? <LabTable rows={data} labels={chosen} groupNames={compare !== 'none' ? id => comparison.filter(s => s.rows.some(r => r.id === id)).map(s => s.label).join(' / ') : null}
            hovered={hover} pin={pin} activate={id => pinMatch(id, false)} setHover={setHover} sort={activeSort} onSort={sort => update({ sort })} rolling={versions} />
            : fullMatches.length > 0 && <Empty title={t('No races in this range', '所选时间范围内没有比赛')} action={<button className="text-button" onClick={() => update({ brushFrom: null, brushTo: null })}>{t('Clear selection', '清除选择')}</button>} />}
        </section>
      </section>
      <aside id={inspectorId} className="lab-inspector" aria-label={t('Selection inspector', '数据详情')}>{inspector}</aside>
    </div>
    <Dialog open={inspectorDialog} close={() => setInspectorDialog(false)} title={t('Inspector', '数据详情')} className="sheet">{inspector}</Dialog>
  </div>;
}
