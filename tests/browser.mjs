import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { chromium, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { createServer } from 'vite';
import { byRace, races, records, snapshot, wins } from '../src/archive.js';
import { racePath, winPath } from '../src/model.js';

const destination = process.env.QA_SCREENSHOTS && resolve(process.env.QA_SCREENSHOTS);
const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const executablePath = process.env.CHROME_BIN || (process.platform === 'darwin' && existsSync(chrome) ? chrome : undefined);

const barcelonaWin = wins.find(w => w.number === 106);
const beyondSnapshot = snapshot.wins + 1;
const primaryRoutes = [
  '/', '/journey', '/timeline', '/races', '/races/' + barcelonaWin.race, '/wins', winPath(barcelonaWin), '/wins/' + beyondSnapshot,
  '/career', '/career/mclaren', '/career/mercedes', '/career/ferrari',
  '/seasons', '/seasons/2020', '/seasons/2026', '/seasons/compare?s=2008,2020,2026',
  '/circuits', '/circuits/silverstone', '/lab', '/records', '/records/' + records[0].id, '/honours',
  '/data', '/data/coverage', '/data/sources', '/data/issues', '/data/changelog', '/data/methodology', '/about'
];
const variants = ['/wins?view=grid', '/wins?view=charts', '/lab?metric=points,wins&team=mercedes'];
const desktop = { width: 1440, height: 900 };
const mobile = { width: 375, height: 667 };
const widths = [375, 768, 1024, 1440, 1512];
const allFailures = [];
let passed = 0;
let browser, server, base;

function href(route, lang = 'en-GB') {
  const url = new URL(route, base);
  url.searchParams.set('lang', lang);
  return url.href;
}

const assertTitle = (page, expected) => expect(page.locator('main h1')).toHaveText(expected);

async function check(name, action) {
  try {
    await action();
    passed++;
    console.log('PASS', name);
  } catch (error) {
    allFailures.push({ name, reason: String(error.stack || error) });
    console.error('FAIL', name, error.message);
  }
}

async function open(page, route, lang) {
  const response = await page.goto(href(route, lang), { waitUntil: 'domcontentloaded' });
  assert(response?.ok(), 'Local response failed on ' + route);
  await expect(page.locator('main h1')).toHaveCount(1);
  await expect(page.locator('main h1')).not.toHaveText(/page not found|找不到该页面|找不到該頁面/i);
  await expect(page.locator('html')).toHaveAttribute('lang', lang || 'en-GB');
}

async function withPage(viewport, action, { firstVisit = false, colorScheme = 'light', ...options } = {}) {
  const context = await browser.newContext({ viewport, colorScheme, reducedMotion: 'reduce', ...options });
  if (!firstVisit) await context.addInitScript(() => localStorage.setItem('lh-guide-seen', '1'));
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await action(page, context);
    assert.deepEqual(errors, [], 'Unhandled browser errors');
  } finally {
    await context.close();
  }
}

async function axe(page) {
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  const critical = result.violations.filter(item => ['serious', 'critical'].includes(item.impact));
  assert.deepEqual(critical.map(item => ({
    rule: item.id, impact: item.impact, targets: item.nodes.slice(0, 5).map(node => node.target.join(' '))
  })), [], 'Serious/critical WCAG violations');
}

async function pooled(jobs, size = 4) {
  const queue = [...jobs];
  await Promise.all(Array.from({ length: size }, async () => {
    while (queue.length) {
      const job = queue.shift();
      await job();
    }
  }));
}

async function browserAudit() {
  const jobs = [...primaryRoutes, ...variants].map(route => () => check('axe ' + route, () =>
    withPage(desktop, async page => { await open(page, route); await axe(page); })));
  await pooled(jobs);
  const darkRoutes = ['/', '/journey', '/honours', '/records', '/races', '/wins?view=grid', '/lab'];
  await pooled(darkRoutes.map(route => () => check('dark axe ' + route, () =>
    withPage(desktop, async page => { await open(page, route, 'zh-CN'); await axe(page); }, { colorScheme: 'dark' }))));
  const mobileRoutes = ['/', '/journey', '/honours', '/races', '/wins?view=grid', '/seasons/compare?s=2008,2020,2026', '/lab'];
  await pooled(mobileRoutes.map(route => () => check('mobile axe ' + route, () =>
    withPage(mobile, async page => { await open(page, route, 'zh-CN'); await axe(page); }, { isMobile: true, hasTouch: true }))));
}

async function reflow() {
  await pooled(widths.map(width => () => check('layout at ' + width + 'px', () => withPage({ width, height: width <= 768 ? 760 : 950 }, async page => {
    const overflow = [];
    for (const route of width === 375 ? [...primaryRoutes, ...variants] : ['/', '/journey', '/honours', '/records', '/races', '/wins?view=grid', '/wins?view=charts', '/seasons/compare?s=2008,2020,2026', '/lab', '/data/coverage']) {
      await open(page, route, width === 375 || width === 1024 ? 'zh-CN' : 'en-GB');
      await page.evaluate(() => document.fonts.ready);
      const size = await page.evaluate(() => ({ content: document.documentElement.scrollWidth, viewport: document.documentElement.clientWidth }));
      if (size.content > size.viewport + 1) overflow.push({ route, ...size });
    }
    assert.deepEqual(overflow, [], 'Routes with document-level horizontal scroll');
  }))));
}

async function winFlow() {
  await check('a single win search supports direct links, back, and one-tap clear', () => withPage(mobile, async page => {
    await open(page, '/wins', 'zh-CN');
    const search = page.getByRole('searchbox', { name: '搜索胜场' });
    await search.fill('第１００胜');
    await expect(page.locator('.entry-results .goal-card')).toHaveCount(1);
    await expect(page.locator('.entry-results .pagination, .entry-results .mobile-sort-control')).toHaveCount(0);
    await page.getByRole('button', { name: '查看第 100 胜' }).click();
    await expect(page).toHaveURL(/wins\/100/);
    await page.locator('.return-link').click();
    await expect(search).toHaveValue('第１００胜');
    await page.getByRole('button', { name: '清除搜索' }).click();
    await expect(search).toHaveValue('');
    await expect(search).toBeFocused();
    await expect(page.locator('.entry-results .pagination')).toBeVisible();
  }, { isMobile: true, hasTouch: true }));
  await check('win views, milestone jump, range gaps and keyboard grid', () => withPage(desktop, async page => {
    await open(page, '/wins');
    await assertTitle(page, 'Grand Prix wins');
    await page.getByRole('group', { name: 'Win archive view' }).getByRole('button', { name: 'Grid' }).click();
    await expect(page).toHaveURL(/view=grid/);
    await page.getByLabel('Colour by').selectOption('grid');
    await expect(page.locator('#win-slot-' + snapshot.wins)).toHaveClass(/cell-cat-/);
    const first = page.locator('.goal-grid button').first();
    await first.focus();
    await page.keyboard.press('End');
    await expect(page.locator('#win-slot-' + snapshot.wins)).toBeFocused();
    await page.locator('#win-slot-100').click();
    const drawer = page.getByRole('dialog');
    await expect(drawer).toBeVisible();
    await drawer.getByRole('link', { name: 'Open full victory entry' }).click();
    await expect(page).toHaveURL(/\/wins\/100/);
    await page.getByRole('link', { name: 'Open full Grand Prix dossier' }).click();
    await expect(page).toHaveURL(/\/races\/2021-09-26-russia/);
    await open(page, '/wins?view=charts&chelem=1');
    await expect(page.getByRole('button', { name: 'Remove Grand Chelem' })).toBeVisible();
    await open(page, '/wins');
    await page.getByRole('searchbox', { name: 'Search wins' }).fill(String(beyondSnapshot));
    await page.getByRole('searchbox', { name: 'Search wins' }).press('Enter');
    await expect(page).toHaveURL(new RegExp('/wins/' + beyondSnapshot));
    await expect(page.getByText(/falls beyond Lewis Hamilton/)).toBeVisible();
  }));
}

async function raceFlow() {
  const phone = { isMobile: true, hasTouch: true };
  await check('mobile circuit filter previews races and keeps the page in view', () => withPage(mobile, async page => {
    await open(page, '/races?per=10');
    await page.getByRole('button', { name: 'Next page' }).click();
    await expect(page.locator('.entry-results .match-card').first()).toBeInViewport();
    await page.getByRole('combobox', { name: 'Sort', exact: true }).selectOption('date');
    await expect(page).not.toHaveURL(/page=/);
    await page.getByRole('button', { name: /^Filters/ }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByText('Circuit', { exact: true }).click();
    await dialog.getByRole('searchbox').fill('銀石賽道');
    await dialog.getByLabel(/^Silverstone/).check();
    await expect(page).not.toHaveURL(/circuit=/);
    const total = races.filter(row => row.circuit === 'silverstone').length;
    await dialog.getByRole('button', { name: 'Show ' + total + ' results' }).click();
    await expect(page.locator('.result-count')).toHaveText(total + ' races');
    await page.getByRole('button', { name: 'Remove Silverstone' }).click();
    await expect(page).not.toHaveURL(/circuit=/);
  }, phone));
  await check('small screens retain one season and allow a second pick', () => withPage({ width: 320, height: 740 }, async page => {
    await open(page, '/seasons');
    await page.locator('.period-mobile-row .season-picker input').first().check();
    const season = new URL(page.url()).searchParams.get('s');
    assert.ok(season);
    await page.getByRole('link', { name: 'Add a season' }).click();
    assert.equal(new URL(page.url()).searchParams.get('s'), season);
    await page.locator('.page-tabs a').first().click();
    await expect(page.locator('.period-mobile-row input:checked')).toHaveCount(1);
    await page.locator('.period-mobile-row input:not(:checked)').first().check();
    const pair = new URL(page.url()).searchParams.get('s');
    assert.equal(pair.split(',').length, 2);
    await page.locator('.page-tabs a').last().click();
    await expect(page.locator('.period-compare-wrap')).toBeVisible();
    assert.equal(new URL(page.url()).searchParams.get('s'), pair);
  }, phone));
  await check('a pinned race stays selected when paging through Analytics', () => withPage(mobile, async page => {
    await open(page, '/lab');
    const data = page.locator('#lab-data');
    await data.locator('.lab-mobile-record button').first().click();
    const pin = new URL(page.url()).searchParams.get('pin');
    assert.ok(pin);
    await data.getByRole('button', { name: 'Next page' }).click();
    await expect(data.locator('.pagination')).toContainText('26–50');
    await expect(data.locator('.lab-mobile-record').first()).toBeInViewport();
    assert.equal(new URL(page.url()).searchParams.get('pin'), pin);
  }, phone));
  await check('race filtering, search, data headers and scoped Lab link', () => withPage(desktop, async page => {
    await open(page, '/races?team=ferrari&per=10');
    await assertTitle(page, 'Races');
    const table = page.locator('.entry-results table');
    await expect(table).toBeVisible();
    assert.equal(await table.locator('tbody tr').count(), 10);
    await expect(page.getByRole('link', { name: 'Open in Lab' })).toHaveAttribute('href', /\/lab\?team=ferrari/);
    await table.getByRole('button', { name: 'Date' }).click();
    await expect(page).toHaveURL(/sort=date/);
    await expect(table.getByRole('columnheader', { name: 'Date' })).toHaveAttribute('aria-sort', 'ascending');
    await page.getByRole('searchbox', { name: 'Search races' }).fill('Barcelona');
    await expect(page).toHaveURL(/q=Barcelona/);
    await page.reload();
    await expect(page.getByRole('searchbox', { name: 'Search races' })).toHaveValue('Barcelona');
    await page.locator('main').focus();
    await page.keyboard.press('j');
    await expect(table.locator('tbody tr:first-child a').first()).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/races\/[0-9]{4}-/);
    await open(page, '/races?team=ferrari&season=2008');
    await expect(page.getByText('No records found')).toBeVisible();
    await page.getByRole('button', { name: 'Clear all filters' }).click();
    await expect(table).toBeVisible();
  }));
  await check('bottom tab bar: tap, drag, menu and folding', () => withPage(mobile, async page => {
    await open(page, '/');
    const bar = page.locator('.tab-bar');
    const current = bar.locator('[aria-current="page"]');
    await expect(bar).toHaveAttribute('data-glass-ready', '');
    const box = await bar.boundingBox();
    const y = box.y + box.height / 2;
    const x = tab => box.x + box.width * (tab + 0.5) / 5;
    await page.touchscreen.tap(x(1), y);
    await expect(page).toHaveURL(/\/journey/);
    await expect(current).toHaveAttribute('data-tab', '/journey');
    // The browser's click after a tap must not land on a link of the menu that has just opened under the finger.
    await page.touchscreen.tap(x(4), y);
    await expect(page.locator('.mobile-menu')).toBeVisible();
    await page.waitForTimeout(600);
    await expect(page).toHaveURL(/\/journey/);
    await page.locator('.mobile-menu .dialog-heading button').click();
    await expect(page.locator('.mobile-menu')).toBeHidden();
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, at) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: at === undefined ? [] : [{ x: at, y }] });
    await touch('touchStart', x(1));
    for (let step = 1; step <= 8; step++) await touch('touchMove', x(1 + step / 8));
    await touch('touchEnd');
    await expect(page).toHaveURL(/\/honours/);
    await page.mouse.wheel(0, 400);
    await expect(page.locator('.mobile-tabs')).toHaveClass(/is-minimized/);
    await page.waitForTimeout(700);
    const button = await page.locator('.mobile-tabs').boundingBox();
    await page.touchscreen.tap(button.x + button.width / 2, button.y + button.height / 2);
    await expect(page.locator('.mobile-tabs')).not.toHaveClass(/is-minimized/);
    await expect(page).toHaveURL(/\/honours/);
  }, { hasTouch: true, isMobile: true, reducedMotion: 'no-preference' }));
  await check('mobile race card and delayed filter application', () => withPage(mobile, async page => {
    await open(page, '/races');
    await expect(page.locator('.entry-results .compact-list')).toBeVisible();
    await expect(page.locator('.entry-results .table-wrap')).toBeHidden();
    const firstCard = page.locator('.entry-results .match-card').first();
    await expect.poll(async () => {
      const [card, tabs] = await Promise.all([firstCard.boundingBox(), page.locator('.mobile-tabs').boundingBox()]);
      return tabs.y - card.y - card.height;
    }).toBeGreaterThan(0);
    await page.getByRole('button', { name: /^Filters/ }).click();
    const filters = page.getByRole('dialog');
    await expect(filters).toBeVisible();
    await filters.getByLabel(/^Ferrari/).check();
    await expect(page).not.toHaveURL(/team=ferrari/);
    await filters.getByRole('button', { name: /^Show .* results$/ }).click();
    await expect(page).toHaveURL(/team=ferrari/);
    await expect(page.getByRole('button', { name: 'Ferrari', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: 'All', exact: true }).click();
    await expect(page).not.toHaveURL(/team=/);
  }, { hasTouch: true, isMobile: true }));
}

async function journeyAndLegacy() {
  await check('Journey mood filter and Major DNF/Setback comeback ledger', () => withPage(desktop, async page => {
    await open(page, '/journey');
    await assertTitle(page, /The Road Here/);
    await page.getByRole('button', { name: 'Major DNFs' }).click();
    await expect(page).toHaveURL(/mood=dnfs/);
    await expect(page.locator('#setback-ledger')).toBeVisible();
    await page.locator('#setback-ledger').getByRole('link', { name: /Rebound race/ }).nth(4).click();
    await expect(page).toHaveURL(/\/races\/2024-07-07-great-britain/);
  }));
  await check('Honours 7x showcase filter and Records achievements wall', () => withPage(desktop, async page => {
    await open(page, '/honours');
    await expect(page.locator('.seven-crowns-showcase')).toBeVisible();
    await page.locator('main').getByLabel('Constructor').selectOption('ferrari');
    await expect(page).toHaveURL(/team=ferrari/);
    await expect(page.locator('.seven-crowns-showcase')).toBeHidden();
    await open(page, '/records');
    await expect(page.locator('#achievements-wall .achievement-card')).toHaveCount(6);
    await expect(page.locator('#win-ladder li')).toHaveCount(6);
    await expect(page.locator('#classic-drives li')).toHaveCount(8);
  }));
}

async function keyboardAndLab() {
  await check('keyboard search, Win Detail, Race Centre and Lab CSV', () => withPage(desktop, async page => {
    await open(page, '/');
    await page.keyboard.press('Control+k');
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    const search = dialog.locator('input');
    await expect(search).toBeFocused();
    await search.fill('第１００勝');
    await expect(dialog.locator('a[href*="/wins/100"]')).toBeVisible();
    await search.fill('#' + snapshot.wins);
    await search.press('Enter');
    await expect(page).toHaveURL(new RegExp('/wins/' + snapshot.wins));
    await page.keyboard.press('g');
    await page.keyboard.press('m');
    await expect(page).toHaveURL(/\/races/);
    await assertTitle(page, 'Races');
    await page.keyboard.press('f');
    await expect(page.locator('.entry-filters .filter-rail summary').first()).toBeFocused();
    await page.getByRole('link', { name: 'Open in Lab' }).focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/lab/);
    const exportMenu = page.locator('.lab-toolbar .export').first();
    await exportMenu.locator('summary').focus();
    await page.keyboard.press('Enter');
    const selection = exportMenu.getByRole('button', { name: /CSV.*current selection/i });
    await selection.focus();
    const downloadPromise = page.waitForEvent('download');
    await page.keyboard.press('Enter');
    const download = await downloadPromise;
    assert.match(download.suggestedFilename(), /\.csv$/);
    const path = await download.path();
    assert.ok(path);
  }));
  await check('Lab unit faceting and season comparison deep link', () => withPage(desktop, async page => {
    await open(page, '/lab?metric=points,win_rate&team=mercedes');
    const charts = page.locator('#lab-chart figure.chart-frame');
    assert.ok(await charts.count() >= 2, 'Mixed units should render separate charts');
    await open(page, '/seasons/compare?s=2008,2020,2026');
    await assertTitle(page, 'Season comparison');
    const table = page.getByRole('table', { name: 'Season comparison table' });
    await expect(table.getByRole('link', { name: '2008' })).toBeVisible();
    await expect(table.getByRole('link', { name: '2026' })).toBeVisible();
  }));
}

async function archiveNavigation() {
  const phone = { isMobile: true, hasTouch: true, colorScheme: 'dark' };
  await check('championship years and the actual calendar preserve the missed Sakhir round', () => withPage(mobile, async page => {
    await open(page, '/', 'zh-CN');
    await expect(page.locator('.champion-years a')).toHaveCount(7);
    await page.locator('.champion-years').getByRole('link', { name: '2020' }).click();
    await expect(page.locator('.gp-week-absent')).toContainText('缺席');
    await expect(page.locator('.gp-calendar a.gp-week')).toHaveCount(16);
    await page.locator('.gp-calendar a.gp-week').last().click();
    await expect(page.locator('.weekend-top')).toContainText('R17');
    await expect(page.locator('.weekend-scope')).toContainText('#44');
  }, phone));
  await check('Sprint victory with GP disqualification and pit lane starts', () => withPage(mobile, async page => {
    await open(page, '/races', 'zh-CN');
    await page.getByRole('combobox', { name: '比赛赛季' }).selectOption('2025');
    await expect(page.locator('.entry-results .match-card').first()).toContainText('R01');
    await page.getByRole('searchbox', { name: '搜索比赛' }).fill('R02');
    await expect(page.locator('.entry-results .match-card')).toHaveCount(1);
    await page.locator('.entry-results .match-card').click();
    await expect(page.locator('.session-line').first().locator('dd')).toHaveText(['P5', 'P5', '取消成绩', '0']);
    await expect(page.locator('.sprint-line dd')).toHaveText(['P1', 'P1', '8', '8']);
    await expect(page.locator('.garage-table')).toContainText('Charles Leclerc');
    await open(page, '/races/2014-07-27-hungary');
    await expect(page.locator('.session-line dd').nth(1)).toHaveText('Pit lane');
    await expect(page.locator('.sprint-line')).toHaveCount(0);
    await expect(page.locator('.session-notes')).not.toContainText('Gained');
  }, phone));
  await check('global search resolves rounds and keeps qualification separate from pole', () => withPage(desktop, async page => {
    await open(page, '/');
    await page.keyboard.press('Control+k');
    const search = page.locator('.search-dialog input');
    await search.fill('2021 R10');
    await search.press('Enter');
    await expect(page).toHaveURL(/2021-07-18-great-britain/);
    await expect(page.locator('.session-line').first().locator('dd')).toHaveText(['P1', 'P2', 'P1', '25']);
    await expect(page.locator('.sprint-line dd')).toHaveText(['P1', 'P2', '2', '27']);
    await expect(page.locator('.session-notes')).not.toContainText('Official pole');
  }));
  const silverstone = byRace['2024-07-07-great-britain'];
  await check('visible return restores filtered list after opening a race', () => withPage(desktop, async page => {
    await open(page, '/');
    await expect(page.locator('main .archive-photo img')).toBeVisible();
    const menu = page.getByRole('navigation', { name: 'Explore the archive' });
    await expect(menu.getByRole('link')).toHaveCount(8);
    await menu.getByRole('link', { name: /^Races/ }).click();
    await page.getByRole('button', { name: 'Mercedes', exact: true }).click();
    await page.getByRole('searchbox', { name: 'Search races' }).fill('2024 British');
    const rowLink = page.locator('[data-row-id="' + silverstone.id + '"] .entry-date:visible');
    await rowLink.focus();
    const origin = page.url();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(new RegExp(racePath(silverstone)));
    const flag = page.locator('.weekend-head .team-flag');
    await expect(flag).toHaveCount(1);
    await expect.poll(() => flag.evaluateAll(imgs => imgs.every(i => i.complete && i.naturalWidth > 0))).toBe(true);
    await page.getByRole('link', { name: 'Back to Races' }).click();
    await expect(page).toHaveURL(origin);
    await expect(rowLink).toBeFocused();
    await expect(page.getByRole('button', { name: 'Mercedes', exact: true })).toHaveAttribute('aria-pressed', 'true');
  }));
}

async function guideFlow() {
  await check('first visit guide covers 8 topics, completes and stays dismissed', () => withPage(desktop, async page => {
    await page.goto(href('/'), { waitUntil: 'domcontentloaded' });
    const guide = page.getByRole('dialog', { name: 'Site guide' });
    await expect(guide).toBeVisible();
    await expect(guide.getByRole('heading', { name: 'Find your way around' })).toBeFocused();
    await axe(page);
    await page.keyboard.press('Control+k');
    await expect(page.locator('.search-dialog')).toBeHidden();
    for (const heading of [
      'From Stevenage karting to Scuderia Ferrari',
      'Explore the 7 crowns, cabinet and record book',
      'Explore every Grand Prix start',
      'Look up an individual Grand Prix victory',
      'Compare seasons and circuits side by side',
      'Compare qualifying, grid and race results',
      'Explore constructor eras and verify sources'
    ]) {
      await guide.getByRole('button', { name: 'Next' }).click();
      await expect(guide.getByRole('heading', { name: heading })).toBeFocused();
    }
    await guide.getByRole('button', { name: 'Back' }).click();
    await expect(guide.getByText('Step 7 of 8')).toBeVisible();
    await guide.getByRole('navigation', { name: 'Guide topics' }).getByRole('button', { name: 'Eras & Data' }).click();
    await guide.getByRole('button', { name: 'Finish guide' }).click();
    await expect(guide).toBeHidden();
    await page.reload();
    await expect(page.locator('.site-guide')).toBeHidden();
    await expect(page.getByRole('heading', { level: 1, name: 'Lewis Hamilton' })).toBeVisible();
  }, { firstVisit: true }));
}

async function traditionalChineseFlow() {
  await check('Traditional Chinese (zh-TW) switcher, bilingual F1 labels, search and WCAG', () => withPage(desktop, async page => {
    await open(page, '/wins', 'zh-CN');
    await assertTitle(page, '胜场');
    const langMenu = page.locator('.lang-menu');
    await langMenu.locator('summary').click();
    await langMenu.getByRole('button', { name: '繁體中文' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-TW');
    await expect(page).toHaveURL(/lang=zh-TW/);
    await assertTitle(page, '勝場');
    await expect(page.locator('.table-wrap .opponent').first()).toHaveText('巴塞羅那-加泰羅尼亞賽道');
    await axe(page);
    const searchInput = page.locator('.entry-search input');
    await searchInput.fill('銀石');
    await expect(page.locator('tbody tr')).toHaveCount(9);
  }));
}

async function vision() {
  await check('colour-deficiency chart rendering', () => withPage(desktop, async (page, context) => {
    const cdp = await context.newCDPSession(page);
    for (const type of ['deuteranopia', 'protanopia', 'tritanopia']) {
      await cdp.send('Emulation.setEmulatedVisionDeficiency', { type });
      for (const route of ['/', '/wins?view=charts', '/seasons/compare', '/circuits?view=scatter', '/lab']) {
        await open(page, route);
        await expect(page.locator('main svg[role="group"], main svg[role="img"]').first()).toBeVisible();
      }
    }
  }));
  await check('Shareable poster modal renders preview and Barcode switches 3 modes', () => withPage(desktop, async page => {
    await open(page, '/');
    await page.getByRole('button', { name: 'Cumulative' }).click();
    await expect(page).toHaveURL(/chart=curve/);
    await page.getByRole('button', { name: 'Heatmap' }).click();
    await expect(page).toHaveURL(/chart=heatmap/);
    await expect(page.locator('.career-hm-grid')).toBeVisible();
    await page.getByRole('button', { name: 'Share poster' }).click();
    const dialog = page.getByRole('dialog', { name: 'Export Data Poster' });
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('.poster-preview-img')).toBeVisible({ timeout: 10000 });
    await dialog.getByRole('button', { name: 'Close' }).click();
  }));
}

async function screenshots() {
  if (!destination) return;
  await mkdir(destination, { recursive: true });
  const shots = [
    ['home-desktop', '/', desktop, 'zh-CN', 'light'],
    ['home-dark-desktop', '/', desktop, 'zh-CN', 'dark'],
    ['journey-desktop', '/journey', desktop, 'zh-CN', 'light'],
    ['honours-dark-desktop', '/honours', desktop, 'zh-CN', 'dark'],
    ['honours-light-desktop', '/honours', desktop, 'zh-CN', 'light'],
    ['records-desktop', '/records', desktop, 'zh-CN', 'light'],
    ['wins-grid-desktop', '/wins?view=grid', desktop, 'en-GB', 'light'],
    ['race-barcelona-desktop', '/races/2026-06-14-barcelona-catalunya', desktop, 'zh-CN', 'light'],
    ['lab-desktop', '/lab', desktop, 'zh-CN', 'light'],
    ['home-mobile', '/', mobile, 'zh-CN', 'light'],
    ['journey-mobile', '/journey', mobile, 'zh-TW', 'light'],
    ['honours-mobile', '/honours', mobile, 'zh-TW', 'dark']
  ];
  await pooled(shots.map(([name, route, viewport, lang, colorScheme]) => () => check('screenshot ' + name, () => withPage(viewport, async page => {
    await open(page, route, lang);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: join(destination, name + '.png'), animations: 'disabled' });
  }, { colorScheme }))));
}

try {
  if (process.env.QA_BASE_URL) {
    base = process.env.QA_BASE_URL;
  } else {
    server = await createServer({ server: { host: '127.0.0.1', port: 5299, strictPort: true, hmr: false, ws: false } });
    await server.listen();
    base = server.resolvedUrls.local[0];
  }
  browser = await chromium.launch({ executablePath, headless: true });
  console.log('Testing', base);
  await screenshots();
  await vision();
  await raceFlow();
  await winFlow();
  await journeyAndLegacy();
  await keyboardAndLab();
  await archiveNavigation();
  await guideFlow();
  await traditionalChineseFlow();
  await reflow();
  await browserAudit();
} finally {
  await browser?.close();
  await server?.close();
}
if (destination) await writeFile(join(destination, 'browser-report.json'), JSON.stringify({ passed, failed: allFailures }, null, 2));
console.log(`Browser checks: ${passed} passed, ${allFailures.length} failed.`);
if (allFailures.length) process.exitCode = 1;
