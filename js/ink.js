// Vector ink: stroke geometry, rendering and hit-testing.
// A stroke is { id, t: 'pen'|'marker'|'hl'|'erase', c: colour, w: width in page units, pz: pressure?, p: [x,y,pressure, ...] }
// Each stroke is one touch-down → lift. 'erase' strokes are pixel-eraser strokes (drawn with destination-out).

const pathCache = new WeakMap();
const boxCache = new WeakMap();

export const radiusAt = (s, pr) => (s.w / 2) * (s.pz ? 0.35 + 1.3 * pr : 1);

export function bbox(s) {
  let b = boxCache.get(s);
  if (b) return b;
  const p = s.p;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i], y = p[i + 1];
    if (x < x0) x0 = x; if (x > x1) x1 = x;
    if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  const pad = s.w * (s.pz ? 0.85 : 0.5) + 1;
  b = [x0 - pad, y0 - pad, x1 + pad, y1 + pad];
  boxCache.set(s, b);
  return b;
}

/* ---------- geometry ---------- */

// Smoothed samples [x, y, r] along quadratic curves through the midpoints of the raw points.
function samples(s) {
  const p = s.p, n = p.length / 3, out = [];
  const R = i => radiusAt(s, p[i * 3 + 2]);
  if (n < 3) {
    for (let i = 0; i < n; i++) out.push(p[i * 3], p[i * 3 + 1], R(i));
    return out;
  }
  out.push(p[0], p[1], R(0));
  for (let i = 1; i < n - 1; i++) {
    const ax = i === 1 ? p[0] : (p[i * 3 - 3] + p[i * 3]) / 2;
    const ay = i === 1 ? p[1] : (p[i * 3 - 2] + p[i * 3 + 1]) / 2;
    const ar = i === 1 ? R(0) : (R(i - 1) + R(i)) / 2;
    const cx = p[i * 3], cy = p[i * 3 + 1], cr = R(i);
    const bx = (p[i * 3] + p[i * 3 + 3]) / 2, by = (p[i * 3 + 1] + p[i * 3 + 4]) / 2, br = (R(i) + R(i + 1)) / 2;
    for (let k = 1; k <= 4; k++) {
      const t = k / 4, u = 1 - t;
      out.push(u * u * ax + 2 * u * t * cx + t * t * bx, u * u * ay + 2 * u * t * cy + t * t * by, u * u * ar + 2 * u * t * cr + t * t * br);
    }
  }
  out.push(p[n * 3 - 3], p[n * 3 - 2], R(n - 1));
  return out;
}

// Variable-width outline as a union of discs and tangent quads (all wound the same way, filled nonzero).
function variablePath(s) {
  const q = samples(s), path = new Path2D();
  for (let i = 0; i < q.length; i += 3) {
    const x = q[i], y = q[i + 1], r = Math.max(0.2, q[i + 2]);
    path.moveTo(x + r, y);
    path.arc(x, y, r, 0, Math.PI * 2, false);
  }
  for (let i = 0; i + 5 < q.length; i += 3) {
    const ax = q[i], ay = q[i + 1], ar = q[i + 2], bx = q[i + 3], by = q[i + 4], br = q[i + 5];
    const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy);
    if (L < 1e-4 || L <= Math.abs(ar - br)) continue;
    const nx = -dy / L, ny = dx / L;
    let pts = [ax + nx * ar, ay + ny * ar, bx + nx * br, by + ny * br, bx - nx * br, by - ny * br, ax - nx * ar, ay - ny * ar];
    let area = 0;
    for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; area += pts[k * 2] * pts[j * 2 + 1] - pts[j * 2] * pts[k * 2 + 1]; }
    if (area < 0) pts = [pts[6], pts[7], pts[4], pts[5], pts[2], pts[3], pts[0], pts[1]];
    path.moveTo(pts[0], pts[1]);
    // No closePath(): fill() closes each piece anyway, and the call gets very slow on long strokes.
    path.lineTo(pts[2], pts[3]); path.lineTo(pts[4], pts[5]); path.lineTo(pts[6], pts[7]);
  }
  return path;
}

function linePath(s) {
  const p = s.p, n = p.length / 3, path = new Path2D();
  path.moveTo(p[0], p[1]);
  if (n === 1) { path.lineTo(p[0] + 0.01, p[1]); return path; }
  if (n === 2) { path.lineTo(p[3], p[4]); return path; }
  for (let i = 1; i < n - 1; i++) {
    path.quadraticCurveTo(p[i * 3], p[i * 3 + 1], (p[i * 3] + p[i * 3 + 3]) / 2, (p[i * 3 + 1] + p[i * 3 + 4]) / 2);
  }
  path.lineTo(p[n * 3 - 3], p[n * 3 - 2]);
  return path;
}

function getPath(s, live) {
  if (!live) { const c = pathCache.get(s); if (c) return c; }
  const path = s.t === 'pen' && s.pz ? variablePath(s) : linePath(s);
  if (!live) pathCache.set(s, path);
  return path;
}

/* ---------- drawing ---------- */

export function drawStroke(ctx, s, live = false) {
  const path = getPath(s, live);
  ctx.globalCompositeOperation = s.t === 'erase' ? 'destination-out' : 'source-over';
  ctx.globalAlpha = s.t === 'hl' ? 0.38 : 1;
  if (s.t === 'pen' && s.pz) {
    ctx.fillStyle = s.c;
    ctx.fill(path, 'nonzero');
  } else {
    ctx.strokeStyle = s.t === 'erase' ? '#000' : s.c;
    ctx.lineWidth = s.w;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke(path);
  }
}

export function applyView(ctx, v, dpr) {
  const c = Math.cos(v.r) * v.z, s = Math.sin(v.r) * v.z;
  ctx.setTransform(dpr * c, dpr * s, -dpr * s, dpr * c, dpr * v.x, dpr * v.y);
}

export const toPage = (v, sx, sy) => {
  const dx = sx - v.x, dy = sy - v.y, c = Math.cos(v.r), s = Math.sin(v.r);
  return [(c * dx + s * dy) / v.z, (-s * dx + c * dy) / v.z];
};

export const toScreen = (v, px, py) => {
  const c = Math.cos(v.r) * v.z, s = Math.sin(v.r) * v.z;
  return [c * px - s * py + v.x, s * px + c * py + v.y];
};

function visibleRect(v, W, H) {
  const pts = [toPage(v, 0, 0), toPage(v, W, 0), toPage(v, 0, H), toPage(v, W, H)];
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

// Render all strokes for view v on a canvas whose CSS size is W×H.
export function render(ctx, strokes, v, dpr, W, H) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  applyView(ctx, v, dpr);
  const r = visibleRect(v, W, H);
  for (const s of strokes) {
    const b = bbox(s);
    if (b[2] < r[0] || b[0] > r[2] || b[3] < r[1] || b[1] > r[3]) continue;
    drawStroke(ctx, s);
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
}

/* ---------- hit testing ---------- */

function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
  let t = L2 ? ((px - ax) * dx + (py - ay) * dy) / L2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const qx = ax + t * dx, qy = ay + t * dy;
  return [Math.hypot(px - qx, py - qy), qx, qy, t];
}

// Calls back with the nearest centre-line point for every segment of s within reach of (x, y, r).
function eachHit(s, x, y, r, cb) {
  const b = bbox(s);
  if (x < b[0] - r || x > b[2] + r || y < b[1] - r || y > b[3] + r) return false;
  const p = s.p, n = p.length / 3;
  if (n === 1) {
    return Math.hypot(x - p[0], y - p[1]) <= r + radiusAt(s, p[2]) ? cb(p[0], p[1]) : false;
  }
  for (let i = 0; i < n - 1; i++) {
    const [d, qx, qy, t] = segDist(x, y, p[i * 3], p[i * 3 + 1], p[i * 3 + 3], p[i * 3 + 4]);
    const rr = radiusAt(s, p[i * 3 + 2] * (1 - t) + p[i * 3 + 5] * t);
    if (d <= r + rr && cb(qx, qy)) return true;
  }
  return false;
}

// Is the point (x, y) of stroke i hidden by a later pixel-eraser stroke?
function covered(strokes, i, x, y) {
  for (let j = i + 1; j < strokes.length; j++) {
    const e = strokes[j];
    if (e.t === 'erase' && eachHit(e, x, y, -0.5, () => true)) return true;
  }
  return false;
}

// Ids of strokes the stroke-eraser circle visibly touches.
export function strokesAt(strokes, x, y, r) {
  const ids = [];
  for (let i = 0; i < strokes.length; i++) {
    const s = strokes[i];
    if (s.t === 'erase') continue;
    if (eachHit(s, x, y, r, (qx, qy) => !covered(strokes, i, qx, qy))) ids.push(s.id);
  }
  return ids;
}

// Drop pixel-eraser strokes that no longer overlap anything they could erase.
export function pruneErasers(strokes) {
  return strokes.filter((e, j) => {
    if (e.t !== 'erase') return true;
    const b = bbox(e);
    for (let i = 0; i < j; i++) {
      const s = strokes[i];
      if (s.t === 'erase') continue;
      const c = bbox(s);
      if (c[0] < b[2] && c[2] > b[0] && c[1] < b[3] && c[3] > b[1]) return true;
    }
    return false;
  });
}

export function maxY(strokes) {
  let m = 0;
  for (const s of strokes) if (s.t !== 'erase') m = Math.max(m, bbox(s)[3]);
  return m;
}
