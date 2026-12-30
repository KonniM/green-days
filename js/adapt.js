/* Green Days — Anpassung an dein tatsächliches Training.
   1) Last schätzen: aus deinen Climbs und Blöcken, nie aus der Uhr – Pausen und Videos gehören zum Bouldern dazu.
   2) Sessions anpassen: Fingerstatus, ACWR, Extra-Sessions, Green-Day-Verlauf und dein übliches Pensum
      ergeben einen Faktor (0,5–1,2) für den Umfang der heutigen Einheit.
   Grundsatz: beim Gesamtumfang zügig steigern, solange Einheiten grün sind; gebremst wird dort, wo das
   Verletzungsrisiko sitzt – bei Fingersignalen und bei zu vielen harten Fingerbelastungen. */
(function () {
  'use strict';
  const S = () => Store.s;
  const mid = (v) => Array.isArray(v) ? (v[0] + v[1]) / 2 : v;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const HARD = { strength: 1, limit: 1, power: 1, sim: 1, perf: 1, outdoor: 1, test: 1, pe: 1, primer: 1 };
  // Startwerte, bis eigene Daten da sind: Minuten pro Climb inkl. Pausen
  const PER_CLIMB = { outdoor: 9, gym: 5, limit: 7, power: 6, strength: 6, submax: 1.5, arc: 3, skill: 4, other: 5 };
  const BASE_MIN = 20; // Aufwärmen bei freien Einheiten

  // ---------- Last schätzen ----------
  // s = (ggf. skalierte) Plan-Session, cnt = { blockIndex: erledigte Anzahl }
  function est(s, cnt) {
    let min = 0, climbs = 0, capSec = 0, rs = 0, rn = 0, plan = 0;
    s.blocks.forEach((b, i) => {
      let r = 1;
      if (b.count) {
        const p = Math.round(mid(b.count.n)), done = cnt && cnt[i] != null ? cnt[i] : p;
        r = p ? done / p : 1; rs += r; rn++;
        if (Store.CLIMB_UNITS[b.count.unit]) { climbs += done; plan += p; }
        if (b.t === 'cap') capSec += done * (b.count.sec || 0);
      }
      min += (b.min || 0) * (b.count ? 0.15 + 0.85 * Math.min(2, r) : 1);
    });
    return { raw: Math.round(min), minutes: Math.round(min), climbs, planClimbs: plan, capMin: Math.round(capSec / 60), ratio: rn ? rs / rn : 1 };
  }
  // Dauer: immer aus dem, was du gemacht hast – die Uhr misst Pausen, Videos und Quatschen mit, und dieselbe Einheit
  // würde je nach Tag mal leichter, mal schwerer zählen als der Plan.
  const duration = (s, cnt) => Object.assign(est(s, cnt), { src: 'e' });
  // Dauer einer geloggten Plan-Einheit neu schätzen: Zählwerte über die gespeicherten Blocknamen zuordnen, nicht über die Position –
  // der Plan kann sich seit dem Eintrag geändert haben. (Block-Faktoren von damals sind nicht gespeichert; es gilt adaptF.)
  function estLog(x) {
    const p = x && x.planId && Plan.findPlan(x.planId); if (!p || !x.counts) return null;
    const s = Plan.scale(p, x.adaptF || 1), cnt = {};
    s.blocks.forEach((b, i) => { if (!b.count) return; const k = Plan.logIdx(x, b.title); if (k >= 0 && x.counts[k] != null) cnt[i] = x.counts[k]; });
    return est(s, cnt).minutes;
  }
  function freeMinutes(kind, climbs) {
    const l = Store.learned('perClimb', kind);
    return Math.round(BASE_MIN + (climbs || 0) * (l ? l.v : (PER_CLIMB[kind] || 5)));
  }
  // Nach dem Speichern: Kalibrierung aktualisieren
  function learnFrom(log, e) {
    if (log.kind === 'mobility') return;
    if (e && e.planClimbs > 0 && log.adaptF != null && !log.adaptT) Store.learn('ratio', log.kind, clamp((e.ratio || 1) * (log.adaptF || 1), 0.4, 1.5));
    if (!log.planId && log.minSrc === 'u' && log.climbs > 0 && log.minutes > BASE_MIN) Store.learn('perClimb', log.kind, clamp((log.minutes - BASE_MIN) / log.climbs, 0.5, 20));
  }

  // ---------- Signale ----------
  function finger(date) {
    const m = S().mornings[date];
    if (m) return { v: m.pain || 0, src: 'Finger heute Morgen' };
    let v = 0, src = '';
    const y = S().mornings[D.add(date, -1)];
    if (y && y.pain > v) { v = y.pain; src = 'Finger gestern Morgen'; }
    S().sessions.forEach(s => { const d = D.diff(date, s.date); if (s.kind !== 'mobility' && d >= 0 && d <= 2 && s.fingerEnd > v) { v = s.fingerEnd; src = 'Finger nach der letzten Session'; } });
    const inj = window.Injury ? Injury.signal(date) : null;
    if (inj && inj.region === 'finger' && inj.pain > v) { v = inj.pain; src = 'Schmerz an der verletzten Stelle'; }
    return { v, src };
  }
  const real = () => S().sessions.filter(s => s.kind !== 'mobility');
  function weekExtra(date) {
    const mon = D.monday(date); let extra = 0;
    real().forEach(s => {
      if (s.date < mon || s.date > date) return;
      const load = Store.sessionLoad(s);
      if (!s.planId) extra += load;
      else {
        // Erwartet ist, was die App für diese Einheit vorgesehen hat: Plan-Minuten × Anpassung (adaptF) × dein RPE, solange er im
        // Zielbereich liegt. Extra ist nur, was darüber hinausgeht – mehr Umfang als vorgesehen oder härter als der Rahmen.
        const p = Plan.findPlan(s.planId); if (!p) return;
        const fr = p.rpe || s.rpePlan, r = fr ? Math.min(s.rpe, fr[1]) : s.rpe, exp = p.min * (s.adaptF || 1) * r;
        extra += Math.max(0, load - exp * 1.1);
      }
    });
    return Math.round(extra);
  }
  function weekPlanned(date) {
    const mon = D.monday(date); let sum = 0;
    for (let i = 0; i < 7; i++) Plan.plannedOn(D.add(mon, i)).forEach(s => { if (!s.optional) sum += Plan.plannedLoad(s); });
    return sum;
  }
  function remainingPlanned(date) {
    const sun = D.add(D.monday(date), 6); let sum = 0;
    for (let d = date; d <= sun; d = D.add(d, 1)) Plan.plannedOn(d).forEach(s => { if (!s.optional && !S().skips[s.planId] && !Store.sessionForPlan(s.planId)) sum += Plan.plannedLoad(s); });
    return sum;
  }

  // ---------- Faktor für eine geplante Session ----------
  const num = (v, d) => v.toFixed(d == null ? 2 : d).replace('.', ',');
  function factor(s, date, pre) {
    const out = { f: 1, reasons: [], noHard: false };
    if (!s || s.kind === 'mobility') return out;
    const why = (tone, text, transient) => { out.reasons.push({ tone, text }); if (transient !== false && tone === 'down') out.transient = true; };
    const w = Plan.weekAt(s.baseDate), easyWeek = w && (w.week.deload || w.week.test);
    let f = 1;

    // 2) Bereit für mehr? Schon ein Green Day im RPE-Rahmen reicht für den ersten Schritt
    let fg = finger(date);
    if (pre && pre.finger != null && pre.finger >= fg.v) fg = { v: pre.finger, src: 'Finger vor der Session' };
    const same = real().filter(x => x.kind === s.kind && x.planId && x.date < date).sort((a, b) => a.date < b.date ? 1 : -1).slice(0, 2);
    const a0 = Store.acwr(date, { [date]: Plan.plannedLoad(s) });
    // Rahmen aus dem aktuellen Plan, damit eine Korrektur am Rahmen auch für schon geloggte Einheiten gilt
    const frame = (x) => { const p = x.planId && Plan.findPlan(x.planId); return (p && p.rpe) || x.rpePlan; };
    const okDay = (x) => x.color === 'green' && frame(x) && x.rpe <= frame(x)[1];
    if (!easyWeek && same.length && okDay(same[0]) && fg.v <= 2 && (a0.ratio == null || a0.ratio <= 1.3)) {
      const two = same.length === 2 && okDay(same[1]);
      const easy = same.every(x => x.rpe <= (frame(x)[0] + frame(x)[1]) / 2);
      const k = two ? (easy ? 1.15 : 1.1) : 1.05;
      f *= k; why('up', `${two ? 'Zwei Green Days in Folge' : 'Letztes Mal ein Green Day'} bei dieser Einheit${two && easy ? ' und RPE unter dem Ziel' : ''} – +${Math.round((k - 1) * 100)} % Umfang.`);
    }
    // 2b) Einzelne Blöcke nach deinem Block-RPE vom letzten Mal: unter dem Ziel wächst nur dieser Block, darüber schrumpft nur er
    // Kürzungen multiplizieren sich, Steigerungen nicht: zwei Hinweise auf „zu leicht“ geben zusammen nur den größeren Schritt
    const bf = {}, lowDone = {}, mul = (i, k) => { bf[i] = bf[i] == null ? k : (k > 1 && bf[i] >= 1 ? Math.max(bf[i], k) : bf[i] * k); };
    // 1) Pensum pro Block: wie viel du bei genau diesem Block in den letzten Einheiten geschafft hast.
    //    Weniger Runden bei den Circuits kürzen nur die Circuits, nicht die ganze Einheit.
    const last3 = real().filter(x => x.kind === s.kind && x.planId && x.counts && x.date < date).sort((a, b) => a.date < b.date ? 1 : -1).slice(0, 3);
    s.blocks.forEach((b, i) => {
      if (!b.count || !b.re) return;
      const rs = [];
      const ds = [];
      last3.forEach(x => { const pl = Plan.findPlan(x.planId), k = Plan.logIdx(x, b.title); if (!pl || k < 0 || !x.counts[k]) return; /* 0 = Block ausgelassen, sagt nichts über dein Pensum */ const pb = (x.bt && x.bt[k] === b.title) ? (pl.blocks.find(y => y.title === b.title) || pl.blocks[k]) : pl.blocks[k]; if (!pb || !pb.count) return; const planned = mid(pb.count.n) * (x.adaptF || 1); if (planned > 0) { rs.push(x.counts[k] / planned); ds.push(x.counts[k] + ' von ' + Math.round(planned)); } });
      if (rs.length < 2) return;
      const v = rs.reduce((a, y) => a + y, 0) / rs.length; if (Math.abs(v - 1) < 0.1) return;
      // Nur anpassen, wenn auch die letzte Einheit in dieselbe Richtung zeigt – hast du zuletzt den Plan geschafft, zählen ältere Ausreißer nicht
      if (v < 1 ? rs[0] >= 0.9 : rs[0] <= 1.1) return;
      const k = clamp(1 + 0.6 * (v - 1), 0.85, 1.15); mul(i, k); if (k < 1) lowDone[i] = true;
      why(k < 1 ? 'down' : 'up', `${b.title}: in den letzten Einheiten ${ds.join(', ')} geschafft (im Schnitt ${Math.round(v * 100)} % des Plans) – dieser Block ${k < 1 ? '−' : '+'}${Math.abs(Math.round((k - 1) * 100))} %.`, false);
    });
    if (same.length) {
      const pp = [same[0], same[1]].map(x => x && x.blockRpe ? { x, pl: Plan.findPlan(x.planId) } : null);
      const lastOf = (q, title) => { if (!q || !q.pl) return null; const j = Plan.logIdx(q.x, title); return j >= 0 && q.x.blockRpe[j] != null ? q.x.blockRpe[j] : null; };
      const canUp = !easyWeek && fg.v <= 2 && (a0.ratio == null || a0.ratio <= 1.3) && same[0].color !== 'orange' && same[0].color !== 'red' && same[0].color !== 'black';
      s.blocks.forEach((b, i) => {
        if (!b.count || !b.re || !(b.t === 'board' || b.t === 'tech' || b.log === 'cap')) return;
        const r0 = lastOf(pp[0], b.title); if (r0 == null) return;
        const tg = b.rpeT || s.rpe, r1 = lastOf(pp[1], b.title);
        // ARC ist über die Intensität definiert: war es zu hart, bleibt die Dauer – geklettert wird leichter
        if (r0 > tg[1] && tg[1] <= 3) { why('down', `${b.title}: letztes Mal RPE ${r0}, Ziel ${tg[0]}–${tg[1]} – das war zu hart für ARC. Gleiche Dauer, aber leichter klettern: größere Griffe oder flachere Wand, Pump höchstens 2/10.`, false); return; }
        if (r0 > tg[1]) { const k = r0 >= tg[1] + 2 ? 0.8 : 0.9; mul(i, k); why('down', `${b.title}: letztes Mal RPE ${r0}, Ziel ${tg[0]}–${tg[1]} – dieser Block heute −${Math.round((1 - k) * 100)} %.`, false); }
        // Am unteren Rand nur steigern, wenn der Zielbereich breit ist (4–6), nicht bei 6–7; und nie, wenn der Block zuletzt nicht geschafft wurde
        else if ((tg[1] <= 3 || tg[1] - tg[0] < 2 ? r0 < tg[0] : r0 <= tg[0]) && canUp && !lowDone[i]) { /* ARC: RPE 2 ist das Ziel, kein Zeichen für „zu leicht“ */ const k = r1 != null && r1 <= tg[0] ? 1.15 : 1.1; mul(i, k); why('up', `${b.title}: letztes Mal RPE ${r0}${k > 1.1 ? ' und davor auch am unteren Rand' : ''}, Ziel ${tg[0]}–${tg[1]} – dieser Block heute +${Math.round((k - 1) * 100)} %.`); }
      });
    }
    // 3) Finger
    if (fg.v >= 5) { f = Math.min(f, 0.6); out.noHard = true; why('down', `${fg.src}: ${fg.v}/10 – keine harten Fingerreize heute, Umfang deutlich runter.`); }
    else if (fg.v >= 3) { f = Math.min(f, 0.8); out.noHard = !!HARD[s.kind]; why('down', `${fg.src}: ${fg.v}/10 – Umfang −20 %, nichts steigern.`); }
    if (pre && pre.recovery != null && pre.recovery <= 2) { f = Math.min(f, 0.8); why('down', 'Wenig erholt – Umfang −20 %, Qualität vor Menge.'); }
    else if (pre && pre.energy != null && pre.energy <= 2) { f = Math.min(f, 0.9); why('down', 'Wenig Energie – Umfang −10 %. Wird es nach dem Aufwärmen nicht besser, weiter kürzen.'); }
    // 3b) Aktive Verletzung aus dem Verletzungs-Helfer
    const inj = window.Injury ? Injury.signal(date) : null;
    if (inj) {
      const fingerInj = inj.region === 'finger';
      if (inj.phase <= 1) { f = Math.min(f, 0.7); out.noHard = true; out.noHang = fingerInj; why('down', `Reha Phase 1 (${inj.name}, ${inj.where}): ${fingerInj ? 'keine Max Hangs, keine harten Fingerreize' : 'kein hartes Ziehen'}, Umfang −30 %. Die Kletterregeln stehen im Reha-Block.`); }
      else if (inj.phase < inj.phases) { f = Math.min(f, 0.85); if (HARD[s.kind]) out.noHard = true; out.noHang = fingerInj && inj.pain >= 3; why('down', `Reha Phase ${inj.phase} (${inj.name}): Umfang −15 %, harte Züge nur schmerzfrei.`); }
    }
    // 4) Green-Day-Verlauf
    const rated = real().filter(x => x.color && x.date < date).sort((a, b) => a.date < b.date ? 1 : -1);
    if (rated[0] && D.diff(date, rated[0].date) <= 7) {
      const c = rated[0].color;
      if (c === 'red' || c === 'black') { f = Math.min(f, 0.6); why('down', 'Letzte Einheit war Red/Black – erst raus aus dem Erholungsloch, dann wieder aufbauen.'); }
      else if (c === 'orange') { const two = rated[1] && rated[1].color === 'orange'; f = Math.min(f, two ? 0.7 : 0.85); why('down', two ? 'Zwei Orange Days in Folge – du trainierst müde. Umfang −30 %.' : 'Letzte Einheit war Orange (zu müde trainiert) – Umfang −15 %.'); }
    }
    // 5) Wiedereinstieg nach Pause
    const last = real().filter(x => x.date < date).sort((a, b) => a.date < b.date ? 1 : -1)[0];
    if (last && S().profile.trackingStart) {
      // Pause nur bis heute zählen: Tage, die noch kommen, sind keine Pause – sonst wirkte jede Einheit in ein paar Wochen wie ein Wiedereinstieg
      const gap = D.diff(date < D.today() ? date : D.today(), last.date);
      if (gap >= 21) { f = Math.min(f, 0.6); why('down', `${gap} Tage Pause – Wiedereinstieg mit 60 %, dann 10–15 % pro Woche steigern.`); }
      else if (gap >= 10) { f = Math.min(f, 0.75); why('down', `${gap} Tage Pause – Wiedereinstieg mit 75 %.`); }
    }
    // 6) Harte Extra-Session gestern
    const yest = real().filter(x => x.date === D.add(date, -1) && x.rpe >= 7 && HARD[x.kind]);
    if (yest.length && HARD[s.kind]) { f = Math.min(f, 0.8); out.noHard = true; why('down', `Gestern „${yest[0].title}“ mit RPE ${yest[0].rpe} – harte Fingertage brauchen 48 h Abstand. Heute kürzer und ohne Maximalreiz, oder die Einheit um einen Tag verschieben.`); }
    // 7) Extra-Last in dieser Woche
    //    Bis 15 % der Wochenlast (mindestens 150) sind freier Puffer – erst was darüber liegt, wird vom Rest der Woche abgezogen.
    const extra = weekExtra(date), rem = remainingPlanned(date), buf = Math.max(150, Math.round(0.15 * weekPlanned(date))), over = extra - buf;
    //    Über dem Puffer entfallen alle Steigerungen: Das Mehr hast du diese Woche schon trainiert – sonst stünde „wird kürzer“ neben einem Plus.
    if (over > 0 && rem > 0) {
      const k = clamp(1 - 0.7 * over / rem, 0.6, 1), ups = out.reasons.some(r => r.tone === 'up');
      if (ups) { out.reasons = out.reasons.filter(r => r.tone !== 'up'); f = Math.min(f, 1); Object.keys(bf).forEach(i => { if (bf[i] > 1) delete bf[i]; }); }
      const cut = k < 0.97;
      if (cut) f *= k;
      if (ups || cut) why(cut ? 'down' : 'info', `Diese Woche schon ${extra} Load zusätzlich zum Plan, ${over} mehr als der Puffer von ${buf}.${ups ? ' Die Steigerung, die dir deine Green Days gebracht hätten, hast du damit schon trainiert – heute nichts obendrauf.' : ''}${cut ? ` Der Rest der Woche wird ${k < 0.8 ? 'deutlich' : 'etwas'} kürzer.` : ''}`, cut);
    }
    // 8) Fingerlast in Punkten (js/fingerload.js): statisch und dynamisch getrennt – die eigentliche Risikogröße für Ringbänder und Gelenke.
    //    Über der Grenze werden nur die betroffenen Blöcke gekürzt, nicht die ganze Einheit.
    if (window.FL) {
      const g = FL.guard(s, date, fg.v <= 2);
      Object.keys(g.bf).forEach(i => { bf[i] = Math.min(1, bf[i] == null ? 1 : bf[i]) * g.bf[i]; });
      g.reasons.forEach(t => why('down', t));
    }
    // 9) Gesamtlast: erst ein echter Spike (über 1,5) wird gekürzt. Zwischen 1,3 und 1,5 wird nur nicht weiter gesteigert.
    const pl = Plan.plannedLoad(s);
    if (pl > 0) {
      const a = Store.acwr(date, { [date]: pl * f });
      if (a.ratio != null && a.ratio > 1.5 && a.chronic > 0) {
        const allowed = 1.5 * a.chronic - (a.acute - pl * f);
        const k = clamp(allowed / pl, 0.6, f);
        if (k < f - 0.02) { const dbl = real().find(x => x.date === date && x.planId !== s.planId); why('down', `${dbl ? `Heute schon „${dbl.title}“ trainiert. ` : ''}Mit der vollen Einheit läge deine Wochenlast beim ${num(a.ratio)}-Fachen deines 4-Wochen-Schnitts – gekürzt, damit es kein Spike über 1,5 wird.`); f = k; }
      } else if (a.ratio != null && a.ratio > 1.3 && f > 1) { f = 1; why('down', `Wochenlast beim ${num(a.ratio)}-Fachen deines 4-Wochen-Schnitts – heute Plan-Umfang, keine zusätzliche Steigerung.`, false); }
    }
    out.f = clamp(Math.round(f * 20) / 20, 0.5, 1.2);
    if (easyWeek && out.f > 1) out.f = 1;
    if (easyWeek) Object.keys(bf).forEach(i => { if (bf[i] > 1) delete bf[i]; });
    if (Object.keys(bf).length) out.bf = bf;
    return out;
  }

  // Die Session, wie sie heute gemacht wird (angepasst, außer du hast „Original“ gewählt)
  function today(planId, date) {
    const s = Plan.findPlan(planId); if (!s) return null;
    const d = S().draft;
    if (d && d.planId === planId && d.f != null) return Object.assign({ adapt: d.adapt || { f: d.f, reasons: [] } }, Plan.scale(s, d.f, { noHang: !!(d.adapt && d.adapt.noHang), bf: d.adapt && d.adapt.bf }));
    date = date || D.today();
    if (Plan.dateOf(s) !== date && !(d && d.planId === planId)) return s;       // nur für heute anpassen
    // Weiter als eine Woche voraus: Plan, wie er ist – bis dahin trainierst du noch, die Anpassung rechnet erst kurz vorher mit deinen dann aktuellen Daten
    if (D.diff(date, D.today()) > 7) return s;
    if (S().adaptOff[planId] || Store.sessionForPlan(planId)) return s;
    const a = factor(s, date);
    return Object.assign({ adapt: a }, Plan.scale(s, a.f, { noHang: !!a.noHang, bf: a.bf }));
  }

  // Vorschlag für die Hang-Last aus der letzten Einheit
  // h = { target: Ziel-RPE, step: kleinster Schritt in kg, lift: true für Übungen ohne Fingerlast }
  function hangSuggest(prev, date, h) {
    if (!prev) return null;
    h = h || {}; const target = h.target || 8, step = h.step || 1.25, kgs = (v) => String(v).replace('.', ',');
    const fg = h.lift ? 0 : finger(date).v;
    // Mit Band: keine kg, nur stärker oder leichter
    if (prev.band) {
      const t = fg >= 3 ? `Finger ${fg}/10: leichteres Band oder weniger Vordehnung.` : prev.rpe >= target + 1 ? `Letztes Mal Anstrengung ${prev.rpe}, Ziel ${target - 1}–${target}: leichteres Band oder weniger Vordehnung – Tempo vor Widerstand.` : prev.rpe <= target - 2 ? `Letztes Mal Anstrengung ${prev.rpe}, Ziel ${target - 1}–${target}: stärkeres Band oder mehr Vordehnung.` : `Letztes Mal Anstrengung ${prev.rpe}: gleiches Band.`;
      return { kg: 0, band: true, text: t };
    }
    if (fg >= 3) return { kg: prev.kg, text: `Finger ${fg}/10: Last halten oder ${kgs(step * 2)}–${kgs(step * 4)} kg runter.` };
    if (prev.rpe >= 9 && target < 9) return { kg: prev.kg - step * 2, text: `Letztes Mal RPE 9+: ${kgs(step * 2)} kg weniger.` };
    if (target <= 6 && prev.rpe >= target + 2) return { kg: prev.kg - step * 2, text: `Letztes Mal Anstrengung ${prev.rpe}, Ziel ${target}: ${kgs(step * 2)} kg weniger – hier zählt Tempo, nicht Last.` };
    if (prev.rpe <= target - 2) return { kg: prev.kg + step * 2, text: `Letztes Mal RPE ${prev.rpe} – deutlich unter dem Ziel (${target}): +${kgs(step * 2)} kg.` };
    if (prev.rpe < target) return { kg: prev.kg + step, text: `Letztes Mal RPE ${prev.rpe}, Ziel ${target}: +${kgs(step)} kg.` };
    return { kg: prev.kg, text: `Letztes Mal RPE ${prev.rpe}: Last halten, bis sie sich wie RPE ${!h.label && !h.lift ? target : target - 1} anfühlt.` };
  }

  window.Adapt = { est, estLog, duration, freeMinutes, learnFrom, finger, factor, today, hangSuggest, weekExtra, PER_CLIMB };
})();
