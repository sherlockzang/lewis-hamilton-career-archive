import { spawnSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { byRace, circuits, races, records, seasonStats, wins } from '../src/archive.js';

const repository = process.argv[2] || 'lewis-hamilton-career-archive';
if (!/^[a-z0-9][a-z0-9.-]*$/i.test(repository)) throw new Error('Pass the GitHub repository name.');
const base = repository.endsWith('.github.io') ? '/' : '/' + repository + '/';
const root = fileURLToPath(new URL('../', import.meta.url));
const build = spawnSync('npm', ['run', 'build', '--', '--base', base], { cwd: root, stdio: 'inherit' });
if (build.error) throw build.error;
if (build.status !== 0) process.exit(build.status || 1);

const output = join(root, 'dist');
const html = await readFile(join(output, 'index.html'), 'utf8');
const winPath = row => '/wins/' + (row.number ?? `entry-${row.id}`);

const routes = new Set([
  '/journey', '/timeline', '/races', '/wins', '/career',
  '/career/mclaren', '/career/mercedes', '/career/ferrari',
  '/seasons', '/seasons/compare', '/stats', '/circuits', '/lab', '/honours', '/records',
  '/data', '/data/coverage', '/data/sources', '/data/issues', '/data/changelog', '/data/methodology',
  '/sources', '/about',
  ...races.map(row => '/races/' + row.id),
  ...races.map(row => '/races/' + row.code),
  ...wins.map(winPath),
  ...Object.keys(circuits).map(id => '/circuits/' + id),
  ...records.map(row => '/records/' + row.id),
  ...[...seasonStats, ...races].map(row => '/seasons/' + row.season)
]);

await Promise.all([...routes].map(async route => {
  if (!/^\/[a-z\d_-]+(?:\/[a-z\d_-]+)*$/i.test(route)) throw new Error('Invalid archive route: ' + route);
  const folder = join(output, route.slice(1));
  await mkdir(folder, { recursive: true });
  await writeFile(join(folder, 'index.html'), html);
}));
await writeFile(join(output, '404.html'), html);
await writeFile(join(output, '.nojekyll'), '');
console.log('Prepared', routes.size + 1, 'Pages entry points at', base);
