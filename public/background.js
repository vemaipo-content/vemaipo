/* Fundo do canal: um mapa de investigação. Fica fraco de propósito, para não atrapalhar a leitura. */
const canvas = document.createElement('canvas');
canvas.className = 'backdrop';
canvas.setAttribute('aria-hidden', 'true');
document.body.prepend(canvas);
const pen = canvas.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const WORDS = ['?', '?', '?', 'ARQUIVO 047', 'CONFIDENCIAL', '23°33′S 46°38′O', '1971', 'SEM RESPOSTA', 'PROVA A'];
const CREAM = '238, 228, 207', RED = '207, 34, 28';
let w = 0, h = 0, pins = [], notes = [], flight, last = 0, frame = 0;

const random = (min, max) => min + Math.random() * (max - min);

// Anotações nascem mais nas laterais, onde quase não há texto.
// Cada uma tem o seu lugar (lado e altura), para não caírem umas sobre as outras.
function note(slot, age = 0) {
  const side = slot % 2 ? random(.8, .93) : random(.07, .2);
  const text = WORDS[Math.floor(Math.random() * WORDS.length)];
  return { text, x: side * w, y: (.2 + .23 * Math.floor(slot / 2) + random(0, .1)) * h, size: text === '?' ? random(40, 110) : random(13, 18), tilt: random(-.2, .2), age, life: random(9, 16) };
}

function route() {
  const right = Math.random() < .5;
  return {
    from: [right ? -80 : w + 80, random(.15, .9) * h],
    bend: [w * random(.3, .7), random(-.2, 1.1) * h],
    to: [right ? w + 80 : -80, random(.15, .9) * h],
    t: 0,
  };
}
const along = ({ from, bend, to }, t) => [0, 1].map((i) => (1 - t) ** 2 * from[i] + 2 * (1 - t) * t * bend[i] + t ** 2 * to[i]);

function resize() {
  const ratio = Math.min(devicePixelRatio, 2);
  w = innerWidth; h = innerHeight;
  canvas.width = w * ratio; canvas.height = h * ratio;
  pen.setTransform(ratio, 0, 0, ratio, 0, 0);
  const total = Math.min(34, Math.round((w * h) / 45000));
  pins = Array.from({ length: total }, () => ({ x: random(0, w), y: random(0, h), vx: random(-7, 7), vy: random(-7, 7), phase: random(0, 6) }));
  notes = Array.from({ length: w < 760 ? 4 : 8 }, (_, i) => note(i, random(0, 8)));
  flight = route();
  draw(0);
}

function draw(dt) {
  pen.clearRect(0, 0, w, h);

  // Meridianos e paralelos de um mapa antigo, deslizando devagar.
  const shift = (performance.now() / 260) % 120;
  pen.strokeStyle = `rgba(${CREAM}, .04)`;
  pen.lineWidth = 1;
  pen.beginPath();
  for (let x = shift - 120; x < w; x += 120) { pen.moveTo(x, 0); pen.quadraticCurveTo(x + 40, h / 2, x, h); }
  for (let y = 60; y < h; y += 120) { pen.moveTo(0, y); pen.quadraticCurveTo(w / 2, y - 30, w, y); }
  pen.stroke();

  // Fios vermelhos entre os alfinetes que estão perto.
  for (const p of pins) {
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.x < 0 || p.x > w) p.vx *= -1;
    if (p.y < 0 || p.y > h) p.vy *= -1;
  }
  for (let i = 0; i < pins.length; i++) {
    for (let j = i + 1; j < pins.length; j++) {
      const a = pins[i], b = pins[j], d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d > 250) continue;
      pen.strokeStyle = `rgba(${RED}, ${.42 * (1 - d / 250)})`;
      pen.beginPath(); pen.moveTo(a.x, a.y); pen.lineTo(b.x, b.y); pen.stroke();
    }
  }
  for (const p of pins) {
    pen.fillStyle = `rgba(${RED}, ${.45 + .2 * Math.sin(performance.now() / 700 + p.phase)})`;
    pen.beginPath(); pen.arc(p.x, p.y, 3.5, 0, 7); pen.fill();
  }

  // Interrogações e carimbos aparecem e somem.
  pen.textAlign = 'center';
  notes.forEach((n, i) => {
    n.age += dt;
    if (n.age > n.life) notes[i] = n = note(i);
    const alpha = Math.sin((Math.PI * n.age) / n.life) * .16;
    pen.save();
    pen.translate(n.x, n.y - n.age * 3);
    pen.rotate(n.tilt);
    pen.fillStyle = `rgba(${CREAM}, ${alpha})`;
    pen.font = `800 ${n.size}px Shoulders, Impact, sans-serif`;
    pen.fillText(n.text, 0, 0);
    if (n.text === 'CONFIDENCIAL') {
      const half = pen.measureText(n.text).width / 2 + 10;
      pen.strokeStyle = `rgba(${RED}, ${alpha * 3})`;
      pen.lineWidth = 2;
      pen.strokeRect(-half, -n.size - 4, half * 2, n.size + 14);
    }
    pen.restore();
  });

  // Um avião cruza o mapa deixando a rota pontilhada.
  flight.t += dt / 22;
  if (flight.t > 1.25) flight = route();
  const t = Math.min(flight.t, 1);
  pen.setLineDash([5, 9]);
  pen.strokeStyle = `rgba(${CREAM}, .2)`;
  pen.lineWidth = 1.5;
  pen.beginPath();
  for (let k = 0; k <= 40; k++) pen.lineTo(...along(flight, Math.max(0, t - .45) + (Math.min(t, .45) * k) / 40));
  pen.stroke();
  pen.setLineDash([]);
  const [x, y] = along(flight, t), [nx, ny] = along(flight, t + .01);
  pen.save();
  pen.translate(x, y);
  pen.rotate(Math.atan2(ny - y, nx - x));
  pen.fillStyle = `rgba(${CREAM}, .4)`;
  pen.beginPath();
  for (const point of [[16, 0], [3, -3], [-3, -15], [-7, -15], [-4, -3], [-12, -2], [-15, -7], [-17, -7], [-15, 0], [-17, 7], [-15, 7], [-12, 2], [-4, 3], [-7, 15], [-3, 15], [3, 3]]) pen.lineTo(...point);
  pen.fill();
  pen.restore();
}

// 30 quadros por segundo bastam; para com a aba escondida, com o vídeo aberto ou a pedido do aparelho.
function loop(now) {
  frame = requestAnimationFrame(loop);
  if (now - last < 33) return;
  const dt = Math.min((now - last) / 1000, .1);
  last = now;
  if (document.getElementById('watch')?.hidden !== false) draw(dt);
}
function play() {
  cancelAnimationFrame(frame);
  if (!calm.matches) frame = requestAnimationFrame(loop);
}

addEventListener('resize', resize);
calm.addEventListener('change', play);
resize();
play();
