/* ---------- the shorts, as one surface: p = angle from the front centre (0) round the side to the back centre (PI), v = waist (0) to hem (1) ---------- */
const PI = Math.PI, CROTCH = 0.83, BAND = 0.2, HEM = 0.945;
const side = (v) => mix(0.27, 0.52, Math.pow(v, 1.3)); // half width of the side panel

function point(p, v, leg, lift, flat) {
  const w = smooth(0.16, CROTCH, v), inner = v > CROTCH ? ((v - CROTCH) / (1 - CROTCH)) * 0.13 : 0;
  const X = mix(1.5, 2.18, smooth(0.05, 1.05, v)), D = mix(1.0, 1.02, v);
  const a = (X - inner) / 2, cx = (X + inner) / 2;
  let x = mix(X * Math.sin(p), cx - a * Math.cos(2 * p), w), z = mix(D * Math.cos(p), D * 0.94 * Math.sin(2 * p), w);
  const s = Math.sin(p), rise = 0.62 * Math.pow(s, 3) * Math.pow(v, 2.2);
  let y = 1.85 - 3.55 * v + rise;
  // cloth: tight gathers under the waistband, then long soft folds that open towards the hem
  const o = leg > 0 ? 0 : 1.7, under = smooth(BAND, BAND + 0.04, v) * (1 - smooth(BAND, 0.5, v)), edge = Math.sin(p) * 0.85 + 0.15;
  // both halves meet flat on the centre seam, so there is never a gap
  const meet = v < CROTCH ? smooth(0, 0.14, Math.min(p, PI - p)) : 1;
  let d = lift + meet * under * 0.022 * Math.sin(p * 41 + o) * edge;
  d += meet * smooth(0.25, 0.9, v) * edge * (0.05 * Math.sin(p * 9 + v * 2.4 + o) + 0.028 * Math.sin(p * 17 - v * 3 + o * 2));
  if (flat) d = lift;
  else if (v < BAND) d += meet * 0.016 * Math.sin(p * 62 + o) + 0.024 * Math.abs(Math.sin((v / BAND) * PI * 5));
  const nx = x - mix(0, cx, w), nz = z, l = Math.hypot(nx, nz) || 1;
  // the front and back centre seams stay on the middle line until the legs split
  const keep = v < CROTCH ? smooth(0, 0.12, Math.min(p, PI - p)) : 1;
  x += (nx / l) * d * keep; z += (nz / l) * d;
  return [leg * x, y, z];
}
const E = 0.004;
function normal(p, v, leg, flat) {
  const q = Math.min(PI - E, Math.max(E, p)), u = Math.min(1 - E, Math.max(E, v));
  const a = point(q + E, u, leg, 0, flat), b = point(q - E, u, leg, 0, flat), c = point(q, u + E, leg, 0, flat), d = point(q, u - E, leg, 0, flat);
  const P = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], V = [c[0] - d[0], c[1] - d[1], c[2] - d[2]];
  const n = [V[1] * P[2] - V[2] * P[1], V[2] * P[0] - V[0] * P[2], V[0] * P[1] - V[1] * P[0]], l = (Math.hypot(...n) || 1) * -leg;
  return n.map((k) => k / l);
}
/** One panel. from/to give the angles at each height; uv(x, y, s, t, leg) places a drawing on it. */
function panel(leg, v0, v1, from, to, lift, nu, nv, uv, flat) {
  const pos = [], nor = [], tex = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const v = mix(v0, v1, j / nv), p = mix(from(v), to(v), i / nu), P = point(p, v, leg, lift, flat);
    pos.push(...P); nor.push(...normal(p, v, leg, flat)); tex.push(...(uv ? uv(P[0], P[1], P[2]) : [p * 3, v * 6]));
    if (i < nu && j < nv) { const k = j * (nu + 1) + i, m = k + nu + 1; idx.push(...(leg > 0 ? [k, m, k + 1, m, m + 1, k + 1] : [k, k + 1, m, m, k + 1, m + 1])); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(tex, 2)); g.setIndex(idx);
  return g;
}

function buildShorts() {
  const pieces = [], prints = [], add = (geometry, part) => (part in SHORT_ART ? prints.push({ spot: part, geometry }) : pieces.push({ part, geometry }));
  const zero = () => 0, half = () => PI, PIPE = 0.045;
  for (const leg of [1, -1]) {
    const name = leg > 0 ? "leftLeg" : "rightLeg"; // the wearer's left is on the right when you face them
    const f = (v) => PI / 2 - side(v), b = (v) => PI / 2 + side(v);
    add(panel(leg, 0, BAND, zero, half, 0.03, 220, 40), "band");
    add(panel(leg, BAND - 0.01, HEM + 0.02, zero, f, 0, 110, 90), name);
    add(panel(leg, BAND - 0.01, HEM + 0.02, b, half, 0, 110, 90), "back");
    add(panel(leg, BAND - 0.01, HEM + 0.02, f, b, 0, 70, 90), "sides");
    for (const [x, y] of [[(v) => f(v) - PIPE, f], [b, (v) => b(v) + PIPE]]) add(panel(leg, BAND, HEM, x, y, 0.018, 6, 90), "trim");
    add(panel(leg, HEM, 1, zero, half, 0.018, 200, 6), "trim");
    const R = 1.42, top = 1.85 - 3.55 * 0.26, tall = R * 2 * (900 / 2048);
    const flat = (dir) => (x, y) => [0.5 + (dir * x) / (2 * R), 1 - (top - y) / tall];
    add(panel(leg, 0.25, 0.68, zero, (v) => f(v) - PIPE - 0.02, 0.012, 100, 60, flat(1)), "words");
    add(panel(leg, 0.25, 0.68, (v) => b(v) + PIPE + 0.02, half, 0.012, 100, 60, flat(-1)), "backWords");
    const top2 = 1.85 - 3.55 * 0.03, tall2 = 3.55 * 0.145, wide = tall2 * (1024 / 440) / 2;
    add(panel(leg, 0.03, 0.175, zero, () => Math.asin(wide / 1.5), 0.085, 30, 12, (x, y) => [0.5 + x / (2 * wide), 1 - (top2 - y) / tall2], true), "label");
    // badge: a square patch in the middle of the side panel, turned so the words read the right way on both legs
    const h = (v) => side(0.45) * 1.15;
    add(panel(leg, 0.29, 0.61, (v) => PI / 2 - h(v), (v) => PI / 2 + h(v), 0.014, 40, 40, (x, y, z) => [0.5 - (leg * z) / 0.833, 1 - (0.796 - y) / 0.833]), "badge");
  }
  return { pieces, prints };
}
