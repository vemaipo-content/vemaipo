/* Admin sem servidor: lê e grava o videos.json direto no GitHub, com a chave de quem administra.
   Cada gravação publica o site de novo. */
import { el, thumb, fold } from '/ui.js';

const $ = (id) => document.getElementById(id);
const repo = document.body.dataset.repo;
let token = sessionStorage.getItem('chave') ?? localStorage.getItem('chave');
let videos = [], editing = null;

async function github(path, options = {}) {
  const r = await fetch(`https://api.github.com/repos/${repo}${path}`, {
    cache: 'no-store', ...options,
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' },
  });
  if (r.ok) return r.status === 204 ? null : r.json();
  const why = { 401: 'Chave inválida ou vencida.', 403: 'A chave não tem permissão para isso.', 404: 'A chave não alcança o repositório.' }[r.status];
  throw Object.assign(new Error(why ?? `O GitHub respondeu com erro ${r.status}.`), { status: r.status });
}

async function read() {
  const file = await github('/contents/videos.json?ref=main');
  const bytes = Uint8Array.from(atob(file.content.replace(/\n/g, '')), (c) => c.charCodeAt(0));
  return { sha: file.sha, list: JSON.parse(new TextDecoder().decode(bytes)) };
}

/* Lê a versão mais nova, aplica a mudança e grava. Se alguém gravou no meio, tenta de novo. */
async function change(what, apply) {
  $('msg').textContent = 'Salvando...';
  for (let attempt = 0; ; attempt++) {
    try {
      const { sha, list } = await read();
      apply(list);
      const bytes = new TextEncoder().encode(`${JSON.stringify(list, null, 2)}\n`);
      const content = btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(''));
      await github('/contents/videos.json', { method: 'PUT', body: JSON.stringify({ message: `Admin: ${what}`, content, sha, branch: 'main' }) });
      videos = list;
      render();
      $('msg').textContent = 'Salvo. O site atualiza em cerca de 1 minuto.';
      return true;
    } catch (e) {
      if (e.status !== 409 || attempt >= 2) { $('msg').textContent = e.message; return false; }
    }
  }
}

function edit(v) {
  editing = v?.id ?? null;
  $('video-form').reset();
  $('url').value = v ? `https://youtu.be/${v.id}` : '';
  $('url').readOnly = !!v;
  $('title').value = v?.title ?? '';
  $('tags').value = v?.tags.join(', ') ?? '';
  $('vertical').checked = !!v?.vertical;
  $('form-title').textContent = v ? 'Editar vídeo' : 'Adicionar vídeo';
  $('editor').open = !!v;
  if (v) { $('editor').scrollIntoView({ behavior: 'smooth', block: 'center' }); $('title').focus({ preventScroll: true }); }
}

function row(v) {
  const state = v.hidden ? 'escondido' : v.offline ? 'fora do ar no YouTube' : null;
  const info = [v.vertical ? 'Short' : 'Completo', v.views != null && `${v.views} ${v.views === 1 ? 'visualização' : 'visualizações'}`, v.tags.join(', ') || 'sem assunto', state];
  return el('li', { className: state ? 'row off' : 'row' },
    thumb(v),
    el('div', {}, el('p', { className: 'title' }, v.title), el('p', { className: 'sub' }, info.filter(Boolean).join(' · '))),
    el('div', { className: 'buttons' },
      el('button', { className: 'link', type: 'button', onclick: () => edit(v) }, 'Editar'),
      el('button', { className: 'link', type: 'button', onclick: () => change(`${v.hidden ? 'mostra' : 'esconde'} ${v.title}`, (list) => {
        const item = list.find((x) => x.id === v.id);
        if (item) item.hidden = !v.hidden || undefined;
      }) }, v.hidden ? 'Mostrar' : 'Esconder')));
}

function render() {
  const term = fold($('filter').value.trim());
  const shown = videos.filter((v) => fold(`${v.title} ${v.tags.join(' ')}`).includes(term));
  $('total').textContent = `${shown.length} de ${videos.length} vídeos`;
  $('list').replaceChildren(...shown.map(row));
}

async function lastRun() {
  const { workflow_runs: [run] } = await github('/actions/workflows/publicar.yml/runs?per_page=1');
  if (!run) return;
  const when = new Date(run.created_at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  const state = run.status !== 'completed' ? 'publicando agora...' : run.conclusion === 'success' ? 'no ar' : 'falhou (tente buscar de novo)';
  $('run').textContent = `Última publicação: ${when}, ${state}`;
  if (run.status !== 'completed') setTimeout(() => lastRun().catch(() => {}), 8000);
}

function leave(message = '') {
  sessionStorage.removeItem('chave'); localStorage.removeItem('chave');
  token = null;
  $('panel').hidden = $('logout').hidden = true;
  $('login').hidden = false;
  $('login-msg').textContent = message;
}

async function enter() {
  ({ list: videos } = await read());
  $('login').hidden = true;
  $('panel').hidden = $('logout').hidden = false;
  render();
  lastRun().catch((e) => { $('run').textContent = e.message; });
}

$('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  token = $('token').value.trim();
  try {
    await enter();
    ($('remember').checked ? localStorage : sessionStorage).setItem('chave', token);
    $('login-form').reset();
    $('login-msg').textContent = '';
  } catch (err) { leave(err.message); }
});
$('logout').addEventListener('click', () => leave());
$('filter').addEventListener('input', render);
$('cancel').addEventListener('click', () => edit(null));

$('video-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = editing ?? /(?:youtu\.be\/|[?&]v=|\/shorts\/|\/live\/|^)([\w-]{11})(?![\w-])/.exec($('url').value.trim())?.[1];
  if (!id) { $('msg').textContent = 'Esse link não parece ser de um vídeo do YouTube.'; return; }
  const data = {
    title: $('title').value.trim(), vertical: $('vertical').checked,
    tags: [...new Set($('tags').value.split(',').map((t) => t.trim().replace(/^#/, '').toLowerCase()).filter(Boolean))],
  };
  $('save').disabled = true;
  const ok = await change(data.title, (list) => {
    const item = list.find((x) => x.id === id);
    if (item) Object.assign(item, data, { manual: true, hidden: undefined });
    else list.unshift({ id, ...data, published: Date.now(), manual: true });
  });
  if (ok) edit(null);
  $('save').disabled = false;
});

$('sync').addEventListener('click', async () => {
  $('sync').disabled = true;
  try {
    await github('/actions/workflows/publicar.yml/dispatches', { method: 'POST', body: JSON.stringify({ ref: 'main' }) });
    $('run').textContent = 'Buscando no YouTube e publicando...';
    setTimeout(() => lastRun().catch(() => {}), 6000);
  } catch (e) { $('msg').textContent = e.message; }
  setTimeout(() => { $('sync').disabled = false; }, 15000);
});

if (token) enter().catch((e) => leave(e.message));
