import { useEffect, useId, useRef, useState } from 'react';
import { circuits, races, teams } from './archive.js';
import { circuitLabel, gpLabel, gridDisplay, pointsLabel, posDisplay, useLocale } from './locale.jsx';
import { racePath, raceSources } from './model.js';
import { Link, useRoute } from './router.jsx';
import { Empty, ExportMenu, FinishBadge, Rows, SourceNote } from './ui.jsx';

const fmt = (value, num) => num(value, Number.isInteger(value) ? 0 : 2);
const isNumber = Number.isFinite;
const colours = ['cat1', 'cat2', 'cat3', 'cat4', 'cat5', 'cat6'];

export function ChartFrame({ id, title, subtitle, rows, series, kind = 'bars', ids, asOf, selectedScope, onPoint, onHover, active, chartRef, maxValue, minValue, invert = false, formatY, compact = false, noExport = false, empty, height, xLabel, yLabel }) {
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
  const low = invert ? (minValue ?? 1) : Math.min(...values, 0);
  const high = Math.max(domainMax, maxValue ?? 0, invert ? low + 1 : 0);
  const allInts = values.length > 0 && values.every(Number.isInteger);
  const rawRange = (high - low) / 4 || 1;
  const magnitude = 10 ** Math.floor(Math.log10(rawRange));
  const candidates = allInts ? [1, 2, 5, 10] : [1, 2, 2.5, 5, 10];
  const computedStep = (candidates.find(n => n * magnitude >= rawRange) ?? 10) * magnitude;
  const step = allInts ? Math.max(1, Math.ceil(computedStep)) : computedStep;
  const max = invert
    ? (high <= 5 ? 5 : high <= 10 ? 10 : Math.max(20, Math.ceil(high / 5) * 5))
    : Math.max(step, Math.ceil(high / step) * step);
  const min = invert ? (minValue ?? 1) : Math.floor(low / step) * step;
  const ticks = invert
    ? (max <= 5 ? [1, 2, 3, 4, 5] : max <= 10 ? [1, 3, 5, 8, 10] : [1, 5, 10, 15, ...(max > 20 ? [20, max] : [20])])
    : Array.from({ length: Math.round((max - min) / step) + 1 }, (_, n) => +(min + n * step).toFixed(4));
  const formatTick = value => formatY ? formatY(value) : fmt(value, num);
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
  const y = value => margin.top + (invert ? (value - min) / (max - min) : (max - value) / (max - min)) * plotHeight;
  const stepX = Math.max(1, Math.ceil(57 / band));
  const selected = data.findIndex(row => row.id === active);
  const activeIndex = index >= 0 && index < count ? index : selected;
  const point = data[activeIndex];
  const selectedSubtitle = subtitle || xLabel;
  const lineKind = ['line', 'step', 'cumulative'].includes(kind);
  const describe = t(`${count} observations. ${values.length ? 'Values range from ' + fmt(Math.min(...values), num) + ' to ' + fmt(Math.max(...values), num) + '.' : 'Values are unavailable.'}`,
    `共 ${count} 个观测位置。${values.length ? '数值范围为 ' + fmt(Math.min(...values), num) + ' 至 ' + fmt(Math.max(...values), num) + '。' : '数值暂缺。'}`);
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
  const columns = [{ key: 'label', label: xLabel || t('Period / record', '期间 / 记录'), value: row => row.label }, ...series.map(ser => ({ key: ser.key, label: ser.label, numeric: true, value: row => fmt(row[ser.key], num) }))];
  if (byX) columns.splice(1, 0, { key: 'x', label: xLabel || t('Starts', '发车'), value: row => row.x, numeric: true });
  return <figure ref={figure} id={id} className={'chart-frame' + (onPoint ? ' chart-with-links' : '')}>
    <div className="chart-head"><div><h3>{title}</h3>{selectedSubtitle && <p className="meta">{selectedSubtitle}</p>}</div>
      <div className="tools"><button className="button ghost" aria-pressed={table} onClick={() => setParams({ [key]: table ? null : 1 })}>{table ? t('View as chart', '查看图表') : t('View as table', '查看数据表')}</button>
        {!noExport && <ExportMenu rows={data} name={slug} chart={!table && values.length ? ref : null} asOf={asOf} chartMeta={{ title, subtitle: selectedSubtitle }} />}</div>
    </div>
    {series.length > 1 && values.length > 0 && <div className="chart-legend" aria-label={t('Series', '数据系列')}>
      {series.map((ser, i) => <button key={ser.key} type="button" className="legend-item" aria-pressed={!hidden.includes(ser.key)} onClick={() => setHidden(hidden.includes(ser.key) ? hidden.filter(entry => entry !== ser.key) : visible.length > 1 ? [...hidden, ser.key] : hidden)}>
        <i className={seriesClass(ser, i)} aria-hidden="true" />{ser.label}
      </button>)}
    </div>}
    {table ? <Rows rows={data} columns={columns} caption={title} /> : !values.length ? <Empty title={empty || t('No data for this range', '此范围暂无数据')} action={<Link href="/data/coverage">{t('View coverage', '查看覆盖范围')}</Link>}>{t('Missing values are shown as — in the table view.', '数据表以 — 标记缺失值。')}</Empty> :
    <div ref={ref} className="chart-canvas" onMouseLeave={() => { setIndex(-1); onHover?.(null); }}>
      <span id={chartId + '-description'} className="sr-only">{describe}</span>
      <p className="chart-selection meta" aria-live="polite">{point ? <>{point.label} · {visible.map(ser => ser.label + ' ' + (isNumber(point[ser.key]) ? formatTick(point[ser.key]) : '—')).join(' · ')}{point.partial && ' · ' + t('Partial window', '窗口未满')}</> : yLabel || '\u00a0'}</p>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title} aria-describedby={chartId + '-description'} tabIndex={0} onKeyDown={handleKey}>
        <defs><pattern id={'hatch-' + chartId} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line className="gridline hatch-line" y2="6" /></pattern></defs>
        {ticks.map(tick => <g key={tick}><line className={tick === (invert ? max : 0) ? 'baseline' : 'gridline'} x1={margin.left} x2={W - margin.right} y1={y(tick)} y2={y(tick)} />
          <text x={margin.left - 8} y={y(tick) + 3} textAnchor="end">{formatTick(tick)}</text></g>)}
        {!byX && data.map((row, i) => i % stepX === 0 && <text key={row.id} x={x(i)} y={H - 19} textAnchor={i === count - 1 ? 'end' : 'middle'}>{row.shortLabel || row.label}</text>)}
        {byX && [...new Set(data.map(row => row.x).filter(isNumber))].sort((a, b) => a - b).filter((_, i) => i % Math.max(1, Math.ceil(48 * xMax / plotWidth)) === 0).map(value =>
          <text key={value} x={x(0, { x: value })} y={H - 19} textAnchor="middle">{value}</text>)}
        {point && !byX && <line className="chart-focus-line" x1={x(activeIndex)} x2={x(activeIndex)} y1={margin.top} y2={H - margin.bottom} />}
        {!byX && data.map((row, i) => visible.every(ser => !isNumber(row[ser.key])) && <g key={row.id}><rect x={margin.left + band * i} y={margin.top} width={band} height={plotHeight} fill={`url(#hatch-${chartId})`} /><text x={x(i)} y={H - margin.bottom - 5} textAnchor="middle">—</text></g>)}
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
                {count <= 12 && kind !== 'stack' && visible.length === 1 && <text x={cx + width / 2} y={cy - 5} textAnchor="middle">{fmt(value, num)}</text>}</g>;
            })}
            {!byX && <rect className="chart-hit" x={margin.left + band * i} y={0} width={band} height={H} />}
          </g>;
        })}
      </svg>
    </div>}
    <SourceNote ids={ids} asOf={asOf} selectedScope={selectedScope} />
  </figure>;
}

export function Barcode({ rows, highlight, id = 'career-barcode' }) {
  const { t, zh, date, hant } = useLocale();
  const { params, setParams, navigate, hrefFor } = useRoute();
  const [index, setIndex] = useState(null);
  const data = rows.toSorted((a, b) => a.date.localeCompare(b.date));
  const table = params.get('table-' + id) === '1';
  const byDate = params.get('barcode') === 'date';
  const x0 = Date.parse(data[0]?.date);
  const duration = Date.parse(data.at(-1)?.date) - x0;
  const position = (row, i) => byDate && duration ? 8 + 984 * (Date.parse(row.date) - x0) / duration : (i + .5) * 1000 / data.length;
  const count = data.length;
  const selected = data[index];
  const asOf = data.at(-1)?.date;
  const ref = useRef(null);
  return <div id={id} className="barcode">
    <div className="barcode-actions">
      <p className="meta">{count} {t('Grand Prix starts', '场 F1 大奖赛')} · {data[0]?.date.slice(0, 4) || '—'}–{asOf?.slice(0, 4) || '—'}</p>
      <div className="tools">
        <button className="button ghost" aria-pressed={byDate} onClick={() => setParams({ barcode: byDate ? null : 'date' })}>{byDate ? t('By date', '按日期') : t('By race', '按场次')}</button>
        <button className="button ghost" aria-pressed={table} onClick={() => setParams({ ['table-' + id]: table ? null : '1' })}>{table ? t('View as barcode', '查看条码') : t('View as table', '查看数据表')}</button>
      </div>
    </div>
    {table ? <Rows caption={t('Races in the career barcode', '生涯条码内的大奖赛')} rows={data} columns={[
      { key: 'date', label: t('Date', '日期'), render: row => <Link href={racePath(row)}>{date(row.date, true)}</Link> },
      { key: 'gp', label: t('Grand Prix', '大奖赛'), value: row => gpLabel(row.gp, zh, hant) },
      { key: 'team', label: t('Constructor', '车队'), value: row => teams[row.team]?.name },
      { key: 'pos', label: t('Finish', '名次'), render: row => <FinishBadge row={row} /> },
      { key: 'points', label: t('Pts', '积分'), numeric: true, value: row => pointsLabel(row.points) }
    ]} /> : <>
      <div className="barcode-caption meta" aria-live="polite">
        {selected ? <>{date(selected.date)} · {gpLabel(selected.gp, zh, hant)} · {teams[selected.team]?.name} · {t('Grid', '起步')} {gridDisplay(selected.grid, t)} → <FinishBadge row={selected} /> · {pointsLabel(selected.points)} {t('pts', '分')}</>
          : t('Select a bar to open the Grand Prix. Tallest coloured bars mark wins; medium bars mark podiums.', '点击任一竖条查看该站详情。最高色条代表分站冠军，次高代表领奖台，顶部黄铜点标记大满贯与重要里程碑。')}
      </div>
      {count > 0 && <div ref={ref} className="barcode-track" onMouseLeave={() => setIndex(null)}>
        <svg viewBox="0 0 1000 96" preserveAspectRatio="none" role="img" tabIndex={0} aria-label={t(`Career race barcode with ${count} Grands Prix. Use arrow keys to choose a race and Enter to open it.`, `生涯比赛条码，收录 ${count} 场大奖赛。使用方向键选择，按回车打开。`)}
          onKeyDown={event => {
            if (event.key === 'Escape') setIndex(null);
            if (event.key === 'Enter' && selected) navigate(racePath(selected));
            if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
              event.preventDefault();
              setIndex(event.key === 'Home' ? 0 : event.key === 'End' ? count - 1 : Math.min(count - 1, Math.max(0, (index ?? -1) + (event.key === 'ArrowRight' ? 1 : -1))));
            }
          }}>
          <line className="gridline" x1="0" y1="91" x2="1000" y2="91" />
          {data.map((row, i) => {
            const x = position(row, i);
            const era = teams[row.team]?.era;
            const h = row.win ? 79 : row.podium ? 58 : row.points > 0 ? 36 : 18;
            const width = Math.min(24, 650 / count);
            const highlighted = !highlight || highlight === era;
            const barClass = highlighted && row.podium ? era : 'no-win';
            return <g key={row.id} className="barcode-bar" onPointerEnter={() => setIndex(i)} onClick={event => {
              if (event.metaKey || event.ctrlKey) window.open(hrefFor(racePath(row)), '_blank', 'noopener');
              else navigate(racePath(row));
            }}>
              <title>{[date(row.date), gpLabel(row.gp, zh, hant), posDisplay(row.position, row.positionText, t)].join(' · ')}</title>
              <rect x={x - width / 2} y={90 - h} width={width} height={h} className={'plot ' + barClass + (i === index ? ' bar-current' : '')} />
              <rect x={x - width / 2} y="93" width={width} height="3" className={'plot ' + era} />
              {(row.grandChelem || row.milestone) && <rect x={x - 2.5} width="5" y="5" height="3" className="chart-brass" />}
            </g>;
          })}
        </svg>
        <div className="year-track">{[...new Set(data.map(row => row.date.slice(0, 4)))].map(year => <span key={year}>{year}</span>)}</div>
      </div>}
      <div className="chart-legend">{[...new Set(data.map(row => teams[row.team]?.era))].map(era => <span className="legend-item" key={era}><i className={era} />{teams[era]?.name}</span>)}</div>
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
  return <ChartFrame id={'race-weekend-' + row.id} title={t('Weekend position trajectory', '周末名次走势')}
    subtitle={gpLabel(row.gp, zh, hant)}
    rows={rows} series={series} kind="line" invert minValue={1} formatY={v => 'P' + (Number.isInteger(v) ? v : v.toFixed(1))} ids={row.sources} asOf={row.date} compact />;
}
