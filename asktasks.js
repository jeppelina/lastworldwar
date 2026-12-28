// Innehållet till frågeövningarna i Cloud Castle (v46, K.ex.ask i balance.js). Ritas av ask.js. Bara data, inget DOM.
//   ASKTASKS   "Answer the question": en bild och en fråga. a = svaren (det första är rätt), sagda av rösten i tur och ordning.
//              Med cards är svaren bilder i stället: gåtor ("What is it?") och "Who is happy?".
//   PATHS      "Cloud Path": rösten säger åt vilka håll hjälten ska gå över molnen. Vägen slumpas i ask.js.
//   ORDERS     "The Order": en gäst beställer och barnet lägger rätt saker på brickan.
//   KING       bossens pladder: en bild, en mening som stämmer och en som är nonsens. extra = meningen med ett ord för mycket.
// Bildens kod:  thing:<ord>   room:<sak>:<on|under|in>   count:<sak>:<antal>   who:<figur>:<läge> (koden i whotasks.js)
//   from  ordet som måste vara mött (banans första nya ord), stop = banan i värld 6 där uppgiften hör hemma, uses = ord som ska vara mötta
// Ljud: audio/s/<id>.mp3 för frågor och svar (gen_pictasks.py), audio/boss/kb_<id>.mp3 för kungens meningar (gen_king.py).
const slug = (p, en) => p + '_' + en.toLowerCase().replace(/[^a-z0-9 ]/g, '').trim().replace(/ +/g, '_');
const AN = (w) => (/^[aeiou]/.test(w) && w !== 'unicorn' ? 'an ' : 'a ') + w, up = (s) => s[0].toUpperCase() + s.slice(1);
export const line = (en) => ({ id: slug('qa', en), en });
const FROM = { 1: 'rainbow', 2: 'up', 3: 'rocket', 4: 'storm', 6: 'lamp', 7: 'king', 9: 'party', 10: 'knight' };
const NUM = { 1: 'One', 2: 'Two', 3: 'Three', 4: 'Four', 5: 'Five', 6: 'Six' }, MANY = { mouse: 'mice', fish: 'fish' }, many = (w) => MANY[w] || w + 's';
const ask = (stop, en, pic, a, uses, o = {}) => ({ id: slug('ask', en + ' ' + (pic || o.cards[0]).replace(/[:=@]/g, ' ')), en, q: line(en).id, stop, from: FROM[stop], pic, a, uses, ...o });
const T = [];
// 1 Rainbow Bridge: What is it? Is it a ...?
for (const [w, x, y] of [['rainbow', 'castle', 'plane'], ['castle', 'rainbow', 'house'], ['plane', 'car', 'castle'], ['dragon', 'dog', 'plane'], ['robot', 'cat', 'rainbow'], ['train', 'bus', 'boat'], ['tree', 'flower', 'castle'], ['bear', 'horse', 'bird']])
  T.push(ask(1, 'What is it?', 'thing:' + w, [`It is ${AN(w)}.`, `It is ${AN(x)}.`, `It is ${AN(y)}.`], [w]));
for (const [w, x] of [['castle', 'castle'], ['plane', 'plane'], ['rainbow', 'castle'], ['cat', 'dog'], ['bird', 'plane'], ['rainbow', 'rainbow'], ['castle', 'robot']])
  T.push(ask(1, `Is it ${AN(x)}?`, 'thing:' + w, w === x ? ['Yes, it is.', 'No, it is not.'] : ['No, it is not.', 'Yes, it is.'], [...new Set([w, x])]));
// 3 Star Garden: Can you see the ...?
for (const [w, x] of [['rocket', 'rocket'], ['kite', 'rocket'], ['balloon', 'balloon'], ['star', 'moon'], ['moon', 'moon'], ['rocket', 'kite'], ['balloon', 'kite'], ['kite', 'kite'], ['castle', 'rocket'], ['dragon', 'dragon']])
  T.push(ask(3, `Can you see the ${x}?`, 'thing:' + w, w === x ? ['Yes, I can.', 'No, I can see a cat.'] : [`No, I can see ${AN(w)}.`, 'Yes, I can.'], [...new Set([w, x])]));
// 4 Wind Tower: How many ...?
for (const [w, n] of [['umbrella', 2], ['umbrella', 4], ['bird', 3], ['bird', 5], ['star', 4], ['star', 6], ['cat', 2], ['cat', 5], ['dog', 3], ['balloon', 3], ['balloon', 5], ['kite', 2], ['kite', 4], ['rocket', 3]])
  T.push(ask(4, `How many ${many(w)}?`, `count:${w}:${n}`, [NUM[n] + '.', NUM[n > 2 ? n - 1 : 4] + '.', NUM[n < 6 ? n + 1 : 4] + '.'], [w, NUM[n].toLowerCase()]));
// 6 The Library: Where is the ...?
const SAY = { on: 'On the table.', under: 'Under the table.', in: 'In the box.' };
for (const [w, s] of [['cat', 'on'], ['cat', 'under'], ['cat', 'in'], ['dog', 'under'], ['dog', 'in'], ['ball', 'under'], ['ball', 'in'], ['key', 'on'], ['key', 'under'], ['shoe', 'on'], ['shoe', 'in'], ['apple', 'on'], ['apple', 'in']])
  T.push(ask(6, `Where is the ${w}?`, `room:${w}:${s}`, [SAY[s], ...Object.keys(SAY).filter((k) => k !== s).map((k) => SAY[k])], [w, s]));
// 7 The Throne Room: Who is ...? Svaren är bilder.
for (const [en, cards, uses] of [['Who is happy?', ['who:boy:happy', 'who:girl:sad', 'who:man:angry'], ['happy']], ['Who is sad?', ['who:girl:sad', 'who:boy:happy', 'who:woman:angry'], ['sad']], ['Who is angry?', ['who:man:angry', 'who:woman:happy', 'who:boy:sad'], ['angry']],
  ['Who is tired?', ['who:woman:tired', 'who:man:happy', 'who:girl:angry'], ['tired']], ['Who can run?', ['who:girl:run', 'who:boy:jump', 'who:man:sad'], ['run']], ['Who can jump?', ['who:boy:jump', 'who:girl:run', 'who:woman:dance'], ['jump']], ['Who can dance?', ['who:woman:dance', 'who:man:run', 'who:boy:sad'], ['dance']],
  ['Who is the king?', ['thing:king', 'thing:queen', 'thing:baby'], ['king']], ['Who is the queen?', ['thing:queen', 'thing:king', 'thing:robot'], ['queen']], ['Who has a dog?', ['who:boy:have=dog', 'who:girl:have=cat', 'who:man:have=ball'], ['dog']], ['Who has a crown?', ['thing:king', 'thing:dragon', 'thing:bear'], ['crown']], ['Who can fly?', ['thing:bird', 'thing:pig', 'thing:cow'], ['bird']]])
  T.push(ask(7, en, null, [], uses, { cards }));
// 9 The Cloud Kitchen: Do you want ...? Hjälten tänker på det den vill ha.
for (const [x, w] of [['cake', 'cake'], ['pizza', 'cake'], ['milk', 'milk'], ['juice', 'milk'], ['apple', 'apple'], ['banana', 'apple'], ['present', 'present'], ['cookie', 'cookie'], ['egg', 'cookie'], ['pizza', 'pizza'], ['fish', 'pizza']]) {
  const some = (v) => (['cake', 'pizza', 'milk', 'juice', 'fish'].includes(v) ? v : AN(v));
  T.push(ask(9, `Do you want ${some(x)}?`, 'who:me:want=' + w, x === w ? ['Yes, please.', 'No, thank you.'] : [`No, I want ${some(w)}.`, 'Yes, please.'], [...new Set([x, w])]));
}
for (const [w, x, y] of [['cake', 'pizza', 'juice'], ['banana', 'apple', 'milk'], ['present', 'cookie', 'pizza'], ['ball', 'book', 'cake']]) {
  const some = (v) => (['cake', 'pizza', 'milk', 'juice'].includes(v) ? v : AN(v)); T.push(ask(9, 'What do you want?', 'who:me:want=' + w, [`I want ${some(w)}.`, `I want ${some(x)}.`, `I want ${some(y)}.`], [w]));
}
// 10 The King's Gate: gåtor. Lyssna på hela gåtan och tryck på rätt bild.
for (const [en, w, x, y] of [['It is in the sky. It is red, yellow and blue. What is it?', 'rainbow', 'lamp', 'apple'], ['It is big. The king sleeps in it. What is it?', 'castle', 'shoe', 'cup'], ['It is raining. I want this! What is it?', 'umbrella', 'pizza', 'chair'],
  ['It is loud. Ding dong! What is it?', 'bell', 'sock', 'cake'], ['The king has it on his head. What is it?', 'crown', 'spoon', 'bus'], ['You can climb up on it. What is it?', 'ladder', 'milk', 'letter'], ['It can fly to the moon. What is it?', 'rocket', 'cow', 'train'],
  ['It is a big red animal. It can fly. What is it?', 'dragon', 'mouse', 'bus'], ['It is white and cold. It has a hat. What is it?', 'snowman', 'bear', 'cup'], ['You open the door with it. What is it?', 'key', 'banana', 'cloud']])
  T.push(ask(10, en, null, [], [w], { cards: ['thing:' + w, 'thing:' + x, 'thing:' + y], riddle: true }));
export const ASKTASKS = T;

// ---------- Cloud Path ----------
export const DIR = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
export const PATHS = Object.fromEntries(Object.keys(DIR).map((d) => [d, { id: 'cp_' + d, en: `Go ${d}!` }]));

// ---------- The Order ----------
const NN = { one: 1, a: 1, an: 1, two: 2, three: 3, four: 4 }, ONE = { apples: 'apple', bananas: 'banana', carrots: 'carrot', eggs: 'egg', cookies: 'cookie', tomatoes: 'tomato', cakes: 'cake', juices: 'juice', pizzas: 'pizza' };
const order = (who, en) => { const want = {}, uses = []; for (const p of en.toLowerCase().replace(/^i want /, '').replace(/, please\.$/, '').split(/, | and /)) { const [n, w] = p.split(' '), id = ONE[w] || w; want[id] = NN[n]; uses.push(id); if (NN[n] > 1) uses.push(n); } return { id: slug('or', en), en, who, want, uses, from: 'party', stop: 9 }; };
export const ORDERS = [
  order('girl', 'I want an apple and a juice, please.'), order('boy', 'I want a pizza and a milk, please.'), order('man', 'I want two eggs and a carrot, please.'), order('woman', 'I want three cookies and a milk, please.'),
  order('boy', 'I want two cakes and a banana, please.'), order('girl', 'I want two bananas and two apples, please.'), order('woman', 'I want an apple, a banana and a carrot, please.'), order('man', 'I want two pizzas and a juice, please.'),
  order('girl', 'I want a cake, a cookie and a juice, please.'), order('man', 'I want three eggs and two tomatoes, please.'), order('woman', 'I want two apples, a cake and a juice, please.'), order('boy', 'I want two cookies, a banana and a milk, please.'),
];

// ---------- Kungens pladder ----------
const k = (id, pic, yes, no, uses, o = {}) => ({ id, pic, yes, no, uses, ...o });
export const KING = [
  // easy: nonsensen är tokig
  k('rainbow', 'thing:rainbow', 'It is a rainbow.', 'It is a big carrot.', ['rainbow'], { easy: true }),
  k('castle', 'thing:castle', 'It is a big castle.', 'It is a small mouse.', ['castle'], { easy: true }),
  k('fish', 'thing:fish', 'The fish can swim.', 'The fish can read a book.', ['fish', 'swim'], { easy: true }),
  k('bus', 'thing:bus', 'It is a bus.', 'It is a banana.', ['bus'], { easy: true }),
  k('rocket', 'thing:rocket', 'The rocket can fly.', 'The rocket can eat pizza.', ['rocket', 'fly'], { easy: true }),
  k('king', 'thing:king', 'He is the king.', 'He is a cow.', ['king'], { easy: true }),
  k('run', 'who:girl:run', 'The girl can run.', 'The girl is a train.', ['girl', 'run'], { easy: true }),
  k('umbrella', 'thing:umbrella', 'It is an umbrella.', 'It is a happy pig.', ['umbrella'], { easy: true }),
  k('bird', 'thing:bird', 'The bird can fly.', 'The bird is a table.', ['bird', 'fly'], { easy: true }),
  k('lamp', 'thing:lamp', 'It is a lamp.', 'It is a hungry frog.', ['lamp'], { easy: true }),
  // hard: man måste lyssna på varje ord
  k('sad', 'who:boy:sad', 'The boy is sad.', 'The boy is happy.', ['boy', 'sad', 'happy'], { extra: ['The', 'boy', 'is', '*pizza', 'sad'] }),
  k('jump', 'who:girl:jump', 'The girl can jump.', 'The girl can sleep.', ['girl', 'jump', 'sleep'], { extra: ['The', 'girl', 'can', '*table', 'jump'] }),
  k('dogin', 'room:dog:in', 'The dog is in the box.', 'The dog is on the table.', ['dog', 'in', 'on'], { extra: ['The', 'dog', '*milk', 'is', 'in', 'the', 'box'] }),
  k('ballunder', 'room:ball:under', 'The ball is under the table.', 'The ball is on the table.', ['ball', 'under', 'on'], { extra: ['The', 'ball', 'is', 'under', 'the', '*cow', 'table'] }),
  k('keyon', 'room:key:on', 'The key is on the table.', 'The key is in the box.', ['key', 'on', 'in'], { extra: ['The', '*frog', 'key', 'is', 'on', 'the', 'table'] }),
  k('cats', 'count:cat:3', 'I can see three cats.', 'I can see five cats.', ['cat', 'three', 'five'], { extra: ['I', 'can', '*shoe', 'see', 'three', 'cats'] }),
  k('birds', 'count:bird:2', 'I can see two birds.', 'I can see two dogs.', ['bird', 'two', 'dog'], { extra: ['I', 'can', 'see', 'two', '*car', 'birds'] }),
  k('angry', 'who:man:angry', 'The man is angry.', 'The man is happy.', ['man', 'angry', 'happy'], { extra: ['The', 'man', '*egg', 'is', 'angry'] }),
  k('tired', 'who:woman:tired', 'The woman is tired.', 'The woman can run.', ['woman', 'tired', 'run'], { extra: ['The', 'woman', 'is', 'tired', '*spoon'] }),
  k('full', 'who:@cup:full', 'The cup is full.', 'The cup is empty.', ['cup', 'full', 'empty'], { extra: ['The', 'cup', 'is', '*horse', 'full'] }),
  k('dirty', 'who:@dog:dirty', 'The dog is dirty.', 'The dog is clean.', ['dog', 'dirty', 'clean'], { extra: ['The', 'dog', '*hat', 'is', 'dirty'] }),
  k('dance', 'who:boy:dance', 'The boy can dance.', 'The girl can dance.', ['boy', 'girl', 'dance'], { extra: ['The', 'boy', 'can', 'dance', '*cheese'] }),
];
// Allt kungen säger som behöver ett klipp: [fil under audio/boss/, text]. x = meningen med ett ord för mycket.
export const KINGLINES = KING.flatMap((s) => [['kb_' + s.id + '_yes', s.yes], ['kb_' + s.id + '_no', s.no], ...(s.extra ? [['kb_' + s.id + '_x', s.extra.map((t) => t.replace('*', '')).join(' ') + '.']] : [])]);
// Allt som gen_pictasks.py ska läsa in: frågor, svar, vägen, beställningarna och första visningen av molnstigen.
const uniq = new Map(); for (const l of [...T.flatMap((t) => [line(t.en), ...t.a.map(line)]), ...Object.values(PATHS), ...ORDERS.map(({ id, en }) => ({ id, en }))]) uniq.set(l.id, l);
export const ASKLINES = [...uniq.values()];
