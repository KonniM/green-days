/* Green Days — Bewegungsprinzipien: die Ebene über den Einzeltechniken.
   Jedes Prinzip erklärt den Mechanismus, sagt, woran du es im eigenen Video erkennst, und führt von der Basis bis zu
   den Feinheiten. Inhalte aus LIB.moves (data/technique_principles.json). Ein Prinzip pro Woche rotiert durch den Plan. */
(function () {
  'use strict';
  const { e, LIB, sheet } = UI;
  const A = UI.actions;
  const P = LIB.moves || [];
  const byId = (id) => P.find(p => p.id === id);
  // Reihenfolge der Wochen-Prinzipien: Schwächen (steil/Board, Platte/Fußarbeit) zuerst, dann der Rest
  const ORDER = ['beine-treiben', 'reibung-und-druck', 'spannung-dosieren', 'schwerpunkt-und-stuetzflaeche', 'kraftrichtung', 'praezision-und-blick',
    'hueft-und-schulterachse', 'position-vor-bewegung', 'momentum-und-timing', 'rhythmus-und-tempo', 'beta-und-entscheidung'].filter(byId);
  const order = () => ORDER.length ? ORDER : P.map(p => p.id);
  function ofWeek(w) {
    const o = order(); if (!w || !o.length) return null;
    // Folgt dem Technik-Fokus: das Prinzip hinter den beiden Punkten, sonst die feste Reihenfolge
    const f = window.TT && TT.focus ? TT.focus(w) : null;
    if (f) { const hit = o.map(byId).find(p => f.points.some(q => q.skills.some(id => (p.skills || []).indexOf(id) >= 0))); if (hit) return hit; }
    const k = Math.round(D.diff(w.monday, Plan.layout()[0].start) / 7);
    return byId(o[((k % o.length) + o.length) % o.length]);
  }
  const forSkill = (id) => P.filter(p => (p.skills || []).indexOf(id) >= 0);
  const list = (arr, cls) => arr && arr.length ? `<ul class="${cls || 'points'}">${arr.map(x => `<li>${e(x)}</li>`).join('')}</ul>` : '';
  const sec = (title, arr, cls) => arr && arr.length ? `<h4 class="sec-h">${e(title)}</h4>${list(arr, cls)}` : '';
  const det = (title, body, open) => body ? `<details class="more"${open ? ' open' : ''}><summary>${e(title)}</summary>${body}</details>` : '';
  const host = (u) => String(u).replace(/^https?:\/\/(www\.)?/, '').split('/')[0];

  // ---------- Konkrete Hinweise aus Videos ----------
  const VT = LIB.vtips || { tips: [], guides: [] };
  const tipById = {}; VT.tips.forEach(t => { tipById[t.id] = t; });
  const guideOf = {}; VT.guides.forEach(g => { guideOf[g.id] = g; });
  const TOPICS = { board: 'Board & steil', fuss: 'Füße & Platte', dynamik: 'Dynamik', griff: 'Griffe & Hände', koerper: 'Körperposition', taktik: 'Taktik & Projektieren', technik: 'Technik allgemein', training: 'Training & Aufwärmen', gesund: 'Verletzungen & Pflege' };
  // Instagram-Reels: kein Ausschnitt möglich, deshalb der ganze Reel – erst beim Antippen eingebettet
  const igUrl = (t) => `https://www.instagram.com/${t.igType === 'p' ? 'p' : 'reel'}/${t.ig}/`;
  const igHTML = (t) => `<button class="ig-reel" data-act="ig-play" data-ig="${e(t.ig)}" data-t="${e(t.igType || 'reel')}"><span class="ig-dot">▶</span><span>Reel ansehen<em>Instagram · ganzes Video</em></span></button>`;
  A['ig-play'] = (el) => {
    const box = document.createElement('div'); box.className = 'ig-embed';
    const u = igUrl({ ig: el.dataset.ig, igType: el.dataset.t });
    box.innerHTML = `<div class="ig-frame"><iframe src="${u}embed/" title="Instagram-Reel" loading="lazy" allowtransparency="true" allow="autoplay; encrypted-media"></iframe></div><a class="ig-open" href="${u}" target="_blank" rel="noopener">in Instagram öffnen ↗</a>`;
    el.replaceWith(box);
  };
  const CTX = { board: 3, steep: 3, slab: 3, all: 2, vertical: 1, rock: 1 }, LV = { elite: 3, fortgeschritten: 2, basis: 1 };
  // Reihenfolge: deine Schwerpunkte (Board/steil, Platte) und die feineren Hinweise zuerst
  const rank = (t) => (CTX[t.context] || 1) * 10 + (LV[t.level] || 1);
  const tipsFor = (kind, id) => VT.tips.filter(t => (t[kind] || []).indexOf(id) >= 0).sort((a, b) => rank(b) - rank(a));
  function tipHTML(t, noSource) {
    const g = guideOf[t.guide || t.video] || {};
    return `<div class="drill vtip"><b>${e(t.title_de || '')}</b><p>${e(t.do_de)}</p>
      ${t.why_de ? `<p><span class="tag">Warum</span> ${e(t.why_de)}</p>` : ''}${t.check_de ? `<p><span class="tag">Prüfen</span> ${e(t.check_de)}</p>` : ''}
      ${t.mistake_de ? `<p><span class="tag">Fehler</span> ${e(t.mistake_de)}</p>` : ''}${t.drill_de ? `<p><span class="tag">Übung</span> ${e(t.drill_de)}</p>` : ''}
      ${t.ig ? igHTML(t) : UI.clipHTML({ clip: { v: t.video, s: t.start_s, e: t.end_s, snd: 1 } }, 'clip-sm')}
      ${noSource ? '' : `<button class="link-row" data-act="guide-open" data-id="${e(t.guide || t.video)}"><span>${e(g.channel || '')}: ${e(g.name_de || g.title || '')}</span><span>${t.ig ? 'alle Tipps zum Thema' : 'ganze Lektion'} ›</span></button>`}</div>`;
  }
  function tipsSection(kind, id) {
    const ts = tipsFor(kind, id); if (!ts.length) return '';
    // Lange Listen kürzen: die 4 wichtigsten offen, die nächsten 16 zum Aufklappen – der Rest steht in den Video-Lektionen
    const first = ts.slice(0, 4), rest = ts.slice(4, 20), more = ts.length - first.length - rest.length;
    return `<h4 class="sec-h">Konkrete Hinweise aus Videos (${ts.length})</h4><p class="hint">Jeder Hinweis hat sein Video – antippen zum Abspielen. Hinweise für steiles Board und Platte stehen oben.</p>${first.map(t => tipHTML(t)).join('')}
      ${rest.length ? det(`Weitere ${rest.length} Hinweise`, rest.map(t => tipHTML(t)).join('') + (more > 0 ? `<p class="hint">Dazu kommen ${more} weitere Hinweise – du findest sie in den Video-Lektionen im Wissen-Tab unter Technik.</p>` : '')) : ''}`;
  }
  function guidesHTML() {
    if (!VT.guides.length) return '';
    const yt = VT.guides.filter(g => !g.ig), ig = VT.guides.filter(g => g.ig);
    const groups = {}; yt.forEach(g => { (groups[g.topic] = groups[g.topic] || []).push(g); });
    const card = (g, sub) => `<button class="lib-card" data-act="guide-open" data-id="${e(g.id)}"><span class="lib-main"><b>${e(g.name_de || g.title)}</b><em>${e(sub)}</em></span><span class="lib-side"><span class="vid">▶</span></span></button>`;
    const nTips = (arr) => arr.reduce((s, g) => s + g.tips.length, 0);
    return `<h3 class="list-h">Video-Lektionen</h3><p class="hint">${yt.length} Videos von Hooper’s Beta und Lattice Training, zerlegt in ${nTips(yt)} konkrete Hinweise mit der passenden Videostelle.</p>
      ${Object.keys(TOPICS).filter(k => groups[k]).map(k => det(`${TOPICS[k]} (${groups[k].length})`, groups[k].map(g => card(g, `${g.channel} · ${g.tips.length} Hinweise`)).join(''), k === 'board' || k === 'fuss')).join('')}
      ${ig.length ? `<h3 class="list-h">Tipps von @boogipark_climber</h3><p class="hint">${nTips(ig)} Hinweise aus ${VT.igPosts || ig.length} Instagram-Reels des koreanischen Boulderers Boogipark, auf Deutsch zusammengefasst. Zu jedem Hinweis gibt es den Reel.</p>
        ${ig.sort((a, b) => Object.keys(TOPICS).indexOf(a.topic) - Object.keys(TOPICS).indexOf(b.topic)).map(g => card(g, `${g.tips.length} Hinweise`)).join('')}` : ''}`;
  }
  A['guide-open'] = (el) => {
    const g = guideOf[el.dataset.id]; if (!g) return;
    sheet(g.name_de || g.title, `<p class="meta">${e(g.channel)}${g.title ? ` · „${e(g.title)}“` : ''}</p>${g.summary_de ? `<p class="lead">${e(g.summary_de)}</p>` : ''}
      ${g.tips.map(id => tipById[id]).filter(Boolean).map(t => tipHTML(t, true)).join('')}
      ${g.ig ? `<a class="video-link" href="https://www.instagram.com/boogipark_climber/" target="_blank" rel="noopener">Profil @boogipark_climber in Instagram öffnen ↗</a>` : `<a class="video-link" href="https://www.youtube.com/watch?v=${e(g.id)}" target="_blank" rel="noopener">Ganzes Video in YouTube öffnen ↗</a>`}`, { tall: true });
  };

  // ---------- Liste im Wissen-Tab (Technik) ----------
  function listHTML() {
    if (!P.length) return '';
    const cur = ofWeek(Plan.weekAt(D.today()));
    return `<h3 class="list-h">Bewegungsprinzipien</h3><p class="hint">Die ${P.length} Prinzipien hinter allen Einzeltechniken. Wer sie versteht, findet Lösungen selbst – auch für Züge, die in keiner Liste stehen.</p>
      ${P.map(p => `<button class="lib-card${cur && cur.id === p.id ? ' is-week' : ''}" data-act="prin-open" data-id="${e(p.id)}"><span class="lib-main"><b>${e(p.name_de)}</b><em>${e(p.one_de || '')}</em></span><span class="lib-side"><span class="vid">${cur && cur.id === p.id ? 'diese Woche' : '›'}</span></span></button>`).join('')}
      ${guidesHTML()}<h3 class="list-h">Einzeltechniken</h3>`;
  }

  // ---------- Detail ----------
  function detail(p) {
    const skills = (p.skills || []).map(id => UI.find(id)).filter(Boolean);
    return `<p class="one one-lg">${e(p.one_de || '')}</p>
      <h4 class="sec-h">Warum das funktioniert</h4><p class="lead">${e(p.why_de || '')}</p>
      ${sec('Im eigenen Video prüfen', p.see_de, 'cues')}
      ${sec('So fühlt es sich an, wenn es stimmt', p.feel_de)}
      ${det('Am steilen Board', list(p.steep_de, 'cues'), true)}
      ${det('Auf Platte und kleinen Tritten', list(p.slab_de, 'cues'), true)}
      <h4 class="sec-h">Von der Basis zur Feinheit</h4>
      ${det('Stufe 1 – Basis', list(p.basis_de))}
      ${det('Stufe 2 – Fortgeschritten', list(p.fortgeschritten_de))}
      ${det('Stufe 3 – Feinheiten auf Elite-Niveau', list(p.elite_de, 'cues'), true)}
      ${det(`Wenn es schiefgeht (${(p.faults || []).length})`, (p.faults || []).map(f => `<div class="drill"><b>${e(f.sign_de)}</b><p><span class="tag">Ursache</span> ${e(f.cause_de)}</p><p><span class="tag">Ändern</span> ${e(f.fix_de)}</p></div>`).join(''))}
      ${det(`Übungen (${(p.drills || []).length})`, (p.drills || []).map(d => `<div class="drill"><b>${e(d.name_de)}</b><p>${e(d.how_de)}</p>${d.focus_de ? `<p><span class="tag">Fokus</span> ${e(d.focus_de)}</p>` : ''}<span class="meta">${e(d.dose_de || '')}</span></div>`).join(''))}
      ${tipsSection('principles', p.id)}
      ${skills.length ? `<h4 class="sec-h">Techniken, die darauf aufbauen</h4>${skills.map(s => `<button class="link-row" data-act="lib-open" data-id="${e(s.item.id)}"><span>${e(s.item.name_de)}</span><span>›</span></button>`).join('')}` : ''}
      ${det('Wie belastbar ist das?', `<p>${e(p.evidence_de || '')}</p>${(p.sources || []).length ? `<p class="src">Quellen: ${p.sources.map(u => `<a href="${e(u)}" target="_blank" rel="noopener">${e(host(u))}</a>`).join(' · ')}</p>` : ''}`)}`;
  }
  A['prin-open'] = (el) => { const p = byId(el.dataset.id); if (p) sheet(p.name_de, detail(p), { tall: true }); };

  // ---------- Einbindung in Heute, Session und Skill-Seiten ----------
  const row = (p, label) => p ? `<button class="link-row" data-act="prin-open" data-id="${e(p.id)}"><span>${label ? e(label) + ': ' : ''}<b>${e(p.name_de)}</b></span><span>Prinzip ›</span></button>` : '';
  const weekRow = (w) => row(ofWeek(w), 'Prinzip der Woche');
  // Im Session-Modus: das Prinzip mit den zwei wichtigsten Prüfpunkten und einer Übung
  function blockExtra(w) {
    const p = ofWeek(w); if (!p) return '';
    const d = (p.drills || [])[Math.round(D.diff(w.monday, Plan.layout()[0].start) / 7 / order().length) % Math.max(1, (p.drills || []).length)];
    return `<p class="one">${e(p.name_de)}: ${e(p.one_de || '')}</p>${list((p.see_de || []).slice(0, 2), 'cues')}
      ${d ? `<div class="drill"><b>${e(d.name_de)}</b><p>${e(d.how_de)}</p>${d.focus_de ? `<p><span class="tag">Fokus</span> ${e(d.focus_de)}</p>` : ''}</div>` : ''}${row(p)}`;
  }
  const skillLinks = (id) => { const ps = forSkill(id); return ps.length ? `<h4 class="sec-h">Dahinter steht</h4>${ps.map(p => row(p)).join('')}` : ''; };

  // ---------- Tipps von @boogipark_climber (Instagram) in den 7 Technik-Themen ----------
  const IG = VT.tips.filter(t => t.ig);
  const TOPIC_THEME = { fuss: 'foundations', koerper: 'foundations', technik: 'foundations', board: 'tension', griff: 'tension', dynamik: 'dynamic', taktik: 'tactics' };
  const topicOf = (t) => (guideOf[t.guide] || {}).topic || 'technik';
  function themeOfTip(t) {
    const p = window.TT && t.skills.map(TT.pointOfSkill).find(Boolean);
    return p ? p.theme : TOPIC_THEME[topicOf(t)] || null;
  }
  // Im Thema: eingeklappt, die für Board/steil und die feineren Hinweise zuerst
  function igForTheme(id) {
    const ts = IG.filter(t => themeOfTip(t) === id).sort((a, b) => rank(b) - rank(a)); if (!ts.length) return '';
    return det(`Tipps von @boogipark_climber (${ts.length})`, `<p class="hint">Aus seinen Instagram-Reels, auf Deutsch zusammengefasst. Zu jedem Tipp gibt es den Reel.</p>${ts.map(t => tipHTML(t, true)).join('')}`);
  }
  // Eigene Karte im Wissen-Tab: alle Tipps nach Thema, auch Training und Verletzungen
  function igCard() {
    if (!IG.length) return '';
    return `<button class="lib-card" data-act="ig-all"><span class="lib-main"><b>Tipps von @boogipark_climber</b><em>${IG.length} Hinweise aus ${VT.igPosts || ''} Instagram-Reels: Technik, Griffe, Training, Verletzungen</em></span><span class="lib-side"><span class="vid">▶</span></span></button>`;
  }
  A['ig-all'] = () => {
    const groups = {}; IG.forEach(t => { (groups[topicOf(t)] = groups[topicOf(t)] || []).push(t); });
    sheet('Tipps von @boogipark_climber', `<p class="lead">Der koreanische Boulderer Boogipark erklärt in kurzen Reels einzelne Züge, Griffe, Training und Pflege. Hier sind seine Hinweise auf Deutsch zusammengefasst, jeweils mit dem Reel.</p>
      ${Object.keys(TOPICS).filter(k => groups[k]).map(k => det(`${TOPICS[k]} (${groups[k].length})`, groups[k].sort((a, b) => rank(b) - rank(a)).map(t => tipHTML(t, true)).join(''))).join('')}
      <a class="video-link" href="https://www.instagram.com/boogipark_climber/" target="_blank" rel="noopener">Profil @boogipark_climber in Instagram öffnen ↗</a>`, { tall: true });
  };

  // Hinweise zu einem Technik-Punkt (Videos und Reels über seine Skills): die 3 wichtigsten offen, der Rest eingeklappt
  function pointTips(p) {
    const seen = {}, ts = [];
    p.skills.forEach(id => tipsFor('skills', id).forEach(t => { if (!seen[t.id]) { seen[t.id] = 1; ts.push(t); } }));
    if (!ts.length) return '';
    ts.sort((a, b) => rank(b) - rank(a));
    const first = ts.slice(0, 3), rest = ts.slice(3, 15);
    return `<h4 class="tt-h">Hinweise aus Videos (${ts.length})</h4>${first.map(t => tipHTML(t, true)).join('')}${rest.length ? det(`Weitere ${rest.length}`, rest.map(t => tipHTML(t, true)).join('')) : ''}`;
  }
  window.Tech = { list: P, ofWeek, forSkill, listHTML, weekRow, blockExtra, skillLinks, tipsSection, tipsFor, pointTips, igForTheme, igCard };
})();
