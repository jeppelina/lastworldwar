// Uppdragen i Sentence Volcano (v39, K.quest i balance.js): tre gånger skickas barnet tillbaka till en tidigare värld för att hitta
// det som är borta. Efter bana 3 till Sun Desert, efter bana 6 till Mushroom Swamp, efter bana 9 till Word Forest.
//   after  banan (1 är den första) i världen K.quest.world som ska vara klarad innan uppdraget kommer
//   world  dit barnet skickas (index, 0 = Word Forest)
//   pool   ord som det yngre läget aldrig har mött i den världen. De tas först om de är omötta, sedan världens svagaste ord.
// Händelsen 'quest' (payload.q = id, nyckel quest:<id>) säger att uppdraget är klart. En äldre klient hoppar över den.
export const QUESTS = [
  { id: 'desert', after: 3, world: 1, pool: ['camel', 'cup', 'pants', 'old', 'new', 'thirsty'] },
  { id: 'swamp', after: 6, world: 2, pool: ['read_a_book', 'ride_a_bike', 'smile', 'cry', 'laugh'] },
  { id: 'forest', after: 9, world: 0, pool: ['sword', 'shield', 'breakfast', 'jump_high'] },
];
export const QLINES = [{ id: 'q_where', en: 'Where is it?' }, { id: 'q_found', en: 'You found it!' }];
// Uppdraget som väntar: det första som inte är klart, om banan före det är klarad. done(i) = är världens bana med index i klarad?
export const pendingQuest = (quests, done) => { const q = QUESTS.find((x) => !(quests || {})[x.id]); return q && done(q.after - 1) ? q : null; };
export const questsDone = (quests) => QUESTS.filter((q) => (quests || {})[q.id]).length;
// Tre ord att leta efter. items: världens alla ord med bild. book: ordboken.
export function questWords(q, items, book, n = 3) {
  const by = Object.fromEntries(items.map((i) => [i.id, i])), fresh = q.pool.filter((id) => by[id] && !book[id]).map((id) => by[id]);
  const weak = items.filter((i) => i.pic && book[i.id] && !fresh.includes(i)).sort((a, b) => book[a.id].s - book[b.id].s || q.pool.includes(b.id) - q.pool.includes(a.id)), out = [];
  for (const i of [...fresh, ...weak]) if (out.length < n && out.every((o) => o.en !== i.en && o.sv !== i.sv && !(o.avoid || []).includes(i.id) && !(i.avoid || []).includes(o.id))) out.push(i);
  return out;
}
