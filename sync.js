// Atualiza o videos.json com o que há no canal. Uso: node sync.js [--full]
// --full também relê título e assuntos dos vídeos que já estão no site.
// No videos.json: "manual": true protege o que você editou; "hidden": true tira o vídeo do site.
import { readFile, writeFile } from 'node:fs/promises';
import { channelVideos, videoDetails, isOffline } from './youtube.js';
import { autoTags } from './assuntos.js';

const full = process.argv.includes('--full');
const FILE = new URL('./videos.json', import.meta.url);
const { channelId } = JSON.parse(await readFile(new URL('./config.json', import.meta.url), 'utf8'));
const videos = new Map(JSON.parse(await readFile(FILE, 'utf8')).map((v) => [v.id, v]));
const found = await channelVideos(channelId);

let added = 0, failed = 0, partial = 0;
const gone = [];
for (const id of new Set([...videos.keys(), ...found.keys()])) {
  const old = videos.get(id);
  if (old?.hidden) continue;
  try {
    const offline = await isOffline(id);
    if (offline === null) { failed++; continue; }
    if (offline) { if (old && !old.offline) gone.push(old); continue; }
    if (old) delete old.offline;
    if (old && (old.manual || !full)) continue;
    const v = await videoDetails(id, found.get(id), channelId);
    if (v && !v.full) partial++;
    // Sem a página do vídeo (YouTube bloqueou), não troca o que já estava certo.
    if (!v || (old && !v.full)) continue;
    videos.set(id, { id, title: v.title, tags: autoTags(v), vertical: v.vertical, published: old?.published ?? v.published });
    if (!old) added++;
  } catch { failed++; }
}

// Muitos "fora do ar" de uma vez costuma ser bloqueio do YouTube, não vídeo apagado.
if (gone.length > 3 && gone.length > videos.size / 4) console.warn(`${gone.length} vídeos pareceram fora do ar; ignorei por segurança.`);
else for (const v of gone) v.offline = true;

// Visualizações (o feed traz as dos 15 mais novos). Só na revisão diária, para não gravar a toda hora.
if (full) for (const [id, { views }] of found) if (views && videos.has(id)) videos.get(id).views = views;

const list = [...videos.values()].sort((a, b) => b.published - a.published);
await writeFile(FILE, `${JSON.stringify(list, null, 2)}\n`);
console.log(`${added} vídeo(s) novo(s), ${failed} sem resposta, ${partial} sem a página do vídeo, ${list.length} no arquivo.`);
