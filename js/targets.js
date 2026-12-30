/* Green Days — konkrete Ziele: Grad-Leiter und Gewichte.
   Grades: Dein aktuelles Limit am Board ist der Startpunkt, V11 / 8A steht in der letzten Planwoche. Dazwischen steigt
           das Limit-Ziel linear; Flash-, Moderat-, Circuit- und Aufwärm-Grade hängen daran. Loggst du einen härteren
           Boulder als die Leiter vorsieht, rückt die Leiter nach.
   Loads:  Für jede Kraftübung die konkrete Last: heute aus deinem letzten Eintrag (RPE gegen Ziel-RPE), für spätere
           Wochen eine Leiter zum Richtwert für V11 (Power-Company-Mittelwerte, braucht dein Körpergewicht). */
(function () {
  'use strict';
  const S = () => Store.s;
  const FONT = ['4', '5', '5+', '6A–6A+', '6B–6B+', '6C–6C+', '7A', '7A+', '7B–7B+', '7C', '7C+', '8A', '8A+', '8B', '8B+', '8C'];
  const GOAL = 11, R = Math.round;
  const cl = (v) => Math.max(0, Math.min(15, v));
  const fLo = (v) => FONT[v].split('–')[0], fHi = (v) => FONT[v].split('–').pop();
  function fmt(a, b) { a = cl(R(a)); b = cl(R(b == null ? a : b)); if (b < a) b = a; return a === b ? `V${a} / ${FONT[a]}` : `V${a}–V${b} / ${fLo(a)}–${fHi(b)}`; }
  const half = (x) => R(x * 2) / 2;
  const fmtLevel = (x) => { x = half(x); return Number.isInteger(x) ? fmt(x, x) : fmt(Math.floor(x), Math.ceil(x)); };

  // ---------- Grad-Leiter ----------
  const lay = () => Plan.layout();
  const absWeek = (date) => Math.floor(D.diff(D.monday(date), lay()[0].start) / 7);
  const lastWeek = () => lay().reduce((a, p) => a + p.weeks, 0) - 1;
  const ref = () => S().profile.grade || { level: 6.5, week: 0 };   // Start: Flash V4, V5 in drei Versuchen müde → Limit etwa V6–V7
  function level(date) {
    const g = ref(), k = absWeek(date || D.today()), T = lastWeek(), a = Math.max(8, g.week || 0); // Limit-Bouldern beginnt in Woche 9
    if (g.level >= GOAL) return g.level;
    if (k <= a || T <= a) return k >= T ? GOAL : g.level;
    return half(g.level + (GOAL - g.level) * Math.min(1, (k - a) / (T - a)));
  }
  function set(lv, date) { S().profile.grade = { level: lv, week: Math.max(0, absWeek(date || D.today())), date: date || D.today() }; Store.save(); }
  const TOK = {
    limit: (L) => fmtLevel(L), near: (L) => fmtLevel(L - 1), flash: (L) => fmtLevel(L - 2),
    mod: (L) => fmt(R(L - 3.5), R(L - 2.5)), tech: (L) => fmt(R(L - 3), R(L - 2)), circ: (L) => fmt(R(L - 4.5), R(L - 3.5)),
    warm: (L) => fmt(0, Math.max(1, R(L - 4.5))), easy: (L) => fmt(0, Math.max(0, R(L - 5.5)))
  };
  // Finger-Leiter am Block (No-Hangs, je Hand). Maßstab ist die Last, die sich am Block nach 9 von 10 anfühlt.
  // Die Hälfte des beidhändigen Hangs wäre zu viel: Einhändig vom Boden schaffst du deutlich weniger. Geeicht an deiner Angabe
  // vom 30.12.2026: 37,5 kg = 9 von 10 bei 68 kg Körpergewicht und +35 kg im Hang, also 73 % der halben Hang-Last.
  // Im Timer verstellbar (profile.ladder); das Verhältnis bleibt, so steigt die Leiter mit deinem Max-Hang mit.
  const BLOCK9 = 0.73, LADDER = { 4: [0.35, 0.58, 0.76, 0.88], 5: [0.35, 0.58, 0.76, 0.88, 1] };   // 3, 5, 7, 8, 9 von 10
  const rungs = (n, top) => LADDER[n].map(f => Math.max(2.5, snap(top * f, 2.5)));
  // Last am Block, die sich nach 9 von 10 anfühlt (eine Hand, halbe Leiste)
  function block9(date) {
    const w = bw(); if (!w) return null;
    const hc = lastLog('Half Crimp') || next({ grip: 'Half Crimp', target: 8, step: 1.25 }, date); if (!hc || hc.band || hc.kg == null) return null;   // was du zuletzt wirklich gehangen hast
    const half = (w + hc.kg) / 2, own = S().profile.ladder;
    return { half, top: snap(half * (own && own.k ? own.k : BLOCK9), 2.5) };
  }
  function ladderLoad(n, date) {   // { a: kg je Zug, top } – Text und Timer nehmen dieselben Zahlen
    const l = LADDER[n] && block9(date); return l ? { top: l.top, a: rungs(n, l.top) } : null;
  }
  function setLadder(top, date) {   // eigener Wert für 9 von 10, gemerkt als Verhältnis zur halben Hang-Last
    const l = block9(date); if (l) { S().profile.ladder = { k: top / l.half, kg: top, date: D.today() }; Store.save(); }
  }
  function ladder(n, date) {
    if (!bw()) return '. Trag dein Körpergewicht im Profil ein, dann rechnet die App hier die kg aus deinem Max-Hang aus';
    const l = ladderLoad(n, date); if (!l) return '';
    return `. Gewicht am Block: ${l.a.map(kgs).join(' → ')} kg. Maßstab: ${kgs(l.top)} kg sind bei dir 9 von 10, das steigt mit deinem Max-Hang. Beide Hände nehmen dasselbe Gewicht, die schwächere entscheidet – passt es nicht, stell es im Timer um`;
  }
  const fill = (line, date) => String(line).indexOf('{') < 0 ? line : String(line)
    .replace(/\{g:(\w+)\}/g, (m, k) => TOK[k] ? TOK[k](level(date)) : m)
    .replace(/\{k:ladder(\d)\}/g, (m, n) => LADDER[n] ? ladder(+n, date) : '');
  // Harte Fingerbelastungen aus dem Grad-Log: Durchstiege ab einem Grad unter dem Limit zählen voll, zwei Grade darunter halb,
  // jeder harte Versuch ohne Durchstieg zählt voll.
  function hiOf(grades, tries, date) {
    const L = level(date); let n = tries || 0;
    Object.keys(grades || {}).forEach(g => { const c = grades[g] || 0; if (+g >= L - 1) n += c; else if (+g >= L - 2) n += c * 0.5; });
    return R(n);
  }
  const has = (grades, tries) => !!((grades && Object.keys(grades).length) || tries);
  function learn(grades, date) {
    const tops = Object.keys(grades || {}).filter(g => grades[g] > 0).map(Number); if (!tops.length) return false;
    const best = Math.max.apply(null, tops);
    if (best > level(date)) { set(best, date); return true; }
    return false;
  }
  const summary = (grades) => Object.keys(grades || {}).map(Number).sort((a, b) => a - b).filter(g => grades[g] > 0).map(g => `V${g}×${grades[g]}`).join(' · ');
  function collect(f) {
    const grades = {}; let n = 0;
    Object.keys(f).forEach(k => { if (k.indexOf('gr_') === 0 && f[k] > 0) { grades[k.slice(3)] = f[k]; n += f[k]; } });
    return { grades, tries: f.tries || 0, n: n + (f.tries || 0) };
  }
  function formHTML(v, date, open) {
    v = v || {}; const L = level(date), g0 = v.grades || {}, keys = Object.keys(g0).map(Number);
    const lo = cl(Math.min.apply(null, [Math.floor(L) - 4].concat(keys))), hi = cl(Math.max.apply(null, [Math.ceil(L) + 1].concat(keys)));
    let cells = '';
    for (let g = lo; g <= hi; g++) {
      const n = g0[g] || 0;
      cells += `<div class="gcell${n ? ' on' : ''}"><button type="button" class="gnum" data-act="g-inc" aria-label="V${g} plus eins"><b>V${g}</b><em>${FONT[g]}</em><i>${n}</i></button><button type="button" class="gdec" data-act="g-dec" aria-label="V${g} minus eins">−</button><input type="hidden" name="gr_${g}" data-num value="${n}"></div>`;
    }
    return `<details class="more"${open ? ' open' : ''}><summary>Welche Grade hast du geklettert?</summary><p class="hint">Pro geschafftem Boulder einmal auf den Grad tippen. Aufwärm-Boulder weglassen. Die App zählt daraus deine harten Fingerbelastungen und zieht die Grad-Leiter nach.</p>
      <div class="ggrid">${cells}</div>${UI.field('Harte Versuche ohne Durchstieg', UI.stepper('tries', v.tries || 0, 'Versuche'), 'Versuche nahe an deinem Limit, die nicht geklappt haben.')}</details>`;
  }
  const bump = (el, d) => { const c = el.closest('.gcell'), inp = c.querySelector('input'), n = Math.max(0, (+inp.value || 0) + d); inp.value = n; c.querySelector('i').textContent = n; c.classList.toggle('on', n > 0); inp.dispatchEvent(new Event('change', { bubbles: true })); };
  UI.actions['g-inc'] = (el) => bump(el, 1);
  UI.actions['g-dec'] = (el) => bump(el, -1);

  // ---------- Gewichte ----------
  const START = { 'Half Crimp': { kg: 30, rpe: 6 }, 'Weighted Pull-up': { kg: 27.5, rpe: 7, reps: 3 } };   // aus deinen Angaben
  const kgs = (v) => String(v).replace('.', ',');
  const snap = (kg, step) => R(kg / step) * step;
  // Die zweite Max-Hang-Einheit der Woche (Freitag) zählt nicht für die Steigerung – sonst würde ihre leichtere Last den Montag bremsen
  const isSec = (h) => !!h && h.title === (window.Plan && Plan.SECOND_HANG);
  const lastLog = (grip) => S().sessions.slice().sort((x, y) => x.date < y.date ? 1 : -1).map(s => (s.hangs || []).find(h => h.grip === grip && !isSec(h))).find(Boolean) || null;
  // Der Eintrag derselben Übung vor dem Eintrag h (ohne zweite Einheit und Band)
  //   Nur vergleichbar bei gleicher Hängezeit und Leiste und ohne Test-Hänge (dort arbeitest du dich zum Maximum hoch)
  const isTestH = (s, h) => { const p = s.planId && Plan.findPlan(s.planId), b = p && p.blocks[h.block]; return !!(b && b.hang && b.hang.test); };
  const before = (grip, h0) => {
    let seen = false;
    for (const s of S().sessions.slice().sort((x, y) => x.date < y.date ? 1 : -1)) {
      const h = (s.hangs || []).find(x => x.grip === grip && !isSec(x)); if (!h) continue;
      if (seen) return h.band || h.rpe == null || isTestH(s, h) || (h.secs || 0) !== (h0.secs || 0) || (h.edge || 0) !== (h0.edge || 0) ? null : h;
      if (h === h0) { if (isTestH(s, h)) return null; seen = true; }
    }
    return null;
  };
  const lastMain = (grip) => { const ss = S().sessions.slice().sort((x, y) => x.date < y.date ? 1 : -1); for (const s of ss) { const h = (s.hangs || []).find(x => x.grip === grip && !isSec(x) && !x.band); if (h) return { h, date: s.date }; } return null; };
  // Freitag: Montags-Last dieser Woche (oder der Vorschlag für den Montag) minus einem Abstand, RPE 7, keine eigene Steigerung.
  // Der Abstand richtet sich nach dem letzten Freitag: RPE 6 oder leichter → 2,5 kg, RPE 7 → 5 kg, RPE 8 oder mehr → 7,5 kg
  const lastSec = (grip, date) => { const ss = S().sessions.filter(s => s.date < date).sort((x, y) => x.date < y.date ? 1 : -1); for (const s of ss) { const h = (s.hangs || []).find(x => x.grip === grip && isSec(x) && x.rpe); if (h) return h; } return null; };
  function second(h, date) {
    const fg = Adapt.finger(date).v, m = lastMain(h.grip), thisWeek = m && D.monday(m.date) === D.monday(date) && m.date <= date;
    const base = thisWeek ? m.h.kg : (next(Object.assign({}, h, { sec: false, hold: false, target: 8 }), date) || {}).kg;
    if (base == null) return null;
    const ls = lastSec(h.grip, date), gap = !ls ? 5 : ls.rpe <= 6 && fg <= 1 ? 2.5 : ls.rpe >= 8 ? 7.5 : 5;
    const why = !ls ? '' : ` (letzter Freitag RPE ${ls.rpe}${gap < 5 ? ' – heute näher an den Montag' : gap > 5 ? ' – heute mehr Abstand' : ''})`;
    const kg = snap(base - gap, h.step || 1.25), gt = kgs(gap);
    if (fg >= 2) return { kg, skip: true, text: `Finger ${fg}/10 – die zweite Einheit heute auslassen.` };
    if (thisWeek && m.h.rpe >= 9) return { kg, skip: true, text: `Montag lag bei RPE ${m.h.rpe} – die zweite Einheit heute auslassen.` };
    return { kg, text: thisWeek ? `Montag ${base >= 0 ? '+' : ''}${kgs(base)} kg, heute ${gt} kg weniger${why}, RPE 7.` : `Montags-Last minus ${gt} kg${why}, RPE 7.` };
  }
  const bw = () => S().profile.bodyweight || null;
  function estimate(h, date) {   // Griffe ohne eigenen Eintrag: Startwert aus der Half-Crimp-Last ableiten
    const hc = next({ grip: 'Half Crimp', target: 8, step: 1.25 }, date), b9 = block9(date), t9 = b9 && b9.top;   // t9: einhändig am Block 9 von 10
    if (h.grip === '3-Finger-Drag') return { kg: snap(hc.kg - 10, 1.25), text: 'Startwert geschätzt: etwa 10 kg unter deiner Half-Crimp-Last. Ab dem ersten Eintrag rechnet die App mit deinem Wert.' };
    if (t9 && /volle Leiste/.test(h.grip)) return { kg: snap(t9 * 0.55, 2.5), text: `Startwert geschätzt: gut die Hälfte von dem, was am Block in halber Leiste 9 von 10 ist (${kgs(t9)} kg).` };
    if (t9 && h.grip === 'Blockzug halbe Leiste') return { kg: snap(t9 * 0.76, 2.5), text: `Startwert geschätzt: das Gewicht der Finger-Leiter bei 7 von 10 (9 von 10 sind ${kgs(t9)} kg).` };
    if (t9 && /loch/i.test(h.grip)) return { kg: snap(t9 * 0.38, 2.5), text: `Startwert geschätzt: gut ein Drittel von dem, was am Block in halber Leiste 9 von 10 ist (${kgs(t9)} kg).` };
    return null;
  }
  function next(h, date) {
    if (h.sec) return second(h, date);
    let prev = lastLog(h.grip), fromLog = !!prev, sug;
    if (!prev) { prev = (S().profile.startKg || {})[h.grip] || START[h.grip]; if (!prev) return estimate(h, date); }
    sug = !fromLog ? { kg: prev.kg, text: 'Startwert – für diese Übung ist noch kein Gewicht mit RPE eingetragen. Trag es nach der Einheit ein (auch nachträglich über „Bearbeiten“), dann rechnet die App den nächsten Schritt.' } : h.hold ? (() => { const g = Adapt.hangSuggest(prev, date, h); if (g && g.band) return /stärkeres/.test(g.text) ? { kg: 0, band: true, text: 'Diese Woche gleiches Band, nicht steigern.' } : g; return g && g.kg < prev.kg ? g : { kg: prev.kg, text: 'Diese Woche die Last halten, nicht steigern.' }; })() /* halten heißt: nicht steigern – zu schwer wird trotzdem leichter */ : Adapt.hangSuggest(prev, date, h);
    // Am Ziel-RPE, aber dieselbe oder höhere Last fühlt sich leichter an als beim Eintrag davor: Die Anpassung ist da → ein kleiner Schritt statt halten
    const step = h.step || 1.25, tg = h.target || 8, old = fromLog && !h.hold && !prev.band && sug && !sug.band && sug.kg === prev.kg && prev.rpe === tg ? before(h.grip, prev) : null;
    // Angepasst heißt: mehr oder gleich viel Last bei niedrigerem oder gleichem RPE – nicht beides unverändert
    if (old && old.rpe >= prev.rpe && prev.kg >= old.kg && (old.rpe > prev.rpe || prev.kg > old.kg) && (old.reps || 0) === (prev.reps || 0) && (h.lift || Adapt.finger(date).v <= 1))
      sug = { kg: prev.kg + step, text: old.rpe > prev.rpe
        ? `Letztes Mal RPE ${prev.rpe} – genau am Ziel, aber leichter als davor (${old.kg >= 0 ? '+' : ''}${kgs(old.kg)} kg bei RPE ${old.rpe}). Du hast dich angepasst: +${kgs(step)} kg.`
        : `Letztes Mal RPE ${prev.rpe} – genau am Ziel, mit mehr Last als davor (${old.kg >= 0 ? '+' : ''}${kgs(old.kg)} kg bei RPE ${old.rpe}). Du hast dich angepasst: +${kgs(step)} kg.` };
    // Hangboard-Hänge (Max Hangs, Grip-Rotation): Am Ziel-RPE gibt es immer einen kleinen Schritt – progressive Überlastung.
    // Gebremst wird erst darüber (RPE Ziel+1: halten, 9+: runter) oder wenn die Finger sich melden.
    else if (fromLog && !h.hold && !h.label && !h.lift && !h.test && !prev.band && sug && !sug.band && sug.kg === prev.kg && prev.rpe === tg) {
      const fv = Adapt.finger(date).v;
      sug = fv <= 1 ? { kg: prev.kg + step, text: `Letztes Mal RPE ${prev.rpe} – genau am Ziel: +${kgs(step)} kg. So steigt die Last jede Woche ein wenig. Wird es RPE ${tg + 1}, hält die App die Last.` }
        : { kg: prev.kg, text: `Letztes Mal RPE ${prev.rpe} – am Ziel, aber die Finger melden sich (${fv}/10): diese Woche Last halten.` };
    }
    if (h.reps && prev.reps && prev.reps !== h.reps) sug = { kg: sug.kg + 2.5 * (prev.reps - h.reps), text: sug.text + ` Umgerechnet von ${prev.reps} auf ${h.reps} Wiederholungen.` };
    return Object.assign({ prev: fromLog ? prev : null }, sug);
  }
  // Richtwert für V11 aus den Power-Company-Mittelwerten (Trendgerade), in kg Zusatzlast
  function goalKg(h) {
    const key = h.grip === 'Half Crimp' ? 'finger' : h.grip === 'Weighted Pull-up' ? 'pull' : null, w = bw(), b = key && (LIB.bench || {})[key];
    if (!w || !b || !(b.pts || []).length) return null;
    let sx = 0, sy = 0, sxx = 0, sxy = 0; const n = b.pts.length;
    b.pts.forEach(p => { sx += p[0]; sy += p[1]; sxx += p[0] * p[0]; sxy += p[0] * p[1]; });
    const m = (n * sxy - sx * sy) / (n * sxx - sx * sx), c = (sy - m * sx) / n;
    let total = (m * GOAL + c) / 100 * w;
    if (key === 'pull' && h.reps) total *= 1 - 0.03 * (h.reps - 1);   // Tabelle = 1 Wiederholung; pro Wiederholung mehr ca. 3 % weniger
    return snap(total - w, h.step || 1.25);
  }
  // open: noch nicht geloggt und nicht ausgelassen – eine verpasste Einheit holst du heute nach, also gilt die Last von heute
  function line(b, date, open) {
    const h = b.hang; if (!h || !window.Adapt) return null;
    const today = D.today(); date = date || today; if (date < today) { if (!open) return null; date = today; }
    if (h.sec) { if (D.diff(date, today) > 6) return 'Last: 2,5–7,5 kg unter deiner Montags-Last dieser Woche, je nachdem wie sich der letzte Freitag angefühlt hat. Ziel RPE 7.'; const sc = second(h, date); if (!sc) return null; return sc.skip ? `Heute auslassen – ${sc.text}` : `Ziel heute: ${sc.kg >= 0 ? '+' : ''}${kgs(sc.kg)} kg – ${sc.text}`; }
    let now = next(h, today); if (!now) return null;
    if (h.test) return now.prev ? `Test: Deine letzte Trainingslast war ${(now.prev.kg >= 0 ? '+' : '') + kgs(now.prev.kg)} kg bei RPE ${now.prev.rpe}. Arbeite dich in drei Versuchen darüber hinaus.` : null;
    if (now.band) return `Ziel heute: Band – ${now.text}`;
    const plus = !h.label || /Zusatz/.test(h.label), sign = (v) => (plus && v >= 0 ? '+' : '') + kgs(v);
    if (D.diff(date, today) <= 6) return `Ziel heute: ${sign(now.kg)} kg – ${now.text}`;
    if (h.hold) now = next(Object.assign({}, h, { hold: false }), today) || now;   // Vorschau für eine Halte-Woche: vom selben Stand aus rechnen wie die Wochen davor
    // Vorschau: ein Schritt pro Aufbauwoche, solange die letzte Einheit höchstens am Ziel-RPE lag (so schlägt die App es auch vor);
    // bei Block- und Zusatzgewicht-Übungen am Ziel nur ein Schritt alle zwei Wochen. „now“ ist schon der Wert für die nächste Einheit – ist diese Woche
    // schon gehangen, gilt er für nächste Woche, und diese Woche zählt nicht noch einmal.
    const kNow = absWeek(today), k = absWeek(date), mon = D.monday(today);
    const doneWk = S().sessions.some(s => s.date >= mon && s.date <= today && (s.hangs || []).some(x => x.grip === h.grip && !isSec(x)));
    let build = 0; for (let i = kNow + 1; i <= k; i++) { const w = Plan.weekAt(D.add(lay()[0].start, i * 7)); if (w && !w.week.deload && !w.week.test) build++; }
    build = Math.max(0, build - (doneWk ? 1 : 0));
    const rate = !now.prev ? 1 : now.prev.rpe > (h.target || 8) ? 0 : now.prev.rpe === (h.target || 8) && h.label ? 0.5 : 1;   // Hangboard: auch am Ziel ein Schritt pro Woche
    const proj = snap(now.kg + (h.step || 1.25) * rate * build, h.step || 1.25);
    const goal = goalKg(h), p2 = lay().find(p => p.id === 'power2');
    const end = p2 ? absWeek(p2.start) - 1 : lastWeek();   // bis zum Test am Ende des zweiten Kraftblocks
    if (goal != null && goal > now.kg && end > kNow) {
      const ramp = snap(now.kg + (goal - now.kg) * Math.min(1, (k - kNow) / (end - kNow)), h.step || 1.25);
      if (ramp > proj) return `Geplant: ca. ${sign(ramp)} kg – Leiter von heute ${sign(now.kg)} kg zum Richtwert für V11 / 8A (${sign(goal)} kg). Der genaue Wert kommt aus deinem letzten Eintrag.`;
      return `Geplant: ca. ${sign(proj)} kg, wenn es wie bisher läuft (nächste Einheit ${sign(now.kg)} kg, Richtwert für V11 / 8A ${sign(goal)} kg). Der genaue Wert kommt aus deinem letzten Eintrag.`;
    }
    return `Geplant: ca. ${sign(proj)} kg, wenn es wie bisher läuft (nächste Einheit ${sign(now.kg)} kg). Der genaue Wert kommt aus deinem letzten Eintrag.${goal == null && (h.grip === 'Half Crimp' || h.grip === 'Weighted Pull-up') && !bw() ? ' Trag dein Körpergewicht in den Einstellungen ein, dann rechnet die App die Leiter bis zum Richtwert für 8A.' : ''}`;
  }
  // Last für den Timer – dieselbe Zahl wie in „Ziel heute“. null, wenn es für den Tag keine feste Zahl gibt (weit voraus, heute auslassen, Test ohne Vorgabe)
  function today(b, date, open) {
    const h = b.hang, t = D.today(); if (!h || !window.Adapt) return null;
    date = date || t; if (date < t) { if (!open) return null; date = t; }
    if (D.diff(date, t) > 6 || (h.test && !h.inc)) return null;
    const r = h.sec ? second(h, date) : next(h, t); if (!r || r.skip) return null;
    if (r.band) return { band: true };
    const kg = h.test && r.prev ? r.prev.kg : r.kg; if (kg == null) return null;
    return { kg, plus: !h.label || /Zusatz/.test(h.label) };
  }
  const kgTxt = (kg, plus) => (plus && kg >= 0 ? '+' : '') + kgs(kg).replace('-', '−') + ' kg';
  const hiFromHangs = (hangs) => R((hangs || []).reduce((a, x) => a + (x.grip !== 'Weighted Pull-up' && x.rpe >= 7 ? (x.sets || 1) : 0), 0));

  window.Grades = { FONT, GOAL, fmt, fmtLevel, level, set, ref, fill, hiOf, has, learn, summary, collect, formHTML };
  window.Loads = { next, line, today, kgTxt, ladder: ladderLoad, setLadder, rungs, snap, goalKg, hiFromHangs };
})();
