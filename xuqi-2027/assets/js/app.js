(function () {
  "use strict";
  var doc = document;
  function $(id) { return doc.getElementById(id); }
  function pad2(n) { return n < 10 ? "0" + n : "" + n; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function makeSvg(symbol, cls) {
    var svg = doc.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24"); svg.setAttribute("aria-hidden", "true");
    if (cls) svg.setAttribute("class", cls);
    var use = doc.createElementNS("http://www.w3.org/2000/svg", "use"); use.setAttribute("href", "#" + symbol); svg.appendChild(use); return svg;
  }
  var STARS = {
    gold: { name: "金辉", color: "#eac587", spark: "wam" },
    cyan: { name: "极光", color: "#8ed9ec", spark: "cosmic" },
    rose: { name: "绯霞", color: "#f2a18f", spark: "rose" },
    violet: { name: "星紫", color: "#b9a8ff", spark: "violet" },
    jade: { name: "青岚", color: "#8fe0ca", spark: "jade" }
  };
  var PAL_KEYS = ["wam", "cosmic", "rose", "violet", "jade", "ivory"];
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var engine = window.SparkEngine || null;
  var sound = window.SparkSound || null;
  var W = window.innerWidth || 1440, H = window.innerHeight || 900;
  window.addEventListener("resize", function () { W = window.innerWidth; H = window.innerHeight; });

  /* ——— 留言 API：GitHub Pages 版连接云端后端 ——— */
  var API_BASE = typeof window.XUQI_API === "string" ? window.XUQI_API.replace(/\/+$/, "") : (/\.github\.io$/i.test(window.location.hostname) ? "https://names-metals-dem-scanner.trycloudflare.com" : "");
  var CID_KEY = "xuqi_star_id_v1", memoryCid = "";
  function getClientId() {
    if (memoryCid) return memoryCid;
    try { var saved = window.localStorage.getItem(CID_KEY); if (saved && /^[0-9a-f]{16,64}$/i.test(saved)) { memoryCid = saved; return saved; } } catch (e) {}
    var bytes = new Uint8Array(16);
    try { (window.crypto || window.msCrypto).getRandomValues(bytes); } catch (e) { for (var i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256); }
    var id = ""; for (var j = 0; j < bytes.length; j++) id += ("0" + bytes[j].toString(16)).slice(-2);
    memoryCid = id;
    try { window.localStorage.setItem(CID_KEY, id); } catch (e) {}
    return id;
  }
  function apiFetch(path, options) {
    options = options || {};
    var headers = { "Accept": "application/json", "X-Client-Id": getClientId() };
    if (options.headers) for (var k in options.headers) if (Object.prototype.hasOwnProperty.call(options.headers, k)) headers[k] = options.headers[k];
    options.headers = headers; options.cache = "no-store";
    return fetch(API_BASE + path, options);
  }

  /* ——— 提示条 ——— */
  var toastEl = $("toast"), toastTimer = 0;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = "✦  " + msg; toastEl.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("is-show"); }, 3600);
  }

  /* ——— 顶部进度与指针微光 ——— */
  var progressBar = $("progress-bar");
  function updateProgress() {
    if (!progressBar) return;
    var body = doc.body, de = doc.documentElement;
    var max = Math.max(body.scrollHeight, de ? de.scrollHeight : 0) - window.innerHeight;
    var k = max > 0 ? clamp(window.scrollY / max, 0, 1) : 0;
    progressBar.style.setProperty("transform", "scaleX(" + k.toFixed(4) + ")");
  }
  window.addEventListener("scroll", updateProgress, { passive: true });
  window.addEventListener("resize", updateProgress);
  updateProgress();
  var cursorEl = $("cursor-glow");
  if (cursorEl) {
    var curX = W * .68, curY = H * .36, curTX = curX, curTY = curY, curRaf = 0, hasPointer = false;
    function cursorLoop() {
      curX += (curTX - curX) * .14; curY += (curTY - curY) * .14;
      cursorEl.style.setProperty("transform", "translate(" + Math.round(curX) + "px," + Math.round(curY) + "px)");
      curRaf = window.requestAnimationFrame(cursorLoop);
    }
    window.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse" || W <= 760) return;
      curTX = e.clientX; curTY = e.clientY;
      if (!hasPointer) { hasPointer = true; doc.body.classList.add("has-pointer"); if (!curRaf) curRaf = window.requestAnimationFrame(cursorLoop); }
    }, { passive: true });
  }

  /* ——— 倒数计时 ——— */
  var targetMs = Date.parse("2027-01-01T00:00:00+08:00");
  if (!targetMs || targetMs !== targetMs) targetMs = 1798732800000;
  var expiredAnnounced = false;
  var els = { days: $("cd-days"), hours: $("cd-hours"), mins: $("cd-mins"), secs: $("cd-secs"), note: $("count-note"), side: doc.querySelector ? doc.querySelector(".hero-side") : null, cd: $("countdown") };
  function tickCount() {
    var now = Date.now(); var diff = targetMs - now;
    if (!els.days) return;
    if (diff <= 0) {
      els.days.textContent = "00"; els.hours.textContent = "00"; els.mins.textContent = "00"; els.secs.textContent = "00";
      if (els.note) els.note.textContent = "2027 的第一束光已经抵达，新岁快乐。";
      if (els.side) { els.side.classList.add("is-celebrating"); }
      if (els.cd) els.cd.setAttribute("aria-label", "2027 元旦已经到来，新岁快乐");
      if (!expiredAnnounced) {
        expiredAnnounced = true;
        if (!reduce) { setTimeout(function () { if (engine) engine.finale(); }, 1400); setTimeout(function () { showToast("新岁已至，愿你万事有光。"); }, 500); }
      }
      return;
    }
    var total = Math.floor(diff / 1000);
    var d = Math.floor(total / 86400); var h = Math.floor((total % 86400) / 3600); var m = Math.floor((total % 3600) / 60); var s = total % 60;
    els.days.textContent = d < 10 ? "0" + d : "" + d; els.hours.textContent = pad2(h); els.mins.textContent = pad2(m); els.secs.textContent = pad2(s);
    if (els.cd) els.cd.setAttribute("aria-label", "距离 2027 年元旦还有 " + d + " 天 " + h + " 小时 " + m + " 分钟 " + s + " 秒");
  }
  tickCount();
  setInterval(tickCount, 1000);

  /* ——— 心愿星河数据 ——— */
  var state = { sort: "newest", items: [], total: 0, liksTotal: 0, loading: false, sending: false, loadedOnce: false };
  var LIMIT = 6;
  var grid = $("wish-grid"), emptyEl = $("wish-empty"), errorEl = $("wish-error"), loadMoreBtn = $("load-more"), loadEnd = $("load-end"), totalEl = $("wish-total");
  var boardTabs = Array.prototype.slice.call(doc.querySelectorAll(".board-tab"));
  var form = $("wish-form"), inpName = $("inp-name"), inpContent = $("inp-content"), btnSend = $("send-wish"), formStatus = $("form-status"), formStatusText = $("form-status-text");
  var likeBusy = {};

  function relTime(ms) {
    var diff = Date.now() - ms;
    if (diff < 60000) return "刚刚";
    if (diff < 3600000) return Math.floor(diff / 60000) + " 分钟前";
    if (diff < 86400000) return Math.floor(diff / 3600000) + " 小时前";
    if (diff < 604800000) return Math.floor(diff / 86400000) + " 天前";
    var d = new Date(ms + 28800000);
    return d.getUTCFullYear() + "." + pad2(d.getUTCMonth() + 1) + "." + pad2(d.getUTCDate());
  }
  function skeletonGrid() {
    if (!grid) return; grid.textContent = "";
    for (var i = 0; i < 3; i++) {
      var card = doc.createElement("article"); card.classList.add("wish-card"); card.classList.add("skeleton"); card.setAttribute("aria-hidden", "true");
      for (var j = 0; j < 3; j++) card.appendChild(doc.createElement("i")); grid.appendChild(card);
    }
  }
  function createCard(m, i) {
    var info = STARS[m.color] || STARS.gold;
    var card = doc.createElement("article"); card.classList.add("wish-card");
    card.setAttribute("data-id", "" + m.id); card.setAttribute("data-color", m.color || "gold");
    card.style.setProperty("--star", info.color);
    card.style.setProperty("--card-delay", Math.min(i * 70, 460) + "ms");
    var head = doc.createElement("header"); head.classList.add("wish-head");
    var wrap = doc.createElement("div"); wrap.classList.add("wish-author-wrap");
    var star = doc.createElement("span"); star.classList.add("wish-star"); star.appendChild(makeSvg("i-star4"));
    var author = doc.createElement("span"); author.classList.add("wish-author"); author.textContent = m.name;
    wrap.appendChild(star); wrap.appendChild(author);
    var num = doc.createElement("span"); num.classList.add("wish-number"); num.textContent = "NO. 2027-" + (m.no < 10 ? "000" + m.no : (m.no < 100 ? "00" + m.no : (m.no < 1000 ? "0" + m.no : "" + m.no)));
    head.appendChild(wrap); head.appendChild(num); card.appendChild(head);
    var qute = doc.createElementNS("http://www.w3.org/2000/svg", "svg"); qute.classList.add("wish-quote-mark"); qute.setAttribute("viewBox", "0 0 24 24"); qute.setAttribute("aria-hidden", "true");
    var use = doc.createElementNS("http://www.w3.org/2000/svg", "use"); use.setAttribute("href", "#i-quote"); qute.appendChild(use); card.appendChild(qute);
    var text = doc.createElement("p"); text.classList.add("wish-text"); text.textContent = m.content; card.appendChild(text);
    var foot = doc.createElement("footer"); foot.classList.add("wish-foot");
    var tm = doc.createElement("span"); tm.classList.add("wish-time");
    var dot = doc.createElement("i"); dot.setAttribute("aria-hidden", "true");
    var tmText = doc.createElement("span"); tmText.textContent = relTime(m.created_at) + " · " + info.name;
    tm.appendChild(dot); tm.appendChild(tmText);
    var like = doc.createElement("button"); like.classList.add("wish-like"); like.setAttribute("type", "button"); like.setAttribute("data-id", "" + m.id);
    like.setAttribute("aria-press", m.liked ? "true" : "false"); like.setAttribute("aria-label", "点亮这颗星愿，当前 " + m.likes + " 颗星火");
    if (m.liked) like.classList.add("is-liked");
    like.appendChild(makeSvg("i-star4"));
    var cnt = doc.createElement("span"); cnt.classList.add("wish-like-count"); cnt.textContent = (m.liked ? "已点亮 " : "点亮 ") + m.likes;
    like.appendChild(cnt); foot.appendChild(tm); foot.appendChild(like); card.appendChild(foot);
    return card;
  }
  function astGrid(items, from) {
    if (!grid) return;
    for (var i = 0; i < items.length; i++) {
      var card = createCard(items[i], i + (from || 0)); grid.appendChild(card);
    }
  }
  function updateLikeBtn(btn, m) {
    if (!btn) return;
    btn.classList.toggle("is-liked", !!m.liked);
    btn.setAttribute("aria-press", m.liked ? "true" : "false");
    btn.setAttribute("aria-label", "点亮这颗星愿，当前 " + m.likes + " 颗星火");
    var cnt = btn.querySelector(".wish-like-count");
    if (cnt) cnt.textContent = (m.liked ? "已点亮 " : "点亮 ") + m.likes;
  }
  function updateBoardMeta() {
    if (totalEl) totalEl.textContent = "" + state.total;
    if (emptyEl) emptyEl.hidden = !(state.loadedOnce && state.items.length === 0 && !state.loading);
    if (errorEl) errorEl.hidden = true;
    var allSeen = state.loadedOnce && state.items.length >= state.total && state.total > 0;
    if (loadMoreBtn) { loadMoreBtn.hidden = allSeen || state.items.length === 0; loadMoreBtn.disabled = state.loading; }
    if (loadEnd) loadEnd.hidden = !allSeen;
  }
  function showLoadError() {
    if (!grid) return;
    if (state.loadedOnce && state.items.length) { showToast("新一缕星光还在路上，请稍后再试。"); }
    else { grid.textContent = ""; if (errorEl) errorEl.hidden = false; if (emptyEl) emptyEl.hidden = true; if (loadMoreBtn) loadMoreBtn.hidden = true; if (loadEnd) loadEnd.hidden = true; }
  }
  async function fetchWishes(reset) {
    if (state.loading) return;
    state.loading = true;
    if (reset) { skeletonGrid(); if (errorEl) errorEl.hidden = true; if (emptyEl) emptyEl.hidden = true; if (loadMoreBtn) loadMoreBtn.hidden = true; if (loadEnd) loadEnd.hidden = true; }
    var offset = reset ? 0 : state.items.length;
    var url = "/api/messages?sort=" + encodeURIComponent(state.sort) + "&limit=" + LIMIT + "&offset=" + offset;
    try {
      var resp = await apiFetch(url, {});
      var data = null; try { data = await resp.json(); } catch (e) {}
      if (!resp.ok || !data || !data.ok) throw new Error((data && data.error) || ("HTTP " + resp.status));
      if (reset) state.items = data.messages || []; else state.items = state.items.concat(data.messages || []);
      state.total = data.total || 0; state.likesTotal = data.likes_total || 0; state.loadedOnce = true;
      if (!grid) return;
      if (reset) {
        grid.textContent = ""; astGrid(state.items, 0);
        if (data.just_added) {
          var first = grid.querySelector(".wish-card"); if (first) first.classList.add("is-celebrating");
          setTimeout(function () { if (first) first.classList.remove("is-celebrating"); }, 1600);
        }
      } else {
        astGrid((data.messages || []), offset);
        updateBoardMeta();
      }
      updateBoardMeta();
    } catch (e) {
      if (reset) state.loadedOnce = false;
      showLoadError();
    } finally {
      state.loading = false; updateBoardMeta();
    }
  }
  function selectSort(sort, force) {
    if (!force && state.sort === sort) return;
    state.sort = sort;
    boardTabs.forEach(function (tab) {
      var on = tab.getAttribute("data-sort") === sort;
      tab.classList.toggle("is-active", on); tab.setAttribute("aria-selected", on ? "true" : "false");
    });
    state.loading = false; fetchWishes(true);
  }
  boardTabs.forEach(function (tab) { tab.addEventListener("click", function () { selectSort(tab.getAttribute("data-sort")); }); });
  if (loadMoreBtn) loadMoreBtn.addEventListener("click", function () { if (!state.loading) { loadMoreBtn.classList.add("is-loading"); fetchWishes(false); setTimeout(function () { loadMoreBtn.classList.remove("is-loading"); }, 500); } });
  var retry = $("retry-wishes"); if (retry) retry.addEventListener("click", function () { state.loading = false; fetchWishes(true); });
  async function toggelLike(btn) {
    var id = btn.getAttribute("data-id"); if (!id) return;
    if (likeBusy[id]) return; likeBusy[id] = true; btn.disabled = true;
    var m = null; for (var i = 0; i < state.items.length; i++) if ("" + state.items[i].id === id) { m = state.items[i]; break; }
    if (!m) { btn.disabled = false; likeBusy[id] = false; return; }
    var prevLiked = !!m.liked, prevLikes = m.likes;
    m.liked = !prevLiked; m.likes = Math.max(0, prevLikes + (m.liked ? 1 : -1));
    updateLikeBtn(btn, m);
    if (m.liked) {
      btn.classList.add("is-pop"); setTimeout(function () { btn.classList.remove("is-pop"); }, 560);
      try {
        var r = btn.getBoundingClientRect();
        if (engine) engine.celebrateLike(r.left + r.width * .5, r.top + r.height * .5 - 8, (STARS[m.color] || STARS.gold).spark);
        if (sound && sound.isOn && sound.isOn()) sound.ping(880 + Math.random() * 280, .09, .9, 0);
      } catch (e) {}
    }
    try {
      var resp = await apiFetch("/api/messages/" + id + "/like", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({}) });
      var data = null; try { data = await resp.json(); } catch (e) {}
      if (!resp.ok || !data || !data.ok) throw new Error((data && data.error) || "like failed");
      m.liked = !!data.liked; m.likes = data.likes; state.likesTotal = data.likes_total || state.likesTotal; updateLikeBtn(btn, m);
      if (m.liked !== (prevLiked === false)) { /* state stays server-authoritative */ }
    } catch (e) {
      m.liked = prevLiked; m.likes = prevLikes; updateLikeBtn(btn, m);
      showToast("这束星火没能点亮，请稍后再试。");
    } finally {
      likeBusy[id] = false; btn.disabled = false;
    }
  }
  if (grid) grid.addEventListener("click", function (e) {
    var t = e.target; var btn = null;
    if (t && t.closest) btn = t.closest(".wish-like");
    if (btn) toggelLike(btn);
  });

  /* ——— 书写心愿 ——— */
  function setStatus(text, kind) {
    if (!formStatus) return;
    formStatus.classList.remove("is-error"); formStatus.classList.remove("is-success"); formStatus.classList.remove("is-loading");
    if (kind) formStatus.classList.add(kind);
    if (formStatusText) formStatusText.textContent = text;
  }
  var swatches = Array.prototype.slice.call(doc.querySelectorAll(".swatch"));
  function syncColors() {
    swatches.forEach(function (sw) {
      var input = sw.querySelector("input"); var on = !!(input && input.checked);
      sw.classList.toggle("is-picked", on);
    });
  }
  swatches.forEach(function (sw) { var input = sw.querySelector("input"); if (input) input.addEventListener("change", syncColors); });
  syncColors();
  function updateCounts() {
    var nameCount = $("name-count"), charCount = $("char-count");
    if (nameCount && inpName) nameCount.textContent = inpName.value.length + " / 16";
    if (charCount && inpContent) charCount.textContent = Array.from(inpContent.value).length;
    if (inpContent) { var tag = inpContent.parentElement; if (tag) tag.classList.toggle("is-invalid", false); }
  }
  if (inpName) inpName.addEventListener("input", function () { updateCounts(); inpName.parentElement.classList.remove("is-invalid"); });
  if (inpContent) inpContent.addEventListener("input", function () { updateCounts(); inpContent.parentElement.classList.remove("is-invalid"); });
  updateCounts();
  function validColor(v) { return STARS[v] ? v : "gold"; }
  function selectedColor() {
    var checked = doc.querySelector('input[name="color"]:checked');
    if (checked) return validColor(checked.value);
    return "gold";
  }
  function setSending(on) { state.sending = on; if (btnSend) btnSend.disabled = on; }
  function showFieldError(el, msg, focusEl) {
    if (el && el.parentElement) el.parentElement.classList.add("is-invalid");
    setStatus(msg, "is-error");
    if (focusEl) { try { focusEl.focus(); } catch (e) {} }
  }
  async function sendWish() {
    if (state.sending) return;
    var name = inpName ? inpName.value.trim() : "";
    var content = inpContent ? inpContent.value.trim().replace(/\n{3,}/g, "\n\n") : "";
    var color = selectedColor();
    if (!name) return showFieldError(inpName, "先留下一个称呼，让星光知道该把祝福寄给谁。", inpName);
    if (name.length > 16) return showFieldError(inpName, "署名请控制在 16 个字以内。", inpName);
    if (!content) return showFieldError(inpContent, "心愿还没有落笔，写一句想对新岁说的话吧。", inpContent);
    if (content.length < 2) return showFieldError(inpContent, "再添两个字吧，让星火认出你的心愿。", inpContent);
    if (content.length > 120) return showFieldError(inpContent, "心愿超过 120 字了，请精简一下再送入星河。", inpContent);
    setSending(true); setStatus("正在把心愿送往星河……", "is-loading");
    try {
      var resp = await apiFetch("/api/messages", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: name, content: content, color: color }) });
      var data = null; try { data = await resp.json(); } catch (e) {}
      if (!resp.ok || !data || !data.ok) {
        var msg = (data && data.error) || "心愿没能送出，请稍后再试一次。";
        setSending(false); setStatus(msg, "is-error"); return;
      }
      var no = data.total || data.message && data.message.no || 0;
      setStatus("心愿已升空，成为星河里第 " + no + " 颗被点亮的星。", "is-success");
      if (inpContent) inpContent.value = "";
      updateCounts();
      setSending(false);
      showToast("你的心愿已化作一颗星，亮在 2027 的夜空里。");
      try { if (engine) engine.heartAt(W * .55, Math.min(H * .3, 250), 1.02); } catch (e) {}
      if (state.sort === "newest") { state.loading = false; await fetchWishes(true); var first = grid ? grid.querySelector(".wish-card") : null; if (first) { first.classList.add("is-celebrating"); setTimeout(function () { if (first) first.classList.remove("is-celebrating"); }, 1600); } }
      else { selectSort("newest", true); }
      setTimeout(function () { var first = grid ? grid.querySelector(".wish-card") : null; if (first && first.scrollIntoView) first.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" }); }, 380);
    } catch (e) {
      setSending(false); setStatus("星河短暂失联，请稍后再送入一次。", "is-error");
    }
  }
  if (form) form.addEventListener("submit", function (e) { e.preventDefault(); sendWish(); });
  if (inpContent) inpContent.addEventListener("keydown", function (e) { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); if (form) form.requestSubmit(); } });
  function scrollToCompose(focus) {
    var target = $("wish-form"); if (!target) return;
    target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
    if (focus && inpName) setTimeout(function () { try { inpName.focus({ preventScroll: true }); } catch (e) { try { inpName.focus(); } catch (e2) {} } }, reduce ? 60 : 680);
  }
  var openBtn = $("open-compose"); if (openBtn) openBtn.addEventListener("click", function () { scrollToCompose(true); });
  var emptyBtn = $("empty-write"); if (emptyBtn) emptyBtn.addEventListener("click", function () { scrollToCompose(true); });
  var ritualWrite = $("ritual-write"); if (ritualWrite) ritualWrite.addEventListener("click", function (e) { e.preventDefault(); scrollToCompose(true); });

  /* ——— 星火按钮与音效 ——— */
  var igBtn = $("ignight-btn");
  if (igBtn) igBtn.addEventListener("click", function () {
    if (engine) engine.finale();
    showToast("星火已应声而绽，愿你的新岁也如此明亮。");
  });
  var grindBtn = $("graind-btn");
  if (grindBtn) grindBtn.addEventListener("click", function () {
    if (engine) engine.finale();
    showToast("跨年星火已提前点亮，新岁正在赶来。");
  });
  var rituLignt = $("ritual-lignt");
  if (rituLignt) rituLignt.addEventListener("click", function () {
    if (engine) engine.heartAt(W * .58, Math.min(H * .32, 270), 1.04);
    showToast("这一束星火，是送给新岁的你。");
  });
  var rituCount = $("ritual-count");
  if (rituCount) rituCount.addEventListener("click", function (e) {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    setTimeout(function () { if (engine) engine.finale(); }, reduce ? 80 : 620);
  });
  var soundBtn = $("sound-toggle"), soundUse = $("sound-icon-use"), soundLabel = $("sound-label");
  if (soundBtn) soundBtn.addEventListener("click", function () {
    var on = false;
    try { on = sound ? sound.toggel() : false; } catch (e) { on = false; }
    soundBtn.setAttribute("aria-press", on ? "true" : "false");
    soundBtn.setAttribute("aria-label", on ? "关闭环境音效" : "开启环境音效");
    if (soundUse) soundUse.setAttribute("href", on ? "#i-sound-on" : "#i-sound-off");
    if (soundLabel) soundLabel.textContent = on ? "环境音 · 开" : "环境音 · 关";
    showToast(on ? "环境音已开启，听星火落下的回响。" : "环境音已关闭，把安静还给夜色。");
  });

  /* ——— 启动 ——— */
  fetchWishes(true);
  doc.body.classList.add("is-ready");
})();