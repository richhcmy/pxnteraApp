const ZKR_DEFAULTS = {
  lang: 'es', enabled: true,
  me: { target: 'all' },
  ball: { mode: 'none', color: '#ffffff', image: '', gallery: 'classic', relief: false, borderOn: false, borderColor: '#000000', borderWidth: 1,
          trail: false, trailLen: 18, trailStyle: 'fade', trailColor: '#ffffff', roll: true, glow: 0, glowColor: '#ffffff' },
  player: { enabled: false, mode: 'none', image: '', text: '', textAnim: 'wave', textColor: '#ffffff', textSize: 100,
            fx: 'none', fxColor: '#38ef7d', shadow: 0, shadowColor: '#000000', neon: false, neonColor: '#00e5ff', neonBlur: 12, pulse: false, relief: false,
            hat: 'none', hatColor: '#d32f2f', glasses: 'none', glassesColor: '#111111' },
  goals: { style: 'normal', net: true, size: 100, useColor: false, color: '#ffffff' },
  field: { grass: 'none', stripes: 'vertical', colorA: '#2e7d32', colorB: '#388e3c', grassImage: '',
           bgMode: 'none', bgColor: '#17421a', bgImage: '', bgTexture: 'concrete', bgTexColor: '#2a2a2a',
           lineOn: false, lineColor: '#ffffff', lineStyle: 'solid', lineWidth: 1 },
  font: { family: '', custom: '', ui: false },
  scoreboard: { enabled: false, scale: 100, opacity: 100, panel: true, panelOpacity: 92, radius: 12, red: '#7a262c', blue: '#1e427c', mid: '#282829',
                dots: true, textColor: '#ffffff', fontSize: 100 },
  image: { mapLine: 1, chapaLine: 1, ballLine: 1, saturate: 100, brightness: 100, contrast: 100, hue: 0, effect: 'none' },
  replay: { enabled: false, key: 'KeyB', clipKey: 'F8', seconds: 8, slow: 50, zoom: 180, camera: 'pro' },
  sounds: { volume: 80, kick: 'original', net: 'original', goal: 'original', crowd: 'original', chat: 'original' },
  keys: { enabled: false, up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', kick: 'KeyX', theme: 'kawaii', accent: '#ff7eb6', size: 100, opacity: 100 },
  ui: { edit: false, keys: { x: 0.12, y: 0.86 }, sb: { x: 0.5, y: 0.045 } },
  px: { palette: 'mono', c1: '#ffffff', c2: '#8a8a8a', bgPreset: 'black', bgHas: false, bgFit: 'cover', bgDim: 35, bgBlur: 0, weather: 'none', wIntensity: 60, wInGame: false },
  video: { fpsMode: 'auto', fpsTarget: 144, fpsCounter: false, lowLatency: false, stretchX: 100, stretchY: 100, scale: 100 },
  extra: { pingOn: false, ping: 25, jitter: 3, debug: false }
};
function zkrMerge(base, over) {
  const o = Array.isArray(base) ? [...base] : { ...base };
  for (const k in (over || {})) {
    if (base[k] && typeof base[k] === 'object' && !Array.isArray(base[k]) && over[k] && typeof over[k] === 'object' && !Array.isArray(over[k])) o[k] = zkrMerge(base[k], over[k]);
    else o[k] = over[k];
  }
  return o;
}

/* lista de sonidos elegibles (la usa el menu; el sintetizador esta en shared.js) */
const ZKR_SOUNDS = [
  ['original', ['Original de Haxball', 'Haxball original'], null],
  ['none', ['Silencio', 'Silence'], null],
  ['pop', ['Pop', 'Pop'], 0], ['click', ['Clic', 'Click'], 0], ['beep', ['Pitido', 'Beep'], 0], ['laser', ['L\u00e1ser', 'Laser'], 0], ['boing', ['Resorte', 'Spring'], 0],
  ['wood', ['Madera', 'Wood block'], 1], ['bottle', ['Botella', 'Bottle'], 1], ['glass', ['Vidrio', 'Glass clink'], 1], ['can', ['Lata', 'Tin can'], 1], ['drop', ['Gota de agua', 'Water drop'], 1],
  ['cork', ['Corcho', 'Cork pop'], 1], ['door', ['Golpe en puerta', 'Door knock'], 1], ['metal', ['Metal', 'Metal hit'], 1], ['clap', ['Palmada', 'Hand clap'], 1],
  ['drum', ['Tambor', 'Drum'], 2], ['snare', ['Caja', 'Snare'], 2], ['bongo', ['Bongo', 'Bongo'], 2], ['cowbell', ['Cencerro', 'Cowbell'], 2],
  ['coin', ['Moneda', 'Coin'], 3], ['chime', ['Campanilla', 'Chime'], 3], ['bell', ['Campana', 'Bell'], 3], ['xylo', ['Xil\u00f3fono', 'Xylophone'], 3], ['bubble', ['Burbuja', 'Bubble'], 3],
  ['whistle', ['Silbato', 'Whistle'], 4], ['horn', ['Bocina', 'Horn'], 4], ['airhorn', ['Bocina de estadio', 'Air horn'], 4],
  ['applause', ['Aplausos', 'Applause'], 4], ['cheer', ['Hinchada', 'Crowd cheer'], 4]
].map((s) => ({ v: s[0], l: s[1], g: s[2] === null ? null : [['Golpes y cl\u00e1sicos', 'Hits and classics'], ['Objetos', 'Objects'], ['Percusi\u00f3n', 'Percussion'], ['Tonos', 'Tones'], ['Largos', 'Long']][s[2]] }));

/* ===== dibujos y sonidos compartidos (copia de shared.js para el mundo aislado) ===== */
/* ZkrApp - dibujos y sonidos compartidos (galeria de pelotas, texturas, sintetizador de sonidos).
   Se carga en el mundo MAIN (junto a inject.js) y en el aislado (para las vistas previas del menu). */

const ZKAPI = { fill: (c, p) => c.fill(p), stroke: (c, p) => c.stroke(p), text: (c, s, x, y) => c.fillText(s, x, y) };
function zkrSetAPI(a) { Object.assign(ZKAPI, a); }

const ZK_SKIN = '#e8a876', ZK_OL = 'rgba(25,12,12,.85)';
const zkCirc = (x, y, r) => { const p = new Path2D(); p.arc(x, y, r, 0, Math.PI * 2); return p; };
function zkHeart(x, y, s) {
  const p = new Path2D();
  p.moveTo(x, y + s * 0.35);
  p.bezierCurveTo(x - s * 1.1, y - s * 0.35, x - s * 0.55, y - s * 1.0, x, y - s * 0.45);
  p.bezierCurveTo(x + s * 0.55, y - s * 1.0, x + s * 1.1, y - s * 0.35, x, y + s * 0.35);
  p.closePath();
  return p;
}
function zkStar(x, y, ro, ri, n, rot) {
  const p = new Path2D();
  for (let i = 0; i < n * 2; i++) {
    const a = (rot || -Math.PI / 2) + i * Math.PI / n, r = i % 2 ? ri : ro;
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    i ? p.lineTo(px, py) : p.moveTo(px, py);
  }
  p.closePath();
  return p;
}

/* ---------------- galeria de pelotas ---------------- */
const ZKR_WC = [
  ['wc1930', '1930 Tiento'], ['wc1934', '1934 Federale 102'], ['wc1938', '1938 Allen Official'], ['wc1950', '1950 Superball Duplo T'],
  ['wc1954', '1954 Swiss World Champion'], ['wc1958', '1958 Top Star'], ['wc1962', '1962 Crack'], ['wc1966', '1966 Slazenger Challenge'],
  ['wc1970', '1970 Telstar'], ['wc1974', '1974 Telstar Durlast'], ['wc1978', '1978 Tango'], ['wc1982', '1982 Tango Espa\u00f1a'],
  ['wc1986', '1986 Azteca'], ['wc1990', '1990 Etrusco Unico'], ['wc1994', '1994 Questra'], ['wc1998', '1998 Tricolore'],
  ['wc2002', '2002 Fevernova'], ['wc2006', '2006 Teamgeist'], ['wc2010', '2010 Jabulani'], ['wc2014', '2014 Brazuca'],
  ['wc2018', '2018 Telstar 18'], ['wc2022', '2022 Al Rihla'], ['wc2026', '2026 Trionda']
];
const ZKR_BALLS_OTHER = [
  ['classic', ['Clasica', 'Classic']], ['gold', ['Dorada', 'Gold']], ['beach', ['Playa', 'Beach']], ['basket', ['Baloncesto', 'Basketball']],
  ['tennis', ['Tenis', 'Tennis']], ['eight', ['Bola 8', '8 ball']], ['earth', ['Tierra', 'Earth']], ['smile', ['Sonrisa', 'Smile']],
  ['fire', ['Fuego', 'Fire']], ['ice', ['Hielo', 'Ice']], ['neon', ['Neon', 'Neon']], ['xmas', ['Navidad', 'Christmas']], ['volley', ['Voleibol', 'Volleyball']]
];
const ZKR_CH = [['ch1', 'Estrellas cl\u00e1sica'], ['ch2', 'Estrellas azul'], ['ch3', 'Estrellas dorada'], ['ch4', 'Estrellas negra'], ['ch5', 'Final noche'], ['ch6', 'Estrellas roja']];
const ZKR_GM = [['gm1', 'C\u00e1psula'], ['gm2', 'Pixel'], ['gm3', 'Arcade'], ['gm4', 'Cuadr\u00edcula'], ['gm5', 'Lava'], ['gm6', 'Glitch']];
const ZKR_PL = [['pl1', 'Morada'], ['pl2', 'Morada y cian'], ['pl3', 'Fl\u00faor'], ['pl4', 'Blanca y morada'], ['pl5', 'Dorada'], ['pl6', 'Noche']];
const ZKR_CL = [['cl1', 'Rojo', '#e53935'], ['cl2', 'Azul', '#1e66f5'], ['cl3', 'Verde', '#2e9e4a'], ['cl4', 'Amarillo', '#f5c400'], ['cl5', 'Naranja', '#f57c00'], ['cl6', 'Morado', '#7b3fe4'],
  ['cl7', 'Rosa', '#ec4899'], ['cl8', 'Negro', '#17171a'], ['cl9', 'Blanco', '#f2f2f2'], ['cl10', 'Celeste', '#38bdf8'], ['cl11', 'Turquesa', '#14b8a6'], ['cl12', 'Plata', '#b8bcc4']];
const ZKR_CATS = [['wc', ['Mundiales', 'World Cups'], ['Balones oficiales reales, de 1930 a 2026 (cada 4 a\u00f1os).', 'Real official balls, from 1930 to 2026 (every 4 years).']],
  ['champions', ['Champions', 'Champions'], ['Estrellas de las noches europeas.', 'Stars of the European nights.']],
  ['other', ['Otras', 'Others'], ['Pelotas variadas.', 'Assorted balls.']],
  ['games', ['Videojuegos', 'Video games'], ['Estilos inspirados en el mundo gamer.', 'Gamer-inspired styles.']],
  ['pl', ['Premier League', 'Premier League'], ['Estilos con los colores de la liga inglesa.', 'English league colour styles.']],
  ['colors', ['Colores', 'Colors'], ['Pelotas de un solo color con efecto esfera.', 'Single-colour balls with a sphere effect.']]];
const ZKR_BALLS = ZKR_WC.map(([id, n]) => [id, [n, n], 'wc']).concat(ZKR_CH.map(([id, n]) => [id, [n, n], 'champions']), ZKR_BALLS_OTHER.map((b) => [b[0], b[1], 'other']),
  ZKR_GM.map(([id, n]) => [id, [n, n], 'games']), ZKR_PL.map(([id, n]) => [id, [n, n], 'pl']), ZKR_CL.map(([id, n]) => [id, [n, n], 'colors']));
function zkRng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function zkrBallTexOther(id) {
  const S = 128, R = S / 2, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'), rnd = zkRng(7);
  const base = (col) => { g.fillStyle = col; g.fillRect(0, 0, S, S); };
  const pent = (cx, cy, r, rot, col) => { g.beginPath(); for (let i = 0; i < 5; i++) { const a = rot + i * 2 * Math.PI / 5; i ? g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r) : g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.closePath(); g.fillStyle = col; g.fill(); };
  if (id === 'classic') {
    base('#f4f4f4'); g.strokeStyle = '#999'; g.lineWidth = 2;
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; g.beginPath(); g.moveTo(R + Math.cos(a) * 20, R + Math.sin(a) * 20); g.lineTo(R + Math.cos(a) * 50, R + Math.sin(a) * 50); g.stroke(); pent(R + Math.cos(a) * 62, R + Math.sin(a) * 62, 17, a, '#1a1a1a'); }
    pent(R, R, 20, -Math.PI / 2, '#1a1a1a');
  } else if (id === 'gold') {
    const gr = g.createRadialGradient(R * 0.7, R * 0.6, 4, R, R, R * 1.3); gr.addColorStop(0, '#fff2a8'); gr.addColorStop(0.5, '#e6b422'); gr.addColorStop(1, '#8a5a00'); g.fillStyle = gr; g.fillRect(0, 0, S, S);
    g.strokeStyle = 'rgba(120,70,0,.5)'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(R, R, 16 + i * 12, 0, 7); g.stroke(); }
  } else if (id === 'beach') {
    const cols = ['#e53935', '#fdd835', '#1e88e5', '#ffffff', '#43a047', '#fb8c00'];
    cols.forEach((col, i) => { g.beginPath(); g.moveTo(R, R); g.arc(R, R, R * 1.5, i * Math.PI / 3, (i + 1) * Math.PI / 3); g.closePath(); g.fillStyle = col; g.fill(); });
    g.fillStyle = '#fff'; g.beginPath(); g.arc(R, R, 14, 0, 7); g.fill();
  } else if (id === 'basket') {
    base('#e8772e'); g.strokeStyle = '#1a1a1a'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(0, R); g.lineTo(S, R); g.moveTo(R, 0); g.lineTo(R, S); g.stroke();
    g.beginPath(); g.arc(-R * 0.2, R, R * 0.95, -1.1, 1.1); g.stroke(); g.beginPath(); g.arc(S + R * 0.2, R, R * 0.95, Math.PI - 1.1, Math.PI + 1.1); g.stroke();
  } else if (id === 'tennis') {
    base('#c8e63c'); g.strokeStyle = '#fff'; g.lineWidth = 6;
    g.beginPath(); g.arc(-R * 0.35, R, R * 0.95, -0.9, 0.9); g.stroke(); g.beginPath(); g.arc(S + R * 0.35, R, R * 0.95, Math.PI - 0.9, Math.PI + 0.9); g.stroke();
  } else if (id === 'eight') {
    base('#111'); g.fillStyle = '#fff'; g.beginPath(); g.arc(R, R, 30, 0, 7); g.fill();
    g.fillStyle = '#111'; g.font = 'bold 44px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('8', R, R + 3);
  } else if (id === 'earth') {
    base('#2f6fd6'); g.fillStyle = '#3fa34d';
    for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(rnd() * S, rnd() * S, 12 + rnd() * 24, 8 + rnd() * 16, rnd() * 3, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(rnd() * S, rnd() * S, 14, 4, 0, 0, 7); g.fill(); }
  } else if (id === 'smile') {
    base('#ffd93b'); g.fillStyle = '#222'; g.beginPath(); g.ellipse(R - 20, R - 12, 7, 11, 0, 0, 7); g.ellipse(R + 20, R - 12, 7, 11, 0, 0, 7); g.fill();
    g.strokeStyle = '#222'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.arc(R, R + 2, 30, 0.25, Math.PI - 0.25); g.stroke();
  } else if (id === 'fire') {
    const gr = g.createRadialGradient(R, R * 1.2, 4, R, R, R * 1.2); gr.addColorStop(0, '#fff6a0'); gr.addColorStop(0.4, '#ff9a1f'); gr.addColorStop(1, '#b3160b'); g.fillStyle = gr; g.fillRect(0, 0, S, S);
    g.strokeStyle = 'rgba(255,230,120,.7)'; g.lineWidth = 3; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(20 + i * 22, S); g.bezierCurveTo(10 + i * 22, 80, 40 + i * 22, 60, 20 + i * 22, 20); g.stroke(); }
  } else if (id === 'ice') {
    const gr = g.createRadialGradient(R * 0.8, R * 0.7, 4, R, R, R * 1.2); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#6ec6ff'); g.fillStyle = gr; g.fillRect(0, 0, S, S);
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 2.5; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.beginPath(); g.moveTo(R, R); g.lineTo(R + Math.cos(a) * 60, R + Math.sin(a) * 60); g.stroke(); g.beginPath(); g.moveTo(R + Math.cos(a) * 30 - Math.sin(a) * 10, R + Math.sin(a) * 30 + Math.cos(a) * 10); g.lineTo(R + Math.cos(a) * 42, R + Math.sin(a) * 42); g.lineTo(R + Math.cos(a) * 30 + Math.sin(a) * 10, R + Math.sin(a) * 30 - Math.cos(a) * 10); g.stroke(); }
  } else if (id === 'neon') {
    base('#0b0b14'); g.lineWidth = 5; g.shadowBlur = 12;
    [['#00f0ff', 56], ['#ff2bd6', 36], ['#7dff3a', 16]].forEach(([col, rr]) => { g.strokeStyle = col; g.shadowColor = col; g.beginPath(); g.arc(R, R, rr, 0, 7); g.stroke(); });
  } else if (id === 'xmas') {
    base('#c62828'); g.fillStyle = '#fff'; for (let i = -2; i < 8; i++) { g.beginPath(); g.moveTo(i * 24, S); g.lineTo(i * 24 + 24, 0); g.lineTo(i * 24 + 40, 0); g.lineTo(i * 24 + 16, S); g.fill(); }
    g.fillStyle = '#ffd23f'; g.fillRect(R - 14, 0, 28, 20);
  } else if (id === 'volley') {
    base('#f5f5f5'); g.strokeStyle = '#1e5fb5'; g.lineWidth = 14; g.beginPath(); g.arc(-10, R, 80, -0.8, 0.8); g.stroke();
    g.strokeStyle = '#f2c500'; g.beginPath(); g.arc(S + 10, R, 80, Math.PI - 0.8, Math.PI + 0.8); g.stroke();
    g.strokeStyle = '#1e5fb5'; g.beginPath(); g.moveTo(0, 30); g.quadraticCurveTo(R, 60, S, 30); g.stroke();
  } else { base('#ffffff'); }
  return c;
}


/* Reproducciones estilizadas de los balones de los Mundiales (dibujadas por codigo, sin imagenes externas). */
function zkrWcTex(id) {
  const S = 128, R = S / 2, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'), rnd = zkRng(+id.slice(2));
  const yr = +id.slice(2);
  const fill = (col) => { g.fillStyle = col; g.fillRect(0, 0, S, S); };
  const grad = (c0, c1, c2) => { const gr = g.createRadialGradient(R * 0.75, R * 0.65, 4, R, R, R * 1.25); gr.addColorStop(0, c0); gr.addColorStop(0.55, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.fillRect(0, 0, S, S); };
  const poly = (cx, cy, r, n, rot, col, line) => { g.beginPath(); for (let i = 0; i < n; i++) { const a = rot + i * 2 * Math.PI / n; i ? g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r) : g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.closePath(); if (col) { g.fillStyle = col; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = 1.5; g.stroke(); } };
  /* pelotas de cuero con paneles y cordon */
  const leather = (c0, c1, c2, seam, o) => {
    o = o || {};
    grad(c0, c1, c2); g.strokeStyle = seam; g.lineWidth = o.sw || 2.2; g.lineCap = 'round';
    const n = o.panels || 6;
    for (let i = 0; i < n; i++) { const a = i * Math.PI / n; g.beginPath(); g.ellipse(R, R, R * 0.98, R * 0.42, a, 0, 7); g.stroke(); }
    if (o.band) { g.fillStyle = o.band; g.fillRect(0, R - 11, S, 22); g.fillStyle = o.bandText || '#fff'; g.font = 'bold 13px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.text || '', R, R + 1); }
    if (o.lace) { g.strokeStyle = o.laceCol || '#f3e6cf'; g.lineWidth = 2; g.beginPath(); g.moveTo(R, R - 30); g.lineTo(R, R + 8); g.stroke(); for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(R - 5, R - 28 + k * 6); g.lineTo(R + 5, R - 24 + k * 6); g.stroke(); } }
    if (o.text && !o.band) { g.fillStyle = o.textCol || 'rgba(0,0,0,.55)'; g.font = 'bold 15px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.text, R, R + 34); }
  };
  /* pentagonos negros (icosaedro truncado) */
  const pents = (col, r1, r2, line) => {
    fill('#f6f6f6'); g.strokeStyle = line || '#9a9a9a'; g.lineWidth = 2;
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; g.beginPath(); g.moveTo(R + Math.cos(a) * r1 * 1.1, R + Math.sin(a) * r1 * 1.1); g.lineTo(R + Math.cos(a) * 50, R + Math.sin(a) * 50); g.stroke(); poly(R + Math.cos(a) * 62, R + Math.sin(a) * 62, r2, 5, a, col); }
    poly(R, R, r1, 5, -Math.PI / 2, col);
  };
  /* tres triangulos curvos alrededor de un punto (Tango y derivados) */
  const trio = (cx, cy, r, rot, cols) => {
    for (let k = 0; k < 3; k++) {
      const a = rot + k * 2 * Math.PI / 3, ox = cx + Math.cos(a) * r * 0.42, oy = cy + Math.sin(a) * r * 0.42;
      g.beginPath();
      for (let j = 0; j < 3; j++) { const b = a + Math.PI / 6 + j * 2 * Math.PI / 3, px = ox + Math.cos(b) * r * 0.62, py = oy + Math.sin(b) * r * 0.62; j ? g.quadraticCurveTo(ox + Math.cos(b - Math.PI / 3) * r * 0.4, oy + Math.sin(b - Math.PI / 3) * r * 0.4, px, py) : g.moveTo(px, py); }
      g.closePath(); g.fillStyle = cols[k % cols.length]; g.fill();
    }
  };
  const trios = (cols, r, line) => {
    fill('#f7f7f7'); g.strokeStyle = line || '#c8c8c8'; g.lineWidth = 1.5;
    g.beginPath(); g.arc(R, R, 46, 0, 7); g.stroke();
    trio(R, R, r, -Math.PI / 2, cols);
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.3; trio(R + Math.cos(a) * 58, R + Math.sin(a) * 58, r * 0.9, a + Math.PI, cols); }
  };
  const swoosh = (col, rad, a0, a1, w, cx, cy) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.arc(cx == null ? R : cx, cy == null ? R : cy, rad, a0, a1); g.stroke(); };

  if (yr === 1930) leather('#c98a4b', '#a5622a', '#6b3a14', '#4a2810', { panels: 4, lace: true });
  else if (yr === 1934) leather('#dba66a', '#bd8445', '#7d5224', '#5a3a1a', { panels: 5, lace: true, text: 'Federale', textCol: 'rgba(60,30,10,.7)' });
  else if (yr === 1938) leather('#a8553a', '#823a25', '#4a1f12', '#2e130a', { panels: 4, lace: true, laceCol: '#e8d6b8' });
  else if (yr === 1950) leather('#f0e2c2', '#d9c394', '#a38a58', '#6b5632', { panels: 5, text: 'Superball', textCol: 'rgba(70,40,10,.7)' });
  else if (yr === 1954) leather('#f2c230', '#d9a416', '#8f6600', '#5a3c00', { panels: 5, band: '#3a2a10', bandText: '#f5d27a', text: 'CHAMPION' });
  else if (yr === 1958) leather('#f0d27a', '#d9a93a', '#8f6a14', '#5a4010', { panels: 5, band: '#2c4d8f', bandText: '#fff', text: 'TOP-STAR' });
  else if (yr === 1962) leather('#f7d23c', '#e0ae12', '#8f6a00', '#5a3c00', { panels: 5, text: 'Crack', textCol: 'rgba(120,40,0,.85)' });
  else if (yr === 1966) leather('#f08a4a', '#d9582a', '#8a2a10', '#4a1608', { panels: 5, band: '#fff3e0', bandText: '#8a2a10', text: '2.5' });
  else if (yr === 1970) { pents('#161616', 20, 17, '#aaa'); g.fillStyle = 'rgba(0,0,0,.6)'; g.font = 'bold 11px Arial'; g.textAlign = 'center'; g.fillText('adidas', R, R + 40); }
  else if (yr === 1974) { pents('#1c1c1c', 19, 16, '#8a8a8a'); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(R, R, 14 + i * 10, 0.2, 1.4); g.stroke(); } }
  else if (yr === 1978) trios(['#2a2a2a', '#3a3a3a', '#1c1c1c'], 22, '#bdbdbd');
  else if (yr === 1982) { trios(['#1a1a1a', '#1a1a1a', '#1a1a1a'], 23, '#555'); g.strokeStyle = '#c8102e'; g.lineWidth = 2; g.beginPath(); g.arc(R, R, 56, 0.4, 2.0); g.stroke(); g.strokeStyle = '#f2c500'; g.beginPath(); g.arc(R, R, 56, 2.4, 4.0); g.stroke(); }
  else if (yr === 1986) { fill('#f7f7f7'); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; poly(R + Math.cos(a) * 52, R + Math.sin(a) * 52, 20, 5, a, i % 2 ? '#1f5fb5' : '#d62828'); poly(R + Math.cos(a) * 52, R + Math.sin(a) * 52, 9, 5, a, '#f7f7f7'); } poly(R, R, 22, 5, -Math.PI / 2, '#0d0d0d'); poly(R, R, 10, 5, -Math.PI / 2, '#f2c500'); }
  else if (yr === 1990) { trios(['#161616', '#444', '#161616'], 24, '#ccc'); g.fillStyle = '#c8102e'; g.fillRect(R - 3, 10, 6, 6); }
  else if (yr === 1994) trios(['#1d3b8f', '#c8102e', '#5b2a86'], 22, '#c8c8c8');
  else if (yr === 1998) { trios(['#1f4fa8', '#e63946', '#5b2a86'], 24, '#bcbcd0'); g.fillStyle = '#e63946'; g.beginPath(); g.arc(R, R, 5, 0, 7); g.fill(); }
  else if (yr === 2002) { grad('#fff2a0', '#f2b400', '#b36b00'); trio(R, R, 26, -Math.PI / 2, ['#c8102e', '#111', '#c8102e']); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; trio(R + Math.cos(a) * 58, R + Math.sin(a) * 58, 22, a + Math.PI, ['#111', '#c8102e', '#111']); } }
  else if (yr === 2006) { fill('#f8f8f8'); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.save(); g.translate(R, R); g.rotate(a); g.fillStyle = '#141414'; g.beginPath(); g.moveTo(8, -6); g.bezierCurveTo(40, -44, 70, -26, 64, 0); g.bezierCurveTo(50, -8, 30, -6, 8, -6); g.fill(); g.fillStyle = '#d4a017'; g.beginPath(); g.moveTo(14, 4); g.bezierCurveTo(38, -6, 56, 0, 52, 14); g.bezierCurveTo(40, 8, 28, 8, 14, 4); g.fill(); g.restore(); } }
  else if (yr === 2010) { fill('#f7f7f7'); const cols = ['#111', '#f2c500', '#2e9e4a', '#d62828', '#1f5fb5']; cols.forEach((col, i) => { swoosh(col, 34 + i * 9, -0.6 + i * 0.35, 1.6 + i * 0.35, 6, R - 18, R + 10); }); g.strokeStyle = '#c8c8c8'; g.lineWidth = 1.5; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(R, R, 30 + i * 12, 3.6, 5.2); g.stroke(); } }
  else if (yr === 2014) { fill('#f7f7f7'); const cols = ['#1f5fb5', '#f08a1c', '#2e9e4a', '#d62828']; for (let k = 0; k < 6; k++) { g.save(); g.translate(R, R); g.rotate(k * Math.PI / 3); cols.forEach((col, i) => { g.strokeStyle = col; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(14 + i * 3, -26 + i * 8); g.quadraticCurveTo(46, -34 + i * 8, 66, -14 + i * 6); g.stroke(); }); g.restore(); } }
  else if (yr === 2018) { fill('#f7f7f7'); g.fillStyle = '#161616'; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; for (let k = 0; k < 14; k++) { const rr = 40 + rnd() * 22, aa = a + (rnd() - 0.5) * 0.9, sz = 3 + rnd() * 5; g.fillRect(R + Math.cos(aa) * rr, R + Math.sin(aa) * rr, sz, sz); } } poly(R, R, 18, 5, -Math.PI / 2, '#161616'); for (let k = 0; k < 20; k++) { g.fillRect(R + (rnd() - 0.5) * 50, R + (rnd() - 0.5) * 50, 3, 3); } }
  else if (yr === 2022) { fill('#f7f7f7'); swoosh('#1b3f8f', 52, 0.2, 2.4, 14); swoosh('#e8761c', 40, 1.0, 3.4, 12); swoosh('#5b2a86', 28, 2.2, 4.8, 10); swoosh('#c8102e', 58, 3.4, 5.4, 8); swoosh('#f2b400', 18, 4.2, 6.2, 8); }
  else if (yr === 2026) { fill('#f8f8f8'); const cols = ['#1f5fb5', '#d62828', '#2e9e4a']; cols.forEach((col, i) => { g.save(); g.translate(R, R); g.rotate(i * 2 * Math.PI / 3 - Math.PI / 2); g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(34, -10, 70, -22, 74, -50); g.lineTo(74, 10); g.bezierCurveTo(60, 34, 24, 34, 0, 0); g.closePath(); g.fill(); g.strokeStyle = '#f8f8f8'; g.lineWidth = 3; g.stroke(); g.restore(); }); g.strokeStyle = '#111'; g.lineWidth = 2; g.beginPath(); g.arc(R, R, 8, 0, 7); g.stroke(); }
  else fill('#f4f4f4');
  return c;
}
function zkrExtraTex(id) {
  const S = 128, R = S / 2, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'), rnd = zkRng(id.length * 131 + id.charCodeAt(id.length - 1) * 7 + id.charCodeAt(0));
  const fill = (col) => { g.fillStyle = col; g.fillRect(0, 0, S, S); };
  const star = (cx, cy, r, rot, col) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = rot + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; i ? g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) : g.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.closePath(); g.fillStyle = col; g.fill(); };
  const stars = (bg, fg, big) => { fill(bg); const pts = [[R, R, big], [R, 26, 15], [R, 102, 15], [30, 40, 14], [98, 40, 14], [30, 88, 14], [98, 88, 14], [12, R, 11], [116, R, 11], [60, 8, 9], [68, 120, 9]]; pts.forEach(([x, y, r], i) => star(x, y, r, -Math.PI / 2 + (i ? rnd() * 0.5 : 0), fg)); };
  const swirl = (col, rad, a0, a1, w) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.arc(R, R, rad, a0, a1); g.stroke(); };
  const disc = (col0, col1) => { const gr = g.createRadialGradient(R * 0.8, R * 0.7, 4, R, R, R * 1.2); gr.addColorStop(0, col0); gr.addColorStop(1, col1); g.fillStyle = gr; g.fillRect(0, 0, S, S); };
  if (id === 'ch1') stars('#f4f4f4', '#14161c', 24);
  else if (id === 'ch2') stars('#f0f4ff', '#1b3f9a', 24);
  else if (id === 'ch3') { stars('#f4e6b0', '#9a7210', 24); }
  else if (id === 'ch4') stars('#16171b', '#d9dbe0', 24);
  else if (id === 'ch5') { stars('#0c1030', '#7fd0ff', 22); g.strokeStyle = 'rgba(127,208,255,.45)'; g.lineWidth = 2; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(R, R, 20 + i * 14, 0.5 + i, 2.2 + i); g.stroke(); } }
  else if (id === 'ch6') stars('#f7f1f1', '#c3122d', 24);
  else if (id === 'gm1') { fill('#f6f6f6'); g.fillStyle = '#e53935'; g.fillRect(0, 0, S, R - 6); g.fillStyle = '#111'; g.fillRect(0, R - 6, S, 12); g.beginPath(); g.arc(R, R, 17, 0, 7); g.fillStyle = '#111'; g.fill(); g.beginPath(); g.arc(R, R, 11, 0, 7); g.fillStyle = '#f6f6f6'; g.fill(); }
  else if (id === 'gm2') { fill('#1a1c26'); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const v = rnd(); g.fillStyle = v > 0.7 ? '#f4f4f4' : v > 0.4 ? '#5b6bff' : '#2a2e45'; g.fillRect(x * 8, y * 8, 8, 8); } }
  else if (id === 'gm3') { fill('#06070d'); [['#00e5ff', 54], ['#ff2bd6', 40], ['#8cff00', 26], ['#fff', 12]].forEach(([col, r]) => { g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.arc(R, R, r, 0, 7); g.stroke(); }); }
  else if (id === 'gm4') { fill('#0b0f1a'); g.strokeStyle = '#22d3ee'; g.lineWidth = 2; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16, S); g.stroke(); g.beginPath(); g.moveTo(0, i * 16); g.lineTo(S, i * 16); g.stroke(); } g.fillStyle = '#e879f9'; g.beginPath(); g.arc(R, R, 10, 0, 7); g.fill(); }
  else if (id === 'gm5') { disc('#ffe66d', '#b91c1c'); g.fillStyle = '#3b0a0a'; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(rnd() * S, rnd() * S, 6 + rnd() * 14, 3 + rnd() * 7, rnd() * 3, 0, 7); g.fill(); } g.strokeStyle = '#fff3b0'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(rnd() * S, rnd() * S); g.lineTo(rnd() * S, rnd() * S); g.stroke(); } }
  else if (id === 'gm6') { fill('#101018'); ['#ff2d55', '#00e5ff', '#ffffff'].forEach((col, k) => { g.fillStyle = col; for (let i = 0; i < 9; i++) g.fillRect(rnd() * S, rnd() * S, 12 + rnd() * 50, 3 + rnd() * 8); }); }
  else if (id === 'pl1') { disc('#6a2c91', '#2b0a45'); swirl('#ff2a9e', 44, 0.2, 2.6, 10); swirl('#00e5ff', 30, 2.8, 5.6, 8); swirl('#fff', 56, 3.5, 5.0, 5); }
  else if (id === 'pl2') { disc('#4a1d78', '#1b0733'); swirl('#00e5ff', 48, 0, 3, 12); swirl('#ff2a9e', 34, 3, 6, 10); swirl('#e6ff00', 60, 1, 2.2, 5); }
  else if (id === 'pl3') { disc('#d6ff00', '#7aa800'); swirl('#3b0764', 46, 0.5, 3.4, 12); swirl('#ff2a9e', 32, 3.6, 6.2, 9); }
  else if (id === 'pl4') { fill('#f6f3fb'); swirl('#3d195b', 50, 0.2, 2.8, 12); swirl('#9333ea', 36, 3, 5.8, 10); swirl('#00e5ff', 60, 3.4, 4.8, 5); }
  else if (id === 'pl5') { disc('#fff1b0', '#a87d0b'); swirl('#3d195b', 46, 0.3, 3, 11); swirl('#7a5200', 32, 3.2, 6, 8); }
  else if (id === 'pl6') { disc('#1c1233', '#07040f'); swirl('#a855f7', 48, 0, 2.8, 8); swirl('#22d3ee', 34, 3, 5.6, 7); star(R, R, 14, -Math.PI / 2, '#e9d5ff'); }
  else { const meta = ZKR_CL.find((x) => x[0] === id); const base = meta ? meta[2] : '#888'; disc(zkMix(base, '#ffffff', 0.45), zkMix(base, '#000000', 0.45)); g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 2; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(R, R, R * 0.96, R * 0.4, i * Math.PI / 3, 0, 7); g.stroke(); } }
  return c;
}
function zkMix(a, b, t) {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16)), x = p(a), y = p(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
function zkrBallTex(id) { return /^wc\d{4}$/.test(id) ? zkrWcTex(id) : /^(ch|gm|pl|cl)\d+$/.test(id) ? zkrExtraTex(id) : zkrBallTexOther(id); }

/* ---------------- cesped realista y fondos con textura ---------------- */
function zkrGrassTex() {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'), rnd = zkRng(11);
  g.fillStyle = '#2d7a33'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 40; i++) { const gr = g.createRadialGradient(rnd() * S, rnd() * S, 2, rnd() * S, rnd() * S, 50); g.fillStyle = `rgba(${rnd() < 0.5 ? '20,90,30' : '70,150,60'},.08)`; g.beginPath(); g.arc(rnd() * S, rnd() * S, 30 + rnd() * 40, 0, 7); g.fill(); }
  g.lineCap = 'round';
  for (let i = 0; i < 7000; i++) {
    const x = rnd() * S, y = rnd() * S, len = 3 + rnd() * 6, a = -Math.PI / 2 + (rnd() - 0.5) * 0.9;
    g.strokeStyle = `hsla(${95 + rnd() * 30},${45 + rnd() * 25}%,${22 + rnd() * 22}%,${0.35 + rnd() * 0.4})`; g.lineWidth = 0.8 + rnd() * 0.8;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke();
  }
  return c;
}
function zkrBgTex(id, col) {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'), rnd = zkRng(5);
  const rgb = (() => { const t = document.createElement('canvas').getContext('2d'); t.fillStyle = col; const v = t.fillStyle; return [1, 3, 5].map((i) => parseInt(v.substr(i, 2), 16)); })();
  const sh = (k) => `rgb(${rgb.map((v) => Math.max(0, Math.min(255, Math.round(v * k)))).join(',')})`;
  g.fillStyle = sh(1); g.fillRect(0, 0, S, S);
  if (id === 'concrete') { for (let i = 0; i < 900; i++) { g.fillStyle = sh(0.8 + rnd() * 0.45); g.globalAlpha = 0.5; g.fillRect(rnd() * S, rnd() * S, 1 + rnd() * 2, 1 + rnd() * 2); } g.globalAlpha = 0.4; g.strokeStyle = sh(0.6); for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(rnd() * S, rnd() * S); g.lineTo(rnd() * S, rnd() * S); g.stroke(); } }
  else if (id === 'checker') { g.fillStyle = sh(1.35); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) g.fillRect(i * 32, j * 32, 32, 32); }
  else if (id === 'diagonal') { g.fillStyle = sh(1.3); for (let i = -4; i < 12; i++) { g.beginPath(); g.moveTo(i * 16, S); g.lineTo(i * 16 + 8, S); g.lineTo(i * 16 + 8 + S, 0); g.lineTo(i * 16 + S, 0); g.fill(); } }
  else if (id === 'dots') { g.fillStyle = sh(1.5); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.beginPath(); g.arc(16 + i * 32, 16 + j * 32, 5, 0, 7); g.fill(); } }
  else if (id === 'hex') { g.strokeStyle = sh(1.5); g.lineWidth = 2; for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) { const cx = i * 36 + (j % 2) * 18, cy = j * 31; g.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; g.lineTo(cx + Math.cos(a) * 20, cy + Math.sin(a) * 20); } g.closePath(); g.stroke(); } }
  else if (id === 'waves') { g.strokeStyle = sh(1.4); g.lineWidth = 3; for (let j = 0; j < 6; j++) { g.beginPath(); for (let x = 0; x <= S; x += 4) g.lineTo(x, j * 22 + Math.sin(x / 10 + j) * 6); g.stroke(); } }
  else { for (let i = 0; i < 1800; i++) { g.fillStyle = sh(0.7 + rnd() * 0.7); g.globalAlpha = 0.5; g.fillRect(rnd() * S, rnd() * S, 2, 2); } }
  return c;
}
const ZKR_BGTEX = [['concrete', ['Concreto', 'Concrete']], ['checker', ['Cuadros', 'Checker']], ['diagonal', ['Diagonal', 'Diagonal']], ['dots', ['Puntos', 'Dots']], ['hex', ['Hexagonos', 'Hexagons']], ['waves', ['Ondas', 'Waves']], ['noise', ['Ruido', 'Noise']]];


/* ---------------- sintetizador de sonidos (sin archivos) ---------------- */
function zkrSynth(id, sr) {
  const rnd = zkRng(id.length * 977 + id.charCodeAt(0));
  const T = { boing: 0.4, bottle: 0.5, glass: 0.9, can: 0.3, drop: 0.25, cork: 0.25, door: 0.3, metal: 0.8, clap: 0.2, bongo: 0.3, cowbell: 0.5, xylo: 0.6, pop: 0.18, click: 0.06, wood: 0.18, drum: 0.45, snare: 0.3, bubble: 0.25, beep: 0.16, laser: 0.3, coin: 0.5, chime: 1.0, bell: 1.6, whistle: 0.7, horn: 0.7, airhorn: 1.3, applause: 2.4, cheer: 2.4 }[id] || 0.2;
  const n = Math.max(1, Math.floor(T * sr)), d = new Float32Array(n), TP = Math.PI * 2;
  const env = (t, a, dec) => Math.min(1, t / a) * Math.exp(-t * dec);
  let lp = 0, hp = 0, ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr; let v = 0;
    switch (id) {
      case 'boing': { const f = 220 + 160 * Math.sin(TP * 9 * t) * Math.exp(-t * 4); ph += TP * f / sr; v = Math.sin(ph) * env(t, 0.003, 6); break; }
      case 'bottle': { const f = 520 + 40 * Math.exp(-t * 20); ph += TP * f / sr; v = (Math.sin(ph) * 0.8 + (rnd() * 2 - 1) * 0.08) * env(t, 0.004, 9); break; }
      case 'glass': v = [2100, 3150, 4730, 6100].reduce((a, f, j) => a + Math.sin(TP * f * t) / (1 + j * 0.8), 0) * env(t, 0.0005, 6.5) * 0.5; break;
      case 'can': v = (Math.sin(TP * 1250 * t) * 0.6 + Math.sin(TP * 2310 * t) * 0.5 + (rnd() * 2 - 1) * 0.3) * env(t, 0.0005, 22); break;
      case 'drop': { const f = 500 + 1500 * Math.exp(-t * 28); ph += TP * f / sr; v = Math.sin(ph) * env(t, 0.002, 16); break; }
      case 'cork': { const f = 180 + 700 * Math.exp(-t * 45); ph += TP * f / sr; v = (Math.sin(ph) * 0.9 + (rnd() * 2 - 1) * 0.25 * Math.exp(-t * 60)) * env(t, 0.001, 18); break; }
      case 'door': v = (Math.sin(TP * 95 * t) * 0.9 + Math.sin(TP * 190 * t) * 0.4 + (rnd() * 2 - 1) * 0.35 * Math.exp(-t * 80)) * env(t, 0.001, 13); break;
      case 'metal': v = [1, 1.59, 2.14, 2.65, 3.5].reduce((a, k, j) => a + Math.sin(TP * 480 * k * t) / (1 + j), 0) * env(t, 0.0005, 5) * 0.5; break;
      case 'clap': { const g1 = (t % 0.025 < 0.006 ? 1 : 0.35); v = (rnd() * 2 - 1) * g1 * Math.exp(-t * 28); lp += (v - lp) * 0.55; v = lp; break; }
      case 'bongo': { const f = 330 + 120 * Math.exp(-t * 35); ph += TP * f / sr; v = Math.sin(ph) * env(t, 0.001, 14) + (rnd() * 2 - 1) * 0.12 * Math.exp(-t * 120); break; }
      case 'cowbell': v = (Math.sign(Math.sin(TP * 562 * t)) * 0.5 + Math.sign(Math.sin(TP * 845 * t)) * 0.5) * env(t, 0.001, 7) * 0.6; break;
      case 'xylo': v = (Math.sin(TP * 1046 * t) + 0.3 * Math.sin(TP * 4180 * t)) * env(t, 0.001, 7) * 0.7; break;
      case 'pop': { const f = 160 + 480 * Math.exp(-t * 38); ph += TP * f / sr; v = Math.sin(ph) * env(t, 0.002, 22); break; }
      case 'click': v = ((rnd() * 2 - 1) * 0.6 + Math.sin(TP * 2200 * t) * 0.5) * Math.exp(-t * 130); break;
      case 'wood': v = (Math.sin(TP * 880 * t) + 0.5 * Math.sin(TP * 1320 * t)) * env(t, 0.001, 30); break;
      case 'drum': { const f = 50 + 110 * Math.exp(-t * 18); ph += TP * f / sr; v = Math.sin(ph) * env(t, 0.002, 8) + (rnd() * 2 - 1) * 0.3 * Math.exp(-t * 90); break; }
      case 'snare': v = (rnd() * 2 - 1) * 0.7 * Math.exp(-t * 16) + Math.sin(TP * 190 * t) * 0.5 * Math.exp(-t * 22); break;
      case 'bubble': { const f = 300 + 900 * Math.min(1, t * 9); ph += TP * f / sr; v = Math.sin(ph) * env(t, 0.004, 14); break; }
      case 'beep': v = Math.sin(TP * 880 * t) * (t < 0.01 ? t / 0.01 : t > 0.13 ? Math.max(0, (0.16 - t) / 0.03) : 1); break;
      case 'laser': { const f = 1900 * Math.exp(-t * 7) + 160; ph += TP * f / sr; v = Math.sign(Math.sin(ph)) * 0.45 * env(t, 0.002, 7); break; }
      case 'coin': { const f = t < 0.07 ? 988 : 1319; v = Math.sin(TP * f * t) * (t < 0.07 ? 1 : env(t - 0.07, 0.002, 7)) * 0.9; break; }
      case 'chime': v = (Math.sin(TP * 1320 * t) + 0.5 * Math.sin(TP * 1980 * t) + 0.25 * Math.sin(TP * 2640 * t)) * env(t, 0.002, 4.5) * 0.6; break;
      case 'bell': v = [1, 2.76, 5.4, 8.93].reduce((s, k, j) => s + Math.sin(TP * 660 * k * t) / (1 + j), 0) * env(t, 0.002, 3) * 0.5; break;
      case 'whistle': { const f = 2800 + Math.sin(TP * 30 * t) * 90; ph += TP * f / sr; v = (Math.sin(ph) * 0.7 + (rnd() * 2 - 1) * 0.12) * Math.min(1, t / 0.03) * Math.min(1, (T - t) / 0.08); break; }
      case 'horn': v = ((((220 * t) % 1) * 2 - 1) * 0.5 + (((330 * t) % 1) * 2 - 1) * 0.35) * Math.min(1, t / 0.03) * Math.min(1, (T - t) / 0.1); break;
      case 'airhorn': v = [440, 554, 659].reduce((s, f) => s + ((((f * t) % 1) * 2 - 1) * 0.28), 0) * Math.min(1, t / 0.02) * Math.min(1, (T - t) / 0.25); break;
      case 'applause': { const c = rnd(); const x = (rnd() * 2 - 1) * (c > 0.985 ? 1 : 0.22); lp += (x - lp) * 0.5; hp += (lp - hp) * 0.02; v = (lp - hp) * 1.6 * Math.min(1, t / 0.15) * Math.min(1, (T - t) / 0.6); break; }
      case 'cheer': { const x = rnd() * 2 - 1; lp += (x - lp) * 0.12; hp += (lp - hp) * 0.01; const swell = Math.sin(Math.PI * Math.min(1, t / T)) ** 0.7; v = (lp - hp) * 3 * swell * (0.8 + 0.2 * Math.sin(TP * 7 * t)) + Math.sin(TP * (420 + 80 * swell) * t) * 0.05 * swell; break; }
      default: v = 0;
    }
    d[i] = v;
  }
  let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(d[i]));
  if (pk > 0) for (let i = 0; i < n; i++) d[i] /= pk;
  return d;
}
/* devuelve un AudioBuffer del sonido con el volumen (0-100) aplicado */
function zkrSoundBuffer(actx, id, vol) {
  const sr = actx.sampleRate, src = id === 'none' ? new Float32Array(Math.floor(sr * 0.02)) : zkrSynth(id, sr);
  const b = actx.createBuffer(1, src.length, sr), o = b.getChannelData(0), k = 0.9 * Math.max(0, Math.min(100, vol)) / 100;
  for (let i = 0; i < src.length; i++) o[i] = src[i] * k;
  return b;
}
