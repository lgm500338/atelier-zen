// 멍때리는 아틀리에 — 수묵 담채 · 민화 생성기 (AZNew)
// lib: { no, M, N, Ga, F, L, j }  (번들 안의 같은 이름 함수들을 넘겨받아요)
function AZNewFactory(lib) {
  'use strict';
  var no = lib.no, M = lib.M, N = lib.N, Ga = lib.Ga, F = lib.F, L = lib.L;
  var T = function (s) { return window.__T(s); };
  var TF = function (s, a) { return window.__TF(s, a); };
  var W = 700, H = 800, PI = Math.PI;
  var INK = '#1c1a19';

  // ---------- 기하 도구 ----------
  function xf(o) {
    var c = Math.cos(o.rot || 0), sn = Math.sin(o.rot || 0), f = o.flip ? -1 : 1, s = o.s || 1;
    return function (p) { var x = p[0] * f, y = p[1]; return [o.x + (x * c - y * sn) * s, o.y + (x * sn + y * c) * s]; };
  }
  function ellPts(cx, cy, rx, ry, n, rot) {
    n = n || 20; rot = rot || 0; var out = [], c = Math.cos(rot), s = Math.sin(rot);
    for (var i = 0; i < n; i++) { var a = (i / n) * PI * 2, x = Math.cos(a) * rx, y = Math.sin(a) * ry; out.push([cx + x * c - y * s, cy + x * s + y * c]); }
    return out;
  }
  function blobPts(rng, cx, cy, rx, ry, n, jit) {
    var out = [], a0 = rng() * PI * 2;
    for (var i = 0; i < n; i++) { var a = a0 + (i / n) * PI * 2, k = 1 + (rng() - 0.5) * 2 * jit; out.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
    return out;
  }
  function sm(t, pts) { return L(pts.map(t), true); }       // 매끈한 닫힌 모양
  function pl(t, pts) { return F(pts.map(t)); }             // 각진 닫힌 모양
  function ln(t, pts) { return L(pts.map(t)); }             // 매끈한 열린 선
  function circ(t, cx, cy, r) { return sm(t, ellPts(cx, cy, r, r, 16)); }
  function brushPts(pts, w0, w1, bulge) {
    bulge = bulge == null ? 0.25 : bulge;
    var n = pts.length, left = [], right = [];
    for (var i = 0; i < n; i++) {
      var a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
      var nx = -dy / d, ny = dx / d, u = n === 1 ? 0 : i / (n - 1), w = (w0 + (w1 - w0) * u) * (1 + bulge * Math.sin(PI * u)) / 2;
      left.push([pts[i][0] + nx * w, pts[i][1] + ny * w]); right.push([pts[i][0] - nx * w, pts[i][1] - ny * w]);
    }
    return left.concat(right.reverse());
  }
  function brush(pts, w0, w1, bulge) { return L(brushPts(pts, w0, w1, bulge), true); }
  function curvePts(rng, x0, y0, x1, y1, n, wob) {
    var out = [], dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
    for (var i = 0; i <= n; i++) { var u = i / n, k = (i === 0 || i === n) ? 0 : (rng() - 0.5) * 2 * wob; out.push([x0 + dx * u + nx * k, y0 + dy * u + ny * k]); }
    return out;
  }
  function luma(hex) { var h = hex.replace('#', ''); var r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; }
  function chance(rng, p) { return rng() < p; }
  function ri(rng, a, b) { return Math.floor(M(rng, a, b + 1)); }

  // ---------- 그림 기록부 ----------
  // kind: bg(바탕) · shape(색면+선) · line(선) · brush(붓으로 칠한 먹 덩어리) · wash(먹 번짐, 수묵 전용) · tint(옅은 색, 수묵 전용)
  function Art() { this.sh = []; }
  Art.prototype.bg = function (d, fill) { this.sh.push({ k: 'bg', d: d, fill: fill }); return this; };
  Art.prototype.shape = function (d, fill, o) { o = o || {}; this.sh.push({ k: 'shape', d: d, fill: fill, shade: o.shade, lw: o.lw || 2.2, line: o.line, sumukLine: o.sumukLine }); return this; };
  Art.prototype.line = function (d, color, lw) { this.sh.push({ k: 'line', d: d, color: color || INK, lw: lw || 1.6 }); return this; };
  Art.prototype.brush = function (d, color, tone) { this.sh.push({ k: 'brush', d: d, fill: color || INK, tone: tone == null ? 0.9 : tone }); return this; };
  Art.prototype.wash = function (d, tone) { this.sh.push({ k: 'wash', d: d, tone: tone }); return this; };
  Art.prototype.tint = function (d, color, op) { this.sh.push({ k: 'tint', d: d, fill: color, op: op || 0.45 }); return this; };

  // 민화: 밑그림 → 바탕 → 색 채우기 → 바림과 먹선(맨 마지막)
  function buildMinhwa(art) {
    var b = new no(), s, i, SK = '#9a8a76';
    b.layer(T('01. 연필로 밑그림 옮기기'), 'pen');
    for (i = 0; i < art.sh.length; i++) {
      s = art.sh[i];
      if (s.k === 'shape' || s.k === 'brush') b.pen(s.d, SK, 1.3);
      else if (s.k === 'line') b.pen(s.d, SK, 1);
    }
    b.layer(T('02. 바탕 칠하기'), 'pop');
    for (i = 0; i < art.sh.length; i++) { s = art.sh[i]; if (s.k === 'bg') b.flat(s.d, s.fill); }
    b.layer(T('03. 고운 색 채우기'), 'pop');
    for (i = 0; i < art.sh.length; i++) { s = art.sh[i]; if (s.k === 'shape' || s.k === 'brush') b.flat(s.d, s.fill); }
    b.layer(T('04. 바림하고 먹선으로 마무리'), 'pop');
    for (i = 0; i < art.sh.length; i++) {
      s = art.sh[i];
      if (s.k === 'shape') {
        b.flat(s.d, s.fill);
        if (s.shade) b.bleed(s.d, s.shade, 0.55);
        b.add({ type: 'stroke', color: s.line || '#2a211c', lineWidth: s.lw, d: s.d });
      } else if (s.k === 'brush') b.flat(s.d, s.fill);
      else if (s.k === 'line') b.add({ type: 'stroke', color: s.color, lineWidth: s.lw, d: s.d });
    }
    return b;
  }

  // 수묵 담채: 먹선 → 먹 번짐 → 옅은 색 → 낙관
  function buildSumuk(art, rng, seal) {
    var b = new no(), s, i;
    b.layer(T('01. 먹선으로 뼈대 긋기'), 'pen');
    for (i = 0; i < art.sh.length; i++) {
      s = art.sh[i];
      if (s.k === 'shape') b.pen(s.d, INK, s.sumukLine || Math.max(1.6, s.lw * 0.9));
      else if (s.k === 'line') b.pen(s.d, s.color === INK || luma(s.color) < 0.35 ? s.color : INK, s.lw);
      else if (s.k === 'brush') b.add({ type: 'flat', color: s.fill, d: s.d, opacity: s.tone });
    }
    b.layer(T('02. 먹의 농담으로 번지기'), 'watercolor');
    for (i = 0; i < art.sh.length; i++) {
      s = art.sh[i];
      if (s.k === 'wash') b.bleed(s.d, '#2a2725', s.tone);
      else if (s.k === 'shape' && luma(s.fill) < 0.3) b.bleed(s.d, '#2a2725', 0.75);
    }
    b.layer(T('03. 옅은 색 얹기'), 'watercolor');
    for (i = 0; i < art.sh.length; i++) {
      s = art.sh[i];
      if (s.k === 'tint') b.bleed(s.d, s.fill, s.op);
      else if (s.k === 'shape' && luma(s.fill) >= 0.3 && luma(s.fill) < 0.9) b.bleed(s.d, s.fill, 0.42);
    }
    b.layer(T('04. 낙관 찍기'), 'pop');
    var sx = seal ? seal[0] : (chance(rng, 0.5) ? M(rng, 40, 90) : M(rng, 590, 630)), sy = seal ? seal[1] : M(rng, 60, 160), z = 36;
    b.add({ type: 'flat', color: '#b3261e', d: 'M ' + sx + ' ' + sy + ' h ' + z + ' v ' + z + ' h ' + (-z) + ' Z', opacity: 0.9 });
    var g = 'M ' + (sx + 8) + ' ' + (sy + 8) + ' h 20 M ' + (sx + 8) + ' ' + (sy + 18) + ' h 20 M ' + (sx + 8) + ' ' + (sy + 28) + ' h 20 M ' + (sx + 12) + ' ' + (sy + 8) + ' v 20 M ' + (sx + 24) + ' ' + (sy + 18) + ' v 10';
    b.add({ type: 'stroke', color: '#f6e9e2', lineWidth: 2.6, d: g });
    var cx = sx < 350 ? sx + 14 : sx + 18, cy = sy + z + 22;
    for (var k = 0; k < 3 + ri(rng, 0, 3); k++) b.add({ type: 'stroke', color: INK, lineWidth: 2.2, opacity: 0.8, d: 'M ' + (cx - 6) + ' ' + (cy + k * 20) + ' q 8 ' + M(rng, -3, 3) + ' 12 ' + M(rng, 4, 9) });
    return b;
  }

  // ---------- 공통 소재 ----------
  function pine(art, rng, o) {
    // o: x, y(밑동), h, lean(-1~1), s
    var s = o.s || 1, x = o.x, y = o.y, h = o.h, lean = o.lean || 0, perch = [];
    var tr = [], n = 6;
    for (var i = 0; i <= n; i++) { var u = i / n; tr.push([x + lean * h * 0.35 * Math.sin(u * PI * 0.8) + (rng() - 0.5) * 18 * s, y - h * u]); }
    art.shape(brush(tr, 34 * s, 12 * s, 0.1), '#7b4d2c', { shade: '#3f2615', lw: 2 });
    for (i = 1; i < 5; i++) { var p = tr[i]; art.line(ln(function (q) { return q; }, [[p[0] - 8 * s, p[1] + 6], [p[0], p[1] + 2], [p[0] + 9 * s, p[1] + 7]]), '#3a2416', 1.4); }
    var nb = 3 + ri(rng, 0, 2), tips = [];
    for (i = 0; i < nb; i++) {
      var at = tr[2 + Math.min(4, Math.floor(i * 4 / nb))], dir = i % 2 ? 1 : -1;
      if (chance(rng, 0.25)) dir = -dir;
      var L0 = M(rng, 90, 170) * s, ex = at[0] + dir * L0, ey = at[1] - M(rng, -10, 50) * s;
      var bp = curvePts(rng, at[0], at[1], ex, ey, 4, 10 * s);
      art.shape(brush(bp, 13 * s, 5 * s, 0.1), '#7b4d2c', { lw: 1.8 });
      tips.push([ex, ey]); perch.push([at[0] + (ex - at[0]) * 0.62, at[1] + (ey - at[1]) * 0.62 - 6 * s]);
    }
    tips.push(tr[n]);
    var greens = N(rng, [['#2f6b45', '#1b4730'], ['#3d7a4f', '#214f33'], ['#356b52', '#1c4638']]);
    for (i = 0; i < tips.length; i++) {
      var tp = tips[i], cnt = 2 + ri(rng, 0, 2);
      for (var k = 0; k < cnt; k++) {
        var fx = tp[0] + (k - (cnt - 1) / 2) * 46 * s + M(rng, -8, 8) * s, fy = tp[1] - M(rng, 0, 14) * s - (k % 2) * 10 * s, R = M(rng, 34, 46) * s;
        var fan = [];
        for (var a = 0; a <= 10; a++) { var an = PI + (a / 10) * PI; fan.push([fx + Math.cos(an) * R, fy + Math.sin(an) * R * 0.62]); }
        fan.push([fx + R * 0.6, fy + 4 * s]); fan.push([fx - R * 0.6, fy + 4 * s]);
        art.shape(L(fan, true), greens[0], { shade: greens[1], lw: 1.8 });
        var vein = '';
        for (a = 1; a < 8; a++) { var an2 = PI + (a / 8) * PI; vein += 'M ' + lib.j(fx) + ' ' + lib.j(fy + 2) + ' L ' + lib.j(fx + Math.cos(an2) * R * 0.9) + ' ' + lib.j(fy + Math.sin(an2) * R * 0.56) + ' '; }
        art.line(vein, '#163522', 1.1);
      }
    }
    return perch;
  }

  function blossomBranch(art, rng, o) {
    // 매화·감나무 가지. o: x,y(시작), dir(1 오른쪽), len, s, kind('plum'|'persimmon'), flowerColor
    var s = o.s || 1, perch = [], dir = o.dir || 1;
    var main = [[o.x, o.y]], cx = o.x, cy = o.y, ang = o.ang != null ? o.ang : -0.35;
    for (var i = 0; i < 6; i++) { ang += M(rng, -0.45, 0.45); var st = o.len / 6; cx += Math.cos(ang) * st * dir; cy += Math.sin(ang) * st; main.push([cx, cy]); }
    art.shape(L(brushPts(main, 26 * s, 6 * s, 0.05), true), o.kind === 'persimmon' ? '#5a3b26' : '#4a3326', { shade: '#21150d', lw: 1.8 });
    var ends = [main[6]];
    for (i = 1; i < 5; i++) {
      var p = main[i], a2 = ang + (i % 2 ? -1 : 1) * M(rng, 0.6, 1.1), l2 = M(rng, 60, 130) * s;
      var q = [p, [p[0] + Math.cos(a2) * l2 * 0.5 * dir, p[1] + Math.sin(a2) * l2 * 0.5], [p[0] + Math.cos(a2 + 0.2) * l2 * dir, p[1] + Math.sin(a2 + 0.2) * l2]];
      art.shape(L(brushPts(q, 9 * s, 3 * s, 0), true), '#4a3326', { lw: 1.4 });
      ends.push(q[2]); perch.push([main[i][0], main[i][1] - 5 * s]);
    }
    var fl = [];
    for (i = 0; i < ends.length; i++) for (var k = 0; k < 2 + ri(rng, 0, 2); k++) fl.push([ends[i][0] + M(rng, -38, 38) * s, ends[i][1] + M(rng, -30, 30) * s]);
    for (i = 1; i < main.length; i++) if (chance(rng, 0.6)) fl.push([main[i][0] + M(rng, -20, 20) * s, main[i][1] + M(rng, -20, 10) * s]);
    if (o.kind === 'persimmon') {
      for (i = 0; i < fl.length; i++) {
        var f = fl[i], r = M(rng, 15, 21) * s;
        if (chance(rng, 0.45)) { art.shape(sm(function (q) { return q; }, ellPts(f[0] + 10 * s, f[1] - 4 * s, 20 * s, 9 * s, 12, M(rng, -0.8, 0.8))), '#5f8f45', { shade: '#355a27', lw: 1.4 }); continue; }
        art.shape(sm(function (q) { return q; }, ellPts(f[0], f[1], r, r * 0.92, 14)), '#e5782f', { shade: '#b24a1b', lw: 1.6 });
        art.shape(pl(function (q) { return q; }, [[f[0] - 7 * s, f[1] - r * 0.85], [f[0], f[1] - r * 1.15], [f[0] + 7 * s, f[1] - r * 0.85], [f[0], f[1] - r * 0.7]]), '#4f6b33', { lw: 1.2 });
      }
    } else {
      var fc = o.flowerColor || N(rng, [['#f7d9df', '#e7a1b0'], ['#fbf5ee', '#e6d6c6'], ['#f2b8c3', '#d77c90']]);
      for (i = 0; i < fl.length; i++) {
        var g = fl[i], R = M(rng, 9, 13) * s, pts = [];
        for (var a = 0; a < 30; a++) { var an = (a / 30) * PI * 2, rr = R * (0.72 + 0.28 * Math.abs(Math.cos(an * 2.5))); pts.push([g[0] + Math.cos(an) * rr, g[1] + Math.sin(an) * rr]); }
        art.shape(L(pts, true), fc[0], { shade: fc[1], lw: 1.2 });
        art.shape(sm(function (q) { return q; }, ellPts(g[0], g[1], 2.6 * s, 2.6 * s, 8)), '#e0a93a', { lw: 0.8 });
      }
    }
    return perch;
  }

  function rock(art, rng, x, y, w, h, col) {
    col = col || N(rng, [['#93b3a6', '#55786c'], ['#a8a39a', '#68625b'], ['#9fb0bd', '#5c6f80']]);
    var pts = [];
    for (var i = 0; i < 12; i++) { var a = PI + (i / 11) * PI; pts.push([x + Math.cos(a) * w * (0.85 + rng() * 0.25), y + Math.sin(a) * h * (0.8 + rng() * 0.3)]); }
    pts.push([x + w * 0.95, y + 4]); pts.push([x - w * 0.95, y + 4]);
    art.shape(L(pts, true), col[0], { shade: col[1], lw: 2.2 });
    for (i = 0; i < 2 + ri(rng, 0, 2); i++) art.shape(sm(function (q) { return q; }, ellPts(x + M(rng, -0.5, 0.5) * w, y - M(rng, 0.25, 0.7) * h, M(rng, 6, 14), M(rng, 4, 9), 10)), col[1], { lw: 1.2 });
    for (i = 0; i < 3; i++) { var sx = x + M(rng, -0.6, 0.6) * w, sy = y - M(rng, 0.1, 0.8) * h; art.line('M ' + lib.j(sx) + ' ' + lib.j(sy) + ' q 10 8 4 22', '#2f3b37', 1.2); }
  }

  function cloud(art, rng, x, y, w, h, col) {
    var pts = [], lobes = ri(rng, 4, 7), ph = rng() * PI;
    for (var i = 0; i < 48; i++) { var a = (i / 48) * PI * 2; var k = 1 + 0.2 * Math.abs(Math.sin(a * lobes + ph)); pts.push([x + Math.cos(a) * w * k, y + Math.sin(a) * h * k]); }
    art.shape(L(pts, true), col || '#f6efe2', { lw: 1.8, line: '#6d584a' });
    var sp = [];
    for (i = 0; i < 14; i++) { var t = i / 13, r = h * 0.55 * (1 - t * 0.8), an = t * PI * 2.6; sp.push([x - w * 0.25 + Math.cos(an) * r * 1.3, y + Math.sin(an) * r]); }
    art.line(L(sp), '#6d584a', 1.4);
  }

  function sunMoon(art, x, y, r, kind) {
    if (kind === 'sun') art.shape(sm(function (q) { return q; }, ellPts(x, y, r, r, 24)), '#d8452f', { shade: '#a72a1c', lw: 2 });
    else art.shape(sm(function (q) { return q; }, ellPts(x, y, r, r, 24)), '#f8f0d5', { shade: '#e3d3a4', lw: 1.6 });
  }

  function waves(art, rng, y0, col) {
    col = col || ['#3d6f9f', '#25507c'];
    art.shape(F([[0, y0], [W, y0 - 10], [W, H], [0, H]]), col[0], { shade: col[1], lw: 2 });
    for (var r = 0; r < 6; r++) {
      var yy = y0 + 22 + r * 34, d = '', step = 54 + r * 6, off = (r % 2) * step / 2;
      for (var x = -off; x < W + step; x += step) d += 'M ' + lib.j(x) + ' ' + lib.j(yy) + ' Q ' + lib.j(x + step * 0.25) + ' ' + lib.j(yy - 20) + ' ' + lib.j(x + step * 0.5) + ' ' + lib.j(yy) + ' ';
      if (yy < H) art.line(d, '#eef4f6', 2.4);
    }
    for (var k = 0; k < 4; k++) { var fx = M(rng, 40, 660); art.shape(sm(function (q) { return q; }, ellPts(fx, y0 - 2, M(rng, 16, 28), 8, 12)), '#eef4f6', { lw: 1.4, line: '#25507c' }); }
  }

  function lingzhi(art, rng, x, y, s) {
    var c = N(rng, ['#c0563a', '#b8483b', '#c96a3d']);
    for (var i = 0; i < 2 + ri(rng, 0, 1); i++) {
      var cx = x + (i - 1) * 26 * s, cy = y - M(rng, 26, 48) * s, R = M(rng, 16, 24) * s;
      art.line(ln(function (q) { return q; }, [[x + (i - 1) * 8 * s, y], [cx + 3, (y + cy) / 2], [cx, cy + 6]]), '#6b3a24', 3 * s);
      var pts = [];
      for (var a = 0; a <= 12; a++) { var an = PI + (a / 12) * PI; pts.push([cx + Math.cos(an) * R, cy + Math.sin(an) * R * 0.7 + Math.abs(Math.sin(an * 3)) * 3]); }
      pts.push([cx + R * 0.7, cy + 6 * s]); pts.push([cx - R * 0.7, cy + 6 * s]);
      art.shape(L(pts, true), c, { shade: '#7b2e1e', lw: 1.4 });
      art.line(ln(function (q) { return q; }, [[cx - R * 0.6, cy - R * 0.2], [cx, cy - R * 0.42], [cx + R * 0.6, cy - R * 0.2]]), '#6b2a1a', 1.1);
    }
  }

  // ---------- 동물 ----------
  // 까치·작은 새. o: x,y(발 위치), s, flip, kind('magpie'|'song'), col, fly
  function bird(art, rng, o) {
    var t = xf({ x: o.x, y: o.y, s: o.s || 1, flip: o.flip, rot: o.rot || 0 });
    var mag = o.kind !== 'song';
    var col = o.col || (mag ? { body: '#1d1c21', belly: '#f7f3ea', wing: '#23324f', patch: '#f1efe8' } : N(rng, [
      { body: '#3f6ea5', belly: '#f2d27a', wing: '#2c4f7c', patch: '#e9eef3' },
      { body: '#b2533e', belly: '#f3e2c4', wing: '#7a3b2c', patch: '#f3ead9' },
      { body: '#5f8a4c', belly: '#f1e6b5', wing: '#3d6534', patch: '#eef0dc' }]));
    var tl = mag ? 1 : 0.42;
    art.shape(sm(t, [[-24, -36], [-60 * tl - 40, -12 + 18 * tl], [-64 * tl - 40, -4 + 22 * tl], [-20, -26]]), col.body, { lw: 1.6 });
    if (!o.fly) { art.line(ln(t, [[0, -20], [-2, -8], [0, 0]]), '#3a2e28', 2); art.line(ln(t, [[8, -20], [9, -8], [11, 0]]), '#3a2e28', 2); art.line('M ' + t([-6, 0]).map(lib.j).join(' ') + ' L ' + t([14, 0]).map(lib.j).join(' '), '#3a2e28', 1.6); }
    art.shape(sm(t, ellPts(0, -32, 30, 17, 18, -0.28)), col.body, { lw: 1.8 });
    art.shape(sm(t, ellPts(8, -26, 17, 9, 14, -0.15)), col.belly, { lw: 1.4 });
    if (o.fly) {
      art.shape(sm(t, [[-6, -40], [-30, -88], [10, -100], [30, -86], [16, -44]]), col.wing, { lw: 1.6 });
      art.shape(sm(t, [[-10, -70], [8, -88], [20, -82], [6, -60]]), col.patch, { lw: 1.2 });
    } else {
      art.shape(sm(t, [[-22, -40], [6, -46], [20, -36], [2, -24], [-26, -28]]), col.wing, { lw: 1.6 });
      art.shape(sm(t, [[-14, -38], [6, -42], [12, -36], [-8, -33]]), col.patch, { lw: 1.1 });
    }
    art.shape(sm(t, ellPts(26, -50, 12.5, 12, 14)), col.body, { lw: 1.8 });
    art.shape(pl(t, [[35, -54], [50, -50], [35, -45]]), '#2b2622', { lw: 1.2 });
    art.shape(sm(t, ellPts(29, -53, 3, 3, 8)), '#f6f1e3', { lw: 0.8 });
    art.shape(sm(t, ellPts(29.6, -53, 1.6, 1.6, 6)), '#111111', { lw: 0.5 });
  }

  // 민화 호랑이. o: x,y(발 위치), s, flip
  function tiger(art, rng, o, lvl) {
    var t = xf({ x: o.x, y: o.y, s: o.s || 1, flip: o.flip });
    var fur = N(rng, [['#e8a13f', '#b8691f'], ['#e3943a', '#a95a1c'], ['#ecb24f', '#c07a26']]), cream = '#f8efdd', STR = '#2a1f1a';
    art.shape(brush([[-110, -60], [-150, -110], [-140, -180], [-112, -210], [-96, -200]].map(t), 26 * (o.s || 1), 14 * (o.s || 1), 0.05), fur[0], { shade: fur[1], lw: 2.2 });
    for (var i = 0; i < 4; i++) { var y0 = -100 - i * 26; art.line(ln(t, [[-158 + i * 2, y0], [-146, y0 + 6], [-132 + i * 3, y0 + 2]]), STR, 5); }
    art.shape(sm(t, [[-125, -40], [-128, -95], [-95, -140], [-30, -160], [30, -150], [62, -110], [70, -50], [60, -8], [-118, -6]]), fur[0], { shade: fur[1], lw: 2.4 });
    art.shape(sm(t, [[-135, -60], [-104, -96], [-62, -80], [-56, -16], [-78, -2], [-134, -6]]), fur[0], { shade: fur[1], lw: 2.2 });
    art.shape(sm(t, [[10, -70], [34, -60], [40, -30], [22, -12], [2, -30]]), cream, { lw: 1.6 });
    art.shape(sm(t, [[18, -78], [48, -78], [50, -6], [14, -6]]), fur[0], { shade: fur[1], lw: 2.2 });
    art.shape(sm(t, [[44, -80], [72, -80], [76, -8], [42, -8]]), fur[0], { shade: fur[1], lw: 2.2 });
    art.shape(sm(t, ellPts(32, -6, 20, 10, 12)), cream, { lw: 1.8 });
    art.shape(sm(t, ellPts(60, -6, 20, 10, 12)), cream, { lw: 1.8 });
    art.line('M ' + t([26, -12]).map(lib.j).join(' ') + ' L ' + t([26, -2]).map(lib.j).join(' ') + ' M ' + t([38, -12]).map(lib.j).join(' ') + ' L ' + t([38, -2]).map(lib.j).join(' ') + ' M ' + t([54, -12]).map(lib.j).join(' ') + ' L ' + t([54, -2]).map(lib.j).join(' ') + ' M ' + t([66, -12]).map(lib.j).join(' ') + ' L ' + t([66, -2]).map(lib.j).join(' '), STR, 1.6);
    var sb = 5 + lvl * 2;
    for (i = 0; i < sb; i++) { var sx = -110 + i * (150 / sb); art.line(ln(t, [[sx, -150 + Math.abs(sx) * 0.05], [sx + 10, -122], [sx + 4, -96]]), STR, 6); }
    for (i = 0; i < 3; i++) { art.line(ln(t, [[-128, -60 + i * 16], [-110, -54 + i * 16], [-96, -60 + i * 16]]), STR, 5); art.line(ln(t, [[20, -60 + i * 16], [32, -56 + i * 16]]), STR, 4); art.line(ln(t, [[46, -62 + i * 16], [60, -58 + i * 16]]), STR, 4); }
    art.shape(sm(t, ellPts(14, -235, 20, 20, 12)), fur[0], { lw: 2 });
    art.shape(sm(t, ellPts(106, -235, 20, 20, 12)), fur[0], { lw: 2 });
    art.shape(sm(t, ellPts(14, -233, 10, 10, 10)), '#f1cfae', { lw: 1.2 });
    art.shape(sm(t, ellPts(106, -233, 10, 10, 10)), '#f1cfae', { lw: 1.2 });
    var hd = [];
    for (i = 0; i < 28; i++) { var a = (i / 28) * PI * 2; hd.push([60 + Math.cos(a) * 74 * (1 + 0.06 * Math.abs(Math.sin(a * 6))), -180 + Math.sin(a) * 64]); }
    art.shape(sm(t, hd), fur[0], { shade: fur[1], lw: 2.6 });
    art.shape(sm(t, [[14, -150], [40, -168], [80, -168], [106, -150], [96, -124], [60, -116], [24, -124]]), cream, { lw: 1.8 });
    for (i = 0; i < 3; i++) art.line(ln(t, [[44 + i * 16, -236], [46 + i * 16, -222], [42 + i * 16, -210]]), STR, 4.5);
    art.line(ln(t, [[0, -200], [14, -196], [24, -186]]), STR, 5); art.line(ln(t, [[120, -200], [106, -196], [96, -186]]), STR, 5);
    var look = o.look != null ? o.look : M(rng, -4, 4);
    [[36, -186], [86, -186]].forEach(function (e) {
      art.shape(sm(t, ellPts(e[0], e[1], 17, 16, 16)), '#f4d040', { lw: 2.2 });
      art.shape(sm(t, ellPts(e[0] + look, e[1] + 1, 9, 10, 12)), '#1c1714', { lw: 1 });
      art.shape(sm(t, ellPts(e[0] + look - 3, e[1] - 3, 2.6, 2.6, 8)), '#ffffff', { lw: 0.4 });
    });
    art.shape(pl(t, [[50, -160], [70, -160], [60, -147]]), '#3a2622', { lw: 1.4 });
    art.line(ln(t, [[60, -147], [60, -138], [50, -132]]), STR, 2); art.line(ln(t, [[60, -138], [70, -132]]), STR, 2);
    art.line('M ' + t([24, -146]).map(lib.j).join(' ') + ' L ' + t([-14, -152]).map(lib.j).join(' ') + ' M ' + t([24, -140]).map(lib.j).join(' ') + ' L ' + t([-12, -136]).map(lib.j).join(' ') + ' M ' + t([96, -146]).map(lib.j).join(' ') + ' L ' + t([134, -152]).map(lib.j).join(' ') + ' M ' + t([96, -140]).map(lib.j).join(' ') + ' L ' + t([132, -136]).map(lib.j).join(' '), STR, 1.4);
  }

  // 학. o: x,y(발), s, flip, fly
  function crane(art, rng, o) {
    var t = xf({ x: o.x, y: o.y, s: o.s || 1, flip: o.flip, rot: o.rot || 0 });
    var BL = '#1f1f22', WH = '#fbfaf5';
    if (o.fly) {
      art.shape(sm(t, [[-20, -8], [-60, -70], [-40, -120], [-10, -60], [10, -10]]), WH, { shade: '#d7dde0', lw: 1.8 });
      art.shape(sm(t, [[-58, -72], [-70, -112], [-42, -124], [-40, -104]]), BL, { lw: 1.4 });
      art.line(ln(t, [[-40, -10], [-100, 0], [-130, 4]]), '#3b3b3b', 3);
      art.line(ln(t, [[-40, -4], [-98, 8], [-128, 14]]), '#3b3b3b', 3);
      art.shape(sm(t, ellPts(0, 0, 58, 20, 18, -0.08)), WH, { shade: '#d7dde0', lw: 1.8 });
      art.shape(sm(t, [[-50, -4], [-86, -6], [-92, 10], [-54, 12]]), BL, { lw: 1.4 });
      art.shape(sm(t, [[-10, 10], [-50, 70], [-26, 112], [0, 60], [20, 14]]), WH, { shade: '#d7dde0', lw: 1.8 });
      art.shape(sm(t, [[-46, 72], [-58, 108], [-30, 116], [-28, 96]]), BL, { lw: 1.4 });
      art.shape(brush([[48, -6], [80, -14], [110, -20]].map(t), 13 * (o.s || 1), 9 * (o.s || 1), 0), BL, { lw: 1.4 });
      art.shape(sm(t, ellPts(116, -21, 10, 9, 12)), BL, { lw: 1.2 });
      art.shape(sm(t, ellPts(116, -28, 5, 4, 8)), '#d0342c', { lw: 0.8 });
      art.shape(pl(t, [[124, -24], [160, -20], [124, -17]]), '#9c8a5a', { lw: 1.1 });
      return;
    }
    art.line(ln(t, [[0, 0], [-3, -60], [-4, -112]]), '#3b3b3b', 4.5);
    art.line(ln(t, [[16, 0], [14, -60], [8, -112]]), '#3b3b3b', 4.5);
    art.line('M ' + t([-14, 0]).map(lib.j).join(' ') + ' L ' + t([8, 0]).map(lib.j).join(' ') + ' M ' + t([4, 0]).map(lib.j).join(' ') + ' L ' + t([26, 0]).map(lib.j).join(' '), '#3b3b3b', 2.2);
    art.shape(sm(t, [[-40, -150], [-86, -150], [-104, -120], [-70, -112], [-36, -128]]), BL, { lw: 1.6 });
    art.shape(sm(t, ellPts(0, -146, 62, 33, 20, -0.2)), WH, { shade: '#d4dadd', lw: 2 });
    art.line(ln(t, [[-40, -152], [-10, -160], [26, -150]]), '#8a8f92', 1.2); art.line(ln(t, [[-46, -140], [-12, -146], [20, -138]]), '#8a8f92', 1.2);
    var nk = o.bow ? [[40, -168], [70, -190], [82, -160], [96, -140]] : [[40, -168], [58, -214], [44, -250], [52, -276]];
    art.shape(brush(nk.map(t), 16 * (o.s || 1), 10 * (o.s || 1), 0), BL, { lw: 1.4 });
    var hp = nk[nk.length - 1];
    art.shape(sm(t, ellPts(hp[0] + 4, hp[1] - 4, 12, 11, 12)), BL, { lw: 1.2 });
    art.shape(sm(t, ellPts(hp[0] + 2, hp[1] - 13, 6, 4.5, 8)), '#d0342c', { lw: 0.8 });
    art.shape(pl(t, [[hp[0] + 12, hp[1] - 7], [hp[0] + 50, hp[1] + (o.bow ? 14 : 0)], [hp[0] + 12, hp[1] + 1]]), '#9c8a5a', { lw: 1.1 });
    art.shape(sm(t, ellPts(hp[0] + 6, hp[1] - 6, 2.2, 2.2, 6)), '#f2e9cf', { lw: 0.4 });
  }

  // 잉어. o: x,y(가운데), s, flip, rot, col
  function carp(art, rng, o) {
    var t = xf({ x: o.x, y: o.y, s: o.s || 1, flip: o.flip, rot: o.rot || 0 });
    var c = o.col || N(rng, [['#e0703a', '#b2471d'], ['#e3b23c', '#b9821e'], ['#c8452e', '#8f2a1a'], ['#d9d4c7', '#9b9484']]);
    art.shape(sm(t, [[-108, 0], [-160, -46], [-150, 0], [-160, 46]]), c[0], { shade: c[1], lw: 1.8 });
    art.shape(sm(t, [[-40, -40], [0, -74], [46, -44]]), c[0], { shade: c[1], lw: 1.6 });
    art.shape(sm(t, [[10, 34], [-6, 62], [26, 40]]), c[0], { lw: 1.4 });
    art.shape(sm(t, [[-60, 30], [-80, 54], [-46, 36]]), c[0], { lw: 1.4 });
    art.shape(sm(t, [[-112, 0], [-62, -40], [20, -48], [88, -28], [122, -2], [90, 24], [20, 40], [-62, 32]]), c[0], { shade: c[1], lw: 2.2 });
    var sc = '';
    for (var r = -1; r <= 1; r++) for (var x = -72 + (r % 2 ? 10 : 0); x < 70; x += 22) { var y = r * 15; sc += 'M ' + t([x - 8, y]).map(lib.j).join(' ') + ' Q ' + t([x, y + 9]).map(lib.j).join(' ') + ' ' + t([x + 8, y]).map(lib.j).join(' ') + ' '; }
    art.line(sc, c[1], 1.4);
    art.line(ln(t, [[70, -34], [62, -4], [72, 22]]), c[1], 1.6);
    art.shape(sm(t, ellPts(92, -10, 6.5, 6.5, 10)), '#f7f2e2', { lw: 1 });
    art.shape(sm(t, ellPts(93, -10, 3.4, 3.4, 8)), '#151210', { lw: 0.5 });
    art.line(ln(t, [[118, 4], [134, 20], [128, 38]]), '#5a3a28', 1.3); art.line(ln(t, [[116, 8], [126, 30], [116, 46]]), '#5a3a28', 1.3);
  }

  function peony(art, rng, x, y, R, col) {
    col = col || N(rng, [['#f5c1cc', '#e07a95', '#c13f61'], ['#f9f1ea', '#ead8cc', '#d9b8a6'], ['#e65a5a', '#c73b3e', '#8e2330'], ['#f1d27a', '#e2ad3c', '#b8801f']]);
    for (var ring = 0; ring < 3; ring++) {
      var rr = R * (1 - ring * 0.27), pts = [], lob = 7 - ring, ph = rng() * PI;
      for (var i = 0; i < 42; i++) { var a = (i / 42) * PI * 2, k = 0.82 + 0.18 * Math.abs(Math.cos(a * lob / 2 + ph)); pts.push([x + Math.cos(a) * rr * k, y + Math.sin(a) * rr * k * 0.86 - ring * R * 0.08]); }
      art.shape(L(pts, true), col[ring], { shade: col[Math.min(2, ring + 1)], lw: 1.5 });
    }
    art.shape(sm(function (q) { return q; }, ellPts(x, y - R * 0.2, R * 0.16, R * 0.12, 10)), '#e8b93c', { lw: 1 });
  }
  function leaf3(art, rng, x, y, s, rot) {
    for (var i = -1; i <= 1; i++) art.shape(sm(function (q) { return q; }, ellPts(x + Math.cos(rot + i * 0.7) * 22 * s, y + Math.sin(rot + i * 0.7) * 22 * s, 24 * s, 10 * s, 12, rot + i * 0.7)), '#4f8a4b', { shade: '#2e5a2f', lw: 1.4 });
  }
  function butterfly(art, rng, x, y, s) {
    var c = N(rng, [['#e8c14a', '#3c3227'], ['#e48a5a', '#3c2a22'], ['#8fb4d8', '#2b3442']]), a = M(rng, -0.4, 0.4);
    var t = xf({ x: x, y: y, s: s, rot: a });
    art.shape(sm(t, ellPts(-16, -10, 17, 12, 12, 0.5)), c[0], { lw: 1.4 }); art.shape(sm(t, ellPts(16, -10, 17, 12, 12, -0.5)), c[0], { lw: 1.4 });
    art.shape(sm(t, ellPts(-10, 10, 10, 8, 10, -0.4)), c[0], { lw: 1.2 }); art.shape(sm(t, ellPts(10, 10, 10, 8, 10, 0.4)), c[0], { lw: 1.2 });
    art.shape(sm(t, ellPts(0, 0, 3, 14, 8)), c[1], { lw: 1 });
    art.line(ln(t, [[0, -12], [-6, -24], [-10, -28]]), c[1], 1.2); art.line(ln(t, [[0, -12], [6, -24], [10, -28]]), c[1], 1.2);
  }

  function deer(art, rng, o) {
    var t = xf({ x: o.x, y: o.y, s: o.s || 1, flip: o.flip });
    var fur = N(rng, [['#c98a4b', '#8f5a2a'], ['#d39a5a', '#9a6531'], ['#b9773f', '#7c4b22']]);
    [[-50, -100, -56, 0], [-30, -100, -26, 0], [40, -96, 36, 0], [58, -96, 62, 0]].forEach(function (g) { art.shape(brush([t([g[0], g[1]]), t([(g[0] + g[2]) / 2, -50]), t([g[2], g[3]])], 12 * (o.s || 1), 7 * (o.s || 1), 0), fur[0], { lw: 1.6 }); });
    art.shape(sm(t, ellPts(4, -118, 74, 34, 20, -0.05)), fur[0], { shade: fur[1], lw: 2 });
    art.shape(sm(t, [[-74, -128], [-90, -140], [-80, -118]]), '#f4ecdc', { lw: 1.2 });
    art.shape(brush([[56, -128], [76, -170], [86, -196]].map(t), 30 * (o.s || 1), 18 * (o.s || 1), 0), fur[0], { lw: 1.8 });
    art.shape(sm(t, [[74, -208], [120, -200], [126, -186], [90, -182], [74, -190]]), fur[0], { shade: fur[1], lw: 1.8 });
    art.shape(sm(t, ellPts(80, -214, 12, 6, 10, -0.8)), fur[0], { lw: 1.2 });
    art.shape(sm(t, ellPts(98, -198, 3, 3, 8)), '#1a1512', { lw: 0.6 });
    art.line(ln(t, [[86, -212], [80, -246], [66, -270]]) + ' ' + ln(t, [[82, -238], [98, -258]]) + ' ' + ln(t, [[74, -258], [60, -262]]), '#6a4a2c', 3.5);
    art.line(ln(t, [[94, -210], [100, -244], [96, -272]]) + ' ' + ln(t, [[99, -240], [116, -256]]), '#6a4a2c', 3.5);
    for (var i = 0; i < 9; i++) art.shape(sm(t, ellPts(M(rng, -50, 50), M(rng, -138, -102), 4.5, 3.5, 8)), '#f4ecdc', { lw: 0.6 });
  }

  function books(art, rng, x, y, s) {
    var pal = Ga(rng, ['#2f5d7c', '#b5452f', '#3f7a52', '#d0a13c', '#6b4a7a', '#26445a', '#a8653a']), yy = y, n = 3 + ri(rng, 0, 3);
    for (var i = 0; i < n; i++) {
      var w = M(rng, 150, 210) * s, h = M(rng, 18, 30) * s, dx = M(rng, -14, 14) * s, d = 26 * s, c = pal[i % pal.length];
      art.shape(F([[x - w / 2 + dx, yy - h], [x + w / 2 + dx, yy - h], [x + w / 2 + dx, yy], [x - w / 2 + dx, yy]]), c, { lw: 1.8 });
      art.shape(F([[x - w / 2 + dx, yy - h], [x - w / 2 + dx + d, yy - h - d * 0.6], [x + w / 2 + dx + d, yy - h - d * 0.6], [x + w / 2 + dx, yy - h]]), '#f3e8cf', { lw: 1.6 });
      art.shape(F([[x + w / 2 + dx, yy - h], [x + w / 2 + dx + d, yy - h - d * 0.6], [x + w / 2 + dx + d, yy - d * 0.6], [x + w / 2 + dx, yy]]), '#e8d9b8', { lw: 1.6 });
      art.line('M ' + lib.j(x - w / 2 + dx + 14 * s) + ' ' + lib.j(yy - h) + ' v ' + lib.j(h) + ' M ' + lib.j(x - w / 2 + dx + 28 * s) + ' ' + lib.j(yy - h) + ' v ' + lib.j(h), '#f3e8cf', 1.4);
      yy -= h;
    }
    return yy;
  }
  function vase(art, rng, x, y, s) {
    var c = N(rng, [['#e6eef0', '#2f5d7c'], ['#cfe0d4', '#3f7a52'], ['#f3e6cc', '#b5452f']]);
    art.shape(sm(function (q) { return q; }, [[x - 18 * s, y - 120 * s], [x + 18 * s, y - 120 * s], [x + 14 * s, y - 100 * s], [x + 44 * s, y - 60 * s], [x + 36 * s, y - 8 * s], [x - 36 * s, y - 8 * s], [x - 44 * s, y - 60 * s], [x - 14 * s, y - 100 * s]]), c[0], { lw: 2 });
    art.line(L([[x - 36 * s, y - 64 * s], [x - 10 * s, y - 80 * s], [x + 12 * s, y - 56 * s], [x + 36 * s, y - 70 * s]]) + ' ' + L([[x - 24 * s, y - 40 * s], [x, y - 30 * s], [x + 24 * s, y - 42 * s]]), c[1], 2.4);
    for (var i = 0; i < 3; i++) { var fx = x + (i - 1) * 34 * s, fy = y - M(rng, 160, 200) * s; art.line(ln(function (q) { return q; }, [[x + (i - 1) * 6 * s, y - 118 * s], [fx, fy + 20 * s]]), '#4a6b3a', 2.2); peony(art, rng, fx, fy, M(rng, 20, 28) * s); }
  }
  function fruit(art, rng, x, y, s) {
    art.shape(sm(function (q) { return q; }, ellPts(x, y - 30 * s, 70 * s, 14 * s, 18)), '#c9b48c', { lw: 1.6 });
    var k = 2 + ri(rng, 0, 2);
    for (var i = 0; i < k; i++) {
      var fx = x + (i - (k - 1) / 2) * 36 * s, fy = y - 52 * s - (i % 2) * 10 * s, pe = chance(rng, 0.5);
      art.shape(sm(function (q) { return q; }, ellPts(fx, fy, 22 * s, 21 * s, 14)), pe ? '#f0b1a0' : '#c8452e', { shade: pe ? '#d66f5c' : '#8f2a1a', lw: 1.6 });
      if (pe) art.shape(sm(function (q) { return q; }, ellPts(fx + 12 * s, fy - 20 * s, 14 * s, 6 * s, 10, -0.5)), '#5f8f45', { lw: 1.2 });
      else art.shape(pl(function (q) { return q; }, [[fx - 7 * s, fy - 19 * s], [fx, fy - 30 * s], [fx + 7 * s, fy - 19 * s]]), '#8f2a1a', { lw: 1.2 });
    }
  }

  // ---------- 수묵 소재 ----------
  function mountains(art, rng, lvl, o) {
    o = o || {};
    var layers = 2 + Math.min(2, lvl), out = [];
    for (var li = 0; li < layers; li++) {
      var far = li < layers - 1, base = (o.low ? 470 : 400) + li * (o.low ? 90 : 110), np = far ? ri(rng, 2, 3) : ri(rng, 1, 2), pk = [];
      for (var p = 0; p < np; p++) pk.push({ x: M(rng, 40, 660), h: (far ? M(rng, 150, 260) : M(rng, 110, 200)) * (o.low ? 0.75 : 1), w: M(rng, 90, 190) });
      var ridge = [];
      for (var x = -30; x <= W + 30; x += 18) {
        var y = base - 10;
        for (p = 0; p < np; p++) { var d = (x - pk[p].x) / pk[p].w; y = Math.min(y, base - pk[p].h * Math.exp(-d * d) - 10); }
        ridge.push([x, y + (rng() - 0.5) * 8]);
      }
      var bot = [];
      for (x = W + 30; x >= -30; x -= 70) bot.push([x, base + 30 + (rng() - 0.5) * 24]);
      var poly = L(ridge.concat(bot), true);
      art.line(L(ridge), INK, far ? 1.5 : 2.6);
      var texN = 8 + lvl * 8;
      for (var k = 0; k < texN; k++) {
        var rp = ridge[1 + Math.floor(rng() * (ridge.length - 2))];
        if (rp[1] > base - 30) continue;
        var len = M(rng, 16, Math.min(60, base - rp[1]));
        art.line('M ' + lib.j(rp[0]) + ' ' + lib.j(rp[1] + 6) + ' q ' + lib.j(M(rng, -8, 8)) + ' ' + lib.j(len / 2) + ' ' + lib.j(M(rng, -14, 14)) + ' ' + lib.j(len), INK, far ? 0.8 : 1.2);
      }
      art.wash(poly, far ? 0.16 + li * 0.05 : 0.34);
      art.tint(poly, far ? N(rng, ['#7f97b3', '#8fa3b8']) : N(rng, ['#8aa58a', '#a6b88f', '#b9a676']), far ? 0.26 : 0.32);
      out.push({ ridge: ridge.filter(function (q) { return q[0] > 40 && q[0] < 660; }), base: base });
    }
    return out;
  }
  function inkPine(art, rng, x, y, h) {
    var tr = curvePts(rng, x, y, x + M(rng, -20, 20), y - h, 5, h * 0.08);
    art.brush(brush(tr, h * 0.09, h * 0.035, 0), INK, 0.85);
    for (var i = 0; i < 3 + ri(rng, 0, 2); i++) {
      var p = tr[1 + Math.floor(rng() * (tr.length - 1))], dir = chance(rng, 0.5) ? 1 : -1, ex = p[0] + dir * M(rng, 0.25, 0.5) * h, ey = p[1] - M(rng, 0, 0.15) * h;
      art.line(ln(function (q) { return q; }, [p, [(p[0] + ex) / 2, (p[1] + ey) / 2 + 4], [ex, ey]]), INK, Math.max(1.2, h * 0.02));
      for (var k = 0; k < 8; k++) { var nx = ex + M(rng, -h * 0.17, h * 0.17), ny = ey + M(rng, -h * 0.07, h * 0.03), r = h * M(rng, 0.06, 0.1), d = ''; for (var a = 0; a < 7; a++) { var an = PI + 0.3 + (a / 6) * (PI - 0.6); d += 'M ' + lib.j(nx) + ' ' + lib.j(ny) + ' l ' + lib.j(Math.cos(an) * r) + ' ' + lib.j(Math.sin(an) * r * 0.6) + ' '; } art.line(d, INK, 1); }
      art.tint(sm(function (q) { return q; }, ellPts(ex, ey - h * 0.04, h * 0.16, h * 0.06, 12)), '#6f8f5a', 0.28);
    }
  }
  function pavilion(art, x, y, s) {
    art.line('M ' + lib.j(x - 34 * s) + ' ' + lib.j(y - 40 * s) + ' Q ' + lib.j(x) + ' ' + lib.j(y - 70 * s) + ' ' + lib.j(x + 34 * s) + ' ' + lib.j(y - 40 * s) + ' M ' + lib.j(x - 22 * s) + ' ' + lib.j(y - 42 * s) + ' V ' + lib.j(y) + ' M ' + lib.j(x + 22 * s) + ' ' + lib.j(y - 42 * s) + ' V ' + lib.j(y) + ' M ' + lib.j(x - 30 * s) + ' ' + lib.j(y) + ' H ' + lib.j(x + 30 * s), INK, 2);
    art.tint(F([[x - 34 * s, y - 40 * s], [x, y - 64 * s], [x + 34 * s, y - 40 * s]]), '#b5544a', 0.55);
  }
  function boat(art, x, y, s) {
    art.line('M ' + lib.j(x - 40 * s) + ' ' + lib.j(y) + ' Q ' + lib.j(x) + ' ' + lib.j(y + 16 * s) + ' ' + lib.j(x + 44 * s) + ' ' + lib.j(y - 4 * s) + ' M ' + lib.j(x + 6 * s) + ' ' + lib.j(y + 2 * s) + ' l 0 ' + lib.j(-26 * s) + ' M ' + lib.j(x - 4 * s) + ' ' + lib.j(y - 22 * s) + ' l 20 0 M ' + lib.j(x + 30 * s) + ' ' + lib.j(y - 2 * s) + ' L ' + lib.j(x + 70 * s) + ' ' + lib.j(y - 44 * s), INK, 2);
    art.brush(sm(function (q) { return q; }, ellPts(x + 6 * s, y - 30 * s, 9 * s, 5 * s, 10)), INK, 0.8);
    for (var i = 0; i < 3; i++) art.line('M ' + lib.j(x - 70 * s + i * 24) + ' ' + lib.j(y + 18 + i * 6) + ' h ' + lib.j(50 - i * 8), INK, 1);
  }
  function geese(art, rng, n) {
    var cx = M(rng, 180, 520), cy = M(rng, 90, 180);
    for (var i = 0; i < n; i++) { var x = cx + i * 26 + M(rng, -8, 8), y = cy + Math.abs(i - n / 2) * 10 + M(rng, -6, 6); art.line('M ' + lib.j(x - 8) + ' ' + lib.j(y - 4) + ' Q ' + lib.j(x - 3) + ' ' + lib.j(y) + ' ' + lib.j(x) + ' ' + lib.j(y) + ' Q ' + lib.j(x + 3) + ' ' + lib.j(y) + ' ' + lib.j(x + 8) + ' ' + lib.j(y - 5), INK, 1.6); }
  }
  function bamboo(art, rng, x, y, h, tone) {
    var segs = 4 + ri(rng, 0, 2), sh = h / segs, lean = M(rng, -0.12, 0.12), w = M(rng, 12, 18), nodes = [];
    for (var i = 0; i < segs; i++) {
      var y0 = y - i * sh, y1 = y0 - sh + 6, x0 = x + lean * (y - y0), x1 = x + lean * (y - y1);
      art.brush(brush([[x0, y0 - 3], [(x0 + x1) / 2, (y0 + y1) / 2], [x1, y1]], w, w * 0.92, -0.08), INK, tone);
      art.line('M ' + lib.j(x1 - w * 0.6) + ' ' + lib.j(y1 + 1) + ' q ' + lib.j(w * 0.6) + ' -5 ' + lib.j(w * 1.2) + ' 0', INK, 2.4);
      nodes.push([x1, y1]);
    }
    art.tint(brush([[x, y], [x + lean * h, y - h]], w * 1.1, w), '#7f9f6a', 0.3);
    return nodes;
  }
  function bambooLeaves(art, rng, p, dir, n, tone) {
    var bx = p[0] + dir * M(rng, 20, 60), by = p[1] - M(rng, 10, 50);
    art.line(ln(function (q) { return q; }, [p, [(p[0] + bx) / 2, (p[1] + by) / 2 - 6], [bx, by]]), INK, 1.6);
    for (var i = 0; i < n; i++) {
      var a = (dir > 0 ? 0.2 : PI - 0.2) + (i - (n - 1) / 2) * 0.5 + M(rng, -0.15, 0.15) + 0.6, L0 = M(rng, 60, 110);
      var pts = [[bx, by], [bx + Math.cos(a) * L0 * 0.5, by + Math.sin(a) * L0 * 0.5 + 4], [bx + Math.cos(a) * L0, by + Math.sin(a) * L0]];
      art.brush(brush(pts, 3, 1, 4.5), INK, tone * M(rng, 0.75, 1));
    }
  }
  function orchidLeaves(art, rng, x, y, n) {
    for (var i = 0; i < n; i++) {
      var a = -PI / 2 + (i - (n - 1) / 2) * M(rng, 0.18, 0.3), L0 = M(rng, 200, 380), bend = M(rng, 0.6, 1.4) * (i < n / 2 ? -1 : 1);
      var pts = [];
      for (var k = 0; k <= 6; k++) { var u = k / 6, aa = a + bend * u * u; pts.push([x + Math.cos(a) * L0 * u * 0.6 + Math.cos(aa) * L0 * u * 0.4, y + Math.sin(a) * L0 * u * 0.6 + Math.sin(aa) * L0 * u * 0.4 + 60 * u * u * Math.abs(bend)]); }
      var wd = [];
      art.brush(L(brushPts(pts, 4, 1, 1.6), true), INK, M(rng, 0.7, 0.95));
    }
  }
  function orchidFlower(art, rng, x, y, s) {
    for (var i = 0; i < 5; i++) { var a = -PI / 2 + (i - 2) * 0.62, l = M(rng, 22, 32) * s; art.brush(brush([[x, y], [x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5], [x + Math.cos(a) * l, y + Math.sin(a) * l]], 2, 1, 3), INK, 0.55); }
    art.tint(sm(function (q) { return q; }, ellPts(x, y - 12 * s, 18 * s, 14 * s, 12)), '#b9c98a', 0.45);
    art.brush(sm(function (q) { return q; }, ellPts(x, y - 4 * s, 2.5 * s, 2.5 * s, 6)), '#7a2b22', 0.9);
  }
  function lotus(art, rng, x, y, s, col) {
    col = col || '#e79aae';
    art.line(ln(function (q) { return q; }, [[x, y + 40 * s], [x + 6 * s, y + 160 * s], [x - 4 * s, y + 320 * s]]), INK, 2.2);
    var petals = [[-0.9, 0.9], [-0.45, 1.05], [0, 1.15], [0.45, 1.05], [0.9, 0.9]];
    petals.forEach(function (pp) { var a = -PI / 2 + pp[0], l = 60 * s * pp[1]; art.shape(L([[x, y + 20 * s], [x + Math.cos(a - 0.22) * l * 0.6, y + Math.sin(a - 0.22) * l * 0.6], [x + Math.cos(a) * l, y + Math.sin(a) * l + 20 * s], [x + Math.cos(a + 0.22) * l * 0.6, y + Math.sin(a + 0.22) * l * 0.6]], true), col, { lw: 1.6, sumukLine: 1.4 }); });
  }
  function lotusLeaf(art, rng, x, y, s) {
    var pts = ellPts(x, y, 110 * s, 46 * s, 22, M(rng, -0.2, 0.2));
    art.line(sm(function (q) { return q; }, pts), INK, 1.8);
    var v = ''; for (var i = 0; i < 9; i++) { var a = (i / 9) * PI * 2; v += 'M ' + lib.j(x) + ' ' + lib.j(y) + ' L ' + lib.j(x + Math.cos(a) * 96 * s) + ' ' + lib.j(y + Math.sin(a) * 40 * s) + ' '; }
    art.line(v, INK, 1);
    art.wash(sm(function (q) { return q; }, pts), M(rng, 0.45, 0.7));
    art.tint(sm(function (q) { return q; }, pts), '#6f9a5a', 0.5);
    art.line(ln(function (q) { return q; }, [[x, y], [x + 4, y + 150], [x - 6, y + 320]]), INK, 2);
  }

  // ---------- 템플릿 ----------
  function pack(b, title, desc, theme, subj, palette) { return { b: b, title: title, description: desc, palette: palette || ['#d8452f', '#e8a13f', '#3d6f9f', '#2f6b45', '#f7d9df', '#1d1c21', '#f8efdd', '#7b4d2c'], key: theme + ':' + subj }; }
  var paper = '#efe2c3';

  function minhwaBase(art, rng) { art.bg(F([[0, 0], [W, 0], [W, H], [0, H]]), N(rng, ['#efe2c3', '#f1e6cc', '#ebdcbc'])); }
  function ground(art, rng, y) { art.shape(L([[-20, y + 10], [180, y - 12], [420, y + 6], [720, y - 8], [720, H + 10], [-20, H + 10]], false) + ' Z', N(rng, ['#c9b98c', '#bfb187', '#cdbf96']), { shade: '#9c8b62', lw: 1.8 }); }

  var templates = [];
  function tpl(theme, subj, make) { templates.push({ key: theme + ':' + subj, theme: theme, subj: subj, make: make }); }

  // 민화 · 까치
  tpl('minhwa', 'magpie', function (rng, lvl) {
    var art = new Art(); minhwaBase(art, rng);
    var host = N(rng, ['pine', 'plum', 'persimmon']), n = lvl === 0 ? ri(rng, 1, 2) : lvl === 1 ? ri(rng, 1, 4) : ri(rng, 2, 10);
    var withTiger = chance(rng, 0.22) && host === 'pine', sky = N(rng, ['none', 'sun', 'moon']);
    if (sky !== 'none') sunMoon(art, M(rng, 470, 600), M(rng, 90, 150), M(rng, 40, 56), sky);
    if (lvl >= 1 && chance(rng, 0.6)) cloud(art, rng, M(rng, 120, 300), M(rng, 80, 140), M(rng, 70, 110), M(rng, 28, 40));
    var perch;
    if (host === 'pine') { ground(art, rng, 700); perch = pine(art, rng, { x: M(rng, 180, 300), y: 720, h: M(rng, 470, 560), lean: M(rng, -0.6, 0.6), s: 1 }); }
    else { if (chance(rng, 0.6)) rock(art, rng, M(rng, 450, 580), 790, M(rng, 110, 160), M(rng, 120, 200)); var fromL = chance(rng, 0.5); perch = blossomBranch(art, rng, { x: fromL ? -10 : 710, y: M(rng, 380, 560), dir: fromL ? 1 : -1, len: M(rng, 560, 680), s: 1.3, kind: host }); }
    if (withTiger) tiger(art, rng, { x: M(rng, 380, 470), y: 760, s: 0.95, flip: chance(rng, 0.5) }, lvl);
    perch = Ga(rng, perch);
    var placed = 0;
    for (var i = 0; i < n; i++) {
      var p = perch[i % Math.max(1, perch.length)], fly = i >= perch.length;
      if (fly) bird(art, rng, { x: M(rng, 80, 620), y: M(rng, 130, 360), s: n <= 3 ? M(rng, 1.2, 1.4) : M(rng, 0.85, 1.05), flip: chance(rng, 0.5), fly: true, rot: M(rng, -0.25, 0.25) });
      else bird(art, rng, { x: p[0] + M(rng, -12, 12), y: p[1] + 4, s: n <= 3 ? M(rng, 1.35, 1.6) : M(rng, 1.0, 1.2), flip: chance(rng, 0.5) });
      placed++;
    }
    var nm = { pine: ['소나무 위 까치', '소나무 위 까치 {0}마리'], plum: ['매화 가지의 까치', '매화 가지의 까치 {0}마리'], persimmon: ['감나무 까치', '감나무 까치 {0}마리'] }[host];
    var title = withTiger ? T('까치와 호랑이') : n === 1 ? T(nm[0]) : TF(nm[1], [n]);
    return pack(buildMinhwa(art), title, T('까치는 반가운 소식을 전한다고 믿었던 새예요. 기쁜 일을 비는 마음으로 그렸어요.'), 'minhwa', 'magpie');
  });

  // 민화 · 호랑이
  tpl('minhwa', 'tiger', function (rng, lvl) {
    var art = new Art(); minhwaBase(art, rng);
    if (chance(rng, 0.5)) sunMoon(art, M(rng, 500, 610), M(rng, 80, 130), M(rng, 36, 50), chance(rng, 0.5) ? 'sun' : 'moon');
    if (chance(rng, 0.5)) cloud(art, rng, M(rng, 450, 600), M(rng, 200, 260), M(rng, 60, 90), 26);
    ground(art, rng, 690);
    var left = chance(rng, 0.5), perch = pine(art, rng, { x: left ? M(rng, 90, 150) : M(rng, 550, 610), y: 720, h: M(rng, 520, 600), lean: left ? M(rng, 0.2, 0.7) : M(rng, -0.7, -0.2), s: 0.95 });
    var mg = lvl === 0 ? ri(rng, 0, 1) : ri(rng, 0, 3);
    perch = Ga(rng, perch);
    for (var i = 0; i < Math.min(mg, perch.length); i++) bird(art, rng, { x: perch[i][0], y: perch[i][1] + 4, s: 0.95, flip: chance(rng, 0.5) });
    if (chance(rng, 0.6)) rock(art, rng, left ? M(rng, 560, 640) : M(rng, 60, 140), 780, M(rng, 70, 110), M(rng, 80, 140));
    tiger(art, rng, { x: left ? M(rng, 330, 400) : M(rng, 230, 300), y: 770, s: M(rng, 1.25, 1.45), flip: !left }, lvl);
    if (lvl >= 1) lingzhi(art, rng, left ? 600 : 90, 790, 1);
    return pack(buildMinhwa(art), mg ? T('까치와 호랑이') : T('소나무 아래 호랑이'), T('무섭기보다 익살스러운 민화 호랑이예요. 나쁜 기운을 막아 준다고 여겼어요.'), 'minhwa', 'tiger');
  });

  // 민화 · 학 (십장생)
  tpl('minhwa', 'crane', function (rng, lvl) {
    var art = new Art(); minhwaBase(art, rng);
    sunMoon(art, M(rng, 480, 600), M(rng, 90, 140), M(rng, 40, 54), 'sun');
    for (var c = 0; c < 1 + lvl; c++) cloud(art, rng, M(rng, 90, 610), M(rng, 70, 260), M(rng, 60, 100), M(rng, 22, 34), N(rng, ['#f6efe2', '#e9eef4', '#f6e4e4']));
    var sea = chance(rng, 0.55);
    if (sea) waves(art, rng, 650); else ground(art, rng, 700);
    var left = chance(rng, 0.5);
    if (chance(rng, 0.7)) pine(art, rng, { x: left ? 110 : 590, y: sea ? 690 : 720, h: M(rng, 380, 480), lean: left ? 0.5 : -0.5, s: 0.85 });
    if (sea) rock(art, rng, left ? 130 : 570, 690, 120, 110);
    var n = lvl === 0 ? ri(rng, 1, 2) : lvl === 1 ? ri(rng, 1, 4) : ri(rng, 2, 6), fl = 0;
    for (var i = 0; i < n; i++) {
      var fly = i > 0 && chance(rng, 0.5);
      if (fly) { crane(art, rng, { x: M(rng, 140, 560), y: M(rng, 170, 380), s: M(rng, 0.6, 0.85), flip: chance(rng, 0.5), fly: true, rot: M(rng, -0.2, 0.2) }); fl++; }
      else crane(art, rng, { x: M(rng, 260, 440) + (i % 2) * 70, y: sea ? 700 - i * 6 : 750 - i * 8, s: n <= 2 ? M(rng, 1.3, 1.5) : M(rng, 0.95, 1.15), flip: chance(rng, 0.5), bow: chance(rng, 0.3) });
    }
    if (!sea) lingzhi(art, rng, left ? 560 : 140, 780, 1);
    var title = sea ? T('바다와 해와 학') : fl ? T('하늘을 나는 학') : T('소나무 아래 학');
    if (n > 1) title = TF('{0} · {1}마리', [title, n]);
    return pack(buildMinhwa(art), title, T('학은 오래 사는 것을 뜻하는 십장생이에요. 해, 구름, 소나무와 함께 그렸어요.'), 'minhwa', 'crane');
  });

  // 민화 · 잉어 (어해도)
  tpl('minhwa', 'carp', function (rng, lvl) {
    var art = new Art(); minhwaBase(art, rng);
    if (chance(rng, 0.5)) sunMoon(art, M(rng, 480, 610), M(rng, 80, 130), M(rng, 36, 48), chance(rng, 0.5) ? 'moon' : 'sun');
    var wy = M(rng, 430, 520);
    waves(art, rng, wy, N(rng, [['#3d6f9f', '#25507c'], ['#4f8a8b', '#2f6263'], ['#5279a8', '#33557f']]));
    var n = lvl === 0 ? ri(rng, 1, 2) : lvl === 1 ? ri(rng, 1, 3) : ri(rng, 2, 5), jump = chance(rng, 0.7);
    for (var i = 0; i < n; i++) {
      if (i === 0 && jump) carp(art, rng, { x: M(rng, 280, 420), y: wy - M(rng, 80, 150), s: M(rng, 1.5, 1.8), flip: chance(rng, 0.5), rot: -M(rng, 0.5, 0.9) });
      else carp(art, rng, { x: M(rng, 160, 540), y: M(rng, wy + 100, 730), s: M(rng, 0.9, 1.15), flip: chance(rng, 0.5), rot: M(rng, -0.3, 0.3) });
    }
    if (lvl >= 1 && chance(rng, 0.7)) { var lx = chance(rng, 0.5) ? 110 : 590; lotus(art, rng, lx, wy - 150, 0.9); }
    var title = jump ? T('물결 위로 뛰는 잉어') : T('연못의 잉어');
    if (n > 1) title = TF('{0} · {1}마리', [title, n]);
    return pack(buildMinhwa(art), title, T('잉어가 물결을 뛰어오르면 용이 된다는 이야기를 담은 어해도예요.'), 'minhwa', 'carp');
  });

  // 민화 · 모란
  tpl('minhwa', 'peony', function (rng, lvl) {
    var art = new Art(); minhwaBase(art, rng); ground(art, rng, 720);
    rock(art, rng, M(rng, 250, 450), 760, M(rng, 140, 190), M(rng, 240, 330));
    var bushes = 1 + ri(rng, 0, Math.min(2, lvl));
    for (var b = 0; b < bushes; b++) {
      var bx = bushes === 1 ? M(rng, 260, 440) : 160 + b * (380 / Math.max(1, bushes - 1)), by = 720, flowers = 2 + lvl + ri(rng, 0, 2);
      for (var f = 0; f < flowers; f++) { var fx = bx + M(rng, -110, 110), fy = M(rng, 260, 600); art.line(ln(function (q) { return q; }, [[bx + M(rng, -10, 10), by], [(bx + fx) / 2 + M(rng, -20, 20), (by + fy) / 2], [fx, fy + 20]]), '#4a5f34', 3); leaf3(art, rng, (bx + fx) / 2 + M(rng, -30, 30), (by + fy) / 2, M(rng, 0.9, 1.2), M(rng, 0, PI * 2)); }
      for (f = 0; f < flowers; f++) peony(art, rng, bx + M(rng, -110, 110), M(rng, 250, 590), M(rng, 44, 64));
    }
    var bf = ri(rng, 0, 1 + lvl);
    for (var k = 0; k < bf; k++) butterfly(art, rng, M(rng, 80, 620), M(rng, 80, 220), M(rng, 0.9, 1.2));
    if (lvl >= 2 && chance(rng, 0.5)) bird(art, rng, { x: M(rng, 150, 550), y: M(rng, 230, 300), s: 0.9, kind: 'song', flip: chance(rng, 0.5) });
    return pack(buildMinhwa(art), bf ? T('모란과 나비') : T('부귀를 비는 모란'), T('모란은 넉넉하고 풍요로운 삶을 비는 꽃이에요. 괴석 곁에 소담하게 피웠어요.'), 'minhwa', 'peony');
  });

  // 민화 · 사슴 (십장생)
  tpl('minhwa', 'deer', function (rng, lvl) {
    var art = new Art(); minhwaBase(art, rng);
    sunMoon(art, M(rng, 480, 610), M(rng, 80, 130), 44, 'sun');
    cloud(art, rng, M(rng, 120, 320), M(rng, 90, 150), M(rng, 80, 110), 30);
    ground(art, rng, 640);
    var left = chance(rng, 0.5);
    pine(art, rng, { x: left ? 120 : 580, y: 700, h: M(rng, 430, 520), lean: left ? 0.4 : -0.4, s: 0.85 });
    var n = lvl === 0 ? 1 : ri(rng, 1, 3);
    for (var i = 0; i < n; i++) deer(art, rng, { x: (left ? 330 : 240) + i * 110 + M(rng, -20, 20), y: 700 + i * 30, s: M(rng, 0.85, 1.05) - i * 0.08, flip: chance(rng, 0.5) });
    lingzhi(art, rng, left ? 600 : 100, 780, 1.1);
    if (lvl >= 1) rock(art, rng, left ? 560 : 140, 790, 80, 70);
    var title = T('불로초와 사슴');
    if (n > 1) title = TF('{0} · {1}마리', [title, n]);
    return pack(buildMinhwa(art), title, T('사슴과 불로초, 소나무는 모두 오래오래 건강하기를 비는 그림이에요.'), 'minhwa', 'deer');
  });

  // 민화 · 화조도
  tpl('minhwa', 'birds', function (rng, lvl) {
    var art = new Art(); minhwaBase(art, rng);
    if (chance(rng, 0.4)) sunMoon(art, M(rng, 480, 600), M(rng, 90, 140), 40, 'moon');
    if (chance(rng, 0.6)) rock(art, rng, M(rng, 200, 500), 790, M(rng, 120, 170), M(rng, 140, 220));
    var fromL = chance(rng, 0.5), perch = blossomBranch(art, rng, { x: fromL ? -10 : 710, y: M(rng, 260, 420), dir: fromL ? 1 : -1, len: M(rng, 560, 660), s: 1.3, kind: 'plum', flowerColor: N(rng, [['#f2b8c3', '#d77c90'], ['#fbf5ee', '#e6d6c6']]) });
    perch = Ga(rng, perch);
    var col = N(rng, [{ body: '#3f6ea5', belly: '#f2d27a', wing: '#2c4f7c', patch: '#e9eef3' }, { body: '#b2533e', belly: '#f3e2c4', wing: '#7a3b2c', patch: '#f3ead9' }, { body: '#5f8a4c', belly: '#f1e6b5', wing: '#3d6534', patch: '#eef0dc' }]);
    var n = 2 + (lvl >= 2 ? ri(rng, 0, 2) : 0);
    for (var i = 0; i < Math.min(n, perch.length); i++) bird(art, rng, { x: perch[i][0], y: perch[i][1] + 4, s: M(rng, 1.4, 1.6), kind: 'song', col: col, flip: i % 2 === 0 });
    if (lvl >= 1) { peony(art, rng, M(rng, 150, 550), M(rng, 640, 700), 50); butterfly(art, rng, M(rng, 100, 600), M(rng, 520, 600), 1); }
    return pack(buildMinhwa(art), T('꽃가지 위 새 한 쌍'), T('짝을 지은 새는 다정한 부부를 뜻해요. 꽃가지 위에 나란히 앉혔어요.'), 'minhwa', 'birds');
  });

  // 민화 · 책거리
  tpl('minhwa', 'books', function (rng, lvl) {
    var art = new Art(); minhwaBase(art, rng);
    art.shape(F([[30, 700], [670, 700], [670, 730], [30, 730]]), '#8b5a36', { shade: '#5c3820', lw: 2 });
    var onLeft = chance(rng, 0.5), bxx = onLeft ? M(rng, 210, 260) : M(rng, 430, 480), top = books(art, rng, bxx, 700, 1.45);
    if (lvl >= 1 && chance(rng, 0.5)) vase(art, rng, bxx, top, 1.15); else vase(art, rng, onLeft ? 530 : 170, 700, 1.5);
    fruit(art, rng, onLeft ? M(rng, 520, 560) : M(rng, 140, 180), lvl >= 1 ? 560 : 700, 1.3);
    if (lvl >= 1) art.shape(F([[onLeft ? 440 : 60, 560], [onLeft ? 640 : 260, 560], [onLeft ? 640 : 260, 575], [onLeft ? 440 : 60, 575]]), '#8b5a36', { lw: 1.6 });
    if (lvl >= 2) art.shape(F([[560, 700], [620, 520], [636, 524], [578, 700]]), '#2a211c', { lw: 1.6 });
    return pack(buildMinhwa(art), T('책거리'), T('책과 꽃병, 과일을 쌓아 공부하는 기쁨과 풍요를 담은 그림이에요.'), 'minhwa', 'books');
  });

  // 수묵 · 산수화
  tpl('sumuk', 'sansu', function (rng, lvl) {
    var art = new Art(), kind = N(rng, ['fall', 'boat', 'pav', 'moon']);
    if (kind === 'moon') { art.line(sm(function (q) { return q; }, ellPts(M(rng, 470, 590), M(rng, 110, 160), 40, 40, 24)), INK, 1.2); }
    var ms = mountains(art, rng, lvl, { low: kind === 'boat' });
    var near = ms[ms.length - 1];
    if (kind === 'fall') { var fx = M(rng, 260, 440), fy = near.base - 200; art.line('M ' + lib.j(fx) + ' ' + lib.j(fy) + ' C ' + lib.j(fx - 6) + ' ' + lib.j(fy + 100) + ' ' + lib.j(fx + 6) + ' ' + lib.j(fy + 180) + ' ' + lib.j(fx) + ' ' + lib.j(near.base) + ' M ' + lib.j(fx + 22) + ' ' + lib.j(fy + 10) + ' C ' + lib.j(fx + 16) + ' ' + lib.j(fy + 100) + ' ' + lib.j(fx + 28) + ' ' + lib.j(fy + 180) + ' ' + lib.j(fx + 22) + ' ' + lib.j(near.base), INK, 1.4); }
    if (kind === 'boat') boat(art, M(rng, 260, 480), M(rng, 690, 740), 1.2);
    if (kind === 'pav' || chance(rng, 0.3)) { var pr = near.ridge[Math.floor(M(rng, 0.2, 0.8) * near.ridge.length)]; pavilion(art, pr[0], Math.min(pr[1] + 40, 760), 1); }
    for (var i = 0; i < 1 + lvl; i++) { var rp = near.ridge[Math.floor(rng() * near.ridge.length)]; inkPine(art, rng, rp[0], Math.min(780, rp[1] + 30), M(rng, 90, 150)); }
    if (chance(rng, 0.6)) geese(art, rng, ri(rng, 3, 7));
    for (i = 0; i < 4; i++) art.line('M ' + lib.j(M(rng, 0, 300)) + ' ' + lib.j(770 + i * 7) + ' h ' + lib.j(M(rng, 120, 300)), INK, 0.9);
    var title = { fall: T('폭포가 흐르는 산'), boat: T('강 위의 조각배'), pav: T('정자가 있는 산수'), moon: T('달 뜬 밤의 산수') }[kind];
    return pack(buildSumuk(art, rng), title, T('먹의 진하고 옅음만으로 멀고 가까운 산을 나누고, 옅은 색을 살짝 얹었어요.'), 'sumuk', 'sansu', ['#1c1a19', '#4a4643', '#8a8580', '#7f97b3', '#8aa58a', '#c9a46a', '#b5544a', '#faf7f2']);
  });

  // 수묵 · 대나무
  tpl('sumuk', 'bamboo', function (rng, lvl) {
    var art = new Art(), moon = chance(rng, 0.4);
    if (moon) { var mx = M(rng, 420, 580), my = M(rng, 130, 200); art.line(sm(function (q) { return q; }, ellPts(mx, my, 70, 70, 24)), INK, 1); art.tint(sm(function (q) { return q; }, ellPts(mx, my, 70, 70, 24)), '#efe3b8', 0.55); }
    if (chance(rng, 0.5)) { var rx = M(rng, 200, 500); art.line(L([[rx - 120, 790], [rx - 80, 700], [rx, 680], [rx + 90, 710], [rx + 120, 790]]), INK, 2.6); art.wash(L([[rx - 120, 790], [rx - 80, 700], [rx, 680], [rx + 90, 710], [rx + 120, 790]], true), 0.4); }
    var n = 2 + ri(rng, 0, lvl), xs = Ga(rng, [170, 260, 350, 440, 530]);
    for (var i = 0; i < n; i++) {
      var tone = i === 0 ? 0.92 : M(rng, 0.35, 0.6), x = xs[i] + M(rng, -25, 25), nodes = bamboo(art, rng, x, 800, M(rng, 520, 760), tone);
      for (var k = 1; k < nodes.length; k++) if (chance(rng, 0.8)) bambooLeaves(art, rng, nodes[k], chance(rng, 0.5) ? 1 : -1, ri(rng, 4, 6), tone);
    }
    return pack(buildSumuk(art, rng), moon ? T('달빛 아래 대나무') : T('바람에 흔들리는 대나무'), T('곧게 뻗은 줄기와 날렵한 잎을 먹으로 쳤어요. 진한 잎은 가깝고, 옅은 잎은 멀어요.'), 'sumuk', 'bamboo', ['#1c1a19', '#4a4643', '#8a8580', '#7f9f6a', '#efe3b8', '#faf7f2']);
  });

  // 수묵 · 매화
  tpl('sumuk', 'plum', function (rng, lvl) {
    var art = new Art(), moon = chance(rng, 0.5);
    if (moon) { var mx = M(rng, 420, 580), my = M(rng, 120, 190); art.line(sm(function (q) { return q; }, ellPts(mx, my, 64, 64, 24)), INK, 1); art.tint(sm(function (q) { return q; }, ellPts(mx, my, 64, 64, 24)), '#efe3b8', 0.5); }
    var fromL = chance(rng, 0.5);
    var tr = [[fromL ? 60 : 640, 800]], ang = -PI / 2 + (fromL ? 0.35 : -0.35), x = tr[0][0], y = 800;
    ang = -PI / 2 + (fromL ? 0.75 : -0.75);
    for (var i = 0; i < 6; i++) { ang += M(rng, -0.55, 0.55); x += Math.cos(ang) * 70; y += Math.sin(ang) * 62; tr.push([x, y]); }
    art.wash(brush(tr, 46, 16, 0), 0.4); art.line(L(brushPts(tr, 46, 16, 0), true), INK, 2.2);
    for (i = 0; i < 6; i++) { var p = tr[1 + Math.floor(rng() * 5)]; art.line('M ' + lib.j(p[0] - 8) + ' ' + lib.j(p[1]) + ' q 6 -8 14 -4', INK, 2.4); }
    var flowers = [];
    for (i = 0; i < 4 + lvl * 2; i++) {
      var s0 = tr[1 + Math.floor(rng() * 5)], a = -PI / 2 + M(rng, -1.4, 1.4), l = M(rng, 130, 260), e = [s0[0] + Math.cos(a) * l, s0[1] + Math.sin(a) * l];
      art.brush(brush([s0, [(s0[0] + e[0]) / 2 + M(rng, -15, 15), (s0[1] + e[1]) / 2], e], 7, 2, 0), INK, 0.85);
      for (var k = 0; k < 3 + ri(rng, 0, 3); k++) flowers.push([s0[0] + (e[0] - s0[0]) * M(rng, 0.3, 1) + M(rng, -14, 14), s0[1] + (e[1] - s0[1]) * M(rng, 0.3, 1) + M(rng, -14, 14)]);
    }
    var fc = N(rng, ['#e79aae', '#f2c0c8', '#f6f1ea']);
    for (i = 0; i < flowers.length; i++) { var f = flowers[i], R = M(rng, 11, 16), pts = []; for (var q = 0; q < 30; q++) { var an = (q / 30) * PI * 2, rr = R * (0.7 + 0.3 * Math.abs(Math.cos(an * 2.5))); pts.push([f[0] + Math.cos(an) * rr, f[1] + Math.sin(an) * rr]); } art.shape(L(pts, true), fc, { lw: 1.2, sumukLine: 1 }); art.brush(sm(function (v) { return v; }, ellPts(f[0], f[1], 1.8, 1.8, 6)), INK, 0.8); }
    return pack(buildSumuk(art, rng), moon ? T('달 아래 핀 매화') : T('늙은 가지에 핀 매화'), T('추위 속에서 먼저 피는 매화예요. 거친 가지와 여린 꽃을 함께 담았어요.'), 'sumuk', 'plum', ['#1c1a19', '#4a4643', '#e79aae', '#f2c0c8', '#efe3b8', '#faf7f2']);
  });

  // 수묵 · 난초
  tpl('sumuk', 'orchid', function (rng, lvl) {
    var art = new Art(), withRock = chance(rng, 0.6), bx = M(rng, 220, 480), by = M(rng, 660, 720);
    if (withRock) { var rx = bx + (chance(rng, 0.5) ? 140 : -140); art.line(L([[rx - 110, 790], [rx - 90, 620], [rx - 20, 560], [rx + 60, 600], [rx + 100, 790]]), INK, 2.6); art.wash(L([[rx - 110, 790], [rx - 90, 620], [rx - 20, 560], [rx + 60, 600], [rx + 100, 790]], true), 0.32); art.tint(L([[rx - 110, 790], [rx - 90, 620], [rx - 20, 560], [rx + 60, 600], [rx + 100, 790]], true), '#9fb0bd', 0.35); }
    orchidLeaves(art, rng, bx, by, 6 + lvl * 3);
    for (var i = 0; i < 2 + lvl; i++) { var fx = bx + M(rng, -120, 120), fy = by - M(rng, 160, 320); art.line(ln(function (q) { return q; }, [[bx + M(rng, -10, 10), by], [(bx + fx) / 2, (by + fy) / 2 + 10], [fx, fy]]), INK, 1.2); orchidFlower(art, rng, fx, fy, 1); }
    art.tint(sm(function (q) { return q; }, ellPts(bx, by + 10, 60, 14, 12)), '#9b8a6a', 0.4);
    return pack(buildSumuk(art, rng), withRock ? T('바위 곁 난초') : T('난초 한 포기'), T('한 번에 그은 긴 잎이 난초의 멋이에요. 붓을 눌렀다 떼며 굵기를 바꿔요.'), 'sumuk', 'orchid', ['#1c1a19', '#4a4643', '#b9c98a', '#9fb0bd', '#7a2b22', '#faf7f2']);
  });

  // 수묵 · 연꽃
  tpl('sumuk', 'lotus', function (rng, lvl) {
    var art = new Art();
    for (var i = 0; i < 2 + lvl; i++) lotusLeaf(art, rng, M(rng, 120, 580), M(rng, 420, 640), M(rng, 0.8, 1.2));
    var n = 1 + ri(rng, 0, 1 + lvl), col = N(rng, ['#e79aae', '#f1b9c6', '#f4ede4']);
    for (i = 0; i < n; i++) lotus(art, rng, M(rng, 160, 540), M(rng, 230, 420), M(rng, 0.9, 1.2), col);
    for (i = 0; i < 5; i++) art.line('M ' + lib.j(M(rng, 0, 400)) + ' ' + lib.j(740 + i * 10) + ' h ' + lib.j(M(rng, 100, 280)), INK, 0.9);
    if (chance(rng, 0.5)) carp(art, rng, { x: M(rng, 200, 500), y: 720, s: 0.55, flip: chance(rng, 0.5), col: ['#3a3836', '#1c1a19'] });
    return pack(buildSumuk(art, rng), T('연꽃 핀 연못'), T('진흙 속에서도 맑게 피는 연꽃이에요. 커다란 잎은 먹을 번지게 해서 그렸어요.'), 'sumuk', 'lotus', ['#1c1a19', '#4a4643', '#6f9a5a', '#e79aae', '#f1b9c6', '#faf7f2']);
  });

  // 수묵 · 학
  tpl('sumuk', 'crane', function (rng, lvl) {
    var art = new Art(), n = lvl === 0 ? 1 : ri(rng, 1, 3);
    var pl = chance(rng, 0.5); if (chance(rng, 0.6)) inkPine(art, rng, pl ? M(rng, 60, 110) : M(rng, 590, 640), 790, M(rng, 260, 340));
    for (var i = 0; i < n; i++) {
      var fly = i > 0 || chance(rng, 0.3);
      if (fly) crane(art, rng, { x: M(rng, 160, 540), y: M(rng, 160, 360), s: M(rng, 0.7, 0.95), flip: chance(rng, 0.5), fly: true, rot: M(rng, -0.25, 0.15) });
      else crane(art, rng, { x: pl ? M(rng, 380, 460) : M(rng, 220, 300), y: 740, s: M(rng, 1.1, 1.3), flip: chance(rng, 0.5), bow: chance(rng, 0.35) });
    }
    for (i = 0; i < 5; i++) art.line('M ' + lib.j(M(rng, 100, 500)) + ' ' + lib.j(750 + i * 8) + ' h ' + lib.j(M(rng, 60, 200)), INK, 0.9);
    var title = T('먹으로 그린 학');
    if (n > 1) title = TF('{0} · {1}마리', [title, n]);
    return pack(buildSumuk(art, rng), title, T('검은 목과 꼬리만 먹으로 칠하고 흰 몸은 종이 그대로 남겼어요.'), 'sumuk', 'crane', ['#1c1a19', '#4a4643', '#d0342c', '#9c8a5a', '#faf7f2']);
  });

  // 수묵 · 잉어
  tpl('sumuk', 'carp', function (rng, lvl) {
    var art = new Art(), n = lvl === 0 ? 1 : ri(rng, 2, 2 + lvl);
    for (var i = 0; i < n; i++) carp(art, rng, { x: M(rng, 220, 480), y: 180 + (i + 0.5) * (480 / n) + M(rng, -30, 30), s: n === 1 ? M(rng, 1.5, 1.8) : M(rng, 1.0, 1.3), flip: chance(rng, 0.5), rot: M(rng, -0.6, 0.6), col: N(rng, [['#3a3836', '#1c1a19'], ['#c9a46a', '#8a6a3a'], ['#d27a4a', '#9a4a26']]) });
    for (i = 0; i < 2 + lvl; i++) { var x = M(rng, 60, 640), y = M(rng, 100, 760), d = ''; for (var k = 0; k < 3; k++) d += 'M ' + lib.j(x + k * 12) + ' ' + lib.j(y) + ' q 6 -6 12 0 '; art.line(d, INK, 1.1); }
    if (chance(rng, 0.6)) { var lx = chance(rng, 0.5) ? 80 : 620; for (i = 0; i < 4; i++) art.brush(brush([[lx, 800], [lx + M(rng, -30, 30), 650], [lx + M(rng, -60, 60), 480 - i * 30]], 5, 1, 0.5), INK, 0.6); }
    var title = T('물속을 노니는 잉어');
    if (n > 1) title = TF('{0} · {1}마리', [title, n]);
    return pack(buildSumuk(art, rng), title, T('물은 그리지 않고 비워 두어, 잉어가 헤엄치는 물속을 느끼게 했어요.'), 'sumuk', 'carp', ['#1c1a19', '#4a4643', '#c9a46a', '#d27a4a', '#faf7f2']);
  });

  // 수묵 · 매화와 까치
  tpl('sumuk', 'magpie', function (rng, lvl) {
    var art = new Art(), fromL = chance(rng, 0.5);
    var perch = blossomBranch(art, rng, { x: fromL ? -10 : 710, y: M(rng, 320, 480), dir: fromL ? 1 : -1, len: M(rng, 560, 660), s: 1.3, kind: chance(rng, 0.4) ? 'persimmon' : 'plum', flowerColor: ['#f6f1ea', '#e7a1b0'] });
    perch = Ga(rng, perch);
    var n = lvl === 0 ? 1 : ri(rng, 1, 2 + lvl);
    for (var i = 0; i < Math.min(n, perch.length); i++) bird(art, rng, { x: perch[i][0], y: perch[i][1] + 4, s: M(rng, 1.35, 1.6), flip: chance(rng, 0.5) });
    var title = T('먹으로 그린 까치');
    if (n > 1) title = TF('{0} · {1}마리', [title, Math.min(n, perch.length)]);
    return pack(buildSumuk(art, rng), title, T('까치의 검은 깃은 먹으로, 꽃과 열매에는 옅은 색만 얹었어요.'), 'sumuk', 'magpie', ['#1c1a19', '#4a4643', '#23324f', '#e5782f', '#f6f1ea', '#faf7f2']);
  });

  // 수묵 · 소나무
  tpl('sumuk', 'pine', function (rng, lvl) {
    var art = new Art(), rx = M(rng, 220, 480);
    art.line(L([[rx - 160, 800], [rx - 120, 650], [rx - 20, 600], [rx + 90, 640], [rx + 150, 800]]), INK, 2.6);
    art.wash(L([[rx - 160, 800], [rx - 120, 650], [rx - 20, 600], [rx + 90, 640], [rx + 150, 800]], true), 0.35);
    art.tint(L([[rx - 160, 800], [rx - 120, 650], [rx - 20, 600], [rx + 90, 640], [rx + 150, 800]], true), '#c9a46a', 0.35);
    for (var i = 0; i < 1 + Math.min(2, lvl); i++) inkPine(art, rng, rx + (i - lvl / 2) * 90, 640, M(rng, 380, 520) - i * 60);
    if (chance(rng, 0.5)) geese(art, rng, ri(rng, 3, 6));
    return pack(buildSumuk(art, rng), T('바위 위의 소나무'), T('사계절 푸른 소나무는 변치 않는 마음을 뜻해요. 굽은 줄기를 먹으로 힘 있게 그었어요.'), 'sumuk', 'pine', ['#1c1a19', '#4a4643', '#6f8f5a', '#c9a46a', '#faf7f2']);
  });

  return {
    templates: templates,
    names: { sumuk: T('수묵 담채'), minhwa: T('민화') },
    chips: [{ id: 'sumuk', label: T('수묵 담채') }, { id: 'minhwa', label: T('민화') }]
  };
}
if (typeof module !== 'undefined') module.exports = function (lib) { global.window = global.window || { __T: function (s) { return s; }, __TF: function (s, a) { return s.replace(/\{(\d+)\}/g, function (m, i) { return a[+i]; }); } }; return AZNewFactory(lib); };
