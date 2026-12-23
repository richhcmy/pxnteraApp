/* pxnteraApp - Musica. Vive en la ventana principal para no cortarse al entrar o salir de partidas. */
(() => {
  'use strict';
  const isTop = window === window.top;
  const hot = (e) => e.altKey && !e.ctrlKey && e.code === 'KeyM';
  window.addEventListener('keydown', (e) => {
    if (!hot(e)) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (isTop) window.__pxOpenMusic(); else window.top.postMessage({ pxMusic: 1 }, '*');
  }, true);
  if (!isTop) return;
  window.addEventListener('message', (e) => { if (e.data && e.data.pxMusic === 1 && /haxball\.com$/.test(new URL(e.origin).hostname)) window.__pxOpenMusic(); });

  let host, $, frame = null, audio = null, queue = [], pos = -1, playing = false, slot = null;
  let data = { key: '', saved: [], vol: 70 };
  const store = () => chrome.storage.local.set({ pxMusicData: data });
  chrome.storage.local.get('pxMusicData', (r) => { Object.assign(data, (r && r.pxMusicData) || {}); if ($) { $('#vol').value = data.vol; $('#key').value = data.key; show(data.saved, true); } });

  const HTML = `<style>
  *{box-sizing:border-box;font-family:system-ui,sans-serif}
  .w{position:fixed;left:-9999px;top:0;width:700px;height:460px;display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);grid-template-rows:minmax(0,1fr);gap:16px;color:#fff;z-index:2147483100;overflow:hidden}
  .col{display:flex;flex-direction:column;gap:8px;min-height:0;overflow:auto}
  .r{display:flex;gap:6px;align-items:center}
  input[type=text],input[type=password]{flex:1;min-width:0;background:#1c1d23;border:1px solid #33343c;color:#fff;border-radius:9px;padding:8px 10px}
  button{background:#26272e;color:#fff;border:0;border-radius:9px;padding:8px 11px;cursor:pointer}
  button:hover{background:#3a3b45}
  #screen iframe{display:block;width:100%;height:200px;border:0;border-radius:10px}
  #list{overflow:auto;min-height:60px;flex:1}
  .it{display:flex;gap:6px;align-items:center;padding:4px 0}
  .it span{flex:1;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer}
  .it.on span{color:#ff5a5a;font-weight:700}
  small,summary{color:#9a9ba5;font-size:12px}
  .fab{position:fixed;right:8px;top:50%;width:34px;height:34px;padding:0;border-radius:50%;opacity:.55;z-index:2147482000;display:none}
  </style>
  <button class="fab" title="Música (Alt+M)">♪</button>
  <div class="w">
    <div class="col">
      <div class="r"><input id="q" type="text" placeholder="Canción, artista o enlace de YouTube / Spotify"><button id="go">Buscar</button></div>
      <small id="msg"></small>
      <div id="screen"></div>
      <div class="r"><button id="prev">⏮</button><button id="pp">⏯</button><button id="next">⏭</button><input id="vol" type="range" min="0" max="100" style="flex:1;min-width:0"></div>
      <details><summary>Activar la búsqueda por nombre</summary><div class="r"><input id="key" type="password" placeholder="Clave de YouTube Data API v3"><button id="savekey">Guardar</button></div></details>
    </div>
    <div class="col">
      <div class="r"><button id="mine">Mi lista</button><button id="files">Archivos de mi PC</button><input id="file" type="file" accept="audio/*" multiple hidden></div>
      <div id="list"></div>
    </div>
  </div>`;

  const say = (t) => { $('#msg').textContent = t || ''; };
  const decode = (s) => new DOMParser().parseFromString(s, 'text/html').documentElement.textContent;

  function parseLink(t) {
    let u; try { u = new URL(t); } catch (e) { return null; }
    const h = u.hostname.replace(/^(www|m|music)\./, '');
    if (h === 'youtu.be' || h === 'youtube.com') {
      const id = h === 'youtu.be' ? u.pathname.slice(1) : u.searchParams.get('v') || (u.pathname.match(/\/(?:shorts|live|embed)\/([\w-]{11})/) || [])[1];
      const pl = u.searchParams.get('list');
      if (/^[\w-]{11}$/.test(id || '')) return { type: 'yt', id, title: 'YouTube ' + id };
      if (/^[\w-]+$/.test(pl || '')) return { type: 'ytl', id: pl, title: 'Playlist de YouTube' };
    }
    if (h === 'open.spotify.com') {
      const m = u.pathname.match(/\/(track|album|playlist|artist|episode|show)\/(\w+)/);
      if (m) return { type: 'sp', id: m[1] + '/' + m[2], title: 'Spotify (' + m[1] + ')' };
    }
    return null;
  }

  const send = (func, args = []) => { if (frame) frame.contentWindow.postMessage(JSON.stringify({ event: 'command', func, args }), '*'); };
  const setVol = () => { if (audio) audio.volume = data.vol / 100; send('setVolume', [data.vol]); };

  function stop() {
    if (audio) { audio.pause(); audio = null; }
    frame = null; $('#screen').textContent = '';
  }

  function play(i) {
    if (!queue.length) return;
    pos = (i + queue.length) % queue.length;
    const t = queue[pos];
    stop(); say(t.title); playing = true;
    if (t.type === 'file') {
      audio = new Audio(t.url); audio.volume = data.vol / 100;
      audio.onended = () => play(pos + 1);
      audio.play().catch(() => say('No se puede reproducir ese archivo'));
    } else {
      const f = document.createElement('iframe');
      f.allow = 'autoplay; encrypted-media';
      f.referrerPolicy = 'strict-origin-when-cross-origin';
      if (t.type === 'sp') f.src = 'https://open.spotify.com/embed/' + t.id;
      else {
        const base = t.type === 'yt' ? 'https://www.youtube.com/embed/' + t.id + '?' : 'https://www.youtube.com/embed/videoseries?list=' + t.id + '&';
        f.src = base + 'autoplay=1&enablejsapi=1&origin=' + encodeURIComponent(location.origin);
        frame = f;
        f.onload = () => { f.contentWindow.postMessage(JSON.stringify({ event: 'listening' }), '*'); setTimeout(setVol, 800); };
      }
      $('#screen').appendChild(f);
    }
    mark();
  }

  window.addEventListener('message', (e) => {
    if (!frame || e.source !== frame.contentWindow) return;
    let m; try { m = JSON.parse(e.data); } catch (_) { return; }
    const state = m.event === 'onStateChange' ? m.info : m.info && m.info.playerState;
    if (typeof state === 'number') {
      playing = state === 1 || state === 3;
      if (state === 0 && queue[pos].type === 'yt' && queue.length > 1) play(pos + 1);
    }
    if (m.event === 'onError') say('Ese vídeo no se puede reproducir aquí. Prueba otro.');
  });

  const same = (a, b) => a.type === b.type && a.id === b.id;
  function mark() { [...$('#list').children].forEach((el) => el.classList.toggle('on', !!queue[pos] && el.dataset.k === queue[pos].type + queue[pos].id)); }

  function show(items, mine) {
    const list = $('#list'); list.textContent = '';
    if (!items.length) { const s = document.createElement('small'); s.textContent = mine ? 'Tu lista está vacía. Guarda canciones con +.' : 'Sin resultados.'; list.appendChild(s); return; }
    items.forEach((t, i) => {
      const row = document.createElement('div'); row.className = 'it'; row.dataset.k = t.type + t.id;
      const name = document.createElement('span'); name.textContent = t.title; name.title = t.title;
      name.onclick = () => { queue = items.slice(); play(i); };
      row.appendChild(name);
      if (t.type !== 'file') {
        const b = document.createElement('button'); b.textContent = mine ? '×' : '+';
        b.onclick = () => {
          if (mine) { data.saved = data.saved.filter((s) => !same(s, t)); store(); show(data.saved, true); return; }
          if (!data.saved.some((s) => same(s, t))) { data.saved.push(t); store(); }
          b.textContent = '✓';
        };
        row.appendChild(b);
      }
      list.appendChild(row);
    });
    mark();
  }

  async function search() {
    const q = $('#q').value.trim(); if (!q) return;
    const link = parseLink(q);
    if (link) { queue = [link]; show(queue); play(0); return; }
    if (!data.key) { $('details').open = true; say('Para buscar por nombre pega abajo tu clave gratuita. Los enlaces funcionan sin ella.'); return; }
    say('Buscando…');
    try {
      const p = new URLSearchParams({ part: 'snippet', type: 'video', videoEmbeddable: 'true', maxResults: '20', q, key: data.key });
      const r = await fetch('https://www.googleapis.com/youtube/v3/search?' + p);
      if (!r.ok) throw new Error(r.status);
      const j = await r.json();
      say(''); show(j.items.map((v) => ({ type: 'yt', id: v.id.videoId, title: decode(v.snippet.title) })));
    } catch (e) { say('No se pudo buscar. Revisa la clave o el límite diario.'); }
  }

  function build() {
    host = document.createElement('div'); host.id = 'px-music';
    const sh = host.attachShadow({ mode: 'open' }); sh.innerHTML = HTML;
    $ = (s) => sh.querySelector(s);
    ['keydown', 'keyup', 'keypress'].forEach((ev) => host.addEventListener(ev, (e) => e.stopPropagation()));
    $('.fab').onclick = () => window.__pxOpenMusic();
    host.addEventListener('keydown', (e) => { if (e.key === 'Escape') window.__pxClosePanel(); });
    $('#go').onclick = search;
    $('#q').addEventListener('keydown', (e) => { if (e.key === 'Enter') search(); });
    $('#prev').onclick = () => play(pos - 1);
    $('#next').onclick = () => play(pos + 1);
    $('#pp').onclick = () => {
      playing = !playing;
      if (audio) { if (playing) audio.play(); else audio.pause(); } else send(playing ? 'playVideo' : 'pauseVideo');
    };
    $('#vol').value = data.vol;
    $('#vol').oninput = (e) => { data.vol = +e.target.value; setVol(); };
    $('#vol').onchange = store;
    $('#mine').onclick = () => show(data.saved, true);
    $('#files').onclick = () => $('#file').click();
    $('#file').onchange = (e) => {
      const items = [...e.target.files].map((f) => { const url = URL.createObjectURL(f); return { type: 'file', id: url, url, title: f.name }; });
      if (!items.length) return;
      queue = items; show(items); play(0);
    };
    $('#key').value = data.key;
    $('#savekey').onclick = () => { data.key = $('#key').value.trim(); store(); $('details').open = false; say(data.key ? 'Clave guardada. Ya puedes buscar.' : ''); };
    show(data.saved, true);
    document.documentElement.appendChild(host);
  }

  /* el reproductor no se mete dentro del panel (se cortaria al cerrarlo): se coloca encima del hueco de la seccion */
  function follow() {
    const w = $('.w'), on = !!slot && slot.isConnected;
    if (on) {
      const r = slot.getBoundingClientRect();
      Object.assign(w.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
      requestAnimationFrame(follow);
    } else { slot = null; w.style.left = '-9999px'; }
  }
  window.__pxMusic = { mount(el) { if (!host) build(); const idle = !slot; slot = el; if (idle) requestAnimationFrame(follow); } };

  /* en partida queda un boton pequeno para volver a la musica si hay algo puesto */
  setInterval(() => {
    if (!host) return;
    const bar = document.getElementById('px-top');
    $('.fab').style.display = !slot && pos >= 0 && bar && bar.style.display === 'none' ? 'block' : 'none';
  }, 500);
})();
