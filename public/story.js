/* O fundo conta a história de uma investigação. A rolagem faz o desenho avançar:
   a pergunta, as pistas, a prova e a resposta. Os traços são de um quadro de 1600 x 900. */
const SCENES = [
  ['A pergunta', `
    <path class="red" d="M1240 250c0-75 50-120 122-120s120 44 120 108c0 90-112 92-112 190v34"/>
    <path class="red" d="M1370 525v4"/>
    <circle cx="190" cy="430" r="42"/>
    <path d="M150 500q40-30 80 0l26 150-30 8-16-100 6 280h-32l-4-170-4 170h-32l6-280-16 100-30-8z"/>
    <path d="M60 842h330"/>
    <path class="dash" d="M250 425C520 330 900 300 1210 270"/>`],
  ['As pistas', `
    <path d="M60 300q60-90 190-70t150-40 90 60-40 130 30 120-120 90-90-60-130-10-80-120z"/>
    <path d="M1180 520q90-70 170-20t170-30 40 120-90 90 0 120-110 50-70-110-110-60z"/>
    <path class="red" d="M190 330C500 20 1100 80 1400 600"/>
    <circle class="red" cx="190" cy="330" r="14"/><circle class="red" cx="1400" cy="600" r="14"/>
    <path d="M786 168l34 6 16-46 14 2-2 52 40 10 14-18 10 2-6 30-4 32-10-2-6-20-40-8-22 48-14-2 8-52-34-10z"/>
    <path d="M120 760h180m-180 26h120M1270 250h200m-200 26h130"/>`],
  ['A prova', `
    <path d="M70 230h120l30 36h190v400H70z"/>
    <path d="M110 320h250m-250 46h250m-250 46h190m-190 46h250m-250 46h150"/>
    <path class="red" d="M120 590l200-44 12 56-200 44z"/>
    <path d="M1230 150l270 36-30 250-270-36z"/>
    <path d="M1240 360l70-90 50 60 40-40 62 110"/>
    <circle cx="1270" cy="640" r="120"/><circle cx="1270" cy="640" r="102"/>
    <path d="M1355 725l130 130-30 26-128-132"/>
    <path class="red" d="M420 300C700 180 950 420 1220 300M420 560c250 120 500-30 740 80"/>`],
  ['A resposta', `
    <path d="M1330 250c-70 0-120 52-120 116 0 46 30 70 48 100 10 18 14 30 14 46h116c0-16 4-28 14-46 18-30 48-54 48-100 0-64-50-116-120-116z"/>
    <path d="M1276 540h108m-100 28h92m-70 28h48"/>
    <path class="red" d="M1300 512l-14-120 44 46 44-46-14 120"/>
    <path class="red" d="M1330 190v-70m128 122 48-48m-304 48-48-48m382 172h68m-456 0h-68"/>
    <circle cx="210" cy="460" r="42"/>
    <path d="M170 530q40-30 80 0l60-70 22 20-66 100 4 260h-32l-28-170-28 170h-32l6-280-16 100-30-8z"/>
    <path d="M80 842h330"/>
    <path class="dash" d="M340 460C640 560 900 520 1190 400"/>`],
];

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (n) => Math.min(1, Math.max(0, n));

const layer = document.createElement('div');
layer.className = 'story';
layer.setAttribute('aria-hidden', 'true');
layer.innerHTML = SCENES.map(([, art]) => `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid meet">${art}</svg>`).join('')
  + `<ol>${SCENES.map(([name]) => `<li>${name}</li>`).join('')}</ol>`;
document.body.prepend(layer);

const scenes = [...layer.querySelectorAll('svg')];
const acts = [...layer.querySelectorAll('li')];
// Os tracejados não podem ser "desenhados" (o traço já é em pedaços): só aparecem.
layer.querySelectorAll('path:not(.dash), circle').forEach((shape) => shape.setAttribute('pathLength', '1'));

let queued = false;
function update() {
  queued = false;
  const max = document.documentElement.scrollHeight - innerHeight;
  const at = (max > 200 ? clamp(scrollY / max) : 0) * (SCENES.length - 1);
  scenes.forEach((scene, i) => {
    const near = clamp(1.5 - Math.abs(at - i) * 2);
    scene.style.opacity = near;
    scene.style.setProperty('--left', calm ? 0 : 1 - clamp((at - i + .75) / .75));
  });
  acts.forEach((act, i) => act.classList.toggle('on', i === Math.round(at)));
}
const request = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };

addEventListener('scroll', request, { passive: true });
addEventListener('resize', request);
// A lista de vídeos chega depois e muda a altura da página.
new ResizeObserver(request).observe(document.getElementById('page'));
// Um instante em branco antes, para o primeiro ato ser desenhado diante de quem chega.
setTimeout(request, 100);
