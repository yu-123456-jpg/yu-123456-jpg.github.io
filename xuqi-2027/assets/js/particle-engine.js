(function () {
  "use strict";
  var doc = document;
  var gcv = doc.getElementById("particle-canvas");
  var fcv = doc.getElementById("spark-canvas");
  if (!gcv || !fcv || !gcv.getContext) return;
  var g = gcv.getContext("2d"), f = fcv.getContext("2d");
  if (!g || !f) return;
  var TAU = Math.PI * 2;
  var reduceQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  var reduce = reduceQuery.matches;
  var W = 0, H = 0, DPR = 1, cx = 0, cy = 0, R = 300, t = 0, last = 0, raf = 0, running = true, builtW = -1;
  var P = { x: .5, y: .5, tx: .5, ty: .5 };
  var seed = 20270101;
  function rnd() { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function rgba(rgb, a) { return "rgba(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + "," + clamp(a, 0, 1).toFixed(3) + ")"; }

  /* ——— 精灵与色板 ——— */
  var CL = {
    gold: { rgb: [246, 191, 116] },
    ivory: { rgb: [255, 240, 214] },
    cyan: { rgb: [125, 213, 238] },
    rose: { rgb: [250, 153, 144] },
    violet: { rgb: [179, 154, 255] },
    jade: { rgb: [118, 228, 196] }
  };
  function makeSprite(rgb) {
    var cv = doc.createElement("canvas"); cv.width = 64; cv.height = 64;
    var x = cv.getContext("2d");
    var gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,252,244,1)");
    gr.addColorStop(.13, rgba([255, 244, 224], 1));
    gr.addColorStop(.26, rgba(rgb, .88));
    gr.addColorStop(.48, rgba(rgb, .38));
    gr.addColorStop(.76, rgba(rgb, .09));
    gr.addColorStop(1, rgba(rgb, 0));
    x.fillStyle = gr; x.beginPath(); x.arc(32, 32, 32, 0, TAU); x.fill();
    return cv;
  }
  for (var ck in CL) { if (Object.prototype.hasOwnProperty.call(CL, ck)) CL[ck].spr = makeSprite(CL[ck].rgb); }
  var PALS = {
    wam: ["gold", "gold", "ivory", "rose", "gold"],
    cosmic: ["cyan", "ivory", "violet", "gold"],
    rose: ["rose", "gold", "ivory", "violet"],
    violet: ["violet", "cyan", "rose", "ivory"],
    jade: ["jade", "ivory", "cyan", "gold"],
    ivory: ["ivory", "gold", "cyan"]
  };
  var PAL_KEYS = ["wam", "cosmic", "rose", "violet", "jade", "ivory", "wam", "cosmic"];

  /* ——— 螺旋星屑 ——— */
  var G = [];
  function buildGalaxy() {
    G = []; seed = 20270101;
    var count = reduce ? 520 : (W < 700 ? 720 : (W < 1120 ? 980 : 1380));
    if (W > 1900) count = 1560;
    var keys = ["gold", "gold", "gold", "ivory", "ivory", "cyan", "cyan", "rose", "violet", "violet", "jade", "gold", "ivory"];
    for (var i = 0; i < count; i++) {
      var halo = i % 9 === 0;
      var p = { halo: halo };
      if (!halo) {
        var rr = .045 + Math.pow(rnd(), .63) * .98;
        var arm = (i % 2 === 0) ? 0 : Math.PI;
        var scater = (rnd() + rnd() + rnd() - 1.5) * .54 * (1.06 - rr * .42);
        p.rad = rr; p.ang = arm + rr * 5.15 + scater + .32;
        p.thick = (rnd() + rnd() + rnd() - 1.5) * .082 * (1.22 - rr * .52);
        p.om = .15 + (1 - rr) * .17;
      } else {
        p.rad = .3 + rnd() * 1.06; p.ang = rnd() * TAU;
        p.thick = (rnd() * 2 - 1) * .34; p.om = .075 + rnd() * .055;
      }
      p.size = halo ? (.075 + rnd() * .16) : (.1 + Math.pow(rnd(), 1.75) * .275 + (rnd() > .945 ? .12 : 0));
      p.alpha = halo ? (.22 + rnd() * .32) : (.46 + rnd() * .5);
      p.tw = .7 + rnd() * 2.7; p.ph = rnd() * TAU;
      p.key = keys[Math.floor(rnd() * keys.length)]; p.spr = CL[p.key].spr;
      G.push(p);
    }
    builtW = W;
  }
  function layout() {
    if (W < 760) { cx = W * .69; cy = H * .2; R = Math.min(W * .54, H * .32); }
    else if (W < 1120) { cx = W * .68; cy = H * .275; R = Math.min(W * .4, H * .35); }
    else { cx = W * .715; cy = H * .46; R = Math.min(W * .335, H * .5); }
  }
  function drawGalaxy(dt) {
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
    g.clearRect(0, 0, W, H);
    var tilt = .6 + (P.y - .5) * .16 + Math.sin(t * .12) * .02;
    var ct = Math.cos(tilt), st = Math.sin(tilt);
    var ry = t * .022 + (P.x - .5) * .3;
    var cr = Math.cos(ry), sr = Math.sin(ry);
    var fov = 3.05;
    g.globalCompositeOperation = "lighter";
    g.save(); g.translate(cx, cy); g.scale(R * 1.02, R * .68);
    var cg = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    cg.addColorStop(0, "rgba(67,111,162,.28)"); cg.addColorStop(.34, "rgba(44,84,136,.15)");
    cg.addColorStop(.68, "rgba(30,55,103,.055)"); cg.addColorStop(1, "rgba(20,35,70,0)");
    g.fillStyle = cg; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.restore();
    var shiftX = (P.x - .5) * -20, shiftY = (P.y - .5) * -14;
    for (var i = 0; i < G.length; i++) {
      var p = G[i];
      var a = p.ang + t * p.om;
      var x0 = Math.cos(a) * p.rad, z0 = Math.sin(a) * p.rad;
      var x1 = x0 * cr - z0 * sr, z1 = x0 * sr + z0 * cr;
      var y1 = p.thick * ct - z1 * st, z2 = p.thick * st + z1 * ct;
      var persp = fov / (fov + z2 * .92);
      var sx = cx + x1 * R * persp * 1.08 + shiftX, sy = cy + y1 * R * persp + shiftY;
      if (sx < -30 || sx > W + 30 || sy < -30 || sy > H + 30) continue;
      var tw = .72 + .28 * Math.sin(t * p.tw + p.ph);
      var alpha = p.alpha * tw * (z2 < 0 ? 1.06 : .82);
      var sz = p.size * persp * (p.halo ? 29 : 34);
      g.globalAlpha = clamp(alpha, 0, 1);
      g.drawImage(p.spr, sx - sz * .5, sy - sz * .5, sz, sz);
    }
    g.globalAlpha = 1;
    drawShoots(dt);
    g.globalCompositeOperation = "source-over";
  }

  var shoots = [], nextShoot = 2.2;
  function drawShoots(dt) {
    if (!reduce && t > nextShoot) {
      nextShoot = t + 3.1 + rnd() * 4.4;
      var sx = W * (.32 + rnd() * .62), sy = H * (.03 + rnd() * .22);
      var dir = rnd() > .3 ? -1 : 1;
      shoots.push({ x: sx, y: sy, vx: dir * (300 + rnd() * 240), vy: 145 + rnd() * 140, life: 0, max: .72 + rnd() * .42 });
    }
    for (var i = shoots.length - 1; i >= 0; i--) {
      var s = shoots[i]; s.life += dt;
      if (s.life >= s.max) { shoots.splice(i, 1); continue; }
      s.x += s.vx * dt; s.y += s.vy * dt;
      var k = s.life / s.max, al = Math.sin(k * Math.PI); al = Math.pow(al, .7);
      var tx = s.x - s.vx * .13, ty = s.y - s.vy * .13;
      var lg = g.createLinearGradient(tx, ty, s.x, s.y);
      lg.addColorStop(0, "rgba(160,215,255,0)"); lg.addColorStop(.7, "rgba(190,226,255," + (al * .36).toFixed(3) + ")"); lg.addColorStop(1, "rgba(255,245,224," + (al * .95).toFixed(3) + ")");
      g.globalAlpha = 1; g.strokeStyle = lg; g.lineWidth = 1.25; g.lineCap = "round";
      g.beginPath(); g.moveTo(tx, ty); g.lineTo(s.x, s.y); g.stroke();
      g.globalAlpha = al * .9; g.drawImage(CL.ivory.spr, s.x - 12, s.y - 12, 24, 24);
    }
    g.globalAlpha = 1;
  }

  /* ——— 烟花 ——— */
  var rockers = [], sparks = [], rings = [], flashes = [], timers = [];
  function explode(x, y, style, palKey, scale) {
    scale = scale || 1;
    var pals = PALS[palKey] || PALS.wam;
    var mobile = W < 700;
    var baseCount = style === "heart" ? 142 : (style === "ring" ? 114 : 148);
    var count = Math.round(baseCount * Math.min(1.12, Math.max(.5, scale)) * (mobile ? .72 : 1));
    if (sparks.length > 780) count = Math.round(count * .52);
    var maxSp = (style === "ring" ? 316 : 352) * scale;
    var rot = -.24 + (rnd() - .5) * .42; var cosr = Math.cos(rot), sinr = Math.sin(rot);
    for (var i = 0; i < count; i++) {
      var aa = rnd() * TAU, vx = 0, vy = 0, sp;
      if (style === "ring") {
        sp = maxSp * (.88 + rnd() * .14);
        var ax = Math.cos(aa) * sp, ay = Math.sin(aa) * sp * .45;
        vx = ax * cosr - ay * sinr + (rnd() - .5) * maxSp * .075;
        vy = ax * sinr + ay * cosr + (rnd() - .5) * maxSp * .075;
      } else if (style === "wilstar") {
        var r = .15 + .85 * Math.pow(rnd(), .72);
        var sa = ((i % 2 === 0) ? 0 : Math.PI) + r * 3.35 + (rnd() - .5) * .25;
        sp = maxSp * r; vx = Math.cos(sa) * sp; vy = Math.sin(sa) * sp;
      } else if (style === "heart") {
        var ht = (i / count) * TAU + (rnd() - .5) * .03;
        var hx = 16 * Math.pow(Math.sin(ht), 3);
        var hy = -(13 * Math.cos(ht) - 5 * Math.cos(2 * ht) - 2 * Math.cos(3 * ht) - Math.cos(4 * ht));
        vx = hx / 17 * maxSp + (rnd() - .5) * maxSp * .07;
        vy = hy / 17 * maxSp + (rnd() - .5) * maxSp * .07;
        if (i % 6 === 0) { var rr = Math.sqrt(rnd()) * .78; vx *= rr; vy *= rr; }
      } else {
        sp = maxSp * (.16 + Math.pow(rnd(), .56) * .9);
        vx = Math.cos(aa) * sp; vy = Math.sin(aa) * sp;
      }
      var col = CL[pals[Math.floor(rnd() * pals.length)]];
      sparks.push({
        x: x, y: y, px: x, py: y, vx: vx, vy: vy, life: 0, max: 1.42 + rnd() * 1.18,
        size: (2.15 + Math.pow(rnd(), 1.55) * 4.25) * Math.min(scale, 1.12), col: col,
        drag: 1.52 + rnd() * .56, gravity: 56 + rnd() * 40, tw: 7 + rnd() * 12, ph: rnd() * TAU,
        flick: rnd() < .3, sple: rnd() < .22
      });
    }
    rings.push({ x: x, y: y, life: 0, max: .82, rmax: (style === "heart" ? 108 : 138) * scale, rgb: CL[pals[0]].rgb });
    flashes.push({ x: x, y: y, life: 0, max: .42, size: 160 * scale, col: CL[pals[Math.min(1, pals.length - 1)]] });
    if (window.SparkSound && window.SparkSound.boom) { try { window.SparkSound.boom(scale, style); } catch (e) {} }
  }
  function pushRocket(tx, ty, style, palKey, scale, sx, sy) {
    sy = sy == null ? H + 14 : sy;
    sx = sx == null ? tx + (rnd() - .5) * W * .13 : sx;
    var dur = .74 + rnd() * .18; var gv = 150;
    var vy = (ty - sy - .5 * gv * dur * dur) / dur;
    var vx = (tx - sx) / dur;
    rockers.push({ x: sx, y: sy, vx: vx, vy: vy, g: gv, life: 0, dur: dur, tx: tx, ty: ty, style: style, palKey: palKey, sc: scale, trail: [] });
    if (window.SparkSound && window.SparkSound.launch) { try { window.SparkSound.launch(scale); } catch (e) {} }
  }
  function updateFireworks(dt) {
    for (var i = rockers.length - 1; i >= 0; i--) {
      var r = rockers[i]; r.life += dt; r.x += r.vx * dt; r.y += r.vy * dt; r.vy += r.g * dt;
      r.trail.push({ x: r.x, y: r.y }); if (r.trail.length > 16) r.trail.shift();
      if (r.life >= r.dur || r.y <= r.ty || r.vy >= 38) {
        explode(r.x, r.y, r.style, r.palKey, r.sc); r.c = 1; rockers.splice(i, 1);
      }
    }
    for (var j = sparks.length - 1; j >= 0; j--) {
      var s = sparks[j]; s.life += dt;
      if (s.life >= s.max || s.y > H + 70) { sparks.splice(j, 1); continue; }
      s.px = s.x; s.py = s.y;
      var dr = Math.exp(-s.drag * dt);
      s.vx *= dr; s.vy = s.vy * dr + s.gravity * dt;
      s.x += s.vx * dt; s.y += s.vy * dt;
    }
    for (var k = rings.length - 1; k >= 0; k--) { rings[k].life += dt; if (rings[k].life >= rings[k].max) rings.splice(k, 1); }
    for (var m = flashes.length - 1; m >= 0; m--) { flashes[m].life += dt; if (flashes[m].life >= flashes[m].max) flashes.splice(m, 1); }
  }
  function drawFireworks(dt) {
    updateFireworks(dt);
    f.setTransform(DPR, 0, 0, DPR, 0, 0); f.globalAlpha = 1; f.globalCompositeOperation = "source-over";
    f.clearRect(0, 0, W, H);
    if (!sparks.length && !rockers.length && !rings.length && !flashes.length) return;
    f.globalCompositeOperation = "lighter";
    for (var a = 0; a < flashes.length; a++) {
      var fl = flashes[a]; var ft = fl.life / fl.max; var fs = fl.size * (.78 + ft * 1.42);
      f.globalAlpha = Math.pow(1 - ft, 2.1) * .86;
      f.drawImage(fl.col.spr, fl.x - fs, fl.y - fs, fs * 2, fs * 2);
    }
    for (var b = 0; b < rings.length; b++) {
      var ri = rings[b]; var rt = ri.life / ri.max;
      var rad = ri.rmax * (1 - Math.pow(1 - rt, 2.5));
      f.globalAlpha = 1; f.strokeStyle = rgba(ri.rgb, (1 - rt) * .42);
      f.lineWidth = 1.7 * (1 - rt) + .35; f.beginPath(); f.arc(ri.x, ri.y, rad, 0, TAU); f.stroke();
    }
    f.globalAlpha = 1; f.lineCap = "round";
    for (var c = 0; c < sparks.length; c++) {
      var s = sparks[c]; var prog = s.life / s.max;
      var base = Math.pow(1 - prog, 1.22);
      var flk = s.flick ? (.58 + .42 * Math.pow(.5 + .5 * Math.sin(s.life * 45 + s.ph), 3)) : 1;
      var twk = .8 + .2 * Math.sin(s.life * s.tw + s.ph);
      var alpha = base * flk * twk;
      if (s.spile && Math.sin(s.life * 37 + s.ph) < -.55) alpha *= .35;
      var tx = s.x - s.vx * .036, ty = s.y - s.vy * .036;
      if (alpha > .09) {
        f.globalAlpha = 1; f.strokeStyle = rgba(s.col.rgb, alpha * .42);
        f.lineWidth = Math.max(.65, s.size * .54);
        f.beginPath(); f.moveTo(tx, ty); f.lineTo(s.x, s.y); f.stroke();
      }
      var sz = s.size * (5.5 - 1.3 * prog) * (base * .5 + .5);
      f.globalAlpha = clamp(alpha, 0, 1);
      f.drawImage(s.col.spr, s.x - sz * .5, s.y - sz * .5, sz, sz);
    }
    for (var d = 0; d < rockers.length; d++) {
      var r = rockers[d]; if (r.trail.length < 2) continue;
      var fst = r.trail[0];
      var lg = f.createLinearGradient(fst.x, fst.y, r.x, r.y);
      lg.addColorStop(0, "rgba(255,205,140,0)"); lg.addColorStop(.5, "rgba(255,218,160,.38)"); lg.addColorStop(1, "rgba(255,246,224,.95)");
      f.globalAlpha = 1; f.strokeStyle = lg; f.lineWidth = 2;
      f.beginPath(); f.moveTo(fst.x, fst.y);
      for (var e = 1; e < r.trail.length; e++) f.lineTo(r.trail[e].x, r.trail[e].y);
      f.stroke();
      f.globalAlpha = .9; f.drawImage(CL.ivory.spr, r.x - 13, r.y - 13, 26, 26);
    }
    f.globalAlpha = 1; f.globalCompositeOperation = "source-over";
  }

  /* ——— 自动星火与交互 ——— */
  var nextAuto = .9;
  function autoLaunch() {
    var styles = ["peony", "peony", "wilstar", "ring", "peony"];
    var st = styles[Math.floor(rnd() * styles.length)];
    var pk = PAL_KEYS[Math.floor(rnd() * PAL_KEYS.length)];
    var tx, ty;
    if (W < 700) { tx = W * (.56 + rnd() * .26); ty = H * (.16 + rnd() * .22); }
    else { tx = W * (.57 + rnd() * .25); ty = H * (.14 + rnd() * .27); }
    pushRocket(tx, ty, st, pk, (W < 700 ? .68 : .76) + rnd() * .22);
  }
  function launchAt(x, y, scale, palKey, style) {
    var pk = palKey || PAL_KEYS[Math.floor(rnd() * PAL_KEYS.length)];
    var styles = ["peony", "wilstar", "ring", "peony"];
    var st = style || styles[Math.floor(rnd() * styles.length)];
    pushRocket(clamp(x, W * .06, W * .94), clamp(y, H * .08, H * .72), st, pk, scale || .86, clamp(x + (rnd() - .5) * 10, W * .05, W * .95), H + 14);
  }
  function heartAt(x, y, scale) {
    pushRocket(clamp(x, W * .18, W * .82), clamp(y, H * .15, H * .55), "heart", "wam", scale || 1.02, W * .5 + (x - W * .5) * .35, H + 16);
  }
  function finale() {
    var n = W < 700 ? 4 : 7;
    var styles = ["wilstar", "ring", "peony", "heart", "peony", "ring", "wilstar"];
    var keys = ["cosmic", "wm", "rose", "wam", "ivory", "violet", "jade"];
    var correctKeys = ["cosmic", "wam", "rose", "wam", "ivory", "violet", "jade"];
    for (var i = 0; i < n; i++) {
      (function (idx) {
        var delay = idx === 0 ? 40 : idx * 235 + rnd() * 100;
        var id = setTimeout(function () {
          var st = styles[idx % styles.length];
          var tx, ty;
          if (st === "heart") { tx = W * .5; ty = H * .3; }
          else if (W < 700) { tx = W * (.24 + rnd() * .52); ty = H * (.15 + rnd() * .22); }
          else { tx = W * (.2 + rnd() * .58); ty = H * (.14 + rnd() * .3); }
          pushRocket(tx, ty, st, correctKeys[idx % correctKeys.length], st === "heart" ? 1.0 : .82 + rnd() * .2, null, H + 14);
        }, delay);
        timers.push(id);
      })(i);
    }
  }
  function burstAt(x, y, palKey, scale) { explode(clamp(x, 10, W - 10), clamp(y, 10, H - 10), "ring", palKey || "wam", scale || .5); }
  function celebrateLike(x, y, key) {
    explode(clamp(x, 30, W - 30), clamp(y, 40, H - 40), "peony", key || "wam", .42);
  }

  window.addEventListener("pointermove", function (e) {
    P.tx = clamp(e.clientX / W, 0, 1); P.ty = clamp(e.clientY / H, 0, 1);
  }, { passive: true });
  window.addEventListener("pointerdown", function (e) {
    if (e.button != null && e.button !== 0 && e.pointerType === "mouse") return;
    var el = e.target;
    if (el && el.closest && el.closest("a, button, input, textarea, label, fieldset, .glass, .site-head, .site-foot, .wish-card")) return;
    if (window.scrollY > H * .86) return;
    launchAt(e.clientX, e.clientY, .72 + rnd() * .22);
  });
  doc.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") { running = false; if (raf) { window.cancelAnimationFrame(raf); raf = 0; } }
    else if (!running) { running = true; last = 0; raf = window.requestAnimationFrame(frame); }
  });
  window.addEventListener("resize", size);

  function size() {
    W = window.innerWidth || 1440; H = window.innerHeight || 900;
    DPR = Math.min(window.devicePixelRatio || 1, W < 700 ? 1.75 : 1.6);
    [gcv, fcv].forEach(function (cv) { cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); });
    layout();
    if (builtW < 0 || Math.abs(W - builtW) > 90) buildGalaxy();
    last = 0;
  }
  function frame(ts) {
    if (!running) return;
    var now = ts / 1000; if (!last) last = now;
    var dt = clamp(now - last, .001, .038); last = now; t += dt;
    P.x += (P.tx - P.x) * .055; P.y += (P.ty - P.y) * .04;
    drawGalaxy(dt);
    if (!reduce && t > nextAuto && window.scrollY < H * .72) { autoLaunch(); nextAuto = t + 4.2 + rnd() * 3.8; }
    if (!reduce || sparks.length || rockers.length || rings.length || flashes.length) drawFireworks(dt);
    raf = window.requestAnimationFrame(frame);
  }

  size();
  f.setTransform(DPR, 0, 0, DPR, 0, 0); f.clearRect(0, 0, W, H);
  raf = window.requestAnimationFrame(frame);
  window.SparkEngine = {
    launchAt: launchAt, heartAt: heartAt, finale: finale, burstAt: burstAt, celebrateLike: celebrateLike,
    refresh: size
  };
})();