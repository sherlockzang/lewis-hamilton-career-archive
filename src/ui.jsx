import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ArrowDownWideNarrow, ArrowUpNarrowWide, ChevronDown, ChevronRight, Download, ExternalLink, Search, SlidersHorizontal, X } from 'lucide-react';
import { byRace, circuits, races, records, reviewed, seasonStats, sources, teams, wins } from './archive.js';
import { useLiquidDroplet } from './liquidGlass.js';
import { circuitLabel, circuitZhNames, finishTiers, gpLabel, gridDisplay, pointsLabel, raceOutcome, seasonLabel, teamZhNames, useLocale, winLabel } from './locale.jsx';
import { finishTier, gridChange, hasSprint, roundCode, circuitText, matchesTokens, milestoneRaces, normalise, resultTiers, csv, gridBand, paginate, raceFilters, racePath, circuitPath, seasonPath, selected, sortRows, winFilters, winPath } from './model.js';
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

export function ArchiveHeader({ title, through, label, placeholder, winNumber, seasonPicker = false }) {
  const { t, date } = useLocale();
  const { params, setParams, navigate } = useRoute();
  const input = useRef(null);
  const query = params.get('q') || '';
  const season = params.get('season');
  const multiple = season?.includes(',');
  function selectYear(value) {
    const constructor = seasonStats.find(item => item.season === value)?.team;
    const choices = selected(params, 'team');
    const conflict = constructor && choices.length && !choices.includes(constructor);
    setParams({ season: value || null, ...(conflict ? { team: null } : {}), page: null });
  }
  const search = q => setParams({ q, page: null }, { replace: true });
  const submit = event => {
    event.preventDefault();
    if (winNumber) navigate('/wins/' + winNumber);
    else input.current.blur();
  };
  return <header className="archive-heading">
    <h1>{title}</h1>
    <div className="meta">
      <span>{t('As of ', '截至 ')}<time dateTime={through}>{date(through, true)}</time></span>
      <Link href="/data/coverage">{t('Coverage', '收录情况')}</Link>
    </div>
    <form className="entry-search" role="search" aria-label={label} onSubmit={submit}>
      {seasonPicker && <label className="quick-year">
        <span>{multiple ? t('Multiple', '多赛季') : season || t('All years', '全部赛季')}</span><ChevronDown size={14} aria-hidden="true" />
        <select aria-label={t('Race season', '比赛赛季')} value={season || ''} onChange={event => selectYear(event.target.value)}>
          <option value="">{t('All seasons', '全部赛季')}</option>
          {multiple && <option value={season}>{season}</option>}
          {seasonStats.toReversed().map(stat => <option key={stat.season} value={stat.season}>{stat.season} · {t(teams[stat.team].name)}</option>)}
        </select>
      </label>}
      <Search size={17} aria-hidden="true" />
      <input ref={input} type="search" aria-label={label} placeholder={placeholder} value={query}
        enterKeyHint={winNumber ? 'go' : 'search'} onChange={event => search(event.target.value)} />
      {query && <button type="button" className="clear-query" aria-label={t('Clear search', '清除搜索')}
        onClick={() => { search(''); input.current.focus(); }}><X size={15} aria-hidden="true" /></button>}
      {winNumber && <button type="submit" className="text-button">
        {t('View win #' + winNumber, '查看第 ' + winNumber + ' 胜')}<ArrowRight size={15} aria-hidden="true" />
      </button>}
    </form>
  </header>;
}

export function SourceNote({ ids = [], asOf = reviewed, selectedScope = false }) {
  const { t, date } = useLocale();
  const group = [...new Set(ids)].filter(id => sources[id]);
  const duplicates = new Set(group.map(id => sources[id].publisher).filter((name, i, names) => names.indexOf(name) !== i));
  return <details className="source-note"><summary>{t('Sources', '数据来源')}</summary><p>{group.length > 0 && <>
    {group.length > 3 ? <Link href={'/data/sources?ids=' + group.join(',')}>{t(`${group.length} sources`, `共 ${group.length} 个来源`)}</Link> : group.map((id, i) => <span key={id}>{i > 0 && ' · '}<a href={sources[id].url} title={sources[id].title} target="_blank" rel="noreferrer">{duplicates.has(sources[id].publisher) ? sources[id].title : sources[id].publisher}<ExternalLink aria-hidden="true" size={11} /></a></span>)}{' · '}</>}
    {selectedScope ? t('Checked', '核对于') : t('Data as of', '数据截至')} {date(asOf)}{' · '}<Link href="/data/methodology">{t('How we count', '统计说明')}</Link>
  </p></details>;
}

export function Stats({ items, ids, asOf, selectedScope, className = '', hideMissing = false }) {
  const { t } = useLocale();
  const visible = hideMissing ? items.filter(([, value]) => value != null && value !== '—') : items;
  const omitted = hideMissing ? items.filter(([, value]) => value == null || value === '—').map(([label]) => label) : [];
  const shown = visible.length ? visible : items;
  return <div className={className}><dl className="stats-strip stats-compact" style={{ '--stat-cols': shown.length > 7 ? Math.ceil(shown.length / 2) : shown.length }}>{shown.map(([label, value, caption], i) => <div key={i} className="stat">
    <dt className="label">{label}</dt><dd className="stat-value">{value ?? '—'}</dd>{caption && <dd className="meta">{caption}</dd>}
  </div>)}</dl>{omitted.length > 0 && <p className="meta stat-omitted">{t('Not recorded: ', '暂无记录：')}{omitted.join(' · ')}</p>}{ids && <SourceNote ids={ids} asOf={asOf} selectedScope={selectedScope} />}</div>;
}

export function NextLink({ href, children }) {
  return <Link href={href} className="next-link">{children}<ArrowRight aria-hidden="true" size={16} /></Link>;
}

export function TeamMark({ id }) {
  return <ConstructorBadge id={id} />;
}

export function Team({ id, plain = false, mark = true }) {
  const { teamName } = useLocale();
  const item = teams[id];
  if (!item) return id;
  const content = <>{mark && <ConstructorBadge id={id} />}<span>{teamName(id)}</span></>;
  if (plain) return <span className={'team ' + item.era}>{content}</span>;
  return <Link href={item.route} className={'team ' + item.era}>{content}</Link>;
}

import { countryCodes } from './flags.js';
export { countryCodes };

export function TeamFlag({ id }) {
  const code = countryCodes[id];
  return code && <img className="team-flag" src={import.meta.env.BASE_URL + 'flags/' + code + '.svg'} alt="" width="28" height="21" loading="lazy" decoding="async" />;
}

export function ConstructorBadge({ id, large = false }) {
  if (!teams[id]) return null;
  return <span className={'constructor-stripe ' + id + (large ? ' large' : '')} aria-hidden="true" />;
}

export function CircuitLink({ id, mark = false, bilingual = false }) {
  const { t, zh, hant } = useLocale();
  const c = circuits[id];
  if (!c) return id;
  const label = zh ? (circuitLabel(c.name, true, hant) || c.zhName || c.shortName || c.name) : (c.shortName || c.name);
  const zhName = circuitZhNames[c.name] || c.zhName;
  return <Link href={circuitPath(id)} className="opponent">
    {mark && <TeamFlag id={c.country} />}
    <span>{bilingual && !zh ? c.shortName || c.name : label}{bilingual && zh && zhName && label !== zhName && <span className="opp-zh"> {t(zhName, zhName)}</span>}</span>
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
  const cls = 'finish-' + finishTier(row);
  const body = <span className={'result-pill ' + cls}>{text}</span>;
  return link ? <Link href={racePath(row)} className="score">{body}</Link> : body;
}

export function MoreButton({ open, total, noun, onClick, className = '' }) {
  const { t } = useLocale();
  return <button type="button" className={'button secondary show-more ' + className} aria-expanded={open} onClick={onClick}>
    {open ? t('Show fewer', '收起') : t(`Show all ${total}`, `展开全部 ${total} ${noun ?? '条'}`)}<ChevronDown size={14} aria-hidden="true" />
  </button>;
}

export function ShowMore({ items, first = 5, className = 'period-entries', noun, children }) {
  const [open, setOpen] = useState(false);
  const shown = open ? items : items.slice(0, first);
  return <>
    <ul className={className}>{shown.map(children)}</ul>
    {items.length > first && <MoreButton open={open} total={items.length} noun={noun} onClick={() => setOpen(value => !value)} />}
  </>;
}

export function Explain({ title, children }) {
  return <details className="explain"><summary>{title}<ChevronDown size={14} aria-hidden="true" /></summary><div>{children}</div></details>;
}

export function Notice({ children, className = '' }) {
  return <div className={'notice ' + className}>{children}</div>;
}

export function SelectedNote({ kind = 'races' }) {
  const { t } = useLocale();
  return <p className="meta scope-note">
    {kind === 'wins'
      ? t(`Full victory archive · ${wins.length} Grand Prix wins`, `已收录全部 ${wins.length} 场 F1 分站冠军`)
      : t(`Full Formula One archive · ${races.length} starts (2007–2026)`, `已收录 2007–2026 年全部 ${races.length} 场 F1 大奖赛`)} · <Link href="/data/coverage">{t('Coverage', '收录情况')}</Link>
  </p>;
}

export function Empty({ title, children, action }) {
  const { t } = useLocale();
  return <div className="empty"><h2>{title ?? t('No records found', '没有符合条件的记录')}</h2>{children && <p>{children}</p>}{action}</div>;
}

export function Segment({ label, items, value, onChange }) {
  const keys = items.map(([key]) => key);
  const droplet = useLiquidDroplet({
    keys,
    activeKey: value,
    onSelect: onChange,
    deps: [items.length, label],
  });
  return <div ref={droplet.containerRef} className={'segment has-droplet' + (droplet.isScrubbing ? ' is-scrubbing' : '')}
    role="group" aria-label={label} {...droplet.handlers}>
    <div className={droplet.dropletClassName} style={droplet.dropletStyle} aria-hidden="true" />
    {items.map(([key, name]) =>
      <button key={key} ref={droplet.setItemRef(key)} type="button"
        className={droplet.highlightedKey === key ? 'is-highlighted' : undefined}
        aria-pressed={value === key}
        onClick={() => { if (droplet.suppressNextClickRef.current) return; onChange(key); }}>
        {name}
      </button>
    )}
  </div>;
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

export function Rows({ rows, columns, sort, onSort, id = 'ledger', caption, compact, rowClass, mobile, mobileFirst = Infinity, onSelect, onHover, selectedId }) {
  const { t } = useLocale();
  const [allMobile, setAllMobile] = useState(false);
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
    {mobile && <ul className="compact-list">{(allMobile ? rows : rows.slice(0, mobileFirst)).map(row => <li key={row.id} data-row-id={row.id} className={(rowClass?.(row) ?? '') + (selectedId === row.id ? ' selected-row' : '')}>{mobile(row)}</li>)}</ul>}
    {mobile && rows.length > mobileFirst && <MoreButton className="mobile-only" open={allMobile} total={rows.length} onClick={() => setAllMobile(value => !value)} />}
  </div>;
}

export function Pager({ info, setParams }) {
  const { t } = useLocale();
  if (info.count <= 10) return null;
  return <div className="pagination"><span>{info.start + 1}–{info.start + info.rows.length} / {info.count}</span>
    {info.max > 1 && <div className="tools">
      <button className="icon-button" aria-label={t('Previous page', '上一页')} disabled={info.page <= 1} onClick={() => setParams({ page: info.page - 1 })}><ArrowLeft size={16} /></button>
      <span>{info.page} / {info.max}</span>
      <button className="icon-button" aria-label={t('Next page', '下一页')} disabled={info.page >= info.max} onClick={() => setParams({ page: info.page + 1 })}><ArrowRight size={16} /></button>
    </div>}<label>{t('Rows', '每页行数')} <select aria-label={t('Rows per page', '每页行数')} onChange={event => setParams({ per: event.target.value, page: null })} value={info.per}>{[10, 25, 50, 100].map(n => <option key={n}>{n}</option>)}</select></label></div>;
}

export function SortControl({ columns, order, onChange }) {
  const { t } = useLocale();
  const current = order.split(',')[0];
  const Icon = current.startsWith('-') ? ArrowDownWideNarrow : ArrowUpNarrowWide;
  const timeKey = columns.some(column => column.key === 'date') ? 'date' : 'season';
  const choices = columns.filter(column => column.value).flatMap(({ key, label }) => {
    if (key === timeKey) {
      return [['-' + key, t('Newest first', '最新在前')], [key, t('Oldest first', '最早在前')]];
    }
    if (key === 'number') return [['-number', t('Highest first', '编号倒序')], ['number', t('Lowest first', '编号正序')]];
    return [['-' + key, label + ' ↓'], [key, label + ' ↑']];
  });
  const selectedLabel = choices.find(([key]) => key === current)?.[1]?.replace(/ [↑↓]$/, '');
  return <label className="mobile-sort-control">
    <Icon size={16} aria-hidden="true" />
    <span aria-hidden="true">{selectedLabel || t('Sort', '排序')}</span>
    <ChevronDown size={14} aria-hidden="true" />
    <select aria-label={t('Sort', '排序')} value={current} onChange={event => onChange(event.target.value)}>
      {choices.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
    </select>
  </label>;
}

export function SortedRows({ data, columns, defaultSort, caption, rowClass, mobile, extra, countLabel, preference = '', ...events }) {
  const { t } = useLocale();
  const { params, setParams } = useRoute();
  const tools = useRef(null);
  const sortCols = Object.fromEntries(columns.filter(col => col.value).map(col => [col.key, col.value]));
  const requested = params.get('sort')?.split(',').filter(key => Object.hasOwn(sortCols, key.replace(/^-/, '')));
  const order = requested?.join(',') || defaultSort;
  const rows = sortRows(data, order, sortCols);
  const info = paginate(rows, params);
  const activeColumns = columns.filter(col => !col.optional || selected(params, 'columns').includes(col.key));
  function turnPage(changes) {
    setParams(changes);
    requestAnimationFrame(() => {
      const bar = tools.current;
      if (!bar) return;
      const table = bar.nextElementSibling?.querySelector('.table-wrap');
      if (table) table.scrollTop = 0;
      bar.focus({ preventScroll: true });
      bar.scrollIntoView({ block: 'start' });
    });
  }
  return <>
    <div ref={tools} className={'tools list-tools' + (mobile ? ' has-cards' : '')} tabIndex={-1} role="group" aria-label={caption}>
      {countLabel && <strong className="result-count" aria-live="polite">{countLabel}</strong>}
      {data.length > 1 && <SortControl columns={columns} order={order} onChange={sort => setParams({ sort, page: null })} />}
      <details className="menu table-display">
        <summary>{t('Table settings', '表格设置')} <ChevronDown size={14} aria-hidden="true" /></summary>
        <div className="popup">
          <Select label={t('Density', '表格行距')} value={params.get('density') || 'default'} choices={[[ 'default', t('Comfortable', '标准')], ['compact', t('Compact', '紧凑')]]} onChange={density => setParams({ density: density === 'default' ? null : density })} />
          {preference && columns.filter(col => col.optional).map(col => <label key={col.key}><input type="checkbox" checked={activeColumns.includes(col)} onChange={event => setParams({ columns: event.target.checked ? [...selected(params, 'columns'), col.key] : selected(params, 'columns').filter(key => key !== col.key) })} />{col.label}</label>)}
        </div>
      </details>
      {extra}
    </div>
    <Rows rows={info.rows} columns={activeColumns} sort={order} onSort={sort => setParams({ sort, page: null })} caption={caption} rowClass={rowClass} mobile={mobile} compact={params.get('density') === 'compact'} {...events} />
    <Pager info={info} setParams={turnPage} />
  </>;
}

export const gridBandChoices = t => [
  ['pole', t('Pole (P1)', '杆位起步 (P1)')],
  ['front', t('Front row (P2)', '头排起步 (P2)')],
  ['top5', t('P3–P5', '第 3–5 位起步')],
  ['mid', t('P6–P10', '第 6–10 位起步')],
  ['back', t('P11+ / Pit lane', '第 11 位及以后 / 维修区')]
];

function computeRaceFacetCounts(data, params, groups, winsMode, predicate) {
  const counts = {};
  let shared = null;
  for (const key of groups) {
    let subset;
    if (params.has(key)) {
      const variant = new URLSearchParams(params);
      variant.delete(key);
      subset = data.filter(row => predicate(row, variant));
    } else {
      if (!shared) shared = data.filter(row => predicate(row, params));
      subset = shared;
    }
    const map = new Map();
    for (const row of subset) {
      const race = winsMode ? byRace[row.race] : row;
      if (!race) continue;
      let vals = [];
      switch (key) {
        case 'team': vals = [race.team]; break;
        case 'season': vals = [race.season]; break;
        case 'circuit': vals = [race.circuit]; break;
        case 'tier': vals = resultTiers(race); break;
        case 'pole': vals = [race.pole ? '1' : '0']; break;
        case 'fl': vals = [race.fastestLap ? '1' : '0']; break;
        case 'sprint':
          if (hasSprint(race)) vals.push('1');
          if (race.sprintPosition === 1) vals.push('win');
          if (race.sprintPoints > 0) vals.push('points');
          break;
        case 'milestone': vals = [milestoneRaces.has(race.id) ? '1' : '0']; break;
        case 'gridBand': vals = [gridBand(race.grid)]; break;
        case 'chelem': vals = [(race.grandChelem || row.grandChelem) ? '1' : '0']; break;
        default: vals = [race[key]];
      }
      for (const v of new Set(vals.filter(Boolean))) {
        map.set(String(v), (map.get(String(v)) || 0) + 1);
      }
    }
    counts[key] = map;
  }
  return counts;
}

function CircuitOptions({ options, renderOption }) {
  const { t } = useLocale();
  const [query, setQuery] = useState('');
  const term = normalise(query);
  const filtered = term ? options.filter(([id, label]) =>
    matchesTokens(normalise([label, circuitText(circuits[id])].join(' ')), term)) : options;
  return <>
    <input type="search" className="filter-search" aria-label={t('Find a circuit', '搜索赛道')}
      placeholder={t('Find a circuit', '搜索赛道')} value={query} onChange={event => setQuery(event.target.value)} />
    <div className="filter-options">
      {filtered.map(renderOption)}
      {!filtered.length && <p className="meta" role="status">{t('No matching circuits', '未找到赛道')}</p>}
    </div>
  </>;
}

export function FilterRail({ values, setValues, data, predicate, winsMode = false, lab = false, title, specialised = [], hide = [], quickTeam = false }) {
  const { t, zh, hant, teamName } = useLocale();
  const keys = winsMode ? winFilters : raceFilters;
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(new URLSearchParams());
  const id = useId();
  const raceRows = winsMode ? data.map(row => byRace[row.race]).filter(Boolean) : data;
  const options = {
    team: Object.keys(teams).map(key => [key, teamName(key)]),
    season: [...new Set(raceRows.map(row => row.season))].sort().reverse().map(value => [String(value), String(value)]),
    circuit: Object.values(circuits).map(c => [c.id, zh ? (circuitLabel(c.name, true, hant) || c.shortName || c.name) : (c.shortName || c.name)]).sort((a, b) => a[1].localeCompare(b[1])),
    tier: Object.entries(finishTiers).map(([k, v]) => [k, t(v)]),
    pole: [['1', t('Official pole', '官方杆位')], ['0', t('Non-pole', '非杆位')]],
    fl: [['1', t('Fastest lap', '最快圈速')], ['0', t('No fastest lap', '无最快圈速')]],
    sprint: [['1', t('Sprint weekend', '冲刺赛周末')], ['win', t('Sprint win', '冲刺赛冠军')], ['points', t('Sprint points', '冲刺赛得分')]],
    milestone: [['1', t('Milestone race / win', '里程碑节点')]],
    gridBand: gridBandChoices(t),
    chelem: [['1', t('Grand Chelem', '大满贯')]]
  };
  const labels = {
    team: t('Constructor', '车队'), season: t('Season', '赛季'), circuit: t('Circuit', '赛道'),
    tier: t('Grand Prix result', '正赛结果'), pole: t('Pole', '杆位'),
    fl: t('Fastest lap', '最快圈速'), sprint: t('Sprint', '冲刺赛'), milestone: t('Milestones', '里程碑'),
    gridBand: t('Starting grid', '发车顺位'), chelem: t('Grand Chelem', '大满贯')
  };
  const groups = ['team', 'season', 'tier', 'circuit', 'pole', 'fl', 'sprint', 'milestone', ...(winsMode ? ['gridBand', 'chelem'] : [])].filter(key => !hide.includes(key));
  const clear = Object.fromEntries(keys.map(key => [key, null]));
  const apply = changes => setValues({ ...changes, page: null });
  const showTitle = title || t('Filters', '筛选');
  const active = keys.filter(key => values.get(key) && (lab || key !== 'q') &&
    !(quickTeam && (key === 'team' && teams[values.get('team')] || key === 'season' && !values.get('season').includes(',')))).length;
  const common = groups.filter(key => ['team', 'season', 'tier', 'circuit'].includes(key));
  const advanced = groups.filter(key => !common.includes(key));
  const groupSig = groups.join(',');

  const mainCounts = useMemo(
    () => computeRaceFacetCounts(data, values, groups, winsMode, predicate),
    [data, values.toString(), groupSig, winsMode, predicate]
  );
  const draftCounts = useMemo(
    () => open ? computeRaceFacetCounts(data, draft, groups, winsMode, predicate) : null,
    [open, data, draft.toString(), groupSig, winsMode, predicate]
  );

  function groupControls(items, params, change, countsByGroup) {
    return items.map(key => {
      const counts = countsByGroup?.[key];
      const chosenSet = new Set(selected(params, key));
      function option([value, label]) {
        const isChecked = chosenSet.has(value);
        const count = counts?.get(String(value)) ?? 0;
        return <label key={value} className={count === 0 && !isChecked ? 'option-zero' : undefined}>
          <input type="checkbox" checked={isChecked}
            onChange={() => change({ [key]: isChecked ? [...chosenSet].filter(item => item !== value) : [...chosenSet, value] })} />
          <span>{label}</span><small>{count}</small>
        </label>;
      }
      return <details className="filter-group" key={key} open={key === 'team' || (lab && key === 'season') || params.has(key) ? true : undefined}>
        <summary>{labels[key]} {chosenSet.size > 0 && <span className="num">{chosenSet.size}</span>}<ChevronDown size={16} aria-hidden="true" /></summary>
        {key === 'circuit' ? <CircuitOptions options={options[key]} renderOption={option} /> :
          <div className="filter-options">{options[key].map(option)}</div>}
      </details>;
    });
  }

  function form(params, change, countsByGroup, inSheet = false) {
    return <>
      {!inSheet && <div className="filter-head"><strong>{showTitle}</strong><button className="text-button" onClick={() => change(clear)}>{t('Reset', '重置')}</button></div>}
      {typeof specialised === 'function' ? specialised(params, change) : specialised}
      {groupControls(common, params, change, countsByGroup)}
      <details className="filter-advanced" open={[...advanced, 'from', 'to'].some(key => params.has(key)) ? true : undefined}>
        <summary>{t('More filters', '更多筛选')}<ChevronDown size={14} aria-hidden="true" /></summary>
        {groupControls(advanced, params, change, countsByGroup)}
        <div className="date-filters">
          <Field label={t('From', '起始日期')} type="date" value={params.get('from') || ''} onChange={e => change({ from: e.target.value })} />
          <Field label={t('To', '结束日期')} type="date" value={params.get('to') || ''} onChange={e => change({ to: e.target.value })} />
        </div>
        <p className="meta">{t('Options within a group are combined with OR.', '同组可多选，满足任一条件即显示。')}</p>
      </details>
    </>;
  }

  return <>
    <aside id={id} className={'filter-rail ' + (lab ? 'lab-rail' : '')} aria-label={showTitle}>{form(values, apply, mainCounts)}</aside>
    <div className="filter-compact"><button className="button secondary" aria-haspopup="dialog" onClick={() => { setDraft(new URLSearchParams(values)); setOpen(true); }}><SlidersHorizontal size={16} aria-hidden="true" /> <span className="filter-title">{showTitle}</span>{active > 0 && <span className="filter-count">{active}</span>}</button></div>
    <Dialog open={open} close={() => setOpen(false)} title={showTitle} className="sheet">
      {open && form(draft, changes => setDraft(previous => {
        const next = new URLSearchParams(previous);
        Object.entries(changes).forEach(([key, value]) => {
          if (value == null || String(value) === '') next.delete(key);
          else next.set(key, String(value));
        });
        return next;
      }), draftCounts, true)}
      <div className="sheet-end">
        <button className="text-button" onClick={() => setDraft(new URLSearchParams())}>{t('Reset', '重置')}</button>
        <button className="button primary" onClick={() => { apply(Object.fromEntries(keys.map(key => [key, draft.get(key)]))); setOpen(false); }}>
        {t('Show', '显示')} {data.filter(row => predicate(row, draft)).length} {t('results', '条结果')}</button></div>
    </Dialog>
  </>;
}

export function ActiveFilters({ values, setValues, count, noun, keys = raceFilters, inlineSearch = false, quickTeam = false }) {
  const { t, zh, hant, date, teamName } = useLocale();
  const { restored } = useRoute();
  const formats = {
    'min-starts': key => t('Starts ≥ ', '发车 ≥ ') + key,
    team: key => teamName(key),
    circuit: key => zh ? (circuitLabel(circuits[key]?.name, true, hant) || circuits[key]?.shortName || key) : (circuits[key]?.shortName || circuits[key]?.name || key),
    season: seasonLabel,
    tier: key => finishTiers[key] ? t(finishTiers[key]) : key,
    pole: key => key === '1' ? t('Pole', '杆位') : t('Non-pole', '非杆位'),
    fl: key => key === '1' ? t('Fastest lap', '最快圈速') : t('No fastest lap', '无最快圈速'),
    sprint: key => key === 'win' ? t('Sprint win', '冲刺赛冠军') : key === 'points' ? t('Sprint points', '冲刺赛得分') : t('Sprint weekend', '冲刺赛周末'),
    milestone: () => t('Milestone', '里程碑'),
    gridBand: key => gridBandChoices(t).find(([k]) => k === key)?.[1] || key,
    chelem: () => t('Grand Chelem', '大满贯'),
    from: key => t('From', '自') + ' ' + date(key, true),
    to: key => t('To', '至') + ' ' + date(key, true)
  };
  const active = keys.flatMap(key => {
    if (quickTeam && key === 'team' && teams[values.get(key)]) return [];
    if (quickTeam && key === 'season' && !values.get(key)?.includes(',')) return [];
    if (key === 'q') return !inlineSearch && values.get(key) ? [[key, values.get(key)]] : [];
    return selected(values, key).map(value => [key, value]);
  });
  if (!active.length && count == null) return null;
  const clear = () => setValues({ ...Object.fromEntries(keys.map(key => [key, null])), page: null });
  return <div className="active-filters">
    {count != null && <strong aria-live="polite">{count} {noun}</strong>}
    {restored && active.length > 0 && <span className="meta">{t('Restored', '已恢复')}</span>}
    {active.map(([key, value]) => <button key={key + value} className="chip" aria-label={t('Remove ', '移除 ') + (formats[key]?.(value) ?? value)} onClick={() => setValues({ [key]: key === 'q' ? null : selected(values, key).filter(item => item !== value), page: null })}>{formats[key]?.(value) ?? value}<X aria-hidden="true" size={14} /></button>)}
    {(active.length > 1 || (active.length > 0 && inlineSearch && values.has('q'))) && <button className="text-button" onClick={clear}>{t('Clear all', '清除全部')}</button>}
  </div>;
}

const recordByRace = new Map(records.filter(r => r.race).map(r => [r.race, r]));
const milestoneWinByRace = new Map(wins.filter(w => w.milestone).map(w => [w.race, w]));
export function raceMilestoneLabel(raceId, t) {
  const rec = recordByRace.get(raceId);
  if (rec) return t(rec.title);
  const w = milestoneWinByRace.get(raceId);
  if (w) return t(`Career win No. ${w.number}`, `生涯第 ${w.number} 胜`);
  return null;
}

export function RaceRow({ row }) {
  const { t, zh, date, hant, teamName } = useLocale();
  const delta = gridChange(row);
  const milestone = raceMilestoneLabel(row.id, t);
  const posText = raceOutcome(row, t);
  const resCls = 'finish-' + finishTier(row);
  return <Link className="match-card" href={racePath(row)}>
    <span className="match-card-meta">
      <b className="round-code">{roundCode(row)}</b> {date(row.date, true)} · {teamName(row.team)} · {row.chassis}
    </span>
    <span className="fixture-teams">
      <span className="fixture-team driver-team">
        <TeamFlag id={row.country} />
        <span>{gpLabel(row.gp, zh, hant)}</span>
      </span>
      <span className="meta">
        {t('Qualifying', '排位')} {row.qualifying == null ? '—' : 'P' + row.qualifying} · {t('Grid', '发车')} {gridDisplay(row.grid, t)}
      </span>
    </span>
    <span className="match-card-scores">
      <strong className={'driver-score ' + resCls}>
        {!!delta && <span className="grid-change" aria-label={t('Positions gained ', '净升位 ') + delta}>{delta > 0 ? '↑' : '↓'}{Math.abs(delta)}</span>}
        <span className="sr-only">{t('Finish', '完赛名次')} </span>{posText}
      </strong>
      <small>{hasSprint(row) && t('Total ', '周末 ')}{pointsLabel(row.points)} {t('pts', '分')}</small>
    </span>
    <ChevronRight size={16} className="match-card-arrow" aria-hidden="true" />
    {(row.pole || row.fastestLap || row.grandChelem || hasSprint(row) || milestone) && <span className="match-card-foot">
      {hasSprint(row) && <span>{t('Sprint', '冲刺赛')} P{row.sprintPosition} · {pointsLabel(row.sprintPoints)} {t('pts', '分')}</span>}
      {row.pole && <span className="comp">{t('Pole', '杆位')}</span>}
      {row.fastestLap && <span className="comp">{t('FL', '最快圈')}</span>}
      {row.grandChelem && <span className="milestone-tag"><span aria-hidden="true">◆</span> {t('Grand Chelem', '大满贯')}</span>}
      {!row.grandChelem && milestone && <span className="milestone-tag"><span aria-hidden="true">◆</span> {milestone}</span>}
    </span>}
  </Link>;
}

export function WinRow({ win }) {
  const { t, zh, date, hant, teamName } = useLocale();
  const row = byRace[win.race];
  if (!row) return null;
  const c = circuits[row.circuit];
  const milestone = win.milestone ? (raceMilestoneLabel(row.id, t) || t(`Win No. ${win.number}`, `生涯第 ${win.number} 胜`)) : null;
  return <Link className="goal-card" href={winPath(win)}>
    <span className="goal-card-body">
      <span className="goal-card-head">
        <span className="catalogue goal-card-no">{winLabel(win.number)}</span>
        <span className="goal-card-opp">
          <TeamFlag id={row.country} />
          <strong>{gpLabel(row.gp, zh, hant)}</strong>
        </span>
        {win.margin && <span className="goal-card-score num"><span className="sr-only">{t('Margin', '领先优势')} </span>{win.margin}</span>}
      </span>
      <small className="goal-card-meta">
        {[row.season + ' ' + roundCode(row), teamName(row.team), circuitLabel(c?.name, zh, hant)].filter(Boolean).join(' · ')}
      </small>
      <small className="goal-card-ground">
        <span>{row.pole ? t('From pole', '杆位发车') : t('Grid ', '起步 ') + gridDisplay(row.grid, t)}{row.fastestLap ? ' · ' + t('Fastest lap', '最快圈速') : ''}{win.p2Driver ? ' · P2 ' + win.p2Driver : ''}</span>
        {win.grandChelem && <span className="milestone-tag"><span aria-hidden="true">◆</span> {t('Grand Chelem', '大满贯')}</span>}
        {!win.grandChelem && milestone && <span className="milestone-tag"><span aria-hidden="true">◆</span> {milestone}</span>}
      </small>
    </span>
    <ChevronRight size={16} aria-hidden="true" />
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
      if (event.altKey || event.metaKey || event.ctrlKey || event.defaultPrevented || document.querySelector('dialog[open]') || event.target.closest('button, a, input, select, [data-roving]')) return;
      const row = event.key === 'ArrowLeft' ? previous : event.key === 'ArrowRight' ? next : null;
      if (row) navigate(path(row));
    };
    window.addEventListener('keydown', keyboard);
    return () => window.removeEventListener('keydown', keyboard);
  }, [active, navigate, next, path, previous]);
  return <nav className="prev-next" aria-label={t('Adjacent entries', '上一条和下一条')}>
    {previous && <Link href={path(previous)}><ArrowLeft size={16} /> {label(previous)}</Link>}
    {next && <Link className="is-next" href={path(next)}>{label(next)} <ArrowRight size={16} /></Link>}
  </nav>;
}

export const raceExport = row => ({
  race_id: row.id, code: row.code, date: row.date, season: row.season, round: row.round,
  grand_prix: row.gp, circuit: circuits[row.circuit]?.name || row.circuit, constructor: teams[row.team]?.name || row.team,
  chassis: row.chassis, grid: row.grid, qualifying: row.qualifying, position: row.positionText, positions_gained: gridChange(row),
  status: row.status, dnf: row.dnf, gp_points: row.gpPoints, points: row.points, pole: row.pole ? 1 : 0, podium: row.podium ? 1 : 0,
  win: row.win ? 1 : 0, fastest_lap: row.fastestLap ? 1 : 0, sprint_grid: row.sprintGrid, sprint_pos: row.sprintPosition, sprint_pts: row.sprintPoints,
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
    const bg = style.getPropertyValue('--surface-page').trim() || '#F5F5F3';
    const ink = style.getPropertyValue('--color-text-primary').trim() || '#161616';
    const sub = style.getPropertyValue('--color-text-secondary').trim() || '#50504C';
    const grid = style.getPropertyValue('--chart-grid').trim() || '#E3E3DE';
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
    <summary><Download size={16} aria-hidden="true" /> {t('Export', '导出')} <ChevronDown size={14} aria-hidden="true" /></summary>
    <div className="popup">
      {chart && <>
        <button type="button" onClick={e => { exportPng(); closeMenu(e); }}>{t('PNG (chart)', '图片（PNG）')}</button>
        <button type="button" onClick={e => { exportSvg(); closeMenu(e); }}>{t('SVG (chart)', '矢量图（SVG）')}</button>
      </>}
      <button type="button" onClick={e => { save(new Blob([csv(rows, location.search, asOf)], { type: 'text/csv;charset=utf-8' }), 'csv'); closeMenu(e); }}>{t('CSV (current selection)', '表格（CSV）· 当前结果')}</button>
      {fullRows && <button type="button" onClick={e => { save(new Blob([csv(fullRows, location.search, asOf)], { type: 'text/csv;charset=utf-8' }), 'csv'); closeMenu(e); }}>{t('CSV (full query)', '表格（CSV）· 全部结果')}</button>}
      <button type="button" onClick={e => { save(new Blob([JSON.stringify(rows, null, 2)], { type: 'application/json' }), 'json'); closeMenu(e); }}>JSON</button>
      <button type="button" onClick={e => { navigator.clipboard?.writeText(location.href); setNotice(t('Copied', '已复制')); closeMenu(e); }}>{notice || t('Copy link', '复制当前链接')}</button>
    </div>
  </details>;
}
