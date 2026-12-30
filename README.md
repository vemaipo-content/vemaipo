# VEMAIPO

Site com busca dos vídeos do canal, publicado em https://vemaipo.com.br pelo GitHub Pages.

- Os vídeos novos entram sozinhos (GitHub Actions, a cada 30 minutos; pode atrasar).
- Para editar um vídeo, mude o `videos.json` no GitHub e ponha `"manual": true` nele.
- Para tirar um vídeo do site, ponha `"hidden": true` nele.
- Assuntos automáticos: `assuntos.js`.
- Para ver no computador: `npm start`.
