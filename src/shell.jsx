import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, ChartColumn, ChevronDown, ClipboardList, Compass, Flag, House, Menu, Search, Settings, SunMoon, Trophy } from 'lucide-react';
import { byRace, circuits, honours, races, records, reviewed, seasonStats, teams, wins } from './archive.js';
import { currentRelease } from './changelog.js';
import { hasSeenGuide, markGuideSeen, SiteGuide } from './guide.jsx';
import { gpLabel, seasonLabel, useLocale, winLabel } from './locale.jsx';
import { circuitPath, racePath, raceText, scoped, searchTerm, seasonPath, winPath } from './model.js';
import { Link, useRoute } from './router.jsx';
import { Dialog, Segment } from './ui.jsx';

const localeOptions = [
  ['zh-CN', '简体中文', '简', 'zh-CN'],
  ['zh-TW', '繁體中文', '繁', 'zh-TW'],
  ['en-GB', 'English', 'EN', 'en']
];

const pages = {
  '/': ['Overview', '首页'],
  '/journey': ['The Road Here', '来时路'],
  '/timeline': ['Timeline', '时间线'],
  '/races': ['Races', '比赛'],
  '/wins': ['Wins', '胜场'],
  '/career': ['Constructors', '车队生涯'],
  '/career/mclaren': ['McLaren', 'McLaren'],
  '/career/mercedes': ['Mercedes', 'Mercedes'],
  '/career/ferrari': ['Ferrari', 'Ferrari'],
  '/seasons': ['Seasons', '赛季'],
  '/seasons/compare': ['Season comparison', '赛季比较'],
  '/circuits': ['Circuits', '赛道'],
  '/lab': ['Analytics Lab', '分析平台'],
  '/records': ['Records & milestones', '纪录与成就墙'],
  '/honours': ['Honours', '荣誉'],
  '/data': ['Data', '数据'],
  '/data/coverage': ['Coverage', '覆盖范围'],
  '/data/sources': ['Sources', '来源'],
  '/data/issues': ['Conflicts & gaps', '差异与缺漏'],
  '/data/changelog': ['Changelog', '更新记录'],
  '/data/methodology': ['Methodology', '统计口径'],
  '/about': ['About', '关于']
};

const navigation = [
  [['Archive', '档案'], ['/', '/journey', '/timeline', '/races', '/wins']],
  [['Constructors', '车队时期'], ['/career', '/career/mclaren', '/career/mercedes', '/career/ferrari']],
  [['Analysis', '分析'], ['/seasons', '/seasons/compare', '/circuits', '/lab']],
  [['Legacy', '成就'], ['/records', '/honours']],
  [['Data', '数据'], ['/data', '/data/coverage', '/data/sources', '/data/issues', '/data/changelog', '/data/methodology', '/about']]
];

const shortcuts = { o: '/', j: '/journey', t: '/timeline', m: '/races', w: '/wins', s: '/seasons', c: '/circuits', l: '/lab', r: '/records', h: '/honours', d: '/data' };
const isActive = (path, href) => path === href || (href !== '/' && path.startsWith(href + '/'));
const primaryPages = ['/journey', '/honours', '/races', '/wins', '/seasons', '/lab'];
const secondaryPages = ['/records', '/timeline', '/career', '/circuits', '/data'];
const parentPages = ['/races', '/wins', '/seasons', '/circuits', '/career', '/records', '/data'];
const descriptions = {
  '/seasons': ['Season standings, points and teammate comparison', '赛季积分榜、统计与队友对比'],
  '/seasons/compare': ['Compare up to three seasons side by side', '并排比较最多三个赛季'],
  '/circuits': ['Circuit-by-circuit record across the F1 calendar', '查阅每条 F1 赛道的出战与胜率记录'],
  '/lab': ['Build custom F1 telemetry queries, charts and exports', '自定义查询、绘图与导出']
};
const brand = 'Lewis Hamilton Career Archive';
export { brand, pages };

function searchIndex(t, date, zh, hant) {
  const result = [];
  const put = (group, href, label, terms = '', detail) => result.push({ href, label, group: t(group), detail, terms: searchTerm(label + ' ' + terms) });
  Object.entries(pages).forEach(([href, name]) => put(['Pages', '页面'], href, t(name), name.join(' ') + ' ' + (descriptions[href] || []).join(' ')));
  Object.values(circuits).forEach(c => put(['Circuits', '赛道'], circuitPath(c.id), c.name, `${c.shortName || ''} ${c.zhName || ''} ${c.country || ''}`, c.locality));
  races.forEach(row => put(['Races', '比赛'], racePath(row), `${row.season} ${gpLabel(row.gp, zh, hant)}`, raceText(row), `${date(row.date, true)} · ${teams[row.team]?.name}`));
  wins.forEach(win => {
    const row = byRace[win.race];
    if (!row) return;
    put(['Wins', '胜场'], winPath(win), `${winLabel(win.number)} · ${row.season} ${gpLabel(row.gp, zh, hant)}`, raceText(row) + ' win ' + win.number, date(row.date, true));
  });
  [...new Set([...seasonStats, ...races].map(row => row.season))].forEach(id => put(['Seasons', '赛季'], seasonPath(id), seasonLabel(id), id));
  records.forEach(row => put(['Records', '纪录'], '/records/' + row.id, t(row.title), row.title.join(' '), date(row.date, true)));
  honours.forEach(row => put(['Honours', '荣誉'], '/honours#' + row.id, t(row.title, row.zhTitle || row.title), row.season + ' ' + row.title, seasonLabel(row.season)));
  return result;
}

function similar(text, word) {
  if (text.length < 4) return false;
  return text.split(' ').some(token => {
    if (Math.abs(token.length - word.length) > 1) return false;
    let left = 0;
    while (left < token.length && token[left] === word[left]) left++;
    if (token.length === word.length) return token.slice(left + 1) === word.slice(left + 1);
    return token.length > word.length ? token.slice(left + 1) === word.slice(left) : token.slice(left) === word.slice(left + 1);
  });
}

function searchHits(index, query, t) {
  const term = searchTerm(query);
  if (!term) return index.filter(row => row.group === t('Pages', '页面')).slice(0, 7);
  const winNum = term.match(/^(?:#|win\s*|no\.?\s*)(\d{1,3})$|^(\d{1,3})(?:st|nd|rd|th)$/);
  const season = term.match(/^(20(?:0[7-9]|1\d|2[0-6]))$/);
  const group = t('Direct jump', '直达');
  if (winNum && Number(winNum[1] || winNum[2]) > 0) {
    const number = Number(winNum[1] || winNum[2]);
    const row = index.find(item => item.href === '/wins/' + number);
    if (row) return [row];
    return [{ href: '/wins/' + number, label: winLabel(number), detail: t('Check the victory catalogue', '查询分站胜场编号'), group }];
  }
  const matches = index.filter(row => row.terms.includes(term));
  if (season) {
    const sRow = index.find(item => item.href === seasonPath(season[1]));
    if (sRow) matches.unshift(sRow);
    matches.unshift({ href: '/lab?season=' + season[1], label: t('In Analytics Lab', '在分析平台查看') + ' · ' + season[1], group });
  }
  return (matches.length ? matches : index.filter(row => term.split(' ').every(word => row.terms.includes(word) || similar(row.terms, word)))).slice(0, 12);
}

export function Shell({ children, theme, cycleTheme, setLocale }) {
  const { t, zh, hant, date, lang } = useLocale();
  const { path, params, navigate, hrefFor, origin } = useRoute();
  const [showGuide, setShowGuide] = useState(() => !hasSeenGuide());
  const [settings, setSettings] = useState(false);
  const [search, setSearch] = useState(false);
  const [menu, setMenu] = useState(false);
  const [help, setHelp] = useState(false);
  const [query, setQuery] = useState(path === '/' ? params.get('q') || '' : '');
  const searchInput = useRef(null);
  const linkList = useRef(null);
  const header = useRef(null);
  const prefix = useRef(0);
  const index = useMemo(() => searchIndex(t, date, zh, hant), [lang]);
  const hits = useMemo(() => searchHits(index, query, t), [index, query, lang]);
  const themeNames = { light: t('Light', '浅色'), dark: t('Dark', '深色'), system: t('System', '跟随系统') };
  const themeLabel = t('Theme · ', '主题 · ') + themeNames[theme];
  const openSearch = () => { setMenu(false); setSearch(true); };
  const openSettings = () => { setMenu(false); setSettings(true); };
  function closeGuide() {
    markGuideSeen();
    setShowGuide(false);
  }
  function go(event) {
    const links = Array.from(linkList.current?.querySelectorAll('a') || []);
    const active = links.indexOf(document.activeElement);
    if (['ArrowDown', 'ArrowUp'].includes(event.key) && links.length) {
      event.preventDefault();
      const next = active === -1 && event.key === 'ArrowUp' ? links.length - 1 : (active + (event.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length;
      links[next].focus();
    }
    if (event.key === 'Enter' && hits.length) {
      const hit = hits[active >= 0 ? active : 0];
      event.preventDefault();
      if (event.metaKey || event.ctrlKey) window.open(hrefFor(hit.href), '_blank', 'noopener');
      else { setSearch(false); navigate(hit.href); }
    }
  }
  useEffect(() => {
    header.current?.querySelectorAll('details[open]').forEach(item => item.removeAttribute('open'));
    setMenu(false);
  }, [path]);
  useEffect(() => {
    const keyboard = event => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (!document.querySelector('dialog[open]')) openSearch();
        return;
      }
      if (event.key === 'Escape') {
        if (document.querySelector('dialog[open]')) return;
        const menus = [...document.querySelectorAll('details.menu[open]')];
        const focusedMenu = menus.find(item => item.contains(document.activeElement)) ?? menus.at(-1);
        if (focusedMenu) {
          event.preventDefault();
          menus.forEach(item => { item.open = false; });
          focusedMenu.querySelector('summary')?.focus();
        }
        return;
      }
      if (document.querySelector('dialog[open]') || event.target.closest('input,textarea,select,[contenteditable=true]') || event.altKey || event.metaKey || event.ctrlKey) return;
      if (event.key === '/') { event.preventDefault(); openSearch(); }
      else if (event.key === '?') { event.preventDefault(); setHelp(true); }
      else if (event.key === 'T' && event.shiftKey) cycleTheme();
      else if (Date.now() - prefix.current < 1000 && shortcuts[event.key]) { prefix.current = 0; navigate(shortcuts[event.key], { restore: true }); }
      else if (event.key === 'g') prefix.current = Date.now();
    };
    const outside = event => {
      document.querySelectorAll('details.menu[open]').forEach(item => { if (!item.contains(event.target)) item.open = false; });
    };
    document.addEventListener('keydown', keyboard);
    document.addEventListener('click', outside);
    return () => { document.removeEventListener('keydown', keyboard); document.removeEventListener('click', outside); };
  }, [navigate, cycleTheme]);
  useEffect(() => {
    if (!showGuide && path === '/' && params.has('q')) { setQuery(params.get('q')); setSearch(true); }
  }, [showGuide, path, params.get('q')]);

  const links = (href, close) => <Link lang={href.startsWith('/career/') ? 'en' : undefined}
    href={href} restore aria-current={path === href ? 'page' : undefined} onClick={close}>{t(pages[href])}</Link>;
  const parent = parentPages.find(section => path.startsWith(section + '/'));
  const showReturn = parent && !path.startsWith('/data/');
  const backName = pages[origin?.path || parent];
  const backText = backName
    ? (zh
        ? (/^[A-Za-z]/.test(t(backName)) ? t('Back to ', '返回 ') + t(backName) : t('Back to ', '返回') + t(backName))
        : 'Back to ' + t(backName))
    : t('Back to previous page', '返回上一页');
  const currentLocale = localeOptions.find(([code]) => code === lang) || localeOptions[0];
  const goBack = event => {
    if (!origin || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    history.go(-origin.steps);
  };
  const navItems = [['/', House, t('Home', '首页')], ['/journey', Compass, t('Journey', '来时路')], ['/honours', Trophy, t('Honours', '荣誉')], ['/races', ClipboardList, t('Races', '比赛')]];
  return <>
    <a href="#content" className="skip button primary">{t('Skip to content', '跳至正文')}</a>
    <header className="header" ref={header}><div className={'header-inner container' + (path === '/lab' ? ' full' : '')}>
      <Link className="wordmark" href="/"><strong lang="en">Lewis Hamilton</strong>{' '}<span className="desktop-wordmark" lang="en">CAREER ARCHIVE</span><span className="mobile-wordmark" lang="en">ARCHIVE</span></Link>
      <nav className="primary-nav" aria-label={t('Primary navigation', '主导航')}>
        {primaryPages.map(href => <Link key={href} href={href} restore aria-current={isActive(path, href) ? 'page' : undefined}>{t(pages[href])}</Link>)}
        <details className={'menu' + (secondaryPages.some(href => isActive(path, href)) ? ' current' : '')}>
          <summary>{t('More', '更多')}<ChevronDown size={14} aria-hidden="true" /></summary>
          <div className="popup nav-popup">{secondaryPages.map(href => <div key={href}>{links(href, event => event.currentTarget.closest('details').removeAttribute('open'))}</div>)}</div>
        </details>
      </nav>
      <div className="header-tools">
        <button className="icon-button search-trigger" onClick={openSearch} aria-label={t('Search archive ⌘K', '搜索档案 ⌘K')} aria-keyshortcuts="Control+K Meta+K" title="⌘K / Ctrl+K"><Search size={18} aria-hidden="true" /><span className="search-copy">{t('Search archive', '搜索档案')}</span>{' '}<kbd aria-hidden="true">⌘K</kbd></button>
        <details className="menu lang-menu">
          <summary aria-label={currentLocale[2] + ' · ' + t('Language', '语言') + ' · ' + currentLocale[1]} title={t('Switch language', '切换语言')}>
            <span>{currentLocale[2]}</span><ChevronDown size={13} aria-hidden="true" />
          </summary>
          <div className="popup lang-popup">
            {localeOptions.map(([code, name, , tag]) => <button key={code} type="button" lang={tag}
              aria-current={lang === code ? 'true' : undefined}
              onClick={event => { event.currentTarget.closest('details').removeAttribute('open'); setLocale(code); }}>
              <span>{name}</span>{lang === code && <span aria-hidden="true">✓</span>}
            </button>)}
          </div>
        </details>
        <button className="icon-button settings-trigger" onClick={openSettings} aria-label={t('Settings', '设置')} title={t('Settings', '设置')} aria-haspopup="dialog"><Settings size={19} aria-hidden="true" /></button>
        <button className="icon-button compact-menu" onClick={() => setMenu(true)} aria-label={t('Open navigation', '打开导航')}><Menu size={20} aria-hidden="true" /></button>
      </div>
    </div></header>
    <main id="content" tabIndex={-1} className={path === '/lab' ? 'container lab' : 'container'}>
      {showReturn && <nav className="detail-return" aria-label={t('Return navigation', '返回导航')}>
        <Link className="return-link" href={origin?.href || parent} onClick={goBack} restore>
          <ArrowLeft size={16} aria-hidden="true" />{backText}
        </Link>
      </nav>}
      {children}
    </main>
    <footer className="footer container"><nav className="footer-essentials" aria-label={t('Archive information', '档案信息')}>{['/data/coverage', '/data/sources', '/data/methodology', '/about'].map(href => <span key={href}>{links(href)}</span>)}</nav><div className="legal">
      <p className="catalogue">{t('Records checked', '档案核对于')} {date(reviewed)} · <Link href={'/data/changelog#v' + currentRelease.version}>v{currentRelease.version}</Link></p>
      <p>{t('Independent, non-commercial archive. Not affiliated with Sir Lewis Hamilton, McLaren Racing, Mercedes-AMG Petronas F1 Team, Scuderia Ferrari, the FIA or Formula One Management.', '本站为独立、非商业档案，与 Sir Lewis Hamilton、McLaren、Mercedes-AMG Petronas、Scuderia Ferrari、FIA 及 F1 官方组织无任何隶属关系。')}</p>
    </div></footer>
    <nav className="mobile-tabs" aria-label={t('Mobile navigation', '移动端导航')}>{navItems.map(([href, Icon, label]) => <Link key={href} href={href} restore aria-current={isActive(path, href) ? 'page' : undefined}><span className="tab-icon"><Icon size={20} aria-hidden="true" /></span>{label}</Link>)}<button onClick={() => setMenu(true)}><span className="tab-icon"><Menu size={20} aria-hidden="true" /></span>{t('Menu', '菜单')}</button></nav>
    <Dialog open={menu} close={() => setMenu(false)} title={t('Archive navigation', '档案导航')} className="mobile-menu">
      <button className="button secondary" onClick={openSearch}><Search size={16} />{t('Search archive', '搜索档案')}</button>
      <div className="menu-links">{navigation.map(([label, group]) => <div key={label[0]}><h3 className="label">{t(label)}</h3><ul>{group.map(href => <li key={href}>{links(href, () => setMenu(false))}</li>)}</ul></div>)}</div>
      <button className="button secondary" onClick={openSettings}><Settings size={16} aria-hidden="true" />{t('Settings', '设置')}</button>
    </Dialog>
    <Dialog open={settings} close={() => setSettings(false)} title={t('Settings', '设置')}>
      <div className="settings-actions">
        <div className="settings-lang">
          <span className="label">{t('Language', '界面语言')}</span>
          <Segment label={t('Language', '界面语言')} value={lang} onChange={setLocale}
            items={localeOptions.map(([code, name, , tag]) => [code, <span lang={tag}>{name}</span>])} />
        </div>
        <button type="button" className="button secondary" onClick={cycleTheme}><SunMoon size={16} aria-hidden="true" />{themeLabel}</button>
        <button type="button" className="button secondary" onClick={() => { setSettings(false); setShowGuide(true); }}>
          <BookOpen size={16} aria-hidden="true" />{t('Replay site guide', '重新查看引导')}
        </button>
      </div>
    </Dialog>
    <SiteGuide open={showGuide} close={closeGuide} setLocale={setLocale} />
    <Dialog open={search} close={() => setSearch(false)} title={t('Search the archive', '搜索档案')} className="search-dialog" initialFocus="input"
      onCancel={event => { if (!query) return false; event.preventDefault(); setQuery(''); searchInput.current?.focus(); return true; }}>
      <div onKeyDown={go}><label className="search-field"><Search size={18} /><span className="sr-only">{t('Search by win number, circuit, constructor or season', '按胜场编号、赛道、车队或赛季搜索')}</span><input ref={searchInput} value={query} onChange={event => setQuery(event.target.value)} placeholder={t('Silverstone, Ferrari, 2008, or #104', '银石、法拉利、2008 或 #104')} /></label>
      <ul ref={linkList} className="search-results">{hits.map((row, i) => <li key={row.href + i}><Link href={row.href} onClick={() => setSearch(false)}><span><strong>{row.label}</strong><br /><small className="meta">{row.group}{row.detail && ' · ' + row.detail}</small></span><ArrowRight size={16} aria-hidden="true" /></Link></li>)}</ul>
      {hits.length === 0 && <p className="meta" role="status">{t('No results for ', '没有找到 ')}“{query}” · {t('Try a season like 2020, a circuit like Silverstone, or #104.', '可尝试 2020、银石或 #104。')}</p>}</div>
    </Dialog>
    <Dialog open={help} close={() => setHelp(false)} title={t('Keyboard shortcuts', '键盘快捷键')}>
      <ul className="ruled-list"><li><kbd>⌘K / Ctrl+K /</kbd> {t('Search', '搜索')}</li><li><kbd>j / k</kbd> {t('Next / previous table row', '表格下一行 / 上一行')}</li><li><kbd>← / →</kbd> {t('Adjacent archive entry', '相邻档案')}</li>
      {Object.entries(shortcuts).map(([key, href]) => <li key={href}><kbd>g {key}</kbd> {t(pages[href])}</li>)}</ul>
    </Dialog>
  </>;
}
