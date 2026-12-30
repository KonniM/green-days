/* Green Days — Jahresplan in Zyklen: Malta Capacity → Max Strength (Ravensburg) → Power →
   Test-Woche → Strength II → Power/PE → Spezifität → Taper & Perform (November 2027).
   Aufbau nach Paradigm (eine Hauptanpassung pro Phase/Session, Green Days, ACWR) und Lattice
   (Capacity vor Intensität, Erhaltungsdosen, Deloads). */
(function () {
  'use strict';

  // Verknüpfungen in die Bibliothek (IDs aus js/library.js)
  const EX = {
    maxHang: 'max-hangs', openHang: 'grip-rotation-open-hand', warmHang: 'finger-warmup-ladder', pull: 'weighted-pull-ups',
    limit: 'limit-bouldering', sublimit: 'sub-limit-bouldering', campus: 'campus-ladders', explosive: 'explosive-pull-ups',
    arc: 'arc-continuity', submax: 'aerobic-capacity-intervals', longEasy: 'arc-continuity', long: 'linked-boulders',
    triples: 'boulder-triples', flash: 'flash-level-volume', core: 'front-lever-progression',
    antagonist: 'push-ups', board: 'board-session-structure', blockLift: 'pinch-block-lifts', bench: 'board-benchmarks-three-tries'
  };
  const RT = { warmup: 'warmup-board-session', cooldown: 'post-session-cooldown', hips: 'hip-mobility-rest-day', shoulders: 'shoulder-thoracic-15', full: 'full-body-flexibility-30', forearm: 'forearm-finger-care', heel: 'heel-hook-posterior-chain' };

  const ROUTINE_GOALS = {}; ROUTINE_GOALS[RT.hips] = ['pancake', 'middle-split']; ROUTINE_GOALS[RT.full] = ['pancake', 'middle-split']; ROUTINE_GOALS[RT.shoulders] = ['handstand'];
  const KINDS = {
    submax: { label: 'Submax Circuits', fam: 'cap' }, arc: { label: 'ARC + Technik', fam: 'cap' },
    long: { label: 'Board + Long Circuits', fam: 'cap' }, pe: { label: 'Lange Boulder / Linkups', fam: 'cap' },
    strength: { label: 'Fingerkraft + Zugkraft', fam: 'str' }, limit: { label: 'Limit Boulder', fam: 'str' },
    power: { label: 'Power', fam: 'str' }, sim: { label: 'Simulation', fam: 'str' },
    skill: { label: 'Skill Day', fam: 'skill' }, mobility: { label: 'Mobility', fam: 'skill' },
    primer: { label: 'Primer', fam: 'perf' }, perf: { label: 'Performance', fam: 'perf' },
    outdoor: { label: 'Fels', fam: 'perf' }, gym: { label: 'Bouldern (Halle)', fam: 'perf' }, test: { label: 'Test', fam: 'perf' }, other: { label: 'Sonstiges', fam: 'perf' }
  };

  const STOP = {
    cap: ['Pump steigt über den Zielbereich', 'Bewegungsqualität lässt nach oder du fällst fast ab', 'Finger melden sich lokal (PIP, Druckschmerz)'],
    str: ['Qualität fällt: du wirst pro Versuch schlechter statt besser', 'Griffkraft oder Koordination lassen spürbar nach', 'Du denkst „nur noch ein harter Versuch …“ – das ist die Linie'],
    skill: ['Konzentration ist weg, du kletterst nur noch ab', 'Es wird zum Kraft-Workout statt zur Technik-Übung'],
    perf: ['Haut oder Finger geben Warnsignale', 'Zwei Versuche hintereinander schlechter als der davor', 'Du denkst „nur noch ein harter Versuch …“']
  };

  // ---------- Block-Bausteine ----------
  // Zählbare Blöcke tragen `count` (was du im Log einträgst) und `re(f)` (derselbe Block mit Umfang × f),
  // damit die App Sessions an dein tatsächliches Training anpassen kann.
  const rng = (v) => Array.isArray(v) ? v[0] + '–' + v[1] : String(v);
  const lo = (v) => Array.isArray(v) ? v[0] : v;
  const mid = (v) => Array.isArray(v) ? (v[0] + v[1]) / 2 : v;
  const scaleN = (v, f) => { if (Array.isArray(v)) { const a = Math.max(1, Math.round(v[0] * f)), b = Math.max(a, Math.round(v[1] * f)); return a === b ? a : [a, b]; } return Math.max(1, Math.round(v * f)); };
  const fill = (tpl, n) => tpl.map(l => l.replace('{n}', rng(n)));
  // Aufwärmen als eine Abfolge mit Minuten. Die Finger-Leiter steht nicht hier, sondern direkt im Hang-Block –
  // dazwischen liegt oft der Technik-Block, und die Finger sollen warm sein, wenn die Hänger beginnen.
  const warm = (min, extra) => {
    const rest = (extra || []).filter(l => !/Leiter|Aufwärmhänge/.test(l)), mob = min >= 18 ? 5 : 4, bould = Math.max(4, min - 3 - mob);
    return { t: 'warmup', title: 'Aufwärmen', min, routine: RT.warmup, extra: rest, lines: [
      `1) 3 min Puls hoch: Seilspringen, lockeres Rudern oder leichtes Traversieren.`,
      `2) ${mob} min mobilisieren: Sehnengleiten, Schultern mit Band (Außenrotation), Hüfte und Beine dynamisch.`,
      `3) ${bould} min leichte Boulder {g:warm}, langsam steigend – große Griffe, offene Hand.`].concat(rest) };
  };
  // Ausführliche Fassung, sobald die ganze Einheit bekannt ist: dieselben Teile wie die verlinkte Routine (Lattice),
  // an die Blockzeit angepasst. Finger-Leiter nur, wo harte Fingerarbeit ohne eigenen Hang-Block kommt; Pyramide nur vor dem Board.
  function warmDetail(s, wb) {
    const M = wb.min, hang = s.blocks.some(b => b.t === 'hang' && b.ex2);
    const finger = !hang && s.blocks.some(b => b.log === 'hang' && b.hang && !b.hang.lift);
    const board = s.blocks.find(b => b.t === 'board' && b.count && !/^Benchmark/.test(b.title)), hard = board && /Limit|Versuche|Triples|Lange/.test(board.title);
    const dyn = M >= 18 ? 4 : 3, ladder = finger ? 3 : 0, pyr = board ? (hard ? 6 : 4) : 0;
    const easy = Math.max(3, Math.round(M - 3 - 1.5 - dyn - 2 - ladder - pyr));
    const L = [
      `1) 3 min Puls hoch: Seilspringen, Hampelmänner oder Rudern – Arme mitnehmen, bis dir warm ist, aber nicht müde.`,
      `2) Sehnengleiten 2 × 45 s (15 s Pause): Tischplatte, gerade Faust, Hakenfaust, volle Faust – nach jeder Position ganz öffnen.`,
      `3) ${dyn} min dynamisch dehnen: Beinschwünge vor/zurück und seitlich, Ausfallschritt mit Rotation, Hüftkreise, Armkreisen – je 6 pro Seite.`,
      `4) 2 min Schultern: Außenrotation mit Band 1 × 10–12 (1 s halten), dann Scap Pulls 2 × 6 an großen Griffen.`,
      `5) ${easy} min leichte Boulder {g:warm}, langsam steigend. Darin 2 min Wand-Drill: offene Hüfte, High Step, Drop-Knee.`];
    let n = 6;
    if (finger) L.push(`${n++}) ${ladder} min Finger-Leiter am Block (No-Hangs, Füße am Boden): 4 Züge pro Hand à 10 s, Hände abwechseln – links 10 s, rechts 10 s, dann 20 s Pause. So hat jede Hand 30 s Pause zwischen ihren Zügen. Kraft über 2–3 s aufbauen. Anstrengung von Zug zu Zug 3 → 5 → 7 → 8 von 10 (10 = so fest du kannst){k:ladder4}. Die ersten zwei Züge offene Hand, die letzten zwei halbe Leiste.`);
    if (board) L.push(`${n++}) ${pyr} min Boulder-Pyramide: 2 mittlere Boulder ({g:mod}), dann ${hard ? '1 fordernder ({g:flash}) und 2 entschlossene Einzelzüge an guten Griffen' : '1 Boulder auf dem Niveau des Board-Blocks'}. Danach 3 min Pause.`);
    wb.timers = [{ minor: true, t: { label: 'Sehnengleiten', prep: 5, work: 45, rest: 15, reps: 2, repName: 'Durchgang', workName: 'Gleiten', repLabel: 'Durchgänge' } }].concat(finger ? [{ ladder: 4 }] : []);
    if (board) { wb.rest = [180]; wb.restName = 'Pause vor dem Board'; }
    if (hang) L.push('Die Finger-Leiter (No-Hangs am Block) machst du direkt vor den Max Hangs – sie steht dort im Block.');
    wb.lines = L.concat((wb.extra || []).filter(l => !/Boulder|Bouldern/.test(l)));   // Bouldern steht schon in Schritt 5 und 7
  }
  // Übungen, die jede Hand einzeln macht: der Timer läuft erst links, dann rechts, danach die Pause
  const HANDS = { sides: ['Links', 'Rechts'], sideWord: 'je Hand' };
  const SECOND_HANG = 'Max Hangs – zweite Einheit';
  const hangs = (sets, o) => {
    o = o || {};
    const secs = o.secs || 7, rest = o.rest || 240;
    return {
      t: 'hang', title: o.title || 'Max Hangs', min: Math.round((sets * (secs + rest)) / 60) + (o.title ? 6 : 8), ex: o.ex === null ? undefined : (o.ex || EX.maxHang), phy: o.phy, log: 'hang',
      hang: { sets, secs, grip: o.grip || 'Half Crimp', edge: o.edge || 20, target: o.target || 8, step: o.step || 1.25, label: o.label, hold: o.hold, test: o.test, inc: o.inc, sec: o.sec },
      lines: [`${sets} × ${secs} s${o.perHand ? ' je Hand' : ''} · ${o.grip || 'Half Crimp'} · ${o.edge || 20} mm · ${Math.round(rest / 60)} min Pause`]
        .concat(!o.title ? ['Direkt davor die Finger-Leiter (Zeit ist im Block enthalten): erst am Block ohne Hängen (No-Hangs): 5 Züge pro Hand à 10 s, Hände abwechseln – links 10 s, rechts 10 s, dann 20 s Pause, so hat jede Hand 30 s Pause. Die Anstrengung steigt von Zug zu Zug: 3 → 5 → 7 → 8 → 9 von 10 (10 = so fest du kannst ziehen){k:ladder5}. Dann 1–2 kurze Hänge an der Hang-Kante mit etwa der Hälfte des heutigen Zusatzgewichts und 2–3 min Pause.'] : [])
        .concat(o.lines || []), ex2: !o.title ? EX.warmHang : undefined,
      timers: !o.title ? [{ ladder: 5 }] : undefined, rest: !o.title ? [120, 180] : undefined, restName: !o.title ? 'Pause vor dem ersten Hang' : undefined,
      timer: Object.assign({ label: o.title || 'Max Hangs', prep: 10, work: secs, rest, reps: sets, repName: o.perHand ? 'Satz' : 'Hang', workName: 'Hängen', repLabel: o.perHand ? 'Sätze' : 'Hangs' }, o.perHand ? HANDS : null),
      // Hangs werden nie hochskaliert – nur bei Warnsignalen reduziert.
      re: (f) => f <= 0.65 ? hangs(1, Object.assign({}, o, { lines: ['Heute nur ein Erhaltungssatz mit der Last der Vorwoche – oder ganz weglassen.'] })) : f <= 0.85 && sets > 1 ? hangs(sets - 1, o) : hangs(sets, o)
    };
  };
  const circuits = (rounds, o) => {
    const tpl = ['{n} Runden × 40 s Klettern / 45 s Pause', '8–15 Züge pro Circuit, große bis mittlere Griffe · RPE 4–6', 'Grad: {g:circ} bei 40°, sonst leichter oder flacher.'].concat((o && o.lines) || []);
    return {
      t: 'cap', title: 'Submax Boulder Circuits', min: Math.round(lo(rounds) * 85 / 60) + 3, ex: EX.submax, log: 'cap', rpeT: [4, 6],
      count: { n: rounds, unit: 'Runden', sec: 40 }, lines: fill(tpl, rounds),
      timer: { label: 'Submax Circuits', prep: 15, work: 40, rest: 45, reps: lo(rounds), repName: 'Runde', workName: 'Klettern', repLabel: 'Runden', note: `Plan: ${rng(rounds)} Runden. Reduziere, sobald die Bewegungsqualität nachlässt.` },
      re: (f) => circuits(scaleN(rounds, f), o)
    };
  };
  const arc = (n, mins, o) => ({
    t: 'cap', title: 'ARC – sehr leichtes Dauerklettern', min: n * lo(mins) + (n - 1) * 4 + 2, ex: EX.arc, log: 'cap', rpeT: [2, 3],
    count: { n, unit: 'Sätze', sec: lo(mins) * 60 },
    lines: [`${n} × ${rng(mins)} min fast durchgängig klettern, 4 min Satzpause`, 'Pump 0–2/10, RPE 2–3, keine schweren Einzelzüge', 'Board flach (20–25°), Traverse oder Wand mit großen Griffen. Grad höchstens {g:easy}.', 'So geht es: an der Wand bleiben – einen leichten Circuit in Schleife, eine Traverse oder leichte Boulder hoch und wieder abklettern. Auch gut: leichte Boulder ohne Pause hintereinander, abklettern statt abspringen und direkt zum nächsten gehen.', 'Steigt der Pump über 2–3/10: nicht aufhören, sondern leichter werden – größere Griffe, flachere Wand, an einem guten Griff ausschütteln. Du solltest danach noch einmal so lange klettern können.'].concat((o && o.lines) || []),
    timer: { label: 'ARC', prep: 15, work: lo(mins) * 60, rest: 240, reps: n, repName: 'Satz', workName: 'Klettern', repLabel: 'Sätze', note: `Plan: ${n} × ${rng(mins)} min.` },
    re: (f) => arc(n, scaleN(mins, f), o)
  });
  const longC = (n, mins) => ({
    t: 'cap', title: 'Long Circuits', min: n * lo(mins) + (n - 1) * 3 + 2, log: 'cap', rpeT: [4, 6],
    count: { n, unit: 'Sätze', sec: lo(mins) * 60 },
    lines: [`${n} × ${rng(mins)} min leichte, zusammenhängende Sequenzen, 3 min Satzpause`, 'Grad: {g:circ} · Pump 2–4/10, gleichmäßiges Tempo', 'Letzter Satz in gleicher Qualität wie der erste.'],
    timer: { label: 'Long Circuits', prep: 15, work: lo(mins) * 60, rest: 180, reps: n, repName: 'Satz', workName: 'Klettern', repLabel: 'Sätze', note: `Plan: ${n} × ${rng(mins)} min.` },
    re: (f) => longC(n, scaleN(mins, f))
  });
  // o.n = geplante Anzahl (Zahl oder [von, bis]); '{n}' in den Zeilen wird damit gefüllt.
  const board = (title, min, lines, o) => {
    o = o || {};
    const b = Object.assign({ t: 'board', title, min, lines: o.n != null ? fill(lines, o.n) : lines, ex: EX.limit, rest: [120, 180, 240, 300] }, o);
    if (o.n != null) {
      b.count = { n: o.n, unit: o.unit || 'Boulder' };
      b.re = (f) => { const n2 = scaleN(o.n, f); return board(title, Math.max(8, Math.round(min * mid(n2) / mid(o.n))), lines, Object.assign({}, o, { n: n2 })); };
    }
    if (o.tm) b.timer = o.tm(lo(o.n));
    delete b.n; delete b.unit; delete b.tm;
    return b;
  };
  const tech = (min, lines) => ({ t: 'tech', title: 'Technik-Fokus der Woche', min, rpeT: [4, 6], count: { n: Math.max(3, Math.round(min / 4)), unit: 'Boulder' },
    lines: lines || ['Grad: {g:tech} – zwei bis drei Grade unter deinem Limit, damit Kopf und Körper Kapazität für die Bewegung haben.'],
    re: (f) => tech(Math.max(10, Math.round(min * f)), lines) });
  const str = (title, min, lines, ex, timer, rest) => ({ t: 'str', title, min, lines, ex, timer, rest });
  // Kraftübung mit Gewichts-Log und Steigerungsvorschlag (gleiche Mechanik wie bei den Hängern)
  const setT = (label, reps, task, rest, o) => Object.assign({ label, prep: 0, work: 0, task, rest, reps, repName: 'Satz', repLabel: 'Sätze' }, o || {});
  const liftT = (title, line) => { const m = /^(\d+) × (\d+)/.exec(line || ''), p = /(\d+) min Pause/.exec(line || ''); return m && p ? { timer: setT(title, +m[1], m[2] + ' Klimmzüge', p[1] * 60) } : { rest: [180, 240] }; };
  const lift = (title, min, lines, ex, name, target, step, reps, hold) => Object.assign(str(title, min, lines.concat(['Gewicht und RPE eintragen – die App schlägt daraus die Last für nächstes Mal vor.']), ex), { log: 'hang', hang: { grip: name, lift: true, target: target || 8, step: step || 2.5, label: 'Zusatzgewicht in kg', reps, hold } }, liftT(title, lines[0]));
  const anta = (min) => ({ t: 'acc', title: 'Antagonisten & Schulter', min: min || 10, ex: EX.antagonist, lines: ['2–3 Sätze Push-ups oder Dips, Außenrotation, I-Y-T, Handgelenkstrecker.', 'Locker, 2–3 Wiederholungen in Reserve. Die Übungen im Wechsel, 30–60 s Pause.'], rest: [30, 60] });
  const cool = (min) => ({ t: 'mob', title: 'Cooldown & Mobility', min: min || 8, routine: RT.cooldown, lines: ['Kurz runterfahren, Unterarme lockern, 2–3 Positionen aus der Mobility-Routine.'] });
  const info = (title, lines, min) => ({ t: 'info', title, min: min || 0, lines });
  // Explosive Fingerbelastung stufenweise zurückholen: schnelle Züge am Griffblock (Hooper's Beta, Ringband Phase 4).
  // Fällt weg, sobald die App die Session wegen eines Fingersignals kürzt.
  const fast = (sets, rpe, note, hold) => ({ t: 'str', title: 'Schnelle Block-Züge (Finger)', min: sets * 2, phy: ['pulley-injury', 4, 'rapid-mobile-board-rows', 'Schnelle Ruderzüge am Griffblock'],
    log: 'hang', hang: { grip: 'Schnelle Block-Züge', sets, target: parseInt(String(rpe).split('–').pop(), 10) || 6, step: 2.5, label: 'Gewicht am Block in kg', hold: !!hold, band: true },
    lines: [`${sets} × 8 Züge · 90 s Pause · RPE ${rpe}`,
      'Griffblock (20 mm) an Band oder Kabelzug als Ruderzug – ohne Band: mit leichtem Gewicht zügig vom Boden heben.',
      'Erst 2–3 langsame Züge, dann das Tempo steigern. Die Hälfte der Sätze offen (3 Finger), die Hälfte in halber Leiste – nie voll aufstellen.',
      'Schmerz höchstens 2/10 und am nächsten Morgen ruhig. Sonst leichter, auch wenn es langsam problemlos ginge.',
      'Eintragen: Mit Band „Band“ anhaken und nur die Anstrengung angeben, mit Gewicht die kg. Die App sagt dir dann, ob stärkeres oder leichteres Band bzw. mehr oder weniger Gewicht.'].concat(note ? [note] : []),
    timer: setT('Schnelle Block-Züge', sets, '8 Züge', 90), grips: ['offen (3 Finger)', 'halbe Leiste'],
    re: (f) => f <= 0.85 ? info('Schnelle Block-Züge – heute gestrichen', ['Die Finger melden sich oder die Session ist gekürzt: heute keine schnellen Züge.']) : fast(sets, rpe, note, hold) });
  // Lange, ruhige Halte mit offener Hand (Aufbau nach Synovitis: The Climbing Doctor / Vagy)
  const longHold = (sets, secs, note, hold) => ({ t: 'str', title: 'Lange Halte (offene Hand + halbe Leiste)', log: 'hang', hang: { grip: 'Lange Halte', sets, secs, target: 5, step: 2.5, label: 'Gewicht am Block in kg (am Hangboard: negativ = entlastet)', hold: !!hold }, min: Math.round((sets * secs + (sets - 1) * 120) / 60) + 1, phy: ['pip-synovitis', 3, 'open-hand-long-hangs', 'Lange Hänger mit offener Hand'],
    lines: [`${sets} × ${secs} s · 20–30 mm · 2 min Pause · abwechselnd ein Satz offene Hand (schont das Mittelgelenk), ein Satz halbe Leiste (belastet das Ringband kontrolliert)`,
      'Hangboard mit Füßen am Boden oder Block mit Gewicht vom Boden heben. RPE 4–5 – du könntest deutlich länger halten.',
      'Zweck: Sehnen und Ringbänder mit langer, ruhiger Last versorgen, ohne das Mittelgelenk zu reizen.',
      'Kein zunehmender Schmerz, keine Schwellung oder Steifigkeit am nächsten Morgen. Sonst weniger Last.'].concat(note ? [note] : []),
    grips: ['offene Hand', 'halbe Leiste'],
    timer: { label: 'Lange Halte', prep: 10, work: secs, rest: 120, reps: sets, repName: 'Halt', workName: 'Halten', repLabel: 'Halte' },
    re: (f) => f <= 0.65 ? info('Lange Halte – heute gestrichen', ['Die Session ist stark gekürzt: heute keine zusätzliche Fingerlast.']) : longHold(sets, secs, note, hold) });
  const care = () => ({ t: 'mob', title: 'Finger-Pflege', min: 8, routine: RT.forearm, lines: ['8 min: Sehnengleiten, Mittelgelenke mobilisieren, Fingerstrecker mit Band, Unterarme lockern.', 'An jedem Ruhetag. Hält gereizte Gelenke beweglich – kein Kraftreiz.'] });
  // Zweiter Griff im Kraftblock: Positionen dosiert trainieren, die Ringbänder und Lumbrikales am stärksten fordern
  const GRIP_GATE = 'Nur wenn die schnellen Block-Züge schmerzfrei sind und der Finger am Folgetag ruhig bleibt – sonst diese Woche offene Hand.';
  const fullCrimp = () => hangs(2, { title: 'Volle Leiste – Block-Züge', ex: null, phy: ['pulley-injury', 4, 'block-pulls', 'Blockzüge (No-Hang) mit Gewicht'], grip: 'volle Leiste (Daumen drauf)', secs: 7, rest: 180, target: 7, perHand: true, label: 'Gewicht am Block in kg',
    lines: ['Block mit Gewicht vom Boden heben, nicht hängen. RPE 6–7: mit etwa 60–70 % deiner Block-Last in halber Leiste starten, pro Woche höchstens +2,5 kg.', 'Zweck: Ringbänder an die Position gewöhnen, die sie am stärksten belastet – kontrolliert statt erst am Limit-Boulder.', GRIP_GATE] });
  const pockets = () => hangs(2, { title: 'Loch-Haltezüge', ex: null, phy: ['lumbrical-strain', 4, 'farmer-pockets', 'Loch-Haltezüge mit Gewicht'], grip: 'Dreifingerloch', secs: 10, rest: 120, target: 7, perHand: true, label: 'Gewicht am Block in kg',
    lines: ['Block oder Ring mit Gewicht vom Boden heben. RPE 6–7. Erst drei Finger (ohne kleinen Finger); nach zwei schmerzfreien Einheiten Zweifinger (Mittel + Ring).', 'Grundglieder parallel halten, freie Finger nicht maximal einrollen – das schont die Lumbrikales.', 'Zweck: Löcher dosiert trainieren, bevor du sie am Projekt brauchst.', 'Zieht es in der Handfläche oder schmerzt ein Finger über 2/10: Gewicht runter.'] });
  // Technik-Prinzip der Woche: lenkt die Aufmerksamkeit im Aufwärmen, kostet keine Extra-Zeit
  const prin = () => ({ t: 'prin', title: 'Technik heute', min: 0, lines: ['Wisch durch die Karten: Prinzip der Woche, Skill der Woche und wie du es in den Blöcken dieser Einheit anwendest.', 'Kostet keine Extra-Zeit – probier es in den Aufwärm-Bouldern aus und nimm es in die Blöcke mit.'] });
  // Reha im Capacity-Block: deckt Ringbandreizung, Ringbandverdickung, Sehnenscheide und Mittelgelenk gemeinsam ab
  const fprep = () => ({ t: 'str', title: 'Finger vorbereiten (Reha)', min: 5,
    phyList: [['pulley-thickening', 1, 'finger-rom-three-rows', 'Beweglichkeit in drei Positionen'], ['flexor-tenosynovitis', 1, 'tendon-glides', 'Sehnengleiten'], ['flexor-tenosynovitis', 1, 'wrist-tenodesis', 'Handgelenk-Tenodese'], ['pip-synovitis', 2, 'pip-joint-traction', 'Mittelgelenk mobilisieren'], ['pip-synovitis', 2, 'passive-finger-flexion', 'Passive Beugung mit Nachdruck'], ['pulley-thickening', 4, 'h-tape', 'H-Tape anlegen (freiwillig)']],
    lines: ['Beweglichkeit in drei Positionen: Fingerkuppen zur unteren, mittleren und oberen Handfläche, dazwischen ganz strecken – 5 Wiederholungen je Position.', 'Sehnengleiten: gestreckt → Hakenfaust → volle Faust → flache Faust – 10 Durchgänge, langsam.', 'Handgelenk-Tenodese: Handgelenk beugen und strecken, die Finger gehen locker mit – 15 Wiederholungen.', 'Mittelgelenk am rechten Ringfinger: sanfter Längszug mit kleinen Schwingungen – 45 s, danach 3 × 8 s passiv ans Ende der Beugung führen (5 s Pause).', 'Tape am Mittelfinger ist freiwillig: einmal testen, ob es beim Klettern Schmerz nimmt oder durch den Druck verstärkt.', 'Deckt alle Möglichkeiten ab: Ringband, Ringbandverdickung, Sehnenscheide und Gelenk. Nichts davon soll wehtun.'],
    timers: [{ minor: true, only: ['pip-joint-traction', 'passive-finger-flexion'], t: { label: 'Mittelgelenk', brief: '45 s + 3 × 8 s', prep: 5, reps: 1, fixed: true, parts: [{ n: 'Längszug', d: 45 }].concat(...[1, 2, 3].map(k => [{ n: k === 1 ? 'Umgreifen' : 'Lösen', d: 5, k: 'rest' }, { n: `Beugung halten ${k} / 3`, d: 8 }])) } }] });
  const recruit = (sets, rpe, note) => ({ t: 'str', title: 'Rekrutierungszüge (Reha)', fl: { t: 'stat', n: sets, rpe: parseInt(String(rpe).split('–').pop(), 10) || 7 }, min: Math.round(sets * 1.4) + 1, phy: ['pulley-thickening', 3, 'recruitment-pulls', 'Rekrutierungszüge'],
    lines: [`${sets} Sätze × 3 Züge à 5–8 s, dazwischen 3 s lösen · 2 min Satzpause · Anstrengung ${rpe} von 10`, 'Kante 20–25 mm, halbe Leiste, Füße am Boden oder Block an einem festen Punkt. Kraft über 3 s aufbauen, dann halten.', 'Der Unterschied zu den Hängern: Du rollst die Finger aktiv in die Kante, statt nur das Aufgehen zu verhindern.', 'Schmerz höchstens 2/10 während und danach – sonst weniger hart ziehen.'].concat(note ? [note] : []),
    timer: { label: 'Rekrutierungszüge', prep: 10, work: 7, rest: 3, reps: 3, sets, setRest: 120, showSets: true, repName: 'Zug', workName: 'Ziehen', repLabel: 'Züge' },
    re: (f) => f <= 0.65 ? info('Rekrutierungszüge – heute gestrichen', ['Die Session ist stark gekürzt: heute keine zusätzliche Fingerlast.']) : recruit(sets, rpe, note) });
  const fpost = () => ({ t: 'acc', title: 'Finger nachbereiten (Reha)', min: 3,
    phyList: [['pulley-thickening', 1, 'finger-self-massage', 'Selbstmassage am Finger'], ['flexor-tenosynovitis', 1, 'compression-wrap', 'Leichte Kompression']],
    lines: ['3 min Selbstmassage um die schmerzhafte Stelle am Mittelfinger, mit leichtem Druck (höchstens 2/10).', 'Schmerz-Check jetzt und morgen früh: Liegt er über 2/10, war es zu viel – die App kürzt dann die nächste Einheit.', 'Ist ein Finger abends dick oder steif: über Nacht eine leichte Kompression anlegen.', 'Drückt die Klimmzugstange auf die Stelle am Mittelfinger: dickere Stange, Ringe oder Schlaufen nehmen.'],
    timers: [{ minor: true, only: ['finger-self-massage'], t: { label: 'Selbstmassage', prep: 0, work: 180, reps: 1, workName: 'Massieren', fixed: true } }] });
  // Reha-Leiter Stufe 1: submaximale Haltezüge (30 s / 30 s) – leicht, lange unter Spannung, Last messbar steigern
  const subHold = (reps, note, hold) => ({ t: 'str', title: 'Submaximale Haltezüge (Reha)', min: reps + 1, phy: ['pulley-thickening', 1, 'submax-holds', 'Submaximale Haltezüge'],
    log: 'hang', hang: { grip: 'Submax-Haltezug', sets: reps, secs: 30, target: 6, step: 2.5, label: 'Gewicht am Block in kg (am Hangboard: negativ = entlastet)', hold: !!hold },
    lines: [`${reps} × 30 s ziehen / 30 s Pause · 20–25 mm · Anstrengung 5–6 von 10`,
      'Abwechselnd halbe Leiste und offene Hand. Am Hangboard mit Füßen am Boden oder Block mit Gewicht vom Boden heben.',
      'So leicht, dass du zu Beginn jeder Wiederholung nicht ermüdet bist. Schmerz höchstens 2/10 während und danach.',
      'Gewicht und Anstrengung eintragen – die App schlägt daraus den nächsten Schritt vor.'].concat(note ? [note] : []),
    grips: ['halbe Leiste', 'offene Hand'],
    timer: { label: 'Haltezüge', prep: 10, work: 30, rest: 30, reps, repName: 'Zug', workName: 'Ziehen', repLabel: 'Züge' },
    re: (f) => f <= 0.65 ? info('Haltezüge – heute gestrichen', ['Die Session ist stark gekürzt: heute keine zusätzliche Fingerlast.']) : subHold(reps, note, hold) });
  // Reha-Leiter Stufe 4: Blockzüge mit Gewicht – die messbare Kraftstufe, je Hand
  const blockPull = (sets, reps, note, hold) => ({ t: 'str', title: 'Blockzüge mit Gewicht (Reha)', min: sets * 3, phy: ['pulley-thickening', 4, 'block-pulls', 'Blockzüge (No-Hang) mit Gewicht'],
    log: 'hang', hang: { grip: 'Blockzug halbe Leiste', sets, reps, target: 8, step: 2.5, label: 'Gewicht am Block in kg', hold: !!hold },
    lines: [`${sets} Sätze × ${reps} Wiederholungen je Hand · 2 min Pause · 2–3 Wiederholungen Reserve`,
      'Griffblock mit Gewicht, halbe Leiste. Durch Strecken der Beine anheben, oben 1–2 s halten, kontrolliert absetzen – nicht mit Rücken oder Arm ziehen.',
      'So schwer wie möglich, solange die halbe Leiste nicht aufgeht und der Schmerz bei höchstens 2/10 bleibt. Vorher 1–2 leichte Aufwärmsätze.',
      'Gewicht und Anstrengung eintragen – die App schlägt daraus den nächsten Schritt vor. Beide Hände notieren: Der Unterschied zeigt, wie weit der Finger ist.'].concat(note ? [note] : []),
    timer: setT('Blockzüge mit Gewicht', sets, `${reps} Wdh.`, 120, HANDS),
    re: (f) => f <= 0.65 ? info('Blockzüge – heute gestrichen', ['Die Session ist stark gekürzt: heute keine schwere Fingerlast.']) : blockPull(sets, reps, note, hold) });
  const FINGER_RULE = 'Finger-Regel: statisch und kontrolliert greifen – kein Springen, kein Nachschnappen, nicht voll aufstellen. Schmerzt ein Zug über 2/10: anderen Boulder nehmen.';
  // Ziel-Blöcke: Inhalt (aktuelle Stufe, Dosis) kommt zur Laufzeit aus deinem Fortschritt.
  const GOAL_TITLES = { 'one-arm-pull-up': 'One-Arm-Pull-up', 'front-lever': 'Front Lever', pancake: 'Pancake', 'middle-split': 'Mittelspagat', handstand: 'Handstand' };
  const GOAL_EX = { 'one-arm-pull-up': 'one-arm-pull-up-progression', 'front-lever': 'front-lever-progression' };
  const goalB = (id, min, note) => ({ t: 'goal', goal: id, title: GOAL_TITLES[id], min, ex: GOAL_EX[id], lines: note ? [note] : [],
    re: (f) => f <= 0.65 ? goalB(id, Math.max(4, Math.round(min * 0.6)), 'Heute reduziert: nur 2 saubere Sätze der aktuellen Stufe.') : goalB(id, min, note) });
  const oap = (min, note) => goalB('one-arm-pull-up', min, note), fl = (min, note) => goalB('front-lever', min, note);
  const hs = (min) => goalB('handstand', min || 5, 'Kurz und frisch: 5 min Balance-Übung direkt nach dem Aufwärmen. Handgelenke vorher mobilisieren.');

  const S = (dow, key, kind, title, focus, rpe, blocks, o) => Object.assign({
    dow, key, kind, title, focus, rpe, blocks, core: true,
    min: blocks.reduce((a, b) => a + (b.min || 0), 0),
    stop: STOP[KINDS[kind].fam] || STOP.str
  }, o || {});
  const mob = (dow, key, routine, title, min) => S(dow, key, 'mobility', title, 'Beweglichkeit – locker, ohne Zeitdruck', [2, 3],
    [{ t: 'mob', title, min, routine, goals: ROUTINE_GOALS[routine], lines: ['Ruhetag-Routine. Zählt nicht als harter Reiz – Finger bleiben in Ruhe.'].concat(ROUTINE_GOALS[routine] ? [ROUTINE_GOALS[routine].indexOf('pancake') >= 0 ? 'Danach der leichte Dehnblock für Pancake und Mittelspagat (10 min): locker halten und aktiv bewegen, kein Anspannen-Entspannen.' : 'Danach 8–10 min an deinen Zielen: ' + ROUTINE_GOALS[routine].map(g => GOAL_TITLES[g]).join(' und ') + ' (aktuelle Stufe).'] : []) }].concat(routine === RT.forearm ? [] : [care()]), { core: false, optional: true });
  // Ruhetage bleiben frei: Dehnen läuft am Ende der drei Trainingstage (addFlex), die Finger-Reha in den Trainingstagen.
  const restDays = () => [];

  // Muster für Aufbau/Deload/Test: jede 4. Woche Deload, letzte Woche Test bzw. Taper
  function pattern(n) {
    const out = []; let step = 0;
    for (let i = 0; i < n; i++) {
      if (i === n - 1 && n >= 4) out.push({ test: true, step });
      else if ((i + 1) % 4 === 0) out.push({ deload: true, step });
      else out.push({ step: step++ });
    }
    return out;
  }
  const pick = (arr, i) => arr[Math.min(i, arr.length - 1)];

  // =====================================================================
  // PHASE 1 — Malta Capacity / Base (8 Wochen, exakt nach deinem Plan)
  // =====================================================================
  const MALTA = [
    { mo: 15, mi: 10, fr: [3, 6], label: 'Referenz etablieren', rpe: [[4, 6], [3, 5], [5, 7]] },
    { mo: [16, 18], mi: [11, 12], fr: [3, 6], label: 'Nur steigern, wenn die Erholung gut ist', rpe: [[4, 6], [3, 5], [5, 7]] },
    { mo: [18, 20], mi: 12, fr: [3, 7], label: 'Moderate Aufbauwoche', rpe: [[5, 6], [3, 5], [6, 7]] },
    { mo: [19, 21], mi: [12, 13], fr: [3, 7], label: 'Weiter aufbauen – kein fester Deload', rpe: [[5, 6], [3, 5], [6, 7]] },
    { mo: [20, 22], mi: [13, 14], fr: [3, [7, 8]], label: 'Progression nach Log', rpe: [[5, 6], [3, 5], [6, 7]] },
    { mo: [21, 23], mi: [14, 15], fr: [3, 8], label: 'Progression nach Log', rpe: [[5, 7], [3, 5], [6, 7]] },
    { mo: [22, 24], mi: 15, fr: [3, [8, 9]], label: 'Höchstes Volumen, nicht höchste Intensität', rpe: [[5, 7], [3, 5], [6, 7]] },
    { mo: [12, 15], mi: [8, 10], fr: [2, [5, 6]], label: 'Taper und Benchmark', test: true, rpe: [[4, 6], [3, 5], [5, 7]] }
  ];
  // Schnelle Block-Züge: [Sätze Mo, RPE, Sätze Fr] je Woche – Tempo und Last steigen nur, wenn der Finger ruhig bleibt.
  const FAST = [[3, '4–5', 0], [3, '5–6', 0], [4, '5–6', 0], [4, '5–6', 2], [4, '6–7', 2], [4, '6–7', 2], [5, '6–7', 2], [2, '6–7', 0]];
  const FAST_NOTE = ['Einstieg: leichter Widerstand. Es geht um Tempo ohne Schmerz, nicht um Last.', 'Neu diese Woche: etwas mehr Tempo und Widerstand, gleiche Satzzahl.', 'Neu diese Woche: ein Satz mehr, sonst alles gleich.', 'Neu diese Woche: die kurze zweite Dosis am Freitag. Montag bleibt gleich.', 'Neu diese Woche: etwas mehr Widerstand, gleiche Satzzahl.', 'Wie letzte Woche – festigen.', 'Neu diese Woche: ein Satz mehr, Widerstand bleibt gleich.'];
  const LONG = [[3, 30], [3, 30], [3, 40], [3, 40], [3, 45], [3, 45], [4, 45], [2, 30]]; // lange Halte: [Sätze, Sekunden] je Woche
  // Rekrutierungszüge: [Sätze Mi, Anstrengung, Sätze Fr] je Woche – wieder nur eine Änderung pro Woche
  const REC = [[4, '6–7', 0], [4, '6–7', 3], [4, '7', 3], [4, '7', 3], [4, '7–8', 0], [4, '7–8', 0], [4, '8', 0], [2, '7', 0]];
  // Haltezüge: [Wiederholungen, Last halten?]; Blockzüge ab Woche 5: [Sätze, Wiederholungen, Last halten?]
  const SUB = [[6, 0], [8, 1], [8, 0], [10, 1], [10, 0], [10, 0], [10, 0], [4, 1]];
  const BP = [null, null, null, null, [3, 5, 0], [3, 5, 0], [4, 5, 1], [2, 5, 1]];
  const BP_NOTE = ['', '', '', '', 'Neu ab dieser Woche – die schwere Stufe der Reha-Leiter. Start: ein Gewicht, das sich nach 7 von 10 anfühlt.', 'Sätze wie letzte Woche – heute steigt nur die Last.', 'Neu diese Woche: ein Satz mehr, die Last bleibt gleich.', 'Test-Woche: 2 Sätze mit der Last der Vorwoche. Rechte und linke Hand vergleichen und eintragen.'];
  const REC_NOTE = ['Einstieg: lieber zu leicht als zu hart.', 'Neu diese Woche: eine kurze zweite Dosis am Freitag.', 'Neu diese Woche: etwas härter ziehen.', 'Wie letzte Woche – festigen.', 'Neu diese Woche: etwas härter ziehen.', 'Wie letzte Woche – festigen.', 'Neu diese Woche: härter ziehen, nahe an das, was schmerzfrei geht.', 'Test-Woche: wenige, leichte Sätze.'];
  // Wochen, in denen bei der Übung der Umfang steigt (Sätze, Sekunden, zweiter Tag) oder Test ist: Last halten. Sonst darf die Last steigen.
  const FAST_HOLD = [0, 0, 1, 1, 0, 0, 1, 1], LONG_HOLD = [0, 0, 1, 0, 1, 0, 1, 1];
  function maltaWeek(i) {
    const w = MALTA[Math.min(i, MALTA.length - 1)], fq = FAST[Math.min(i, FAST.length - 1)], rq = REC[Math.min(i, REC.length - 1)], rn = REC_NOTE[Math.min(i, REC_NOTE.length - 1)], sq = SUB[Math.min(i, SUB.length - 1)], bq = BP[Math.min(i, BP.length - 1)];
    const light = w.deload || w.test;
    const mo = S(0, 'mo', 'submax', 'Max Hangs + Submax Circuits', 'Wiederholbare submaximale Arbeit – Maxkraft nur erhalten', w.rpe[0], [
      warm(18, ['Vor den Max Hangs einige progressive, kontrollierte Aufwärmhänge.']),
      w.test ? hangs(3, { target: 9, test: true, inc: 2.5, lines: ['Test-Woche: Startwert für den Kraftblock. In 3 Versuchen zu einem sauberen 7-s-Hang bei RPE 9 hocharbeiten – erster Versuch mit deiner aktuellen Last, dann je +2,5 kg. Kein Abrutschen, kein Versagen.', 'Testen nur, wenn der Finger heute Morgen bei 0–1/10 ist und die Hänger zuletzt schmerzfrei waren. Sonst statt Test: 2 Sätze mit der Last der Vorwoche, RPE 7.', 'Den besten sauberen Versuch eintragen – damit startet der Kraftblock.'] }) :
      hangs(2, { target: 7, hold: !!w.deload, lines: ['Ziel RPE 7, nie über 8. Bei RPE 6–7 nächste Woche +1,25 kg, bei RPE 5 oder leichter +2,5 kg, bei RPE 8 Last halten – die App schlägt den Schritt aus deinem letzten Eintrag vor.', 'Finger-Regel: Die Hänger bleiben nur drin, solange sie währenddessen und am nächsten Morgen schmerzfrei sind (höchstens 1–2/10). Halbe Leiste, nicht voll aufstellen.', 'Kein Muskelversagen, kein erzwungenes +2,5 kg pro Woche.'].concat(w.deload ? ['Deload: Last der Vorwoche halten.'] : []) }),
      fast(fq[0], fq[1], w.test ? 'Check: Wie hoch ist der Schmerz bei schnellen Zügen in halber Leiste? 0–1/10 heißt: bereit für dynamische Züge am Board im nächsten Block.' : w.deload ? 'Deload: leicht und locker.' : FAST_NOTE[Math.min(i, FAST_NOTE.length - 1)] + (i > 0 ? ' Nur weitergehen, wenn die letzte Woche bei höchstens 2/10 lag – sonst die Vorwoche wiederholen.' : ''), !!FAST_HOLD[Math.min(i, 7)]),
      oap(light ? 6 : 8, light ? 'Deload: 2 Sätze pro Seite, locker.' : 'Hauptreiz der Woche für dieses Ziel. Technisch sauber, RPE höchstens 7–8 – in dieser Phase kein Maximalversuch.'),
      circuits(w.mo, w.test ? { lines: ['Benchmark: derselbe Circuit wie in Woche 1 – gleicher Winkel, gleiche Griffe, gleiches Tempo. Runden, Pump nach Runde 5/10 und Erholung nach 5 min notieren.'] } : null),
      cool()
    ], { low: 'Hangs weglassen oder nur 1 Satz, Circuits auf 8–10 Runden kürzen und einen Grad leichter klettern.', bench: !!w.test });
    const mi = S(2, 'mi', 'arc', 'ARC + Movement Quality', 'Aerobe Basis und Bewegungsökonomie', w.rpe[1], [
      warm(15, ['Sehr leichtes Bouldern, allmählich längere Bewegungsfolgen.']),
      hs(),
      recruit(rq[0], rq[1], rn),
      subHold(sq[0], w.test ? 'Test-Woche: wenige Wiederholungen, Last wie zuletzt.' : sq[1] ? 'Diese Woche kommen Wiederholungen dazu – die Last bleibt gleich.' : i === 0 ? 'Einstieg: Last so wählen, dass es sich nach 5–6 von 10 anfühlt, und eintragen.' : 'Wiederholungen wie letzte Woche – heute steigt nur die Last, wenn es zuletzt leicht und schmerzfrei war.', !!sq[1]),
      arc(2, w.mi),
      tech(18, ['Grad: {g:tech}, eher leicht – keine maximalen Dynos, keine harten Fingerzüge. Dynamik nur an großen Griffen.']),
      fl(light ? 5 : 7, light ? 'Deload: 2 Sätze.' : 'Hauptreiz der Woche für dieses Ziel.'),
      cool()
    ], { low: '1 × ARC statt 2, danach nur 10 min lockere Technik.' });
    const frN = w.fr[0], frMin = w.fr[1];
    const fr = S(4, 'fr', 'long', 'Moderates TB2 + Long Circuits', 'Boardbewegung erhalten, längere Capacity', w.rpe[2], [
      warm(18),
      light ? null : oap(6, 'Zweiter, kurzer Reiz: 2 Sätze pro Seite, bevor du ans Board gehst.'),
      rq[2] ? recruit(rq[2], rq[1], 'Kurze zweite Dosis vor dem Board.') : null,
      bq ? blockPull(bq[0], bq[1], BP_NOTE[Math.min(i, BP_NOTE.length - 1)], !!bq[2]) : null,
      fq[2] ? fast(fq[2], fq[1], 'Kurze zweite Dosis als Aktivierung vor dem Board – gleiche Last wie am Montag.', true) : null,
      board('Moderates Board-Bouldern', light ? 10 : 15, [light ? '{n} Boulder {g:mod} bei 40°, eher der leichtere Grad, RPE max. 6.' : '{n} Boulder {g:mod} bei 40°, RPE max. 6–7.', '2–3 min Pause, nichts ab {g:limit}, kein wiederholtes Abfallen.', 'Zweck: boardtypische Bewegung und etwas höhere Griffbelastung erhalten.', FINGER_RULE].concat(i >= 4 && !light ? ['Neu ab Woche 5: 2–3 kontrollierte Deadpoints an große Griffe – nur wenn die schnellen Block-Züge bei höchstens 1/10 liegen.'] : []), { ex: EX.flash, rest: [120, 150, 180], n: light ? [2, 3] : [3, 5] }),
      longC(frN, frMin),
      light ? null : fl(5, 'Zweiter, kurzer Reiz: 2–3 Sätze.'),
      cool()
    ].filter(Boolean), { low: 'Board-Teil auf 2 leichte Boulder kürzen, Long Circuits 2 × 5 min.' });
    return { label: w.label, deload: !!w.deload, test: !!w.test, sessions: [mo, mi, fr].concat(restDays(false)) };
  }

  // =====================================================================
  // PHASE 2 + 5 — Max Strength & Recruitment
  // =====================================================================
  // Stufentabellen: Umfang und Ziel-RPE steigen so, dass die Wochenlast beim Phasenwechsel
  // höchstens ~10–15 % wächst und der geplante ACWR im Bereich 0,8–1,3 bleibt.
  const ST1 = { sets: [3, 3, 4, 4, 4, 5, 5, 5, 4], secs: [7, 7, 7, 7, 7, 7, 10, 10, 10], pull: ['3 × 5', '3 × 5', '4 × 5', '4 × 4', '4 × 4', '5 × 4', '5 × 3', '5 × 3', '4 × 2'], pullRpe: [7, 7, 7, 8, 8, 8, 8, 8, 8],
    moRpe: [[5, 7], [5, 7], [6, 7], [6, 7], [6, 7], [6, 8], [6, 8], [6, 8], [6, 8]], second: [0, 1, 1, 1, 1, 1, 1, 1, 1], core: [0, 0, 0, 0, 1, 1, 1, 1, 1],
    lim: [0, 2, 3, 3, 4, 4, 4, 4, 4], limMin: [35, 30, 40, 42, 48, 50, 50, 50, 50], frRpe: [[6, 7], [6, 8], [7, 8], [7, 8], [7, 8], [7, 9], [7, 9], [8, 9], [8, 9]] };
  const ST2 = { sets: [4, 4, 4, 4, 5, 5, 5, 5], secs: [7, 7, 10, 10, 10, 10, 10, 10], pull: ['4 × 3', '4 × 3', '5 × 3', '5 × 3', '5 × 2', '5 × 2', '4 × 2', '4 × 2'], pullRpe: [8, 8, 8, 8, 8, 8, 8, 8],
    moRpe: [[6, 7], [6, 7], [6, 7], [6, 8], [6, 8], [6, 8], [6, 8], [6, 8]], second: [1, 1, 1, 1, 1, 1, 1, 1], core: [1, 1, 1, 1, 1, 1, 1, 1],
    lim: [4, 4, 4, 4, 4, 5, 5, 5], limMin: [44, 46, 47, 48, 48, 50, 50, 50], frRpe: [[7, 9], [8, 9], [8, 9], [8, 9], [8, 9], [8, 9], [8, 9], [8, 9]] };
  // Zweiter Griff: Kraftblock I ab Stufe 4 (Woche 5) im Wechsel volle Leiste / offene Hand / Loch, Kraftblock II Pinch / volle Leiste / Loch
  function secondGrip(st, two, o) {
    const base = hangs(2, { target: 7, title: two ? o.gripTitle : 'Open Hand / 3-Finger-Drag', ex: two ? EX.blockLift : EX.openHang, grip: two ? o.grip : '3-Finger-Drag', perHand: two, label: two ? 'Gewicht am Block in kg' : undefined, secs: 7, rest: 180, lines: ['Grip-Rotation: anderer Gelenkwinkel, damit nicht immer dieselbe Struktur (PIP, A2) die Last trägt.', 'RPE 7 – das ist Ergänzung, kein zweiter Maxreiz.'] });
    if (two) return [base, fullCrimp(), pockets()][st % 3];
    return st < 3 ? base : [fullCrimp(), base, pockets()][(st - 3) % 3];
  }
  function strengthWeek(i, n, o) {
    const p = pattern(n)[i], st = p.step, two = !!o.second, T = two ? ST2 : ST1;
    const sets = pick(T.sets, st), secs = pick(T.secs, st), lim = pick(T.lim, st), late = two || st >= 3;
    // Pro Übung nur eine Größe pro Woche: steigt der Umfang (Sätze, Sekunden) oder ändert sich das Schema, bleibt die Last
    const secUp = st > 0 && secs > pick(T.secs, st - 1), volUp = st === 0 || secUp || sets > pick(T.sets, st - 1);
    const pp = (k) => pick(T.pull, k).split('×').map(x => parseInt(x, 10)), pc = pp(st), pv = st > 0 ? pp(st - 1) : pc, pullHold = st > 0 && (pc[0] > pv[0] || pc[1] < pv[1]);
    let mo, mi, fr;
    if (p.test) {
      mo = S(0, 'mo', 'test', 'Test: Max Hang + Zugkraft', 'Standortbestimmung – frisch, wenige Versuche', [7, 8], [
        warm(22, ['Aufwärm-Leiter an der Leiste: 3–4 Hänge mit steigender Last.']),
        hangs(3, { title: 'Max-Hang-Test', test: true, lines: ['In 3 Versuchen zu einem sauberen 7-s-Hang bei RPE 9–9,5 hocharbeiten. Kein Abrutschen, kein Versagen.', 'Beste Last notieren – das ist dein neuer Referenzwert.'] }),
        lift('Weighted Pull-up Test', 15, ['Zu einer schweren 3er-Serie hocharbeiten (RPE 9). 3–4 min Pause.'], EX.pull, 'Weighted Pull-up', 9, 2.5, 3),
        cool()
      ], { low: 'Test um eine Woche verschieben – ein Test ist nur frisch etwas wert.', hi: 3 });
      fr = S(4, 'fr', 'test', o.board + ' Benchmark-Session', 'Boulder aus den ersten Wochen wiederholen und vergleichen', [7, 8], [
        warm(22),
        board('Benchmark-Vergleich', 40, ['2–3 Boulder aus Woche 1–3 wiederholen: weniger Versuche? Kontrollierter?', 'Danach 2 neue Boulder am Flash-Level ({g:flash}). Kein Limit-Projektieren.'], { rest: [180, 240, 300], ex: EX.bench, n: [4, 5] }),
        anta(), cool()
      ], { hi: 8 });
    } else if (p.deload) {
      mo = S(0, 'mo', 'strength', 'Fingerkraft + Zugkraft (Deload)', 'Reiz halten, Umfang runter', [5, 6], [
        warm(20, ['Aufwärm-Leiter an der Leiste: 3–4 Hänge mit steigender Last.']),
        hangs(2, { hold: true, lines: ['Deload: Last der Vorwoche halten, nur 2 Sätze.'] }),
        lift('Weighted Pull-ups', 12, ['2 × 3 mit der Last der Vorwoche · 3 min Pause'], EX.pull, 'Weighted Pull-up', 8, 2.5, 3, true),
        anta(8)
      ], { low: 'Nur Aufwärmen + 2 Hangs.', hi: 2 });
      fr = S(4, 'fr', 'limit', o.board + ' moderat (Deload)', 'Bewegung am Board erhalten – kein Projektieren', [5, 6], [
        warm(22),
        board('Moderates Board-Bouldern', 25, ['{n} Boulder am Flash-Level ({g:flash}), RPE 6. Kein Projektieren.'], { ex: EX.flash, rest: [120, 180], n: [5, 6] }),
        anta(8), cool(6)
      ], { low: '3 leichte Boulder, dann Mobility.', hi: 0 });
    } else {
      mo = S(0, 'mo', 'strength', 'Fingerkraft + Zugkraft', 'Maximalkraft und Rekrutierung – wenig Volumen, volle Qualität', pick(T.moRpe, st), [
        warm(20, ['Aufwärm-Leiter an der Leiste: 3–4 Hänge mit steigender Last (ca. 50 / 70 / 85 %).']),
        hangs(sets, { secs, hold: volUp, lines: [volUp ? 'Diese Woche steigt der Umfang (mehr Sätze oder längere Hänger) – die Last bleibt deshalb gleich.' + (secUp ? ' Fühlen sich die längeren Hänger deutlich schwerer an: 2,5 kg runter.' : '') : 'Umfang wie letzte Woche – steigern darfst du heute nur die Last. Ziel RPE 8: Lag die letzte Einheit darunter und blieben die Finger am Folgetag ruhig, +1,25 kg, bei RPE 6 oder weniger +2,5 kg.', 'Jeder Satz endet 1–2 s vor dem Versagen.'].concat(!two && st === 0 ? ['Woche 1: mit der Malta-Last starten – neu ist nur der dritte Satz.'] : []) }),
        pick(T.second, st) ? secondGrip(st, two, o) : null,
        lift('Weighted Pull-ups', late ? 15 : 12, [`${pick(T.pull, st)} · RPE ${pick(T.pullRpe, st)} · 3 min Pause`, pullHold ? 'Diese Woche ändert sich das Schema – das Gewicht wird nur auf die neue Wiederholungszahl umgerechnet, nicht zusätzlich gesteigert.' : 'Schema wie letzte Woche – steigern darfst du heute nur das Gewicht.', 'Volle Bewegungsamplitude, explosiv hoch, kontrolliert runter.', 'Das ist auch die Kraftbasis für den One-Arm-Pull-up.'], EX.pull, 'Weighted Pull-up', pick(T.pullRpe, st) + 1, 2.5, pc[1], pullHold),
        pick(T.core, st) ? fl(8, '3 Sätze der aktuellen Stufe.') : null,
        anta(8)
      ].filter(Boolean), { low: 'Nur Hangs (2 Sätze) + Pull-ups (2 Sätze), Rest streichen. Bei Fingersignal: statt Hangs Block-Lifts mit 70 %.', hi: sets + (pick(T.second, st) ? 2 : 0) });
      fr = S(4, 'fr', 'limit', o.board + ' Limit Boulder', 'Maximalkraft an der Wand – kurze, harte Boulder mit langen Pausen', pick(T.frRpe, st), [
        warm(two || st >= 4 ? 24 : 22, ['3–4 Boulder am Board mit steigender Schwierigkeit, letzte 2 mit vollem Einsatz aber sicher machbar.']),
        // Zweite Max-Hang-Einheit der Woche (Lattice-Modell): Montag steigert, Freitag hält einen festen Abstand zur Montags-Last
        hangs(sets >= 4 ? 3 : 2, { title: SECOND_HANG, sec: true, target: 7, secs, rest: 180, ex: EX.maxHang, lines: ['Zweite Max-Hang-Einheit der Woche: gleiche Leiste und Griff wie am Montag, etwas leichter, RPE 7. Keine eigene Steigerung – die Last richtet sich nach dem Montag.', 'Abstand zum Montag nach dem letzten Freitag: RPE 6 oder leichter → 2,5 kg weniger, RPE 7 → 5 kg, RPE 8 oder mehr → 7,5 kg. Die App rechnet das aus.', 'Direkt nach dem Aufwärmen, frisch und vor dem Limit-Bouldern. 1–2 kurze Aufwärmhänge mit halber Last vorweg.', 'Fällt weg, wenn der Finger heute Morgen über 1/10 liegt oder der Montag bei RPE 9 oder höher lag – dann direkt weiter zum Bouldern.'] }),
        !two && st <= 3 ? fast(2, '6–7', 'Aktivierung und Finger-Check: Liegt der Schmerz hier über 1/10, heute nur statische Boulder – keine dynamischen Züge an Leisten.') : null,
        lim === 0
          ? board('Einstieg: Board kennenlernen', pick(T.limMin, st), ['{n} Boulder {g:flash} (zwei Grade unter dem Limit), RPE 7, je max. 3 Versuche.', 'Griffe, Tritte und Stil des Boards lesen lernen – noch kein Limit.'], { rest: [180, 240], n: [4, 5] })
          : board('Limit Bouldern', pick(T.limMin, st), [`{n} Boulder mit 3–6 Zügen (oder Einzelzüge härterer Boulder), je 3–5 Versuche, RPE ${pick(T.frRpe, st)[1] >= 9 ? '8–10' : '8–9'}.`, 'Zielgrad: {g:limit}. Einzelzüge dürfen einen Grad härter sein.', 'Pro Woche steigt nur eine Sache: entweder der Zielgrad oder die Anzahl Boulder – nie beides.', 'Pause mindestens 1 min pro gekletterten Zug (3–5 min).', 'Grifftypen mischen: 1 Leisten-, 1 Pinch-, 1 Sloper-/Weitzug-Boulder' + (two ? ' + 1 Anti-Style-Boulder.' : '.'), 'Aufhören, solange du dich noch scharf fühlst.'].concat(!two && st <= 3 ? ['Finger: Dynamische Züge und volle Leiste einzeln und nur schmerzfrei dazunehmen. Reagiert ein Finger am nächsten Morgen, eine Woche zurück zu statischen Bouldern.'] : []), { n: lim }),
        anta(late ? 10 : 8), cool(6)
      ].filter(Boolean), { low: 'Hangs der zweiten Einheit weglassen. Statt Limit: 5 Boulder am Flash-Level ({g:flash}) mit vollem Fokus auf saubere Ausführung, dann Schluss.', hi: Math.max(6, lim * 4) + (sets >= 4 ? 3 : 2) });
    }
    const lightMi = p.deload || p.test;
    mi = S(2, 'mi', 'skill', 'Skill Day + Capacity erhalten', 'Technik frisch üben, aerobe Basis mit kleiner Dosis halten', [3, 5], [
      warm(15),
      hs(),
      oap(lightMi ? 5 : 8, lightMi ? '2 lockere Sätze pro Seite.' : 'Frisch am Anfang: der Hauptreiz der Woche für dieses Ziel.'),
      tech(lightMi ? 25 : late ? 35 : 30),
      fl(lightMi ? 5 : 6, lightMi ? '2 Sätze.' : '3 Sätze der aktuellen Stufe.'),
      (i % 2 === 0) ? circuits(lightMi ? 6 : [8, 10], { lines: ['Erhaltungsdosis: etwa ein Drittel bis die Hälfte des Malta-Volumens genügt.'] }) : arc(2, lightMi ? 6 : 8, { lines: ['Erhaltungsdosis der aeroben Basis.'] }),
      cool(late && !lightMi ? 12 : 10)
    ], { low: 'Nur 30 min lockere Technik, Capacity-Teil streichen.' });
    return {
      label: p.test ? 'Test & Taper' : p.deload ? 'Deload' : (st === 0 && !two ? 'Übergang: Intensität schrittweise rauf' : 'Aufbau ' + (st + 1)),
      deload: !!p.deload, test: !!p.test, sessions: [mo, mi, fr].concat(restDays(false))
    };
  }

  // =====================================================================
  // PHASE 3 + 6 — Power (& Power Endurance)
  // =====================================================================
  function powerWeek(i, n, o) {
    const p = pattern(n)[i], st = p.step, pe = !!o.pe, light = !!p.deload, test = !!p.test;
    // Langer zweiter Block (ab 7 Wochen): erste Hälfte Kontaktkraft und Limit-Züge, nach dem Deload Power Endurance
    const split = pe && n >= 7, peFri = pe && (!split || st >= 3), ps = split ? st - 3 : st;
    const campusOk = st >= (pe ? 0 : 2);
    const mo = S(0, 'mo', 'power', 'Power + Kraft erhalten', 'Kraft in schnelle Bewegung umsetzen – wenige, explosive Versuche', light ? [5, 6] : test ? [6, 8] : [7, 9], [
      warm(22, ['Aufwärm-Leiter an der Leiste, dann 2–3 dynamische Züge an guten Griffen.']),
      hangs(2, { hold: true, lines: ['Erhaltungsdosis mit aktueller Last – dient hier auch als Aktivierung.'] }),
      test
        ? str('Power-Check', 20, ['3 Benchmark-Züge oder -Boulder aus Woche 1 wiederholen: höher, kontrollierter, weniger Versuche?', 'Maximal 8 Versuche insgesamt, volle Pausen (3–5 min).'], undefined, undefined, [180, 300])
        : light
        ? board('Lockere dynamische Boulder', 20, ['{n} dynamische Boulder am Flash-Level ({g:flash}), RPE 6. Schnell, aber entspannt.'], { ex: EX.flash, rest: [120, 180], n: [4, 5] })
        : campusOk
          ? str('Campus / explosive Züge', 25, [`${pick([4, 5, 6, 6], st - (pe ? 0 : 2))} Sätze Ladders (z. B. 1-3-5) an großen Sprossen, 2–3 min Pause.`, 'Nur wenn Finger am Morgen 0–1/10, kein PIP-Signal in der Vorwoche und dynamische Züge an Leisten schmerzfrei sind – sonst dynamische Board-Boulder an guten Griffen.', 'Jeder Satz maximal schnell. Sobald die Geschwindigkeit fällt: Ende.'], EX.campus, setT('Campus-Ladders', pick([4, 5, 6, 6], st - (pe ? 0 : 2)), '1 Ladder', 150))
          : str('Explosive Pull-ups + dynamische Boulder', 25, ['4 × 3 explosive Pull-ups (so hoch wie möglich), 2 min Pause.', '6–8 Versuche an weiten, dynamischen Board-Zügen mit guten Griffen. Volle Pause (3–5 min).'], EX.explosive, setT('Explosive Pull-ups', 4, '3 Klimmzüge', 120), [180, 300]),
      fl(8, '3 Sätze der aktuellen Stufe.'),
      anta(8)
    ], { low: 'Hangs 2 Sätze + 4 dynamische Boulder am Flash-Level ({g:flash}), kein Campus.', hi: light ? 2 : 8 });
    const mi = S(2, 'mi', 'skill', 'Skill Day: Dynamik & Timing', 'Koordination und Momentum frisch üben', [3, 5], [
      warm(15),
      hs(),
      oap(light || test ? 5 : 8, light || test ? '2 lockere Sätze pro Seite.' : 'Frisch am Anfang. In dieser Phase 1× pro Woche – die explosiven Züge am Montag zählen mit.'),
      tech(light || test ? 25 : 35, ['Dynamische und koordinative Bewegungen an leichten Bouldern: Timing, Hüftimpuls, Deadpoint.', 'Ein Prozessziel wählen, filmen, nach jedem Go eine Sache anpassen.']),
      fl(5, '2–3 Sätze.'),
      (i % 2 === 0) ? circuits(light || test ? 6 : 8, { lines: ['Erhaltungsdosis der aeroben Basis.'] }) : info('Kein Capacity-Teil', ['Diese Woche bleibt der Mittwoch reine Technik.']),
      cool(12)
    ], { low: '30 min lockere Technik.' });
    const fr = test
      ? S(4, 'fr', 'test', 'Benchmark-Session', 'Boulder aus Woche 1 wiederholen und vergleichen', [7, 8], [
        warm(24),
        board('Benchmark-Vergleich', 40, ['2–3 Boulder aus den ersten Wochen wiederholen: weniger Versuche? Kontrollierter?', 'Danach 2 neue Boulder am Flash-Level ({g:flash}). Kein Limit-Projektieren.'], { rest: [180, 240, 300], ex: EX.bench, n: [4, 5] }),
        anta(), cool(6)
      ], { hi: 8 })
      : peFri
      ? S(4, 'fr', 'pe', 'Lange Boulder & Linkups', 'Kraft wiederholt abrufen – Qualität bleibt der Maßstab', light ? [5, 6] : [7, 9], [
        warm(22),
        light
          ? board('Moderate längere Boulder', 25, ['{n} Boulder mit 8–12 Zügen am Flash-Level ({g:flash}).'], { ex: EX.flash, rest: [180], n: 4 })
          : ps < 2
            ? board('Lange Boulder', 45, ['{n} Boulder mit 6–12 Zügen ({g:near}) bei RPE 8, je 2–3 Versuche, 4–5 min Pause.', 'Oder Linkups: Boulder A direkt in Boulder B.'], { ex: EX.long, rest: [240, 300], n: [4, 5] })
            : board('Boulder Triples', 45, ['{n} Sätze: denselben fordernden Boulder ({g:flash} bis {g:near}) 3 × klettern, 90 s zwischen den Gos, 6–8 min Satzpause.', 'Pump bis 6–7/10 ist hier okay – aber kein Versuch mit schlechter Technik.'], { ex: EX.triples, tm: (n) => ({ label: 'Boulder Triples', prep: 0, work: 0, task: 'klettern', doneLabel: 'Go fertig', rest: 90, reps: 3, sets: n, setRest: 420, showSets: true, repName: 'Go', repLabel: 'Gos', workName: 'Klettern' }), rest: [90, 360, 480], n: pick([3, 3, 4, 4], ps - 2), unit: 'Sätze' }),
        anta(), cool(6)
      ], { low: '3 längere Boulder am Flash-Level ({g:flash}), lange Pausen.', hi: light ? 0 : 10 })
      : S(4, 'fr', 'limit', 'Limit Boulder: weite Züge & Kontaktkraft', 'Harte Einzelzüge mit vollem Einsatz', light ? [5, 6] : [8, 9], [
        warm(24),
        light
          ? board('Moderates Board-Bouldern', 25, ['{n} Boulder am Flash-Level ({g:flash}), RPE 6.'], { ex: EX.flash, rest: [120, 180], n: 5 })
          : board('Limit Bouldern', 50, ['{n} Boulder mit 3–6 Zügen, je 3–5 Versuche, RPE 8–10.', 'Zielgrad: {g:limit}.', 'Schwerpunkt: weite, schnelle Züge und Griffe, die du im Flug treffen musst.', 'Zusätzlich 1 Boulder als echter Flash-Versuch: lesen, visualisieren, ein Go.', 'Pause mindestens 1 min pro gekletterten Zug.'], { n: pick([3, 3, 4, 4], st) }),
        anta(), cool(6)
      ], { low: '5 Boulder am Flash-Level ({g:flash}), sauber und schnell.', hi: light ? 0 : 14 });
    return { label: p.test ? 'Power-Check & Taper' : p.deload ? 'Deload' : 'Aufbau ' + (st + 1), deload: !!p.deload, test: !!p.test, sessions: [mo, mi, fr].concat(restDays(false)) };
  }

  // =====================================================================
  // PHASE 4 / 7 / 8 — Performance, Spezifität, Taper
  // =====================================================================
  const primer = (title) => S(0, 'mo', 'primer', title || 'Primer', 'Kurz, scharf, frisch rausgehen', [5, 6], [
    warm(20),
    hangs(2, { hold: true, lines: ['Aktuelle Last, sauber. Kein Zusatzsatz.'] }),
    board('Wenige harte, bekannte Züge', 20, ['{n} harte, aber bekannte Boulder ({g:near}), je 1–2 Versuche.', 'Nach 45–60 min ist Schluss – du sollst dich danach besser fühlen als davor.'], { rest: [180, 240], n: [3, 4] }),
    cool(8)
  ], { low: 'Nur Aufwärmen + 2 Hangs + 2 Boulder.', hi: 6 });
  const perfDay = (title, lines, kind, rpe, focus) => S(5, 'sa', kind || 'perf', title, focus || 'Leistung abrufen – wenige Versuche mit voller Absicht', rpe || [8, 9], [
    info('Vorher festlegen', ['1–2 Prozessziele (z. B. „ruhig durch die Crux atmen“).', 'Versuchs-Limit und Endpunkt: Was beendet die Session?']),
    warm(30, ['Am Fels: Schultern, Hüfte, Finger progressiv – erst große Griffe, dann Einzelzüge des Projekts.']),
    board('Versuche', 90, lines.concat(['Zielgrad: {g:limit}.', 'Rahmen: {n} ernsthafte Versuche mit vollen Pausen – die Zahl trägst du danach ein.']), { rest: [300, 480, 600], n: [5, 8], unit: 'Versuche' }),
    info('Nachher (5 min)', ['Was hat sich verbessert? Was habe ich gelernt? Warum ist das wichtig?', 'Fehler als Daten: Technik – was löste sich zuerst? Physis – was ermüdete zuerst? Kopf – wo zögerte ich?'])
  ], { low: 'Tag in einen Erkundungstag verwandeln: Züge ausbouldern, Beta filmen, keine Durchstiegsversuche.', hi: 12, movable: true });

  function springWeek(i, n) {
    if (n === 1) {   // nur eine Woche: Standort testen, dann direkt weiter trainieren
      return {
        label: 'Test-Woche', test: true, note: 'Was hat dich begrenzt – Finger, Zugkraft, Technik oder Kopf? Das legt den Schwerpunkt für den zweiten Kraftblock fest.', sessions: [
          primer(),
          S(2, 'mi', 'skill', 'Skill & Mobility leicht', 'Beweglich und scharf bleiben', [3, 4], [warm(12), tech(30), oap(6, 'Erhalt: 2 Sätze pro Seite.'), fl(5, 'Erhalt: 2 Sätze.'), cool(15)], { core: false, optional: true, low: 'Nur Mobility.' }),
          perfDay('Test-Tag (Fels oder Halle)', ['2–3 Boulder am oder knapp über deinem Limit auswählen. 5–8 Qualitätsversuche insgesamt, 5–10 min Pause dazwischen.', 'Kein Fels in Reichweite? Send-Session am Board oder an neu geschraubten Bouldern in der Halle – der Test funktioniert dort genauso.', 'Danach auswerten und die Standortbestimmung im Fortschritt-Tab eintragen.'])
        ].concat(restDays(true))
      };
    }
    if (i === n - 1) {
      const easy = (dow, key) => S(dow, key, 'skill', 'Lockeres Bewegen', 'Erholen und auswerten', [4, 5], [warm(12), tech(45, ['Klettern, was Spaß macht – 3+ Grade unter dem Limit.', 'Mobility-Tests wiederholen und eintragen.']), cool(12)], { low: 'Spaziergang und Mobility.' });
      return { label: 'Übergang & Auswertung', deload: true, sessions: [easy(0, 'mo'), easy(2, 'mi'), easy(4, 'fr')].concat(restDays(false)), note: 'Was hat dich am Fels wirklich limitiert? Das legt den Schwerpunkt für Strength II fest.' };
    }
    return {
      label: 'Performance-Fenster ' + (i + 1), sessions: [
        primer(),
        S(2, 'mi', 'skill', 'Skill & Mobility leicht', 'Beweglich und scharf bleiben', [3, 4], [warm(12), tech(30), oap(6, 'Erhalt: 2 Sätze pro Seite.'), fl(5, 'Erhalt: 2 Sätze.'), cool(15)], { core: false, optional: true, low: 'Nur Mobility.' }),
        perfDay('Performance Day (Fels oder Halle)', ['1–2 Projekte auswählen. 5–8 Qualitätsversuche insgesamt, 5–10 min Pause dazwischen.', 'Kein Fels in Reichweite? Send-Session an neu geschraubten Bouldern in der Halle.'])
      ].concat(restDays(true))
    };
  }
  function specWeek(i, n) {
    const last = i === n - 1;
    return {
      label: last ? 'Spezifität – Volumen sinkt' : 'Spezifität ' + (i + 1), sessions: [
        S(0, 'mo', 'sim', 'Kraft erhalten + Simulation', 'Projektanforderungen nachbauen', [7, 8], [
          warm(22),
          hangs(last ? 2 : 3, { hold: true, lines: ['Erhaltungsdosis. Grifftyp des Projekts bevorzugen.'] }),
          board('Projekt-Simulatoren', 40, ['{n} Nachbauten der Schlüsselstellen (Winkel, Grifftyp, Zugweite) an Spraywall oder Board.', 'Je 3–5 Versuche, volle Pause. Dann 1–2 Links unter leichter Vorermüdung.'], { rest: [240, 300], n: [2, 3] }),
          anta(8)
        ], { low: '2 Hangs + 1 Simulator, 3 Versuche.', hi: 12 }),
        S(2, 'mi', 'skill', 'Fels-Technik & Mobility', 'Kleine Tritte, Körperposition, Visualisierung', [3, 4], [warm(12), tech(30, ['Präzision auf kleinen Tritten, Körperspannung bei weiten Zügen.', 'Projekt-Beta im Kopf durchgehen – Zug für Zug, inklusive Atmung.']), oap(6, 'Erhalt: 2 Sätze pro Seite.'), fl(5, 'Erhalt: 2 Sätze.'), cool(15)], { core: false, optional: true, low: 'Nur Mobility + 5 min Visualisierung.' }),
        perfDay('Fels: Projekt ausbouldern', ['Alle Einzelzüge lösen, Beta filmen, Links von oben nach unten aufbauen.', 'Bedingungen, Haut und Pad-Positionen notieren. Kein Fels? Simulationstag in der Halle.'], 'outdoor', i === 0 ? [7, 8] : [8, 9], i === 0 ? 'Erkunden statt durchsteigen – Züge lösen, Beta sammeln' : 'Züge verbinden, Links aufbauen')
      ].concat(restDays(true))
    };
  }
  function taperWeek(i) {
    return {
      label: i === 0 ? 'Taper: Volumen −40–50 %' : 'Performance-Fenster ' + i, deload: i === 0, sessions: [
        primer(i === 0 ? 'Primer (Taper)' : 'Primer'),
        S(2, 'mi', 'mobility', 'Mobility + Visualisierung', 'Frisch bleiben, Haut pflegen', [2, 3], [{ t: 'mob', title: 'Mobility', min: 20, routine: RT.full, lines: ['Locker. Danach 5–10 min das Projekt visualisieren.'] }], { core: false, optional: true }),
        i === 0
          ? S(5, 'sa', 'outdoor', 'Leichter Felstag', 'Bewegen, Haut schonen, das Projekt nur anfassen', [6, 7], [warm(30), board('Lockere Züge am Fels', 60, ['Leichte Boulder und 2–3 Einzelzüge des Projekts – keine Durchstiegsversuche.', 'Früh aufhören. Die Form kommt durch die Ruhe, nicht durch diesen Tag.'], { rest: [300], n: [4, 6] })], { low: 'Ruhetag.', hi: 4, movable: true })
          : perfDay('Projekt-Tag: 8A', ['Aufwärmprotokoll wie geübt. 5–8 Qualitätsversuche, 8–10 min Pause.', 'Haut und Bedingungen entscheiden mit – ein abgebrochener Tag ist ein gewonnener nächster Tag.'], 'perf')
      ]   // Ruhetage bleiben auch im Taper frei
    };
  }

  // ---------- Phasen ----------
  const PHASES = [
    { id: 'malta', name: 'Malta Capacity / Base', short: 'Capacity', type: 'cap', weeks: 8, where: 'Malta · Tension Board 2',
      goal: 'Aerobe Unterarmkapazität und wiederholbare submaximale Belastung aufbauen, Maxkraft nur erhalten.',
      points: ['3 Einheiten pro Woche: Mo Submax Circuits, Mi ARC + Technik, Fr Board + Long Circuits', 'Erst Umfang steigern, nicht gleichzeitig Schwierigkeit und Spitzenlast', 'Finger: Max Hangs bleiben, solange sie schmerzfrei sind. Explosive Belastung kommt stufenweise zurück – schnelle Block-Züge Mo und ab Woche 4 auch Fr, Schmerz höchstens 2/10', 'Pro Übung steigt pro Woche nur eine Größe: bei den Hängern die Last (Sätze bleiben), bei Circuits und ARC der Umfang (Grad bleibt)', 'Reha-Leiter über 8 Wochen, jede Stufe mit steigender Last: Haltezüge 30 s / 30 s (Mi) → Ruderzüge am Block, erst ruhig, dann schnell (Mo, ab Woche 4 auch Fr) → Rekrutierungszüge (Mi, Woche 2–4 auch Fr) → ab Woche 5 Blockzüge mit Gewicht (Fr)', 'Haltezüge, Ruderzüge, Blockzüge und Max Hangs haben ein Gewichts-Log mit Steigerungsvorschlag; die Rekrutierungszüge steigen über die Anstrengung (6–7 → 8)', 'Kein fester Deload: Die Last liegt unter deinem gewohnten Pensum, und die App kürzt bei Warnsignalen von selbst. Woche 8 Taper + Benchmark gegen Woche 1', 'Nebenziele in kleinen Dosen: One-Arm-Pull-up (Mo, Fr), Front Lever (Mi, Fr), Handstand (Mi), Pancake und Spagat am Ende der drei Trainingstage'],
      not: ['Kein Springen, kein Nachschnappen und kein voller Aufsteller an kleinen Griffen, solange Mittel- oder Ringfinger dabei schmerzen', 'Keine 7:3-Repeaters, keine Density Hangs', 'Keine maximalen Weighted Pull-ups – die One-Arm-Stufen bleiben bei RPE 7–8 und wenigen Sätzen', 'Keine regelmäßigen Limit-Sessions, kein Campus, kein Pump 8–9/10'],
      themes: ['foundations', 'slab', 'tension'], week: maltaWeek },
    { id: 'strength1', name: 'Max Strength & Recruitment', short: 'Maxkraft', type: 'str', weeks: 12, where: 'Ravensburg · Kilterboard, Hangboard + Gewichte',
      goal: 'Finger- und Zugkraft kontrolliert aufbauen. Aerobes Volumen sinkt auf Erhaltungsdosis, schwere Fingerlast steigt schrittweise.',
      points: ['Mo Hangboard + Weighted Pull-ups (kontrollierte Last), Fr zweite Max-Hang-Einheit + Kilter Limit, Mi Skill Day', 'Kilter immer im selben Winkel (40°), damit die Grade von Woche zu Woche vergleichbar bleiben', 'Zwei harte Fingertage mit 3–4 Tagen Abstand – eine Hauptanpassung pro Session', 'Pro Übung steigt pro Woche nur eine Größe: Last oder Umfang. In Wochen mit mehr Sätzen, längeren Hängern oder neuem Schema bleibt die Last gleich', 'Grip-Rotation: Half Crimp + Open Hand, ab Woche 5 im Wechsel auch volle Leiste und Löcher (dosiert, nur schmerzfrei); am Board Leiste/Pinch/Sloper mischen', 'Woche 4 und 8 Deload, Woche 12 Test', 'Zwölf Wochen, weil Sehnen und Ringbänder langsamer nachziehen als die Kraft', 'Nebenziele: One-Arm-Pull-up und Front Lever am Mittwoch frisch, Handstand am Mittwoch, Pancake und Spagat am Ende der drei Trainingstage'],
      not: ['Keine Pump-Circuits nach Max Hangs', 'Kein Campus in dieser Phase', 'Keine Laststeigerung in zwei Wochen hintereinander, wenn die Finger reagieren'],
      themes: ['tension', 'tactics', 'foundations'], week: (i, n) => strengthWeek(i, n, { board: 'Kilter' }) },
    { id: 'power1', name: 'Power & Contact Strength', short: 'Power', type: 'pow', weeks: 4, flex: true, where: 'Ort offen · Board, Campusboard',
      goal: 'Kraft in schnelle, weite Züge umsetzen. Eine Max-Hang-Erhaltungsdosis pro Woche bleibt.',
      points: ['Vier Wochen: Power baut sich schnell auf und belastet die Finger am stärksten', 'Mo Power (explosive Züge, in Woche 3 Campus nur bei ruhigen Fingern)', 'Fr Limit Boulder mit weiten Zügen und Flash-Versuch', 'Mi Skill Day: Dynamik, Timing, Koordination'],
      not: ['Kein Campus bei Fingersignalen', 'Keine Marathon-Sessions – Power braucht Frische'],
      themes: ['dynamic', 'mental', 'tension'], week: (i, n) => powerWeek(i, n, {}) },
    { id: 'spring', name: 'Test-Woche', short: 'Test', type: 'perf', weeks: 1, flex: true, where: 'Ort offen · Fels oder Halle',
      goal: 'Eine Woche Standortbestimmung nach dem ersten Kraft- und Power-Block: Kraft an harten Bouldern abrufen und sehen, was begrenzt. Danach geht es direkt mit Training weiter.',
      points: ['Mo kurzer Primer, Sa Test-Tag (verschiebbar) – am Fels, wenn es passt, sonst am Board oder in der Halle', 'Wenige Versuche mit voller Absicht, klare Endpunkte', 'Danach Standortbestimmung eintragen: Sie zeigt, woran der zweite Kraftblock arbeiten soll'],
      not: ['Kein zusätzliches Training „weil es gut läuft“', 'Kein Projektieren bis die Haut durch ist'],
      themes: ['tactics', 'outdoor', 'mental'], week: springWeek },
    { id: 'strength2', name: 'Strength II', short: 'Maxkraft II', type: 'str', weeks: 11, flex: true, where: 'Ort offen, ab Juli Ravensburg · Board, Hangboard + Gewichte',
      goal: 'Zweiter Kraftblock auf höherem Niveau – gezielt an den Schwächen, die die Test-Woche gezeigt hat.',
      points: ['Elf Wochen mit acht Aufbauwochen: Die Zeit des gekürzten Frühjahrsblocks steckt hier, weil Fingerkraft dein Engpass ist', 'Max Hangs 4–5 Sätze, 7–10 s, plus zweiter Grifftyp im Wechsel: Pinch-Block, volle Leiste, Löcher', 'Pro Übung steigt pro Woche nur eine Größe: In Wochen mit mehr Sätzen, längeren Hängern oder neuem Schema bleibt die Last gleich', 'Weighted Pull-ups schwerer und kürzer', 'Fr Limit Boulder mit einem Anti-Style-Boulder pro Session'],
      not: ['Kein Campus', 'Keine Pump-Einheiten'],
      themes: ['tension', 'foundations', 'slab'], week: (i, n) => strengthWeek(i, n, { board: 'Board', second: true, grip: 'Pinch', gripTitle: 'Pinch-Block Lifts' }) },
    { id: 'power2', name: 'Power & Power Endurance', short: 'Power / PE', type: 'pow', weeks: 8, flex: true, where: 'Ravensburg · Kilterboard, Campusboard',
      goal: 'Die aufgebaute Kraft in schnelle, harte Züge umsetzen und sie dann wiederholt über längere Boulder abrufen. Rhythmus, Snap und Flow entstehen hier.',
      points: ['Acht Wochen in zwei Hälften, dazwischen ein Deload', 'Woche 1–3 Kontaktkraft: Mo Power (Campus / explosive Züge) + Hang-Erhalt, Fr Limit Boulder mit weiten, schnellen Zügen', 'Woche 5–7 Power Endurance: Mo Power bleibt, Fr lange Boulder (6–12 Züge), Linkups, dann Boulder Triples', 'Mi Skill Day: Taktik, Pacing, Flash-Strategie', 'Woche 8 Power-Check – danach beginnt die Projekt-Vorbereitung'],
      not: ['Kein Versuch mit schlechter Technik – Qualität bleibt der Maßstab'],
      themes: ['dynamic', 'tactics', 'mental'], week: (i, n) => powerWeek(i, n, { pe: true }) },
    { id: 'spec', name: 'Spezifität & Simulation', short: 'Spezifisch', type: 'perf', weeks: 4, flex: true, where: 'Ravensburg · Kilterboard + Projektgebiet',
      goal: 'Rohe Kraft in Projekt-Flow übersetzen: Anforderungen des 8A-Projekts nachbauen und am Fels ausbouldern.',
      points: ['Mo Kraft erhalten + Projekt-Simulatoren', 'Sa Felstag: Züge lösen, Beta filmen, Links aufbauen', 'Du jagst keine Anpassungen mehr – du übst Performance'],
      not: ['Keine neuen Trainingsreize', 'Kein hohes Volumen'],
      themes: ['outdoor', 'tactics', 'mental'], week: specWeek },
    { id: 'taper', name: 'Taper & Perform', short: '8A', type: 'perf', weeks: 5, flex: true, where: 'Projektgebiet',
      goal: 'Frisch und gefährlich auftauchen. Weniger Einheiten, mehr Ruhe, beste Felsqualität. Das Performance-Fenster liegt im November.',
      points: ['Mo kurzer Primer, Mi Mobility + Visualisierung', 'Sa Projekt-Tag mit festem Versuchsplan', 'Haut, Schlaf und Bedingungen haben Priorität'],
      not: ['Nichts Neues ausprobieren', 'Kein „Tank leeren“'],
      themes: ['mental', 'outdoor', 'tactics'], week: taperWeek }
  ];

  // ---------- Einheiten auf die Zieldauer ausbauen ----------
  // Du bist rund zwei Stunden im Gym; reine Trainingszeit etwa 100 Minuten. Fehlende Zeit wird gefüllt mit dem, was
  // am meisten bringt und die Finger am wenigsten kostet: Technik zuerst (frisch), dann Rumpf/Antagonisten,
  // Mobility am Ende (warm), zuletzt etwas leichtes Klettern. Deload-, Test- und Performance-Einheiten bleiben kurz.
  const TARGET_MIN = 100;
  const NO_FILL = { mobility: 1, primer: 1, perf: 1, outdoor: 1, test: 1 };
  const coreB = (min) => ({ t: 'acc', title: 'Rumpf & Körperspannung', min, lines: ['3 Runden: 8–10 × hängendes Bein- oder Knieheben, 20–30 s Hollow Body, 8 × Seitstütz mit Hüftheben pro Seite. 60 s Pause nach jeder Runde.', 'Kontrolliert, 2–3 Wiederholungen Reserve. Körperspannung ist an steilen Boards dein Hebel.'],
    timer: { label: 'Rumpf & Körperspannung', prep: 0, reps: 3, rest: 60, repName: 'Runde', repLabel: 'Runden', parts: [{ n: 'Bein- oder Knieheben', d: 0, task: '8–10 × heben' }, { n: 'Hollow Body', d: 25 }, { n: 'Seitstütz links', d: 0, task: '8 × Hüfte heben' }, { n: 'Seitstütz rechts', d: 0, task: '8 × Hüfte heben' }] } });
  const easyB = (min) => ({ t: 'cap', title: 'Leichtes Klettern zum Schluss', min, count: { n: Math.max(3, Math.round(min / 2.5)), unit: 'Boulder' }, lines: [`Etwa ${Math.max(3, Math.round(min / 2.5))} leichte Boulder, Grad {g:circ}, ohne Pump.`, 'Jeder Boulder mit einer Aufgabe: leise Tritte, Hüfte an die Wand oder der Fokus aus dem Prinzip der Woche.'], re: (f) => easyB(Math.max(6, Math.round(min * Math.min(1, f)))) });
  const antaShort = () => ({ t: 'acc', title: 'Antagonisten & Schulter', min: 6, ex: EX.antagonist, lines: ['Kurzversion: 2 Sätze Push-ups oder Dips, 2 Sätze Außenrotation mit Band.', 'Locker, 2–3 Wiederholungen in Reserve, im Wechsel mit 30–60 s Pause. Hält Schultern und Ellbogen im Gleichgewicht zum vielen Ziehen.'], rest: [30, 60] });
  function ensureAnta(sessions) {
    const ok = sessions.filter(s => !s.optional && !NO_FILL[s.kind]);
    const lack = ok.filter(s => !s.blocks.some(b => b.t === 'acc')).sort((a, b) => a.min - b.min);
    for (let need = 2 - (ok.length - lack.length); need > 0 && lack.length; need--) {
      const s = lack.shift(), m = s.blocks.map(b => b.t === 'mob').lastIndexOf(true), f = s.blocks.findIndex(b => b.t === 'flex');
      s.blocks.splice(m >= 0 ? m : f >= 0 ? f : s.blocks.length, 0, antaShort());
      s.min = s.blocks.reduce((a, b) => a + (b.min || 0), 0);
    }
  }
  function fillTo(s, target) {
    if (NO_FILL[s.kind] || s.optional) return;
    const total = () => s.blocks.reduce((a, b) => a + (b.min || 0), 0);
    let g = target - total(); if (g < 8) return;
    const end = () => { const k = s.blocks.map(b => b.t === 'mob').lastIndexOf(true); if (k >= 0) return k; const f = s.blocks.findIndex(b => b.t === 'flex'); return f >= 0 ? f : s.blocks.length; };   // vor dem Cooldown bzw. vor dem Dehnblock
    // 1) Technik: gleich nach dem Aufwärmen, solange du frisch bist
    if (!s.blocks.some(b => b.t === 'tech')) {
      const m = g >= 35 ? 20 : g >= 22 ? 15 : g >= 12 ? 12 : 10;
      const k = Math.max(s.blocks.findIndex(b => b.t === 'prin'), s.blocks.findIndex(b => b.t === 'warmup'));
      s.blocks.splice(k + 1, 0, tech(m));
      g -= m;
    }
    // 2) Antagonisten bzw. Rumpf – was in der Einheit noch fehlt
    if (g >= 8) {
      const hasAnta = s.blocks.some(b => b.t === 'acc'), hasCore = s.blocks.some(b => b.goal === 'front-lever');
      const add = !hasAnta ? anta(g >= 14 ? 10 : 8) : !hasCore ? coreB(g >= 14 ? 10 : 8) : null;
      if (add) { s.blocks.splice(end(), 0, add); g -= add.min; }
    }
    // 3) Rest: etwas leichtes Klettern mit Aufgabe. (Dehnen kommt als eigener Block obendrauf, siehe addFlex.)
    if (g >= 8) { const m = Math.min(15, g); s.blocks.splice(end(), 0, easyB(m)); g -= m; }
    s.min = total();
  }

  // ---------- Dehnblock am Ende jeder Trainingseinheit ----------
  // Ziel: voller Pancake und Mittelspagat. Der Block kommt zusätzlich zur Einheit (min: 0, eigene Zeit in xmin),
  // damit er weder die Trainingslast noch die Anpassung des Umfangs verfälscht. Inhalt: js/flex.js, sortiert nach Engpass.
  // Montag Schwerpunkt Pancake, Mittwoch Mittelspagat, Freitag beides; Entlastungs-, Test- und Taper-Wochen: leichte Version.
  const FLEX_MODE = { mo: 'pancake', mi: 'split', fr: 'both' };
  const flexB = (mode) => ({ t: 'flex', title: mode === 'light' ? 'Dehnen leicht: Pancake & Mittelspagat' : 'Dehnen: Pancake & Mittelspagat', min: 0, xmin: mode === 'light' ? 10 : 27, flex: mode, lines: [] });
  function addFlex(s, light) {
    if (NO_FILL[s.kind] || s.blocks.some(b => b.t === 'flex')) return;
    // Statt der Cooldown-Mobility-Routine kommt am Ende der Dehnblock (Pancake & Mittelspagat)
    s.blocks = s.blocks.filter(b => !(b.t === 'mob' && b.routine === RT.cooldown));
    s.blocks.push(flexB(light ? 'light' : FLEX_MODE[s.key] || 'both'));
    s.min = s.blocks.reduce((a, b) => a + (b.min || 0), 0);
  }

  // ---------- Zeitliche Auflösung ----------
  let cache = null;
  function layout() {
    const ps = Store.s.profile.planStart, ov = Store.s.profile.phaseWeeks || {};
    const sig = ps + JSON.stringify(ov);
    if (cache && cache.sig === sig) return cache.list;
    let start = D.monday(ps);
    const list = PHASES.map((p, idx) => {
      const weeks = Math.max(p.id === 'spring' ? 1 : 2, Math.min(16, ov[p.id] || p.weeks));
      const o = Object.assign({}, p, { idx, weeks, start, end: D.add(start, weeks * 7 - 1) });
      start = D.add(start, weeks * 7);
      return o;
    });
    cache = { sig, list };
    weekCache = {};
    return list;
  }
  let weekCache = {};
  function weekAt(date) {
    const list = layout();
    const mon = D.monday(date);
    if (weekCache[mon] !== undefined) return weekCache[mon];
    const ph = list.find(p => mon >= p.start && mon <= p.end);
    let res = null;
    if (ph) {
      const i = Math.round(D.diff(mon, ph.start) / 7);
      const w = ph.week(i, ph.weeks);
      w.sessions.forEach(s => {
        const wb = s.blocks.find(b => b.t === 'warmup'); if (wb && wb.extra) warmDetail(s, wb);
        if (!s.optional) addFlex(s, !!(w.deload || w.test));
        if (!w.deload && !w.test) fillTo(s, TARGET_MIN);
        s.planId = ph.id + '-w' + (i + 1) + '-' + s.key;
        s.baseDate = D.add(mon, s.dow);
        s.phaseId = ph.id;
        // Harte Fingerbelastungen, wo die Einheit keine eigene Zahl nennt: schwere Sätze am Griff (Ziel-RPE ab 7), so wie das Log sie zählt
        if (s.hi == null) s.hi = s.blocks.reduce((a, b) => a + (b.hang && !b.hang.lift && b.hang.grip !== 'Weighted Pull-up' && (b.hang.target || 0) >= 7 ? (b.hang.sets || 1) : 0), 0);
      });
      if (!w.deload && !w.test) ensureAnta(w.sessions);
      res = { phase: ph, i, n: i + 1, monday: mon, week: w };
    }
    weekCache[mon] = res;
    return res;
  }
  const dateOf = (s) => Store.s.moves[s.planId] || s.baseDate;
  // Geplante Einheiten an einem Datum (inkl. verschobener)
  function plannedOn(date) {
    const out = [];
    [-7, 0, 7].forEach(off => {
      const w = weekAt(D.add(date, off));
      if (w) w.week.sessions.forEach(s => { if (dateOf(s) === date) out.push(s); });
    });
    return out;
  }
  // Zu dicht beieinander? Nach einer verschobenen oder später gemachten Einheit rutschen die folgenden so weit nach hinten, dass
  // zwischen zwei Einheiten wieder ein freier Tag liegt – bis der Plan von selbst passt. Gibt nur den Vorschlag zurück, ändert nichts.
  function catchUp() {
    const st = Store.s, today = D.today(), dr = st.draft && st.draft.planId ? st.draft : null, list = [], out = [];
    const dates = st.sessions.filter(x => x.planId && x.kind !== 'mobility' && x.date <= today).map(x => x.date);
    if (dr) dates.push(dr.date);
    let prev = dates.sort().pop() || null, back = null;
    for (let k = -1; k <= 10; k++) {
      const w = weekAt(D.add(today, 7 * k)); if (!w) continue;
      w.week.sessions.forEach(s => { if (!s.optional && s.kind !== 'mobility' && !st.skips[s.planId] && !(dr && dr.planId === s.planId) && !Store.sessionForPlan(s.planId) && dateOf(s) >= D.add(today, -4)) list.push(s); });
    }
    list.sort((a, b) => dateOf(a) !== dateOf(b) ? (dateOf(a) < dateOf(b) ? -1 : 1) : (a.baseDate < b.baseDate ? -1 : 1));
    for (const s of list) {
      const from = dateOf(s), need = prev ? D.add(prev, 2) : from;
      if (from >= need) { if (out.length) { back = from; break; } if (from >= today) prev = from; continue; }   // passt; verpasste Tage ohne Nachbarn stehen unter „Noch nicht eingetragen“
      const to = need > today ? need : today;
      if (D.diff(to, s.baseDate) > 6) return null;            // mehr als 6 Tage Rückstand holt man nicht durch Schieben auf
      out.push({ s, from, to }); prev = to;
    }
    return out.length ? { list: out, back, key: out[0].s.planId + '@' + out[0].from } : null;
  }
  function findPlan(planId) {
    const list = layout();
    const ph = list.find(p => planId.indexOf(p.id + '-w') === 0); if (!ph) return null;
    const m = planId.slice(ph.id.length).match(/^-w(\d+)-(.+)$/); if (!m) return null;
    const w = weekAt(D.add(ph.start, (+m[1] - 1) * 7));
    return w ? w.week.sessions.find(s => s.planId === planId) : null;
  }
  // Gleiche Rechnung wie für geloggte Einheiten (Adapt.est): Plan-Minuten × RPE. Eine Einheit nach Plan ist damit nie Extra-Last.
  const plannedLoad = (s) => (s.kind === 'mobility' && !Store.s.settings.mobilityCounts) ? 0 : Math.round(s.min * (s.rpe[0] + s.rpe[1]) / 2);
  function plannedWeekLoad(monday) {
    const w = weekAt(monday); if (!w) return 0;
    return w.week.sessions.filter(s => !s.optional && !Store.s.skips[s.planId]).reduce((a, s) => a + plannedLoad(s), 0);
  }
  const end = () => { const l = layout(); return l[l.length - 1].end; };

  // Session mit Umfang × f (0,5–1,15). Blockreihenfolge und Indizes bleiben gleich.
  function scale(s, f, o) {
    const noHang = !!(o && o.noHang), bf = o && o.bf && Object.keys(o.bf).length ? o.bf : null, same = !f || Math.abs(f - 1) < 0.01;
    if (!s || (same && !noHang && !bf)) return s;
    // Faktor je Block: Gesamtfaktor × eigener Faktor des Blocks (aus Block-RPE oder Fingerlast), begrenzt auf 0,5–1,2 (dieselbe Obergrenze wie für die ganze Einheit)
    const kOf = (i) => { const k = (f || 1) * (bf && bf[i] != null ? bf[i] : 1); return Math.max(0.5, Math.min(1.2, k)); };
    // noHang: Hang-Blöcke fallen ganz aus (aktive Fingerverletzung) – als Hinweis-Block, damit die Reihenfolge gleich bleibt
    const blocks = s.blocks.map((b, i) => noHang && b.t === 'hang'
      ? { t: 'info', title: b.title + ' – heute gestrichen', min: 0, lines: ['Wegen der aktiven Fingerverletzung fällt dieser Block aus. Mach stattdessen den Reha-Block oben.'] }
      : (b.re && Math.abs(kOf(i) - 1) >= 0.01 ? b.re(kOf(i)) : b));
    return Object.assign({}, s, { blocks, min: blocks.reduce((a, b) => a + (b.min || 0), 0), hi: s.hi ? Math.round(s.hi * Math.min(1, f || 1) * (noHang ? 0.5 : 1)) : s.hi, factor: f || 1, base: s });
  }
  // Zählbare Blöcke einer Session: was im Log abgefragt wird.
  const counts = (s) => s.blocks.map((b, i) => b.count ? { i, title: b.title, unit: b.count.unit, plan: Math.round(mid(b.count.n)), range: rng(b.count.n), sec: b.count.sec || 0, t: b.t } : null).filter(Boolean);

  // Ein Log merkt sich die Namen seiner Blöcke (bt). So bleiben Zahlen, RPE und Gewichte dem richtigen Block zugeordnet,
  // auch wenn sich der Plan später ändert und Blöcke ihre Position wechseln. Alte Logs ohne Namen: Position im heutigen Plan.
  const titles = (s) => { const o = {}; s.blocks.forEach((b, i) => { if (b.count || b.log) o[i] = b.title; }); return o; };
  function logIdx(x, title) {
    if (x && x.bt) { const k = Object.keys(x.bt).find(i => x.bt[i] === title); return k == null ? -1 : +k; }
    const pl = x && x.planId ? findPlan(x.planId) : null;
    return pl ? pl.blocks.findIndex(b => b.title === title) : -1;
  }
  window.Plan = { SECOND_HANG, PHASES, KINDS, EX, RT, ROUTINE_GOALS, GOAL_TITLES, titles, logIdx, scale, counts, layout, weekAt, plannedOn, catchUp, findPlan, dateOf, plannedLoad, plannedWeekLoad, end, reset() { cache = null; weekCache = {}; } };
})();
