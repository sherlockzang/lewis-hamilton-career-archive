import { useEffect, useId, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ChevronDown, Download, ExternalLink, SlidersHorizontal, X } from 'lucide-react';
import { byRace, circuits, races, records, reviewed, sources, teams, wins } from './archive.js';
import { circuitLabel, circuitZhNames, finishTiers, gpLabel, gridDisplay, pointsLabel, raceOutcome, seasonLabel, teamZhNames, useLocale, winLabel } from './locale.jsx';
import { csv, gridBand, paginate, raceFilters, racePath, circuitPath, seasonPath, selected, sortRows, winFilters, winPath } from './model.js';
import { Link, useRoute } from './router.jsx';

export function Section({ label, action, id, children, className = '' }) {
  return <section className={'ledger-section ' + className} id={id}><div className="section-head"><h2 className="label">{label}</h2>{action}</div>{children}</section>;
}

export function PageHeader({ eyebrow, title, description, meta, era, number, action, detail = false }) {
  return <div className={'page-head' + (era ? ' era-header ' + era : '')}>
    {eyebrow && <div className="label">{eyebrow}</div>}
    <div className="heading-row"><h1 className={detail ? 'display-l' : ''}>{title}</h1>{action}</div>
    {number != null && <div className="headline-number">{number}</div>}
    {description && <p className="dek">{description}</p>}{meta && <p className="meta">{meta}</p>}
  </div>;
}

export function SourceNote({ ids = [], asOf = reviewed, selectedScope = false }) {
  const { t, date } = useLocale();
  const group = [...new Set(ids)].filter(id => sources[id]);
  const duplicates = new Set(group.map(id => sources[id].publisher).filter((name, i, names) => names.indexOf(name) !== i));
  return <p className="source-note">{group.length > 0 && <><span>{t('Sources', '来源')}</span>{' '}
    {group.length > 3 ? <Link href={'/data/sources?ids=' + group.join(',')}>{t('View source register', '查看所用来源')}</Link> : group.map((id, i) => <span key={id}>{i > 0 && ' · '}<a href={sources[id].url} title={sources[id].title} target="_blank" rel="noreferrer">{duplicates.has(sources[id].publisher) ? sources[id].title : sources[id].publisher}<ExternalLink aria-hidden="true" size={11} /></a></span>)}{' · '}</>}
    {selectedScope ? t('Selected records · checked', '精选记录 · 核对于') : t('Data as of', '数据截至')} {date(asOf)}{' · '}<Link href="/data/methodology">{t('Methodology', '统计口径')}</Link>
  </p>;
}

export function Stats({ items, ids, asOf, selectedScope, className = '', hideMissing = false }) {
  const { t } = useLocale();
  const visible = hideMissing ? items.filter(([, value]) => value != null && value !== '—') : items;
  const omitted = hideMissing ? items.filter(([, value]) => value == null || value === '—').map(([label]) => label) : [];
  const shown = visible.length ? visible : items;
  return <div className={className}><dl className={'stats-strip' + (hideMissing ? ' stats-compact' : '')} style={hideMissing ? { '--stat-cols': Math.min(shown.length, 6) } : undefined}>{shown.map(([label, value, caption], i) => <div key={i} className="stat">
    <dt className="label">{label}</dt><dd className="stat-value">{value ?? '—'}</dd>{caption && <dd className="meta">{caption}</dd>}
  </div>)}</dl>{omitted.length > 0 && <p className="meta stat-omitted">{t('Not recorded: ', '暂未收录：')}{omitted.join(' · ')}</p>}{ids && <SourceNote ids={ids} asOf={asOf} selectedScope={selectedScope} />}</div>;
}

export function NextLink({ href, children }) {
  return <Link href={href} className="next-link">{children}<ArrowRight aria-hidden="true" size={16} /></Link>;
}

export function Team({ id }) {
  const item = teams[id];
  if (!item) return id;
  return <Link href={item.route} className={'team ' + item.era} lang="en">{item.name}</Link>;
}

export const countryCodes = {
  australia: 'au', malaysia: 'my', bahrain: 'bh', spain: 'es', monaco: 'mc',
  canada: 'ca', 'united-states': 'us', 'united-states-of-america': 'us', france: 'fr', 'united-kingdom': 'gb',
  germany: 'de', hungary: 'hu', turkey: 'tr', italy: 'it', belgium: 'be',
  singapore: 'sg', japan: 'jp', brazil: 'br', 'united-arab-emirates': 'ae',
  'south-korea': 'kr', india: 'in', austria: 'at', russia: 'ru', mexico: 'mx',
  azerbaijan: 'az', netherlands: 'nl', portugal: 'pt', qatar: 'qa', 'saudi-arabia': 'sa',
  china: 'cn'
};

export function TeamFlag({ id }) {
  const code = countryCodes[id];
  return code && <img className="team-flag" src={import.meta.env.BASE_URL + 'flags/' + code + '.svg'} alt="" width="28" height="21" />;
}

const constructorThemes = {
  mclaren: { bg: '#262930', sec: '#FF8000', accent: '#E5E7EB', border: '#9CA3AF', code: 'MCL' },
  mercedes: { bg: '#0F172A', sec: '#00D2BE', accent: '#E2E8F0', border: '#00A19B', code: 'MER' },
  ferrari: { bg: '#DC0000', sec: '#FFF200', accent: '#FFFFFF', border: '#990000', code: 'FER' }
};

export function ConstructorBadge({ id, large = false }) {
  const theme = constructorThemes[id] || constructorThemes.mercedes;
  const size = large ? 48 : 24;
  return <svg className={'club-badge' + (large ? ' club-badge-lg' : '')} viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
    <path d="M16 2 L27.5 5.6 V15.6 C27.5 23.2 22.6 28 16 30.6 C9.4 28 4.5 23.2 4.5 15.6 V5.6 Z" fill={theme.bg} stroke={theme.border} strokeWidth="1.2" strokeLinejoin="round" />
    <rect x="6" y="6.5" width="20" height="3.2" fill={theme.sec} />
    <text x="16" y="20.2" textAnchor="middle" fill={theme.accent} fontSize="7.8" fontWeight="700" fontFamily="IBM Plex Sans Condensed, sans-serif" letterSpacing="0.2">{theme.code}</text>
  </svg>;
}

export function CircuitLink({ id, mark = false, bilingual = false }) {
  const { t, zh, lang } = useLocale();
  const c = circuits[id];
  if (!c) return id;
  const zhName = circuitZhNames[c.name] || c.zhName;
  return <Link href={circuitPath(id)} className="opponent" lang="en">
    {mark && <TeamFlag id={c.country} />}
    <span>{c.shortName || c.name}{bilingual && zh && zhName && <span className="opp-zh" lang={lang}> {t(zhName, zhName)}</span>}</span>
  </Link>;
}

export function Season({ id }) {
  return <Link href={seasonPath(id)} className="num">{seasonLabel(id)}</Link>;
}

export function WinNo({ win }) {
  const { t } = useLocale();
  return <Link href={winPath(win)} className="catalogue goal-number" aria-label={win.number != null ? winLabel(win.number) + ' · ' + t('Career win number ' + win.number, '生涯第 ' + win.number + ' 场分站胜利') : win.id}>
    {win.milestone && <span className="brass marker" aria-hidden="true">◆</span>}
    {winLabel(win.number)}
  </Link>;
}

export function FinishBadge({ row, link = true }) {
  const { t } = useLocale();
  const text = raceOutcome(row, t);
  const cls = row.win ? 'result-W' : (row.dnf || row.finishType === 'dsq') ? 'result-L' : 'result-D';
  const body = <span className={'result-pill ' + cls}>{text}</span>;
  return link ? <Link href={racePath(row)} className="score">{body}</Link> : body;
}

export function Notice({ children, className = '' }) {
  return <p className={'notice ' + className}>{children}</p>;
}

export function SelectedNote({ kind = 'races' }) {
  const { t } = useLocale();
  return <p className="meta scope-note">
    {kind === 'wins'
      ? t(`All ${wins.length} Formula One Grand Prix victories indexed`, `全量收录 F1 生涯全部 ${wins.length} 场分站冠军`)
      : t(`Full Formula One Grand Prix ledger · ${races.length} race entries (2007–2026)`, `F1 成年职业生涯全量档案 · ${races.length} 场大奖赛（2007–2026）`)} · <Link href="/data/coverage">{t('Coverage', '覆盖范围')}</Link>
  </p>;
}

export function Empty({ title, children, action }) {
  const { t } = useLocale();
  return <div className="empty"><h2>{title ?? t('No records found', '没有符合条件的记录')}</h2>{children && <p>{children}</p>}{action}</div>;
}

export function Segment({ label, items, value, onChange }) {
  return <div className="segment" role="group" aria-label={label}>{items.map(([key, name]) =>
    <button key={key} type="button" aria-pressed={value === key} onClick={() => onChange(key)}>{name}</button>
  )}</div>;
}

export function Select({ label, name, value, onChange, choices, all }) {
  return <label className="select-label"><span className="label">{label}</span><select name={name} value={value || ''} onChange={event => onChange(event.target.value)}>
    {all != null && <option value="">{all}</option>}{choices.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
  </select></label>;
}

export function Field({ label, ...props }) {
  return <label className="select-label"><span className="label">{label}</span><input {...props} /></label>;
}

export function Dialog({ open, close, title, children, className = '', initialFocus, onCancel, closeLabel }) {
  const ref = useRef(null);
  const id = useId();
  const { t } = useLocale();
  useEffect(() => {
    const element = ref.current;
    if (open && !element.open) {
      element.showModal();
      if (initialFocus) element.querySelector(initialFocus)?.focus();
    }
    if (!open && element.open) element.close();
  }, [open, initialFocus]);
  return <dialog ref={ref} className={className} aria-labelledby={id} onClose={close}
    onCancel={event => { if (onCancel?.(event)) return; event.preventDefault(); close(); }}
    onClick={event => { if (event.target === event.currentTarget) close(); }}>
    <div className="dialog-body"><div className="dialog-heading"><h2 id={id}>{title}</h2><button className="button secondary" type="button" onClick={close}><X size={16} aria-hidden="true" />{closeLabel || t('Close', '关闭')}</button></div>{children}</div>
  </dialog>;
}

export function Rows({ rows, columns, sort, onSort, id = 'ledger', caption, compact, rowClass, mobile, onSelect, onHover, selectedId }) {
  const { t } = useLocale();
  const order = (sort || '').split(',');
  const sortValue = (key, event) => {
    const current = order.find(item => item.replace(/^-/, '') === key);
    const next = current === key ? '-' + key : current === '-' + key ? key : '-' + key;
    return event.shiftKey && order[0] && order[0].replace(/^-/, '') !== key ? [order[0], next].join(',') : next;
  };
  const keyboard = event => {
    if (!['j', 'k'].includes(event.key)) return;
    const items = [...event.currentTarget.querySelectorAll('[data-row-id]')].filter(element => element.getClientRects().length);
    const index = items.findIndex(element => element.contains(document.activeElement));
    const next = items[Math.max(0, Math.min(items.length - 1, index + (event.key === 'j' ? 1 : -1)))];
    (next?.querySelector('a,button') || next)?.focus();
    event.preventDefault();
  };
  return <div className={'dataset ' + (mobile ? 'has-mobile' : '')} onKeyDown={keyboard}>
    <div className={'table-wrap ' + (compact ? 'compact' : '')} tabIndex={0} role="region" aria-label={caption || t('Data table', '数据表')}>
      <table id={id}><caption className="sr-only">{caption || t('Data table', '数据表')}</caption><thead><tr>{columns.map(col => {
        const sortIndex = order.findIndex(item => item.replace(/^-/, '') === col.key);
        const reverse = order[sortIndex]?.startsWith('-');
        return <th key={col.key} scope="col" className={col.numeric ? 'num-col' : ''} aria-sort={sortIndex === 0 ? reverse ? 'descending' : 'ascending' : undefined}>
          {onSort && col.value ? <button type="button" className="sort-button" onClick={event => onSort(sortValue(col.key, event))}>{col.label}
            {sortIndex >= 0 && (reverse ? <ArrowDown size={12} aria-hidden="true" /> : <ArrowUp size={12} aria-hidden="true" />)}{sortIndex >= 0 && order.length > 1 && <sup>{sortIndex + 1}</sup>}</button> : col.label}
        </th>;
      })}</tr></thead><tbody>{rows.map(row => <tr key={row.id} data-row-id={row.id} data-openable={onSelect ? '' : undefined} className={[rowClass?.(row), selectedId === row.id && 'selected-row'].filter(Boolean).join(' ')}
        onMouseEnter={() => onHover?.(row)} onMouseLeave={() => onHover?.(null)} onClick={event => { if (!event.target.closest('a,button,input')) onSelect?.(row); }}>
        {columns.map(col => <td key={col.key} className={col.numeric ? 'num-col' : ''}>{col.render ? col.render(row) : col.value(row) ?? '—'}</td>)}
      </tr>)}</tbody></table>
    </div>
    {mobile && <ul className="compact-list">{rows.map(row => <li key={row.id} data-row-id={row.id} className={(rowClass?.(row) ?? '') + (selectedId === row.id ? ' selected-row' : '')}>{mobile(row)}</li>)}</ul>}
  </div>;
}

export function Pager({ info, setParams }) {
  const { t } = useLocale();
  return <div className="pagination"><span>{info.count ? `${info.start + 1}–${info.start + info.rows.length} / ${info.count}` : '0'}</span>
    <div className="tools">
      <button className="icon-button" aria-label={t('Previous page', '上一页')} disabled={info.page <= 1} onClick={() => setParams({ page: info.page - 1 })}><ArrowLeft size={16} /></button>
      <span>{info.page} / {info.max}</span>
      <button className="icon-button" aria-label={t('Next page', '下一页')} disabled={info.page >= info.max} onClick={() => setParams({ page: info.page + 1 })}><ArrowRight size={16} /></button>
    </div><label>{t('Rows', '每页行数')} <select aria-label={t('Rows per page', '每页行数')} onChange={event => setParams({ per: event.target.value, page: null })} value={info.per}>{[10, 25, 50, 100].map(n => <option key={n}>{n}</option>)}</select></label></div>;
}

export function SortedRows({ data, columns, defaultSort, caption, rowClass, mobile, extra, preference = '', ...events }) {
  const { t } = useLocale();
  const { params, setParams } = useRoute();
  const order = params.get('sort') || defaultSort;
  const sortCols = Object.fromEntries(columns.filter(col => col.value).map(col => [col.key, col.value]));
  const rows = sortRows(data, order, sortCols);
  const info = paginate(rows, params);
  const activeColumns = columns.filter(col => !col.optional || selected(params, 'columns').includes(col.key));
  return <>
    <div className={'tools list-tools' + (mobile ? ' has-cards' : '')}>
      <div className="mobile-sort-control"><Select label={t('Sort', '排序')} value={order.split(',')[0]} choices={columns.filter(col => col.value).flatMap(col => [[col.key, col.label + ' ↑'], ['-' + col.key, col.label + ' ↓']])} onChange={sort => setParams({ sort, page: null })} /></div>
      <details className="menu table-display">
        <summary>{t('Table settings', '表格设置')} <ChevronDown size={14} aria-hidden="true" /></summary>
        <div className="popup">
          <Select label={t('Density', '表格行距')} value={params.get('density') || 'default'} choices={[['default', t('Comfortable', '标准')], ['compact', t('Compact', '紧凑')]]} onChange={density => setParams({ density: density === 'default' ? null : density })} />
          {preference && columns.filter(col => col.optional).map(col => <label key={col.key}><input type="checkbox" checked={activeColumns.includes(col)} onChange={event => setParams({ columns: event.target.checked ? [...selected(params, 'columns'), col.key] : selected(params, 'columns').filter(key => key !== col.key) })} />{col.label}</label>)}
        </div>
      </details>
      {extra}
    </div>
    <Rows rows={info.rows} columns={activeColumns} sort={order} onSort={sort => setParams({ sort, page: null })} caption={caption} rowClass={rowClass} mobile={mobile} compact={params.get('density') === 'compact'} {...events} />
    <Pager info={info} setParams={setParams} />
  </>;
}

export const gridBandChoices = t => [
  ['pole', t('Pole (P1)', '杆位起步 (P1)')],
  ['front', t('Front row (P2)', '头排起步 (P2)')],
  ['top5', t('P3–P5', '第 3–5 位起步')],
  ['mid', t('P6–P10', '第 6–10 位起步')],
  ['back', t('P11+ / Pit lane', '第 11 位及以后 / 维修区')]
];

export function FilterRail({ values, setValues, data, predicate, winsMode = false, lab = false, title, specialised = [], hide = [] }) {
  const { t } = useLocale();
  const keys = winsMode ? winFilters : raceFilters;
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(new URLSearchParams());
  const id = useId();
  const raceRows = winsMode ? data.map(row => byRace[row.race]).filter(Boolean) : data;
  const options = {
    team: Object.entries(teams).map(([key, team]) => [key, team.name]),
    season: [...new Set(raceRows.map(row => row.season))].sort().reverse().map(value => [value, value]),
    circuit: Object.values(circuits).map(c => [c.id, c.shortName || c.name]).sort((a, b) => a[1].localeCompare(b[1])),
    country: [...new Set(raceRows.map(r => r.country))].sort().map(c => [c, c.replaceAll('-', ' ').replace(/\b\w/g, x => x.toUpperCase())]),
    tier: Object.entries(finishTiers).map(([k, v]) => [k, t(v)]),
    pole: [['1', t('Pole position', '杆位')], ['0', t('Non-pole', '非杆位')]],
    fl: [['1', t('Fastest lap', '最快圈速')], ['0', t('No fastest lap', '无最快圈速')]],
    sprint: [['1', t('Sprint weekend', '冲刺赛周末')], ['win', t('Sprint win', '冲刺赛冠军')], ['points', t('Sprint points', '冲刺赛得分')]],
    milestone: [['1', t('Milestone race / win', '里程碑节点')]],
    gridBand: gridBandChoices(t),
    chelem: [['1', t('Grand Chelem', '大满贯 (Grand Chelem)')]]
  };
  const labels = {
    team: t('Constructor', '车队'), season: t('Season', '赛季'), circuit: t('Circuit', '赛道'),
    country: t('Country', '国家/地区'), tier: t('Result', '赛果层级'), pole: t('Qualifying pole', '杆位'),
    fl: t('Fastest lap', '最快圈速'), sprint: t('Sprint weekend', '冲刺赛'), milestone: t('Milestones', '里程碑'),
    gridBand: t('Starting grid', '发车顺位'), chelem: t('Grand Chelem', '大满贯')
  };
  const groups = ['team', 'season', 'tier', 'circuit', 'pole', 'fl', 'sprint', 'milestone', ...(winsMode ? ['gridBand', 'chelem'] : [])].filter(key => !hide.includes(key));
  const clear = Object.fromEntries(keys.map(key => [key, null]));
  const apply = changes => setValues({ ...changes, page: null });
  const showTitle = title || t('Filters', '筛选');
  const active = keys.filter(key => values.has(key)).length;
  const common = groups.filter(key => ['team', 'season', 'tier', 'circuit'].includes(key));
  const advanced = groups.filter(key => !common.includes(key));

  function groupControls(items, params, change) {
    return items.map(key => <details className="filter-group" key={key} open={key === 'team' || (lab && key === 'season') || params.has(key) ? true : undefined}>
      <summary className="label">{labels[key]} {selected(params, key).length > 0 && <span className="num">{selected(params, key).length}</span>}<ChevronDown size={14} /></summary>
      <div className="filter-options">{options[key].map(([value, label]) => {
        const isChecked = selected(params, key).includes(value);
        const variant = new URLSearchParams(params);
        variant.set(key, value);
        const count = data.filter(row => predicate(row, variant)).length;
        return <label key={value} className={count === 0 && !isChecked ? 'option-zero' : undefined}>
          <input type="checkbox" checked={isChecked} onChange={() => change({ [key]: isChecked ? selected(params, key).filter(item => item !== value) : [...selected(params, key), value] })} />
          <span>{label}</span><small>{count}</small>
        </label>;
      })}</div>
    </details>);
  }

  function form(params, change) {
    return <>
      <div className="filter-head"><span className="label">{showTitle}</span><button className="text-button" onClick={() => change(clear)}>{t('Reset', '重置')}</button></div>
      {specialised}
      {groupControls(common, params, change)}
      <details className="filter-advanced" open={[...advanced, 'from', 'to'].some(key => params.has(key)) ? true : undefined}>
        <summary>{t('More filters', '更多筛选')}<ChevronDown size={14} aria-hidden="true" /></summary>
        {groupControls(advanced, params, change)}
        <div className="date-filters">
          <Field label={t('From', '起始日期')} type="date" value={params.get('from') || ''} onChange={e => change({ from: e.target.value })} />
          <Field label={t('To', '结束日期')} type="date" value={params.get('to') || ''} onChange={e => change({ to: e.target.value })} />
        </div>
        <p className="meta">{t('Options within a group are combined with OR.', '同组任选其一，不同组取交集。')}</p>
      </details>
    </>;
  }

  return <>
    <aside id={id} className={'filter-rail ' + (lab ? 'lab-rail' : '')} aria-label={showTitle}>{form(values, apply)}</aside>
    <div className="filter-compact"><button className="button secondary" onClick={() => { setDraft(new URLSearchParams(values)); setOpen(true); }}><SlidersHorizontal size={16} /> {showTitle}{active > 0 && ` · ${active}`}</button></div>
    <Dialog open={open} close={() => setOpen(false)} title={showTitle} className="sheet">
      {form(draft, changes => setDraft(previous => {
        const next = new URLSearchParams(previous);
        Object.entries(changes).forEach(([key, value]) => {
          if (value == null || String(value) === '') next.delete(key);
          else next.set(key, String(value));
        });
        return next;
      }))}
      <div className="sheet-end"><button className="button primary" onClick={() => { apply(Object.fromEntries(keys.map(key => [key, draft.get(key)]))); setOpen(false); }}>
        {t('Show', '显示')} {data.filter(row => predicate(row, draft)).length} {t('results', '条结果')}</button></div>
    </Dialog>
  </>;
}

export function ActiveFilters({ values, setValues, count, noun, keys = raceFilters }) {
  const { t, date } = useLocale();
  const { restored } = useRoute();
  const formats = {
    team: key => teams[key]?.name || key,
    circuit: key => circuits[key]?.shortName || circuits[key]?.name || key,
    season: seasonLabel,
    tier: key => finishTiers[key] ? t(finishTiers[key]) : key,
    pole: key => key === '1' ? t('Pole position', '杆位') : t('Non-pole', '非杆位'),
    fl: key => key === '1' ? t('Fastest lap', '最快圈速') : t('No fastest lap', '无最快圈速'),
    sprint: key => key === 'win' ? t('Sprint win', '冲刺赛冠军') : key === 'points' ? t('Sprint points', '冲刺赛得分') : t('Sprint weekend', '冲刺赛周末'),
    milestone: () => t('Milestone', '里程碑'),
    gridBand: key => gridBandChoices(t).find(([k]) => k === key)?.[1] || key,
    chelem: () => t('Grand Chelem', '大满贯'),
    from: key => t('From', '自') + ' ' + date(key, true),
    to: key => t('To', '至') + ' ' + date(key, true)
  };
  const active = keys.flatMap(key => selected(values, key).map(value => [key, value]));
  const clear = () => setValues({ ...Object.fromEntries(keys.map(key => [key, null])), page: null });
  return <div className="active-filters">
    {restored && <span className="meta">{t('Filters restored from your last visit.', '已恢复上次访问的筛选。')}</span>}
    <strong aria-live="polite">{count} {noun}</strong>
    {active.map(([key, value]) => <button key={key + value} className="chip" aria-label={t('Remove ', '移除 ') + (formats[key]?.(value) ?? value)} onClick={() => setValues({ [key]: selected(values, key).filter(item => item !== value), page: null })}>{formats[key]?.(value) ?? value}<X aria-hidden="true" size={12} /></button>)}
    {active.length > 0 && <button className="text-button" onClick={clear}>{t('Clear all', '清除全部')}</button>}
  </div>;
}

const recordByRace = new Map(records.filter(r => r.race).map(r => [r.race, r]));
const milestoneWinByRace = new Map(wins.filter(w => w.milestone).map(w => [w.race, w]));
export function raceMilestoneLabel(raceId, t) {
  const rec = recordByRace.get(raceId);
  if (rec) return t(rec.title);
  const w = milestoneWinByRace.get(raceId);
  if (w) return t(`Career win No. ${w.number}`, `生涯第 ${w.number} 胜里程碑`);
  return null;
}

export function RaceRow({ row }) {
  const { t, zh, date, hant } = useLocale();
  const c = circuits[row.circuit];
  const milestone = raceMilestoneLabel(row.id, t);
  const posText = raceOutcome(row, t);
  const resCls = row.win ? 'result-W' : (row.dnf || row.finishType === 'dsq') ? 'result-L' : 'result-D';
  return <Link className="match-card" href={racePath(row)}>
    <span className="match-card-meta">
      <span>{date(row.date, true)} <span aria-hidden="true">·</span> {t(`Rd ${row.round}`, `第 ${row.round} 站`)} <span aria-hidden="true">·</span> {teams[row.team]?.name}</span>
      <span className={'result-pill ' + resCls}>{posText}</span>
    </span>
    <span className="fixture-teams">
      <span className="fixture-team driver-team">
        <TeamFlag id={row.country} />
        <span>{gpLabel(row.gp, zh, hant)}</span>
      </span>
      <span className="meta">{circuitLabel(c?.name, zh, hant)}{row.chassis ? ' · ' + row.chassis : ''}</span>
    </span>
    <span className="match-card-scores">
      <span>{pointsLabel(row.points)} {t('pts', '分')}</span>
    </span>
    <ArrowRight size={16} className="match-card-arrow" aria-hidden="true" />
    <span className="match-card-foot">
      <span>{t('Grid', '起步')} {gridDisplay(row.grid, t)} → {posText}</span>
      {row.pole && <span className="comp">P1 POLE</span>}
      {row.fastestLap && <span className="comp">FL</span>}
      {row.grandChelem && <span className="milestone-tag"><span aria-hidden="true">◆</span> {t('Grand Chelem', '大满贯')}</span>}
      {!row.grandChelem && milestone && <span className="milestone-tag"><span aria-hidden="true">◆</span> {milestone}</span>}
    </span>
  </Link>;
}

export function WinRow({ win }) {
  const { t, zh, date, hant } = useLocale();
  const row = byRace[win.race];
  if (!row) return null;
  const c = circuits[row.circuit];
  const milestone = win.milestone ? (raceMilestoneLabel(row.id, t) || t(`Win No. ${win.number}`, `生涯第 ${win.number} 胜`)) : null;
  return <Link className="goal-card" href={winPath(win)}>
    <span className="goal-card-body">
      <span className="goal-card-head">
        <span className="catalogue goal-card-no">{win.milestone && <span className="brass" aria-hidden="true">◆ </span>}{winLabel(win.number)}</span>
        <span className="goal-card-opp">
          <TeamFlag id={row.country} />
          <strong>{gpLabel(row.gp, zh, hant)}</strong>
        </span>
        <span className="goal-card-score num">{gridDisplay(row.grid, t)} → P1</span>
      </span>
      <small className="goal-card-meta">
        {[date(row.date, true), t(teams[row.team].name, teamZhNames[row.team]), circuitLabel(c?.name, zh, hant), win.margin].filter(Boolean).join(' · ')}
      </small>
      <small className="goal-card-ground">
        <span>{row.pole ? t('From pole', '杆位发车') : t(`From P${row.grid}`, `第 ${row.grid} 位发车`)}{row.fastestLap ? ' · ' + t('Fastest lap', '最快圈速') : ''}{win.p2Driver ? ' · P2 ' + win.p2Driver : ''}</span>
        {win.grandChelem && <span className="milestone-tag"><span aria-hidden="true">◆</span> {t('Grand Chelem', '大满贯')}</span>}
        {!win.grandChelem && milestone && <span className="milestone-tag"><span aria-hidden="true">◆</span> {milestone}</span>}
      </small>
    </span>
    <ArrowRight size={16} aria-hidden="true" />
  </Link>;
}

export function PrevNext({ rows, active, path, label }) {
  const { t } = useLocale();
  const { navigate } = useRoute();
  const index = rows.findIndex(row => row.id === active);
  const previous = rows[index - 1];
  const next = rows[index + 1];
  useEffect(() => {
    const keyboard = event => {
      if (event.altKey || event.metaKey || event.ctrlKey || event.defaultPrevented || document.querySelector('dialog[open]') || event.target.closest('input,textarea,select,[contenteditable=true]')) return;
      if (event.key === 'ArrowLeft' && previous) navigate(path(previous));
      if (event.key === 'ArrowRight' && next) navigate(path(next));
    };
    document.addEventListener('keydown', keyboard);
    return () => document.removeEventListener('keydown', keyboard);
  }, [previous, next, navigate, path]);
  return <nav className="prev-next" aria-label={t('Adjacent entries', '相邻条目')}>
    {previous ? <Link href={path(previous)}><ArrowLeft size={16} />{label(previous)}</Link> : <span />}
    {next && <Link href={path(next)}>{label(next)}<ArrowRight size={16} /></Link>}
  </nav>;
}

export const raceExport = row => ({
  race_id: row.id, code: row.code, date: row.date, season: row.season, round: row.round,
  grand_prix: row.gp, circuit: circuits[row.circuit]?.name || row.circuit, constructor: teams[row.team]?.name || row.team,
  chassis: row.chassis, grid: row.grid, qualifying: row.qualifying, position: row.positionText,
  status: row.status, dnf: row.dnf, points: row.points, pole: row.pole ? 1 : 0, podium: row.podium ? 1 : 0,
  win: row.win ? 1 : 0, fastest_lap: row.fastestLap ? 1 : 0, sprint_pos: row.sprintPosition, sprint_pts: row.sprintPoints,
  teammate: row.teammate, teammate_qualifying: row.teammateQualifying, teammate_pos: row.teammatePositionText
});

export const winExport = win => {
  const row = byRace[win.race];
  return {
    win_no: win.number, date: row?.date, season: row?.season, grand_prix: row?.gp,
    circuit: circuits[row?.circuit]?.name || row?.circuit, constructor: teams[row?.team]?.name || row?.team,
    grid: row?.grid, pole: row?.pole ? 1 : 0, fastest_lap: row?.fastestLap ? 1 : 0,
    grand_chelem: win.grandChelem ? 1 : 0, margin: win.margin, p2_driver: win.p2Driver
  };
};

export function ExportMenu({ rows, fullRows, name, chart, asOf, chartMeta }) {
  const { t, date } = useLocale();
  const [notice, setNotice] = useState('');
  const stamp = new Date().toISOString().slice(0, 10);
  const save = (blob, file) => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `hamilton-archive_${name}_${stamp}.${file}`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
  const svgNode = () => {
    const svg = chart?.current?.querySelector('svg');
    if (!svg) return null;
    const style = getComputedStyle(document.documentElement);
    const copy = svg.cloneNode(true);
    const bg = style.getPropertyValue('--surface-page').trim() || '#F5F6F8';
    const ink = style.getPropertyValue('--color-text-primary').trim() || '#11151D';
    const sub = style.getPropertyValue('--color-text-secondary').trim() || '#475161';
    const grid = style.getPropertyValue('--chart-grid').trim() || '#E1E5EC';
    copy.querySelectorAll('.gridline').forEach(el => { el.setAttribute('stroke', grid); });
    copy.querySelectorAll('.baseline').forEach(el => { el.setAttribute('stroke', ink); });
    copy.querySelectorAll('.plot').forEach(el => {
      const cls = [...el.classList].find(c => ['mclaren', 'mercedes', 'ferrari', 'cat1', 'cat2', 'cat3', 'cat4', 'cat5', 'cat6'].includes(c));
      const v = cls ? ({ mclaren: '--era-mclaren', mercedes: '--era-mercedes', ferrari: '--era-ferrari', cat1: '--chart-cat-1', cat2: '--chart-cat-2', cat3: '--chart-cat-3', cat4: '--chart-cat-4', cat5: '--chart-cat-5', cat6: '--chart-cat-6' })[cls] : '--chart-cat-1';
      el.setAttribute('fill', style.getPropertyValue(v).trim() || ink);
    });
    copy.querySelectorAll('.plot-line').forEach(el => {
      const cls = [...el.classList].find(c => ['mclaren', 'mercedes', 'ferrari', 'cat1', 'cat2', 'cat3', 'cat4', 'cat5', 'cat6'].includes(c));
      const v = cls ? ({ mclaren: '--era-mclaren', mercedes: '--era-mercedes', ferrari: '--era-ferrari', cat1: '--chart-cat-1', cat2: '--chart-cat-2', cat3: '--chart-cat-3', cat4: '--chart-cat-4', cat5: '--chart-cat-5', cat6: '--chart-cat-6' })[cls] : '--chart-cat-1';
      el.setAttribute('stroke', style.getPropertyValue(v).trim() || ink);
      el.setAttribute('fill', 'none');
    });
    copy.querySelectorAll('text').forEach(el => { el.setAttribute('fill', sub); });
    const box = svg.viewBox.baseVal;
    const w = box.width || 720, h = box.height || 310;
    const wrap = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    wrap.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    wrap.setAttribute('viewBox', `0 0 ${w} ${h + 90}`);
    const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    rect.setAttribute('width', w); rect.setAttribute('height', h + 90); rect.setAttribute('fill', bg);
    wrap.appendChild(rect);
    const title = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    title.setAttribute('x', '24'); title.setAttribute('y', '28'); title.setAttribute('fill', ink);
    title.setAttribute('font-size', '16'); title.setAttribute('font-weight', '600');
    title.textContent = chartMeta?.title || 'Lewis Hamilton Career Archive';
    wrap.appendChild(title);
    const subEl = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    subEl.setAttribute('x', '24'); subEl.setAttribute('y', '48'); subEl.setAttribute('fill', sub);
    subEl.setAttribute('font-size', '12');
    subEl.textContent = (chartMeta?.subtitle || '') + ' · Data as of ' + date(asOf || reviewed, true);
    wrap.appendChild(subEl);
    copy.setAttribute('x', '0'); copy.setAttribute('y', '58'); copy.setAttribute('width', w); copy.setAttribute('height', h);
    wrap.appendChild(copy);
    return { svg: wrap, w, h: h + 90 };
  };
  const exportPng = () => {
    const built = svgNode();
    if (!built) return;
    const xml = new XMLSerializer().serializeToString(built.svg);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = built.w * 2; canvas.height = built.h * 2;
      const ctx = canvas.getContext('2d');
      ctx.scale(2, 2);
      ctx.drawImage(img, 0, 0);
      canvas.toBlob(blob => blob && save(blob, 'png'), 'image/png');
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
  };
  const exportSvg = () => {
    const built = svgNode();
    if (!built) return;
    save(new Blob([new XMLSerializer().serializeToString(built.svg)], { type: 'image/svg+xml;charset=utf-8' }), 'svg');
  };
  const closeMenu = event => { event.currentTarget.closest('details').open = false; };
  return <details className="menu export">
    <summary>{t('Export', '导出')} <Download size={14} aria-hidden="true" /></summary>
    <div className="popup">
      {chart && <>
        <button type="button" onClick={e => { exportPng(); closeMenu(e); }}>{t('PNG (chart)', 'PNG（图表）')}</button>
        <button type="button" onClick={e => { exportSvg(); closeMenu(e); }}>{t('SVG (chart)', 'SVG（图表）')}</button>
      </>}
      <button type="button" onClick={e => { save(new Blob([csv(rows, location.search, asOf)], { type: 'text/csv;charset=utf-8' }), 'csv'); closeMenu(e); }}>{t('CSV (current selection)', 'CSV（当前选择）')}</button>
      {fullRows && <button type="button" onClick={e => { save(new Blob([csv(fullRows, location.search, asOf)], { type: 'text/csv;charset=utf-8' }), 'csv'); closeMenu(e); }}>{t('CSV (full query)', 'CSV（完整查询）')}</button>}
      <button type="button" onClick={e => { save(new Blob([JSON.stringify(rows, null, 2)], { type: 'application/json' }), 'json'); closeMenu(e); }}>JSON</button>
      <button type="button" onClick={e => { navigator.clipboard?.writeText(location.href); setNotice(t('Copied', '已复制')); closeMenu(e); }}>{notice || t('Copy link', '复制链接')}</button>
    </div>
  </details>;
}
