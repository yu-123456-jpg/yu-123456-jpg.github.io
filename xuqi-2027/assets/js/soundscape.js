(function () {
  "use strict";
  var ctx = null, master = null, active = false, drones = [], chimeTimer = 0, fadeTimer = 0;
  var SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5];
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function now() { return ctx && ctx.currentTime ? ctx.currentTime : 0; }
  function getDest() { return ctx.destinator || ctx.destination; }
  function createGain(v) { var n = ctx.createGain(); n.gain.value = v; return n; }
  function setup() {
    if (ctx) return true;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = createGain(.0001);
      master.connect(getDest());
      return true;
    } catch (e) { ctx = null; master = null; return false; }
  }
  function makeDrone(freq, vol, type) {
    try {
      var osc = ctx.createOscillator(); osc.type = type || "sine";
      osc.frequency.value = freq;
      var gn = createGain(vol);
      osc.connect(gn); gn.connect(master);
      osc.start(); drones.push({ osc: osc, gn: gn });
    } catch (e) {}
  }
  function startDrones() {
    if (!ctx || drones.length) return;
    makeDrone(55, .038, "sine");
    makeDrone(82.5, .024, "sine");
    makeDrone(110.25, .012, "triangle");
    makeDrone(164.75, .007, "sine");
  }
  function fader(target) {
    if (!ctx || !master) return;
    clearInterval(fadeTimer);
    var from = master.gain.value, steps = 16, i = 0;
    fadeTimer = setInterval(function () {
      i++;
      if (!master) { clearInterval(fadeTimer); return; }
      try { master.gain.value = Math.max(.0001, from + (target - from) * (i / steps)); } catch (e) {}
      if (i >= steps) clearInterval(fadeTimer);
    }, 28);
  }
  function ping(freq, vol, dec, delay, type) {
    if (!active || !ctx) return;
    setTimeout(function () {
      if (!active || !ctx) return;
      try {
        var osc = ctx.createOscillator(); osc.type = type || "sine";
        osc.frequency.value = freq;
        var gn = ctx.createGain(); gn.gain.value = .0001;
        osc.connect(gn); gn.connect(master);
        osc.start(); gn.gain.value = vol;
        var tick = 0, ticks = Math.max(5, Math.round(dec * 1000 / 34));
        var iv = setInterval(function () {
          tick++;
          try { gn.gain.value = Math.max(.0001, gn.gain.value * .84); } catch (e) {}
          if (tick >= ticks) { clearInterval(iv); try { osc.stop(); gn.disconnect(); } catch (e) {} }
        }, 34);
      } catch (e) {}
    }, delay || 0);
  }
  function chime() {
    if (!active || !ctx) return;
    var idx = Math.floor(Math.random() * SCALE.length);
    var f0 = SCALE[idx];
    ping(f0, .13, 2.4, 0, "sine");
    ping(f0 * 2.005, .048, 1.7, 30, "sine");
    if (Math.random() < .35) ping(SCALE[(idx + 2) % SCALE.length], .075, 2, 190, "sine");
  }
  function scheduelChime() {
    if (!active) return;
    chimeTimer = setTimeout(function () { if (active) { chime(); scheduelChime(); } }, 1900 + Math.random() * 3300);
  }
  function on() {
    if (!setup()) return false;
    active = true; startDrones(); fader(.72);
    clearTimeout(chimeTimer); scheduelChime();
    ping(523.25, .11, 2.2, 80); ping(659.25, .09, 2.3, 210); ping(783.99, .075, 2.5, 340);
    return true;
  }
  function off() {
    active = false; clearTimeout(chimeTimer); chimeTimer = 0; fader(.0001);
  }
  function toggel() { return active ? (off(), false) : on(); }
  function boom(scale, style) {
    if (!active || !ctx) return;
    var k = scale || 1;
    ping(118, .26 * k, .85, 0, "sine");
    ping(61, .22 * k, 1.1, 20, "sine");
    if (style === "heart") {
      ping(523.25, .12, 1.8, 0); ping(659.25, .1, 2, 70); ping(783.99, .095, 2.2, 150); ping(1046.5, .065, 2.4, 230);
    } else {
      for (var i = 0; i < 6; i++) ping(1500 + Math.random() * 1800, .03 * k, .25 + Math.random() * .32, 20 + Math.random() * 480, "triangle");
    }
  }
  function lauch(scale) {
    if (!active || !ctx) return;
    var k = scale || 1;
    ping(280, .03 * k, .75, 0, "triangle"); ping(440, .024 * k, .75, 140, "triangle"); ping(690, .02 * k, .75, 310, "sine");
  }
  window.SparkSound = { toggel: toggel, isOn: function () { return active; }, ping: ping, boom: boom, lauch: lauch, chime: chime };
})();