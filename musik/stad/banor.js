// Världarna och deras banor, i samma ordning som världarna och noderna i karta/data.js. Lägg aldrig till eller flytta mitt i.
//   rec    nivån som banan är gjord för: fienderna räknas efter det en hjälte brukar ha på den nivån
//   kind   bakgrunden (stad.js eller oken.js), fights = en rad per strid: [typ, monster] (typ 1 till 3 eller 'boss')
// Vad banorna övar står i plan.js och kopplas på längst ner. null = skattkistan, på plats CHEST i varje värld.
import { PLAN } from './plan.js';
export const CHEST = 3;
const STADEN = [
  { rec: 1, kind: 'grand', fights: [[1, 'ratta'], [1, 'glufsen'], [1, 'ratta']] },
  { rec: 2, kind: 'skrot', fights: [[1, 'glufsen'], [1, 'ratta'], [2, 'spanaren']] },
  { rec: 3, kind: 'gata', fights: [[1, 'ratta'], [1, 'brunnis'], [2, 'blinkern']] },
  null,
  { rec: 5, kind: 'tunnel', fights: [[1, 'ratta'], [2, 'spanaren'], [2, 'blinkern']] },
  { rec: 6, kind: 'skrot', fights: [[1, 'glufsen'], [2, 'blinkern'], [3, 'bilkrypet']] },
  { rec: 7, kind: 'tak', fights: [[2, 'spanaren'], [2, 'takgast'], [2, 'takgast']] },
  { rec: 9, kind: 'kanal', fights: [[1, 'brunnis'], [2, 'spanaren'], [3, 'bilkrypet']] },
  { rec: 10, kind: 'fabrik', fights: [[1, 'brunnis'], [2, 'blinkern'], [3, 'skrotjatten']] },
  { rec: 11, kind: 'grand', fights: [[2, 'takgast'], [2, 'spanaren'], [3, 'skrotjatten']] },
  { rec: 13, kind: 'torg', boss: true, fights: [[2, 'takgast'], ['boss', 'betongkungen']] },
];
const OKEN = [
  { rec: 15, kind: 'vag', fights: [[1, 'konvoj'], [1, 'stankan'], [1, 'konvoj']] },
  { rec: 15, kind: 'mack', fights: [[1, 'stankan'], [1, 'pumpen'], [2, 'platgam']] },
  { rec: 16, kind: 'spar', fights: [[1, 'konvoj'], [2, 'platgam'], [2, 'dackorm']] },
  null,
  { rec: 17, kind: 'ben', fights: [[1, 'pumpen'], [2, 'platgam'], [3, 'skorpion']] },
  { rec: 17, kind: 'dack', fights: [[1, 'stankan'], [2, 'krockdocka'], [2, 'dackorm']] },
  { rec: 18, kind: 'vag', fights: [[1, 'konvoj'], [2, 'krockdocka'], [3, 'skopan']] },
  { rec: 19, kind: 'storm', fights: [[1, 'pumpen'], [2, 'dackorm'], [3, 'skorpion']] },
  { rec: 19, kind: 'ben', fights: [[2, 'platgam'], [2, 'krockdocka'], [2, 'platgam']] },
  { rec: 20, kind: 'olja', fights: [[1, 'pumpen'], [2, 'stankan'], [3, 'skopan']] },
  { rec: 21, kind: 'dack', fights: [[2, 'krockdocka'], [2, 'dackorm'], [3, 'skorpion']] },
  { rec: 23, kind: 'arena', boss: true, fights: [[2, 'platgam'], ['boss', 'dunderbuss']] },
];
const BUNKERN = [
  { rec: 25, kind: 'lucka', fights: [[1, 'konserv'], [1, 'lyssvamp'], [1, 'konserv']] },
  { rec: 25, kind: 'trapp', fights: [[1, 'konserv'], [2, 'larmfluga'], [1, 'lyssvamp']] },
  { rec: 26, kind: 'forrad', fights: [[1, 'konserv'], [1, 'konserv'], [2, 'stadare']] },
  null,
  { rec: 27, kind: 'ror', fights: [[1, 'lyssvamp'], [2, 'larmfluga'], [3, 'rormask']] },
  { rec: 27, kind: 'panna', fights: [[1, 'konserv'], [2, 'stadare'], [3, 'ugnen']] },
  { rec: 28, kind: 'sov', fights: [[2, 'larmfluga'], [1, 'konserv'], [2, 'stadare']] },
  { rec: 29, kind: 'kontroll', fights: [[2, 'larmfluga'], [2, 'stadare'], [3, 'ugnen']] },
  { rec: 29, kind: 'svamp', fights: [[1, 'lyssvamp'], [1, 'lyssvamp'], [3, 'rormask']] },
  { rec: 30, kind: 'reaktor', fights: [[1, 'konserv'], [2, 'larmfluga'], [3, 'ugnen']] },
  { rec: 31, kind: 'eko', fights: [[2, 'stadare'], [2, 'larmfluga'], [3, 'rormask']] },
  { rec: 33, kind: 'siren', boss: true, fights: [[2, 'larmfluga'], ['boss', 'vralsiren']] },
];
const NATET = [
  { rec: 35, kind: 'port', fights: [[1, 'kub'], [1, 'flimmer'], [1, 'kub']] },
  { rec: 35, kind: 'block', fights: [[1, 'kub'], [2, 'pekare'], [1, 'flimmer']] },
  { rec: 36, kind: 'kabel', fights: [[1, 'flimmer'], [1, 'kub'], [2, 'ljusorm']] },
  null,
  { rec: 37, kind: 'spegel', fights: [[1, 'flimmer'], [2, 'kopia'], [2, 'kopia']] },
  { rec: 37, kind: 'arkad', fights: [[1, 'kub'], [2, 'pekare'], [3, 'skarmtroll']] },
  { rec: 38, kind: 'server', fights: [[1, 'kub'], [2, 'ljusorm'], [3, 'brandvagg']] },
  { rec: 39, kind: 'eko', fights: [[1, 'flimmer'], [2, 'kopia'], [2, 'ljusorm']] },
  { rec: 39, kind: 'spanning', fights: [[2, 'pekare'], [2, 'ljusorm'], [3, 'skarmtroll']] },
  { rec: 40, kind: 'terrass', fights: [[1, 'kub'], [2, 'pekare'], [3, 'brandvagg']] },
  { rec: 41, kind: 'klubb', fights: [[2, 'kopia'], [2, 'ljusorm'], [3, 'skarmtroll']] },
  { rec: 43, kind: 'puls', boss: true, fights: [[2, 'kopia'], ['boss', 'pulsen']] },
];
const TORNET = [
  { rec: 45, kind: 'fot', fights: [[1, 'gnista'], [1, 'vindstrut'], [1, 'gnista']] },
  { rec: 45, kind: 'galler', fights: [[1, 'vindstrut'], [2, 'askrocka'], [1, 'gnista']] },
  { rec: 46, kind: 'antenn', fights: [[1, 'gnista'], [1, 'vindstrut'], [2, 'antennspindel']] },
  null,
  { rec: 47, kind: 'bro', fights: [[1, 'vindstrut'], [2, 'askrocka'], [2, 'askrocka']] },
  { rec: 47, kind: 'moln', fights: [[1, 'gnista'], [2, 'askrocka'], [3, 'glasget']] },
  { rec: 48, kind: 'trafo', fights: [[1, 'gnista'], [2, 'antennspindel'], [3, 'glasget']] },
  { rec: 49, kind: 'tak', fights: [[1, 'vindstrut'], [2, 'antennspindel'], [2, 'askrocka']] },
  { rec: 49, kind: 'hiss', fights: [[1, 'gnista'], [2, 'antennspindel'], [3, 'vakten']] },
  { rec: 50, kind: 'avsats', fights: [[2, 'askrocka'], [3, 'glasget'], [2, 'antennspindel']] },
  { rec: 51, kind: 'kron', fights: [[1, 'gnista'], [3, 'vakten'], [3, 'vakten']] },
  { rec: 53, kind: 'tyst', boss: true, fights: [[2, 'antennspindel'], ['boss', 'tystnaden']] },
];
// xp: första gången en bana klaras, bossen, samma bana igen, förlust. Staden går fort (en nivå per bana). Sedan går det
// långsammare, så att de tio stegen av prylar räcker genom alla fem världarna (docs/musik/varldsplan.md).
const medPlan = (banor, k) => banor.map((L, i) => L && { ...L, bana: PLAN[k].banor[i] });
export const VARLDAR = [
  { id: 'staden', land: 'stad', won: 'wonBoss', xp: { first: 135, boss: 200, again: 45, lost: 15 }, banor: medPlan(STADEN, 0) },
  { id: 'oken', land: 'oken', won: 'wonOken', xp: { first: 65, boss: 100, again: 25, lost: 10 }, banor: medPlan(OKEN, 1) },
  { id: 'bunkern', land: 'bunker', won: 'wonBunkern', xp: { first: 65, boss: 100, again: 25, lost: 10 }, banor: medPlan(BUNKERN, 2) },
  { id: 'natet', land: 'nat', won: 'wonNatet', xp: { first: 65, boss: 100, again: 25, lost: 10 }, banor: medPlan(NATET, 3) },
  { id: 'tornet', land: 'torn', won: 'wonTornet', xp: { first: 65, boss: 100, again: 25, lost: 10 }, banor: medPlan(TORNET, 4) },
];
