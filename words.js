// Ordens styrka. Räknas i bakgrunden efter varje svar och syns som färg i boken, från Wood till Neutron Star.
// Två saker krävs för att ett ord ska stiga: poäng (rätt svar, svårare övningar ger mer) och antal olika dagar
// man svarat rätt. Det går alltså inte att nöta upp ett ord till toppen på en kväll.
import { K } from './balance.js';

export const TIERS = [
  { name: 'Wood', color: '#a9743f', ink: '#2a1a0a' }, { name: 'Iron', color: '#8793a3', ink: '#10151c' }, { name: 'Steel', color: '#c3d0de', ink: '#182230' },
  { name: 'Gold', color: '#f2b632', ink: '#3a2600' }, { name: 'Emerald', color: '#2fbf71', ink: '#062a16' }, { name: 'Crystal', color: '#ee7fd8', ink: '#3a0a32' },
  { name: 'Star', color: '#fff0a0', ink: '#4a3a00' }, { name: 'Neutron Star', color: '#9fe8ff', ink: '#06283a' },
];
const NEED_SCORE = [0, 3, 5, 12, 18, 26, 36, 50];     // poäng som krävs för varje nivå
const NEED_DAYS = [0, 1, 1, 2, 3, 5, 7, 10];          // Steel går att nå första dagen (2026-11-12). Från Gold krävs flera dagar.         // antal olika dagar med rätt svar som krävs
const INTERVAL = [1, 1, 2, 3, 5, 8, 13, 21];          // dagar tills ordet vill repeteras igen, per nivå

// Hur mycket ett rätt svar är värt per övningstyp: känna igen < koppla ord och skrift < plocka fram < stava.
export const WEIGHT = { listen_pick_picture: 1, true_false: 1, picture_pick_word: 1.5, listen_pick_word: 1.5, read_pick_picture: 1.5, en_to_sv: 1.5, sv_to_en: 2, sentence_gap: 2, missing_letter: 2.5, spell_tiles: 3, build_sentence: 3,
  // Nya övningar (balans v18, 2026-11-16). Vikten är densamma som för typen i NEW_AS nedan. Meningarna bokförs inte i ordboken.
  count_pick: 1, count_word: 1.5, picword_sv: 1, picword_hear: 1.5, fix_page: 1, scene_hunt: 2, spell_chant: 3,
  // Räkna med örat (balans v24): välj gruppen (som att höra ett ord och välja bilden) och lägg dem i huset (svårare: att
  // plocka fram rätt antal själv, som att höra ett ord och välja det skrivna). count_pick och count_word görs inte längre.
  count_group: 1, count_house: 1.5,
  ice_block: 1 };      // isblocken ur bossens mur som vanlig övning (v35): hör en färg eller ett tal, välj blocket

// De nya ordövningarna bokförs i ordboken (och i händelsen 'words') under en äldre typ med samma vikt, som bossarnas
// uppgifter (BOSS_AS). En äldre klient räknar då exakt samma ordbok ur samma rader. Övningens eget namn sparas bara i
// svarsloggen (lv_answers, fältet exercise). Ändra aldrig en rad här: vikten för en sparad rad får inte ändras i efterhand.
export const NEW_AS = { count_pick: 'listen_pick_picture', count_word: 'listen_pick_word', picword_sv: 'listen_pick_picture', picword_hear: 'listen_pick_word', fix_page: 'true_false',
  count_group: 'listen_pick_picture', count_house: 'listen_pick_word', ice_block: 'listen_pick_picture' };
// Taltal, för räkneövningen. Ett ord är ett tal om det har kategorin 'number' och står här.
export const NUMS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
export const numOf = (item) => (item && item.cat === 'number' && NUMS[String(item.en).toLowerCase()]) || 0;

// Bossarnas egna uppgifter (game/boss/) bokförs som vanliga stridssvar, med vikten för en övningstyp som redan finns.
// Därför räknar en äldre klient ordboken exakt likadant. Bossuppgiftens eget namn sparas bara i svarsloggen.
//   bildkort (känna igen ordet, med bild eller på ljud)  -> listen_pick_picture, vikt 1
//   ordkort som ska läsas efter att ordet har hörts       -> listen_pick_word, vikt 1,5
//   skrivna ord eller ledtrådar som ska leda till en bild -> read_pick_picture, vikt 1,5
// Ingen bossuppgift ger mer än 1,5: i trollets sista fas bokförs två eller tre ord i samma uppgift, och sfinxens bilduppgifter
// går delvis att lösa på bilderna. (Designnoten föreslog 1,5 och 3 för trollets fas 2 och 3. Det här är med flit lägre.)
export const BOSS_AS = {
  troll_look: 'listen_pick_picture', troll_listen: 'listen_pick_picture', troll_listen_text: 'listen_pick_word',
  troll_order: 'listen_pick_picture', troll_order_text: 'listen_pick_word',
  sphinx_odd: 'listen_pick_picture', sphinx_pattern: 'listen_pick_picture', sphinx_pattern_text: 'read_pick_picture',
  sphinx_clue: 'listen_pick_picture', sphinx_clue_text: 'read_pick_picture',
  stomper: 'listen_pick_picture', giant_hear: 'listen_pick_picture', giant_read: 'read_pick_picture', king: 'listen_pick_picture', shadow: 'listen_pick_picture',
};

export const tierOf = (rec) => { if (!rec) return -1; let t = 0; for (let i = 1; i < TIERS.length; i++) if (rec.s >= NEED_SCORE[i] && rec.d >= NEED_DAYS[i]) t = i; return t; };
export const isDue = (rec, day) => !!rec && day - rec.last >= INTERVAL[tierOf(rec)];
// Vad som fattas till nästa nivå, för bokens detaljruta.
export function nextNeed(rec) {
  const t = tierOf(rec); if (t >= TIERS.length - 1) return null;
  return { tier: TIERS[t + 1], score: Math.max(0, Math.ceil(NEED_SCORE[t + 1] - rec.s)), days: Math.max(0, NEED_DAYS[t + 1] - rec.d) };
}

export const STEEL = 2;      // "inlärt för nu": nivån som ordmätaren och kartans räknare använder

// book: { ordId: { s: poäng, d: dagar med rätt, last: senaste dag, ld: senaste dag med rätt, td: rätt i dag, r: rätt totalt, w: fel totalt,
//                  mt: högsta nivå ordet har nått } }
// mt sjunker aldrig, även om poängen gör det. Den finns för att xp för en ordnivå bara ska ges en gång per ord och nivå.
export function meet(book, id, day) { if (!book[id]) book[id] = { s: 0, d: 0, last: day, ld: -1, td: 0, r: 0, w: 0, mt: 0 }; return book[id]; }
// start: försprång. Är det här första gången ordet möts och svaret är rätt får ordet minst så många poäng.
// Spelet ger inget försprång längre (balans v13). Parametern finns kvar för att gamla svar i loggen ska spelas upp exakt som förut.
// Returnerar { before, after, top, up }: nivån före och efter, högsta nivån före svaret, och up = ordet nådde en ny högsta nivå.
// ---------- Läsfrågorna (balans v33, K.read) ----------
// READ: frågorna där barnet ska hitta den skrivna engelskan utan ljud (bild -> ord, svenska -> engelska). Det var där det
// läsande barnet föll (56 och 63 procent rätt 2026-11-21, mot 80 till 88 på frågorna med ljud).
//   rd  rätta svar på en läsfråga totalt. Under K.read.bridge har korten en ljudknapp (bron från ljud till skrift).
//   rx  fel på läsfrågor sedan senaste rätta. Vid K.read.backAfter får ordet lyssnarfrågor i stället (earMode).
//   rb  rätta lyssnarsvar i öronläget. Vid K.read.backRight går ordet tillbaka till läsfrågorna.
// Fälten räknas fram ur svarsloggen som allt annat i ordboken och påverkar inte poäng eller nivå.
export const READ = ['picture_pick_word', 'sv_to_en'];
const EAR = ['listen_pick_word', 'listen_pick_picture', 'en_to_sv', 'true_false'];
const RK = () => K.read || {};
export const earMode = (rec) => !!rec && !!RK().on && (rec.rx || 0) >= (RK().backAfter || 99);
export const bridgeOn = (rec) => !!RK().on && (!rec || (rec.rd || 0) < (RK().bridge || 0));
function readTrack(rec, right, type) {
  if (READ.includes(type)) { if (right) { rec.rd = (rec.rd || 0) + 1; rec.rx = 0; rec.rb = 0; } else rec.rx = (rec.rx || 0) + 1; return; }
  if (right && EAR.includes(type) && earMode(rec)) { rec.rb = (rec.rb || 0) + 1; if (rec.rb >= (RK().backRight || 2)) { rec.rx = 0; rec.rb = 0; } }
}
export function record(book, id, right, type, day, start = 0) {
  const first = !book[id], rec = meet(book, id, day), before = tierOf(rec);
  if (rec.mt === undefined) rec.mt = Math.max(0, before);    // bok från före balans v2: nivåer som redan nåtts räknas som nådda
  if (rec.last !== day) rec.td = 0;
  rec.last = day;
  if (rec.qday !== day) { rec.qday = day; rec.qn = 0; rec.qw = 0; } rec.qn++; if (!right) rec.qw++;      // frågor och fel i dag (för urvalet i quiz.js)
  readTrack(rec, right, type);
  if (right) {
    let gain = WEIGHT[type] || 1;
    if (rec.ld !== day) { if (rec.ld >= 0 && day - rec.ld >= INTERVAL[before]) gain *= 2; rec.d++; rec.ld = day; }   // ny dag, och extra om det gått lagom lång tid
    if (before >= (K.score ? K.score.fadeFrom : 0)) gain /= 1 + 0.25 * rec.td;   // avtagande samma dag, men först från Steel (balans v27): fem rätt räcker till Steel
    rec.s += gain; rec.td++; rec.r++;
    if (first && start > 0) rec.s = Math.max(rec.s, start);
  } else {
    // Fel: under Gold bara minus 1 (balans v27). Från Gold (balans v31): dagens första fel kostar 2 poäng men tar aldrig ordet
    // under sin nivå, så ett slarvtryck inte gör ett gyllene stopp grått. Ett andra fel samma dag räknas som förut.
    const S = K.score || {};
    if (S.keepFirst && before >= (S.softBelow || 3) && rec.qw === 1) rec.s = Math.max(NEED_SCORE[before], rec.s - 2);
    else rec.s = Math.max(0, before < (S.softBelow || 0) ? rec.s - 1 : rec.s * 0.75 - 1);
    rec.w++;
  }
  const after = tierOf(rec), top = rec.mt;
  if (after > top) rec.mt = after;
  return { before, after, top, up: after > top };
}

// ---------- Svarsloggen i händelser av typen 'words' ----------
// En rad per svar: [ord, övningstyp, 1 rätt | 0 fel | -1 mött utan poäng, försprång]. -1 skrivs för möt-kortet, för ett
// fel svar på en riskfri första fråga och för ett rätt svar som fått hjälp av boken (helped): ordet finns då i boken men
// får inga poäng. Försprånget (fjärde talet) skrivs inte längre (balans v13), men rader som har det spelas upp som förut.
// Formatet är oförändrat, så en äldre klient räknar samma ordbok ur samma rader.
export const logRows = (log) => log.map((l) => [l.id, l.type, (l.free && !l.right) || (l.helped && l.right) ? -1 : l.right ? 1 : 0]);
export function replayRows(book, rows, day) {
  for (const [w, type, r, hs] of rows || []) { if (r < 0) meet(book, w, day); else record(book, w, r > 0, type, day, +hs || 0); }
  return book;
}

// ---------- Ordmätare ----------
// Hur många av orden i en lista som har nått en nivå, och andelen. Används av bossens mätare, kartan och boken.
export const countAt = (book, items, tier = STEEL) => items.filter((it) => tierOf(book[it.id]) >= tier).length;
export const learnedShare = (book, items, tier = STEEL) => (items.length ? countAt(book, items, tier) / items.length : 1);

// Färre ord per värld: behåller bara den första andelen (share) av varje banas nya ord och fraser. Ord som faller bort
// försvinner också ur världens ordlista (alltså ur bossens ord och ur repetitionen), och meningar som använder dem tas bort.
// Innehållet ändras inte, en ny kopia returneras. Används för ung-läget och för K.wordShare i balance.js.
export function thinContent(content, share) {
  if (!(share < 1)) return content;
  const drop = new Set();
  const nodes = content.nodes.map((n) => { const o = { ...n }; for (const key of ['introduce', 'phrases']) { const a = n[key] || [], keep = Math.ceil(a.length * share); a.slice(keep).forEach((id) => drop.add(id)); o[key] = a.slice(0, keep); } return o; });
  return dropWords(content, nodes, drop);
}
// Yngre lägets innehåll (balans v35). Har världen en egen ordlista för yngre läget (fältet young per bana, värld 4) gäller den,
// annars den första andelen av varje banas ord (thinContent). Listan får hämta ord och meningar ur tidigare världar: de ligger
// färdiga i content.borrow och räknas då som världens egna. Fraser är aldrig med.
export function youngContent(content, share) {
  if (!content.nodes.some((n) => n.young)) return thinContent(content, share);
  const B = content.borrow || {}, want = new Set(content.nodes.flatMap((n) => (n.young && n.young.introduce) || [])), drop = new Set(content.items.filter((i) => !want.has(i.id)).map((i) => i.id));
  const nodes = content.nodes.map((n) => { const { young, ...o } = n; return { ...o, introduce: young ? young.introduce.slice() : [], phrases: [] }; }), out = dropWords(content, nodes, drop);
  out.nodes.forEach((n, i) => { const y = content.nodes[i].young; if (y) n.sentences = [...n.sentences, ...(y.sentences || [])]; });
  const { borrow, ...rest } = out;
  return { ...rest, items: [...out.items, ...(B.items || [])], sentences: [...out.sentences, ...(B.sentences || [])] };
}
// Får två ord stå bredvid varandra som svarskort? Ord vars bilder liknar varandra (avoid i innehållet) får inte det.
export const apart = (a, b) => !(a.avoid || []).includes(b.id) && !(b.avoid || []).includes(a.id);
// Tar bort orden i drop ur världens ordlista, och meningarna som använder dem. nodes: banorna med sina nya listor.
function dropWords(content, nodes, drop, mark = (i) => i) {
  const en = new Map(content.items.map((i) => [String(i.en).toLowerCase(), i.id]));
  const uses = (s) => (s.uses && s.uses.length ? s.uses : [...new Set((s.tiles || []).map((t) => en.get(String(t).toLowerCase().replace(/[^a-z' ]/g, ''))).filter(Boolean))]);
  const gone = new Set((content.sentences || []).filter((s) => uses(s).some((u) => drop.has(u))).map((s) => s.id));
  for (const n of nodes) n.sentences = (n.sentences || []).filter((id) => !gone.has(id));
  return { ...content, nodes, items: content.items.filter((i) => !drop.has(i.id)).map(mark), sentences: (content.sentences || []).filter((s) => !gone.has(s.id)) };
}

// Ordlistan för övningarna (balans v33, K.words). skip: småord (a, the, and ...) som inte övas som egna ord. De ligger kvar
// i världens ordlista (märkta noDrill) så att meningarna som använder dem finns kvar, men inga banor inför dem och quiz.js
// frågar inte på dem. max: högst så många nya ord och fraser per bana; de sista nya orden på en längre bana tas bort helt
// (som i thinContent). max 0 = inget tak (ung-läget har redan hälften av orden).
export function drillContent(content, { max = 0, skip = [] } = {}) {
  const sk = new Set(skip), drop = new Set();
  if (!max && !content.items.some((i) => sk.has(i.id))) return content;
  const nodes = content.nodes.map((n) => {
    const o = { ...n }, I = (n.introduce || []).filter((id) => !sk.has(id)), Ph = (n.phrases || []).filter((id) => !sk.has(id));
    let over = max > 0 ? I.length + Ph.length - max : 0;
    const cut = Math.max(0, Math.min(over, I.length - 1)); I.slice(I.length - cut).forEach((id) => drop.add(id)); o.introduce = I.slice(0, I.length - cut);
    over -= cut; o.phrases = over > 0 ? Ph.slice(0, Ph.length - over) : Ph; if (over > 0) Ph.slice(Ph.length - over).forEach((id) => drop.add(id));
    return o;
  });
  return dropWords(content, nodes, drop, (i) => (sk.has(i.id) ? { ...i, noDrill: true } : i));
}

// Vilka övningar som passar ordet just nu. Ord med bild börjar med att lyssna och peka; ord utan bild börjar
// med svensk översättning. Högre nivå ger övningar som kräver mer: läsa, översätta åt andra hållet, stava.
// extra: de nya övningarna (K.ex i balance.js) blandas in med sina andelar. Striderna skickar true; ordgymmet och
// simulatorn anropar utan och får samma listor som förut. Listan blir då 60 platser lång, så att andelarna stämmer när
// quiz.js drar en plats på måfå: varje ny typ får round(andel * 60) platser och resten fylls med de vanliga typerna.
// Om en ny typ inte går att göra just då (inget att räkna, inget felalternativ) väljer quiz.js ur den vanliga listan.
export function tasksFor(item, rec, reading = true, extra = false) {
  let base = baseTasks(item, rec, reading); const E = K.ex;
  if (earMode(rec)) base = base.map((t) => (READ.includes(t) ? 'listen_pick_word' : t));      // öronläget: läsfrågorna byts mot ljud -> skrivet ord
  if (!extra || !rec || !E || !E.on) return base;
  const t = Math.max(0, tierOf(rec)), add = [], n = numOf(item);
  if (n >= E.count.min && n <= E.count.max) {      // räkna med örat (v24): välj gruppen från första mötet, lägg dem i huset från houseFrom
    add.push(['count_group', E.count.group]);
    if (t >= E.count.houseFrom) add.push(['count_house', E.count.house]);
  }
  else if (item.pic && item.pos !== 'phrase') {
    if (t >= E.picword.from && t <= E.picword.to) add.push([reading ? 'picword_sv' : 'picword_hear', E.picword.share]);
    if (E.fix.share > 0 && t >= E.fix.from && item.pos === 'noun') add.push(['fix_page', E.fix.share]);   // av sedan v29
  }
  if (!add.length) return base;
  const N = 60, out = [];
  for (const [type, share] of add) for (let i = 0; i < Math.round(share * N); i++) out.push(type);
  for (let i = 0; out.length < N; i++) out.push(base[i % base.length]);
  return out;
}
function baseTasks(item, rec, reading) {
  if (!reading) {      // barn som inte läser än: nästan bara bilder. Skrivna ord bara med två val.
    const t0 = Math.max(0, tierOf(rec));
    if (!item.pic) return ['en_to_sv'];
    return t0 === 0 ? ['listen_pick_picture'] : t0 < 3 ? ['listen_pick_picture', 'listen_pick_picture', 'true_false'] : ['listen_pick_picture', 'listen_pick_picture', 'true_false', 'picture_pick_word'];
  }
  const t = Math.max(0, tierOf(rec)), pic = !!item.pic, phrase = item.pos === 'phrase', short = item.en.length < 3 || /\s/.test(item.en) || phrase;
  if (phrase) return t < 2 ? ['en_to_sv'] : ['en_to_sv', 'sv_to_en', 'listen_pick_word'];
  if (pic) {
    if (t === 0) return ['listen_pick_picture'];
    if (t === 1) return ['listen_pick_picture', 'picture_pick_word', 'true_false'];
    if (t === 2) return ['picture_pick_word', 'listen_pick_word', 'read_pick_picture'];
    if (t === 3) return short ? ['read_pick_picture', 'sv_to_en'] : ['read_pick_picture', 'sv_to_en', 'missing_letter'];
    return short ? ['sv_to_en', 'listen_pick_word'] : ['sv_to_en', 'missing_letter', 'spell_tiles'];
  }
  if (t === 0) return ['en_to_sv'];
  if (t === 1) return ['en_to_sv', 'listen_pick_word'];
  if (t === 2) return ['en_to_sv', 'sv_to_en', 'listen_pick_word'];
  if (t === 3) return short ? ['sv_to_en', 'listen_pick_word'] : ['sv_to_en', 'missing_letter'];
  return short ? ['sv_to_en', 'listen_pick_word'] : ['sv_to_en', 'missing_letter', 'spell_tiles'];
}
