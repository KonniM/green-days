/* Green Days — Zeichnungen für die Technik-Karten.
   Eine Szene beschreibt Wand, Griffe, Kletterfigur und Markierungen in Weltkoordinaten (y nach unten, Figur ca. 170 hoch).
   Die Figur wird über Becken, Oberkörper-Neigung und Kontaktpunkte gesetzt; Arme und Beine findet eine 2-Gelenk-Kinematik.
   So bleiben die Proportionen in allen Bildern gleich, und eine Szene lässt sich mit wenigen Zahlen beschreiben.
   view 'side' = seitlich (Wand rechts), view 'back' = von hinten auf die Wand. */
(function () {
  'use strict';
  const C = {
    ink: '#23262b', skin: '#f0c5a0', skinF: '#d9aa84', shirt: '#2f6f6a', shirtF: '#24564f', pants: '#5d6270', pantsF: '#4a4e5a',
    shoe: '#2a2d34', shoeF: '#1f2228', rand: '#ece5d6', strap: '#c4623f', hair: '#3a2e29',
    wall: '#e6e1d7', wallD: '#d8d2c6', seam: '#cfc8bb', nut: '#c2baab', rock: '#d9cdb8', rockD: '#c4b69d', ground: '#cdc5b6',
    acc: '#6a5bd6', accL: '#ece9fb', ok: '#2f9e5b', no: '#d24b48', mute: '#8e8a80'
  };
  const HOLD = { jug: '#b8734f', crimp: '#5f86a8', sloper: '#8f8a7e', pinch: '#7f6aa6', pocket: '#b8734f', foot: '#6f7f63', volume: '#9c8f7a', edge: '#5f86a8', chip: '#6f7f63' };
  const L = { head: 10.5, neck: 6.5, torso: 46, sh: 13.5, hip: 9, ua: 27, fa: 25, th: 38, sn: 36, hand: 9, foot: 14 };
  const W = { ua: 10, fa: 8.4, th: 14, sn: 11, torso: 23, neck: 8 };
  const OW = 2.4;                                    // Linienstärke der Kontur
  const r1 = (v) => Math.round(v * 10) / 10;
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]], sub = (a, b) => [a[0] - b[0], a[1] - b[1]], mul = (a, k) => [a[0] * k, a[1] * k];
  const len = (a) => Math.hypot(a[0], a[1]), nrm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l]; };
  const rot = (a, deg) => { const t = deg * Math.PI / 180, c = Math.cos(t), s = Math.sin(t); return [a[0] * c - a[1] * s, a[0] * s + a[1] * c]; };
  const P = (p) => r1(p[0]) + ' ' + r1(p[1]);
  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- 2-Gelenk-Kinematik: Wurzel A, Ziel T, Knick zur Seite des Hinweispunkts ----------
  function ik(A, T, l1, l2, hint) {
    const d0 = sub(T, A), d = len(d0) || 0.01, u = nrm(d0), reach = Math.max(Math.abs(l1 - l2) + 0.5, Math.min(d, (l1 + l2) * 0.999));
    const ang = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + reach * reach - l2 * l2) / (2 * l1 * reach)))) * 180 / Math.PI;
    const j1 = add(A, mul(rot(u, ang), l1)), j2 = add(A, mul(rot(u, -ang), l1));
    const J = hint && len(sub(j2, hint)) < len(sub(j1, hint)) ? j2 : j1;
    return { J, E: add(A, mul(u, reach)) };
  }

  // ---------- Grundformen ----------
  // Glieder als Doppelstrich: erst Kontur (breiter, Tinte), dann Füllung – mit runden Enden, so entstehen saubere Cartoon-Glieder.
  const seg = (pts, w, col) => ({ pts, w, col });
  function limbSVG(list) {
    const pl = (s, extra, c) => `<polyline points="${s.pts.map(P).join(' ')}" fill="none" stroke="${c}" stroke-width="${r1(s.w + extra)}" stroke-linecap="round" stroke-linejoin="round"/>`;
    return list.map(s => pl(s, OW * 2, C.ink)).join('') + list.map(s => pl(s, 0, s.col)).join('');
  }
  function shoe(ankle, dir, o) {
    o = o || {};
    const a = Math.atan2(dir[1], dir[0]) * 180 / Math.PI, f = o.flip ? -1 : 1, col = o.far ? C.shoeF : C.shoe;
    // Fuß nach rechts (+x), Sohle unten (+y). Klettterschuh: abfallende Spitze, runde Ferse, Gummirand, Klettverschluss
    return `<g transform="translate(${P(ankle)}) rotate(${r1(a)}) scale(1 ${f})">
      <path d="M-5.5 -4 C-9 -3 -9.5 3.5 -7.5 6.8 C-4 8.6 6 8.8 12.5 8.4 C17 8 19.5 6.2 19 3.4 C18.4 0.8 14.5 -0.6 9 -1.4 C6 -1.9 4.5 -4.6 3.5 -6.5 Z" fill="${col}" stroke="${C.ink}" stroke-width="${OW}" stroke-linejoin="round"/>
      <path d="M-7.6 5.4 C-4 7.2 6 7.4 12.5 7 C16 6.7 18.2 5.4 18.6 3.6" fill="none" stroke="${C.rand}" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M-6.8 -1.6 C-8.2 0.5 -8.2 3 -7.2 4.8" fill="none" stroke="${C.rand}" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M1.2 -3.4 L5.8 2.6" stroke="${C.strap}" stroke-width="3.4" stroke-linecap="round"/>
    </g>`;
  }
  const STYLE = { picto: false }, PK = { ink: '#2c3036', far: '#a3a8ae', bg: '#f3f0e9' };
  function pshoe(ankle, dir, flip, col) {
    const a = Math.atan2(dir[1], dir[0]) * 180 / Math.PI, f = flip ? -1 : 1;
    return `<g transform="translate(${P(ankle)}) rotate(${r1(a)}) scale(1 ${f})"><path d="M-6 -4 C-9 -2 -9 4 -7 6.6 C-3 8 6 8.2 12.5 7.6 C16.6 7.2 18.6 5.6 18 3.2 C17.4 1 14 -0.4 9 -1.4 C6 -2 4.5 -4.6 3.6 -6 Z" fill="${col}"/><path d="M-6.4 7.4 C-2 8.8 7 9 13 8.4" stroke="${PK.acc || '#6a5bd6'}" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".9"/></g>`;
  }
  function hand(wrist, dir, grip, far) {
    const a = Math.atan2(dir[1], dir[0]) * 180 / Math.PI, col = far ? C.skinF : C.skin;
    const st = `fill="${col}" stroke="${C.ink}" stroke-width="${OW}" stroke-linejoin="round" stroke-linecap="round"`;
    // Handgelenk bei 0,0, Finger nach +x. Griffbild: offen, aufgestellt, Sloper (flach), Henkel (eingehakt), Zange
    const shapes = {
      open: `<path d="M-1 -4.6 C3 -5.6 8 -5.4 10.5 -4.4 C13.6 -3.4 15.2 -0.6 14.2 2.2 C13.4 4.4 10.6 5 8 4.6 L1 4.6 C-1.6 4.4 -2.6 -3.6 -1 -4.6 Z" ${st}/>
        <path d="M9.6 -2.6 C11.6 -1.6 12.4 0.4 11.8 2.2 M7.4 -3.4 C9.4 -2.2 10.2 0 9.6 2.6" fill="none" stroke="${C.ink}" stroke-width="1.1" stroke-linecap="round"/>`,
      crimp: `<path d="M-1 -4.4 C3 -5.4 6.5 -6.8 9 -7.4 C11.6 -8 13.4 -6 12.8 -3.6 C12.4 -1.6 13.8 1.4 12.6 3.6 C11.4 5.4 8 5 6 4.6 L1 4.6 C-1.6 4.4 -2.6 -3.4 -1 -4.4 Z" ${st}/>
        <path d="M8.2 -6.6 C10 -4.8 10.6 -2.6 10 -0.4 M10.6 -1.2 L12.8 -0.6" fill="none" stroke="${C.ink}" stroke-width="1.1" stroke-linecap="round"/>`,
      sloper: `<path d="M-1 -4.6 C4 -5.6 10 -5.8 14.5 -4.6 C17.6 -3.8 18.6 -1.4 17.6 0.6 C16.4 2.6 12 3 8 3.6 L1 4.6 C-1.6 4.4 -2.6 -3.6 -1 -4.6 Z" ${st}/>
        <path d="M12 -3.4 C13.8 -2.2 14.6 -0.8 14.2 0.8 M9 -3.8 C10.8 -2.6 11.4 -1 11 1" fill="none" stroke="${C.ink}" stroke-width="1.1" stroke-linecap="round"/>`,
      jug: `<path d="M-1 -4.6 C3 -5.6 8 -5.6 11 -4.6 C14 -3.6 15 -0.6 13.6 2.4 C12.6 4.6 10.4 6.6 8.4 6.2 C6.6 5.8 7 3.8 8.4 3 L1 4.6 C-1.6 4.4 -2.6 -3.6 -1 -4.6 Z" ${st}/>
        <path d="M10.2 -2.8 C12 -1.4 12.2 1 11 3" fill="none" stroke="${C.ink}" stroke-width="1.1" stroke-linecap="round"/>`,
      pinch: `<path d="M-1 -4.6 C3 -5.6 8 -5.4 10.5 -4.4 C13.6 -3.4 14.4 -0.6 13.2 2 C12 4.4 9.4 4.8 7 4.6 L1 4.6 C-1.6 4.4 -2.6 -3.6 -1 -4.6 Z" ${st}/>
        <path d="M2 4 C4.6 6.4 8 8 10.6 7.6 C12.2 7.2 12 5.4 10.4 5" ${st}/>`
    };
    const thumb = grip === 'pinch' ? '' : `<path d="M2 -4.2 C4 -7 6.6 -8.4 8.2 -7.6 C9.2 -7 8.6 -5.6 7.2 -4.8" fill="${col}" stroke="${C.ink}" stroke-width="${OW}" stroke-linecap="round" stroke-linejoin="round"/>`;
    return `<g transform="translate(${P(wrist)}) rotate(${r1(a)})">${thumb}${shapes[grip] || shapes.open}</g>`;
  }

  // ---------- Griffe ----------
  // Seitlich: der Griff steht senkrecht von der Wandfläche ab (Normale n zeigt vom Fels weg zur Figur).
  function holdSide(h, wallDir) {
    const n = rot(wallDir, -90), a = Math.atan2(wallDir[1], wallDir[0]) * 180 / Math.PI + 90, col = h.c || HOLD[h.t] || HOLD.jug;
    const hl = h.hi ? `stroke="${C.acc}" stroke-width="3"` : `stroke="${C.ink}" stroke-width="${OW}"`;
    const shapes = {
      jug: 'M0 -7 C-5 -7 -9 -4 -10 1 C-10.6 4 -8.6 5.6 -6.4 4.4 C-5 3.6 -4 1.6 -2 1.4 L0 1.6 Z',
      crimp: 'M0 -3 L-5.5 -3 C-6.4 -3 -6.6 -1.6 -5.8 -1.2 L-3 0 L0 0.6 Z',
      edge: 'M0 -3 L-5.5 -3 C-6.4 -3 -6.6 -1.6 -5.8 -1.2 L-3 0 L0 0.6 Z',
      sloper: 'M0 -14 C-9 -12 -13 -4 -11 4 C-10 8 -4 9 0 8 Z',
      pinch: 'M0 -9 L-7 -8 C-8.4 -7.6 -8.4 7.6 -7 8 L0 9 Z',
      foot: 'M0 -3.4 C-3 -3.2 -5 -1.6 -5 0.4 C-5 2 -3 2.8 0 2.8 Z',
      chip: 'M0 -2 C-1.8 -2 -2.8 -1 -2.8 0.2 C-2.8 1.2 -1.6 1.6 0 1.6 Z',
      volume: 'M0 -26 L-16 4 L0 12 Z',
      pocket: 'M0 -7 C-6 -6 -9 -2 -8.6 2 C-8 5.6 -4 7 0 6.6 Z'
    };
    // Zeichnung so, dass -x von der Wand weg zeigt: Drehung auf die Wandnormale
    const rotA = Math.atan2(-n[1], -n[0]) * 180 / Math.PI + 180;
    const vol = h.t === 'volume' ? `<path d="M0 -26 L-16 4 L-6 8 Z" fill="rgba(255,255,255,.28)"/>` : '';
    return `<g transform="translate(${P(h.at)}) rotate(${r1(rotA)}) scale(${h.s || 1})"><path d="${shapes[h.t] || shapes.jug}" fill="${col}" ${hl} stroke-linejoin="round"/>${vol}</g>`;
  }
  // Von hinten: Griffe frontal auf der Wand
  function holdBack(h) {
    const col = h.c || HOLD[h.t] || HOLD.jug, s = h.s || 1, r = h.r || 0;
    const hl = h.hi ? `stroke="${C.acc}" stroke-width="3"` : `stroke="${C.ink}" stroke-width="${OW}"`;
    const g = (d, extra) => `<g transform="translate(${P(h.at)}) rotate(${r}) scale(${s})"><path d="${d}" fill="${col}" ${hl} stroke-linejoin="round"/>${extra || ''}</g>`;
    switch (h.t) {
      case 'crimp': case 'edge': return g('M-11 -2.6 C-11 -4.4 11 -4.4 11 -2.6 L10 2.8 C9.6 4 -9.6 4 -10 2.8 Z', `<path d="M-9 -1.6 L9 -1.6" stroke="rgba(0,0,0,.25)" stroke-width="1.4"/>`);
      case 'sloper': return g('M-15 6 C-15 -8 -6 -13 0 -13 C6 -13 15 -8 15 6 C15 10 -15 10 -15 6 Z', `<path d="M-9 -6 C-5 -9 2 -10 6 -8" fill="none" stroke="rgba(255,255,255,.45)" stroke-width="2.2" stroke-linecap="round"/>`);
      case 'pinch': return g('M-4.6 -13 C-1.6 -14.6 1.6 -14.6 4.6 -13 L4.6 13 C1.6 14.6 -1.6 14.6 -4.6 13 Z');
      case 'pocket': return g('M-11 -6 C-10 -11 10 -11 11 -6 C12 2 7 9 0 9 C-7 9 -12 2 -11 -6 Z', `<ellipse cx="0" cy="-2.4" rx="5.6" ry="3.4" fill="${C.ink}"/>`);
      case 'foot': return g('M-5.6 -1 C-5.6 -4.4 5.6 -4.4 5.6 -1 C5.6 3 -5.6 3 -5.6 -1 Z');
      case 'chip': return g('M-3.4 -0.6 C-3.4 -2.8 3.4 -2.8 3.4 -0.6 C3.4 1.8 -3.4 1.8 -3.4 -0.6 Z');
      case 'volume': return g('M-26 18 L0 -22 L26 18 Z', `<path d="M0 -22 L0 18" stroke="rgba(0,0,0,.18)" stroke-width="2"/>`);
      default: return g('M-12 -3 C-12 -9 12 -9 12 -3 C12 3 8 7 0 7 C-8 7 -12 3 -12 -3 Z', `<path d="M-8 -3.6 C-4 -1.6 4 -1.6 8 -3.6" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="2.2" stroke-linecap="round"/>`);
    }
  }

  // ---------- Figur ----------
  // fig = { view, pelvis, lean (Grad, + = Oberkörper kippt zur Wand), hands: { L: {at, dir, grip, free}, R }, feet: { L: {at, dir, flip}, R },
  //         bend: { L: [x,y], R, kL, kR } Knick-Hinweise, far: 'L'|'R' (seitlich: welche Seite hinten), head: Grad Drehung, ghost: true }
  function figure(f) {
    const side = f.view !== 'back', lean = f.lean || 0, Pv = f.pelvis, axis = rot([0, -1], lean);
    const S = add(Pv, mul(axis, L.torso)), perp = rot(axis, 90);
    const far = f.far || 'L', isFar = (s) => side && s === far;
    const shoulder = (s) => side ? add(S, mul(perp, s === far ? -2.5 : 2.5)) : add(S, mul(perp, s === 'L' ? -L.sh : L.sh));
    const hipJ = (s) => side ? add(Pv, mul(perp, s === far ? -2 : 2)) : add(Pv, mul(perp, s === 'L' ? -L.hip : L.hip));
    const hints = f.bend || {};
    const arm = (s) => {
      const h = (f.hands || {})[s]; const A = shoulder(s);
      if (!h) return null;
      const dir = nrm(h.dir || (side ? [0.35, -1] : [0, -1]));
      const wrist = h.at ? sub(h.at, mul(dir, L.hand * 0.55)) : add(A, mul(nrm(h.reach || [0, 1]), L.ua + L.fa));
      const hint = hints[s] || (side ? add(A, [-22, 18]) : add(A, [s === 'L' ? -26 : 26, 14]));
      const k = ik(A, wrist, L.ua, L.fa, hint);
      return { A, J: k.J, E: k.E, dir: h.at ? dir : nrm(sub(k.E, k.J)), grip: h.grip || 'open', far: isFar(s) };
    };
    const leg = (s) => {
      const ft = (f.feet || {})[s]; const A = hipJ(s);
      if (!ft) return null;
      const dir = nrm(ft.dir || (side ? [1, 0.15] : [s === 'L' ? -0.4 : 0.4, 1]));
      const ankle = ft.at ? sub(ft.at, add(mul(dir, ft.heel ? -1 : 12), rot(dir, ft.flip ? 90 : -90).map(v => v * (ft.heel ? 3 : 4.5)))) : add(A, [0, L.th + L.sn]);
      const hint = hints['k' + s] || (side ? add(A, [26, 4]) : add(A, [s === 'L' ? -24 : 24, 22]));
      const k = ik(A, ankle, L.th, L.sn, hint);
      return { A, J: k.J, E: k.E, dir, flip: !!ft.flip, far: isFar(s) };
    };
    const arms = { L: arm('L'), R: arm('R') }, legs = { L: leg('L'), R: leg('R') };
    const armSVG = (a) => a ? limbSVG([seg([a.A, a.J], W.ua, a.far ? C.skinF : C.skin), seg([a.J, a.E], W.fa, a.far ? C.skinF : C.skin)])
      + `<path d="M${P(a.A)} L${P(add(a.A, mul(nrm(sub(a.J, a.A)), 9)))}" stroke="${C.ink}" stroke-width="${W.ua + OW * 2 + 1}" stroke-linecap="round"/><path d="M${P(a.A)} L${P(add(a.A, mul(nrm(sub(a.J, a.A)), 9)))}" stroke="${a.far ? C.shirtF : C.shirt}" stroke-width="${W.ua + 1}" stroke-linecap="round"/>`
      + hand(a.E, a.dir, a.grip, a.far) : '';
    const legSVG = (g) => g ? limbSVG([seg([g.A, g.J], W.th, g.far ? C.pantsF : C.pants), seg([g.J, g.E], W.sn, g.far ? C.pantsF : C.pants)]) + shoe(g.E, g.dir, { flip: g.flip, far: g.far }) : '';
    // Rumpf
    let torso;
    if (side) torso = limbSVG([seg([S, add(Pv, mul(axis, 4))], W.torso, C.shirt)]) + limbSVG([seg([add(Pv, mul(axis, 6)), Pv], W.torso - 3, C.pants)]);
    else {
      const sl = add(S, mul(perp, -L.sh - 2)), sr = add(S, mul(perp, L.sh + 2)), wl = add(add(Pv, mul(axis, 20)), mul(perp, -10.5)), wr = add(add(Pv, mul(axis, 20)), mul(perp, 10.5));
      const hl = add(add(Pv, mul(axis, 3)), mul(perp, -12)), hr = add(add(Pv, mul(axis, 3)), mul(perp, 12));
      const pl = add(Pv, mul(perp, -11.5)), pr = add(Pv, mul(perp, 11.5)), pb = add(Pv, mul(axis, -7));
      torso = `<path d="M${P(hl)} L${P(pl)} Q${P(add(pb, mul(perp, -6)))} ${P(pb)} Q${P(add(pb, mul(perp, 6)))} ${P(pr)} L${P(hr)} Z" fill="${C.pants}" stroke="${C.ink}" stroke-width="${OW}" stroke-linejoin="round"/>`
        + `<path d="M${P(sl)} Q${P(add(S, mul(axis, 4)))} ${P(sr)} L${P(wr)} L${P(hr)} L${P(hl)} L${P(wl)} Z" fill="${C.shirt}" stroke="${C.ink}" stroke-width="${OW}" stroke-linejoin="round"/>`
        + `<path d="M${P(add(S, mul(axis, -2)))} L${P(add(Pv, mul(axis, 12)))}" stroke="rgba(0,0,0,.18)" stroke-width="1.6" stroke-linecap="round"/>`;
    }
    // Kopf: seitlich mit Ohr, Nase zur Wand; von hinten nur Haare
    const neckTop = add(S, mul(axis, L.neck)), Hc = add(S, mul(axis, L.neck + L.head - 1.5)), ha = (f.head || 0) + lean;
    const neck = limbSVG([seg([add(S, mul(axis, -2)), neckTop], W.neck, C.skin)]);
    let head;
    if (side) {
      const face = rot([1, 0], ha), up = rot([0, -1], ha);
      head = `<circle cx="${r1(Hc[0])}" cy="${r1(Hc[1])}" r="${L.head}" fill="${C.skin}" stroke="${C.ink}" stroke-width="${OW}"/>`
        + `<path d="M${P(add(Hc, add(mul(face, -L.head - 0.8), mul(up, -2))))} C${P(add(Hc, add(mul(face, -L.head - 1), mul(up, L.head + 2))))} ${P(add(Hc, add(mul(face, 6), mul(up, L.head + 3))))} ${P(add(Hc, add(mul(face, L.head * 0.75), mul(up, L.head * 0.55))))} C${P(add(Hc, add(mul(face, 2), mul(up, 3))))} ${P(add(Hc, add(mul(face, -3), mul(up, 1))))} ${P(add(Hc, add(mul(face, -L.head - 0.8), mul(up, -2))))} Z" fill="${C.hair}" stroke="${C.ink}" stroke-width="${OW}" stroke-linejoin="round"/>`
        + `<circle cx="${r1(add(Hc, mul(face, -1.5))[0])}" cy="${r1(add(Hc, mul(face, -1.5))[1])}" r="2.4" fill="${C.skinF}" stroke="${C.ink}" stroke-width="1.2"/>`
        + `<path d="M${P(add(Hc, add(mul(face, L.head - 0.5), mul(up, 1))))} l${P(mul(face, 2.6))} l${P(add(mul(face, -2.2), mul(up, -3)))}" fill="${C.skin}" stroke="${C.ink}" stroke-width="1.6" stroke-linejoin="round"/>`
        + `<circle cx="${r1(add(Hc, add(mul(face, 5.6), mul(up, 2.6)))[0])}" cy="${r1(add(Hc, add(mul(face, 5.6), mul(up, 2.6)))[1])}" r="1.2" fill="${C.ink}"/>`;
    } else {
      head = `<circle cx="${r1(Hc[0])}" cy="${r1(Hc[1])}" r="${L.head}" fill="${C.hair}" stroke="${C.ink}" stroke-width="${OW}"/>`
        + `<path d="M${P(add(Hc, mul(perp, -L.head + 1)))} q-2.6 1 -1.4 4.2 M${P(add(Hc, mul(perp, L.head - 1)))} q2.6 1 1.4 4.2" fill="${C.skin}" stroke="${C.ink}" stroke-width="1.4"/>`;
    }
    const near = side ? (far === 'L' ? 'R' : 'L') : null;
    let out;
    if (STYLE.picto) {
      // Piktogramm: eine Farbe, dicke runde Linien, Kopf frei stehend. Hintere Glieder heller.
      const col = (fa) => fa ? PK.far : PK.ink;
      const ln0 = (pts, w, c) => `<polyline points="${pts.map(P).join(' ')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
      const ln = (pts, w, c) => ln0(pts, w + 5, PK.bg) + ln0(pts, w, c);     // heller Spalt trennt überlappende Teile
      const pArm = (a) => a ? ln([a.A, a.J, a.E, add(a.E, mul(a.dir, 5))], 10, col(a.far)) : '';
      const pLeg = (g) => g ? ln([g.A, g.J, g.E], 12.5, col(g.far)) + pshoe(g.E, g.dir, g.flip, col(g.far)) : '';
      const pTorso = side ? ln([add(S, mul(axis, -1)), add(Pv, mul(axis, 2))], 23, PK.ink)
        : ln([add(S, mul(perp, -L.sh)), add(S, mul(perp, L.sh))], 13, PK.ink) + ln([add(S, mul(axis, -3)), add(Pv, mul(axis, 6))], 25, PK.ink) + ln([add(Pv, mul(perp, -L.hip)), add(Pv, mul(perp, L.hip))], 14, PK.ink);
      const pHead = `<circle cx="${r1(Hc[0])}" cy="${r1(Hc[1])}" r="${L.head + 2.5}" fill="${PK.bg}"/><circle cx="${r1(Hc[0])}" cy="${r1(Hc[1])}" r="${L.head}" fill="${PK.ink}"/>`;
      out = side ? pLeg(legs[far]) + pArm(arms[far]) + pTorso + pHead + pLeg(legs[near]) + pArm(arms[near])
        : pLeg(legs.L) + pLeg(legs.R) + pTorso + pHead + pArm(arms.L) + pArm(arms.R);
    } else if (side) out = legSVG(legs[far]) + armSVG(arms[far]) + torso + neck + head + legSVG(legs[near]) + armSVG(arms[near]);
    else out = legSVG(legs.L) + legSVG(legs.R) + torso + neck + head + armSVG(arms.L) + armSVG(arms.R);
    // Ankerpunkte für Markierungen: Gelenke und Mitten der Glieder
    const J = { pelvis: Pv, chest: add(Pv, mul(axis, L.torso * 0.62)), head: Hc, sh: S, butt: add(Pv, mul(perp, side ? -9 : 0)), back: add(add(Pv, mul(axis, 24)), mul(perp, side ? -11 : 0)) };
    ['L', 'R'].forEach(sd => {
      const a = arms[sd], g = legs[sd];
      if (a) Object.assign(J, { ['sh' + sd]: a.A, ['el' + sd]: a.J, ['wr' + sd]: a.E, ['bi' + sd]: mul(add(a.A, a.J), 0.5), ['fa' + sd]: mul(add(a.J, a.E), 0.5), ['hand' + sd]: add(a.E, mul(a.dir, 7)) });
      if (g) Object.assign(J, { ['hip' + sd]: g.A, ['kn' + sd]: g.J, ['an' + sd]: g.E, ['th' + sd]: mul(add(g.A, g.J), 0.5), ['calf' + sd]: mul(add(g.J, g.E), 0.5), ['toe' + sd]: add(add(g.E, mul(g.dir, 15)), mul(rot(g.dir, g.flip ? -90 : 90), 4)), ['heel' + sd]: add(add(g.E, mul(g.dir, -6)), mul(rot(g.dir, g.flip ? -90 : 90), 5)) });
    });
    return { svg: f.ghost ? `<g opacity="${STYLE.picto ? '.18' : '.28'}">${out}</g>` : out, S, P: Pv, H: Hc, arms, legs, J };
  }

  // ---------- Markierungen ----------
  function arrowHead(at, dir, col, sz, k) {
    k = k || 1;
    const d = nrm(dir), a = add(at, add(mul(d, -sz), mul(rot(d, 90), sz * 0.62))), b = add(at, add(mul(d, -sz), mul(rot(d, -90), sz * 0.62)));
    return `<path d="M${P(a)} L${P(at)} L${P(b)}" fill="none" stroke="${col}" stroke-width="${r1(3 * k)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  const colOf = (c) => C[c] || c || C.acc;
  function curve(pts) {          // weiche Kurve durch Punkte (Catmull-Rom → Bézier)
    if (pts.length < 3) return `M${P(pts[0])} L${P(pts[1])}`;
    let d = `M${P(pts[0])}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      d += ` C${P(add(p1, mul(sub(p2, p0), 1 / 6)))} ${P(sub(p2, mul(sub(p3, p1), 1 / 6)))} ${P(p2)}`;
    }
    return d;
  }
  function mark(m, k) {
    k = k || 1; const c = colOf(m.c);
    switch (m.t) {
      case 'arrow': {
        const pts = m.pts || [m.from, m.to], end = pts[pts.length - 1], prev = pts[pts.length - 2];
        const w = (m.w || 3.2) * k;
        return `<path d="${curve(pts)}" fill="none" stroke="#fff" stroke-width="${r1(w + 3 * k)}" stroke-linecap="round" opacity=".75"/><path d="${curve(pts)}" fill="none" stroke="${c}" stroke-width="${r1(w)}" stroke-linecap="round"${m.dash ? ` stroke-dasharray="${r1(k)} ${r1(6 * k)}"` : ''}/>${arrowHead(end, sub(end, prev), c, (m.sz || 7) * k, k)}`;
      }
      case 'path': return `<path d="${curve(m.pts)}" fill="none" stroke="${c}" stroke-width="${r1(2.6 * k)}" stroke-linecap="round" stroke-dasharray="${r1(1.2 * k)} ${r1(6 * k)}"/>`;
      case 'ring': return `<circle cx="${r1(m.at[0])}" cy="${r1(m.at[1])}" r="${r1((m.r || 9) * (m.abs ? 1 : k))}" fill="none" stroke="#fff" stroke-width="${r1(6 * k)}" opacity=".75"/><circle cx="${r1(m.at[0])}" cy="${r1(m.at[1])}" r="${r1((m.r || 9) * (m.abs ? 1 : k))}" fill="none" stroke="${c}" stroke-width="${r1(3 * k)}"/>`;
      case 'com': return `<g transform="translate(${P(m.at)}) scale(${r1(k * 100) / 100})"><circle r="6.2" fill="#fff" stroke="${c}" stroke-width="2.6"/><path d="M0 -6.2 A6.2 6.2 0 0 1 6.2 0 L0 0 Z M0 6.2 A6.2 6.2 0 0 1 -6.2 0 L0 0 Z" fill="${c}"/></g>`;
      case 'plumb': return `<path d="M${P(m.from)} L${P(m.to)}" stroke="${c}" stroke-width="${r1(2 * k)}" stroke-dasharray="${r1(4 * k)} ${r1(4 * k)}" stroke-linecap="round"/>`;
      case 'gaze': return `<path d="M${P(m.from)} L${P(m.to)}" stroke="${c}" stroke-width="${r1(2.2 * k)}" stroke-dasharray="${r1(2 * k)} ${r1(5 * k)}" stroke-linecap="round"/><circle cx="${r1(m.to[0])}" cy="${r1(m.to[1])}" r="${r1(3.4 * k)}" fill="${c}"/>`;
      case 'label': {
        const w = Math.max(22, String(m.txt).length * 5.6 + 12), at = m.at;
        return `${m.to ? `<path d="M${P(at)} L${P(m.to)}" stroke="${c}" stroke-width="${r1(1.8 * k)}"/>` : ''}<g transform="translate(${P(at)}) scale(${r1(k * 100) / 100})"><rect x="${r1(-w / 2)}" y="-8.5" width="${r1(w)}" height="17" rx="8.5" fill="${c}"/><text x="0" y="4" text-anchor="middle" font-size="10.5" font-weight="700" fill="#fff" font-family="system-ui,-apple-system,sans-serif">${esc(m.txt)}</text></g>`;
      }
      case 'burst': {             // kleine Strahlen: „hier passiert es“
        const a = m.at; let d = '';
        for (let j = 0; j < 5; j++) { const v = rot(m.dir ? nrm(m.dir) : [0, -1], -60 + j * 30); d += `M${P(add(a, mul(v, 9 * k)))} L${P(add(a, mul(v, 15 * k)))} `; }
        return `<path d="${d}" stroke="${c}" stroke-width="${r1(2.6 * k)}" stroke-linecap="round"/>`;
      }
      case 'timer': return `<g transform="translate(${P(m.at)}) scale(${r1(k * 100) / 100})"><circle r="15" fill="#fff" stroke="${C.ink}" stroke-width="${OW}"/><path d="M0 -15 L0 -19 M-4 -20 L4 -20" stroke="${C.ink}" stroke-width="${OW}" stroke-linecap="round"/><path d="M0 0 L0 -9 M0 0 L6 4" stroke="${c}" stroke-width="2.6" stroke-linecap="round"/>${m.txt ? `<text x="0" y="31" text-anchor="middle" font-size="11" font-weight="800" fill="${C.ink}" font-family="system-ui,-apple-system,sans-serif">${esc(m.txt)}</text>` : ''}</g>`;
      case 'brush': return `<g transform="translate(${P(m.at)}) rotate(${m.r || -35}) scale(${r1(k * 100) / 100})"><rect x="-3" y="-2" width="26" height="6" rx="3" fill="#a87a4f" stroke="${C.ink}" stroke-width="${OW}"/><rect x="-14" y="-5" width="13" height="12" rx="2.4" fill="#f3efe6" stroke="${C.ink}" stroke-width="${OW}"/><path d="M-12 7 L-12 12 M-9 7 L-9 12 M-6 7 L-6 12 M-3.4 7 L-3.4 12" stroke="${C.ink}" stroke-width="1.6" stroke-linecap="round"/></g>`;
      case 'text': return `<text x="${r1(m.at[0])}" y="${r1(m.at[1])}" text-anchor="${m.anchor || 'middle'}" font-size="${r1((m.size || 11) * k)}" font-weight="800" fill="${c}" font-family="system-ui,-apple-system,sans-serif">${esc(m.txt)}</text>`;

      case 'breath': return `<g transform="translate(${P(m.at)}) scale(${r1(k * 100) / 100})" opacity=".9"><path d="M0 0 C4 -3 9 -3 11 0 C15 -2 20 1 18 5 C21 8 17 12 13 10 C11 13 5 13 4 10 C0 11 -2 7 0 4 Z" fill="#fff" stroke="${C.mute}" stroke-width="1.6"/></g>`;
      case 'bar': {             // Spannungsbalken n von 10
        const n = m.n || 0; let r = '';
        for (let j = 0; j < 10; j++) r += `<rect x="0" y="${r1(-j * 6.2)}" width="11" height="5" rx="1.6" fill="${j < n ? (n >= 10 ? C.ok : c) : '#ddd7cb'}"/>`;
        return `<g transform="translate(${P(m.at)}) scale(${r1(k * 100) / 100})">${r}<text x="5.5" y="14" text-anchor="middle" font-size="10" font-weight="800" fill="${C.ink}" font-family="system-ui,-apple-system,sans-serif">${n}</text></g>`;
      }
      case 'num': return `<g transform="translate(${P(m.at)}) scale(${r1(k * 100) / 100})"><circle r="8" fill="${c}" stroke="#fff" stroke-width="2"/><text x="0" y="3.8" text-anchor="middle" font-size="10.5" font-weight="800" fill="#fff" font-family="system-ui,-apple-system,sans-serif">${esc(m.txt)}</text></g>`;
      case 'check': case 'cross': {
        const ok = m.t === 'check', cc = m.c ? c : (ok ? C.ok : C.no);
        return `<g transform="translate(${P(m.at)}) scale(${r1(k * 100) / 100 * (m.s || 0.7)})"><circle r="12" fill="${cc}" stroke="#fff" stroke-width="2.4"/>${ok ? '<path d="M-5.4 0.4 L-1.6 4.2 L5.6 -3.8" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>' : '<path d="M-4.4 -4.4 L4.4 4.4 M4.4 -4.4 L-4.4 4.4" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/>'}</g>`;
      }
      case 'wave': return `<g transform="translate(${P(m.at)}) scale(${r1(k * 100) / 100})"><path d="M-10 0 q2.5 -5 5 0 t5 0 t5 0 t5 0" fill="none" stroke="${c}" stroke-width="2.6" stroke-linecap="round"/></g>`;
      case 'pause': return `<g transform="translate(${P(m.at)}) scale(${r1(k * 100) / 100})"><circle r="8.5" fill="#fff" stroke="${c}" stroke-width="2.2"/><path d="M-2.4 -3.6 L-2.4 3.6 M2.4 -3.6 L2.4 3.6" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/></g>`;
      case 'feather': return `<g transform="translate(${P(m.at)}) rotate(-35) scale(${r1(k * 100) / 100})"><path d="M0 -12 C7 -8 7 6 0 12 C-7 6 -7 -8 0 -12 Z" fill="#fff" stroke="${c}" stroke-width="2"/><path d="M0 -10 L0 16 M0 -4 L4 -7 M0 1 L4.4 -2 M0 -4 L-4 -7 M0 1 L-4.4 -2" stroke="${c}" stroke-width="1.6" stroke-linecap="round" fill="none"/></g>`;
      case 'eye': return `<g transform="translate(${P(m.at)}) scale(${r1(k * 100) / 100})"><path d="M-10 0 C-5 -7 5 -7 10 0 C5 7 -5 7 -10 0 Z" fill="#fff" stroke="${c}" stroke-width="2.2"/><circle r="3.4" fill="${c}"/></g>`;
      case 'bubble': {          // Sprech- oder Denkblase mit Text, Spitze zeigt auf m.to
        const lines = String(m.txt).split('\n'), fs = m.size || 9.5, w = Math.max(...lines.map(l => l.length)) * fs * 0.56 + 14, h = lines.length * (fs + 3) + 10;
        const at = m.at, tail = m.to ? (m.think ? `<circle cx="${r1((m.to[0] - at[0]) * 0.55 / k)}" cy="${r1((m.to[1] - at[1]) * 0.55 / k)}" r="3" fill="#fff" stroke="${C.ink}" stroke-width="1.6"/><circle cx="${r1((m.to[0] - at[0]) * 0.8 / k)}" cy="${r1((m.to[1] - at[1]) * 0.8 / k)}" r="1.8" fill="#fff" stroke="${C.ink}" stroke-width="1.4"/>` : `<path d="M${r1(-5)} ${r1(h / 2 - 1)} L${r1((m.to[0] - at[0]) / k)} ${r1((m.to[1] - at[1]) / k)} L5 ${r1(h / 2 - 1)}" fill="#fff" stroke="${C.ink}" stroke-width="1.6" stroke-linejoin="round"/>`) : '';
        return `<g transform="translate(${P(at)}) scale(${r1(k * 100) / 100})">${tail}<rect x="${r1(-w / 2)}" y="${r1(-h / 2)}" width="${r1(w)}" height="${r1(h)}" rx="${m.think ? r1(h / 2) : 7}" fill="#fff" stroke="${C.ink}" stroke-width="1.6"/>${m.to && !m.think ? `<path d="M-4.2 ${r1(h / 2 - 1.4)} L4.2 ${r1(h / 2 - 1.4)}" stroke="#fff" stroke-width="2.4"/>` : ''}${lines.map((l, j) => `<text x="0" y="${r1(-h / 2 + 5 + fs + j * (fs + 3) - 1)}" text-anchor="middle" font-size="${fs}" font-weight="700" fill="${C.ink}" font-family="system-ui,-apple-system,sans-serif">${esc(l)}</text>`).join('')}</g>`;
      }
      case 'phone': return `<g transform="translate(${P(m.at)}) rotate(${m.r || 0}) scale(${r1(k * 100) / 100})"><rect x="-6" y="-10" width="12" height="20" rx="2.6" fill="${C.ink}"/><rect x="-4.6" y="-8" width="9.2" height="14.4" rx="1" fill="#8fb6d9"/><path d="M-1.6 -3 L2.6 -0.6 L-1.6 1.8 Z" fill="#fff"/></g>`;
      case 'note': {
        const lines = String(m.txt || '').split('\n'), w = m.w || 46, h = 12 + lines.length * 9;
        return `<g transform="translate(${P(m.at)}) rotate(${m.r || -4}) scale(${r1(k * 100) / 100})"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="2" fill="#fffdf6" stroke="${C.ink}" stroke-width="1.6"/>${lines.map((l, j) => `<text x="${-w / 2 + 4}" y="${-h / 2 + 11 + j * 9}" font-size="7.4" font-weight="700" fill="${C.ink}" font-family="ui-rounded,system-ui,sans-serif">${esc(l)}</text>`).join('')}</g>`;
      }
      case 'pad': return `<g transform="translate(${P(m.at)}) scale(${r1(k * 100) / 100})"><rect x="${-(m.w || 50) / 2}" y="-7" width="${m.w || 50}" height="11" rx="3" fill="${m.col || '#4f7fae'}" stroke="${C.ink}" stroke-width="${OW}"/><path d="M${-(m.w || 50) / 2 + 4} -2 L${(m.w || 50) / 2 - 4} -2" stroke="rgba(255,255,255,.35)" stroke-width="1.6"/></g>`;
      case 'bracket': {         // seitliche Klammer zwischen zwei Punkten mit Text
        const a = m.from, b = m.to, o = m.off || 8;
        return `<path d="M${P(a)} l${o} 0 L${r1(b[0] + o)} ${r1(b[1])} l${-o} 0" fill="none" stroke="${c}" stroke-width="${r1(2.6 * k)}" stroke-linecap="round" stroke-linejoin="round"/>${m.txt ? `<text x="${r1(a[0] + o + 4 * k)}" y="${r1((a[1] + b[1]) / 2 + 3.5 * k)}" font-size="${r1(10 * k)}" font-weight="800" fill="${c}" font-family="system-ui,-apple-system,sans-serif">${esc(m.txt)}</text>` : ''}`;
      }
      case 'palm': return palm(m, k);
      case 'file': return `<g transform="translate(${P(m.at)}) rotate(${m.r || 20}) scale(${r1(k * 100) / 100})"><rect x="-3" y="-16" width="6" height="22" rx="1.4" fill="#b9c0c8" stroke="${C.ink}" stroke-width="1.6"/><path d="M-3 -10 L3 -12 M-3 -6 L3 -8 M-3 -2 L3 -4" stroke="${C.ink}" stroke-width=".9"/><rect x="-3.4" y="6" width="6.8" height="12" rx="2.4" fill="#c4623f" stroke="${C.ink}" stroke-width="1.6"/></g>`;
      case 'wind': return `<g transform="translate(${P(m.at)}) scale(${r1(k * 100) / 100})" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round"><path d="M-12 -5 L6 -5 C11 -5 11 -12 6 -12"/><path d="M-12 1 L10 1 C15 1 15 8 10 8"/><path d="M-12 7 L0 7"/></g>`;
      case 'thermo': return `<g transform="translate(${P(m.at)}) scale(${r1(k * 100) / 100})"><rect x="-3.4" y="-14" width="6.8" height="20" rx="3.4" fill="#fff" stroke="${C.ink}" stroke-width="1.6"/><circle cy="8" r="5.2" fill="#5f86a8" stroke="${C.ink}" stroke-width="1.6"/><rect x="-1.4" y="-4" width="2.8" height="10" fill="#5f86a8"/></g>`;
      case 'sound': return `<g transform="translate(${P(m.at)}) scale(${r1(k * 100) / 100})" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round"><path d="M0 -5 C3 -2 3 2 0 5"/><path d="M4 -9 C9 -4 9 4 4 9"/>${m.off ? `<path d="M-6 -10 L10 10" stroke="${C.no}" stroke-width="2.6"/>` : ''}</g>`;
      case 'gap': return `<path d="M${P(m.from)} L${P(m.to)}" stroke="${C.no}" stroke-width="${r1(2.4 * k)}" stroke-dasharray="${r1(2 * k)} ${r1(3 * k)}"/>${arrowHead(m.to, sub(m.to, m.from), C.no, 5 * k, k * 0.8)}${arrowHead(m.from, sub(m.from, m.to), C.no, 5 * k, k * 0.8)}`;
      case 'motion': {          // Bewegungsstriche hinter einem Punkt (rutscht, fliegt)
        const d = nrm(m.dir || [1, 0]), q = rot(d, 90); let r = '';
        [-1, 0, 1].forEach(j => { const a = add(m.at, add(mul(d, -6 * k), mul(q, j * 4.5 * k))); r += `M${P(a)} l${P(mul(d, -9 * k))} `; });
        return `<path d="${r}" stroke="${c === C.acc ? C.mute : c}" stroke-width="${r1(2.2 * k)}" stroke-linecap="round"/>`;
      }
      default: return '';
    }
  }

  function palm(m, k) {
    const st = `fill="${C.skin}" stroke="${C.ink}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"`, sc = (m.s || 1) * k;
    const fingers = [[-15, -30, 25], [-5, -36, 31], [5, -34, 29], [14.5, -27, 23]];
    let f = fingers.map(([x, y, h], i) => `<path d="M${x - 4.6} ${-10} L${x - 4.6} ${y + 5} C${x - 4.6} ${y - 1.4} ${x + 4.6} ${y - 1.4} ${x + 4.6} ${y + 5} L${x + 4.6} -10" ${st}/><path d="M${x - 3} ${y + h * 0.38} L${x + 3} ${y + h * 0.38} M${x - 3} ${y + h * 0.7} L${x + 3} ${y + h * 0.7}" stroke="${C.ink}" stroke-width="1" opacity=".55"/>`).join('');
    const tips = (m.tips || []).map(i => { const [x, y] = fingers[i]; return `<ellipse cx="${x}" cy="${y + 3.6}" rx="3.6" ry="4.4" fill="#f29a9a" opacity=".9"/>`; }).join('');
    const callus = m.callus != null ? (() => { const [x, y] = fingers[m.callus]; return `<path d="M${x - 4} ${y + 9} C${x - 2} ${y + 7} ${x + 2} ${y + 7} ${x + 4} ${y + 9}" stroke="#c9a37f" stroke-width="3" fill="none" stroke-linecap="round"/>`; })() : '';
    return `<g transform="translate(${P(m.at)}) scale(${r1(sc * 100) / 100})">${f}
      <path d="M-20 -12 C-21 4 -18 22 -8 30 L10 30 C18 22 22 6 20 -12 Z" ${st}/>
      <path d="M17 6 C25 0 30 -6 33 -12 C35 -16 30 -19 27 -15 C24 -11 21 -7 17 -5" ${st}/>
      <path d="M-14 4 C-6 10 6 10 12 2 M-12 16 C-4 12 4 14 10 20" fill="none" stroke="${C.ink}" stroke-width="1.1" opacity=".5"/>${tips}${callus}</g>`;
  }

  // ---------- Wand ----------
  function wallSide(w, vb) {
    // Wandfläche als Linie durch base mit Neigung angle (Grad Überhang; 0 = senkrecht, negativ = Platte). Fels rechts der Linie.
    const a = w.angle || 0, dir = nrm(rot([0, -1], -a)), b = w.base, far = 600;
    const top = add(b, mul(dir, far)), bot = add(b, mul(dir, -far)), right = [vb[0] + vb[2] + far, 0];
    const col = w.rock ? C.rock : '#cfc7b8', nrmD = rot(dir, 90);     // nrmD zeigt in die Wand hinein
    const tp = w.top != null ? add(b, mul(dir, w.top)) : top;
    let s = `<path d="M${P(bot)} L${P(tp)} L${P([right[0], tp[1]])} L${P([right[0], bot[1]])} Z" fill="${col}"/>`;
    s += `<path d="M${P(add(bot, mul(nrmD, 7)))} L${P(add(tp, mul(nrmD, 7)))}" stroke="${w.rock ? C.rockD : '#bdb4a3'}" stroke-width="5"/>`;
    if (!w.rock) for (let d = -400; d < (w.top != null ? w.top - 8 : 400); d += 22) { const q = add(add(b, mul(dir, d)), mul(nrmD, 15)); s += `<circle cx="${r1(q[0])}" cy="${r1(q[1])}" r="1.4" fill="#b3aa98"/>`; }
    s += `<path d="M${P(bot)} L${P(tp)}${w.top != null ? ` L${P([right[0], tp[1]])}` : ''}" fill="none" stroke="${C.ink}" stroke-width="${OW + 0.6}" stroke-linejoin="round"/>`;
    if (w.ground != null) s += `<rect x="${vb[0] - 50}" y="${w.ground}" width="${vb[2] + 100}" height="40" fill="#cbc3b4"/><path d="M${vb[0] - 50} ${w.ground} L${vb[0] + vb[2] + 50} ${w.ground}" stroke="#b8af9e" stroke-width="2.4"/>`;
    return { svg: s, dir, on: (d, off) => add(add(b, mul(dir, d)), mul(rot(dir, -90), off || 0)) };
  }
  function wallBack(w, vb) {
    const col = w.rock ? C.rock : C.wall;
    let s = `<rect x="${vb[0] - 10}" y="${vb[1] - 10}" width="${vb[2] + 20}" height="${vb[3] + 20}" fill="${col}"/>`;
    if (!w.rock) {
      for (let x = Math.floor(vb[0] / 60) * 60; x < vb[0] + vb[2]; x += 60) s += `<path d="M${x} ${vb[1] - 10} L${x} ${vb[1] + vb[3] + 10}" stroke="${C.seam}" stroke-width="1.6"/>`;
      for (let y = Math.floor(vb[1] / 60) * 60; y < vb[1] + vb[3]; y += 60) s += `<path d="M${vb[0] - 10} ${y} L${vb[0] + vb[2] + 10} ${y}" stroke="${C.seam}" stroke-width="1.6"/>`;
      for (let x = Math.floor(vb[0] / 20) * 20 + 10; x < vb[0] + vb[2]; x += 20) for (let y = Math.floor(vb[1] / 20) * 20 + 10; y < vb[1] + vb[3]; y += 20) s += `<circle cx="${x}" cy="${y}" r="1.3" fill="${C.nut}"/>`;
    } else {
      s += `<path d="M${vb[0]} ${vb[1] + vb[3] * 0.3} C${vb[0] + vb[2] * 0.3} ${vb[1] + vb[3] * 0.24} ${vb[0] + vb[2] * 0.5} ${vb[1] + vb[3] * 0.4} ${vb[0] + vb[2]} ${vb[1] + vb[3] * 0.33} M${vb[0] + vb[2] * 0.6} ${vb[1]} C${vb[0] + vb[2] * 0.56} ${vb[1] + vb[3] * 0.3} ${vb[0] + vb[2] * 0.7} ${vb[1] + vb[3] * 0.6} ${vb[0] + vb[2] * 0.64} ${vb[1] + vb[3]}" fill="none" stroke="${C.rockD}" stroke-width="2.4"/>`;
    }
    if (w.ground != null) s += `<rect x="${vb[0] - 10}" y="${w.ground}" width="${vb[2] + 20}" height="${vb[1] + vb[3] - w.ground + 10}" fill="${C.ground}"/>`;
    return { svg: s };
  }

  // ---------- Szene → SVG ----------
  // scene = { view, vb: [x, y, w, h], wall: { angle, base, ground, rock }, holds: [ { t, at | on: [d, off], hi } ], figs: [fig…], marks: [...], badge: 'ok'|'no' }
  function render(sc, o) {
    o = o || {};
    const vb = sc.vb || [-100, -100, 200, 200], id = 'c' + Math.random().toString(36).slice(2, 8);
    let wall = { svg: '' }, holds = '';
    if (sc.wall) wall = sc.view === 'back' ? wallBack(sc.wall, vb) : wallSide(sc.wall, vb);
    if (sc.floor != null) wall.svg += `<rect x="${vb[0] - 10}" y="${sc.floor}" width="${vb[2] + 20}" height="${vb[1] + vb[3] - sc.floor + 10}" fill="#cbc3b4"/><path d="M${vb[0] - 10} ${sc.floor} L${vb[0] + vb[2] + 10} ${sc.floor}" stroke="#b8af9e" stroke-width="2.4"/>`;
    // Punkte dürfen als { on: [Abstand entlang der Wand, Abstand von der Wand] } angegeben werden
    const res = (v) => Array.isArray(v) ? v.map(res) : v && typeof v === 'object' ? (Array.isArray(v.on) && wall.on ? add(wall.on(v.on[0], v.on[1] || 0), v.d || [0, 0]) : Object.keys(v).reduce((o, k) => { o[k] = res(v[k]); return o; }, {})) : v;
    const hs = res(sc.holds || []), fs = res(sc.figs || []), ms = res(sc.marks || []);
    hs.forEach(h => { holds += sc.view === 'back' ? holdBack(h) : holdSide(h, wall.dir || [0, -1]); });
    const fo = fs.map(f => figure(Object.assign({ view: sc.view }, f))), figs = fo.map(f => f.svg).join('');
    // Markierungen dürfen auf Gelenke zeigen: { j: 'biR', f: 1, d: [dx, dy] } (f = Index der Figur, Standard die letzte)
    const jr = (v) => Array.isArray(v) ? v.map(jr) : v && typeof v === 'object' ? (v.j ? add((fo[v.f == null ? fo.length - 1 : v.f] || { J: {} }).J[v.j] || [0, 0], v.d || [0, 0]) : Object.keys(v).reduce((o, x) => { o[x] = jr(v[x]); return o; }, {})) : v;
    const k = vb[2] / 190, marks = jr(ms).map(m => mark(m, k)).join('');
    const bd = sc.badge ? `<g transform="translate(${r1(vb[0] + vb[2] - 19 * k)} ${r1(vb[1] + 19 * k)}) scale(${r1(k * 100) / 100})"><circle r="12" fill="${sc.badge === 'ok' ? C.ok : C.no}" stroke="#fff" stroke-width="2.4"/>${sc.badge === 'ok' ? '<path d="M-5.4 0.4 L-1.6 4.2 L5.6 -3.8" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' : '<path d="M-4.4 -4.4 L4.4 4.4 M4.4 -4.4 L-4.4 4.4" stroke="#fff" stroke-width="3" stroke-linecap="round"/>'}</g>` : '';
    const bg = sc.bg === 'sky' ? '#e3ecef' : sc.bg || (sc.view === 'back' ? null : '#f3f0e9');
    return `<svg viewBox="${vb.join(' ')}" class="${o.cls || 'art'}" role="img" aria-label="${esc(o.label || '')}" preserveAspectRatio="xMidYMid slice">
      <defs><clipPath id="${id}"><rect x="${vb[0]}" y="${vb[1]}" width="${vb[2]}" height="${vb[3]}" rx="${r1(vb[2] * 0.02)}"/></clipPath></defs>
      <g clip-path="url(#${id})">${bg ? `<rect x="${vb[0]}" y="${vb[1]}" width="${vb[2]}" height="${vb[3]}" fill="${bg}"/>` : ''}${wall.svg}${holds}${figs}${marks}</g>${bd}</svg>`;
  }

  window.Art = { render, figure, C, L, STYLE };
})();
