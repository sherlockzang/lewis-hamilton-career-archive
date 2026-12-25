import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { byRace, circuits, seasonStats, teams } from './archive.js';
import { circuitLabel, gpLabel, pointsLabel, raceOutcome, seasonLabel, useLocale } from './locale.jsx';
import { paginate, racePath, raceSources, seasonPath } from './model.js';
import { Link, useRoute } from './router.jsx';
import { Empty, ExportMenu, Pager, Rows, Segment, SourceNote } from './ui.jsx';

const fmt = (value, num, formatY) => value == null ? '—' : formatY ? formatY(value) : num(value, Number.isInteger(value) ? 0 : 2);
const isNumber = Number.isFinite;
const colours = ['cat1', 'cat2', 'cat3', 'cat4', 'cat5', 'cat6'];

export function ChartFrame({ id, title, subtitle, rows, series, kind = 'bars', ids, asOf, selectedScope, onPoint, onHover, active, chartRef, maxValue, minValue, invert = false, formatY, compact = false, noExport = false, everyLabel = false, empty, height, xLabel, yLabel }) {
  const { t, num } = useLocale();
  const { params, setParams } = useRoute();
  const chartId = useId().replaceAll(':', '');
  const slug = id || chartId;
  const key = 'table-' + slug;
  const table = params.get(key) === '1';
  const [hidden, setHidden] = useState([]);
  const [index, setIndex] = useState(-1);
  const [measured, setMeasured] = useState(0);
  const figure = useRef(null);
  const localChart = useRef(null);
  const ref = chartRef || localChart;
  useEffect(() => {
    if (!figure.current) return;
    const observer = new ResizeObserver(entries => setMeasured(Math.round(entries[0].contentRect.width)));
    observer.observe(figure.current);
    return () => observer.disconnect();
  }, []);
  const visible = series.filter(ser => !hidden.includes(ser.key));
  const data = rows.map((row, i) => ({ ...row, id: row.id ?? String(i), label: row.label ?? String(i + 1) }));
  const values = data.flatMap(row => visible.map(ser => row[ser.key])).filter(isNumber);
  const domainMax = kind === 'stack' ? Math.max(0, ...data.map(row => visible.reduce((sum, entry) => sum + (row[entry.key] ?? 0), 0))) : Math.max(0, ...values);
  const rawMin = invert ? (minValue ?? Math.min(...values, 1)) : Math.min(...values, minValue ?? 0);
  const rawMax = Math.max(domainMax, maxValue ?? 0, invert ? Math.max(...values, 1) : 0);
  const allInts = values.length > 0 && values.every(Number.isInteger);
  const rawRange = (rawMax - rawMin) / 4 || 1;
  const magnitude = 10 ** Math.floor(Math.log10(rawRange));
  const candidates = allInts ? [1, 2, 5, 10] : [1, 2, 2.5, 5, 10];
  const computedStep = (candidates.find(n => n * magnitude >= rawRange) ?? 10) * magnitude;
  const step = allInts ? Math.max(1, Math.ceil(computedStep)) : computedStep;
  const max = Math.max(rawMin + step, Math.ceil(rawMax / step) * step);
  const min = invert ? Math.max(minValue ?? 1, Math.floor(rawMin)) : Math.floor(rawMin / step) * step;
  const ticks = Array.from({ length: Math.min(8, Math.round((max - min) / step) + 1) }, (_, n) => +(min + n * step).toFixed(4));
  const W = Math.max(265, measured || 720);
  const H = height || (compact ? 192 : W < 480 ? 248 : 310);
  const margin = { top: 20, right: 16, bottom: 42, left: 45 };
  const plotWidth = W - margin.left - margin.right;
  const plotHeight = H - margin.top - margin.bottom;
  const count = data.length;
  const band = plotWidth / Math.max(1, count);
  const byX = kind === 'scatter' && data.some(row => isNumber(row.x));
  const xMax = Math.max(1, ...data.map(row => row.x ?? 0));
  const x = (i, row = data[i]) => byX ? margin.left + (row.x ?? 0) / xMax * (plotWidth - 6) : margin.left + band * (i + .5);
  const y = value => invert
    ? margin.top + (value - min) / Math.max(1, max - min) * plotHeight
    : margin.top + (max - value) / Math.max(1, max - min) * plotHeight;
  const tickText = row => String(row.shortLabel || row.label);
  const tickWidth = Math.max(0, ...data.map(row => [...tickText(row)].reduce((width, char) => width + (char > '\u2e80' ? 11 : 6), 0))) + 8;
  const stepX = everyLabel ? 1 : Math.max(1, Math.ceil(Math.max(57, tickWidth) / band));
  const tickY = i => H - 19 + (everyLabel && tickWidth > band && i % 2 ? 14 : 0);
  const selected = data.findIndex(row => row.id === active);
  const activeIndex = index >= 0 && index < count ? index : selected;
  const point = data[activeIndex];
  const selectedSubtitle = subtitle || xLabel;
  const lineKind = ['line', 'step', 'cumulative'].includes(kind);
  const describe = t(`${count} observations. ${values.length ? 'Values range from ' + fmt(Math.min(...values), num, formatY) + ' to ' + fmt(Math.max(...values), num, formatY) + '.' : 'Values are unavailable.'}`,
    `共 ${count} 个数据点。${values.length ? '数值范围为 ' + fmt(Math.min(...values), num, formatY) + ' 至 ' + fmt(Math.max(...values), num, formatY) + '。' : '暂无数值。'}`);
  const attachPoint = (i, invoke = false) => {
    const target = data[i];
    setIndex(i);
    onHover?.(target);
    if (invoke && target) onPoint?.(target);
  };
  const handleKey = event => {
    if (event.key === 'Escape') { setIndex(-1); onHover?.(null); return; }
    if (event.key === 'Enter' && point && onPoint) { event.preventDefault(); onPoint(point); return; }
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    attachPoint(event.key === 'Home' ? 0 : event.key === 'End' ? count - 1 : Math.max(0, Math.min(count - 1, activeIndex + (event.key === 'ArrowRight' ? 1 : -1))));
  };
  const line = (ser, partial) => {
    let path = '';
    let previous = null;
    data.forEach((row, i) => {
      const value = row[ser.key];
      if (!isNumber(value)) { previous = null; return; }
      const cx = x(i), cy = y(value);
      if (previous && Boolean(row.partial) === partial) {
        path += `M ${previous[0]} ${previous[1]} ` + (kind === 'step' || kind === 'cumulative' ? `H ${cx} V ${cy} ` : `L ${cx} ${cy} `);
      }
      previous = [cx, cy];
    });
    return path;
  };
  const seriesClass = (ser, i) => ser.color || colours[i % colours.length];
  const columns = [{ key: 'label', label: xLabel || t('Period / record', '时期 / 记录'), value: row => row.label }, ...series.map(ser => ({ key: ser.key, label: ser.label, numeric: true, value: row => fmt(row[ser.key], num, formatY) }))];
  if (byX) columns.splice(1, 0, { key: 'x', label: xLabel || t('Starts', '发车'), value: row => row.x, numeric: true });
  return <figure ref={figure} id={id} className={'chart-frame' + (onPoint ? ' chart-with-links' : '')}>
    <div className="chart-head"><div><h3>{title}</h3>{selectedSubtitle && <p className="meta">{selectedSubtitle}</p>}</div>
      <div className="tools"><button type="button" className="button ghost" aria-pressed={table} onClick={() => setParams({ [key]: table ? null : 1 })}>{table ? t('View as chart', '查看图表') : t('View as table', '查看数据表')}</button>
        {!noExport && <ExportMenu rows={data} name={slug} chart={!table && values.length ? ref : null} asOf={asOf} chartMeta={{ title, subtitle: selectedSubtitle }} />}</div>
    </div>
    {series.length > 1 && values.length > 0 && <div className="chart-legend" aria-label={t('Series', '数据系列')}>
      {series.map((ser, i) => <button key={ser.key} type="button" className="legend-item" aria-pressed={!hidden.includes(ser.key)} onClick={() => setHidden(hidden.includes(ser.key) ? hidden.filter(entry => entry !== ser.key) : visible.length > 1 ? [...hidden, ser.key] : hidden)}>
        <i className={seriesClass(ser, i)} aria-hidden="true" />{ser.label}
      </button>)}
    </div>}
    {table ? <Rows rows={data} columns={columns} caption={title} /> : !values.length ? <Empty title={empty || t('No data for this range', '此范围暂无数据')} action={<Link href="/data/coverage">{t('View coverage', '查看收录情况')}</Link>}>{t('Missing values are shown as — in the table view.', '数据表中 — 表示暂无记录。')}</Empty> :
    <div ref={ref} className="chart-canvas" onMouseLeave={() => { setIndex(-1); onHover?.(null); }}>
      <span id={chartId + '-description'} className="sr-only">{describe}</span>
      <p className="chart-selection meta" aria-live="polite">{point ? <>{point.label} · {visible.map(ser => ser.label + ' ' + fmt(point[ser.key], num, formatY)).join(' · ')}{point.partial && ' · ' + t('Partial window', '窗口未满')}</> : yLabel || '\u00a0'}</p>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title} aria-describedby={chartId + '-description'} tabIndex={0} onKeyDown={handleKey}>
        <defs><pattern id={'hatch-' + chartId} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line className="gridline hatch-line" y2="6" /></pattern></defs>
        {ticks.map(tick => <g key={tick}><line className={tick === 0 ? 'baseline' : 'gridline'} x1={margin.left} x2={W - margin.right} y1={y(tick)} y2={y(tick)} />
          <text x={margin.left - 8} y={y(tick) + 3} textAnchor="end">{fmt(tick, num, formatY)}</text></g>)}
        {!byX && data.map((row, i) => i % stepX === 0 && <text key={row.id} x={x(i)} y={tickY(i)} textAnchor={i === count - 1 && x(i) + tickText(row).length * 3.2 > W ? 'end' : 'middle'}>{tickText(row)}</text>)}
        {byX && [...new Set(data.map(row => row.x).filter(isNumber))].sort((a, b) => a - b).filter((_, i) => i % Math.max(1, Math.ceil(48 * xMax / plotWidth)) === 0).map(value =>
          <text key={value} x={x(0, { x: value })} y={H - 19} textAnchor="middle">{value}</text>)}
        {point && !byX && <line className="chart-focus-line" x1={x(activeIndex)} x2={x(activeIndex)} y1={margin.top} y2={H - margin.bottom} />}
        {!byX && data.map((row, i) => visible.every(ser => !isNumber(row[ser.key])) && <g key={row.id}><rect x={margin.left + band * i} y={margin.top} width={band} height={plotHeight} fill={`url(#hatch-${chartId})`} /><text x={x(i)} y={margin.top + plotHeight - 5} textAnchor="middle">—</text></g>)}
        {lineKind && visible.map((ser, i) => <g key={ser.key}><path className={'plot-line ' + seriesClass(ser, i) + (i === 1 ? ' dashed' : i > 1 ? ' dotted' : '')} d={line(ser, false)} /><path className={'plot-line dashed ' + seriesClass(ser, i)} d={line(ser, true)} /></g>)}
        {data.map((row, i) => {
          let stacked = 0;
          return <g key={row.id} className={'chart-point-group ' + (activeIndex === i ? 'current-point' : '')} onPointerEnter={() => attachPoint(i)} onClick={() => attachPoint(i, true)}>
            {visible.map((ser, j) => {
              const value = row[ser.key];
              if (!isNumber(value)) return null;
              const cls = 'plot ' + seriesClass(ser, j);
              if (lineKind || byX) return <circle key={ser.key} className={cls} cx={x(i, row)} cy={y(value)} r={activeIndex === i ? 5 : 3}>{byX && <title>{row.label + ' · ' + value}</title>}</circle>;
              const width = band * .72 / (kind === 'stack' ? 1 : visible.length);
              const baseline = kind === 'stack' ? stacked : 0;
              if (kind === 'stack') stacked += value;
              const cx = margin.left + i * band + band * .14 + (kind === 'stack' ? 0 : width * j);
              const cy = Math.min(y(baseline), y(baseline + value));
              return <g key={ser.key}><rect className={cls} x={cx} y={cy} width={width} height={Math.abs(y(baseline) - y(baseline + value))} />
                {count <= 12 && kind !== 'stack' && visible.length === 1 && <text x={cx + width / 2} y={cy - 5} textAnchor="middle">{fmt(value, num, formatY)}</text>}</g>;
            })}
            {!byX && <rect className="chart-hit" x={margin.left + band * i} y={0} width={band} height={H} />}
          </g>;
        })}
      </svg>
    </div>}
    <SourceNote ids={ids} asOf={asOf} selectedScope={selectedScope} />
  </figure>;
}

function buildF1VisualData(data, highlight) {
  const bySeasonMap = new Map();
  let cumWins = 0;
  const curvePoints = [];
  const targets = [1, 25, 50, 75, 92, 100, 106];
  const milestones = [];
  let nextM = 0;

  data.forEach((row, idx) => {
    const era = teams[row.team]?.era || 'mercedes';
    if (row.win) cumWins += 1;
    if (!bySeasonMap.has(row.season)) {
      const stat = seasonStats.find(s => s.season === row.season);
      bySeasonMap.set(row.season, {
        season: row.season,
        era,
        starts: 0,
        wins: 0,
        poles: 0,
        podiums: 0,
        points: 0,
        wdc: stat?.championshipPos === 1,
        pos: stat?.championshipPos ?? null,
        races: []
      });
    }
    const s = bySeasonMap.get(row.season);
    s.starts += 1;
    if (row.win) s.wins += 1;
    if (row.pole) s.poles += 1;
    if (row.podium) s.podiums += 1;
    s.points += row.points || 0;
    s.races.push(row);

    curvePoints.push({ idx, cum: cumWins, date: row.date });
    while (nextM < targets.length && cumWins >= targets[nextM]) {
      milestones.push({ win: targets[nextM], idx, date: row.date, year: row.date.slice(0, 4), row });
      nextM += 1;
    }
  });

  const seasons = [...bySeasonMap.values()].sort((a, b) => a.season.localeCompare(b.season));
  const peakPool = highlight ? seasons.filter(s => s.era === highlight) : seasons;
  const peakSeason = (peakPool.length ? peakPool : seasons).reduce(
    (best, s) => (!best || s.wins > best.wins || (s.wins === best.wins && s.points > best.points) ? s : best),
    null
  );
  const maxRounds = Math.max(17, ...seasons.map(s => s.races.length));
  const firstMerIdx = data.findIndex(r => r.team === 'mercedes');
  const firstFerIdx = data.findIndex(r => r.team === 'ferrari');

  return {
    totalWins: cumWins,
    seasons,
    peakSeason,
    curvePoints,
    milestones,
    maxRounds,
    firstMerIdx: firstMerIdx >= 0 ? firstMerIdx : data.length,
    firstFerIdx: firstFerIdx >= 0 ? firstFerIdx : data.length
  };
}

export function Barcode({ rows, highlight, id = 'career-barcode' }) {
  const { t, zh, hant, date, num, teamName } = useLocale();
  const { params, setParams, navigate } = useRoute();
  const uid = useId().replaceAll(':', '');
  const data = useMemo(
    () => rows.toSorted((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id)),
    [rows]
  );
  const vis = useMemo(() => buildF1VisualData(data, highlight), [data, highlight]);

  const viewKey = id === 'career-barcode' ? 'chart' : 'chart-' + id;
  const rawMode = params.get(viewKey);
  const mode = rawMode === 'curve' || rawMode === 'heatmap' ? rawMode : 'seasons';
  const table = params.get('table-' + id) === '1';

  const [selectedSeason, setSelectedSeason] = useState(null);
  const [selectedMs, setSelectedMs] = useState(null);
  const [drillRace, setDrillRace] = useState(null);
  const [tablePage, setTablePage] = useState(1);
  const [tablePer, setTablePer] = useState(25);
  const tableRowsDesc = useMemo(() => data.toReversed(), [data]);
  const tableInfo = paginate(tableRowsDesc, new URLSearchParams({ page: String(tablePage), per: String(tablePer) }));

  const asOf = data.at(-1)?.date;
  const activeSeasonKey = selectedSeason && vis.seasons.some(s => s.season === selectedSeason)
    ? selectedSeason
    : vis.peakSeason?.season;
  const activeSeason = vis.seasons.find(s => s.season === activeSeasonKey) || vis.seasons.at(-1);
  const activeMs = vis.milestones.find(m => m.win === selectedMs) || vis.milestones.at(-1);

  const switchMode = next => setParams({ [viewKey]: next === 'seasons' ? null : next, ['table-' + id]: null });

  const renderSeasonsSvg = () => {
    const W = 1000, H = 264, padL = 38, padR = 14, padT = 26, padB = 40;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const maxVal = Math.max(12, Math.ceil((Math.max(...vis.seasons.map(s => s.wins), 0) + 2) / 2) * 2);
    const gridTicks = [0, 3, 6, 9, 12].filter(v => v <= maxVal);
    const slotW = plotW / Math.max(1, vis.seasons.length);
    const barW = Math.min(30, slotW * 0.6);

    return <div className="career-svg-scroll">
      <svg className="career-chart-svg" viewBox={`0 0 ${W} ${H}`} role="group"
        aria-label={t(`Grand Prix wins per season across ${vis.seasons.length} F1 seasons.`, `F1 ${vis.seasons.length} 个赛季的分站冠军柱图。`)}>
        {gridTicks.map(v => {
          const y = padT + plotH - (v / maxVal) * plotH;
          return <g key={v}>
            <line className={v === 0 ? 'baseline' : 'gridline'} x1={padL} x2={W - padR} y1={y} y2={y} />
            <text x={padL - 8} y={y + 3.5} textAnchor="end" className="career-axis-txt">{num(v)}</text>
          </g>;
        })}
        {vis.seasons.map((s, i) => {
          const cx = padL + i * slotW + slotW * 0.5;
          const x = cx - barW * 0.5;
          const base = padT + plotH;
          const h = (s.wins / maxVal) * plotH;
          const topY = base - h;
          const isActive = s.season === activeSeason?.season;
          const isPeak = s.season === vis.peakSeason?.season;
          const dim = highlight && highlight !== s.era;

          return <g key={s.season} className="career-bar-group">
            {isActive && <rect className="career-bar-focus" x={x - 5} y={Math.min(topY, base - 16) - 6} width={barW + 10} height={Math.max(h, 16) + 6} rx="6" />}
            {s.wins > 0
              ? <rect x={x} y={topY} width={barW} height={h} rx="4" className={`plot ${s.era}${dim ? ' is-dim' : ''}`} />
              : <rect x={x} y={base - 3} width={barW} height={3} rx="1" className="plot chart-bar-empty" />}
            <text x={cx} y={Math.min(topY, base - 4) - 8} textAnchor="middle" aria-hidden="true"
              className={`career-val-txt${isPeak || isActive ? ' is-accent' : ''}`}>{num(s.wins)}</text>
            {s.wdc && <circle cx={cx} cy={base + 11} r="2.6" className="chart-brass" />}
            <text x={cx} y={base + 28} textAnchor="middle" aria-hidden="true"
              className={`career-axis-txt${isActive ? ' is-active' : ''}`}>{s.season.slice(2)}</text>
            <rect className="chart-hit" tabIndex={0} role="button"
              aria-label={`${s.season} · ${s.wins} ${t('wins', '胜')} / ${pointsLabel(s.points)} ${t('pts', '分')}`}
              x={padL + i * slotW} y={padT} width={slotW} height={plotH + 30}
              onPointerEnter={() => setSelectedSeason(s.season)}
              onFocus={() => setSelectedSeason(s.season)}
              onClick={() => setSelectedSeason(s.season)}
              onKeyDown={event => {
                if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); navigate(seasonPath(s.season)); }
                if (event.key === 'ArrowRight' && i < vis.seasons.length - 1) setSelectedSeason(vis.seasons[i + 1].season);
                if (event.key === 'ArrowLeft' && i > 0) setSelectedSeason(vis.seasons[i - 1].season);
              }}>
              <title>{`${s.season} · ${teamName(s.era)} · ${s.wins} ${t('W', '胜')} / ${s.podiums} ${t('pod', '台')} / ${pointsLabel(s.points)} ${t('pts', '分')}`}</title>
            </rect>
          </g>;
        })}
      </svg>
    </div>;
  };

  const renderCurveSvg = () => {
    const W = 1000, H = 248, padL = 42, padR = 26, padT = 26, padB = 34;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const maxCum = 115;
    const n = Math.max(1, vis.curvePoints.length - 1);
    const px = idx => padL + (idx / n) * plotW;
    const py = cum => padT + plotH - (cum / maxCum) * plotH;
    const xMer = px(vis.firstMerIdx);
    const xFer = px(vis.firstFerIdx);
    const sampled = vis.curvePoints.filter((_, i) => i % 2 === 0 || i === vis.curvePoints.length - 1);
    const lineD = sampled.map((p, i) => `${i === 0 ? 'M' : 'L'} ${px(p.idx).toFixed(1)} ${py(p.cum).toFixed(1)}`).join(' ');
    const areaD = `${lineD} L ${px(n).toFixed(1)} ${py(0).toFixed(1)} L ${px(0).toFixed(1)} ${py(0).toFixed(1)} Z`;
    const gridTicks = [0, 30, 60, 91, 106];
    const gradLineId = `curve-line-${uid}`;
    const gradAreaId = `curve-area-${uid}`;
    const merPct = Math.round((vis.firstMerIdx / n) * 100);
    const ferPct = Math.round((vis.firstFerIdx / n) * 100);

    return <div className="career-svg-scroll">
      <svg className="career-chart-svg" viewBox={`0 0 ${W} ${H}`} role="group"
        aria-label={t(`Cumulative F1 Grand Prix victories from 0 to ${vis.totalWins}.`, `F1 生涯累计分站冠军曲线（0 至 ${vis.totalWins} 胜）。`)}>
        <defs>
          <linearGradient id={gradLineId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" style={{ stopColor: 'var(--era-mclaren)' }} />
            <stop offset={`${merPct}%`} style={{ stopColor: 'var(--era-mclaren)' }} />
            <stop offset={`${merPct}%`} style={{ stopColor: 'var(--era-mercedes)' }} />
            <stop offset={`${ferPct}%`} style={{ stopColor: 'var(--era-mercedes)' }} />
            <stop offset={`${ferPct}%`} style={{ stopColor: 'var(--era-ferrari)' }} />
            <stop offset="100%" style={{ stopColor: 'var(--era-ferrari)' }} />
          </linearGradient>
          <linearGradient id={gradAreaId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" className="curve-area-top" />
            <stop offset="100%" className="curve-area-bottom" />
          </linearGradient>
        </defs>
        <rect x={padL} y={padT} width={Math.max(0, xMer - padL)} height={plotH} className="career-zone" style={{ fill: 'var(--era-mclaren)' }} />
        <rect x={xMer} y={padT} width={Math.max(0, xFer - xMer)} height={plotH} className="career-zone" style={{ fill: 'var(--era-mercedes)' }} />
        <rect x={xFer} y={padT} width={Math.max(0, W - padR - xFer)} height={plotH} className="career-zone" style={{ fill: 'var(--era-ferrari)' }} />
        {gridTicks.map(v => {
          const y = py(v);
          return <g key={v}>
            <line className={v === 0 ? 'baseline' : v === 91 ? 'gridline dashed' : 'gridline'} x1={padL} x2={W - padR} y1={y} y2={y} />
            <text x={padL - 8} y={y + 3.5} textAnchor="end" className="career-axis-txt">{num(v)}</text>
          </g>;
        })}
        <text x={(padL + xMer) / 2} y={padT + 14} textAnchor="middle" className="career-zone-label" style={{ fill: 'var(--era-mclaren)' }}>{teamName('mclaren')}</text>
        <text x={(xMer + xFer) / 2} y={padT + 14} textAnchor="middle" className="career-zone-label" style={{ fill: 'var(--era-mercedes)' }}>{teamName('mercedes')}</text>
        <text x={(xFer + W - padR) / 2} y={padT - 6} textAnchor="middle" className="career-zone-label" style={{ fill: 'var(--era-ferrari)' }}>{teamName('ferrari')}</text>
        <path d={areaD} fill={`url(#${gradAreaId})`} />
        <path d={lineD} fill="none" stroke={`url(#${gradLineId})`} strokeWidth="2.6" strokeLinejoin="round" />
        {vis.milestones.map(m => {
          const cx = px(m.idx), cy = py(m.win);
          const active = m.win === activeMs?.win;
          const nearZoneLabel = m.year >= 2025;
          return <g key={m.win} className="career-bar-group" onPointerEnter={() => setSelectedMs(m.win)} onClick={() => setSelectedMs(m.win)}>
            <line x1={cx} x2={cx} y1={cy} y2={py(0)} className="career-ms-stem" />
            <circle cx={cx} cy={cy} r={active ? 6 : 4.5} className={`career-ms-dot${active ? ' is-active' : ''}`} />
            <text x={cx} y={nearZoneLabel ? cy + 24 : cy - 10} textAnchor="middle" className="career-ms-label">#{m.win}</text>
            <text x={cx} y={py(0) + 18} textAnchor="middle" className="career-axis-txt">{m.year}</text>
          </g>;
        })}
      </svg>
    </div>;
  };

  const renderHeatmap = () => {
    const rounds = Array.from({ length: vis.maxRounds }, (_, i) => i + 1);
    return <div className="career-hm-scroll">
      <div className="career-hm-grid" style={{ '--hm-cols': vis.seasons.length }}>
        <div className="career-hm-row is-f1">
          <span className="career-hm-mlabel" />
          {vis.seasons.map(s => <button key={s.season} type="button"
            className={`career-hm-yr-btn${s.season === activeSeason?.season ? ' is-sel' : ''}${highlight && highlight !== s.era ? ' is-dim' : ''}`}
            onClick={() => { setSelectedSeason(s.season); setDrillRace(null); }}>
            <span className={`career-era-dot ${s.era}`} aria-hidden="true" />
            {s.season.slice(2)}
          </button>)}
        </div>
        {rounds.map(rd => <div key={rd} className="career-hm-row is-f1">
          <span className="career-hm-mlabel">R{rd}</span>
          {vis.seasons.map(s => {
            const race = s.races.find(r => r.round === rd);
            if (!race) return <span key={s.season + '-' + rd} className="career-hm-cell tier-0" aria-hidden="true" />;
            const cls = race.win ? 'tier-win' : race.podium ? 'tier-podium' : (race.dnf || race.finishType === 'dsq') ? 'tier-dnf' : race.points > 0 ? 'tier-pts' : 'tier-1';
            const label = race.win ? '1' : race.position != null ? String(race.position) : race.finishType === 'dsq' ? 'Q' : 'R';
            const selCol = s.season === activeSeason?.season;
            return <button key={race.id} type="button"
              className={`career-hm-cell ${s.era} ${cls}${selCol ? ' is-sel-col' : ''}${highlight && highlight !== s.era ? ' is-dim' : ''}`}
              title={`${race.season} Rd ${race.round} ${gpLabel(race.gp, zh, hant)} · ${raceOutcome(race, t)} · ${pointsLabel(race.points)} ${t('pts', '分')}`}
              onClick={() => { setSelectedSeason(s.season); setDrillRace(race); }}>
              <span>{label}</span>
              {race.pole && <span className="career-hm-ht" aria-hidden="true" />}
            </button>;
          })}
        </div>)}
        <div className="career-hm-row is-f1 career-hm-totals">
          <span className="career-hm-mlabel">{t('W', '胜')}</span>
          {vis.seasons.map(s => <span key={s.season} className={`career-hm-tot${s.season === activeSeason?.season ? ' is-sel' : ''}`}>{s.wins}</span>)}
        </div>
      </div>
    </div>;
  };

  return <div id={id} className="barcode">
    <div className="barcode-actions">
      <p className="meta">{t(`${num(data.length)} starts · ${num(vis.totalWins)} wins`, `${num(data.length)} 场比赛 · ${num(vis.totalWins)} 胜`)} · {data[0]?.date.slice(0, 4) || '—'}–{asOf?.slice(0, 4) || '—'}</p>
      <ExportMenu rows={data.map(r => ({ date: r.date, season: r.season, round: r.round, gp: r.gp, team: teams[r.team]?.name, grid: r.grid, pos: r.positionText, points: r.points }))} name={id} asOf={asOf} />
      <div className="tools">
        <Segment label={t('Chart view', '图表视图')} value={table ? '' : mode}
          items={[['seasons', t('Seasons', '赛季胜场')], ['curve', t('Cumulative', '累计曲线')], ['heatmap', t('Heatmap', '热力墙')]]}
          onChange={switchMode} />
        <button type="button" className="button ghost" aria-pressed={table} onClick={() => setParams({ ['table-' + id]: table ? null : 1 })}>
          {table ? t('View chart', '返回图表') : t('View as table', '查看数据表')}
        </button>
      </div>
    </div>

    {table ? <>
      <Rows rows={tableInfo.rows} caption={t('All Grand Prix results', '全部大奖赛记录')} columns={[
        { key: 'date', label: t('Date', '日期'), render: r => <Link href={racePath(r)}>{date(r.date, true)}</Link> },
        { key: 'gp', label: t('Grand Prix', '大奖赛'), render: r => gpLabel(r.gp, zh, hant) },
        { key: 'team', label: t('Constructor', '车队'), value: r => teamName(r.team) },
        { key: 'pos', label: t('Finish', '完赛'), value: r => raceOutcome(r, t) },
        { key: 'pts', label: t('Points', '积分'), numeric: true, value: r => pointsLabel(r.points) }
      ]} />
      <Pager info={tableInfo} setParams={changes => {
        if ('page' in changes) setTablePage(changes.page || 1);
        if ('per' in changes) { setTablePer(Number(changes.per) || 25); setTablePage(1); }
      }} />
    </> : <>
      {mode === 'seasons' && <>
        {renderSeasonsSvg()}
        {activeSeason && <div className="career-focus-strip">
          <div className="career-focus-left">
            {activeSeason.wdc && <span className="career-focus-pill">{t('World Champion', '世界冠军')}</span>}
            <span className="career-focus-main">{activeSeason.season} · {teamName(activeSeason.era)}</span>
            <span className="meta">{activeSeason.wins} {t('wins', '胜')} · {activeSeason.poles} {t('poles', '杆')} · {activeSeason.podiums} {t('podiums', '次登台')} · {pointsLabel(activeSeason.points)} {t('pts', '分')}</span>
          </div>
          <Link className="career-focus-link" href={seasonPath(activeSeason.season)}>{t('Season detail', '查看赛季详情')} →</Link>
        </div>}
      </>}
      {mode === 'curve' && <>
        {renderCurveSvg()}
        {activeMs && <div className="career-focus-strip">
          <div className="career-focus-left">
            <span className="career-focus-pill">{t(`Win #${activeMs.win}`, `第 ${activeMs.win} 胜`)}</span>
            <span className="career-focus-main">{date(activeMs.date, true)} · {gpLabel(activeMs.row.gp, zh, hant)}</span>
            <span className="meta">{teamName(activeMs.row.team)} · {circuitLabel(circuits[activeMs.row.circuit]?.name, zh, hant)}</span>
          </div>
          <Link className="career-focus-link" href={racePath(activeMs.row)}>{t('Open race', '查看比赛')} →</Link>
        </div>}
      </>}
      {mode === 'heatmap' && <>
        {renderHeatmap()}
        <div className="career-focus-strip">
          <div className="career-focus-left">
            {drillRace ? <>
              <span className="career-focus-pill">{drillRace.season} R{drillRace.round}</span>
              <span className="career-focus-main">{gpLabel(drillRace.gp, zh, hant)}</span>
              <span className="meta">{raceOutcome(drillRace, t)} · {pointsLabel(drillRace.points)} {t('pts', '分')}</span>
            </> : <>
              <span className="career-focus-pill">{activeSeason?.season}</span>
              <span className="career-focus-main">{teamName(activeSeason?.era)} · {activeSeason?.wins} {t('wins', '胜')}</span>
              <span className="meta">{t('Click any round cell to inspect that race.', '点选方块可查看对应比赛。')}</span>
            </>}
          </div>
          <Link className="career-focus-link" href={drillRace ? racePath(drillRace) : seasonPath(activeSeason?.season || '2026')}>
            {drillRace ? t('Open race', '查看比赛') : t('Open season', '查看赛季详情')} →
          </Link>
        </div>
      </>}
      <div className="chart-legend career-legend-bar">
        <div className="career-legend-items">
          {['mclaren', 'mercedes', 'ferrari'].map(era => <span className="legend-item" key={era}><i className={era} aria-hidden="true" />{teamName(era)}</span>)}
          <span className="legend-item"><i className="chart-brass is-dot" aria-hidden="true" />{mode === 'heatmap' ? t('Pole position', '杆位') : t('World title season', '夺得总冠军的赛季')}</span>
        </div>
        {mode === 'heatmap' && <div className="career-scale-pills" aria-hidden="true">
          <span>{t('Win', '胜')}</span><i className="t-win" />
          <span>{t('Podium', '领奖台')}</span><i className="t-pod" />
          <span>{t('Pts', '得分')}</span><i className="t-pts" />
          <span>{t('DNF/DSQ', '退赛')}</span><i className="t-dnf" />
        </div>}
      </div>
    </>}
    <SourceNote ids={raceSources(data)} asOf={asOf} selectedScope />
  </div>;
}

export function RaceWeekendChart({ row }) {
  const { t, zh, hant } = useLocale();
  const rows = [
    ...(row.qualifying != null ? [{ id: 'q', label: t('Qualifying', '排位赛'), hamilton: row.qualifying }] : []),
    ...(row.grid != null ? [{ id: 'g', label: t('Starting Grid', '发车顺位'), hamilton: row.grid === 0 ? 20 : row.grid }] : []),
    ...(row.sprintPosition != null ? [{ id: 'sp', label: t('Sprint', '冲刺赛'), hamilton: row.sprintPosition }] : []),
    { id: 'f', label: t('Race Finish', '正赛完赛'), hamilton: row.position ?? null }
  ];
  const series = [
    { key: 'hamilton', label: 'Lewis Hamilton', color: teams[row.team]?.era }
  ];
  return <ChartFrame id={'race-weekend-' + row.id} title={t('Weekend position trajectory', '名次变化')}
    subtitle={gpLabel(row.gp, zh, hant)}
    rows={rows} series={series} kind="line" invert minValue={1} formatY={v => 'P' + (Number.isInteger(v) ? v : v.toFixed(1))} ids={row.sources} asOf={row.date} compact />;
}
