import { createContext, useContext, useMemo } from 'react';
import { toHant } from './hant.js';
import { circuitZhNames, gpZhNames, teamZhNames } from './names.js';
export { circuitZhNames, gpZhNames, teamZhNames };

const numFormatters = new Map();
const dateFormatters = new Map();

function getNumFormatter(lang, digits) {
  const key = `${lang}:${digits}`;
  let fmt = numFormatters.get(key);
  if (!fmt) {
    fmt = new Intl.NumberFormat(lang, { maximumFractionDigits: digits, minimumFractionDigits: digits });
    numFormatters.set(key, fmt);
  }
  return fmt;
}

function getDateFormatter(lang, hasDay) {
  const key = `${lang}:${hasDay ? 'd' : 'm'}`;
  let fmt = dateFormatters.get(key);
  if (!fmt) {
    const options = { month: 'short', year: 'numeric', timeZone: 'UTC' };
    if (hasDay) options.day = 'numeric';
    fmt = new Intl.DateTimeFormat(lang, options);
    dateFormatters.set(key, fmt);
  }
  return fmt;
}

// Keep people, awards and governing bodies in English inside Chinese copy,
// while settled constructor, Grand Prix and circuit names render in Chinese.
const extraNames = {
  'Scuderia Ferrari': '法拉利',
  Ferrari: '法拉利',
  'Mercedes-AMG Petronas': '梅赛德斯',
  'Mercedes-AMG': '梅赛德斯',
  Mercedes: '梅赛德斯',
  'McLaren-Mercedes': '迈凯伦-梅赛德斯',
  McLaren: '迈凯伦'
};
const keptNames = ['Lewis Hamilton', 'Michael Schumacher', 'Scuderia Ferrari', 'Mercedes-AMG Petronas', 'McLaren Racing'];
let nameTable = null;
let namePattern = null;
const translated = new Map();

function nativeNames(text) {
  if (!/[A-Za-z\u00C0-\u024F]{4}/.test(text)) return text;
  if (!namePattern) {
    nameTable = {
      ...gpZhNames,
      ...circuitZhNames,
      ...extraNames
    };
    keptNames.forEach(k => {
      if (k !== 'Scuderia Ferrari') nameTable[k] = k;
    });
    const names = Object.keys(nameTable).sort((a, b) => b.length - a.length).map(name => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    namePattern = new RegExp(`(?<![A-Za-z\\u00C0-\\u024F])(?:${names.join('|')})(?![A-Za-z\\u00C0-\\u024F]| Career Archive)`, 'g');
    translated.clear();
  }
  if (text.includes('Mercedes-AMG Petronas') || text.includes('McLaren Racing')) return text;
  if (nameTable[text]) return nameTable[text];
  if (!/[\u4e00-\u9fff]/.test(text)) return text;
  let result = translated.get(text);
  if (result === undefined) {
    result = text
      .replace(namePattern, name => nameTable[name] === name ? name : `\u0001${nameTable[name]}\u0001`)
      .replace(/([\u4e00-\u9fff]) \u0001/g, '$1\u0001')
      .replace(/\u0001 (?=[\u4e00-\u9fff\u0001])/g, '')
      .replaceAll('\u0001', '');
    if (translated.size > 4000) translated.clear();
    translated.set(text, result);
  }
  return result;
}

const teamEnNames = { mclaren: 'McLaren', mercedes: 'Mercedes', ferrari: 'Ferrari' };

export const Locale = createContext('zh-CN');
export function useLocale() {
  const lang = useContext(Locale);
  return useMemo(() => {
    const zh = lang === 'zh-CN' || lang === 'zh-TW';
    const hant = lang === 'zh-TW';
    const t = (en, cn) => {
      const raw = Array.isArray(en) ? en[zh ? 1 : 0] : zh ? cn ?? en : en;
      if (!zh || typeof raw !== 'string') return raw;
      const text = nativeNames(raw);
      return hant ? toHant(text) : text;
    };
    const teamName = id => {
      const en = teamEnNames[id] || id;
      return zh ? (hant ? toHant(teamZhNames[id] || en) : (teamZhNames[id] || en)) : en;
    };
    const num = (value, digits = 0) => value == null ? '—' : getNumFormatter(lang, digits).format(value).replace(/^-/, '−');
    const date = (value, compact = false) => {
      if (!value) return '—';
      if (value.length === 4) return value;
      if (compact && zh) return value;
      if (zh) {
        const [year, month, day] = value.split('-').map(Number);
        return `${year} 年 ${month} 月${day ? ` ${day} 日` : ''}`;
      }
      return getDateFormatter(lang, value.length > 7).format(new Date(value.length === 7 ? value + '-01T00:00:00Z' : value + 'T00:00:00Z'));
    };
    return { t, zh, hant, num, date, lang, teamName };
  }, [lang]);
}

export const seasonLabel = value => value ?? '—';
export const padded = value => String(value).padStart(4, '0');
export const winLabel = value => value == null ? '—' : '#' + value;
export const raceCodeLabel = value => value ?? '—';
export const pointsLabel = value => value == null ? '—' : value.toLocaleString('en-GB', { maximumFractionDigits: 1 });

export const posDisplay = (pos, posText, t) => {
  if (pos != null) return 'P' + pos;
  if (!posText) return '—';
  const upper = String(posText).toUpperCase();
  if (upper === 'RET' || upper === 'DNF') return t('DNF', '退赛');
  if (upper === 'DSQ' || upper === 'DQ') return t('DSQ', '取消成绩');
  if (upper === 'DNS') return t('DNS', '未起跑');
  if (upper === 'DNQ') return 'DNQ';
  return posText;
};

export const raceOutcome = (row, t) => {
  const classification = posDisplay(row.position, row.positionText, t);
  return row.dnf && row.position != null ? classification + ' · ' + t('DNF', '退赛') : classification;
};

export const gridDisplay = (grid, t) => {
  if (grid == null) return '—';
  if (grid === 0 || grid === 'PL') return t('Pit lane', '维修区');
  return 'P' + grid;
};

export const gpLabel = (gp, zh, hant = false) => {
  if (!gp) return null;
  if (!zh) return gp;
  const name = gpZhNames[gp] || gp;
  return hant ? toHant(name) : name;
};

export const circuitLabel = (circuit, zh, hant = false) => {
  if (!circuit) return null;
  if (!zh) return circuit;
  const name = circuitZhNames[circuit] || circuit;
  return hant ? toHant(name) : name;
};

export const finishTiers = {
  win: ['Win (P1)', '分站冠军 (P1)'],
  podium: ['Podium (P1–P3)', '领奖台 (P1–P3)'],
  points: ['Points finish', '积分区完赛'],
  outside: ['Outside points', '积分区外完赛'],
  dnf: ['DNF / Retired', '退赛 (DNF)'],
  dsq: ['Disqualified (DSQ)', '取消成绩 (DSQ)'],
  dns: ['Did not start (DNS)', '未起跑 (DNS)']
};
export { raceStatus } from './status.js';
