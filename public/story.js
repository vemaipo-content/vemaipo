/* O fundo mostra cenas dos vídeos mais vistos do canal: em pé (Shorts) no celular, deitadas no computador.
   São os três quadros que o YouTube tira de dentro de cada vídeo. */
const tall = matchMedia('(orientation: portrait)');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData;

const layer = document.createElement('div');
layer.className = 'story';
layer.setAttribute('aria-hidden', 'true');
const frames = [new Image(), new Image()];
const caption = document.createElement('p');
layer.append(...frames, caption);
document.body.prepend(layer);

let videos = [], video = 0, shot = 0, front = 0, ticket = 0, timer;

function show() {
  clearTimeout(timer);
  const chosen = videos[video];
  if (!chosen) return;
  const mine = ++ticket;
  const next = new Image();
  next.onload = () => {
    if (mine !== ticket) return;
    front = 1 - front;
    frames[front].src = next.src;
    frames[front].classList.add('on');
    frames[1 - front].classList.remove('on');
    caption.textContent = chosen.title;
  };
  next.src = `https://i.ytimg.com/vi/${chosen.id}/${chosen.vertical ? 'oar' : 'maxres'}${shot + 1}.jpg`;
  if (!calm) timer = setTimeout(() => { if (!document.hidden) shot = (shot + 1) % 3; show(); }, 7000);
}

/* A rolagem passa de um vídeo para o outro. */
function scrolled() {
  const max = document.documentElement.scrollHeight - innerHeight;
  const next = max > 200 ? Math.round(Math.min(1, Math.max(0, scrollY / max)) * (videos.length - 1)) : 0;
  if (next === video || next < 0) return;
  video = next; shot = 0;
  show();
}
addEventListener('scroll', scrolled, { passive: true });

try {
  const all = await (await fetch('/videos.json', { cache: 'no-cache' })).json();
  const pick = () => {
    videos = all.filter((v) => v.vertical === tall.matches).sort((a, b) => b.views - a.views).slice(0, 4);
    video = shot = 0;
    show();
  };
  tall.addEventListener('change', pick);
  pick();
} catch { /* sem a lista, o fundo fica liso */ }
