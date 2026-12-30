{
const $ = id => document.getElementById(id), uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const { TOOLS, PAPERS, FONTS } = Ink, RES = 2; // píxeles de lienzo por unidad de página

/* ---------- Iconos ---------- */
const ic = (d, s = 24) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I = {
  back: ic('<path d="M15 5l-7 7 7 7"/>'), next: ic('<path d="M9 5l7 7-7 7"/>'), plus: ic('<path d="M12 5v14M5 12h14"/>'),
  undo: ic('<path d="M4 9h10a6 6 0 010 12h-3M4 9l5-5M4 9l5 5"/>'), redo: ic('<path d="M20 9H10a6 6 0 000 12h3M20 9l-5-5M20 9l-5 5"/>'),
  sheet: ic('<path d="M6 3h12v18H6zM9 8h6M9 12h6M9 16h6"/>'), down: ic('<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>', 20),
  fit: ic('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', 20), bin: ic('<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>', 20),
  copy: ic('<path d="M9 9h11v11H9zM15 9V4H4v11h5"/>', 20), left: ic('<path d="M12 19V5M6 11l6-6 6 6"/>', 20),
  text: ic('<path d="M5 7V4h14v3M12 4v16M9 20h6"/>'), photo: ic('<path d="M3 5h18v14H3zM3 16l5-5 5 5 3-3 5 4"/><circle cx="15.5" cy="9" r="1.5"/>'),
  layers: ic('<path d="M12 3l9 5-9 5-9-5zM3 12.5l9 5 9-5M3 17l9 5 9-5"/>'), eye: ic('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', 22), noeye: ic('<path d="M4 4l16 16M9.5 5.3A9 9 0 0112 5c6 0 10 7 10 7a17 17 0 01-3 3.6M6 7.5A17 17 0 002 12s4 7 10 7a9 9 0 004-1"/>', 22), lower: ic('<path d="M12 5v14M6 13l6 6 6-6"/>', 20),
  note: ic('<path d="M4 4h16v10l-6 6H4zM20 14h-6v6M8 9h8M8 13h4"/>'),
  case: ic('<path d="M3 9h18v9a2 2 0 01-2 2H5a2 2 0 01-2-2zM3 9l2-4h14l2 4M10 13h4"/>'), fold: ic('<path d="M5 9l7 7 7-7"/>'),
  dir: ic('<path d="M3 6h6l2 3h10v10H3z"/>', 22), two: ic('<path d="M3 5h18v14H3zM12 5v14"/>'), swap: ic('<path d="M4 9h15l-4-4M20 15H5l4 4"/>', 20),
  join: ic('<path d="M12 3v11M7.5 9.5L12 14l4.5-4.5M4 14v6h16v-6"/>', 20),
  dots: ic('<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>'), pin: ic('<path d="M9 4h6l-1 6 3 3H7l3-3zM12 13v7"/>', 18),
  disk: ic('<path d="M5 4h11l4 4v12H4V5a1 1 0 011-1zM8 4v5h7V4M8 20v-6h8v6"/>'),
  min: ic('<path d="M6 17h12"/>', 20), x: ic('<path d="M6 6l12 12M18 6L6 18"/>', 20),
  pal: ic('<path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/>', 19),
  hold: ic('<path d="M5 9h14M5 15h14"/>', 20),
  ruler: ic('<path d="M3 16L16 3l5 5L8 21zM7 12l2 2M10 9l3 3M13 6l2 2"/>')
};
const penSvg = (t, c) => {
  const body = { // punta (color), cuerpo
    pen: `<path d="M17 0l5 16H12z" fill="#aab4bd"/><path d="M17 0l1.6 5h-3.2z" fill="${c}"/><path d="M12 16h10l3 12H9z" fill="${c}"/><path d="M9 28h16v52H9z" fill="#3a4652"/><path d="M9 28h5v52H9z" fill="#55636f"/>`,
    brush: `<path d="M17 0c6 9 7 13 5 22H12C10 13 13 9 17 0z" fill="${c}"/><path d="M12 22h10l1 12H11z" fill="#c9a24a"/><path d="M12 22h4v12h-5z" fill="#e6c877"/><path d="M11 34h12l2 46H9z" fill="#a5522e"/><path d="M11 34h4l-1 46H9z" fill="#c46a41"/>`,
    marker: `<path d="M13 4q4-5 8 0v12h-8z" fill="${c}"/><path d="M9 16h16v9H9z" fill="#2b3036"/><path d="M6 25h22v55H6z" fill="#eceff1" stroke="#b7c0c6"/><path d="M6 34h22v9H6z" fill="${c}"/>`,
    pencil: `<path d="M17 0l9 22H8z" fill="#f0cfa0"/><path d="M17 0l3.3 8h-6.6z" fill="${c}"/><path d="M8 22h18v58H8z" fill="#f2b51d"/><path d="M8 22h6v58H8z" fill="#ffd257"/><path d="M20 22h6v58h-6z" fill="#d1940c"/>`,
    hl: `<path d="M12 8l10-6v14H12z" fill="${c}"/><path d="M9 16h16l2 10H7z" fill="#2b3036"/><path d="M5 26h24v54H5z" fill="${c}"/><path d="M5 26h7v54H5z" fill="#fff" opacity=".35"/>`,
    lasso: `<path d="M17 1l8 19H9z" fill="#1f7ae0"/><path d="M9 20h16v60H9z" fill="#e9f1fb" stroke="#1f7ae0" stroke-width="2" stroke-dasharray="5 4"/>`,
    eraser: `<path d="M6 8q0-6 6-6h10q6 0 6 6v20H6z" fill="#f08d9b"/><path d="M6 8q0-6 6-6v26H6z" fill="#f8b3bd"/><path d="M4 26h26v54H4z" fill="#2f6fb5"/><path d="M4 34h26v6H4z" fill="#fff"/>`
  }[t];
  return `<svg viewBox="0 0 34 80" aria-hidden="true">${body}</svg>`;
};

const bucketSvg = c => ic(`<path d="M4 11l8-8 8 8-7.5 7.5a1.5 1.5 0 01-2 0z"/><path d="M5 11.5h14.5l-7 7a1.5 1.5 0 01-2 0z" fill="${esc(c)}" stroke="none"/><path d="M4 11l8-8 8 8-7.5 7.5a1.5 1.5 0 01-2 0zM12 3L9.500 .8"/><path d="M21 15.500c1.300 2 1.600 2.800 1.600 3.600a1.600 1.600 0 01-3.200 0c0-.8.3-1.600 1.600-3.600z" fill="${esc(c)}"/>`);

/* ---------- Estado ---------- */
const BLACK = '#17191c', WHITE = '#ffffff';
const COLORS = [[BLACK, 'Negro'], [WHITE, 'Blanco'], ['#1f56d8', 'Azul'], ['#e0302b', 'Rojo'], ['#1d9a4b', 'Verde'], ['#f08a12', 'Naranja'], ['#8a3fd1', 'Morado']];
const HL = [['#ffe94a', 'Amarillo'], ['#a5f27c', 'Verde'], ['#8fe3ff', 'Celeste'], ['#ffb0d6', 'Rosa'], ['#ffc37a', 'Naranja'], ['#d3b8ff', 'Lila']];
const FILLS = [['#ffd84a', 'Amarillo'], ['#ff9db0', 'Rosa'], ['#8fd3f4', 'Celeste'], ['#9bdc8a', 'Verde claro'], ['#ffb066', 'Naranja'], ['#e0302b', 'Rojo'], ['#1f56d8', 'Azul'], [WHITE, 'Blanco']];
const prefs = Object.assign({ tool: 'pen', finger: true, shapes: true, part: false, unfill: false, out: null, dockMin: false, pagesMin: false, ruler: false, angle: 0, g: Ink.GRID, color: { pen: BLACK, brush: '#1f56d8', marker: '#e0302b', pencil: BLACK, hl: HL[0][0], text: BLACK, fill: '#ffd84a' }, size: { text: 28 }, font: 'normal' },
  (() => { try { return JSON.parse(localStorage.getItem('pizarra:prefs')) } catch { return null } })());
prefs.color.note ??= '#ffe66b'; prefs.color.fill ??= '#ffd84a'; if (prefs.tool === 'move') prefs.tool = 'lasso'; // ajustes de versiones anteriores
for (const t in TOOLS) prefs.size[t] ??= TOOLS[t].size;
const savePrefs = () => { try { localStorage.setItem('pizarra:prefs', JSON.stringify(prefs)) } catch {} };

let board = null, pages = [], cur = 0, sels = [], lifted = null, cutSel = null, note = null, noteEdit = null, editing = null, undo = [], redo = [], warned = false;
const bitmaps = Ink.pics; let saved = new Map(); // fotos listas para pintar; última versión guardada de cada hoja
const page = () => pages[cur], item = id => page().items.find(i => i.id === id);
const newPage = (o, like) => ({ id: uid(), layers: [{ id: 'c1', name: 'Capa 1' }], active: 'c1', o, bg: like ? like.bg : 'blank', paper: like ? like.paper : 'white', g: like ? like.g : prefs.g, items: [] });

const withLayers = p => p.layers && p.items.every(i => i.l) ? p : { ...p, layers: p.layers || [{ id: 'c1', name: 'Capa 1' }], active: p.active || 'c1', items: p.items.map(i => i.l ? i : { ...i, l: 'c1' }) }; // hojas de antes de las capas
const layerAt = () => Math.max(0, page().layers.findIndex(l => l.id === page().active)), layer = () => page().layers[layerAt()];

function toast(msg, act, fn) {
  const t = $('toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.t);
  if (act) { const b = document.createElement('button'); b.textContent = act; b.onclick = () => { t.hidden = true; fn(); }; t.append(b); }
  toast.t = setTimeout(() => t.hidden = true, act ? 6000 : 3500);
}

/* ---------- Guardar ---------- */
let saveT, saving = Promise.resolve();
const queueSave = () => { changed(); clearTimeout(saveT); saveT = setTimeout(calm, 400, flush); };
function calm(fn, n = 0) { if (act && n < 20) { const again = () => calm(fn, n + 1); if (fn === flush) saveT = setTimeout(again, 250); else thumbT = setTimeout(again, 250); } else fn(); } // nada pesado a mitad de un trazo
function flush() {
  clearTimeout(saveT); if (!board) return saving;
  const b = { ...board, pageIds: pages.map(p => p.id), updated: Date.now() }, ps = pages, keep = new Set(b.pageIds), done = saved; // done: con dos pizarras abiertas, cada una lleva la cuenta de lo suyo
  board = b;
  return saving = saving.then(async () => {
    for (const p of ps) if (done.get(p.id) !== p) { await Store.put('pages', p); done.set(p.id, p); }
    await Store.put('boards', b);
    for (const id of [...done.keys()]) if (!keep.has(id)) { await Store.del('pages', id); done.delete(id); }
  }).catch(() => { if (!warned) { warned = true; toast('No se ha podido guardar. Descarga el PDF para no perder nada.'); } });
}
addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', () => document.hidden && flush());

async function loadAssets(list) {
  const ids = new Set(list.flatMap(p => p.items.filter(i => i.t === 'i').map(i => i.asset)));
  for (const id of ids) if (!bitmaps.has(id)) {
    const a = await Store.get('assets', id);
    if (a) await decode(new Blob([a.data], { type: a.type })).then(b => bitmaps.set(id, b)).catch(() => {});
  }
}
function decode(blob) { // <img> respeta la orientación de las fotos del móvil
  return new Promise((res, rej) => { const i = new Image(), u = URL.createObjectURL(blob); i.onload = () => { URL.revokeObjectURL(u); res(i); }; i.onerror = () => { URL.revokeObjectURL(u); rej(new Error('imagen')); }; i.src = u; });
}

/* ---------- Cambios con deshacer ---------- */
const snap = () => ({ pages, cur });
function commit(next, at = cur) { undo.push(snap()); if (undo.length > 100) undo.shift(); redo = []; pages = next; cur = clamp(at, 0, next.length - 1); queueSave(); }
const withPage = p => pages.map((q, i) => i === cur ? p : q);
const setItems = items => commit(withPage({ ...page(), items }));
const patchItem = (id, d) => page().items.map(i => i.id === id ? { ...i, ...d } : i);
const liveItems = items => { pages = withPage({ ...page(), items }); queueSave(); }; // sin entrada propia en el historial
function travel(a, b) {
  closeEdit(); if (!a.length) return; b.push(snap()); const old = page().id, oldO = page().o;
  ({ pages, cur } = a.pop()); sels = []; queueSave(); refresh(old !== page().id || oldO !== page().o);
}

/* ---------- Pintar ---------- */
const ctx = {}; for (const [k, id] of [['below', 'cBelow'], ['base', 'cBase'], ['fill', 'cFill'], ['hl', 'cHl'], ['ink', 'cInk'], ['text', 'cText'], ['glass', 'cGlass'], ['above', 'cAbove']]) ctx[k] = $(id).getContext('2d');
function sizeCanvas() {
  const { w, h } = Ink.sizeOf(page()), top = layerAt() === page().layers.length - 1;
  $('page').style.width = w + 'px'; $('page').style.height = h + 'px';
  for (const k in ctx) { const c = ctx[k].canvas, none = top && (k === 'glass' || k === 'above'), W = none ? 1 : w * RES, H = none ? 1 : h * RES; c.hidden = none; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; painted = null; } ctx[k].setTransform(RES, 0, 0, RES, 0, 0); }
}
// En pantalla solo hay un lienzo, del tamaño de la ventana: junta los de la hoja con el zoom puesto. Así ampliar no gasta más memoria (en el iPad, componer ocho lienzos ampliados lo dejaba parado).
const scr = $('screen').getContext('2d'), ORDER = ['below', 'base', 'fill', 'hl', 'ink', 'text', 'glass', 'above']; let scrT = 0;
function blendAll(g) { // la hoja entera sobre g, en unidades de página
  const p = page(), { w, h } = Ink.sizeOf(p), b = Ink.hlBlend(p);
  for (const n of ORDER) { const q = ctx[n].canvas; if (q.hidden || q.width < 2) continue; g.globalCompositeOperation = n === 'hl' ? b.op : n === 'glass' ? 'multiply' : 'source-over'; g.globalAlpha = n === 'hl' ? b.alpha : 1; g.drawImage(q, 0, 0, w, h); }
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
}
function show() { if (!scrT) scrT = requestAnimationFrame(drawScreen); }
function drawScreen() {
  scrT = 0; if (!board) return; const c = scr.canvas, r = Math.min(2, devicePixelRatio || 1), W = Math.round(stage.clientWidth * r), H = Math.round(stage.clientHeight * r); if (!W || !H) return;
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } else { scr.setTransform(1, 0, 0, 1, 0, 0); scr.clearRect(0, 0, W, H); }
  scr.setTransform(r * view.z, 0, 0, r * view.z, r * view.x, r * view.y); scr.imageSmoothingQuality = 'medium'; blendAll(scr);
}
// Lo último pintado. Si en la misma hoja solo cambian unos trazos de la capa activa, se repinta solo el trozo que ocupan.
let painted = null, live = null;
const boxOf = i => { const b = Pick.box(i), m = i.t === 's' ? i.size : 8; return { x: b.x - m, y: b.y - m, w: b.w + 2 * m, h: b.h + 2 * m }; }; // con margen: pincel y lápiz pueden salir más anchos que su grosor
function patchOf(p, mine, w, h) {
  const o = painted, sketch = live && live.pts.length ? { ...live, pts: [...live.pts] } : null; if (!act) live = null;
  if (!o || ['id', 'o', 'bg', 'paper', 'g', 'layers', 'active'].some(k => o.p[k] !== p[k])) return null;
  const A = new Set(o.p.items), B = new Set(p.items); for (const [X, Y] of [[o.p.items, B], [p.items, A]]) for (const i of X) if (!Y.has(i) && i.l !== p.active) return null;
  const M = new Set(o.mine), N = new Set(mine), ch = [...o.mine.filter(i => !N.has(i)), ...mine.filter(i => !M.has(i))]; if (sketch) ch.push(sketch); if (!ch.length || ch.length > 60) return null;
  const same = o.mine.filter(i => N.has(i)), now = mine.filter(i => M.has(i)); if (same.some((i, k) => i !== now[k])) return null; // ha cambiado el orden
  const b = ch.map(boxOf), x = Math.max(0, Math.floor(Math.min(...b.map(q => q.x)))), y = Math.max(0, Math.floor(Math.min(...b.map(q => q.y)))), x2 = Math.min(w, Math.ceil(Math.max(...b.map(q => q.x + q.w)))), y2 = Math.min(h, Math.ceil(Math.max(...b.map(q => q.y + q.h))));
  return { x, y, w: Math.max(0, x2 - x), h: Math.max(0, y2 - y) };
}
function drawPatch(b, mine) {
  if (!b.w || !b.h) return; const K = [ctx.fill, ctx.hl, ctx.ink]; for (const c of K) { c.save(); c.beginPath(); c.rect(b.x, b.y, b.w, b.h); c.clip(); c.clearRect(b.x, b.y, b.w, b.h); }
  for (const i of mine) if ((i.t === 's' || i.t === 'f' || i.t === 'i' && i.e) && Pick.meet(boxOf(i), b)) Ink.stroke(i, ctx); for (const c of K) c.restore();
}
function lighten() { // los lienzos vacíos no se componen: en la tablet cada uno cuesta tanto como la hoja entera
  const its = layer().hidden ? [] : mineItems(), s = act && act.s, has = { base: i => i.t === 'i' && !i.e, fill: i => i.t === 'f' || i.t === 'i' && i.e, hl: i => i.tool === 'hl', text: i => i.t === 't' };
  for (const k in has) ctx[k].canvas.hidden = !(its.some(has[k]) || s && has[k](s)); show();
}
function snapshot(k) { // la hoja tal como está en pantalla, sin volver a dibujar sus trazos. null si ahora no vale
  const p = page(); if (!painted || painted.p.id !== p.id || lifted || editing || act) return null; const { w, h } = Ink.sizeOf(p), c = document.createElement('canvas'), g = c.getContext('2d'); c.width = Math.round(w * k); c.height = Math.round(h * k); g.imageSmoothingQuality = 'high'; g.scale(c.width / w, c.height / h); blendAll(g); return c;
}
function paint(what = 'all') {
  const p = page(), at = layerAt(), { w, h } = Ink.sizeOf(p), mine = layer().hidden ? [] : Ink.itemsOf(p, layer()).filter(i => !lifted || !lifted.includes(i.id));
  const bit = what === 'paper' || what === 'text' ? null : patchOf(p, mine, w, h);
  if (what === 'all' && !bit || what === 'paper') { Ink.paper(ctx.below, p); Ink.flatten(ctx.below, p, p.layers.slice(0, at), bitmaps); }
  if (what === 'all' && !bit && at < p.layers.length - 1) { ctx.glass.clearRect(0, 0, w, h); ctx.above.clearRect(0, 0, w, h); Ink.flatten(ctx.above, p, p.layers.slice(at + 1), bitmaps, ctx.glass); }
  if (what === 'paper') return show();
  if (what !== 'text' && what !== 'ink') Ink.drawPhotos(ctx.base, p, mine, bitmaps);
  if (what === 'all' || what === 'ink' || what === 'mine') { bit ? drawPatch(bit, mine) : Ink.drawInk(ctx, p, mine); painted = { p, mine }; }
  if (what !== 'ink') Ink.drawText(ctx.text, p, mine, editing && editing.id);
  lighten();
}
const thumbCache = new WeakMap(); // las hojas no se modifican, se sustituyen: la referencia vale de clave
function thumb(p, now) { // now: al momento. Si no, sale el papel y el dibujo llega cuando la app está quieta
  if (!thumbCache.has(p)) { const live = board && p === page() && snapshot(.3); if (live || now) thumbCache.set(p, live || Ink.compose(p, .3, bitmaps)); }
  const c = document.createElement('canvas'), { w, h } = Ink.sizeOf(p); c.width = Math.round(w * .3); c.height = Math.round(h * .3); const g = c.getContext('2d');
  if (thumbCache.has(p)) g.drawImage(thumbCache.get(p), 0, 0); else { g.fillStyle = PAPERS[p.paper].bg; g.fillRect(0, 0, c.width, c.height); c.pend = p; seen.observe(c); } return c;
}
const seen = new IntersectionObserver(l => { for (const e of l) e.isIntersecting ? waitT.add(e.target) : waitT.delete(e.target); nextThumb(); }, { rootMargin: '300px' }), waitT = new Set(); let thumbQ = 0, touched = 0;
function nextThumb() { // de una en una, solo las que se ven, y nunca mientras se toca la hoja
  if (thumbQ || !waitT.size) return; thumbQ = setTimeout(() => {
    thumbQ = 0; if (!board) return waitT.clear(); if (act || pinch || touches.size || performance.now() - touched < 400) return nextThumb();
    const c = [...waitT][0]; waitT.delete(c); seen.unobserve(c); if (c.isConnected) c.replaceWith(thumb(c.pend, true)); nextThumb();
  }, 60);
}
let thumbT;
const queueThumbs = () => { clearTimeout(thumbT); thumbT = setTimeout(calm, 500, drawThumbs); };
const thumbsVisible = () => getComputedStyle($('pages')).display !== 'none';
const sheetSig = () => pages.map(p => p.id + p.o).join() + '|' + cur + '|' + other;
function drawThumbs() {
  if (sorting) return; if (board) drawLayers();
  if (!board || !thumbsVisible()) return;
  const box = $('thumbs'), sig = sheetSig();
  if (drawThumbs.sig === sig && box.children.length === pages.length) { pages.forEach((p, i) => { if (drawThumbs.of[i] !== p) box.children[i].firstElementChild.replaceChildren(thumb(p)); }); drawThumbs.of = pages; return; } // mismas hojas: solo cambia el dibujo
  drawThumbs.sig = sig; drawThumbs.of = pages; const top = box.scrollTop, left = box.scrollLeft; box.textContent = '';
  pages.forEach((p, i) => {
    const d = document.createElement('div'); d.className = 'th'; d.dataset.o = p.o; d.dataset.drop = 'page'; d.dataset.v = i; if (i === cur) d.setAttribute('aria-current', 'true'); if (p.id === other) d.classList.add('also');
    const go = document.createElement('button'); go.className = 'go'; go.setAttribute('aria-label', 'Ir a la hoja ' + (i + 1)); go.append(thumb(p)); go.onclick = () => goTo(i);
    const row = document.createElement('div'); row.append(String(i + 1));
    if (i === cur) {
      const add = (icon, label, fn, off) => { const b = document.createElement('button'); b.innerHTML = icon; b.setAttribute('aria-label', label); b.title = label; b.disabled = !!off; b.onclick = fn; row.append(b); };
      row.textContent = '';
      add(I.copy, 'Duplicar hoja', () => { closeEdit(); const n = [...pages]; n.splice(i + 1, 0, { ...page(), id: uid() }); commit(n, i + 1); refresh(true); });
      add(I.bin, 'Eliminar hoja', delPage, pages.length < 2);
    }
    d.append(go, row); box.append(d);
  });
  box.scrollTop = top; box.scrollLeft = left;
  if (drawThumbs.at !== cur) { drawThumbs.at = cur; const c = box.children[cur]; if (c.offsetTop < box.scrollTop || c.offsetTop + c.offsetHeight > box.scrollTop + box.clientHeight || c.offsetLeft + c.offsetWidth > box.scrollLeft + box.clientWidth || c.offsetLeft < box.scrollLeft) c.scrollIntoView({ block: 'nearest', inline: 'center' }); }
}
function refresh(refit) {
  note = null; const flip = track(); sizeCanvas(); paint(); if (flip) applyView(); else if (refit) fit(); ui(); drawThumbs.sig === sheetSig() && thumbsVisible() ? (drawLayers(), queueThumbs()) : drawThumbs();
}
function ui() {
  $('undo').disabled = !undo.length; $('redo').disabled = !redo.length;
  $('prev').disabled = cur === 0; $('next').disabled = cur === pages.length - 1;
  $('count').textContent = `${cur + 1} de ${pages.length}`;
  $('editor').classList.toggle('mini', prefs.dockMin); $('editor').classList.toggle('busy', !!(editing || noteEdit || note || sels.length || optsOpen)); $('editor').classList.toggle('nopages', prefs.pagesMin);
  if (painted && painted.p.id === page().id) lighten(); drawOther(); drawTabs(); drawNotes(); drawFrame(); drawTools(); drawOpts(); if (!$('sheetMenu').hidden) drawMenu();
}

/* ---------- Vista: zoom y desplazamiento ---------- */
const view = { x: 0, y: 0, z: 1, fitted: true };
const stage = $('stage');
function applyView() {
  touched = performance.now();
  const { w, h } = Ink.sizeOf(page()), W = stage.clientWidth, H = stage.clientHeight, m = 60;
  view.x = clamp(view.x, m - w * view.z, W - m); view.y = clamp(view.y, m - h * view.z, H - m);
  $('page').style.transform = `translate(${view.x}px,${view.y}px) scale(${view.z})`;
  $('page').style.setProperty('--inv', 1 / view.z); show();
}
function fitTo(v, p, el) {
  const thin = innerWidth < 600, { w, h } = Ink.sizeOf(p), E = el.getBoundingClientRect(), A = $('panes').getBoundingClientRect(), bar = prefs.dockMin && (thin ? E.bottom > A.bottom - 9 : E.right > A.right - 9), W = el.clientWidth - (bar && !thin ? 60 : 0), H = el.clientHeight - 62 - (bar && thin ? 54 : 0); // hueco para el paginador y, en la mitad donde cae, la barra de materiales
  if (W < 20 || H < 20) return false;
  v.z = Math.min((W - 20) / w, (H - 24) / h); v.x = (W - w * v.z) / 2; v.y = (H - h * v.z) / 2 + 2; return v.fitted = true;
}
function fit() { if (fitTo(view, page(), stage)) applyView(); }

/* ---------- Dos hojas a la vez ---------- */
// #stage es siempre la hoja en la que se trabaja; #other enseña la otra. Al pasar de una a otra se cambian de lado, así que en pantalla no se mueve nada.
let other = null, shown = null, last = null; const ov = { x: 0, y: 0, z: 1, fitted: true }, hasPage = id => id && pages.some(p => p.id === id), numOf = id => pages.findIndex(p => p.id === id);
const near = () => (pages[cur + 1] || pages[cur - 1] || {}).id || null;
// guest: otra pizarra entera en la otra mitad, con sus hojas y su deshacer. Al tocarla, se intercambia con la activa.
let guest = null, parked = false; const otherPage = () => guest ? guest.pages[guest.cur] : pages[numOf(other)];
function swapSide() { $('panes').classList.toggle('flip'); const v = { ...view }; Object.assign(view, ov); Object.assign(ov, v); }
// Pizarras abiertas: tabs es su orden en las pestañas; las que no se ven (ni activa ni en la otra mitad) esperan en shelf con su estado.
let tabs = []; const shelf = new Map();
const iconBtn = (icon, label, fn) => { const b = mk('button'); b.innerHTML = icon; b.title = label; b.setAttribute('aria-label', label); b.onclick = fn; return b; };
const grab = () => ({ board, pages, cur, undo, redo, saved, shown, last }), wear = g => { ({ board, pages, cur, undo, redo, saved, shown, last } = g); sels = []; cutSel = null; note = null; $('toast').hidden = true; $('name').value = board.name; tint(board.folder); drawSave(); matchInk(); };
const leave = () => { if (document.activeElement === $('name')) $('name').blur(); closeEdit(); closePanels(true); flush(); };
async function obtain(id) { // de las abiertas o de lo guardado
  const g = shelf.get(id); if (g) return g; const n = await loadBoard(id); return n && { ...n, cur: 0, undo: [], redo: [], saved: new Map(n.pages.map(p => [p.id, p])), shown: null, last: null };
}
const addTab = id => { if (!tabs.includes(id)) { tabs.push(id); loadFile(id); } };
async function showTab(id) { // en la mitad en la que se está
  if (!board || id === board.id) return; if (guest && guest.board.id === id) { swapBoard(); if (parked) { view.fitted = true; fit(); } return; }
  const me = board.id, g = await obtain(id); if (!g || !board || board.id !== me || guest && guest.board.id === id) return;
  leave(); shelf.set(me, grab()); shelf.delete(id); if (other) { other = null; parked = false; } wear(g); addTab(id); view.fitted = true; refresh(true);
}
async function setGuest(id) { // en la otra mitad
  const me = board && board.id; if (!me || id === me) return; const g = await obtain(id); if (!g || !board || board.id !== me || guest && guest.board.id === id) return;
  if (guest) shelf.set(guest.board.id, guest); shelf.delete(id); other = null; guest = g; addTab(id); setSplit();
}
function closeTab(id) {
  if (tabs.length < 2) return; const i = tabs.indexOf(id), bye = o => autoSave(o.board, o.pages);
  if (shelf.has(id)) { bye(shelf.get(id)); shelf.delete(id); }
  else if (guest && guest.board.id === id) { bye(guest); guest = null; setSplit(); }
  else { leave(); bye(grab()); if (guest) { const g = guest; guest = null; wear(g); } else { const n = tabs[i + 1] || tabs[i - 1]; wear(shelf.get(n)); shelf.delete(n); other = null; } setSplit(); refresh(true); }
  tabs = tabs.filter(t => t !== id); drawTabs();
}
function drawTabs() {
  const box = $('tabs'); box.hidden = !board || tabs.length < 2; if (box.hidden) { box.textContent = ''; return; } const at = box.scrollLeft; let on;
  box.replaceChildren(...tabs.flatMap(id => {
    const o = openOf(id); if (!o) return []; const n = o.board.name || 'Sin nombre', d = mk('div', 'tab' + (guest === o ? ' also' : '')), b = mk('button', 'go', n), x = iconBtn(I.x, `Cerrar «${n}»`, () => closeTab(id)); b.title = n; b.onclick = () => showTab(id); if (id === board.id) { b.setAttribute('aria-current', 'true'); d.classList.add('on'); on = d; } d.append(b, x); return [d];
  }), iconBtn(I.plus, 'Abrir otra pizarra', () => pickBoard(showTab)));
  box.scrollLeft = at; if (on && drawTabs.at !== board.id) { drawTabs.at = board.id; on.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
}
function changeOther() { // tocar el nombre de la otra mitad
  const now = guest && guest.board.id, its = tabs.filter(t => t !== board.id && t !== now).map(t => [openOf(t).board.name || 'Sin nombre', () => setGuest(t)]);
  menu('¿Qué pones en esta mitad?', [...its, ['Otra pizarra…', () => pickBoard(setGuest)], guest ? ['Otra hoja de «' + (board.name || 'Sin nombre') + '»', twoPages] : null]);
}
function swapBoard(quiet) {
  if (document.activeElement === $('name')) $('name').blur(); closeEdit(); flush(); keepPic(); const g = guest; guest = grab(); wear(g); swapSide(); if (!quiet) { refresh(); applyView(); }
}
const toOther = () => guest ? swapBoard() : goTo(numOf(other));
function track() { // al cambiar de hoja: recuerda la anterior; dice si se ha pasado a la del otro lado
  const id = page().id; let flip = false; if (id !== shown) { last = shown; shown = id; }
  if (other === id) { if (hasPage(last)) { other = last; swapSide(); flip = true; } else other = near(); }
  else if (other && !hasPage(other)) { other = near(); ov.fitted = true; }
  if (!other && !guest) { $('panes').className = ''; parked = false; } return flip;
}
function keepPic() { if ((other || guest) && !parked) { const k = Math.min(RES, Math.ceil(view.z * devicePixelRatio * 4) / 4), c = snapshot(k); keepPic.p = c && page(); keepPic.c = c; } } // al cambiar de mitad, la que se deja ya está dibujada
function drawOther() {
  const open = !!(other || guest), on = open && !parked, sb = $('splitBtn'), wb = $('swapBtn'); $('panes').classList.toggle('two', on); $('other').hidden = !on;
  sb.setAttribute('aria-pressed', on); sb.title = on ? 'Minimizar la otra' : open ? 'Ver las dos a la vez' : 'Dividir la pantalla'; sb.setAttribute('aria-label', sb.title);
  const back = open ? parked : last !== page().id && hasPage(last), n = open ? guest ? guest.board.name || 'Sin nombre' : 'Hoja ' + (numOf(other) + 1) : ''; wb.hidden = !back; wb.classList.toggle('wide', open);
  if (back) { wb.innerHTML = I.swap; wb.append(mk('span', '', open ? n : numOf(last) + 1)); wb.title = open ? `Abrir «${n}» sola` : 'Volver a la hoja ' + (numOf(last) + 1); wb.setAttribute('aria-label', wb.title); }
  if (!on) { drawOther.p = null; $('oPic').width = 1; return; }
  const p = otherPage(); if (!p) return; if (ov.fitted) fitTo(ov, p, $('other')); const { w, h } = Ink.sizeOf(p), el = $('oPage'), k = Math.min(RES, Math.ceil(ov.z * devicePixelRatio * 4) / 4);
  el.style.cssText = `width:${w}px;height:${h}px;transform:translate(${ov.x}px,${ov.y}px) scale(${ov.z});--inv:${1 / ov.z}`; $('other').dataset.v = guest ? 'guest' : numOf(other); $('oNum').firstChild.data = n; $('oNum').title = 'Cambiar lo que hay en esta mitad';
  if (drawOther.p === p && drawOther.k === k) return; drawOther.p = p; drawOther.k = k;
  const c = keepPic.p === p && keepPic.c || Ink.compose(p, k, bitmaps), o = $('oPic'); keepPic.p = keepPic.c = null; o.width = c.width; o.height = c.height; o.getContext('2d').drawImage(c, 0, 0);
  $('oNotes').replaceChildren(...(p.notes || []).map(n => { const e = noteShell(n); styleNote(e, n); return e; }));
}
function setSplit() { parked = false; view.fitted = ov.fitted = true; $('panes').className = ''; ui(); fit(); drawOther(); drawThumbs(); }
function twoPages() {
  if (pages.length < 2) return toast('Hace falta otra hoja', 'Añadir', () => { if (board) { addPage(page().o, page().bg, page().g); twoPages(); } });
  if (guest) { shelf.set(guest.board.id, guest); guest = null; } other = hasPage(last) && last !== page().id ? last : near(); setSplit();
}
$('splitBtn').onclick = () => {
  closeEdit(); closePanels(); if (other || guest) return park(!parked);
  menu('Dividir la pantalla', [['Dos hojas de esta pizarra', twoPages], ...tabs.filter(t => t !== board.id).map(t => [`Esta y «${openOf(t).board.name || 'Sin nombre'}»`, () => setGuest(t)]), ['Esta y otra pizarra…', () => pickBoard(setGuest)]]);
};
async function pickBoard(open) { // las pizarras, colocadas en sus carpetas
  const me = board.id; await flush(); const list = (await Store.all('boards')).filter(b => b.id !== me && !(guest && guest.board.id === b.id)).sort((a, b) => b.updated - a.updated), its = []; if (!list.length) return toast('No hay más pizarras. Créalas desde el inicio');
  const add = async (id, n) => {
    for (const d of kidsOf(id)) { const at = its.length; its.push([d.name, null, 'dirT', n]); await add(d.id, n + 1); if (its.length === at + 1) its.pop(); }
    for (const b of list) if (inDir(b, id)) { const p = await Store.get('pages', b.pageIds[0]); if (!p) continue; await loadAssets([p]); its.push([b.name || 'Sin nombre', () => open(b.id), 'pic', n, thumb(p, true)]); }
  };
  await add('', 0); if (board && board.id === me) menu('¿Qué pizarra abres?', its);
}
function park(v) { closeEdit(); parked = v; view.fitted = ov.fitted = true; ui(); fit(); drawOther(); drawThumbs(); } // minimizar la otra, o volver a ver las dos
$('oMin').onclick = () => park(true);
$('oClose').onclick = () => { if (guest) closeTab(guest.board.id); else { other = null; setSplit(); } };
$('oNum').onclick = changeOther;
$('swapBtn').onclick = () => { if (other || guest) { toOther(); view.fitted = true; fit(); } else if (hasPage(last)) goTo(numOf(last)); }; // con la otra minimizada, se cambian: se abre esa sola y esta queda en el botón
$('other').addEventListener('pointerdown', e => { if (e.target.closest('button')) return; // se puede escribir directamente: el mismo trazo cambia de hoja y sigue
  e.preventDefault(); if (e.button > 0 || e.pointerType !== 'pen' && (act || touches.size)) return; if (e.pointerType === 'touch' && !prefs.finger) return; // la mano apoyada no cambia de hoja, un toque sí
  if (act) cancelAct(); const t = prefs.tool; toOther(); if (!isDraw(t) && t !== 'lasso') return;
  const c = {}; for (const k of ['pointerId', 'pointerType', 'pressure', 'clientX', 'clientY', 'button', 'buttons', 'isPrimary', 'tiltX', 'tiltY', 'width', 'height']) c[k] = e[k];
  stage.dispatchEvent(new PointerEvent('pointerdown', { ...c, bubbles: true, cancelable: true })); if (act) act.enter = [e.clientX, e.clientY];
});
$('other').onclick = e => { if (!e.target.closest('button') && e.pointerType === 'touch' && !prefs.finger && !act) toOther(); };
function zoomAt(cx, cy, f) { const z = clamp(view.z * f, .15, 5); f = z / view.z; view.x = cx - (cx - view.x) * f; view.y = cy - (cy - view.y) * f; view.z = z; view.fitted = false; applyView(); }
const stageRo = new ResizeObserver(() => { if (!board || $('editor').hidden) return; view.fitted ? fit() : applyView(); show(); drawOther(); drawThumbs(); }); stageRo.observe(stage); stageRo.observe($('other'));
const local = e => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
const toPage = e => { const [x, y] = local(e); return [(x - view.x) / view.z, (y - view.y) / view.z]; };

/* ---------- Punteros ---------- */
const touches = new Map(); let act = null, pinch = null;
const isDraw = t => t in TOOLS;
const reach = () => 9 / view.z; // margen del dedo, en unidades de página
function inLayers(find) { // primero la capa activa y luego las demás visibles, de arriba abajo
  const p = page(); for (const l of [layer(), ...[...p.layers].reverse().filter(l => l !== layer())]) { const f = !l.hidden && find(Ink.itemsOf(p, l)); if (f && f.length !== 0) return f; }
}
const picked = () => page().items.filter(i => sels.includes(i.id)), one = () => sels.length === 1 ? item(sels[0]) : null;
function select(its, poly) { note = null; sels = its.map(i => i.id); cutSel = poly && its.length ? { sels, poly } : null; ui(); }
const mineItems = () => Ink.itemsOf(page(), layer());
// "Solo lo de dentro": el corte queda pendiente (es válido mientras no cambie la selección) y se hace al mover, borrar, etc.
const pend = () => cutSel && cutSel.sels === sels ? cutSel.poly : null;
const selBox = () => { const b = Pick.union(picked()), p = pend(); return p ? Pick.overlap(b, Pick.polyBox(p)) : b; };
const pieces = () => { const all = mineItems(), p = pend(); return picked().map(i => p ? Pick.halves(all, i, p, uid()) : { in: Pick.carry(all, i), out: null }); };
function split() {
  if (!pend()) return; const all = mineItems(), by = new Map(picked().map(i => [i.id, Pick.halves(all, i, pend(), uid())])), ids = [...by.values()].map(h => h.in.id);
  pages = withPage({ ...page(), items: page().items.flatMap(i => { const h = by.get(i.id); return !h ? [i] : h.out ? [h.out, h.in] : [i]; }) }); sels = ids; cutSel = null;
}
function change(fn) { const before = snap(); split(); pages = withPage({ ...page(), items: fn(page().items) }); undo.push(before); if (undo.length > 100) undo.shift(); redo = []; queueSave(); paint('mine'); ui(); queueThumbs(); }

stage.addEventListener('touchmove', e => { if (e.target.tagName !== 'TEXTAREA') e.preventDefault(); }, { passive: false }); // si no, el Apple Pencil pierde trazos
stage.addEventListener('contextmenu', e => { if (e.target.tagName !== 'TEXTAREA') e.preventDefault(); });
stage.addEventListener('pointerdown', e => {
  if (e.target.tagName === 'TEXTAREA' || e.target.closest('#pager, #dockBtn, #pagesTab, #sideBtns, #miniBar')) return; if (optsOpen) { optsOpen = false; ui(); }
  if (e.isPrimary && e.pointerType === 'touch' && touches.size) { touches.clear(); pinch = null; } // el iPad a veces no avisa de que se levantó un dedo: si no, se quedaría bloqueada
  if (act && e.isPrimary && act.pt === e.pointerType) lost();
  closePanels();
  for (const i of ['name', 'rNum']) if (document.activeElement === $(i)) $(i).blur();
  if (e.pointerType === 'touch') {
    if (act && act.pen) return; // la palma apoyada mientras se usa el lápiz
    touches.set(e.pointerId, local(e));
    if (touches.size === 2) { cancelAct(); startPinch(); }
    if (touches.size > 1) { stage.setPointerCapture(e.pointerId); return; }
  } else if (e.pointerType === 'mouse' && e.button === 1) { e.preventDefault(); stage.setPointerCapture(e.pointerId); act = { k: 'pan', id: e.pointerId, p: local(e) }; return; }
  else if (e.button > 0 && !(e.pointerType === 'pen' && e.button === 5)) return;
  if (act) { if (e.pointerType === 'pen') cancelAct(); else return; }
  if (e.pointerType === 'pen' && prefs.finger && !prefs.penSeen) { prefs.penSeen = true; prefs.finger = false; savePrefs(); toast('Lápiz detectado: ahora el dedo mueve la hoja. Puedes cambiarlo en Tipo de hoja.'); }
  e.preventDefault(); stage.setPointerCapture(e.pointerId);
  const [x, y] = toPage(e), id = e.pointerId, t = prefs.tool, was = !!editing, el = e.target.closest('.note');
  if (noteEdit) { closeNote(); note = null; ui(); if (!el) return; }
  closeEdit();
  if (el) { act = { k: 'note', id, x, y, o: noteOf(el.dataset.id), grip: e.target.tagName === 'B', again: note === el.dataset.id, before: snap() }; if (!act.again) { note = act.o.id; sels = []; ui(); } return; }
  if (note) { note = null; ui(); }
  if (isDraw(t) && e.pointerType === 'touch' && !prefs.finger) { act = { k: 'pan', id, p: local(e) }; return; }
  if (t !== 'lasso' && layer().hidden) { hiddenNote(); return; }
  if (isDraw(t)) {
    const tool = e.pointerType === 'pen' && (e.buttons & 32) ? 'eraser' : t; // extremo goma del lápiz
    const s = { id: uid(), l: page().active, t: 's', tool, color: prefs.color[tool], size: prefs.size[tool], pts: [] };
    act = { k: 'draw', id, s, n: 0, pen: e.pointerType === 'pen', time: e.timeStamp, p: tool === 'brush' ? .25 : .5 }; live = s; lighten();
    if (prefs.ruler && tool !== 'eraser') { a0(); act.fix = toPage(e); drawFixed(act.fix); } else { addPoint(e); waitHold(e); }
  } else if (t === 'text') act = { k: 'tap', id, x, y, p: local(e), was };
  else if (t === 'fill') act = { k: 'tap', id, x, y, p: local(e) };
  else { // boli de selección
    const its = picked();
    if (its.length) {
      const b = selBox(), near = (px, py) => Math.hypot(x - px, y - py) * view.z < (Pick.inBox([x, y], b) && Math.min(b.w, b.h) * view.z < 90 ? 12 : 26), // en cosas pequeñas, por dentro se arrastra
        base = { id, x, y, b, before: snap(), sels0: sels };
      if (near(b.x + b.w, b.y + b.h)) { act = { ...base, k: 'gsize' }; return; }
      if (one() && one().t === 't' && !one().clip && !pend() && near(b.x + b.w, b.y + b.h / 2)) { act = { ...base, k: 'width', o: one() }; return; }
      if (Pick.inBox([x, y], b, reach())) { act = { ...base, k: 'gmove' }; return; }
    }
    sels = []; ui();
    act = e.pointerType === 'touch' && !prefs.finger ? { k: 'pan', id, p: local(e), tap: [x, y], p0: local(e) } : { k: 'lasso', id, path: [[x, y]], x, y };
  }
});
stage.addEventListener('pointerdown', e => { if (act && act.id === e.pointerId) { act.pt = e.pointerType; if (!act.at0) waitEye(e); } });
function lost() { if (act) act.k === 'draw' && act.s.pts.length ? up({ type: 'pointerup', pointerId: act.id, clientX: 0, clientY: 0 }) : cancelAct(); } // gesto que terminó sin avisar: el trazo se queda, lo demás se deshace
stage.addEventListener('lostpointercapture', e => { touches.delete(e.pointerId); if (touches.size < 2) pinch = null; if (act && act.id === e.pointerId) lost(); });
for (const t of ['blur', 'pagehide']) addEventListener(t, () => { touches.clear(); pinch = null; lost(); });
for (const t of ['gesturestart', 'gesturechange']) document.addEventListener(t, e => e.preventDefault(), { passive: false }); // que Safari no amplíe la página entera
// Mientras se mueve o escala, la selección va en su propio lienzo y el resto de la hoja no se repinta
function lift() {
  split(); drawLoop(null); const p = page(), its = picked(), all = Ink.itemsOf(p, layer()); act.its = its.map(i => Pick.carry(all, i));
  const c = $('cSel'), { w, h } = Ink.sizeOf(p); c.hidden = false; c.width = w * RES; c.height = h * RES; const x = c.getContext('2d'); x.setTransform(RES, 0, 0, RES, 0, 0);
  Ink.flatten(x, { ...p, items: act.its }, [{ id: null }], bitmaps); lifted = sels; paint('mine');
}
function drop() { lifted = null; const c = $('cSel'); c.hidden = true; c.width = 1; c.style.transform = ''; }
function dragSel(x, y) {
  const a = act, dx = x - a.x, dy = y - a.y; if (!a.its) { if (Math.hypot(dx, dy) * view.z < 5) return; lift(); }
  if (a.k === 'gmove') a.T = { dx, dy }; else { const { b } = a, u = b.w * b.w + b.h * b.h; a.T = { ox: b.x, oy: b.y, f: clamp(1 + (dx * b.w + dy * b.h) / u, 14 / Math.max(b.w, b.h), 20) }; }
  const { ox = 0, oy = 0, f = 1 } = a.T, tx = a.T.dx || 0, ty = a.T.dy || 0;
  $('cSel').style.transform = `translate(${ox * (1 - f) + tx}px,${oy * (1 - f) + ty}px) scale(${f})`;
  frameAt({ x: a.b.x + tx, y: a.b.y + ty, w: a.b.w * f, h: a.b.h * f });
}
// Lo que se mueve no debe quedar bajo gomas pasadas antes por su sitio nuevo (se borraría solo): si las hay, pasa arriba de su capa.
function place(done) {
  const old = page().items, now = old.map(i => done.get(i.id) || i), mine = Ink.itemsOf({ ...page(), items: now }, layer()), up = [...done.values()].some(i => i.cut || Pick.carry(mine, i) !== i);
  return up ? [...now.filter(i => !done.has(i.id)), ...now.filter(i => done.has(i.id))] : now;
}
function settle(a) {
  const items = place(new Map(a.its.map(i => [i.id, Pick.transform(i, a.T)])));
  drop(); pages = withPage({ ...page(), items });
  undo.push(a.before); redo = []; queueSave(); paint('mine'); ui(); queueThumbs();
}
function drawLoop(path) { $('loop').toggleAttribute('hidden', !path); if (path) $('loop').firstElementChild.setAttribute('d', 'M' + path.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L')); }
function tapSelect(x, y) { if (layer().hidden) return hiddenNote(); const f = Pick.at(mineItems(), x, y, reach()); select(f ? [f] : []); }

// Trazos que se rehacen enteros a cada movimiento (regla y figuras): se guarda cómo estaba la tinta antes
function a0() { act.under = Ink.targets(act.s, ctx).map(c => { const k = document.createElement('canvas'); k.width = c.canvas.width; k.height = c.canvas.height; k.getContext('2d').drawImage(c.canvas, 0, 0); return k; }); }
function redo1(pts) {
  const { w, h } = Ink.sizeOf(page()); act.s.pts = pts;
  Ink.targets(act.s, ctx).forEach((c, i) => { c.clearRect(0, 0, w, h); c.drawImage(act.under[i], 0, 0, w, h); });
  Ink.stroke(act.s, ctx); show();
}
function drawFixed([x, y]) { // regla: paralela al ángulo elegido, pase por donde pase el trazo
  const r = prefs.angle * Math.PI / 180, ux = Math.cos(r), uy = -Math.sin(r), [x0, y0] = act.fix, d = (x - x0) * ux + (y - y0) * uy;
  redo1(Shapes.points({ kind: 'line', corners: [[x0, y0], [x0 + ux * d, y0 + uy * d]] }));
}
/* Cuentagotas: al mantener pulsado un punto con color, el material que se usa toma ese color. Se puede arrastrar para afinar; se aplica al levantar. */
function waitEye(e) {
  const t = prefs.tool, a = act; if (!a || !['draw', 'tap', 'pan'].includes(a.k) || a.s && a.s.tool === 'eraser' || !(isDraw(t) && t !== 'eraser' || t === 'text' || t === 'fill' && !prefs.unfill) || e.pointerType === 'touch' && e.width > 60) return; // la palma apoyada no cuenta
  a.at0 = local(e); a.eye = setTimeout(() => {
    if (act !== a) return; const c = colorAt(a.at0); if (!c) return; // en papel vacío se sigue dibujando
    cancelAct(); act = { k: 'eye', id: a.id, c }; showEye(a.at0); if (navigator.vibrate) navigator.vibrate(12);
  }, 480);
}
function colorAt([px, py]) { // el color más cercano al dedo que no sea el del papel, en #rrggbb. Dibuja solo ese trocito de la hoja
  const S = 2, pg = page(), Z = Ink.sizeOf(pg), W = Z.w * S, H = Z.h * S, x = Math.floor((px - view.x) / view.z * S), y = Math.floor((py - view.y) / view.z * S), R = Math.max(2, Math.min(60, Math.ceil(7 / view.z * S))); if (x < 0 || y < 0 || x >= W || y >= H) return null;
  const x0 = Math.max(0, x - R), y0 = Math.max(0, y - R), w = Math.min(W, x + R + 1) - x0, h = Math.min(H, y + R + 1) - y0, g = Ink.piece({ ...pg, bg: 'blank' }, { x: x0 / S, y: y0 / S, w: w / S, h: h / S }, S);
  const D = g.getImageData(0, 0, w, h).data, P = PAPERS[page().paper].bg.match(/\w\w/g).map(v => parseInt(v, 16)), away = i => Math.max(...P.map((v, k) => Math.abs(v - D[i * 4 + k]))), near = (cx, cy, r) => { const o = []; for (let b = Math.max(0, cy - r); b <= Math.min(h - 1, cy + r); b++) for (let a = Math.max(0, cx - r); a <= Math.min(w - 1, cx + r); a++) { const d = Math.hypot(a - cx, b - cy); if (d <= r + .5) o.push([d, b * w + a]); } return o.sort((m, n) => m[0] - n[0]).map(q => q[1]); };
  let i = near(x - x0, y - y0, R).find(k => away(k) > 24); if (i === undefined) return null;
  const by = near(i % w, Math.floor(i / w), 3); if (by.some(k => away(k) <= 24)) i = by.reduce((m, k) => away(k) > away(m) ? k : m, i); // línea fina: su centro, no el borde difuminado
  return '#' + [0, 1, 2].map(k => D[i * 4 + k].toString(16).padStart(2, '0')).join('');
}
function showEye([x, y]) { const e = $('eye'), up = y > 110; e.hidden = false; e.style.cssText = `background:${act.c};transform:translate(${clamp(x - 32, 6, stage.clientWidth - 70)}px,${up ? y - 100 : y + 40}px)`; }
function waitHold(e) { // quieto un momento al final del trazo: figura perfecta
  if (!prefs.shapes || act.s.tool === 'eraser') return; const p = local(e), a = act;
  if (a.rest && Math.hypot(p[0] - a.rest[0], p[1] - a.rest[1]) < 6) return;
  a.rest = p; clearTimeout(a.hold); a.hold = setTimeout(() => {
    if (act !== a) return; const raw = []; for (let i = 0; i < a.s.pts.length; i += 3) raw.push([a.s.pts[i], a.s.pts[i + 1]]);
    const f = Shapes.recognize(raw); if (!f) return;
    paint('ink'); a0(); a.fig = f; a.from = [(a.rest[0] - view.x) / view.z, (a.rest[1] - view.y) / view.z]; redo1(Shapes.points(f)); if (navigator.vibrate) navigator.vibrate(12);
  }, 500);
}
function dragFigure(p) { // sin levantar: la línea sigue al dedo y la figura cambia de tamaño
  const a = act; if (!a.pull && Math.hypot(p[0] - a.from[0], p[1] - a.from[1]) * view.z < 10) return; a.pull = true;
  let f; if (a.fig.kind === 'line') f = Shapes.line(a.fig.corners[0], p, 2.5);
  else { const c = Shapes.center(a.fig), d = p => Math.hypot(p[0] - c[0], p[1] - c[1]); f = Shapes.scale(a.fig, clamp(d(p) / Math.max(8, d(a.from)), .1, 8)); }
  redo1(Shapes.points(f));
}
function addPoint(e) {
  const a = act, [x, y] = toPage(e), P = a.s.pts, n = P.length;
  let p = .5;
  if (n) {
    const d = Math.hypot(x - P[n - 3], y - P[n - 2]); if (d < .6) return;
    if (!a.pen) { const v = d / Math.max(1, e.timeStamp - a.time); p = clamp(.95 - v * .32, .18, .95); } // más rápido, más fino
  } else if (!a.pen) p = a.p;
  if (a.pen) p = e.pressure || .3;
  a.p += (p - a.p) * (a.pen ? .5 : .22); a.time = e.timeStamp;
  const r = v => Math.round(v * 100) / 100;
  P.push(r(x), r(y), r(a.p));
  const i = P.length / 3 - 1; if (i > 0) for (const c of Ink.targets(a.s, ctx)) Ink.segment(c, a.s, i, false); show();
}
stage.addEventListener('pointermove', e => {
  if (touches.has(e.pointerId)) { touches.set(e.pointerId, local(e)); if (pinch) { doPinch(); return; } }
  if (!act || act.id !== e.pointerId) return;
  const [x, y] = toPage(e), a = act; if (a.k === 'eye') { a.c = colorAt(local(e)) || a.c; return showEye(local(e)); }
  if (a.eye && Math.hypot(local(e)[0] - a.at0[0], local(e)[1] - a.at0[1]) > 6) { clearTimeout(a.eye); a.eye = 0; }
  if (a.k === 'draw' && a.fix) drawFixed([x, y]);
  else if (a.k === 'draw' && a.fig) dragFigure([x, y]);
  else if (a.k === 'draw') { waitHold(e); const c = e.getCoalescedEvents ? e.getCoalescedEvents() : []; (c.length ? c : [e]).forEach(addPoint); }
  else if (a.k === 'pan') { const p = local(e); view.x += p[0] - a.p[0]; view.y += p[1] - a.p[1]; a.p = p; view.fitted = false; applyView(); }
  else if (a.k === 'note') dragNote(x, y);
  else if (a.k === 'gmove' || a.k === 'gsize') { dragSel(x, y); if (a.k === 'gmove' && a.its) { if (!a.ghost) startCarry(); overDrop(e); } }
  else if (a.k === 'lasso') { const c = e.getCoalescedEvents ? e.getCoalescedEvents() : []; for (const q of c.length ? c : [e]) a.path.push(toPage(q)); drawLoop(a.path); }
  else if (a.k === 'width') { a.moved = true; pages = withPage({ ...page(), items: patchItem(a.o.id, { w: Math.max(a.o.size * 2, a.o.w + x - a.x) }) }); paint('text'); drawFrame(); }
});
function up(e) {
  touches.delete(e.pointerId); if (pinch && touches.size < 2) pinch = null;
  if (!act || act.id !== e.pointerId) return;
  if (e.type === 'pointercancel') return cancelAct();
  const a = act; act = null; clearTimeout(a.hold); clearTimeout(a.eye); if (a.under) setTimeout(() => a.under.forEach(k => k.width = 0)); if (a.k === 'eye') { $('eye').hidden = true; return setColor(a.c); }
  if (a.enter && Math.hypot(e.clientX - a.enter[0], e.clientY - a.enter[1]) < 6) { act = a; return cancelAct(); } // tocar la otra hoja solo cambia de hoja, no deja un punto
  if (a.k === 'draw') {
    const s = a.s, n = s.pts.length / 3;
    if (a.fix && Math.hypot(s.pts[0] - s.pts[3], s.pts[1] - s.pts[4]) < 2) return paint('ink'); // un toque con la regla no deja marca
    if (!a.under) for (const c of Ink.targets(s, ctx)) Ink.segment(c, s, n - 1, true); show();
    setItems([...page().items, s]); ui(); queueThumbs();
  } else if (a.k === 'tap') {
    const p = local(e); if (Math.hypot(p[0] - a.p[0], p[1] - a.p[1]) > 12) return;
    if (prefs.tool === 'fill') return prefs.unfill ? unpour(a.x, a.y) : pour(a.x, a.y);
    const f = inLayers(its => Pick.at(its.filter(i => i.t === 't'), a.x, a.y, reach()));
    if (f) { if (f.l !== page().active) activate(f.l); openEdit(f.id); } else if (!a.was) newText(a.x, a.y);
  } else if (a.k === 'gmove' || a.k === 'gsize') {
    if (a.its) { endCarry(a); if (a.to) pasteTo(a); else if (a.out) { act = a; cancelAct(); ui(); } else settle(a); } else if (a.k === 'gmove') { const f = Pick.at(mineItems(), a.x, a.y, reach()); if (one() && one().t === 't' && !one().clip && f === one()) openEdit(f.id); else select(f ? [f] : []); }
  } else if (a.k === 'note') { if (a.moved) { undo.push(a.before); redo = []; queueSave(); ui(); } else if (a.again) editNote(); }
  else if (a.k === 'width') { if (a.moved) { undo.push(a.before); redo = []; queueSave(); ui(); queueThumbs(); } }
  else if (a.k === 'pan' && a.tap) { const p = local(e); if (Math.hypot(p[0] - a.p0[0], p[1] - a.p0[1]) < 8) tapSelect(...a.tap); }
  else if (a.k === 'lasso') {
    drawLoop(null); if (Math.max(...a.path.map(p => Math.hypot(p[0] - a.x, p[1] - a.y))) * view.z < 8) return tapSelect(a.x, a.y);
    if (layer().hidden) return hiddenNote(); const its = mineItems(), path = a.path.map(p => p.map(v => Math.round(v * 10) / 10));
    const got = prefs.part ? Pick.within(its, path) : Pick.byPath(its, path, reach(), Ink.sizeOf(page())); select(got, prefs.part && path.flat());
    if (!got.length) toast(page().layers.length > 1 ? 'Ahí no hay nada en esta capa. Si está en otra, cámbiala en el botón de capas.' : 'Ahí no hay nada. Traza por encima de lo que quieras seleccionar, o rodéalo.');
  }
}
stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
// Borde de la goma: un aro del tamaño exacto de lo que borra.
function rim(e) {
  const a = act, on = a ? a.id === e.pointerId && a.k === 'draw' && a.s.tool === 'eraser' : e.type === 'pointermove' && prefs.tool === 'eraser' && e.pointerType !== 'touch' && !e.target.closest('button, .note') && !layer().hidden;
  $('rim').hidden = !on; stage.classList.toggle('rub', !!on); if (!on) return;
  const P = a && a.s.pts, [x, y] = P && P.length ? P.slice(-3) : toPage(e), d = a ? a.s.size : prefs.size.eraser;
  $('rim').style.cssText = `width:${d}px;height:${d}px;transform:translate(${x - d / 2}px,${y - d / 2}px)`;
}
for (const t of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'pointerleave']) stage.addEventListener(t, rim);
function cancelAct() { const a = act; act = null; if (!a) return; clearTimeout(a.hold); clearTimeout(a.eye); if (a.under) setTimeout(() => a.under.forEach(k => k.width = 0)); $('eye').hidden = true; drawLoop(null); if (a.its) { endCarry(a); drop(); } if (a.sels0) sels = a.sels0; if (a.before) ({ pages, cur } = a.before); if (a.k === 'draw') paint('ink'); else if (a.k === 'note') drawNotes(); else if (a.before) { paint(); drawFrame(); } }
const two = () => { const [a, b] = [...touches.values()]; return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1 }; };
function startPinch() { pinch = two(); }
function doPinch() { if (touches.size < 2) return; const n = two(); view.x += n.x - pinch.x; view.y += n.y - pinch.y; zoomAt(n.x, n.y, n.d / pinch.d); pinch = n; }
stage.addEventListener('wheel', e => {
  e.preventDefault(); const [x, y] = local(e);
  if (e.ctrlKey || e.metaKey) zoomAt(x, y, Math.exp(-e.deltaY * .01)); else { view.x -= e.deltaX; view.y -= e.deltaY; view.fitted = false; applyView(); }
}, { passive: false });

/* ---------- Pósits ---------- */
// Van en page.notes, aparte de lo dibujado: por eso no salen en el PDF ni en las miniaturas y pueden asomar fuera de la hoja.
const NOTES = [['#ffe66b', 'Amarillo'], ['#ffb3cf', 'Rosa'], ['#a9ddff', 'Celeste'], ['#c3f0a0', 'Verde'], ['#ffcb8a', 'Naranja']];
const notes = () => page().notes || [], noteOf = id => notes().find(n => n.id === id), noteEl = id => [...$('notes').children].find(e => e.dataset.id === id);
const patchNote = (id, d) => withPage({ ...page(), notes: notes().map(n => n.id === id ? { ...n, ...d } : n) });
function addNote() {
  closeEdit(); const { w, h } = Ink.sizeOf(page()), S = 190, k = notes().length % 5 * 26;
  const n = { id: uid(), x: clamp((stage.clientWidth / 2 - view.x) / view.z - S / 2 + k, -S / 2, w - S / 2), y: clamp((stage.clientHeight * .4 - view.y) / view.z - S / 2 + k, -S / 2, h - S / 2), w: S, h: S, color: prefs.color.note, text: '', fixed: false };
  commit(withPage({ ...page(), notes: [...notes(), n] })); note = n.id; sels = []; ui();
}
function styleNote(el, n) {
  Object.assign(el.style, { left: n.x + 'px', top: n.y + 'px', width: n.w + 'px', height: n.h + 'px', background: n.color });
  const t = el.querySelector('p,textarea'); let s = 26; el.style.fontSize = s + 'px'; while (s > 13 && t.scrollHeight > t.clientHeight + 1) el.style.fontSize = --s + 'px'; // la letra se encoge para que quepa
}
function noteShell(n) {
  const el = document.createElement('div'), p = document.createElement('p'); el.className = 'note' + (n.fixed ? ' fixed' : ''); el.dataset.id = n.id;
  p.textContent = n.text || (n.id === note ? 'Toca otra vez para escribir' : ''); if (!n.text) p.className = 'empty'; el.append(p);
  if (n.fixed) { const i = document.createElement('i'); i.className = 'pin'; el.append(i); }
  return el;
}
function drawNotes() {
  if (noteEdit) return; if (note && !noteOf(note)) note = null; const box = $('notes');
  box.replaceChildren(...notes().map(n => {
    const el = noteShell(n);
    if (n.id === note) { el.setAttribute('aria-current', 'true'); if (!n.fixed) el.append(document.createElement('b')); }
    return el;
  }));
  notes().forEach((n, i) => styleNote(box.children[i], n));
}
function dragNote(x, y) {
  const a = act, o = a.o, dx = x - a.x, dy = y - a.y, { w, h } = Ink.sizeOf(page()); if (!a.moved && Math.hypot(dx, dy) * view.z < 6) return;
  if (o.fixed) { if (!a.told) { a.told = true; a.again = false; toast('Este pósit está fijo', 'Soltar', () => { if (noteOf(o.id)) { note = o.id; setNote({ fixed: false }); } }); } return; }
  a.moved = true;
  const d = a.grip ? { w: clamp(o.w + dx, 90, 600), h: clamp(o.h + dy, 90, 600) } : { x: clamp(o.x + dx, -o.w - 20, w + 20), y: clamp(o.y + dy, -o.h - 20, h + 20) };
  pages = patchNote(o.id, d); styleNote(noteEl(o.id), noteOf(o.id));
}
function setNote(d) { // varios cambios seguidos del mismo tipo cuentan como uno
  const key = note + Object.keys(d), next = patchNote(note, d);
  if (noteEdit) { noteEdit.changed = true; pages = next; queueSave(); styleNote(noteEl(note), noteOf(note)); return; }
  if (d.color && setNote.key === key && performance.now() - setNote.at < 800) { pages = next; queueSave(); } else commit(next);
  setNote.key = key; setNote.at = performance.now(); ui();
}
function editNote() {
  const n = noteOf(note), el = noteEl(note); if (!n) return; const t = document.createElement('textarea'); t.value = n.text; t.setAttribute('aria-label', 'Texto del pósit'); t.placeholder = 'Escribe aquí';
  el.querySelector('p').replaceWith(t); noteEdit = { id: n.id, text: n.text, before: snap() };
  t.oninput = () => { pages = patchNote(n.id, { text: t.value }); queueSave(); styleNote(el, noteOf(n.id)); };
  styleNote(el, n); t.focus({ preventScroll: true }); t.setSelectionRange(t.value.length, t.value.length);
  if (matchMedia('(pointer:coarse)').matches) { const top = view.y + n.y * view.z, H = stage.clientHeight; if (top > H * .25) { noteEdit.refit = view.fitted; view.y += H * .12 - top; view.fitted = false; applyView(); } } // sitio para el teclado
  drawOpts();
}
function closeNote() {
  const e = noteEdit; if (!e) return; noteEdit = null; const n = noteOf(e.id); if (n && (n.text !== e.text || e.changed)) { undo.push(e.before); redo = []; }
  if (e.refit) fit(); drawNotes(); $('undo').disabled = !undo.length;
}
function delNote() { const id = note; closeNote(); note = null; commit(withPage({ ...page(), notes: notes().filter(n => n.id !== id) })); ui(); }

/* ---------- Texto ---------- */
const ta = $('edit');
function newText(x, y) {
  const { w } = Ink.sizeOf(page()), size = prefs.size.text; x = clamp(x, 10, w - 120); y -= size * .65;
  const it = { id: uid(), l: page().active, t: 't', x, y, w: Math.min(380, w - x - 20), text: '', size, color: prefs.color.text, font: prefs.font };
  setItems([...page().items, it]); openEdit(it.id, true);
}
function openEdit(id, fresh) {
  const it = item(id); editing = { id, before: fresh ? undo.pop() : snap(), text: it.text, fresh }; sels = [id];
  ta.hidden = false; ta.value = it.text; styleEdit(); paint('text'); ta.focus({ preventScroll: true });
  if (matchMedia('(pointer:coarse)').matches) { const top = view.y + it.y * view.z, H = stage.clientHeight; if (top > H * .3) { editing.refit = view.fitted; view.y += H * .2 - top; view.fitted = false; applyView(); } } // sitio para el teclado
  ui();
}
function styleEdit() {
  const it = item(editing.id);
  Object.assign(ta.style, { left: it.x + 'px', top: it.y + 'px', width: it.w + 'px', fontFamily: FONTS[it.font].css, fontSize: it.size + 'px', color: it.color, height: 'auto' });
  ta.style.height = Math.max(ta.scrollHeight, it.size * Ink.LH) + 'px';
}
ta.addEventListener('input', () => { liveItems(patchItem(editing.id, { text: ta.value })); styleEdit(); });
function closeEdit() {
  closeNote();
  if (!editing) return; const e = editing, it = item(e.id); editing = null; ta.hidden = true; ta.blur();
  if (it && !it.text.trim()) { liveItems(page().items.filter(i => i.id !== e.id)); sels = []; if (!e.fresh) { undo.push(e.before); redo = []; } }
  else if (e.fresh || e.changed || it.text !== e.text) { undo.push(e.before); redo = []; }
  if (prefs.tool !== 'lasso') sels = [];
  if (e.refit) fit(); // la hoja vuelve a su sitio al cerrar el teclado
  paint('text'); ui(); queueThumbs();
}
function styleText(d) { // cambia el texto que se edita o el seleccionado
  const id = editing ? editing.id : sels.length === 1 && sels[0], it = id && item(id); if (!it || it.t !== 't') return;
  if (editing) { editing.changed = true; liveItems(patchItem(id, d)); styleEdit(); }
  else if (styleText.last === id + Object.keys(d) && performance.now() - styleText.at < 800) liveItems(patchItem(id, d));
  else setItems(patchItem(id, d));
  styleText.last = id + Object.keys(d); styleText.at = performance.now();
  if (!editing) paint('text'); drawFrame(); $('undo').disabled = !undo.length; queueThumbs();
}

/* ---------- Fotos ---------- */
$('file').onchange = async e => { const f = [...e.target.files]; e.target.value = ''; for (const x of f) await addPhoto(x); };
async function addPhoto(file) {
  if (!file.type.startsWith('image/') && file.type) return toast('Ese archivo no es una imagen.');
  let img; try { img = await decode(file); } catch { return toast('No se puede abrir esa imagen. Prueba con JPG o PNG.'); }
  const f = Math.min(1, 1800 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(img.naturalWidth * f)); c.height = Math.max(1, Math.round(img.naturalHeight * f)); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  const type = /png|webp|gif|svg/.test(file.type) ? 'image/png' : 'image/jpeg';
  const blob = await new Promise(r => c.toBlob(r, type, .88)), asset = uid();
  bitmaps.set(asset, await decode(blob));
  Store.put('assets', { id: asset, board: board.id, type, data: await blob.arrayBuffer() }).catch(() => toast('La foto no se ha podido guardar en el dispositivo.'));
  closeEdit();
  const { w, h } = Ink.sizeOf(page()), k = Math.min(w * .6 / c.width, h * .5 / c.height), iw = c.width * k, ih = c.height * k, off = page().items.filter(i => i.t === 'i').length % 6 * 22;
  if (layer().hidden) setLayer(page().active, { hidden: false });
  const it = { id: uid(), l: page().active, t: 'i', ...(mineItems().some(i => i.t === 'i' && i.e) ? { e: true } : {}), asset, x: (w - iw) / 2 + off, y: (h - ih) / 2 + off, w: iw, h: ih, r: 0 };
  setItems([...page().items, it]); setTool('lasso'); sels = [it.id]; paint('mine'); ui(); queueThumbs();
}
addEventListener('paste', e => { if (!board || document.activeElement === ta) return; for (const f of e.clipboardData.files) addPhoto(f); });
stage.addEventListener('dragover', e => e.preventDefault());
stage.addEventListener('drop', e => { e.preventDefault(); for (const f of e.dataTransfer.files) addPhoto(f); });

/* ---------- Barra de herramientas ---------- */
function frameAt(b) { Object.assign($('frame').style, { left: b.x + 'px', top: b.y + 'px', width: b.w + 'px', height: b.h + 'px' }); }
function drawFrame() {
  const its = editing ? [] : picked(), P = pend(); if (!act || act.k !== 'lasso') drawLoop(P && its.length ? [...Array(P.length / 2)].map((_, i) => [P[2 * i], P[2 * i + 1]]).concat([[P[0], P[1]]]) : null); $('frame').hidden = !its.length; if (!its.length) return;
  $('gripW').hidden = !(one() && one().t === 't' && !one().clip && !pend()); frameAt(selBox());
}
function setTool(t) { closeEdit(); optsOpen = false; note = null; prefs.tool = t; if (t !== 'lasso') sels = []; savePrefs(); ui(); }
// Materiales. Con el estuche abierto se ven todos; minimizado, solo los elegidos (prefs.out) en una barra flotante, y la lista para elegirlos o usar otro.
const PENS = [...Object.keys(TOOLS), 'lasso'], KITS = ['fill', 'text', 'photo', 'note', 'ruler'];
const toolName = t => TOOLS[t] ? TOOLS[t].name : { lasso: 'Seleccionar', fill: 'Cubo de relleno', text: 'Texto', photo: 'Añadir foto', note: 'Añadir pósit', ruler: 'Regla' }[t];
const toolPic = t => PENS.includes(t) ? penSvg(t, esc(prefs.color[t] || '#fff')) : t === 'fill' ? bucketSvg(prefs.unfill ? 'none' : prefs.color.fill) : I[t];
const toolOn = t => t === 'ruler' ? prefs.ruler : prefs.tool === t, MINE = ['pen', 'hl', 'eraser', 'lasso'], isOut = t => (prefs.out || MINE).includes(t); let optsOpen = false; // opciones a la vista con el estuche minimizado
function drawTools() {
  const b = (t, k = 'tool') => `<button class="${PENS.includes(t) ? 'pen' : 'kit'}" data-${k}="${t}" aria-label="${toolName(t)}" title="${toolName(t)}" aria-pressed="${toolOn(t)}">${toolPic(t)}</button>`;
  const html = PENS.map(t => b(t)).join('') + '<hr><div id="kits">' + KITS.map(t => b(t)).join('') + '</div>'; if (drawTools.h !== html) $('tools').innerHTML = drawTools.h = html;
  const bar = prefs.dockMin ? [...PENS, ...KITS].filter(t => isOut(t) || toolOn(t)).map(t => b(t, 'mini')).join('') + `<button class="kit" data-case aria-label="Elegir materiales" title="Elegir materiales" aria-expanded="${!$('caseMenu').hidden}">${I.case}</button>` : ''; // lo que se está usando se ve aunque no esté elegido
  if (drawTools.b !== bar) $('miniBar').innerHTML = drawTools.b = bar;
  const m = $('dockBtn'); m.title = prefs.dockMin ? 'Abrir el estuche' : 'Minimizar el estuche'; m.setAttribute('aria-label', m.title); m.innerHTML = I.fold;
}
$('miniBar').onclick = e => { const b = e.target.closest('button'); if (!b) return; if ('case' in b.dataset) return toggleCase(); const t = b.dataset.mini; if (toolOn(t) && t !== 'ruler') { closeEdit(); optsOpen = !optsOpen; ui(); } else { optsOpen = false; useTool(t); } }; // tocar otra vez el que se usa: su color y su grosor
function drawCase() {
  $('caseMenu').innerHTML = '<h2>Estuche</h2><p>Toca un material para usarlo. Marca los que quieres ver con el estuche minimizado.</p><ul>' + [...PENS, ...KITS].map(t => `<li><button class="use ${PENS.includes(t) ? 'pen' : 'kit'}" data-use="${t}"><i>${toolPic(t)}</i>${toolName(t)}</button><label><input type="checkbox" data-out="${t}" aria-label="${toolName(t)} a la vista" ${isOut(t) ? 'checked' : ''}></label></li>`).join('') + '</ul>';
}
function toggleCase(show = $('caseMenu').hidden) { if (show) { closeEdit(); closePanels(true); drawCase(); } $('caseMenu').hidden = !show; drawTools(); }
$('caseMenu').onclick = e => { const b = e.target.closest('[data-use]'); if (b) { toggleCase(false); useTool(b.dataset.use); } };
$('caseMenu').onchange = e => { const t = e.target.dataset.out; if (!t) return; const all = [...PENS, ...KITS]; prefs.out = all.filter(k => k === t ? e.target.checked : isOut(k)); savePrefs(); drawTools(); };
$('dockBtn').onclick = () => { closePanels(true); prefs.dockMin = !prefs.dockMin; optsOpen = false; savePrefs(); ui(); if (view.fitted) fit(); drawOther(); };
const foldPages = v => { prefs.pagesMin = v; savePrefs(); ui(); drawThumbs(); };
$('pagesFold').onclick = () => foldPages(true); $('pagesTab').onclick = () => foldPages(false);
function useTool(t) { if (t === 'ruler') toggleRuler(); else if (t === 'note') addNote(); else if (t === 'photo') $('file').click(); else setTool(t); }
$('tools').onclick = e => { const b = e.target.closest('button'); if (b) useTool(b.dataset.tool); };
function toggleRuler() { prefs.ruler = !prefs.ruler; savePrefs(); if (prefs.ruler && (!isDraw(prefs.tool) || prefs.tool === 'eraser')) setTool('pen'); drawTools(); drawRuler(); }
function setAngle(v) { prefs.angle = clamp(Math.round(v) || 0, 0, 180); savePrefs(); drawRuler(); }
function drawRuler() {
  $('ruler').hidden = !prefs.ruler; $('guides').toggleAttribute('hidden', !prefs.ruler); $('rAngle').value = prefs.angle; if (document.activeElement !== $('rNum')) $('rNum').value = prefs.angle;
  $('guideP').setAttribute('patternTransform', `rotate(${-prefs.angle})`); for (const b of $('rQuick').children) b.setAttribute('aria-pressed', +b.dataset.a === prefs.angle);
}
$('rAngle').oninput = e => setAngle(+e.target.value); $('rNum').oninput = e => setAngle(+e.target.value); $('rNum').onblur = drawRuler; $('rNum').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };
$('rLess').onclick = () => setAngle(prefs.angle - 1); $('rMore').onclick = () => setAngle(prefs.angle + 1); $('rQuick').onclick = e => { if (e.target.dataset.a) setAngle(+e.target.dataset.a); };
// Paletas: cada utensilio tiene la suya, en prefs.pal[utensilio] = ['#rrggbb', …]. Mientras no se toque, la de siempre.
const basePal = k => k === 'hl' ? HL : k === 'fill' ? FILLS : k === 'note' ? NOTES : COLORS, NAMES = new Map([...COLORS, ...HL, ...FILLS, ...NOTES].map(([c, n]) => [c, n]).reverse());
const pal = k => ((prefs.pal || {})[k] || basePal(k).map(c => c[0])).filter(c => /^#[0-9a-f]{6}$/i.test(c)), colorName = c => NAMES.get(c) || c;
const setPal = (k, list) => { prefs.pal = { ...prefs.pal, [k]: list }; if (!list) delete prefs.pal[k]; savePrefs(); };
const swatches = (k, val) => `<div class="sw">${pal(k).map(c => `<button data-color="${c}" aria-label="${colorName(c)}" title="${colorName(c)}" aria-pressed="${c === val}"><i style="background:${c}"></i></button>`).join('')}<label class="any" title="Otro color" aria-pressed="${!!val && !pal(k).includes(val)}"><i></i><input type="color" id="anyColor" aria-label="Otro color" value="${esc(val || '#888888')}"></label><button class="palBtn" data-pal="${k}" aria-label="Editar la paleta" title="Editar la paleta">${I.pal}</button></div>`;
function editPal(k, now, before) { // borrar, cambiar o añadir. Los cambios se guardan al momento
  const who = k === 'note' ? 'los pósits' : k === 'text' ? 'el texto' : k === 'fill' ? 'el cubo' : 'el ' + TOOLS[k].name.toLowerCase(), MAX = 24;
  menu(`Colores para ${who}`, []); const d = $('menu'), g = mk('div', 'palEd'), save = () => { setPal(k, [...g.querySelectorAll('.one')].map(e => e.dataset.c)); full(); if (board) drawOpts(); }, full = () => { const n = g.querySelectorAll('.one').length; add.hidden = n >= MAX; use.hidden = !now || n >= MAX || [...g.querySelectorAll('.one')].some(e => e.dataset.c === now); };
  const picker = (label, value, fn) => { const l = mk('label'), i = mk('input'); i.type = 'color'; i.value = value; i.setAttribute('aria-label', label); l.title = label; i.oninput = () => fn(i.value, false); i.onchange = () => fn(i.value, true); l.append(i); return l; };
  const one = c => { const e = mk('div', 'one'), l = picker('Cambiar este color', c, v => { paintOne(v); save(); }), x = iconBtn(I.x, 'Borrar este color', () => { e.remove(); save(); }), paintOne = v => { e.dataset.c = v; l.style.background = v; x.setAttribute('aria-label', 'Borrar ' + colorName(v)); }; x.className = 'del'; paintOne(c); e.append(l, x); return e; };
  let fresh = null; const add = picker('Añadir un color', now || '#888888', v => { if (!fresh) { fresh = one(v); add.before(fresh); } else { fresh.dataset.c = v; fresh.firstChild.style.background = v; fresh.querySelector('input').value = v; } save(); }); // mover la rueda ajusta el mismo color nuevo
  add.className = 'more'; add.insertAdjacentHTML('afterbegin', I.plus); add.addEventListener('click', () => fresh = null);
  const use = mk('button', 'plus', 'Añadir el color que uso ahora'), dot = mk('i'); dot.style.background = now; use.prepend(dot); use.onclick = () => { add.before(one(now)); save(); };
  const back = mk('button', 'plus', before ? 'Recuperar mis colores' : 'Volver a los colores de siempre'); back.onclick = () => { const mine = (prefs.pal || {})[k]; setPal(k, before || null); d.close(); if (board) drawOpts(); editPal(k, now, before ? null : mine); }; // por si se toca sin querer
  g.append(...pal(k).map(one), add); d.querySelector('h2').after(mk('p', 'hint', 'Toca un color para cambiarlo, la ✕ para borrarlo o el + para añadir otro.'), g, use, back); d.querySelector('.no').textContent = 'Listo'; full();
}
// La barra va por proporción: lo fino se elige con precisión y lo gordo llega lejos.
const toSlide = (v, a, b) => 100 * Math.log(clamp(v, a, b) / a) / Math.log(b / a), fromSlide = s => { const a = +s.dataset.min, v = a * Math.pow(s.dataset.max / a, s.value / 100); return v < 20 ? Math.round(v * 2) / 2 : Math.round(v); };
const slider = (min, max, val) => `<div class="size"><em><i></i></em><input type="range" id="size" aria-label="Grosor o tamaño" min="0" max="100" step=".5" value="${toSlide(val, min, max)}" data-min="${min}" data-max="${max}"><output>${val}</output></div>`;
const fonts = val => `<div class="seg">${Object.entries(FONTS).map(([k, f]) => `<button data-font="${k}" style='font-family:${f.css}' aria-pressed="${k === val}">${f.name}</button>`).join('')}</div>`;
const SELACT = '<button class="act" data-do="dup">Duplicar</button><button class="act" data-do="del">Eliminar</button><p class="tip">Arrástralo sobre otra hoja para pegarlo allí.</p>';
const kindOf = i => i.t === 's' ? i.tool : i.t === 'f' ? 'fill' : 'text';
function drawOpts() {
  const t = prefs.tool, o = $('opts'), its = editing ? [item(editing.id)] : picked(), it = its.length === 1 ? its[0] : null; let h;
  const nt = note && noteOf(note);
  if (nt) h = swatches('note', nt.color) + `<button class="act" data-do="nfix">${nt.fixed ? 'Soltar' : 'Dejar fijo'}</button><button class="act" data-do="nedit">Escribir</button><button class="act" data-do="ndel">Eliminar</button>`;
  else if (t === 'eraser') h = slider(TOOLS.eraser.min, TOOLS.eraser.max, prefs.size.eraser) + '<button class="act" data-do="clear">' + (page().layers.length > 1 ? 'Vaciar capa' : 'Vaciar hoja') + '</button>';
  else if (isDraw(t)) h = swatches(t, prefs.color[t]) + slider(TOOLS[t].min, TOOLS[t].max, prefs.size[t]);
  else if (it && it.t === 't' && !it.clip && !pend()) h = swatches('text', it.color) + slider(16, 120, it.size) + fonts(it.font) + (t === 'lasso' && !editing ? '<button class="act" data-do="edit">Editar</button>' + SELACT : '');
  else if (t === 'text') h = swatches('text', prefs.color.text) + slider(16, 120, prefs.size.text) + fonts(prefs.font);
  else if (t === 'fill') h = `<div class="seg"><button data-do="pour" aria-pressed="${!prefs.unfill}">Rellenar</button><button data-do="unpour" aria-pressed="${prefs.unfill}">Borrar</button></div>` + (prefs.unfill ? '<p>Toca un color y se borra toda la mancha unida a ese punto, también en fotos y documentos.</p>' : swatches('fill', prefs.color.fill));
  else if (its.length) {
    const col = its.filter(i => i.color), all = col.length && col.every(i => i.color === col[0].color) ? col[0].color : '';
    h = (col.length ? swatches(col.every(i => kindOf(i) === kindOf(col[0])) ? kindOf(col[0]) : 'pen', all) : '') + (it && it.t === 'i' && !pend() ? '<button class="act" data-do="turn">Girar</button>' : '') + SELACT;
  } else h = `<div class="seg"><button data-do="whole" aria-pressed="${!prefs.part}">Cosas enteras</button><button data-do="part" aria-pressed="${!!prefs.part}">Solo lo de dentro</button></div><p>${prefs.part ? 'Rodea un trozo: se corta por donde traces.' : 'Traza por encima de algo o rodéalo.'} Luego arrástralo.</p>`;
  const was = o.querySelector('.sw'), at = was ? was.scrollLeft : 0; o.innerHTML = h; dot(); const sw = o.querySelector('.sw'); if (sw) { sw.scrollLeft = at; const p = sw.querySelector('[data-color][aria-pressed=true]'); if (p && (p.offsetLeft < sw.scrollLeft || p.offsetLeft + 40 > sw.scrollLeft + sw.clientWidth)) sw.scrollLeft = p.offsetLeft - sw.clientWidth / 2; }
}
const WIDE = { brush: .75, pen: 1.04, pencil: 1.08 }; // lo ancho que sale con una presión normal
function showSize(v) { // el tamaño de verdad, en medio de la hoja, mientras se toca la barra
  const e = $('bigDot'), draw = isDraw(prefs.tool), d = v * (WIDE[prefs.tool] || 1) * view.z; if (!draw && (editing || sels.length)) return; // ese texto ya cambia él mismo
  e.className = draw ? prefs.tool : 'aa'; e.textContent = draw ? '' : 'Aa'; e.style.cssText = draw ? `width:${d}px;height:${d}px;background:${prefs.tool === 'eraser' ? '#fff8' : prefs.color[prefs.tool]}` : `font:${v * view.z}px ${FONTS[prefs.font].css};color:${prefs.color.text};background:${PAPERS[page().paper].bg}`;
  e.hidden = false; clearTimeout(showSize.t); if (!showSize.held) showSize.t = setTimeout(() => e.hidden = true, 900);
}
$('opts').addEventListener('pointerdown', e => { if (e.target.id !== 'size') return; showSize.held = true; showSize(fromSlide(e.target)); });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { if (showSize.held) { showSize.held = false; clearTimeout(showSize.t); showSize.t = setTimeout(() => $('bigDot').hidden = true, 900); } }, true);
function dot() { const s = $('size'), i = $('opts').querySelector('em i'); if (!s) return; const d = clamp(fromSlide(s) * (prefs.tool in TOOLS ? Math.max(view.z, .5) : .4), 2, 34); i.style.width = i.style.height = d + 'px'; }
$('opts').addEventListener('pointerdown', e => { if ((editing || noteEdit) && e.target.closest('button')) e.preventDefault(); }); // no cerrar el teclado
$('opts').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.pal) { const on = b.parentElement.querySelector('[data-color][aria-pressed=true]'), any = b.parentElement.querySelector('.any'); return editPal(d.pal, on ? on.dataset.color : any.getAttribute('aria-pressed') === 'true' ? $('anyColor').value : ''); }
  if (d.color) setColor(d.color);
  if (d.font) { prefs.font = d.font; savePrefs(); styleText({ font: d.font }); drawOpts(); }
  if (d.do === 'clear') { const rest = page().items.filter(i => i.l !== page().active); if (rest.length < page().items.length) { setItems(rest); paint(); ui(); queueThumbs(); toast(page().layers.length > 1 ? 'Capa vaciada' : 'Hoja vaciada', 'Deshacer', () => travel(undo, redo)); } }
  if (d.do === 'pour' || d.do === 'unpour') { prefs.unfill = d.do === 'unpour'; savePrefs(); ui(); }
  if (d.do === 'nfix') { closeNote(); setNote({ fixed: !noteOf(note).fixed }); }
  if (d.do === 'nedit' && !noteEdit) editNote();
  if (d.do === 'ndel') delNote();
  if (d.do === 'edit') openEdit(sels[0]);
  if (d.do === 'del') delSel();
  if (d.do === 'dup') { const n = pieces().map(h => ({ ...Pick.transform(h.in, { dx: 24, dy: 24 }), id: uid() })); cutSel = null; sels = n.map(i => i.id); change(items => [...items, ...n]); }
  if (d.do === 'turn') { change(() => { const i = one(); return place(new Map([[i.id, Pick.turn(Pick.carry(mineItems(), i))]])); }); }
  if (d.do === 'whole' || d.do === 'part') { prefs.part = d.do === 'part'; savePrefs(); drawOpts(); }
};
function setColor(c, keep) {
  if (note) { prefs.color.note = c; savePrefs(); setNote({ color: c }); if (!keep) drawOpts(); return; }
  if (sels.length && !editing) { recolor(c); if (!keep) drawOpts(); return; }
  prefs.color[isDraw(prefs.tool) || prefs.tool === 'fill' ? prefs.tool : 'text'] = c; savePrefs(); if (editing) styleText({ color: c }); drawTools(); if (!keep) drawOpts();
}
function recolor(c) { // elegir en la rueda de color manda muchos cambios seguidos: cuentan como uno
  const tint = items => items.map(i => sels.includes(i.id) && i.color ? { ...i, color: c } : i);
  if (recolor.key === sels.join() && performance.now() - recolor.at < 800) { liveItems(tint(page().items)); paint('mine'); queueThumbs(); } else change(tint);
  recolor.key = sels.join(); recolor.at = performance.now();
}
const FS = 1.5; // píxeles por unidad con los que trabaja el cubo
function zone(x, y) {
  const p = { ...page(), bg: 'blank', items: page().items.filter(i => i.t !== 't' && i.tool !== 'hl') }, c = Ink.compose(p, FS, bitmaps);
  return Bucket.region(c.getContext('2d').getImageData(0, 0, c.width, c.height), FS, x, y, onPhoto(p, x, y));
}
const onPhoto = (p, x, y) => { for (const l of [...p.layers].reverse()) if (!l.hidden) { const f = Pick.at(Ink.itemsOf(p, l).filter(i => i.t !== 't' && i.tool !== 'hl'), x, y, 0); if (f) return f.t === 'i'; } return false; };
function without(items, l, paths, x, y) { // la capa sin los rellenos que quedan tapados enteros por esa zona
  const { w, h } = Ink.sizeOf(page()), c = document.createElement('canvas'); c.width = Math.round(w * FS); c.height = Math.round(h * FS);
  const g = c.getContext('2d', { willReadFrequently: true }); g.scale(FS, FS);
  return items.flatMap(i => {
    if (i.t !== 'f' || i.l !== l || !Pick.at([i], x, y, 0)) return [i];
    g.clearRect(0, 0, w, h); Ink.fillOn(g, i); g.globalCompositeOperation = 'destination-out'; Ink.fillOn(g, { color: '#000', paths }); g.globalCompositeOperation = 'source-over';
    const left = Bucket.rest(g.getImageData(0, 0, c.width, c.height), FS); return left ? [i] : [];
  });
}
// Cubo de borrar: va por colores, no por objetos. Quita la mancha del color tocado, y lo que tenga unido, en la capa donde está.
function unpour(x, y) {
  const p = page(), { w, h } = Ink.sizeOf(p), W = Math.round(w * FS), H = Math.round(h * FS), c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true });
  const shot = (l, its) => { c.width = W; c.height = H; g.scale(FS, FS); Ink.flatten(g, { ...p, items: its.map(i => i.tool === 'pencil' ? { ...i, tool: 'pen' } : i) }, [l], bitmaps); return g.getImageData(0, 0, W, H); }; // el grano del lápiz cuenta como color seguido
  const cx = Math.floor(x * FS), cy = Math.floor(y * FS), R = Math.ceil(Math.min(reach(), 8) * FS), spots = []; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) if (i * i + j * j <= R * R && cx + i >= 0 && cy + j >= 0 && cx + i < W && cy + j < H) spots.push([i * i + j * j, cx + i, cy + j]); spots.sort((a, b) => a[0] - b[0]);
  const rubber = i => i.t === 's' && i.tool === 'eraser', kinds = [i => i.t === 't', i => i.t === 's' && i.tool !== 'hl', i => i.tool === 'hl', i => i.t === 'f' || i.t === 'i'];
  let hit = null; // lo pintado más cerca del dedo; a la misma distancia, lo de más arriba
  for (const l of [...p.layers].reverse()) if (!l.hidden) { const its = Ink.itemsOf(p, l); kinds.forEach((is, k) => {
    if (!its.some(i => is(i) && !rubber(i))) return; const bx = Math.max(0, cx - R), by = Math.max(0, cy - R), n = 2 * R + 1, D = Ink.piece({ ...p, items: its.filter(i => is(i) || rubber(i)).map(i => i.tool === 'pencil' ? { ...i, tool: 'pen' } : i) }, { x: bx / FS, y: by / FS, w: n / FS, h: n / FS }, FS, [l], true).getImageData(0, 0, n, n).data;
    const at = spots.find(q => (!hit || q[0] < hit.at[0]) && D[((q[2] - by) * n + q[1] - bx) * 4 + 3] > 100); if (at) hit = { l, its, k, at };
  }); }
  if (!hit) return toast('Ahí no hay nada que borrar.');
  const { l, its, k, at } = hit, img = hit.k === 0 || hit.k === 2 ? shot(hit.l, hit.its.filter(i => kinds[hit.k](i) || rubber(i))) : null, mix = k === 1 || k === 3, mine = i => !rubber(i) && (mix ? kinds[1](i) || kinds[3](i) : kinds[k](i)), X = at[1], Y = at[2];
  const imgs = mix ? [shot(l, its.filter(i => mine(i) || rubber(i))), ...(its.some(i => kinds[1](i) && !rubber(i)) ? [shot(l, its.filter(i => kinds[1](i) || rubber(i)))] : [])] : [img];
  const top = k === 3 && Pick.at(its.filter(kinds[3]), (X + .5) / FS, (Y + .5) / FS, 0), z = Bucket.blob(imgs, X, Y, top && top.t === 'i'); if (!z) return;
  const cut = new Map();
  for (const i of its) if (mine(i)) {
    const b = Pick.box(i), x0 = Math.max(0, Math.floor(b.x * FS) - 4), y0 = Math.max(0, Math.floor(b.y * FS) - 4), x1 = Math.min(W, Math.ceil((b.x + b.w) * FS) + 4), y1 = Math.min(H, Math.ceil((b.y + b.h) * FS) + 4);
    if (x1 <= x0 || y1 <= y0 || x0 >= z.box[2] || x1 <= z.box[0] || y0 >= z.box[3] || y1 <= z.box[1]) continue;
    c.width = x1 - x0; c.height = y1 - y0; g.setTransform(FS, 0, 0, FS, -x0, -y0); const q = i.t === 't' ? i : Pick.carry(its, i); Ink.drawOn(g, q.tool === 'pencil' ? { ...q, tool: 'pen' } : q);
    const r = Bucket.bite(z, g.getImageData(0, 0, c.width, c.height), x0, y0, FS, i.t === 'i' ? 1 : 2, i.t === 'f' ? 5 : i.t === 'i' ? 2 : 0); if (r) cut.set(i, r.all ? null : { ...i, clip: [...(i.clip || []), { paths: r.paths, out: true }] });
  }
  if (!cut.size) return toast('Ahí no hay nada que borrar.');
  if (l.id !== p.active) activate(l.id);
  setItems(page().items.flatMap(i => cut.has(i) ? cut.get(i) || [] : [i])); paint(); ui(); queueThumbs();
}
function pour(x, y) {
  const { w, h } = Ink.sizeOf(page()); if (x < 0 || y < 0 || x >= w || y >= h) return;
  const paths = zone(x, y); if (!paths) return;
  const L = page().layers, up = L.findLast(l => !l.hidden && Pick.at(Ink.itemsOf(page(), l).filter(i => i.t !== 't' && i.tool !== 'hl'), x, y, 0)); if (up && L.indexOf(up) > layerAt()) activate(up.id); // si no, quedaría tapado
  setItems([...without(page().items, page().active, paths, x, y), { id: uid(), l: page().active, t: 'f', color: prefs.color.fill, paths }]); paint('ink'); ui(); queueThumbs();
}
$('opts').addEventListener('input', e => {
  if (e.target.id === 'anyColor') setColor(e.target.value, true);
  if (e.target.id === 'size') { const v = fromSlide(e.target); prefs.size[isDraw(prefs.tool) ? prefs.tool : 'text'] = v; savePrefs(); dot(); e.target.nextElementSibling.value = v; showSize(v); if (!isDraw(prefs.tool)) styleText({ size: v }); }
});
$('opts').addEventListener('change', e => { if (e.target.id === 'anyColor') drawOpts(); });
function delSel() { if (sels.length) change(items => { const gone = sels; sels = []; return items.filter(i => !gone.includes(i.id)); }); }

/* ---------- Hojas ---------- */
function goTo(i) { if (i < 0 || i >= pages.length) return; closeEdit(); keepPic(); const o = page().o; cur = i; sels = []; matchInk(); refresh(true); }
function matchInk() { // tinta negra en pizarra oscura no se vería, ni blanca en papel
  const dark = !!PAPERS[page().paper].dark; for (const k in prefs.color) if (k !== 'hl' && k !== 'fill' && k !== 'note' && prefs.color[k] === (dark ? BLACK : WHITE)) prefs.color[k] = dark ? WHITE : BLACK; savePrefs();
}
function addPage(o, bg, g) { closeEdit(); const n = [...pages]; n.splice(cur + 1, 0, { ...newPage(o, page()), bg, g }); commit(n, cur + 1); sels = []; refresh(true); }
function delPage() { if (pages.length < 2) return; closeEdit(); commit(pages.filter((_, i) => i !== cur), Math.max(0, cur - (cur === pages.length - 1 ? 1 : 0))); sels = []; refresh(true); toast('Hoja eliminada', 'Deshacer', () => travel(undo, redo)); }
$('prev').onclick = () => goTo(cur - 1); $('next').onclick = () => goTo(cur + 1); $('plus').onclick = () => { addPage(page().o, page().bg, page().g); toast(`Hoja ${cur + 1} añadida`); }; $('fit').onclick = fit; // el + añade al momento, igual que la hoja en la que estás
$('addRow').onclick = e => { const b = e.target.closest('button'); if (b) askPage(b.dataset.add); };
$('count').onclick = () => { if (innerWidth >= 900) return foldPages(!prefs.pagesMin); const o = $('pages').classList.toggle('open'); $('count').setAttribute('aria-expanded', o); drawThumbs(); };
function closePanels(all) { if (!$('caseMenu').hidden) { $('caseMenu').hidden = true; drawTools(); } $('pages').classList.remove('open'); $('count').setAttribute('aria-expanded', false); $('sheetMenu').hidden = true; $('sheetBtn').setAttribute('aria-expanded', false); if (all || innerWidth < 900) { $('layerMenu').hidden = true; $('layerBtn').setAttribute('aria-expanded', false); } }

/* ---------- Arrastrar la selección a otra hoja o capa ---------- */
const layerName = ls => { let k = 1; while (ls.some(l => l.name === 'Capa ' + k)) k++; return 'Capa ' + k; };
// Mientras se arrastra: en pantallas anchas se suelta sobre las miniaturas o el panel de capas; en el móvil sale una tira abajo
function startCarry() {
  const g = document.createElement('canvas'), b = act.b, k = Math.min(120 / b.w, 120 / b.h, 1), src = $('cSel'); g.id = 'ghost'; g.width = Math.max(1, b.w * k * 2); g.height = Math.max(1, b.h * k * 2); g.style.width = g.width / 2 + 'px';
  g.getContext('2d').drawImage(src, b.x * RES, b.y * RES, b.w * RES, b.h * RES, 0, 0, g.width, g.height); g.hidden = true; document.body.append(g); act.ghost = g;
  if (!thumbsVisible()) {
    const mk = (kind, v, label, pic) => { const e = document.createElement('div'); e.dataset.drop = kind; e.dataset.v = v; if (pic) e.append(pic); const s = document.createElement('span'); s.textContent = label; e.append(s); return e; };
    $('strip').replaceChildren(...pages.flatMap((p, i) => i === cur ? [] : [mk('page', i, i + 1, thumbCache.has(p) || Math.abs(i - cur) < 4 ? thumb(p, true) : null)]), mk('new', page().o, '+ Hoja'), mk('newlayer', '', '+ Capa'));
    $('strip').hidden = false; $('pager').style.visibility = $('sideBtns').style.visibility = $('dockBtn').style.visibility = 'hidden'; const next = $('strip').querySelector(`[data-v="${cur + 1}"]`); if (next) $('strip').scrollLeft = next.offsetLeft - 60;
  }
  act.auto = setInterval(() => { // cerca del borde de la lista, se desplaza sola
    const a = act; if (!a || !a.at) return; const [x, y] = a.at;
    for (const [el, side] of [[$('strip'), true], [$('thumbs'), false]]) { const q = el.getBoundingClientRect(); if (!q.width || x < q.left || x > q.right || y < q.top || y > q.bottom) continue; const d = side ? (x < q.left + 40 ? -8 : x > q.right - 40 ? 8 : 0) : (y < q.top + 50 ? -8 : y > q.bottom - 50 ? 8 : 0); side ? el.scrollLeft += d : el.scrollTop += d; }
  }, 16);
}
function dropAt(x, y) { // qué hay bajo el dedo: {el, kind, v} o null
  const e = document.elementFromPoint(x, y), el = e && e.closest('[data-drop]'); if (!el) return null; const kind = el.dataset.drop, v = el.dataset.v;
  return kind === 'page' && +v === cur || kind === 'layer' && v === page().active || kind === 'newlayer' && page().layers.length >= 12 ? null : { el, kind, v };
}
function overDrop(e) {
  const a = act, q = stage.getBoundingClientRect(), t = dropAt(e.clientX, e.clientY); a.at = [e.clientX, e.clientY]; a.to = t; a.out = !t && (e.clientX < q.left || e.clientX > q.right || e.clientY < q.top || e.clientY > q.bottom);
  document.querySelectorAll('.over').forEach(x => x !== (t && t.el) && x.classList.remove('over')); if (t) t.el.classList.add('over');
  const away = !!t || a.out; a.ghost.hidden = !away; $('cSel').style.visibility = $('frame').style.visibility = away ? 'hidden' : ''; a.ghost.style.transform = `translate(${e.clientX}px,${e.clientY}px) translate(-50%,-50%)`;
}
function endCarry(a) {
  clearInterval(a.auto); if (a.ghost) a.ghost.remove(); a.ghost = null; $('strip').hidden = true; $('sideBtns').style.visibility = $('dockBtn').style.visibility = $('pager').style.visibility = $('cSel').style.visibility = $('frame').style.visibility = ''; document.querySelectorAll('.over').forEach(x => x.classList.remove('over'));
}
function pasteTo(a) { // lo soltado va a una capa nueva de la otra hoja, o a la capa elegida de esta
  const { kind, v } = a.to, from = page(), half = a.to.el === $('other') && $('other').getBoundingClientRect(), far = half && guest, mx = half ? (a.at[0] - half.left - ov.x) / ov.z - a.x : 0, my = half ? (a.at[1] - half.top - ov.y) / ov.z - a.y : 0; // en pantalla dividida, justo donde se suelta
  let its = a.its, before = a.before; drop();
  if (far) { // a otra pizarra va una copia, con sus propias fotos: cada una se guarda y se borra por separado
    ({ pages, cur } = a.before); const to = guest.board.id, ids = new Map(); its = its.map(x => { if (x.t !== 'i') return x; if (!ids.has(x.asset)) ids.set(x.asset, uid()); return { ...x, asset: ids.get(x.asset) }; });
    for (const [o, n] of ids) { bitmaps.set(n, bitmaps.get(o)); Store.get('assets', o).then(q => q && Store.put('assets', { ...q, id: n, board: to })).catch(() => toast('La foto no se ha podido guardar en el dispositivo.')); }
    swapBoard(true); before = snap();
  } else pages = withPage({ ...from, items: from.items.filter(x => !sels.includes(x.id)) });
  let i = cur; if (kind === 'page' && !far) i = +v; if (kind === 'new') { i = cur + 1; pages = [...pages]; pages.splice(i, 0, newPage(v, from)); }
  const to = pages[i], { w, h } = Ink.sizeOf(to), b = Pick.union(its), same = !far && i === cur,
    dx = same ? 0 : clamp(b.x + mx, 0, Math.max(0, w - b.w)) - b.x, dy = same ? 0 : clamp(b.y + my, 0, Math.max(0, h - b.h)) - b.y;
  let layers = to.layers, l = kind === 'layer' ? v : null;
  if (kind === 'new') l = to.active; // la hoja recién creada ya trae su capa vacía
  if (!l && layers.length >= 12) l = layers[layers.length - 1].id;
  if (!l) { l = uid(); layers = [...layers]; layers.splice(same ? layerAt() + 1 : layers.length, 0, { id: l, name: layerName(layers) }); }
  layers = layers.map(q => q.id === l && q.hidden ? { ...q, hidden: false } : q);
  const dark = !!PAPERS[to.paper].dark, swap = dark !== !!PAPERS[from.paper].dark, doc = to.items.some(x => x.l === l && x.e);
  its = its.map(x => { const n = { ...Pick.transform(x, { dx, dy }), id: uid(), l }; if (doc && n.t === 'i') n.e = true; if (swap && n.color === (dark ? BLACK : WHITE)) n.color = dark ? WHITE : BLACK; return n; });
  pages = pages.map((p, k) => k === i ? { ...to, layers, active: l, items: [...to.items, ...its] } : p);
  undo.push(before); if (undo.length > 100) undo.shift(); redo = []; cur = i; cutSel = null; sels = its.map(x => x.id); queueSave(); matchInk(); refresh(!same && !far); if (far) applyView();
  const name = layers.find(q => q.id === l).name; toast(far ? `Copiado en «${board.name || 'Sin nombre'}»` : same ? `Pegado en «${name}»` : `Pegado en la hoja ${i + 1}, en «${name}»`);
}

/* ---------- Abrir PDF y Word ---------- */
let docInto = false;
function askDoc(into) { docInto = into; $('docFile').click(); }
$('docFile').onchange = async e => {
  const f = e.target.files[0], into = docInto && board && board.id; e.target.value = ''; if (!f || askDoc.busy) return; askDoc.busy = true;
  const say = t => { toast(t); clearTimeout(toast.t); };
  try {
    const inside = isCopy(f) ? f : await dataInPdf(f);
    if (inside) {
      say('Abriendo la pizarra…'); const id = into || uid(), c = await readCopy(inside, id); if (into && (!board || board.id !== into)) throw { code: 'gone' };
      if (into) { await loadAssets(c.pages); closeEdit(); const n = [...pages]; n.splice(cur + 1, 0, ...c.pages); commit(n, cur + 1); sels = []; matchInk(); refresh(true); } else { keep(); await openBoard(await create(c.name || 'Pizarra', c.pages, id)); }
      return toast('Pizarra abierta');
    }
    say('Abriendo el documento…'); const imgs = await Docs.open(f, (i, n) => say(`Abriendo página ${i} de ${n}…`)); say('Guardando…');
    if (into && (!board || board.id !== into)) throw { code: 'gone' };
    const id = into || uid(), ps = [];
    for (const m of imgs) {
      const p = newPage(m.w > m.h ? 'l' : 'p'), { w, h } = Ink.sizeOf(p), k = Math.min(w / m.w, h / m.h), asset = uid(); // cabe entera en el A4
      await Store.put('assets', { id: asset, board: id, type: m.blob.type, data: await m.blob.arrayBuffer() });
      p.layers = [{ id: 'doc', name: 'Documento' }, { id: 'c1', name: 'Capa 1' }];
      p.items = [{ id: uid(), l: 'doc', t: 'i', e: true, asset, x: (w - m.w * k) / 2, y: (h - m.h * k) / 2, w: m.w * k, h: m.h * k, r: 0 }]; ps.push(p);
    }
    if (into) { await loadAssets(ps); closeEdit(); const n = [...pages]; n.splice(cur + 1, 0, ...ps); commit(n, cur + 1); sels = []; matchInk(); refresh(true); }
    else { keep(); await openBoard(await create(f.name.replace(/\.[^.]+$/, '').slice(0, 80) || 'Documento', ps, id)); }
    toast(ps.length === 1 ? 'Documento abierto' : `Documento abierto: ${ps.length} hojas`);
  } catch (x) { console.warn(x); toast(x && x.name === 'QuotaExceededError' ? 'No queda espacio en el dispositivo para ese documento.' : Docs.say(x)); }
  finally { askDoc.busy = false; }
};

/* ---------- Ordenar arrastrando ---------- */
// Con ratón se arrastra sin más; con el dedo hay que mantener pulsado un momento, para poder desplazar la lista (o usar el asa).
let sorting = null;
function sortable(box, move) {
  const kids = () => [...box.children], row = () => getComputedStyle(box).flexDirection === 'row' && getComputedStyle(box).display === 'flex';
  const at = e => row() ? e.clientX + box.scrollLeft : e.clientY + scroller().scrollTop, scroller = () => box.id === 'thumbs' ? box : box.parentElement;
  let d = null;
  const start = () => { if (!d) return; const i = kids().indexOf(d.el); if (i < 0) { d = null; return; } const k = row() ? ['offsetLeft', 'offsetWidth'] : ['offsetTop', 'offsetHeight'];
    d.on = sorting = true; d.i = d.to = i; d.mid = kids().map(c => c[k[0]] + c[k[1]] / 2); d.size = kids().length > 1 ? Math.abs((kids()[1][k[0]] - kids()[0][k[0]]) - kids()[0][k[1]]) + d.el[k[1]] : 0;
    d.el.classList.add('lifted'); box.classList.add('sorting'); try { box.setPointerCapture(d.id); } catch {} if (navigator.vibrate) navigator.vibrate(12);
    d.auto = setInterval(() => { const s = scroller(), q = s.getBoundingClientRect(), [x, y] = d.p; if (row()) s.scrollLeft += x < q.left + 40 ? -7 : x > q.right - 40 ? 7 : 0; else s.scrollTop += y < q.top + 40 ? -7 : y > q.bottom - 40 ? 7 : 0; place(); }, 16); };
  const place = () => { const by = at({ clientX: d.p[0], clientY: d.p[1] }) - d.from, m = d.mid[d.i] + by, half = d.el[row() ? 'offsetWidth' : 'offsetHeight'] / 2, ax = row() ? 'X' : 'Y'; d.to = d.mid.filter((c, k) => k !== d.i && (k < d.i ? c < m - half : c < m + half)).length; // cuenta el borde que va por delante
    kids().forEach((c, k) => { const s = k === d.i ? by : k > d.i && k <= d.to ? -d.size : k < d.i && k >= d.to ? d.size : 0; c.style.transform = s ? `translate${ax}(${s}px)` : ''; }); };
  const end = ok => { if (!d) return; clearTimeout(d.t); clearInterval(d.auto); const { on, i, to, el } = d; d = null; if (!on) return; sorting = null;
    box.classList.remove('sorting'); el.classList.remove('lifted'); kids().forEach(c => c.style.transform = ''); addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => removeEventListener('click', stop, true), 50);
    if (ok && i !== to) move(i, to); else drawThumbs(); };
  const stop = e => { e.stopPropagation(); e.preventDefault(); };
  box.addEventListener('pointerdown', e => {
    const el = kids().find(c => c.contains(e.target)); if (!el || e.button > 0 || d || e.target.closest('input, .eye, .actL') || e.target.closest('.th > div')) return;
    d = { el, id: e.pointerId, from: at(e), p: [e.clientX, e.clientY], x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch' };
    if (e.target.closest('.hold')) { e.preventDefault(); start(); } else if (d.touch) d.t = setTimeout(start, 280);
  });
  box.addEventListener('pointermove', e => { if (!d || e.pointerId !== d.id) return; d.p = [e.clientX, e.clientY]; if (d.on) return place(); if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 7) { if (d.touch) { clearTimeout(d.t); d = null; } else { start(); if (d) place(); } } });
  box.addEventListener('pointerup', e => { if (d && e.pointerId === d.id) end(true); }); box.addEventListener('pointercancel', e => { if (d && e.pointerId === d.id) end(false); });
  box.addEventListener('touchmove', e => { if (d && d.on) e.preventDefault(); }, { passive: false }); box.addEventListener('contextmenu', e => e.preventDefault());
  box.addEventListener('keydown', e => { const k = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[e.key], i = kids().findIndex(c => c.contains(e.target)); if (e.altKey && k && kids()[i + k]) { e.preventDefault(); move(i, i + k); } });
}
const shifted = (list, i, k) => { const n = [...list]; n.splice(k, 0, ...n.splice(i, 1)); return n; };
sortable($('thumbs'), (i, k) => { closeEdit(); const id = page().id, n = shifted(pages, i, k); commit(n, n.findIndex(p => p.id === id)); drawThumbs.at = cur; ui(); drawThumbs(); });
sortable($('layerMenu').querySelector('ul'), (i, k) => { closeEdit(); sels = []; commit(withPage({ ...page(), layers: shifted([...page().layers].reverse(), i, k).reverse() })); refresh(); }); // en la lista, la de arriba va primero

/* ---------- Capas ---------- */
const setLayer = (id, d) => commit(withPage({ ...page(), layers: page().layers.map(l => l.id === id ? { ...l, ...d } : l) }));
function activate(id) { pages = withPage({ ...page(), active: id }); queueSave(); sizeCanvas(); paint(); drawLayers(); }
function hiddenNote() { const id = page().active; toast('Esta capa está oculta', 'Mostrar', () => { if (board && page().layers.some(l => l.id === id)) { setLayer(id, { hidden: false }); refresh(); } }); }
// Une la capa activa con la de debajo, sin que cambie lo que se ve. Dentro de una capa las fotos y los rellenos van por debajo de la tinta y el texto:
// si algo de arriba tapaba tinta o texto de abajo, eso de abajo pasa a ser una imagen (se puede borrar y recortar, pero ya no editar suelto).
async function joinDown() {
  closeEdit(); sels = []; const i = layerAt(), up = layer(), low = page().layers[i - 1]; if (!low || joinDown.busy) return;
  if (up.hidden || low.hidden) return toast('Muestra primero las dos capas para unirlas');
  const p = page(), over = (a, b) => Pick.meet(Pick.box(a), Pick.box(b)), rubber = x => x.t === 's' && x.tool === 'eraser', soft = x => x.t === 's' && !rubber(x) || x.t === 't';
  const U = Ink.itemsOf(p, up), L = Ink.itemsOf(p, low); let top = U.filter(x => !rubber(x)).map(x => Pick.carry(U, x)); // sus borrones se quedan con lo suyo y no tocan lo de abajo
  const cover = top.filter(x => x.t === 'i' || x.t === 'f'); if (cover.some(x => x.t === 'i' && !x.e && L.some(y => !rubber(y) && (y.t !== 'i' || y.e) && over(x, y)))) top = top.map(x => x.t === 'i' ? { ...x, e: true } : x);
  const flat = new Set(L.filter(y => soft(y) && cover.some(x => over(x, y)))); for (let n = -1; flat.size && n !== flat.size;) { n = flat.size; for (const y of L) if (soft(y) && !flat.has(y) && [...flat].some(x => over(x, y))) flat.add(y); }
  let base = L;
  if (flat.size) {
    joinDown.busy = true;
    try {
      const { w, h } = Ink.sizeOf(p), its = [...flat].map(y => Pick.carry(L, y)), b = Pick.union(its), x = Math.max(0, Math.floor(b.x - 4)), y = Math.max(0, Math.floor(b.y - 4)), W = Math.min(w, Math.ceil(b.x + b.w + 4)) - x, H = Math.min(h, Math.ceil(b.y + b.h + 4)) - y;
      if (W > 0 && H > 0) {
        const all = document.createElement('canvas'), g = all.getContext('2d'), c = document.createElement('canvas'); all.width = w * RES; all.height = h * RES; g.scale(RES, RES); Ink.flatten(g, { ...p, items: its }, [{ id: null }], bitmaps);
        c.width = W * RES; c.height = H * RES; c.getContext('2d').drawImage(all, -x * RES, -y * RES); all.width = 0; const asset = uid(), blob = await new Promise(k => c.toBlob(k, 'image/png')); if (!blob) throw 0;
        await Store.put('assets', { id: asset, board: board.id, type: 'image/png', data: await blob.arrayBuffer() }); if (!board || page() !== p) return; // ha cambiado algo mientras tanto
        bitmaps.set(asset, c); base = [...L.filter(y => !flat.has(y)), { id: uid(), l: low.id, t: 'i', e: true, asset, x, y, w: W, h: H, r: 0 }];
      } else base = L.filter(y => !flat.has(y));
    } catch { return toast('No se han podido unir las capas'); } finally { joinDown.busy = false; }
  }
  commit(withPage({ ...p, layers: p.layers.filter(l => l !== up), active: low.id, items: [...p.items.filter(x => x.l !== up.id && x.l !== low.id), ...base, ...top.map(x => ({ ...x, l: low.id }))] }));
  refresh(); toast(`Capas unidas en «${low.name}»`, 'Deshacer', () => travel(undo, redo));
}
const layerPics = new Map();
function layerPic(p, l) {
  const its = Ink.itemsOf(p, l), o = layerPics.get(l.id); if (o && o.bg === p.bg && o.paper === p.paper && o.g === p.g && o.o === p.o && o.its.length === its.length && o.its.every((x, i) => x === its[i])) return o.pic;
  const pic = Ink.compose(p, .12, bitmaps, [{ ...l, hidden: false }]); if (layerPics.size > 40) layerPics.clear(); layerPics.set(l.id, { bg: p.bg, paper: p.paper, g: p.g, o: p.o, its, pic }); return pic;
}
function drawLayers() {
  if (sorting || $('layerMenu').hidden || $('layerMenu').contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return;
  const p = page(), n = p.layers.length, btn = (cls, icon, label, fn, off) => { const b = document.createElement('button'); b.className = cls; b.innerHTML = icon; b.title = label; b.setAttribute('aria-label', label); b.disabled = !!off; b.onclick = fn; return b; };
  $('addLayer').disabled = n >= 12;
  $('layerMenu').querySelector('ul').replaceChildren(...p.layers.map((l, i) => {
    const li = document.createElement('li'), on = l.id === p.active; li.dataset.drop = 'layer'; li.dataset.v = l.id; if (on) li.setAttribute('aria-current', 'true'); if (l.hidden) li.className = 'off';
    const row = document.createElement(on ? 'div' : 'button'); row.className = 'pickL'; row.append(layerPic(p, l));
    if (on) { const f = document.createElement('input'); f.value = l.name; f.maxLength = 40; f.setAttribute('aria-label', 'Nombre de la capa'); f.onchange = () => { const v = f.value.trim(); v ? setLayer(l.id, { name: v }) : f.value = l.name; $('undo').disabled = !undo.length; }; f.onkeydown = e => { if (e.key === 'Enter') f.blur(); }; row.append(f); }
    else { const s = document.createElement('span'); s.textContent = l.name; row.append(s); row.onclick = () => { closeEdit(); sels = []; activate(l.id); ui(); }; }
    const hold = document.createElement('i'); hold.className = 'hold'; hold.innerHTML = I.hold; hold.title = 'Arrastra para ordenar';
    li.append(btn('eye', l.hidden ? I.noeye : I.eye, (l.hidden ? 'Mostrar ' : 'Ocultar ') + l.name, () => { closeEdit(); sels = []; setLayer(l.id, { hidden: !l.hidden }); refresh(); }), row, hold);
    if (on && n > 1) {
      const a = document.createElement('div'); a.className = 'actL';
      if (i) { const j = btn('joinL', I.join, `Unir con «${p.layers[i - 1].name}»`, joinDown); const t = document.createElement('span'); t.textContent = 'Unir con la de abajo'; j.append(t); a.append(j); }
      a.append(btn('', I.bin, 'Eliminar capa', () => {
        closeEdit(); sels = []; const ls = p.layers.filter(x => x !== l); commit(withPage({ ...page(), layers: ls, active: ls[Math.max(0, i - 1)].id, items: page().items.filter(x => x.l !== l.id) })); refresh(); toast('Capa eliminada', 'Deshacer', () => travel(undo, redo));
      })); li.append(a);
    }
    return li;
  }).reverse());
}
$('addLayer').onclick = () => {
  closeEdit(); sels = []; const p = page(), ls = [...p.layers], id = uid(); ls.splice(layerAt() + 1, 0, { id, name: layerName(ls) }); commit(withPage({ ...p, layers: ls, active: id })); refresh();
};
$('layerBtn').onclick = () => { closeEdit(); const m = $('layerMenu'), show = m.hidden; closePanels(true); m.hidden = !show; $('layerBtn').setAttribute('aria-expanded', show); drawLayers(); };

const BG = { blank: 'Simple', lines: 'Líneas', grid: 'Cuadros', dots: 'Puntos' };
const mm = g => Math.round((g || Ink.GRID) / Ink.MM), GRIDS = { lines: 'las líneas', grid: 'los cuadros', dots: 'los puntos' };
function pick(o, like, done) { // elegir orientación y fondo antes de crear una hoja
  let g = (like && like.g) || prefs.g;
  const d = $('pick'), draw = () => {
    $('pickG').value = mm(g); $('pickGo').textContent = mm(g) + ' mm';
    for (const b of $('pickO').children) b.setAttribute('aria-pressed', b.dataset.o === o);
    $('pickBg').replaceChildren(...Object.entries(BG).map(([bg, name]) => {
      const b = document.createElement('button'), c = Ink.compose({ ...newPage(o, like), bg, g }, 1, bitmaps), crop = document.createElement('canvas');
      crop.width = c.width * .32; crop.height = c.height * .32; crop.getContext('2d').drawImage(c, 0, 0); // un trozo ampliado, para que se distinga la trama
      b.append(crop, name); b.onclick = () => { d.close(); prefs.g = g; savePrefs(); done(o, bg, g); }; return b;
    }));
  };
  $('pickO').onclick = e => { const b = e.target.closest('button'); if (b) { o = b.dataset.o; draw(); } };
  $('pickG').oninput = e => { g = e.target.value * Ink.MM; draw(); };
  $('pickDoc').hidden = !like; $('pickDoc').onclick = () => { d.close(); askDoc(true); };
  $('pickNo').onclick = () => d.close(); d.onclick = e => { if (e.target === d) d.close(); };
  draw(); d.showModal();
}
const askPage = o => { closeEdit(); closePanels(); pick(o, page(), (o, bg, g) => { addPage(o, bg, g); toast(`Hoja ${cur + 1} añadida`); }); };
function drawMenu() {
  const p = page(), seg = (k, m) => `<div class="seg">${Object.entries(m).map(([v, n]) => `<button data-k="${k}" data-v="${v}" aria-pressed="${p[k] === v}">${n}</button>`).join('')}</div>`;
  $('sheetMenu').innerHTML = `<h2>Orientación</h2>${seg('o', { p: 'Vertical', l: 'Horizontal' })}<h2>Fondo</h2>${seg('bg', BG)}${p.bg === 'blank' ? '' : `<div class="gridSize"><label for="gridG">Tamaño de ${GRIDS[p.bg]}</label><input type="range" id="gridG" min="3" max="25" value="${mm(p.g)}"><output id="gridGo">${mm(p.g)} mm</output></div>`}<h2>Color</h2><div class="papers">${Object.entries(PAPERS).map(([v, q]) => `<button data-k="paper" data-v="${v}" aria-label="${q.name}" title="${q.name}" style="background:${q.bg}" aria-pressed="${p.paper === v}"></button>`).join('')}</div><label class="check"><input type="checkbox" id="finger" ${prefs.finger ? 'checked' : ''}>Dibujar con el dedo</label><label class="check" style="margin-top:0"><input type="checkbox" id="shapes" ${prefs.shapes ? 'checked' : ''}>Figuras perfectas al mantener</label>`;
}
$('sheetBtn').onclick = () => { closeEdit(); const m = $('sheetMenu'), show = m.hidden; closePanels(true); m.hidden = !show; $('sheetBtn').setAttribute('aria-expanded', show); if (show) drawMenu(); };
$('sheetMenu').onclick = e => { const b = e.target.closest('button'); if (!b) return; const { k, v } = b.dataset; if (page()[k] === v) return; const n = { ...page(), [k]: v };
  if (k === 'paper' && !!PAPERS[v].dark !== !!PAPERS[page().paper].dark) { const [x, y] = PAPERS[v].dark ? [BLACK, WHITE] : [WHITE, BLACK]; n.items = n.items.map(i => i.color === x ? { ...i, color: y } : i); } // lo negro pasa a blanco y al revés, para que se siga leyendo
  commit(withPage(n)); if (k === 'paper') matchInk(); refresh(k === 'o'); };
let gridRaf = 0, gridBefore = null; // todo el arrastre del control cuenta como un solo paso de deshacer
$('sheetMenu').oninput = e => {
  if (e.target.id !== 'gridG') return; gridBefore ||= snap(); const g = e.target.value * Ink.MM;
  pages = withPage({ ...page(), g }); $('gridGo').textContent = e.target.value + ' mm'; if (!gridRaf) gridRaf = requestAnimationFrame(() => { gridRaf = 0; if (board) paint('paper'); });
};
$('sheetMenu').onchange = e => {
  if (e.target.id === 'gridG' && gridBefore) { undo.push(gridBefore); redo = []; gridBefore = null; prefs.g = page().g; savePrefs(); queueSave(); $('undo').disabled = false; $('redo').disabled = true; queueThumbs(); }
  if (e.target.id === 'shapes') { prefs.shapes = e.target.checked; savePrefs(); }
  if (e.target.id === 'finger') { prefs.finger = e.target.checked; prefs.penSeen = true; savePrefs(); } };

/* ---------- PDF ---------- */
const EDIT = ' (editable)', fileName = b => ((b.name || '').trim() || 'Pizarra').replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'Pizarra';
async function pdfOf(b, list, step = () => {}, edit) {
  await loadAssets(list); await Ink.loadFonts(); const out = [];
  for (const [i, p] of list.entries()) {
    step(i + 1, list.length); await new Promise(r => setTimeout(r));
    const c = Ink.compose(p, 2.2, bitmaps), q = await new Promise(r => c.toBlob(r, 'image/jpeg', .92));
    out.push({ jpeg: new Uint8Array(await q.arrayBuffer()), w: c.width, h: c.height, landscape: p.o === 'l' }); c.width = 0;
  }
  const data = edit && new Uint8Array(await (await copyOf(b, list)).arrayBuffer());
  return new File([makePdf(out, (b.name || '').trim() || 'Pizarra', data)], fileName(b) + (edit ? EDIT : '') + '.pdf', { type: 'application/pdf' });
}
const ios = /iPad|iPhone/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
async function handOver(file) { // en iPad, la hoja de compartir permite guardar en Archivos; en los demás, descarga
  if (ios && navigator.canShare && navigator.canShare({ files: [file] })) for (let k = 0; k < 2; k++) {
    try { return await Promise.race([navigator.share({ files: [file] }), new Promise(ok => setTimeout(() => addEventListener('pointerdown', ok, { once: true, capture: true }), 1500))]); } catch (e) { if (e.name === 'AbortError') throw { code: 'declined' }; if (k || e.name !== 'NotAllowedError') break; }
    if (!await new Promise(ok => { // si tarda en prepararse, el iPad exige otro toque. Sin él acabaría en Descargas, con otro nombre
      const d = $('menu'), no = () => ok(false); $('toast').hidden = true; if (d.open) d.close(); menu(`«${file.name}» está listo`, [['Guardar', () => {}, 'go']]); d.querySelector('.go').onclick = () => { d.removeEventListener('close', no); d.close(); ok(true); }; d.addEventListener('close', no, { once: true });
    })) throw { code: 'declined' };
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
$('pdf').onclick = async () => {
  closeEdit(); const btn = $('pdf'), lab = btn.querySelector('span'), b = board, list = pages, f = files.get(b.id);
  if (canPick && !f) return pickFile('pdf'); if (canPick && f.kind === 'pdf' && f.handle) return saveFile(f); // el mismo archivo que el disquete
  btn.disabled = true;
  try {
    const key = 'pdf:' + b.id, step = (i, n) => lab.textContent = `${i}/${n}`; let h = canPick && ((await Store.get('pages', key)) || {}).handle; // el disquete guarda el editable: este PDF tiene su propio archivo
    if (h && !await allowed(h)) throw { code: 'declined' };
    if (canPick && !h) try { h = await showSaveFilePicker({ id: 'pizarra', suggestedName: fileName(b) + '.pdf', types: [{ description: 'PDF', accept: { 'application/pdf': ['.pdf'] } }] }); } catch (e) { if (e.name === 'AbortError') throw { code: 'declined' }; }
    if (!h) { await handOver(await pdfOf(b, list, step)); return toast('PDF listo'); }
    try { await writeTo(h, await pdfOf(b, list, step)); } catch (e) { await Store.del('pages', key); throw e; }
    await Store.put('pages', { id: key, handle: h }).catch(() => {}); toast(`Guardado en «${h.name}»`, 'Cambiar el sitio', async () => { await Store.del('pages', key); if (board && board.id === b.id) $('pdf').click(); });
  }
  catch (e) { toast(e && e.code === 'declined' ? 'No se ha guardado' : 'No se ha podido crear el PDF. Inténtalo otra vez.'); }
  finally { btn.disabled = false; lab.textContent = 'PDF'; }
};

/* ---------- Copia editable ---------- */
// Un JSON con las hojas y sus fotos, para volver a abrirla y seguir editando en cualquier dispositivo. Va dentro de un PDF, porque en Android
// OneDrive no se ofrece para archivos .pizarra; los .pizarra sueltos de antes se siguen abriendo y actualizando.
async function copyOf(b, list) {
  const ids = new Set(list.flatMap(p => p.items.filter(i => i.t === 'i').map(i => i.asset))), parts = [JSON.stringify({ app: 'pizarra-a4', v: 1, name: b.name || '', pages: list }).slice(0, -1), ',"assets":[']; let n = 0;
  for (const id of ids) { const a = await Store.get('assets', id); if (!a) continue; const u = await new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(new Blob([a.data], { type: a.type })); }); parts.push((n++ ? ',' : '') + JSON.stringify({ id, type: a.type, data: u.slice(u.indexOf(',') + 1) })); }
  parts.push(']}'); return new File(parts, fileName(b) + '.pizarra', { type: 'application/json' });
}
const isCopy = f => /\.pizarra$/i.test(f.name) || f.type === 'application/json';
async function readCopy(f, to) { // con identificadores nuevos, para que abrirla dos veces no pise nada
  let d; try { d = JSON.parse(await f.text()); } catch { throw { code: 'bad' }; } if (!d || d.app !== 'pizarra-a4' || !Array.isArray(d.pages) || !d.pages.length) throw { code: 'bad' };
  const clean = (v, k) => typeof v === 'string' ? k === 'text' || k === 'name' || !/[<>"'&]/.test(v) ? v : '' : Array.isArray(v) ? v.map(x => clean(x)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([q, x]) => [q, clean(x, q)])) : v; // el archivo puede venir de otra persona
  const ids = new Map(); for (const a of d.assets || []) { const id = uid(), b = atob(a.data), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); ids.set(a.id, id); await Store.put('assets', { id, board: to, type: /^image\/[\w.+-]+$/.test(a.type) ? a.type : 'image/png', data: u.buffer }); }
  return { name: String(d.name || '').slice(0, 80), pages: clean(d.pages).map(p => withLayers({ ...newPage(p.o === 'l' ? 'l' : 'p'), ...p, id: uid(), paper: PAPERS[p.paper] ? p.paper : 'white', items: (p.items || []).map(i => i.t === 'i' ? { ...i, asset: ids.get(i.asset) || '' } : i) })) };
}

/* ---------- Guardar siempre en el mismo archivo ---------- */
// Cada pizarra recuerda su archivo {id, kind: 'pdf' | 'edit' (PDF que lleva la pizarra dentro) | 'copy' (.pizarra, de antes), handle, name, auto, dirty}. Donde el navegador no deja escribir en un archivo (iPad, Firefox) handle es null y se entrega con el mismo nombre.
const files = new Map(), canPick = 'showSaveFilePicker' in window, canOpen = 'showOpenFilePicker' in window && canPick, KIND = { pdf: ['PDF', 'application/pdf', '.pdf'], edit: ['PDF editable', 'application/pdf', EDIT + '.pdf'], copy: ['Pizarra para seguir editando', 'application/json', '.pizarra'] };
const fileKey = id => 'file:' + id, openOf = id => board && board.id === id ? { board, pages } : guest && guest.board.id === id ? guest : shelf.get(id) || null;
const putFile = (id, f) => { files.set(id, f); drawSave(); return Store.put('pages', f).then(() => { putFile.lost = false; }, () => { putFile.lost = !!f.handle; }); }; // si no se puede recordar, vale hasta cerrar
async function loadFile(id) { const f = await Store.get('pages', fileKey(id)); if (f) files.set(id, f); else files.delete(id); drawSave(); if (f && f.auto && f.dirty) later(id); }
function drawSave() {
  const f = board && files.get(board.id), b = $('save'); b.classList.toggle('dot', !!(f && f.dirty)); b.title = f ? `Guardar en «${f.name}»` : 'Guardar en un archivo'; b.setAttribute('aria-label', b.title + (f && f.dirty ? ' (hay cambios sin guardar)' : ''));
}
function changed() { const id = board && board.id, f = files.get(id); if (!f) return; if (!f.dirty) putFile(id, { ...f, dirty: true }); if (f.auto) later(id); }
const timers = new Map(); function later(id, ms = 15000) { clearTimeout(timers.get(id)); timers.set(id, setTimeout(() => { const o = openOf(id); if (o) autoSave(o.board, o.pages); }, ms)); } // un rato después del último cambio
async function autoSave(b, list) {
  const f = files.get(b.id); clearTimeout(timers.get(b.id)); if (!f || !f.auto || !f.dirty || !f.handle) return; if (writeFile.busy || act) return later(b.id, 3000);
  try { if (await f.handle.queryPermission({ mode: 'readwrite' }) !== 'granted') throw 0; await writeFile(b, list, f); }
  catch { if (!autoSave.told) { autoSave.told = true; toast(`Toca el disquete para seguir guardando en «${f.name}»`); } }
}
async function writeTo(handle, file, again = true) { // reemplaza lo que hubiera
  let w; try { w = await handle.createWritable(); await w.write(file); await w.close(); }
  catch (e) { if (w) await w.abort().catch(() => {}); if (!again || e.name === 'NotFoundError' || e.name === 'NotAllowedError') throw e; await new Promise(k => setTimeout(k, 600)); return writeTo(handle, file, false); } // los sitios en la nube fallan a veces a la primera
}
const allowed = async h => await h.queryPermission({ mode: 'readwrite' }) === 'granted' || await h.requestPermission({ mode: 'readwrite' }) === 'granted';
async function writeFile(b, list, f, step) {
  if (writeFile.busy) throw { code: 'busy' }; writeFile.busy = true;
  try {
    const file = f.kind === 'copy' ? await copyOf(b, list) : await pdfOf(b, list, step, f.kind === 'edit');
    if (f.handle) await writeTo(f.handle, file); else await handOver(file.name === f.name ? file : new File([file], f.name, { type: file.type })); // siempre con el mismo nombre, aunque cambie el de la pizarra
    const o = openOf(b.id), g = files.get(b.id); await putFile(b.id, { ...(g && g.handle === f.handle && g.kind === f.kind ? g : f), dirty: !!o && o.pages !== list });
  } finally { writeFile.busy = false; }
}
async function saveFile(f, first) {
  const b = board, list = pages, btn = $('save'); btn.disabled = true; clearTimeout(timers.get(b.id));
  try {
    if (f.handle && !first && !await allowed(f.handle)) return toast('Sin permiso no se puede guardar en ese archivo');
    toast('Guardando…'); clearTimeout(toast.t); await writeFile(b, list, f, (i, n) => { if (n > 2) { toast(`Guardando hoja ${i} de ${n}…`); clearTimeout(toast.t); } });
    if (!f.handle) toast(ios ? `Entregado como «${f.name}»` : `Descargado como «${f.name}»`, 'Opciones', () => fileMenu(b.id));
    else if (putFile.lost) toast(`Guardado en «${f.name}», pero este navegador no recordará el sitio cuando cierres la app`);
    else toast(`Guardado en «${f.name}»`, first ? 'Que se guarde solo' : 'Opciones', () => first ? setAuto(b.id, true) : fileMenu(b.id));
  } catch (e) {
    if (e && e.code === 'declined') toast('No se ha guardado'); else if (e && e.name === 'NotFoundError') toast(`Ya no encuentro «${f.name}»`, 'Elegir sitio', chooseFile);
    else toast(e && e.code === 'busy' ? 'Ya se está guardando' : `No se ha podido guardar en «${f.name}»${e && e.name ? ` (${e.name})` : ''}`, 'Elegir archivo', f.handle && canOpen ? replaceFile : chooseFile);
  } finally { btn.disabled = false; drawSave(); }
}
function setAuto(id, auto) { const f = files.get(id); if (!f) return; putFile(id, { ...f, auto }); if (auto && f.dirty) later(id, 500); toast(auto ? `Se guardará solo en «${f.name}» mientras trabajas` : 'Solo se guardará cuando toques el disquete'); }
async function pickFile(kind) {
  const b = board, [desc, type, ext] = KIND[kind]; let handle = null, name = fileName(b) + ext;
  if (canPick) try { handle = await showSaveFilePicker({ id: 'pizarra', suggestedName: name, types: [{ description: desc, accept: { [type]: [ext.slice(ext.lastIndexOf('.'))] } }] }); name = handle.name; } catch (e) { return e.name === 'AbortError' ? undefined : toast('Este navegador no deja elegir el sitio'); }
  if (!board || board.id !== b.id) return; const old = files.get(b.id); await saveFile({ id: fileKey(b.id), kind, handle, name, auto: !!(old && old.auto && handle), dirty: true }, !(old && old.auto));
}
// En Android, elegir en «guardar» un archivo que ya existe crea otro con (1). Para reemplazarlo hay que abrirlo.
async function replaceFile() {
  const b = board; let handle, f; if (!b) return;
  try { [handle] = await showOpenFilePicker({ id: 'pizarra', types: [{ description: 'PDF', accept: { 'application/pdf': ['.pdf'] } }] }); f = await handle.getFile(); } catch (e) { return e.name === 'AbortError' ? undefined : toast('No se ha podido abrir ese archivo'); }
  if (!board || board.id !== b.id) return; const old = files.get(b.id), kind = await dataInPdf(f).catch(() => null) || old && old.kind === 'edit' ? 'edit' : 'pdf', name = handle.name || f.name;
  menu(`¿Reemplazar «${name}»?`, [['Reemplazar y guardar siempre ahí', () => { if (board && board.id === b.id) saveFile({ id: fileKey(b.id), kind, handle, name, auto: !!(old && old.auto), dirty: true }); }, 'go']]); $('menu').querySelector('h2').after(mk('p', 'hint', `Lo que haya ahora en ese archivo se cambia por la pizarra «${b.name || 'Sin nombre'}».`));
}
function chooseFile() { if (!board) return; menu('¿Qué quieres guardar?', [['PDF normal', () => pickFile('pdf')], ['PDF para seguir editando', () => pickFile('edit')], canOpen && ['Reemplazar un PDF que ya tengo', replaceFile]]); $('menu').querySelector('h2').after(mk('p', 'hint', canPick ? 'Elige el sitio una vez. Después, el disquete reemplaza siempre ese mismo archivo. El PDF para seguir editando lleva dentro la pizarra entera, también los pósits y las capas ocultas.' : ios ? 'El iPad no deja que una web reemplace archivos: te preguntará el sitio cada vez. Con un atajo de la app Atajos en el menú de compartir puedes guardarlo siempre en la misma carpeta.' : 'Este navegador no deja que la app reemplace un archivo por su cuenta: te preguntará el sitio cada vez.')); }
function fileMenu(id) {
  const f = files.get(id); if (!f || !board || board.id !== id) return;
  menu(f.name, [f.handle && [f.auto ? 'Dejar de guardar solo' : 'Que se guarde solo', () => setAuto(id, !f.auto)], ['Cambiar el sitio o el formato', chooseFile], ['Olvidar este archivo', () => { files.delete(id); Store.del('pages', fileKey(id)); drawSave(); toast('El archivo sigue donde estaba, pero ya no se actualizará'); }]]);
}
$('save').onclick = () => { closeEdit(); closePanels(); const f = files.get(board.id); f ? saveFile(f) : chooseFile(); };

/* ---------- Teclado ---------- */
addEventListener('keydown', e => {
  if (!board) return; const typing = /INPUT|TEXTAREA/.test(document.activeElement.tagName) && document.activeElement.type !== 'range';
  if (e.key === 'Escape') { if (editing || noteEdit) return closeEdit(); closePanels(true); sels = []; note = null; ui(); return; }
  if (typing) return; const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && (k === 'z' || k === 'y')) { e.preventDefault(); k === 'y' || e.shiftKey ? travel(redo, undo) : travel(undo, redo); }
  else if ((k === 'delete' || k === 'backspace') && (note || sels.length)) note ? delNote() : delSel();
  else if (k === 'pagedown') goTo(cur + 1); else if (k === 'pageup') goTo(cur - 1);
});

/* ---------- Inicio ---------- */
async function loadBoard(id) {
  const b = await Store.get('boards', id); if (!b) return null;
  const ps = (await Promise.all(b.pageIds.map(i => Store.get('pages', i)))).filter(Boolean); if (!ps.length) ps.push(newPage('p')); ps.forEach((p, i) => ps[i] = withLayers(p));
  await loadAssets(ps); await Ink.loadFonts(); return { board: b, pages: ps };
}
async function openBoard(id, at = 0) {
  const g = await loadBoard(id); if (!g) return home(); const ps = g.pages;
  saved = new Map(ps.map(p => [p.id, p])); board = g.board; shown = last = other = guest = null; parked = false; shelf.clear(); tabs = [id]; $('panes').className = ''; pages = ps; cur = clamp(at, 0, ps.length - 1); undo = []; redo = []; sels = [];
  $('home').hidden = true; $('editor').hidden = false; tint(board.folder); $('name').value = board.name; drawRuler(); matchInk(); refresh(true); loadFile(board.id);
}
// Carpetas del inicio: un registro aparte con la lista en el orden elegido {id, name, up: carpeta que la contiene, pin}; cada pizarra guarda en folder la suya.
let dirs = [], here = '';
const dirOf = id => dirs.find(d => d.id === id), putDirs = l => { dirs = l; return Store.put('pages', { id: 'folders', list: l }); };
const inDir = (b, id) => (dirOf(b.folder) ? b.folder : '') === id, kidsOf = id => { const k = dirs.filter(d => (dirOf(d.up) ? d.up : '') === id); return [...k.filter(d => d.pin), ...k.filter(d => !d.pin)]; };
const below = id => [id, ...dirs.filter(d => d.up === id).flatMap(d => below(d.id))], nameOf = id => id ? dirOf(id).name : 'Mis pizarras', many = (n, w) => n === 1 ? '1 ' + w : `${n} ${w}s`;
const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
async function home() {
  closeEdit(); closePanels(true); const left = board ? [{ board, pages }, guest, ...shelf.values()].filter(Boolean) : []; shelf.clear(); tabs = []; if (board) { await flush(); board = guest = null; }
  bitmaps.clear(); for (const o of left) autoSave(o.board, o.pages); $('editor').hidden = true; $('home').hidden = false;
  const run = home.run = {}, list = (await Store.all('boards')).sort((a, b) => b.updated - a.updated), els = []; dirs = ((await Store.get('pages', 'folders')) || { list: [] }).list; if (here && !dirOf(here)) here = ''; tint(here);
  await Ink.loadFonts();
  const first = async b => { const p = await Store.get('pages', b.pageIds[0]); if (p) await loadAssets([p]); return p; };
  const more = (label, fn) => { const x = mk('button', 'more'); x.innerHTML = I.dots; x.setAttribute('aria-label', 'Opciones de ' + label); x.onclick = fn; return x; };
  for (const d of kidsOf(here)) {
    const its = list.filter(b => inDir(b, d.id)), subs = kidsOf(d.id).length, e = mk('div', 'tile dir'), o = mk('button', 'open'), f = mk('span', 'folder'); e.dataset.dir = d.id; if (d.color) f.style.setProperty('--fc', d.color); e.dataset.pin = d.pin ? 1 : '';
    for (const b of its.slice(0, 3)) { const p = await first(b); if (p) f.append(thumb(p, true)); }
    if (d.pin) { const i = mk('i', 'pinned'); i.innerHTML = I.pin; i.title = 'Fijada'; f.append(i); }
    o.append(f, mk('strong', '', d.name), mk('small', '', [subs && many(subs, 'carpeta'), (its.length || !subs) && many(its.length, 'pizarra')].filter(Boolean).join(', '))); o.onclick = () => enter(d.id);
    e.append(o, more(d.name, () => dirMenu(d))); els.push(e);
  }
  const nd = els.length;
  for (const b of list) {
    if (!inDir(b, here)) continue; const p = await first(b); if (!p) continue;
    const d = mk('div', 'tile board'), o = mk('button', 'open'); d.dataset.id = b.id; o.onclick = () => openBoard(b.id);
    o.append(thumb(p, true), mk('strong', '', b.name || 'Sin nombre'), mk('small', '', many(b.pageIds.length, 'hoja') + ', ' + new Date(b.updated).toLocaleDateString('es', { day: 'numeric', month: 'short' })));
    d.append(o, more(b.name || 'pizarra', () => boardMenu(b))); els.push(d);
  }
  if (board || home.run !== run) return;
  const path = []; for (let id = here; id; id = (dirOf(id) || {}).up) path.unshift(id);
  $('crumbs').replaceChildren(...(here ? ['', ...path].flatMap((id, i, a) => { const b = mk(id === here ? 'span' : 'button', 'crumb', nameOf(id)); if (id !== here) { b.dataset.crumb = id; b.onclick = () => enter(id); } return i ? [mk('i', '', '›'), b] : [b]; }) : [])); $('crumbs').hidden = !here; $('title').textContent = nameOf(here);
  $('dirs').replaceChildren(...els.slice(0, nd)); $('dirs').hidden = !nd; $('boards').replaceChildren(...els.slice(nd)); $('emptyDir').hidden = !here || !!els.length;
  if (!Store.persistent()) $('where').textContent = 'Este navegador no deja guardar: descarga el PDF antes de cerrar.';
}
// La app toma el color de la carpeta en la que se está: fondo oscurecido (para que se lea el blanco), botones aclarados y barras apenas teñidas.
const FC = '#e2b64f', rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), blend = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k)), lum = c => { const [x, y, z] = c.map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * x + .7152 * y + .0722 * z; };
function tint(id) {
  const d = dirOf(id), st = document.documentElement.style, meta = document.querySelector('meta[name=theme-color]'); if (tint.on === (d ? d.color || FC : '')) return; tint.on = d ? d.color || FC : '';
  if (!d) { for (const k of ['board', 'board2', 'chalk', 'bar']) st.removeProperty('--' + k); meta.content = '#2b6350'; return; }
  const c = rgb(d.color || FC), K = [0, 0, 0], W = [255, 255, 255], css = q => `rgb(${q})`; let k = 0; while (1.05 / (lum(blend(c, K, k)) + .05) < 6.3) k += .02; // contraste con el texto blanco
  let l = .25; while ((lum(blend(c, W, l)) + .05) / .063 < 7 && l < .95) l += .03; const dark = Math.min(.94, k + (1 - k) * .4), b = blend(c, K, k);
  st.setProperty('--board', `light-dark(${css(b)},${css(blend(c, K, dark))})`); st.setProperty('--board2', `light-dark(${css(blend(b, K, .18))},${css(blend(c, K, Math.min(.96, dark + .06)))})`); st.setProperty('--chalk', css(blend(c, W, l))); st.setProperty('--bar', `light-dark(${css(blend(c, W, .9))},${css(blend([29, 36, 34], c, .1))})`);
  meta.content = '#' + b.map(v => v.toString(16).padStart(2, '0')).join('');
}
function enter(id) { here = id; $('home').scrollTop = 0; return home(); }
// Menú de opciones: [texto, función, clase, sangría, dibujo]
function menu(title, acts) {
  const d = $('menu'); d.replaceChildren(mk('h2', '', title), ...acts.filter(Boolean).map(([t, fn, cls, pad, pic]) => { const b = mk('button', cls || '', t); if (pic) b.prepend(pic); if (pad) b.style.paddingLeft = 14 + pad * 20 + 'px'; b.disabled = !fn; b.onclick = () => { d.close(); fn(); }; return b; }), Object.assign(mk('button', 'no', 'Cancelar'), { onclick: () => d.close() })); d.showModal();
}
function askName(title, value, ok, fn) {
  const d = $('menu'), f = mk('form'), i = mk('input'), b = mk('button', 'go', ok); i.value = value; i.maxLength = 60; i.setAttribute('aria-label', 'Nombre de la carpeta'); f.append(i, b);
  f.onsubmit = e => { e.preventDefault(); const v = i.value.trim(); if (!v) return i.focus(); d.close(); fn(v); }; d.replaceChildren(mk('h2', '', title), f, Object.assign(mk('button', 'no', 'Cancelar'), { onclick: () => d.close() })); d.showModal(); i.focus(); i.select();
}
const newDir = (up, then) => askName('Nueva carpeta', 'Carpeta', 'Crear', async name => { const id = uid(); keep(); await putDirs([...dirs, { id, name, up, color: (dirOf(up) || {}).color }]); then ? then(id) : home(); });
const boardMenu = b => menu(b.name || 'Sin nombre', [['Mover a una carpeta', () => pickDir(b.name || 'Sin nombre', b.folder || '', [], to => moveBoard(b.id, to))], ['Borrar', () => delBoard(b), 'bad']]);
const DIRC = [['Amarillo', '#e2b64f'], ['Naranja', '#ec8a3c'], ['Rojo', '#dc5650'], ['Rosa', '#e88bb3'], ['Morado', '#9a78d6'], ['Azul', '#4f8fe0'], ['Turquesa', '#3fb3b0'], ['Verde', '#79b84c'], ['Gris', '#a9b0ad']];
function dirColor(d) { // se ve al momento en la carpeta y en el propio menú
  const now = d.color || DIRC[0][1], set = async color => { $('menu').close(); await putDirs(dirs.map(x => x.id === d.id ? { ...x, color } : x)); home(); };
  menu(`Color de «${d.name}»`, []); const g = mk('div', 'dirc');
  for (const [n, c] of DIRC) { const b = mk('button'); b.style.background = c; b.title = n; b.setAttribute('aria-label', n); b.setAttribute('aria-pressed', c === now); b.onclick = () => set(c); g.append(b); }
  const l = mk('label'), i = mk('input'); l.title = 'Otro color'; i.type = 'color'; i.value = now; i.setAttribute('aria-label', 'Otro color'); if (!DIRC.some(x => x[1] === now)) l.className = 'on'; i.onchange = () => set(i.value); l.append(i); g.append(l); $('menu').querySelector('h2').after(g);
}
const dirMenu = d => menu(d.name, [
  [d.pin ? 'Dejar de fijar' : 'Fijar al principio', async () => { await putDirs(dirs.map(x => x.id === d.id ? { ...x, pin: !d.pin } : x)); home(); }],
  ['Cambiar color', () => dirColor(d)],
  ['Cambiar nombre', () => askName('Cambiar nombre', d.name, 'Guardar', async name => { await putDirs(dirs.map(x => x.id === d.id ? { ...x, name } : x)); home(); })],
  ['Mover a otra carpeta', () => pickDir(d.name, d.up || '', below(d.id), to => moveDir(d.id, to))], ['Quitar carpeta', () => delDir(d), 'bad']]);
function pickDir(name, now, not, fn) {
  const rows = [], walk = (id, n) => { if (not.includes(id)) return; rows.push([id ? nameOf(id) : 'Fuera de las carpetas', id === now ? null : () => fn(id), '', n]); for (const k of kidsOf(id)) walk(k.id, n + 1); };
  walk('', 0); menu(`Mover «${name}»`, [...rows, ['+ Nueva carpeta', () => newDir(here, fn), 'plus']]);
}
const went = (what, to, undo) => toast(to ? `${what} en «${nameOf(to)}»` : `${what} fuera de las carpetas`, 'Deshacer', undo);
async function moveBoard(id, to) { const b = await Store.get('boards', id); if (!b) return; await Store.put('boards', { ...b, folder: to }); await home(); went('Pizarra guardada', to, async () => { const c = await Store.get('boards', id); if (c) await Store.put('boards', { ...c, folder: b.folder || '' }); if (!board) home(); }); }
async function moveDir(id, to, next, after) { // dentro de otra, o al lado de next para ordenar
  const was = dirs, d = { ...dirOf(id), up: to }, l = dirs.filter(x => x.id !== id); if (to && below(id).includes(to)) return; const k = next ? l.findIndex(x => x.id === next) + (after ? 1 : 0) : l.length; l.splice(k, 0, d); await putDirs(l); await home();
  if (!next) went('Carpeta guardada', to, async () => { await putDirs(was); if (!board) home(); });
}
async function delDir(d) { // lo que lleva dentro sube un nivel: aquí no se borra ninguna pizarra
  const was = dirs, up = d.up || '', its = (await Store.all('boards')).filter(b => b.folder === d.id), put = async f => { for (const { id } of its) { const b = await Store.get('boards', id); if (b) await Store.put('boards', { ...b, folder: f }); } };
  await put(up); await putDirs(dirs.filter(x => x.id !== d.id).map(x => x.up === d.id ? { ...x, up } : x)); await home(); toast('Carpeta quitada. Sus pizarras siguen aquí', 'Deshacer', async () => { await putDirs(was); await put(d.id); if (!board) home(); });
}
$('addDir').onclick = () => newDir(here);
// Arrastrar en el inicio: una pizarra o carpeta sobre una carpeta (o sobre el camino de arriba) entra en ella; una carpeta entre otras dos, se ordena.
{
  const box = $('home'); let d = null;
  const start = () => { if (!d) return; d.on = true; d.el.classList.add('drag'); try { box.setPointerCapture(d.id); } catch {} if (navigator.vibrate) navigator.vibrate(12);
    d.auto = setInterval(() => { const y = d.p[1], q = box.getBoundingClientRect(); box.scrollTop += y < q.top + 50 ? -9 : y > q.bottom - 50 ? 9 : 0; place(); }, 16); place(); };
  const mark = (el, how) => { if (d.at && (d.at.el !== el || d.at.how !== how)) d.at.el.classList.remove('in', 'pre', 'post'); d.at = el && { el, how }; if (el) el.classList.add(how); };
  const place = () => {
    const [x, y] = d.p; d.el.style.transform = `translate(${x - d.x}px,${y - d.y + box.scrollTop - d.top}px) scale(.94)`;
    const e = document.elementFromPoint(x, y), t = e && e.closest('.dir, [data-crumb]'); if (!t || t === d.el) return mark(null);
    let how = 'in'; if (d.el.dataset.dir && t.dataset.dir && t.dataset.pin === d.el.dataset.pin) { const q = t.getBoundingClientRect(), f = (x - q.left) / q.width; how = f < .28 ? 'pre' : f > .72 ? 'post' : 'in'; } mark(t, how); };
  const stop = e => { e.stopPropagation(); e.preventDefault(); };
  const end = ok => {
    if (!d) return; clearTimeout(d.t); clearInterval(d.auto); const { on, el, at } = d; if (on) mark(null); d = null; if (!on) return; el.classList.remove('drag'); el.style.transform = ''; addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => removeEventListener('click', stop, true), 50);
    if (!ok || !at) return; const to = at.el.dataset.dir ?? at.el.dataset.crumb; if (el.dataset.id) moveBoard(el.dataset.id, to); else if (at.how === 'in') moveDir(el.dataset.dir, to); else moveDir(el.dataset.dir, here, to, at.how === 'post');
  };
  box.addEventListener('pointerdown', e => { const el = e.target.closest('.tile'); if (!el || d || e.button > 0 || e.target.closest('.more')) return; d = { el, id: e.pointerId, x: e.clientX, y: e.clientY, p: [e.clientX, e.clientY], top: box.scrollTop, touch: e.pointerType === 'touch' }; if (d.touch) d.t = setTimeout(start, 320); });
  box.addEventListener('pointermove', e => { if (!d || e.pointerId !== d.id) return; d.p = [e.clientX, e.clientY]; if (d.on) return place(); if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8) { if (d.touch) { clearTimeout(d.t); d = null; } else start(); } });
  box.addEventListener('pointerup', e => { if (d && e.pointerId === d.id) end(true); }); box.addEventListener('pointercancel', e => { if (d && e.pointerId === d.id) end(false); });
  box.addEventListener('touchmove', e => { if (d && d.on) e.preventDefault(); }, { passive: false }); box.addEventListener('contextmenu', e => { if (e.target.closest('.tile')) e.preventDefault(); }); box.addEventListener('dragstart', e => e.preventDefault());
}
function delBoard(b) {
  const d = $('ask'); d.querySelector('p').textContent = `¿Borrar «${b.name || 'Sin nombre'}»? No se puede recuperar.`; d.returnValue = ''; d.showModal();
  d.querySelector('div').onclick = async e => {
    const v = e.target.value; if (!v) return; d.close(); if (v !== 'yes') return;
    await Store.del('boards', b.id); await Store.del('pages', fileKey(b.id)); await Store.del('pages', 'pdf:' + b.id); files.delete(b.id); for (const i of b.pageIds) await Store.del('pages', i);
    for (const a of await Store.all('assets')) if (a.board === b.id) await Store.del('assets', a.id);
    home();
  };
}
async function create(name, ps, id = uid()) { ps = ps.map(withLayers); const b = { id, name, folder: here, pageIds: ps.map(p => p.id), updated: Date.now() }; // en la carpeta que esté abierta
  for (const p of ps) await Store.put('pages', p); await Store.put('boards', b); return b.id; }
const keep = () => { try { navigator.storage.persist().catch(() => {}); } catch {} }; // pedir al navegador que no borre las pizarras
$('new').onclick = e => { const b = e.target.closest('button'); if (b && b.dataset.new === 'doc') askDoc(false); else if (b) pick(b.dataset.new, null, async (o, bg, g) => { keep(); await openBoard(await create('Mi pizarra', [{ ...newPage(o), bg, g }])); }); };
$('back').onclick = home; $('undo').onclick = () => travel(undo, redo); $('redo').onclick = () => travel(redo, undo);
$('name').oninput = e => { board = { ...board, name: e.target.value }; queueSave(); drawTabs(); };
$('name').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };

function example() { // primera vez: una muestra de lo que hay
  const wave = (tool, y, color, size, amp = 16) => { const pts = []; for (let i = 0; i <= 90; i++) { const t = i / 90; pts.push(300 + t * 400, y + Math.sin(t * 15) * amp, .5 + .42 * Math.sin(t * 15 + 1.2)); } return { id: uid(), t: 's', tool, color, size, pts }; };
  const tx = (x, y, text, size, font = 'normal', color = BLACK, w = 640) => ({ id: uid(), t: 't', x, y, w, text, size, color, font });
  const a = { ...newPage('p'), bg: 'grid', items: [
    { id: uid(), t: 's', tool: 'hl', color: HL[0][0], size: 46, pts: [88, 128, .5, 200, 126, .5, 420, 129, .5] },
    tx(90, 82, 'Hoja de prueba', 60, 'hand'), tx(90, 170, 'Ejemplo: dibuja encima o bórralo.', 20),
    tx(90, 285, 'Boli', 26), wave('pen', 302, '#1f56d8', 3), tx(90, 405, 'Pincel', 26), wave('brush', 422, '#e0302b', 26), tx(90, 525, 'Rotulador', 26), wave('marker', 542, '#1d9a4b', 13),
    tx(90, 645, 'Lápiz', 26), wave('pencil', 662, BLACK, 7), tx(90, 765, 'Subrayador', 26), wave('hl', 782, HL[3][0], 32, 0)] };
  const b = { ...newPage('l'), paper: 'green', items: [tx(90, 80, 'También en horizontal', 64, 'hand', WHITE, 900), tx(90, 180, 'Cambia el fondo de cada hoja con el botón de arriba.', 22, 'normal', WHITE, 800)] };
  return create('Ejemplo', [a, b]);
}

/* ---------- Arranque ---------- */
for (const [id, i] of [['back', 'back'], ['undo', 'undo'], ['redo', 'redo'], ['save', 'disk'], ['layerBtn', 'layers'], ['sheetBtn', 'sheet'], ['splitBtn', 'two'], ['oMin', 'min'], ['oClose', 'x'], ['pagesFold', 'back'], ['pagesTab', 'next'], ['prev', 'back'], ['next', 'next'], ['plus', 'plus'], ['fit', 'fit']]) $(id).innerHTML = I[i];
$('oNum').append('', mk('i')); $('oNum').lastChild.innerHTML = I.fold; $('addDir').innerHTML = I.dir + 'Nueva carpeta'; $('addLayer').innerHTML = I.plus + 'Nueva capa';
$('pdf').insertAdjacentHTML('afterbegin', I.down);
const start = async () => {
  let first = false; try { first = !localStorage.getItem('pizarra:seen'); localStorage.setItem('pizarra:seen', '1'); } catch { first = true; }
  if (first && !(await Store.all('boards')).length) await example();
  home();
};
start();
}
