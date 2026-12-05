/* Green Days — Technik in 7 Themen mit je 2–6 Punkten „Worauf achten“ (data/tech_themes.json).
   Jeder Punkt: eine Zeile, worauf du beim Bouldern achtest, eine Zeile, woran du merkst, dass es stimmt,
   die Einschätzung „Wie sicher sitzt es?“ und das passende Video. Die früheren 46 Skills sind in den Punkten aufgegangen. */
(function () {
  'use strict';
  const { e, S, LIB, sheet, clipHTML } = UI;
  const A = UI.actions;
  const THEMES = (LIB.tthemes && LIB.tthemes.themes) || [];
  const LV = ['Neu', 'Bewusst', 'Sicher', 'Auto­matisch'];
  const POINTS = [].concat.apply([], THEMES.map(t => t.points.map(p => Object.assign({ theme: t.id }, p))));
  const pointOfSkill = (id) => POINTS.find(p => p.skills.indexOf(id) >= 0) || null;
  const themeOf = (id) => THEMES.find(t => t.id === id) || null;
  const skill = (id) => { const f = UI.find(id); return f ? f.item : null; };
  const clipOf = (p) => { const s = p.skills.map(skill).find(x => x && x.clip); return s || null; };
  // Einschätzung: eigener Wert des Punkts, sonst die beste frühere Einschätzung seiner Skills
  const level = (p) => S().skillLevels[p.id] || Math.max(0, ...p.skills.map(id => S().skillLevels[id] || 0));

  // Thema der Woche: das Thema des Wochen-Skills, dazu sein Punkt und der nächste im selben Thema
  function weekFocus(w) {
    const sk = w ? UI.skillOfWeek(w) : null, p = sk ? pointOfSkill(sk.id) : null; if (!p) return null;
    const t = themeOf(p.theme), i = t.points.findIndex(x => x.id === p.id);
    return { theme: t, points: [t.points[i], t.points[(i + 1) % t.points.length]].filter((x, k, a) => a.indexOf(x) === k) };
  }

  const rate = (p) => { const lv = level(p); return `<div class="tt-lv" role="group" aria-label="Wie sicher sitzt es?">${LV.map((t, i) => `<button type="button" data-act="skill-lv" data-id="${e(p.id)}" data-v="${i + 1}" aria-checked="${lv === i + 1}">${t}</button>`).join('')}</div>`; };
  function pointHTML(p, full) {
    const c = clipOf(p);
    // Details zum Perfektionieren: Feinheiten (Basis → Feinschliff), typische Fehler mit Sofort-Korrektur, Video
    const fine = p.fine_de || [], errs = p.errors_de || [];
    const det = full && (fine.length || errs.length || c) ? `<details class="tt-det"><summary>Details</summary>
      ${fine.length ? `<h4 class="tt-h">Feinheiten</h4><ol class="tt-fine">${fine.map(x => `<li>${e(x)}</li>`).join('')}</ol>` : ''}
      ${errs.length ? `<h4 class="tt-h">Typische Fehler</h4>${errs.map(x => `<div class="tt-err"><span>${e(x.sign_de)}</span><span>→ ${e(x.fix_de)}</span></div>`).join('')}` : ''}
      ${c ? `<h4 class="tt-h">Video</h4>${clipHTML(c, 'clip-sm')}` : ''}</details>` : '';
    return `<div class="tt-point"><b>${e(p.name_de)}</b><p>${e(p.cue_de)}</p>${full ? `<p class="tt-check">Stimmt, wenn: ${e(p.check_de)}</p>${rate(p)}${det}` : ''}</div>`;
  }
  const themeHTML = (t) => `<p class="lead">${e(t.one_de)}</p>${t.points.map(p => pointHTML(p, true)).join('')}${window.Tech && Tech.igForTheme ? Tech.igForTheme(t.id) : ''}`;
  A['tt-open'] = (el) => { const t = themeOf(el.dataset.id); if (t) sheet(t.name_de, themeHTML(t), { tall: true }); };

  // Wissen-Tab: die 7 Themen
  function listHTML() {
    return THEMES.map(t => {
      const rated = t.points.filter(p => level(p)).length, avg = t.points.reduce((a, p) => a + level(p), 0) / t.points.length;
      return `<button class="lib-card tt-card" data-act="tt-open" data-id="${e(t.id)}"><span class="lib-main"><b>${e(t.name_de)}</b><em>${e(t.one_de)}</em>
        <span class="pbar"><i style="width:${Math.round(avg / 4 * 100)}%"></i></span></span><span class="lib-side"><span class="vid">${t.points.length} Punkte${rated ? ` · ${rated} eingeschätzt` : ''}</span></span></button>`;
    }).join('') + (window.Tech && Tech.igCard ? Tech.igCard() : '');
  }
  // Heute: Thema der Woche mit seinen zwei Punkten
  function weekCard(w) {
    const f = weekFocus(w); if (!f) return '';
    return `<article class="card"><header class="card-head"><span class="eyebrow">Technik diese Woche</span><button class="btn btn-ghost btn-sm" data-act="skill-swap" data-mon="${w.monday}">Ändern</button></header>
      <h3>${e(f.theme.name_de)}</h3>${f.points.map(p => pointHTML(p, false)).join('')}
      <button class="link-row" data-act="tt-open" data-id="${e(f.theme.id)}"><span>Alle Punkte und Einschätzung</span><span>›</span></button></article>`;
  }
  // Session: Zeilen für den Technik-Block
  function blockLines(w) {
    const f = weekFocus(w); if (!f) return null;
    return { theme: f.theme, lines: [`Thema der Woche: ${f.theme.name_de}. Klettere die Boulder ganz durch und achte dabei auf:`].concat(f.points.map(p => `${p.name_de}: ${p.cue_de}`)) };
  }
  // Fokus wählen: die 28 Punkte nach Thema
  function swapHTML(w) {
    const f = weekFocus(w);
    return THEMES.map(t => `<h3 class="list-h">${e(t.name_de)}</h3>` + t.points.map(p => `<button class="link-row${f && f.points[0].id === p.id ? ' is-cur' : ''}" data-act="skill-set" data-mon="${w.monday}" data-id="${e(p.skills[0])}"><span>${e(p.name_de)}</span><span>›</span></button>`).join('')).join('');
  }
  // Fortschritt: Anteil eingeschätzter Punkte und Mittelwert
  function share() {
    const lv = POINTS.map(level), rated = lv.filter(Boolean);
    return { rated: rated.length, total: POINTS.length, avg: rated.length ? rated.reduce((a, b) => a + b, 0) / rated.length : 0, sure: lv.filter(v => v >= 3).length };
  }
  const themeStats = () => THEMES.map(t => ({ t: t.id, name: t.name_de, n: t.points.length, rated: t.points.filter(p => level(p)).length, avg: t.points.reduce((a, p) => a + level(p), 0) / t.points.length }));

  window.TT = { THEMES, POINTS, level, weekFocus, listHTML, weekCard, blockLines, swapHTML, share, themeStats, pointOfSkill };
})();
