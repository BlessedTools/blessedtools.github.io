import './style.css';
import { createIcons, Menu, X, Send, Download, Layers, Plus, Search, ExternalLink, Copy, Check, Github, ChevronUp } from 'lucide';
import { projects } from './projects.js';

const icons = { Menu, X, Send, Download, Layers, Plus, Search, ExternalLink, Copy, Check, Github, ChevronUp };
const icon = (name) => `<i data-lucide="${name}"></i>`;
const escape = (value) => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (selector) => document.querySelector(selector);
const grid = $('#project-grid');
const dialog = $('#project-dialog');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let filter = 'all';
let query = '';
let expanded = false;
let returnFocus = null;
let currentProject = null;
let transitionPending = false;

function renderIcons() { createIcons({ icons, attrs: { 'aria-hidden': 'true' } }); }

const revealObserver = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
  for (const entry of entries) if (entry.isIntersecting) {
    entry.target.classList.add('is-visible');
    revealObserver.unobserve(entry.target);
  }
}, { rootMargin: '0px 0px 40px 0px', threshold: .04 }) : null;

function renderGrid() {
  const found = projects.filter((p) => (filter === 'all' || p.categories.includes(filter)) && `${p.name} ${p.subtitle} ${p.summary} ${p.stack.join(' ')}`.toLocaleLowerCase('ru').includes(query));
  const shown = filter === 'all' && !query && !expanded ? found.slice(0, 6) : found;
  grid.innerHTML = shown.map((p, index) => `<article class="project" data-reveal>
    <a class="project-link" href="#project/${p.id}" aria-label="Открыть кейс ${escape(p.name)}">
      <div class="project-cover"><img src="/images/${p.id}.webp" srcset="/images/${p.id}-640.webp 640w, /images/${p.id}.webp 1280w" sizes="(max-width:760px) calc(100vw - 40px), (max-width:1280px) 46vw, 577px" width="1280" height="853" ${index < 2 ? 'loading="eager"' : 'loading="lazy"'} decoding="async" alt="${escape(p.subtitle)} — иллюстрация проекта" /></div>
      <div class="project-heading"><h3>${escape(p.name)}</h3><span class="project-plus" aria-hidden="true">${icon('plus')}</span></div>
      <p class="project-kind">${escape(p.kind)}</p><p class="project-summary">${escape(p.summary)}</p>
      <span class="project-stack">${escape(p.stack.slice(0, 4).join(' / '))}</span>
    </a></article>`).join('');
  $('#empty-state').hidden = found.length !== 0;
  $('.show-more-row').hidden = shown.length >= found.length;
  $('#results-status').textContent = `Показано проектов: ${shown.length}. Найдено: ${found.length}.`;
  renderIcons();
  for (const card of grid.querySelectorAll('.project')) {
    if (revealObserver && !reducedMotion.matches) revealObserver.observe(card);
    else card.classList.add('is-visible');
  }
}

function changeGrid() {
  if (document.startViewTransition && !reducedMotion.matches && !transitionPending) {
    transitionPending = true;
    document.startViewTransition(renderGrid).finished.catch(() => {}).finally(() => { transitionPending = false; });
  } else renderGrid();
}

for (const button of document.querySelectorAll('[data-filter]')) button.addEventListener('click', () => {
  filter = button.dataset.filter;
  for (const item of document.querySelectorAll('[data-filter]')) item.setAttribute('aria-pressed', String(item === button));
  changeGrid();
});
$('#project-search').addEventListener('input', (event) => { query = event.target.value.trim().toLocaleLowerCase('ru'); renderGrid(); });
$('#show-all').addEventListener('click', () => {
  expanded = true;
  renderGrid();
  // Keep the focus inside the newly expanded results, not on the now-hidden command.
  grid.querySelectorAll('a')[6]?.focus({ preventScroll: true });
});
$('#reset-search').addEventListener('click', () => {
  query = ''; filter = 'all'; $('#project-search').value = '';
  for (const button of document.querySelectorAll('[data-filter]')) button.setAttribute('aria-pressed', String(button.dataset.filter === 'all'));
  renderGrid(); $('#project-search').focus();
});

const demoRecords = [
  { name: 'Студия Север', city: 'Кемерово', category: 'Услуги', website: false },
  { name: 'Мастерская Пример', city: 'Кемерово', category: 'Автосервис', website: false },
  { name: 'Городской сервис', city: 'Кемерово', category: 'Автосервис', website: true },
  { name: 'Студия Линия', city: 'Томск', category: 'Услуги', website: true },
  { name: 'Технический центр', city: 'Томск', category: 'Автосервис', website: false }
];
let demoResults = [];

function parserDemo() {
  return `<section class="demo" aria-label="Демонстрация фильтров парсера"><div class="demo-heading"><strong>Пример результата парсера</strong><span>Демонстрационные записи</span></div>
    <form class="demo-form" id="demo-form"><label>Город<select name="city"><option value="">Все города</option><option>Кемерово</option><option>Томск</option></select></label><label>Категория<select name="category"><option value="">Все категории</option><option>Автосервис</option><option>Услуги</option></select></label><button class="button primary" type="submit">Найти${icon('search')}</button></form>
    <label class="demo-checkbox"><input type="checkbox" id="demo-without-site" />Только компании без сайта</label>
    <div class="demo-table-wrap"><table><caption class="sr-only">Результаты демонстрационной выборки</caption><thead><tr><th scope="col">Компания</th><th scope="col">Город</th><th scope="col">Категория</th><th scope="col">Сайт</th></tr></thead><tbody id="demo-rows"></tbody></table></div>
    <div class="demo-results"><span id="demo-count" role="status" aria-live="polite"></span><button type="button" class="text-action" id="export-demo">Скачать CSV${icon('download')}</button></div></section>`;
}

function updateDemo() {
  const form = $('#demo-form');
  if (!form) return;
  const values = new FormData(form);
  demoResults = demoRecords.filter((row) => (!values.get('city') || row.city === values.get('city')) && (!values.get('category') || row.category === values.get('category')) && (!$('#demo-without-site').checked || !row.website));
  $('#demo-rows').innerHTML = demoResults.length ? demoResults.map((row) => `<tr><td>${escape(row.name)}</td><td>${escape(row.city)}</td><td>${escape(row.category)}</td><td>${row.website ? 'Есть' : 'Нет'}</td></tr>`).join('') : '<tr><td colspan="4">Нет записей по этим условиям</td></tr>';
  $('#demo-count').textContent = `Найдено: ${demoResults.length}`;
  $('#export-demo').disabled = demoResults.length === 0;
}

function exportDemo() {
  const cell = (value) => `"${String(value).replaceAll('"', '""')}"`;
  const data = [['Компания', 'Город', 'Категория', 'Сайт'], ...demoResults.map((r) => [r.name, r.city, r.category, r.website ? 'Есть' : 'Нет'])];
  const url = URL.createObjectURL(new Blob(['\ufeff', data.map((r) => r.map(cell).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'parser-demo.csv'; anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function openProject(p) {
  if (currentProject?.id === p.id && dialog.open) return;
  if (!dialog.open) returnFocus = document.activeElement;
  currentProject = p;
  $('#case-content').innerHTML = `<figure class="case-figure"><img src="/images/${p.id}.webp" width="1280" height="853" alt="${escape(p.subtitle)}"/><figcaption>Иллюстрация сценария проекта, не снимок интерфейса.</figcaption></figure>
    <div class="case-body"><p class="case-kind">${escape(p.kind)}</p><h2 id="case-title">${escape(p.name)}</h2><p class="case-subtitle">${escape(p.subtitle)}</p>
    <div class="case-columns"><section><h3>Задача</h3><p>${escape(p.task)}</p><p class="case-stack">${escape(p.stack.join(' / '))}</p></section><section><h3>Мой вклад</h3><ul>${p.contribution.map((item) => `<li>${escape(item)}</li>`).join('')}</ul></section></div>
    <p class="case-note">${escape(p.note)}</p>
    ${p.demo === 'parser' ? parserDemo() : ''}
    ${p.demos ? `<section class="case-bottom"><h3>Демо шаблонов</h3><div class="demos-list">${p.demos.map((d) => `<a class="button secondary" href="${escape(d.url)}" target="_blank" rel="noopener noreferrer">${escape(d.label)}${icon('external-link')}</a>`).join('')}</div></section>` : ''}
    <div class="case-actions"><a class="button primary" href="https://t.me/dev_blessed" target="_blank" rel="noopener noreferrer">Обсудить проект${icon('send')}</a><button type="button" class="text-action" id="copy-project">Ссылка на кейс${icon('copy')}</button><span class="case-action-status" id="case-copy-status" role="status" aria-live="polite"></span></div></div>`;
  renderIcons();
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  $('#close-dialog').focus({ preventScroll: true });
  $('#copy-project').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(location.href); $('#case-copy-status').textContent = 'Ссылка скопирована'; }
    catch { $('#case-copy-status').textContent = 'Ссылка на кейс — в адресной строке браузера'; }
  });
  if (p.demo === 'parser') {
    $('#demo-form').addEventListener('submit', (event) => { event.preventDefault(); updateDemo(); });
    $('#demo-without-site').addEventListener('change', updateDemo);
    $('#export-demo').addEventListener('click', exportDemo);
    updateDemo();
  }
}

function closeProject(updateHash = false) {
  if (dialog.open) dialog.close();
  currentProject = null;
  if (updateHash && location.hash.startsWith('#project/')) history.replaceState(null, '', '#projects');
  if (returnFocus?.isConnected && returnFocus !== document.body) returnFocus.focus({ preventScroll: true });
  returnFocus = null;
}

function route() {
  const match = /^#project\/([a-z0-9-]+)$/.exec(location.hash);
  if (match) {
    const p = projects.find((item) => item.id === match[1]);
    if (p) openProject(p);
    else { closeProject(); history.replaceState(null, '', '#projects'); }
  } else if (dialog.open) closeProject();
}
window.addEventListener('hashchange', route);
$('#close-dialog').addEventListener('click', () => closeProject(true));
dialog.addEventListener('cancel', (event) => { event.preventDefault(); closeProject(true); });
dialog.addEventListener('click', (event) => {
  const rect = dialog.getBoundingClientRect();
  if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) closeProject(true);
});

const menuToggle = $('#menu-toggle');
function closeMenu() { $('#navigation').classList.remove('is-open'); menuToggle.setAttribute('aria-expanded', 'false'); menuToggle.setAttribute('aria-label', 'Открыть меню'); }
menuToggle.addEventListener('click', () => {
  const open = !$('#navigation').classList.contains('is-open');
  $('#navigation').classList.toggle('is-open', open); menuToggle.setAttribute('aria-expanded', String(open)); menuToggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
});
$('#navigation').addEventListener('click', (event) => { if (event.target.closest('a')) closeMenu(); });
document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') { closeMenu(); menuToggle.focus(); } });
$('#copy-email').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText('dev.blessed@yandex.com'); $('#copy-status').textContent = 'Email скопирован'; }
  catch { $('#copy-status').textContent = 'dev.blessed@yandex.com'; }
});

if ('IntersectionObserver' in window) {
  const navObserver = new IntersectionObserver((entries) => {
    const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
    if (!visible) return;
    for (const link of document.querySelectorAll('#navigation a')) {
      if (link.hash === `#${visible.target.id}`) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }, { rootMargin: '-15% 0px -45% 0px', threshold: [0, .1, .3] });
  for (const section of document.querySelectorAll('#projects,#experience,#about,#resume')) navObserver.observe(section);
}

renderGrid();
document.documentElement.classList.add('motion-ready');
route();
