/* Shared image-card renderer for the site (Image button) and the admin (Social image). */
(function () {
  var THEMES = [
    { n: 'Category colour', auto: true, ink: '#fff', acc: '#fde68a', sub: 'rgba(255,255,255,.78)' },
    { n: 'Midnight gold', bg: ['#0b1220', '#1d2d52'], ink: '#fff7e0', acc: '#f2d27a', sub: 'rgba(255,247,224,.72)' },
    { n: 'Parchment', bg: ['#f8f0dd', '#e8d6ae'], ink: '#2b2118', acc: '#9a6b1f', sub: '#6b5a43', light: true },
    { n: 'Emerald', bg: ['#065f46', '#022c22'], ink: '#fff', acc: '#fcd34d', sub: 'rgba(255,255,255,.75)' },
    { n: 'Rose', bg: ['#9f1239', '#4c0519'], ink: '#fff', acc: '#fecdd3', sub: 'rgba(255,255,255,.75)' },
    { n: 'Royal blue', bg: ['#1e3a8a', '#0f172a'], ink: '#fff', acc: '#93c5fd', sub: 'rgba(255,255,255,.75)' },
    { n: 'Sunset', bg: ['#c2410c', '#581c87'], ink: '#fff', acc: '#fed7aa', sub: 'rgba(255,255,255,.78)' },
    { n: 'Clean white', bg: ['#ffffff', '#eef2f6'], ink: '#0f172a', acc: '#0f766e', sub: '#52606d', light: true }
  ];
  function rgba(hex, a) { var h = hex.replace('#', ''); if (h.length === 3) h = h.replace(/(.)/g, '$1$1'); return 'rgba(' + parseInt(h.slice(0, 2), 16) + ',' + parseInt(h.slice(2, 4), 16) + ',' + parseInt(h.slice(4, 6), 16) + ',' + a + ')'; }
  function wrap(ctx, text, maxW) {
    var out = [];
    String(text).split('\n').forEach(function (para) { var line = ''; para.split(/\s+/).forEach(function (w) { if (!w) return; var t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; }); if (line) out.push(line); });
    return out;
  }
  function star(x, cx, cy, r) { x.beginPath(); for (var k = 0; k < 2; k++) { var a0 = k * Math.PI / 4; for (var i = 0; i < 4; i++) { var a = a0 + i * Math.PI / 2 + Math.PI / 4, px = cx + r * Math.cos(a), py = cy + r * Math.sin(a); if (i) x.lineTo(px, py); else x.moveTo(px, py); } x.closePath(); } x.stroke(); }
  function diamond(x, cx, cy, r) { x.beginPath(); x.moveTo(cx, cy - r); x.lineTo(cx + r, cy); x.lineTo(cx, cy + r); x.lineTo(cx - r, cy); x.closePath(); x.fill(); }

  function draw(o) {
    var W = o.W, H = o.H, T = THEMES[o.theme] || THEMES[0], g = o.g || ['#0f766e', '#134e4a'], bg = T.auto ? g : T.bg;
    var c = document.createElement('canvas'); c.width = W; c.height = H; var x = c.getContext('2d'), m = Math.round(W * .05);
    var gr = x.createLinearGradient(0, 0, W * .6, H); gr.addColorStop(0, bg[0]); gr.addColorStop(1, bg[1]); x.fillStyle = gr; x.fillRect(0, 0, W, H);
    var r1 = x.createRadialGradient(W * .2, H * .12, 10, W * .2, H * .12, W * .85); r1.addColorStop(0, T.light ? 'rgba(255,255,255,.7)' : 'rgba(255,255,255,.18)'); r1.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r1; x.fillRect(0, 0, W, H);
    var r2 = x.createRadialGradient(W * .92, H * .96, 10, W * .92, H * .96, W * .75); r2.addColorStop(0, T.light ? 'rgba(120,90,40,.16)' : 'rgba(0,0,0,.3)'); r2.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = r2; x.fillRect(0, 0, W, H);
    /* soft star lattice */
    x.strokeStyle = rgba(T.light ? '#8a6a2a' : '#ffffff', T.light ? .09 : .055); x.lineWidth = 1.5; var st = Math.round(W / 7);
    for (var gy = -st / 2, row = 0; gy < H + st; gy += st * .86, row++) for (var gx = (row % 2 ? st / 2 : 0); gx < W + st; gx += st) star(x, gx, gy, st * .28);
    /* frame + corner flourishes */
    x.strokeStyle = rgba(T.acc, .75); x.lineWidth = 3; x.strokeRect(m, m, W - 2 * m, H - 2 * m);
    x.strokeStyle = rgba(T.acc, .28); x.lineWidth = 1.5; x.strokeRect(m + 16, m + 16, W - 2 * m - 32, H - 2 * m - 32);
    x.strokeStyle = rgba(T.acc, .8); x.lineWidth = 2.5;
    [[m, m, 0], [W - m, m, 1], [W - m, H - m, 2], [m, H - m, 3]].forEach(function (p) { x.beginPath(); x.arc(p[0], p[1], 44, p[2] * Math.PI / 2, p[2] * Math.PI / 2 + Math.PI / 2); x.stroke(); x.beginPath(); x.arc(p[0], p[1], 26, p[2] * Math.PI / 2, p[2] * Math.PI / 2 + Math.PI / 2); x.stroke(); });
    /* crescent with dots */
    var cy0 = m + Math.round(H * .072);
    x.save(); x.beginPath(); x.rect(0, 0, W, H); x.arc(W / 2 + 12, cy0 - 6, 22, 0, 7); x.clip('evenodd'); x.fillStyle = T.acc; x.beginPath(); x.arc(W / 2, cy0, 26, 0, 7); x.fill(); x.restore();
    x.fillStyle = T.acc; diamond(x, W / 2 - 80, cy0, 6); diamond(x, W / 2 + 80, cy0, 6); x.strokeStyle = rgba(T.acc, .6); x.lineWidth = 2;
    x.beginPath(); x.moveTo(W / 2 - 230, cy0); x.lineTo(W / 2 - 98, cy0); x.moveTo(W / 2 + 98, cy0); x.lineTo(W / 2 + 230, cy0); x.stroke();

    /* body text */
    var top = cy0 + 62, bottom = H - m - Math.round(H * .13), avail = bottom - top, maxW = W - 2 * m - 120;
    var enLines = [], enSize = Math.round(W * .029), enH = 0;
    if (o.en && o.showEn) {
      x.direction = 'ltr'; x.font = 'italic 500 ' + enSize + 'px Inter, sans-serif'; enLines = wrap(x, o.en, maxW - 40);
      if (enLines.length > 4) { enLines = enLines.slice(0, 4); enLines[3] = enLines[3].replace(/[\s,.;:]*$/, '') + '…'; }
      enH = enLines.length * enSize * 1.55 + 46; avail -= enH;
    }
    x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'middle';
    var paras = String(o.text).split('\n').filter(function (s) { return s.trim(); }), poem = paras.length === 2, size = Math.round(W * .064), blocks, lh, total;
    for (; size >= 28; size -= 3) {
      x.font = '600 ' + size + 'px "Noto Nastaliq Urdu", serif'; lh = size * 2.05;
      blocks = poem ? paras.map(function (p) { return wrap(x, p, maxW); }) : [wrap(x, paras.join(' '), maxW)];
      var n = 0; blocks.forEach(function (b) { n += b.length; }); total = n * lh + (poem ? lh * .8 : 0);
      var lastB = blocks[blocks.length - 1], lastW = lastB.length > 1 ? lastB[lastB.length - 1].trim().split(/\s+/).length : 9;
      if (total <= avail && (lastW > 1 || size <= 40)) break;
    }
    var y = top + (avail - total) / 2 + lh / 2;
    x.fillStyle = T.ink; x.shadowColor = T.light ? 'rgba(0,0,0,.08)' : 'rgba(0,0,0,.28)'; x.shadowBlur = 8;
    blocks.forEach(function (b, bi) {
      b.forEach(function (l) { x.fillText(l, W / 2, y); y += lh; });
      if (poem && bi === 0) { x.shadowBlur = 0; x.fillStyle = T.acc; diamond(x, W / 2, y - lh / 2 + lh * .4, 9); x.strokeStyle = rgba(T.acc, .6); x.lineWidth = 2; x.beginPath(); x.moveTo(W / 2 - 150, y - lh / 2 + lh * .4); x.lineTo(W / 2 - 24, y - lh / 2 + lh * .4); x.moveTo(W / 2 + 24, y - lh / 2 + lh * .4); x.lineTo(W / 2 + 150, y - lh / 2 + lh * .4); x.stroke(); y += lh * .8; x.fillStyle = T.ink; x.shadowBlur = 8; }
    });
    x.shadowBlur = 0;
    if (enLines.length) {
      x.direction = 'ltr'; x.textAlign = 'center'; x.font = 'italic 500 ' + enSize + 'px Inter, sans-serif'; x.fillStyle = T.sub;
      var ey = y + 14 + enSize * .8; enLines.forEach(function (l, i) { x.fillText(l, W / 2, ey + i * enSize * 1.55); });
    }
    /* footer */
    var ly = H - m - Math.round(H * .072);
    x.strokeStyle = rgba(T.acc, .8); x.lineWidth = 2; x.beginPath(); x.moveTo(W / 2 - 70, ly - Math.round(H * .056)); x.lineTo(W / 2 + 70, ly - Math.round(H * .056)); x.stroke();
    x.fillStyle = T.acc; diamond(x, W / 2, ly - Math.round(H * .056), 5);
    x.direction = 'ltr'; x.textAlign = 'left'; x.fillStyle = T.ink; x.font = '700 ' + Math.round(W * .03) + 'px Inter, sans-serif';
    var lw = Math.round(W * .06), label = o.name || '', tw = x.measureText(label).width, gx = (W - (lw + 14 + tw)) / 2, sub = [o.cat, o.host].filter(Boolean).join(' · ');
    if (o.logo) x.drawImage(o.logo, gx, ly - lw / 2, lw, lw); else gx -= lw / 2 + 7;
    var tx = gx + (o.logo ? lw + 14 : 0);
    x.fillText(label, tx, ly - (sub ? 8 : 0));
    if (sub) { x.font = '500 ' + Math.round(W * .021) + 'px Inter, sans-serif'; x.fillStyle = T.sub; x.fillText(sub, tx, ly + Math.round(W * .026)); }
    return c;
  }
  window.SDCard = { THEMES: THEMES, draw: draw };
})();
