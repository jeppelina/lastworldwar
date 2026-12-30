// Kartmotorn är det engelska spelets (game/map/map.js) och läses in oförändrad. De ord som står i den byts ut här, på väg in,
// så att det bara finns en kartmotor. Hittas ett ord inte längre skrivs en varning i konsolen: då har kartmotorn ändrats.
// En rad är [det som står, det som ska stå]. Första raden låter landskap.js ge butiken ett eget utseende.
window.MAP_SV = [
  ["const STALL = {};", "const STALL = window.MAP_STALLS || {};"],
  ["'All done!' : 'Go to my level'", "'Allt är klart!' : 'Till min bana'"],
  ["{ level: 'Level', boss: 'Boss', chest: 'Treasure chest' }", "{ level: 'Bana', boss: 'Boss', chest: 'Skattkista' }"],
  ["'Shop in ' + w.name", "'Butik i ' + w.name"], ["= 'Sells';", "= 'Säljer';"],
  ["'New items every day' : sh.fresh ? 'New items today!' : 'You have seen today\\'s items'", "'Nya saker varje dag' : sh.fresh ? 'Nya saker i dag!' : 'Du har sett dagens saker'"],
  ["'Locked. Win the first level here to open the shop.' : 'Sometimes it has a lucky find.'", "'Låst. Vinn första banan, så öppnar butiken.' : 'Det kommer nya saker varje dag.'"],
  ["locked ? 'Locked' : 'Go in'", "locked ? 'Låst' : 'Gå in'"],
  ["nd.type === 'shop' ? 'Today' : 'Reward'", "nd.type === 'shop' ? 'I dag' : 'Du får'"],
  ["(nd.type === 'level' ? 'Level ' + no : KIND[nd.type]) + ' in ' + w.name", "(nd.type === 'level' ? 'Bana ' + no : KIND[nd.type]) + ' i ' + w.name"],
  ["isStar(nd) ? 'Words' : 'Inside'", "isStar(nd) ? 'Övar' : 'Inuti'"],
  ["lvRow.hidden = !(inf && inf.rec != null);", "lvRow.hidden = true;"],                                       // banans nummer räcker: fienderna rättar sig efter barnets nivå
  ["PX.text('Lv ' + inf.rec", "PX.text(boss ? 'BOSS' : 'BANA ' + w.nodes.slice(0, i + 1).filter((x) => x.type === 'level').length"],
  ["const coin = (n) => icon('coin', 'coin') + n + ' gold';\n    el.querySelector('.reward').innerHTML = !inf", "const coin = (n) => icon('coin', 'coin') + n + ' guld';\n    el.querySelector('.reward').innerHTML = !inf"],
  ["coin(inf.bonus) + ' the first time' : inf.f < 1 ? 'Small (' + Math.round(inf.f * 100) + '%)' : 'Gold and XP'", "coin(inf.bonus) : inf.f < 1 ? 'Lite guld' : 'Guld och xp'"],
  ["'No stars here'", "'Inga stjärnor här'"],
  ["notes.push(closed || 'Locked. Finish the levels before this one.')", "notes.push(closed || 'Låst. Klara banorna före den här först.')"],
  ["'Too easy now: small reward.'", "'Lätt för dig nu: mindre guld.'"],
  ["'Done. All words here are learned!' : 'Done. Play again for more stars and gold.'", "'Klar!' : inf && inf.ny ? 'Ny bana! Spela den när du vill.' : 'Klar. Spela igen för fler stjärnor.'"],
  ["'Beat the boss to open the next world.' : 'You are here.'", "(i < w.nodes.length - 1 ? 'Vinn över bossen för att komma vidare.' : 'Vinn över bossen för att klara världen.') : 'Du är här.'"],
  ["locked ? 'Locked' : nd.type === 'chest' ? 'Open' : d ? 'Play again' : 'Play'", "locked ? 'Låst' : nd.type === 'chest' ? 'Öppna' : d && !(inf && inf.ny) ? 'Spela igen' : 'Spela'"],
  ["'You finished all of ' + D.continent.name + '!' : w.name + ' is done! ' + worlds[k + 1].name + ' is open.'", "'Du har klarat ' + D.continent.name + '!' : w.name + ' är fri! Nästa värld: ' + worlds[k + 1].name + '.'"],
  ["': en ny kontinent som kommer senare.'", "' kommer senare.'"],
  ["' is locked. Finish ' + worlds[best - 1].name + ' first.'", "' är låst. Klara ' + worlds[best - 1].name + ' först.'"],
  // En bana som har lagts till i efterhand, före den längsta klarade: öppen men ospelad (B.ny i bag.js). Den ser ut som banan på tur.
  ["st = done[i] ? 'done' : i === ci", "st = done[i] ? ((nodeInf(w, i) || {}).ny ? 'ny' : 'done') : i === ci"],
  ["st === 'done' ? doneSpr : st === 'cur' ? C.nodeCur : C.nodeLock", "st === 'done' ? doneSpr : st === 'lock' ? C.nodeLock : C.nodeCur"],
];
