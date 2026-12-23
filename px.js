/* pxnteraApp - interfaz propia: bienvenida, salas, barra superior, panel de accesorios (fondos, colores, tiempo, imagen). Mundo aislado. */
(() => {
  'use strict';
  if (window.__pxUI) return;
  window.__pxUI = true;
  const Bus = window.ZkrBus;
  if (!Bus) return;
  const isTop = window.top === window;
  const T = (a) => (Array.isArray(a) ? (Bus.cfg().lang === 'en' ? a[1] : a[0]) : a);
  const P = () => Bus.cfg().px;
  const mk = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const root = () => document.documentElement;
  const GAMER = '"Orbitron","Russo One","Audiowide","Bahnschrift","Impact","Arial Black",sans-serif';

  /* ---------------- paletas ---------------- */
  const PALETTES = [
    ['mono', ['Blanco y negro', 'Black & white'], '#ffffff', '#8a8a8a'],
    ['red', ['Rojo', 'Red'], '#ff5c5c', '#a30000'], ['blue', ['Azul', 'Blue'], '#5aaaff', '#0b3d91'], ['green', ['Verde', 'Green'], '#4ade80', '#166534'],
    ['purple', ['Morado', 'Purple'], '#c084fc', '#5b21b6'], ['orange', ['Naranja', 'Orange'], '#fb923c', '#9a3412'], ['pink', ['Rosa', 'Pink'], '#f472b6', '#9d174d'],
    ['sunset', ['Atardecer', 'Sunset'], '#ffb347', '#ff3d81'], ['ocean', ['Oc\u00e9ano', 'Ocean'], '#22d3ee', '#2563eb'], ['neon', ['Ne\u00f3n', 'Neon'], '#ff2bd6', '#00e5ff'],
    ['forest', ['Bosque', 'Forest'], '#a3e635', '#0d9488'], ['fire', ['Fuego', 'Fire'], '#ffe14d', '#ff2d2d'], ['galaxy', ['Galaxia', 'Galaxy'], '#a78bfa', '#2563eb']
  ];
  const lum = (hex) => { const n = [1, 3, 5].map((i) => parseInt(hex.substr(i, 2), 16) / 255); return 0.2126 * n[0] + 0.7152 * n[1] + 0.0722 * n[2]; };
  function paletteVars() {
    const p = P();
    let a = p.c1, b = p.c2;
    if (p.palette !== 'custom') { const f = PALETTES.find((x) => x[0] === p.palette) || PALETTES[0]; a = f[2]; b = f[3]; }
    const on = (lum(a) + lum(b)) / 2 > 0.45 ? '#000000' : '#ffffff';
    return { a, b, on };
  }

  /* ---------------- estilo general (negro, cristal, letras blancas) ---------------- */
  const SKIN = `
:root{--px-a:#ffffff;--px-b:#8a8a8a;--px-on:#000000;--px-grad:linear-gradient(135deg,#ffffff,#8a8a8a);--px-font:${GAMER}}
html,body{background:#000!important;color:#fff}
body,body>div:not([id^="px-"]){background-color:transparent!important;background-image:none!important}
.dialog:not(.zk){background:rgba(14,14,17,.76)!important;-webkit-backdrop-filter:blur(18px) saturate(1.2);backdrop-filter:blur(18px) saturate(1.2);border:1px solid rgba(255,255,255,.11)!important;border-radius:22px!important;color:#fff!important;box-shadow:0 24px 80px rgba(0,0,0,.6)!important}
.dialog:not(.zk) h1,.dialog:not(.zk) h2,.dialog:not(.zk) label,.dialog:not(.zk) td,.dialog:not(.zk) th,.dialog:not(.zk) span,.dialog:not(.zk) div,.dialog:not(.zk) p,.dialog:not(.zk) a{color:#fff!important}
.dialog:not(.zk) h1{border-bottom:1px solid rgba(255,255,255,.12)!important;letter-spacing:.05em;text-transform:uppercase;font-size:15px!important}
.dialog:not(.zk) button,.dialog:not(.zk) .button,.dialog:not(.zk) .btn{background:#0b0b0d!important;color:#fff!important;border:1px solid rgba(255,255,255,.16)!important;border-radius:14px!important;box-shadow:none!important;text-transform:uppercase;font-weight:800!important;letter-spacing:.03em;font-size:12px!important}
.dialog:not(.zk) button:hover,.dialog:not(.zk) .btn:hover{background:#1a1a1e!important;border-color:rgba(255,255,255,.35)!important}
.dialog:not(.zk) button[data-hook="ok"],.dialog:not(.zk) button[data-hook="create"]{background:var(--px-grad)!important;color:var(--px-on)!important;border-color:transparent!important}
.dialog:not(.zk) button[data-hook="ok"]:hover,.dialog:not(.zk) button[data-hook="create"]:hover{filter:brightness(1.08)}
.dialog:not(.zk) button:disabled{opacity:.45}
.dialog:not(.zk) input,.dialog:not(.zk) select,.dialog:not(.zk) textarea{background:rgba(255,255,255,.06)!important;color:#fff!important;border:1px solid rgba(255,255,255,.14)!important;border-radius:14px!important;outline:none}
.dialog:not(.zk) input:focus{border-color:var(--px-a)!important}
.dialog:not(.zk) input::placeholder{color:#8d8d94!important}
.dialog:not(.zk) .label-input,.dialog:not(.zk) .inputrow>:first-child{background:transparent!important;color:#fff!important;border-color:transparent!important}
.dialog:not(.zk) table{border-collapse:separate!important;border-spacing:0 6px!important}
.dialog:not(.zk) th{font-size:10px!important;letter-spacing:.12em;text-transform:uppercase;color:#8b8b92!important;font-weight:700!important;border:0!important;background:transparent!important}
.dialog:not(.zk) tbody tr,.dialog:not(.zk) .list>div{background:rgba(255,255,255,.045)!important}
.dialog:not(.zk) tbody tr td:first-child{border-radius:14px 0 0 14px}.dialog:not(.zk) tbody tr td:last-child{border-radius:0 14px 14px 0}
.dialog:not(.zk) tbody tr:hover,.dialog:not(.zk) tr.selected,.dialog:not(.zk) .selected{background:rgba(255,255,255,.11)!important}
.dialog:not(.zk) ::-webkit-scrollbar{width:8px}.dialog:not(.zk) ::-webkit-scrollbar-thumb{background:#34343a;border-radius:4px}
.px-rooms{width:min(820px,calc(100vw - 380px))!important;max-width:none!important;height:min(640px,calc(100vh - 84px))!important;min-height:0!important;max-height:none!important;align-self:flex-start!important;margin:72px auto 0 5vw!important;overflow:hidden!important}
.px-rooms .splitter{flex:1 1 0!important;min-height:0!important}
.px-rooms>h1{display:none!important}
.px-nick{min-width:300px}
.px-title{font:900 italic clamp(30px,4vw,50px)/1 var(--px-font);letter-spacing:-.01em;text-transform:uppercase;background:linear-gradient(180deg,var(--px-a) 12%,var(--px-b));-webkit-background-clip:text;background-clip:text;color:transparent;transform:skewX(-7deg)}
#px-welcome{text-align:center;margin:0 auto 20px;user-select:none;max-width:92vw;pointer-events:none}
#px-welcome .w{font:900 clamp(38px,6.4vw,84px)/1.02 var(--px-font);text-transform:uppercase;letter-spacing:.02em;background:linear-gradient(180deg,var(--px-a) 8%,var(--px-b));-webkit-background-clip:text;background-clip:text;color:transparent;transform:skewX(-8deg);filter:drop-shadow(0 4px 16px rgba(0,0,0,.85)) drop-shadow(0 8px 28px rgba(255,255,255,.12))}
#px-welcome .u{font:800 clamp(24px,4vw,52px)/1.1 var(--px-font);letter-spacing:.03em;margin-top:4px;background:linear-gradient(180deg,var(--px-b),var(--px-a) 140%);-webkit-background-clip:text;background-clip:text;color:transparent;transform:skewX(-8deg);word-break:break-all}
#px-roomtitle{position:fixed;left:5vw;top:12px;z-index:5;pointer-events:none}
#px-orb{position:fixed;right:5vw;top:50%;transform:translateY(-50%);width:min(22vw,250px);aspect-ratio:1;border-radius:50%;background:var(--px-grad);padding:9px;cursor:pointer;display:grid;place-items:center;z-index:6;box-shadow:0 0 70px rgba(255,255,255,.10);transition:transform .2s}
#px-orb:hover{transform:translateY(-50%) scale(1.045)}
#px-orb .in{width:100%;height:100%;border-radius:50%;background:radial-gradient(circle at 50% 35%,#16161a,#050506);display:grid;place-items:center}
#px-orb img{width:64%;height:64%;object-fit:contain;filter:drop-shadow(0 0 18px rgba(255,255,255,.25))}
#px-orb span{position:absolute;bottom:-30px;left:0;right:0;text-align:center;font:800 11px/1 var(--px-font);letter-spacing:.2em;color:#9a9aa2}
#px-top{position:fixed;top:0;left:0;right:0;height:34px;background:#000;z-index:2147482000;display:flex;align-items:center;padding:0 10px;box-sizing:border-box}
#px-top .pill{display:flex;gap:2px;padding:3px;border-radius:999px;background:#0e0e10;border:1px solid #26262b}
#px-top button{all:unset;display:flex;align-items:center;gap:6px;padding:4px 13px;border-radius:999px;font:800 10.5px/1 "Segoe UI",Arial,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#c9c9cf;cursor:pointer}
#px-top button:hover{color:#fff}
#px-top button.on{background:#fff;color:#000}
#px-top svg{width:13px;height:13px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
#px-bg{position:fixed;inset:0;z-index:-1;overflow:hidden;pointer-events:none;background:#000}
#px-bg .l{position:absolute;inset:-30px;background-position:center;background-repeat:no-repeat}
#px-bg video{position:absolute;inset:-30px;width:calc(100% + 60px);height:calc(100% + 60px)}
#px-bg .dim{position:absolute;inset:0;background:#000}
#px-wx{position:fixed;inset:0;width:100vw;height:100vh;z-index:2147480000;pointer-events:none}
`;
  let skinEl = null;
  function injectSkin() {
    if (!skinEl) { skinEl = mk('style'); skinEl.id = 'px-skin'; }
    if (!skinEl.isConnected) root().appendChild(skinEl);
    skinEl.textContent = SKIN;
    if (!document.getElementById('px-font')) {
      const l = mk('link'); l.id = 'px-font'; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Orbitron:wght@700;900&family=Russo+One&display=swap';
      root().appendChild(l);
    }
  }
  function applyPalette() {
    const v = paletteVars(), r = root().style;
    r.setProperty('--px-a', v.a); r.setProperty('--px-b', v.b); r.setProperty('--px-on', v.on);
    r.setProperty('--px-grad', `linear-gradient(135deg,${v.a},${v.b})`);
  }

  /* ---------------- fondo ---------------- */
  let BG = null, bgUrl = null, layer = null;
  const hasBigFrame = () => [...document.querySelectorAll('iframe')].some((f) => { const r = f.getBoundingClientRect(); return r.width > innerWidth * 0.7 && r.height > innerHeight * 0.6; });
  const gameIn = (d) => !!d.querySelector('.game-view') || [...d.querySelectorAll('canvas')].some((c) => c.id !== 'px-wx' && c.width >= 300 && c.height >= 200);
  const inGame = () => gameIn(document) || [...document.querySelectorAll('iframe')].some((f) => { try { return !!f.contentDocument && gameIn(f.contentDocument); } catch (e) { return false; } });
  const PRESETS = [
    ['black', ['Negro', 'Black'], '#000'],
    ['waves', ['Ondas', 'Waves'], 'radial-gradient(900px 560px at 85% 15%,rgba(255,255,255,.13),transparent 62%),radial-gradient(800px 600px at 8% 95%,rgba(255,255,255,.09),transparent 60%),linear-gradient(160deg,#050505,#17171c 50%,#050505)'],
    ['aurora', ['Aurora', 'Aurora'], 'radial-gradient(700px 500px at 20% 20%,color-mix(in srgb,var(--px-a) 38%,transparent),transparent 65%),radial-gradient(760px 560px at 85% 80%,color-mix(in srgb,var(--px-b) 42%,transparent),transparent 65%),#030304'],
    ['carbon', ['Carbono', 'Carbon'], 'repeating-linear-gradient(45deg,#0a0a0c 0 7px,#131316 7px 14px)'],
    ['grid', ['Cuadr\u00edcula', 'Grid'], 'linear-gradient(rgba(255,255,255,.06) 1px,transparent 1px) 0 0/44px 44px,linear-gradient(90deg,rgba(255,255,255,.06) 1px,transparent 1px) 0 0/44px 44px,#050506']
  ];
  function applyBg() {
    const need = !hasBigFrame() && !inGame();
    if (!need) { if (layer) layer.style.display = 'none'; return; }
    if (!document.body) return;
    if (!layer || !layer.isConnected) { layer = mk('div'); layer.id = 'px-bg'; document.body.insertBefore(layer, document.body.firstChild); layer.dataset.k = ''; }
    layer.style.display = '';
    const p = P(), key = [p.bgHas && BG ? BG.name + (BG.data || '').length : p.bgPreset, p.bgFit, p.bgDim, p.bgBlur, p.palette, p.c1, p.c2].join('|');
    if (layer.dataset.k === key) return;
    layer.dataset.k = key; layer.textContent = '';
    const blur = p.bgBlur ? `blur(${p.bgBlur}px)` : '';
    if (p.bgHas && BG && BG.data) {
      if (bgUrl) { URL.revokeObjectURL(bgUrl); bgUrl = null; }
      fetch(BG.data).then((r) => r.blob()).then((b) => {
        bgUrl = URL.createObjectURL(b);
        if (BG.kind === 'video') {
          const v = mk('video'); v.src = bgUrl; v.autoplay = true; v.muted = true; v.loop = true; v.playsInline = true; v.style.objectFit = p.bgFit === 'contain' ? 'contain' : p.bgFit === 'stretch' ? 'fill' : 'cover'; v.style.filter = blur; layer.prepend(v); v.play().catch(() => {});
        } else {
          const d = mk('div', 'l'); d.style.backgroundImage = `url(${bgUrl})`; d.style.backgroundSize = p.bgFit === 'contain' ? 'contain' : p.bgFit === 'stretch' ? '100% 100%' : 'cover'; d.style.filter = blur; layer.prepend(d);
        }
      }).catch(() => {});
    } else {
      const pr = PRESETS.find((x) => x[0] === p.bgPreset) || PRESETS[0];
      const d = mk('div', 'l'); d.style.background = pr[2]; d.style.filter = blur; layer.appendChild(d);
    }
    const dim = mk('div', 'dim'); dim.style.opacity = String((p.bgHas && BG ? p.bgDim : Math.min(p.bgDim, 0)) / 100); layer.appendChild(dim);
  }
  function loadBg(cb) {
    try { chrome.storage.local.get('pxBg', (r) => { BG = r && r.pxBg || null; cb && cb(); }); } catch (e) { cb && cb(); }
  }

  /* ---------------- tiempo ---------------- */
  const WEATHER = [['none', ['Ninguno', 'None'], '\u2205'], ['sunny', ['Soleado', 'Sunny'], '\u2600'], ['snow', ['Nevado', 'Snowy'], '\u2744'], ['rain', ['Lluvia', 'Rain'], '\u2602'],
    ['storm', ['Tormenta', 'Storm'], '\u26a1'], ['fog', ['Niebla', 'Fog'], '\u2601'], ['stars', ['Estrellas', 'Stars'], '\u2726']];
  let wx = null, wctx = null, wst = null, wraf = 0, wkey = '';
  function wxStop() { if (wraf) cancelAnimationFrame(wraf); wraf = 0; if (wx) { wx.remove(); wx = null; } wst = null; wkey = ''; }
  function applyWeather() {
    const p = P(), style = p.weather;
    const show = style !== 'none' && !hasBigFrame() && (!inGame() || p.wInGame);
    if (!show) { wxStop(); return; }
    const key = style + '|' + p.wIntensity;
    if (wx && wx.isConnected && wkey === key) return;
    wxStop(); wkey = key;
    wx = mk('canvas'); wx.id = 'px-wx'; wx.width = innerWidth; wx.height = innerHeight; root().appendChild(wx); wctx = wx.getContext('2d');
    const W = () => wx.width, H = () => wx.height, I = p.wIntensity / 100, R = Math.random;
    const mkP = (n, f) => Array.from({ length: n }, f);
    if (style === 'snow') wst = mkP(Math.round(50 + I * 230), () => ({ x: R() * W(), y: R() * H(), r: 1 + R() * 3.2, vy: 0.5 + R() * 1.6, ph: R() * 6.28 }));
    else if (style === 'rain' || style === 'storm') wst = mkP(Math.round((60 + I * 300) * (style === 'storm' ? 1.5 : 1)), () => ({ x: R() * (W() + 200), y: R() * H(), l: 10 + R() * 18, vy: 12 + R() * 12 }));
    else if (style === 'fog') wst = mkP(7, (_, i) => ({ x: R() * W(), y: R() * H(), r: Math.max(W(), H()) * (0.25 + R() * 0.25), vx: (R() < 0.5 ? -1 : 1) * (0.08 + R() * 0.25) }));
    else if (style === 'stars') wst = { s: mkP(Math.round(50 + I * 160), () => ({ x: R() * W(), y: R() * H(), r: 0.5 + R() * 1.6, ph: R() * 6.28, sp: 0.01 + R() * 0.04 })), shoot: null };
    else wst = { t: 0 };
    let flash = 0, t0 = 0;
    const loop = () => {
      wraf = requestAnimationFrame(loop);
      if (document.hidden || !wx) return;
      if (wx.width !== innerWidth || wx.height !== innerHeight) { wx.width = innerWidth; wx.height = innerHeight; }
      const c = wctx, w = W(), h = H(); t0++;
      c.clearRect(0, 0, w, h);
      if (style === 'snow') {
        c.fillStyle = 'rgba(255,255,255,.88)';
        wst.forEach((s) => { s.y += s.vy; s.x += Math.sin(s.ph + t0 * 0.02) * 0.6; if (s.y > h + 5) { s.y = -5; s.x = Math.random() * w; } c.beginPath(); c.arc(s.x, s.y, s.r, 0, 7); c.fill(); });
      } else if (style === 'rain' || style === 'storm') {
        if (style === 'storm') { c.fillStyle = 'rgba(0,0,25,.22)'; c.fillRect(0, 0, w, h); if (Math.random() < 0.004) flash = 1; if (flash > 0.02) { c.fillStyle = `rgba(255,255,255,${flash * 0.3})`; c.fillRect(0, 0, w, h); flash *= 0.86; } }
        c.strokeStyle = 'rgba(190,210,255,.5)'; c.lineWidth = 1.3; c.beginPath();
        wst.forEach((d) => { d.y += d.vy; d.x -= d.vy * 0.18; if (d.y > h) { d.y = -20; d.x = Math.random() * (w + 200); } c.moveTo(d.x, d.y); c.lineTo(d.x + d.l * 0.18, d.y - d.l); });
        c.stroke();
      } else if (style === 'fog') {
        wst.forEach((b) => { b.x += b.vx; if (b.x < -b.r) b.x = w + b.r; if (b.x > w + b.r) b.x = -b.r; const g = c.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r); g.addColorStop(0, `rgba(205,210,222,${0.07 + I * 0.1})`); g.addColorStop(1, 'rgba(205,210,222,0)'); c.fillStyle = g; c.fillRect(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2); });
      } else if (style === 'stars') {
        c.fillStyle = 'rgba(0,0,12,.18)'; c.fillRect(0, 0, w, h);
        wst.s.forEach((s) => { s.ph += s.sp; c.fillStyle = `rgba(255,255,255,${0.35 + 0.6 * Math.abs(Math.sin(s.ph))})`; c.beginPath(); c.arc(s.x, s.y, s.r, 0, 7); c.fill(); });
        if (!wst.shoot && Math.random() < 0.006) wst.shoot = { x: Math.random() * w * 0.8, y: Math.random() * h * 0.4, l: 0 };
        if (wst.shoot) { const s = wst.shoot; s.l += 14; s.x += 11; s.y += 6; const g = c.createLinearGradient(s.x, s.y, s.x - 90, s.y - 50); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.strokeStyle = g; c.lineWidth = 2; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x - 90, s.y - 50); c.stroke(); if (s.l > 520) wst.shoot = null; }
      } else if (style === 'sunny') {
        const sx = w * 0.86, sy = h * 0.1, rr = Math.max(w, h) * 0.75, pulse = 0.9 + 0.1 * Math.sin(t0 * 0.02);
        let g = c.createRadialGradient(sx, sy, 0, sx, sy, rr); g.addColorStop(0, `rgba(255,224,140,${(0.22 + I * 0.22) * pulse})`); g.addColorStop(0.35, `rgba(255,190,90,${0.08 + I * 0.08})`); g.addColorStop(1, 'rgba(255,170,60,0)');
        c.fillStyle = g; c.fillRect(0, 0, w, h);
        c.save(); c.translate(sx, sy); c.rotate(t0 * 0.0012); c.fillStyle = `rgba(255,236,170,${0.035 + I * 0.05})`;
        for (let i = 0; i < 12; i++) { c.rotate(Math.PI / 6); c.beginPath(); c.moveTo(0, 0); c.lineTo(rr, -rr * 0.05); c.lineTo(rr, rr * 0.05); c.closePath(); c.fill(); }
        c.restore();
        g = c.createRadialGradient(sx, sy, 0, sx, sy, 46); g.addColorStop(0, 'rgba(255,250,220,.95)'); g.addColorStop(1, 'rgba(255,230,140,0)'); c.fillStyle = g; c.beginPath(); c.arc(sx, sy, 46, 0, 7); c.fill();
      }
    };
    loop();
  }

  /* ---------------- vistas de Haxball ---------------- */
  const nickName = () => { try { let v = localStorage.getItem('player_name'); if (!v) return ''; try { const j = JSON.parse(v); if (typeof j === 'string') v = j; } catch (e) {} return v; } catch (e) { return ''; } };
  const h1Of = (re) => [...document.querySelectorAll('.dialog h1')].find((h) => re.test(h.textContent.trim()));
  let welcome = null, nickInput = null;
  function hideLogos(view) {
    document.querySelectorAll('img[src*="logo" i],[class*="logo" i],[id*="logo" i]').forEach((e) => {
      if (e.closest('#px-welcome,#px-orb,#px-top,#px-panel-host')) return;
      e.style.setProperty('display', 'none', 'important');
    });
    /* fondos del contenedor (por si el logo es una imagen de fondo) */
    let n = view;
    while (n && n !== document.body && n.nodeType === 1) { n.style.setProperty('background-image', 'none', 'important'); n.style.setProperty('background-color', 'transparent', 'important'); n = n.parentElement; }
  }
  function skinNick() {
    const h = h1Of(/choose nickname/i);
    if (!h) { if (welcome) { welcome.remove(); welcome = null; } return; }
    const dlg = h.closest('.dialog'); if (!dlg) return;
    dlg.classList.add('px-nick');
    hideLogos(dlg.parentElement || dlg);
    if (!welcome || !welcome.isConnected) {
      welcome = mk('div'); welcome.id = 'px-welcome'; welcome.innerHTML = '<div class="w">WELCOME</div><div class="u"></div>';
      dlg.parentElement.insertBefore(welcome, dlg);
    }
    const inp = dlg.querySelector('input');
    if (inp && inp !== nickInput) { nickInput = inp; inp.addEventListener('input', setWelcome); }
    setWelcome();
  }
  function setWelcome() {
    if (!welcome) return;
    const v = ((nickInput && nickInput.value) || nickName() || 'player').trim();
    const u = welcome.querySelector('.u'); const t = '@' + v; if (u.textContent !== t) u.textContent = t;
  }
  let orb = null, roomTitle = null;
  function skinRooms() {
    const h = h1Of(/room list/i);
    if (!h || inGame()) { [orb, roomTitle].forEach((e) => e && e.remove()); orb = roomTitle = null; if (h) h.closest('.dialog') && h.closest('.dialog').classList.remove('px-rooms'); return; }
    const dlg = h.closest('.dialog'); if (!dlg) return;
    dlg.classList.add('px-rooms'); hideLogos(dlg.parentElement || dlg);
    if (!roomTitle || !roomTitle.isConnected) { roomTitle = mk('div', 'px-title', 'ROOM LIST'); roomTitle.id = 'px-roomtitle'; document.body.appendChild(roomTitle); }
    if (!orb || !orb.isConnected) {
      orb = mk('div'); orb.id = 'px-orb'; orb.title = 'Accesorios';
      const inn = mk('div', 'in'), im = mk('img'); im.src = chrome.runtime.getURL('img/panther.png'); inn.appendChild(im); orb.appendChild(inn);
      orb.appendChild(mk('span', '', 'ACCESORIOS'));
      orb.onclick = () => requestOpen('acc');
      document.body.appendChild(orb);
    }
  }

  /* ---------------- barra superior (solo ventana principal) ---------------- */
  let top = null, topPills = null;
  const ICON_HOME = '<svg viewBox="0 0 24 24"><path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/></svg>';
  const ICON_HANGER = '<svg viewBox="0 0 24 24"><path d="M12 8a2.5 2.5 0 1 0-2.5-2.5"/><path d="M12 8v2.5L3 17a1.5 1.5 0 0 0 1 2.6h16a1.5 1.5 0 0 0 1-2.6l-9-6.5"/></svg>';
  function ensureTop() {
    if (!isTop || !document.body) return;
    /* ocultar la barra original (News, Play, About, Community) sin mover el resto de la pagina */
    const words = /^(news|play|about|community)$/i;
    const el = [...document.querySelectorAll('a,span,div,li,button')].find((e) => e.children.length === 0 && words.test(e.textContent.trim()) && e.getBoundingClientRect().top < 80 && !e.closest('#px-top,#px-panel-host,.dialog'));
    if (el) {
      let bar = el, n = el.parentElement;
      while (n && n !== document.body && n.getBoundingClientRect().height < 90) { bar = n; if (n.getBoundingClientRect().width >= innerWidth * 0.95) break; n = n.parentElement; }
      if (bar && bar !== document.body) bar.style.setProperty('visibility', 'hidden', 'important');
    }
    if (top && top.isConnected) return;
    top = mk('div'); top.id = 'px-top';
    top.innerHTML = `<div class="pill"><button data-t="rooms" class="on">${ICON_HOME}<span>${T(['SALAS', 'ROOMS'])}</span></button><button data-t="acc">${ICON_HANGER}<span>${T(['ACCESORIOS', 'ACCESSORIES'])}</span></button></div>`;
    topPills = [...top.querySelectorAll('button')];
    topPills[0].onclick = () => closePanel();
    topPills[1].onclick = () => openPanel('acc');
    document.body.appendChild(top);
  }
  let wasInGame = false;
  function syncTop() {
    if (!top) return;
    const g = inGame();
    top.style.display = g ? 'none' : '';
    if (g && !wasInGame) closePanel();
    wasInGame = g;
  }
  function setTopActive(acc) { if (!topPills) return; topPills[0].classList.toggle('on', !acc); topPills[1].classList.toggle('on', !!acc); }
  function requestOpen(tab) { if (isTop) openPanel(tab); else { try { window.top.postMessage({ pxOpen: tab }, '*'); } catch (e) {} } }
  window.addEventListener('message', (e) => { if (isTop && e.data && e.data.pxOpen) openPanel(e.data.pxOpen); });

  /* ---------------- panel de accesorios ---------------- */
  const SIDE = [
    ['bg', ['Fondos', 'Backgrounds'], ['Pon tu propio fondo', 'Use your own background'], '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 8"/></svg>'],
    ['colors', ['Colores', 'Colors'], ['Paleta y degradados', 'Palette and gradients'], '<svg viewBox="0 0 24 24"><path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2s-.5-2 1-2H17a4 4 0 0 0 4-4c0-5-4-10-9-10z"/><circle cx="8" cy="11" r="1"/><circle cx="12" cy="7.5" r="1"/><circle cx="16" cy="11" r="1"/></svg>'],
    ['weather', ['Tiempo', 'Weather'], ['Sol, nieve, lluvia...', 'Sun, snow, rain...'], '<svg viewBox="0 0 24 24"><path d="M7 18a4 4 0 1 1 .8-7.9A5.5 5.5 0 0 1 18 11a3.5 3.5 0 0 1-.5 7z"/></svg>'],
    ['music', ['M\u00fasica', 'Music'], ['YouTube, Spotify y tus archivos', 'YouTube, Spotify and your files'], '<svg viewBox="0 0 24 24"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>'],
    ['community', ['Comunidad', 'Community'], ['Pr\u00f3ximamente', 'Coming soon'], '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.2"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2A5 5 0 0 1 21 19"/></svg>'],
    ['image', ['Imagen', 'Image'], ['Color y grosor de l\u00edneas', 'Colour and line thickness'], '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18"/></svg>']
  ];
  const PANEL_CSS = `
:host{all:initial}
*{box-sizing:border-box;font-family:'Segoe UI',Inter,Arial,sans-serif}
.ov{position:fixed;inset:0;background:rgba(0,0,0,.74);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);display:flex;align-items:center;justify-content:center;color:#fff}
.win{width:min(1020px,95vw);height:min(660px,92vh);background:#09090b;border:1px solid #232328;border-radius:20px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 30px 100px rgba(0,0,0,.7)}
.hd{display:flex;align-items:center;gap:12px;padding:12px 16px;border-bottom:1px solid #1b1b1f}
.hd img{width:36px;height:36px;object-fit:contain;padding:5px;border-radius:10px;background:#000;border:1px solid #26262b}
.hd b{font-size:15px;letter-spacing:.02em}.hd small{color:#7d7d85;margin-left:6px}.hd .sp{flex:1}
.x{width:34px;height:34px;border-radius:10px;border:1px solid #2a2a30;background:#0f0f12;color:#ddd;font-size:20px;cursor:pointer;line-height:1}.x:hover{background:#1c1c20;color:#fff}
.bd{flex:1;display:flex;min-height:0}
.sb{width:224px;border-right:1px solid #1b1b1f;padding:14px 12px;overflow:auto;flex:none}
.lbl{font-size:10px;letter-spacing:.16em;color:#6f6f77;font-weight:800;margin:6px 8px 8px}
.si{display:flex;align-items:center;gap:11px;padding:11px 12px;border-radius:12px;border:1px solid transparent;color:#c9c9cf;cursor:pointer;font-size:13.5px;font-weight:600;margin-bottom:4px}
.si svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none}
.si:hover{background:#121216;color:#fff}
.si.on{background:#101014;border-color:var(--px-a,#fff);color:#fff}
.ct{flex:1;overflow:auto;padding:22px 28px 28px;min-width:0}
.ct::-webkit-scrollbar{width:8px}.ct::-webkit-scrollbar-thumb{background:#2a2a30;border-radius:4px}
.ph{display:flex;align-items:center;gap:14px;margin-bottom:20px;padding-bottom:16px;border-bottom:1px solid #1b1b1f}
.ph .ic{width:44px;height:44px;border-radius:12px;border:1px solid #2a2a30;background:#0f0f12;display:grid;place-items:center}
.ph .ic svg{width:22px;height:22px;fill:none;stroke:#fff;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.ph h2{margin:0;font-size:20px}.ph p{margin:2px 0 0;color:#8b8b93;font-size:13px}
.sec{font-size:11px;letter-spacing:.14em;font-weight:800;color:#d9d9de;margin:22px 0 12px}
.drop{border:2px dashed #34343b;border-radius:22px;min-height:230px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;cursor:pointer;text-align:center;padding:24px;transition:.15s;background:#0b0b0d}
.drop:hover,.drop.over{border-color:var(--px-a,#fff);background:#101014}
.drop .big{font:900 italic 30px/1.1 ${GAMER};letter-spacing:.02em;text-transform:uppercase;background:linear-gradient(180deg,var(--px-a,#fff),var(--px-b,#888));-webkit-background-clip:text;background-clip:text;color:transparent}
.drop .sm{color:#8b8b93;font-size:13px}.drop svg{width:46px;height:46px;fill:none;stroke:#777;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.cur{display:flex;align-items:center;gap:14px;padding:12px;border:1px solid #1f1f24;border-radius:16px;background:#0c0c0f;margin-top:14px}
.cur .th{width:120px;height:68px;border-radius:10px;background:#000 center/cover;border:1px solid #26262b;overflow:hidden}.cur .th video{width:100%;height:100%;object-fit:cover}
.cur .nm{flex:1;min-width:0}.cur .nm b{display:block;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cur .nm small{color:#8b8b93}
.bt{padding:9px 16px;border-radius:12px;border:1px solid #2c2c33;background:#111115;color:#fff;font-weight:700;font-size:12.5px;cursor:pointer}.bt:hover{background:#1c1c21;border-color:#4a4a52}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:12px}
.card{border:1px solid #1f1f24;border-radius:16px;background:#0d0d10;padding:10px;text-align:center;cursor:pointer;font-size:12.5px;font-weight:600;color:#cfcfd4}
.card:hover{border-color:#4a4a52}.card.on{border-color:var(--px-a,#fff);box-shadow:0 0 0 1px var(--px-a,#fff);color:#fff}
.card .sw{height:58px;border-radius:11px;margin-bottom:8px;border:1px solid rgba(255,255,255,.08)}
.card .wi{height:58px;border-radius:11px;margin-bottom:8px;background:#000;border:1px solid #26262b;display:grid;place-items:center;font-size:26px}
.row{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:13px 16px;border:1px solid #1d1d22;border-radius:14px;background:#0c0c0f;margin-bottom:8px;font-size:13.5px}
.row input[type=range]{width:230px;accent-color:var(--px-a,#fff)}.row span.v{color:#8b8b93;width:36px;text-align:right}
.row select,.row input[type=color]{background:#111115;color:#fff;border:1px solid #2c2c33;border-radius:10px;padding:6px 10px}
.row input[type=color]{padding:0;width:46px;height:32px}
.tg{width:44px;height:24px;border-radius:12px;background:#33333a;position:relative;cursor:pointer;flex:none}.tg::after{content:"";position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:.15s}.tg.on{background:var(--px-a,#fff)}.tg.on::after{left:23px;background:var(--px-on,#000)}
.prev{margin-top:16px;padding:22px;border-radius:18px;border:1px solid #1d1d22;background:#0b0b0e;text-align:center}
.prev .t{font:900 italic 38px/1.1 ${GAMER};text-transform:uppercase;background:linear-gradient(135deg,var(--px-a,#fff),var(--px-b,#888));-webkit-background-clip:text;background-clip:text;color:transparent}
.soon{height:100%;min-height:360px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center}
.soon .big{font:900 italic 54px/1 ${GAMER};letter-spacing:.03em;background:linear-gradient(180deg,var(--px-a,#fff),var(--px-b,#888));-webkit-background-clip:text;background-clip:text;color:transparent}
.soon p{color:#8b8b93;margin:0}
.err{color:#ff8b8b;font-size:12.5px;margin-top:8px}
`;
  let panelHost = null, panelSec = 'bg';
  function closePanel() { if (panelHost) { panelHost.remove(); panelHost = null; } setTopActive(false); }
  function openPanel(tab) {
    if (!isTop) return;
    ensureTop(); setTopActive(true);
    if (SIDE.some((s) => s[0] === tab)) panelSec = tab;
    if (panelHost && panelHost.isConnected) { panelDraw(); return; }
    panelHost = mk('div'); panelHost.id = 'px-panel-host'; panelHost.style.cssText = 'position:fixed;inset:0;z-index:2147483000';
    const sh = panelHost.attachShadow({ mode: 'open' });
    const st = mk('style'); st.textContent = PANEL_CSS + ((window.__pxMenu && window.__pxMenu.css) || ''); sh.appendChild(st);
    const ov = mk('div', 'ov'), win = mk('div', 'win'); ov.appendChild(win); sh.appendChild(ov);
    ['keydown', 'keyup', 'keypress'].forEach((ev) => ov.addEventListener(ev, (e) => { e.stopPropagation(); if (ev === 'keydown' && e.key === 'Escape') closePanel(); }));
    ov.addEventListener('mousedown', (e) => { if (e.target === ov) closePanel(); });
    const hd = mk('div', 'hd'); const lg = mk('img'); lg.src = chrome.runtime.getURL('img/panther.png');
    let ver = ''; try { ver = chrome.runtime.getManifest().version; } catch (e) {}
    const nm = mk('div'); nm.innerHTML = '<b>pxnteraApp</b><small>v' + ver + '</small>';
    const x = mk('button', 'x', '\u00d7'); x.onclick = closePanel;
    hd.append(lg, nm, mk('div', 'sp'), x);
    const bd = mk('div', 'bd'), sb = mk('div', 'sb'), ct = mk('div', 'ct'); bd.append(sb, ct); win.append(hd, bd);
    document.body.appendChild(panelHost);
    const draw = () => {
      sb.textContent = ''; sb.appendChild(mk('div', 'lbl', T(['PERSONALIZAR', 'CUSTOMIZE'])));
      SIDE.forEach(([id, name, , icon]) => { const it = mk('div', 'si' + (id === panelSec ? ' on' : '')); it.innerHTML = icon; it.appendChild(mk('span', '', T(name))); it.onclick = () => { panelSec = id; draw(); }; sb.appendChild(it); });
      renderSection(ct);
    };
    draw();
    panelDraw = draw;
    panelRedraw = () => renderSection(ct);
  }
  let panelRedraw = () => {}, panelDraw = () => {};
  window.__pxOpenMusic = () => requestOpen('music');
  window.__pxClosePanel = () => closePanel();
  const again = () => { applyPalette(); applyBg(); applyWeather(); panelRedraw(); };
  const toggle = (on, fn) => { const t = mk('div', 'tg' + (on ? ' on' : '')); t.onclick = () => fn(!on); return t; };
  const slider = (label, key, min, max, unit) => {
    const row = mk('div', 'row'); row.appendChild(mk('span', '', label));
    const wrap = mk('div'); wrap.style.cssText = 'display:flex;align-items:center;gap:10px';
    const r = mk('input'); r.type = 'range'; r.min = min; r.max = max; r.value = P()[key];
    const v = mk('span', 'v', P()[key] + (unit || ''));
    r.oninput = () => { v.textContent = r.value + (unit || ''); Bus.set('px.' + key, +r.value); applyBg(); applyWeather(); };
    wrap.append(r, v); row.appendChild(wrap); return row;
  };
  function renderSection(ct) {
    const cur = SIDE.find((s) => s[0] === panelSec) || SIDE[0];
    ct.textContent = '';
    const ph = mk('div', 'ph'), ic = mk('div', 'ic'); ic.innerHTML = cur[3]; const tx = mk('div'); tx.innerHTML = '<h2></h2><p></p>';
    tx.firstChild.textContent = T(cur[1]); tx.lastChild.textContent = T(cur[2]); ph.append(ic, tx); ct.appendChild(ph);
    const p = P();
    if (panelSec === 'music') {
      const slot = mk('div'); slot.style.cssText = 'height:max(300px,calc(min(660px,92vh) - 210px))'; ct.appendChild(slot);
      if (window.__pxMusic) window.__pxMusic.mount(slot);
    } else if (panelSec === 'bg') {
      const drop = mk('div', 'drop');
      drop.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg>';
      drop.appendChild(mk('div', 'big', T(['Arrastra tu archivo', 'Drag your file here'])));
      drop.appendChild(mk('div', 'sm', T(['o haz clic para buscarlo en tu equipo (imagen, GIF o v\u00eddeo corto)', 'or click to browse your computer (image, GIF or short video)'])));
      const fi = mk('input'); fi.type = 'file'; fi.accept = 'image/*,video/*'; fi.style.display = 'none'; drop.appendChild(fi);
      const err = mk('div', 'err');
      drop.onclick = () => fi.click();
      drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('over'); };
      drop.ondragleave = () => drop.classList.remove('over');
      drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove('over'); const f = e.dataTransfer.files && e.dataTransfer.files[0]; if (f) takeFile(f, err); };
      fi.onchange = () => { if (fi.files[0]) takeFile(fi.files[0], err); };
      ct.append(drop, err);
      if (p.bgHas && BG) {
        const cu = mk('div', 'cur'), th = mk('div', 'th');
        if (BG.kind === 'video') { const v = mk('video'); v.src = BG.data; v.muted = true; v.autoplay = true; v.loop = true; th.appendChild(v); } else th.style.backgroundImage = `url(${BG.data})`;
        const n = mk('div', 'nm'); n.innerHTML = '<b></b><small></small>'; n.firstChild.textContent = BG.name || 'fondo'; n.lastChild.textContent = BG.kind === 'video' ? 'V\u00eddeo' : 'Imagen';
        const rm = mk('button', 'bt', T(['Quitar fondo', 'Remove background'])); rm.onclick = () => { try { chrome.storage.local.remove('pxBg'); } catch (e) {} BG = null; Bus.set('px.bgHas', false); again(); };
        cu.append(th, n, rm); ct.appendChild(cu);
      }
      ct.appendChild(mk('div', 'sec', T(['FONDOS PREDETERMINADOS', 'PRESET BACKGROUNDS'])));
      const g = mk('div', 'grid');
      PRESETS.forEach(([id, name, css]) => {
        const c = mk('div', 'card' + (!p.bgHas && p.bgPreset === id ? ' on' : '')), sw = mk('div', 'sw'); sw.style.background = css; c.append(sw, mk('div', '', T(name)));
        c.onclick = () => { Bus.set('px.bgPreset', id); Bus.set('px.bgHas', false); again(); }; g.appendChild(c);
      });
      ct.appendChild(g);
      ct.appendChild(mk('div', 'sec', T(['AJUSTES', 'ADJUSTMENTS'])));
      const fr = mk('div', 'row'); fr.appendChild(mk('span', '', T(['Ajuste de la imagen', 'Image fit'])));
      const sel = mk('select'); [['cover', ['Cubrir', 'Cover']], ['contain', ['Contener', 'Contain']], ['stretch', ['Estirar', 'Stretch']]].forEach(([v, l]) => { const o = mk('option', '', T(l)); o.value = v; sel.appendChild(o); });
      sel.value = p.bgFit; sel.onchange = () => { Bus.set('px.bgFit', sel.value); applyBg(); }; fr.appendChild(sel); ct.appendChild(fr);
      ct.appendChild(slider(T(['Oscurecer', 'Darken']), 'bgDim', 0, 90, '%'));
      ct.appendChild(slider(T(['Desenfoque', 'Blur']), 'bgBlur', 0, 24, 'px'));
    } else if (panelSec === 'colors') {
      ct.appendChild(mk('div', 'sec', T(['PALETAS', 'PALETTES'])));
      const g = mk('div', 'grid');
      PALETTES.forEach(([id, name, a, b]) => {
        const c = mk('div', 'card' + (p.palette === id ? ' on' : '')), sw = mk('div', 'sw'); sw.style.background = id === 'mono' ? 'linear-gradient(135deg,#fff,#8a8a8a)' : `linear-gradient(135deg,${a},${b})`;
        c.append(sw, mk('div', '', T(name))); c.onclick = () => { Bus.set('px.palette', id); again(); }; g.appendChild(c);
      });
      ct.appendChild(g);
      ct.appendChild(mk('div', 'sec', T(['PERSONALIZADA', 'CUSTOM'])));
      const mkc = (label, key) => { const r = mk('div', 'row'); r.appendChild(mk('span', '', label)); const i = mk('input'); i.type = 'color'; i.value = p[key]; i.oninput = () => { Bus.set('px.' + key, i.value); Bus.set('px.palette', 'custom'); applyPalette(); }; i.onchange = again; r.appendChild(i); return r; };
      ct.append(mkc(T(['Color 1', 'Color 1']), 'c1'), mkc(T(['Color 2 (difuminado)', 'Color 2 (fade)']), 'c2'));
      const pv = mk('div', 'prev'); pv.appendChild(mk('div', 't', 'pxnteraApp')); ct.appendChild(pv);
    } else if (panelSec === 'weather') {
      const g = mk('div', 'grid');
      WEATHER.forEach(([id, name, ico]) => {
        const c = mk('div', 'card' + (p.weather === id ? ' on' : '')), w = mk('div', 'wi', ico); c.append(w, mk('div', '', T(name)));
        c.onclick = () => { Bus.set('px.weather', id); again(); }; g.appendChild(c);
      });
      ct.appendChild(g); ct.appendChild(mk('div', 'sec', T(['AJUSTES', 'ADJUSTMENTS'])));
      ct.appendChild(slider(T(['Intensidad', 'Intensity']), 'wIntensity', 10, 100, '%'));
      const r = mk('div', 'row'); r.appendChild(mk('span', '', T(['Tambi\u00e9n dentro de la partida', 'Also during the match'])));
      r.appendChild(toggle(p.wInGame, (v) => { Bus.set('px.wInGame', v); again(); })); ct.appendChild(r);
    } else if (panelSec === 'community') {
      const s = mk('div', 'soon'); s.appendChild(mk('div', 'big', T(['PR\u00d3XIMAMENTE', 'COMING SOON']))); s.appendChild(mk('p', '', T(['Estamos preparando esta secci\u00f3n.', 'We are working on this section.']))); ct.appendChild(s);
    } else if (panelSec === 'image') {
      const host = mk('div', 'zk-sec selected'); ct.appendChild(host);
      if (window.__pxMenu) window.__pxMenu.mount(host, 'image');
    }
  }
  /* guardar el archivo del fondo: imagenes reducidas, GIF y videos tal cual (con limite) */
  function takeFile(f, errEl) {
    errEl.textContent = '';
    const isVid = /^video\//.test(f.type), isImg = /^image\//.test(f.type);
    if (!isVid && !isImg) { errEl.textContent = T(['Ese archivo no es una imagen ni un v\u00eddeo.', 'That file is not an image or a video.']); return; }
    const save = (data) => {
      const obj = { kind: isVid ? 'video' : 'image', data, name: f.name };
      try {
        chrome.storage.local.set({ pxBg: obj }, () => {
          if (chrome.runtime.lastError) { errEl.textContent = T(['No se pudo guardar el fondo (archivo demasiado grande).', 'Could not save the background (file too large).']); return; }
          BG = obj; Bus.set('px.bgHas', true); again();
        });
      } catch (e) { errEl.textContent = String(e); }
    };
    const rd = new FileReader();
    if (isVid || f.type === 'image/gif') {
      if (f.size > 20 * 1024 * 1024) { errEl.textContent = T(['El archivo pesa m\u00e1s de 20 MB. Usa uno m\u00e1s corto.', 'The file is over 20 MB. Use a shorter one.']); return; }
      rd.onload = () => save(rd.result); rd.readAsDataURL(f); return;
    }
    rd.onload = () => {
      const im = new Image();
      im.onload = () => {
        const k = Math.min(1, 1920 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); save(c.toDataURL('image/jpeg', 0.88));
      };
      im.onerror = () => { errEl.textContent = T(['No se pudo leer la imagen.', 'Could not read the image.']); };
      im.src = rd.result;
    };
    rd.readAsDataURL(f);
  }

  /* ---------------- arranque ---------------- */
  let tm = 0;
  const run = () => {
    tm = 0;
    try { injectSkin(); applyPalette(); skinNick(); skinRooms(); ensureTop(); syncTop(); applyBg(); applyWeather(); } catch (e) { /* no romper la pagina */ }
  };
  const sched = () => { if (!tm) tm = setTimeout(run, 120); };
  function start() {
    loadBg(run);
    new MutationObserver(sched).observe(root(), { childList: true, subtree: true });
    addEventListener('resize', sched);
    setInterval(() => { setWelcome(); skinRooms(); syncTop(); }, 500);
    Bus.onCfg(() => { applyPalette(); applyBg(); applyWeather(); });
    try { chrome.storage.onChanged.addListener((ch) => { if (ch.pxBg) { BG = ch.pxBg.newValue || null; if (layer) layer.dataset.k = ''; run(); if (isTop && panelHost) panelRedraw(); } }); } catch (e) {}
  }
  injectSkin();
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start, { once: true });
})();
