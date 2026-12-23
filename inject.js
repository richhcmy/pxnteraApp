/* ZkrApp v2 - mundo principal: intercepta el canvas de Haxball.
   Por defecto NO toca nada: los hooks solo se instalan si activas alguna funcion. */
(() => {
  'use strict';
  if (window.__zkrLoaded) return;
  window.__zkrLoaded = true;

  const DS = document.documentElement;
  let C = null;
  const IMG = {}, IMGSRC = {}, GIFN = {}, TEX = {};
  const S = { ball: 0, player: 0, post: 0, pitch: 0, names: 0, mine: 0, err: 0, fps: 0, goalPairs: 0, goalDepth: 0, team: '' };
  const proto = CanvasRenderingContext2D.prototype;
  const PAT = window.CanvasPattern;
  const HEAVY = ['beginPath', 'moveTo', 'lineTo', 'arcTo', 'rect', 'arc', 'fill', 'stroke', 'fillRect', 'drawImage'];
  const O = {};
  for (const k of HEAVY.concat(['fillText', 'clip'])) O[k] = proto[k];
  const fail = (e) => { S.err++; S.lastErr = String((e && e.stack) || e).split('\n').slice(0, 2).join(' | ').slice(0, 160); };
  const fillP = (c, p) => O.fill.call(c, p), strokeP = (c, p) => O.stroke.call(c, p);
  zkrSetAPI({ fill: fillP, stroke: strokeP, text: (c, s, x, y) => O.fillText.call(c, s, x, y) });

  /* baja latencia (hay que recargar): canvas desincronizado */
  try {
    if (localStorage.getItem('zkr_lowlat') === '1') {
      const gc = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (t, o) {
        if (t === '2d') o = Object.assign({}, o, { desynchronized: true });
        return gc.call(this, t, o);
      };
    }
  } catch (e) {}

  /* ---------- configuracion (evento propio, sin postMessage) ---------- */
  function loadImg(k, src) {
    if (IMGSRC[k] === src) return;
    IMGSRC[k] = src;
    if (GIFN[k]) { GIFN[k].remove(); GIFN[k] = null; }
    if (!src) { IMG[k] = null; return; }
    const i = new Image();
    i.onload = () => { IMG[k] = i; };
    i.src = src;
    if (/^data:image\/gif/i.test(src)) {              /* un GIF solo anima si esta en el DOM */
      i.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0;pointer-events:none';
      DS.appendChild(i); GIFN[k] = i;
    }
  }
  function ensureTex() {
    try {
      if (C.ball.mode === 'gallery' && !TEX['b:' + C.ball.gallery]) TEX['b:' + C.ball.gallery] = zkrBallTex(C.ball.gallery);
      if (C.field.grass === 'real' && !TEX.grass) TEX.grass = zkrGrassTex();
      if (C.field.bgMode === 'texture') { const k = 'g:' + C.field.bgTexture + C.field.bgTexColor; if (!TEX[k]) TEX[k] = zkrBgTex(C.field.bgTexture, C.field.bgTexColor); }
    } catch (e) {}
  }
  window.addEventListener('zkr-cfg', (e) => {
    let c;
    try { c = JSON.parse(e.detail); } catch (_) { return; }
    C = c;
    loadImg('ball', C.ball.image); loadImg('player', C.player.image); loadImg('grass', C.field.grassImage); loadImg('bg', C.field.bgImage);
    try { localStorage.setItem('zkr_lowlat', C.enabled && C.video.lowLatency ? '1' : '0'); } catch (_) {}
    ensureTex();
    sync();
  });

  /* ---------- utilidades ---------- */
  const isGame = (ctx) => { const c = ctx.canvas; return !!c && c.id !== 'px-wx' && c.isConnected && c.width >= 300 && c.height >= 200; };
  const Wm = (m, x, y) => ({ x: m.a * x + m.c * y + m.e, y: m.b * x + m.d * y + m.f, s: Math.hypot(m.a, m.b) });
  const tmp = document.createElement('canvas').getContext('2d');
  function toRGB(c) {
    tmp.fillStyle = '#000'; tmp.fillStyle = c;
    const v = tmp.fillStyle;
    if (v[0] === '#') return [parseInt(v.slice(1, 3), 16), parseInt(v.slice(3, 5), 16), parseInt(v.slice(5, 7), 16)];
    const m = v.match(/[\d.]+/g);
    return m ? m.slice(0, 3).map(Number) : [255, 255, 255];
  }
  const mix = (rgb, t) => { const f = t < 0 ? 0 : 255, p = Math.abs(t); return 'rgb(' + rgb.map((v) => Math.round(v + (f - v) * p)).join(',') + ')'; };
  const rgba = (rgb, a) => `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a})`;
  const fontFamily = () => { const f = C && C.font; if (!f) return ''; const n = (f.custom || f.family || '').trim(); return n ? '"' + n.replace(/"/g, '') + '", sans-serif' : ''; };
  const withLocal = (ctx, a, fn) => { ctx.save(); try { ctx.setTransform(a.m); fn(); } finally { ctx.restore(); } };

  /* ---------- nombres: Haxball los pinta en canvas de 160x34 ---------- */
  const NAMES = new WeakMap();
  proto.fillText = function (text) {
    try {
      const c = this.canvas;
      if (c && !c.isConnected && c.width === 160 && c.height === 34 && typeof text === 'string') NAMES.set(c, text);
    } catch (e) {}
    return O.fillText.apply(this, arguments);
  };

  /* ---------- estado ---------- */
  let FRAME = 0, frameT = 0;
  const F = { seen: 0, used: new Set(), t: 0, cur: [], np: 0, ball: null, halo: null, haloT: 0, pend: null, last: null,
              pairs: [], pairsF: -1, pairsN: -1, afterBg: false, lineSS: null, bgFrame: -1 };
  const POSTS = new Map(), SEG = new Map(), NETC = new Map();
  const TR = [];
  let lastArc = null, rot = 0, bp = null;
  const P = { n: 0, m: null, x0: 0, y0: 0, x1: 0, y1: 0, fx: 0, fy: 0, lx: 0, ly: 0 };

  function tick() {
    const n = performance.now();
    const gapMode = n - frameT > 500;      /* si el rAF no nos avisa, usamos el hueco entre dibujos */
    if (F.seen !== FRAME || (gapMode && n - F.t > 6)) { F.seen = FRAME; F.cur = []; F.np = 0; F.ball = null; F.used.clear(); F.afterBg = false; }
    F.t = n;
  }
  function mineCheck(d) {
    if (C.me.target === 'all') return true;
    return !!F.halo && performance.now() - F.haloT < 60 && Math.hypot(d.x - F.halo.x, d.y - F.halo.y) < 4 * d.s;
  }

  /* ---------- hooks de trazado ---------- */
  function addPt(ctx, x, y) {
    if (!P.m) { P.m = ctx.getTransform(); P.x0 = P.y0 = 1e9; P.x1 = P.y1 = -1e9; }
    if (P.n === 0) { P.fx = x; P.fy = y; }
    P.lx = x; P.ly = y;
    if (x < P.x0) P.x0 = x; if (x > P.x1) P.x1 = x;
    if (y < P.y0) P.y0 = y; if (y > P.y1) P.y1 = y;
    P.n++;
  }
  function hBegin() { lastArc = null; P.n = 0; P.m = null; F.pend = null; return O.beginPath.call(this); }
  function hMove(x, y) { try { addPt(this, x, y); } catch (e) {} return O.moveTo.apply(this, arguments); }
  function hLine(x, y) { try { addPt(this, x, y); } catch (e) {} return O.lineTo.apply(this, arguments); }
  function hArcTo(x1, y1, x2, y2) { try { addPt(this, x1, y1); addPt(this, x2, y2); } catch (e) {} return O.arcTo.apply(this, arguments); }
  function hRect(x, y, w, h) { try { addPt(this, x, y); addPt(this, x + w, y + h); } catch (e) {} return O.rect.apply(this, arguments); }
  function hArc(x, y, r, s, e) {
    try { lastArc = { x, y, r, full: Math.abs((e || 0) - (s || 0)) > 6.2, m: this.getTransform() }; } catch (_) {}
    return O.arc.apply(this, arguments);
  }

  /* ---------- fill: reparto ---------- */
  function hFill() {
    const ctx = this, args = arguments;
    if (!C || !C.enabled || !isGame(ctx)) return O.fill.apply(ctx, args);
    try {
      const a = lastArc, pat = !!PAT && ctx.fillStyle instanceof PAT;
      if (a && a.full && a.m) {
        tick();
        if (pat) return fillPlayer(ctx, a, args);          /* las chapas se rellenan con un patron */
        const idx = F.np++;
        F.afterBg = false;
        if (idx === 0) return fillBall(ctx, a, args);      /* el primer disco no-jugador es la pelota */
        if (a.r <= 14) return fillPost(ctx, a, args);
      } else if (pat && P.m && P.n >= 6) {
        tick();
        const bw = P.x1 - P.x0;
        if (bw > 0 && bw <= 5000) { F.afterBg = true; F.lineSS = null; }
        if (C.field.grass !== 'none' && fillPitch(ctx) !== false) return;   /* cesped de dentro del campo */
      }
    } catch (e) { fail(e); }
    return O.fill.apply(ctx, args);
  }

  /* ================= PELOTA ================= */
  function ballTex(b) {
    if (b.mode === 'image') return IMG.ball;
    if (b.mode === 'gallery') return TEX['b:' + b.gallery];
    return null;
  }
  function dropShadow(ctx, a, k, color) {
    const off = a.r * (0.14 + 0.4 * k), al = 0.3 + 0.4 * k;
    const c = toRGB(color), cx = a.x + off * 0.45, cy = a.y + off, R = a.r * 1.2;
    withLocal(ctx, a, () => {
      const g = ctx.createRadialGradient(cx, cy, a.r * 0.55, cx, cy, R);
      g.addColorStop(0, rgba(c, al)); g.addColorStop(0.6, rgba(c, al * 0.75)); g.addColorStop(1, rgba(c, 0));
      const p = new Path2D(); p.arc(cx, cy, R, 0, 2 * Math.PI);
      ctx.fillStyle = g; fillP(ctx, p);
    });
  }
  function relief(ctx, a) {
    const g = ctx.createRadialGradient(a.x - a.r * 0.35, a.y - a.r * 0.4, a.r * 0.1, a.x, a.y, a.r);
    g.addColorStop(0, 'rgba(255,255,255,.38)'); g.addColorStop(0.55, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.32)');
    const p = new Path2D(); p.arc(a.x, a.y, a.r, 0, 2 * Math.PI);
    ctx.fillStyle = g; fillP(ctx, p);
  }
  function drawTrail(ctx, a, b) {
    const last = TR[TR.length - 1];
    if (last && Math.hypot(last.x - a.x, last.y - a.y) > 90) TR.length = 0;      /* saque o teletransporte */
    TR.push({ x: a.x, y: a.y });
    while (TR.length > b.trailLen) TR.shift();
    const base = toRGB(b.mode === 'color' ? b.color : b.trailColor);
    withLocal(ctx, a, () => {
      for (let i = 0; i < TR.length - 1; i++) {
        const t = i / TR.length, p = TR[i], q = new Path2D();
        q.arc(p.x, p.y, a.r * (0.25 + 0.75 * t), 0, 2 * Math.PI);
        let col;
        if (b.trailStyle === 'fire') col = `hsla(${20 + 40 * t},100%,${45 + 15 * t}%,${0.1 + 0.4 * t})`;
        else if (b.trailStyle === 'rainbow') col = `hsla(${(t * 360 + performance.now() / 8) % 360},90%,60%,${0.1 + 0.4 * t})`;
        else if (b.trailStyle === 'ice') col = `hsla(${195 + 20 * t},90%,${70 + 15 * t}%,${0.1 + 0.4 * t})`;
        else col = rgba(base, 0.06 + 0.38 * t);
        ctx.fillStyle = col; fillP(ctx, q);
      }
    });
  }
  function fillBall(ctx, a, args) {
    const w = Wm(a.m, a.x, a.y);
    if (bp) rot += ((w.x - bp.x) + (w.y - bp.y) * 0.5) / (a.r * w.s);
    bp = { x: w.x, y: w.y };
    F.ball = { x: w.x, y: w.y, s: w.s, r: a.r };
    S.ball++; F.pend = 'ball';
    if (C.replay.enabled) DS.dataset.zkrBall = Math.round(w.x) + ',' + Math.round(w.y);
    const b = C.ball;
    if (b.trail) drawTrail(ctx, a, b); else TR.length = 0;
    if (b.relief) dropShadow(ctx, a, 0.45, '#000000');
    const tex = ballTex(b);
    if (b.mode === 'none' && !b.relief && b.glow <= 0) return O.fill.apply(ctx, args);
    ctx.save();
    try {
      if (b.glow > 0) { ctx.shadowColor = b.glowColor; ctx.shadowBlur = b.glow * w.s; }
      if (b.mode === 'color') { ctx.fillStyle = b.color; O.fill.apply(ctx, args); }
      else if (tex) {
        O.fill.apply(ctx, args);
        ctx.shadowColor = 'transparent';
        O.clip.call(ctx);
        ctx.setTransform(a.m); ctx.translate(a.x, a.y);
        if (b.roll) ctx.rotate(rot);
        O.drawImage.call(ctx, tex, -a.r, -a.r, 2 * a.r, 2 * a.r);
        ctx.rotate(-(b.roll ? rot : 0)); ctx.translate(-a.x, -a.y);
      } else O.fill.apply(ctx, args);
      if (b.relief) { ctx.shadowColor = 'transparent'; ctx.setTransform(a.m); relief(ctx, a); }
    } finally { ctx.restore(); }
  }

  /* ================= JUGADOR ================= */
  let SMP = null, sampT = 0;
  function sampleTeam(ctx) {
    const n = performance.now();
    if (n - sampT < 1500) return;
    sampT = n;
    try {
      if (!SMP) { SMP = document.createElement('canvas'); SMP.width = SMP.height = 64; }
      const g = SMP.getContext('2d', { willReadFrequently: true });
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 64, 64);
      g.fillStyle = ctx.fillStyle; g.fillRect(0, 0, 64, 64);
      let r = 0, b = 0, k = 0;
      for (const [px, py] of [[10, 32], [54, 32], [32, 10], [32, 54]]) { const d = g.getImageData(px, py, 1, 1).data; if (d[3] > 200) { r += d[0]; b += d[2]; k++; } }
      if (k) { r /= k; b /= k; S.team = r > b + 25 ? 'red' : b > r + 25 ? 'blue' : ''; DS.dataset.zkrTeam = S.team; }
    } catch (e) {}
  }

  function fxUnder(c, a, p, t) {
    const r = a.r, x = a.x, y = a.y, col = toRGB(p.fxColor);
    if (p.fx === 'slime') {
      const b = new Path2D(), n = 28;
      for (let i = 0; i <= n; i++) {
        const ang = i / n * 2 * Math.PI, rad = r * (1.16 + 0.09 * Math.sin(t * 3 + i * 1.3) + 0.05 * Math.sin(t * 5.2 + i * 0.7));
        const px = x + Math.cos(ang) * rad, py = y + Math.sin(ang) * rad;
        i ? b.lineTo(px, py) : b.moveTo(px, py);
      }
      b.closePath();
      c.fillStyle = rgba(col, 0.85); fillP(c, b); c.strokeStyle = mix(col, -0.45); c.lineWidth = 1.2; strokeP(c, b);
      for (let i = 0; i < 3; i++) {
        const ang = 1.2 + i * 0.45, ph = (t * 0.5 + i * 0.33) % 1, dy = r * (1.15 + ph * 0.5), dx = Math.cos(ang) * r * 1.0;
        const d = new Path2D(); d.arc(x + dx, y + dy, r * (0.17 - ph * 0.05), 0, 2 * Math.PI);
        c.fillStyle = rgba(col, 0.9 * (1 - ph * 0.6)); fillP(c, d);
      }
    } else if (p.fx === 'fire') {
      for (let i = 0; i < 9; i++) {
        const ang = i / 9 * 2 * Math.PI + Math.sin(t * 2 + i) * 0.15, tip = r * (1.55 + 0.4 * Math.sin(t * 9 + i * 2.1));
        const f = new Path2D();
        f.moveTo(x + Math.cos(ang - 0.28) * r * 0.9, y + Math.sin(ang - 0.28) * r * 0.9);
        f.quadraticCurveTo(x + Math.cos(ang - 0.1 + Math.sin(t * 7 + i) * 0.1) * r * 1.25, y + Math.sin(ang - 0.1) * r * 1.25, x + Math.cos(ang) * tip, y + Math.sin(ang) * tip);
        f.quadraticCurveTo(x + Math.cos(ang + 0.1) * r * 1.25, y + Math.sin(ang + 0.1) * r * 1.25, x + Math.cos(ang + 0.28) * r * 0.9, y + Math.sin(ang + 0.28) * r * 0.9);
        f.closePath();
        c.fillStyle = 'rgba(255,110,10,.75)'; fillP(c, f);
        c.save(); c.translate(x, y); c.scale(0.62, 0.62); c.translate(-x, -y); c.fillStyle = 'rgba(255,230,90,.8)'; fillP(c, f); c.restore();
      }
    } else if (p.fx === 'ice') {
      for (let i = 0; i < 8; i++) {
        const ang = i / 8 * 2 * Math.PI + 0.2, s = new Path2D();
        s.moveTo(x + Math.cos(ang - 0.17) * r * 0.9, y + Math.sin(ang - 0.17) * r * 0.9);
        s.lineTo(x + Math.cos(ang) * r * (1.45 + 0.1 * Math.sin(t * 3 + i)), y + Math.sin(ang) * r * (1.45 + 0.1 * Math.sin(t * 3 + i)));
        s.lineTo(x + Math.cos(ang + 0.17) * r * 0.9, y + Math.sin(ang + 0.17) * r * 0.9); s.closePath();
        c.fillStyle = 'rgba(190,235,255,.85)'; fillP(c, s); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 0.8; strokeP(c, s);
      }
    } else if (p.fx === 'aura') {
      const k = 1 + 0.15 * Math.sin(t * 4), g = c.createRadialGradient(x, y, r * 0.7, x, y, r * 1.9 * k);
      g.addColorStop(0, rgba(col, 0.65)); g.addColorStop(1, rgba(col, 0));
      const q = new Path2D(); q.arc(x, y, r * 1.9 * k, 0, 2 * Math.PI); c.fillStyle = g; fillP(c, q);
    }
  }
  function fxOver(c, a, p, t) {
    const r = a.r, x = a.x, y = a.y, col = toRGB(p.fxColor);
    if (p.fx === 'slime') {
      const g = c.createRadialGradient(x - r * 0.3, y - r * 0.4, r * 0.05, x, y, r);
      g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(0.4, rgba(col, 0.18)); g.addColorStop(1, rgba(col, 0.3));
      const q = new Path2D(); q.arc(x, y, r, 0, 2 * Math.PI); c.fillStyle = g; fillP(c, q);
    } else if (p.fx === 'bubble') {
      const R = r * 1.28, g = c.createRadialGradient(x, y, r * 0.8, x, y, R);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.7, 'rgba(255,130,220,.18)'); g.addColorStop(0.9, 'rgba(120,230,255,.32)'); g.addColorStop(1, 'rgba(255,255,255,.5)');
      const q = new Path2D(); q.arc(x, y, R, 0, 2 * Math.PI); c.fillStyle = g; fillP(c, q);
      c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = r * 0.07; strokeP(c, q);
      const h = new Path2D(); h.ellipse(x - R * 0.42, y - R * 0.5, R * 0.2, R * 0.11, -0.7, 0, 2 * Math.PI); c.fillStyle = 'rgba(255,255,255,.85)'; fillP(c, h);
      const h2 = new Path2D(); h2.arc(x + R * 0.45, y + R * 0.42, R * 0.07, 0, 2 * Math.PI); c.fillStyle = 'rgba(255,255,255,.6)'; fillP(c, h2);
    } else if (p.fx === 'ice') {
      const q = new Path2D(); q.arc(x, y, r, 0, 2 * Math.PI); c.fillStyle = 'rgba(170,220,255,.38)'; fillP(c, q);
      c.fillStyle = '#fff'; for (let i = 0; i < 3; i++) fillP(c, zkStar(x + Math.cos(t * 1.3 + i * 2.1) * r * 0.6, y + Math.sin(t * 1.1 + i * 2.1) * r * 0.6, r * 0.2, r * 0.05, 4));
    } else if (p.fx === 'rainbow') {
      const g = c.createConicGradient(t * 2, x, y);
      ['#ff3b3b', '#ffb13b', '#f2ff3b', '#3bff6a', '#3bd0ff', '#6a3bff', '#ff3bd0', '#ff3b3b'].forEach((col2, i, arr) => g.addColorStop(i / (arr.length - 1), col2));
      const q = new Path2D(); q.arc(x, y, r * 1.08, 0, 2 * Math.PI); c.strokeStyle = g; c.lineWidth = r * 0.3; strokeP(c, q);
    } else if (p.fx === 'electric') {
      const seed = Math.floor(t * 14);
      for (let k = 0; k < 6; k++) {
        const ang = ((k * 1.047 + seed * 0.7) % 6.283), pth = new Path2D();
        pth.moveTo(x + Math.cos(ang) * r, y + Math.sin(ang) * r);
        for (let s = 1; s <= 4; s++) {
          const rad = r * (1 + s * 0.2), off = Math.sin(seed * 12.9 + k * 7.1 + s * 3.7) * 0.28;
          pth.lineTo(x + Math.cos(ang + off) * rad, y + Math.sin(ang + off) * rad);
        }
        c.strokeStyle = 'rgba(0,200,255,.45)'; c.lineWidth = 3; c.lineJoin = 'round'; strokeP(c, pth);
        c.strokeStyle = '#e8ffff'; c.lineWidth = 1.1; strokeP(c, pth);
      }
    }
  }

  function darker(col, k) { return mix(toRGB(col), -k); }
  function drawHat(c, a, id, col) {
    const r = a.r, x = a.x, y = a.y, OL = 'rgba(0,0,0,.6)';
    const D = (p, f, s, lw) => { if (f) { c.fillStyle = f; fillP(c, p); } if (s) { c.strokeStyle = s; c.lineWidth = lw || 1.1; c.lineJoin = 'round'; strokeP(c, p); } };
    const rr = (px, py, w, h, rad) => { const p = new Path2D(); p.roundRect(px, py, w, h, rad); return p; };
    const dome = (cy, rad) => { const p = new Path2D(); p.moveTo(x - rad, cy); p.arc(x, cy, rad, Math.PI, 2 * Math.PI); p.closePath(); return p; };
    switch (id) {
      case 'beanie': D(dome(y - r * 0.5, r * 1.0), col, OL); D(rr(x - r * 1.06, y - r * 0.68, r * 2.12, r * 0.38, r * 0.14), mix(toRGB(col), 0.25), OL); D(zkCirc(x, y - r * 1.55, r * 0.27), '#ffffff', OL); break;
      case 'cap': { D(dome(y - r * 0.45, r * 0.95), col, OL); const v = new Path2D(); v.ellipse(x, y - r * 0.45, r * 1.2, r * 0.32, 0, 0, Math.PI); D(v, darker(col, 0.3), OL); D(zkCirc(x, y - r * 1.4, r * 0.1), darker(col, 0.3), OL); break; }
      case 'tophat': { const br = new Path2D(); br.ellipse(x, y - r * 0.7, r * 1.35, r * 0.32, 0, 0, 2 * Math.PI); D(br, '#1d1d1d', OL); D(rr(x - r * 0.72, y - r * 1.95, r * 1.44, r * 1.3, r * 0.08), '#1d1d1d', OL); D(rr(x - r * 0.72, y - r * 1.0, r * 1.44, r * 0.26, 0), col, OL); break; }
      case 'crown': { const p = new Path2D(); p.moveTo(x - r * 0.9, y - r * 0.6); p.lineTo(x - r * 0.9, y - r * 1.5); p.lineTo(x - r * 0.45, y - r * 1.05); p.lineTo(x, y - r * 1.7); p.lineTo(x + r * 0.45, y - r * 1.05); p.lineTo(x + r * 0.9, y - r * 1.5); p.lineTo(x + r * 0.9, y - r * 0.6); p.closePath(); D(p, '#ffd23f', '#8a5a00', 1.3); [-0.9, 0, 0.9].forEach((k) => D(zkCirc(x + k * r, y - r * (k === 0 ? 1.7 : 1.5), r * 0.11), '#e53935', null)); D(zkCirc(x, y - r * 0.85, r * 0.12), '#42a5f5', null); break; }
      case 'santa': { const p = new Path2D(); p.moveTo(x - r * 1.0, y - r * 0.5); p.quadraticCurveTo(x - r * 0.6, y - r * 1.9, x + r * 0.75, y - r * 1.55); p.lineTo(x + r * 1.0, y - r * 0.5); p.closePath(); D(p, '#d32f2f', OL); D(rr(x - r * 1.08, y - r * 0.72, r * 2.16, r * 0.4, r * 0.2), '#ffffff', OL); D(zkCirc(x + r * 0.78, y - r * 1.55, r * 0.26), '#ffffff', OL); break; }
      case 'elf': { const p = new Path2D(); p.moveTo(x - r * 1.0, y - r * 0.5); p.lineTo(x - r * 0.2, y - r * 2.05); p.lineTo(x + r * 1.0, y - r * 0.5); p.closePath(); D(p, '#2e9e4a', OL); D(rr(x - r * 1.04, y - r * 0.72, r * 2.08, r * 0.3, r * 0.1), '#ffd23f', OL); D(zkCirc(x - r * 0.2, y - r * 2.05, r * 0.2), '#ffd23f', OL); break; }
      case 'antlers': for (const s of [-1, 1]) { const p = new Path2D(); p.moveTo(x + s * r * 0.55, y - r * 0.85); p.lineTo(x + s * r * 1.0, y - r * 1.6); p.moveTo(x + s * r * 0.8, y - r * 1.25); p.lineTo(x + s * r * 1.45, y - r * 1.35); p.moveTo(x + s * r * 0.95, y - r * 1.5); p.lineTo(x + s * r * 0.8, y - r * 2.0); c.lineCap = 'round'; c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = r * 0.36; strokeP(c, p); c.strokeStyle = '#8d5a2b'; c.lineWidth = r * 0.24; strokeP(c, p); } break;
      case 'catears': for (const s of [-1, 1]) { const p = new Path2D(); p.moveTo(x + s * r * 0.15, y - r * 0.9); p.lineTo(x + s * r * 0.55, y - r * 1.75); p.lineTo(x + s * r * 1.0, y - r * 0.75); p.closePath(); D(p, col, OL); const q = new Path2D(); q.moveTo(x + s * r * 0.35, y - r * 0.9); q.lineTo(x + s * r * 0.58, y - r * 1.4); q.lineTo(x + s * r * 0.82, y - r * 0.85); q.closePath(); D(q, '#ffb3c7', null); } break;
      case 'bunny': for (const s of [-1, 1]) { const p = new Path2D(); p.ellipse(x + s * r * 0.45, y - r * 1.6, r * 0.28, r * 0.9, s * 0.18, 0, 2 * Math.PI); D(p, col, OL); const q = new Path2D(); q.ellipse(x + s * r * 0.45, y - r * 1.6, r * 0.14, r * 0.65, s * 0.18, 0, 2 * Math.PI); D(q, '#ffb3c7', null); } break;
      case 'ahoge': { const p = new Path2D(); p.moveTo(x, y - r * 0.95); p.bezierCurveTo(x - r * 0.2, y - r * 1.6, x + r * 0.7, y - r * 1.9, x + r * 0.45, y - r * 1.45); p.bezierCurveTo(x + r * 0.3, y - r * 1.2, x + r * 0.05, y - r * 1.4, x + r * 0.25, y - r * 1.55); c.lineCap = 'round'; c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = r * 0.3; strokeP(c, p); c.strokeStyle = col; c.lineWidth = r * 0.18; strokeP(c, p); break; }
    }
  }
  function drawGlasses(c, a, id, col) {
    const r = a.r, x = a.x, y = a.y, gy = y - r * 0.05, gx = r * 0.42, gr = r * 0.32;
    const D = (p, f, s, lw) => { if (f) { c.fillStyle = f; fillP(c, p); } if (s) { c.strokeStyle = s; c.lineWidth = lw || 1.4; c.lineJoin = 'round'; strokeP(c, p); } };
    const bridge = () => { const b = new Path2D(); b.moveTo(x - gx + gr * 0.9, gy); b.lineTo(x + gx - gr * 0.9, gy); c.lineCap = 'round'; c.strokeStyle = col; c.lineWidth = 1.5; strokeP(c, b); };
    const two = (mk) => { for (const s of [-1, 1]) mk(x + s * gx, s); };
    switch (id) {
      case 'round': two((cx) => D(zkCirc(cx, gy, gr), 'rgba(255,255,255,.25)', col, 1.6)); bridge(); break;
      case 'square': two((cx) => { const p = new Path2D(); p.roundRect(cx - gr, gy - gr * 0.8, gr * 2, gr * 1.6, gr * 0.3); D(p, 'rgba(255,255,255,.25)', col, 1.6); }); bridge(); break;
      case 'sun': two((cx) => { const p = new Path2D(); p.roundRect(cx - gr, gy - gr * 0.8, gr * 2, gr * 1.6, gr * 0.3); D(p, col, col, 1.2); D(zkLineP(cx - gr * 0.5, gy - gr * 0.4, cx - gr * 0.1, gy - gr * 0.5), null, 'rgba(255,255,255,.5)', 1.2); }); bridge(); break;
      case 'aviator': two((cx, s) => { const p = new Path2D(); p.moveTo(cx - gr, gy - gr * 0.7); p.lineTo(cx + gr, gy - gr * 0.7); p.quadraticCurveTo(cx + gr, gy + gr * 1.1, cx, gy + gr * 1.1); p.quadraticCurveTo(cx - gr, gy + gr * 1.1, cx - gr, gy - gr * 0.7); const g = c.createLinearGradient(0, gy - gr, 0, gy + gr); g.addColorStop(0, 'rgba(30,30,30,.85)'); g.addColorStop(1, 'rgba(120,120,120,.45)'); D(p, g, '#d8b24a', 1.5); }); bridge(); break;
      case 'xmas-star': two((cx) => D(zkStar(cx, gy, gr * 1.3, gr * 0.6, 5), 'rgba(210,30,40,.6)', '#ffd23f', 1.5)); bridge(); break;
      case 'xmas-snow': two((cx, s) => { D(zkCirc(cx, gy, gr), s < 0 ? 'rgba(210,30,40,.6)' : 'rgba(40,160,70,.6)', '#ffffff', 1.8); c.fillStyle = '#fff'; fillP(c, zkCirc(cx - gr * 0.3, gy - gr * 0.3, gr * 0.12)); fillP(c, zkCirc(cx + gr * 0.25, gy + gr * 0.2, gr * 0.09)); }); bridge(); break;
      case 'anime-heart': two((cx) => { D(zkHeart(cx, gy + gr * 0.1, gr * 1.15), 'rgba(255,120,170,.5)', col, 1.6); c.fillStyle = 'rgba(255,255,255,.9)'; fillP(c, zkCirc(cx - gr * 0.35, gy - gr * 0.3, gr * 0.15)); }); bridge(); break;
      case 'anime-kawaii': two((cx) => { D(zkCirc(cx, gy, gr * 1.2), 'rgba(255,255,255,.2)', col, 2); c.fillStyle = '#fff'; fillP(c, zkCirc(cx - gr * 0.4, gy - gr * 0.4, gr * 0.28)); fillP(c, zkCirc(cx + gr * 0.35, gy + gr * 0.35, gr * 0.14)); }); bridge(); break;
    }
  }
  function zkLineP(x0, y0, x1, y1) { const p = new Path2D(); p.moveTo(x0, y0); p.lineTo(x1, y1); return p; }

  function drawText(ctx, a, p) {
    if (!p.text) return;
    const chars = [...p.text], n = chars.length, t = performance.now() / 1000, fam = fontFamily();
    const size = a.r * 1.1 * (p.textSize / 100) * (n > 2 ? 2 / n : n === 2 ? 0.85 : 1);
    ctx.font = 'bold ' + size + 'px ' + (fam || 'Arial, sans-serif');
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    const ws = chars.map((c) => ctx.measureText(c).width), tot = ws.reduce((q, c) => q + c, 0);
    let cx = a.x - tot / 2;
    if (p.textAnim === 'pulse') { const k = 1 + 0.18 * Math.sin(t * 5); ctx.translate(a.x, a.y); ctx.scale(k, k); ctx.translate(-a.x, -a.y); }
    if (p.textAnim === 'spin') { ctx.translate(a.x, a.y); ctx.rotate(t * 3); ctx.translate(-a.x, -a.y); }
    ctx.lineWidth = size * 0.1; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineJoin = 'round';
    chars.forEach((ch, i) => {
      let dy = 0; ctx.globalAlpha = 1; ctx.fillStyle = p.textColor;
      if (p.textAnim === 'wave') dy = Math.sin(t * 6 + i * 1.1) * a.r * 0.18;
      if (p.textAnim === 'rainbow') ctx.fillStyle = 'hsl(' + ((t * 140 + i * 55) % 360) + ',90%,60%)';
      if (p.textAnim === 'blink') ctx.globalAlpha = 0.55 + 0.45 * Math.sin(t * 6);
      ctx.strokeText(ch, cx, a.y + dy + size * 0.05);
      O.fillText.call(ctx, ch, cx, a.y + dy + size * 0.05);
      cx += ws[i];
    });
  }

  function fillPlayer(ctx, a, args) {
    const w = Wm(a.m, a.x, a.y);
    const d = { x: w.x, y: w.y, s: w.s, rr: a.r * w.s, mine: false };
    F.cur.push(d); S.player++; F.afterBg = false;
    d.mine = mineCheck(d);
    F.last = d; F.pend = d.mine ? 'mine' : 'player';
    if (!d.mine) return O.fill.apply(ctx, args);
    S.mine++;
    sampleTeam(ctx);
    const p = C.player;
    if (!p.enabled) return O.fill.apply(ctx, args);
    const t = performance.now() / 1000;
    if (p.enabled) {
      if (p.shadow > 0) dropShadow(ctx, a, p.shadow / 30, p.shadowColor);
      if (p.fx !== 'none') withLocal(ctx, a, () => fxUnder(ctx, a, p, t));
    }
    O.fill.apply(ctx, args);
    withLocal(ctx, a, () => {
      if (p.enabled) {
        if (p.mode === 'image' && IMG.player) {
          ctx.save();
          const cl = new Path2D(); cl.arc(a.x, a.y, a.r, 0, 2 * Math.PI); ctx.clip(cl);
          O.drawImage.call(ctx, IMG.player, a.x - a.r, a.y - a.r, 2 * a.r, 2 * a.r);
          ctx.restore();
        }
        if (p.relief) relief(ctx, a);
        if (p.fx !== 'none') fxOver(ctx, a, p, t);
        if (p.mode === 'text') { ctx.save(); try { drawText(ctx, a, p); } finally { ctx.restore(); } }
        if (p.glasses !== 'none') drawGlasses(ctx, a, p.glasses, p.glassesColor);
        if (p.hat !== 'none') drawHat(ctx, a, p.hat, p.hatColor);
      }
    });
  }

  /* ================= PORTERIAS ================= */
  function recordSeg() {
    const now = performance.now();
    SEG.set(P.fx.toFixed(0) + ',' + P.fy.toFixed(0) + ',' + P.lx.toFixed(0) + ',' + P.ly.toFixed(0), { x0: P.fx, y0: P.fy, x1: P.lx, y1: P.ly, t: now });
    if (SEG.size > 600) for (const [k, g] of SEG) if (now - g.t > 2000) SEG.delete(k);
  }
  function goalDepth(vert, base, lo, hi, s, now) {
    let best = 0;
    for (const g of SEG.values()) {
      if (now - g.t > 2000) continue;
      for (const e of [[g.x0, g.y0, g.x1, g.y1], [g.x1, g.y1, g.x0, g.y0]]) {
        const u0 = vert ? e[0] : e[1], v0 = vert ? e[1] : e[0], u1 = vert ? e[2] : e[3], v1 = vert ? e[3] : e[2];
        if (Math.abs(u0 - base) > 2.5 || (Math.abs(v0 - lo) > 2.5 && Math.abs(v0 - hi) > 2.5)) continue;
        if (Math.abs(v1 - v0) > 1.5 || (u1 - u0) * s <= 0) continue;
        const L = Math.abs(u1 - u0);
        if (L >= 6 && L <= 200 && L > best) best = L;
      }
    }
    return best;
  }
  function pairUp(list, vert) {
    const groups = new Map(), out = [];
    for (const p of list) { const k = (vert ? p.x : p.y).toFixed(0); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(p); }
    for (const arr of groups.values()) {
      let best = null, bs = 1e9;
      for (let i = 0; i < arr.length; i++) for (let j = i + 1; j < arr.length; j++) {
        const va = vert ? arr[i].y : arr[i].x, vb = vert ? arr[j].y : arr[j].x, w = Math.abs(va - vb);
        if (w < 40 || w > 400) continue;
        const score = Math.abs(va + vb) * 4 + w;
        if (score < bs) { bs = score; best = { a: arr[i], b: arr[j], vert }; }
      }
      if (best) out.push(best);
    }
    return out;
  }
  function computePairs(now) {
    const list = [...POSTS.values()].filter((p) => now - p.t < 2000);
    const V = pairUp(list, true), H = pairUp(list, false);
    const wd = (arr) => arr.length ? Math.min(...arr.map((q) => Math.abs(q.vert ? q.a.y - q.b.y : q.a.x - q.b.x))) : 1e9;
    const cand = wd(V) <= wd(H) ? V : H;          /* todas las porterias comparten eje */
    const bySide = new Map();                     /* y solo una por lado: ignora discos del fondo y banderas */
    for (const q of cand) {
      const base = q.vert ? q.a.x : q.a.y, side = base < 0 ? -1 : 1;
      const lo = q.vert ? Math.min(q.a.y, q.b.y) : Math.min(q.a.x, q.b.x), hi = q.vert ? Math.max(q.a.y, q.b.y) : Math.max(q.a.x, q.b.x);
      const real = goalDepth(q.vert, base, lo, hi, side, now);
      const score = (real > 0 ? 0 : 1000) + Math.abs(q.vert ? q.a.y + q.b.y : q.a.x + q.b.x) * 4 + (hi - lo);
      const cur = bySide.get(side);
      if (!cur || score < cur.score) bySide.set(side, { q, score });
    }
    const out = [...bySide.values()].map((v) => v.q);
    S.goalPairs = out.length;
    return out;
  }

  function fillPost(ctx, a, args) {
    S.post++; F.pend = 'post';
    const g = C.goals;
    if (g.style === 'normal' && !g.useColor) return O.fill.apply(ctx, args);
    const w = Wm(a.m, a.x, a.y), x = a.x, y = a.y, r = a.r, now = performance.now();
    const key = x.toFixed(1) + '|' + y.toFixed(1);
    POSTS.set(key, { x, y, t: now, k: key });
    let rgb = toRGB(g.useColor ? g.color : (typeof ctx.fillStyle === 'string' ? ctx.fillStyle : '#ffffff'));
    ctx.save();
    try {
      ctx.setTransform(a.m);
      if (g.net && g.style !== 'normal') {
        if (F.pairsF !== FRAME || F.pairsN !== POSTS.size) { F.pairs = computePairs(now); F.pairsF = FRAME; F.pairsN = POSTS.size; }
        const pr = F.pairs.find((q) => q.a.k === key || q.b.k === key);
        if (pr && !F.used.has(pr.a.k)) { F.used.add(pr.a.k); drawNet(ctx, a, g, rgb, pr); }   /* una red por porteria y frame */
      }
      if (g.style === '3d' || g.style === 'gold' || g.style === 'metal') {
        if (g.style === '3d' && !g.useColor) rgb = [246, 246, 246];
        if (g.style === 'gold') rgb = [255, 196, 52];
        if (g.style === 'metal') rgb = [170, 178, 190];
        const gr = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.05);
        gr.addColorStop(0, mix(rgb, 0.75)); gr.addColorStop(0.5, mix(rgb, 0)); gr.addColorStop(1, mix(rgb, -0.45));
        ctx.fillStyle = gr; ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 6 * w.s; ctx.shadowOffsetY = 3 * w.s;
        O.fill.apply(ctx, args);
        ctx.shadowColor = 'transparent';
        const sp = new Path2D(); sp.arc(x - r * 0.35, y - r * 0.4, r * 0.28, 0, 2 * Math.PI);
        ctx.fillStyle = 'rgba(255,255,255,.65)'; fillP(ctx, sp);
      } else if (g.style === 'neon') {
        ctx.fillStyle = mix(rgb, -0.7); O.fill.apply(ctx, args);
        const ring = new Path2D(); ring.arc(x, y, r * 0.95, 0, 2 * Math.PI);
        ctx.strokeStyle = mix(rgb, 0.2); ctx.shadowColor = mix(rgb, 0.2); ctx.shadowBlur = 14 * w.s; ctx.lineWidth = 2.5;
        strokeP(ctx, ring); strokeP(ctx, ring);
      } else {
        ctx.fillStyle = g.useColor ? g.color : ctx.fillStyle; O.fill.apply(ctx, args);
      }
    } finally { ctx.restore(); }
  }

  function drawNet(ctx, a, g, rgb, pr) {
    const vert = pr.vert;
    const lo = vert ? Math.min(pr.a.y, pr.b.y) : Math.min(pr.a.x, pr.b.x), hi = vert ? Math.max(pr.a.y, pr.b.y) : Math.max(pr.a.x, pr.b.x);
    const base = vert ? pr.a.x : pr.a.y, s = base < 0 ? -1 : 1, neon = g.style === 'neon';
    const real = goalDepth(vert, base, lo, hi, s, performance.now());          /* profundidad medida del propio mapa */
    const d = real > 0 ? real * (g.size / 100) : Math.max(12, Math.min(90, (hi - lo) * 0.25 * (g.size / 100)));
    S.goalDepth = Math.round(d);
    const k3 = (neon ? 0.04 : real > 0 ? 0.1 : 0.25) * d, sc = Math.hypot(a.m.a, a.m.b);
    const key = [vert, lo.toFixed(1), hi.toFixed(1), base.toFixed(1), d.toFixed(1), k3.toFixed(1)].join('|');
    let G = NETC.get(key);
    if (!G) {
      if (NETC.size > 12) NETC.clear();
      const pt = (u, v) => {
        const l0 = lo + k3 * v, l1 = hi - k3 * v, along = l0 + (l1 - l0) * u;
        return vert ? [base + s * d * v, along] : [along, base + s * d * v];
      };
      const quad = (u0, u1, v0, v1) => { const q = new Path2D(); q.moveTo(...pt(u0, v0)); q.lineTo(...pt(u1, v0)); q.lineTo(...pt(u1, v1)); q.lineTo(...pt(u0, v1)); q.closePath(); return q; };
      const cols = Math.max(8, Math.min(28, Math.round((hi - lo) / 5))), rows = Math.max(4, Math.round(d / 4));
      const mesh = new Path2D(), sides = new Path2D(), sup = new Path2D(), back = new Path2D(), bar = new Path2D();
      for (let i = 0; i <= cols; i++) { mesh.moveTo(...pt(i / cols, 0)); mesh.lineTo(...pt(i / cols, 1)); }
      for (let j = 1; j <= rows; j++) { mesh.moveTo(...pt(0, j / rows)); mesh.lineTo(...pt(1, j / rows)); }
      sides.moveTo(...pt(0, 0)); sides.lineTo(...pt(0, 1)); sides.moveTo(...pt(1, 0)); sides.lineTo(...pt(1, 1));
      back.moveTo(...pt(0, 1)); back.lineTo(...pt(1, 1));
      for (const u of [0, 1]) {                        /* patas diagonales hacia fuera, como en la referencia */
        const q = pt(u, 1), dir = u === 0 ? -1 : 1;
        sup.moveTo(q[0], q[1]);
        sup.lineTo(...(vert ? [q[0] + s * d * 0.5, q[1] + dir * d * 0.55] : [q[0] + dir * d * 0.55, q[1] + s * d * 0.5]));
      }
      bar.moveTo(...(vert ? [base, lo] : [lo, base])); bar.lineTo(...(vert ? [base, hi] : [hi, base]));
      G = { tr: quad(0, 1, 0, 1), mesh, sides, sup, back, bar };
      NETC.set(key, G);
    }
    const barCol = g.style === 'gold' ? '#ffd24a' : g.style === 'metal' ? '#dfe4ec' : neon ? mix(rgb, 0.3) : '#f7f7f7';
    const edgeCol = g.style === 'gold' ? '#e0a800' : g.style === 'metal' ? '#9aa3ad' : neon ? barCol : mix(rgb, 0.1);
    const meshCol = g.style === 'gold' ? 'rgba(255,210,74,.55)' : neon ? mix(rgb, 0.2) : 'rgba(225,225,225,.6)';
    const bw = Math.max(5, a.r * 1.15);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.save(); ctx.translate(s * 1.5, 3.5); ctx.fillStyle = 'rgba(0,0,0,.26)'; fillP(ctx, G.tr); ctx.restore();   /* sombra en el suelo */
    const gr = vert ? ctx.createLinearGradient(base, 0, base + s * d, 0) : ctx.createLinearGradient(0, base, 0, base + s * d);
    gr.addColorStop(0, 'rgba(90,90,90,.10)'); gr.addColorStop(1, 'rgba(40,40,40,.42)');
    ctx.fillStyle = gr; fillP(ctx, G.tr);
    ctx.strokeStyle = meshCol; ctx.lineWidth = 0.65; strokeP(ctx, G.mesh);
    if (neon) { ctx.shadowColor = barCol; ctx.shadowBlur = 6 * sc; }
    ctx.strokeStyle = edgeCol; ctx.lineWidth = 1.8; strokeP(ctx, G.sides);                                  /* aristas laterales con el color del equipo */
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 3.4; strokeP(ctx, G.sup); ctx.lineWidth = 3; strokeP(ctx, G.back);   /* patas y barra trasera */
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 0.9; strokeP(ctx, G.back);
    ctx.save(); ctx.translate(s * 1.2, 2); ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = bw + 2; strokeP(ctx, G.bar); ctx.restore();  /* barra frontal */
    ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = bw + 2; strokeP(ctx, G.bar);
    if (neon) { ctx.shadowColor = barCol; ctx.shadowBlur = 8 * sc; }
    ctx.strokeStyle = barCol; ctx.lineWidth = bw; strokeP(ctx, G.bar);
    ctx.shadowColor = 'transparent';
    ctx.save(); ctx.translate(vert ? -s * bw * 0.18 : 0, vert ? 0 : -s * bw * 0.18); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = bw * 0.28; strokeP(ctx, G.bar); ctx.restore();
  }

  /* ================= CAMPO ================= */
  function fillPitch(ctx) {
    const m = P.m, bw = P.x1 - P.x0, bh = P.y1 - P.y0;
    if (bw <= 0 || bh <= 0 || bw > 5000) return false;     /* el exterior es enorme: se deja igual */
    S.pitch++;
    const f = C.field, x = P.x0, y = P.y0;
    ctx.save();
    try {
      O.clip.call(ctx);
      ctx.setTransform(m);
      if (f.grass === 'image' && IMG.grass) {
        const i = IMG.grass, s = Math.max(bw / i.width, bh / i.height), iw = i.width * s, ih = i.height * s;
        O.drawImage.call(ctx, i, x + (bw - iw) / 2, y + (bh - ih) / 2, iw, ih);
      } else if (f.grass === 'real' && TEX.grass) {
        const pat = ctx.createPattern(TEX.grass, 'repeat');
        pat.setTransform(new DOMMatrix().scale(0.7));
        ctx.fillStyle = pat; O.fillRect.call(ctx, x, y, bw, bh);
        const n = 14, mm = Math.max(6, Math.round(n * bh / bw));
        ctx.fillStyle = 'rgba(0,0,0,.16)';
        for (let i = 1; i < n; i += 2) O.fillRect.call(ctx, x + i * bw / n, y, bw / n + 0.5, bh);
        ctx.fillStyle = 'rgba(255,255,255,.04)';
        for (let i = 0; i < n; i += 2) O.fillRect.call(ctx, x + i * bw / n, y, bw / n + 0.5, bh);
        const vg = ctx.createRadialGradient(x + bw / 2, y + bh / 2, Math.min(bw, bh) * 0.25, x + bw / 2, y + bh / 2, Math.max(bw, bh) * 0.62);
        vg.addColorStop(0, 'rgba(255,255,255,.06)'); vg.addColorStop(1, 'rgba(0,20,0,.32)');
        ctx.fillStyle = vg; O.fillRect.call(ctx, x, y, bw, bh);
        void mm;
      } else {
        ctx.fillStyle = f.colorA; O.fillRect.call(ctx, x, y, bw, bh);
        ctx.fillStyle = f.colorB;
        const n = 14, mm = Math.max(6, Math.round(n * bh / bw));
        if (f.stripes === 'vertical') for (let i = 1; i < n; i += 2) O.fillRect.call(ctx, x + i * bw / n, y, bw / n + 0.5, bh);
        else if (f.stripes === 'horizontal') for (let i = 1; i < mm; i += 2) O.fillRect.call(ctx, x, y + i * bh / mm, bw, bh / mm + 0.5);
        else for (let i = 0; i < n; i++) for (let j = 0; j < mm; j++) if ((i + j) % 2) O.fillRect.call(ctx, x + i * bw / n, y + j * bh / mm, bw / n + 0.5, bh / mm + 0.5);
        const lg = ctx.createLinearGradient(0, y, 0, y + bh);
        lg.addColorStop(0, 'rgba(255,255,255,.06)'); lg.addColorStop(1, 'rgba(0,0,0,.14)');
        ctx.fillStyle = lg; O.fillRect.call(ctx, x, y, bw, bh);
      }
    } finally { ctx.restore(); }
  }
  function hFillRect(x, y, w, h) {
    const ctx = this;
    try {
      if (C && C.enabled && C.field.bgMode !== 'none' && isGame(ctx) && F.bgFrame !== FRAME) {
        const m = ctx.getTransform(), cw = ctx.canvas.width, ch = ctx.canvas.height;
        if (Math.abs(w * m.a) >= cw * 0.98 && Math.abs(h * m.d) >= ch * 0.98) {   /* el exterior: se rellena el lienzo entero */
          F.bgFrame = FRAME;
          ctx.save();
          try {
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            const f = C.field;
            if (f.bgMode === 'image' && IMG.bg) {
              const i = IMG.bg, s = Math.max(cw / i.width, ch / i.height);
              O.drawImage.call(ctx, i, (cw - i.width * s) / 2, (ch - i.height * s) / 2, i.width * s, i.height * s);
            } else if (f.bgMode === 'texture' && TEX['g:' + f.bgTexture + f.bgTexColor]) {
              const pat = ctx.createPattern(TEX['g:' + f.bgTexture + f.bgTexColor], 'repeat');
              ctx.fillStyle = pat; O.fillRect.call(ctx, 0, 0, cw, ch);
            } else { ctx.fillStyle = f.bgColor; O.fillRect.call(ctx, 0, 0, cw, ch); }
          } finally { ctx.restore(); }
          return;
        }
      }
    } catch (e) { fail(e); }
    return O.fillRect.apply(ctx, arguments);
  }

  /* ---------- stroke: grosores, borde, neon, lineas, aro del jugador ---------- */
  function hStroke() {
    const ctx = this, args = arguments;
    if (!C || !C.enabled || !isGame(ctx)) { F.pend = null; return O.stroke.apply(ctx, args); }
    const pend = F.pend; F.pend = null;
    try {
      if (!pend && !lastArc && P.n === 2 && P.m) recordSeg();
      const a = lastArc, I = C.image, lw = ctx.lineWidth;
      if (!pend && a && a.full && a.m && Math.abs(a.r - 25) < 0.6 && Math.abs(ctx.globalAlpha - 0.3) < 0.06) {
        const w = Wm(a.m, a.x, a.y); F.halo = { x: w.x, y: w.y }; F.haloT = performance.now();   /* aro de tu jugador */
      }
      if (pend === 'ball' && C.ball.borderOn) {
        ctx.save(); ctx.strokeStyle = C.ball.borderColor; ctx.lineWidth = lw * I.ballLine * C.ball.borderWidth;
        O.stroke.apply(ctx, args); ctx.restore(); return;
      }
      if (!pend && C.field.lineOn && F.afterBg && typeof ctx.strokeStyle === 'string') {      /* lineas del campo (circulo y linea central) */
        if (F.lineSS === null) F.lineSS = ctx.strokeStyle;
        if (ctx.strokeStyle === F.lineSS) return strokeLines(ctx, args, lw * I.mapLine);
      }
      let m = 1;
      if (pend === 'ball') m = I.ballLine;
      else if (pend === 'mine' || pend === 'player') m = I.chapaLine;
      else if (!pend) m = I.mapLine;
      const neon = pend === 'mine' && C.player.enabled && C.player.neon && F.last;
      if (m === 1 && !neon) return O.stroke.apply(ctx, args);
      if (neon) {
        const t = performance.now() / 1000, c = C.player;
        ctx.save();
        ctx.strokeStyle = c.neonColor; ctx.shadowColor = c.neonColor;
        ctx.shadowBlur = c.neonBlur * (c.pulse ? 1 + 0.5 * Math.sin(t * 4) : 1) * F.last.s;
        ctx.lineWidth = Math.max(lw * m, 3);
        O.stroke.apply(ctx, args); O.stroke.apply(ctx, args);
        ctx.restore();
        return;
      }
      ctx.lineWidth = lw * m;
      try { return O.stroke.apply(ctx, args); } finally { ctx.lineWidth = lw; }
    } catch (e) { fail(e); }
    return O.stroke.apply(ctx, args);
  }
  function strokeLines(ctx, args, lw0) {
    const f = C.field;
    ctx.save();
    try {
      ctx.strokeStyle = f.lineColor; ctx.lineWidth = lw0 * f.lineWidth;
      if (f.lineStyle === 'dashed') ctx.setLineDash([lw0 * 5, lw0 * 3.5]);
      else if (f.lineStyle === 'dotted') { ctx.setLineDash([lw0 * 0.1, lw0 * 2.6]); ctx.lineCap = 'round'; }
      if (f.lineStyle === 'chalk') {
        ctx.globalAlpha = 0.85; O.stroke.apply(ctx, args);
        ctx.globalAlpha = 0.35; ctx.lineWidth = lw0 * f.lineWidth * 1.9; ctx.setLineDash([lw0 * 1.2, lw0 * 0.7]); O.stroke.apply(ctx, args);
      } else O.stroke.apply(ctx, args);
    } finally { ctx.restore(); }
  }

  /* ---------- drawImage: nombres con la fuente elegida ---------- */
  function drawName(ctx, text, dx, dy, dw, dh, fam) {
    ctx.save();
    try {
      ctx.font = (dh * 0.75) + 'px ' + fam;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff'; ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 2;
      O.fillText.call(ctx, text, dx + dw / 2, dy + dh / 2, dw * 1.1);
    } finally { ctx.restore(); }
  }
  function hDraw(img) {
    try {
      if (C && C.enabled && img && arguments.length >= 9 && NAMES.has(img) && isGame(this)) {
        S.names++;
        const fam = fontFamily();
        if (fam) { const a = arguments; drawName(this, NAMES.get(img), a[5], a[6], a[7], a[8], fam); return; }
      }
    } catch (e) {}
    return O.drawImage.apply(this, arguments);
  }

  /* ---------- instalar / quitar hooks ---------- */
  let hooked = false;
  function install() {
    if (hooked) return; hooked = true;
    proto.beginPath = hBegin; proto.moveTo = hMove; proto.lineTo = hLine; proto.arcTo = hArcTo; proto.rect = hRect;
    proto.arc = hArc; proto.fill = hFill; proto.stroke = hStroke; proto.fillRect = hFillRect; proto.drawImage = hDraw;
  }
  function uninstall() {
    if (!hooked) return; hooked = false;
    for (const k of HEAVY) proto[k] = O[k];
    F.pend = null; lastArc = null;
  }
  function needHooks() {
    if (!C || !C.enabled) return false;
    const c = C;
    return c.ball.mode !== 'none' || c.ball.relief || c.ball.borderOn || c.ball.trail || c.ball.glow > 0 ||
      c.player.enabled || c.goals.style !== 'normal' || c.goals.useColor ||
      c.field.grass !== 'none' || c.field.bgMode !== 'none' || c.field.lineOn ||
      !!(c.font.family || c.font.custom) || c.image.mapLine !== 1 || c.image.chapaLine !== 1 || c.image.ballLine !== 1 ||
      c.replay.enabled;
  }

  /* ---------- FPS: limitar o forzar ---------- */
  const raf0 = window.requestAnimationFrame.bind(window), caf0 = window.cancelAnimationFrame.bind(window);
  let rafOn = false, cnt = 0, lastCnt = performance.now(), lastF = 0, lastForce = 0, tid = 1e9;
  const timers = new Map();
  function count() {
    FRAME++; frameT = performance.now();
    cnt++;
    const n = frameT;
    if (n - lastCnt >= 1000) {
      S.fps = Math.round(cnt * 1000 / (n - lastCnt)); cnt = 0; lastCnt = n;
      DS.dataset.zkrFps = S.fps;
      DS.dataset.zkrStats = JSON.stringify(S);
    }
  }
  const ulCh = new MessageChannel(), ulq = []; let ulBusy = false;
  ulCh.port1.onmessage = () => {
    const batch = ulq.splice(0); ulBusy = false;
    const t = performance.now(); lastForce = t;
    for (const [id, cb] of batch) { if (!timers.has(id)) continue; timers.delete(id); count(); try { cb(t); } catch (e) { setTimeout(() => { throw e; }); } }
  };
  function rafWrap(cb) {
    const v = C && C.enabled ? C.video : null, mode = v ? v.fpsMode : 'auto', target = v ? v.fpsTarget : 60;
    if (mode === 'unlimited' || mode === 'force') {
      /* sin limite: el juego dibuja lo mas rapido que da el equipo (no espera al monitor) */
      const id = ++tid;
      timers.set(id, 1); ulq.push([id, cb]);
      if (!ulBusy) { ulBusy = true; ulCh.port2.postMessage(0); }
      return id;
    }
    return raf0(function step(ts) {
      if (mode === 'limit' && ts - lastF < 1000 / target - 1.5) return raf0(step);
      lastF = ts; count();
      return cb(ts);
    });
  }
  function cafWrap(id) {
    if (timers.has(id)) { const h = timers.get(id); if (h !== 1) clearTimeout(h); timers.delete(id); return; }
    return caf0(id);
  }
  function setRaf(on) {
    if (on === rafOn) return; rafOn = on;
    window.requestAnimationFrame = on ? rafWrap : raf0;
    window.cancelAnimationFrame = on ? cafWrap : caf0;
  }
  function sync() {
    const need = needHooks();
    if (need) install(); else uninstall();
    const v = C && C.enabled ? C.video : null;
    setRaf(!!v && (v.fpsMode !== 'auto' || v.fpsCounter || C.extra.debug || need));
  }
})();
