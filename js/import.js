// Abre un PDF o un Word y devuelve una imagen por página, ya con proporción de papel: [{blob, w, h}]
const Docs = (() => {
  const LONG = 2400; // píxeles del lado largo de cada página
  const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); no({ code: 'lib' }); }; document.head.append(s); });
  async function jpeg(c) { // toDataURL y no toBlob: Chrome puede retrasar toBlob un segundo por página
    const d = c.toDataURL('image/jpeg', .9), r = { w: c.width, h: c.height }; c.width = 0; if (!d.startsWith('data:image/jpeg')) throw { code: 'page' };
    const b = atob(d.slice(d.indexOf(',') + 1)), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    await new Promise(ok => setTimeout(ok)); return { ...r, blob: new Blob([u], { type: 'image/jpeg' }) }; // y dejar que se vea el avance
  }

  async function pdf(data, step) {
    let lib; try { lib = await import(new URL('lib/pdf/pdf.min.mjs', document.baseURI)); } catch { throw { code: 'lib' }; }
    const at = p => new URL('lib/pdf/' + p, document.baseURI).href; lib.GlobalWorkerOptions.workerSrc = at('pdf.worker.min.mjs');
    let doc; try { doc = await lib.getDocument({ data, standardFontDataUrl: at('standard_fonts/'), wasmUrl: at('wasm/'), isEvalSupported: false }).promise; }
    catch (e) { throw { code: e.name === 'PasswordException' ? 'password' : 'bad' }; }
    const out = [];
    try {
      for (let i = 1; i <= doc.numPages; i++) {
        step(i, doc.numPages); const p = await doc.getPage(i), v = p.getViewport({ scale: 1 }), vp = p.getViewport({ scale: LONG / Math.max(v.width, v.height) });
        const c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
        await p.render({ canvasContext: x, canvas: c, viewport: vp }).promise; out.push(await jpeg(c)); p.cleanup();
      }
    } finally { doc.destroy(); }
    return out;
  }

  // Un Word no trae páginas hechas: se maqueta como web y se corta entre líneas al alto de la hoja.
  async function docx(data, step) {
    if (!window.JSZip) await script('lib/jszip.min.js'); if (!window.docx) await script('lib/docx-preview.min.js');
    const box = document.createElement('div'); box.style.cssText = 'position:fixed;left:-9000px;top:0;width:2000px;background:#fff;color:#000;color-scheme:light;user-select:none'; document.body.append(box);
    try {
      try { await window.docx.renderAsync(data, box, null, { inWrapper: false, className: 'docx', useBase64URL: true, renderAltChunks: false }); } catch { throw { code: 'bad' }; }
      await Promise.all([...box.querySelectorAll('img')].map(i => i.decode().catch(() => {})));
      for (const e of box.querySelectorAll('section.docx, section.docx *')) { // si falta el tipo de letra del Word (Calibri...), uno parecido
        const f = getComputedStyle(e).fontFamily; if (e.tagName === 'SECTION' || f !== getComputedStyle(e.parentElement).fontFamily) e.style.fontFamily = f + (/serif|monospace/.test(f) ? '' : /times|cambria|garamond|georgia|book|roman/i.test(f) ? ', "Times New Roman", serif' : ', Arial, sans-serif');
      }
      numbers(box);
      const cuts = []; // [sección, desde, hasta, primera]
      for (const s of box.querySelectorAll('section.docx')) {
        s.style.boxShadow = 'none'; s.style.margin = '0'; const st = getComputedStyle(s), top = s.getBoundingClientRect().top, W = s.offsetWidth, H = Math.min(parseFloat(st.minHeight) || W * 297 / 210, W * 1.6), pt = parseFloat(st.paddingTop), pb = parseFloat(st.paddingBottom), all = s.scrollHeight;
        const g = { s, W, H, pt }; if (all <= H * 1.02) { cuts.push({ ...g, a: 0, b: Math.min(all, H), first: true }); continue; }
        const R = [], add = r => r.height && R.push([r.top - top, r.bottom - top]), tw = document.createTreeWalker(s, NodeFilter.SHOW_TEXT);
        while (tw.nextNode()) if (tw.currentNode.data.trim()) { const q = document.createRange(); q.selectNodeContents(tw.currentNode); [...q.getClientRects()].forEach(add); }
        s.querySelectorAll('img,svg').forEach(e => add(e.getBoundingClientRect()));
        const end = Math.max(...R.map(r => r[1]), pt); let a = 0, first = true;
        while (a < end) {
          const room = first ? H - pb : H - pt - pb, lim = a + room; let b = lim;
          for (let again = true; again;) { again = false; for (const [t, u] of R) if (t < b - .5 && u > b + .5 && t > a + 20 && u - t < room) { b = t; again = true; } }
          if (lim >= end) b = end + 4; cuts.push({ ...g, a, b: Math.max(b, a + 40), first }); a = Math.max(b, a + 40); first = false;
        }
      }
      if (!cuts.length) throw { code: 'bad' };
      const out = [];
      for (const [i, k] of cuts.entries()) {
        step(i + 1, cuts.length); const f = LONG / Math.max(k.W, k.H), c = document.createElement('canvas'); c.width = Math.round(k.W * f); c.height = Math.round(k.H * f);
        const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
        x.setTransform(f, 0, 0, f, 0, (k.first ? 0 : k.pt * f) - k.a * f); x.beginPath(); x.rect(0, k.a, k.W, k.b - k.a); x.clip();
        paint(x, k.s, k.a, k.b); out.push(await jpeg(c));
      }
      return out;
    } finally { box.remove(); }
  }

  // La numeración y las viñetas van en ::before con contadores: se pasan a texto normal para poder pintarlas.
  function numbers(box) {
    const N = {}, set = (v, add, base) => { const t = v && v !== 'none' ? v.split(/\s+/) : []; for (let i = 0; i + 1 < t.length; i += 2) N[t[i]] = (add ? N[t[i]] || 0 : 0) + +t[i + 1]; };
    const abc = n => { let s = ''; for (; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(97 + (n - 1) % 26) + s; return s; };
    const roman = n => [[1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'], [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']].reduce((s, [v, c]) => { while (n >= v) { s += c; n -= v; } return s; }, '');
    const show = (n, k = 'decimal') => /alpha|latin/.test(k) ? (k[0] === 'u' ? abc(n).toUpperCase() : abc(n)) : /roman/.test(k) ? (k[0] === 'u' ? roman(n).toUpperCase() : roman(n)) : k === 'none' ? '' : String(n);
    const todo = [];
    for (const e of box.querySelectorAll('section.docx *')) {
      const c = getComputedStyle(e); set(c.counterReset); set(c.counterSet); set(c.counterIncrement, true); if (e.tagName !== 'P') continue;
      const b = getComputedStyle(e, '::before'); if (!b.content || b.content === 'none' || b.content === 'normal') continue;
      set(b.counterReset); set(b.counterSet); set(b.counterIncrement, true); let t = '';
      for (const m of b.content.matchAll(/"((?:[^"\\]|\\.)*)"|counter\(([^,)]+)(?:,\s*([^)]+))?\)/g)) t += m[2] ? show(N[m[2].trim()] || 0, m[3]) : m[1].replace(/\\([0-9a-f]{1,6})\s?|\\(.)/gi, (_, h, k) => h ? String.fromCodePoint(parseInt(h, 16)) : k);
      t = t.replace(/[\uf0b7\uf06c]/g, '•').replace(/[\uf0a7\uf06e]/g, '▪').replace(/\uf0d8/g, '➢').replace(/\uf0fc/g, '✓').replace(/[\ue000-\uf8ff]/g, '•'); if (!t.trim()) continue;
      const s = document.createElement('span'); s.textContent = t; for (const k of ['display', 'fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'color', 'textIndent', 'minWidth', 'width', 'marginLeft', 'marginRight', 'textAlign']) s.style[k] = b[k]; s.style.whiteSpace = 'pre'; todo.push([e, s]);
    }
    const off = document.createElement('style'); off.textContent = '.docx *{hyphens:manual!important;-webkit-hyphens:manual!important}.docx p[data-num]::before{content:none!important;display:none!important}'; box.append(off);
    for (const [e, s] of todo) { e.dataset.num = ''; e.prepend(s); }
  }
  // Pinta en el lienzo lo que el navegador ha maquetado entre las alturas a y b: fondos, bordes, imágenes y texto palabra a palabra.
  function paint(x, root, a, b) {
    const o = root.getBoundingClientRect(), clear = c => !c || c === 'transparent' || /^rgba\(.*, 0\)$/.test(c), out = r => !r.width || !r.height || r.bottom - o.top < a || r.top - o.top > b;
    for (const e of root.querySelectorAll('*')) {
      const r = e.getBoundingClientRect(); if (out(r)) continue; const c = getComputedStyle(e), X = r.left - o.left, Y = r.top - o.top; if (c.visibility === 'hidden') continue;
      if (!clear(c.backgroundColor)) { x.fillStyle = c.backgroundColor; for (const q of c.display === 'inline' ? e.getClientRects() : [r]) x.fillRect(q.left - o.left, q.top - o.top, q.width, q.height); }
      for (const [k, x1, y1, x2, y2] of [['Top', X, Y, X + r.width, Y], ['Bottom', X, Y + r.height, X + r.width, Y + r.height], ['Left', X, Y, X, Y + r.height], ['Right', X + r.width, Y, X + r.width, Y + r.height]]) {
        const w = parseFloat(c['border' + k + 'Width']), st = c['border' + k + 'Style']; if (!w || st === 'none' || st === 'hidden' || clear(c['border' + k + 'Color'])) continue;
        x.strokeStyle = c['border' + k + 'Color']; x.lineWidth = w; x.setLineDash(st === 'dashed' ? [w * 3, w * 2] : st === 'dotted' ? [w, w] : []); x.beginPath(); x.moveTo(x1, y1); x.lineTo(x2, y2); x.stroke();
      }
      if (e.tagName === 'IMG' && e.naturalWidth) try { x.drawImage(e, X, Y, r.width, r.height); } catch {}
    }
    x.setLineDash([]); x.textBaseline = 'alphabetic'; const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), q = document.createRange();
    while (tw.nextNode()) {
      const n = tw.currentNode, P = n.parentElement; if (!n.data.trim() || P.tagName === 'STYLE') continue; q.selectNodeContents(n); const all = q.getBoundingClientRect(); if (out(all)) continue;
      const c = getComputedStyle(P); if (c.visibility === 'hidden') continue; let deco = ''; for (let e = P; e && e !== root; e = e.parentElement) deco += getComputedStyle(e).textDecorationLine;
      x.font = `${c.fontStyle} ${c.fontWeight} ${c.fontSize} ${c.fontFamily}`; x.fillStyle = c.color; if ('letterSpacing' in x) x.letterSpacing = c.letterSpacing === 'normal' ? '0px' : c.letterSpacing;
      const M = x.measureText('Mg'), A = M.fontBoundingBoxAscent, D = M.fontBoundingBoxDescent, size = parseFloat(c.fontSize);
      for (const m of n.data.matchAll(/\S+/g)) {
        q.setStart(n, m.index); q.setEnd(n, m.index + m[0].length); let parts = [[m[0], q.getClientRects()[0]]];
        if (q.getClientRects().length > 1) parts = [...m[0]].map((ch, i, l) => { const at = m.index + l.slice(0, i).join('').length; q.setStart(n, at); q.setEnd(n, at + ch.length); return [ch, q.getClientRects()[0]]; }); // palabra partida en dos líneas
        for (const [t, r] of parts) {
          if (!r || out(r)) continue; const X = r.left - o.left, base = r.top - o.top + (r.height - A - D) / 2 + A;
          x.fillText(c.textTransform === 'uppercase' ? t.toUpperCase() : t, X, base); const h = Math.max(1, size / 16);
          if (deco.includes('underline')) x.fillRect(X, base + size * .12, r.width, h); if (deco.includes('line-through')) x.fillRect(X, base - size * .28, r.width, h);
        }
      }
    }
  }

  async function open(file, step = () => {}) {
    const data = await file.arrayBuffer(), b = new Uint8Array(data.slice(0, 1024)), head = String.fromCharCode(...b);
    if (head.includes('%PDF-')) return pdf(new Uint8Array(data), step);
    if (head.startsWith('PK')) return docx(data, step);
    throw { code: head.startsWith('\xD0\xCF\x11\xE0') ? 'old' : 'type' };
  }
  const say = e => ({ password: 'Ese PDF tiene contraseña. Guarda una copia sin ella y vuelve a probar.', old: 'Ese Word es de formato antiguo o tiene contraseña. Guárdalo como .docx o PDF y vuelve a probar.', type: 'Solo se pueden abrir archivos PDF y Word (.docx).', bad: 'No se puede abrir ese archivo. Puede que esté dañado.', lib: 'La primera vez hace falta internet para abrir documentos.' }[e && e.code] || 'No se ha podido abrir el documento.');
  return { open, say };
})();
