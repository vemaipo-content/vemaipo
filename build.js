// Monta o site pronto na pasta dist/.
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';

const root = new URL('./', import.meta.url);
const read = async (file) => readFile(new URL(file, root), 'utf8');
const config = JSON.parse(await read('config.json'));
const videos = JSON.parse(await read('videos.json')).filter((v) => !v.hidden && !v.offline);
const dist = new URL('dist/', root);

await rm(dist, { recursive: true, force: true });
await cp(new URL('public/', root), dist, { recursive: true });
await mkdir(new URL('assistir/', dist));

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const template = await read('public/index.html');
function page(video) {
  const title = video?.title ?? config.siteName;
  const image = video ? `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg` : `${config.siteUrl}/logo.png`;
  const values = {
    META: `<meta property="og:title" content="${esc(title)}"><meta property="og:image" content="${esc(image)}">`,
    CHANNEL: `<a class="channel" href="${esc(config.channelUrl)}" target="_blank" rel="noopener">Canal no YouTube</a>`,
    SITE_NAME: esc(config.siteName),
    TITLE: esc(video ? `${video.title} | ${config.siteName}` : config.siteName),
  };
  return template.replace(/\{\{(\w+)\}\}/g, (_, k) => values[k]);
}

await writeFile(new URL('index.html', dist), page());
await writeFile(new URL('admin.html', dist), (await read('public/admin.html')).replaceAll('{{SITE_NAME}}', esc(config.siteName)).replace('{{REPO}}', esc(config.repo)));
await writeFile(new URL('404.html', dist), page());
for (const v of videos) await writeFile(new URL(`assistir/${v.id}.html`, dist), page(v));
await writeFile(new URL('videos.json', dist), JSON.stringify(videos.map(({ id, title, tags, vertical, views = 0 }) => ({ id, title, tags, vertical, views }))));
console.log(`Site montado em dist/ com ${videos.length} vídeos.`);
