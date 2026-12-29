// Reconoce lo que se ha dibujado a mano y devuelve la figura perfecta:
// {kind, corners} para línea, triángulo, rectángulo y polígono; {kind, c, a, b, ang} para círculo y elipse. null si no se parece a nada.
const Shapes = (() => {
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const area = P => Math.abs(P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
  const RAD = Math.PI / 180;

  function resample(P, n) {
    let L = 0; for (let i = 1; i < P.length; i++) L += dist(P[i - 1], P[i]);
    const step = L / (n - 1), out = [P[0]]; let acc = 0, prev = P[0];
    for (let i = 1; i < P.length;) {
      const d = dist(prev, P[i]);
      if (d > 0 && acc + d >= step) { const t = (step - acc) / d; prev = [prev[0] + (P[i][0] - prev[0]) * t, prev[1] + (P[i][1] - prev[1]) * t]; out.push(prev); acc = 0; if (out.length >= n) break; }
      else { acc += d; prev = P[i++]; }
    }
    return { P: out, L };
  }
  function hull(P) {
    const s = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const half = pts => { const h = []; for (const p of pts) { while (h.length > 1 && cross(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
    return half(s).concat(half(s.reverse()));
  }
  function minRect(H) { // rectángulo de menor área que contiene la figura
    let best = null;
    H.forEach((p, i) => {
      const q = H[(i + 1) % H.length], ang = Math.atan2(q[1] - p[1], q[0] - p[0]), c = Math.cos(ang), s = Math.sin(ang);
      const u = H.map(k => k[0] * c + k[1] * s), v = H.map(k => k[1] * c - k[0] * s);
      const u0 = Math.min(...u), u1 = Math.max(...u), v0 = Math.min(...v), v1 = Math.max(...v), A = (u1 - u0) * (v1 - v0);
      if (!best || A < best.A) { const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2; best = { A, ang, w: u1 - u0, h: v1 - v0, c: [cu * c - cv * s, cu * s + cv * c] }; }
    });
    return best;
  }
  function maxTriangle(H) {
    let A = -1, T = null;
    for (let i = 0; i < H.length; i++) for (let j = i + 1; j < H.length; j++) for (let k = j + 1; k < H.length; k++) { const a = Math.abs(cross(H[i], H[j], H[k])) / 2; if (a > A) { A = a; T = [H[i], H[j], H[k]]; } }
    return { A, T };
  }
  function simplify(P, eps) {
    if (P.length < 3) return P; const a = P[0], b = P[P.length - 1], L = dist(a, b) || 1; let m = 0, at = 0;
    for (let i = 1; i < P.length - 1; i++) { const d = dist(a, b) < 1e-6 ? dist(a, P[i]) : Math.abs(cross(a, b, P[i])) / L; if (d > m) { m = d; at = i; } }
    return m <= eps ? [a, b] : simplify(P.slice(0, at + 1), eps).slice(0, -1).concat(simplify(P.slice(at), eps));
  }

  // Endereza a 0, 45 o 90 grados si casi lo está.
  function line(a, b, tol = 3.5) {
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), near = Math.round(ang / (45 * RAD)) * 45 * RAD, L = dist(a, b);
    return { kind: 'line', corners: [a, Math.abs(ang - near) < tol * RAD ? [a[0] + Math.cos(near) * L, a[1] + Math.sin(near) * L] : b] };
  }
  function box(r) {
    let { ang, w, h, c } = r; const near = Math.round(ang / (90 * RAD)) * 90 * RAD;
    if (Math.abs(ang - near) < 10 * RAD) ang = near;
    if (Math.max(w, h) / Math.min(w, h) < 1.14) w = h = (w + h) / 2;
    const u = [Math.cos(ang) * w / 2, Math.sin(ang) * w / 2], v = [-Math.sin(ang) * h / 2, Math.cos(ang) * h / 2];
    return { kind: 'rect', corners: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [c[0] + i * u[0] + j * v[0], c[1] + i * u[1] + j * v[1]]) };
  }
  function triangle(T) {
    T = T.map(p => [...p]);
    for (let i = 0; i < 3; i++) { // lado casi horizontal: base recta; y si los otros dos son parecidos, iguales
      const a = T[i], b = T[(i + 1) % 3], c = T[(i + 2) % 3], t = Math.abs((b[1] - a[1]) / ((b[0] - a[0]) || 1e-6));
      if (t > Math.tan(10 * RAD)) continue;
      a[1] = b[1] = (a[1] + b[1]) / 2; const l = dist(a, c), r = dist(b, c), w = dist(a, b);
      if (Math.max(l, r) / Math.min(l, r) < 1.14) { c[0] = (a[0] + b[0]) / 2; if (Math.max(l, r, w) / Math.min(l, r, w) < 1.16) c[1] = a[1] + Math.sign(c[1] - a[1]) * w * Math.sqrt(3) / 2; }
      break;
    }
    return { kind: 'triangle', corners: T };
  }
  function ellipse(r) {
    let a = r.w / 2, b = r.h / 2, ang = r.ang; const near = Math.round(ang / (90 * RAD)) * 90 * RAD;
    if (Math.max(a, b) / Math.min(a, b) < 1.2) a = b = (a + b) / 2; else if (Math.abs(ang - near) < 14 * RAD) ang = near;
    return { kind: a === b ? 'circle' : 'ellipse', c: r.c, a, b, ang };
  }

  function recognize(raw) {
    if (raw.length < 2) return null;
    const { P, L } = resample(raw, 72), a = P[0], b = raw[raw.length - 1], chord = dist(a, b);
    const xs = P.map(p => p[0]), ys = P.map(p => p[1]), D = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
    if (D < 18) return null;
    if (chord > .75 * D && Math.max(...P.map(p => Math.abs(cross(a, b, p)) / chord)) < .1 * chord && L < 1.35 * chord) return line(a, b);
    if (chord > .22 * L) return null;
    const H = hull(P); if (H.length < 3) return null;
    const HA = area(H), R = minRect(H), T = maxTriangle(H), full = area(P) / HA;
    if (Math.min(R.w, R.h) < .06 * D) return null;
    if (full > .82) {
      if (T.A / HA > .77) return triangle(T.T);
      if (HA / R.A > .865) return box(R);
      const c = Math.cos(R.ang), s = Math.sin(R.ang); // cuánto se aparta de una elipse
      const off = P.map(p => { const x = p[0] - R.c[0], y = p[1] - R.c[1]; return Math.abs(Math.hypot((x * c + y * s) / (R.w / 2), (y * c - x * s) / (R.h / 2)) - 1); }).reduce((m, v) => m + v, 0) / P.length;
      if (HA / R.A > .7 && off < .11) return ellipse(R);
    }
    // otra figura de lados rectos: rombo, pentágono, estrella...
    let far = 0; P.forEach((p, i) => { if (dist(p, R.c) > dist(P[far], R.c)) far = i; }); // empezar en una esquina
    const loop = P.slice(far).concat(P.slice(0, far + 1)), V = simplify(loop, D * .055).slice(0, -1);
    return V.length >= 3 && V.length <= 12 ? { kind: 'polygon', corners: V } : null;
  }

  function scale(s, f) {
    if (s.c) return { ...s, a: s.a * f, b: s.b * f };
    const c = center(s); return { ...s, corners: s.corners.map(p => [c[0] + (p[0] - c[0]) * f, c[1] + (p[1] - c[1]) * f]) };
  }
  const center = s => s.c || [0, 1].map(k => s.corners.reduce((m, p) => m + p[k], 0) / s.corners.length);

  // Puntos del trazo. Cada esquina va repetida para que el suavizado no la redondee.
  function points(s) {
    const out = [], add = (x, y) => out.push(Math.round(x * 100) / 100, Math.round(y * 100) / 100, .5);
    if (s.kind === 'line') s.corners.forEach(p => add(...p));
    else if (s.c) { const c = Math.cos(s.ang), n = Math.sin(s.ang); for (let i = 0; i <= 97; i++) { const t = i / 96 * 2 * Math.PI, x = Math.cos(t) * s.a, y = Math.sin(t) * s.b; add(s.c[0] + x * c - y * n, s.c[1] + x * n + y * c); } }
    else [...s.corners, s.corners[0]].forEach(p => { add(...p); add(...p); });
    return out;
  }
  return { recognize, points, scale, center, line };
})();
