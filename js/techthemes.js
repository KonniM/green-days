/* Green Days — Technik systematisch: 7 Themen, 30 Punkte, je Punkt 5 kleine Teil-Schritte (Basis → Feinschliff).
   Jeden Teil-Schritt schätzt du selbst auf einer Skala 0–4 ein, je nachdem, wo er schon klappt:
   0 noch nicht · 1 bewusst an leichten Bouldern · 2 läuft dort von selbst · 3 nah am Limit/am Board · 4 am Limit, müde, am Fels.
   Der Fokus folgt dem Trainingsblock (data/tech_themes.json → phases): je 2 Wochen ein Paar, Woche 1 lernen, Woche 2 anwenden.
   Gewählt werden die Punkte mit der schwächsten Einschätzung. Der Technik-Wert ist der Schnitt aller Teil-Schritte in Prozent. */
(function () {
  'use strict';
  const { e, S, LIB, sheet, closeSheet } = UI;
  const A = UI.actions;
  const TD = LIB.tthemes || {};
  const THEMES = TD.themes || [], PH = TD.phases || {}, WHY = TD.phase_why || {};
  const POINTS = [].concat.apply([], THEMES.map(t => t.points.map(p => Object.assign({ theme: t.id }, p))));
  const byId = (id) => POINTS.find(p => p.id === id) || null;
  const pointOfSkill = (id) => POINTS.find(p => p.skills.indexOf(id) >= 0) || null;
  const themeOf = (id) => THEMES.find(t => t.id === id) || null;
  // Video je Teil-Schritt: clip = YouTube-Ausschnitt, reel = Instagram-Reel, extra = weitere Videos (ids aus LIB.vtips)
  const tipOf = (id) => window.Tech && Tech.tip ? Tech.tip(id) : null;
  const mediaOf = (s) => [tipOf(s.clip), tipOf(s.reel)].filter(Boolean);
  // Frühere Selbsteinschätzung (1–4) des ganzen Punkts: nur noch als Hinweis bei Gleichstand in der Auswahl
  const level = (p) => S().skillLevels[p.id] || Math.max(0, ...p.skills.map(id => S().skillLevels[id] || 0));

  // ---------- Teil-Schritte und Skala ----------
  const SCALE = ['noch nicht', 'bewusst, an leichten Bouldern', 'läuft an leichten Bouldern von selbst', 'klappt nah am Limit und am Board', 'klappt am Limit, müde und am Fels'];
  const stepsOf = (p) => p.steps && p.steps.length ? p.steps : (p.fine_de || []).map(x => ({ de: x }));
  const rMap = () => S().techRatings || (S().techRatings = {});
  const rating = (p, i) => rMap()[p.id + ':' + i];                       // undefined = noch nicht eingeschätzt
  const ptScore = (p) => { const st = stepsOf(p); return st.length ? st.reduce((a, _, i) => a + (rating(p, i) || 0), 0) / (4 * st.length) : 0; };
  // Der schwächste Teil-Schritt (bei Gleichstand der frühere, also der grundlegendere) ist der, an dem du gerade arbeitest
  const weakest = (p) => { const st = stepsOf(p); let k = -1; st.forEach((_, i) => { if (k < 0 || (rating(p, i) || 0) < (rating(p, k) || 0)) k = i; }); return k < 0 ? null : { i: k, s: st[k], v: rating(p, k) || 0 }; };
  function levelVal() {
    let sum = 0, n = 0, rated = 0, hi = 0, rsum = 0;
    POINTS.forEach(p => stepsOf(p).forEach((_, i) => { const v = rating(p, i); n++; if (v != null) { rated++; rsum += v; sum += v; if (v >= 3) hi++; } }));
    return { pct: n ? Math.round(sum / (4 * n) * 100) : 0, total: n, rated, hi, avg: rated ? rsum / rated : 0, points: POINTS.length };
  }

  // ---------- Fokus: je Phase, in 2-Wochen-Abschnitten ----------
  const slotOf = (w) => { const slot = Math.floor(w.i / 2), k = w.i % 2; return { key: w.phase.id + ':' + slot, slot, k, single: slot * 2 + 1 >= w.phase.weeks, start: D.add(w.monday, -7 * k) }; };
  const phasePts = (w) => (PH[w.phase.id] || []).map(byId).filter(Boolean);
  // Schwächste Einschätzung zuerst; bei Gleichstand die in dieser Phase seltener drangewesenen, dann die Reihenfolge der Phase
  // (die wichtigsten Punkte des Blocks stehen vorn). Punkte, die du früher als sicher/automatisch eingeschätzt hast, rutschen nach hinten.
  function ranked(w, used) {
    const l = phasePts(w).length ? phasePts(w) : POINTS, u = used || {};
    return l.map((p, i) => ({ p, i, sc: Math.round(ptScore(p) * 20) })).sort((a, b) => a.sc - b.sc || (u[a.p.id] || 0) - (u[b.p.id] || 0) || (level(a.p) >= 3) - (level(b.p) >= 3) || a.i - b.i).map(x => x.p);
  }
  function focus(w) {
    if (!w || !w.phase) return null;
    const s = slotOf(w), F = S().techFocus || (S().techFocus = {}), ov = (S().techOverride || {})[s.key];
    const prev = s.slot > 0 ? focus(Plan.weekAt(D.add(s.start, -7))) : null, used = Object.assign({}, prev ? prev.used : {});
    let ids = ov || F[s.key];
    if (!ids) {
      ids = ranked(w, used).slice(0, 2).map(p => p.id);
      if (s.start <= D.today()) { F[s.key] = ids; Store.save(); }   // ab Beginn des Abschnitts fest – neue Einschätzungen ändern das laufende Paar nicht
    }
    const points = ids.map(byId).filter(Boolean); if (!points.length) return null;
    points.forEach(p => { used[p.id] = (used[p.id] || 0) + 1; });
    const mode = w.week.deload || w.week.test ? 'festigen' : s.single || s.k === 1 ? 'anwenden' : 'lernen';
    return { points, mode, slot: s, used, theme: themeOf(points[0].theme), why: WHY[w.phase.id] || '' };
  }
  const MODE = {
    lernen: { name: 'Lernwoche', line: 'Lernwoche: langsam und bewusst. Jeder Zug so, dass der Punkt sauber sitzt – lieber einen Boulder dreimal richtig als drei neue.' },
    anwenden: { name: 'Anwendungswoche', line: 'Anwendungswoche: dieselben zwei Punkte unter Druck – zügig, onsight, wechselnde Winkel. In den harten Teilen der Woche (Board, Limit) bewusst anwenden und danach die Teil-Schritte neu einschätzen.' },
    festigen: { name: 'Festigen', line: 'Leichte Woche: bekannte Boulder flüssig klettern, die zwei Punkte ohne Nachdenken.' }
  };
  const names = (f) => f.points.map(p => p.name_de).join(' + ');

  // ---------- Darstellung ----------
  const legendHTML = () => `<details class="tt-legend"><summary>Skala 0–4: so schätzt du ein</summary><ul class="tt-leg">${SCALE.map((x, i) => `<li><b>${i}</b><span>${e(x)}</span></li>`).join('')}</ul>
    <p class="hint">Bewerte jeden Teil-Schritt danach, wo er schon zuverlässig klappt. Hochstufen, sobald es stimmt – auch wieder runter, wenn es nicht mehr hält.</p></details>`;
  // Genauer: was im Video gesagt wird und weitere Videos zum selben Teil-Schritt (eingeklappt)
  function stepMore(s) {
    const m = tipOf(s.clip) || tipOf(s.reel), ex = (s.extra || []).map(tipOf).filter(Boolean);
    const body = (m ? Tech.tipNotes(m) : '') + (ex.length ? `<h4 class="tt-h">Weitere Videos dazu</h4>${ex.map(t => Tech.tipHTML(t, true)).join('')}` : '');
    return body ? `<details class="tt-more"><summary>Aus dem Video${ex.length ? ` · ${ex.length} ${ex.length === 1 ? 'weiteres' : 'weitere'}` : ''}</summary>${body}</details>` : '';
  }
  const stepHTML = (p, s, i) => { const v = rating(p, i), md = mediaOf(s);
    return `<div class="tt-step"><div class="tt-step-h"><b>${e(s.de)}</b><span class="tt-step-v">${v == null ? 'noch nicht eingeschätzt' : v + ' · ' + e(SCALE[v])}</span></div>${s.how_de ? `<p>${e(s.how_de)}</p>` : ''}
      ${md.map(Tech.tipMedia).join('')}${s.more_de ? `<p class="tt-more-t">${e(s.more_de)}</p>` : ''}${stepMore(s)}
      <div class="tt-scale" role="radiogroup" aria-label="Einschätzung 0 bis 4">${SCALE.map((t, k) => `<button type="button" role="radio" data-act="tt-rate" data-id="${e(p.id)}" data-i="${i}" data-v="${k}" aria-checked="${v === k}" aria-label="${k}: ${e(t)}">${k}</button>`).join('')}</div></div>`; };
  const pctTag = (p) => `<span class="tt-pct">${Math.round(ptScore(p) * 100)} %</span>`;
  function pointHTML(p, full) {
    const errs = p.errors_de || [], wk = weakest(p);
    // Kurzform (Heute): Cue und der schwächste Teil-Schritt mit seinem Video
    if (!full) return `<div class="tt-point"><b>${e(p.name_de)}</b><p>${e(p.cue_de)}</p>${wk ? `<p class="tt-next">Besonders: ${e(wk.s.de)} (${rating(p, wk.i) == null ? 'noch nicht eingeschätzt' : 'jetzt ' + wk.v + '/4'})</p>${mediaOf(wk.s).slice(0, 1).map(Tech.tipMedia).join('')}` : ''}</div>`;
    const det = (errs.length ? `<details class="tt-det"><summary>Typische Fehler (${errs.length})</summary>${errs.map(x => `<div class="tt-err"><span>${e(x.sign_de)}</span><span>→ ${e(x.fix_de)}</span></div>`).join('')}</details>` : '')
      + (window.Tech && Tech.pointTips ? Tech.pointTips(p) : '');
    return `<div class="tt-point" id="tt-${e(p.id)}"><div class="tt-point-h"><b>${e(p.name_de)}</b>${pctTag(p)}</div><p>${e(p.cue_de)}</p>
      <div class="tt-steps">${stepsOf(p).map((s, i) => stepHTML(p, s, i)).join('')}</div>${det}</div>`;
  }
  const themeHTML = (t) => `<p class="lead">${e(t.one_de)}</p>${legendHTML()}${t.points.map(p => pointHTML(p, true)).join('')}`;
  A['tt-open'] = (el) => { const t = themeOf(el.dataset.id); if (t) sheet(t.name_de, themeHTML(t), { tall: true }); };
  A['tt-rate'] = (el) => {
    const p = byId(el.dataset.id), i = +el.dataset.i, v = +el.dataset.v; if (!p) return;
    const k = p.id + ':' + i, m = rMap();
    if (m[k] === v) delete m[k]; else m[k] = v;                    // nochmal tippen = Einschätzung zurücknehmen
    const h = S().techHist || (S().techHist = []), pct = levelVal().pct, last = h[h.length - 1];   // Verlauf: ein Wert pro Tag
    if (last && last.date === D.today()) last.pct = pct; else h.push({ date: D.today(), pct });
    Store.save();
    const box = el.closest('.tt-step'); if (box) box.outerHTML = stepHTML(p, stepsOf(p)[i], i);
    const pt = document.querySelector(`#tt-${CSS.escape(p.id)} .tt-pct`); if (pt) pt.outerHTML = pctTag(p);
    if (UI.render) UI.render();
  };

  // Fokus-Sheet: beide Punkte mit allen Teil-Schritten, dazu warum sie jetzt dran sind
  function focusHTML(w) {
    const f = focus(w); if (!f) return '<p class="empty">Außerhalb des Plans gibt es keinen Technik-Fokus.</p>';
    return `<p class="meta">${e(w.phase.short)} · ${MODE[f.mode].name}</p><p class="lead">${e(MODE[f.mode].line)}</p>
      ${f.why ? `<p class="hint">Warum diese Punkte jetzt: ${e(f.why)}</p>` : ''}${legendHTML()}${f.points.map(p => pointHTML(p, true)).join('')}
      <button class="btn btn-ghost btn-block" data-act="skill-swap" data-mon="${w.monday}">Andere Punkte wählen</button>`;
  }
  A['tf-open'] = (el) => { const w = Plan.weekAt(el.dataset.mon || D.today()); sheet('Technik-Fokus', focusHTML(w), { tall: true }); };

  // ---------- Wissen-Tab: Wert + Fokus oben, dann die 7 Themen ----------
  function topCard() {
    const v = levelVal(), w = Plan.weekAt(D.today()), f = focus(w);
    return `<article class="card tt-top"><span class="eyebrow">Technik</span>
      <h3>${v.pct} %</h3><span class="pbar pbar-lg"><i style="width:${Math.max(2, v.pct)}%"></i></span>
      <p class="meta">${v.rated} von ${v.total} Teil-Schritten eingeschätzt · ${v.hi} ${v.hi === 1 ? 'klappt' : 'klappen'} am Limit</p>
      ${f ? `<button class="link-row" data-act="tf-open" data-mon="${w.monday}"><span>Jetzt dran (${MODE[f.mode].name}): <b>${e(names(f))}</b></span><span>›</span></button>` : ''}</article>`;
  }
  const themePct = (t) => Math.round(t.points.reduce((a, p) => a + ptScore(p), 0) / t.points.length * 100);
  function listHTML() {
    return topCard() + THEMES.map(t => `<button class="lib-card tt-card" data-act="tt-open" data-id="${e(t.id)}"><span class="lib-main"><b>${e(t.name_de)}</b><em>${e(t.one_de)}</em>
        <span class="pbar"><i style="width:${themePct(t)}%"></i></span></span><span class="lib-side"><span class="vid">${themePct(t)} %</span></span></button>`).join('');
  }
  // Heute: das Paar mit Modus und dem schwächsten Teil-Schritt je Punkt
  function weekCard(w) {
    const f = focus(w); if (!f) return '';
    return `<article class="card"><header class="card-head"><span class="eyebrow">Technik · ${MODE[f.mode].name}</span><button class="btn btn-ghost btn-sm" data-act="skill-swap" data-mon="${w.monday}">Ändern</button></header>
      ${f.points.map(p => pointHTML(p, false)).join('')}
      <button class="link-row" data-act="tf-open" data-mon="${w.monday}"><span>Teil-Schritte einschätzen</span><span>›</span></button></article>`;
  }
  // Session: Zeilen für den Technik-Block
  function blockLines(w) {
    const f = focus(w); if (!f) return null;
    const lines = [MODE[f.mode].line].concat(f.points.map(p => `${p.name_de}: ${p.cue_de}`));
    if (f.mode !== 'festigen') f.points.forEach(p => { const wk = weakest(p); if (wk) lines.push(`Besonders (${p.name_de}): ${wk.s.de}${wk.s.how_de ? ' – ' + wk.s.how_de : ''}`); });
    return { theme: f.theme, focus: f, lines };
  }
  // Board- und Limit-Blöcke: eine Zeile, damit der Fokus nicht nur im Technik-Block stattfindet
  const boardLine = (w) => { const f = focus(w); return !f || f.mode === 'festigen' ? null : f.mode === 'lernen' ? `Technik-Fokus mitnehmen: ${names(f)}.` : `Technik-Fokus anwenden: ${names(f)}.`; };
  // Fokus wählen: erst die Punkte, die zum Block passen, dann alle
  function swapHTML(w) {
    const f = focus(w); if (!f) return '';
    const key = f.slot.key, cur = f.points.map(p => p.id), own = phasePts(w);
    const btn = (p) => `<button class="link-row${cur.indexOf(p.id) >= 0 ? ' is-cur' : ''}" data-act="tt-set" data-key="${e(key)}" data-mon="${w.monday}" data-id="${e(p.id)}"><span>${e(p.name_de)}</span><span>${Math.round(ptScore(p) * 100)} %</span></button>`;
    return `<p class="hint">Gilt für diesen 2-Wochen-Abschnitt. Du wählst einen Punkt, der zweite ist der schwächste passende dazu. Rechts steht, wie weit der Punkt nach deiner Einschätzung ist.</p>
      ${(S().techOverride || {})[key] ? `<button class="btn btn-ghost btn-block" data-act="tt-auto" data-key="${e(key)}">Wieder automatisch wählen</button>` : ''}
      ${own.length ? `<h3 class="list-h">Passend zu ${e(w.phase.short)}</h3>${own.map(btn).join('')}` : ''}
      ${THEMES.map(t => `<h3 class="list-h">${e(t.name_de)}</h3>` + t.points.map(p => btn(Object.assign({ theme: t.id }, p))).join('')).join('')}`;
  }
  A['tt-set'] = (el) => {
    const w = Plan.weekAt(el.dataset.mon), f = focus(w), id = el.dataset.id, other = ranked(w, f ? f.used : {}).find(p => p.id !== id);
    (S().techOverride || (S().techOverride = {}))[el.dataset.key] = [id].concat(other ? [other.id] : []);
    Store.save(); closeSheet(el.closest('.sheet-wrap')); UI.render();
  };
  A['tt-auto'] = (el) => { const k = el.dataset.key; delete S().techOverride[k]; delete S().techFocus[k]; Store.save(); closeSheet(el.closest('.sheet-wrap')); UI.render(); };

  // Fortschritt
  const share = levelVal;
  const themeStats = () => THEMES.map(t => ({ t: t.id, name: t.name_de, n: t.points.length, pct: themePct(t) }));

  window.TT = { THEMES, POINTS, SCALE, level, stepsOf, rating, ptScore, focus, focusHTML, listHTML, weekCard, blockLines, boardLine, swapHTML, share, levelVal, themeStats, pointOfSkill };
})();
