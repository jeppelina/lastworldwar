// Meningarna till "Gör bilden" (make_picture) och "Placera" (place_it), v38. De hör inte till någon bana: en mening kan komma
// i vilken strid som helst när barnet har mött alla ord i uses (picReady i picture.js).
//   want   sakerna som ska ligga i ringen och hur många. 'ball:red' = färgad boll, 'car:big' och 'car:small' = storlek.
//   thing, spot   Placera: saken och platsen (on, under eller in) i rummet (room.js). Bara saker som room.js kan rita.
// Ljud: audio/s/<id>.mp3 och .slow.mp3 (prototypes/audio/gen_pictasks.py). Ändras en mening ska klippet tas bort och göras om.
const N = { one: 1, two: 2, three: 3, four: 4, five: 5 }, OF = { mice: 'mouse', leaves: 'leaf', foxes: 'fox', fish: 'fish', tomatoes: 'tomato' };
const COLORS = ['red', 'green', 'blue', 'yellow', 'black', 'white', 'orange', 'pink', 'purple', 'brown'];
// Meningen läses isär: [a, an, one ... five] [big, small eller en färg] sak, en eller två gånger.
function make(en) {
  const want = {}, uses = [];
  for (const part of en.toLowerCase().replace('.', '').split(' and ')) {
    const w = part.split(' '), n = N[w[0]] || 1, mod = w.length === 3 ? w[1] : '', last = w[w.length - 1], id = OF[last] || (n > 1 ? last.replace(/s$/, '') : last);
    if (N[w[0]]) uses.push(w[0]); if (mod) uses.push(mod);
    if (!COLORS.includes(mod)) uses.push(id);      // färgerna övas med bollar: alla saker på planen är bollar, så ordet ball behöver inte vara mött
    want[mod ? id + ':' + mod : id] = n;
  }
  return { id: 'pb_' + en.toLowerCase().replace('.', '').replace(/ /g, '_'), en, uses: [...new Set(uses)], want };
}
const place = (thing, spot) => ({ id: `pb_${thing}_${spot}`, en: `The ${thing} is ${spot} the ${spot === 'in' ? 'box' : 'table'}.`, uses: [thing, spot], thing, spot });
export const PICTASKS = [
  // värld 1
  'A dog and a cat.', 'A bird and a flower.', 'A fish and a frog.', 'A duck and a bear.', 'An apple and a flower.', 'A fox and a mouse.', 'A bee and a leaf.', 'A key and a shield.', 'A sword and a shield.',
  'Two dogs.', 'Three eggs.', 'One pig and two cows.', 'Two horses and a cat.', 'Three frogs and a fish.', 'Two snakes and a mouse.', 'One pig and three frogs.', 'Two apples and an egg.',
  'A red ball and a green ball.', 'A red ball and a blue ball.', 'Two yellow balls and a green ball.', 'A big dog and a small dog.', 'A big fish and a small frog.', 'A small horse and a big mouse.',
  'Four stars and a moon.', 'Five bees and a flower.', 'One owl and three bats.', 'One troll and two swords.',
  // värld 2
  'An apple and a banana.', 'A banana and a carrot.', 'Two cups and a cake.', 'A camel and a cactus.', 'A hat and a shoe.', 'Two socks and a hat.', 'A shirt and two socks.', 'Three cookies and an egg.', 'Four cookies and a cup.', 'A pizza and two tomatoes.', 'Five coins and a key.',
  'A chair and a clock.', 'Two plates and a spoon.', 'A spoon and a knife.', 'Two keys and a book.', 'A big car and a small car.', 'A big boat and a small car.', 'A lion and two camels.', 'A yellow ball and two blue balls.',
  // värld 3
  'A mushroom and a leaf.', 'Three mushrooms and a frog.', 'A pencil and a book.', 'Two pencils and a key.',
  // värld 4
  'A scarf and a hat.', 'A jacket and a scarf.', 'Two penguins and a fish.', 'A snowman and a penguin.', 'A big snowman and a small snowman.', 'A wolf and two mice.', 'Two whales and a seal.', 'A big seal and a small whale.', 'A black ball and a white ball.', 'A pink ball and a purple ball.', 'A white ball and two brown balls.',
].map(make).concat([
  ['cat', 'on'], ['dog', 'on'], ['apple', 'on'], ['shoe', 'on'], ['key', 'on'], ['cat', 'under'], ['dog', 'under'], ['ball', 'under'], ['key', 'under'], ['shoe', 'under'],
  ['cat', 'in'], ['dog', 'in'], ['ball', 'in'], ['apple', 'in'], ['key', 'in'],
].map(([a, b]) => place(a, b)));
export { COLORS };
