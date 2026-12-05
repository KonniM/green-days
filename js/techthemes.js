/* Green Days — Technik systematisch: 7 Themen, 30 Punkte, je Punkt drei Prüfsteine (7A, 7C, 8A).
   Der Fokus folgt dem Trainingsblock: jede Phase hat ihre passenden Punkte (data/tech_themes.json → phases).
   Je 2 Wochen ein Paar: Woche 1 lernen (leicht, bewusst), Woche 2 anwenden (nah am Limit, Prüfstein testen).
   Gewählt werden die Punkte mit dem schwächsten nächsten Prüfstein. Das Technik-Niveau ist der Schnitt der
   erreichten Prüfsteine über alle Punkte – ein Wert, der mit jedem abgehakten Prüfstein steigt. */
(function () {
  'use strict';
  const { e, S, LIB, sheet, closeSheet, clipHTML, toast } = UI;
  const A = UI.actions;
  const TD = LIB.tthemes || {};
  const THEMES = TD.themes || [], PH = TD.phases || {}, WHY = TD.phase_why || {};
  const POINTS = [].concat.apply([], THEMES.map(t => t.points.map(p => Object.assign({ theme: t.id }, p))));
  const byId = (id) => POINTS.find(p => p.id === id) || null;
  const pointOfSkill = (id) => POINTS.find(p => p.skills.indexOf(id) >= 0) || null;
  const themeOf = (id) => THEMES.find(t => t.id === id) || null;
  const skill = (id) => { const f = UI.find(id); return f ? f.item : null; };
  const clipOf = (p) => p.skills.map(skill).find(x => x && x.clip) || null;
  // Frühere Selbsteinschätzung (1–4): nur noch als Hinweis bei Gleichstand in der Auswahl
  const level = (p) => S().skillLevels[p.id] || Math.max(0, ...p.skills.map(id => S().skillLevels[id] || 0));

  // ---------- Prüfsteine ----------
  const STONES = [['7a', '7A'], ['7c', '7C'], ['8a', '8A']];
  const GR = ['7A', '7A+', '7B', '7B+', '7C', '7C+', '8A'];
  const stoneMap = () => S().techStones || (S().techStones = {});
  // Erreichte Stufe eines Punkts: Prüfsteine zählen der Reihe nach (7C zählt erst mit 7A)
  const stoneN = (p) => { const s = stoneMap()[p.id] || {}; let n = 0; for (const [k] of STONES) { if (s[k]) n++; else break; } return n; };
  const nextStone = (p) => { const n = stoneN(p); return n < 3 && p.stones ? { k: STONES[n][0], g: STONES[n][1], txt: p.stones[STONES[n][0]] } : null; };
  // Technik-Niveau: Schnitt der Stufen (0–3) → 7A … 8A
  function levelVal() {
    const ns = POINTS.map(stoneN), s = ns.reduce((a, b) => a + b, 0) / Math.max(1, ns.length);
    const label = s < 1 ? 'unter 7A' : GR[Math.min(6, Math.round((s - 1) * 3))];
    return { s, label, pct: Math.round(s / 3 * 100), ticked: Object.values(stoneMap()).reduce((a, x) => a + Object.keys(x).length, 0),
      total: POINTS.length, n7a: ns.filter(n => n >= 1).length, n7c: ns.filter(n => n >= 2).length, n8a: ns.filter(n => n >= 3).length };
  }

  // ---------- Fokus: je Phase, in 2-Wochen-Abschnitten ----------
  const slotOf = (w) => { const slot = Math.floor(w.i / 2), k = w.i % 2; return { key: w.phase.id + ':' + slot, slot, k, single: slot * 2 + 1 >= w.phase.weeks, start: D.add(w.monday, -7 * k) }; };
  const phasePts = (w) => (PH[w.phase.id] || []).map(byId).filter(Boolean);
  // Schwächster nächster Prüfstein zuerst; bei Gleichstand die in dieser Phase seltener drangewesenen, dann die Reihenfolge der Phase
  // (die wichtigsten Punkte des Blocks stehen vorn). Punkte, die du früher als sicher/automatisch eingeschätzt hast, rutschen nach hinten.
  function ranked(w, used) {
    const l = phasePts(w).length ? phasePts(w) : POINTS, u = used || {};
    return l.map((p, i) => ({ p, i })).sort((a, b) => stoneN(a.p) - stoneN(b.p) || (u[a.p.id] || 0) - (u[b.p.id] || 0) || (level(a.p) >= 3) - (level(b.p) >= 3) || a.i - b.i).map(x => x.p);
  }
  function focus(w) {
    if (!w || !w.phase) return null;
    const s = slotOf(w), F = S().techFocus || (S().techFocus = {}), ov = (S().techOverride || {})[s.key];
    const prev = s.slot > 0 ? focus(Plan.weekAt(D.add(s.start, -7))) : null, used = Object.assign({}, prev ? prev.used : {});
    let ids = ov || F[s.key];
    if (!ids) {
      ids = ranked(w, used).slice(0, 2).map(p => p.id);
      if (s.start <= D.today()) { F[s.key] = ids; Store.save(); }   // ab Beginn des Abschnitts fest – abgehakte Prüfsteine ändern das laufende Paar nicht
    }
    const points = ids.map(byId).filter(Boolean); if (!points.length) return null;
    points.forEach(p => { used[p.id] = (used[p.id] || 0) + 1; });
    const mode = w.week.deload || w.week.test ? 'festigen' : s.single || s.k === 1 ? 'anwenden' : 'lernen';
    return { points, mode, slot: s, used, theme: themeOf(points[0].theme), why: WHY[w.phase.id] || '' };
  }
  const MODE = {
    lernen: { name: 'Lernwoche', line: 'Lernwoche: langsam und bewusst. Jeder Zug so, dass der Punkt sauber sitzt – lieber einen Boulder dreimal richtig als drei neue.' },
    anwenden: { name: 'Anwendungswoche', line: 'Anwendungswoche: dieselben zwei Punkte unter Druck – zügig, onsight, wechselnde Winkel. In den harten Teilen der Woche (Board, Limit) bewusst anwenden, einen Versuch filmen und den nächsten Prüfstein testen.' },
    festigen: { name: 'Festigen', line: 'Leichte Woche: bekannte Boulder flüssig klettern, die zwei Punkte ohne Nachdenken.' }
  };
  const names = (f) => f.points.map(p => p.name_de).join(' + ');

  // ---------- Darstellung eines Punkts ----------
  const stonesHTML = (p) => !p.stones ? '' : `<div class="tt-stones" role="group" aria-label="Prüfsteine">${STONES.map(([k, g], i) => {
    const on = !!(stoneMap()[p.id] || {})[k], open = i === stoneN(p);
    return `<button type="button" class="tt-stone${open ? ' is-next' : ''}" data-act="tt-stone" data-id="${e(p.id)}" data-k="${k}" aria-pressed="${on}"><span class="tt-box">${on ? '✓' : ''}</span><b>${g}</b><span>${e(p.stones[k] || '')}</span></button>`;
  }).join('')}</div>`;
  function pointHTML(p, full) {
    const c = clipOf(p), fine = p.fine_de || [], errs = p.errors_de || [], ns = nextStone(p);
    const tips = full && window.Tech && Tech.pointTips ? Tech.pointTips(p) : '';
    const det = full && (fine.length || errs.length || c || tips) ? `<details class="tt-det"><summary>Details, Fehler, Videos</summary>
      ${fine.length ? `<h4 class="tt-h">Feinheiten</h4><ol class="tt-fine">${fine.map(x => `<li>${e(x)}</li>`).join('')}</ol>` : ''}
      ${errs.length ? `<h4 class="tt-h">Typische Fehler</h4>${errs.map(x => `<div class="tt-err"><span>${e(x.sign_de)}</span><span>→ ${e(x.fix_de)}</span></div>`).join('')}` : ''}
      ${c ? `<h4 class="tt-h">Video</h4>${clipHTML(c, 'clip-sm')}` : ''}${tips}</details>` : '';
    return `<div class="tt-point" id="tt-${e(p.id)}"><b>${e(p.name_de)}</b><p>${e(p.cue_de)}</p>
      ${full ? `<p class="tt-check">Stimmt, wenn: ${e(p.check_de)}</p>${stonesHTML(p)}${det}` : ns ? `<p class="tt-next">Prüfstein ${ns.g}: ${e(ns.txt)}</p>` : '<p class="tt-next">Alle Prüfsteine erreicht.</p>'}</div>`;
  }
  const themeHTML = (t) => `<p class="lead">${e(t.one_de)}</p><p class="hint">Hak einen Prüfstein ab, sobald du ihn einmal sauber geschafft hast. Die Stufen zählen der Reihe nach.</p>${t.points.map(p => pointHTML(p, true)).join('')}${window.Tech && Tech.igForTheme ? Tech.igForTheme(t.id) : ''}`;
  A['tt-open'] = (el) => { const t = themeOf(el.dataset.id); if (t) sheet(t.name_de, themeHTML(t), { tall: true }); };
  A['tt-stone'] = (el) => {
    const p = byId(el.dataset.id), k = el.dataset.k; if (!p) return;
    const m = stoneMap(), s = m[p.id] || (m[p.id] = {}), before = levelVal().label;
    if (s[k]) delete s[k]; else s[k] = D.today();
    if (!Object.keys(s).length) delete m[p.id];
    Store.save();
    const row = el.closest('.tt-stones'); if (row) row.outerHTML = stonesHTML(p);
    const after = levelVal().label;
    if (s[k]) toast(after !== before ? `Prüfstein ${k.toUpperCase()} abgehakt – Technik-Niveau jetzt ${after}.` : `Prüfstein ${k.toUpperCase()} abgehakt.`);
    if (UI.render) UI.render();
  };

  // Fokus-Sheet: beide Punkte mit allem, dazu warum sie jetzt dran sind
  function focusHTML(w) {
    const f = focus(w); if (!f) return '<p class="empty">Außerhalb des Plans gibt es keinen Technik-Fokus.</p>';
    return `<p class="meta">${e(w.phase.short)} · ${MODE[f.mode].name}</p><p class="lead">${e(MODE[f.mode].line)}</p>
      ${f.why ? `<p class="hint">Warum diese Punkte jetzt: ${e(f.why)}</p>` : ''}${f.points.map(p => pointHTML(p, true)).join('')}
      <button class="btn btn-ghost btn-block" data-act="skill-swap" data-mon="${w.monday}">Andere Punkte wählen</button>`;
  }
  A['tf-open'] = (el) => { const w = Plan.weekAt(el.dataset.mon || D.today()); sheet('Technik-Fokus', focusHTML(w), { tall: true }); };

  // ---------- Wissen-Tab: Niveau + Fokus oben, dann die 7 Themen ----------
  function topCard() {
    const v = levelVal(), w = Plan.weekAt(D.today()), f = focus(w);
    return `<article class="card tt-top"><span class="eyebrow">Technik-Niveau</span>
      <h3>${e(v.label)}</h3><span class="pbar pbar-lg"><i style="width:${Math.max(2, v.pct)}%"></i></span>
      <p class="meta">${v.n7a}/${v.total} Punkte auf 7A · ${v.n7c} auf 7C · ${v.n8a} auf 8A</p>
      ${f ? `<button class="link-row" data-act="tf-open" data-mon="${w.monday}"><span>Jetzt dran (${MODE[f.mode].name}): <b>${e(names(f))}</b></span><span>›</span></button>` : ''}</article>`;
  }
  function listHTML() {
    return topCard() + THEMES.map(t => {
      const n = t.points.length, sum = t.points.reduce((a, p) => a + stoneN(p), 0);
      return `<button class="lib-card tt-card" data-act="tt-open" data-id="${e(t.id)}"><span class="lib-main"><b>${e(t.name_de)}</b><em>${e(t.one_de)}</em>
        <span class="pbar"><i style="width:${Math.round(sum / (3 * n) * 100)}%"></i></span></span><span class="lib-side"><span class="vid">${sum}/${3 * n} Prüfsteine</span></span></button>`;
    }).join('') + (window.Tech && Tech.igCard ? Tech.igCard() : '');
  }
  // Heute: das Paar mit Modus und nächstem Prüfstein
  function weekCard(w) {
    const f = focus(w); if (!f) return '';
    return `<article class="card"><header class="card-head"><span class="eyebrow">Technik · ${MODE[f.mode].name}</span><button class="btn btn-ghost btn-sm" data-act="skill-swap" data-mon="${w.monday}">Ändern</button></header>
      ${f.points.map(p => pointHTML(p, false)).join('')}
      <button class="link-row" data-act="tf-open" data-mon="${w.monday}"><span>Prüfsteine, Fehler und Videos</span><span>›</span></button></article>`;
  }
  // Session: Zeilen für den Technik-Block
  function blockLines(w) {
    const f = focus(w); if (!f) return null;
    const lines = [MODE[f.mode].line].concat(f.points.map(p => `${p.name_de}: ${p.cue_de}`));
    if (f.mode === 'anwenden') f.points.forEach(p => { const ns = nextStone(p); if (ns) lines.push(`Prüfstein ${ns.g} (${p.name_de}): ${ns.txt}`); });
    return { theme: f.theme, focus: f, lines };
  }
  // Board- und Limit-Blöcke: eine Zeile, damit der Fokus nicht nur im Technik-Block stattfindet
  const boardLine = (w) => { const f = focus(w); return f && f.mode !== 'festigen' ? `Technik-Fokus anwenden: ${names(f)}.` : null; };
  // Fokus wählen: erst die Punkte, die zum Block passen, dann alle
  function swapHTML(w) {
    const f = focus(w); if (!f) return '';
    const key = f.slot.key, cur = f.points.map(p => p.id), own = phasePts(w);
    const btn = (p) => `<button class="link-row${cur.indexOf(p.id) >= 0 ? ' is-cur' : ''}" data-act="tt-set" data-key="${e(key)}" data-mon="${w.monday}" data-id="${e(p.id)}"><span>${e(p.name_de)}</span><span>${stoneN(p) < 3 ? STONES[stoneN(p)][1] : '✓'}</span></button>`;
    return `<p class="hint">Gilt für diesen 2-Wochen-Abschnitt. Du wählst einen Punkt, der zweite ist der schwächste passende dazu. Rechts steht der nächste offene Prüfstein.</p>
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
  const themeStats = () => THEMES.map(t => ({ t: t.id, name: t.name_de, n: t.points.length, done: t.points.reduce((a, p) => a + stoneN(p), 0), s: t.points.reduce((a, p) => a + stoneN(p), 0) / t.points.length }));

  window.TT = { THEMES, POINTS, STONES, level, stoneN, focus, focusHTML, listHTML, weekCard, blockLines, boardLine, swapHTML, share, levelVal, themeStats, pointOfSkill };
})();
