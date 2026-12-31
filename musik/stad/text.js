import { SPELL } from '../stil/spells.js';
import { TIERS } from '../stil/arsenal.js';
// Skalets texter på ett ställe. Svenska först; engelska med ?lang=en. Kartans ord står i karta/, övningarnas i ../ovning/.
export const TEXT = {
  sv: {
    title: 'Musiken styr allt', sub: 'Musikens sista chans', play: 'Spela', games: 'Alla spel', nyspelare: 'Ny spelare', alltoppet: 'Allt öppet', demoord: 'Demo: lösenord', felord: 'Fel lösenord.', intehamtad: 'Inget nät just nu. Prova igen!', who: 'Vem spelar?', player: 'Spelare', level: 'Nivå', gear: 'Prylar', players: 'Spelare', map: 'Karta', shop: 'Butik', turn: 'Vänd skärmen på bredden',
    f_rulltrappa: 'Rulltrappan', f_rotor: 'Rotorn', f_dykaren: 'Djupdykaren', f_virus: 'Viruset', f_askmoln: 'Åskmolnet',
    f_ratta: 'Soprattorna', f_brunnis: 'Brunnis', f_glufsen: 'Glufsen', f_spanaren: 'Spanaren', f_takgast: 'Takgasten', f_blinkern: 'Blinkern', f_bilkrypet: 'Bilkrypet', f_skrotjatten: 'Skrotjätten', f_betongkungen: 'Betongkungen',
    f_konvoj: 'Konvojen', f_stankan: 'Stånkan', f_pumpen: 'Pumpen', f_platgam: 'Plåtgamen', f_krockdocka: 'Krockdockan', f_dackorm: 'Däckormen', f_skorpion: 'Skrotskorpionen', f_skopan: 'Skopan', f_dunderbuss: 'Dunderbussen',
    f_konserv: 'Konserverna', f_lyssvamp: 'Lyssvampen', f_larmfluga: 'Larmflugan', f_stadare: 'Städaren', f_rormask: 'Rörmasken', f_ugnen: 'Ugnen', f_vralsiren: 'Vrålsirenen',
    f_kub: 'Kuberna', f_flimmer: 'Flimret', f_pekare: 'Pekaren', f_kopia: 'Kopian', f_ljusorm: 'Ljusormen', f_brandvagg: 'Brandväggen', f_skarmtroll: 'Skärmtrollet', f_pulsen: 'Pulsen',
    f_gnista: 'Gnistorna', f_vindstrut: 'Vindstruten', f_askrocka: 'Åskrockan', f_antennspindel: 'Antennspindeln', f_glasget: 'Glasgeten', f_vakten: 'Vakten', f_tystnaden: 'Tystnaden',
    f_taggstim: 'Taggstimmet', f_lampmanet: 'Lampmaneten', f_hjalmal: 'Hjälmålen', f_blackfaktare: 'Bläckfäktaren', f_kistkaft: 'Kistkäften', f_musselvakt: 'Musselvakten', f_ankarkrabba: 'Ankarkrabban', f_storkaft: 'Storkäften',
    f_snokula: 'Snökulorna', f_istapp: 'Istappen', f_snouggla: 'Snöugglan', f_frysvarg: 'Frysvargen', f_skottare: 'Skottaren', f_mammut: 'Mammutmaskinen', f_tagg: 'Tagg', f_vinterorgel: 'Vinterorgeln',
    f_trumfro: 'Trumfröna', f_slingerapa: 'Slingerapan', f_slukblomma: 'Slukblomman', f_barkmask: 'Barkmasken', f_paddtrumma: 'Paddtrumman', f_stenvakt: 'Stenväktaren', f_stampen: 'Stampen', f_rotkung: 'Rotkungen',
    f_ballong: 'Ballongerna', f_poppare: 'Popparen', f_karusellhast: 'Karusellhästen', f_spegelclown: 'Spegelclownen', f_vinstbjorn: 'Vinstbjörnen', f_kanonman: 'Kanonmannen', f_taggdocka: 'Tagg i trådar', f_direktor: 'Direktören',
    f_glod: 'Glöden', f_flygsvard: 'Flygsvärdet', f_svartriddare: 'Svarta riddaren', f_eldhund: 'Eldhunden', f_lavadrake: 'Lavadraken', f_tronvakt: 'Tronvakten', f_kapellmastare: 'Kapellmästaren', f_kejsaren: 'Kejsaren',
    fight: 'Strid', gold: 'guld', giveup: 'Ge upp', free: 'Gratis slag!', oops: 'Hoppsan! Lyssna igen', phew: 'Puh!', boss: 'BOSS',
    won: 'Bra jobbat!', lost: 'Försök igen!', wonAt: 'Du klarade', wonBoss: 'Staden är fri!', wonOken: 'Öknen är fri!', wonBunkern: 'Bunkern är fri!', wonNatet: 'Neonnätet är fritt!', wonTornet: 'Tornet är fritt!', wonSjunk: 'Havet är fritt!', wonFrost: 'Isen smälter!', wonRot: 'Djungeln är fri!', wonTivoli: 'Trådarna är klippta!', wonBorg: 'Kejsaren är besegrad!', finale: 'Din egen musik!', reached: 'Du kom till strid', of: 'av', tired: 'Du har spelat den här flera gånger i dag: mindre guld.', keep: 'Du får behålla ditt guld.', again: 'Försök igen', newTier: 'Nytt i butiken',
    up: 'Ny nivå!', stronger: 'Du är starkare nu!', yes: 'Ja!', toShop: 'Till butiken', attack: 'Attack', health: 'Liv', you: 'du', stuff: 'prylar', now: 'mot nu',
    things: 'Prylar', look: 'Utseende', name: 'Namn', hair: 'Hår', haircol: 'Hårfärg', skin: 'Hud', gives: 'ger', none: 'Inget här än.', goShop: 'Till butiken', toMap: 'Till kartan', on: 'Ta på', off: 'Ta av',
    tap: 'Tryck på en sak för att prova den.', trying: 'Du provar', dream: 'Att drömma om', vaxer: 'Blir starkare när du går upp i nivå', bought: 'Köpt', buy: 'Köp?', need: 'Du behöver', more: 'till', tomorrow: 'Nya saker i morgon!', yours: 'är din!', chest: 'Du hittade', empty: 'Lådan är tom.', soon: 'Den här världen byggs.', power: 'Kraft',
  },
  en: {
    title: 'Music Rules Everything', sub: 'The Last Chance for Music', play: 'Play', games: 'All games', nyspelare: 'New player', alltoppet: 'Everything open', demoord: 'Demo: password', felord: 'Wrong password.', intehamtad: 'No connection right now. Try again!', who: 'Who is playing?', player: 'Player', level: 'Level', gear: 'Gear', players: 'Players', map: 'Map', shop: 'Shop', turn: 'Turn the screen sideways',
    f_rulltrappa: 'The Escalator', f_rotor: 'The Rotor', f_dykaren: 'The Deep Diver', f_virus: 'The Virus', f_askmoln: 'The Thundercloud',
    f_ratta: 'Trash Rats', f_brunnis: 'Manhole Slime', f_glufsen: 'Gobbler', f_spanaren: 'The Watcher', f_takgast: 'Gargoyle', f_blinkern: 'Blinker', f_bilkrypet: 'Car Crawler', f_skrotjatten: 'Junk Giant', f_betongkungen: 'The Concrete King',
    f_konvoj: 'The Convoy', f_stankan: 'Huffer', f_pumpen: 'The Pump', f_platgam: 'Tin Vulture', f_krockdocka: 'Crash Dummy', f_dackorm: 'Tyre Worm', f_skorpion: 'Scrap Scorpion', f_skopan: 'The Digger', f_dunderbuss: 'The Thunder Bus',
    f_konserv: 'Canned Creeps', f_lyssvamp: 'Glowshroom', f_larmfluga: 'Alarm Fly', f_stadare: 'The Cleaner', f_rormask: 'Pipe Worm', f_ugnen: 'The Furnace', f_vralsiren: 'The Howling Siren',
    f_kub: 'The Cubes', f_flimmer: 'The Glitch', f_pekare: 'The Pointer', f_kopia: 'The Copy', f_ljusorm: 'Light Snake', f_brandvagg: 'The Firewall', f_skarmtroll: 'Screen Troll', f_pulsen: 'The Pulse',
    f_gnista: 'The Sparks', f_vindstrut: 'Windsock', f_askrocka: 'Thunder Ray', f_antennspindel: 'Antenna Spider', f_glasget: 'Glass Goat', f_vakten: 'The Guard', f_tystnaden: 'The Silence',
    f_taggstim: 'Spike School', f_lampmanet: 'Lamp Jelly', f_hjalmal: 'Helmet Eel', f_blackfaktare: 'Ink Fencer', f_kistkaft: 'Chest Chomper', f_musselvakt: 'Clam Guard', f_ankarkrabba: 'The Anchor Crab', f_storkaft: 'The Great Maw',
    f_snokula: 'Snow Nippers', f_istapp: 'Icicle', f_snouggla: 'Snow Owl', f_frysvarg: 'Freeze Wolf', f_skottare: 'The Plough', f_mammut: 'The Mammoth Machine', f_tagg: 'Thorn', f_vinterorgel: 'The Winter Organ',
    f_trumfro: 'Drum Seeds', f_slingerapa: 'Vine Monkey', f_slukblomma: 'Gulp Flower', f_barkmask: 'Bark Mask', f_paddtrumma: 'Drum Toad', f_stenvakt: 'Stone Warden', f_stampen: 'The Stomper', f_rotkung: 'The Root King',
    f_ballong: 'The Balloons', f_poppare: 'The Popper', f_karusellhast: 'Carousel Horse', f_spegelclown: 'Mirror Clown', f_vinstbjorn: 'The Prize Bear', f_kanonman: 'The Cannoneer', f_taggdocka: 'Thorn on Strings', f_direktor: 'The Ringmaster',
    f_glod: 'The Embers', f_flygsvard: 'Flying Sword', f_svartriddare: 'The Black Knight', f_eldhund: 'Fire Hound', f_lavadrake: 'Lava Dragon', f_tronvakt: 'Throne Guard', f_kapellmastare: 'The Conductor', f_kejsaren: 'The Emperor',
    fight: 'Fight', gold: 'gold', giveup: 'Give up', free: 'Free hit!', oops: 'Oops! Listen again', phew: 'Phew!', boss: 'BOSS',
    won: 'Good job!', lost: 'Try again!', wonAt: 'You won at', wonBoss: 'The city is free!', wonOken: 'The desert is free!', wonBunkern: 'The bunker is free!', wonNatet: 'The Neon Grid is free!', wonTornet: 'The tower is free!', wonSjunk: 'The sea is free!', wonFrost: 'The ice is melting!', wonRot: 'The jungle is free!', wonTivoli: 'The strings are cut!', wonBorg: 'The Emperor is beaten!', finale: 'Your own music!', reached: 'You reached fight', of: 'of', tired: 'You played this many times today: less gold.', keep: 'You keep your gold.', again: 'Try again', newTier: 'New in the shop',
    up: 'Level up!', stronger: 'You are stronger now!', yes: 'Yes!', toShop: 'To the shop', attack: 'Attack', health: 'Health', you: 'you', stuff: 'gear', now: 'vs now',
    things: 'Items', look: 'Outfit', name: 'Name', hair: 'Hair', haircol: 'Hair colour', skin: 'Skin', gives: 'gives', none: 'Nothing here yet.', goShop: 'Go to the shop', toMap: 'To the map', on: 'Put on', off: 'Take off',
    tap: 'Tap an item to try it on.', trying: 'Trying', dream: 'Dream item', vaxer: 'Gets stronger as you level up', bought: 'Bought', buy: 'Buy?', need: 'Need', more: 'more', tomorrow: 'New items tomorrow!', yours: 'is yours!', chest: 'You found', empty: 'The chest is empty.', soon: 'This world is being built.', power: 'Power',
  },
};
export const lang = new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'sv';
export const T = (k) => TEXT[lang][k] ?? TEXT.sv[k] ?? k;

// Sakernas och krafternas namn. De svenska står i ../stil/ och hämtas därifrån; här står bara de engelska.
const EN = {
  gitarr: 'Guitar', trumpet: 'Trumpet', trummor: 'Drums', klaver: 'Keyboard', rock: 'Rock Clothes', nit: 'Studded Clothes', kappa: 'Star Coat', amp: 'Speaker Armor',
  band: 'Headband', phones: 'Headphones', hatt: 'Top Hat', kam: 'Sound Crest', mantel: 'Cape', ampback: 'Amplifier', robot: 'Robot', wings: 'Wings',
  tiers: ['Scrap', 'Garage', 'Chrome', 'Gold', 'Neon', 'Lightning', 'Lava', 'Black Hole', 'Prism', 'Supernova'], slots: { instrument: 'Instrument', klader: 'Clothes', huvud: 'Headgear', tillbehor: 'Extras' },
  spells: { strale: ['Beam', 'Star Beam'], blixt: ['Spark', 'Thunderstorm'], is: ['Ice', 'Ice Storm'], mark: ['Ground', 'Earthquake'], tanke: ['Mind', 'Mind Grip'], vind: ['Wind', 'Whirlwind'], eld: ['Fire', 'Fire Pillar'], skugga: ['Shadow', 'Black Hole'] },
};
const HAIR = { short: 'Kort', quiff: 'Luggvåg', sidepart: 'Sidbena', buzz: 'Snaggat', undercut: 'Undercut', mullet: 'Hockeyfrilla', manbun: 'Knut', ponytail: 'Hästsvans', long: 'Långt', bob: 'Page', curly: 'Lockigt', mohawk: 'Tuppkam', spiky: 'Spikigt', braid: 'Fläta', bowl: 'Pottfrisyr' };
export const hairName = (id, en) => (lang === 'sv' ? HAIR[id] || en : en);
export const tierName = (ti) => (lang === 'sv' ? TIERS[ti].name : EN.tiers[ti]);
export const slotName = (s) => (lang === 'sv' ? s.name : EN.slots[s.id]);
export const itemName = (it) => (lang === 'sv' ? it.name : EN[it.type]);
export const spellName = (id, solo) => (lang === 'sv' ? (solo ? SPELL[id].solo.name : SPELL[id].name) : EN.spells[id][solo ? 1 : 0]);
