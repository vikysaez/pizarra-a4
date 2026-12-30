// Dibujo de las hojas. Todo se mide en unidades de página: un A4 a 96 ppp (794 x 1123).
// Dentro de cada capa, de abajo arriba: fotos, rellenos, subrayador, tinta, texto.
const Ink = (() => {
  const A4 = [794, 1123];
  const sizeOf = p => p.o === 'l' ? { w: A4[1], h: A4[0] } : { w: A4[0], h: A4[1] };

  const MM = 96 / 25.4, GRID = 30; // unidades por milímetro; separación de cuadros, líneas y puntos si la hoja no dice otra

  const PAPERS = {
    white: { name: 'Blanco', bg: '#ffffff', line: '#c3d3e2' },
    cream: { name: 'Crema', bg: '#fdf4dc', line: '#dccfa8' },
    green: { name: 'Pizarra verde', bg: '#23513f', line: '#55826f', dark: true },
    black: { name: 'Pizarra negra', bg: '#24272b', line: '#5f656d', dark: true }
  };
  const FONTS = {
    normal: { name: 'Normal', css: 'Lexend, system-ui, sans-serif' },
    hand: { name: 'A mano', css: 'Caveat, "Segoe Print", cursive' },
    serif: { name: 'Libro', css: 'Lora, Georgia, serif' }
  };
  const TOOLS = {
    pen: { name: 'Boli', min: 1, max: 40, size: 2.5 },
    brush: { name: 'Pincel', min: 4, max: 250, size: 16 },
    marker: { name: 'Rotulador', min: 4, max: 200, size: 10 },
    pencil: { name: 'Lápiz', min: 1, max: 80, size: 4 },
    hl: { name: 'Subrayador', min: 10, max: 200, size: 26 },
    eraser: { name: 'Goma', min: 8, max: 300, size: 36 }
  };

  // Grano del lápiz: una trama fija por color, para que repintar dé siempre el mismo trazo.
  const grains = {};
  function grain(ctx, color) {
    if (!grains[color]) {
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const g = c.getContext('2d'); g.fillStyle = color;
      let s = 7;
      for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
        s = (s * 1103515245 + 12345) & 0x7fffffff;
        if ((s >> 16) % 100 < 58) g.fillRect(x, y, 1, 1);
      }
      grains[color] = c;
    }
    const p = ctx.createPattern(grains[color], 'repeat');
    p.setTransform(new DOMMatrix().scale(.55));
    return p;
  }

  function widthAt(s, p) {
    if (s.tool === 'pen') return s.size * (.8 + .4 * p);
    if (s.tool === 'brush') return Math.max(.6, s.size * (.08 + 1.35 * p * p + .3 * p));
    if (s.tool === 'pencil') return s.size * (.6 + .8 * p);
    return s.size;
  }

  // Pinta el tramo i. Se usa igual al dibujar en directo y al repintar.
  // s.pts = [x, y, presión, x, y, presión, ...]
  function segment(ctx, s, i, last) {
    const P = s.pts, at = k => { k = Math.max(0, k) * 3; return [P[k], P[k + 1], P[k + 2]]; };
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    const c = at(i - 1), b = at(i);
    const er = s.tool === 'eraser', from = er || i < 2 ? c : mid(at(i - 2), c), to = er || last ? b : mid(c, b); // la goma llega siempre hasta el puntero, para que coincida con su borde
    ctx.save();
    if (s.tool === 'eraser') ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.strokeStyle = ctx.fillStyle = s.tool === 'pencil' ? grain(ctx, s.color) : s.tool === 'eraser' ? '#000' : s.color;
    const len = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const n = Math.max(1, Math.min(40, Math.ceil(len / 2.5)));
    let q = from;
    for (let k = 1; k <= n; k++) {
      const t = k / n, u = 1 - t;
      const r = [0, 1, 2].map(d => u * u * from[d] + 2 * u * t * c[d] + t * t * to[d]);
      if (s.tool === 'hl') {
        const nx = s.size * .13, ny = -s.size * .5; // punta biselada
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(q[0] - nx, q[1] - ny); ctx.lineTo(q[0] + nx, q[1] + ny);
        ctx.lineTo(r[0] + nx, r[1] + ny); ctx.lineTo(r[0] - nx, r[1] - ny);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      } else {
        ctx.lineWidth = widthAt(s, r[2]);
        ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.lineTo(r[0] + (r[0] === q[0] && r[1] === q[1] ? .01 : 0), r[1]); ctx.stroke();
      }
      q = r;
    }
    ctx.restore();
  }
  // K = {fill, hl, ink}: lienzos de relleno, subrayador y tinta. La goma borra en los tres.
  const targets = (s, K) => s.tool === 'hl' ? [K.hl] : s.tool === 'eraser' ? [K.fill, K.hl, K.ink] : [K.ink];
  function strokeOn(c, s) {
    const n = s.pts.length / 3;
    if (n === 1) segment(c, s, 0, true);
    for (let i = 1; i < n; i++) segment(c, s, i, false);
    if (n > 1) segment(c, s, n - 1, true);
  }
  function fillOn(c, it) {
    c.fillStyle = it.color; c.beginPath();
    for (const P of it.paths) { c.moveTo(P[0], P[1]); for (let i = 2; i < P.length; i += 2) c.lineTo(P[i], P[i + 1]); c.closePath(); }
    c.fill('evenodd');
  }
  // Fotos de cada tablero, ya descodificadas. Las que llevan e: true (documentos y trozos cortados) van en la capa de relleno: se pueden borrar con la goma.
  const pics = new Map();
  let scratch;
  function drawOn(c, it) {
    const draw = it.t === 'f' ? fillOn : it.t === 'i' ? photoOn : it.t === 't' ? text : strokeOn; if (!it.cut && !it.clip) return draw(c, it);
    scratch ||= document.createElement('canvas').getContext('2d'); // lleva trozos borrados: se recorta aparte
    const T = c.getTransform(), b = Pick.box(it), m = it.t === 's' ? it.size : it.t === 't' ? it.size / 2 : 2, x = Math.max(0, Math.floor((b.x - m) * T.a + T.e)), y = Math.max(0, Math.floor((b.y - m) * T.d + T.f)), w = Math.min(c.canvas.width, Math.ceil((b.x + b.w + m) * T.a + T.e)) - x, h = Math.min(c.canvas.height, Math.ceil((b.y + b.h + m) * T.d + T.f)) - y;
    if (w < 1 || h < 1) return; scratch.canvas.width = w; scratch.canvas.height = h; scratch.setTransform(T.a, 0, 0, T.d, T.e - x, T.f - y); draw(scratch, it); // solo el trozo que ocupa
    for (const e of it.cut || []) strokeOn(scratch, { ...e, tool: 'eraser' });
    for (const k of it.clip || []) { scratch.globalCompositeOperation = k.out ? 'destination-out' : 'destination-in'; fillOn(scratch, { color: '#000', paths: k.paths || [k.poly] }); } // cortado con el boli de seleccionar o con el cubo de borrar
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(scratch.canvas, x, y); c.restore();
  }
  const photoOn = (c, it) => photo(c, it, pics.get(it.asset));
  const stroke = (it, K) => { for (const c of it.t !== 's' ? [K.fill] : targets(it, K)) drawOn(c, it); };

  function paper(ctx, page) {
    const { w, h } = sizeOf(page), P = PAPERS[page.paper] || PAPERS.white, g = page.g || GRID;
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = ctx.fillStyle = P.line; ctx.lineWidth = 1;
    ctx.beginPath();
    if (page.bg === 'lines' || page.bg === 'grid') for (let y = g * 2; y < h - 10; y += g) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
    if (page.bg === 'grid') { ctx.moveTo(0, g); ctx.lineTo(w, g); for (let x = g; x < w; x += g) { ctx.moveTo(x, 0); ctx.lineTo(x, h); } }
    ctx.stroke();
    if (page.bg === 'dots') for (let y = g; y < h; y += g) for (let x = g; x < w; x += g) { ctx.beginPath(); ctx.arc(x, y, 1.6, 0, 7); ctx.fill(); }
  }

  function photo(ctx, it, bmp) {
    if (!bmp) return;
    const odd = (it.r || 0) % 2, w = odd ? it.h : it.w, h = odd ? it.w : it.h;
    ctx.save();
    ctx.translate(it.x + it.w / 2, it.y + it.h / 2); ctx.rotate((it.r || 0) * Math.PI / 2);
    ctx.drawImage(bmp, -w / 2, -h / 2, w, h);
    ctx.restore();
  }

  const LH = 1.3;
  const mctx = document.createElement('canvas').getContext('2d');
  const fontOf = it => `${it.size}px ${(FONTS[it.font] || FONTS.normal).css}`;
  function textBox(it) {
    mctx.font = fontOf(it);
    const lines = [];
    for (const para of it.text.split('\n')) {
      let line = '';
      for (let word of para.split(/(?<=\s)/)) {
        if (line && mctx.measureText((line + word).trimEnd()).width > it.w) { lines.push(line); line = ''; }
        while (word.length > 1 && mctx.measureText(word.trimEnd()).width > it.w) { // palabra más ancha que la caja
          let k = 1; while (k < word.length && mctx.measureText(word.slice(0, k + 1)).width <= it.w) k++;
          lines.push(word.slice(0, k)); word = word.slice(k);
        }
        line += word;
      }
      lines.push(line);
    }
    return { lines, h: lines.length * it.size * LH };
  }
  function text(ctx, it) {
    const { lines } = textBox(it), lh = it.size * LH;
    ctx.font = fontOf(it); ctx.fillStyle = it.color; ctx.textBaseline = 'alphabetic';
    const m = ctx.measureText('Mg'), A = m.fontBoundingBoxAscent, D = m.fontBoundingBoxDescent;
    lines.forEach((l, i) => ctx.fillText(l, it.x, it.y + i * lh + (lh - A - D) / 2 + A));
  }

  // Capas de la hoja, de abajo arriba. Las hojas antiguas no las traen: todo cuenta como una sola.
  const layersOf = page => page.layers || [{ id: null }];
  const itemsOf = (page, layer) => page.items.filter(i => layer.id === null || i.l === layer.id);

  function drawPhotos(ctx, page, items, bitmaps) { const { w, h } = sizeOf(page); ctx.clearRect(0, 0, w, h); for (const it of items) if (it.t === 'i' && !it.e) drawOn(ctx, it); }
  const isInk = i => i.t === 's' || i.t === 'f' || i.t === 'i' && i.e;
  function drawInk(K, page, items) {
    const { w, h } = sizeOf(page); for (const k of ['fill', 'hl', 'ink']) K[k].clearRect(0, 0, w, h);
    for (const it of items) if (isInk(it)) stroke(it, K);
  }
  function drawText(ctx, page, items, skip) {
    const { w, h } = sizeOf(page); ctx.clearRect(0, 0, w, h);
    for (const it of items) if (it.t === 't' && it.id !== skip) drawOn(ctx, it);
  }
  const hlBlend = page => (PAPERS[page.paper] || {}).dark ? { op: 'source-over', alpha: .45 } : { op: 'multiply', alpha: 1 };

  const over = (to, src) => { to.save(); to.setTransform(1, 0, 0, 1, 0, 0); to.drawImage(src, 0, 0); to.restore(); }; // un lienzo sobre otro igual
  const twin = out => { const c = document.createElement('canvas'); c.width = out.canvas.width; c.height = out.canvas.height; const x = c.getContext('2d'); x.setTransform(out.getTransform()); return x; };
  function sheet(page, like) { // lienzo auxiliar del mismo tamaño que otro
    const { w, h } = sizeOf(page), c = document.createElement('canvas'); c.width = like.width; c.height = like.height;
    const x = c.getContext('2d'); x.scale(c.width / w, c.height / h); return x;
  }
  // Pinta capas enteras sobre out. Con glass (capas por encima de la activa, sobre fondo transparente) el subrayador
  // se reparte: lo que cae sobre algo de estas capas se mezcla aquí y el resto va a glass, que se multiplica con lo de abajo.
  function flatten(out, page, layers, bitmaps, glass) {
    const { w, h } = sizeOf(page), b = hlBlend(page); let K, mask;
    for (const layer of layers) {
      if (layer.hidden) continue; const items = itemsOf(page, layer); if (!items.length) continue;
      for (const it of items) if (it.t === 'i' && !it.e) drawOn(out, it);
      if (items.some(isInk)) {
        K ||= { fill: twin(out), hl: twin(out), ink: twin(out) }; drawInk(K, page, items);
        over(out, K.fill.canvas); let src = K.hl.canvas;
        if (glass && b.op === 'multiply') {
          glass.globalCompositeOperation = 'multiply'; over(glass, src); glass.globalCompositeOperation = 'source-over';
          mask ||= twin(out); mask.clearRect(0, 0, w, h); over(mask, src);
          mask.globalCompositeOperation = 'destination-in'; over(mask, out.canvas); mask.globalCompositeOperation = 'source-over'; src = mask.canvas;
        }
        out.globalCompositeOperation = b.op; out.globalAlpha = b.alpha; over(out, src);
        out.globalCompositeOperation = 'source-over'; out.globalAlpha = 1; over(out, K.ink.canvas);
      }
      for (const it of items) if (it.t === 't') drawOn(out, it);
    }
    for (const x of [K && K.fill, K && K.hl, K && K.ink, mask]) if (x) x.canvas.width = 0; // iOS libera antes la memoria así
  }

  // Hoja completa en un solo lienzo: miniaturas y PDF.
  function compose(page, scale, bitmaps, layers = layersOf(page)) {
    const { w, h } = sizeOf(page), out = sheet(page, { width: Math.round(w * scale), height: Math.round(h * scale) });
    paper(out, page); flatten(out, page, layers, bitmaps);
    return out.canvas;
  }
  // Un trozo {x, y, w, h} de la hoja, sin pintar el resto. bare: sin papel, sobre transparente.
  function piece(page, b, scale, layers = layersOf(page), bare) {
    const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); c.width = Math.ceil(b.w * scale); c.height = Math.ceil(b.h * scale); g.setTransform(scale, 0, 0, scale, -b.x * scale, -b.y * scale); if (!bare) paper(g, page);
    flatten(g, { ...page, items: page.items.filter(i => { const q = Pick.box(i), m = i.t === 's' ? i.size : 8; return Pick.meet({ x: q.x - m, y: q.y - m, w: q.w + 2 * m, h: q.h + 2 * m }, b); }) }, layers); return g;
  }
  const loadFonts = () => Promise.all(Object.values(FONTS).map(f => document.fonts.load('20px ' + f.css, 'Aáñ'))).catch(() => {});

  return { pics, MM, GRID, sizeOf, PAPERS, FONTS, TOOLS, LH, segment, targets, textBox, fontOf, paper, layersOf, itemsOf, drawPhotos, drawInk, drawText, hlBlend, stroke, drawOn, fillOn, flatten, compose, piece, loadFonts };
})();
