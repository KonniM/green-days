/* Green Days — Fingerlast in Punkten.
   Die Trainingslast (Minuten × RPE) sieht nicht, was die Finger abbekommen. Dieser Zähler schon:
   - Jeder Satz am Griff zählt nach Anstrengung: RPE ≤ 4 = 0 · 5 = ¼ · 6 = ½ · 7 = 1 · 8 = 1,5 · 9 = 2 · 10 = 2,5 Punkte.
   - Jeder Boulder zählt nach Nähe zu deinem Limit: am Limit oder darüber 1,5 · einen Grad darunter 1 · zwei darunter ½.
     Jeder harte Fehlversuch zählt 1.
   Drei Arten: statisch (Hänger, Halte- und Blockzüge), explosiv (schnelle Block-Züge, Campus, Boulder der Power-Einheiten)
   und hartes Bouldern. Explosiv + hartes Bouldern bilden zusammen die „dynamische“ Fingerlast – die Art, die bei
   gereizten Ringbändern zuerst Probleme macht. Sie darf pro Woche nur begrenzt über das Gewohnte steigen.
   Die Gewichte und Grenzen sind Trainingspraxis, keine geprüften Messwerte. */
(function () {
  'use strict';
  const S = () => Store.s;
  const FAST = 'Schnelle Block-Züge';
  const NO_FINGER = { 'Weighted Pull-up': 1 };
  const DYN_KIND = { power: 1 };                         // Boulder dieser Einheiten zählen als explosiv
  const W = (rpe) => rpe == null ? 1 : rpe <= 4 ? 0 : rpe <= 5 ? 0.25 : rpe <= 6 ? 0.5 : rpe <= 7 ? 1 : rpe <= 8 ? 1.5 : rpe <= 9 ? 2 : 2.5;
  const zero = () => ({ stat: 0, expl: 0, boul: 0 });
  const r1 = (v) => Math.round(v * 10) / 10;
  const round = (o) => ({ stat: r1(o.stat), expl: r1(o.expl), boul: r1(o.boul) });
  const dyn = (o) => o.expl + o.boul, tot = (o) => o.stat + o.expl + o.boul;
  const plus = (a, b) => { a.stat += b.stat; a.expl += b.expl; a.boul += b.boul; return a; };
  const typeOf = (h) => !h || h.lift || NO_FINGER[h.grip] ? null : h.grip === FAST ? 'expl' : 'stat';
  // Punkte eines Blocks laut Plan: Sätze × Gewicht des Ziel-RPE
  function blockPlan(b) {
    const t = typeOf(b.hang);
    if (t && b.hang.sets) return { t, pts: b.hang.sets * W(b.hang.target || 7), hard: (b.hang.target || 0) >= 7 ? b.hang.sets : 0 };
    if (b.fl) return { t: b.fl.t, pts: b.fl.n * W(b.fl.rpe), hard: 0 };
    return null;
  }
  // Harte Boulder und Versuche einer Einheit laut Plan: was von „harte Fingerbelastungen“ nach den schweren Sätzen übrig bleibt
  function boulderPlan(s) {
    const hard = s.blocks.reduce((a, b) => { const p = blockPlan(b); return a + (p ? p.hard : 0); }, 0);
    return Math.max(0, (s.hi || 0) - hard);
  }
  function ofPlan(s) {
    const o = zero(); if (!s || s.kind === 'mobility') return o;
    s.blocks.forEach(b => { const p = blockPlan(b); if (p) o[p.t] += p.pts; });
    o[DYN_KIND[s.kind] ? 'expl' : 'boul'] += boulderPlan(s);
    return round(o);
  }
  // Punkte einer geloggten Einheit
  function derive(x) {
    const o = zero(); if (!x || x.kind === 'mobility') return o;
    const pl = x.planId ? Plan.findPlan(x.planId) : null, logged = {};
    (x.hangs || []).forEach(h => { const t = typeOf(h); if (h.title) logged['t:' + h.title] = 1; else if (h.block != null) logged[h.block] = 1; if (t) o[t] += (h.sets || 1) * W(h.rpe); });
    // geplante Finger-Blöcke ohne Eintrag gelten als gemacht wie geplant
    if (pl) pl.blocks.forEach((b, i) => { if (logged['t:' + b.title] || logged[i]) return; const p = blockPlan(b); if (p) o[p.t] += p.pts; });
    const bt = DYN_KIND[x.kind] ? 'expl' : 'boul';
    if (window.Grades && Grades.has(x.grades, x.tries)) {
      const L = Grades.level(x.date); let n = x.tries || 0;
      Object.keys(x.grades || {}).forEach(g => { const c = x.grades[g] || 0; n += c * (+g >= L ? 1.5 : +g >= L - 1 ? 1 : +g >= L - 2 ? 0.5 : 0); });
      o[bt] += n;
    } else if (pl) {
      const ratio = window.Adapt && x.counts ? Math.min(1.5, Adapt.est(pl, x.counts).ratio || 1) * (x.adaptF || 1) : 1;
      o[bt] += boulderPlan(pl) * ratio;
    } else o[bt] += x.hi || 0;
    return round(o);
  }
  const ofLog = (x) => x.fl || derive(x);
  // Summen über Zeiträume
  function done(from, days) {
    const to = D.add(from, days - 1), o = zero();
    S().sessions.forEach(x => { if (x.kind !== 'mobility' && x.date >= from && x.date <= to) plus(o, ofLog(x)); });
    return o;
  }
  function planned(from, days) {
    const o = zero();
    for (let k = 0; k < days; k++) Plan.plannedOn(D.add(from, k)).forEach(p => { if (!p.optional && !S().skips[p.planId]) plus(o, ofPlan(p)); });
    return o;
  }
  // Was eine Woche höchstens tragen darf: der Plan mit etwas Spielraum oder deine beste der letzten vier Wochen plus Zuwachs
  function limits(date, calm, s) {
    const from = D.add(date, -6), p7 = planned(from, 7), ref = zero();
    // Maßstab ist der Plan: die letzten 7 Kalendertage oder die Plan-Woche der heutigen Einheit – je nachdem, was mehr vorsieht.
    // So löst ein vorgezogener oder nachgeholter Tag nichts aus, zwei Wochen in einer aber schon.
    const wk = s && s.baseDate ? planned(D.monday(s.baseDate), 7) : zero();
    const base = { stat: Math.max(p7.stat, wk.stat), dyn: Math.max(dyn(p7), dyn(wk)) };
    for (let k = 1; k <= 4; k++) { const d = done(D.add(from, -7 * k), 7); ref.stat = Math.max(ref.stat, d.stat); ref.expl = Math.max(ref.expl, dyn(d)); }
    return { plan: p7, refDyn: ref.expl, refStat: ref.stat,
      dyn: r1(Math.max(4, base.dyn * 1.25, ref.expl * (calm ? 1.3 : 1))), stat: r1(Math.max(4, base.stat * 1.4, ref.stat * 1.5)) };
  }
  const isFast = (b) => !!(b.hang && b.hang.grip === FAST);
  const isStat = (b) => { const p = blockPlan(b); return !!(p && p.t === 'stat'); };
  // Wächter für die heutige Einheit: liegt die Fingerlast der letzten 7 Tage mit heute über der Grenze,
  // werden nur die betroffenen Blöcke gekürzt – nicht die ganze Einheit.
  function guard(s, date, calm) {
    const out = { bf: {}, reasons: [] }; if (!s || s.kind === 'mobility') return out;
    const today = ofPlan(s), before = done(D.add(date, -6), 6), lim = limits(date, calm, s), n = (v) => String(r1(v)).replace('.', ',');
    const boulders = boulderPlan(s) > 0;
    if (dyn(today) > 0 && dyn(before) + dyn(today) > lim.dyn + 0.5) {
      const k = Math.max(0.5, Math.min(1, (lim.dyn - dyn(before)) / dyn(today)));
      if (k < 0.97) {
        s.blocks.forEach((b, i) => { if (isFast(b) || (boulders && (b.t === 'board' || /Campus|Explosive/.test(b.title)))) out.bf[i] = k; });
        out.reasons.push(`Dynamische Fingerlast (schnelle Züge, harte Boulder): in den letzten 7 Tagen ${n(dyn(before))} Punkte, mit heute wären es ${n(dyn(before) + dyn(today))}. Deine Grenze liegt bei ${n(lim.dyn)}${calm ? '' : ' – sie wächst erst wieder, wenn der Finger ruhig ist'}. Heute sind nur diese Blöcke kürzer.`);
      }
    }
    if (today.stat > 0 && before.stat + today.stat > lim.stat + 0.5) {
      const k = Math.max(0.6, Math.min(1, (lim.stat - before.stat) / today.stat));
      if (k < 0.9) {
        s.blocks.forEach((b, i) => { if (isStat(b)) out.bf[i] = Math.min(out.bf[i] || 1, k <= 0.7 ? 0.65 : 0.85); });
        out.reasons.push(`Statische Fingerlast (Hänger, Halte- und Blockzüge): in den letzten 7 Tagen ${n(before.stat)} Punkte, mit heute ${n(before.stat + today.stat)} bei einer Grenze von ${n(lim.stat)}. Heute ein Satz weniger am Griff.`);
      }
    }
    return out;
  }

  // ---------- Anzeige unter Fortschritt → Belastung ----------
  const e = (t) => UI.e(t);
  const row = (label, have, plan, limit) => {
    const max = Math.max(limit || 0, plan, have, 1), pct = (v) => Math.round(v / max * 100), n = (v) => String(r1(v)).replace('.', ',');
    return `<div class="fl-row"><span>${e(label)}</span><span class="pbar"><i style="width:${pct(have)}%"></i>${limit ? `<u style="left:${pct(limit)}%"></u>` : ''}</span><em><b>${n(have)}</b> · Plan ${n(plan)}${limit ? ` · Grenze ${n(limit)}` : ''}</em></div>`;
  };
  function card() {
    const today = D.today(), from = D.add(today, -6), d = done(from, 7), calm = window.Adapt ? Adapt.finger(today).v <= 2 : true, lim = limits(today, calm);
    return `<article class="card"><header class="card-head"><h3>Fingerlast</h3><span class="meta">Punkte pro Woche</span></header><div id="ch-fl"></div>
      <span class="eyebrow">Letzte 7 Tage</span>
      ${row('Statisch', d.stat, lim.plan.stat, lim.stat)}${row('Dynamisch', dyn(d), dyn(lim.plan), lim.dyn)}
      <p class="meta">Dynamisch = explosiv ${String(r1(d.expl)).replace('.', ',')} + hartes Bouldern ${String(r1(d.boul)).replace('.', ',')}.${calm ? '' : ' Der Finger meldet sich: Die dynamische Grenze wächst gerade nicht.'}</p>
      <details class="more"><summary>So zählt die App</summary>
        <p class="hint">Ein Satz am Griff zählt nach deiner eingetragenen Anstrengung: RPE 5 = ¼ Punkt, 6 = ½, 7 = 1, 8 = 1,5, 9 = 2. Ohne Eintrag zählt der Satz mit dem Ziel-RPE aus dem Plan.</p>
        <p class="hint">Ein Boulder am Limit zählt 1,5 Punkte, einen Grad darunter 1, zwei darunter ½. Jeder harte Fehlversuch zählt 1. Dafür trägst du nach der Session die Grade ein.</p>
        <p class="hint">Statisch sind Hänger, Halte- und Blockzüge. Dynamisch sind schnelle Block-Züge, Campus und harte Boulder.</p>
        <p class="hint">Die Grenze ist der Plan (die letzten 7 Tage oder die laufende Plan-Woche) mit Spielraum (+25 % dynamisch, +40 % statisch) oder deine beste der vier Wochen davor mit Zuwachs (+30 % dynamisch, +50 % statisch) – je nachdem, was höher ist. Liegst du mit der heutigen Einheit darüber, kürzt die App nur die betroffenen Blöcke.</p>
        <p class="hint">Die Punkte und Grenzen sind Trainingspraxis, kein geprüftes Messverfahren. Dein Schmerz-Check am Morgen zählt immer mehr als diese Zahl.</p></details></article>`;
  }
  function paint(m) {
    const host = UI.$('#ch-fl', m); if (!host) return;
    const cur = D.monday(D.today()), items = [];
    for (let k = 7; k >= 0; k--) {
      const mon = D.add(cur, -7 * k), d = done(mon, 7), p = planned(mon, 7);
      items.push({ x: D.fmt(mon, { day: 'numeric', month: 'numeric' }), y: r1(tot(d)), target: r1(tot(p)), cur: mon === cur,
        tip: `<b>${String(r1(tot(d))).replace('.', ',')}</b> Punkte · statisch ${String(r1(d.stat)).replace('.', ',')} · dynamisch ${String(r1(dyn(d))).replace('.', ',')} · Plan ${String(r1(tot(p))).replace('.', ',')}` });
    }
    if (!items.some(i => i.y > 0 || i.target > 0)) { host.innerHTML = '<p class="empty">Noch keine Daten.</p>'; return; }
    Charts.bars(host, { items, height: 140, label: 'Fingerlast pro Woche', fmt: (v) => String(r1(v)).replace('.', ','), legend: '<span><i class="lg-bar"></i>Ist</span><span><i class="lg-target"></i>Plan</span>' });
  }

  window.FL = { W, ofPlan, ofLog, derive, done, planned, limits, guard, card, paint, dyn, tot, boulderPlan };
})();
