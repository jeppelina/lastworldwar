// Planen för värld 1 till 5: vad varje bana övar. Alla fem världarna är byggda och läser sina banor härifrån (banor.js).
// Dokumentet docs/musik/varldsplan.md skrivs ut härifrån med: node prototypes/musik/stad/plan-doc.mjs
//   nytt      trappstegen som är nya i banan, med samma nummer som i docs/musik/tradar.md: { tråd: [från, till] }
//   gammalt   sorter från tidigare banor som repeteras, { sort: högsta steg }. Skrivs inte för hand: räknas fram ur nytt med
//             node prototypes/musik/ovning/repetition.mjs --skriv (växande mellanrum, regeln står överst i den filen)
//   final     [sort, steg] som kommer sist, när den sista fienden nästan är besegrad (strid.js). Barnets egen musik slår det sista slaget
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
    { namn: 'Tunnelbanan', nytt: { ora: [9, 9] }, gammalt: { updown: 0, hilo: 1 } },
    { namn: 'Skroten', nytt: { klaviatur: [1, 3] }, gammalt: { count: 1, updown: 0 } },
    { namn: 'Taken', nytt: { ora: [10, 11] }, gammalt: { svarta: 0, count: 1 } },
    { namn: 'Kanalen', nytt: { ora: [12, 14] }, gammalt: { hilo: 2, updown: 1, svarta: 0 } },
    { namn: 'Fabriken', nytt: { ora: [23, 24] }, gammalt: { same: 0, hilo: 2, updown: 1, count: 1 } },
    { namn: 'Sista gränden', nytt: {}, gammalt: { order: 0, same: 0, svarta: 0 } },
    { namn: 'Betongkungen', boss: true, nytt: {}, gammalt: { order: 0, same: 0, hilo: 2, updown: 1, svarta: 0, count: 1 } },
  ] },
  { id: 'oken', namn: 'Motoröknen', amne: 'Slå i takt', tema: 'Ödemark, skrotkonvojer och sandstorm. Allt har motor, och motorerna går i takt', boss: 'Dunderbussen', monster: 'Konvojen, Stånkan, Pumpen, Plåtgamen, Krockdockan, Däckormen, Skrotskorpionen, Skopan', bygd: 'Byggd.', banor: [
    { namn: 'Avfarten', nytt: { rytm: [1, 2] }, gammalt: { order: 0, hilo: 2 } },
    { namn: 'Macken', nytt: { rytm: [3, 4] }, gammalt: { puls: 0, updown: 1 } },
    { namn: 'Hjulspåret', nytt: { rytm: [5, 5], ora: [17, 17] }, gammalt: { tempo: 0 } },
    null,
    { namn: 'Benfältet', nytt: { beat: [1, 3] }, gammalt: { same: 1, puls: 1, tempo: 0, order: 0 } },
    { namn: 'Däckberget', nytt: { rytm: [6, 7] }, gammalt: { trumma: 0, same: 1, puls: 1, count: 1 } },
    { namn: 'Karavanen', nytt: { beat: [4, 5] }, gammalt: { harmarytm: 0, svarta: 0, tempo: 0, hilo: 2 } },
    { namn: 'Sandstormen', nytt: { beat: [6, 7] }, gammalt: { trumma: 1, harmarytm: 0, same: 1, puls: 1 } },
    { namn: 'Kråknästet', nytt: { ora: [15, 16] }, gammalt: { maskin: 0, trumma: 1, updown: 1 } },
    { namn: 'Oljefälten', nytt: { beat: [8, 8] }, gammalt: { highest: 0, harmarytm: 0, tempo: 0, order: 0 }, final: ['egetbeat', 0] },
    { namn: 'Rökdalen', nytt: {}, gammalt: { maskin: 1, highest: 0, trumma: 1, same: 1 }, final: ['egetbeat', 0] },
    { namn: 'Dunderbussen', boss: true, nytt: {}, gammalt: { maskin: 1, highest: 0, trumma: 1, harmarytm: 0, puls: 1, same: 1 }, final: ['egetbeat', 0] },
  ] },
  { id: 'bunkern', namn: 'Bunkern', amne: 'Tonerna får namn', tema: 'Rostiga rör, rund stålport och gröna skärmar', boss: 'Vrålsirenen', monster: 'Lyssvampen, Städaren, Konserven, Rörmasken', bygd: 'Byggd.', banor: [
    { namn: 'Luckan', nytt: { klaviatur: [4, 6] }, gammalt: { count: 1, maskin: 1 } },
    { namn: 'Trapphuset', nytt: { klaviatur: [7, 7], ora: [18, 18] }, gammalt: { hall: 0 } },
    { namn: 'Förrådet', nytt: { klaviatur: [8, 9] }, gammalt: { updown: 2, svarta: 1, hall: 0, highest: 0 } },
    null,
    { namn: 'Rörgången', nytt: { klaviatur: [10, 11] }, gammalt: { updown: 2, svarta: 1, tempo: 0 } },
    { namn: 'Pannrummet', nytt: { klaviatur: [12, 13] }, gammalt: { hall: 1, hitta: 1, hilo: 2, maskin: 1 } },
    { namn: 'Sovsalen', nytt: { noter: [1, 2] }, gammalt: { harmatang: 0, hall: 1, hitta: 1, order: 0 } },
    { namn: 'Kontrollrummet', nytt: { ora: [19, 19] }, gammalt: { uppner: 0, harmatang: 0, puls: 1, trumma: 1 } },
    { namn: 'Svampodlingen', nytt: { klaviatur: [15, 16] }, gammalt: { highest: 1, uppner: 0, harmarytm: 0, updown: 2 } },
    { namn: 'Reaktorn', nytt: { melodier: [1, 2] }, gammalt: { hitta: 2, highest: 1, svarta: 1, hall: 1 } },
    { namn: 'Ekosalen', nytt: {}, gammalt: { mel_bullar: 0, hitta: 2, same: 1, harmatang: 0 } },
    { namn: 'Vrålsirenen', boss: true, nytt: {}, gammalt: { mel_bullar: 0, hitta: 2, highest: 1, uppner: 0, harmatang: 0, svarta: 1 } },
  ] },
  { id: 'natet', namn: 'Neonnätet', amne: 'Bygg egna beats', tema: 'En mörk stad av ljus. Golvet är ett rutnät, precis som trummaskinen', boss: 'Pulsen', monster: 'Ljusormen, Kopian, Flimret, Kuben', bygd: 'Byggd.', banor: [
    { namn: 'Ljusporten', nytt: { beat: [9, 10] }, gammalt: { count: 1, maskin: 1, updown: 2, hall: 1 } },
    { namn: 'Blocket', nytt: { rytm: [8, 10] }, gammalt: { beatlucka: 0, tempo: 0, mel_bullar: 0, hilo: 2 } },
    { namn: 'Kabelgatan', nytt: { rytm: [11, 11] }, gammalt: { langd: 0, beatlucka: 0, highest: 1, hitta: 2 } },
    null,
    { namn: 'Spegelgången', nytt: { ora: [25, 25] }, gammalt: { harmarytm: 1, langd: 0, uppner: 0, order: 0 } },
    { namn: 'Arkaden', nytt: { beat: [13, 14] }, gammalt: { same: 2, harmarytm: 1, puls: 1, trumma: 1 } },
    { namn: 'Serverhallen', nytt: { beat: [12, 12] }, gammalt: { beatkopia: 0, same: 2, beatlucka: 0, mel_bullar: 0 }, final: ['egetbeat', 0] },
    { namn: 'Ekogränden', nytt: { rytm: [14, 14] }, gammalt: { trumma: 2, beatkopia: 0, svarta: 1, count: 1 } },
    { namn: 'Högspänningen', nytt: { beat: [15, 16] }, gammalt: { tempo: 1, trumma: 2, harmatang: 0, updown: 2 } },
    { namn: 'Takterrassen', nytt: { ora: [27, 27] }, gammalt: { beatbild: 0, tempo: 1, langd: 0, hall: 1 } },
    { namn: 'Nattklubben', nytt: {}, gammalt: { highest: 2, beatbild: 0, harmarytm: 1, same: 2 }, final: ['egetbeat', 0] },
    { namn: 'Pulsen', boss: true, nytt: {}, gammalt: { highest: 2, beatbild: 0, tempo: 1, trumma: 2, beatkopia: 0, same: 2 }, final: ['egetbeat', 0] },
  ] },
  { id: 'tornet', namn: 'Stormtornet', amne: 'Gitarr, skalor och ackord', tema: 'Ett radiotorn i åska ovanför allt', boss: 'Tystnaden, kejsarens maskin', monster: 'Antennspindeln, Åskrockan, Glasgeten, Vakten', bygd: 'Byggd.', banor: [
    { namn: 'Tornets fot', nytt: { gitarr: [1, 2] }, gammalt: { hitta: 2, beatlucka: 0, uppner: 0, hilo: 2 } },
    { namn: 'Gallertrappan', nytt: { skalor: [1, 2] }, gammalt: { strang: 0, maskin: 1, mel_bullar: 0, order: 0 } },
    { namn: 'Antennskogen', nytt: { ora: [28, 28] }, gammalt: { trappa: 0, strang: 0, langd: 0, highest: 2 } },
    null,
    { namn: 'Vindbryggan', nytt: { ackord: [1, 3] }, gammalt: { order: 1, trappa: 0, harmarytm: 1, puls: 1 } },
    { namn: 'Molnplanet', nytt: { skalor: [3, 4] }, gammalt: { enflera: 0, order: 1, tempo: 1, trumma: 2 } },
    { namn: 'Transformatorn', nytt: { ora: [20, 22] }, gammalt: { trappa: 1, enflera: 0, beatkopia: 0, beatbild: 0 } },
    { namn: 'Regntaket', nytt: { gitarr: [10, 11] }, gammalt: { kontur: 0, trappa: 1, svarta: 1, count: 1 } },
    { namn: 'Blixthissen', nytt: { ackord: [7, 8] }, gammalt: { gtrhitta: 0, kontur: 0, strang: 0, same: 2 } },
    { namn: 'Sista avsatsen', nytt: { skalor: [8, 9] }, gammalt: { enflera: 1, gtrhitta: 0, updown: 2, harmatang: 0 } },
    { namn: 'Kronrummet', nytt: {}, gammalt: { enflera: 1, highest: 2, beatlucka: 0, hall: 1 }, final: ['fem', 0] },
    { namn: 'Tystnaden', boss: true, nytt: {}, gammalt: { enflera: 1, gtrhitta: 0, kontur: 0, trappa: 1, order: 1, strang: 0 }, final: ['fem', 0] },
  ] },
];
// Banans övningar som övningsmotorn vill ha dem ({ types, fresh }). level = funktionen med samma namn i ../ovning/alla.js.
export function nivaAv(bana, level) {
  const L = level(Object.fromEntries(Object.entries(bana.nytt).map(([k, [a, b]]) => [k, [a - 1, b - 1]])));
  for (const [k, s] of Object.entries(bana.gammalt)) L.types[k] = Math.max(L.types[k] ?? 0, s);
  return L;
}
