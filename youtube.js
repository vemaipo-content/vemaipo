const ID = /^[\w-]{11}$/;

/** Aceita watch, youtu.be, shorts, live, embed ou o ID puro. */
export function videoId(input) {
  const text = String(input ?? '').trim();
  if (ID.test(text)) return text;
  let url;
  try { url = new URL(/^https?:\/\//.test(text) ? text : `https://${text}`); } catch { return null; }
  const host = url.hostname.replace(/^(www|m|music)\./, '');
  const parts = url.pathname.split('/').filter(Boolean);
  let id = null;
  if (host === 'youtu.be') id = parts[0];
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    id = url.searchParams.get('v') ?? (['shorts', 'live', 'embed'].includes(parts[0]) ? parts[1] : null);
  }
  return ID.test(id ?? '') ? id : null;
}

/** Busca o título público do vídeo. Devolve null se for privado ou não existir. */
export async function videoTitle(id) {
  const target = encodeURIComponent(`https://www.youtube.com/watch?v=${id}`);
  try {
    const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${target}`, { signal: AbortSignal.timeout(6000) });
    return r.ok ? (await r.json()).title : null;
  } catch { return null; }
}

const HEADERS = { 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36', 'Accept-Language': 'pt-BR', Cookie: 'SOCS=CAI' };
const get = (url) => fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(15_000) });
const unxml = (s = '') => s.replace(/&(amp|lt|gt|quot|#39);/g, (_, e) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" })[e]);

/** Shorts têm capa em pé; vídeos normais não. */
export async function isVertical(id) {
  const r = await fetch(`https://i.ytimg.com/vi/${id}/oar2.jpg`, { method: 'HEAD', signal: AbortSignal.timeout(6000) });
  return r.ok;
}

/** true = saiu do ar ou não pode tocar fora do YouTube; false = no ar; null = não deu para saber. */
export async function isOffline(id) {
  try {
    const r = await get(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`);
    return r.ok ? false : [400, 401, 403, 404].includes(r.status) ? true : null;
  } catch { return null; }
}

/** Vídeos do canal: o feed traz os 15 mais novos; a lista de envios completa com os antigos (até 100). */
export async function channelVideos(channelId) {
  const found = new Map();
  const [feed, list] = await Promise.allSettled([
    get(`https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`),
    get(`https://www.youtube.com/playlist?list=UU${channelId.slice(2)}`),
  ]);
  if (feed.value?.ok) {
    for (const [, entry] of (await feed.value.text()).matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
      const pick = (tag) => unxml(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`).exec(entry)?.[1]);
      found.set(pick('yt:videoId'), { title: pick('title'), description: pick('media:description'), published: Date.parse(pick('published')),
        views: Number(/<media:statistics views="(\d+)"/.exec(entry)?.[1] ?? 0) });
    }
  }
  if (list.value?.ok) {
    const html = await list.value.text();
    const data = /ytInitialData = (\{.*?\});<\/script>/s.exec(html)?.[1] ?? '';
    for (const [, id] of data.matchAll(/"videoId":"([\w-]{11})"/g)) if (!found.has(id)) found.set(id, {});
  }
  if (!found.size) throw new Error('o YouTube não respondeu com a lista de vídeos');
  return found;
}

/** Título, descrição, tags e data. O que a página não der, vem do feed. */
export async function videoDetails(id, fromFeed = {}, channelId) {
  let page = {}, published;
  try {
    const html = await (await get(`https://www.youtube.com/watch?v=${id}`)).text();
    page = JSON.parse(/"videoDetails":(\{.*?\}),"(?:annotations|playerConfig|microformat)/s.exec(html)?.[1] ?? '{}');
    published = Date.parse(/"publishDate":"([^"]+)"/.exec(html)?.[1]);
  } catch { /* segue com o feed */ }
  if (page.channelId && page.channelId !== channelId) return null; // não é deste canal
  const title = page.title ?? fromFeed.title ?? await videoTitle(id);
  if (!title) return null;
  return {
    id,
    title: title.replace(/(\s*#[\p{L}\p{N}_]+)+\s*$/u, '').trim() || title,
    description: page.shortDescription ?? fromFeed.description ?? '',
    keywords: page.keywords ?? [],
    published: fromFeed.published || published || Date.now(),
    vertical: await isVertical(id),
    full: Boolean(page.channelId), // veio da página do vídeo, com descrição e tags
  };
}
