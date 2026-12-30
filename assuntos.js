// Assuntos automáticos: se o título (ou a descrição) tiver uma destas palavras, o vídeo ganha a tag.
// Para criar um assunto novo, copie uma linha. Escreva sem acento e em minúscula.
// O * no fim aceita qualquer terminação: "cientista*" pega cientista e cientistas.
const ASSUNTOS = {
  'aviação': 'aviao avioes aeronave* piloto* voo voos aeroporto* helicoptero* varig',
  'crimes': 'crime* criminos* policia* assassin* sequestr* roub* pris* serial zodiaco cooper fbi',
  'mistérios': 'misteri* sumiu sumiram desaparec* segredo* secret* codigo* resposta enigma* inexplic*',
  'guerra': 'guerra* exercito* metralhadora* soldado* militar* atacou atacaram bomba* blind* batalha*',
  'ciência': 'ciencia* cientista* nuclear* fisica quimic* ceu terra atomic* radia* experimento* cerebro',
  'espaço': 'espaco planeta* lua marte nasa astronauta* foguete* galaxia* terra',
  'natureza': 'animal animais lago* oceano* floresta* emu emus vulc* tubar* passaro* bicho*',
  'invenções': 'inventou inventor* invenc* inventad* teclado* relogio* origem',
  'história': 'histori* imperio* seculo* antig* egito roma guerra* rei rainha',
  'países': 'eua cuba russia china japao brasil coreia pais paises',
  'viagens': 'viagem viagens viajar',
};

export const plain = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const rules = Object.entries(ASSUNTOS).map(([tag, words]) => {
  const alt = words.split(/\s+/).map((w) => (w.endsWith('*') ? `${w.slice(0, -1)}[a-z]*` : w)).join('|');
  return [tag, new RegExp(`(?<![a-z0-9])(?:${alt})(?![a-z0-9])`)];
});

/** Limpa a lista: minúsculas, sem # e sem repetir ("ciencia" e "ciência" contam como a mesma). */
export function cleanTags(tags) {
  const seen = new Map();
  for (const t of Array.isArray(tags) ? tags : []) {
    const tag = String(t).trim().replace(/^#/, '').replace(/\s+/g, ' ').toLowerCase().slice(0, 40);
    if (tag && !seen.has(plain(tag))) seen.set(plain(tag), tag);
  }
  return [...seen.values()].slice(0, 20);
}

/** Até 3 assuntos (o título vale mais que a descrição), seguidos das tags que você pôs no YouTube. */
export function autoTags({ title, description = '', keywords = [] }) {
  const match = (text) => rules.filter(([, re]) => re.test(plain(text))).map(([tag]) => tag);
  const topics = [...new Set([...match(title), ...match(`${keywords.join(' ')} ${description}`)])].slice(0, 3);
  return cleanTags([...topics, ...keywords.filter((k) => !['vap', 'vemaipo', 'shorts'].includes(plain(k)))]);
}
