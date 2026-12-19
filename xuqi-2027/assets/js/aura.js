(function () {
  "use strict";
  var doc = document;
  var canvas = doc.getElementById("aura-canvas");
  if (!canvas || !canvas.getContext) return;
  var c = canvas.getContext("2d");
  if (!c) { doc.body.classList.add("aura-off"); return; }
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var W = 0, H = 0, CW = 0, CH = 0, last = 0, started = 0, raf = 0;
  var P = { x: .5, y: .5, tx: .5, ty: .5 };
  var blobs = [
    { x: .73, y: .31, rx: .44, ry: .37, col: [224, 156, 85], a: .21, px: .055, py: .04, sp: .07, ph: 0.2 },
    { x: .85, y: .48, rx: .47, ry: .44, col: [46, 92, 176], a: .21, px: .06, py: .05, sp: .055, ph: 1.4 },
    { x: .23, y: .83, rx: .5, ry: .36, col: [25, 115, 127], a: .15, px: .07, py: .04, sp: .06, ph: 2.7 },
    { x: .59, y: .68, rx: .32, ry: .28, col: [166, 76, 94], a: .085, px: .05, py: .036, sp: .08, ph: 4.1 },
    { x: .94, y: .14, rx: .24, ry: .23, col: [248, 185, 107], a: .15, px: .03, py: .03, sp: .09, ph: 3.4 },
    { x: .12, y: .2, rx: .4, ry: .31, col: [58, 56, 140], a: .12, px: .04, py: .04, sp: .045, ph: 5.2 }
  ];
  var dust = [];
  var rnd = (function () { var s = 20270101; return function () { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; })();
  for (var i = 0; i < 95; i++) {
    dust.push({ x: rnd(), y: rnd(), r: .45 + rnd() * 1.05, p: rnd() * 6.28, s: .5 + rnd() * 1.8, a: .16 + rnd() * .42, g: rnd() > .66 });
  }
  function rgba(col, a) { return "rgba(" + col[0] + "," + col[1] + "," + col[2] + "," + a.toFixed(3) + ")"; }
  function size() {
    W = window.innerWidth || 1440; H = window.innerHeight || 900;
    var k = Math.min(.6, 780 / Math.max(W, 1));
    CW = Math.max(240, Math.round(W * k)); CH = Math.max(200, Math.round(H * k));
    canvas.width = CW; canvas.height = CH;
    if (reduce) paint(started);
  }
  function softBlob(b, t) {
    var cx = (b.x + Math.sin(t * b.sp + b.ph) * b.px + (P.x - .5) * -.028) * CW;
    var cy = (b.y + Math.cos(t * b.sp * .83 + b.ph) * b.py + (P.y - .5) * -.02) * CH;
    var rx = b.rx * CW, ry = b.ry * CH;
    c.save(); c.translate(cx, cy); c.scale(rx, ry);
    var g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, "rgba(" + b.col[0] + "," + b.col[1] + "," + b.col[2] + ",0)");
    g.addColorStop(0, rgba(b.col, b.a));
    g.addColorStop(.34, rgba(b.col, b.a * .56));
    g.addColorStop(.68, rgba(b.col, b.a * .15));
    g.addColorStop(1, rgba(b.col, 0));
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, Math.PI * 2); c.fill(); c.restore();
  }
  function ribbon(base, amp, phase, thick, colA, colB, colC, alpha, t) {
    c.save(); c.lineCap = "round"; c.lineJoin = "round";
    var g = c.createLinearGradient(0, 0, CW, 0);
    g.addColorStop(0, rgba(colA, 0));
    g.addColorStop(.22, rgba(colA, alpha));
    g.addColorStop(.48, rgba(colB, alpha * 1.08));
    g.addColorStop(.72, rgba(colC, alpha * .58));
    g.addColorStop(1, rgba(colC, 0));
    var passes = [[1, .46], [.5, .68], [.17, 1]];
    for (var p = 0; p < passes.length; p++) {
      c.beginPath();
      for (var j = 0; j <= 32; j++) {
        var u = j / 32, x = -.08 + 1.16 * u;
        var y = base + Math.sin(x * 3.7 + t * .15 + phase) * amp + Math.sin(x * 6.8 - t * .1 + phase * 1.7) * amp * .32 + Math.sin(x * 1.8 + phase) * amp * .34;
        if (j === 0) c.moveTo(x * CW, y * CH); else c.lineTo(x * CW, y * CH);
      }
      c.strokeStyle = g; c.lineWidth = thick * CH * passes[p][0]; c.globalAlpha = passes[p][1]; c.stroke();
    }
    c.restore();
  }
  function paint(ts) {
    var t = (ts - started) / 1000; if (reduce) t = 8;
    P.x += (P.tx - P.x) * .045; P.y += (P.ty - P.y) * .045;
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
    var bg = c.createLinearGradient(0, 0, CW * .28, CH);
    bg.addColorStop(0, "#070b17"); bg.addColorStop(.46, "#050812"); bg.addColorStop(1, "#03050b");
    c.fillStyle = bg; c.fillRect(0, 0, CW, CH);
    c.save(); c.globalCompositeOperation = "lighter";
    for (var b = 0; b < blobs.length; b++) softBlob(blobs[b], t);
    c.restore();
    c.save(); c.globalCompositeOperation = "lighter";
    ribbon(.2, .06, .2, .155, [56, 151, 184], [246, 187, 112], [135, 128, 240], .13, t);
    ribbon(.295, .052, 2.1, .1, [37, 122, 148], [231, 168, 93], [92, 95, 210], .082, t);
    ribbon(.43, .06, 4.3, .07, [60, 119, 162], [190, 130, 84], [69, 163, 162], .05, t);
    c.restore();
    c.save();
    for (var d = 0; d < dust.length; d++) {
      var s = dust[d];
      var al = s.a * (.5 + .5 * Math.sin(t * s.s + s.p));
      c.fillStyle = s.g ? "rgba(247,218,170," + al.toFixed(3) + ")" : "rgba(191,221,244," + al.toFixed(3) + ")";
      c.beginPath(); c.arc(s.x * CW + (P.x - .5) * -5, s.y * CH + (P.y - .5) * -4, s.r, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }
  function frame(ts) {
    if (!started) started = ts;
    if (!reduce) {
      if (ts - last >= 32) { last = ts; paint(ts); }
      raf = window.requestAnimationFrame(frame);
    }
  }
  function wake() {
    if (reduce) { paint(started); return; }
    if (!raf) raf = window.requestAnimationFrame(frame);
  }
  window.addEventListener("pointermove", function (e) {
    P.tx = Math.max(0, Math.min(1, e.clientX / (window.innerWidth || 1)));
    P.ty = Math.max(0, Math.min(1, e.clientY / (window.innerHeight || 1)));
  }, { passive: true });
  window.addEventListener("resize", size);
  doc.addEventListener("visibilitychange", function () { if (doc.visibilityState === "hidden") { if (raf) { window.cancelAnimationFrame(raf); raf = 0; } } else wake(); });
  size();
  wake();
  window.Aura = { refresh: size };
})();