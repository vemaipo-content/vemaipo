/** Cria um elemento. Texto entra sempre como texto, nunca como HTML. */
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) k in node ? (node[k] = v) : node.setAttribute(k, v);
  node.append(...children.filter((c) => c != null));
  return node;
}

/** Capa do vídeo: em pé para Shorts, deitada para os outros. */
export function thumb(v, large = false) {
  const url = (name) => `https://i.ytimg.com/vi/${v.id}/${name}.jpg`;
  const img = el('img', { alt: '', loading: large ? 'eager' : 'lazy' });
  // Nem todo vídeo tem todas as capas; o YouTube devolve uma imagem de 120px no lugar.
  const fallback = () => { img.onload = img.onerror = null; img.src = url('hqdefault'); };
  img.onerror = fallback;
  img.onload = () => { if (img.naturalWidth <= 120) fallback(); };
  img.src = url(v.vertical ? 'oar2' : large ? 'maxresdefault' : 'hqdefault');
  return el('div', { className: v.vertical ? 'thumb vertical' : 'thumb' }, img);
}

/** Tira acento e maiúscula mantendo o tamanho, para o destaque cair na letra certa. */
export const fold = (s) => s.normalize('NFC').split('').map((c) => c.normalize('NFD')[0].toLowerCase()[0]).join('');
