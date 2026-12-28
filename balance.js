// Spelets balans: alla tal på ett ställe. rules.js och catalog.js innehåller bara formler och läser talen härifrån.
// Simulatorn (sim/balance.mjs, sim/grind.mjs, sim/learn.mjs) läser SAMMA fil, så det som mäts är det som spelas.
// Underlag: docs/research/balans2.md (rekommenderad nivå, kurvor, avtrappning) och balans3.md (xp för ord, ordmätare).
//
// LAPPA SÅ HÄR
//   1. Ändra talet nedan, höj `version` med ett och skriv en rad i ändringsloggen (datum, vad, varför, vilken simulering).
//   2. Kör `node game/sim/learn.mjs --exp R` och jämför raderna "spelet" med föregående utskrift i sim/out/learn-R.txt.
//   3. Kör `node game/balance.test.mjs` (kontrollerar bland annat att ingen visad nivå kan sjunka).
//   Tumreglerna står i balans2.md avsnitt 12. De viktigaste:
//     - Fritt att ändra när som helst (gäller bara framtida omgångar): fiendernas tal, rek och lättnad per bana,
//       guld och xp, bonusar, avtrappningen, priser, K.learn (xp per ordnivå), K.gate (åt det snälla hållet), K.wordShare.
//     - Xp-kurvan (TUNE.xpBase, xpGrowth, xpRamp) får bara bli billigare. Blir den dyrare sjunker nivåer, och då krävs
//       en engångsgåva per profil (se levelKeep i main.js, som gjorde det för version 2).
//     - Ordmätarens tröskel får sänkas när som helst men höjas bara för världar barnet inte har börjat.
//
// VREDEN FÖR "FORTARE FRAMÅT" (förälderns önskemål 2026-11-12: lätt att lappa om barnen ska gå fortare)
//     K.wordShare        andel av varje banas ord som används (1 = alla, 0.7 = de första 70 procenten). Färre ord per värld.
//     K.gate.boss.share  andel av världens ord som ska vara Steel innan bossen öppnar (0.5). Lägre = bossen öppnar tidigare.
//     K.learn.mult       xp per ordnivå, ett tal för alla nivåer (1). K.learn.share är andelen av en nivå per ordnivå.
//     K.young            samma tre vred för barn med "Yngre barn" ikryssat på föräldraskärmen.
//
// ÄNDRINGSLOGG
//   v2  2026-11-12  Första versionen av filen. Balans2 (rek per bana, tio procent per nivå, avtrappning a, banbonus bara
//                   första gången, kistor ur formel, vapen i butiken) plus balans3 "rec": xp mest från ord (K.learn),
//                   bossen 2,6 liv och 1,15 skada, ordmätare på bossen 50 procent Steel, försprång 4 poäng, ung-läge.
//                   Mätaren längs vägen (K.gate.node) var INTE påslagen då (milstolpar från v43). Första mötet med ett ord har fyra kort
//                   (K.firstOptions), annars ger en gissning försprånget varannan gång.
//                   Simulering: sim/out/learn-R.txt (raderna "spelet" = den här filen, "rekommenderat" = balans3 som simulerat).
//   v3  2026-11-12  Minispel på kartan (K.mini): lite guld första gången en minispelsnod spelas klart, några mynt en gång
//                   per dag därefter, sedan inget. Ingen xp, ingen utrustning, inga ändringar i ordboken. Inga andra tal
//                   är ändrade: fiender, xp, priser och rek per bana är som i v2. Butiksnoden på kartan är nu en
//                   minispelsnod på samma plats i listan (rek null som förut). Simuleringen (learn.mjs --exp R) ger
//                   samma tal som före ändringen: simulatorn spelar inte minispel och räknar inte deras guld.
//   v4  2026-11-12  Barnen sprang igenom åtta banor på en kvart, kom till The Dark Path (rek 6) på nivå 3 och förlorade
//                   16 gånger i rad utan att spela om något. xpBase 85 -> 42 (hälften så mycket xp per nivå, nivåerna stiger
//                   direkt för alla eftersom nivån räknas ur summan) och guld per fiende 2 -> 2.6. Ordmätaren på bossen
//                   är oförändrad, så orden måste fortfarande läras. Inte simulerat före lappen.
//   v5  2026-11-12  Högst K.newPerRun nya ord per omgång (resten kommer när banan spelas om), så att en bana med elva nya ord
//                   inte lär ut alla på en gång. Orden 'a' och 'the' frågas inte längre ensamma (isolated: false i innehållet).
//   v6  2026-11-12  Bossfighter med ordstenar för The Forgetful Troll och The Riddle Sphinx (K.boss, K.young.bossStones,
//                   reglerna under "Bossfight med ordstenar" i rules.js). Förstriden och de fyra andra bossarna är orörda.
//                   Bossen har 8 ordstenar i stället för liv (ung-läge 6), nedräkningen "var tredje tur" är borta i de två
//                   bossfighterna: fel svar 1,5 x bossens skada, ett förvarnat slag 1,5 x vid varje fasbyte som aldrig kan
//                   fälla hjälten, sedan 12 procent av maxlivet tillbaka, och hälften av stenarna står kvar efter en förlust.
//                   Inga andra tal är ändrade. Simulering: node game/sim/boss.mjs (sim/out/boss.txt). På rek med väntad
//                   utrustning, 50 / 70 / 85 procent rätt: trollet 7 / 68 / 99 procent vinst före och 9 / 66 / 97 efter,
//                   sfinxen 8 / 66 / 98 före och 10 / 69 / 98 efter. Hjältens attack avgör inte längre bossdelen (bara
//                   förstriden), så en hjälte under rek klarar sig bättre än förut och en över rek kan inte slå sig förbi orden.
//   v7  2026-11-12  Guld när ett ord når en ny nivå i ordboken (K.learn.gold, i fiendeguld på hjältens nivå), så att det
//                   lönar sig att träna ord och inte bara att vinna banor. Mål: ungefär ett föremål extra per speldag.
//                   Butiken fyller på dagens hylla om den är kortare än den nya storleken. Inte simulerat.
//   v8  2026-11-12  Steel går att nå samma dag: kravet på två olika dagar flyttat till Gold (NEED_DAYS i words.js), Steel 7 -> 5
//                   poäng och svagare avtagande för rätta svar samma dag (1 + 0,25 * antal i stället för 1 + antal). Barnen stod vid
//                   bossen med 37 och 48 ord på Iron och inget på Steel, och inget de gjorde samma dag kunde ändra det.
//                   Kartans stjärnor visar nu ordens nivå på banan (1 = klarad, 2 = hälften Steel, 3 = nästan alla Steel). Inte simulerat.
//   v9  2026-11-12  Skillträdet (K.skill, game/skills.js, docs/research/skilltree.md): sparks som låser upp utseendesteg.
//                   En spark på nivå 4 och sedan var tredje nivå (7, 10, 13 ...), en per slagen världsboss och en per 20 ord
//                   som nått Steel i boken (högst fyra). Trädet är BARA utseende: förmånerna på nivå 4 (K.skill.perks) är
//                   avstängda och inga regler läser dem. Inga andra tal är ändrade, och ingen strid räknas annorlunda.
//   v10  2026-11-12  Ordgymmet (gym.js, K.gym): träna alla mötta ord utan fiende. Mer guld för nivåerna över Steel
//                   (K.learn.gold Gold 5 -> 8, Emerald 6 -> 12, Crystal 7 -> 16, Star 7 -> 20, Neutron Star 7 -> 25) och en dagsbonus
//                   för första passet varje dag. Inte simulerat.
//   v11  2026-11-12  Försprånget K.knownStart 4 -> 2,5: ett ord barnet kan första gången behöver nu fyra till fem rätta svar
//                   för Steel (förut räckte två). Gäller bara nya svar: försprånget står sparat per svar i loggen.
//   v12  2026-11-12  Berättelsen (K.story, game/story.js): korta stunder med kejsaren, minst K.story.gap vunna strider emellan.
//                   Efter stunden "w2-march" kan EN fiende i en vanlig bana bytas mot en ur kejsarens armé av samma typ
//                   (K.story.army.chance per bana, högst K.story.army.max per bana, aldrig i en bossbana). Fiendens liv, skada,
//                   guld och xp räknas som förut ur banans rek och typ, så inga andra tal är ändrade. Inte simulerat:
//                   simulatorn skickar inte in någon armé och drar därför exakt samma slumptal som före ändringen.
//   v13  2026-11-13  Banans boksida (K.page, game/wordpage.js): sidan ur barnets ordbok för just den banan visas före striden,
//                   och nås med bokknappen under striden. Nya ord kommer först som ett "möt ordet"-kort (K.meet): ett tryck är
//                   ett gratis slag utan risk (fiendens nedräkning tickar inte), ordet hamnar i boken utan poäng och kommer
//                   tillbaka som en vanlig fråga med alla kort efter K.meet.gap frågor. Det ersätter den riskfria första
//                   frågan och lär in-kortet. Försprånget K.knownStart 2,5 -> 0 (förälderns beslut: det är bara bra att
//                   repetera ord man kan). Gäller bara nya svar: försprång som redan står sparade per svar i loggen spelas upp
//                   som förut. Power start (K.powerStart): har barnet hört alla banans nya ord på sidan slår första rätta
//                   svaret dubbelt. Ordbokens poäng påverkas inte av det. Bokknappen mitt i en fråga på ett av sidans ord
//                   (K.page.peek 'helped'): svaret spelas som vanligt i striden men ger ordet inga poäng den gången.
//                   Simulering: node game/sim/learn.mjs --exp R (se PLAN.md, tillägget 2026-11-13, för hur talen rörde sig).
//   v14  2026-11-16  Minibossar (K.miniboss, game/miniboss.js): en stor fiende per värld kan komma som SISTA striden i en vanlig
//                   bana (sannolikhet chance per omgång, bara banor vars sista strid är typ 2 eller 3, aldrig i en bossbana).
//                   Den har typens värden för den platsen gånger hp (liv) och atk (skada), xp gånger xp, och guld plus `gold`
//                   fienders guld på banans rek. Nedräkningen (every) är som för typen. Inga andra tal är ändrade: vanliga
//                   fiender, bossarna och trollets och sfinxens bossfighter räknas som förut. Inte simulerat: simulatorn
//                   skickar inte in minibossar och drar därför exakt samma slumptal som före ändringen.
//   v15  2026-11-16  Andra lagret i berättelsen (K.happen, game/story.js och game/map/story.js): små händelser på kartan.
//                   Bara hur ofta saker syns: korta stunder (BEATS) delar avståndet K.story.gap med de stora stunderna,
//                   spår som ligger kvar (flagga, staty, kista, blommor) och liv på kartan (djur, väder, vagn, båt, fyrverkeri,
//                   husdjuret, bossen som städar, fiender i en buske). Inget ger eller tar guld, xp, ord eller banor, och
//                   kistan på kartan innehåller bara ett skämt. Inga andra tal är ändrade. Inte simulerat (inget att simulera).
//   v16  2026-11-16  Ordurvalet (K.pick, quiz.js): ett ord frågas högst K.pick.perBattle gånger per strid och K.pick.perDay per dag,
//                   så att ett svagt ord inte fastnar först i kön (ett barn fick 'sad' 53 gånger på en dag). Ett ord som missas två
//                   gånger i en strid lärs ut igen med ett möt-kort. Efter fel svar trycker barnet på rätt kort innan striden går vidare.
//                   Svåra ord (fler fel än rätt, minst K.pick.hardWrong fel) får bara två val. Bilder till känslor, verb och tal.
//                   Underlag: docs/research/ovningar2.md. Inte simulerat.
//   v17  2026-11-16  Butiken är en plats i varje värld (K.shop.worlds): varje världs butik säljer sitt eget materialspann med ett
//                   stegs överlapp (Ordskogen Wooden och Iron, Solöknen Iron och Steel, Svampträsket Steel och Golden, Frostbergen
//                   Golden och Emerald, Meningsvulkanen Emerald till Fire, Molnslottet Fire till Star). Varje hyllplats har chansen
//                   K.shop.up1 att bli ett fynd ett material över spannet och up2 två material över. Hyllan dras per barn, värld och
//                   dag. Varje värld säljer också bara sina föremålstyper (K.shop.types): Ordskogen dolk, klubba, svärd, mössa,
//                   luva, tunika och rund sköld; varje ny värld lägger till nya sorter (yxa, spjut, båge, hjälm, ringbrynja,
//                   drakesköld, cape och de första husdjuren i Solöknen, och så vidare upp till slagsvärd, krona, jetpack och
//                   babydraken i Molnslottet). Priser, styrka och nivåkrav är orörda. Simulering: sim/out/grind-E.txt och
//                   grind-A.txt (barnet handlar i butiken i världen det står i).
//   v18  2026-11-16  Övningarna (quiz.js, words.js). Antalet val växer med ordets nivå (K.choices): två kort på Wood, tre på Iron,
//                   fyra från Steel, för bildkort och skrivna kort. Den som inte läser får fortfarande högst två skrivna val och
//                   svåra ord (K.pick.hardWrong) fortfarande två. Förut fick alla ord fyra kort. Nya övningar (K.ex): räkna
//                   (count_pick, count_word), bild och ord (picword_sv, picword_hear), rätta Page (fix_page), hör meningen och
//                   välj scenen (scene_hunt) och trollformeln ur ljudet (spell_chant). De nya ordövningarna bokförs i ordboken
//                   under en äldre typ med samma vikt (NEW_AS i words.js), så gamla loggar och äldre klienter räknar som förut.
//                   Underlag: docs/research/ovningar2.md och förälderns önskemål 2026-11-16. Inte simulerat.
//   v19  2026-11-16  Ordskogen säljer fler sorter (K.shop.types): yxa, båge, cape och vingar börjar säljas i värld 0 (förut
//                   yxa, båge och cape i Solöknen, vingar i Svampträsket). I Ordskogen finns de bara i Wooden och Iron (världens
//                   spann), och med utrustning v3 (hero.js) är de små och enkla där. Solöknen säljer därmed också vingar i Iron
//                   och Steel. Priser, styrka och nivåkrav är orörda, ägda föremål som förut. Förälderns önskemål 2026-11-16
//                   (Ordskogen ska inte vara för kal). Inte simulerat (bara vilka typer hyllan drar bland).
//   v20  2026-11-16  Utrustning v4, steg 1 (docs/research/utrustning.md): fyra nya platser (händer, ben, fötter, bälte) och en
//                   berlock utan styrka, Ranger-bygget (Ordskogen) och Knight-delarna, kastknivar. Nya platsernas faktorer i
//                   catalog.js (SLOTS) ger lite liv till samma pris per styrka som de gamla; en hel uppsättning ger 6 till 9 procent
//                   mer liv än förut (förälderns beslut). Berlocken har fast pris (TUNE.charmPrice). Hyllan (K.shop) har en ny regel,
//                   förälderns önskemål 2026-11-16: nästan alla sorter finns i värld 1 till 3, men varje sort har ett eget tak för
//                   materialet som börjar lågt när sorten är ny och stiger värld för värld (K.shop.fade och K.shop.kinds, ersätter
//                   K.shop.types). Världens materialspann och fyndens chans är som förut. En plats på hyllan visar en del som fattas
//                   i ett bygge (setSlot), minst `cheap` saker är billiga och högst `perSlot` per plats. Gamla föremål: samma id,
//                   pris, styrka och nivåkrav; ägda föremål som förut. Setbonusen är bara utseende. Simulering: se PLAN.md 2026-11-16.
//   v21  2026-11-16  Utrustning v4, steg 3 (docs/research/utrustning.md): Rogue- och Mage-byggena (Svampträsket), kaststjärnor
//                   (WEAPON_RULES.stars: två kast som går genom de två främsta, 0,45 per träff), Spell Book och Parrying Dagger
//                   i off-hand-platsen. Nya fade-gruppen 'swamp' [1, 0, 2,5, 2]: sorterna finns som försmak i Solöknen (bara
//                   Wooden), i Steel i Svampträsket där de hör hemma och i hela spannet från Frostbergen. Ett fjärde tal i en
//                   fade-grupp är sortens hemvärld: före den får sorten vikten K.shop.preview (0,4) på hyllan, från den som en ny
//                   sort. Byggets plats på hyllan väljer världens eget bygge när barnet inte har börjat på något (BUILDS.home).
//                   De nya sorternas typfaktorer ligger inom de gamla per plats, så taket för en hel uppsättning (liv) är detsamma
//                   som i v20. Gamla föremål: samma id, pris, styrka och nivåkrav. Simulering: se PLAN.md 2026-11-16, steg 3.
//   v22  2026-11-16  Utrustning v4, steg 4: tvåhandsgreppet (skölden hänger på ryggen och ger sitt liv som förut), Viking-, Samurai-
//                   och Engineer-byggena och sex nya vapen med egna regler i WEAPON_RULES (större område, lägre skada per träff):
//                   katana [0,4 x 3], stridsyxa 0,75 på tre, kastspjut 1, armborst 0,7 genom två, bomb 0,7 på alla, hillebard 0,85
//                   på två. Nya fade-grupper: 'frost' [2, 0, 3, 3] (Viking och Samurai: försmak i Svampträsket, Golden i
//                   Frostbergen där de hör hemma), 'bigw' [1, 0, 2,5, 3] (katana, stridsyxa, kastspjut: en Wooden stridsyxa redan i
//                   Solöknen, hela spannet i Frostbergen), 'volcano' [2, 0, 3, 4] (Engineer, armborst, bomb, hillebard). Typfaktorerna
//                   för de nya delarna ligger inom de gamla per plats (taket för liv som i v20). Gamla föremål orörda.
//   v23  2026-11-16  Utrustning v4, steg 5: Celestial, Molnslottets eget toppbygge (Winged Circlet, Sky Plate, Sky Gauntlets, Cloud
//                   Greaves, Winged Boots, Sky Sash, Sun Shield, Star Halo), jättesvärdet och jättehammaren (WEAPON_RULES: 0,8 på
//                   tre respektive 0,8 på alla, båda bärs på axeln och hålls med två händer). Nya fade-gruppen 'sky' [5, 9, 0, 5]:
//                   säljs bara i Molnslottet, Fire till Star. Typfaktorerna ligger på eller under de gamla högsta per plats (taket
//                   för liv som i v20). Nya ikoner för händerna. Gamla föremål orörda.
//   v24  2026-11-16  Räkna med örat (quiz.js, words.js), förälderns önskemål: räknandet ska handla om att lyssna, inte läsa.
//                   count_pick och count_word ersätts av välj gruppen (count_group: "Five cats.", välj kortet med fem) och lägg
//                   dem i huset (count_house: "Put five cats in the house.", tryck eller dra in rätt antal, Done kontrollerar).
//                   K.ex.count: group 0,25 från första mötet, house 0,25 från Iron (houseFrom), förut 0,4 för count_pick och
//                   count_word. Svaret bokförs på talet under en äldre typ med samma vikt (NEW_AS), så gamla loggar och äldre
//                   klienter räknar som förut. Ljud: game/audio/count/ (prototypes/audio/gen_count.py). Inte simulerat.
//   v25  2026-11-17  Sakerna kommer tidigare (förälderns önskemål): alla sorter utom Molnslottets egna finns senast i Solöknen
//                   (i Wooden), enkla sorter i bättre material tidigt, och från Svampträsket kan många sorter komma i bra material.
//                   Materialet för en sort på hyllan slumpas nu (K.shop.roll): oftast taket eller strax under, och med chansen
//                   up[0] ett steg över sortens tak och up[1] två steg (ett sällsynt fynd, inte över världens fyndgräns). Förut
//                   visades alltid det högsta tillåtna materialet. Inte simulerat.
//   v26  2026-11-17  Luvan (helmet.hood) säljs inte längre (förälderns önskemål). Den som äger en kan bära den som förut.
//   v27  2026-11-17  Ord blir starka fortare (yngsta barnet nötte samma bana sex gånger utan att få fler stjärnor):
//                   K.score.fadeFrom = 2: rätt svar samma dag tappar inte värde förrän ordet nått Steel, så fem rätt ger Steel.
//                   K.score.softBelow = 3: ett fel på ett ord under Gold drar bara 1 poäng (förut tre fjärdedelar minus 1).
//                   Gäller också gamla svar, eftersom ordboken räknas om ur loggen. K.pick.ringDone = 6: guldringen hoppar
//                   över en bana vars svaga ord redan frågats så många gånger i dag. Simulerat med sim/learn.mjs.
//   v28  2026-11-17  Långsammare sparks (förälderns önskemål: barnen fyllde en hel väg redan i första världen, särskilt
//                   sedan Steel blev lätt i v27). K.skill: nivå 5 och sedan var femte nivå, en per 30 ord på Gold (kräver
//                   minst två dagar), högst tre från boken; bossarna som förut. Det barnet redan hade tjänat sparas en gång
//                   som ett golv (skill-händelsen op 'floor', räknad med de gamla reglerna), så inget tas bort. Inte simulerat.
//   v29  2026-11-17  Fix Page avstängd (K.ex.fix.share 0): för lik ja/nej-frågan, och yngsta barnet gissade (50 %).
//                   Yngre-lägets xp per starkare ord sänkt från 3 till 1.25 gånger (K.young.learnMult): han nöter lika mycket
//                   som de äldre och steg åtta nivåer på en kväll. Gäller bara nya ordnivåer; given xp ligger kvar.
//   v30  2026-11-17  Lugnare spel: inget tvingat tryck på rätt kort efter fel (K.pick.fixTap av), rätt kort och ordet
//                    långsamt visas och striden går vidare själv. Kartans små händelser glesare (happen.ambient).
//   v31  2026-11-18  Gold håller: från Gold kostar dagens första fel 2 poäng men tar aldrig ordet under sin nivå
//                    (K.score.keepFirst). Ett andra fel samma dag som förut. För gyllene stopp och medaljer.
//                    Berättelsen efter striden (K.listen): första försöket räknas som listen_pick_picture, guld per rätt lucka,
//                    högst tre berättelser per stopp och dag (perDay).
//   v32  2026-11-21  Mindre guld: fiendeguld 2,6 -> 2,0, guld för Iron 2 -> 1 och Steel 4 -> 2, Gold 8 -> 3 (Gold går fort att nå i gymmet; ändå mest per ord, så att Gold lönar
//                    sig), berättelsen 0,3 -> 0,2 per lucka. Barnen hade 800 till 2 600 guld och priserna 100 till 375.
//                    Saldot sänktes en gång (grant med reason 'balance-v32'): vad de nya talen hade gett, men aldrig mer än
//                    halva saldot. Bossens krav kan ha ord från tidigare världar (K.gate.boss.also): världsboss 2 vill ha
//                    tio ord från värld 1 på Gold (sex i yngre läget). Ordgymmet tränar sex ord tills de stiger (K.gym.focus),
//                    18 frågor per pass: ungefär fem ord når Gold per pass. Saldot fick sedan ett tak på 500 ('balance-v32-cap').
//   v33  2026-11-21  Läsfrågorna (K.read): det läsande barnet hade 80 till 88 procent rätt på frågor med ljud men 56 och 63 på
//                    bild -> skrivet ord och svenska -> engelska. Felalternativen börjar på en annan bokstav under Gold, korten
//                    har en ljudknapp tills ordet klarat två läsfrågor, och två fel i rad byter ordet till lyssnarfrågor tills
//                    två rätt. Ordlistan (K.words): småorden a, the, and, is, can, it, this, not övas bara i meningar, och den
//                    som inte är i ung-läget får högst 11 nya ord per bana (värld 1 tappar flower, map, enemy, go_to_bed, preschool).
//   v34  2026-12-22  Guld för ord som når Emerald och uppåt: 12, 16, 20, 25 -> 5, 6, 8, 10 (K.learn.gold). v32 sänkte bara de lägre
//                    stegen. Barnet i ung-läget hade 29 ord på Gold, och varje ord som nådde Emerald gav 62 guld på nivå 16 (nu 26).
//                    Guld som redan är tjänat ligger kvar.
//   v35  2026-12-22  Värld 4, Frost Mountains, har fått sitt innehåll: 59 ord på tio banor (content/world4.json). Två banor till än förut
//                    (nodes.rec.frostbergen, 11 -> 13 noder), på förälderns önskan, så att barnet i yngre läget hinner ta igen ord.
//                    Yngre läget har här en egen ordlista (young per bana, youngContent i words.js) i stället för halva listan: 49
//                    ord, varav 28 ur värld 1 och 2 som det barnet aldrig mött (färgerna, talen, in, on, under, sun, apple ...).
//                    De räknas som världens egna. Segrar i världen från före v35 räknas inte som klarade (OPENED i sync.js).
//                    Bossen, The Shivering Giant, har fått sin egen mekanik (boss/giant.js, K.boss.giant): isblock med stjärnor,
//                    ett ord i fas 1 och 2, två ord ihop i fas 3 ("two red", "big blue"). Samma stenar och faser som de andra.
//                    På de två sista banorna kommer blocken som vanlig övning (ice_block), så att muren inte är ny hos bossen.
//                    young.bossMax: bossen kräver aldrig mer än 14 Steel-ord i yngre läget (värld 1 till 3 kräver 13, 12 och 10, här
//                    hade 35 % blivit 18), så att de extra orden inte blir extra väntan.
//   v36  2026-12-25  Mildare meningsbygge (K.ex.freeSlips): det första fel lagda ordet i en mening kostar inget slag, bara ljudet, en rad
//                    text och en ny uppläsning. Från det andra slår fienden varje gång, som förut. De två läsande barnen byggde 64 och
//                    40 procent av meningarna helt utan fel, och varje fel ord gav ett slag, så att en mening kunde kosta flera slag.
//   v37  2026-12-25  Slaget för fel ord i en mening tar minst 8 procent av hjältens fulla liv (K.ex.slipMin). Fiendens slag växer med
//                    banan (7 till 17 procent av livet utan utrustning) men inte med hjälten, så med stark utrustning eller på en
//                    gammal bana kändes det knappt. Vanliga fel svar är som förut.
//   v38  2026-12-25  Två nya övningar i striderna i alla världar (K.ex.pics, picture.js): gör bilden (make_picture: hör "Two dogs
//                    and a cat." och lägg rätt saker i ringen) och placera (place_it: on, under, in). De kommer bara när alla ord i
//                    meningen är mötta. Fel som i meningsbygget: första gratis, sedan slag. En mening utan fel (de två nya,
//                    build_sentence och spell_chant) ger nu orden i den poäng (K.ex.credit), som ett rätt listen_pick_picture-svar.
//                    Förut gav meningar inget i ordboken. Inte simulerat: orden blir starka lite fortare för den som bygger rätt.
//   v39  2026-12-25  Sentence Volcano öppnar: 18 nya ord och 47 meningar, mest av gamla ord. Nya övningar (K.ex.talk, who.js): Vem är
//                    det? (who_is: he, she, I, we, they) och bildkort i meningen (build_cards, den som inte läser). Boss med egen
//                    mekanik: The Iron Stomper (K.boss.stomper) i stället för The Word Dragon, samma liv och skada. Nio nya fiender
//                    (enemies-space.js) med samma tal per typ som de gamla. Uppdrag till värld 1 till 3 krävs för bossen (K.quest).
//   v40  2026-12-26  Färre läsuppgifter för de läsande barnen (K.readShare): en dryg tredjedel av läsfrågorna är kvar, resten blir
//                    de frågor som den som inte läser får (hör och peka på bilden, hör två ord). Meningsbygget kommer mer sällan,
//                    scener oftare, och bossarna visar bilder i stället för skrivna ord. Förälderns önskemål. Sedan 10 december
//                    krävde 66 och 51 procent av deras stridsfrågor läsning, mot 5 för den som inte läser. Det ena barnet hade 90
//                    procent rätt på att lyssna men 23 på meningsbygget. Belöningar och fiender är oförändrade.
//   v41  2026-12-26  Ännu färre läsuppgifter: K.readShare 0,35 -> 0,12. Ungefär 10 till 15 procent av stridsfrågorna kräver läsning.
//   v42  2026-12-26  Ord utan bild (go, come, today ...) gav alltid en_to_sv, alltså skrivna svenska val, oavsett K.readShare. Mätningen av
//                    v40 och v41 räknade inte den typen som läsning. Nytt vred K.bareShare 0,1. Mätt från barnens riktiga ordböcker i
//                    värld 3, se docs/research/speldata-2026-12-26.md. Vägen till bossen blir inte längre.
//   v43  2026-12-26  Yngre läget: bossens krav höjt, bossShare 0,35 -> 0,5 och bossMax 14 -> 25 (förälderns önskemål, Teddys krav var för lågt).
//                    Bossen i Sentence Volcano kräver dessutom 32 Steel-ord ur Frost Mountains i yngre läget (K.gate.boss.also[4]).
//                    Bossar som redan är slagna påverkas inte. Milstolpar (K.gate.node): bana 4 och 7 i varje värld från värld 2 kräver en stjärna på varje bana före.
//                    Stjärnorna betyder nu samma sak överallt: 1 = hälften av orden Iron, 2 = hälften Steel, 3 = nio av tio Steel.
//                    Målet visas tydligt i goal.js (mätare på kartan, sida med banorna).
//   v44  2026-12-26  Yngre läget har samma krav som de andra (förälderns besked): inget tak för antalet ord vid bossen (bossMax 0 = inget tak)
//                    och 10 Gold-ord från värld 1 vid boss 2 i stället för 6. Kvar är färre ord per bana (thin) och färre ordstenar (bossStones).
//   v45  2026-12-28  Striderna (förälderns besked): rätt svar kostar inget, fel svar kostar mer. Fienderna slår inte längre av sig själva
//                    (K.tier.every 0), utom sorten quick och en boss utan egen mekanik. K.tier.atk 0,8/1/1,3 -> se nedan. Nytt: K.foe,
//                    fiendesorterna heavy (lite liv, slår mycket hårt), tank (mycket liv, slår svagare) och quick (slår var tredje tur).
//                    Första fienden på en bana är alltid vanlig. Ny läkning efter varje slagen fiende (K.healWin). Ett fel ord i en mening
//                    ger ett halvt slag (K.ex.slipHit). Uppförsbacke: de första banorna i värld 2 till 6 har ease över 1 (nodes.ease).
//                    Underlag: docs/research/strid-2026-12-28.md. Guld, xp och priser är oförändrade.
//   v46  2026-12-28  Cloud Castle öppnar: 25 nya ord och 40 meningar, mest frågor och svar. Tre nya övningar (K.ex.ask, ask.js): svara på
//                    frågan (answer_it), molnstigen (cloud_path: up, down, left, right) och beställningen (the_order). Boss med egen
//                    mekanik: The Babbling Cloud King (K.boss.king). Uppdragen finns nu också här (quests.js, home = 5) i stället för
//                    ordmätaren: till Frost Mountains, Sentence Volcano och Mushroom Swamp. Åtta verb som aldrig haft bild (go, come,
//                    hear, read, play, take, close, help) har fått en. Fiender, guld, xp och priser är oförändrade.
//   v47  2026-12-28  The Broken Islands öppnar (värld 7, isles.js, K.isles): inga nya ord. Varje ö väljer åtta av barnets egna ord, de
//                    svagaste först, och två rätta svar på ön gör ett ord fritt. Stjärnorna och bossens dörr räknar fria ord. Fienderna är
//                    de gamla som skuggor. Boss med egen mekanik: The Emperor's Shadow (K.boss.shadow), barnet slåss med orden i boken.
//                    Rek 38 till 44, butiken säljer Shadow till Star. Övriga världar är oförändrade.
export const version = 47;

// ---------- Striden och belöningarna (formlerna står i rules.js) ----------
export const K = {
  lossXp: 0.25,                     // andel av fiendernas xp man får behålla när man förlorar (beslutat: en fjärdedel)
  // Fiendens värden räknas ur banans rekommenderade nivå (rek): tal * growth^(rek - 1) * banans lättnad * typfaktor.
  enemy: {
    hp: 60, atk: 4.4, growth: 1.10,     // liv och skada på rek 1, och tillväxten per rek-nivå (hör ihop med TUNE.heroGrowth)
    gold: 2.0, goldGrowth: 1.065,         // guld per slagen fiende (hör ihop med TUNE.priceGrowth)
    xp: 5, xpGrowth: 1.05,              // xp per slagen fiende (hör ihop med TUNE.xpGrowth)
  },
  // Fiendetyper: 1 = liten, 2 = mellan, 3 = stor, boss.
  tier: {
    hp: { 1: 0.8, 2: 1.15, 3: 1.6, boss: 2.6 },
    atk: { 1: 2.2, 2: 2, 3: 2, boss: 1.15 },     // skadan vid ett fel svar (v45)
    every: { 1: 0, 2: 0, 3: 0, boss: 3 },     // fienden slår var N:e tur även om man svarar rätt. 0 = aldrig (v45)
    gold: { 1: 1, 2: 2, 3: 3, boss: 6 },
    xp: { 1: 1, 2: 2, 3: 3, boss: 5 },
  },
  // Fiendesorter (v45): svåra på olika sätt. Från andra striden på en vanlig bana är fienden med sannolikheten share en av sorterna.
  // hp och atk = faktorer på fiendens liv och skada. every = slår var N:e tur även vid rätt svar, då med tick av sin skada.
  // Svärmar, minibossar och bossar har ingen sort: de är redan speciella.
  foe: { share: 0.6, kinds: {
    heavy: { name: 'Heavy hitter', hp: 0.5, atk: 2.4, every: 0 },
    tank: { name: 'Tank', hp: 1.3, atk: 0.8, every: 0 },
    quick: { name: 'Quick', hp: 0.9, atk: 0.7, every: 3, tick: 0.6 },
  } },
  healWin: 0.4,       // så stor andel av sitt fulla liv får hjälten tillbaka när en fiende är slagen och nästa väntar (v45)
  // Vilka fiendetyper en bana har, efter hur långt in i världen den ligger (nodindex / 10).
  waves: [[0.25, [1, 1, 1]], [0.5, [1, 1, 2]], [0.75, [1, 2, 2]], [Infinity, [2, 2, 3]]],
  bossWaves: [2, 'boss'],
  swarmHp: 1.4,        // en svärm har så här mycket mer liv sammanlagt, delat på medlemmarna
  swarmAtk: 0.25,      // varje extra levande medlem lägger så här mycket på slaget
  superStreak: 3,      // så många rätt i rad laddar superattacken
  superMult: 2,        // superattackens skada
  spreadLo: 0.9, spreadWidth: 0.2,   // slumpen i varje slag: 0,9 till 1,1 gånger skadan
  stars: [0.66, 0.33], // andel liv kvar som ger tre respektive två stjärnor
  newPerRun: 5,        // högst så här många nya ord per omgång på en bana (ung-läge: newPerRunYoung). Resten kommer vid omspel.
  newPerRunYoung: 3,
  pick: { perBattle: 3, perDay: 12, reteachAfter: 2, hardWrong: 2, fixTap: false, ringDone: 6 },   // ordurvalet i quiz.js, se ändringsloggen v16 (ringDone: v27)
  score: { fadeFrom: 2, softBelow: 3, keepFirst: true },   // ordpoängen i words.js, se v27
  // Antal val per fråga efter ordets nivå (v18). byTier[nivå] (0 Wood, 1 Iron, 2 Steel, sista talet gäller uppåt) för bildkort
  // och skrivna kort. written: högsta antalet skrivna val för den som inte läser. hard: svåra ord (K.pick.hardWrong).
  // Gäller inte ja eller nej (alltid två), saknad bokstav (fyra) och meningens lucka (valen står i innehållet).
  choices: { byTier: [2, 3, 4], written: 2, less: 3, hard: 2 },      // less (v40): högst så många skrivna val när K.readShare är under 1
  // De nya övningarna (v18, quiz.js och tasksFor i words.js). share = andel av frågorna på ett ord som passar övningen.
  //   count    räkna med örat (v24): talen min till max. group = andel "välj gruppen", house = andel "lägg dem i huset" från
  //            nivån houseFrom. Läsare ser frasen skriven från readFrom. Gården har n + extra[0] till n + extra[1] saker, högst most.
  //   picword  bild och skrivet ord: läsare väljer svenskan, den som inte läser hör två ord och väljer. Nivåerna from till to.
  //   fix      Page säger fel ord (andelen wrong) eller rätt ord under en bild. Bara substantiv, från nivån from.
  //   hunt     hör meningen och välj scenen. share = andel av läsarnas meningsturer, noread = chans per fråga för den som
  //            inte läser (deras enda meningar). cards = antal scener. Bara meningar med scen utan rörelse (verben ritas om).
  //   chant    meningen byggs ur ljudet, utan svensk mening. share = andel av läsarnas meningsturer. Högst maxTiles brickor.
  //   Både hunt och chant kräver att meningens innehållsord är mötta.
  ex: {
    on: true,
    count: { group: 0.25, house: 0.25, houseFrom: 1, min: 2, max: 10, readFrom: 2, extra: [2, 3], most: 13 },
    picword: { share: 0.25, from: 1, to: 2 },
    fix: { share: 0, from: 1, wrong: 0.6 },   // Fix Page avstängd i v29 (för lik ja/nej-frågan, och gissning för den som inte läser)
    hunt: { share: 0.3, noread: 0.2, cards: { read: 4, noread: 3 } },
    chant: { share: 0.3, maxTiles: 5 },
    freeSlips: 1,                        // meningsbygget (v36): så många fel lagda ord per mening som inte ger något slag från fienden
    pics: { share: 0.4, gap: 4, silent: 0.4 },      // gör bilden och placera (v38): chans per fråga, minst gap frågor emellan. silent = andel där läsaren läser själv (alla ord Steel)
    // talk (v39): meningsbanorna i värld 5 (talk per nod i innehållet). Andelar av frågorna: who = Vem är det?, pics = gör bilden
    // och placera, cards = bildkort i meningen (bara den som inte läser). elsewhere = chans för Vem är det? på andra banor.
    talk: { who: 0.28, pics: 0.28, cards: 0.24, elsewhere: 0.08 },
    // ask (v46, ask.js): banorna i Cloud Castle (ask per nod i innehållet). share = chans per fråga för en av de tre nya övningarna,
    // talk = hur stor del av de övriga frågorna som får gå till värld 5:s meningsövningar, home = hur mycket oftare banans egen övning
    // kommer. path = molnstigen: rutnät, antal steg vid start (small = den som inte läser och yngre läget), mest steg och mest håll per gång.
    ask: { share: 0.36, talk: 0.45, home: 3, path: { cols: 5, rows: 3, steps: 3, small: 2, max: 5, chunk: 3 } },
    credit: ['answer_it', 'cloud_path', 'the_order', 'make_picture', 'place_it', 'build_sentence', 'spell_chant', 'who_is', 'build_cards'], creditAs: 'listen_pick_picture',      // meningar utan fel ger orden poäng (v38)
    slipHit: 0.5,                        // ett fel ord i en mening ger så stor del av ett vanligt slag (v45)
    slipMin: 0.08,                       // de fel som ger slag tar minst så stor andel av hjältens fulla liv (v37)
    ice: { share: 0.35, gap: 4 },        // isblock (v35): på banor med blocks i innehållet (de två sista före The Shivering Giant). share = chans per fråga, minst gap frågor emellan
  },
  requeueGap: 2,       // ett missat ord kommer tillbaka tidigast efter så här många frågor (världar utan innehållsfil)
  options: 4,          // antal svarskort (världar utan innehållsfil)

  // Banbonus: så många fienders guld (på banans rek) första gången banan klaras. Inget vid omspel.
  firstBonus: 4, bossBonus: 30, replayBonus: 0,
  chestBonus: 12,      // en kista ger så många fienders guld
  // Butiken: weaponFirst = så länge hjälten inte äger något vapen finns alltid ett vapen på hyllan.
  // worlds: varje världs butik (i kartans ordning) säljer materialen lo till hi (index i MATS: 0 Wooden, 1 Iron, 2 Steel,
  // 3 Golden, 4 Emerald, 5 Ice, 6 Fire, 7 Shadow, 8 Crystal, 9 Star). up1 och up2: chansen per hyllplats för ett fynd ett
  // respektive två material över hi. Ett fynd får kräva högst `reach` nivåer över hjältens (det visar då nivån det kräver).
  shop: {
    weaponFirst: true,
    worlds: [{ lo: 0, hi: 1 }, { lo: 1, hi: 2 }, { lo: 2, hi: 3 }, { lo: 3, hi: 4 }, { lo: 4, hi: 6 }, { lo: 6, hi: 9 }, { lo: 7, hi: 9 }],
    up1: 0.03, up2: 0.01, reach: 4,
    // Sorternas intåg (v20, förälderns önskemål 2026-11-16). Varje sort hör till en grupp i `fade`: [första världen, materialets
    // tak där, steg per värld]. Taket i värld k är tak + steg * (k - första) avrundat nedåt, högst världens hi. Butiken säljer sorten i
    // materialen från världens lo till taket; ligger taket under lo säljs sorten bara i takets material (en ny sort är
    // Wooden också i en senare värld). Ett fynd (up1, up2) är en sort som har nått världens tak, ett eller två material över.
    //   start  Ordskogens första sorter och Ranger: Iron redan i Ordskogen, sedan världens hela spann
    //   early  finns i Ordskogen men bara Wooden där, hela spannet från Solöknen
    //   mid    från Solöknen (Wooden där), Steel i Svampträsket, hela spannet från Frostbergen
    //   late   från Svampträsket (Wooden där), Golden i Frostbergen, hela spannet från Meningsvulkanen
    //   top    från Frostbergen (Wooden där), bara Emerald i Meningsvulkanen, hela spannet i Molnslottet
    //   swamp  (v21) Rogue och Mage: försmak i Solöknen (Wooden), Steel i Svampträsket där de hör hemma, sedan hela spannet
    // Ett fjärde tal är sortens hemvärld (v21): före den är sorten en försmak och får vikten `preview` på hyllan.
    //   frost  (v22) Viking och Samurai: försmak i Svampträsket (Wooden), Golden i Frostbergen, sedan hela spannet
    //   bigw   (v22) katana, stridsyxa, kastspjut: Wooden i Solöknen, Steel i Svampträsket, hela spannet från Frostbergen
    //   volcano (v22) Engineer, armborst, bomb, hillebard: som frost men hemma i Meningsvulkanen
    //   sky    (v23) Celestial och jättevapnen: bara i Molnslottet, i hela spannet Fire till Star
    fade: { start: [0, 1, 2], early: [0, 0, 2], mid: [0, 0, 2], late: [1, 0, 2], top: [1, 0, 2], swamp: [1, 0, 2.5, 2], frost: [1, 0, 2, 3], bigw: [1, 0, 2, 3], volcano: [1, 0, 2, 4], sky: [5, 9, 0, 5] },   // v25: allt utom sky senast i Solöknen
    // Materialet för en sort på hyllan (v25): vikter för taket, ett under och två under, och chansen för ett och två steg över taket.
    roll: { at: [0.5, 0.3, 0.2], up: [0.04, 0.01] },
    retired: ['helmet.hood'],      // sorter som inte säljs längre (v26) men går att bära om de ägs
    // Varje sort och dess grupp. Berlockerna har ett tal: världen där de börjar säljas (de finns i ett enda material).
    // En sort som saknas här säljs inte (men går alltid att bära om den ägs).
    kinds: {
      weapon: { dagger: 'start', club: 'start', sword: 'start', bow: 'start', axe: 'early', spear: 'early', knives: 'early', hammer: 'mid', staff: 'mid', orb: 'late', great: 'top', stars: 'swamp', katana: 'bigw', greataxe: 'bigw', javelin: 'bigw', crossbow: 'volcano', bomb: 'volcano', halberd: 'volcano', giantblade: 'sky', gianthammer: 'sky' },
      helmet: { cap: 'start', helm: 'early', phones: 'mid', horned: 'mid', wizard: 'mid', great: 'mid', crown: 'top', bandana: 'swamp', kabuto: 'frost', goggles: 'volcano', circlet: 'sky' },
      armor: { tunic: 'start', vest: 'start', chain: 'early', robe: 'mid', plate: 'mid', coat: 'swamp', furvest: 'frost', lamellar: 'frost', overalls: 'volcano', skyplate: 'sky' },
      shield: { round: 'start', quiver: 'start', kite: 'early', tower: 'mid', parry: 'swamp', book: 'swamp', fan: 'frost', cog: 'volcano', sunshield: 'sky' },
      back: { cape: 'start', leafcloak: 'start', wings: 'early', dragonwings: 'late', jetpack: 'top', tattered: 'swamp', mantle: 'swamp', furcloak: 'frost', banner: 'frost', halo: 'sky' },
      pet: { slime: 'early', bat: 'early', ghost: 'mid', drone: 'late', dragon: 'top' },
      hands: { bracers: 'start', gauntlets: 'early', fingerless: 'swamp', runebracers: 'swamp', furcuffs: 'frost', kote: 'frost', workgloves: 'volcano', skygloves: 'sky' },
      legs: { trousers: 'start', greaves: 'early', strapped: 'swamp', leggings: 'swamp', wrapped: 'frost', hakama: 'frost', cargo: 'volcano', skygreaves: 'sky' },
      feet: { tallboots: 'start', sabatons: 'early', softboots: 'swamp', curled: 'swamp', furboots: 'frost', sandals: 'frost', workboots: 'volcano', skyboots: 'sky' },
      belt: { pouchbelt: 'start', swordbelt: 'early', bandolier: 'swamp', ropebelt: 'swamp', hornbelt: 'frost', obi: 'frost', toolbelt: 'volcano', skysash: 'sky' },
      charm: { pouch: 0, keys: 0, horn: 1, potion: 1, scroll: 2, lantern: 2, owl: 3 },
    },
    // Hyllans regler. weight: vikt för en sort efter hur länge den har funnits [ny i världen, från förra världen, äldre].
    // setSlot: en plats visar en del som fattas i ett bygge (det barnet har flest delar av, annars det första), billigast först.
    // cheap: minst så många saker kostar högst en fjärdedel av det dyraste. perSlot: högst så många per plats på kroppen.
    // preview (v21): vikten för en sort som säljs före sin hemvärld (fade-gruppens fjärde tal), en försmak i Wooden.
    // firstWeapon (förslag v21, AV): så länge hjälten inte äger något vapen visar hyllan inget billigare än det billigaste vapnet,
    // och regeln cheap gäller inte. Mätt i grind A och E (se PLAN.md, steg 3). Slå på med true.
    weight: [1, 0.4, 0.15], setSlot: true, cheap: 2, perSlot: 2, preview: 0.4, firstWeapon: false,
  },
  // Avtrappning (regel a): full belöning från slagna fiender upp till `free` nivåer över banans rek, sedan
  // minus `step` per nivå, lägst `floor`. Banbonusen och xp för ord påverkas inte. type 'none' stänger av.
  falloff: { type: 'level', free: 3, step: 0.25, floor: 0.1 },

  // ---------- Lärandet ger styrka (balans3) ----------
  // Xp när ett ord når en ny högsta nivå i ordboken: share[nivå] * mult * xp-kravet för hjältens nivå.
  // Nivåerna: 0 Wood, 1 Iron, 2 Steel, 3 Gold, 4 Emerald, 5 Crystal, 6 Star, 7 Neutron Star.
  // kill: andel av fiendernas xp som finns kvar i världar som har innehållsfil (övriga världar ger full fiende-xp).
  learn: { share: [0, 0.01, 0.025, 0.035, 0.045, 0.05, 0.05, 0.05], mult: 1, kill: 0.2,
    gold: [0, 1, 2, 3, 5, 6, 8, 10] },   // v32: Iron 2 -> 1, Steel 4 -> 2, Gold 8 -> 3 (Gold går nu fort att nå i gymmet). v34: Emerald 12 -> 5, Crystal 16 -> 6, Star 20 -> 8, Neutron Star 25 -> 10   // guld per ordnivå, räknat i fiendeguld på hjältens nivå (Iron 2, Steel 4 ...). 0 = inget guld för ord.
  // Ordmätare. boss: bossen går att utmana när `share` av världens ord har nått nivå `tier` (2 = Steel).
  // node (v43): milstolpar. Banorna med ordningsnummer i `at` (bara ordbanor räknas) öppnar när varje ordbana före i världen har
  // sin första stjärna: minst `share` av banans ord är på nivå `tier` (1 = Iron). from = första världsindex som har milstolpar.
  // En klarad bana låses aldrig igen, och föräldern kan öppna allt i en värld (samma knapp som för bossen).
  // also (v32): per världsindex, krav på ord i tidigare världar (världsindex 0 = värld 1, tier 3 = Gold, n ord).
  // Uppdragen (v39, quests.js): i världarna som har uppdrag (home i quests.js) krävs de tre uppdragen för bossen, i stället för ordmätaren. waves = striderna
  // i ett uppdrag. Fienderna kommer från den gamla världen men är lika starka som banan som uppdraget hör till.
  quest: { on: true, waves: [1, 2, 2] },
  gate: { boss: { share: 0.5, tier: 2, also: { 1: [{ world: 0, tier: 3, n: 10 }], 4: [{ world: 3, tier: 2, n: 0, young: 32 }] } }, node: { on: true, share: 0.5, tier: 1, at: [4, 7], from: 1 } },
  // The Broken Islands (v47, isles.js): öarnas ord kommer ur barnets bok. n = ord per ö (young = yngre läget), free = rätta svar på ön som gör
  // ett ord fritt, full = så många ger full glans. Stjärnor: half av orden fria, alla fria, alla med full glans. boss = andel fria ord som
  // väcker skuggan. talk = andel av frågorna som är meningsövningar, old = chans att ett annat gammalt ord frågas i stället för öns.
  isles: { n: 8, young: 6, free: 2, full: 3, per: 2, half: 0.5, boss: 0.8, talk: 0.35, old: 0.15 },
  gym: { questions: 18, daily: 5, focus: 6, focusAsk: 3, other: 6 },   // focus (v32): så många ord som kan stiga tränas upp till focusAsk gånger per pass; var other:e fråga är ett annat ord eller en mening   // ordgymmet: frågor per pass, och dagsbonus (fiendeguld på hjältens nivå) för första passet varje dag
  knownStart: 0,       // försprånget är borttaget (v13). Var 2,5 poäng för rätt svar vid första mötet. Gamla svar i loggen har sitt försprång sparat och spelas upp som förut.
  firstOptions: 4,     // antal kort vid en riskfri första fråga. Används bara när K.meet.on är false (annars möts nya ord som kort).
  // Banans boksida och det som hör till den (game/wordpage.js, quiz.js, battle.js, startBattle i main.js). Gäller vanliga banor.
  // Bossbanor har varken sidan eller bokknappen. Trollets och sfinxens egna uppgifter, ordgymmet och minispelen berörs inte.
  page: {
    on: true,          // false: ingen sida före striden och ingen bokknapp i striden
    peek: 'helped',    // boken öppnas mitt i en fråga på ett av sidans ord: 'helped' = svaret ger ordet inga poäng den gången, 'free' = kostar inget
  },
  // "Möt ordet": första gången ett ord kommer upp är det ett kort att trycka på, inte en fråga. gap = så många frågor senare
  // kommer ordet tillbaka som en riktig fråga. on false ger tillbaka den riskfria första frågan med lär in-kort vid fel svar.
  meet: { on: true, gap: 2 },
  // Power start: alla banans nya ord hörda på sidan före striden ger första rätta svaret mult gånger skadan. Bara skadan.
  powerStart: { on: true, mult: 2 },
  // v33: ordlistan för övningarna (drillContent i words.js). skip: småord som bara finns i meningar, inte som egna ord.
  // max: högst så många nya ord och fraser per bana för den som inte är i ung-läget (ung-läget har redan hälften).
  // v33: läsfrågorna (bild -> skrivet ord, svenska -> engelska), se READ i words.js. similarFrom: från den nivån (3 = Gold) får
  // korten lika ord (cake, cookie); under den börjar felalternativen på en annan bokstav. bridge: så många rätta läsfrågor
  // har korten en ljudknapp. backAfter: så många fel i rad på läsfrågor byter ordet till lyssnarfrågor (med ett möt-kort i
  // striden), backRight: så många rätta lyssnarsvar tar tillbaka läsfrågorna.
  read: { on: true, similarFrom: 3, bridge: 2, backAfter: 2, backRight: 2 },
  words: { skip: ['a', 'the', 'and', 'is', 'can', 'it', 'this', 'not'], max: 11 },
  readShare: 0.12,     // läsande barn (v41): så stor andel av läsfrågorna som är kvar. 1 = som före v40, 0 = som den som inte läser
  bareShare: 0.1,      // läsande barn (v42): så ofta ett ord utan bild får sin fråga när readShare är under 1. Annars tar ett svagt ord med bild platsen. 1 = som v41
  wordShare: 1,        // andel av varje banas ord som används (introduce och phrases, de första i listan). 1 = alla.
  // Minispel (noderna av typen 'mini' i map/data.js och sidostoppen). Guldet räknas som fiendeguld på nodens rek, så att det
  // växer med världarna: first = så många fienders guld första gången noden spelas klart (vinst eller inte), daily = första
  // omgången per dag därefter. Fler omgångar samma dag ger inget. Jämför: en bana ger ungefär 5 till 7 fienders guld plus
  // banbonusen 4 första gången, en kista 12. youngLevel: så många storlekar mindre spelar ett barn i ung-läget (lägst 1).
  mini: { first: 5, daily: 1.5, youngLevel: -1 },
  // Bossfighter med ordstenar (bossar som har en egen mekanik, se game/boss/ och "Bossfight med ordstenar" i rules.js).
  // Förstriden före bossen är en vanlig strid och rörs inte. Tas ett id bort ur `on` blir den bossen en vanlig frågestrid igen.
  boss: {
    on: ['glomsk', 'gatfull', 'frostina', 'stomper', 'askar', 'kejsarskugga'],   // The Forgetful Troll (Word Forest), The Riddle Sphinx (Sun Desert) och The Shivering Giant (Frost Mountains, v35), The Iron Stomper (Sentence Volcano, v39), The Babbling Cloud King (Cloud Castle, v46), The Emperor's Shadow (The Broken Islands, v47)
    stones: 8,                   // ordstenar: en per löst uppgift, alla tända är seger
    phases: [1 / 3, 2 / 3],      // andel tända stenar där fas 2 och fas 3 börjar (8 stenar: efter 2 och 5, alltså 2 + 3 + 3 uppgifter)
    wrong: 1.5,                  // fel svar: bossens slag är så här många gånger bossens skada (K.tier.atk.boss gäller som förut)
    phaseHit: 1.5,               // det förvarnade slaget vid varje fasbyte, gånger bossens skada. Det kan aldrig fälla hjälten
    phaseHeal: 0.12,             // efter fasbytet får hjälten tillbaka så här stor andel av sitt maxliv
    keep: 0.5,                   // andel av de tända stenarna som står kvar till nästa försök efter en förlust (avrundas nedåt)
    clueBonus: 2,                // stenar för en ledtrådsgåta som löses på första ledtråden utan miss (sfinxen)
    // Uppgifternas storlek. full = barn som läser och inte har ung-läget, small = barn som inte läser eller har ung-läget.
    troll: { say: 3, cards: { full: 3, small: 2 }, order: { full: 3, small: 2 }, extra: { full: 1, small: 0 } },
    sphinx: { odd: { full: 4, small: 3 }, pattern: { full: 3, small: 2 }, clue: { full: 3, small: 2 }, clues: 3 },
    giant: { wall: { full: [4, 6, 6], small: [3, 4, 4] }, max: 6 },      // isblock i muren per fas, och högsta antalet stjärnor i ett block
    stomper: { mid: 5, extra: { full: [0, 0, 1], small: [1, 0, 1] } },      // mid = längsta meningen i fas 2, extra = kort för mycket per fas (läsarens fas 1 har alltid tre val)
    king: { rounds: { full: [1, 1, 1], small: [1, 2, 1] }, answers: { full: 3, small: 2 } },      // rounds = meningar i rad per sten och fas (stämmer det?), answers = svar att välja på i fas 3
    shadow: { hand: 3, dark: { full: 4, small: 3 }, chain: { full: 3, small: 2 }, cards: { full: 5, small: 4 }, gold: 2, stones: { full: 10, small: 8 } },      // hand = ord att välja på, dark = skuggbilder, chain = ord i rad i fas 3 bland cards kort, gold = stenar för ett ord på Gold
    review: 0.3,                 // andel av uppgifterna som hämtar sitt ord ur tidigare världar (repetition)
    talkMs: 2600,                // så länge står en replik från bossen kvar (går att trycka bort)
  },
  // Minibossar (game/miniboss.js, buildRun i rules.js). ids: en fiende per värld i kartans ordning (index = världens index).
  // Med sannolikheten chance blir SISTA striden i en vanlig bana världens miniboss, om den platsen är minst typ minTier
  // (vågorna i K.waves: banor från nodindex 3 och framåt). Aldrig i en bossbana. Värdena är typens för den platsen, och sedan:
  // liv gånger hp, skada gånger atk, xp gånger xp och guld plus `gold` fienders guld på banans rek (samma avtrappning som
  // annat fiendeguld). Ta bort ett id (sätt null) så kommer den världen aldrig att ha någon miniboss.
  miniboss: {
    ids: ['morr', 'snubbel', 'grumpstump', 'gasp', 'glodhund', 'rostis'],   // Growl, Stumbles, Grumpstump, Snooze, Scorch, Sir Clank
    chance: 0.35, minTier: 2,
    hp: 1.35, atk: 1.1, xp: 1.5, gold: 3,
  },
  // Berättelsen (game/story.js). gap: så många vunna strider (banor eller bossar, omspel räknas) måste ligga mellan två
  // stunder, om stunden inte har ett eget tal i tabellen. army: när kejsarens trupper har visat sig (stunden w2-march) kan
  // en fiende i en vanlig bana bytas mot en ur armén av samma typ. chance = sannolikhet per bana, max = högst så många per bana.
  story: { gap: 3, army: { chance: 0.2, max: 1 } },
  // Andra lagret i berättelsen (v15): små händelser på kartan. Påverkar aldrig balansen, bara hur ofta något syns.
  //   ambient.first  sekunder i en världsvy innan det första lilla livet (djur, väder, vagn, båt, fyrverkeri, husdjur, buske) kommer
  //   ambient.pause  [minst, högst] sekunder mellan två sådana. Högst ett åt gången, aldrig under en stund ur berättelsen.
  //   ambient.dur    [minst, högst] sekunder som ett sådant syns
  //   chestDays      speldagar sedan första striden i en värld innan världens hittade kista dyker upp (värld 1 till 3)
  //   chestLevels    och minst så många klarade banor i världen
  //   statueDays     speldagar efter dagen då bossen slogs innan statyn av hjälten står där ("byggd över natten")
  //   bloomEvery     en blomma per så många starka ord (Steel eller bättre), i världen där barnet är. bloomMax = högst så många
  happen: { ambient: { first: 20, pause: [45, 90], dur: [7, 11] }, chestDays: 3, chestLevels: 3, statueDays: 1, bloomEvery: 10, bloomMax: 8 },
  // Ung-läge (bocken "Yngre barn" per barn på föräldraskärmen). bossStones: antal ordstenar i en bossfight.
  listen: { on: true, gold: 0.2, perDay: 3 },   // Listen to the story efter striden (listen-story.js): guld per rätt lucka på första försöket, i andelar av en fiendes guld (v31)
  young: { thin: 0.5, bossShare: 0.5, bossMax: 0, learnMult: 1.25, bossStones: 6 },   // learnMult 3 till 1.25 i v29
  // Skillträdet (game/skills.js): sparks låser upp steg som ändrar hur hjälten ser ut. Antalet sparks sparas aldrig, det
  // räknas fram ur nivån, klarade världsbossar och boken, minus de steg som är upplåsta. Talen får bara ändras åt det
  // generösa hållet: blir en spark dyrare kan ett barn ha fler upplåsta steg än sparks, och då faller de senast
  // upplåsta stegen bort ur uppspelningen (foldSkills hoppar över dem) tills barnet har tjänat ikapp.
  skill: {
    levelFirst: 5, levelEvery: 5,          // första sparken på hjältenivå 5, sedan var femte nivå (10, 15, 20 ...). Före v28: 4 och var tredje
    perBoss: 1,                            // en spark första gången varje världs slutboss besegras
    bookStep: 30, bookTier: 3, bookMax: 3, // en spark per 30 ord som nått Gold (3) eller bättre i boken, högst tre. Före v28: 20 på Steel, högst fyra
    // FÖRMÅNERNA ÄR AVSTÄNGDA (on: false). De fyra stegen på nivå 4 (Champ Belt, Rune Ring, Smoke Step, Wolf Spirit) var
    // tänkta att ge en liten förmån var. Talen nedan är förslagen ur docs/research/skilltree.md avsnitt 3, mätta med
    // påhittade omgångar FÖRE balans v4 till v8 (xp-kurvan, guldet, bossfighterna med ordstenar, Steel samma dag). De
    // måste mätas om mot den nuvarande balansen innan de slås på: se "Vad som måste mätas om" i designnoten, och lägg
    // till de två spelarna "bär alltid starkaste förmånen" och "bär aldrig någon" i simulatorn. Att sätta on: true
    // räcker inte: reglerna (rules.js, catalog.js, battle.js) läser inte förmånerna ännu, det är steg 7 i designnoten
    // och inte byggt. Så länge on är falsk visar trädet inga förmåner och perks() i skills.js ger bara nollor.
    perks: { on: false, atkPct: 3, superAdd: 0.1, dodge: 0.5, healPct: 2 },
  },
};

// ---------- Hjälten, föremålen och nivåerna (formlerna står i catalog.js) ----------
export const TUNE = {
  heroAtk: 12, heroHp: 40, heroGrowth: 1.10,   // hjältens värden utan utrustning: tal * heroGrowth^(nivå - 1)
  powerBase: 6, powerGrowth: 1.4641,           // föremålets styrka = powerBase * powerGrowth^materialnivå * typens faktor * platsens faktor (1,4641 = 1,10^4)
  hpPower: 2.4,                                // ett föremål som ger liv ger så här många gånger mer än ett som ger attack
  priceBase: 170, priceGrowth: 1.2155,         // pris = priceBase * priceGrowth^materialnivå * typens faktor * platsens faktor
  pricePet: 1.6, priceBack: 1.3,               // prisfaktor för följeslagare och ryggsaker (övriga platser använder sin styrkefaktor)
  charmPrice: 50,                              // berlockens pris gånger sortens faktor (v20). Berlocken ger ingen styrka.
  levelPerTier: 4,                             // nivåkrav = 1 + materialnivå * levelPerTier + typens extra krav
  xpBase: 42, xpGrowth: 1.05, xpRamp: 5,       // xp till nästa nivå = xpBase * min(nivå, xpRamp) / xpRamp * xpGrowth^(nivå - 1)
};

// ---------- Banorna: rekommenderad nivå (rek) och lättnad per nod ----------
// Ordningen följer map/data.js (nod för nod). null = kista eller minispel (de räknas efter närmast föregående bana).
// Listorna får aldrig bli längre eller kortare på mitten: nodindex är det som sparas i barnens framsteg.
// ease: andel av fiendens liv och skada (1 om inget anges, över 1 är svårare). En boss som visar sig för hård lappas här, inte i kurvorna.
export const nodes = {
  rec: {
    ordskogen:       [1, 2, 3, null, 4, 5, null, 6, 6, 7, 8],
    soloknen:        [8, 9, 10, null, 10, 11, null, 12, 12, 13, 14],
    svamptrasket:    [14, 15, 16, 16, null, 17, 18, null, 18, 19, 20],
    frostbergen:     [20, 21, 22, null, 22, 23, 23, null, 24, 24, 25, 25, 26],      // v35: två banor till (The Frozen Lake och The Warm Cabin), medan bara nod 0 hade sparade framsteg
    meningsvulkanen: [26, 27, 27, 28, null, 28, 29, null, 30, 30, 31, 32],
    molnslottet:     [32, 33, 34, 34, null, 35, 36, null, 36, 37, 38],
    trasigaoarna:    [38, 39, 40, null, 40, 41, null, 42, 42, 43, 44],
  },
  ease: {
    ordskogen: [0.45, 0.5, 0.55, null, 0.6, 0.68, null, 0.76, 0.84, 0.92, 1],
    // Uppförsbacken in i en ny värld (v45): de första banorna är tuffare än sin nivå.
    soloknen:        [1.2, 1.2, 1.15, null, 1.1],
    svamptrasket:    [1.2, 1.2, 1.15, 1.1],
    frostbergen:     [1.2, 1.2, 1.15, null, 1.1],
    meningsvulkanen: [1.2, 1.2, 1.15, 1.1],
    molnslottet:     [1.2, 1.2, 1.15, 1.1],
    trasigaoarna:    [1.2, 1.2, 1.15, null, 1.1],
  },
  bossGearTier: [0, 1, 2, 3, 4, 6, 8],      // väntad utrustning vid varje boss (bara simulatorns spärrkarta)
};

// Äldre kurvor, för nivåskyddet när en kurva byts (levelKeepGrant i catalog.js). Ändra aldrig en rad här.
export const history = {
  v1: { xpBase: 20, xpPerLevel: 12 },    // före 2026-11-12: xp till nästa nivå = 20 + 12 * nivå
};

export default { version, K, TUNE, nodes, history };
