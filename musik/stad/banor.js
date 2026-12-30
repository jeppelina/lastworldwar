// Världarna och deras banor, i samma ordning som världarna och noderna i karta/data.js.
//   nr     banans fasta nummer i det sparade spelet. Ändra det aldrig. En ny bana får läggas var som helst i ordningen, och får
//          då nästa lediga nummer i världen. Ordningen här är den som syns på kartan, nr är den som sparas (B.doneOf i bag.js)
//   kind   bakgrunden (stad.js eller oken.js), fights = en rad per strid: [typ, monster] (typ 1 till 3 eller 'boss')
// Vad banorna övar står i plan.js och kopplas på längst ner. kista = skattkistan.
//   boss   världens sista bana, mitt = bossen mitt i världen
import { PLAN } from './plan.js';
const STADEN = [
  { nr: 0, kind: 'grand', fights: [[1, 'ratta'], [1, 'glufsen'], [1, 'ratta']] },
  { nr: 1, kind: 'skrot', fights: [[1, 'glufsen'], [1, 'ratta'], [2, 'spanaren']] },
  { nr: 2, kind: 'gata', fights: [[1, 'ratta'], [1, 'brunnis'], [2, 'blinkern']] },
  { nr: 3, kista: true },
  { nr: 11, kind: 'tunnel', fights: [[1, 'glufsen'], [2, 'blinkern'], [1, 'brunnis']] },
  { nr: 4, kind: 'tunnel', fights: [[1, 'ratta'], [2, 'spanaren'], [2, 'blinkern']] },
  { nr: 5, kind: 'skrot', fights: [[1, 'glufsen'], [2, 'blinkern'], [3, 'bilkrypet']] },
  { nr: 12, kind: 'kanal', fights: [[1, 'brunnis'], [2, 'takgast'], [2, 'spanaren']] },
  { nr: 13, kind: 'tunnel', mitt: true, fights: [[2, 'blinkern'], ['boss', 'rulltrappa']] },
  { nr: 6, kind: 'tak', fights: [[2, 'spanaren'], [2, 'takgast'], [2, 'takgast']] },
  { nr: 14, kind: 'gata', fights: [[1, 'ratta'], [2, 'blinkern'], [3, 'bilkrypet']] },
  { nr: 7, kind: 'kanal', fights: [[1, 'brunnis'], [2, 'spanaren'], [3, 'bilkrypet']] },
  { nr: 15, kind: 'kanal', fights: [[1, 'glufsen'], [2, 'takgast'], [3, 'skrotjatten']] },
  { nr: 8, kind: 'fabrik', fights: [[1, 'brunnis'], [2, 'blinkern'], [3, 'skrotjatten']] },
  { nr: 16, kind: 'fabrik', fights: [[1, 'ratta'], [2, 'takgast'], [3, 'bilkrypet']] },
  { nr: 9, kind: 'grand', fights: [[2, 'takgast'], [2, 'spanaren'], [3, 'skrotjatten']] },
  { nr: 10, kind: 'torg', boss: true, fights: [[2, 'takgast'], ['boss', 'betongkungen']] },
];
const OKEN = [
  { nr: 0, kind: 'vag', fights: [[1, 'konvoj'], [1, 'stankan'], [1, 'konvoj']] },
  { nr: 1, kind: 'mack', fights: [[1, 'stankan'], [1, 'pumpen'], [2, 'platgam']] },
  { nr: 12, kind: 'mack', fights: [[1, 'pumpen'], [1, 'konvoj'], [2, 'platgam']] },
  { nr: 2, kind: 'spar', fights: [[1, 'konvoj'], [2, 'platgam'], [2, 'dackorm']] },
  { nr: 3, kista: true },
  { nr: 13, kind: 'vag', fights: [[1, 'stankan'], [2, 'krockdocka'], [1, 'konvoj']] },
  { nr: 4, kind: 'ben', fights: [[1, 'pumpen'], [2, 'platgam'], [3, 'skorpion']] },
  { nr: 5, kind: 'dack', fights: [[1, 'stankan'], [2, 'krockdocka'], [2, 'dackorm']] },
  { nr: 14, kind: 'spar', fights: [[1, 'konvoj'], [2, 'dackorm'], [2, 'krockdocka']] },
  { nr: 15, kind: 'storm', mitt: true, fights: [[2, 'platgam'], ['boss', 'rotor']] },
  { nr: 6, kind: 'vag', fights: [[1, 'konvoj'], [2, 'krockdocka'], [3, 'skopan']] },
  { nr: 16, kind: 'spar', fights: [[1, 'pumpen'], [2, 'platgam'], [3, 'skorpion']] },
  { nr: 7, kind: 'storm', fights: [[1, 'pumpen'], [2, 'dackorm'], [3, 'skorpion']] },
  { nr: 8, kind: 'ben', fights: [[2, 'platgam'], [2, 'krockdocka'], [2, 'platgam']] },
  { nr: 17, kind: 'dack', fights: [[1, 'stankan'], [2, 'krockdocka'], [3, 'skopan']] },
  { nr: 9, kind: 'olja', fights: [[1, 'pumpen'], [2, 'stankan'], [3, 'skopan']] },
  { nr: 10, kind: 'dack', fights: [[2, 'krockdocka'], [2, 'dackorm'], [3, 'skorpion']] },
  { nr: 11, kind: 'arena', boss: true, fights: [[2, 'platgam'], ['boss', 'dunderbuss']] },
];
const BUNKERN = [
  { nr: 0, kind: 'lucka', fights: [[1, 'konserv'], [1, 'lyssvamp'], [1, 'konserv']] },
  { nr: 1, kind: 'trapp', fights: [[1, 'konserv'], [2, 'larmfluga'], [1, 'lyssvamp']] },
  { nr: 12, kind: 'sov', fights: [[1, 'lyssvamp'], [1, 'konserv'], [2, 'stadare']] },
  { nr: 2, kind: 'forrad', fights: [[1, 'konserv'], [1, 'konserv'], [2, 'stadare']] },
  { nr: 3, kista: true },
  { nr: 4, kind: 'ror', fights: [[1, 'lyssvamp'], [2, 'larmfluga'], [3, 'rormask']] },
  { nr: 13, kind: 'ror', fights: [[1, 'konserv'], [2, 'stadare'], [2, 'larmfluga']] },
  { nr: 5, kind: 'panna', fights: [[1, 'konserv'], [2, 'stadare'], [3, 'ugnen']] },
  { nr: 14, kind: 'trapp', fights: [[1, 'lyssvamp'], [2, 'larmfluga'], [3, 'rormask']] },
  { nr: 15, kind: 'reaktor', mitt: true, fights: [[2, 'stadare'], ['boss', 'dykaren']] },
  { nr: 6, kind: 'sov', fights: [[2, 'larmfluga'], [1, 'konserv'], [2, 'stadare']] },
  { nr: 7, kind: 'kontroll', fights: [[2, 'larmfluga'], [2, 'stadare'], [3, 'ugnen']] },
  { nr: 8, kind: 'svamp', fights: [[1, 'lyssvamp'], [1, 'lyssvamp'], [3, 'rormask']] },
  { nr: 16, kind: 'forrad', fights: [[1, 'konserv'], [2, 'stadare'], [3, 'rormask']] },
  { nr: 9, kind: 'reaktor', fights: [[1, 'konserv'], [2, 'larmfluga'], [3, 'ugnen']] },
  { nr: 17, kind: 'lucka', fights: [[1, 'lyssvamp'], [2, 'larmfluga'], [3, 'ugnen']] },
  { nr: 10, kind: 'eko', fights: [[2, 'stadare'], [2, 'larmfluga'], [3, 'rormask']] },
  { nr: 11, kind: 'siren', boss: true, fights: [[2, 'larmfluga'], ['boss', 'vralsiren']] },
];
const NATET = [
  { nr: 0, kind: 'port', fights: [[1, 'kub'], [1, 'flimmer'], [1, 'kub']] },
  { nr: 1, kind: 'block', fights: [[1, 'kub'], [2, 'pekare'], [1, 'flimmer']] },
  { nr: 12, kind: 'spanning', fights: [[1, 'flimmer'], [1, 'kub'], [2, 'pekare']] },
  { nr: 2, kind: 'kabel', fights: [[1, 'flimmer'], [1, 'kub'], [2, 'ljusorm']] },
  { nr: 3, kista: true },
  { nr: 4, kind: 'spegel', fights: [[1, 'flimmer'], [2, 'kopia'], [2, 'kopia']] },
  { nr: 5, kind: 'arkad', fights: [[1, 'kub'], [2, 'pekare'], [3, 'skarmtroll']] },
  { nr: 13, kind: 'kabel', fights: [[1, 'flimmer'], [2, 'ljusorm'], [2, 'kopia']] },
  { nr: 14, kind: 'server', fights: [[1, 'kub'], [2, 'pekare'], [3, 'brandvagg']] },
  { nr: 15, kind: 'spegel', mitt: true, fights: [[2, 'pekare'], ['boss', 'virus']] },
  { nr: 6, kind: 'server', fights: [[1, 'kub'], [2, 'ljusorm'], [3, 'brandvagg']] },
  { nr: 7, kind: 'eko', fights: [[1, 'flimmer'], [2, 'kopia'], [2, 'ljusorm']] },
  { nr: 8, kind: 'spanning', fights: [[2, 'pekare'], [2, 'ljusorm'], [3, 'skarmtroll']] },
  { nr: 16, kind: 'arkad', fights: [[1, 'flimmer'], [2, 'kopia'], [3, 'brandvagg']] },
  { nr: 9, kind: 'terrass', fights: [[1, 'kub'], [2, 'pekare'], [3, 'brandvagg']] },
  { nr: 17, kind: 'port', fights: [[1, 'kub'], [2, 'ljusorm'], [3, 'skarmtroll']] },
  { nr: 10, kind: 'klubb', fights: [[2, 'kopia'], [2, 'ljusorm'], [3, 'skarmtroll']] },
  { nr: 11, kind: 'puls', boss: true, fights: [[2, 'kopia'], ['boss', 'pulsen']] },
];
const TORNET = [
  { nr: 0, kind: 'fot', fights: [[1, 'gnista'], [1, 'vindstrut'], [1, 'gnista']] },
  { nr: 1, kind: 'galler', fights: [[1, 'vindstrut'], [2, 'askrocka'], [1, 'gnista']] },
  { nr: 2, kind: 'antenn', fights: [[1, 'gnista'], [1, 'vindstrut'], [2, 'antennspindel']] },
  { nr: 3, kista: true },
  { nr: 12, kind: 'antenn', fights: [[1, 'vindstrut'], [1, 'gnista'], [2, 'askrocka']] },
  { nr: 4, kind: 'bro', fights: [[1, 'vindstrut'], [2, 'askrocka'], [2, 'askrocka']] },
  { nr: 5, kind: 'moln', fights: [[1, 'gnista'], [2, 'askrocka'], [3, 'glasget']] },
  { nr: 6, kind: 'trafo', fights: [[1, 'gnista'], [2, 'antennspindel'], [3, 'glasget']] },
  { nr: 13, kind: 'galler', fights: [[1, 'vindstrut'], [2, 'antennspindel'], [3, 'glasget']] },
  { nr: 14, kind: 'moln', mitt: true, fights: [[2, 'askrocka'], ['boss', 'askmoln']] },
  { nr: 7, kind: 'tak', fights: [[1, 'vindstrut'], [2, 'antennspindel'], [2, 'askrocka']] },
  { nr: 15, kind: 'antenn', fights: [[1, 'gnista'], [2, 'askrocka'], [3, 'vakten']] },
  { nr: 8, kind: 'hiss', fights: [[1, 'gnista'], [2, 'antennspindel'], [3, 'vakten']] },
  { nr: 16, kind: 'moln', fights: [[1, 'vindstrut'], [2, 'antennspindel'], [3, 'glasget']] },
  { nr: 9, kind: 'avsats', fights: [[2, 'askrocka'], [3, 'glasget'], [2, 'antennspindel']] },
  { nr: 17, kind: 'trafo', fights: [[1, 'gnista'], [2, 'askrocka'], [3, 'vakten']] },
  { nr: 10, kind: 'kron', fights: [[1, 'gnista'], [3, 'vakten'], [3, 'vakten']] },
  { nr: 11, kind: 'tyst', boss: true, fights: [[2, 'antennspindel'], ['boss', 'tystnaden']] },
];
// xp: första gången en bana klaras, bossen i mitten, sista bossen, samma bana igen, förlust. Lika i alla världar, och ungefär
// två nivåer per värld (Jesper 2026-12-30: samma takt som det engelska spelet, där barnen fick en nivå på 6 till 8 strider).
// Med fyra nivåer per steg av prylar (TUNE.levelPerTier) räcker Skrot i värld 1 och 2 och Garage i 3 och 4, och Krom kommer i 5.
export const LVL = 700, XP = { first: 80, mitt: 120, boss: 200, again: 27, lost: 10 };
// banor[i] = banan på plats i på kartan (null = kistan), nr[i] = dess nummer i det sparade spelet, kista = kistans plats.
// rec = nivån som banan är gjord för: den som ett barn har som har spelat varje bana före en gång. Den räknas fram här.
let summa = 0;
const varld = (id, land, won, rader, k) => ({ id, land, won, nr: rader.map((L) => L.nr), kista: rader.findIndex((L) => L.kista), banor: rader.map((L, i) => {
  if (L.kista) return null; const rec = 1 + Math.floor(summa / LVL); summa += L.boss ? XP.boss : L.mitt ? XP.mitt : XP.first; return { ...L, rec, bana: PLAN[k].banor[i] };
}) });
export const VARLDAR = [
  varld('staden', 'stad', 'wonBoss', STADEN, 0),
  varld('oken', 'oken', 'wonOken', OKEN, 1),
  varld('bunkern', 'bunker', 'wonBunkern', BUNKERN, 2),
  varld('natet', 'nat', 'wonNatet', NATET, 3),
  varld('tornet', 'torn', 'wonTornet', TORNET, 4),
];
