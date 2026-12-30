/* Green Days — Übungs-Timer: Zu jeder Übung mit Sekunden, Sätzen oder Pausen gibt es einen Timer mit genau diesen Zahlen.
   Plan-Blöcke bringen ihren Timer mit (b.timer, b.timers in plan.js). Für Ziel-Stufen, Routinen, Physio- und Bibliotheks-Übungen
   liest parse() die Zahlen aus dem Dosis-Text, damit Text und Timer nicht auseinanderlaufen.
   Gewichte kommen aus Loads (dieselbe Zahl wie „Ziel heute“ bzw. die kg der Finger-Leiter). */
(function () {
  'use strict';
  const { e, S } = UI, A = UI.actions;
  const LR = ['Links', 'Rechts'];
  const mid = (a, b) => { if (b == null) return a; const m = (a + b) / 2; return m >= 20 ? Math.round(m / 5) * 5 : Math.ceil(m); };
  const sec = (n, u) => n == null ? null : /^m/i.test(u) ? +n * 60 : +n;
  const UN = '(s|Sekunden?|min|Minuten?)(?![a-zäöü])', N = '(\\d+)(?:–(\\d+))?';
  const rng = (a, b) => b ? a + '–' + b : a;

  // ---------- Dosis-Text → Timer ----------
  function restOf(t) {
    const re = new RegExp(N + '\\s*' + UN + '\\s*(?:Satz)?[Pp]ause(?!\\s*unten)', 'g'); let m;
    while ((m = re.exec(t))) { const r = mid(sec(m[1], m[3]), sec(m[2], m[3])); if (r >= 10) return r; }   // „3 s Pause unten“ ist keine Satzpause
    return null;
  }
  // Bei Spannen („3–4 × 20–30 s“) nimmt der Timer die kleinere Satzzahl und die mittlere Zeit; die Spanne steht im Start-Bildschirm
  function parse(txt, label) {
    let t = String(txt || '').replace(/z\. B\./g, 'zB').replace(/Wdh\./g, 'Wdh').split(/;|\. (?=[A-ZÄÖÜ])/)[0], m;
    if (!t || / on \/ |\d Sätze? ×|\/\s*\d+ × /.test(t)) return null;   // Intervalle und Sätze × Züge × Zeit: dafür gibt es fertige Timer
    const rest = restOf(t); t = t.split(' oder ')[0];   // „2 × 45 s oder 10 Zyklen pro Hand“: die erste Angabe gilt
    const side = /(?:[Pp]ro|je) (Seite|Hand|Arm|Bein|Unterarmseite)/.exec(t);
    const sd = side ? { sides: LR, sideWord: 'je ' + (side[1] === 'Unterarmseite' ? 'Seite' : side[1]) } : null;
    const plan = (a, b, w) => b ? { note: `Plan: ${a}–${b} ${w}` } : null;
    m = new RegExp(N + '\\s*(?:(?:Winkel|Positionen)\\s*)?(?:×|Durchgänge à|Versuche à)\\s*' + N + '\\s*' + UN + '(?:\\s*\\/\\s*(\\d+) ?s)?').exec(t);
    if (m && m[6] && rest) return null;   // „6 × 7 s/3 s, 3 min Pause“: Intervall mit Satzpause → fertiger Timer
    if (m) {   // 3 × 45 s
      const two = /je FDP- und FDS-Position/.test(t), alt = /Seiten abwechseln/.test(t);
      return Object.assign({ label, prep: 10, work: mid(sec(m[3], m[5]), sec(m[4], m[5])), rest: m[6] ? +m[6] : rest != null ? rest : /Beckenkippungen/.test(t) ? 25 : 15, reps: +m[1] * (two ? 2 : 1), repName: 'Satz', repLabel: 'Sätze', workName: 'Halten',
        note: m[2] || m[4] ? `Plan: ${rng(m[1], m[2])} × ${rng(m[3], m[4])} ${m[5]}` : null }, sd, side ? { sideRest: 5 } : null,
        two ? { steps: [{ s: 'Finger ganz gestreckt (FDP)' }, { s: 'Mittelgelenke gebeugt (FDS)' }], cycle: true } : alt ? { steps: [{ s: 'linkes Bein gestreckt' }, { s: 'rechtes Bein gestreckt' }], cycle: true } : null);
    }
    if (rest) {   // Sätze ohne feste Zeit, aber mit Pause: „4 × 3 Wdh., 3 min Pause“ oder „8–10 Versuche, 60–90 s Pause“
      const man = { label, prep: 0, work: 0, rest, repName: 'Satz', repLabel: 'Sätze' };
      m = new RegExp(N + '\\s*×\\s*(\\d+(?:–\\d+)?)\\s*([^,(@+]*)').exec(t);
      if (m) {
        const w = /^Wdh/.test(m[4]) ? '' : m[4].replace(/(^|\s)(mit|pro|je|bei|am|an|im|aus|bis|über|leicht|schwer)(\s.*|$)/, '').replace(/Wdh$/, 'Wdh.').trim();
        return Object.assign(man, { reps: +m[1], task: `${m[3]} ${w || 'Wdh.'}` }, plan(m[1], m[2], 'Sätze'), sd);
      }
      const v = { task: 'Versuch', doneLabel: side ? null : 'Versuch fertig', repName: 'Versuch', repLabel: 'Versuche' };
      m = new RegExp(N + '\\s*Boulder[^,]*, je (\\d+) Versuche').exec(t);
      if (m) return Object.assign(man, v, { reps: +m[3], sets: +m[1], setRest: rest, showSets: true }, plan(m[1], m[2], 'Boulder'));
      m = new RegExp('(?:^|[ ,])' + N + '\\s*(Einzelversuche|Maximalversuche|Versuche|Leitern)').exec(t);
      if (m) return Object.assign(man, v, { reps: +m[1] }, m[3] === 'Leitern' ? { task: 'Leiter', doneLabel: 'Leiter fertig', repName: 'Leiter', repLabel: 'Leitern' } : null, plan(m[1], m[2], m[3] === 'Leitern' ? 'Leitern' : 'Versuche'), sd);
      return null;
    }
    m = new RegExp('^(?:etwa |ca\\. )?' + N + '\\s*(min|Minuten)(?![a-zäöü])').exec(t);
    if (m) return Object.assign({ label, prep: 5, work: mid(+m[1] * 60, m[2] ? +m[2] * 60 : null), reps: 1, fixed: true, workName: 'Läuft' }, side && / (?:min|Minuten) (?:pro|je) /.test(t) ? Object.assign({ sideRest: 5 }, sd) : null);
    return null;
  }
  // Fertiger Timer aus den Daten (x.timer): 3 Sätze à 1 × 45 s = drei Durchgänge mit der angegebenen Pause
  function fromData(x) {
    const t0 = x.timer; if (!t0 || !t0.work) return null;
    const flat = (t0.reps || 1) === 1 && (t0.sets || 1) > 1, rest = restOf(x.dose_de || '');
    return flat ? { label: x.name_de, prep: t0.prep == null ? 5 : t0.prep, work: t0.work, rest: t0.rest || t0.setRest || 0, reps: t0.sets, repName: 'Satz', repLabel: 'Sätze', workName: t0.workName || 'Halten' }
      : { label: x.name_de, prep: t0.prep == null ? 5 : t0.prep, work: t0.work, rest: t0.rest || 0, reps: t0.reps || 1, sets: t0.sets || 1, setRest: (t0.sets || 1) > 1 ? t0.setRest || rest || (x.id === 'recruitment-pulls' ? 120 : 60) : 0, showSets: (t0.sets || 1) > 1, repName: 'Wdh.', workName: t0.workName || 'Halten', restName: t0.restName };
  }

  // ---------- Finger-Leiter: links 10 s, rechts 10 s, 20 s Pause – mit dem Gewicht je Zug ----------
  const EFFORT = { 4: [3, 5, 7, 8], 5: [3, 5, 7, 8, 9] };
  function ladder(n, date, b, open) {
    const l = Loads.ladder(n, date), hg = b && b.hang && n === 5 ? Loads.today(b, date, open) : null;
    const half = hg && hg.kg > 0 ? 'etwa ' + Loads.kgTxt(Loads.snap(hg.kg / 2, 2.5), true) : 'etwa der Hälfte des heutigen Zusatzgewichts';
    const stepsOf = (a) => EFFORT[n].map((x, i) => ({ w: a ? Loads.kgTxt(a[i]) : undefined, s: `${n === 4 ? (i < 2 ? 'offene Hand · ' : 'halbe Leiste · ') : 'Anstrengung '}${x} von 10` }));
    return { label: 'Finger-Leiter', prep: 10, work: 10, rest: 20, reps: n, sides: LR, sideWord: 'je Hand', repName: 'Zug', repLabel: 'Züge je Hand', workName: 'Ziehen', loadVerb: 'Jetzt auflegen',
      steps: stepsOf(l && l.a),
      // Eichung direkt im Timer: Was ist am Block 9 von 10? Der Wert wird gemerkt, die ganze Leiter rechnet mit.
      tune: l ? { label: '9 von 10 sind', value: l.top, step: 2.5, min: 10, max: 90, unit: ' kg', apply: (v) => { Loads.setLadder(v, date); return stepsOf(Loads.rungs(n, v)); } } : null,
      note: l ? 'Füße am Boden. Links, rechts, dann Pause: Da legst du das nächste Gewicht auf.' : 'Füße am Boden. Trag dein Körpergewicht im Profil ein, dann zeigt der Timer auch die kg.',
      doneNote: b && b.ex2 && n === 5 ? `Jetzt 1–2 kurze Hänge an der Hang-Kante mit ${half}, dann 2–3 min Pause.` : null };
  }

  // ---------- Timer eines Plan-Blocks ----------
  function withLoad(b, date, open) {
    const t = b.timer, w = window.Loads ? Loads.today(b, date, open) : null, g = b.grips || [];
    if (!w && !g.length) return t;
    if (w && !w.band && b.hang.inc) return Object.assign({}, t, { loadVerb: 'Jetzt anhängen', steps: Array.from({ length: t.reps }, (_, i) => ({ w: Loads.kgTxt(w.kg + b.hang.inc * i, w.plus) })) });
    const kg = !w ? undefined : w.band ? 'Band' : Loads.kgTxt(w.kg, w.plus);
    return Object.assign({}, t, { loadVerb: w && w.band ? 'Heute mit' : w && w.plus ? 'Jetzt anhängen' : 'Jetzt auflegen', cycle: true, steps: (g.length ? g : [undefined]).map(s => ({ w: kg, s })) });
  }
  // main: der Timer des Blocks (im Training mit Eintrag danach) · minor: Kleinigkeit, nicht im Timer-Tab · only: gehört nur zu diesen Physio-Übungen
  function block(b, date, open) {
    if (b.t === 'goal') {
      const g = window.Goals && Goals.cur(b.goal); if (!g) return [];
      const m = /(\d)(?:–\d)?\s+(?:[a-zäöüß]+\s+)?Sätze/.exec((b.lines || []).join(' '));   // „Zweiter, kurzer Reiz: 2 Sätze pro Seite“ gilt vor der Stufen-Dosis
      const c = goal(b.goal, g.n, g.step, m ? +m[1] : null);
      return c ? [{ c, main: true }] : [];
    }
    const out = (b.timers || []).map(x => ({ c: x.ladder ? ladder(x.ladder, date, b, open) : x.t, ladder: x.ladder, minor: x.minor, only: x.only }));
    if (b.timer) out.push({ c: withLoad(b, date, open), main: true });
    return out;
  }

  // ---------- Ziel-Stufen, Dehnen, Physio, Bibliothek ----------
  const relax = (press, rest) => ({ prep: 10, work: 30, reps: 3, rest, repName: 'Runde', repLabel: 'Runden', restName: 'Pause', parts: [1, 2, 3].reduce((a) => a.concat([{ n: 'Sinken', d: 30 }, { n: press, d: 10, k: 'rest' }]), []) });
  const lock = (hold, reps, rest) => ({ prep: 10, work: hold, reps, rest, sides: LR, sideWord: 'je Seite', sideRest: 15, repName: 'Satz', repLabel: 'Sätze', parts: [{ n: 'oben halten' }, { n: 'langsam auf 90°', d: 3 }, { n: '90° halten' }] });
  const OWN = { 'one-arm-pull-up:3': lock(7, 3, 150), 'one-arm-pull-up:4': lock(4, 4, 180), 'pancake:3': relax('Fersen drücken', 60), 'middle-split:5': relax('Füße zusammenziehen', 90), ppnf: relax('Fersen drücken', 60), spnf: relax('Füße zusammenziehen', 90) };
  function goal(id, n, step, sets) {
    const o = OWN[id + ':' + n], c = o ? Object.assign({ label: step.name_de }, o) : parse(step.dose_de, step.name_de);
    return c && sets ? Object.assign({}, c, { reps: sets, note: null }) : c;
  }
  const flex = (x, light) => light ? parse(x.light_de, x.name_de) : OWN[x.id] ? Object.assign({ label: x.name_de }, OWN[x.id]) : fromData(x) || parse(x.dose_de, x.name_de);
  const phys = (x) => parse(x.dose_de, x.name_de) || fromData(x);
  function lib(x, area) {
    if (/finger-?.*ladder/.test(x.id)) return ladder(5, D.today());
    const lv = S().profile.levels[area], d = x.dose || {}, k = d[lv] ? lv : Object.keys(d)[0];
    return parse(d[k], x.name_de) || fromData(x);
  }
  const routine = (it, x) => /finger-?.*ladder/.test(it.exercise_id) ? ladder(5, D.today()) : parse(it.dose_de, x ? x.name_de : it.exercise_id);

  // ---------- Knöpfe ----------
  const regs = {}; let rn = 0;
  A['x-timer'] = (el) => { const c = regs[el.dataset.k]; if (c) Timer.open(typeof c === 'function' ? c() : c); };
  const attrs = (c) => { const k = 't' + (++rn); regs[k] = c; return `data-act="x-timer" data-k="${k}"`; };
  const face = (c, name) => `<span class="tb"><b>⏱ ${e(name || 'Timer starten')}</b><small>${e(Timer.describe(c))}</small></span>`;
  const btn = (c, name, cls) => c ? `<button class="btn ${cls || 'btn-ghost'} btn-timer" ${attrs(c)}>${face(c, name)}</button>` : '';
  const chip = (c) => c ? `<button class="chip chip-btn" ${attrs(c)} aria-label="Timer ${e(Timer.describe(c))}">⏱</button>` : '';
  // Alle Timer eines Blocks. live = Index im laufenden Training: Dort trägt der Haupt-Timer danach ein.
  function blockBtns(b, date, open, live, list) {
    const l = list || block(b, date, open);
    return l.map(x => { const nm = l.length > 1 || !x.main ? x.c.label : null;
      return x.main && live != null ? `<button class="btn btn-primary btn-timer" data-act="block-timer" data-i="${live}">${face(x.c, nm)}</button>` : btn(x.c, nm); }).join('');
  }

  window.ExTimer = { parse, fromData, ladder, block, goal, flex, phys, lib, routine, btn, chip, blockBtns };
})();
