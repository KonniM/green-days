/* Green Days — Beweglichkeit: voller Pancake und Mittelspagat.
   1) Engpass-Check: sieben kurze Tests zeigen, was dich gerade bremst (hintere Oberschenkel, Adduktoren, Becken,
      Kraft am Ende der Bewegung, Hüftöffnung).
   2) Dehnblock: am Ende jeder Trainingseinheit, sortiert nach deinem Engpass und deiner aktuellen Stufe.
      Montag Schwerpunkt Pancake, Mittwoch Mittelspagat, Freitag beides; in Entlastungs- und Testwochen leicht.
   3) Messen alle vier Wochen: Brust–Boden und Schritt–Boden in cm, mit dem Tempo, das du bis zum Planende brauchst.
   Inhalte aus LIB.flex (data/flex.json). Der Block zählt nicht in die Trainingslast. */
(function () {
  'use strict';
  const { e, $, S, LIB, sheet, closeSheet, toast, field, readForm, clipHTML } = UI;
  const A = UI.actions;
  const F = LIB.flex || {};
  const EX = F.exercises || [], TESTS = F.tests || [], LIMS = F.limiters || [];
  if (!EX.length) return;
  const exOf = (id) => EX.find(x => x.id === id);
  const limOf = (id) => LIMS.find(x => x.id === id) || { name_de: id, what_de: '' };
  const st = () => S().flex || (S().flex = { check: null, done: [] });
  const num = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
  const GID = { pancake: 'pancake', split: 'middle-split' }, GNAME = { pancake: 'Pancake', split: 'Mittelspagat' };
  const MID = { pancake: 'flex-pancake', split: 'flex-split' }, MLABEL = { pancake: 'Brust', split: 'Schritt' };
  const MODES = { pancake: ['Schwerpunkt Pancake', 27], split: ['Schwerpunkt Mittelspagat', 27], both: ['Pancake und Mittelspagat', 27], light: ['Leichte Version', 10] };

  // Videostelle einer Übung: aus der Mobility-Bibliothek oder aus einer Ziel-Stufe
  function clipOf(src) {
    const p = String(src || '').split(':');
    if (p[0] === 'mob') { const x = (LIB.mobility || []).find(m => m.id === p[1]); return x && x.clip ? x : null; }
    if (p[0] === 'goal') { const g = (LIB.goals || []).find(m => m.id === p[1]), s = g && g.steps[+p[2] - 1]; return s && s.clip ? s : null; }
    return null;
  }
  const clip = (src, cls) => { const c = clipOf(src); return c ? clipHTML(c, cls) : ''; };

  // ---------- Engpass ----------
  const optOf = (t, i) => i == null ? null : t.options[i];
  function scores() {
    const c = st().check; if (!c) return null;
    const v = {}; let where = '';
    TESTS.forEach(t => { const o = optOf(t, c.a[t.id]); v[t.id] = o ? o[1] : 0; if (t.id === 'where' && o) where = o[2] || ''; });
    return { where,
      pancake: { tilt: v.sit, ham: v.fold, add: v.angle, act: v.lifts },
      split: { rot: Math.max(v.frog, v.where), add: Math.max(v.angle, where === 'muscle' ? 1 : 0), act: v.gap } };
  }
  // Ohne Check: das Muster, das bei Kletterern am häufigsten ist
  const DEF = { pancake: { tilt: 1, ham: 2, add: 2, act: 1 }, split: { rot: 2, add: 2, act: 1 } };
  const ORDER = { pancake: ['tilt', 'ham', 'add', 'act'], split: ['rot', 'add', 'act'] };   // bei Gleichstand: Voraussetzung zuerst
  function limits(goal) {
    const sc = scores(), m = sc ? sc[goal] : DEF[goal];
    return ORDER[goal].map((id, i) => ({ id, score: m[id] || 0, i })).sort((x, y) => y.score - x.score || x.i - y.i);
  }
  // Die wirksamsten Übungen je Engpass, beste zuerst
  function cands(goal, lim, score) {
    const pinch = (scores() || {}).where === 'pinch';
    if (goal === 'pancake') return { ham: score >= 3 ? ['pike', 'hinge'] : ['jefferson', 'pike'], add: ['ppnf', 'hinge'], tilt: score >= 2 ? ['sit', 'hinge'] : ['hinge', 'lifts'], act: ['lifts', 'pdeep'] }[lim] || [];
    return { rot: pinch ? ['r9090', 'frog'] : ['frog', 'r9090'], add: ['spnf', 'frog'], act: score >= 3 ? ['horse', 'iso'] : ['iso', 'horse'] }[lim] || [];
  }
  const WORD = ['kein Engpass', 'leicht', 'deutlich', 'stark'];

  // ---------- Zielposition: die aktuelle Stufe aus „Deine Ziele“ ----------
  const STEP_EX = { pancake: ['sit', 'hinge', 'ppnf', 'lifts', 'pdeep', null], split: ['frog', 'horse', 'cossack', 'iso', 'spnf', null, null] };
  const cleanDose = (d) => String(d || '').split(';')[0].replace(/,?\s*\d+(–\d+)?× pro Woche/g, '').replace(/,\s*täglich möglich/, '').trim();
  function target(goal) {
    const c = window.Goals && Goals.cur(GID[goal]); if (!c) return null;
    const x = exOf(STEP_EX[goal][c.n - 1]);
    return { ex: x || null, step: c.step, n: c.n, total: c.total, done: c.done, name: x ? x.name_de : c.step.name_de, dose: x ? x.dose_de : cleanDose(c.step.dose_de) };
  }

  // ---------- Der Block für einen Tag ----------
  function plan(mode) {
    const used = {}, items = [], light = mode === 'light';
    const tp = target('pancake'), ts = target('split');
    const push = (id, role, min, o) => { const x = exOf(id); if (!x) return; used[id] = 1; items.push(Object.assign({ ex: x, id, name: x.name_de, role, min, lt: !!(light || (o && o.light)), dose: light || (o && o.light) ? x.light_de : x.dose_de }, o || {})); };
    const first = (ids) => ids.find(id => !used[id]);
    const pick = (goal, n) => {
      const out = [], ls = limits(goal);
      ls.forEach(l => { if (out.length >= n || (out.length && l.score < 1)) return; const c = first(cands(goal, l.id, l.score)); if (c) { used[c] = 1; out.push({ id: c, lim: l }); } });
      ls.forEach(l => { if (out.length >= n) return; const c = first(cands(goal, l.id, l.score)); if (c) { used[c] = 1; out.push({ id: c, lim: l }); } });
      return out;
    };
    const tgt = (goal, t, min) => { if (!t) return; items.push({ ex: t.ex, id: t.ex ? t.ex.id : null, step: t.step, name: t.name, role: `Zielposition ${GNAME[goal]} · Stufe ${t.n}/${t.total}`, min, dose: t.dose, crit: t.step.criterion_de, goal: GID[goal] }); };
    const eng = (goal, p, min) => push(p.id, `Dein Engpass (${GNAME[goal]})`, min, { why: limOf(p.lim.id).name_de });
    if (light) {
      push('cossack', 'Einstieg', 2); push('frog', 'Mittelspagat locker', 3); push('ppnf', 'Pancake locker', 3); push('lifts', 'Aktiv', 2);
      return items;
    }
    // Zielpositionen reservieren, damit keine Übung doppelt vorkommt
    if (mode !== 'split' && tp && tp.ex) used[tp.ex.id] = 1;
    if (mode !== 'pancake' && ts && ts.ex) used[ts.ex.id] = 1;
    push(first(['cossack', 'r9090', 'hinge']), 'Einstieg', 3, { light: true });
    if (mode === 'pancake') {
      const ps = pick('pancake', 2); if (ps[0]) eng('pancake', ps[0], 6); if (ps[1]) eng('pancake', ps[1], 5);
      tgt('pancake', tp, 7);
      const a = first(['lifts', 'pdeep', 'hinge', 'sit']); if (a) push(a, 'Aktiv halten', 3);
      const k = first(['frog', 'horse', 'r9090']); if (k) push(k, 'Mittelspagat erhalten', 3, { light: true });
    } else if (mode === 'split') {
      const ps = pick('split', 2); if (ps[0]) eng('split', ps[0], 6); if (ps[1]) eng('split', ps[1], 5);
      tgt('split', ts, 7);
      const a = first(['iso', 'horse', 'r9090', 'lifts']); if (a) push(a, 'Aktiv halten', 3);
      const k = first(['ppnf', 'hinge', 'pike']); if (k) push(k, 'Pancake erhalten', 3, { light: true });
    } else {
      const pp = pick('pancake', 1); if (pp[0]) eng('pancake', pp[0], 5);
      tgt('pancake', tp, 6);
      const sp = pick('split', 1); if (sp[0]) eng('split', sp[0], 5);
      tgt('split', ts, 6);
      const a = first(['lifts', 'iso', 'horse', 'hinge']); if (a) push(a, 'Aktiv halten', 2);
    }
    // Fehlt ein Baustein (alle Kandidaten schon vergeben), geht die Zeit an die Zielposition
    const rest = MODES[mode][1] - items.reduce((a, x) => a + x.min, 0), z = items.find(x => x.step) || items[1];
    if (rest > 0 && z) z.min += rest;
    return items;
  }
  // Welcher Block gehört zu diesem Datum? (aus der geplanten Einheit; sonst die leichte Version)
  function modeOn(date) {
    let m = null;
    Plan.plannedOn(date).forEach(s => s.blocks.forEach(b => { if (b.t === 'flex') m = b.flex; }));
    return m || 'light';
  }

  // ---------- Messen ----------
  const meas = (goal) => S().assessments.filter(x => x.id === MID[goal]);
  const lastMeas = () => { const all = meas('pancake').concat(meas('split')).map(x => x.date).sort(); return all.length ? all[all.length - 1] : null; };
  const measDue = () => { const l = lastMeas(); return !l || D.diff(D.today(), l) >= 28; };
  function saveMeas(goal, value) {
    if (value == null || isNaN(value)) return false;
    const list = S().assessments, old = list.find(x => x.id === MID[goal] && x.date === D.today());
    if (old) old.value = value; else list.push({ id: MID[goal], date: D.today(), value });
    return true;
  }
  function pace(goal) {
    const m = meas(goal); if (!m.length) return null;
    const f = m[0], l = m[m.length - 1], left = Math.max(1, D.diff(Plan.end(), D.today()) / 30.4);
    const o = { first: f, last: l, need: l.value / left, pct: f.value > 0 ? Math.max(0, Math.min(100, Math.round((f.value - l.value) / f.value * 100))) : (l.value <= 0 ? 100 : 0) };
    const days = D.diff(l.date, f.date); if (days >= 14) o.rate = (f.value - l.value) / (days / 30.4);
    return o;
  }
  function paceText(goal) {
    const p = pace(goal); if (!p) return 'Noch nicht gemessen. Einmal messen, dann rechnet die App aus, welches Tempo du brauchst.';
    if (p.last.value <= 0) return 'Am Boden. Ab jetzt reicht einmal pro Woche zum Halten.';
    const end = D.fmt(Plan.end(), { month: 'long', year: 'numeric' });
    let t = `Für 0 cm bis ${end} brauchst du im Schnitt ${num(p.need)} cm pro Monat.`;
    if (p.rate != null) t += p.rate >= p.need ? ` Zuletzt waren es ${num(p.rate)} cm pro Monat – das reicht.` : p.rate > 0 ? ` Zuletzt waren es ${num(p.rate)} cm pro Monat – das ist zu langsam. Halte die fünf Einheiten pro Woche ein und wiederhole den Engpass-Check.` : ' Seit der ersten Messung hat sich nichts bewegt – wiederhole den Engpass-Check, wahrscheinlich hat sich dein Engpass verschoben.';
    return t;
  }

  // ---------- Stufen-Vorschlag aus dem Check ----------
  function suggest() {
    const sc = scores(); if (!sc) return {};
    const mp = meas('pancake').slice(-1)[0], ms = meas('split').slice(-1)[0], p = sc.pancake, s = sc.split;
    const pan = mp && mp.value <= 15 ? 6 : mp && mp.value <= 30 ? (p.act === 0 ? 5 : 4) : p.tilt >= 2 ? 1 : p.ham >= 2 ? 2 : 3;
    const spl = ms && ms.value <= 10 ? 7 : ms && ms.value <= 25 ? 6 : ms && ms.value <= 40 ? 5 : s.rot >= 2 ? 1 : s.act >= 3 ? 2 : 4;
    return { pancake: pan, split: spl };
  }
  const setStep = (goal, n) => { const g = S().goals[GID[goal]] || (S().goals[GID[goal]] = { step: 1, logs: [] }); g.step = n; g.done = false; };

  // ---------- Darstellung ----------
  const ol = (arr) => arr && arr.length ? `<ol class="steps">${arr.map(x => `<li>${e(x)}</li>`).join('')}</ol>` : '';
  function howHTML(it) {
    const x = it.ex, stp = it.step;
    if (x) return `${ol(x.steps_de)}<p><span class="tag">Hier spürst du es</span> ${e(x.feel_de || '')}</p><p><span class="tag">Zurück, wenn</span> ${e(x.stop_de || '')}</p><p><span class="tag">Wozu</span> ${e(x.why_de || '')}</p>`;
    return `${ol(stp.cues_de)}${(stp.mistakes_de || []).length ? `<p><span class="tag">Typische Fehler</span> ${e(stp.mistakes_de.join(' · '))}</p>` : ''}`;
  }
  function itemHTML(it, open) {
    const x = it.ex, t = x && x.timer, src = it.step ? null : x.src;
    // Eigenes Video der Übung (Stay Flexy) vor dem Video der Ziel-Stufe
    const cl = x && x.clip ? clipHTML(x, 'clip-sm') : it.step ? clipHTML(it.step, 'clip-sm') : clip(src, 'clip-sm');
    return `<div class="drill fx-item"><span class="eyebrow">${e(it.role)} · ${it.min} min</span><b>${e(it.name)}</b>
      ${it.why ? `<p><span class="tag">Engpass</span> ${e(it.why)}</p>` : ''}<p><span class="tag">Dosis</span> ${e(it.dose || '')}</p>
      ${it.crit ? `<p><span class="tag">Nächste Stufe, wenn</span> ${e(it.crit)}</p>` : ''}${it.lt && x && x.kind_de === 'Anspannen-Entspannen' ? '<p class="hint">Heute nur locker halten – die Schritte mit Anspannen lässt du weg.</p>' : ''}${cl}
      <details class="more"${open ? ' open' : ''}><summary>So geht’s</summary>${howHTML(it)}</details>
      ${t ? `<button class="btn btn-ghost btn-sm" data-act="flex-timer" data-id="${e(x.id)}">⏱ Timer${t.restName ? ' (eine Runde)' : ''}</button>` : ''}
      ${it.goal ? `<button class="link-row" data-act="goal-open" data-id="${e(it.goal)}"><span>Wert eintragen · alle Stufen</span><span>›</span></button>` : ''}</div>`;
  }
  // Zeilen für die Block-Übersicht (Plan-Ansicht)
  function lines(b, date) {
    const mode = b.flex || 'light', m = MODES[mode] || MODES.light;
    const out = [`${m[0]} · ${m[1]} min zusätzlich zur Einheit. Kostet keine Finger und zählt nicht in die Trainingslast.`];
    plan(mode).forEach(it => out.push(`${it.role}: ${it.name} – ${it.dose}`));
    if (!st().check) out.push('Noch kein Engpass-Check: Der Block nimmt die häufigste Reihenfolge. Mit dem Check (5–10 min) sortiert er nach dem, was dich wirklich bremst.');
    else if (measDue() && mode !== 'light') out.push('Heute messen: Brust–Boden im Pancake und Schritt–Boden im Spagat (alle vier Wochen).');
    return out;
  }
  const link = () => `<button class="link-row" data-act="flex-open"><span>Übungen mit Videos, Engpass und Messwerte</span><span>›</span></button>`;
  // Im Session-Modus: jede Übung mit Videostelle, Erklärung und Timer
  function live(b) {
    const mode = b.flex || 'light';
    return plan(mode).map(it => itemHTML(it)).join('') + link();
  }

  function goalCard(goal) {
    const t = target(goal), ls = limits(goal), top = ls[0], sc = scores(), p = pace(goal), sg = suggest()[goal];
    const best = []; const seen = {};
    ls.slice(0, 2).forEach(l => { if (l.score < 1 && best.length) return; const c = cands(goal, l.id, l.score).find(id => !seen[id]); if (c) { seen[c] = 1; best.push({ x: exOf(c), l }); } });
    const flag = goal === 'split' && sc && F.flags && F.flags[sc.where];
    return `<article class="card"><header class="card-head"><h3>${GNAME[goal]}</h3><span class="meta">${t ? (t.done ? 'geschafft' : `Stufe ${t.n}/${t.total}`) : ''}</span></header>
      <p class="fx-val">${p ? `<b>${num(p.last.value)} cm</b> ${MLABEL[goal]} über dem Boden${p.first !== p.last ? ` <span class="meta">Start ${num(p.first.value)} cm am ${e(D.fmt(p.first.date))}</span>` : ''}` : '<b>–</b> noch nicht gemessen'}</p>
      ${p && p.first !== p.last ? `<span class="pbar"><i style="width:${p.pct}%"></i></span>` : ''}
      <p class="hint">${e(paceText(goal))}</p>
      ${sc ? `<p><span class="tag">Dein Engpass</span> <b>${e(top.score ? limOf(top.id).name_de : 'keiner im Check')}</b>${top.score ? ` (${WORD[Math.min(3, top.score)]})` : ''}</p><p class="hint">${e(top.score ? limOf(top.id).what_de : 'Alle Tests sind gut. Dir fehlt vor allem Zeit in der Zielposition – der Block setzt deshalb auf Anspannen-Entspannen und aktives Halten.')}</p>
        <ul class="fx-bars">${ls.map(l => `<li><span>${e(limOf(l.id).name_de)}</span><span class="pbar"><i style="width:${Math.round(l.score / 3 * 100)}%"></i></span><em>${WORD[Math.min(3, l.score)]}</em></li>`).join('')}</ul>`
        : '<p class="banner tone-muted">Noch kein Engpass-Check. Bis dahin nimmt der Block die Reihenfolge, die bei den meisten Kletterern passt.</p>'}
      ${flag ? `<p class="banner tone-orange">${e(flag)}</p>` : ''}
      <span class="eyebrow">Das bringt jetzt am meisten</span>
      ${best.map((r, i) => `<button class="link-row" data-act="flex-ex" data-id="${e(r.x.id)}"><span>${i + 1}. <b>${e(r.x.name_de)}</b> – ${e(limOf(r.l.id).name_de)}</span><span>Video ›</span></button>`).join('')}
      ${t && sg && sg !== t.n && !t.done ? `<button class="btn btn-ghost btn-block" data-act="flex-step" data-goal="${goal}" data-n="${sg}">Nach dem Check passt Stufe ${sg} – übernehmen</button>` : ''}
      <button class="link-row" data-act="goal-open" data-id="${GID[goal]}"><span>Alle Stufen mit Videos${t ? ` · jetzt: ${e(t.name)}` : ''}</span><span>›</span></button></article>`;
  }
  function weekDone() { const mon = D.monday(D.today()); return st().done.filter(d => d >= mon && d <= D.add(mon, 6)).length; }
  function open(mode) {
    mode = mode && MODES[mode] ? mode : modeOn(D.today());
    const m = MODES[mode], c = st().check, doneToday = st().done.indexOf(D.today()) >= 0, n = weekDone();
    sheet('Beweglichkeit', `<p class="lead">Ziel: voller Pancake und Mittelspagat. Drei Dehn-Einheiten pro Woche, jeweils am Ende der Trainingstage.</p>
      <p class="meta">Diese Woche erledigt: ${n} von 3${c ? ` · Engpass-Check vom ${e(D.fmt(c.date))}` : ''}</p>
      <div class="actions"><button class="btn ${c ? 'btn-ghost' : 'btn-primary'}" data-act="flex-check">${c ? 'Check wiederholen' : 'Engpass-Check starten'}</button><button class="btn ${c && measDue() ? 'btn-primary' : 'btn-ghost'}" data-act="flex-measure">Messen</button></div>
      ${goalCard('pancake')}${goalCard('split')}
      <h4 class="sec-h">Heute: ${e(m[0])} · ${m[1]} min</h4>
      <p class="hint">${mode === 'light' ? 'Heute ist kein Trainingstag oder eine Entlastungswoche: nur locker halten und aktiv bewegen.' : 'Direkt nach dem Training, solange du warm bist. Reihenfolge einhalten: erst der Engpass, dann die Zielposition.'}</p>
      ${plan(mode).map(it => itemHTML(it, true)).join('')}
      <button class="btn ${doneToday ? 'btn-ghost' : 'btn-primary'} btn-block" data-act="flex-done">${doneToday ? '✓ Heute erledigt – zurücknehmen' : 'Dehnblock heute erledigt'}</button>
      <h4 class="sec-h">So dehnst du richtig</h4>
      ${(F.rules || []).map((r, i) => `<details class="more"${i < 2 ? ' open' : ''}><summary>${e(r.title_de)}</summary><p>${e(r.text_de)}</p></details>`).join('')}
      <details class="more"><summary>Dein Wochenrhythmus</summary><ul class="points"><li>Montag nach dem Training: Schwerpunkt Pancake (27 min).</li><li>Mittwoch nach dem Training: Schwerpunkt Mittelspagat (27 min).</li><li>Freitag nach dem Training: beide Zielpositionen (27 min).</li><li>In Entlastungs-, Test- und Taper-Wochen: nur die leichte Version, damit die Beine frisch bleiben.</li></ul></details>
      <details class="more"><summary>Alle Übungen (${EX.length})</summary>${EX.map(x => `<button class="link-row" data-act="flex-ex" data-id="${e(x.id)}"><span><b>${e(x.name_de)}</b> · ${e(x.kind_de)}</span><span>Video ›</span></button>`).join('')}</details>
      ${(F.sources || []).length ? `<p class="src">Quellen: ${F.sources.map(s => `<a href="${e(s.url)}" target="_blank" rel="noopener">${e(s.label)}</a>`).join(' · ')}</p>` : ''}`, { tall: true });
  }
  const reopen = (el, mode) => { const w = el && el.closest && el.closest('.sheet-wrap'); if (w) closeSheet(w); UI.render(); setTimeout(() => open(mode), 210); };

  A['flex-open'] = (el) => open(el && el.dataset ? el.dataset.mode : null);
  A['flex-ex'] = (el) => {
    const x = exOf(el.dataset.id); if (!x) return;
    sheet(x.name_de, `<p class="meta">${e(x.kind_de)}</p><p class="lead">${e(x.why_de)}</p>${x.clip ? clipHTML(x) : clip(x.src)}
      <h4 class="sec-h">So geht’s</h4>${ol(x.steps_de)}
      <p><span class="tag">Hier spürst du es</span> ${e(x.feel_de || '')}</p><p><span class="tag">Zurück, wenn</span> ${e(x.stop_de || '')}</p>
      <h4 class="sec-h">Dosis</h4><ul class="points"><li>Nach dem Training: ${e(x.dose_de)}</li><li>Leichte Version (Entlastungswoche): ${e(x.light_de)}</li></ul>
      ${x.timer ? `<button class="btn btn-ghost btn-block" data-act="flex-timer" data-id="${e(x.id)}">⏱ Timer${x.timer.restName ? ' (eine Runde)' : ''}</button>` : ''}`, { tall: true });
  };
  A['flex-timer'] = (el) => {
    const x = exOf(el.dataset.id), t = x && x.timer; if (!t) return;
    Timer.open({ label: x.name_de, prep: 10, work: t.work, rest: t.rest || 0, reps: t.reps || 1, workName: t.workName || 'Halten', restName: t.restName, repName: t.restName ? 'Durchgang' : 'Satz' });
  };
  A['flex-done'] = (el) => {
    const d = st().done, i = d.indexOf(D.today());
    if (i >= 0) d.splice(i, 1); else d.push(D.today());
    Store.save(); toast(i >= 0 ? 'Zurückgenommen.' : 'Dehnblock eingetragen.'); reopen(el);
  };
  A['flex-step'] = (el) => { setStep(el.dataset.goal, +el.dataset.n); Store.save(); toast(`${GNAME[el.dataset.goal]}: Stufe ${el.dataset.n}.`); reopen(el); };

  // ---------- Engpass-Check ----------
  const measFields = () => {
    const g = (id) => (LIB.goals || []).find(x => x.id === id) || {};
    return `<div class="grid2">${field('Pancake: Brust–Boden in cm', '<input type="number" name="m_pancake" step="0.5" min="0" max="120" inputmode="decimal">')}${field('Mittelspagat: Schritt–Boden in cm', '<input type="number" name="m_split" step="0.5" min="0" max="120" inputmode="decimal">')}</div>
      <details class="more"><summary>So misst du den Pancake</summary><p>${e(g('pancake').measure_de || '')}</p></details>
      <details class="more"><summary>So misst du den Mittelspagat</summary><p>${e(g('middle-split').measure_de || '')}</p></details>`;
  };
  A['flex-check'] = (el) => {
    const w = el && el.closest && el.closest('.sheet-wrap'); if (w) closeSheet(w);
    const prev = (st().check || {}).a || {};
    setTimeout(() => sheet('Engpass-Check', `<div class="form" id="fx-check"><p class="hint">Sieben kurze Tests, zusammen 5–10 Minuten. Mach sie aufgewärmt, am besten nach einer Einheit. Ehrlich antworten: Es geht nicht um ein gutes Ergebnis, sondern darum, was dich bremst. Alle sechs Wochen wiederholen.</p>
      ${TESTS.map((t, i) => `<div class="fx-test"><span class="eyebrow">Test ${i + 1} von ${TESTS.length}</span><b>${e(t.name_de)}</b><p>${e(t.how_de)}</p>${clip(t.src, 'clip-sm')}
        <div class="opts"><input type="hidden" name="t_${e(t.id)}" data-num value="${prev[t.id] == null ? '' : prev[t.id]}">${t.options.map((o, k) => `<button type="button" class="opt" data-act="pick" data-v="${k}" aria-pressed="${prev[t.id] === k}">${e(o[0])}</button>`).join('')}</div></div>`).join('')}
      <span class="eyebrow">Messen</span><p class="hint">Freiwillig, aber damit sieht die App dein Tempo und schlägt die passende Stufe vor.</p>${measFields()}
      <button class="btn btn-primary btn-block" data-act="flex-check-save">Auswerten</button></div>`, { tall: true }), w ? 210 : 0);
  };
  A['flex-check-save'] = (el) => {
    const w = el.closest('.sheet-wrap'), f = readForm(w), a = {};
    const open_ = TESTS.filter(t => { const v = f['t_' + t.id]; if (v == null || isNaN(v)) return true; a[t.id] = v; return false; });
    if (open_.length) { toast(open_.length === 1 ? `Noch offen: ${open_[0].name_de}.` : `Noch ${open_.length} Tests offen.`); return; }
    const fresh = { pancake: !S().goals[GID.pancake], split: !S().goals[GID.split] };
    st().check = { date: D.today(), a };
    saveMeas('pancake', f.m_pancake); saveMeas('split', f.m_split);
    const sg = suggest(); ['pancake', 'split'].forEach(g => { if (fresh[g] && sg[g]) setStep(g, sg[g]); });   // nur setzen, wenn du die Stufe noch nie selbst gewählt hast
    Store.save(); toast('Ausgewertet – dein Dehnblock ist neu sortiert.'); reopen(el);
  };
  A['flex-measure'] = (el) => {
    const w = el && el.closest && el.closest('.sheet-wrap'); if (w) closeSheet(w);
    setTimeout(() => sheet('Messen', `<div class="form" id="fx-meas"><p class="hint">Alle vier Wochen, immer gleich aufgewärmt – am besten am Freitag nach dem Dehnblock. Trag ein, was du gemessen hast; ein Feld darf leer bleiben.</p>${measFields()}
      <button class="btn btn-primary btn-block" data-act="flex-measure-save">Speichern</button></div>`, { tall: true }), w ? 210 : 0);
  };
  A['flex-measure-save'] = (el) => {
    const f = readForm(el.closest('.sheet-wrap'));
    const ok = [saveMeas('pancake', f.m_pancake), saveMeas('split', f.m_split)].some(Boolean);
    if (!ok) { toast('Mindestens einen Wert eintragen.'); return; }
    Store.save(); toast('Messwerte gespeichert.'); reopen(el);
  };

  // Fortschritt je Ziel 0–1: erreichte Stufen, oder – sobald gemessen – der Weg von der ersten Messung bis 0 cm, was weiter ist
  function progress(goal) {
    const t = target(goal), p = pace(goal);
    const stage = t ? (t.done ? 1 : (t.n - 1) / t.total) : 0, cm = p ? p.pct / 100 : null;
    return { stage, cm, v: Math.max(stage, cm || 0), n: t ? t.n : null, total: t ? t.total : null, last: p ? p.last.value : null };
  }

  // ---------- Einbindung ----------
  // Karte im Fortschritt-Tab
  function card() {
    const row = (goal) => { const t = target(goal), p = pace(goal), l = limits(goal)[0]; return `<button class="goal-row" data-act="flex-open"><span class="goal-main"><b>${GNAME[goal]}</b><em>${t ? `Stufe ${t.n}/${t.total}` : ''}${st().check && l.score ? ` · Engpass: ${e(limOf(l.id).name_de)}` : ''}</em>${p && p.first !== p.last ? `<span class="pbar"><i style="width:${p.pct}%"></i></span>` : ''}</span><span class="goal-pct">${p ? num(p.last.value) + '<small> cm</small>' : '–'}</span></button>`; };
    return `<article class="card"><header class="card-head"><h3>Beweglichkeit</h3><span class="meta">${weekDone()} von 3 diese Woche</span></header>${row('pancake')}${row('split')}
      <p class="hint">${st().check ? (measDue() ? 'Die letzte Messung ist über vier Wochen her – Zeit für eine neue.' : 'Der Dehnblock am Ende jeder Einheit ist nach deinem Engpass sortiert.') : 'Mach einmal den Engpass-Check: sieben kurze Tests zeigen, was dich gerade bremst.'}</p>
      <div class="actions"><button class="btn btn-ghost" data-act="flex-open">Dehnblock & Videos</button><button class="btn btn-ghost" data-act="${st().check ? 'flex-measure' : 'flex-check'}">${st().check ? 'Messen' : 'Engpass-Check'}</button></div></article>`;
  }
  // Karte auf „Heute“: nur wenn etwas zu tun ist
  function todayCard() {
    if (!S().profile.onboarded) return '';
    if (!st().check) return `<article class="card"><span class="eyebrow">Beweglichkeit</span><h3>Was bremst deinen Pancake?</h3><p class="hint">Sieben kurze Tests, 5–10 Minuten. Danach sortiert die App den Dehnblock nach deinem Engpass und zeigt dir die Übungen, die jetzt am meisten bringen.</p><button class="btn btn-ghost btn-block" data-act="flex-check">Engpass-Check starten</button></article>`;
    if (measDue()) return `<article class="card"><span class="eyebrow">Beweglichkeit</span><h3>Zeit zum Messen</h3><p class="hint">Die letzte Messung von Pancake und Mittelspagat ist über vier Wochen her.</p><button class="btn btn-ghost btn-block" data-act="flex-measure">Messen</button></article>`;
    return '';
  }
  // Ruhetag-Routine: danach die leichte Version
  function routineHTML() {
    return `<h4 class="sec-h">Danach: Dehnblock leicht (10 min)</h4><p class="hint">Nur locker halten und aktiv bewegen. Das Anspannen-Entspannen gehört an die Trainingstage.</p>${plan('light').map(it => itemHTML(it)).join('')}${link()}`;
  }
  // Hinweis oben im Ziel (Pancake, Mittelspagat)
  function goalNote(goalId) {
    const goal = goalId === GID.pancake ? 'pancake' : goalId === GID.split ? 'split' : null; if (!goal) return '';
    const l = limits(goal)[0];
    return `<button class="link-row" data-act="flex-open"><span>${st().check ? (l.score ? `Dein Engpass: <b>${e(limOf(l.id).name_de)}</b>` : 'Kein einzelner Engpass im Check') : 'Engpass-Check noch offen'} · Dehnblock</span><span>›</span></button>`;
  }
  // Im Session-Modus abgehakt: als Dehn-Einheit zählen
  function onCheck(b, on, date) {
    if (!b || b.t !== 'flex') return;
    const d = st().done, i = d.indexOf(date);
    if (on && i < 0) d.push(date); else if (!on && i >= 0) d.splice(i, 1);
  }

  window.Flex = { progress, weekDone, plan, lines, live, link, open, card, todayCard, routineHTML, goalNote, onCheck, limits, scores, suggest, modeOn, measDue, exercises: EX, tests: TESTS };
})();
