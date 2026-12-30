/* Abertura de documentário: toca uma vez por visita, só na página inicial, e qualquer toque pula. */
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!calm && location.pathname === '/' && !location.search && !sessionStorage.getItem('abertura')) {
  sessionStorage.setItem('abertura', '1');
  const line = (className, text) => Object.assign(document.createElement('p'), { className, textContent: text });
  const intro = document.createElement('div');
  intro.className = 'intro';
  intro.setAttribute('aria-hidden', 'true');
  intro.append(line('intro-small', `${document.body.dataset.site} apresenta`), line('intro-big', 'Toda história começa com uma pergunta.'));
  document.body.append(intro);
  document.body.classList.add('opening');
  const end = () => {
    document.body.classList.remove('opening');
    intro.classList.add('out');
    setTimeout(() => intro.remove(), 900);
    removeEventListener('keydown', end);
  };
  const timer = setTimeout(end, 2900);
  for (const type of ['pointerdown', 'keydown']) addEventListener(type, () => { clearTimeout(timer); end(); }, { once: true });
}
