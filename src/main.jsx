import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/ibm-plex-sans/latin-400.css';
import '@fontsource/ibm-plex-sans/latin-ext-400.css';
import '@fontsource/ibm-plex-sans/latin-500.css';
import '@fontsource/ibm-plex-sans/latin-600.css';
import '@fontsource/ibm-plex-sans/latin-ext-600.css';
import '@fontsource/ibm-plex-sans-condensed/latin-500.css';
import '@fontsource/ibm-plex-sans-condensed/latin-600.css';
import '@fontsource/ibm-plex-sans-condensed/latin-ext-500.css';
import '@fontsource/ibm-plex-sans-condensed/latin-ext-600.css';
import '@fontsource/ibm-plex-mono/latin-400.css';
import '@fontsource/ibm-plex-mono/latin-ext-400.css';
import '@fontsource/ibm-plex-mono/latin-500.css';
import '@fontsource/ibm-plex-mono/latin-ext-500.css';
import './site.css';
import { byCode, byRace, circuits, records, wins } from './archive.js';
import { Circuits, DataPage, Home, Legacy, NotFound, Timeline } from './content.jsx';
import { RaceDetail, Races, WinDetail, WinNotFound, Wins } from './entries.jsx';
import { Career, Era } from './eras.jsx';
import { Journey } from './journey.jsx';
import { Lab } from './lab.jsx';
import { Locale, useLocale } from './locale.jsx';
import { Router, useRoute } from './router.jsx';
import { SeasonCompare, SeasonDetail, Seasons, seasonIds } from './seasons.jsx';
import { Shell, brand, pages } from './shell.jsx';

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
  if (module === 'seasons' && seasonIds.includes(id)) return <SeasonDetail id={id} />;
  if (module === 'circuits' && Object.hasOwn(circuits, id)) return <Circuits id={id} />;
  if (module === 'records' && records.some(row => row.id === id)) return <Legacy mode="records" id={id} />;
  if (module === 'data' && ['coverage', 'sources', 'issues', 'changelog', 'methodology'].includes(id)) return <DataPage id={id} />;
  return <NotFound />;
}

function Title() {
  const { path } = useRoute();
  const { t } = useLocale();
  useEffect(() => {
    const section = '/' + path.split('/')[1];
    const title = pages[path] || pages[section];
    const heading = document.querySelector('main h1')?.textContent;
    document.title = path === '/' ? brand : (heading || (title && t(title)) || t('Archive', '档案')) + ' · ' + brand;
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
    if (hash) {
      try { document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView(); } catch {}
    }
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
  return <Locale.Provider value={lang}><Shell theme={theme} cycleTheme={cycleTheme} setLocale={setLocale}>{resolvePage(path)}</Shell><Title /></Locale.Provider>;
}

createRoot(document.getElementById('root')).render(<Router><App /></Router>);
