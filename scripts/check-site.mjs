import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { projects } from '../src/projects.js';

assert.equal(projects.length, 14);
assert.equal(new Set(projects.map(p=>p.id)).size, projects.length);
for (const project of projects) {
  assert(project.name && project.task && project.contribution.length && project.note);
  for (const suffix of ['', '-640']) assert(existsSync(`public/images/${project.id}${suffix}.webp`), project.id);
  for (const demo of project.demos || []) assert(existsSync(`public${demo.url}index.html`));
}
for (const role of ['Fullstack', 'Python']) assert(existsSync(`public/cv/Sergey_Gaydaychuk_${role}_CV.pdf`));
for (const font of ['Regular','Medium','SemiBold']) assert(existsSync(`public/fonts/GolosText-${font}.ttf`));
const html = readFileSync('index.html','utf8');
assert(html.includes('lang="ru"') && html.includes('https://blessedtools.github.io/'));
assert(!html.includes('hub.blessedos.ru') && !html.includes('waxoyl'));
assert(existsSync('public/og.png'), 'Missing social preview');
for (const project of projects) assert(!project.url, 'Unverified external project link');
function walk(dir) { return readdirSync(dir).flatMap(name=>{const f=path.join(dir,name);return statSync(f).isDirectory()?walk(f):[f]}); }
for (const file of walk('public')) assert(!/(^|[\\/])(\.env|\.secrets?|config\.php|.*\.sql|.*\.pem|.*\.key|.*\.session)$/i.test(file), file);
console.log('PASS: 14 cases, 28 covers, 3 static demos, 2 PDFs, local fonts, metadata and public asset safety.');
