/* ZkrApp v2 - script de contenido (mundo aislado) */
(() => {
  if (window.__zkrContent) return;
  window.__zkrContent = true;
  const DS = document.documentElement;
  let C = zkrMerge(ZKR_DEFAULTS, {});
  const listeners = [];
  const G = { canvas: null, root: null, host: null, el: {}, sb: null, bar: null, barT: 0, shown: false, miss: 0, hidden: null, pingObs: null, pingEl: null };
  let saveT = null, postT = null, pageStyleEl = null;

  /* ---------- bus de configuracion ---------- */
  const queueSave = () => { clearTimeout(saveT); saveT = setTimeout(() => chrome.storage.local.set({ zkrCfg: C }), 150); };
  window.ZkrBus = {
    cfg: () => C,
    set(path, val) {
      const p = path.split('.'); let o = C;
      for (let i = 0; i < p.length - 1; i++) o = o[p[i]];
      o[p[p.length - 1]] = val;
      apply(); queueSave();
    },
    replace(c) { C = zkrMerge(ZKR_DEFAULTS, c); apply(); queueSave(); },
    reset() { window.ZkrBus.replace({ lang: C.lang }); },
    onCfg(fn) { listeners.push(fn); },
    trigger(name, data) { chrome.storage.local.set({ ['zkr_' + name]: { t: Date.now(), d: data } }); },
    stats() { try { return JSON.parse(DS.dataset.zkrStats || '{}'); } catch (e) { return {}; } },
    sbInfo: () => G.lastSB || null,
    hasGame: () => !!G.canvas
  };
  /* ---------- utilidades ---------- */
  const famCSS = () => { const n = (C.font.custom || C.font.family || '').trim(); return n ? '"' + n.replace(/"/g, '') + '", sans-serif' : ''; };
  const lab = (code) => ({ ArrowUp: '\u2191', ArrowDown: '\u2193', ArrowLeft: '\u2190', ArrowRight: '\u2192', Space: 'SPACE' }[code] || String(code).replace(/^(Key|Digit|Numpad)/, ''));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const hexA = (hex, a) => { const t = document.createElement('canvas').getContext('2d'); t.fillStyle = hex; const v = t.fillStyle; const n = [1, 3, 5].map((i) => parseInt(v.substr(i, 2), 16)); return `rgba(${n[0]},${n[1]},${n[2]},${a})`; };
  const filt = () => {
    const i = C.image;
    const fx = { none: '', vivid: 'saturate(1.35) contrast(1.06)', vintage: 'sepia(.35) hue-rotate(-8deg) contrast(.95)', cold: 'hue-rotate(18deg) saturate(1.1)', warm: 'sepia(.22) saturate(1.2)', noir: 'grayscale(1) contrast(1.1)', dream: 'blur(.5px) brightness(1.06) saturate(1.2)' }[i.effect] || '';
    const base = (i.saturate === 100 && i.brightness === 100 && i.contrast === 100 && !i.hue) ? '' : `saturate(${i.saturate}%) brightness(${i.brightness}%) contrast(${i.contrast}%)${i.hue ? ` hue-rotate(${i.hue}deg)` : ''}`;
    return (base + ' ' + fx).trim();
  };

  /* ---------- aplicar configuracion ---------- */
  function sendCfg() {
    clearTimeout(postT);
    postT = setTimeout(() => { try { window.dispatchEvent(new CustomEvent('zkr-cfg', { detail: JSON.stringify(C) })); } catch (e) {} }, 40);
  }
  function apply() {
    sendCfg();
    listeners.forEach((f) => f(C));
    applyPageStyle();
    if (!G.canvas) return;
    syncOverlay(); syncSB(); manageRec();
  }

  function applyPageStyle() {
    if (!pageStyleEl) { pageStyleEl = document.createElement('style'); pageStyleEl.id = 'zkr-page-style'; DS.appendChild(pageStyleEl); }
    let css = '';
    if (C.enabled) {
      const f = filt();
      if (f && G.canvas) css += `canvas{filter:${f} !important}`;
      const v = C.video, sx = v.stretchX * v.scale / 10000, sy = v.stretchY * v.scale / 10000;
      if (G.canvas && (sx !== 1 || sy !== 1)) css += `.game-state-view canvas{transform:scale(${sx},${sy})!important;transform-origin:50% 50%}.game-view{overflow:hidden}`;
      if (C.scoreboard.enabled) css += SB_CSS + '[data-zkr-hide]{visibility:hidden!important}';
      else if (C.scoreboard.opacity < 100) css += `.game-state-view .bar{opacity:${C.scoreboard.opacity / 100}}`;
      const ff = famCSS();
      if (C.font.ui && ff) css += `body,body *:not(canvas):not(svg):not(svg *):not(i):not([class*="icon"]):not(.zk-icon){font-family:${ff}!important}`;
    }
    if (pageStyleEl.textContent !== css) pageStyleEl.textContent = css;
  }

  /* ---------- deteccion del juego ---------- */
  const findCanvas = () => [...document.querySelectorAll('canvas')].find((c) => c.id !== 'px-wx' && c.isConnected && c.width >= 300 && c.height >= 200);
  setInterval(() => {
    if (G.canvas && !G.canvas.isConnected) G.canvas = null;
    if (G.canvas) return;
    const c = findCanvas();
    if (!c) return;
    G.canvas = c;
    apply();
  }, 1000);

  /* ---------- marcador propio (solo el chip cz-game-score) ---------- */
  const SB_CSS = `
:where(#cz-game-score){position:fixed;left:calc(var(--lx,.5)*100%);top:calc(var(--ly,.045)*100%);transform:translate(-50%,-50%) scale(var(--lsc,1));z-index:2147483000;pointer-events:none;font-family:var(--lf,'Segoe UI'),'Segoe UI',Arial,sans-serif;color:var(--ztc,#fff);opacity:var(--zop,1)}
:where(#cz-game-score .nav-chip){display:flex;align-items:stretch;border-radius:var(--zrad,12px);overflow:hidden;box-shadow:0 4px 14px rgba(0,0,0,.35),inset 0 0 0 1px rgba(255,255,255,.06);font-size:calc(var(--zfs,1)*1em)}
:where(#cz-game-score .score-side){display:flex;align-items:center;justify-content:center;gap:10px;min-width:92px;padding:8px 18px;background:var(--zmid,rgba(38,40,46,.92))}
:where(#cz-game-score .score-side--red){background:linear-gradient(90deg,var(--zr,rgba(122,38,44,.9)),var(--zr2,rgba(58,34,38,.92)))}
:where(#cz-game-score .score-side--blue){background:linear-gradient(270deg,var(--zb,rgba(30,66,124,.9)),var(--zb2,rgba(34,42,62,.92)))}
:where(#cz-game-score .score-timer){display:flex;align-items:center;justify-content:center;min-width:96px;padding:8px 20px;background:var(--zmid,rgba(40,40,42,.97));font-size:19px;font-weight:800;letter-spacing:.04em;font-variant-numeric:tabular-nums}
:where(#cz-game-score .team-dot){width:11px;height:11px;border-radius:50%}
:where(#cz-game-score.no-dots .team-dot){display:none}
:where(#cz-game-score .team-dot--red){background:#e0394d;box-shadow:0 0 6px rgba(224,57,77,.8)}
:where(#cz-game-score .team-dot--blue){background:#3b8cff;box-shadow:0 0 6px rgba(59,140,255,.8)}
:where(#cz-game-score .team-score){display:inline-block;font-size:29px;font-weight:800;min-width:20px;text-align:center;font-variant-numeric:tabular-nums;line-height:1}
:where(#cz-game-score.no-panel .nav-chip){box-shadow:none;text-shadow:0 1px 3px rgba(0,0,0,.85),0 0 8px rgba(0,0,0,.45)}
:where(#cz-game-score.no-panel .score-side,#cz-game-score.no-panel .score-timer){background:none}
@keyframes zkr-pop{0%{transform:scale(1)}40%{transform:scale(1.35)}100%{transform:scale(1)}}
:where(#cz-game-score .team-score.pop){animation:zkr-pop .4s ease}
#cz-game-score.editing{pointer-events:auto!important;cursor:move;outline:2px dashed #fff;outline-offset:6px}`;

  function syncSB() {
    const on = C.enabled && C.scoreboard.enabled;
    if (!on) { if (G.sb) G.sb.style.display = 'none'; G.shown = false; return; }
    if (!G.sb) {
      document.querySelectorAll('#cz-game-score').forEach((n) => n.remove());
      const d = document.createElement('div');
      d.id = 'cz-game-score';
      d.innerHTML = '<div class="nav-chip score-board" role="status" aria-live="polite" aria-label="Marcador"><div class="score-side score-side--red"><span class="team-dot team-dot--red" aria-hidden="true"></span><span class="team-score" data-cz="red">0</span></div><span class="score-timer" data-cz="timer">00:00</span><div class="score-side score-side--blue"><span class="team-score" data-cz="blue">0</span><span class="team-dot team-dot--blue" aria-hidden="true"></span></div></div>';
      DS.appendChild(d);
      G.sb = d;
      drag(d, 'sb', '--lx', '--ly');
    }
    const s = C.scoreboard, u = C.ui.sb, po = s.panelOpacity / 100;
    G.sb.style.display = 'block';
    G.sb.classList.toggle('no-panel', !s.panel);
    G.sb.classList.toggle('no-dots', !s.dots);
    G.sb.classList.toggle('editing', C.ui.edit);
    const st = G.sb.style;
    st.setProperty('--lx', u.x); st.setProperty('--ly', u.y); st.setProperty('--lsc', s.scale / 100); st.setProperty('--zop', s.opacity / 100);
    st.setProperty('--zrad', s.radius + 'px'); st.setProperty('--ztc', s.textColor); st.setProperty('--zfs', s.fontSize / 100);
    st.setProperty('--zr', hexA(s.red, po)); st.setProperty('--zr2', hexA(s.red, po * 0.55));
    st.setProperty('--zb', hexA(s.blue, po)); st.setProperty('--zb2', hexA(s.blue, po * 0.55));
    st.setProperty('--zmid', hexA(s.mid, po));
    const fam = famCSS(); if (fam) st.setProperty('--lf', fam); else st.removeProperty('--lf');
  }
  /* El marcador de Haxball: .game-state-view .bar > .scoreboard (.score) + .game-timer-view */
  function findBar() {
    const bar = document.querySelector('.game-state-view .bar');
    if (bar) { const tv = bar.querySelector('.game-timer-view'); if (tv) return { bar, tv }; }
    let tv = document.querySelector('.game-timer-view');
    if (!tv && document.body) {
      let i = 0;
      for (const n of document.body.querySelectorAll('span,div,p')) {
        if (++i > 1500) break;
        if (n.children.length === 0 && /^\s*\d{1,2}:\d\d\s*$/.test(n.textContent) && !n.closest('#cz-game-score,#zkr-host')) { tv = n; break; }
      }
    }
    if (!tv) return null;
    let el = tv;
    for (let i = 0; i < 5; i++) {
      const p = el.parentElement;
      if (!p || p === document.body || p === DS) break;
      if (p.querySelector('canvas,input,textarea,button,select')) break;
      if (p.textContent.replace(/\s+/g, '').length > 40) break;
      el = p;
    }
    return { bar: el, tv };
  }
  function getBar() {
    if (G.bar && G.bar.bar.isConnected && G.bar.tv.isConnected) return G.bar;
    const n = Date.now();
    if (n - G.barT < 2000) return null;
    G.barT = n; G.bar = findBar();
    return G.bar;
  }
  function readSB(f) {
    if (!f) return null;
    let nums = [...f.bar.querySelectorAll('.score')].map((e) => e.textContent.trim()).filter((t) => /^\d+$/.test(t)).map(Number);
    if (nums.length < 2) {
      nums = [];
      f.bar.querySelectorAll('*').forEach((e) => {
        if (e.children.length || e === f.tv || f.tv.contains(e)) return;
        const t = e.textContent.trim();
        if (/^\d+$/.test(t)) nums.push(+t);
      });
    }
    if (nums.length < 2) return null;
    const m = f.tv.textContent.replace(/\s+/g, '').match(/\d{1,2}:\d\d/);
    return { r: nums[0], b: nums[1], time: (m ? m[0] : '0:00').replace(/^(\d):/, '0$1:') };
  }
  function hideBar(bar) {
    if (G.hidden && G.hidden !== bar) { G.hidden.removeAttribute('data-zkr-hide'); G.hidden = null; }
    if (bar && !bar.hasAttribute('data-zkr-hide')) bar.setAttribute('data-zkr-hide', '');
    if (bar) G.hidden = bar;
  }
  function setScore(el, v) {
    if (!el || el.textContent === String(v)) return;
    el.textContent = v;
    el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
    setTimeout(() => el.classList.remove('pop'), 450);
  }
  function updateSB(s) {
    const q = (n) => G.sb.querySelector(`[data-cz="${n}"]`);
    setScore(q('red'), s.r); setScore(q('blue'), s.b);
    const t = q('timer'); if (t.textContent !== s.time) t.textContent = s.time;
  }

  /* ---------- overlay (teclas, FPS, replays) ---------- */
  const OVERLAY_CSS = `
:host{all:initial}
*{box-sizing:border-box}
#fps{position:fixed;right:10px;top:8px;font:700 12px monospace;color:#fff;text-shadow:0 1px 2px #000;display:none}
#toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:rgba(0,0,0,.9);color:#fff;font:600 13px Arial,sans-serif;padding:8px 16px;border-radius:999px;display:none;border:1px solid #333}
#edit{position:fixed;left:50%;top:14px;transform:translateX(-50%);display:none;align-items:center;gap:12px;background:rgba(0,0,0,.92);color:#fff;font:600 13px Arial,sans-serif;padding:8px 8px 8px 16px;border-radius:999px;pointer-events:auto;border:1px solid #333}
#edit button{border:0;background:#8b5cf6;color:#fff;font:600 13px Arial,sans-serif;padding:6px 16px;border-radius:999px;cursor:pointer}
#keys{position:fixed;left:calc(var(--kx,.12)*100%);top:calc(var(--ky,.86)*100%);transform:translate(-50%,-50%) scale(var(--ks,1));display:none;align-items:flex-end;gap:14px;font-family:var(--f,'Trebuchet MS'),'Trebuchet MS',Arial,sans-serif}
#keys.editing{pointer-events:auto;cursor:move;outline:2px dashed #fff;outline-offset:8px;touch-action:none}
#keys .pad{display:grid;grid-template-columns:repeat(3,44px);grid-template-rows:repeat(2,44px);gap:6px;grid-template-areas:". u ." "l d r"}
#keys .u{grid-area:u}#keys .l{grid-area:l}#keys .d{grid-area:d}#keys .r{grid-area:r}
#keys b{display:flex;align-items:center;justify-content:center;font-weight:700;font-size:17px;user-select:none;transition:transform .06s,background .06s,box-shadow .06s}
#keys .kick{width:96px;height:44px}
#keys.th-kawaii b{background:#fff0f6 radial-gradient(#ffd6e7 1.5px,transparent 1.6px) 0 0/9px 9px;color:#d6579a;border:2px solid #ffb3d1;border-radius:16px;box-shadow:0 3px 0 #ffb3d1;font-family:'Comic Sans MS','Trebuchet MS',sans-serif}
#keys.th-kawaii b.on{background:var(--acc);color:#fff;border-color:var(--acc);transform:translateY(3px) scale(.96);box-shadow:0 0 14px var(--acc)}
#keys.th-gamer b{background:#0c0c16;color:#e8fbff;border:2px solid var(--acc);border-radius:6px;box-shadow:0 0 8px var(--acc),inset 0 0 8px rgba(255,255,255,.05);font-family:Consolas,'Lucida Console',monospace;text-transform:uppercase;animation:hue 6s linear infinite}
#keys.th-gamer b.on{background:var(--acc);color:#0c0c16;box-shadow:0 0 18px var(--acc),0 0 34px var(--acc);animation:none}
@keyframes hue{to{filter:hue-rotate(360deg)}}
#keys.th-minimal b{background:rgba(0,0,0,.3);color:#fff;border:1.5px solid rgba(255,255,255,.7);border-radius:8px}
#keys.th-minimal b.on{background:#fff;color:#111}
#keys.th-retro b{background:linear-gradient(#f3ead2,#d9cfb0);color:#3a3220;border:2px solid #8c8160;border-radius:7px;box-shadow:0 4px 0 #8c8160}
#keys.th-retro b.on{transform:translateY(4px);box-shadow:0 0 0 #8c8160;background:var(--acc);color:#fff}
@keyframes fpin{from{opacity:0;transform:translateY(14px)}}
#rp{position:fixed;display:none;overflow:hidden;background:#000;z-index:5}
#rp .vp{position:absolute;inset:0;overflow:hidden}
#rp video{position:absolute;left:0;top:0;transform-origin:0 0}
#rp .bt,#rp .bb{position:absolute;left:0;right:0;height:7%;background:#000}
#rp .bt{top:0}#rp .bb{bottom:0}
#rp .tag{position:absolute;left:16px;top:9%;background:#d32f2f;color:#fff;font:800 14px Arial,sans-serif;letter-spacing:.14em;padding:4px 12px;border-radius:4px}`;

  const needOverlay = () => C.enabled && (C.keys.enabled || C.video.fpsCounter || C.replay.enabled || C.ui.edit);
  function buildOverlay() {
    const host = document.createElement('div');
    host.id = 'zkr-host';
    host.style.cssText = 'position:fixed;inset:0;z-index:2147483000;pointer-events:none;';
    const sh = host.attachShadow({ mode: 'open' });
    sh.innerHTML = `<style>${OVERLAY_CSS}</style><div id="fps"></div><div id="keys"></div><div id="fp"></div><div id="rp"><div class="vp"><video muted playsinline></video></div><div class="bt"></div><div class="bb"></div><div class="tag">REPLAY</div></div><div id="toast"></div><div id="edit"><span></span><button></button></div>`;
    DS.appendChild(host);
    G.host = host; G.root = sh;
    for (const id of ['fps', 'keys', 'rp', 'toast', 'edit']) G.el[id] = sh.getElementById(id);
    G.el.edit.querySelector('button').onclick = () => window.ZkrBus.set('ui.edit', false);
    drag(G.el.keys, 'keys', '--kx', '--ky');
  }
  function syncOverlay() {
    if (needOverlay() && !G.root) buildOverlay();
    if (!G.root) return;
    G.host.style.display = C.enabled ? 'block' : 'none';
    const fam = famCSS();
    if (fam) G.host.style.setProperty('--f', fam); else G.host.style.removeProperty('--f');
    G.el.fps.style.display = C.video.fpsCounter && C.enabled ? 'block' : 'none';
    buildKeys();
    const en = C.lang === 'en';
    G.el.edit.style.display = C.ui.edit ? 'flex' : 'none';
    G.el.edit.querySelector('span').textContent = en ? 'Drag the elements to move them' : 'Arrastra los elementos para moverlos';
    G.el.edit.querySelector('button').textContent = en ? 'Done' : 'Listo';
    if (G.sb) G.sb.classList.toggle('editing', C.ui.edit);
  }
  function drag(el, key, vx, vy) {
    el.addEventListener('pointerdown', (e) => {
      if (!C.ui.edit) return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      let pos = null;
      const mv = (ev) => {
        const x = Math.min(0.98, Math.max(0.02, ev.clientX / innerWidth)), y = Math.min(0.98, Math.max(0.02, ev.clientY / innerHeight));
        el.style.setProperty(vx, x); el.style.setProperty(vy, y); pos = { x, y };
      };
      const up = () => {
        el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up);
        if (pos) window.ZkrBus.set('ui.' + key, pos);
      };
      el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up);
    });
  }

  /* ---------- teclas en pantalla ---------- */
  function buildKeys() {
    const k = C.keys, el = G.el.keys, u = C.ui.keys;
    el.className = `th-${k.theme}` + (C.ui.edit ? ' editing' : '');
    el.style.cssText = `--acc:${k.accent};--ks:${k.size / 100};--kx:${u.x};--ky:${u.y};opacity:${k.opacity / 100};display:${(k.enabled || C.ui.edit) ? 'flex' : 'none'}`;
    el.innerHTML = `<div class="pad"><b class="u" data-k="up">${esc(lab(k.up))}</b><b class="l" data-k="left">${esc(lab(k.left))}</b><b class="d" data-k="down">${esc(lab(k.down))}</b><b class="r" data-k="right">${esc(lab(k.right))}</b></div><b class="kick" data-k="kick">${esc(lab(k.kick))}</b>`;
  }

  /* ---------- replays y clips (grabacion del canvas) ---------- */
  const REC = { slots: [null, null], timers: [], stream: null, on: false, ball: [], samp: null };
  const RP = { playing: false, slot: null, video: null, cx: 0, cy: 0, raf: 0, url: '' };
  const toast = (t) => { const e = G.el.toast; if (!e) return; e.textContent = t; e.style.display = 'block'; setTimeout(() => { e.style.display = 'none'; }, 2200); };
  function startSlot(i) {
    try {
      const mt = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm';
      const rec = new MediaRecorder(REC.stream, { mimeType: mt, videoBitsPerSecond: 4000000 });
      const chunks = [];
      rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      rec.start(1000);
      REC.slots[i] = { rec, chunks, start: performance.now() };
    } catch (e) {}
  }
  function stopSlot(i) { const s = REC.slots[i]; if (s) { try { s.rec.stop(); } catch (e) {} } REC.slots[i] = null; }
  const period = () => Math.max(10, C.replay.seconds * 2) * 1000;
  function cycle(i) { if (!REC.on) return; stopSlot(i); startSlot(i); REC.timers[i] = setTimeout(() => cycle(i), period()); }
  function manageRec() {
    const want = C.enabled && C.replay.enabled && G.canvas;
    if (want && !REC.on) {
      if (!G.root) buildOverlay();
      try { REC.stream = G.canvas.captureStream(30); } catch (e) { return; }
      REC.on = true; cycle(0); REC.timers[1] = setTimeout(() => cycle(1), period() / 2);
      REC.samp = setInterval(() => {
        const s = DS.dataset.zkrBall; if (!s) return;
        const p = s.split(','); REC.ball.push({ t: performance.now(), x: +p[0], y: +p[1] });
        if (REC.ball.length > 1500) REC.ball.splice(0, 300);
      }, 33);
    } else if (!want && REC.on) {
      REC.on = false; REC.timers.forEach(clearTimeout); clearInterval(REC.samp); stopSlot(0); stopSlot(1); stopReplay();
    }
  }
  const pickSlot = () => REC.slots.filter(Boolean).sort((a, b) => a.start - b.start)[0];
  function ballAt(t) {
    const a = REC.ball; if (!a.length) return null;
    let lo = 0, hi = a.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (a[m].t < t) lo = m + 1; else hi = m; }
    return a[lo];
  }
  function startReplay() {
    if (!REC.on || RP.playing) return stopReplay();
    const s = pickSlot(); if (!s) return;
    s.rec.requestData();
    setTimeout(() => {
      const blob = new Blob(s.chunks, { type: 'video/webm' });
      RP.url = URL.createObjectURL(blob); RP.slot = s; RP.playing = true;
      const el = G.el.rp, v = el.querySelector('video'), r = G.canvas.getBoundingClientRect();
      Object.assign(el.style, { display: 'block', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
      v.style.width = r.width + 'px'; v.style.height = r.height + 'px';
      v.src = RP.url; v.playbackRate = Math.max(0.1, C.replay.slow / 100); RP.video = v;
      RP.cx = r.width / 2; RP.cy = r.height / 2;
      v.onended = () => setTimeout(stopReplay, 500);
      v.play().catch(() => {});
      camLoop();
    }, 350);
  }
  function camLoop() {
    if (!RP.playing) return;
    const v = RP.video, el = G.el.rp, w = el.clientWidth, h = el.clientHeight;
    const smp = ballAt(RP.slot.start + v.currentTime * 1000);
    const z = C.replay.camera === 'pro' ? C.replay.zoom / 100 : 1;
    if (smp && z > 1) {
      const tx = smp.x / G.canvas.width * w, ty = smp.y / G.canvas.height * h;
      RP.cx += (tx - RP.cx) * 0.12; RP.cy += (ty - RP.cy) * 0.12;
    } else { RP.cx = w / 2; RP.cy = h / 2; }
    const ox = Math.min(0, Math.max(w - w * z, w / 2 - RP.cx * z)), oy = Math.min(0, Math.max(h - h * z, h / 2 - RP.cy * z));
    v.style.transform = `translate(${ox}px,${oy}px) scale(${z})`;
    RP.raf = requestAnimationFrame(camLoop);
  }
  function stopReplay() {
    if (!RP.playing) return;
    RP.playing = false; cancelAnimationFrame(RP.raf);
    const el = G.el.rp; if (el) { el.style.display = 'none'; const v = el.querySelector('video'); v.pause(); v.removeAttribute('src'); }
    if (RP.url) URL.revokeObjectURL(RP.url);
  }
  function saveClip() {
    if (!REC.on) return;
    const s = pickSlot(); if (!s) return;
    s.rec.requestData();
    setTimeout(() => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob(s.chunks, { type: 'video/webm' }));
      a.download = 'zkrapp-clip-' + Date.now() + '.webm';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      toast(C.lang === 'en' ? 'Clip saved' : 'Clip guardado');
    }, 400);
  }

  /* ---------- teclado ---------- */
  const typing = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '');
  addEventListener('keydown', (e) => {
    if (!G.canvas) return;
    if (e.key === 'Escape') { if (C.ui.edit) window.ZkrBus.set('ui.edit', false); if (RP.playing) stopReplay(); }
    if (typing(e) || !C.enabled) return;
    if (C.replay.enabled) {
      if (e.code === C.replay.key) startReplay();
      if (e.code === C.replay.clipKey) saveClip();
    }
    if (C.keys.enabled && G.root) for (const n of ['up', 'down', 'left', 'right', 'kick']) if (C.keys[n] === e.code) { const b = G.el.keys.querySelector(`[data-k="${n}"]`); if (b) b.classList.add('on'); }
  }, true);
  addEventListener('keyup', (e) => {
    if (G.root && C.keys.enabled) for (const n of ['up', 'down', 'left', 'right', 'kick']) if (C.keys[n] === e.code) { const b = G.el.keys.querySelector(`[data-k="${n}"]`); if (b) b.classList.remove('on'); }
  }, true);
  addEventListener('blur', () => { if (G.root) G.el.keys.querySelectorAll('.on').forEach((b) => b.classList.remove('on')); });

  /* ---------- ping falso (solo visual) ---------- */
  function setNum(el, n) {
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let last = null, t;
    while ((t = w.nextNode())) if (/\d/.test(t.nodeValue)) last = t;
    if (last) { const nv = last.nodeValue.replace(/\d+/, n); if (nv !== last.nodeValue) last.nodeValue = nv; }
  }
  function setRange(el, lo, hi) {
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let t;
    while ((t = w.nextNode())) {
      const nv = t.nodeValue.replace(/(\d+)(\s*-\s*)(\d+)/, lo + '$2' + hi);
      if (nv !== t.nodeValue) { t.nodeValue = nv; return true; }
    }
    return false;
  }
  function fakePing() {
    const sv = G.pingEl;
    if (!sv || !C.extra.pingOn) return;
    const j = C.extra.jitter, p = C.extra.ping;
    for (const line of sv.querySelectorAll('p,div')) {
      if (line.querySelector('p,div')) continue;
      const t = line.textContent;
      if (/max\s*ping/i.test(t)) setNum(line, Math.round(p + Math.abs(j) * 2));
      else if (/ping\D*\d+\s*-\s*\d+/i.test(t)) { if (!setRange(line, Math.max(0, Math.round(p - j)), Math.round(p + j))) setNum(line, p); }
      else if (/ping/i.test(t)) setNum(line, Math.max(0, Math.round(p + (Math.random() * 2 - 1) * j)));
    }
  }
  function fakeRow() {
    let nick = '';
    try { nick = (localStorage.getItem('player_name') || '').replace(/^"|"$/g, ''); } catch (e) {}
    if (!nick) return;
    document.querySelectorAll('.player-list-item').forEach((row) => {
      const nm = row.querySelector('[data-hook="name"]'), pg = row.querySelector('[data-hook="ping"]');
      if (nm && pg && nm.textContent.trim() === nick) setNum(pg, Math.max(0, Math.round(C.extra.ping + (Math.random() * 2 - 1) * C.extra.jitter)));
    });
  }
  function watchPing() {
    const sv = document.querySelector('.stats-view');
    if (!sv || sv === G.pingEl) return;
    G.pingEl = sv;
    if (G.pingObs) G.pingObs.disconnect();
    const opts = { subtree: true, childList: true, characterData: true };
    G.pingObs = new MutationObserver(() => { G.pingObs.disconnect(); fakePing(); G.pingObs.observe(sv, opts); });
    G.pingObs.observe(sv, opts);
  }

  /* ---------- bucle ligero ---------- */
  setInterval(() => {
    if (!C.enabled) return;
    if (C.extra.pingOn) { watchPing(); fakePing(); fakeRow(); }
    if (!G.canvas) return;
    if (G.root && C.video.fpsCounter) G.el.fps.textContent = 'FPS ' + (DS.dataset.zkrFps || '-');
    const need = C.scoreboard.enabled;
    const f = need ? getBar() : null;
    const s = readSB(f);
    G.lastSB = s;
    G.miss = s ? 0 : G.miss + 1;
    if (s && C.scoreboard.enabled && G.sb) { updateSB(s); G.shown = true; }
    hideBar(C.scoreboard.enabled && G.shown && f && G.miss <= 3 ? f.bar : null);
    G.prev = s;
    applyPageStyle();
  }, 300);

  /* ---------- arranque (al final, cuando todo esta declarado) ---------- */
  chrome.storage.local.get('zkrCfg', (r) => { C = zkrMerge(ZKR_DEFAULTS, r.zkrCfg || {}); apply(); });
  chrome.storage.onChanged.addListener((ch) => {
    if (ch.zkrCfg) {
      const n = zkrMerge(ZKR_DEFAULTS, ch.zkrCfg.newValue || {});
      if (JSON.stringify(n) !== JSON.stringify(C)) { C = n; apply(); }
    }
    if (ch.zkr_replay && G.canvas) startReplay();
    if (ch.zkr_clip && G.canvas) saveClip();
  });

})();
