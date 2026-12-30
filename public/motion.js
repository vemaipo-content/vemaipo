/* Movimento de documentário. Quem pede menos movimento no aparelho vê tudo parado. */
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const seen = new Set();
let order = 0;

const observer = new IntersectionObserver((entries) => {
  order = 0;
  for (const { isIntersecting, target } of entries) {
    if (!isIntersecting) continue;
    observer.unobserve(target);
    target.style.setProperty('--delay', `${Math.min(order++, 8) * 90}ms`);
    target.classList.replace('wait', 'enter');
  }
}, { rootMargin: '0px 0px -40px' });

/** Cada vídeo entra em cena uma vez só: digitar na busca não faz a tela piscar. */
export function reveal(nodes) {
  if (calm) return;
  observer.disconnect();
  for (const node of nodes) {
    const key = node.querySelector('a')?.getAttribute('href');
    if (!key || (seen.has(key) && !node.classList.contains('wait'))) continue;
    seen.add(key);
    node.classList.add('wait');
  }
  document.querySelectorAll('.wait').forEach((n) => observer.observe(n));
}

/** Máquina de escrever: a busca vai sugerindo perguntas reais do canal. */
export function typewriter(input, questions) {
  const first = input.placeholder;
  const list = [first, ...questions];
  if (calm || list.length < 2) return;
  let i = 0, at = first.length, step = -1;
  const pen = document.createElement('canvas').getContext('2d');
  // Pergunta comprida: a letra encolhe o bastante para caber inteira. A altura fica igual.
  const fit = (question) => {
    input.style.fontSize = input.style.height = '';
    const { fontWeight, fontSize, fontFamily } = getComputedStyle(input);
    pen.font = `${fontWeight} ${fontSize} ${fontFamily}`;
    const scale = (input.clientWidth - 4) / pen.measureText(question).width;
    if (scale >= 1) return;
    input.style.height = `${input.offsetHeight}px`;
    input.style.fontSize = `${parseFloat(fontSize) * scale}px`;
  };
  const tick = () => {
    let wait = step > 0 ? 75 : 30;
    if (document.activeElement === input || input.value) {
      input.placeholder = first;
      fit('');
      i = 0; at = first.length; step = -1; wait = 1500;
    } else {
      at += step;
      input.placeholder = list[i].slice(0, at) || '\u00a0';
      if (step > 0 && at >= list[i].length) { step = -1; wait = 2600; }
      else if (step < 0 && at <= 0) { step = 1; i = (i + 1) % list.length; fit(list[i]); wait = 400; }
    }
    setTimeout(tick, wait);
  };
  setTimeout(tick, 3200);
}
