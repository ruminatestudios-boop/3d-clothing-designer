/* ---------- tops: each one is a single smooth shape (a distance field), turned into a mesh, then cut along its real seams ---------- */
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k), L = (a, b, t) => a + (b - a) * t;
  return L(L(L(hash(i, j, k), hash(i + 1, j, k), u), L(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v), L(L(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), L(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v), w) * 2 - 1;
}
const crease = (n) => 1 - Math.sqrt(n * n + 0.012) * 2; // rounded ridges, like cloth that has been pushed together

// arms hang down at the sides, the way they do on a person; W and D are half the width and depth at the chest
const TOPS = {
  tee: { hem: -1.62, W: 0.75, D: 0.4, arm: [[0.54, 0.44], [1.14, -0.34]], r: [0.35, 0.36], rib: 0, neck: 0.1 },
  sweat: { hem: -1.46, W: 0.79, D: 0.43, arm: [[0.55, 0.43], [1.17, -0.38], [1.35, -1.46]], r: [0.37, 0.3, 0.165], rib: 0.18, neck: 0.12 },
  hoodie: { hem: -1.46, W: 0.81, D: 0.44, arm: [[0.55, 0.43], [1.19, -0.38], [1.38, -1.46]], r: [0.38, 0.31, 0.17], rib: 0.18, neck: 0, hood: true },
};
/** Nearest place on the sleeve's centre line: how far along it (0 at the shoulder), the radius there, and which way it runs. */
function along(T, x, y) {
  let best = null, run = 0; const all = [];
  for (let s = 0; s < T.arm.length - 1; s++) {
    const [ax, ay] = T.arm[s], [bx, by] = T.arm[s + 1], dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy), raw = ((x - ax) * dx + (y - ay) * dy) / (len * len), last = s === T.arm.length - 2;
    const t = clamp(raw, 0, last ? 1.3 : 1), px = x - ax - dx * t, py = y - ay - dy * t, d = Math.hypot(px, py);
    if (!best || d < best.d) best = { d, at: run + len * t, r: mix(T.r[s], T.r[s + 1], Math.min(1, t)), dx: dx / len, dy: dy / len, side: (px * dy - py * dx) / len };
    all.push([Math.exp(-d * 22), run + len * t, (px * dy - py * dx) / len, mix(T.r[s], T.r[s + 1], Math.min(1, t))]);
    run += len;
  }
  if (all.length > 1) { const [A, B] = all, w = A[0] / (A[0] + B[0]); best.at = mix(B[1], A[1], w); best.side = mix(B[2], A[2], w); best.r = mix(B[3], A[3], w); }
  best.total = run; return best;
}
/** Body and sleeve before folds: the body has a chest, a waist and a curved back, and the shoulders fall away from the neck. */
function form(T, x, y, z) {
  const inRib = T.rib ? smooth(T.hem + T.rib + 0.03, T.hem + T.rib - 0.03, y) : 0, above = T.rib ? Math.exp(-((y - T.hem - T.rib - 0.16) ** 2) / 0.045) : 0;
  const chest = Math.exp(-((y - 0.28) ** 2) / 0.22), waist = Math.exp(-((y + 0.5) ** 2) / 0.3), low = smooth(-0.6, -1.5, y);
  const W = T.W - 0.03 * waist - (T.rib ? 0 : 0.02) * low + 0.015 * above - 0.075 * inRib, top = 1 - 0.42 * smooth(0.45, 1.12, y);
  const front = (T.D * (0.9 + 0.1 * chest) - 0.02 * waist + 0.05 * above - 0.06 * inRib) * top, back = (T.D * (0.88 + 0.1 * Math.exp(-((y - 0.5) ** 2) / 0.12)) - 0.075 * waist + 0.03 * low + 0.05 * above - 0.05 * inRib) * top;
  const D = mix(back, front, smooth(-0.12, 0.12, z)), e = 2.25, a = Math.pow(x / W, e - 1), b = Math.pow(Math.abs(z) / D, e - 1), r = Math.pow(a * (x / W) + b * (Math.abs(z) / D), 1 / e) || 1e-4;
  let body = (r - 1) / Math.max(0.6, Math.pow(r, 1 - e) * Math.hypot(a / W, b / D));
  body = smax(body, (y - (1.1 - 0.24 * Math.sqrt(x * x + 0.02) - 0.26 * x * x - 0.2 * z)) * 0.92, 0.26);
  const s = along(T, x, y), cuff = T.rib ? smooth(s.total - T.rib - 0.03, s.total - T.rib + 0.03, s.at) : 0, bend = T.rib ? 0.2 * smooth(0, -1.3, y) : 0.04 * smooth(0.3, -0.3, y);
  const arm = Math.hypot(s.d, (z - bend) / 0.9) * 0.93 - s.r * (1 - cuff * 0.16) * 0.93;
  return { body, arm, s, inRib, cuff };
}
/** Above zero on the sleeve, below on the body: the armhole seam down to the armpit, then whichever is closer. */
function sleeveSide(T, x, y, z) {
  const k = smooth(0.3, -0.06, y), line = Math.abs(x) - (0.77 - 0.04 * Math.exp(-((y - 0.3) ** 2) / 0.06)); if (!k) return line;
  const f = form(T, Math.abs(x), y, z); return mix(line, f.body - f.arm, k);
}
function shape(T, x0, y, z) {
  const x = Math.abs(x0), left = x0 > 0 ? 0 : 7.3, { body: bd, arm: ad, s, inRib, cuff } = form(T, x, y, z);
  let d = smin(bd, ad, 0.03 + 0.17 * smooth(-0.05, 0.4, y));
  // neck, then the hood
  if (T.hood && y > 0.4) d = smin(d, Math.max((Math.hypot(x / 0.4, z / 0.35) - 1) * 0.31, y - 1.6) + 0.3 * smooth(0.98, 0.5, y) + 0.3 * smooth(1.15, 1.55, y), 0.22);
  if (T.hood) {
    const hx = x / (0.45 + 0.03 * smooth(1.7, 1.2, y)), hy = (y - 1.62) / 0.56, hz = (z + 0.1 - 0.06 * (y - 1.6)) / 0.53, hr = Math.hypot(hx, hy, hz);
    d = smin(d, (hr - 1) * 0.5, 0.14);
  }
  // folds: soft drape on the body, pulls from the armpit, rings where the sleeve bends and bunches
  const calm = 1 - Math.max(inRib, cuff), body = smooth(-0.05, 0.05, ad - bd), sleeve = 1 - body;
  let f = 0.045 * noise(x0 * 1.7, y * 1.1, z * 1.5) * calm;
  f += body * calm * 0.085 * smooth(0.45, -0.7, y) * crease(noise(x0 * 2.5 + y * 0.8, y * 0.8 + 3, z * 1.2)) + body * calm * 0.042 * smooth(-0.1, -0.5, y) * smooth(-1.5, -1.0, y) * crease(noise(x0 * 1.9 + y * 0.8 + 6, y * 1.9 - x0 * 1.5 + 4, z * 1.6));
  const pit = Math.exp(-((x - 0.74) ** 2 + (y - 0.12) ** 2) / 0.09);
  f += calm * pit * 0.075 * crease(noise((x * 0.75 + y) * 5 + left, (x - y) * 1.3, z * 1.5));
  if (T.rib) {
    f += body * calm * 0.05 * Math.exp(-((y - T.hem - T.rib - 0.14) ** 2) / 0.02) * crease(noise(x0 * 3.2, y * 6, z * 2));
    f += sleeve * calm * (0.03 + 0.035 * smooth(s.total - 0.75, s.total - 0.3, s.at)) * crease(noise(s.at * 5.2 + left, s.side * 1.8, z * 1.9));
  } else f += sleeve * 0.055 * crease(noise(s.at * 2.2 + left, s.side * 3.4, z * 3));
  if (T.hood) f += 0.015 * smooth(1.2, 1.5, y) * crease(noise(x0 * 2 + 5, y * 2.6, z * 3.4));
  return d - f;
}
/** Turns the shape into a mesh: one point per grid cell the surface passes through, pulled exactly onto it. */
function surface(T) {
  const h = 0.03, lo = [-1.85, T.hem - 0.12, -0.8], hi = [1.85, T.hood ? 2.35 : 1.35, 0.78], n = lo.map((l, k) => Math.ceil((hi[k] - l) / h) + 1), [A, B, C] = n, F = new Float32Array(A * B * C), at = (i, j, k) => i + A * (j + B * k), sdf = (x, y, z) => shape(T, x, y, z);
  for (let k = 0; k < C; k++) for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) F[at(i, j, k)] = sdf(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
  const id = new Int32Array(A * B * C).fill(-1), p = [], nor = [], idx = [], G = 0.012;
  for (let k = 0; k < C - 1; k++) for (let j = 0; j < B - 1; j++) for (let i = 0; i < A - 1; i++) {
    let c = 0, X = 0, Y = 0, Z = 0;
    const V = (a, b, g) => F[at(i + a, j + b, k + g)], edge = (a, b, g, a2, b2, g2) => { const u = V(a, b, g), v = V(a2, b2, g2); if (u < 0 !== v < 0) { const t = u / (u - v); X += a + (a2 - a) * t; Y += b + (b2 - b) * t; Z += g + (g2 - g) * t; c++; } };
    for (let q = 0; q < 4; q++) { const s = q & 1, t = q >> 1; edge(0, s, t, 1, s, t); edge(s, 0, t, s, 1, t); edge(s, t, 0, s, t, 1); }
    if (!c) continue;
    let x = lo[0] + (i + X / c) * h, y = lo[1] + (j + Y / c) * h, z = lo[2] + (k + Z / c) * h, g;
    for (let w = 0; w < 2; w++) { g = [sdf(x + G, y, z) - sdf(x - G, y, z), sdf(x, y + G, z) - sdf(x, y - G, z), sdf(x, y, z + G) - sdf(x, y, z - G)]; const l = Math.hypot(...g) || 1, m = l / (2 * G); g = g.map((v) => v / l); if (!w) { const d = clamp(sdf(x, y, z) / Math.max(0.4, m), -h, h); x -= g[0] * d; y -= g[1] * d; z -= g[2] * d; } }
    id[at(i, j, k)] = p.length / 3; p.push(x, y, z); nor.push(...g);
  }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c); };
  for (let k = 1; k < C - 1; k++) for (let j = 1; j < B - 1; j++) for (let i = 1; i < A - 1; i++) {
    const s = F[at(i, j, k)] < 0, I = (a, b, c) => id[at(i - a, j - b, k - c)];
    if (s !== F[at(i + 1, j, k)] < 0) quad(I(0, 1, 1), I(0, 0, 1), I(0, 1, 0), I(0, 0, 0), !s);
    if (s !== F[at(i, j + 1, k)] < 0) quad(I(1, 0, 1), I(1, 0, 0), I(0, 0, 1), I(0, 0, 0), !s);
    if (s !== F[at(i, j, k + 1)] < 0) quad(I(1, 1, 0), I(0, 1, 0), I(1, 0, 0), I(0, 0, 0), !s);
  }
  return { p, n: nor, i: idx };
}
/** Cuts a mesh exactly along field = 0 and returns both sides. */
function split(m, field) {
  const count = m.p.length / 3, f = new Float32Array(count); for (let v = 0; v < count; v++) f[v] = field(m.p[v * 3], m.p[v * 3 + 1], m.p[v * 3 + 2], m.n[v * 3 + 2], m.n[v * 3], m.n[v * 3 + 1]) || 1e-7;
  const side = () => ({ p: [], n: [], i: [], map: new Map() }), yes = side(), no = side();
  const vert = (s, a, b) => {
    const key = b === undefined ? a : a < b ? a * count + b + count : b * count + a + count; let id = s.map.get(key);
    if (id === undefined) { id = s.p.length / 3; s.map.set(key, id); if (b === undefined) { for (let k = 0; k < 3; k++) { s.p.push(m.p[a * 3 + k]); s.n.push(m.n[a * 3 + k]); } } else { const t = f[a] / (f[a] - f[b]); for (let k = 0; k < 3; k++) { s.p.push(mix(m.p[a * 3 + k], m.p[b * 3 + k], t)); s.n.push(mix(m.n[a * 3 + k], m.n[b * 3 + k], t)); } } }
    return id;
  };
  for (let t = 0; t < m.i.length; t += 3) {
    const v = [m.i[t], m.i[t + 1], m.i[t + 2]], pos = v.map((k) => f[k] > 0), c = pos.filter(Boolean).length;
    if (c === 3 || c === 0) { const s = c ? yes : no; s.i.push(...v.map((k) => vert(s, k))); continue; }
    const lone = pos.indexOf(c === 1), a = v[lone], b = v[(lone + 1) % 3], d = v[(lone + 2) % 3], one = c === 1 ? yes : no, two = c === 1 ? no : yes;
    one.i.push(vert(one, a), vert(one, a, b), vert(one, a, d));
    two.i.push(vert(two, a, b), vert(two, b), vert(two, d), vert(two, a, b), vert(two, d), vert(two, a, d));
  }
  return [yes, no];
}
/** Finishes a cut piece: lifted off the cloth by `lift`, with a drawing or fabric laid on it. */
function piece(m, lift, uv) {
  const g = new THREE.BufferGeometry(), p = new Float32Array(m.p.length), t = [];
  for (let v = 0; v < m.p.length; v += 3) { for (let k = 0; k < 3; k++) p[v + k] = m.p[v + k] + m.n[v + k] * lift; t.push(...uv(m.p[v], m.p[v + 1], m.p[v + 2])); }
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(m.n, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(t, 2)); g.setIndex(m.i);
  return g;
}
function buildTop(kind) {
  const T = TOPS[kind], out = [], prints = [], weave = (x, y, z) => [(x + z * 0.8) * 5, y * 5], add = (part, m, lift, uv = weave, rib = false) => { if (m.i.length) out.push({ part, geometry: piece(m, lift, uv), rib }); };
  let M = surface(T), cut;
  const arm = (x, y) => along(T, Math.abs(x), y), side = (x, y, z) => sleeveSide(T, x, y, z);
  [M] = split(M, (x, y, z) => (y < T.hem + 0.3 && side(x, y, z) > 0 ? 1 : y - T.hem));
  const cuffAt = (x, y) => { const s = arm(x, y); return s.total - s.at; };
  [M] = split(M, (x, y, z) => (side(x, y, z) < 0 ? 1 : cuffAt(x, y)));
  if (T.hood) {
    const face = (x, y, z) => Math.max(Math.hypot(x / (0.29 - 0.1 * smooth(1.55, 1.15, y)), (y - 1.58) / 0.43) - 1, (0.1 - z) * 3);
    [M] = split(M, face); [M, cut] = split(M, (x, y, z) => face(x, y, z) - 0.17); add("trim", cut, 0.012);
    [cut, M] = split(M, (x, y, z) => y - (1.1 - 0.42 * z)); add("hood", cut, 0);
  } else {
    // a round neckline that dips at the front, with a ribbed collar lying flat around it
    const neck = (x, y, z) => Math.hypot(x / 0.33, (y - 1.1) / 0.36, (z - 0.07) / 0.32) - 1;
    [M] = split(M, neck); add("trim", split(M, (x, y, z) => T.neck * 2.9 - neck(x, y, z))[0], 0.013, (x, y, z) => [Math.abs(Math.atan2(x, z - 0.03)) * 16 + 0.25, 0], true);
  }
  let sleeves; [sleeves, M] = split(M, side);
  if (T.rib) {
    [cut, M] = split(M, (x, y) => T.hem + T.rib - y); add("ribs", cut, 0, (x, y, z) => [Math.abs(Math.atan2(x / T.W, z / 0.4)) * 26 + 0.25, 0], true);
    [cut, sleeves] = split(sleeves, (x, y) => T.rib - cuffAt(x, y)); add("ribs", cut, 0, (x, y, z) => { const s = arm(x, y); return [Math.abs(Math.atan2(z, s.side)) * 9 + 0.25, 0]; }, true);
  } else {
    // a turned hem, as on a real T-shirt: the same cloth, a touch thicker
    add("body", split(M, (x, y) => T.hem + 0.075 - y)[0], 0.008);
    [cut] = split(sleeves, (x, y) => 0.075 - cuffAt(x, y)); add("leftSleeve", split(cut, (x) => x)[0], 0.002); add("rightSleeve", split(cut, (x) => -x)[0], 0.002);
  }
  const [L, R] = split(sleeves, (x) => x); add("leftSleeve", L, 0); add("rightSleeve", R, 0); add("body", M, 0);
  // pocket
  if (T.hood) {
    const top = -0.5, low = T.hem + T.rib + 0.01, pocket = (grow) => (x, y, z) => Math.min(0.51 + grow - Math.abs(x), top + grow - y, y - low + grow, 0.29 + grow * 1.4 + (top - y) * 0.72 - Math.abs(x), z);
    add("seam", split(M, pocket(0.014))[0], 0.012); add("pocket", split(M, pocket(0))[0], 0.032);
  }
  // places to print: straight on for the chest and back, facing out for the sleeves
  const y1 = 0.72, y0 = T.hood ? -0.48 : -0.88, H = 1.6, mid = (y0 + y1) / 2;
  prints.push({ spot: "front", geometry: piece(split(M, (x, y, z) => Math.min(0.64 - Math.abs(x), y - y0, y1 - y, z))[0], 0.008, (x, y) => [0.5 + x / H, 0.5 + (y - mid) / H]) });
  prints.push({ spot: "backPrint", geometry: piece(split(M, (x, y, z) => Math.min(0.64 - Math.abs(x), y + 0.88, 0.72 - y, -z))[0], 0.008, (x, y) => [0.5 - x / H, 0.5 + (y + 0.08) / H]) });
  const [a, b] = T.arm, l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, S = 0.76, c0 = 0.6;
  for (const [spot, m, k] of [["leftPrint", L, 1], ["rightPrint", R, -1]]) prints.push({ spot, geometry: piece(split(m, (x, y, z, nz, nx, ny) => nx * k * -uy + ny * ux - 0.25)[0], 0.008, (x, y, z) => [0.5 - (k * z) / S, 0.5 - ((k * x - a[0]) * ux + (y - a[1]) * uy - c0) / S]) });
  if (T.hood) for (const k of [1, -1]) {
    const pts = []; for (let i = 0; i <= 14; i++) { const y = 1.1 - i * 0.046, x = k * (0.13 + 0.03 * Math.sin(i * 0.35)); let z = 0.9; while (z > 0 && shape(T, x, y, z) > 0.03) z -= 0.008; pts.push(new THREE.Vector3(x, y, z)); }
    out.push({ part: "cords", geometry: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.02, 8), rib: false });
    out.push({ part: "cords", geometry: new THREE.CapsuleGeometry(0.026, 0.07, 4, 10).translate(pts[14].x, pts[14].y - 0.03, pts[14].z), rib: false });
  }
  return { pieces: out, prints };
}
