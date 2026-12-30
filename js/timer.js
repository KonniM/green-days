/* Green Days — Intervall-Timer (Hangs, Circuits, ARC, Mobility-Holds).
   Zeitstempel-basiert, damit er auch nach kurzem Hintergrund-Wechsel stimmt.
   Neben Zeit × Wiederholungen × Sätzen kann er:
     sides  ['Links','Rechts'] – jede Wiederholung erst links, dann rechts (sideRest = Wechselzeit dazwischen)
     parts  [{n, d, k, task}]  – mehrere Abschnitte je Wiederholung (z. B. Sinken 30 s, Drücken 10 s); k:'rest' = kurze Pause darin
     work 0 + task '8 Züge'    – Satz ohne feste Zeit: „Satz fertig“ antippen, dann läuft die Pause von selbst
     tune   { label, value, step, apply } – eine Zahl im Start-Bildschirm, aus der apply() neue steps macht (Finger-Leiter: kg)
     steps  [{w, s}]           – Gewicht (w) und Zusatz (s) je Wiederholung; cycle: true = im Wechsel statt der Reihe nach */
(function () {
  'use strict';
  const $ = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
  const mmss = (sec) => { sec = Math.max(0, Math.ceil(sec)); const m = Math.floor(sec / 60), s = sec % 60; return m + ':' + String(s).padStart(2, '0'); };
  const dur = (sec) => sec >= 60 ? (sec % 60 ? mmss(sec) + ' min' : (sec / 60) + ' min') : sec + ' s';

  // ---------- Audio ----------
  let ctx = null;
  function unlockAudio() {
    try {
      if (navigator.audioSession) navigator.audioSession.type = 'playback'; // iOS: Ton auch bei Stummschalter
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!ctx) ctx = new AC();
      if (ctx.state === 'suspended') ctx.resume();
    } catch (e) { /* ohne Ton weiter */ }
  }
  function beep(freq, ms, when, vol) {
    if (!ctx || !Store.s.settings.sound) return;
    try {
      const t0 = ctx.currentTime + (when || 0);
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.5, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + ms / 1000);
      o.connect(g); g.connect(ctx.destination);
      o.start(t0); o.stop(t0 + ms / 1000 + 0.02);
    } catch (e) { /* ignore */ }
  }
  const cue = {
    tick: () => beep(660, 110),
    work: () => beep(990, 420, 0, 0.6),
    rest: () => { beep(520, 180); beep(390, 300, 0.2); },
    done: () => { beep(660, 160); beep(880, 160, 0.2); beep(1100, 420, 0.4, 0.6); }
  };

  // ---------- Wake Lock ----------
  let wake = null;
  async function keepAwake() {
    try { if ('wakeLock' in navigator && document.visibilityState === 'visible') wake = await navigator.wakeLock.request('screen'); } catch (e) { /* ignore */ }
  }
  function releaseWake() { try { wake && wake.release(); } catch (e) { /* ignore */ } wake = null; }

  // ---------- Sequenz ----------
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
  const MAN = 30;   // Schätzwert für einen Satz ohne feste Zeit – nur für die Gesamtdauer vorab, zählt nirgends als Belastung
  function build(c) {
    const seg = [], sides = c.sides && c.sides.length ? c.sides : [''], parts = c.parts && c.parts.length ? c.parts : [{}];
    const lastWork = parts.reduce((a, p, i) => p.k === 'rest' ? a : i, 0);
    if (c.prep) seg.push({ k: 'prep', d: c.prep, set: 1, rep: 0 });
    for (let s = 1; s <= (c.sets || 1); s++) {
      for (let r = 1; r <= (c.reps || 1); r++) {
        sides.forEach((side, si) => {
          parts.forEach((p, pi) => {
            const d = p.d != null ? p.d : c.work || 0;
            seg.push({ k: p.k || 'work', d, man: !d, set: s, rep: r, side, inner: true, name: [side, p.n].filter(Boolean).join(' · '), task: p.task || c.task || '', last: si === sides.length - 1 && pi === lastWork });
          });
          if (si < sides.length - 1 && c.sideRest) seg.push({ k: 'rest', d: c.sideRest, set: s, rep: r, inner: true, name: c.sideRestName || 'Seite wechseln' });
        });
        if (r < (c.reps || 1) && c.rest) seg.push({ k: 'rest', d: c.rest, set: s, rep: r });
      }
      if (s < (c.sets || 1) && c.setRest) seg.push({ k: 'setrest', d: c.setRest, set: s, rep: c.reps || 1 });
    }
    return seg;
  }
  const total = (c) => build(c).reduce((a, s) => a + (s.man ? MAN : s.d), 0);
  const isMan = (c) => build(c).some(s => s.man);
  // Gewicht je Wiederholung: rep zählt ab 1
  const stepAt = (c, rep) => { const a = c.steps || []; return !a.length ? null : c.cycle ? a[(rep - 1) % a.length] : a[Math.min(rep, a.length) - 1]; };

  // Kurzform für Knöpfe und Listen: „5 × 10 s je Hand · 20 s Pause“ – dieselben Zahlen, die der Timer läuft
  const durS = (sec) => sec < 120 ? sec + ' s' : dur(sec);
  function describe(c, short) {
    const sets = c.sets || 1, reps = c.reps || 1, side = c.sides ? ' ' + (c.sideWord || 'je Seite') : '', task = c.task || '';
    const many = (c.parts || []).length > 1 || (!c.work && !/^\d/.test(task));   // mehrere Abschnitte oder „Versuch“: „3 Runden“, „6 Versuche“
    const core = c.brief || (sets > 1 ? sets + ' × ' : '') + (many ? `${reps} ${c.repLabel || 'Sätze'}` : `${reps > 1 || !c.work ? reps + ' × ' : ''}${c.work ? durS(c.work) : task}`);
    if (short) return core + side;
    const p = [];
    if (reps > 1 && c.rest && !(sets > 1 && c.rest < 10)) p.push(durS(c.rest) + ' Pause');
    if (sets > 1 && c.setRest) p.push(durS(c.setRest) + ' Satzpause');
    return core + side + (p.length ? ' · ' + p.join(' · ') : '');
  }

  let el = null, run = null, mini = null, curLabel = '';

  // Verkleinert: oben eine schmale Leiste mit Phase und Restzeit, die App darunter bleibt bedienbar
  function paintMini() {
    if (!mini || !el) return;
    const g = (q) => { const n = el.querySelector(q); return n ? n.textContent : ''; };
    const root = el.querySelector('.timer-run'), paused = root && root.classList.contains('is-paused');
    mini.dataset.k = root ? root.dataset.k : 'prep';
    const man = root && root.classList.contains('is-man'), kg = g('.tl-now b');
    mini.innerHTML = `<b>${man ? '▶' : esc(g('.timer-time')) || '–'}</b><span>${paused ? 'Pausiert' : esc(g('.timer-phase')) || 'Bereit'}${kg ? ' · ' + esc(kg) : ''}${g('.timer-count') ? ' · ' + esc(g('.timer-count')) : ''}</span><em>${curLabel}</em><i aria-hidden="true">⌃</i>`;
  }
  function minimize() {
    if (!el || mini) return;
    el.style.display = 'none';
    mini = document.createElement('button');
    mini.className = 'timer-mini'; mini.setAttribute('aria-label', 'Timer öffnen');
    mini.onclick = restore;
    document.body.appendChild(mini); document.body.classList.add('tmini');
    paintMini();
  }
  function restore() {
    if (mini) { mini.remove(); mini = null; }
    document.body.classList.remove('tmini');
    if (el) el.style.display = '';
  }

  function open(config, opts) {
    opts = opts || {};
    close(true);
    const c = Object.assign({ prep: 10, work: 7, rest: 0, reps: 1, sets: 1, setRest: 0, sideRest: 0, label: 'Timer' }, config);
    el = $(`<div class="timer" role="dialog" aria-label="Timer">
      <div class="timer-top">
        <button class="icon-btn" data-a="close" aria-label="Schließen">✕</button>
        <div class="timer-title"></div>
        <button class="icon-btn" data-a="min" aria-label="Verkleinern – App weiter benutzen">⌄</button>
        <button class="icon-btn" data-a="sound" aria-label="Ton"></button>
      </div>
      <div class="timer-body"></div>
    </div>`);
    document.body.appendChild(el);
    el.querySelector('.timer-title').textContent = c.label; curLabel = String(c.label || 'Timer').replace(/[<>&]/g, '');
    el.querySelector('[data-a=min]').onclick = minimize;
    const soundBtn = el.querySelector('[data-a=sound]');
    const paintSound = () => { soundBtn.textContent = Store.s.settings.sound ? '🔔' : '🔕'; };
    paintSound();
    soundBtn.onclick = () => { Store.s.settings.sound = !Store.s.settings.sound; Store.save(); paintSound(); };
    el.querySelector('[data-a=close]').onclick = () => {
      if (run && !run.finished && run.idx > 0 && !confirm('Timer wirklich abbrechen?')) return;
      const res = run ? result() : null;
      close();
      if (res && res.reps > 0 && opts.onDone) opts.onDone(res, c);
    };
    setup(c, opts);
  }

  function setup(c, opts) {
    const body = el.querySelector('.timer-body');
    const man = isMan(c), ownTimes = c.parts && c.parts.every(p => p.d != null);
    const fields = [
      ['reps', c.repLabel || 'Wiederholungen', 1, 1, 60],
      ['work', (c.workLabel || 'Belastung') + (c.sides ? ' ' + (c.sideWord || 'je Seite') : ''), c.work >= 120 ? 30 : (c.work >= 20 ? 5 : 1), 1, 3600],
      ['sideRest', c.sideWord === 'je Hand' ? 'Handwechsel' : 'Seitenwechsel', 1, 0, 60],
      ['rest', c.restName || 'Pause', c.rest >= 120 ? 30 : 5, 0, 1800],
      ['sets', 'Sätze', 1, 1, 12],
      ['setRest', 'Satzpause', 30, 0, 1800],
      ['prep', 'Vorlauf', 5, 0, 60]
    ].filter(f => !(f[0] === 'setRest' && c.sets <= 1 && !c.showSets) && !(f[0] === 'sets' && c.sets <= 1 && !c.showSets)
      && !(f[0] === 'work' && (!c.work || ownTimes)) && !(f[0] === 'sideRest' && (!c.sides || man)) && !(c.fixed && (f[0] === 'reps' || f[0] === 'rest')));
    body.innerHTML = `<div class="timer-setup">
      ${c.note ? `<p class="timer-note">${c.note}</p>` : ''}
      <div class="steppers">${fields.map(f => `
        <div class="stepper" data-k="${f[0]}" data-step="${f[2]}" data-min="${f[3]}" data-max="${f[4]}">
          <span class="stepper-l">${f[1]}</span>
          <button type="button" data-d="-1" aria-label="${f[1]} weniger">−</button>
          <output></output>
          <button type="button" data-d="1" aria-label="${f[1]} mehr">+</button>
        </div>`).join('')}
        ${c.tune ? `<div class="stepper stepper-tune"><span class="stepper-l">${esc(c.tune.label)}</span><button type="button" data-d="-1" aria-label="weniger">−</button><output></output><button type="button" data-d="1" aria-label="mehr">+</button></div>` : ''}
      </div>
      <p class="timer-kg"></p>
      <div class="timer-sum"></div>
      <button class="btn btn-primary btn-xl" data-a="start">Start</button>
    </div>`;
    const paint = () => {
      const ks = (c.steps || []).filter((x, i, a) => x.w && (!i || x.w !== a[i - 1].w));
      body.querySelector('.timer-kg').hidden = !ks.length;
      body.querySelector('.timer-kg').innerHTML = ks.map((x, i) => `<b>${esc(i < ks.length - 1 ? x.w.replace(/ kg$/, '') : x.w)}</b>`).join('<i>→</i>');
      if (c.tune) body.querySelector('.stepper-tune output').textContent = String(c.tune.value).replace('.', ',') + (c.tune.unit || '');
      body.querySelectorAll('.stepper[data-k]').forEach(st => {
        const k = st.dataset.k, v = c[k];
        st.querySelector('output').textContent = (k === 'reps' || k === 'sets') ? v + ' ×' : dur(v);
      });
      const work = build(c).reduce((a, s) => a + (s.k === 'work' ? s.d : 0), 0);
      body.querySelector('.timer-sum').textContent = man ? `Tipp nach jedem Satz auf „${c.doneLabel || (c.sides ? c.sides[0] + ' fertig' : 'Satz fertig')}“ – dann geht es von selbst weiter.` : `Gesamt ${mmss(total(c))} · davon ${mmss(work)} Belastung`;
    };
    body.querySelectorAll('.stepper button').forEach(b => b.onclick = () => {
      const st = b.closest('.stepper'), k = st.dataset.k;
      if (!k) { const t = c.tune, v = Math.max(t.min, Math.min(t.max, t.value + (+b.dataset.d) * t.step)); c.tune = Object.assign({}, t, { value: v }); c.steps = t.apply(v); return paint(); }
      c[k] = Math.max(+st.dataset.min, Math.min(+st.dataset.max, c[k] + (+b.dataset.d) * (+st.dataset.step)));
      paint();
    });
    paint();
    body.querySelector('[data-a=start]').onclick = () => { unlockAudio(); start(c, opts); };
  }

  function result() {
    if (!run) return null;
    let reps = 0, work = 0;
    run.seg.forEach((s, i) => {
      if (s.k !== 'work') return;
      if (i < run.idx || run.finished) { if (s.last) reps++; work += s.d; }   // links und rechts zusammen = eine Wiederholung
    });
    return { reps, workSec: work, finished: !!run.finished };
  }

  function start(c, opts) {
    const seg = build(c);
    const body = el.querySelector('.timer-body');
    const R = 132, C = 2 * Math.PI * R;
    body.innerHTML = `<div class="timer-run" data-k="prep">
      <div class="timer-phase"></div>
      <div class="timer-ring">
        <svg viewBox="0 0 300 300" aria-hidden="true">
          <circle cx="150" cy="150" r="${R}" class="ring-bg"/>
          <circle cx="150" cy="150" r="${R}" class="ring-fg" stroke-dasharray="${C}" stroke-dashoffset="0" transform="rotate(-90 150 150)"/>
        </svg>
        <div class="timer-time" aria-live="off"></div>
      </div>
      <div class="timer-count"></div>
      <div class="timer-load" hidden></div>
      <div class="timer-next"></div>
      <div class="timer-ctrl">
        <button class="btn btn-ghost" data-a="back" aria-label="Zurück">⏮</button>
        <button class="btn btn-primary btn-xl" data-a="pause">Pause</button>
        <button class="btn btn-ghost" data-a="skip" aria-label="Überspringen">⏭</button>
      </div>
    </div>`;
    const q = (s) => body.querySelector(s);
    const names = { prep: 'Bereit machen', work: c.workName || 'Belastung', rest: c.restName || 'Pause', setrest: 'Satzpause' };
    const nameOf = (s) => s.name || names[s.k];
    const sameKg = !(c.steps || []).some(x => x.w !== c.steps[0].w);
    // Zwei Felder: Gewicht jetzt (in der Pause: das, was du jetzt auflegst) und das danach
    function paintLoad(s) {
      const box = q('.timer-load'), reps = c.reps || 1;
      const rep = s.k === 'prep' || s.k === 'setrest' ? 1 : s.k === 'rest' && !s.inner ? s.rep + 1 : s.rep;
      const now = stepAt(c, rep), next = rep < reps ? stepAt(c, rep + 1) : null, before = rep > 1 ? stepAt(c, rep - 1) : null;
      box.hidden = !now; if (!now) return;
      const wait = s.k === 'prep' || s.k === 'setrest' || (s.k === 'rest' && !s.inner);
      const tile = (cls, label, x) => `<div class="${cls}"><span>${label}</span>${x.w ? `<b>${esc(x.w)}</b>` : ''}${x.s ? `<em>${esc(x.s)}</em>` : ''}</div>`;
      box.innerHTML = tile('tl-now', wait ? (now.w && !(before && before.w === now.w) ? (c.loadVerb || 'Jetzt auflegen') : 'Gleich') : 'Jetzt', now)
        + (next && (next.w !== now.w || next.s !== now.s) ? tile('tl-next', 'Danach', sameKg ? { s: next.s } : next) : '');
    }
    run = { seg, idx: -1, end: 0, paused: false, left: 0, finished: false, lastTick: null, raf: 0 };
    keepAwake();

    function enter(i, silent) {
      run.idx = i;
      if (i >= seg.length) return finish();
      const s = seg[i];
      run.end = performance.now() + s.d * 1000;
      run.lastTick = null;
      const root = q('.timer-run');
      root.dataset.k = (s.k === 'work' && c.tone === 'rest') ? 'rest' : s.k;
      q('.timer-phase').textContent = nameOf(s);
      const reps = c.reps || 1, sets = c.sets || 1, main = q('[data-a=pause]');
      root.classList.toggle('is-man', !!s.man);
      if (s.man) {   // Satz ohne feste Zeit: der große Knopf beendet ihn, die Uhr läuft nicht
        run.paused = false; root.classList.remove('is-paused');
        const m = /^([\d–]+)\s*×?\s*(.*)$/.exec(s.task);
        q('.timer-time').innerHTML = `<span class="tt-man">${m ? `<b class="${m[1].length > 2 ? 'is-long' : ''}">${esc(m[1])}</b><small>${esc(m[2])}</small>` : `<small>${esc(s.task || 'Satz')}</small>`}</span>`;
        q('.ring-fg').setAttribute('stroke-dashoffset', '0');
        main.textContent = c.doneLabel || (s.side ? s.side + ' fertig' : (c.parts || []).length > 1 ? 'Fertig' : 'Satz fertig');
      } else main.textContent = run.paused ? 'Weiter' : 'Pause';
      paintLoad(s);
      const repTxt = s.k === 'prep' ? describe(c) : reps === 1 && sets === 1 ? '' : `${c.repName || 'Runde'} ${s.rep} / ${reps}`;
      q('.timer-count').textContent = sets > 1 && s.k !== 'prep' ? `${repTxt} · Satz ${s.set} / ${sets}` : repTxt;
      const n = seg[i + 1];
      q('.timer-next').textContent = n ? `Danach: ${nameOf(n)} ${n.man ? '· ' + (n.task || 'Satz') : dur(n.d)}` : 'Letzter Abschnitt';
      if (!silent) (s.k === 'work' ? cue.work : s.k === 'prep' ? cue.tick : cue.rest)();
      paintMini();
    }
    function finish() {
      run.finished = true;
      restore();
      cancelAnimationFrame(run.raf); clearInterval(run.iv);
      releaseWake(); cue.done();
      const res = result();
      body.innerHTML = `<div class="timer-done">
        <div class="timer-done-mark">✓</div>
        <h2>Geschafft</h2>
        <p>${esc(c.reps === 1 && (c.sets || 1) === 1 ? c.label : describe(c, true))}${res.workSec && !isMan(c) ? ` · ${mmss(res.workSec)} Belastungszeit` : ''}</p>
        ${c.doneNote ? `<p class="timer-after">${esc(c.doneNote)}</p>` : ''}
        <button class="btn btn-primary btn-xl" data-a="ok">Fertig</button>
      </div>`;
      body.querySelector('[data-a=ok]').onclick = () => { close(); if (opts.onDone) opts.onDone(res, c); };
    }
    function frame() {
      if (!run || run.finished) return;
      if (!run.paused && !seg[run.idx].man) {
        let left = (run.end - performance.now()) / 1000;
        // Nach Hintergrund-Pause mehrere Abschnitte aufholen
        while (left <= 0 && !run.finished) {
          const carry = left;
          enter(run.idx + 1, carry < -1.5);
          if (run.finished || seg[run.idx].man) return;   // Satz ohne feste Zeit: hier wartet der Timer auf dich
          run.end += carry * 1000;
          left = (run.end - performance.now()) / 1000;
        }
        const s = seg[run.idx];
        const sec = Math.ceil(left);
        if (sec !== run.lastTick) {
          if (run.lastTick !== null && sec <= 3 && sec >= 1) cue.tick();
          run.lastTick = sec;
          q('.timer-time').textContent = s.d >= 60 ? mmss(left) : String(sec);
          paintMini();
        }
        q('.ring-fg').setAttribute('stroke-dashoffset', String(C * (1 - Math.max(0, left) / s.d)));
      }
    }
    const loop = () => { frame(); if (run && !run.finished) run.raf = requestAnimationFrame(loop); };
    run.iv = setInterval(frame, 250); // Fallback, falls rAF gedrosselt wird
    q('[data-a=pause]').onclick = (e) => {
      if (seg[run.idx] && seg[run.idx].man) { unlockAudio(); return jump(run.idx + 1); }
      if (!run.paused) { run.paused = true; run.left = run.end - performance.now(); e.currentTarget.textContent = 'Weiter'; q('.timer-run').classList.add('is-paused'); }
      else { run.paused = false; run.end = performance.now() + run.left; e.currentTarget.textContent = 'Pause'; q('.timer-run').classList.remove('is-paused'); unlockAudio(); }
      paintMini();
    };
    const jump = (i) => {
      const wasPaused = run.paused;
      enter(Math.max(0, i));
      if (run.finished) return;
      if (wasPaused) run.left = seg[run.idx].d * 1000;
      const s = seg[run.idx]; if (s.man) return;
      q('.timer-time').textContent = s.d >= 60 ? mmss(s.d) : String(s.d);
    };
    q('[data-a=skip]').onclick = () => jump(run.idx + 1);
    q('[data-a=back]').onclick = () => jump(run.idx - 1);
    enter(0);
    loop();
  }

  function close(silent) {
    if (run) { cancelAnimationFrame(run.raf); clearInterval(run.iv); }
    run = null; releaseWake();
    restore();
    if (el) { el.remove(); el = null; }
  }
  document.addEventListener('visibilitychange', () => { if (run && !run.finished && document.visibilityState === 'visible') keepAwake(); });

  window.Timer = { open, close, mmss, dur, total, build, isMan, describe, minimize, restore };
})();
