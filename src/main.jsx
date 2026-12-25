import { Suspense, lazy, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './fonts.css';
import './site.css';
import { byCode, byRace, circuits, records, wins } from './archive.js';
import { Circuits, DataPage, Home, Legacy, NotFound, Timeline } from './content.jsx';
import { Locale, useLocale } from './locale.jsx';
import { Router, useRoute } from './router.jsx';
import { Shell, brand, pages } from './shell.jsx';

const Journey = lazy(() => import('./journey.jsx').then(m => ({ default: m.Journey })));
const Lab = lazy(() => import('./lab.jsx').then(m => ({ default: m.Lab })));
const Races = lazy(() => import('./entries.jsx').then(m => ({ default: m.Races })));
const RaceDetail = lazy(() => import('./entries.jsx').then(m => ({ default: m.RaceDetail })));
const Wins = lazy(() => import('./entries.jsx').then(m => ({ default: m.Wins })));
const WinDetail = lazy(() => import('./entries.jsx').then(m => ({ default: m.WinDetail })));
const WinNotFound = lazy(() => import('./entries.jsx').then(m => ({ default: m.WinNotFound })));
const Career = lazy(() => import('./eras.jsx').then(m => ({ default: m.Career })));
const Era = lazy(() => import('./eras.jsx').then(m => ({ default: m.Era })));
const Seasons = lazy(() => import('./seasons.jsx').then(m => ({ default: m.Seasons })));
const SeasonDetail = lazy(() => import('./seasons.jsx').then(m => ({ default: m.SeasonDetail })));
const SeasonCompare = lazy(() => import('./seasons.jsx').then(m => ({ default: m.SeasonCompare })));

function resolvePage(path) {
  switch (path) {
    case '/': return <Home />;
    case '/journey': return <Journey />;
    case '/timeline': return <Timeline />;
    case '/races': return <Races />;
    case '/wins': return <Wins />;
    case '/career': return <Career />;
    case '/career/mclaren': return <Era id="mclaren" />;
    case '/career/mercedes': return <Era id="mercedes" />;
    case '/career/ferrari': return <Era id="ferrari" />;
    case '/stats':
    case '/seasons': return <Seasons />;
    case '/seasons/compare': return <SeasonCompare />;
    case '/circuits': return <Circuits />;
    case '/lab': return <Lab />;
    case '/records': return <Legacy mode="records" />;
    case '/honours': return <Legacy mode="honours" />;
    case '/data': return <DataPage />;
    case '/sources': return <DataPage id="sources" />;
    case '/about': return <DataPage id="methodology" about />;
    default: break;
  }
  const parts = path.split('/').slice(1);
  if (parts.length !== 2) return <NotFound />;
  const [module, id] = parts;
  if (module === 'races' && (Object.hasOwn(byRace, id) || Object.hasOwn(byCode, id))) {
    return <RaceDetail row={byRace[id] ?? byCode[id]} />;
  }
  if (module === 'wins') {
    if (/^\d{1,4}$/.test(id) && Number(id) > 0) {
      const win = wins.find(row => row.number === Number(id));
      return win ? <WinDetail win={win} /> : <WinNotFound number={Number(id)} />;
    }
    const win = id.startsWith('entry-') && wins.find(row => row.id === id.slice(6));
    if (win) return <WinDetail win={win} />;
  }
  if (module === 'seasons' && /^\d{4}$/.test(id) && Number(id) >= 2007 && Number(id) <= 2026) {
    return <SeasonDetail id={id} />;
  }
  if (module === 'circuits' && Object.hasOwn(circuits, id)) return <Circuits id={id} />;
  if (module === 'records' && records.some(row => row.id === id)) return <Legacy mode="records" id={id} />;
  if (module === 'data' && ['coverage', 'sources', 'issues', 'changelog', 'methodology'].includes(id)) return <DataPage id={id} />;
  return <NotFound />;
}

function Title() {
  const { path } = useRoute();
  const { t } = useLocale();
  useEffect(() => {
    const syncTitle = () => {
      const section = '/' + path.split('/')[1];
      const title = pages[path] || pages[section];
      const heading = document.querySelector('main h1')?.textContent;
      document.title = path === '/' ? brand : (heading || (title && t(title)) || t('Archive', '页面')) + ' · ' + brand;
    };
    syncTitle();
    const mainEl = document.querySelector('main');
    if (!mainEl) return;
    const observer = new MutationObserver(syncTitle);
    observer.observe(mainEl, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [path, t]);
  return null;
}

function App() {
  const { path, params, hash, navigate, setParams } = useRoute();
  const [savedLang, setSavedLang] = useState(() => localStorage.getItem('lh-locale'));
  const [theme, setTheme] = useState(() => {
    const setting = localStorage.getItem('lh-theme');
    return ['light', 'dark'].includes(setting) ? setting : 'system';
  });
  const requested = params.get('lang') || savedLang;
  const resolveLocale = value => value === 'en-GB' ? 'en-GB' : (value === 'zh-TW' || value === 'zh-Hant' || value === 'zh-HK') ? 'zh-TW' : 'zh-CN';
  const lang = resolveLocale(requested);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  useEffect(() => {
    const system = matchMedia('(prefers-color-scheme: dark)');
    const apply = () => { document.documentElement.dataset.theme = theme === 'system' ? system.matches ? 'dark' : 'light' : theme; };
    apply();
    system.addEventListener('change', apply);
    return () => system.removeEventListener('change', apply);
  }, [theme]);
  useEffect(() => {
    const padded = path.match(/^\/wins\/0+(\d+)$/);
    if (padded && Number(padded[1]) > 0) navigate('/wins/' + Number(padded[1]) + location.search + hash, { replace: true, scroll: false });
  }, [path, hash, navigate]);
  useEffect(() => {
    if (!hash) return;
    let id = '';
    try { id = decodeURIComponent(hash.slice(1)); } catch { return; }
    if (!id) return;
    const scrollTarget = () => {
      const el = document.getElementById(id);
      if (!el) return false;
      el.scrollIntoView();
      return true;
    };
    if (scrollTarget()) return;
    const obs = new MutationObserver(() => {
      if (scrollTarget()) obs.disconnect();
    });
    obs.observe(document.body, { childList: true, subtree: true });
    const timer = window.setTimeout(() => obs.disconnect(), 4000);
    return () => { obs.disconnect(); window.clearTimeout(timer); };
  }, [path, hash]);
  const setLocale = next => {
    const resolved = resolveLocale(next);
    localStorage.setItem('lh-locale', resolved);
    setSavedLang(resolved);
    setParams({ lang: resolved });
  };
  const cycleTheme = () => {
    const next = theme === 'system' ? 'light' : theme === 'light' ? 'dark' : 'system';
    localStorage.setItem('lh-theme', next);
    setTheme(next);
  };
  const fallback = <div className="route-loading meta" role="status">{lang === 'en-GB' ? 'Loading…' : lang === 'zh-TW' ? '正在載入…' : '正在加载…'}</div>;
  return <Locale.Provider value={lang}><Shell theme={theme} cycleTheme={cycleTheme} setLocale={setLocale}><Suspense fallback={fallback}>{resolvePage(path)}</Suspense></Shell><Title /></Locale.Provider>;
}

createRoot(document.getElementById('root')).render(<Router><App /></Router>);
