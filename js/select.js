// Selección con el boli de seleccionar: qué toca el trazo, dónde está y cómo se mueve o escala.
const Pick = (() => {
  const seen = new WeakMap(); // los elementos no se modifican, se sustituyen: la referencia vale de clave
  function samples(it) { // puntos repartidos por lo dibujado, a menos de 5 unidades entre sí
    if (seen.has(it)) return seen.get(it); const out = [];
    const walk = (P, n, close) => {
      for (let i = 0; i + 1 < P.length; i += n) {
        const j = i + n < P.length ? i + n : close ? 0 : i, d = Math.hypot(P[j] - P[i], P[j + 1] - P[i + 1]), k = Math.max(1, Math.ceil(d / 5));
        for (let q = 0; q < k; q++) out.push([P[i] + (P[j] - P[i]) * q / k, P[i + 1] + (P[j + 1] - P[i + 1]) * q / k]);
      }
    };
    if (it.t === 's') walk(it.pts, 3); else if (it.t === 'f') it.paths.forEach(p => walk(p, 2, true));
    else { const b = box(it); for (let i = 0; i <= 12; i++) for (let j = 0; j <= 12; j++) out.push([b.x + b.w * i / 12, b.y + b.h * j / 12]); }
    const res = it.clip ? out.filter(p => kept(it, p)) : out; seen.set(it, res); return res;
  }
  const kept = (it, p) => !it.clip || it.clip.every(k => inside(p, k.paths || [k.poly]) !== !!k.out); // ¿queda este punto tras los cortes?
  function polyBox(P) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < P.length; i += 2) { a = Math.min(a, P[i]); c = Math.max(c, P[i]); b = Math.min(b, P[i + 1]); d = Math.max(d, P[i + 1]); } return { x: a, y: b, w: c - a, h: d - b }; }
  function overlap(a, b) { const x = Math.max(a.x, b.x), y = Math.max(a.y, b.y); return { x, y, w: Math.max(1, Math.min(a.x + a.w, b.x + b.w) - x), h: Math.max(1, Math.min(a.y + a.h, b.y + b.h) - y) }; }
  const boxes = new WeakMap();
  function box(it) { let b = whole(it); for (const k of it.clip || []) if (!k.out) b = overlap(b, polyBox(k.poly)); return b; }
  function whole(it) {
    if (it.t === 'i') return { x: it.x, y: it.y, w: it.w, h: it.h };
    if (it.t === 't') return { x: it.x, y: it.y, w: it.w, h: Ink.textBox(it).h };
    if (boxes.has(it)) return boxes.get(it);
    let a = 1e9, b = 1e9, c = -1e9, d = -1e9; const m = it.t === 's' ? it.size / 2 : 0;
    for (const [x, y] of samples(it)) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }
    const r = { x: a - m, y: b - m, w: c - a + 2 * m, h: d - b + 2 * m }; boxes.set(it, r); return r;
  }
  const union = its => { const B = its.map(box), x = Math.min(...B.map(b => b.x)), y = Math.min(...B.map(b => b.y)); return { x, y, w: Math.max(...B.map(b => b.x + b.w)) - x, h: Math.max(...B.map(b => b.y + b.h)) - y }; };
  const meet = (a, b, m = 0) => a.x < b.x + b.w + m && b.x < a.x + a.w + m && a.y < b.y + b.h + m && b.y < a.y + a.h + m;
  const isInk = it => it.t === 's' && it.tool !== 'eraser' || it.t === 'f' || it.t === 'i' && it.e;

  // Gomas que pasaron después por encima de este trazo
  function erasers(items, it) { const b = box(it); return items.slice(items.indexOf(it) + 1).filter(e => e.t === 's' && e.tool === 'eraser' && meet(box(e), b)); }
  function visible(items, it) {
    const P = samples(it); if (!isInk(it)) return P;
    const E = [...erasers(items, it), ...(it.cut || [])]; if (!E.length) return P;
    return P.filter(p => !E.some(e => samples(e).some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < e.size / 2)));
  }
  function inside([x, y], polys) { // par-impar
    let c = false;
    for (const P of polys) for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > y) !== (P[j + 1] > y) && x < (P[j] - P[i]) * (y - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c;
    return c;
  }
  const inBox = ([x, y], b, m = 0) => x > b.x - m && x < b.x + b.w + m && y > b.y - m && y < b.y + b.h + m;

  // path = [[x, y], ...]. Si es un lazo, lo que queda dentro; si no, lo que toca el trazo. m = margen del dedo.
  function byPath(items, path, m, page) {
    const its = items.filter(i => i.t !== 's' || i.tool !== 'eraser'), vis = new Map(its.map(i => [i, visible(items, i)]));
    let L = 0; for (let i = 1; i < path.length; i++) L += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
    const a = path[0], b = path[path.length - 1];
    if (path.length > 6 && Math.hypot(a[0] - b[0], a[1] - b[1]) < .3 * L) {
      const poly = [path.flat()], got = its.filter(i => { const V = vis.get(i); return V.length && V.filter(p => inside(p, poly)).length >= V.length * .6; });
      if (got.length) return got;
    }
    const P = samples({ t: 's', pts: path.flatMap(p => [p[0], p[1], 0]) });
    const got = its.filter(i => touches(i, vis.get(i), P, m)), big = i => i.t === 'i' || i.t === 'f' && box(i).w * box(i).h > .8 * page.w * page.h;
    return got.some(i => !big(i)) ? got.filter(i => !big(i)) : got.slice(-1); // la foto o el fondo solo si no hay nada más
  }
  function touches(it, V, P, m) {
    const b = box(it), Q = P.filter(p => inBox(p, b, m)); if (!Q.length || !V.length) return false;
    if (it.t === 't' || it.t === 'i' && !it.e) return Q.some(p => kept(it, p));
    if (it.t !== 's') return Q.some(p => (it.t === 'i' ? inBox(p, whole(it)) : inside(p, it.paths)) && kept(it, p) && !(it.cut || []).some(e => samples(e).some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < e.size / 2)));
    const r = it.size / 2 + m; return Q.some(p => V.some(v => Math.hypot(p[0] - v[0], p[1] - v[1]) < r));
  }
  function at(items, x, y, m) { // lo de más arriba bajo el dedo: texto, trazos, rellenos y fotos
    for (const t of ['t', 's', 'f', 'i']) { const f = [...items].reverse().find(i => i.t === t && i.tool !== 'eraser' && touches(i, visible(items, i), [[x, y]], m)); if (f) return f; }
  }

  // Al mover algo que se había borrado en parte, se lleva consigo su trozo borrado.
  function carry(items, it) { const E = isInk(it) ? erasers(items, it) : []; return E.length ? { ...it, cut: [...(it.cut || []), ...E.map(e => ({ t: 's', size: e.size, pts: e.pts }))] } : it; }

  // Solo lo de dentro: elementos que el lazo toca en algún punto. Y luego, cada uno partido en lo de dentro y lo de fuera.
  const has = (it, p) => inBox(p, box(it)) && kept(it, p);
  function within(items, path) {
    const poly = [path.flat()], P = samples({ t: 's', pts: path.flatMap(p => [p[0], p[1], 0]) });
    return items.filter(i => (i.t !== 's' || i.tool !== 'eraser') && (visible(items, i).some(p => inside(p, poly)) || (i.t === 'i' || i.t === 't') && P.some(p => has(i, p)) || i.t === 'f' && P.some(p => touches(i, [p], [p], 0))));
  }
  function halves(items, it, poly, id) { // {in, out}; out es null si está entero dentro
    const V = visible(items, it), edge = it.t === 's' ? V : [...V, ...corners(box(it))];
    if (edge.every(p => inside(p, [poly]))) return { in: carry(items, it), out: null };
    const e = it.t === 'i' ? { e: true } : {}, clip = it.clip || [], c = carry(items, it);
    return { in: { ...c, ...e, id, clip: [...clip, { poly }] }, out: { ...it, ...e, clip: [...clip, { poly, out: true }] } };
  }
  const corners = b => [[b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h]];
  function turn(it) { // cuarto de vuelta de una foto, con sus cortes
    const cx = it.x + it.w / 2, cy = it.y + it.h / 2, n = { ...it, r: ((it.r || 0) + 1) % 4, w: it.h, h: it.w, x: cx - it.h / 2, y: cy - it.w / 2 };
    const rot = (P, k) => { const o = [...P]; for (let i = 0; i < P.length; i += k) { o[i] = cx - (P[i + 1] - cy); o[i + 1] = cy + (P[i] - cx); } return o; };
    if (it.cut) n.cut = it.cut.map(c => ({ ...c, pts: rot(c.pts, 3) })); if (it.clip) n.clip = it.clip.map(k => (k.paths ? { ...k, paths: k.paths.map(P => rot(P, 2)) } : { ...k, poly: rot(k.poly, 2) })); return n;
  }

  // x' = ox + (x - ox) * f + dx
  function transform(it, { ox = 0, oy = 0, f = 1, dx = 0, dy = 0 }) {
    const X = x => ox + (x - ox) * f + dx, Y = y => oy + (y - oy) * f + dy, r = v => Math.round(v * 100) / 100;
    const S = s => ({ ...s, size: s.size * f, pts: s.pts.map((v, i) => i % 3 === 0 ? r(X(v)) : i % 3 === 1 ? r(Y(v)) : v) });
    const flat = P => P.map((v, i) => r(i % 2 ? Y(v) : X(v)));
    const n = it.t === 't' ? { ...it, x: X(it.x), y: Y(it.y), w: it.w * f, size: it.size * f } : it.t === 'i' ? { ...it, x: X(it.x), y: Y(it.y), w: it.w * f, h: it.h * f } : it.t === 's' ? S(it) : { ...it, paths: it.paths.map(flat) };
    if (it.cut) n.cut = it.cut.map(S); if (it.clip) n.clip = it.clip.map(k => (k.paths ? { ...k, paths: k.paths.map(flat) } : { ...k, poly: flat(k.poly) })); return n;
  }
  return { meet, box, union, overlap, polyBox, within, halves, turn, byPath, at, carry, transform, inBox };
})();
