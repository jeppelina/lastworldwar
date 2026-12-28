// Världsdata för världskartan. Allt innehåll (världar, banor, starttillstånd) ligger här.
// En ny värld är en ny post i `worlds`. Ingen ritkod behöver ändras. Se README.md.
//
// Nodformat: [typ, namn, vad som tränas, guld]
//   typ: 'level' (vanlig bana), 'chest' (kista), 'mini' (minispel), 'boss' (sist i världen)
//   En minispelsnod har ett femte fält: { game, level }. game är spelets id i game/minigames/index.js (en lista med två
//   id betyder att barnet väljer), level är storleken (1 liten, 2 större, 3 störst). Tredje fältet är spelets namn.
//   Minispelsnoden i stigen ligger på butikens gamla plats (butiken är nu sidostoppet 's3', se nedan). Den spärrar aldrig: barnet går förbi.
//
// VIKTIGT: lägg aldrig till, ta bort eller flytta en nod i `nodes`. Platsen i listan (nodindex) är det som sparas i barnens
// framsteg, och samma index pekar ut banans nivå i game/balance.js och banans ord i game/content/world<N>.json.
// En ny nod mitt i listan skulle flytta alla klarade banor ett steg. Något nytt vid sidan av stigen läggs i `side`:
//   side: [{ id, after, node }]   ett sidostopp intill stigen mellan nod `after` och nästa. Det tar ingen plats i `nodes`,
//   öppnas när nod `after` är klarad och har sitt eget id ('s1'), som aldrig får ändras eller återanvändas.
//   game/balance.test.mjs kontrollerar att ordningen i `nodes` är densamma som när spelet publicerades.
//   Butiken (sedan 2026-11-16) är sidostoppet 's3' i varje värld, typ 'shop', öppen när världens första bana är klarad.
//   Den står sist i `side` så att de äldre sidostoppen behåller sina platser. Vad den säljer står i balance.js (K.shop.worlds).
//   guld: visas bara när kartan öppnas för sig (demo). I spelet räknas banbonus och kistor ur game/balance.js
//   (rekommenderad nivå per bana står där, i samma ordning som noderna här), och spelets skal skickar talen till kartan.
// Nodernas positioner räknas ut automatiskt längs en slingrande stig, i den ordning de står.
window.GAME_DATA = {
  continent: { name: 'Wordland', subtitle: 'English: from words to sentences' },

  // Kommande kontinenter (andra ämnen). Visas som dimhöljda öar i kanten av översikten.
  coming: [
    { name: 'Math Mountains' },
    { name: 'Reading Land' }
  ],

  worlds: [
    {
      id: 'ordskogen', name: 'Word Forest', biome: 'forest',
      stage: 'Words', theme: 'Animals and nature',
      nodes: [
        ['level', 'The Glade', 'cat, dog, bird', 10],
        ['level', 'The Brook', 'fish, frog, duck', 10],
        ['level', 'The Big Oak', 'tree, leaf, flower', 12],
        ['chest', 'Mossy Chest', 'A chest full of gold', 40],
        ['level', 'The Farm', 'cow, horse, pig', 12],
        ['level', 'The Fox Den', 'fox, bear, wolf', 14],
        ['mini', 'Spark Hollow', 'Spark Pairs', 0, { game: 'pairs', level: 1 }],
        ['level', 'The Bird Nest', 'egg, nest, wing', 14],
        ['level', 'The Dark Path', 'Mixed animal words', 16],
        ['level', 'The Owl Tree', 'owl, bat, moon', 16],
        ['boss', 'The Forgetful Troll', 'All words from Word Forest', 100]
      ],
      side: [{ id: 's2', after: 1, node: ['mini', 'Word Gym', 'Train your words', 0, { game: 'gym', level: 1 }] }, { id: 's1', after: 8, node: ['mini', 'The Broken Trail', 'Mend the Path', 0, { game: 'path', level: 1 }] }, { id: 's3', after: 0, node: ['shop', 'Forest Stall', 'Wooden and Iron gear', 0] }]
    },
    {
      id: 'soloknen', name: 'Sun Desert', biome: 'desert',
      stage: 'Words', theme: 'Food and things',
      nodes: [
        ['level', 'The Oasis', 'milk, juice, bread', 12],
        ['level', 'The Caravan', 'cheese, cake, carrot', 12],
        ['level', 'The Sand Dune', 'hat, shoe, sock', 14],
        ['chest', 'Buried Chest', 'A chest full of gold', 50],
        ['level', 'The Market', 'pizza, cookie, ice cream', 14],
        ['level', 'The Tent Camp', 'bed, chair, tent', 16],
        ['mini', 'The Echo Well', "Owl's Echo", 0, { game: 'echo', level: 1 }],
        ['level', 'The Cactus Field', 'plate, spoon, knife', 16],
        ['level', 'The Ruin', 'door, window, box', 18],
        ['level', 'The Sun Gate', 'boat, car, lion', 18],
        ['boss', 'The Riddle Sphinx', 'All words from Sun Desert', 120]
      ],
      side: [{ id: 's2', after: 1, node: ['mini', 'Word Gym', 'Train your words', 0, { game: 'gym', level: 1 }] }, { id: 's1', after: 8, node: ['mini', 'Lantern Camp', 'Light the Lanterns', 0, { game: 'lanterns', level: 1 }] }, { id: 's3', after: 0, node: ['shop', 'Desert Bazaar', 'Iron and Steel gear', 0] }]
    },
    {
      id: 'svamptrasket', name: 'Mushroom Swamp', biome: 'swamp',
      stage: 'Words', theme: 'Doing words',
      nodes: [
        ['level', 'The Dock', 'walk, stop, hand', 14],
        ['level', 'The Lily Pond', 'wave, clap, look', 14],
        ['level', 'The Misty Glade', 'sit, stand, smile', 16],
        ['level', 'The Mushroom Ring', 'read, write, draw', 16],
        ['chest', 'Sunken Chest', 'A chest full of gold', 60],
        ['level', 'The Frog Stone', 'sing, dance, climb', 18],
        ['level', 'The Witch Hut', 'cook, give, help', 18],
        ['mini', 'The Bingo Stump', 'Word Bingo', 0, { game: 'bingo', level: 1 }],
        ['level', 'Firefly Meadow', 'think, say, he, she', 20],
        ['level', 'The Root Cave', 'you, they, not, now', 20],
        ['boss', 'The Mumbling Witch', 'All words from Mushroom Swamp', 140]
      ],
      side: [{ id: 's2', after: 1, node: ['mini', 'Word Gym', 'Train your words', 0, { game: 'gym', level: 1 }] }, { id: 's1', after: 8, node: ['mini', 'The Sunken Boardwalk', 'Mend the Path', 0, { game: 'path', level: 2 }] }, { id: 's3', after: 0, node: ['shop', 'Stilt Shop', 'Steel and Golden gear', 0] }]
    },
    {
      id: 'frostbergen', name: 'Frost Mountains', biome: 'ice',
      stage: 'Words', theme: 'Colours, family and how things are',
      nodes: [
        ['level', 'The Snow Field', 'snow, white, scarf', 16],
        ['level', 'The Ice Bridge', 'ice, penguin, brown', 16],
        ['level', 'Igloo Village', 'mom, dad, friend', 18],
        ['chest', 'Frozen Chest', 'A chest full of gold', 70],
        ['level', 'The Cave', 'wolf, dark, scared', 18],
        ['level', 'The Icicles', 'long, short, wet, dry', 20],
        ['level', 'Northern Lights', 'night, pink, purple', 20],
        ['mini', 'The Ice Mirrors', 'Spark Pairs', 0, { game: 'pairs', level: 2 }],
        ['level', 'The Frozen Lake', 'seal, whale, skate', 20],
        ['level', 'The Glacier', 'eleven, twelve, behind', 22],
        ['level', 'The Warm Cabin', 'grandma, funny, same', 22],
        ['level', 'The Peak', 'angry, tired, strong', 22],
        ['boss', 'The Shivering Giant', 'All words from Frost Mountains', 160]
      ],
      side: [{ id: 's2', after: 1, node: ['mini', 'Word Gym', 'Train your words', 0, { game: 'gym', level: 1 }] }, { id: 's1', after: 8, node: ['mini', 'Echo Peak', "Owl's Echo", 0, { game: 'echo', level: 2 }] }, { id: 's3', after: 0, node: ['shop', 'Igloo Shop', 'Golden and Emerald gear', 0] }]
    },
    {
      id: 'meningsvulkanen', name: 'Sentence Volcano', biome: 'volcano',
      stage: 'Sentences', theme: 'Put words together',
      nodes: [
        ['level', 'The Ash Field', 'a dragon and a robot', 20],
        ['level', 'The Lava Bridge', 'two buses and a train', 20],
        ['level', 'The Hot Spring', 'I see a boy', 22],
        ['level', 'The Quarry', 'I like candy', 22],
        ['chest', 'Glowing Chest', 'A chest full of gold', 90],
        ['level', 'The Forge', 'The dog can jump', 24],
        ['level', 'Crater Lake', 'He is happy', 24],
        ['mini', 'The Ember Lamps', 'Light the Lanterns', 0, { game: 'lanterns', level: 2 }],
        ['level', 'The Smoke Tower', 'The cup is empty', 26],
        ['level', 'Dragon Path', 'The cat is under the table', 26],
        ['level', 'The Crater Rim', 'We can find the key', 28],
        ['boss', 'The Iron Stomper', 'All sentences from the volcano', 200]
      ],
      side: [{ id: 's2', after: 1, node: ['mini', 'Word Gym', 'Train your words', 0, { game: 'gym', level: 1 }] }, { id: 's1', after: 9, node: ['mini', 'The Lava Hall', 'Word Bingo', 0, { game: 'bingo', level: 1 }] }, { id: 's3', after: 0, node: ['shop', 'Lava Forge', 'Emerald, Ice and Fire gear', 0] }]
    },
    {
      id: 'molnslottet', name: 'Cloud Castle', biome: 'sky',
      stage: 'Sentences', theme: 'Sentences and questions',
      nodes: [
        ['level', 'Rainbow Bridge', 'What is it?', 24],
        ['level', 'Cloud Stairs', 'Go up! Go left!', 24],
        ['level', 'Star Garden', 'Can you see the rocket?', 26],
        ['level', 'Wind Tower', 'How many umbrellas?', 26],
        ['chest', 'Golden Chest', 'A chest full of gold', 120],
        ['level', 'The Library', 'Where is the letter?', 28],
        ['level', 'The Throne Room', 'Who is the king?', 28],
        ['mini', 'The Sky Bridge', 'Mend the Path', 0, { game: 'path', level: 3 }],
        ['level', 'The Cloud Kitchen', 'Do you want a cake?', 30],
        ['level', 'The King\'s Gate', 'Riddles at the gate', 30],
        ['boss', 'The Babbling Cloud King', 'Stop the nonsense!', 300]
      ],
      side: [{ id: 's2', after: 1, node: ['mini', 'Word Gym', 'Train your words', 0, { game: 'gym', level: 1 }] }, { id: 's1', after: 8, node: ['mini', 'The Play Room', "Spark Pairs or Owl's Echo", 0, { game: ['pairs', 'echo'], level: 2 }] }, { id: 's3', after: 0, node: ['shop', 'Cloud Kiosk', 'Fire to Star gear', 0] }]
    },
    {
      id: 'trasigaoarna', name: 'The Broken Islands', biome: 'broken',
      stage: 'Your own words', theme: 'Free the words in your book',
      isles: ['forest', 'desert', 'swamp', 'broken', 'ice', 'volcano', 'broken', 'sky', 'forest', 'broken', 'broken'],      // öarnas mark på kartan, en per nod
      nodes: [
        ['level', 'The Leaf Island', 'Your words from Word Forest', 30],
        ['level', 'The Sand Island', 'Your words from Sun Desert', 30],
        ['level', 'The Mushroom Island', 'Your words from Mushroom Swamp', 32],
        ['chest', 'Drifting Chest', 'A chest full of gold', 140],
        ['level', 'The Ice Island', 'Your words from Frost Mountains', 32],
        ['level', 'The Fire Island', 'Your words from Sentence Volcano', 34],
        ['mini', 'The Rope Bridge', 'Mend the Path', 0, { game: 'path', level: 3 }],
        ['level', 'The Cloud Island', 'Your words from Cloud Castle', 34],
        ['level', 'The Twin Islands', 'Your words from every world', 36],
        ['level', 'The Dark Island', 'Your words from every world', 36],
        ['boss', 'The Emperor\'s Shadow', 'Your book fights!', 400]
      ],
      side: [{ id: 's2', after: 1, node: ['mini', 'Word Gym', 'Train your words', 0, { game: 'gym', level: 1 }] }, { id: 's1', after: 8, node: ['mini', 'The Play Room', "Spark Pairs or Owl's Echo", 0, { game: ['pairs', 'echo'], level: 2 }] }, { id: 's3', after: 0, node: ['shop', 'Island Kiosk', 'Shadow to Star gear', 0] }]
    }
  ],

  // Starttillstånd för demon: hur många noder som redan är klarade per värld ('all' = hela).
  start: {
    gold: 340,
    cleared: { ordskogen: 'all', soloknen: 4 }
  }
};
