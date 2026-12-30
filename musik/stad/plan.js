// Planen för värld 1 till 5: vad varje bana övar. Alla fem världarna är byggda och läser sina banor härifrån (banor.js).
// Dokumentet docs/musik/varldsplan.md skrivs ut härifrån med: node prototypes/musik/stad/plan-doc.mjs
//   nytt      trappstegen som är nya i banan, med samma nummer som i docs/musik/tradar.md: { tråd: [från, till] }
//   gammalt   sorter från tidigare banor som repeteras, { sort: högsta steg }. Skrivs inte för hand: räknas fram ur nytt med
//             node prototypes/musik/ovning/repetition.mjs --skriv (växande mellanrum, regeln står överst i den filen)
//   final     [sort, steg] som kommer sist, när den sista fienden nästan är besegrad (strid.js). Barnets egen musik slår det sista slaget
//   mitt      bossen mitt i världen, boss = världens sista boss
//   null      skattkistan
// Takten (docs/musik/takt.md): oftast ett nytt frågesteg per bana, högst två, högst en ny sort, aldrig tre banor i rad med
// ny sort, och banan före bossen har inget nytt. Gehöret (tråden ora) får nya steg i varje värld, minst två och inte i banor
// intill varandra. Det provas av node prototypes/musik/ovning/takt.test.mjs
export const PLAN = [
  { id: 'staden', namn: 'Roststaden', amne: 'Lyssna', tema: 'Bakgator, tunnelbana och fabrik', boss: 'Betongkungen', monster: 'Soprattorna, Brunnis, Glufsen, Spanaren, Takgasten, Blinkern, Bilkrypet, Skrotjätten', bygd: 'Byggd.', banor: [
    { namn: 'Bakgatan', nytt: { ora: [1, 4] }, gammalt: {} },
    { namn: 'Soprummet', nytt: { ora: [5, 5] }, gammalt: { count: 0 } },
    { namn: 'Storgatan', nytt: { ora: [6, 8] }, gammalt: { hilo: 1, count: 0 } },
    null,
    { namn: 'Parkeringen', nytt: {}, gammalt: { riktning: 0, hilo: 1, count: 0 } },
    { namn: 'Tunnelbanan', nytt: { ora: [9, 9] }, gammalt: { riktning: 0, hilo: 1 } },
    { namn: 'Skroten', nytt: { klaviatur: [1, 3] }, gammalt: { count: 1, riktning: 0 } },
    { namn: 'Viadukten', nytt: {}, gammalt: { svarta: 0, count: 1, hilo: 1 } },
    { namn: 'Rulltrappan', mitt: true, nytt: {}, gammalt: { svarta: 0, count: 1, riktning: 0, hilo: 1 } },
    { namn: 'Taken', nytt: { ora: [10, 10] }, gammalt: { svarta: 0, count: 1 } },
    { namn: 'Rännstenen', nytt: { ora: [11, 11] }, gammalt: { hilo: 2, svarta: 0 } },
    { namn: 'Kanalen', nytt: { ora: [12, 14] }, gammalt: { riktning: 1, hilo: 2 } },
    { namn: 'Hamnen', nytt: {}, gammalt: { same: 0, riktning: 1, hilo: 2 } },
    { namn: 'Fabriken', nytt: { ora: [25, 27] }, gammalt: { same: 0, count: 1 } },
    { namn: 'Skorstenen', nytt: { ora: [28, 28] }, gammalt: { riktning: 1, hilo: 2 } },
    { namn: 'Sista gränden', nytt: {}, gammalt: { order: -1, same: 0, svarta: 0 } },
    { namn: 'Betongkungen', boss: true, nytt: {}, gammalt: { order: -1, same: 0, riktning: 1, hilo: 2, svarta: 0, count: 1 } },
  ] },
  { id: 'oken', namn: 'Motoröknen', amne: 'Slå i takt', tema: 'Ödemark, skrotkonvojer och sandstorm. Allt har motor, och motorerna går i takt', boss: 'Dunderbussen', monster: 'Konvojen, Stånkan, Pumpen, Plåtgamen, Krockdockan, Däckormen, Skrotskorpionen, Skopan', bygd: 'Byggd.', banor: [
    { namn: 'Avfarten', nytt: { rytm: [1, 2] }, gammalt: { order: -1, riktning: 1 } },
    { namn: 'Macken', nytt: { rytm: [3, 4] }, gammalt: { puls: -1, order: -1, same: 0 } },
    { namn: 'Rastplatsen', nytt: { ora: [29, 29] }, gammalt: { tempo: 0, puls: -1, hilo: 2 } },
    { namn: 'Hjulspåret', nytt: { rytm: [5, 5] }, gammalt: { order: 0, tempo: 0, count: 1 } },
    null,
    { namn: 'Vägspärren', nytt: { ora: [18, 18] }, gammalt: { puls: 0, order: 0 } },
    { namn: 'Benfältet', nytt: { beat: [1, 3] }, gammalt: { same: 1, puls: 0, tempo: 0 } },
    { namn: 'Däckberget', nytt: { rytm: [7, 8] }, gammalt: { trumma: 0, same: 1, order: 0 } },
    { namn: 'Kraterkanten', nytt: { rytm: [6, 6] }, gammalt: { harmarytm: 0, trumma: 0, svarta: 0, riktning: 1 } },
    { namn: 'Rotorn', mitt: true, nytt: {}, gammalt: { puls: 1, harmarytm: 0, trumma: 0, same: 1, order: 0, tempo: 0 } },
    { namn: 'Karavanen', nytt: { beat: [4, 5] }, gammalt: { puls: 1, hilo: 2 } },
    { namn: 'Stenbron', nytt: { ora: [17, 17] }, gammalt: { trumma: 1, harmarytm: 0 } },
    { namn: 'Sandstormen', nytt: { beat: [6, 7] }, gammalt: { riktning: 2, trumma: 1, puls: 1, same: 1 } },
    { namn: 'Kråknästet', nytt: { ora: [15, 16] }, gammalt: { maskin: 0, riktning: 2, count: 1 } },
    { namn: 'Vrakparken', nytt: {}, gammalt: { highest: 0, maskin: 0, trumma: 1, harmarytm: 0 } },
    { namn: 'Oljefälten', nytt: { beat: [8, 8] }, gammalt: { highest: 0, order: 0, tempo: 0, riktning: 2 }, final: ['egetbeat', 0] },
    { namn: 'Rökdalen', nytt: {}, gammalt: { maskin: 1, puls: 1, svarta: 0, hilo: 2 }, final: ['egetbeat', 0] },
    { namn: 'Dunderbussen', boss: true, nytt: {}, gammalt: { maskin: 1, highest: 0, riktning: 2, trumma: 1, puls: 1, harmarytm: 0 }, final: ['egetbeat', 0] },
  ] },
  { id: 'bunkern', namn: 'Bunkern', amne: 'Tonerna får namn', tema: 'Rostiga rör, rund stålport och gröna skärmar', boss: 'Vrålsirenen', monster: 'Lyssvampen, Städaren, Konserven, Rörmasken', bygd: 'Byggd.', banor: [
    { namn: 'Luckan', nytt: { klaviatur: [4, 6] }, gammalt: { same: 1, maskin: 1 } },
    { namn: 'Trapphuset', nytt: { klaviatur: [7, 7] }, gammalt: { hall: 0, highest: 0 } },
    { namn: 'Skyddsrummet', nytt: { ora: [19, 19] }, gammalt: { svarta: 1, hall: 0 } },
    { namn: 'Förrådet', nytt: { klaviatur: [8, 9] }, gammalt: { riktning: 3, svarta: 1, maskin: 1, count: 1 } },
    null,
    { namn: 'Rörgången', nytt: { klaviatur: [10, 10] }, gammalt: { hitta: 0, riktning: 3, trumma: 1 } },
    { namn: 'Ventilen', nytt: { klaviatur: [11, 11] }, gammalt: { hall: 1, svarta: 1, order: 0, tempo: 0 } },
    { namn: 'Pannrummet', nytt: { klaviatur: [12, 13] }, gammalt: { hitta: 1, hall: 1, riktning: 3, highest: 0 } },
    { namn: 'Gallergången', nytt: {}, gammalt: { harmatang: 0, hitta: 1, hilo: 2, puls: 1 } },
    { namn: 'Djupdykaren', mitt: true, nytt: {}, gammalt: { harmatang: 0, hitta: 1, hall: 1, riktning: 3, svarta: 1 } },
    { namn: 'Sovsalen', nytt: { noter: [1, 2] }, gammalt: { harmarytm: 0, maskin: 1, same: 1 } },
    { namn: 'Kontrollrummet', nytt: { ora: [21, 21] }, gammalt: { uppner: 0, harmatang: 0 } },
    { namn: 'Svampodlingen', nytt: { klaviatur: [15, 16] }, gammalt: { highest: 1, uppner: 0, hall: 1, count: 1 } },
    { namn: 'Pumphuset', nytt: {}, gammalt: { hitta: 2, highest: 1, trumma: 1 } },
    { namn: 'Reaktorn', nytt: { melodier: [1, 2] }, gammalt: { hitta: 2, uppner: 0, harmatang: 0, riktning: 3 } },
    { namn: 'Skyddsdörren', nytt: { noter: [3, 3] }, gammalt: { mel_bullar: 0, svarta: 1, order: 0, tempo: 0 } },
    { namn: 'Ekosalen', nytt: {}, gammalt: { uppner: 1, mel_bullar: 0, highest: 1, hitta: 2 } },
    { namn: 'Vrålsirenen', boss: true, nytt: {}, gammalt: { uppner: 1, mel_bullar: 0, highest: 1, hitta: 2, harmatang: 0, hall: 1 } },
  ] },
  { id: 'natet', namn: 'Neonnätet', amne: 'Bygg egna beats', tema: 'En mörk stad av ljus. Golvet är ett rutnät, precis som trummaskinen', boss: 'Pulsen', monster: 'Ljusormen, Kopian, Flimret, Kuben', bygd: 'Byggd.', banor: [
    { namn: 'Ljusporten', nytt: { beat: [9, 10] }, gammalt: { puls: 1, hilo: 2, maskin: 1, same: 1 } },
    { namn: 'Blocket', nytt: { rytm: [9, 11] }, gammalt: { beatlucka: 0, harmarytm: 0, uppner: 1, count: 1 } },
    { namn: 'Laddstationen', nytt: {}, gammalt: { langd: 0, beatlucka: 0, mel_bullar: 0, riktning: 3 } },
    { namn: 'Kabelgatan', nytt: { rytm: [12, 12] }, gammalt: { langd: 0, trumma: 1, order: 0 } },
    null,
    { namn: 'Spegelgången', nytt: { ora: [30, 30] }, gammalt: { harmarytm: 1, beatlucka: 0, uppner: 1, highest: 1 } },
    { namn: 'Arkaden', nytt: { beat: [13, 14] }, gammalt: { same: 2, harmarytm: 1, hitta: 2, langd: 0 } },
    { namn: 'Datatunneln', nytt: { ora: [20, 20] }, gammalt: { beatkopia: 0, same: 2, svarta: 1, tempo: 0 } },
    { namn: 'Kopplingsrummet', nytt: {}, gammalt: { riktning: 4, beatkopia: 0, harmarytm: 1, beatlucka: 0 } },
    { namn: 'Viruset', mitt: true, nytt: {}, gammalt: { riktning: 4, beatkopia: 0, same: 2, harmarytm: 1, langd: 0, beatlucka: 0 } },
    { namn: 'Serverhallen', nytt: { beat: [12, 12] }, gammalt: { mel_bullar: 0, hall: 1, harmatang: 0, hilo: 2 }, final: ['egetbeat', 0] },
    { namn: 'Ekogränden', nytt: { rytm: [15, 15] }, gammalt: { trumma: 2, maskin: 1, puls: 1, count: 1 } },
    { namn: 'Högspänningen', nytt: { beat: [15, 16] }, gammalt: { tempo: 1, trumma: 2, uppner: 1, riktning: 4 } },
    { namn: 'Neontorget', nytt: {}, gammalt: { beatbild: 0, tempo: 1, same: 2, beatkopia: 0 } },
    { namn: 'Takterrassen', nytt: { ora: [32, 32] }, gammalt: { beatbild: 0, order: 0, trumma: 2, harmarytm: 1 } },
    { namn: 'Ljusfallet', nytt: { beat: [17, 17] }, gammalt: { highest: 2, langd: 0, hitta: 2, tempo: 1 } },
    { namn: 'Nattklubben', nytt: {}, gammalt: { beatkopia: 1, highest: 2, riktning: 4, svarta: 1 }, final: ['egetbeat', 0] },
    { namn: 'Pulsen', boss: true, nytt: {}, gammalt: { beatkopia: 1, highest: 2, beatbild: 0, tempo: 1, trumma: 2, riktning: 4 }, final: ['egetbeat', 0] },
  ] },
  { id: 'tornet', namn: 'Stormtornet', amne: 'Gitarr, skalor och ackord', tema: 'Ett radiotorn i åska ovanför allt', boss: 'Tystnaden, kejsarens maskin', monster: 'Antennspindeln, Åskrockan, Glasgeten, Vakten', bygd: 'Byggd.', banor: [
    { namn: 'Tornets fot', nytt: { gitarr: [1, 2] }, gammalt: { beatlucka: 0, same: 2, mel_bullar: 0, hall: 1 } },
    { namn: 'Gallertrappan', nytt: { skalor: [1, 2] }, gammalt: { strang: 0, harmatang: 0, hilo: 2, beatkopia: 1 } },
    { namn: 'Antennskogen', nytt: { ora: [33, 33] }, gammalt: { trappa: 0, strang: 0, maskin: 1, puls: 1 } },
    null,
    { namn: 'Fågelboet', nytt: {}, gammalt: { order: 1, trappa: 0, count: 1, highest: 2 } },
    { namn: 'Vindbryggan', nytt: { ackord: [1, 3] }, gammalt: { order: 1, beatbild: 0, uppner: 1, strang: 0 } },
    { namn: 'Molnplanet', nytt: { skalor: [3, 4] }, gammalt: { enflera: 0, beatkopia: 1, tempo: 1, riktning: 4 } },
    { namn: 'Transformatorn', nytt: { ora: [22, 24] }, gammalt: { trappa: 1, enflera: 0, trumma: 2, harmarytm: 1 } },
    { namn: 'Vindtrappan', nytt: {}, gammalt: { kontur: 0, trappa: 1, langd: 0, hitta: 2 } },
    { namn: 'Åskmolnet', mitt: true, nytt: {}, gammalt: { kontur: 0, trappa: 1, enflera: 0, order: 1, strang: 0 } },
    { namn: 'Regntaket', nytt: { gitarr: [10, 11] }, gammalt: { svarta: 1, highest: 2, same: 2, mel_bullar: 0 } },
    { namn: 'Åskledaren', nytt: {}, gammalt: { gtrhitta: 0, beatlucka: 0, hall: 1, hilo: 2 } },
    { namn: 'Blixthissen', nytt: { ackord: [7, 8] }, gammalt: { gtrhitta: 0, beatbild: 0, harmatang: 0, kontur: 0 } },
    { namn: 'Stormögat', nytt: {}, gammalt: { enflera: 1, beatkopia: 1, maskin: 1, count: 1 } },
    { namn: 'Sista avsatsen', nytt: { skalor: [8, 9] }, gammalt: { enflera: 1, puls: 1, order: 1, trappa: 1 } },
    { namn: 'Kupolen', nytt: { skalor: [7, 7] }, gammalt: { uppner: 1, gtrhitta: 0, strang: 0, riktning: 4 } },
    { namn: 'Kronrummet', nytt: {}, gammalt: { trappa: 2, tempo: 1, kontur: 0, trumma: 2 }, final: ['fem', 0] },
    { namn: 'Tystnaden', boss: true, nytt: {}, gammalt: { trappa: 2, enflera: 1, gtrhitta: 0, kontur: 0, order: 1, strang: 0 }, final: ['fem', 0] },
  ] },
];
// Banans övningar som övningsmotorn vill ha dem ({ types, fresh }). level = funktionen med samma namn i ../ovning/alla.js.
export function nivaAv(bana, level) {
  const L = level(Object.fromEntries(Object.entries(bana.nytt).map(([k, [a, b]]) => [k, [a - 1, b - 1]])));
  for (const [k, s] of Object.entries(bana.gammalt)) L.types[k] = Math.max(L.types[k] ?? 0, s);
  return L;
}
