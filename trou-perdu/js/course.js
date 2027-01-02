// Parcours (données) et physique de la balle. Aucun rendu ici : le robot testeur s'en sert aussi.
// Les trous sont écrits en (x, f) : x = droite, f = vers l'avant. À l'intérieur, z = -f.
export const R = .045, G = 20, CUP = .13, WH = .14, WT = .12, VMAX = 7.6;
const { hypot, sin, cos, PI, max, min, abs, floor, sqrt } = Math;
const sm = t => (t = t < 0 ? 0 : t > 1 ? 1 : t) * t * (3 - 2 * t);
export const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const qy = a => [0, sin(a / 2), 0, cos(a / 2)], qz = a => [0, 0, sin(a / 2), cos(a / 2)], qx = a => [sin(a / 2), 0, 0, cos(a / 2)];
const rot = (q, x, y, z) => { const tx = 2 * (q[1] * z - q[2] * y), ty = 2 * (q[2] * x - q[0] * z), tz = 2 * (q[0] * y - q[1] * x); return [x + q[3] * tx + q[1] * tz - q[2] * ty, y + q[3] * ty + q[2] * tx - q[0] * tz, z + q[3] * tz + q[0] * ty - q[1] * tx]; };
const inv = q => [-q[0], -q[1], -q[2], q[3]];
const cat = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
function curve(pts, step = .16, e0, e1) { // e0, e1 : direction imposée aux bouts
  // Catmull-Rom en plan, hauteur en douceur entre les points
  const o = []; for (let i = 0; i < pts.length - 1; i++) { const p = k => pts[max(0, min(pts.length - 1, k))], b = p(i), c = p(i + 1), len = hypot(c[0] - b[0], c[1] - b[1]), a = i ? p(i - 1) : [c[0] - 2 * len * e0[0], c[1] - 2 * len * e0[1]], d = i < pts.length - 2 ? p(i + 2) : [b[0] + 2 * len * e1[0], b[1] + 2 * len * e1[1]], n = max(2, Math.ceil(len / step)); for (let k = i ? 1 : 0; k <= n; k++) { const t = k / n; o.push({ x: cat(a[0], b[0], c[0], d[0], t), z: -cat(a[1], b[1], c[1], d[1], t), y: (b[2] || 0) + ((c[2] || 0) - (b[2] || 0)) * sm(t) }); } }
  let s = 0; o.forEach((q, i) => { if (i) s += hypot(q.x - o[i - 1].x, q.z - o[i - 1].z); q.s = s; const a = o[max(0, i - 1)], b = o[min(o.length - 1, i + 1)], l = hypot(b.x - a.x, b.z - a.z); q.tx = (b.x - a.x) / l; q.tz = (b.z - a.z) / l; }); return o;
}
function curve3(pts, step = .08) { const o = []; for (let i = 0; i < pts.length - 1; i++) { const p = k => pts[max(0, min(pts.length - 1, k))], a = i ? p(i - 1) : p(0).map((v, k) => 2 * v - p(1)[k]), b = p(i), c = p(i + 1), d = i < pts.length - 2 ? p(i + 2) : c.map((v, k) => 2 * v - b[k]), n = max(2, Math.ceil(hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]) / step)); for (let k = i ? 1 : 0; k <= n; k++) { const t = k / n; o.push([cat(a[0], b[0], c[0], d[0], t), cat(a[2], b[2], c[2], d[2], t), -cat(a[1], b[1], c[1], d[1], t)]); } } return o; }
function rail(kind, o) { const s = [0]; for (let i = 1; i < o.length; i++)s.push(s[i - 1] + hypot(o[i][0] - o[i - 1][0], o[i][1] - o[i - 1][1], o[i][2] - o[i - 1][2])); return { kind, p: o, s, L: s[s.length - 1] }; }
export function railAt(r, s) { let a = 0, b = r.s.length - 1; s = max(0, min(r.L, s)); while (b - a > 1) { const m = a + b >> 1; if (r.s[m] <= s) a = m; else b = m; } const t = (s - r.s[a]) / (r.s[b] - r.s[a] || 1), p = r.p[a], q = r.p[b], l = r.s[b] - r.s[a] || 1; return { p: [0, 1, 2].map(i => p[i] + (q[i] - p[i]) * t), t: [0, 1, 2].map(i => (q[i] - p[i]) / l) }; }

export class Course {
  constructor() { this.decks = []; this.walls = []; this.cols = []; this.rails = []; this.mounds = []; this.zones = []; this.boosts = []; this.path = []; this.tee = null; this.props = []; this.flows = []; this.pads = []; this.portals = []; this.pools = []; this.links = []; this.kicks = []; this.drains = []; this.F = { x: 0, f: 0, a: 0, y: 0 }; }
  // repère local : tout ce qui suit se place par rapport à F (position, angle, hauteur)
  pt(x, f) { const F = this.F, c = cos(F.a), s = sin(F.a); return [F.x + x * c - f * s, F.f + x * s + f * c]; }
  fr() { const F = { ...this.F }, c = cos(F.a), s = sin(F.a); return { y: F.y, a: F.a, q: qy(F.a), p: (x, f) => [F.x + x * c - f * s, -(F.f + x * s + f * c)] }; }
  // ---- construction ----
  poly(pts, o = {}) { // pts: [x,f,ouvert?] : « ouvert » = pas de bordure entre ce point et le suivant
    const F = { ...this.F }, ca = cos(F.a), sa = sin(F.a), P = pts.map(p => { const q = this.pt(p[0], p[1]); return [q[0], -q[1]]; }); let A = 0; pts.forEach((p, i) => { if (!p[2]) return; const j = (i + 1) % P.length, a = P[i], b = P[j], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l * (o.lip || .004), nz = -(b[0] - a[0]) / l * (o.lip || .004), s = P.reduce((m, q) => m + (q[0] - a[0]) * nx + (q[1] - a[1]) * nz, 0) > 0 ? -1 : 1; P[i] = [a[0] + nx * s, a[1] + nz * s]; P[j] = [b[0] + nx * s, b[1] + nz * s]; }); // les ouvertures se chevauchent d'un cheveu : aucun joint
    for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; A += a[0] * b[1] - b[0] * a[1]; }
    const zs = pts.map(p => p[1]), f0 = min(...zs), f1 = max(...zs), y = (o.y || 0) + F.y, y1 = o.y1 === undefined ? y : o.y1 + F.y;
    const d = { kind: 'poly', P, sign: A > 0 ? 1 : -1, mat: o.mat, open: pts.map(p => !!p[2]), y, y1, f0, f1, wh: o.wh || WH, bridge: !!o.bridge, x0: min(...P.map(p => p[0])), x1: max(...P.map(p => p[0])), z0: min(...P.map(p => p[1])), z1: max(...P.map(p => p[1])) };
    const hf = o.hf, HF = o.hf && F; d.raw = (x, z) => { const lx = (x - F.x) * ca + (-z - F.f) * sa, lf = (x - F.x) * -sa + (-z - F.f) * ca; return y + (y1 - y) * sm((lf - f0) / (f1 - f0)) + (hf ? hf(lx, lf) : 0) + this.bump(x, z, F.y); };
    d.fall = o.fall || 0; d.isl = (o.isl || []).map(L => L.map(p => { const q = this.pt(p[0], p[1]); return [q[0], -q[1]]; })); const inI = (L, x, z) => { let c = false; for (let i = 0, j = L.length - 1; i < L.length; j = i++) { const a = L[i], b = L[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
    d.inn = (x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }; d.fin = !!o.hf;
    d.h = (x, z) => { if (x < d.x0 || x > d.x1 || z < d.z0 || z > d.z1) return null; let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } if (c) for (const L of d.isl) if (inI(L, x, z)) return null; return c ? d.raw(x, z) : null; };
    this.decks.push(d); return this;
  }
  room(cx, f0, f1, w, o = {}) { // rectangle à coins arrondis ; ouvertures N/S : [x, largeur], E/O : [f, largeur]
    const x0 = cx - w / 2, x1 = cx + w / 2, ls = q => Array.isArray(q?.[0]) ? q : q ? [q] : [], R0 = min(o.r ?? .22, w / 2 - .01), rr = (hx, hy) => { let r = R0; for (const [x, g] of ls(hy > 0 ? o.N : o.S)) r = min(r, hx > 0 ? x1 - x - g / 2 : x - g / 2 - x0); for (const [f, g] of ls(hx > 0 ? o.E : o.O)) r = min(r, hy > 0 ? f1 - f - g / 2 : f - g / 2 - f0); return r < .02 ? 0 : r; }, p = [], arc = (hx, hy, a) => { const r = rr(hx, hy), x = hx > 0 ? x1 - r : x0 + r, f = hy > 0 ? f1 - r : f0 + r; if (!r) { p.push([x, f]); return; } for (let i = 0; i <= 6; i++) { const t = a + PI / 2 * i / 6; p.push([x + cos(t) * r, f + sin(t) * r]); } }, gap = (list, f) => ls(list).forEach(f);
    arc(-1, -1, PI); gap(o.S, ([x, g]) => p.push([x - g / 2, f0, 1], [x + g / 2, f0])); arc(1, -1, 1.5 * PI); gap(o.E, ([f, g]) => p.push([x1, f - g / 2, 1], [x1, f + g / 2])); arc(1, 1, 0); gap(o.N, ([x, g]) => p.push([x + g / 2, f1, 1], [x - g / 2, f1])); arc(-1, 1, PI / 2); gap(o.O, ([f, g]) => p.push([x0, f + g / 2, 1], [x0, f - g / 2])); const q = p.filter((a, i) => { const b = p[(i + 1) % p.length]; return a[2] || hypot(a[0] - b[0], a[1] - b[1]) > 1e-4; }); return this.poly(q, o);
  }
  disc(cx, f, r, open = [], o = {}) { // ouvertures : [angle en degrés (0 = droite, 90 = avant), largeur]
    const op = open.map(([a, w]) => ({ a: a * PI / 180, h: Math.asin(w / 2 / r) })).sort((a, b) => a.a - b.a), p = [], n = 48, at = (t, k) => p.push([cx + cos(t) * r, f + sin(t) * r, k]);
    if (!op.length) for (let i = 0; i < n; i++)at(i / n * 2 * PI); op.forEach((q, i) => { const e = op[(i + 1) % op.length], a0 = q.a + q.h, a1 = e.a - e.h + (i === op.length - 1 ? 2 * PI : 0), m = Math.ceil((a1 - a0) / (2 * PI) * n); at(q.a - q.h, 1); for (let k = 0; k < m; k++)at(a0 + (a1 - a0) * k / m); }); return this.poly(p, o);
  }
  lane(pts, w, o = {}) { // allée courbe ; u = bords relevés (demi-lune)
    const up0 = o.kick || 0, H0 = this.F.a, m = pts.length, sq = (p, q) => Math.round(Math.atan2(-(q[0] - p[0]), q[1] - p[1]) / (PI / 2)) * PI / 2, A0 = H0 + (o.a0 ?? sq(pts[0], pts[1])), A1 = H0 + (o.a1 ?? sq(pts[m - 2], pts[m - 1])), C = curve(pts.map(p => [...this.pt(p[0], p[1]), (p[2] || 0) + this.F.y]), .12, [-sin(A0), cos(A0)], [-sin(A1), cos(A1)]), n = C.length, L = C[n - 1].s, hw = w / 2, u = o.u || 0; for (const [i, a] of [[0, A0], [n - 1, A1]]) { C[i].tx = -sin(a); C[i].tz = -cos(a); } const d = { kind: 'lane', mat: o.mat, C, w, L, u, wall: o.wall !== false, wh: o.wh || WH, uu: s => u * sm(s / .6) * sm((L - s) / .6), cap: !!o.cap, bridge: !!o.bridge, y: C[0].y, kick: o.kick ? up0 : 0 };
    const bb = C.reduce((b, q) => [min(b[0], q.x - w), max(b[1], q.x + w), min(b[2], q.z - w), max(b[3], q.z + w)], [9e9, -9e9, 9e9, -9e9]);
    d.h = (x, z, y) => { if (x < bb[0] || x > bb[1] || z < bb[2] || z > bb[3]) return null; let B = 9, H = null; for (let i = 0; i < n - 1; i++) { const a = C[i], b = C[i + 1], ex = b.x - a.x, ez = b.z - a.z; let t = ((x - a.x) * ex + (z - a.z) * ez) / (ex * ex + ez * ez); const lo = i ? 0 : -.2, hi = i < n - 2 ? 1 : 1.2; if (t < lo - .3 || t > hi + .3) continue; if ((!i && t < lo) || (i === n - 2 && t > hi)) continue; t = max(0, min(1, t)); const q = hypot(x - a.x - ex * t, z - a.z - ez * t), k = a.y + (b.y - a.y) * t; if (q < B && q <= hw + .001 && (y === undefined || abs(y - k) < .45)) { B = q; H = k + (u ? d.uu(a.s + (b.s - a.s) * t) * (q / hw) ** 2 : 0); } } return H === null ? null : H + this.bump(x, z, H); };
    this.decks.push(d); return this;
  }
  bump(x, z, Y) { let y = 0; for (const m of this.mounds) { if (Y !== undefined && abs(m.Y - Y) > .4) continue; const d = hypot(x - m.x, z - m.z); if (d < m.r) y += m.a * (.5 + .5 * cos(PI * max(0, d - m.flat) / (m.r - m.flat))); } return y; }
  tremplin(x, f, l = 1.25, up = .34, w = .66) { // rampe posée sur le tapis ; ses côtés sont pleins
    const P = []; for (let i = 0; i <= 8; i++) P.push([x, f + l * i / 8, up * (i / 8) ** 1.5]); this.lane(P, w, { a0: 0, a1: 0, wall: false, kick: up });
    for (let i = 2; i < 8; i++) { const h = up * (i / 8) ** 1.5 - .012; for (const s of [-1, 1]) this.col('box', x + s * (w / 2 - .03), f + l * (i + .5) / 8, { hx: .03, hy: h / 2, hz: l / 16, y: h / 2, look: 'none', e: .5 }); }
    const [X, F] = this.pt(x, f); this.kicks.push({ x: X, z: -F, a: this.F.a, y: this.F.y, l, up, w }); return this;
  }
  // avale la balle en (x, f) et la recrache par une des sorties ; outs : listes de points [x, f, hauteur] ; per : secondes avant de changer de sortie
  drain(x, f, r, outs, o = {}) {
    const [X, F] = this.pt(x, f), L = outs.map(p => { this.tube([x, f, .03], ...p); const q = this.rails[this.rails.length - 1]; q.gate = 1; q.vo = o.v || 1.6; if (o.vg) q.vg = o.vg; if (o.feu) q.feu = o.feu; if (o.look === 'canon' || o.look === 'rayon') q.air = o.look; return q; });
    this.drains.push({ x: X, z: -F, y: this.F.y, r, outs: L, per: o.per || 3, look: o.look || 'puits' }); return this;
  }
  grandMoulin(x, f, outs, o = {}) { // on entre entre les pales ; le moulin monte la balle et choisit sa sortie
    const w = o.w || 1.9; this.mill(x, f, w, o.sp || .9).box(x, f + .4, .56, .1, 1, 0, 'none'); this.props[this.props.length - 1].shut = 1; return this.drain(x, f + .05, .24, outs, { look: 'moulin', per: 3, ...o }); }
  mound(x, f, r, a, flat = 0) { [x, f] = this.pt(x, f); this.mounds.push({ x, z: -f, Y: this.F.y, r, a, flat }); return this; }
  start(x, f, y = 0) { [x, f] = this.pt(x, f); this.tee = { x, z: -f, y: y + this.F.y }; return this; }
  hole(x, f, par) { [x, f] = this.pt(x, f); this.cup = { x, z: -f, y: 0, h: this.F.y }; this.par = par; return this; }
  route(...p) { this.path = p.map(q => ({ x: q[0], z: -q[1], y: q[2] })); return this; }
  zone(type, x, f, r) { [x, f] = this.pt(x, f); this.zones.push({ type, x, z: -f, r, y: this.F.y }); return this; }
  boost(x, f, deg = 90, w = .8, l = .7, v = 6.4) { const a = deg * PI / 180 + this.F.a; [x, f] = this.pt(x, f); this.boosts.push({ x, z: -f, y: this.F.y, dx: cos(a), dz: -sin(a), w: w / 2, l: l / 2, v }); return this; }
  tube(...p) { this.rails.push(rail('tube', curve3(p.map(q => [...this.pt(q[0], q[1]), q[2] + this.F.y])))); return this; }
  loop(x, f, r = .55, side = .5, w = .3) { const o = [], n = 60, fr = this.fr(); o.push([x, R, -f + .25]); for (let i = 0; i <= n; i++) { const a = i / n * 2 * PI; o.push([x + side * sm(i / n), r - (r - R) * cos(a), -f - sin(a) * (r - R)]); } o.push([x + side, R, -f - .25]); const L = rail('loop', o.map(p => { const q = fr.p(p[0], -p[2]); return [q[0], p[1] + fr.y, q[1]]; })); L.a = fr.a; L.w = w; this.rails.push(L); return this; }
  col(type, x, f, o) { const F = this.fr(), [X, Z] = F.p(x, f), c = { type, e: .5, ...o, x: X, z: Z, y: o.y || 0, q: o.q ? qmul(F.q, o.q) : F.q, a: F.a, hint: F.y }; if (type !== 'cyl' || o.move) c.y += F.y; this.cols.push(c); return c; }
  post(x, f, r = .1, h = .5, look = 'post') { this.col('cyl', x, f, { r, h, y: h / 2, look }); return this; }
  bumper(x, f, r = .16) { this.col('cyl', x, f, { r, h: .5, y: .15, look: 'bumper', e: .7, bump: true }); return this; }
  box(x, f, w, l, h = .3, deg = 0, look = 'block', y = 0) { this.col('box', x, f, { hx: w / 2, hy: h / 2, hz: l / 2, y: y + h / 2, q: qy(deg * PI / 180), look }); return this; }
  spin(x, f, len, sp = 1.4, y = 0, look = 'spin') { this.col('box', x, f, { hx: len / 2, hy: .06, hz: .055, y: y + .1, look, e: .4, move: (t, c) => { c.q = qy(t * sp); } }); this.col('cyl', x, f, { r: .13, h: .2, y: .1, look: 'none' }); return this; }
  roll(x, f, dx, per = 3, r = .22, ph = 0) { const F = this.fr(); let s0 = 0; this.col('sph', x, f, { r, look: 'boulet', y: r, e: .5, move: (t, c) => { const s = dx * sin((t / per + ph) * 2 * PI);[c.x, c.z] = F.p(x + s, f); c.q = qmul(F.q, qz(-s / r)); } }); return this; }
  flow(x, f, deg, w, l, a = 1.1) { const t = deg * PI / 180 + this.F.a;[x, f] = this.pt(x, f); this.flows.push({ x, z: -f, y: this.F.y, dx: cos(t), dz: -sin(t), w: w / 2, l: l / 2, a }); return this; }
  swirl(x, f, r, a = 1.15, dir = 1) { [x, f] = this.pt(x, f); this.flows.push({ swirl: r, x, z: -f, y: this.F.y, a, dir }); return this; }
  pad(x, f, up = 4.4, r = .3) { [x, f] = this.pt(x, f); this.pads.push({ x, z: -f, y: this.F.y, up, r, kick: -9 }); return this; }
  portal(x, f, deg = -90) { [x, f] = this.pt(x, f); const t = deg * PI / 180 + this.F.a, o = { x, z: -f, y: this.F.y, dx: cos(t), dz: -sin(t) }, l = this.portals[this.portals.length - 1]; if (l && !l.to) { l.to = o; o.to = l; } this.portals.push(o); return this; }
  slide(x, f, dx, df, per = 3, w = .5, l = .16, y = 0, ph = 0) { const F = this.fr(); this.col('box', x, f, { hx: w / 2, hy: .14, hz: l / 2, y: y + .14, look: 'slide', move: (t, c) => { const s = sin((t / per + ph) * 2 * PI);[c.x, c.z] = F.p(x + dx * s, f + df * s); } }); return this; }
  fang(x, f, w = .5, per = 2.6, ph = 0) { const Y = this.F.y; this.col('box', x, f, { hx: w / 2, hy: .2, hz: .085, look: 'fang', move: (t, c) => { c.y = Y + .2 - .47 * sm(.5 + 1.6 * sin((t / per + ph) * 2 * PI)); } }); return this; }
  pend(x, f, amp = 1, per = 2.6, ph = 0, y = 0, H = 1.9) { const F = this.fr(); y += F.y; const X = F.p(x, f); this.col('box', x, f, { hx: .2, hy: .13, hz: .13, look: 'pend', H, base: y, cx: X[0], cz: X[1], e: .5, move: (t, c) => { const a = amp * sin((t / per + ph) * 2 * PI); c.q = qmul(F.q, qz(a));[c.x, c.z] = F.p(x + sin(a) * H, f); c.y = y + H + .17 - cos(a) * H; } }); return this; }
  mill(x, f, w, sp = 1) { const F = this.fr(); for (const s of [-1, 1]) this.box(x + s * (w / 4 + .14), f, w / 2 - .28, .9, 1, 0, 'none'); for (let k = 0; k < 4; k++)this.col('box', x, f, { hx: .09, hy: .52, hz: .02, look: 'blade', e: .3, move: (t, c) => { const a = t * sp + k * PI / 2; c.q = qmul(F.q, qz(a));[c.x, c.z] = F.p(x - sin(a) * .56, f - .56); c.y = F.y + 1.13 + cos(a) * .56; } }); const X = F.p(x, f); this.props.push({ kind: 'mill', x: X[0], z: X[1], y: F.y, a: F.a, w }); return this; }
  eau(x, f, r) { return this.zone('eau', x, f, r); }
  pool(x, f, w, l) { const F = this.fr(), [X, Z] = F.p(x, f); this.pools.push({ x: X, z: Z, y: F.y - .13, a: F.a, w, l }); return this; }
  mur(x0, f0, x1, f1, h = .26, e = .12) { return this.box((x0 + x1) / 2, (f0 + f1) / 2, hypot(x1 - x0, f1 - f0) + e * .8, e, h, Math.atan2(f1 - f0, x1 - x0) * 180 / PI); }
  barre(w, f) { this.mur(-w / 2, f, w / 2, f); const o = this.fr(); for (const q of this.pads) { const [ax, az] = [q.x, q.z], c = cos(o.a), s = sin(o.a), X = ax - this.F.x, Y = -az - this.F.f, lx = X * c + Y * s, lf = -X * s + Y * c; if (lf < f && lf > f - 1.3 && abs(lx) < w / 2) this.links.push([[ax, -az, q.y], [...this.pt(lx, f + .4), q.y]]); } return this; } // muret plein : il faut sauter par-dessus
  porte(w, f, x = 0, g = .7) { if (x - g / 2 > -w / 2 + .06) this.mur(-w / 2, f, min(w / 2, x - g / 2), f); if (x + g / 2 < w / 2 - .06) this.mur(x + g / 2, f, w / 2, f); return this; }
  chic(w, n, f0, df, g = .75, s = 1) { for (let i = 0; i < n; i++, s = -s) this.porte(w, f0 + i * df, s * (w - g) / 2, g); return this; }
  ent(w, f, l, g = .5) { return this.mur(-w / 2, f, -g / 2, f + l).mur(w / 2, f, g / 2, f + l); }
  ring(x, f, r, gaps = [[-90, 60]], sp = 0, n = 20) { // muret circulaire percé ; sp : vitesse de rotation
    const F = this.fr(), st = 2 * PI / n, hx = r * Math.tan(st / 2) + .02; for (let i = 0; i < n; i++) { const a = i * st, d = a * 180 / PI; if (gaps.some(([g, w]) => abs(((d - g) % 360 + 540) % 360 - 180) < w / 2)) continue; const o = { hx, hy: .13, hz: .05, y: .13, q: qy(a + PI / 2), look: 'block', e: .45 }; if (sp) o.move = (t, c) => { const b = a + t * sp;[c.x, c.z] = F.p(x + cos(b) * r, f + sin(b) * r); c.q = qmul(F.q, qy(b + PI / 2)); }; this.col('box', x + cos(a) * r, f + sin(a) * r, o); } return this; }
  prop(kind, x, f, o = {}) { this.props.push({ kind, x, z: -f, ...o }); return this; }
  dress(w) { const D = DRESS[w]; this.wm = MAT[D.mur]; for (const o of this.cols) if (!o.bump) o.e = MAT[o.mat || ({ spin: D.spin, aiguille: D.spin, slide: D.mur, fang: D.fang, pend: 'acier', enclume: 'acier', blade: 'toile', boulet: D.sph, block: D.block })[o.look] || (o.look === 'none' ? (o.type === 'cyl' ? 'acier' : 'pierre') : o.type === 'cyl' ? D.cyl : D.block)]; return this; }
  done() { // calcule les bordures et la grille de recherche
    const tooNear = (d, x, z, y) => false;
    const raw = [];
    for (const d of this.decks) {
      d.chains = [];
      if (d.kind === 'poly') { const n = d.P.length, st = d.open.indexOf(true), rev = d.sign; let ch = null; for (let k = 0; k < n; k++) { const i = ((st < 0 ? 0 : st + 1) + k) % n, j = (i + 1) % n; if (d.open[i]) { ch = null; continue; } if (!ch) { ch = { p: [d.P[i]], side: rev, loop: st < 0 }; d.chains.push(ch); } ch.p.push(d.P[j]); } for (const L of d.isl) { let A = 0; L.forEach((a, i) => { const b = L[(i + 1) % L.length]; A += a[0] * b[1] - b[0] * a[1]; }); d.chains.push({ p: [...L, L[0]], side: A > 0 ? -1 : 1, loop: true }); } }
      else if (d.wall) { const h = d.w / 2, side = s => d.C.map(q => [q.x - q.tz * h * s, q.z + q.tx * h * s]); const a = side(-1), b = side(1); if (d.cap) d.chains.push({ p: [...a, ...b.reverse()], side: 1 }); else d.chains.push({ p: a, side: 1 }, { p: b, side: -1 }); }
      for (const c of d.chains) { // subdivise pour suivre les pentes
        const o = [c.p[0]]; for (let i = 1; i < c.p.length; i++) { const a = c.p[i - 1], b = c.p[i], n = Math.ceil(hypot(b[0] - a[0], b[1] - a[1]) / .3); for (let k = 1; k <= n; k++)o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } c.p = o; if (c.loop) c.p.pop();
        const N = c.p.length, nr = (i) => { const a = c.p[i], b = c.p[(i + 1) % N], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l * c.side, (b[0] - a[0]) / l * c.side]; };
        c.n = c.p.map((_, i) => { const a = i || c.loop ? nr((i + N - 1) % N) : nr(0), b = i < N - 1 || c.loop ? nr(i) : nr(N - 2), k = max(.45, 1 + a[0] * b[0] + a[1] * b[1]); return [(a[0] + b[0]) / k, (a[1] + b[1]) / k]; });
        c.y = c.p.map((p, i) => { const ref = d.kind === 'lane' ? d.C.reduce((m, q) => { const e = hypot(q.x - p[0], q.z - p[1]) + (d.lastY !== undefined ? abs(q.y - d.lastY) * .5 : 0); return e < m[0] ? [e, q.y] : m; }, [9, 0])[1] : undefined; d.lastY = ref; for (const e of [.004, .03, .08]) { const h = d.h(p[0] + c.n[i][0] * e, p[1] + c.n[i][1] * e, ref); if (h !== null) return h; } return ref ?? d.y; }); delete d.lastY;
        if (c.side < 0) { c.p.reverse(); c.n.reverse(); c.y.reverse(); c.side = 1; }
        raw.push({ p: c.p, y: c.y, side: 1, loop: c.loop, d });
      }
      d.chains = [];
    }
    // une seule bande continue : on soude les bouts qui se touchent d'un morceau à l'autre
    const near = (a, i, b, k) => hypot(a.p[i][0] - b.p[k][0], a.p[i][1] - b.p[k][1]) < .03 && abs(a.y[i] - b.y[k]) < .05 && a.d.wh === b.d.wh && a.d.mat === b.d.mat;
    const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    for (let again = true; again;) { again = false; for (const a of raw) { if (a.loop) continue; const e = a.p.length - 1; if (e > 6 && near(a, e, a, 0)) { a.p[0] = mid(a.p[0], a.p[e]); a.p.pop(); a.y.pop(); a.loop = true; again = true; break; } const b = raw.find(b => b !== a && !b.loop && near(a, e, b, 0)); if (b) { a.p[e] = mid(a.p[e], b.p[0]); a.p.push(...b.p.slice(1)); a.y.push(...b.y.slice(1)); raw.splice(raw.indexOf(b), 1); again = true; break; } } }
    for (const c of raw) for (let i = c.p.length - 2; i > 0; i--) if (hypot(c.p[i][0] - c.p[i - 1][0], c.p[i][1] - c.p[i - 1][1]) < .035 && c.p.length > 6) { c.p.splice(i, 1); c.y.splice(i, 1); }
    for (const c of raw) for (let k = 0; k < 2; k++) for (let i = c.p.length - (c.loop ? 1 : 2); i > (c.loop ? -1 : 0); i--) { const n = c.p.length, a = c.p[(i + n - 1) % n], b = c.p[i], e = c.p[(i + 1) % n]; if (b && e && (b[0] - a[0]) * (e[0] - b[0]) + (b[1] - a[1]) * (e[1] - b[1]) < 0 && min(hypot(b[0] - a[0], b[1] - a[1]), hypot(e[0] - b[0], e[1] - b[1])) < .06) { c.p.splice(i, 1); c.y.splice(i, 1); } } // petits retours en arrière aux soudures
    for (const c of raw) { const d = c.d, N = c.p.length, nr = i => { const a = c.p[i], b = c.p[(i + 1) % N], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
      c.n = c.p.map((_, i) => { const a = i || c.loop ? nr((i + N - 1) % N) : nr(0), b = i < N - 1 || c.loop ? nr(i) : nr(N - 2), k = max(.45, 1 + a[0] * b[0] + a[1] * b[1]); return [(a[0] + b[0]) / k, (a[1] + b[1]) / k]; }); d.chains.push(c);
        const w0 = this.walls.length; for (let i = 0; i < (c.loop ? N : N - 1); i++) { const j = (i + 1) % N, m = nr(i); this.walls.push({ ax: c.p[i][0], az: c.p[i][1], bx: c.p[j][0], bz: c.p[j][1], ya: c.y[i], yb: c.y[j], nx: m[0], nz: m[1], wh: d.wh, m: MAT[d.mat] || this.wm || MAT.bois, len: hypot(c.p[j][0] - c.p[i][0], c.p[j][1] - c.p[i][1]) || 1, e0: !c.loop && i === 0, e1: !c.loop && i === N - 2 }); }
        const S = this.walls.slice(w0), K = S.length; S.forEach((w, i) => { w.pr = i || c.loop ? S[(i + K - 1) % K] : null; w.su = i < K - 1 || c.loop ? S[(i + 1) % K] : null; }); // voisins : un joint n'est pas un coin
    }
    this.grid = new Map(); for (const w of this.walls) { const m = .3; for (let x = floor(min(w.ax, w.bx) - m); x <= floor(max(w.ax, w.bx) + m); x++)for (let z = floor(min(w.az, w.bz) - m); z <= floor(max(w.az, w.bz) + m); z++) { const k = x * 1000 + z; (this.grid.get(k) || this.grid.set(k, []).get(k)).push(w); } }
    this.cup.y = this.ground(this.cup.x, this.cup.z, this.cup.h) ?? 0; this.tee.y = this.ground(this.tee.x, this.tee.z, this.tee.y) ?? 0;
    for (const c of this.cols) if (!c.move && c.type === 'cyl') c.y += this.ground(c.x, c.z, c.hint) ?? 0;
    for (const c of this.cols) if (!c.move && c.look === 'block') c.y += (this.ground(c.x, c.z, c.hint) ?? c.hint) - c.hint;
    this.still = this.cols.filter(c => !c.move); this.movers = this.cols.filter(c => c.move); this.low = min(...this.decks.map(d => d.kind === 'lane' ? min(...d.C.map(q => q.y)) : min(d.y, d.y1)));
    if (!this.path.length) this.path = [{ x: this.tee.x, z: this.tee.z }, { x: this.cup.x, z: this.cup.z }]; let s = 0; this.path.forEach((p, i) => { if (i) s += hypot(p.x - this.path[i - 1].x, p.z - this.path[i - 1].z); p.s = s; }); this.len = s; this.nav(); this.ok = 1; { const n = this.near(this.tee.x, this.tee.z, this.tee.y); this.reach = !!n && n.d < 9e8; if (this.reach) this.len = n.d; } return this;
  }
  ground(x, z, y) { let b = null; for (const d of this.decks) { const h = d.h(x, z, y); if (h !== null && (b === null || (y === undefined ? h > b : abs(h - y) < abs(b - y)))) b = h; } return b; }
  // distance réelle jusqu'au trou, en contournant murets, bandes et étangs (grille de 0,1)
  nav() {
    const Q = .1, N = [], at = new Map(), K = (i, k) => i * 4096 + k, own = d => d.kind === 'lane' ? d.C.reduce((b, q) => [min(b[0], q.x - d.w), max(b[1], q.x + d.w), min(b[2], q.z - d.w), max(b[3], q.z + d.w)], [9e9, -9e9, 9e9, -9e9]) : [d.x0, d.x1, d.z0, d.z1];
    const clear = (x, z, y) => { let m = 9; const L = this.grid.get(floor(x) * 1000 + floor(z)); if (L) for (const w of L) { if (abs((w.ya + w.yb) / 2 - y) > .4 || y > max(w.ya, w.yb) + w.wh) continue; const ex = w.bx - w.ax, ez = w.bz - w.az, u = ((x - w.ax) * ex + (z - w.az) * ez) / (ex * ex + ez * ez), k = max(0, min(1, u)), s = (x - w.ax) * w.nx + (z - w.az) * w.nz, du = (u - k) * w.len; m = min(m, hypot(du, s - max(-WT, min(0, s)))); }
      for (const o of this.still) { if (o.y - (o.hy ?? o.h / 2) > y + .3 || o.y + (o.hy ?? o.h / 2) < y) continue; const X = x - o.x, Z = z - o.z; if (o.type === 'box') { const p = rot(inv(o.q), X, 0, Z); m = min(m, hypot(max(0, abs(p[0]) - o.hx), max(0, abs(p[2]) - o.hz))); } else m = min(m, hypot(X, Z) - o.r); } for (const q of this.zones) if (q.type === 'eau' && abs(q.y - y) < .4) m = min(m, hypot(x - q.x, z - q.z) - q.r + .02); return m; };
    this.decks.forEach((d, D) => { const b = own(d); for (let i = floor(b[0] / Q); i <= b[1] / Q + 1; i++)for (let k = floor(b[2] / Q); k <= b[3] / Q + 1; k++) { const x = i * Q, z = k * Q, y = d.h(x, z); if (y === null) continue; const m = clear(x, z, y); if (m < R + .012) continue; const n = { x, z, y, i, k, D, c: m < .13 ? 1.7 : 1, d: 9e9, to: null, L: [] }, a = at.get(K(i, k)); if (a) { if (a.some(q => abs(q.y - y) < .12)) continue; a.push(n); } else at.set(K(i, k), [n]); N.push(n); } });
    this.at = at; const T = this.near(this.cup.x, this.cup.z, this.cup.y); if (!T) return; // raccourcis : tuyaux, portails et sauts
    const lk = (a, b, c) => { const A = this.near(...a), B = this.near(...b); if (A && B) B.L.push([A, c]); }; for (const q of this.rails) if (q.kind === 'tube') { const a = q.p[0], b = q.p[q.p.length - 1]; lk([a[0], a[2], a[1]], [b[0], b[2], b[1]], q.L * .5 + .8); } for (const d of this.decks) if (d.fall) d.P.forEach((a, i) => { if (!d.open[i]) return; const b = d.P[(i + 1) % d.P.length], l = hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l * d.sign, nz = -(b[0] - a[0]) / l * d.sign; for (let s = .12; s < l - .08; s += .18) { const x = a[0] + (b[0] - a[0]) * s / l, z = a[1] + (b[1] - a[1]) * s / l, y = d.raw(x, z); for (const e of [.35, .6]) { let g = null; for (const q of this.decks) { const h = q.h(x + nx * e, z + nz * e); if (h !== null && h < y - .15 && (g === null || h > g)) g = h; } if (g !== null) lk([x - nx * .1, z - nz * .1, y], [x + nx * e, z + nz * e, g], .5); } } });
    for (const q of this.portals) lk([q.x, q.z, q.y], [q.to.x + q.to.dx * .25, q.to.z + q.to.dz * .25, q.to.y], .8); for (const [a, b, c] of this.links) lk([a[0], -a[1], a[2]], [b[0], -b[1], b[2]], c || .6);
    const H = [[0, T]], up = e => { let i = H.push(e) - 1; while (i) { const p = i - 1 >> 1; if (H[p][0] <= e[0]) break; H[i] = H[p]; i = p; } H[i] = e; }, pop = () => { const t = H[0], e = H.pop(); if (H.length) { let i = 0; for (; ;) { let c = 2 * i + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= e[0]) break; H[i] = H[c]; i = c; } H[i] = e; } return t; }; T.d = 0;
    while (H.length) { const [d, n] = pop(); if (d > n.d) continue; const go = (m, l) => { if (d + l < m.d) { m.d = d + l; m.to = n; up([m.d, m]); } }; for (let a = -1; a < 2; a++)for (let b = -1; b < 2; b++) if (a || b) for (const m of at.get(K(n.i + a, n.k + b)) || []) if (abs(m.y - n.y) < .13) go(m, hypot(a, b) * Q * m.c); for (const [m, l] of n.L) go(m, l); }
  }
  near(x, z, y) { const i = Math.round(x / .1), k = Math.round(z / .1); let b = null, B = 9e9; for (let r = 0; r < 4; r++) { for (let a = -r; a <= r; a++)for (let c = -r; c <= r; c++) if (max(abs(a), abs(c)) === r) for (const n of this.at.get((i + a) * 4096 + k + c) || []) { const e = hypot(n.x - x, n.z - z) + (y === undefined ? 0 : abs(n.y - y) * 2) + (n.d > 9e8 && this.ok ? 3 : 0); if (e < B) { B = e; b = n; } } if (b && B < r * .1 + .05) break; } return b; }
  left(x, z, y) { const n = this.near(x, z, y); return n && n.d < 9e8 ? n.d + hypot(n.x - x, n.z - z) : this.len + 5 + hypot(x - this.cup.x, z - this.cup.z); }
  trail(x, z, y, L = 99) { const o = [], a = this.near(x, z, y); let s = 0; for (let n = a; n && s < L; n = n.to) { o.push(n); if (n.to) s += hypot(n.to.x - n.x, n.to.z - n.z); } return o; }
  sight(x, z, n) { const l = hypot(n.x - x, n.z - z), m = Math.ceil(l / .09); for (let k = 1; k < m; k++) { const q = this.at.get(Math.round((x + (n.x - x) * k / m) / .1) * 4096 + Math.round((z + (n.z - z) * k / m) / .1)); if (!q || !q.some(e => abs(e.y - n.y) < 1.3)) return false; } return true; }
  aim(b) { const T = this.trail(b.x, b.z, b.y - R, 7); let t = T[T.length - 1] || this.cup; for (const n of T) if (this.sight(b.x, b.z, n)) t = n; if (hypot(t.x - b.x, t.z - b.z) < .12) t = this.cup; if (t.d === 0) t = this.cup; return Math.atan2(-(t.x - b.x), -(t.z - b.z)); }
  pose(t) { if (this.pt === t) return; this.pt = t; for (const c of this.movers) { c.move(t - .01, c); const x = c.x, y = c.y, z = c.z, q = c.q; c.move(t, c); c.vx = (c.x - x) / .01; c.vy = (c.y - y) / .01; c.vz = (c.z - z) / .01; const d = qmul(c.q, inv(q)), k = 2 / .01 * (d[3] < 0 ? -1 : 1); c.wx = d[0] * k; c.wy = d[1] * k; c.wz = d[2] * k; } }
}
// Matériaux : e = part de la vitesse rendue au choc, f = freinage quand la balle glisse le long.
// Une salle ou une allée peut avoir sa propre matière avec l'option mat (ex. { mat: 'nuage' }).
export const MAT = {
  acier: { e: .9, f: .04 }, marbre: { e: .92, f: .03 }, glace: { e: .88, f: .01 }, or: { e: .82, f: .04 }, pierre: { e: .8, f: .07 }, perle: { e: .84, f: .03 },
  bois: { e: .8, f: .06 }, bouleau: { e: .82, f: .06 }, brule: { e: .76, f: .08 }, flotte: { e: .74, f: .08 }, ecorce: { e: .66, f: .12 }, corail: { e: .7, f: .1 }, os: { e: .74, f: .07 },
  toile: { e: .4, f: .15 }, alliage: { e: .84, f: .04 }, champ: { e: .88, f: .02 }, neige: { e: .38, f: .2 }, mousse: { e: .3, f: .25 }, nuage: { e: .2, f: .3 } };
// de quoi sont faits, dans chaque monde, les bandes et les obstacles qu'on voit
const DRESS = [
  { mur: 'bois', cyl: 'ecorce', sph: 'ecorce', spin: 'bois', block: 'bois', fang: 'os' },
  { mur: 'bouleau', cyl: 'marbre', sph: 'or', spin: 'or', block: 'bouleau', fang: 'os' },
  { mur: 'brule', cyl: 'pierre', sph: 'pierre', spin: 'acier', block: 'brule', fang: 'os' },
  { mur: 'flotte', cyl: 'pierre', sph: 'perle', spin: 'or', block: 'flotte', fang: 'corail' },
  { mur: 'bois', cyl: 'glace', sph: 'neige', spin: 'glace', block: 'bois', fang: 'glace' },
  { mur: 'bois', cyl: 'bouleau', sph: 'acier', spin: 'bois', block: 'bois', fang: 'acier' },
  { mur: 'alliage', cyl: 'champ', sph: 'champ', spin: 'champ', block: 'alliage', fang: 'champ' }];
export const newBall = (x, y, z) => ({ x, y: y + R, z, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, still: 0, tp: 0, rest: true, in: false, out: false, air: 0, t: 0, rail: null, cd: 0 });
const hitN = (b, nx, ny, nz, pen, e, ux, uy, uz, ev, kind) => { // contact : repousse et rebondit
  b.x += nx * pen; b.y += ny * pen; b.z += nz * pen; const rx = b.vx - ux, ry = b.vy - uy, rz = b.vz - uz, vn = rx * nx + ry * ny + rz * nz; if (vn >= 0) return 0; const sp = hypot(rx, ry, rz);
  if (kind === 'sol' && -vn < sp * .3 && -vn < 1.3) { let tx = rx - vn * nx, ty = ry - vn * ny, tz = rz - vn * nz; const l = hypot(tx, ty, tz) || 1, k = -vn > .12 ? sp / l : 1; b.vx = ux + tx * k; b.vy = uy + ty * k; b.vz = uz + tz * k; return -vn; }
  if (kind === 'sol') e = -vn < 1 ? 0 : .28; else if (kind === 'mur' || kind === 'obstacle') { // chaque matière a son rebond ; un choc violent en perd un tout petit peu plus
    const m = e.e ? e : { e, f: .08 }; e = m.e * (1 - .01 * -vn); const tx = rx - vn * nx, tz = rz - vn * nz, l = hypot(tx, tz), k = l > 1e-4 ? min(1, m.f * (1 + e) * -vn / l) : 0; b.vx -= tx * k; b.vz -= tz * k; }
  const j = -(1 + e) * vn; b.vx += nx * j; b.vy += ny * j; b.vz += nz * j;
  if (b.form && kind !== 'sol' && -vn > .3) { const a = (Math.random() - .5) * 1.1, C = cos(a), S = sin(a), x = b.vx; b.vx = x * C + b.vz * S; b.vz = b.vz * C - x * S; const o = b.vx * nx + b.vz * nz; if (o < .1) { b.vx += nx * (.1 - o); b.vz += nz * (.1 - o); } } // balle à arêtes : elle repart un peu n'importe où
  if (-vn > (kind === 'sol' ? .8 : .05)) ev?.(kind, -vn); return -vn;
};
// moment exact où la balle touche un coin (x, z), entre sa position d'avant et celle de maintenant
const coin = (x0, z0, b, x, z) => { const dx = b.x - x0, dz = b.z - z0, ex = x0 - x, ez = z0 - z, A = dx * dx + dz * dz, B = ex * dx + ez * dz, C = ex * ex + ez * ez - R * R, D = B * B - A * C; if (A < 1e-12 || C <= 0 || D < 0) return null; const t = (-B - sqrt(D)) / A; return t < 0 || t > 1 ? null : [(ex + dx * t) / R, (ez + dz * t) / R, t]; };
const le = (w, x, z) => ((x - w.ax) * (w.bx - w.ax) + (z - w.az) * (w.bz - w.az)) / (w.len * w.len);
// bordures : face intérieure, dessus et face extérieure, avec la position d'avant pour ne jamais passer au travers
function bands(c, b, x0, z0, ev) {
  const L = c.grid.get(floor(b.x) * 1000 + floor(b.z)); if (!L) return;
  for (const w of L) {
    const ex = w.bx - w.ax, ez = w.bz - w.az, u = ((b.x - w.ax) * ex + (b.z - w.az) * ez) / (ex * ex + ez * ez), k = max(0, min(1, u)), px = w.ax + ex * k, pz = w.az + ez * k, base = w.ya + (w.yb - w.ya) * k, top = base + w.wh;
    if (b.y - R > top || b.y < base - .1) continue; const s = (b.x - px) * w.nx + (b.z - pz) * w.nz; if (s > R || s < -WT - R) continue; const al = hypot(b.x - px, b.z - pz); if (al > WT + R) continue;
    const s0 = (x0 - w.ax) * w.nx + (z0 - w.az) * w.nz, inn = u >= 0 && u <= 1;
    if (!inn && s < 0 && b.y < top && (u < 0 ? w.e0 : w.e1)) { // bout de la bande : une vraie face, pas un coin vide
      const du = (u < 0 ? -u : u - 1) * w.len, dv = s - max(-WT, s), l = hypot(du, dv), g = (u < 0 ? -1 : 1) / w.len; if (l < R && l > 1e-5) hitN(b, (ex * g * du + w.nx * dv) / l, 0, (ez * g * du + w.nz * dv) / l, R - l, w.m, 0, 0, 0, ev, 'mur'); continue; }
    if (b.y < top) {
      if (s >= -.02 || (s0 >= 0 && inn)) { let nx = b.x - px, nz = b.z - pz, l = hypot(nx, nz); 
        if (!inn) { // bout de segment : seulement si c'est un vrai coin qui dépasse, jamais au milieu d'une bande continue
          if (s <= 0 || l < 1e-5 || l >= R) continue; const v = u < 0 ? w.pr : w.su; if (v) { const q = le(v, b.x, b.z); if (u < 0 ? q <= 1 : q >= 0) continue; } const c0 = coin(x0, z0, b, px, pz); if (c0) { nx = c0[0]; nz = c0[1]; } else { nx /= l; nz /= l; }
        } else { nx = w.nx; nz = w.nz; l = s; const ds = s0 - s; if (ds > 1e-6 && s0 > R) { const t = (s0 - R) / ds, q = le(w, x0 + (b.x - x0) * t, z0 + (b.z - z0) * t), v = q < 0 ? w.pr : q > 1 ? w.su : null; if (v && v.nx * w.nx + v.nz * w.nz < .97) { const c0 = coin(x0, z0, b, q < 0 ? w.ax : w.bx, q < 0 ? w.az : w.bz); if (c0) { nx = c0[0]; nz = c0[1]; l = (b.x - (q < 0 ? w.ax : w.bx)) * nx + (b.z - (q < 0 ? w.az : w.bz)) * nz; if (l >= R) continue; } } } }
        hitN(b, nx, 0, nz, R - l, w.m, 0, 0, 0, ev, 'mur'); }
      else if (inn && s0 <= -WT) hitN(b, -w.nx, 0, -w.nz, s + WT + R, w.m, 0, 0, 0, ev, 'mur');
    } else { const q = s - max(-WT, min(0, s)), h = b.y - top, l = hypot(q, h); if (l < R && l > 1e-5) hitN(b, w.nx * q / l, h / l, w.nz * q / l, R - l, .3, 0, 0, 0, ev, 'dessus'); }
  }
}
function surf(o, px, py, pz) { // direction et distance de la surface d'un obstacle
  let nx, ny, nz, l;
    if (o.type === 'sph') { const d = hypot(px, py, pz) || 1e-5; nx = px / d; ny = py / d; nz = pz / d; l = d - o.r; }
    else if (o.type === 'cyl') { const d = hypot(px, pz) || 1e-5; if (abs(py) > o.h / 2) { const k = min(1, o.r / d); nx = px - px * k; nz = pz - pz * k; ny = py - Math.sign(py) * o.h / 2; l = hypot(nx, ny, nz) || 1e-5; nx /= l; ny /= l; nz /= l; } else { nx = px / d; ny = 0; nz = pz / d; l = d - o.r; } }
    else { const p = rot(inv(o.q), px, py, pz), q = [max(-o.hx, min(o.hx, p[0])), max(-o.hy, min(o.hy, p[1])), max(-o.hz, min(o.hz, p[2]))]; let n = [p[0] - q[0], p[1] - q[1], p[2] - q[2]]; l = hypot(...n); if (l < 1e-6) { const a = o.hx - abs(p[0]), e = o.hz - abs(p[2]); n = a < e ? [Math.sign(p[0]) || 1, 0, 0] : [0, 0, Math.sign(p[2]) || 1]; l = -min(a, e); } else n = n.map(v => v / l); [nx, ny, nz] = rot(o.q, ...n); }
  return [nx, ny, nz, l];
}
export function stepBall(c, b, dt, t, ev) {
  if (b.in || b.out) return; b.t += dt; b.cd = max(0, b.cd - dt); if (b.t > 30 && !b.rest) { if (c.ground(b.x, b.z, b.y) !== null && !b.rail && !b.air) { b.rest = true; b.vx = b.vy = b.vz = 0; } else { b.out = true; ev?.('dehors', 1); } return; } // jamais de balle sans fin
  if (b.rail) return stepRail(c, b, dt, ev);
  if (!b.ax || hypot(b.x - b.ax, b.y - b.ay, b.z - b.az) > .05) { b.ax = b.x; b.ay = b.y; b.az = b.z; b.at = 0; } else if ((b.at += dt) > 1.3 && !b.rest && !b.air && c.ground(b.x, b.z, b.y) !== null) { b.rest = true; b.vx = b.vy = b.vz = 0; return; } // arrêtée par un obstacle, même en pente
  if (b.t > 18 && !b.air) { b.rest = true; b.vx = b.vy = b.vz = 0; return; } // sécurité
  if (b.rest) { if (!c.movers.length) return; } else b.vy -= G * dt;
  const x0 = b.x, y0 = b.y, z0 = b.z; if (!b.rest) { b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; }
  let gr = false, gx = 0, gy = 1, gz = 0; const C = c.cup, dx = b.x - C.x, dz = b.z - C.z, cd = hypot(dx, dz);
  if (cd < CUP && b.y < C.y + R + .03 && b.y > C.y - .4) { const nx = cd > 1e-4 ? dx / cd : 1, nz = cd > 1e-4 ? dz / cd : 0, h = b.y - C.y;
    if (h > 0) { const ex = -nx * (CUP - cd), ez = -nz * (CUP - cd), l = hypot(ex, h, ez); if (l < R) { hitN(b, ex / l, h / l, ez / l, R - l, .15, 0, 0, 0, ev, 'cuve'); b.rest = false; } }
    else { if (cd + R > CUP) hitN(b, -nx, 0, -nz, cd + R - CUP, .35, 0, 0, 0, ev, 'cuve'); if (h < -.2 + R) hitN(b, 0, 1, 0, -.2 + R - h, .25, 0, 0, 0, ev, 'cuve'); if (h < -.1) { b.vx *= .98; b.vz *= .98; b.sink = (b.sink || 0) + dt; if (b.sink > .1) { b.in = true; ev?.('trou', 1); return; } } }
  } else {
    b.sink = 0; if (!b.rest) for (const d of c.decks) { const h = d.h(b.x, b.z, b.y); if (h === null) continue; const g = b.y - h; if (g > .09 || g < -.16) continue; const e = .015, a = d.h(b.x + e, b.z, b.y), a2 = d.h(b.x - e, b.z, b.y), f = d.h(b.x, b.z + e, b.y), f2 = d.h(b.x, b.z - e, b.y), sx = ((a ?? h) - (a2 ?? h)) / ((a === null || a2 === null) ? e : 2 * e), sz = ((f ?? h) - (f2 ?? h)) / ((f === null || f2 === null) ? e : 2 * e), l = 1 / hypot(sx, 1, sz), nx = -sx * l, ny = l, nz = -sz * l, p = R - g * ny; if (p < -.003) continue; if (b.bond && b.air > .12 && b.vy < -1) { b.bond = 0; const q = hypot(b.vx, b.vz) || 1, k = max(4.6, q * 1.3) / q, r = (Math.random() < .5 ? -1 : 1) * (.45 + Math.random() * .5), x = b.vx; b.vx = (x * cos(r) + b.vz * sin(r)) * k; b.vz = (b.vz * cos(r) - x * sin(r)) * k; b.vy = 7.6; b.y += max(0, p); ev?.('bond', 1); break; } // ultra bond
      if (p > 0) hitN(b, nx, ny, nz, p, .4, 0, 0, 0, ev, 'sol'); gr = true; gx = nx; gy = ny; gz = nz; }
  }
  if (!b.rest) bands(c, b, x0, z0, ev);
  // obstacles
  let hit = false; c.pose(t); for (const o of c.cols) { const px = b.x - o.x, py = b.y - o.y, pz = b.z - o.z, br = o.type === 'sph' ? o.r : o.type === 'cyl' ? hypot(o.r, o.h / 2) : hypot(o.hx, o.hy, o.hz); if (px * px + py * py + pz * pz > (br + R) ** 2) continue; let [nx, ny, nz, l] = surf(o, px, py, pz);
    if (l < R && !b.rest && !o.move) { const ax = x0 - o.x, ay = y0 - o.y, az = z0 - o.z; if (surf(o, ax, ay, az)[3] >= R) { let u = 0, v = 1; for (let i = 0; i < 9; i++) { const m = (u + v) / 2; if (surf(o, ax + (px - ax) * m, ay + (py - ay) * m, az + (pz - az) * m)[3] < R) v = m; else u = m; } const q = surf(o, ax + (px - ax) * v, ay + (py - ay) * v, az + (pz - az) * v); [nx, ny, nz] = q; l = R + min(0, (px - ax) * (1 - v) * nx + (py - ay) * (1 - v) * ny + (pz - az) * (1 - v) * nz); } } // on revient au point de contact exact
    if (l < R) { let ux = 0, uy = 0, uz = 0; if (o.move) { const rx = px - nx * R, ry = py - ny * R, rz = pz - nz * R; ux = o.vx + o.wy * rz - o.wz * ry; uy = o.vy + o.wz * rx - o.wx * rz; uz = o.vz + o.wx * ry - o.wy * rx; } if (b.rest) { b.rest = false; b.still = 0; b.t = 0; } if (ny < .7) { const q = hypot(nx, nz) || 1; nx /= q; nz /= q; ny = 0; } hit = true; const v = hitN(b, nx, ny, nz, min(.05, R - l), o.e, ux, uy, uz, ev, o.bump ? 'champignon' : 'obstacle'); if (o.bump && v) { const s = b.vx * nx + b.vz * nz; if (s < 1.9) { b.vx += nx * (1.9 - s); b.vz += nz * (1.9 - s); } if (ev) o.kick = t; } } }
  if (hit && !b.rest) bands(c, b, x0, z0, ev); // un obstacle qui pousse ne fait pas traverser la bande
  if (b.rest) return; let v = hypot(b.vx, b.vy, b.vz);
  if (v > 9) { const k = 9 / v; b.vx *= k; b.vy *= k; b.vz *= k; v = 9; }
  if (gr && b.form && !b.rest) { b.lump = (b.lump || 0) + v * dt; const E = b.form === 4 ? .08 : .11; if (b.lump > E && v > .3) { b.lump = 0; const k = (Math.random() - .5) * v * (b.form === 4 ? .5 : .75), x = b.vx / v, z = b.vz / v, s = b.form === 4 ? .95 : .92; b.vx = b.vx * s - z * k; b.vz = b.vz * s + x * k; b.vy += min(.8, .15 + v * .13); ev?.('bosse', v); } }
  if (gr) { b.air = 0; let mu = (1.2 + v * .07) * (b.form && v < .5 ? 2.5 : 1); for (const z of c.zones) if (abs(b.y - z.y) < .5) { const d = hypot(b.x - z.x, b.z - z.z); if (d >= z.r) continue; if (z.type === 'eau') { if (d < z.r - .03) { b.out = true; ev?.('dehors', 1); return; } } else mu = z.type === 'sable' ? 8 : .35; } if (b.t > 7) mu += (b.t - 7) * .8;
    for (const q of c.boosts) { const X = b.x - q.x, Z = b.z - q.z, al = X * q.dx + Z * q.dz, la = X * q.dz - Z * q.dx; if (abs(b.y - q.y) < .4 && abs(al) < q.l && abs(la) < q.w) { const s = b.vx * q.dx + b.vz * q.dz; if (s < q.v) { const k = min(q.v - s, 45 * dt); b.vx += q.dx * k; b.vz += q.dz * k; mu = 0; if (!b.cd) { b.cd = .5; ev?.('turbo', 1); } } } }
    for (const q of c.flows) { const X = b.x - q.x, Z = b.z - q.z; if (abs(b.y - q.y) > .5) continue; if (q.swirl) { const d = hypot(X, Z); if (d < q.swirl && d > .05) { b.vx += (-X / d * .75 + Z / d * q.dir * .66) * q.a * dt; b.vz += (-Z / d * .75 - X / d * q.dir * .66) * q.a * dt; } } else if (abs(X * q.dx + Z * q.dz) < q.l && abs(X * q.dz - Z * q.dx) < q.w) { b.vx += q.dx * q.a * dt; b.vz += q.dz * q.a * dt; } }
    for (const q of c.pads) if (!b.cd && hypot(b.x - q.x, b.z - q.z) < q.r && abs(b.y - q.y) < .4) { b.vy = q.up; b.cd = .3; if (ev) { q.kick = t; ev('champignon', 1); } }
    const st = G * gy * sqrt(max(0, 1 - gy * gy)); v = hypot(b.vx, b.vy, b.vz); const k = max(0, v - mu * dt) / (v || 1); b.vx *= k; b.vy *= k; b.vz *= k;
    b.wx = (gy * b.vz - gz * b.vy) / R; b.wy = (gz * b.vx - gx * b.vz) / R; b.wz = (gx * b.vy - gy * b.vx) / R;
    if (v < .09 && st < mu * 1.15) { b.still += dt; if (b.still > .12) { b.rest = true; b.vx = b.vy = b.vz = 0; return; } } else b.still = 0;
  } else { b.air += dt; // perchée sur une bande, un obstacle ou le bord de la coupe : on la remet doucement sur le tapis
    if (v < .16) { b.perch = (b.perch || 0) + dt; if (b.perch > .5) { b.perch = 0; const n = c.near(b.x, b.z, b.y - R); if (cd < CUP + R) { b.vx -= dx * 3; b.vz -= dz * 3; } else if (n) { const l = hypot(n.x - b.x, n.z - b.z) || 1; b.vx += (n.x - b.x) / l * .7; b.vz += (n.z - b.z) / l * .7; b.vy += .5; } } } else b.perch = 0; }
  if (b.tp) b.tp = max(0, b.tp - dt); else for (const q of c.portals) if (abs(b.y - q.y) < .4 && hypot(b.x - q.x, b.z - q.z) < .17) { const o = q.to, v = max(1.2, hypot(b.vx, b.vz)); ev?.('portail', 1); b.x = o.x + o.dx * .2; b.z = o.z + o.dz * .2; b.y = (c.ground(b.x, b.z, o.y) ?? o.y) + R; b.vx = o.dx * v; b.vz = o.dz * v; b.vy = 0; b.tp = .5; ev?.('portail', 1); return; }
  for (const q of c.drains) if (abs(b.y - R - q.y) < .2 && !b.air && hypot(b.x - q.x, b.z - q.z) < q.r && (q.look === 'moulin' || q.look === 'canon' || q.look === 'rayon' || v < 3.4)) { const r = q.outs[floor(t / q.per) % q.outs.length]; b.rail = { r, s: 0, v: 1.2, ox: b.x - q.x, oy: 0, oz: b.z - q.z }; b.still = 0; ev?.('tube', 1); return; }
  for (const r of c.rails) if (!r.gate) for (const e of [0, 1]) { const m = r.p[e ? r.p.length - 1 : 0], q = X => (r.kind === 'loop' ? .36 : .15); if (abs(b.y - m[1]) > .16 || hypot(b.x - m[0], b.z - m[2]) > q()) continue; const T = railAt(r, e ? r.L : 0).t, s = (b.vx * T[0] + b.vy * T[1] + b.vz * T[2]) * (e ? -1 : 1); if (s > .15 && (!r.one || !e)) { const N = [-T[2], T[0]], ox = b.x - m[0], oz = b.z - m[2]; b.rail = { r, s: e ? r.L : 0, v: (e ? -1 : 1) * hypot(b.vx, b.vz), ox: ox, oy: b.y - m[1], oz }; b.still = 0; ev?.(r.kind, 1); return; } }
  for (const q of c.pools) if (b.y < q.y + R * .4 && b.y > q.y - .5) { const X = b.x - q.x, Z = b.z - q.z, C = cos(q.a), S = sin(q.a); if (abs(X * C - Z * S) < q.w / 2 && abs(X * S + Z * C) < q.l / 2) { b.out = true; ev?.('dehors', 1); return; } }
  if (b.y < c.low - 7 || (cd > CUP + .02 && c.oob?.(b))) { b.out = true; ev?.('dehors', 1); }
}
function stepRail(c, b, dt, ev) {
  const q = b.rail, r = q.r, a = railAt(r, q.s); if (r.gate) { q.v = q.s > r.L - .5 ? r.vo : r.feu ? (q.s > r.feu ? r.vg : 1.3) : r.vg || 2.3; if (r.feu && q.s > r.feu && !q.bam) { q.bam = 1; ev?.('canon', 1, b); } } else q.v += (-G * a.t[1] * .714 - Math.sign(q.v) * (r.kind === 'tube' ? .3 : .5)) * dt; if (r.kind === 'tube' && !r.gate && abs(q.v) < .7 && abs(a.t[1]) < .06) q.v = (q.v < 0 ? -1 : 1) * .7; if (r.kind === 'loop' && abs(q.v) < .5 && abs(a.t[1]) < .12) q.v = q.s < r.L / 2 ? -.8 : .8; if (r.kind === 'loop' && q.v > 3 && q.s > r.L * .7) q.v -= (q.v - 3) * 7 * dt; if (r.kind === 'tube' && !r.gate && q.v > 3.6) q.v -= (q.v - 3.6) * 3 * dt; q.s += q.v * dt; const k = Math.exp(-dt * 9); q.ox *= k; q.oy *= k; q.oz *= k;
  const p = railAt(r, q.s); b.x = p.p[0] + q.ox; b.y = p.p[1] + q.oy; b.z = p.p[2] + q.oz; b.vx = p.t[0] * q.v; b.vy = p.t[1] * q.v; b.vz = p.t[2] * q.v; const n = hypot(p.t[0], p.t[2]) || 1; b.wx = p.t[2] / n * q.v / R; b.wy = 0; b.wz = -p.t[0] / n * q.v / R;
  if (q.s >= r.L || q.s <= 0) { b.rail = null; const e = r.kind === 'loop' ? .33 : .17, s = Math.sign(q.v); b.x += p.t[0] * s * e; b.z += p.t[2] * s * e; if (r.kind === 'tube') { ev?.('sortie', 1); } }
}
export function shoot(b, yaw, v) { b.vx = -sin(yaw) * v; b.vz = -cos(yaw) * v; b.vy = 0; b.rest = false; b.still = 0; b.t = 0; b.at = 0; }
export const DT = 1 / 240;
export function simShot(c, b0, yaw, v, t0, maxT = 14) { const b = { ...b0 }; shoot(b, yaw, v); let t = t0; while (t - t0 < maxT && !b.rest && !b.in && !b.out) { stepBall(c, b, DT, t); t += DT; } return b; }
export function score(c, b) { return b.in ? 1000 - b.t : b.out ? -60 - c.left(b.x, b.z, b.y - R) : -c.left(b.x, b.z, b.y - R); }
export function tryAim(c, b, rnd) { // une direction plausible : vers un point du chemin, de préférence bien en vue
  const T = c.trail(b.x, b.z, b.y - R, 9); let q = c.cup; if (T.length > 3) { for (let k = 0; k < 4; k++) { q = T[min(T.length - 1, 3 + rnd() * T.length | 0)]; if (c.sight(b.x, b.z, q)) break; } if (q.d === 0) q = c.cup; }
  const d = hypot(q.x - b.x, q.z - b.z); let yaw = Math.atan2(-(q.x - b.x), -(q.z - b.z)) + (rnd() - .5) * (rnd() < .6 ? .2 : .9); if (rnd() < .1) yaw = rnd() * 6.283; return [yaw, min(VMAX, max(.8, sqrt(2 * 1.5 * (d + .25)) * (.8 + rnd() * .75) + (rnd() < .35 ? rnd() * 4 : 0)))];
}
