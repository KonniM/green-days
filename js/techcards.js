/* Green Days — Technik-Karten: ein swipebarer Stapel „Technik heute“ statt Prinzip-Zeile, Skill-Block und fester Circuit-Cues.
   Aufbau jeder Karte (Idee: Paradigm Climbing, „Gym Experiments“): Zeichnung, Was es ist, Probier es (3 Schritte), Achte darauf, Hinweis.
   Darunter die Einschätzung „Wie sicher sitzt es?“ (dieselben vier Stufen wie im Wissen-Tab) und das Video zum Aufklappen.
   Texte: LIB.tcards (data/tech_cards.json). Zeichnungen: window.TA (js/techart.js) über window.Art. */
(function () {
  'use strict';
  const { e, S, LIB, sheet, clipHTML, firstSentence } = UI;
  const A = UI.actions;
  const T = LIB.tcards || { principles: {}, skills: {} };
  const LV = ['Neu', 'Bewusst', 'Sicher', 'Auto\u00admatisch'];
  const CTX = { circuits: 'In den Circuits', board: 'Am Board' };
  const KIND = { prin: 'Prinzip der Woche', skill: 'Skill der Woche' };
  const prinOf = (id) => (LIB.moves || []).find(p => p.id === id);
  const skillOf = (id) => { const f = UI.find(id); return f ? f.item : null; };

  // ---------- Welche Karten gehören zu dieser Woche / Einheit? ----------
  // ctx: Blockarten der Einheit ('circuits' für Circuits, Long Circuits und ARC; 'board' für Board-Bouldern)
  function cards(w, ctx) {
    if (!w) return [];
    const out = [], p = window.Tech ? Tech.ofWeek(w) : null, sk = UI.skillOfWeek(w);
    if (p) out.push({ k: 'prin', id: p.id });
    if (sk) out.push({ k: 'skill', id: sk.id });
    (ctx || []).forEach(c => { if (p && T.principles[p.id] && T.principles[p.id][c]) out.push({ k: 'apply', ctx: c, id: p.id }); });
    return out;
  }
  const ctxOf = (s) => {
    const c = [];
    if (s && s.blocks.some(b => b.log === 'cap' || (b.t === 'cap' && b.count))) c.push('circuits');
    if (s && s.blocks.some(b => b.t === 'board' && b.count && !/^Benchmark/.test(b.title))) c.push('board');
    return c;
  };

  // ---------- Inhalt einer Karte ----------
  function content(c) {
    if (c.k === 'prin') {
      const p = prinOf(c.id) || {}, t = T.principles[c.id] || {};
      return { kind: KIND.prin, title: p.name_de || c.id, what: t.what_de || p.one_de, steps: t.steps_de || (p.basis_de || []).slice(0, 3), notice: t.notice_de, tip: t.tip_de,
        art: (window.TA && TA.prin[c.id]) || null, clip: firstClip('principles', c.id), more: { act: 'prin-open', id: c.id, txt: 'Ganzes Prinzip' }, rate: c.id };
    }
    if (c.k === 'skill') {
      const sk = skillOf(c.id) || {}, t = T.skills[c.id] || {};
      return { kind: KIND.skill, title: sk.name_de || c.id, what: t.what_de || sk.one_de || firstSentence(sk.concept_de || ''), steps: t.steps_de || (sk.watch_de || sk.cues_de || []).slice(0, 3).map(firstSentence),
        notice: t.notice_de, tip: t.tip_de, art: (window.TA && TA.skill[c.id]) || null, clip: sk.clip ? sk : null, more: { act: 'lib-open', id: c.id, txt: 'Drills & Details' }, rate: c.id };
    }
    const p = prinOf(c.id) || {}, t = (T.principles[c.id] || {})[c.ctx] || {};
    return { kind: CTX[c.ctx], title: t.title_de ? t.title_de.replace(/^(In den Circuits|Am Board|Beim Board-Bouldern)\s*:\s*/, '') : p.name_de, steps: t.steps_de || [], notice: t.notice_de,
      what: null, art: window.TA ? ((TA.apply[c.ctx] || {})[c.id] || (TA.prin[c.id] ? TA.prin[c.id].slice(-1).map(p => ({ sc: Object.assign({}, p.sc, { badge: null }), label: '' })) : null)) : null, clip: null, more: { act: 'prin-open', id: c.id, txt: 'Ganzes Prinzip' }, rate: c.id };
  }
  function firstClip(kind, id) {
    const ts = window.Tech && Tech.tipsFor ? Tech.tipsFor(kind, id) : [];
    const t = ts.find(x => x.start_s != null); return t ? { clip: { v: t.video, s: t.start_s, e: t.end_s, snd: 1 } } : null;
  }

  // ---------- Darstellung ----------
  function artHTML(x) {
    const panels = x.art ? x.art.slice(0, 3) : null;
    if (!panels || !window.Art) return x.clip ? `<div class="tc-art tc-art-clip">${clipHTML(x.clip)}</div>` : '';
    return `<div class="tc-art n${panels.length}">${panels.map((p, i) => `${i ? '<span class="tc-link" aria-hidden="true"></span>' : ''}<figure class="tc-p">${Art.render(p.sc, { label: p.label })}${p.label ? `<figcaption>${e(p.label)}</figcaption>` : ''}</figure>`).join('')}</div>`;
  }
  function rateHTML(id) {
    const lv = S().skillLevels[id] || 0;
    return `<div class="tc-rate"><span>Wie sicher sitzt es?</span><div class="tc-lv">${LV.map((t, i) => `<button type="button" data-act="skill-lv" data-id="${e(id)}" data-v="${i + 1}" aria-checked="${lv === i + 1}">${t}</button>`).join('')}</div></div>`;
  }
  function cardHTML(c, i, n) {
    const x = content(c);
    return `<article class="tc" data-i="${i}">
      <header class="tc-top"><span class="tc-kind">${e(x.kind)}</span><span class="tc-count">${i + 1} / ${n}</span></header>
      <h3 class="tc-title">${e(x.title)}</h3>
      ${artHTML(x)}
      ${x.what ? `<h4>Was es ist</h4><p>${e(x.what)}</p>` : ''}
      ${x.steps && x.steps.length ? `<h4>Probier es</h4><ol class="tc-steps">${x.steps.slice(0, 3).map((s, k) => `<li><i>${k + 1}</i><span>${e(s)}</span></li>`).join('')}</ol>` : ''}
      ${x.notice ? `<h4>Achte darauf</h4><p class="tc-notice">${e(x.notice)}</p>` : ''}
      ${x.tip ? `<p class="tc-tip">${e(x.tip)}</p>` : ''}
      ${rateHTML(x.rate)}
      <footer class="tc-foot">${x.clip && x.art ? `<details class="tc-vid"><summary>▶ Video</summary>${clipHTML(x.clip, 'clip-sm')}</details>` : '<span></span>'}<button class="tc-more" data-act="${x.more.act}" data-id="${e(x.more.id)}">${e(x.more.txt)} ›</button></footer>
    </article>`;
  }
  function deck(list, start) {
    if (!list.length) return '';
    return `<div class="tc-deck" data-start="${start || 0}"><div class="tc-track">${list.map((c, i) => cardHTML(c, i, list.length)).join('')}</div>
      ${list.length > 1 ? `<div class="tc-dots" aria-hidden="true">${list.map((c, i) => `<i class="${i === (start || 0) ? 'on' : ''}"></i>`).join('')}</div>` : ''}</div>`;
  }
  const deckFor = (w, ctx, start) => deck(cards(w, ctx), start);
  // Einklappbar: eine Zeile mit den Kartentiteln, aufgeklappt der Stapel. Der Zustand bleibt gespeichert.
  function fold(list, inner) {
    if (!list.length) return '';
    const open = !!S().settings.tcOpen;
    return `<details class="tc-fold"${open ? ' open' : ''}><summary><span><b>${list.length} Technik-Karten</b><em>${e(list.map(c => content(c).title).join(' · '))}</em></span><i aria-hidden="true">›</i></summary>${inner}</details>`;
  }
  // Zeile, die eine bestimmte Karte des Stapels öffnet (in Blöcken, die nicht den ganzen Stapel zeigen)
  function openRow(w, ctx, key, label) {
    const list = cards(w, ctx), i = list.findIndex(c => (key === 'skill' ? c.k === 'skill' : key === 'prin' ? c.k === 'prin' : c.ctx === key));
    if (i < 0) return '';
    const x = content(list[i]);
    return `<button class="link-row" data-act="tc-open" data-mon="${w.monday}" data-ctx="${ctx.join(',')}" data-i="${i}"><span>${e(label || x.kind)}: <b>${e(x.title)}</b></span><span>Karte ›</span></button>`;
  }
  A['tc-open'] = (el) => {
    const w = Plan.weekAt(el.dataset.mon), ctx = (el.dataset.ctx || '').split(',').filter(Boolean), i = +el.dataset.i || 0;
    sheet('Technik heute', deckFor(w, ctx, i), { tall: true, mount: (box) => jump(box, i) });
  };
  // Stapel auf eine Karte springen lassen und die Punkte mitführen
  function jump(root, i) {
    const tr = root.querySelector('.tc-track'); if (!tr) return;
    const c = tr.children[i]; if (c) tr.scrollLeft = c.offsetLeft - tr.offsetLeft;
    dots(tr);
  }
  function dots(tr) {
    const w = tr.children[0] ? tr.children[0].offsetWidth + 12 : 1, x = tr.scrollLeft / w, n = tr.children.length - 1;
    const i = Math.max(0, Math.min(n, Math.round(x)));
    // Höhe: während des Wischens die größere der beiden sichtbaren Karten (nichts wird abgeschnitten, nichts springt),
    // im Stillstand die sichtbare Karte. Geändert wird nur, wenn sich der Wert wirklich ändert.
    const a = tr.children[Math.max(0, Math.floor(x + 0.02))], b = tr.children[Math.min(n, Math.ceil(x - 0.02))];
    const h = Math.max(a ? a.offsetHeight : 0, b ? b.offsetHeight : 0) + 8;
    if (h > 8 && tr._h !== h) { tr._h = h; tr.style.height = h + 'px'; }
    const d = tr.parentNode.querySelector('.tc-dots'); if (!d) return;
    [].forEach.call(d.children, (x, k) => x.classList.toggle('on', k === i));
  }
  document.addEventListener('scroll', (ev) => { const t = ev.target; if (t && t.classList && t.classList.contains('tc-track')) dots(t); }, true);
  // Startkarte nach dem Rendern ansteuern
  const settle = () => document.querySelectorAll('.tc-deck[data-start]').forEach(d => { const i = +d.dataset.start; d.removeAttribute('data-start'); if (i) jump(d, i); else { const tr = d.querySelector('.tc-track'); if (tr) dots(tr); } });
  // Aufgeklappte Videos ändern die Kartenhöhe
  document.addEventListener('toggle', (ev) => {
    const t = ev.target; if (!t || !t.closest) return;
    if (t.classList && t.classList.contains('tc-fold')) {
      S().settings.tcOpen = t.open; Store.save();
      document.querySelectorAll('.tc-fold').forEach(f => { if (f !== t && f.open !== t.open) f.open = t.open; });
      const tr = t.querySelector('.tc-track'); if (t.open && tr) { tr._h = null; dots(tr); }
      return;
    }
    const tr = t.closest('.tc-track'); if (tr) dots(tr);
  }, true);
  new MutationObserver(() => settle()).observe(document.documentElement, { childList: true, subtree: true });

  window.TC = { cards, ctxOf, deck, deckFor, fold, openRow, content };
})();
