/* Green Days — Szenen für die Technik-Karten (gezeichnet über window.Art).
   Seitlich: Wand rechts, Punkte über on(Abstand entlang der Wand, Abstand von der Wand). Von hinten: Weltkoordinaten.
   Zu jeder Karte 1–3 Bilder mit Beschriftung; falsch = rotes Kreuz, richtig = grüner Haken. */
(function () {
  'use strict';
  const on = (d, off, dd) => ({ on: [d, off || 0], d: dd });
  const W40 = { angle: 40, base: [70, 95], ground: 95 }, W30 = { angle: 30, base: [70, 95], ground: 95 };
  const WV = { angle: 0, base: [58, 95], ground: 95 }, WS = { angle: -16, base: [36, 95], ground: 95 };
  const side = (wall, o) => Object.assign({ view: 'side', vb: [-62, -64, 132, 165], wall }, o);
  const back = (o) => Object.assign({ view: 'back', vb: [-80, -114, 160, 200], wall: {} }, o);
  const hold = (d, t, hi) => ({ t: t || 'jug', at: on(d, 0), hi: !!hi });
  const hd = (d, grip, dir, off) => ({ at: on(d, off == null ? 3.5 : off), grip: grip || 'jug', dir: dir || [0.45, -1] });
  const ft = (d, o) => Object.assign({ at: on(d, 3.2) }, o || {});
  const M = (t, o) => Object.assign({ t }, o);

  // Grundstellung am 40°-Board: Henkel oben, Leiste, zwei Tritte
  const H40 = (hi) => [hold(176, 'jug', hi === 'jug'), hold(148, 'crimp', hi === 'crimp'), hold(54, 'foot', hi === 'f1'), hold(30, 'foot', hi === 'f2')];
  const good40 = (o) => Object.assign({ pelvis: on(86, 20), lean: -32, far: 'L', hands: { R: hd(176, 'jug'), L: hd(148, 'crimp', [0.5, -1]) }, feet: { R: ft(54), L: ft(30) } }, o || {});
  const sag40 = (o) => Object.assign({ pelvis: on(70, 54), lean: -2, far: 'L', hands: { R: hd(176, 'jug'), L: hd(148, 'crimp', [0.5, -1]) }, feet: { R: ft(54), L: ft(30) }, bend: { R: on(140, 46), L: on(120, 46) }, bend2: 1 }, o || {});

  const J = (j, d, f) => ({ j, d, f });
  const prin = {
    'schwerpunkt-und-stuetzflaeche': [
      { label: 'Tür geht auf', sc: back({
        holds: [{ t: 'crimp', at: [-26, -88] }, { t: 'jug', at: [38, -88], hi: true }, { t: 'foot', at: [-22, 50] }, { t: 'foot', at: [34, 56] }],
        figs: [{ pelvis: [8, -4], lean: -14, hands: { L: { at: [-26, -86], grip: 'crimp' }, R: { reach: [0.75, -0.66], grip: 'open' } }, feet: { L: { at: [-22, 52], dir: [0.2, 1] }, R: { at: [22, 70], dir: [0.5, 1] } }, bend: { kR: [36, 30] } }],
        marks: [M('plumb', { from: [-26, -86], to: [-22, 52], c: 'mute' }), M('plumb', { from: J('pelvis'), to: J('pelvis', [0, 74]), c: 'no' }), M('com', { at: J('pelvis') }), M('arrow', { pts: [[30, -40], [48, -30], [56, -12]], c: 'no' })], badge: 'no' }) },
      { label: 'Flagge hält', sc: back({
        holds: [{ t: 'crimp', at: [-26, -88] }, { t: 'jug', at: [38, -88], hi: true }, { t: 'foot', at: [-22, 50] }, { t: 'foot', at: [34, 56] }],
        figs: [{ pelvis: [-18, -6], lean: 14, hands: { L: { at: [-26, -86], grip: 'crimp' }, R: { at: [36, -86], grip: 'jug' } }, feet: { L: { at: [-22, 52], dir: [0.2, 1] }, R: { at: [-62, 36], dir: [-1, 0.25] } }, bend: { kR: [-44, 4] } }],
        marks: [M('plumb', { from: [-26, -86], to: [-22, 52], c: 'mute' }), M('plumb', { from: J('pelvis'), to: J('pelvis', [0, 56]), c: 'acc' }), M('com', { at: J('pelvis') }), M('ring', { at: J('toeR'), r: 10 }), M('label', { txt: 'Flagge', at: [-50, 66] })], badge: 'ok' }) }
    ],
    kraftrichtung: [
      { label: 'Fuß drunter', sc: back({
        holds: [{ t: 'pinch', at: [36, -52], hi: true }, { t: 'jug', at: [-34, -66] }, { t: 'foot', at: [26, 54] }, { t: 'foot', at: [44, 46] }],
        figs: [{ pelvis: [26, -2], lean: -4, hands: { R: { at: [32, -52], grip: 'pinch', dir: [1, -0.2] }, L: { at: [-34, -64], grip: 'jug' } }, feet: { L: { at: [26, 56], dir: [-0.2, 1] }, R: { at: [44, 48], dir: [0.3, 1] } } }],
        marks: [M('arrow', { pts: [[48, -50], [48, -24]], c: 'no' }), M('motion', { at: [38, -40], dir: [0, 1], c: 'no' })], badge: 'no' }) },
      { label: 'Gegenlager', sc: back({
        holds: [{ t: 'pinch', at: [36, -52], hi: true }, { t: 'jug', at: [-34, -66] }, { t: 'foot', at: [-46, 40], hi: true }, { t: 'foot', at: [44, 46] }],
        figs: [{ pelvis: [-8, -4], lean: 18, hands: { R: { at: [32, -52], grip: 'pinch', dir: [1, -0.1] }, L: { at: [-34, -64], grip: 'jug' } }, feet: { L: { at: [-46, 42], dir: [-1, 0.4] }, R: { at: [44, 48], dir: [0.4, 1] } }, bend: { kL: [-40, 10] } }],
        marks: [M('plumb', { from: [32, -52], to: [-46, 42], c: 'acc' }), M('arrow', { pts: [[12, -52], [26, -52]], c: 'ok' }), M('arrow', { pts: [[-70, 42], [-56, 42]], c: 'ok' })], badge: 'ok' }) }
    ],
    'beine-treiben': [
      { label: 'Arme ziehen', sc: side(W40, { holds: H40(), figs: [sag40({ feet: { R: ft(54, { dir: [0.6, 1] }), L: ft(30) } })],
        marks: [M('ring', { at: J('biR'), r: 10, c: 'no' }), M('arrow', { pts: [J('toeR', [-2, -4]), J('toeR', [-16, 8])], c: 'no' }), M('com', { at: J('pelvis') })], badge: 'no' }) },
      { label: 'Beine schieben', sc: side(W40, { holds: H40('f1'), figs: [good40()],
        marks: [M('arrow', { pts: [J('toeR', [-6, -10]), J('toeR', [4, 4])], c: 'acc' }), M('arrow', { pts: [J('pelvis', [-12, 18]), J('pelvis', [-4, -4])], c: 'ok' }), M('ring', { at: J('thR'), r: 11 }), M('com', { at: J('pelvis') })], badge: 'ok' }) }
    ],
    'hueft-und-schulterachse': [
      { label: 'Frontal gezogen', sc: back({
        holds: [{ t: 'jug', at: [-34, -64] }, { t: 'jug', at: [52, -100], hi: true }, { t: 'foot', at: [-30, 52] }, { t: 'foot', at: [24, 50] }],
        figs: [{ pelvis: [-4, 6], lean: 2, hands: { L: { at: [-34, -62], grip: 'jug' }, R: { reach: [0.62, -0.78], grip: 'open' } }, feet: { L: { at: [-30, 54], dir: [-0.2, 1] }, R: { at: [24, 52], dir: [0.2, 1] } }, bend: { L: [-56, -20] } }],
        marks: [M('gap', { from: J('handR', [2, -2]), to: [48, -96] }), M('plumb', { from: J('shL', [-6, 0]), to: J('shR', [6, 0]), c: 'no' })], badge: 'no' }) },
      { label: 'Eingedreht', sc: back({
        holds: [{ t: 'jug', at: [-34, -64] }, { t: 'jug', at: [52, -100], hi: true }, { t: 'foot', at: [-30, 52] }, { t: 'foot', at: [24, 50] }],
        figs: [{ pelvis: [6, -6], lean: 26, hands: { L: { at: [-34, -62], grip: 'jug' }, R: { at: [50, -98], grip: 'jug' } }, feet: { L: { at: [-30, 54], dir: [-0.6, 1] }, R: { at: [24, 52], dir: [-1, 0.4] } }, bend: { kR: [-6, 34], L: [-40, -30] } }],
        marks: [M('plumb', { from: J('shL', [-6, 3]), to: J('shR', [6, -3]), c: 'acc' }), M('num', { txt: '1', at: J('knR', [8, 4]) }), M('num', { txt: '2', at: J('pelvis', [14, 0]) }), M('num', { txt: '3', at: J('shR', [10, 8]) })], badge: 'ok' }) }
    ],
    'spannung-dosieren': [
      { label: 'Drei', sc: side(W40, { holds: H40(), figs: [good40({ pelvis: on(82, 26), lean: -26 })], marks: [M('bar', { n: 3, at: [52, -30] }), M('breath', { at: J('head', [-22, 4]) })] }) },
      { label: 'Sieben', sc: side(W40, { holds: H40('f1'), figs: [good40()], marks: [M('arrow', { pts: [J('toeR'), J('butt'), J('back'), J('handL')], c: 'acc', w: 2.6 }), M('bar', { n: 7, at: [52, -30] })] }) },
      { label: 'Zehn', sc: side(W40, { holds: H40('jug'), figs: [good40()], marks: [M('ring', { at: J('handR'), r: 9 }), M('ring', { at: J('toeR'), r: 8 }), M('ring', { at: J('pelvis'), r: 9 }), M('bar', { n: 10, at: [52, -30] })], badge: 'ok' }) }
    ],
    'position-vor-bewegung': [
      { label: 'Unsortiert', sc: side(W40, { holds: H40(), figs: [sag40({ hands: { R: { reach: [-0.35, -0.95], grip: 'open' }, L: hd(148, 'crimp', [0.5, -1]) }, feet: { R: { at: on(40, 22), dir: [0.6, 0.6] }, L: ft(30) } })],
        marks: [M('path', { pts: [J('toeR', [-6, 8]), J('toeR', [6, 2]), on(54, 8)], c: 'no' }), M('motion', { at: J('shL', [-6, 4]), dir: [-1, 0.5], c: 'no' })], badge: 'no' }) },
      { label: 'Vorbereitet', sc: side(W40, { holds: H40('jug'), figs: [good40({ ghost: true, pelvis: on(106, 20) }), good40({ hands: { R: { at: on(150, 10), grip: 'open', dir: [0.5, -1] }, L: hd(148, 'crimp', [0.5, -1]) } })],
        marks: [M('ring', { at: J('toeR'), r: 8 }), M('ring', { at: J('toeL'), r: 8 })], badge: 'ok' }) }
    ],
    'momentum-und-timing': [
      { label: 'Ausholen', sc: side(W40, { holds: H40(), figs: [good40({ pelvis: on(70, 38), lean: -12, hands: { R: hd(148, 'crimp', [0.5, -1]), L: hd(148, 'crimp', [0.5, -1]) }, bend: { R: on(122, 40), L: on(122, 40) } })],
        marks: [M('path', { pts: [on(66, 48), on(76, 44), on(92, 28), on(104, 18)] }), M('com', { at: J('pelvis') })] }) },
      { label: 'Totpunkt', sc: side(W40, { holds: H40('jug'), figs: [good40({ pelvis: on(98, 16), lean: -38, hands: { R: { at: on(170, 12), grip: 'jug', dir: [0.45, -1] }, L: hd(148, 'crimp', [0.5, -1]) } })],
        marks: [M('pause', { at: J('pelvis', [-16, 10]) }), M('arrow', { pts: [J('toeR', [-4, -8]), J('toeR', [4, 2])], c: 'acc', w: 2.6 })] }) },
      { label: 'Ankommen', sc: side(W40, { holds: H40('jug'), figs: [good40()], marks: [M('ring', { at: J('handR'), r: 9 }), M('com', { at: J('pelvis') })], badge: 'ok' }) }
    ],
    'rhythmus-und-tempo': [
      { label: 'Stop-and-go', sc: side(W40, { holds: H40(), figs: [sag40({ hands: { R: hd(148, 'crimp', [0.5, -1]), L: hd(148, 'crimp', [0.5, -1]) }, bend: { R: on(126, 40), L: on(126, 40) } })],
        marks: [M('timer', { at: [44, -38], txt: '3 s' }), M('path', { pts: [on(30, 60), on(44, 44), on(52, 60), on(66, 44), on(76, 60)], c: 'no' })], badge: 'no' }) },
      { label: 'Drei Gänge', sc: side(W40, { holds: H40(), figs: [good40()],
        marks: [M('label', { txt: 'schnell', at: [-28, -48] }), M('eye', { at: J('toeR', [-14, -10]) }), M('label', { txt: 'genau', at: [6, 86] }), M('breath', { at: J('head', [-26, 4]) })], badge: 'ok' }) }
    ],
    'praezision-und-blick': [
      { label: 'Blick weg', sc: side(WV, { vb: [-34, -64, 124, 155], holds: [hold(150, 'jug'), hold(40, 'chip'), hold(10, 'foot')],
        figs: [{ pelvis: on(78, 26), lean: 2, far: 'L', head: -30, hands: { R: hd(150, 'jug', [0.3, -1]), L: { reach: [0.2, 1], grip: 'open' } }, feet: { R: { at: on(36, 4), dir: [1, 0.5] }, L: ft(10) } }],
        marks: [M('gaze', { from: J('head', [6, -2]), to: on(168, 6), c: 'no' }), M('sound', { at: J('toeR', [4, 4]) }), M('motion', { at: J('toeR'), dir: [0, -1], c: 'no' })], badge: 'no' }) },
      { label: 'Blick bleibt', sc: side(WV, { vb: [-34, -64, 124, 155], holds: [hold(150, 'jug'), hold(40, 'chip', true), hold(10, 'foot')],
        figs: [{ pelvis: on(78, 26), lean: 4, far: 'L', head: 38, hands: { R: hd(150, 'jug', [0.3, -1]), L: { reach: [0.2, 1], grip: 'open' } }, feet: { R: { at: on(40, 3), dir: [1, 0.15] }, L: ft(10) } }],
        marks: [M('gaze', { from: J('head', [6, 3]), to: J('toeR', [-2, -3]) }), M('ring', { at: J('toeR', [-2, 0]), r: 7 })], badge: 'ok' }) }
    ],
    'reibung-und-druck': [
      { label: 'Angelehnt', sc: side(WS, { vb: [-30, -66, 130, 162], holds: [hold(112, 'crimp'), hold(100, 'crimp')],
        figs: [{ pelvis: on(54, 10), lean: 26, far: 'L', head: 0, hands: { R: hd(112, 'crimp', [0.2, -1], 2.5), L: hd(100, 'crimp', [0.2, -1], 2.5) }, feet: { R: { at: on(18, 2), dir: [0.5, 1] }, L: { at: on(6, 2), dir: [0.5, 1] } }, bend: { R: on(90, 30), L: on(80, 30) } }],
        marks: [M('arrow', { pts: [J('toeR', [-2, -6]), J('toeR', [-12, 6])], c: 'no' }), M('motion', { at: J('toeR'), dir: [0.25, -1], c: 'no' })], badge: 'no' }) },
      { label: 'Aufrecht', sc: side(WS, { vb: [-30, -66, 130, 162], holds: [hold(118, 'crimp'), hold(104, 'crimp')],
        figs: [{ pelvis: on(62, 30), lean: -2, far: 'L', head: 30, hands: { R: hd(118, 'crimp', [0.2, -1], 2.5), L: { reach: [0.4, 0.8], grip: 'open' } }, feet: { R: { at: on(22, 2), dir: [0.9, 0.2] }, L: { at: on(8, 2), dir: [0.9, 0.2] } }, bend: { R: on(110, 40) } }],
        marks: [M('plumb', { from: J('pelvis'), to: J('toeR', [-2, -2]), c: 'acc' }), M('com', { at: J('pelvis') }), M('arrow', { pts: [J('toeR', [-6, -14]), J('toeR', [-1, -3])], c: 'ok' })], badge: 'ok' }) }
    ],
    'beta-und-entscheidung': [
      { label: 'Drei Varianten', sc: back({ wall: { ground: 62 },
        holds: [{ t: 'jug', at: [-40, -92] }, { t: 'crimp', at: [40, -94] }, { t: 'foot', at: [-50, -30], hi: true }, { t: 'foot', at: [10, -16], hi: true }, { t: 'foot', at: [56, -42], hi: true }],
        figs: [{ pelvis: [-4, 26], lean: 0, hands: { R: { reach: [0.5, -0.86], grip: 'open' }, L: { reach: [-0.1, 1], grip: 'open' } }, feet: { L: { at: [-14, 64], dir: [-0.3, 1] }, R: { at: [8, 64], dir: [0.3, 1] } } }],
        marks: [M('num', { txt: 'A', at: [-50, -46] }), M('num', { txt: 'B', at: [10, -32] }), M('num', { txt: 'C', at: [56, -58] })] }) },
      { label: 'Eine Stellschraube', sc: { view: 'side', vb: [-62, -60, 124, 155], floor: 64,
        figs: [{ pelvis: [-14, 52], lean: -8, far: 'L', head: 30, hands: { R: { at: [16, 32], grip: 'open', dir: [1, -0.4] }, L: { at: [10, 40], grip: 'open', dir: [1, 0] } }, feet: { R: { at: [26, 62], dir: [1, 0.1] }, L: { at: [20, 62], dir: [1, 0.1] } }, bend: { kR: [10, 20], kL: [6, 22] } }],
        marks: [M('phone', { at: [22, 30], r: -20 }), M('note', { at: [34, -24], txt: 'Versuch 3\nTritt B\nnäher', w: 50 }), M('pad', { at: [0, 70], w: 130 })] } }
    ]
  };


  // ---------- Skills der Woche ----------
  const WVT = { angle: 0, base: [58, 95], ground: 95, top: 120 };              // senkrechte Wand mit Oberkante (Mantle)
  const stand = (x, o) => Object.assign({ pelvis: [x, 22], lean: 0, hands: { L: { reach: [-0.15, 1], grip: 'open' }, R: { reach: [0.15, 1], grip: 'open' } }, feet: { L: { at: [x - 10, 90], dir: [-0.3, 1] }, R: { at: [x + 10, 90], dir: [0.3, 1] } }, bend: { kL: [x - 14, 56], kR: [x + 14, 56] } }, o || {});
  const BB = (o) => back(Object.assign({ vb: [-80, -104, 160, 200], wall: { ground: 92 } }, o));        // Board von hinten mit Boden
  const skill = {
    'praezise-leise-tritte': [
      { label: 'Schleifen', sc: side(WV, { vb: [-34, -64, 124, 155], holds: [hold(150, 'jug'), hold(40, 'chip'), hold(10, 'foot')],
        figs: [{ pelvis: on(78, 26), lean: 2, far: 'L', head: -20, hands: { R: hd(150, 'jug', [0.3, -1]), L: { reach: [0.2, 1], grip: 'open' } }, feet: { R: { at: on(32, 3), dir: [0.7, -0.4] }, L: ft(10) } }],
        marks: [M('path', { pts: [on(14, 4), on(24, 3), J('toeR')], c: 'no' }), M('sound', { at: J('toeR', [3, 6]) })], badge: 'no' }) },
      { label: 'Von oben', sc: side(WV, { vb: [-34, -64, 124, 155], holds: [hold(150, 'jug'), hold(40, 'chip', true), hold(10, 'foot')],
        figs: [{ pelvis: on(78, 26), lean: 4, far: 'L', head: 38, hands: { R: hd(150, 'jug', [0.3, -1]), L: { reach: [0.2, 1], grip: 'open' } }, feet: { R: { at: on(40, 3), dir: [1, 0.15] }, L: ft(10) } }],
        marks: [M('path', { pts: [on(70, 26), on(58, 16), J('toeR', [-4, -8])] }), M('gaze', { from: J('head', [6, 3]), to: J('toeR', [-2, -3]) }), M('ring', { at: J('toeR', [-2, 0]), r: 7 })], badge: 'ok' }) }
    ],
    'slab-vertrauen-und-gewichtsverlagerung': [
      { label: 'Hüfte an der Wand', sc: side(WS, { vb: [-30, -66, 130, 162], holds: [hold(112, 'crimp'), hold(100, 'crimp')],
        figs: [{ pelvis: on(54, 10), lean: 26, far: 'L', hands: { R: hd(112, 'crimp', [0.2, -1], 2.5), L: hd(100, 'crimp', [0.2, -1], 2.5) }, feet: { R: { at: on(18, 2), dir: [0.5, 1] }, L: { at: on(6, 2), dir: [0.5, 1] } }, bend: { R: on(90, 30), L: on(80, 30) } }],
        marks: [M('com', { at: J('pelvis') }), M('plumb', { from: J('pelvis'), to: J('pelvis', [0, 48]), c: 'no' }), M('motion', { at: J('toeR'), dir: [0.25, -1], c: 'no' })], badge: 'no' }) },
      { label: 'Hüfte drüber', sc: side(WS, { vb: [-30, -66, 130, 162], holds: [hold(112, 'crimp'), hold(100, 'crimp')],
        figs: [{ pelvis: on(62, 30), lean: -2, far: 'L', head: 30, hands: { R: { at: on(104, 4), grip: 'open', dir: [0.3, -1] }, L: { at: on(96, 4), grip: 'open', dir: [0.3, -1] } }, feet: { R: { at: on(22, 2), dir: [0.9, 0.2] }, L: { at: on(12, 12), dir: [0.9, 0.2] } }, bend: { R: on(90, 40), L: on(84, 40) } }],
        marks: [M('plumb', { from: J('pelvis'), to: J('toeR', [-2, -2]), c: 'acc' }), M('com', { at: J('pelvis') }), M('ring', { at: J('toeL'), r: 7 })], badge: 'ok' }) }
    ],
    'koerperspannung-ueber-die-fuesse': [
      { label: 'Passive Füße', sc: side(W40, { holds: H40(), figs: [sag40({ hands: { R: { reach: [-0.4, -0.92], grip: 'open' }, L: hd(148, 'crimp', [0.5, -1]) }, feet: { R: { at: on(48, 18), dir: [0.6, 1] }, L: { at: on(24, 16), dir: [0.6, 1] } } })],
        marks: [M('motion', { at: J('toeR'), dir: [-1, 0.6], c: 'no' }), M('motion', { at: J('toeL'), dir: [-1, 0.6], c: 'no' })], badge: 'no' }) },
      { label: 'Füße ziehen', sc: side(W40, { holds: H40('f1'), figs: [good40()],
        marks: [M('arrow', { pts: [J('toeR', [-2, -3]), J('pelvis', [12, 8])], c: 'acc' }), M('ring', { at: J('calfR'), r: 10 }), M('plumb', { from: J('shL'), to: J('toeR'), c: 'acc' })], badge: 'ok' }) }
    ],
    'kantenwahl-und-zehendruck': [
      { label: 'Innenkante', sc: back({ vb: [-70, -70, 140, 175], holds: [{ t: 'jug', at: [-26, -60] }, { t: 'jug', at: [22, -64] }, { t: 'crimp', at: [24, 58], s: 0.6, hi: true }, { t: 'foot', at: [-26, 60] }],
        figs: [{ pelvis: [0, 6], lean: 0, hands: { L: { at: [-26, -58], grip: 'jug' }, R: { at: [22, -62], grip: 'jug' } }, feet: { L: { at: [-26, 62], dir: [-0.3, 1] }, R: { at: [18, 56], dir: [1, 0.15] } }, bend: { kR: [40, 20] } }],
        marks: [M('ring', { at: J('toeR', [-4, 0]), r: 8 }), M('arrow', { pts: [J('toeR', [-4, -16]), J('toeR', [-4, -4])], c: 'acc' })] }) },
      { label: 'Außenkante', sc: back({ vb: [-70, -98, 140, 175], holds: [{ t: 'jug', at: [-26, -60] }, { t: 'jug', at: [40, -92], hi: true }, { t: 'crimp', at: [24, 58], s: 0.6, hi: true }, { t: 'foot', at: [-26, 60] }],
        figs: [{ pelvis: [10, -2], lean: 22, hands: { L: { at: [-26, -58], grip: 'jug' }, R: { at: [38, -90], grip: 'jug' } }, feet: { L: { at: [-26, 62], dir: [-0.6, 1] }, R: { at: [24, 56], dir: [-1, 0.35] } }, bend: { kR: [-4, 34] } }],
        marks: [M('arrow', { pts: [J('toeR', [-10, 8]), J('toeR', [0, 14]), J('toeR', [10, 6])], c: 'acc', w: 2.4 }), M('ring', { at: J('knR'), r: 9 })] }) }
    ],
    'no-hands-klettern': [
      { label: 'Schultern vor', sc: side(WS, { vb: [-30, -66, 130, 162],
        figs: [{ pelvis: on(50, 26), lean: 30, far: 'L', head: 20, hands: { R: { reach: [0.5, 0.3], grip: 'open' }, L: { reach: [0.4, 0.5], grip: 'open' } }, feet: { R: { at: on(42, 2), dir: [0.9, 0.2] }, L: { at: on(8, 2), dir: [0.9, 0.2] } }, bend: { kR: on(70, 30) } }],
        marks: [M('com', { at: J('pelvis') }), M('plumb', { from: J('pelvis'), to: J('pelvis', [0, 58]), c: 'no' })], badge: 'no' }) },
      { label: 'Hüfte führt', sc: side(WS, { vb: [-30, -66, 130, 162],
        figs: [{ pelvis: on(66, 22), lean: 2, far: 'L', head: 30, hands: { R: { reach: [0.7, -0.2], grip: 'open' }, L: { reach: [-0.6, 0.2], grip: 'open' } }, feet: { R: { at: on(42, 2), dir: [0.9, 0.2] }, L: { at: on(8, 2), dir: [0.9, 0.2] } }, bend: { kR: on(74, 30) } }],
        marks: [M('plumb', { from: J('pelvis'), to: J('toeR', [-2, -2]), c: 'acc' }), M('com', { at: J('pelvis') }), M('arrow', { pts: [J('pelvis', [-14, 10]), J('pelvis', [-6, -4])], c: 'ok' })], badge: 'ok' }) }
    ],
    'toe-hook': [
      { label: 'Eingehängt', sc: side(W40, { holds: [hold(176, 'jug'), hold(148, 'crimp'), { t: 'volume', at: on(110, 0), s: 1.3 }, hold(30, 'foot')],
        figs: [good40({ pelvis: on(78, 44), lean: -10, feet: { R: { at: on(116, 14), dir: [-0.8, -0.2], flip: true }, L: ft(30) }, bend: { kR: on(120, 50) } })],
        marks: [M('arrow', { pts: [J('pelvis', [-10, 6]), J('pelvis', [-20, -6]), J('pelvis', [-16, -18])], c: 'no' })], badge: 'no' }) },
      { label: 'Aktiver Haken', sc: side(W40, { holds: [hold(176, 'jug'), hold(148, 'crimp'), { t: 'volume', at: on(110, 0), s: 1.3, hi: true }, hold(30, 'foot')],
        figs: [good40({ pelvis: on(92, 22), lean: -36, feet: { R: { at: on(116, 12), dir: [-0.6, 0.5], flip: true }, L: ft(30) }, bend: { kR: on(110, 60) } })],
        marks: [M('ring', { at: J('anR'), r: 9 }), M('arrow', { pts: [J('toeL', [-8, -8]), J('toeL', [2, 2])], c: 'acc' })], badge: 'ok' }) }
    ],
    'gestreckte-arme': [
      { label: 'Blockiert', sc: side(W30, { holds: [hold(170, 'jug'), hold(150, 'jug'), hold(40, 'foot'), hold(20, 'foot')],
        figs: [{ pelvis: on(98, 30), lean: -18, far: 'L', hands: { R: hd(170, 'jug'), L: hd(150, 'jug') }, feet: { R: ft(40), L: ft(20) }, bend: { R: on(150, 48), L: on(130, 48) } }],
        marks: [M('ring', { at: J('biR'), r: 10, c: 'no' })], badge: 'no' }) },
      { label: 'Langer Arm', sc: side(W30, { holds: [hold(170, 'jug'), hold(150, 'jug'), hold(70, 'foot', true), hold(54, 'foot')],
        figs: [{ pelvis: on(92, 30), lean: -14, far: 'L', hands: { R: hd(170, 'jug'), L: hd(150, 'jug') }, feet: { R: ft(70), L: ft(54) }, bend: { kR: on(110, 50), kL: on(100, 50) } }],
        marks: [M('arrow', { pts: [J('pelvis', [-6, 14]), J('pelvis', [6, -6])], c: 'ok' })], badge: 'ok' }) }
    ],
    mantle: [
      { label: 'Ziehen', sc: side(WVT, { vb: [-10, -62, 108, 135], holds: [hold(80, 'foot')],
        figs: [{ pelvis: on(64, 18), lean: 6, far: 'L', hands: { R: { at: [56, -30], grip: 'jug', dir: [1, 0.2] }, L: { at: [50, -28], grip: 'jug', dir: [1, 0.2] } }, feet: { R: ft(80), L: { at: on(54, 10), dir: [1, 0.5] } }, bend: { R: [20, -10], L: [16, -6] } }],
        marks: [M('arrow', { pts: [J('pelvis', [-16, 20]), J('pelvis', [-16, -6])] })] }) },
      { label: 'Stützen', sc: side(WVT, { vb: [-4, -86, 108, 135],
        figs: [{ pelvis: on(104, 16), lean: 22, far: 'L', head: -20, hands: { R: { at: [62, -27], grip: 'sloper', dir: [1, 0.1] }, L: { at: [70, -27], grip: 'sloper', dir: [1, 0] } }, feet: { R: { at: on(70, 3), dir: [1, 0.3] }, L: { at: on(52, 10), dir: [1, 0.5] } }, bend: { R: [50, -60], L: [60, -60] } }],
        marks: [M('ring', { at: J('elR'), r: 8 }), M('plumb', { from: J('elR'), to: J('wrR'), c: 'acc' })] }) },
      { label: 'Aufstehen', sc: side(WVT, { vb: [2, -150, 108, 135],
        figs: [{ pelvis: [56, -62], lean: 6, far: 'L', head: 20, hands: { R: { at: [70, -28], grip: 'sloper', dir: [1, 0.1] }, L: { reach: [0.4, -0.6], grip: 'open' } }, feet: { R: { at: [78, -27], dir: [1, 0] }, L: { at: on(96, 6), dir: [1, 0.5] } }, bend: { kR: [90, -60], R: [50, -50] } }],
        marks: [M('arrow', { pts: [J('pelvis', [-12, 10]), J('pelvis', [-12, -12])], c: 'ok' })], badge: 'ok' }) }
    ],
    'route-reading': [
      { label: 'Rückwärts lesen', sc: BB({ holds: [{ t: 'jug', at: [30, -100] }, { t: 'crimp', at: [-20, -80] }, { t: 'sloper', at: [26, -56] }, { t: 'crimp', at: [-30, -34] }, { t: 'foot', at: [10, -14] }, { t: 'jug', at: [-6, 4] }],
        figs: [stand(-30, { hands: { R: { reach: [0.55, -0.84], grip: 'open' }, L: { reach: [-0.2, 1], grip: 'open' } } })],
        marks: [M('path', { pts: [[30, -100], [-20, -80], [26, -56], [-30, -34], [-6, 4]] }), M('num', { txt: '6', at: [42, -106] }), M('num', { txt: '1', at: [6, 10] })] }) },
      { label: 'Crux nachstellen', sc: BB({ holds: [{ t: 'crimp', at: [-30, -74] }, { t: 'jug', at: [36, -90] }],
        figs: [stand(-6, { pelvis: [-6, 24], lean: 8, hands: { R: { reach: [0.5, -0.86], grip: 'crimp' }, L: { reach: [-0.3, -0.95], grip: 'crimp' } }, feet: { L: { at: [-18, 94], dir: [-0.4, 1] }, R: { at: [6, 92], dir: [-1, 0.4] } }, bend: { kR: [-12, 70] } })],
        marks: [M('bubble', { at: [28, -36], to: [6, -10], think: true, txt: 'Fuß rutscht?\n→ Flag links', size: 8.5 })] }) }
    ],
    projektieren: [
      { label: 'Zerlegen', sc: BB({ holds: [{ t: 'jug', at: [-30, 60] }, { t: 'crimp', at: [10, 30] }, { t: 'crimp', at: [-24, 0] }, { t: 'sloper', at: [20, -28] }, { t: 'crimp', at: [-18, -58] }, { t: 'pinch', at: [30, -80] }, { t: 'jug', at: [-6, -104] }],
        figs: [{ pelvis: [-4, 18], lean: 8, hands: { L: { at: [-18, -56], grip: 'crimp' }, R: { at: [20, -26], grip: 'sloper' } }, feet: { L: { at: [-30, 62], dir: [-0.3, 1] }, R: { at: [12, 34], dir: [0.6, 1] } } }],
        marks: [M('check', { at: [-46, 60] }), M('check', { at: [34, 30] }), M('check', { at: [-46, 0] }), M('wave', { at: [46, -28] }), M('cross', { at: [-44, -58] }), M('wave', { at: [52, -80] }), M('check', { at: [-30, -104] })] }) },
      { label: 'Links bauen', sc: BB({ holds: [{ t: 'jug', at: [-30, 60] }, { t: 'crimp', at: [10, 30] }, { t: 'crimp', at: [-24, 0] }, { t: 'sloper', at: [20, -28] }, { t: 'crimp', at: [-18, -58] }, { t: 'pinch', at: [30, -80] }, { t: 'jug', at: [-6, -104] }],
        figs: [{ pelvis: [-2, 44], lean: 4, hands: { L: { at: [-24, 2], grip: 'crimp' }, R: { at: [20, -26], grip: 'sloper' } }, feet: { L: { at: [-30, 62], dir: [-0.3, 1] }, R: { at: [12, 34], dir: [0.6, 1] } } }],
        marks: [M('bracket', { from: [50, -58], to: [50, -104], off: 8, txt: '5–7' }), M('bracket', { from: [56, -28], to: [56, -104], off: 14, txt: '' }), M('arrow', { pts: [[-46, -4], [-46, -96]], c: 'acc' })] }) }
    ],
    'heel-hook': [
      { label: 'Abgelegt', sc: back({ holds: [{ t: 'jug', at: [-30, -84] }, { t: 'jug', at: [52, -18] }, { t: 'foot', at: [-24, 56] }],
        figs: [{ pelvis: [-8, 12], lean: -4, hands: { L: { at: [-30, -82], grip: 'jug' }, R: { reach: [0.2, 1], grip: 'open' } }, feet: { L: { at: [-24, 58], dir: [-0.2, 1] }, R: { at: [52, -18], dir: [1, -0.2], heel: true } }, bend: { L: [-50, -50], kR: [20, 0] } }],
        marks: [M('ring', { at: J('biL'), r: 10, c: 'no' })], badge: 'no' }) },
      { label: 'Gezogen', sc: back({ holds: [{ t: 'jug', at: [-30, -84] }, { t: 'jug', at: [40, -22], hi: true }, { t: 'foot', at: [-24, 56] }, { t: 'crimp', at: [30, -100] }],
        figs: [{ pelvis: [14, -12], lean: 10, hands: { L: { at: [-30, -82], grip: 'jug' }, R: { at: [30, -98], grip: 'crimp' } }, feet: { L: { at: [-24, 58], dir: [-0.2, 1] }, R: { at: [42, -24], dir: [0.6, 0.8], heel: true } }, bend: { kR: [58, 10] } }],
        marks: [M('arrow', { pts: [J('heelR', [-2, 6]), J('pelvis', [14, 4])], c: 'acc' }), M('ring', { at: J('thR'), r: 10 })], badge: 'ok' }) }
    ],
    'versuchsqualitaet-und-pausen': [
      { label: 'Pause', sc: { view: 'side', vb: [-62, -60, 124, 155], floor: 64,
        figs: [{ pelvis: [-14, 52], lean: -8, far: 'L', head: 30, hands: { R: { at: [16, 32], grip: 'open', dir: [1, -0.4] }, L: { at: [10, 40], grip: 'open', dir: [1, 0] } }, feet: { R: { at: [26, 62], dir: [1, 0.1] }, L: { at: [20, 62], dir: [1, 0.1] } }, bend: { kR: [10, 20], kL: [6, 22] } }],
        marks: [M('phone', { at: [22, 30], r: -20 }), M('timer', { at: [36, -30], txt: '3:00' }), M('note', { at: [-30, -24], txt: 'Versuch 2/4', w: 50 }), M('pad', { at: [0, 70], w: 130 })] } },
      { label: 'Bereit', sc: BB({ holds: [{ t: 'jug', at: [-20, -30], hi: true }, { t: 'crimp', at: [26, -50] }],
        figs: [stand(-6, { hands: { R: { at: [-14, -24], grip: 'open', dir: [-0.6, -1] }, L: { reach: [-0.3, 1], grip: 'open' } } })],
        marks: [M('brush', { at: [-24, -32], r: -60 }), M('bubble', { at: [30, -86], to: [8, -66], txt: 'Linker Fuß zieht\nbis zum Kontakt', size: 8.5 })] }) }
    ],
    kneebar: [
      { label: 'Verkeilt', sc: side(W40, { vb: [-50, -40, 120, 150], holds: [hold(176, 'jug'), hold(148, 'crimp'), { t: 'volume', at: on(104, 0), s: 1.5 }, hold(52, 'foot', true)],
        figs: [good40({ pelvis: on(92, 30), lean: -24, hands: { R: { reach: [0.2, 1], grip: 'open' }, L: hd(148, 'crimp', [0.5, -1]) }, feet: { R: ft(52), L: ft(30) }, bend: { kR: on(96, 14) } })],
        marks: [M('arrow', { pts: [J('calfR', [6, -12]), J('calfR', [-6, 12])], c: 'acc' }), M('arrow', { pts: [J('calfR', [-6, 12]), J('calfR', [6, -12])], c: 'acc' }), M('ring', { at: J('knR'), r: 9 })] }) }
    ],
    'flash-strategie': [
      { label: 'Vorbereiten', sc: BB({ holds: [{ t: 'crimp', at: [-30, -40], hi: true }, { t: 'sloper', at: [24, -70] }, { t: 'jug', at: [-4, -104] }],
        figs: [stand(-14, { hands: { L: { at: [-28, -34], grip: 'open', dir: [-0.4, -1] }, R: { reach: [0.2, 1], grip: 'open' } } })],
        marks: [M('brush', { at: [-36, -42], r: -50 }), M('bubble', { at: [34, -26], to: [18, -72], think: true, txt: 'Plan B?', size: 9 })] }) },
      { label: 'Einsteigen', sc: BB({ holds: [{ t: 'jug', at: [-14, -10] }, { t: 'jug', at: [14, -16] }, { t: 'sloper', at: [24, -70] }, { t: 'jug', at: [-4, -104] }, { t: 'foot', at: [-24, 60] }, { t: 'foot', at: [20, 56] }],
        figs: [{ pelvis: [0, 30], lean: 0, hands: { L: { at: [-14, -8], grip: 'jug' }, R: { at: [14, -14], grip: 'jug' } }, feet: { L: { at: [-24, 62], dir: [-0.3, 1] }, R: { at: [20, 58], dir: [0.3, 1] } } }],
        marks: [M('path', { pts: [[14, -30], [24, -70], [-4, -104]] }), M('path', { pts: [[24, -70], [50, -86]], c: 'mute' }), M('num', { txt: 'B', at: [56, -92] })] }) }
    ],
    'hueftposition-offen-geschlossen': [
      { label: 'Offen', sc: back({ holds: [{ t: 'jug', at: [-30, -70] }, { t: 'jug', at: [28, -74] }, { t: 'foot', at: [-46, 46] }, { t: 'foot', at: [44, 44] }],
        figs: [{ pelvis: [0, 0], lean: 0, hands: { L: { at: [-30, -68], grip: 'jug' }, R: { at: [28, -72], grip: 'jug' } }, feet: { L: { at: [-46, 48], dir: [-1, 0.3] }, R: { at: [44, 46], dir: [1, 0.3] } }, bend: { kL: [-50, 0], kR: [50, 0] } }],
        marks: [M('arrow', { pts: [J('pelvis', [-6, 26]), J('pelvis', [-24, 26])], c: 'acc' }), M('arrow', { pts: [J('pelvis', [6, 26]), J('pelvis', [24, 26])], c: 'acc' })] }) },
      { label: 'Geschlossen', sc: back({ holds: [{ t: 'jug', at: [-34, -64] }, { t: 'jug', at: [52, -100], hi: true }, { t: 'foot', at: [-30, 52] }, { t: 'foot', at: [24, 50] }],
        figs: [{ pelvis: [6, -6], lean: 26, hands: { L: { at: [-34, -62], grip: 'jug' }, R: { at: [50, -98], grip: 'jug' } }, feet: { L: { at: [-30, 54], dir: [-0.6, 1] }, R: { at: [24, 52], dir: [-1, 0.4] } }, bend: { kR: [-6, 34], L: [-40, -30] } }],
        marks: [M('num', { txt: '1', at: J('knR', [8, 4]) }), M('num', { txt: '2', at: J('pelvis', [14, 0]) }), M('num', { txt: '3', at: J('shR', [10, 8]) })] }) }
    ],
    'momentum-aus-huefte-und-beinen': [
      { label: 'Ausholen', sc: side(W40, { holds: H40(), figs: [good40({ pelvis: on(70, 40), lean: -12, hands: { R: hd(148, 'crimp', [0.5, -1]), L: hd(148, 'crimp', [0.5, -1]) }, bend: { R: on(122, 40), L: on(122, 40) } })],
        marks: [M('arrow', { pts: [J('pelvis', [8, -8]), J('pelvis', [-4, 10])], c: 'acc' })] }) },
      { label: 'Hüfte treibt', sc: side(W40, { holds: H40(), figs: [good40({ pelvis: on(92, 22), lean: -30, hands: { R: { reach: [-0.4, -0.9], grip: 'open' }, L: hd(148, 'crimp', [0.5, -1]) }, feet: { R: { at: on(30, 30), dir: [-0.6, 0.8] }, L: ft(30) } })],
        marks: [M('path', { pts: [on(70, 48), on(80, 40), on(94, 28)] }), M('arrow', { pts: [J('toeL', [-6, -8]), J('toeL', [3, 2])], c: 'acc' })] }) },
      { label: 'Leicht', sc: side(W40, { holds: H40('jug'), figs: [good40({ pelvis: on(98, 16), lean: -38 })], marks: [M('feather', { at: J('pelvis', [-16, 12]) }), M('ring', { at: J('handR'), r: 9 })], badge: 'ok' }) }
    ],
    'klettern-mit-intention': [
      { label: 'Ziel notieren', sc: { view: 'side', vb: [-62, -60, 124, 155], floor: 64,
        figs: [{ pelvis: [-14, 30], lean: -2, far: 'L', head: 34, hands: { R: { at: [20, 22], grip: 'open', dir: [1, 0.3] }, L: { at: [14, 14], grip: 'open', dir: [1, -0.2] } }, feet: { R: { at: [26, 62], dir: [1, 0.1] }, L: { at: [18, 62], dir: [1, 0.1] } }, bend: { kR: [14, 30], kL: [10, 30] } }],
        marks: [M('note', { at: [26, 4], txt: 'Im Steilen zieht\nder Gegenfuß', w: 60, r: 6 }), M('pad', { at: [-26, 36], w: 44, col: '#8a8f99' })] } },
      { label: 'Bis zum Griff', sc: side(W40, { holds: H40('jug'), figs: [good40({ pelvis: on(96, 18), lean: -38, hands: { R: { at: on(170, 12), grip: 'jug', dir: [0.45, -1] }, L: hd(148, 'crimp', [0.5, -1]) } })],
        marks: [M('gaze', { from: J('head', [4, -4]), to: on(176, 6) }), M('breath', { at: J('head', [-26, 2]) }), M('pad', { at: [10, 100], w: 120 })] }) }
    ],
    'deadpoint-timing': [
      { label: 'Setup', sc: side(W40, { holds: H40(), figs: [good40({ pelvis: on(74, 34), lean: -18, hands: { R: hd(148, 'crimp', [0.5, -1]), L: hd(148, 'crimp', [0.5, -1]) }, bend: { R: on(122, 40), L: on(122, 40) } })],
        marks: [M('arrow', { pts: [J('toeR', [-6, -8]), J('toeR', [3, 2])], c: 'acc' }), M('gaze', { from: J('head', [4, -4]), to: on(176, 6) })] }) },
      { label: 'Totpunkt', sc: side(W40, { holds: H40('jug'), figs: [good40({ pelvis: on(98, 16), lean: -38, hands: { R: { at: on(168, 12), grip: 'jug', dir: [0.45, -1] }, L: hd(148, 'crimp', [0.5, -1]) } })],
        marks: [M('pause', { at: J('pelvis', [-16, 10]) }), M('arrow', { pts: [J('toeR', [-6, -8]), J('toeR', [3, 2])], c: 'acc' })] }) },
      { label: 'Kontakt', sc: side(W40, { holds: H40('jug'), figs: [good40()], marks: [M('ring', { at: J('toeR'), r: 8 }), M('ring', { at: J('toeL'), r: 8 }), M('sound', { at: J('handR', [10, -6]), off: true })], badge: 'ok' }) }
    ],
    'commitment-drill': [
      { label: 'Ritual', sc: side(W40, { holds: H40(), figs: [good40({ pelvis: on(78, 30), lean: -22, hands: { R: hd(148, 'crimp', [0.5, -1]), L: hd(148, 'crimp', [0.5, -1]) } })],
        marks: [M('check', { at: J('toeR', [0, 10]) }), M('check', { at: J('pelvis', [-14, 8]) }), M('check', { at: J('handL', [-12, 0]) }), M('bubble', { at: [-28, 40], to: J('head', [-10, 6]), txt: '3 – 2 – 1', size: 10 }), M('pad', { at: [10, 100], w: 120 })] }) },
      { label: 'Los', sc: side(W40, { holds: H40('jug'), figs: [good40({ pelvis: on(98, 16), lean: -38, hands: { R: { at: on(168, 12), grip: 'jug', dir: [0.45, -1] }, L: hd(148, 'crimp', [0.5, -1]) } })],
        marks: [M('path', { pts: [on(74, 38), on(84, 30), on(98, 18)] }), M('gaze', { from: J('head', [4, -4]), to: on(176, 6) }), M('bubble', { at: [-30, 36], to: J('head', [-10, 8]), txt: 'los', size: 10 }), M('pad', { at: [10, 100], w: 120 })], badge: 'ok' }) }
    ],
    dyno: [
      { label: 'Hocke', sc: side(WV, { vb: [-46, -92, 124, 155], holds: [hold(170, 'jug'), hold(96, 'jug'), hold(40, 'foot'), hold(36, 'foot')],
        figs: [{ pelvis: on(64, 40), lean: 4, far: 'L', head: -30, hands: { R: hd(96, 'jug', [0.3, -1]), L: hd(96, 'jug', [0.3, -1]) }, feet: { R: ft(40), L: ft(36) }, bend: { kR: on(70, 0), kL: on(66, 0) } }],
        marks: [M('gaze', { from: J('head', [6, -6]), to: on(168, 8) })] }) },
      { label: 'Absprung', sc: side(WV, { vb: [-46, -92, 124, 155], holds: [hold(170, 'jug', true), hold(96, 'jug'), hold(40, 'foot'), hold(36, 'foot')],
        figs: [{ pelvis: on(100, 14), lean: 2, far: 'L', head: -40, hands: { R: { reach: [0.15, -1], grip: 'open' }, L: { reach: [0.1, -1], grip: 'open' } }, feet: { R: ft(40, { dir: [0.6, 1] }), L: ft(36, { dir: [0.6, 1] }) } }],
        marks: [M('path', { pts: [on(64, 40), on(84, 24), on(104, 14)] }), M('arrow', { pts: [J('pelvis', [-12, 20]), J('pelvis', [-12, -4])], c: 'ok' })] }) },
      { label: 'Fangen', sc: side(WV, { vb: [-46, -92, 124, 155], holds: [hold(170, 'jug', true), hold(96, 'jug'), hold(40, 'foot'), hold(36, 'foot')],
        figs: [{ pelvis: on(110, 22), lean: 2, far: 'L', head: -10, hands: { R: hd(170, 'jug', [0.3, -1]), L: hd(170, 'jug', [0.3, -1]) }, feet: { R: { at: on(66, 12), dir: [1, 0.4] }, L: { at: on(58, 18), dir: [1, 0.4] } } }],
        marks: [M('ring', { at: J('handR'), r: 9 }), M('arrow', { pts: [J('toeR', [-12, 4]), J('toeR', [-2, 0])], c: 'acc', w: 2.4 })], badge: 'ok' }) }
    ],
    'outdoor-session-und-fels-lesen': [
      { label: 'Tritte suchen', sc: back({ wall: { rock: true, ground: 70 }, holds: [{ t: 'chip', at: [24, 40], c: '#bfae90', hi: true }, { t: 'chip', at: [-30, 50], c: '#bfae90', hi: true }],
        figs: [{ pelvis: [-6, 42], lean: 10, hands: { R: { at: [22, 38], grip: 'open', dir: [0.6, -1] }, L: { reach: [-0.6, 0.4], grip: 'open' } }, feet: { L: { at: [-24, 72], dir: [-0.4, 1] }, R: { at: [14, 72], dir: [0.4, 1] } }, bend: { kL: [-30, 60], kR: [24, 60] } }],
        marks: [M('ring', { at: [24, 40], r: 12 }), M('ring', { at: [-30, 50], r: 12 }), M('brush', { at: [-46, 58], r: 20 })] }) },
      { label: 'Pads legen', sc: { view: 'side', bg: 'sky', vb: [-74, -84, 140, 175], wall: { angle: 20, base: [50, 70], ground: 70, rock: true }, floor: 70,
        holds: [{ t: 'jug', at: on(110, 0), c: '#bfae90' }],
        figs: [{ pelvis: [-34, -2], lean: 0, far: 'L', head: -30, hands: { R: { reach: [0.55, -0.84], grip: 'open' }, L: { reach: [0.45, -0.9], grip: 'open' } }, feet: { L: { at: [-44, 68], dir: [0.8, 0.4] }, R: { at: [-26, 68], dir: [0.8, 0.4] } } }],
        marks: [M('pad', { at: [10, 74], w: 56 }), M('pad', { at: [-4, 66], w: 50, col: '#c4623f' }), M('path', { pts: [on(110, 14), [24, 30], [12, 58]], c: 'mute' })] } }
    ],
    'haut-und-conditions': [
      { label: 'Haut-Check', sc: { view: 'side', vb: [-50, -60, 100, 125], marks: [M('palm', { at: [-4, 10], s: 1.5, tips: [1], callus: 2 }), M('ring', { at: [-10, -31], r: 11, c: 'no', abs: true }), M('file', { at: [26, -30], r: 30 })] } },
      { label: 'Abkühlen', sc: back({ wall: { rock: true, ground: 60 }, holds: [{ t: 'sloper', at: [30, -80], c: '#bfae90' }],
        figs: [{ pelvis: [-20, 48], lean: 0, hands: { R: { reach: [0.6, -0.5], grip: 'open' }, L: { reach: [-0.6, -0.5], grip: 'open' } }, feet: { L: { at: [-38, 64], dir: [-0.8, 0.4] }, R: { at: [-2, 64], dir: [0.8, 0.4] } }, bend: { kL: [-40, 40], kR: [0, 40] } }],
        marks: [M('wind', { at: [40, -30] }), M('thermo', { at: [58, -54] }), M('brush', { at: [30, -64], r: -20 })] }) }
    ]
  };

  window.TA = { prin, skill, apply: { circuits: {}, board: {} }, _h: { on, J, W40, W30, WV, WS, side, back, hold, hd, ft, M, H40, good40, sag40 } };
})();
