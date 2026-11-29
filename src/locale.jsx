import { createContext, useContext } from 'react';
import { toHant } from './hant.js';
import { circuitZhNames, gpZhNames, teamZhNames } from './names.js';
export { circuitZhNames, gpZhNames, teamZhNames };

export const Locale = createContext('zh-CN');
export function useLocale() {
  const lang = useContext(Locale);
  const zh = lang === 'zh-CN' || lang === 'zh-TW';
  const hant = lang === 'zh-TW';
  const t = (en, cn) => {
    const raw = Array.isArray(en) ? en[zh ? 1 : 0] : zh ? cn ?? en : en;
    return hant && typeof raw === 'string' ? toHant(raw) : raw;
  };
  const num = (value, digits = 0) => value == null ? '—' : new Intl.NumberFormat(lang, { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(value).replace(/^-/, '−');
  const date = (value, compact = false) => {
    if (!value) return '—';
    if (value.length === 4) return value;
    if (compact && zh) return value;
    const options = { month: zh ? 'numeric' : 'short', year: 'numeric', timeZone: 'UTC' };
    if (value.length > 7) options.day = 'numeric';
    if (zh) {
      const [year, month, day] = value.split('-').map(Number);
      return `${year} 年 ${month} 月${day ? ` ${day} 日` : ''}`;
    }
    return new Intl.DateTimeFormat(lang, options).format(new Date(value.length === 7 ? value + '-01T00:00:00Z' : value + 'T00:00:00Z'));
  };
  return { t, zh, hant, num, date, lang };
}

export const seasonLabel = value => value ?? '—';
export const padded = value => String(value).padStart(4, '0');
export const winLabel = value => value == null ? '—' : 'Win ' + String(value).padStart(3, '0');
export const raceCodeLabel = value => value ?? '—';
export const pointsLabel = value => value == null ? '—' : Number.isInteger(value) ? String(value) : value.toFixed(1);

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
  podium: ['Podium (P2–P3)', '领奖台 (P2–P3)'],
  points: ['Points finish', '积分区完赛'],
  outside: ['Outside points', '积分区外完赛'],
  dnf: ['DNF / Retired', '退赛 (DNF)'],
  dsq: ['Disqualified (DSQ)', '取消成绩 (DSQ)'],
  dns: ['Did not start (DNS)', '未起跑 (DNS)']
};
