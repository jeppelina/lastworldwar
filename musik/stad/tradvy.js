// Trådvyn i Demos meny: alla övningstrådar, hur trappan är fördelad över världarna, och varje steg att prova.
// Läses in först när den öppnas (main.js). Allt räknas fram ur trådarna (../ovning/) och planen (plan.js), så vyn är alltid sann.
//   Trådar   en rad per tråd och en kolumn per värld. En fylld ruta är ett nytt steg, strecket under visar hur ofta tråden övas igen
//   en tråd  hela trappan. Varje rad säger i vilken värld och bana steget kommer. Tryck på den för att prova
//   en värld varje bana med det som är nytt och det som övas igen, och en knapp som spelar banan
// Inget sparas: frågerutan får ett tomt läge för varje steg.
import { PLAN } from './plan.js';
export const FARG = ['#ff6aa8', '#ffb03a', '#a6dd52', '#45d3ff', '#a98bff', '#4fe0b0', '#ff8a4a', '#8fb4ff', '#ffe04a', '#ff5a5a'];
const el = (tag, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== '') e.textContent = text; return e; };
const knapp = (cls, text, fn) => { const b = el('button', cls, text); b.type = 'button'; b.onclick = fn; return b; };

export function tradVy(root, { hem, spela, film, A, EarQuiz, TRADAR, SORTS, prewarm }) {
  // Var varje frågesteg lärs ut, och i hur många banor det övas igen.
  const var_ = {}, igen = {}, perTrad = {}, tradAv = {};
  TRADAR.forEach((t) => t.steg.forEach((r) => { tradAv[r.sort] ??= t.id; }));
  PLAN.forEach((V, v) => V.banor.forEach((L, i) => {
    if (!L) return;
    for (const [id, [a, b]] of Object.entries(L.nytt)) { const t = TRADAR.find((x) => x.id === id); for (let n = a; n <= b; n++) { const r = t && t.steg[n - 1]; if (r) var_[t.id + (n - 1)] = { v, i, namn: L.namn }; } }
    const trad = new Set(); for (const [s, k] of Object.entries(L.gammalt)) { igen[s + '@' + k] = (igen[s + '@' + k] || 0) + 1; trad.add(tradAv[s]); }
    for (const id of trad) (perTrad[id] ??= {})[v] = (perTrad[id][v] || 0) + 1;
  }));
  const ORA = { hilo: 'Ljus eller mörk?', count: 'Hur många toner?', riktning: 'Upp eller ner?', same: 'Samma eller olika?', highest: 'Vilken lät ljusast?', kontur: 'Vilken form?', order: 'Mörkast först', echo: 'Härma tonerna' };
  const titel = (r) => (r.ny ? r.ny[0].toUpperCase() + r.ny.slice(1) : r.text), namn = (s) => (SORTS[s] && SORTS[s].label) || ORA[s] || (TRADAR.find((t) => t.id === tradAv[s]).steg.find((r) => r.sort === s && r.ny) || {}).ny || s;

  // ---------- Skärmen ----------
  root.innerHTML = '<header><button class="back">◀ Tillbaka</button><h2></h2><div class="flik"></div></header><div class="tv-inne"></div><div class="tv-prov" hidden><div class="tv-info"><button class="tv-steg" data-d="-1" aria-label="Förra steget">◀</button><p></p><button class="tv-steg" data-d="1" aria-label="Nästa steg">▶</button><button class="tv-stang" aria-label="Stäng">✕</button></div><div class="tv-ord"><div class="word"></div></div><div class="quiz"><div class="speak"><button class="again" aria-label="Spela igen">🔊</button><button class="slow" aria-label="Långsamt">🐢</button></div><div class="cards"></div></div></div>';
  const $ = (s) => root.querySelector(s), inne = $('.tv-inne'), prov = $('.tv-prov'), quizEl = $('.quiz'), wordEl = $('.word'), flik = $('.flik');
  let vy = { typ: 'alla' }, quiz = null, timer = 0, nu = null;
  const till = (v) => { stang(); vy = v; rita(); inne.scrollTop = 0; };
  $('.back').onclick = () => { if (nu) return stang(); if (vy.typ === 'trad') return till({ typ: 'alla' }); stang(); hem(); };
  $('.tv-stang').onclick = () => stang();
  root.querySelectorAll('.tv-steg').forEach((b) => { b.onclick = () => { if (!nu) return; const t = nu.t, i = nu.i + +b.dataset.d; if (t.steg[i]) prova(t, i); }; });

  function flikar() {
    flik.innerHTML = ''; flik.append(knapp(vy.typ !== 'varld' ? 'on' : '', 'Trådar', () => till({ typ: 'alla' })), knapp(vy.typ === 'varld' ? 'on' : '', 'Världar', () => till({ typ: 'varld', v: vy.v ?? 0 })));
  }
  function rita() { flikar(); inne.className = 'tv-inne ' + vy.typ; inne.innerHTML = ''; ({ alla: ritaAlla, trad: ritaTrad, varld: ritaVarld })[vy.typ](); }

  // ---------- Översikten ----------
  function ritaAlla() {
    $('h2').textContent = 'Trådar och världar';
    const tab = el('div', 'tv-tabell'); tab.style.setProperty('--n', PLAN.length); inne.append(tab);
    tab.append(el('b', 'horn', 'Tråd')); PLAN.forEach((V, v) => { const b = knapp('kol', '', () => till({ typ: 'varld', v })); b.style.setProperty('--f', FARG[v % FARG.length]); b.append(el('b', '', v + 1), el('small', '', V.namn)); tab.append(b); }); tab.append(el('b', 'kol kvar', 'Kvar'));
    for (const t of TRADAR) {
      const fragor = t.steg.map((r, i) => [r, i]).filter(([r]) => !r.mot), rad = knapp('rad', '', () => till({ typ: 'trad', id: t.id })); rad.append(el('b', '', t.namn), el('small', '', `${fragor.length} steg`)); tab.append(rad);
      PLAN.forEach((V, v) => {
        const nya = fragor.filter(([, i]) => var_[t.id + i] && var_[t.id + i].v === v).length, ov = (perTrad[t.id] || {})[v] || 0, c = knapp('ruta' + (nya || ov ? '' : ' tom'), '', () => till({ typ: 'trad', id: t.id, v })); c.style.setProperty('--f', FARG[v % FARG.length]);
        const p = el('span', 'nya'); for (let k = 0; k < nya; k++) p.append(el('i')); c.append(p); if (ov) { const s = el('span', 'ov'), u = el('u'); u.style.width = Math.min(100, ov * 100 / V.banor.filter(Boolean).length) + '%'; s.append(u); c.append(s); }
        c.setAttribute('aria-label', `${t.namn}, ${V.namn}: ${nya} nya steg, övas igen i ${ov} banor`); tab.append(c);
      });
      tab.append(el('b', 'ruta kvar', fragor.filter(([, i]) => !var_[t.id + i]).length || ''));
    }
    const f = el('p', 'tv-text'); f.innerHTML = '<i class="ex"></i> ett nytt steg <span class="ex2"><u></u></span> så stor del av världens banor övar tråden igen. Kvar är steg som inte ligger i någon värld än.'; inne.append(f);
  }

  // ---------- En tråd ----------
  function rad(t, r, i, extra) {
    const p = var_[t.id + i], b = knapp('steg' + (r.mot ? ' mot' : '') + (nu && nu.t === t && nu.i === i ? ' nu' : ''), '', () => prova(t, i)); b.dataset.i = i; if (p) b.style.setProperty('--f', FARG[p.v % FARG.length]);
    const txt = el('span', 'txt'); txt.append(el('b', '', titel(r))); if (r.ny && r.text) txt.append(el('small', '', r.text));
    b.append(el('span', 'nr', extra ?? i + 1), txt, el('span', 'var' + (p ? '' : ' ingen'), p ? `${p.v + 1} ${p.namn}` : r.mot ? '' : 'Inte utlagt'), el('span', 'spela', '▶')); return b;
  }
  function ritaTrad() {
    const t = TRADAR.find((x) => x.id === vy.id); $('h2').textContent = t.namn; if (t.om) inne.append(el('p', 'tv-text', t.om));
    t.steg.forEach((r, i) => inne.append(rad(t, r, i))); if (vy.v !== undefined) { const i = t.steg.findIndex((_, j) => var_[t.id + j] && var_[t.id + j].v === vy.v), b = i >= 0 && inne.querySelector(`[data-i="${i}"]`); if (b) setTimeout(() => b.scrollIntoView({ block: 'start' }), 0); }
  }

  // ---------- En värld ----------
  function ritaVarld() {
    const V = PLAN[vy.v]; $('h2').textContent = `${vy.v + 1}. ${V.namn}`;
    const val = el('div', 'tv-val'); PLAN.forEach((W, v) => { const b = knapp(v === vy.v ? 'on' : '', '', () => till({ typ: 'varld', v })); b.style.setProperty('--f', FARG[v % FARG.length]); b.append(el('b', '', v + 1), ` ${W.namn}`); val.append(b); if (v === vy.v) setTimeout(() => b.scrollIntoView({ block: 'nearest', inline: 'center' }), 0); }); inne.append(val, el('p', 'tv-text', `${V.amne}. ${V.tema}.`)); const filmer = el('div', 'tv-filmer'); filmer.append(knapp('btn', '▶ Se filmen', () => { stang(); film(vy.v); })); if (vy.v === PLAN.length - 1) filmer.append(knapp('btn', '▶ Se slutfilmen', () => { stang(); film('slutet'); })); inne.append(filmer);
    V.banor.forEach((L, i) => {
      if (!L) return; const kort = el('div', 'bana' + (L.boss || L.mitt ? ' boss' : '')); kort.style.setProperty('--f', FARG[vy.v % FARG.length]);
      const h = el('div', 'topp'); h.append(el('b', '', L.namn), el('small', '', L.boss ? 'Slutboss' : L.mitt ? 'Boss mitt i världen' : ''), knapp('btn', '▶ Spela banan', () => { stang(); spela(vy.v, i); })); kort.append(h);
      for (const [id, [a, b]] of Object.entries(L.nytt)) { const t = TRADAR.find((x) => x.id === id); for (let n = a; n <= b; n++) if (t.steg[n - 1] && !t.steg[n - 1].mot) kort.append(rad(t, t.steg[n - 1], n - 1, 'Nytt')); }
      const g = el('div', 'gamla'); for (const [s, k] of [...Object.entries(L.gammalt), ...(L.final ? [L.final] : [])]) { const t = TRADAR.find((x) => x.id === tradAv[s]), j = t.steg.findIndex((r) => r.sort === s && r.step === k && !r.mot); g.append(knapp('gammal', namn(s), () => prova(t, Math.max(0, j)))); }
      if (g.children.length) { kort.append(el('small', 'ovas', 'Övas igen'), g); } inne.append(kort);
    });
  }

  // ---------- Prova ett steg ----------
  function stang() { clearTimeout(timer); if (quiz) quiz.stop(); quiz = null; if (!nu) return; nu = null; prov.hidden = true; root.classList.remove('provar'); inne.querySelectorAll('.nu').forEach((x) => x.classList.remove('nu')); }
  function prova(t, i) {
    A.unlock(); nu = { t, i }; const r = t.steg[i], p = var_[t.id + i], o = igen[r.sort + '@' + r.step]; prov.hidden = false; root.classList.add('provar'); prewarm([r.sort], 100);
    inne.querySelectorAll('.nu').forEach((x) => x.classList.remove('nu')); const b = vy.typ === 'trad' && inne.querySelector(`[data-i="${i}"]`); if (b) { b.classList.add('nu'); setTimeout(() => b.scrollIntoView({ block: 'center' }), 0); }
    const info = $('.tv-info p'); info.innerHTML = ''; info.append(el('b', '', `${t.namn}, steg ${i + 1} av ${t.steg.length}`), el('small', '', `${titel(r).replace(/[.]$/, '')}${p ? `. Värld ${p.v + 1}, ${p.namn}` : r.mot ? '' : '. Inte utlagt i någon värld'}${o ? `, övas igen i ${o} ${o === 1 ? 'bana' : 'banor'}` : ''}`));
    visa(r, r.mot || null);
  }
  function visa(r, mot) {
    clearTimeout(timer); if (quiz) quiz.stop(); const mitt = nu;
    quiz = new EarQuiz({ level: { types: { [r.sort]: r.step }, fresh: [] }, state: { step: { [r.sort]: r.step }, streak: {}, seen: {}, klar: { [r.sort + '@' + r.step]: 1 } }, save() {} }); const min = quiz;
    quiz.onSlip = () => {}; quizEl.classList.remove('ok', 'bad'); const task = mot ? quiz.makeMeet(r.sort, mot) : quiz.make(r.sort); root.dispatchEvent(new CustomEvent('tradtask', { detail: task }));
    try { quiz.render(task, quizEl, wordEl, (s) => {
      quizEl.classList.add(s.right || s.meet ? 'ok' : 'bad');
      const nasta = () => { if (nu !== mitt || quiz !== min) return; if (performance.now() < min.busyUntil) timer = setTimeout(nasta, 200); else visa(r, null); }; timer = setTimeout(nasta, s.right || s.meet ? 1300 : 2800);
    }); } catch (e) { console.error('steget', r.sort, r.step, e); timer = setTimeout(() => { if (nu === mitt) visa(r, null); }, 1500); }
  }
  rita();
  return { rita, stang, till, prova(id, i) { prova(TRADAR.find((t) => t.id === id), i); }, nu: () => nu, quiz: () => quiz };
}
