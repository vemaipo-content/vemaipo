import { el, thumb, fold } from '/ui.js';
import { reveal, typewriter } from '/motion.js';
import '/intro.js';
import '/story.js';

const $ = (id) => document.getElementById(id);
const PAGE = 18, TOP_TAGS = 8;
const site = document.body.dataset.site;
const input = $('q'), watch = $('watch');
const state = { q: '', tags: [], limit: { long: PAGE, short: PAGE }, allTags: false };
let videos = [], tagCounts = [], homeY = 0, lastId = null;
const counts = new Map();

const words = () => fold(state.q).split(/\s+/).filter(Boolean);
const count = (n) => (n === 1 ? '1 vídeo' : `${n} vídeos`);

/* Busca: toda palavra precisa aparecer no título ou nas tags. Começo de palavra no título vale mais. */
function search() {
  const terms = words();
  const pool = videos.filter((v) => state.tags.every((t) => v.tags.includes(t)));
  if (!terms.length) return pool;
  const scored = [];
  for (const v of pool) {
    let score = 0;
    for (const w of terms) {
      const at = v.key.indexOf(w);
      const s = v.starts.some((x) => x.startsWith(w)) ? 4 : at >= 0 ? 2 : v.tagKeys.some((t) => t.startsWith(w)) ? 3 : v.tagKeys.some((t) => t.includes(w)) ? 1 : 0;
      if (!s) { score = 0; break; }
      score += s;
    }
    if (score) scored.push([score, v]);
  }
  return scored.sort((a, b) => b[0] - a[0]).map((x) => x[1]);
}

function highlight(text) {
  const terms = words();
  if (!terms.length) return [text];
  text = text.normalize('NFC');
  const key = fold(text), hit = new Array(text.length).fill(false);
  for (const w of terms) for (let i = key.indexOf(w); i >= 0; i = key.indexOf(w, i + w.length)) hit.fill(true, i, i + w.length);
  const out = [];
  for (let i = 0; i < text.length;) {
    let j = i;
    while (j < text.length && hit[j] === hit[i]) j++;
    out.push(hit[i] ? el('mark', {}, text.slice(i, j)) : text.slice(i, j));
    i = j;
  }
  return out;
}

function text(v, level, marked) {
  const mk = marked ? highlight : (t) => [t];
  const link = el('a', { href: `/assistir/${v.id}` }, ...mk(v.title));
  link.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    const url = link.getAttribute('href');
    !watch.hidden ? history.replaceState(history.state, '', url) : history.pushState({ inside: true }, '', url);
    route();
  });
  return [
    el(level, { className: 'title' }, link),
    v.tags.length ? el('p', { className: 'sub' }, ...mk(v.tags.slice(0, 3).join(', '))) : null,
  ];
}
const card = (v, level = 'h4', marked = true, large = false) => el('li', { className: 'card' }, thumb(v, large), ...text(v, level, marked));

function tagButton(tag, onclick, pressed) {
  const b = el('button', { type: 'button', className: 'tag', onclick }, tag);
  if (pressed !== undefined) b.setAttribute('aria-pressed', pressed);
  return b;
}

function renderTags() {
  const focused = document.activeElement?.closest('#tags') ? document.activeElement.textContent : null;
  const common = tagCounts.filter((t) => counts.get(t) > 1 || state.tags.includes(t));
  const shown = state.allTags ? common : common.filter((t, i) => i < TOP_TAGS || state.tags.includes(t));
  const nodes = shown.map((t) => tagButton(t, () => toggleTag(t), state.tags.includes(t)));
  if (common.length > shown.length || state.allTags) {
    const b = tagButton(state.allTags ? 'Ver menos' : 'Mais assuntos', () => { state.allTags = !state.allTags; renderTags(); });
    b.classList.add('plain');
    nodes.push(b);
  }
  $('tags').replaceChildren(...nodes);
  $('tags-label').hidden = !nodes.length;
  if (focused) nodes.find((n) => n.textContent === focused)?.focus();
}

/* O título entra palavra por palavra, como narração. */
function narrate(link) {
  link.replaceChildren(...link.textContent.split(' ').flatMap((word, i) => {
    const span = el('span', { className: 'word' }, word);
    span.style.setProperty('--i', i);
    return [span, ' '];
  }));
}

function shelf(kind, name, list) {
  if (!list.length) return [];
  const at = state.limit[kind];
  const more = list.length > at && el('button', { type: 'button', className: 'more', onclick: () => {
    state.limit[kind] += PAGE;
    render();
    document.querySelector(`[data-kind=${kind}]`).children[at].querySelector('a').focus();
  } }, 'Mostrar mais');
  return [el('section', { className: 'shelf' }, el('h3', {}, name),
    el('ul', { className: kind === 'short' ? 'grid shorts' : 'grid', 'data-kind': kind }, ...list.slice(0, at).map((v) => card(v))), more || null)];
}

function render() {
  const filtering = state.q.trim() || state.tags.length;
  const found = search();
  const first = !filtering && found[0];
  const list = first ? found.slice(1) : found;

  $('featured').hidden = !first;
  $('featured').classList.toggle('vertical', !!first?.vertical);
  if (first) {
    const backdrop = thumb(first, true);
    backdrop.classList.add('scene-bg');
    backdrop.setAttribute('aria-hidden', 'true');
    const info = el('div', { className: 'lower' }, el('p', { className: 'kicker' }, 'Vídeo mais novo'), ...text(first, 'h2', false));
    narrate(info.querySelector('a'));
    $('featured').replaceChildren(backdrop, thumb(first, true), info);
  }

  const about = [state.q.trim() && `“${state.q.trim()}”`, ...state.tags].filter(Boolean).join(' + ');
  if (!videos.length) $('heading').replaceChildren('Os primeiros vídeos chegam em breve.');
  else if (!filtering) $('heading').replaceChildren();
  else if (found.length) $('heading').replaceChildren(`${count(found.length)} sobre ${about}`);
  else $('heading').replaceChildren(`Nenhum vídeo sobre ${about}`, el('p', {}, 'Tente uma palavra mais curta ou escolha um dos assuntos acima.'));

  $('shelves').replaceChildren(
    ...shelf('long', 'Vídeos completos', list.filter((v) => !v.vertical)),
    ...shelf('short', 'Shorts', list.filter((v) => v.vertical)),
  );
  $('clear').hidden = !filtering;
  renderTags();
  reveal(document.querySelectorAll('#featured:not([hidden]), #shelves .card'));
}

const resetLimit = () => { state.limit = { long: PAGE, short: PAGE }; };

function homeUrl() {
  const p = new URLSearchParams();
  if (state.q.trim()) p.set('q', state.q.trim());
  state.tags.forEach((t) => p.append('tag', t));
  return p.size ? `/?${p}` : '/';
}
function changed() {
  resetLimit();
  history.replaceState(null, '', homeUrl());
  render();
}
function toggleTag(t) {
  state.tags = state.tags.includes(t) ? state.tags.filter((x) => x !== t) : [...state.tags, t];
  changed();
}

/* Player */
function openVideo(v) {
  const auto = navigator.userActivation?.hasBeenActive ? '&autoplay=1' : '';
  $('player').replaceChildren(el('iframe', {
    title: v.title, allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', allowFullscreen: true,
    referrerPolicy: 'strict-origin-when-cross-origin',
    src: `https://www.youtube-nocookie.com/embed/${v.id}?rel=0&playsinline=1${auto}`,
  }));
  $('stage').classList.toggle('vertical', v.vertical);
  $('share-msg').textContent = '';
  $('watch-title').textContent = v.title;
  $('on-youtube').href = `https://www.youtube.com/watch?v=${v.id}`;
  $('watch-tags').replaceChildren(...v.tags.slice(0, 6).map((t) => tagButton(t, () => {
    Object.assign(state, { q: '', tags: [t] });
    resetLimit();
    history.replaceState(null, '', homeUrl());
    route();
    scrollTo(0, 0);
  })));
  const shared = (o) => o.tags.filter((t) => v.tags.includes(t)).length;
  const related = videos.filter((o) => o !== v && shared(o)).sort((a, b) => shared(b) - shared(a)).slice(0, 5);
  $('related-box').hidden = !related.length;
  $('related').replaceChildren(...related.map((o) => card(o, 'h4', false, !o.vertical)));
  if (watch.hidden) {
    homeY = scrollY;
    lastId = v.id;
    $('page').hidden = true;
    watch.hidden = false;
  }
  reveal($('related').children);
  scrollTo(0, 0);
  $('watch-title').focus({ preventScroll: true });
  document.title = `${v.title} | ${site}`;
}
function leave() {
  if (history.state?.inside) return history.back();
  history.replaceState(null, '', homeUrl());
  route();
}

/* O endereço manda na tela: links, voltar do navegador e recarregar funcionam. */
function route() {
  const id = /^\/assistir\/([\w-]{11})$/.exec(location.pathname)?.[1];
  const video = videos.find((v) => v.id === id);
  if (video) return openVideo(video);
  if (location.pathname !== '/') history.replaceState(null, '', '/');
  const p = new URLSearchParams(location.search);
  state.q = p.get('q') ?? '';
  state.tags = p.getAll('tag').filter((t) => tagCounts.includes(t));
  if (input.value.trim() !== state.q) input.value = state.q;
  const back = !watch.hidden;
  watch.hidden = true;
  $('page').hidden = false;
  $('player').replaceChildren();
  document.title = site;
  render();
  if (back) {
    // Volta para o mesmo ponto da lista, com o foco no vídeo que foi aberto.
    scrollTo(0, homeY);
    document.querySelector(`#page a[href="/assistir/${lastId}"]`)?.focus({ preventScroll: true });
  }
}

input.addEventListener('input', () => { state.q = input.value; changed(); });
$('clear').addEventListener('click', () => { input.value = state.q = ''; state.tags = []; changed(); input.focus(); });
$('close').addEventListener('click', leave);
$('share').addEventListener('click', async () => {
  const url = location.href;
  try {
    if (navigator.share) return await navigator.share({ title: document.title, url });
    await navigator.clipboard.writeText(url);
    $('share-msg').textContent = 'Link copiado.';
  } catch (e) {
    if (e.name !== 'AbortError') $('share-msg').textContent = `Copie o link: ${url}`;
  }
});
history.scrollRestoration = 'manual';
addEventListener('popstate', route);
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !watch.hidden) leave();
  if (e.key === '/' && watch.hidden && document.activeElement !== input) { e.preventDefault(); input.focus(); }
});

try {
  const r = await fetch('/videos.json', { cache: 'no-cache' });
  if (!r.ok) throw new Error(r.status);
  videos = (await r.json()).map((v) => {
    const key = fold(v.title);
    return { ...v, key, starts: key.split(/[^\p{L}\p{N}]+/u), tagKeys: v.tags.map(fold) };
  });
  videos.forEach((v) => v.tags.forEach((t) => counts.set(t, (counts.get(t) ?? 0) + 1)));
  tagCounts = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt')).map(([t]) => t);
  if (location.pathname !== '/') render(); // a página fica pronta atrás do player
  route();
  typewriter(input, videos.map((v) => v.title).filter((t) => t.endsWith('?') && t.length <= 32).slice(0, 6));
} catch {
  $('heading').textContent = 'Não consegui carregar os vídeos. Recarregue a página.';
}
