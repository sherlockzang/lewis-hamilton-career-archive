import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, ChevronDown, ClipboardList, Compass, Globe, House, Menu, Moon, Search, Settings, Sun, SunMoon, Trophy, X } from 'lucide-react';
import { byRace, circuits, honours, races, records, reviewed, seasonStats, teams, wins } from './archive.js';
import { currentRelease } from './changelog.js';
import { hasSeenGuide, markGuideSeen, SiteGuide } from './guide.jsx';
import { useCollapsibleDock, useLiquidDroplet } from './liquidGlass.js';
import { gpLabel, seasonLabel, useLocale, winLabel } from './locale.jsx';
import { circuitPath, circuitText, findRound, hasTerm, racePath, raceText, roundCode, searchTerm, seasonPath, winNumberQuery, winPath } from './model.js';
import { Link, useRoute } from './router.jsx';
import { TabBar } from './tabBar.jsx';
import { Dialog, Segment } from './ui.jsx';

const localeOptions = [
  ['zh-CN', '简体中文', 'zh-CN'],
  ['zh-TW', '繁體中文', 'zh-TW'],
  ['en-GB', 'English', 'en']
];

const pages = {
  '/': ['Overview', '首页'],
  '/journey': ['The Road Here', '来时路'],
  '/timeline': ['Timeline', '时间线'],
  '/races': ['Races', '比赛'],
  '/wins': ['Wins', '胜场'],
  '/career': ['Constructors', '车队'],
  '/career/mclaren': ['McLaren', '迈凯伦'],
  '/career/mercedes': ['Mercedes', '梅赛德斯'],
  '/career/ferrari': ['Ferrari', '法拉利'],
  '/seasons': ['Seasons', '赛季'],
  '/seasons/compare': ['Season comparison', '赛季比较'],
  '/circuits': ['Circuits', '赛道'],
  '/lab': ['Analytics Lab', '数据分析'],
  '/records': ['Records & milestones', '纪录'],
  '/honours': ['Honours', '荣誉'],
  '/data': ['Data', '数据说明'],
  '/data/coverage': ['Coverage', '收录情况'],
  '/data/sources': ['Sources', '数据来源'],
  '/data/issues': ['Conflicts & gaps', '数据差异'],
  '/data/changelog': ['Changelog', '更新记录'],
  '/data/methodology': ['Methodology', '统计说明'],
  '/about': ['About', '关于本站']
};

// Constructor history, Grand Prix weekends and championship seasons have separate entry points.
const sections = [
  { href: '/journey', label: ['Career', '生涯'], pages: ['/journey', '/career', '/timeline'], more: ['/career/mclaren', '/career/mercedes', '/career/ferrari'] },
  { href: '/races', label: ['Races', '比赛'], pages: ['/races', '/circuits'] },
  { href: '/wins', label: ['Wins', '胜场'], pages: ['/wins'] },
  { href: '/seasons', label: ['Seasons', '赛季'], pages: ['/seasons', '/seasons/compare'] },
  { href: '/honours', label: ['Honours', '荣誉'], pages: ['/honours', '/records'] },
  { href: '/lab', label: ['Analytics', '数据分析'], pages: ['/lab'] }
];
const about = { href: '/data', label: ['About the data', '关于数据'], pages: ['/data', '/data/coverage', '/data/sources', '/data/issues', '/data/changelog', '/data/methodology', '/about'] };
const isActive = (path, href) => path === href || (href !== '/' && path.startsWith(href + '/'));
const sectionOf = path => sections.find(section => section.pages.some(href => isActive(path, href)) || section.more?.some(href => isActive(path, href)));

const siteMap = [
  { label: ['Career', '生涯'], pages: ['/journey', '/career/mclaren', '/career/mercedes', '/career/ferrari', '/timeline'] },
  { label: ['Race weekends', '比赛周末'], pages: ['/races', '/circuits', '/wins'] },
  { label: ['Seasons and analysis', '赛季与分析'], pages: ['/seasons', '/seasons/compare', '/lab'] },
  { label: ['Honours', '荣誉'], pages: ['/honours', '/records'] }
];
const shortcuts = { o: '/', j: '/journey', t: '/timeline', m: '/races', w: '/wins', s: '/seasons', c: '/circuits', l: '/lab', r: '/records', h: '/honours', d: '/data' };
const parentPages = ['/races', '/wins', '/seasons', '/circuits', '/career', '/records', '/data'];
const descriptions = {
  '/journey': ['From Stevenage karting to 7 titles & Ferrari', '从卡丁车起点到七冠与法拉利'],
  '/career': ['McLaren, Mercedes and Ferrari eras', '效力过的三支车队'],
  '/career/mclaren': ['2007–2012, maiden title in Brazil', '2007–2012，21 胜与首个冠军'],
  '/career/mercedes': ['2013–2024, six titles & 84 wins', '2013–2024，六冠与 84 胜'],
  '/career/ferrari': ['2025–2026 in scarlet red', '2025–2026，巴塞罗那首胜与 105 杆'],
  '/timeline': ['Key moments and races by date', '按日期排列的大事与比赛'],
  '/races': ['Qualifying, grid, race and Sprint results', '排位、发车、正赛和冲刺赛'],
  '/circuits': ['Record at every circuit raced', '每条赛道的出战与胜场'],
  '/wins': ['All 106 Grand Prix victories', '全部 106 场分站冠军'],
  '/seasons': ['Championship positions and round-by-round results', '车手年度排名与逐站成绩'],
  '/seasons/compare': ['Put up to three seasons side by side', '最多并列比较三个赛季'],
  '/lab': ['Choose metrics, draw a chart, export', '自选数据，生成图表'],
  '/honours': ['World titles, awards and royal honours', '世界冠军、个人奖项与王室勋章'],
  '/records': ['All-time marks and classic wins', '历史纪录、里程碑与大满贯']
};
const brand = 'Lewis Hamilton Career Archive';
export { brand, pages };

function searchIndex(t, date, zh, hant) {
  const result = [];
  const put = (group, href, label, terms = '', detail) => result.push({ href, label, group: t(group), detail, terms: searchTerm(label + ' ' + terms) });
  Object.entries(pages).forEach(([href, name]) => put(['Pages', '页面'], href, t(name), name.join(' ') + ' ' + (descriptions[href] || []).join(' '), descriptions[href] && t(descriptions[href])));
  Object.values(circuits).forEach(c => put(['Circuits', '赛道'], circuitPath(c.id), zh ? t(c.name, c.zhName || c.name) : (c.shortName || c.name), circuitText(c) + ' ' + c.country, c.locality));
  races.forEach(row => put(['Races', '比赛'], racePath(row), `${row.season} ${gpLabel(row.gp, zh, hant)}`, raceText(row), `${roundCode(row)} · ${date(row.date, true)} · ${t(teams[row.team]?.name)}`));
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

// Spelling tolerance never applies to numbers, otherwise 2019 also finds 2009.
function searchHits(index, query, t) {
  const term = searchTerm(query);
  if (!term) return index.filter(row => row.group === t('Pages', '页面')).slice(0, 7);
  const number = winNumberQuery(term);
  const round = findRound(term);
  if (round !== undefined) return round ? index.filter(item => item.href === racePath(round)) : [];
  const season = term.match(/^(20(?:0[7-9]|1\d|2[0-6]))$/);
  const group = t('Direct jump', '直达');
  if (number) {
    const row = index.find(item => item.href === '/wins/' + number);
    return [row || { href: '/wins/' + number, label: winLabel(number), detail: t('Check the victory list', '按胜场编号查看'), group }];
  }
  const words = term.split(/\s+/);
  const found = index.filter(row => words.every(word => hasTerm(row.terms, word)));
  const matches = [...found.filter(row => row.terms.includes(term)), ...found.filter(row => !row.terms.includes(term))];
  if (season) {
    const sRow = index.find(item => item.href === seasonPath(season[1]));
    if (sRow) matches.unshift(sRow);
    matches.unshift({ href: '/lab?season=' + season[1], label: t('In Analytics Lab', '在数据分析里查看') + ' · ' + season[1], group });
  }
  return (matches.length ? matches : index.filter(row => words.every(word => hasTerm(row.terms, word) || !/\d/.test(word) && similar(row.terms, word)))).slice(0, 12);
}

// Keep a menu attached to its trigger, including after a toolbar wraps on rotation.
function fitMenu(menu) {
  const panel = menu.querySelector(':scope > .popup');
  if (!panel) return;
  panel.style.removeProperty('inset-inline');
  panel.style.removeProperty('max-height');
  panel.classList.remove('above');
  const { clientWidth, clientHeight } = document.documentElement;
  const rect = panel.getBoundingClientRect();
  const trigger = menu.getBoundingClientRect();
  const margin = 12;
  const left = Math.max(margin, Math.min(rect.left, clientWidth - margin - rect.width));
  panel.style.insetInline = (left - trigger.left) + 'px auto';
  const header = document.querySelector('.header').getBoundingClientRect();
  const dock = document.querySelector('.mobile-tabs')?.getBoundingClientRect();
  const above = trigger.top - Math.max(0, header.bottom) - margin * 2;
  const below = (dock?.height ? dock.top : clientHeight) - trigger.bottom - margin * 2;
  const flip = rect.height > below && above > below;
  panel.classList.toggle('above', flip);
  panel.style.maxHeight = Math.min(clientHeight * 0.65, Math.max(flip ? above : below, 144)) + 'px';
}

export function Shell({ children, theme, cycleTheme, setLocale }) {
  const { t, zh, hant, date, lang } = useLocale();
  const { path, params, navigate, hrefFor, origin } = useRoute();
  const [showGuide, setShowGuide] = useState(() => !hasSeenGuide());
  const [settings, setSettings] = useState(false);
  const [search, setSearch] = useState(false);
  const [menu, setMenu] = useState(false);
  const [help, setHelp] = useState(false);
  const [themeSpin, setThemeSpin] = useState(false);
  const [isMinimized, setIsMinimized] = useCollapsibleDock(path);
  const [query, setQuery] = useState(path === '/' ? params.get('q') || '' : '');
  const searchInput = useRef(null);
  const linkList = useRef(null);
  const header = useRef(null);
  const pageTabs = useRef(null);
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
    const tabs = pageTabs.current;
    const current = tabs?.querySelector('[aria-current]');
    if (!current) return;
    const bounds = tabs.getBoundingClientRect();
    const active = current.getBoundingClientRect();
    if (active.left < bounds.left || active.right > bounds.right) {
      tabs.scrollLeft += active.left - bounds.left - (bounds.width - active.width) / 2;
    }
  }, [path, lang]);
  useEffect(() => {
    const onToggle = event => {
      if (event.target.matches('main details.menu[open]')) fitMenu(event.target);
    };
    const onResize = () => document.querySelectorAll('main details.menu[open]').forEach(fitMenu);
    document.addEventListener('toggle', onToggle, true);
    window.addEventListener('resize', onResize);
    return () => {
      document.removeEventListener('toggle', onToggle, true);
      window.removeEventListener('resize', onResize);
    };
  }, []);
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
      else if (Date.now() - prefix.current < 1000 && shortcuts[event.key]) { prefix.current = 0; navigate(shortcuts[event.key], { restore: true, nav: true }); }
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

  const links = (href, close) => <Link href={href} restore nav aria-current={path === href ? 'page' : undefined} onClick={close}>{t(pages[href])}</Link>;
  const mapLinks = close => <div className="site-map">{siteMap.map(group => <section key={group.label[0]}>
    <h3>{t(group.label)}</h3>
    <ul>{group.pages.map(href => <li key={href}><Link href={href} restore nav aria-current={path === href ? 'page' : undefined} onClick={close}>
      <strong>{t(pages[href])}</strong><small>{t(descriptions[href])}</small></Link></li>)}</ul>
  </section>)}
    <section className="site-map-data"><h3>{t(about.label)}</h3><ul>{about.pages.map(href => <li key={href}>{links(href, close)}</li>)}</ul></section>
  </div>;
  const parent = parentPages.find(sec => path.startsWith(sec + '/'));
  const hasOrigin = Boolean(origin && origin.path !== path && origin.path !== '/');
  const section = sectionOf(path);
  function sectionHref(href) {
    const seasons = params.get('s');
    if (seasons && (path === '/seasons' && href === '/seasons/compare' || path === '/seasons/compare' && href === '/seasons')) {
      return href + '?' + new URLSearchParams({ s: seasons });
    }
    return href;
  }
  const showTabs = section?.pages.length > 1 && (section.pages.includes(path) || section.more?.includes(path));
  const showReturn = !showTabs && ((parent && !path.startsWith('/data/')) || (hasOrigin && path !== '/'));
  const backTargetPath = origin?.path || parent;
  const backName = pages[backTargetPath] || (backTargetPath && pages['/' + backTargetPath.split('/')[1]]);
  const backText = backName
    ? (zh ? (/^[A-Za-z]/.test(t(backName)) ? t('Back to ', '返回 ') + t(backName) : t('Back to ', '返回') + t(backName)) : 'Back to ' + t(backName))
    : t('Back to previous page', '返回上一页');
  const currentLocale = localeOptions.find(([code]) => code === lang) || localeOptions[0];
  const goBack = event => {
    if (!origin || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    history.go(-origin.steps);
  };
  const navItems = [['/', House, t('Home', '首页')], ['/journey', Compass, t('Career', '生涯')], ['/honours', Trophy, t('Honours', '荣誉')], ['/races', ClipboardList, t('Races', '比赛')]];
  const desktopKeys = [...sections.map(item => item.href), 'more'];
  const inAbout = about.pages.some(href => isActive(path, href));
  const desktopActiveKey = section?.href || (inAbout ? 'more' : null);
  const desktopNav = useLiquidDroplet({
    keys: desktopKeys,
    activeKey: desktopActiveKey,
    onSelect: key => {
      if (key === 'more') {
        window.requestAnimationFrame(() => {
          const moreEl = header.current?.querySelector('.primary-nav > details.menu');
          if (moreEl) moreEl.open = !moreEl.open;
        });
      } else {
        navigate(key, { restore: true, nav: true });
      }
    },
    deps: [lang, path]
  });

  const tabItems = [
    ...navItems.map(([href, Icon, label]) => ({ key: href, href, Icon, label })),
    { key: 'menu', Icon: Menu, label: t('Menu', '菜单'), onPress: () => setMenu(true) }
  ];
  const activeTab = path === '/' ? '/' : navItems.find(([href]) => section?.href === href)?.[0] || 'menu';

  const handleQuickTheme = () => {
    setThemeSpin(true);
    window.setTimeout(() => setThemeSpin(false), 360);
    cycleTheme();
  };
  const isDarkActive = theme === 'dark' || (theme === 'system' && typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches);

  return <>
    <a href="#content" className="skip button primary">{t('Skip to content', '跳至正文')}</a>
    <header className="header" ref={header}><div className="header-inner container">
      <Link className="wordmark" href="/" nav><strong lang="en">Lewis Hamilton</strong>{' '}<span className="desktop-wordmark" lang="en">F1 ARCHIVE</span><span className="mobile-wordmark" lang="en">ARCHIVE</span></Link>
      <nav ref={desktopNav.containerRef} className={'primary-nav' + (desktopNav.isScrubbing ? ' is-scrubbing' : '')}
        aria-label={t('Primary navigation', '主导航')} {...desktopNav.handlers}>
        <div className={desktopNav.dropletClassName} style={desktopNav.dropletStyle} aria-hidden="true"><span className="lg-droplet-glint" /></div>
        {sections.map(({ href, label }) => <Link key={href} ref={desktopNav.setItemRef(href)} href={href} restore nav
          aria-current={desktopActiveKey === href ? 'page' : undefined}
          className={desktopNav.highlightedKey === href ? 'is-highlighted' : undefined}
          onClick={event => { if (desktopNav.suppressNextClickRef.current) event.preventDefault(); }}>
          {t(label)}
        </Link>)}
        <details ref={desktopNav.setItemRef('more')} className={'menu' + (inAbout ? ' current' : '') + (desktopNav.highlightedKey === 'more' ? ' is-highlighted' : '')}>
          <summary onClick={event => { if (desktopNav.suppressNextClickRef.current) event.preventDefault(); }}>{t('More', '更多')}<ChevronDown size={14} aria-hidden="true" /></summary>
          <div className="popup nav-popup">{mapLinks(event => event.currentTarget.closest('details').removeAttribute('open'))}</div>
        </details>
      </nav>
      <div className="header-tools">
        <button className="icon-button search-trigger" onClick={openSearch} aria-label={t('Search archive ⌘K', '搜索 ⌘K')} aria-keyshortcuts="Control+K Meta+K" title="⌘K / Ctrl+K"><Search size={18} aria-hidden="true" /><span className="search-copy">{t('Search archive', '搜索')}</span>{' '}<kbd aria-hidden="true">⌘K</kbd></button>
        <details className="menu lang-menu">
          <summary className="icon-button" aria-label={t('Language', '语言') + ' · ' + currentLocale[1]} title={t('Switch language', '切换语言')}>
            <Globe size={18} aria-hidden="true" />
          </summary>
          <div className="popup lang-popup">
            {localeOptions.map(([code, name, tag]) => <button key={code} type="button" lang={tag}
              aria-current={lang === code ? 'true' : undefined}
              onClick={event => { event.currentTarget.closest('details').removeAttribute('open'); setLocale(code); }}>
              <span>{name}</span>{lang === code && <span aria-hidden="true">✓</span>}
            </button>)}
          </div>
        </details>
        <button type="button" className={'icon-button theme-toggle-btn' + (themeSpin ? ' is-spinning' : '')} onClick={handleQuickTheme}
          aria-label={themeLabel} title={themeLabel}>
          {isDarkActive ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
        </button>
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
      {showTabs && <nav ref={pageTabs} className="page-tabs" aria-label={t(section.label)}>
        {section.pages.map(href => <Link key={href} href={sectionHref(href)} restore nav aria-current={path === href ? 'page' : isActive(path, href) && href !== '/seasons' ? 'true' : undefined}>{t(pages[href])}</Link>)}
      </nav>}
      {children}
    </main>
    <footer className="footer container"><nav className="footer-essentials" aria-label={t('Archive information', '关于数据')}>{['/data/coverage', '/data/sources', '/data/methodology', '/about'].map(href => <span key={href}>{links(href)}</span>)}</nav><div className="legal">
      <p className="catalogue">{t('Records checked', '数据核对于')} {date(reviewed)} · v{currentRelease.version}</p>
      <p>{t('Independent, non-commercial archive. Not affiliated with Lewis Hamilton, Scuderia Ferrari, Mercedes-AMG Petronas, McLaren Racing or the FIA.', '本站为车迷制作的非商业网站，与 Lewis Hamilton、Scuderia Ferrari、Mercedes-AMG Petronas、McLaren Racing 及 FIA 无隶属关系。')}</p>
    </div></footer>
    <TabBar label={t('Mobile navigation', '移动端导航')} items={tabItems} activeKey={activeTab}
      minimized={isMinimized} onExpand={() => setIsMinimized(false)} expandLabel={t('Expand navigation dock', '展开底部导航栏')} />
    <Dialog open={menu} close={() => setMenu(false)} title={t('All pages', '全部页面')} className="mobile-menu">
      <button className="button secondary" onClick={openSearch}><Search size={16} />{t('Search archive', '搜索')}</button>
      {mapLinks(() => setMenu(false))}
      <button className="button secondary" onClick={openSettings}><Settings size={16} aria-hidden="true" />{t('Settings', '设置')}</button>
    </Dialog>
    <Dialog open={settings} close={() => setSettings(false)} title={t('Settings', '设置')}>
      <div className="settings-actions">
        <div className="settings-lang">
          <span className="label">{t('Language', '界面语言')}</span>
          <Segment label={t('Language', '界面语言')} value={lang} onChange={setLocale}
            items={localeOptions.map(([code, name, tag]) => [code, <span lang={tag}>{name}</span>])} />
        </div>
        <button type="button" className="button secondary" onClick={cycleTheme}><SunMoon size={16} aria-hidden="true" />{themeLabel}</button>
        <button type="button" className="button secondary" onClick={() => { setSettings(false); setShowGuide(true); }}>
          <BookOpen size={16} aria-hidden="true" />{t('Replay site guide', '重新查看引导')}
        </button>
      </div>
    </Dialog>
    <SiteGuide open={showGuide} close={closeGuide} setLocale={setLocale} />
    <Dialog open={search} close={() => setSearch(false)} title={t('Search the archive', '搜索')} className="search-dialog" initialFocus="input">
      <div onKeyDown={go}><div className="search-field"><Search size={18} aria-hidden="true" /><input ref={searchInput} aria-label={t('Search by win number, circuit or season', '按胜场编号、赛道或赛季搜索')} value={query} onChange={event => setQuery(event.target.value)} placeholder={t('Circuit, 2025 R02 or #100', '赛道、2025 第2站或 #100')} />{query && <button type="button" className="icon-button search-clear" aria-label={t('Clear search', '清除搜索')} onClick={() => { setQuery(''); searchInput.current?.focus(); }}><X size={15} aria-hidden="true" /></button>}</div>
      <ul ref={linkList} className="search-results">{hits.map((row, i) => <li key={row.href + i}><Link href={row.href} onClick={() => setSearch(false)}><span><strong>{row.label}</strong><br /><small className="meta">{row.group}{row.detail && ' · ' + row.detail}</small></span><ArrowRight size={16} aria-hidden="true" /></Link></li>)}</ul>
      {hits.length === 0 && <p className="meta" role="status">{t('No results for ', '没有找到 ')}“{query}” · {t('Try a season like 2020 or a win like #106.', '可尝试 2020 或 #106。')}</p>}</div>
    </Dialog>
    <Dialog open={help} close={() => setHelp(false)} title={t('Keyboard shortcuts', '键盘快捷键')}>
      <ul className="ruled-list"><li><kbd>⌘K / Ctrl+K /</kbd> {t('Search', '搜索')}</li><li><kbd>j / k</kbd> {t('Next / previous table row', '表格下一行 / 上一行')}</li><li><kbd>← / →</kbd> {t('Adjacent archive entry', '上一条 / 下一条')}</li>
      {Object.entries(shortcuts).map(([key, href]) => <li key={href}><kbd>g {key}</kbd> {t(pages[href])}</li>)}</ul>
    </Dialog>
  </>;
}
