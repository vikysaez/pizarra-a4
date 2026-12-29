// Cubo: busca la zona cerrada alrededor de un punto y la devuelve como contornos (paths, en unidades de página).
// img = ImageData de la hoja sin trama ni texto, a "scale" píxeles por unidad. Cierra huecos pequeños del dibujo.
const Bucket = (() => {
  function flood(free, W, H, seed) {
    const m = new Uint8Array(W * H), st = [seed]; let edge = false; m[seed] = 1;
    while (st.length) {
      const p = st.pop(), x = p % W; if (x === 0 || x === W - 1 || p < W || p >= W * (H - 1)) edge = true;
      if (x > 0 && free[p - 1] && !m[p - 1]) { m[p - 1] = 1; st.push(p - 1); } if (x < W - 1 && free[p + 1] && !m[p + 1]) { m[p + 1] = 1; st.push(p + 1); }
      if (p >= W && free[p - W] && !m[p - W]) { m[p - W] = 1; st.push(p - W); } if (p < W * (H - 1) && free[p + W] && !m[p + W]) { m[p + W] = 1; st.push(p + W); }
    }
    return { m, edge };
  }
  function grow(m, W, H, n, free) { // ensancha n píxeles, solo por donde free lo permite (si se da)
    let front = []; for (let p = 0; p < m.length; p++) if (m[p]) front.push(p);
    for (let k = 0; k < n; k++) {
      const next = [];
      for (const p of front) { const x = p % W; for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p - W, p + W]) if (q >= 0 && q < W * H && !m[q] && (!free || free[q])) { m[q] = 1; next.push(q); } }
      front = next;
    }
    return m;
  }
  function trace(m, W, H) { // contornos exteriores e interiores
    const on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && m[y * W + x], V = W + 1, from = new Map(), loops = [];
    const add = (a, b) => { const l = from.get(a); l ? l.push(b) : from.set(a, [b]); };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m[y * W + x]) {
      const a = y * V + x; if (!on(x, y - 1)) add(a, a + 1); if (!on(x + 1, y)) add(a + 1, a + 1 + V); if (!on(x, y + 1)) add(a + 1 + V, a + V); if (!on(x - 1, y)) add(a + V, a);
    }
    for (const [s, l] of from) while (l.length) { const P = []; let p = s; do { P.push([p % V, Math.floor(p / V)]); p = from.get(p).pop(); } while (p !== s); loops.push(P); }
    return loops;
  }
  function simplify(P, eps) {
    const n = P.length, keep = new Uint8Array(n + 1), at = i => P[i % n]; let far = 0;
    for (let i = 1; i < n; i++) if (Math.hypot(P[i][0] - P[0][0], P[i][1] - P[0][1]) > Math.hypot(P[far][0] - P[0][0], P[far][1] - P[0][1])) far = i;
    keep[0] = keep[far] = 1; const st = [[0, far], [far, n]];
    while (st.length) {
      const [i, j] = st.pop(), a = at(i), b = at(j), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; let d = eps, k = 0;
      for (let q = i + 1; q < j; q++) { const e = Math.abs((at(q)[0] - a[0]) * dy - (at(q)[1] - a[1]) * dx) / L; if (e > d) { d = e; k = q; } }
      if (k) { keep[k] = 1; st.push([i, k], [k, j]); }
    }
    return P.filter((_, i) => keep[i]);
  }
  // ¿Se parece un color al tocado? En fotos (shade) también valen sus tonos más claros y más oscuros.
  function like(R, G, B, shade) {
    const hsv = (r, g, b) => { const M = Math.max(r, g, b), d = M - Math.min(r, g, b); return [!d ? 0 : M === r ? 60 * (g - b) / d : M === g ? 120 + 60 * (b - r) / d : 240 + 60 * (r - g) / d, M ? d / M : 0, M]; };
    const [H, S, V] = hsv(R, G, B), tone = shade && S > .35 && V > 60;
    return (r, g, b) => {
      if (Math.max(Math.abs(r - R), Math.abs(g - G), Math.abs(b - B)) < 60) return true; if (!tone) return false;
      const [h, s, v] = hsv(r, g, b), d = Math.abs(h - H) % 360; return v > 40 && s > .3 && Math.abs(s - S) < .4 && Math.min(d, 360 - d) < 16;
    };
  }
  function region(img, scale, x, y, photo) {
    const { data: D, width: W, height: H } = img, sx = Math.floor(x * scale), sy = Math.floor(y * scale); if (sx < 0 || sy < 0 || sx >= W || sy >= H) return null;
    const seed = sy * W + sx, s = seed * 4, same = like(D[s], D[s + 1], D[s + 2], photo), free = new Uint8Array(W * H);
    for (let p = 0, i = 0; p < free.length; p++, i += 4) free[p] = same(D[i], D[i + 1], D[i + 2]) ? 1 : 0;
    let { m, edge } = flood(free, W, H, seed);
    if (edge && !photo) for (const gap of [2, 4, 7]) { // se escapa hasta el borde: probar a tapar huecos del contorno
      const r = Math.round(gap * scale), wall = new Uint8Array(W * H); for (let p = 0; p < wall.length; p++) wall[p] = free[p] ? 0 : 1;
      grow(wall, W, H, r); if (wall[seed]) break; const open = new Uint8Array(W * H); for (let p = 0; p < open.length; p++) open[p] = wall[p] ? 0 : 1;
      const t = flood(open, W, H, seed); if (!t.edge) { m = grow(t.m, W, H, r, free); break; }
    }
    grow(m, W, H, 1); // un pelín por debajo de la línea, para que no quede borde blanco
    return outline(m, W, H, scale);
  }
  function outline(m, W, H, scale, ox = 0, oy = 0) {
    const paths = trace(m, W, H).filter(P => P.length > 8).map(P => simplify(P, .8)).filter(P => P.length > 2).map(P => P.flatMap(p => [Math.round((p[0] / scale + ox) * 10) / 10, Math.round((p[1] / scale + oy) * 10) / 10]));
    return paths.length ? paths : null;
  }
  // Quita una zona a un relleno. img = el relleno ya sin esa zona. Devuelve lo que queda, o null si solo quedan bordes finos.
  function rest(img, scale) {
    const { data: D, width: W, height: H } = img, m = new Uint8Array(W * H), out = new Uint8Array(W * H); let any = false;
    for (let p = 0; p < m.length; p++) { m[p] = D[p * 4 + 3] > 127 ? 1 : 0; out[p] = 1 - m[p]; }
    grow(out, W, H, 5); for (let p = 0; p < m.length && !any; p++) if (!out[p]) any = true;
    return any ? outline(m, W, H, scale) : null;
  }
  // Borrar: la mancha de color unida al punto (píxel x, y) en imgs, que son lo pintado sobre transparente. imgs[1], si está, es solo la tinta.
  function blob(imgs, x, y, photo) {
    const { width: W, height: H } = imgs[0], seed = y * W + x, top = imgs.findLast(i => i.data[seed * 4 + 3] > 100); if (!top) return null;
    const T = top.data, same = like(T[seed * 4], T[seed * 4 + 1], T[seed * 4 + 2], photo), free = new Uint8Array(W * H);
    for (const { data: D } of imgs) for (let p = 0, i = 0; p < free.length; p++, i += 4) if (!free[p] && D[i + 3] > 40 && same(D[i], D[i + 1], D[i + 2])) free[p] = 1;
    const { m } = flood(free, W, H, seed); let a = W, b = H, c = 0, d = 0; for (let p = 0; p < m.length; p++) if (m[p]) { const X = p % W, Y = (p - X) / W; if (X < a) a = X; if (X > c) c = X; if (Y < b) b = Y; if (Y > d) d = Y; }
    return { m, W, same, box: [a, b, c + 1, d + 1] };
  }
  // Lo que esa mancha le quita a un elemento. img = el elemento solo, en la ventana que empieza en el píxel (ox, oy).
  // null: nada. { all: true }: entero. { paths }: esos trozos. n = píxeles que se ensancha, thin = grosor de los bordes sueltos que ya no cuentan.
  function bite(z, img, ox, oy, scale, n, thin) {
    const { data: D, width: W, height: H } = img, m = new Uint8Array(W * H); let any = false;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const p = y * W + x, i = p * 4; if (z.m[(y + oy) * z.W + x + ox] && D[i + 3] > 40 && z.same(D[i], D[i + 1], D[i + 2])) any = !!(m[p] = 1); }
    if (!any) return null; grow(m, W, H, n); const out = m.slice(); for (let p = 0; p < out.length; p++) if (D[p * 4 + 3] < 100) out[p] = 1;
    if (thin) grow(out, W, H, thin); let left = 0; for (const v of out) if (!v) left++;
    if (left < 4) return { all: true }; const paths = outline(m, W, H, scale, ox / scale, oy / scale); return paths && { paths };
  }
  return { region, rest, blob, bite };
})();
