// Sheetz brand book: a double-sided, spiral-bound book shown one page at a time.
// The view slides from the left page to the right page, then the sheet turns over the coil.
// After the back cover it starts over from the front.
(function () {
  var root = document.querySelector("[data-flipbook]");
  if (!root) return;
  var frame = root.querySelector(".sb-frame"), book = root.querySelector(".sb-book");
  var stackL = root.querySelector(".sb-stack--l"), stackR = root.querySelector(".sb-stack--r");
  var cast = root.querySelector(".sb-cast");
  var count = root.querySelector(".sb-count"), range = root.querySelector(".sb-range");
  var prevBtn = root.querySelector("[data-prev]"), nextBtn = root.querySelector("[data-next]");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var TURN = reduce ? 0 : 950;

  // the sheets of the printed book: [front, back]; 0 = blank side, "v" = the vellum sheet
  var sheets = [];
  for (var p = 1; p <= 25; p += 2) sheets.push([p, p + 1]);   // 1|2 … 25|26
  sheets.push([27, 0]);                                       // 27 backs onto a blank side
  sheets.push(["v", "v"]);                                     // page 28, its own vellum sheet over 29
  sheets.push([29, 30]);                                      // sticker sheet, back cover
  var L = sheets.length;

  // what each page is, from the book's table of contents
  var parts = { 1: "Cover", 2: "What’s a Sheetz?", 3: "Table of Contents", 4: "In the Beginning", 5: "History of Sheetz",
    6: "History of the Logo", 7: "History of the Logo", 8: "Updated Logo", 9: "Logo Variations", 10: "About the Logo",
    11: "Sheetz Freak", 12: "Clear Space", 13: "Logo Misuse", 14: "Colorz", 15: "Typography", 16: "Stationery", 17: "Stationery",
    18: "Website", 19: "Mobile Website", 20: "Mobile App", 21: "Email Newsletter", 22: "Presentation", 23: "Presentation",
    24: "Ad Campaign · Instagram", 25: "Ad Campaign · Billboard", 26: "Ad Campaign · Magazine", 27: "Ad Campaign · Web Banners",
    v: "Logo on Parchment", 29: "Sticker Sheet", 30: "Back Cover" };

  // page 29's stickers, cut out along their die lines: [left %, top %, width %, how it moves once stuck down]
  var STICKERS = [[56.375, 3.062, 31.469, "sway"], [19.781, 4.688, 18.281, "float"], [4.031, 8.125, 18.188, "rock"],
    [36.375, 8.125, 18.188, "drive"], [11.094, 28.938, 20.875, "sway"], [70.531, 39.688, 25.969, "float"],
    [29.656, 40.438, 13.656, "wiggle"], [45.25, 41.125, 16.75, "wave"], [4.156, 53, 13.625, "bounce"],
    [17.25, 64.062, 15.375, "bounce"], [60.188, 65.312, 35.781, "pulse"], [38.75, 71.062, 19.375, "bounce"]];
  function flapHTML(src) { return '<span class="pc-flap" aria-hidden="true"><span class="pc-back" style="--m:url(' + src + ')"></span></span>'; }
  function stickerSrc(i) { return "assets/sheetz/stickers/sticker-" + String(i + 1).padStart(2, "0") + ".png"; }

  function file(n) { return "assets/sheetz/page-" + String(n).padStart(2, "0") + ".jpg"; }
  function face(side, n) {
    var cls = "sb-face sb-" + side, inner = "";
    if (n === "v") inner = '<img data-src="assets/sheetz/page-28-vellum.png" alt="' + (side === "front" ? "Page 28, the logo printed on vellum" : "") + '" draggable="false">';
    else if (n === 29) inner = '<img data-src="assets/sheetz/page-29-empty.jpg" alt="Page 29: a sheet of Sheetz stickers you can peel off" draggable="false">' +
      '<div class="sb-stickers">' + STICKERS.map(function (k, i) {
        return '<span class="sb-sticker" data-id="' + i + '" style="left:' + k[0] + '%;top:' + k[1] + '%;width:' + k[2] + '%">' +
          '<img data-src="' + stickerSrc(i) + '" alt="" draggable="false">' + flapHTML(stickerSrc(i)) + '</span>';
      }).join("") + '</div>';
    else if (n) inner = '<img data-src="' + file(n) + '" alt="Page ' + n + ': ' + parts[n] + '" draggable="false">';
    else cls += " is-blank";
    return '<div class="' + cls + '">' + inner + '</div>';
  }
  var leaves = sheets.map(function (s) {
    var el = document.createElement("div");
    el.className = "sb-leaf" + (s[0] === "v" ? " sb-leaf--vellum" : "");
    el.innerHTML = face("front", s[0]) + face("back", s[1]);
    book.insertBefore(el, cast);
    return el;
  });

  var v = 0, side = "R", busy = null;

  function pageAt(view, sd) { return sd === "L" ? (view > 0 ? sheets[view - 1][1] : null) : (view < L ? sheets[view][0] : null); }
  function blank(view, sd) { return pageAt(view, sd) === 0; }

  function load(i) {
    if (i < 0 || i >= L) return;
    leaves[i].querySelectorAll("img[data-src]").forEach(function (im) { im.src = im.dataset.src; im.removeAttribute("data-src"); });
  }

  // one 12 × 6 page fills the frame: as wide as the column allows, no taller than the space below it
  function fit() {
    var top = frame.getBoundingClientRect().top + window.scrollY;
    var maxH = Math.max(150, window.innerHeight - Math.min(top, 300) - 160);
    var room = root.clientWidth - (window.innerWidth > 820 ? 136 : 0);   // leave room for the side arrows
    frame.parentNode.style.setProperty("--frame-w", Math.round(Math.min(room, maxH * 2)) + "px");
    var loops = Math.max(8, Math.round(book.clientHeight / 22));
    book.style.setProperty("--loops", loops);
    drawCoil(loops);
    place(false);
  }

  function place(animate) {
    if (!animate) book.classList.add("no-anim");
    leaves.forEach(function (el, i) {
      var turned = i < v;
      el.classList.toggle("is-turned", turned);
      el.classList.toggle("is-hidden", el !== busy && (i < v - 2 || i > v + 1));
      if (el !== busy) el.style.zIndex = turned ? i + 1 : 100 - i;
    });
    for (var k = v - 2; k <= v + 2; k++) load(k);
    stackL.classList.toggle("is-empty", v === 0);
    stackR.classList.toggle("is-empty", v === L);
    stackL.style.setProperty("--dl", (Math.min(v, 16) * 0.03 + 0.1).toFixed(2) + "cqw");
    stackR.style.setProperty("--dr", (Math.min(L - v, 16) * 0.03 + 0.1).toFixed(2) + "cqw");
    book.style.transform = "translateX(" + (side === "R" ? "-50%" : "0%") + ")";
    var n = pageAt(v, side);
    count.textContent = parts[n] || "";
    range.value = v;
    if (!animate) { void book.offsetWidth; book.classList.remove("no-anim"); }
  }

  // the coil: one wire loop per hole pair, each a little different, like real bent wire
  var coil = root.querySelector(".sb-coil"), coilFor = 0;
  function drawCoil(n) {
    if (!coil || n === coilFor) return;
    coilFor = n;
    var seed = 7;
    var rnd = function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    var j = function (a) { return ((rnd() * 2 - 1) * a).toFixed(2); };
    var out = "";
    for (var k = 0; k < n; k++) {
      var y = k * 30 + 16 + +j(.7);
      var x1 = 7 + +j(.5), x2 = 47 + +j(.5);
      var lift = 1 + +j(1.6), tilt = +j(1.4);
      var d = "M" + x1 + " " + y + " C " + (x1 + 2) + " " + (y - 15 + lift + tilt) + ", " + (x2 - 2) + " " + (y - 15 + lift - tilt) + ", " + x2 + " " + y;
      var shine = (.55 + rnd() * .4).toFixed(2);
      out +=
        '<ellipse cx="' + x1 + '" cy="' + (y + .4) + '" rx="4.2" ry="3.4" fill="#000" fill-opacity=".55"/>' +
        '<ellipse cx="' + x2 + '" cy="' + (y + .4) + '" rx="4.2" ry="3.4" fill="#000" fill-opacity=".55"/>' +
        '<path d="' + d + '" transform="translate(1.2 2.4)" stroke="#000" stroke-opacity=".28" stroke-width="7"/>' +
        '<path d="' + d + '" stroke="#262626" stroke-width="6.4"/>' +
        '<path d="' + d + '" stroke="url(#w)" stroke-width="4.4"/>' +
        '<path d="' + d + '" transform="translate(0 -1.1)" stroke="#fff" stroke-opacity="' + shine + '" stroke-width="1.1" stroke-dasharray="4 3 26 40"/>';
    }
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 54 ' + n * 30 + '" preserveAspectRatio="none">' +
      '<defs><linearGradient id="w" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#5a5a5a"/><stop offset=".3" stop-color="#e9e9e9"/>' +
      '<stop offset=".55" stop-color="#b4b4b4"/><stop offset=".8" stop-color="#d9d9d9"/><stop offset="1" stop-color="#4d4d4d"/></linearGradient></defs>' +
      '<g fill="none" stroke-linecap="round">' + out + '</g></svg>';
    coil.style.background = 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '") 0 0 / 100% 100% no-repeat';
  }

  // a plain, smooth turn around the coil
  function flip(leaf, forward) {
    var P = "perspective(120cqw) ";
    var kf = [{ transform: P + "rotateY(0deg)" }, { transform: P + "rotateY(-180deg)" }];
    if (!forward) kf.reverse();
    return leaf.animate(kf, { duration: TURN, easing: "cubic-bezier(.45, .05, .25, 1)" }).finished;
  }

  function turn(to, toSide) {
    var forward = to > v, leaf = leaves[Math.min(v, to)];
    busy = leaf; leaf.style.zIndex = 500; leaf.classList.remove("is-hidden");
    v = to; side = toSide;
    place(true);
    if (!TURN) { busy = null; place(false); return; }
    var finish = function () { if (busy !== leaf) return; busy = null; place(false); };
    flip(leaf, forward).then(finish, finish);
    setTimeout(finish, TURN + 80);   // never leave a turn hanging
  }

  function restart(to, toSide) {
    book.classList.add("is-fading");
    setTimeout(function () { v = to; side = toSide; busy = null; place(false); book.classList.remove("is-fading"); }, reduce ? 0 : 300);
  }

  function next() {
    if (busy) return;
    if (side === "L" && v < L) { side = "R"; place(true); return; }
    if (v < L) { var s = blank(v + 1, "L") ? "R" : "L"; if (v + 1 === L) s = "L"; turn(v + 1, s); return; }
    restart(0, "R");
  }
  function prev() {
    if (busy) return;
    if (side === "R" && v > 0 && !blank(v, "L")) { side = "L"; place(true); return; }
    if (v > 0) { turn(v - 1, v - 1 === 0 ? "R" : "R"); return; }
    restart(L, "L");
  }
  function jump(to) { busy = null; v = Math.max(0, Math.min(L, to)); side = v === L ? "L" : "R"; place(false); }

  prevBtn.addEventListener("click", prev);
  nextBtn.addEventListener("click", next);
  range.max = L;
  range.addEventListener("input", function () { jump(+range.value); });

  var swiped = false, peeling = false;
  book.addEventListener("click", function (e) {
    if (swiped || peeling) return;
    var r = frame.getBoundingClientRect();
    if (e.clientX - r.left < r.width * 0.3) prev(); else next();
  });
  book.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); next(); }
    if (e.key === "ArrowLeft") { e.preventDefault(); prev(); }
    if (e.key === "Home") { e.preventDefault(); jump(0); }
    if (e.key === "End") { e.preventDefault(); jump(L); }
  });
  var sx = 0, sy = 0;
  book.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  book.addEventListener("touchend", function (e) {
    var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
    swiped = true; setTimeout(function () { swiped = false; }, 400);
    if (dx < 0) next(); else prev();
  });

  // #page-N opens on page N
  var want = parseInt((location.hash.match(/page-(\d+)/) || [])[1], 10);
  if (want) sheets.forEach(function (s, i) {
    if (s[0] === want || (want === 28 && s[0] === "v")) { v = i; side = "R"; }
    if (s[1] === want) { v = i + 1; side = "L"; }
  });

  // ---- stickers: peel one off page 29, carry it anywhere on the page and stick it down ----
  var layer = document.createElement("div");
  layer.className = "sz-layer"; layer.setAttribute("aria-hidden", "true");
  document.body.appendChild(layer);
  var resetBtn = document.createElement("button");
  resetBtn.className = "sz-recall"; resetBtn.type = "button"; resetBtn.hidden = true;
  resetBtn.setAttribute("aria-label", "Call the stickers back"); resetBtn.title = "Call the stickers back";
  resetBtn.innerHTML = '<svg class="sz-recall__whistle" viewBox="1 -.8 24 24" width="30" height="30" aria-hidden="true">' +
    '<circle cx="3.6" cy="6.9" r="1.8" fill="none" stroke="#fff" stroke-width="1.5"/>' +
    '<circle cx="9" cy="12.6" r="6.3" fill="#fff"/>' +
    '<path d="M9 6.3h12a1.6 1.6 0 0 1 1.6 1.6v2.2a1.6 1.6 0 0 1-1.6 1.6h-7z" fill="#fff"/>' +
    '<path d="M11.6 6.3h3.2l-1 2.1h-2.2z" fill="#c32034"/>' +
    '<circle cx="9" cy="12.6" r="2.3" fill="#c32034"/></svg>' +
    '<span class="sz-toot" aria-hidden="true"><svg viewBox="0 0 40 40" width="40" height="40"><path d="M29 29 19 19M35 23 32 9M23 35 9 32" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/></svg>' +
    '<b>TWEET!</b></span>';
  document.body.appendChild(resetBtn);
  var KEY = "sheetz-stickers", saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {} resetBtn.hidden = !Object.keys(saved).length; }
  var onSheet = {};
  book.querySelectorAll(".sb-sticker").forEach(function (el) { onSheet[el.dataset.id] = el; });
  var placed = {};   // id -> { el, x, y, r }
  function docMid() { return document.documentElement.clientWidth / 2; }
  function pose(p, tilt, scale) {
    p.el.style.transform = "translate(" + p.x.toFixed(1) + "px," + p.y.toFixed(1) + "px) rotate(" + (p.r + tilt).toFixed(2) + "deg) scale(" + scale.toFixed(3) + ")";
  }
  function makePlaced(id, w) {
    var el = document.createElement("div");
    el.className = "sz-sticker"; el.style.width = w + "px";
    var src = stickerSrc(+id);
    el.innerHTML = '<div class="sz-move sz-move--' + STICKERS[id][3] + '" style="animation-delay:' + (-Math.random() * 5).toFixed(2) + 's">' +
      '<img src="' + src + '" alt="" draggable="false"><span class="sz-gloss" style="--m:url(' + src + ')"></span>' + flapHTML(src) + '</div>';
    layer.appendChild(el);
    var p = placed[id] = { el: el, x: 0, y: 0, r: 0, w: w };
    el.addEventListener("pointerdown", function (e) { hold(e, id, null); });
    peelable(el.querySelector(".sz-move"), el);
    return p;
  }

  var held = null;
  function hold(e, id, sheetEl) {
    if (e.button > 0 || busy) return;
    e.preventDefault(); e.stopPropagation();
    peeling = true;
    held = { id: id, sheetEl: sheetEl, sx: e.pageX, sy: e.pageY, lx: e.pageX, vel: 0, tilt: 0, scale: 1, moved: false, p: placed[id] || null };
    window.addEventListener("pointermove", drag);
    window.addEventListener("pointerup", drop);
    window.addEventListener("pointercancel", drop);
  }
  function lift(h, e) {
    if (!h.p) {   // first pull: it comes off the sheet
      var r = h.sheetEl.getBoundingClientRect();
      h.p = makePlaced(h.id, r.width);
      h.p.x = r.left + window.scrollX; h.p.y = r.top + window.scrollY; h.p.r = 0;
      h.sheetEl.classList.add("is-peeled");
      h.target = (Math.random() * 16 - 8);
    } else h.target = h.p.r;
    h.ox = h.sx - h.p.x; h.oy = h.sy - h.p.y;
    h.p.el.classList.add("is-held");
    layer.appendChild(h.p.el);   // on top of the others
    (function loop() {
      if (held !== h) return;
      h.vel *= 0.82;
      h.tilt += (Math.max(-22, Math.min(22, h.vel * 1.4)) - h.tilt) * 0.18;
      h.scale += (1.12 - h.scale) * 0.25;
      h.p.r += (h.target - h.p.r) * 0.15;
      pose(h.p, h.tilt, h.scale);
      requestAnimationFrame(loop);
    })();
  }
  function drag(e) {
    var h = held; if (!h) return;
    if (!h.moved) {
      if (Math.abs(e.pageX - h.sx) + Math.abs(e.pageY - h.sy) < 6) return;
      h.moved = true; lift(h, e);
    }
    h.vel += (e.pageX - h.lx) * 0.5; h.lx = e.pageX;
    h.p.x = e.pageX - h.ox; h.p.y = e.pageY - h.oy;
  }
  function drop() {
    var h = held; held = null;
    window.removeEventListener("pointermove", drag);
    window.removeEventListener("pointerup", drop);
    window.removeEventListener("pointercancel", drop);
    setTimeout(function () { peeling = false; }, 0);
    if (!h) return;
    if (!h.moved) {   // just a tap: give it a little wiggle so it looks peelable
      var el = h.sheetEl || h.p.el.querySelector(".sz-move");
      el.animate([{ transform: "rotate(0)" }, { transform: "rotate(-6deg) scale(1.04)" }, { transform: "rotate(4deg)" }, { transform: "rotate(0)" }], { duration: 420, easing: "ease-out" });
      return;
    }
    var p = h.p;
    p.r = p.r + h.tilt * 0.3;
    p.el.classList.remove("is-held");
    var to = "translate(" + p.x + "px," + p.y + "px) rotate(" + p.r + "deg) ";
    p.el.animate([{ transform: to + "scale(" + h.scale + ")" }, { transform: to + "scale(.95)", offset: 0.55 }, { transform: to + "scale(1.02)", offset: 0.8 }, { transform: to + "scale(1)" }],
      { duration: reduce ? 0 : 380, easing: "ease-out" });
    pose(p, 0, 1);
    saved[h.id] = { cx: Math.round(p.x - docMid()), y: Math.round(p.y), r: +p.r.toFixed(2), w: Math.round(p.w) };
    save();
  }
  // hover: the corner nearest the pointer folds back, showing the sticker's paper back
  // how far in from each corner of its box a sticker's die-cut edge starts (as a share of its width)
  var depths = {};
  function cornerDepth(img) {
    var key = img.currentSrc || img.src;
    if (depths[key]) return depths[key];
    if (!img.naturalWidth) return null;
    var w = 160, h = Math.max(1, Math.round(w * img.naturalHeight / img.naturalWidth));
    var cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    var cx = cv.getContext("2d"); cx.drawImage(img, 0, 0, w, h);
    var a = cx.getImageData(0, 0, w, h).data, d = { tl: 1e9, tr: 1e9, br: 1e9, bl: 1e9 };
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      if (a[(y * w + x) * 4 + 3] < 140) continue;
      d.tl = Math.min(d.tl, x + y); d.tr = Math.min(d.tr, (w - x) + y);
      d.br = Math.min(d.br, (w - x) + (h - y)); d.bl = Math.min(d.bl, x + (h - y));
    }
    for (var c in d) d[c] /= w;
    return (depths[key] = d);
  }
  function peelable(box, hoverEl) {
    var img = box.querySelector("img"), flap = box.querySelector(".pc-flap"), back = box.querySelector(".pc-back");
    var c = 0, goal = 0, vel = 0, corner = "tr", running = false, over = false;
    function draw() {
      var W = box.offsetWidth, H = box.offsetHeight, k = Math.max(0, c);
      if (k < 0.5) { img.style.clipPath = ""; flap.style.display = "none"; return; }
      var tri, m, at;
      if (corner === "tl") { tri = [[0, 0], [k, 0], [0, k]]; m = [0, -1, -1, 0, k, k]; at = "0 0"; }
      if (corner === "tr") { tri = [[W - k, 0], [W, 0], [W, k]]; m = [0, 1, 1, 0, W - k, k - W]; at = "100% 0"; }
      if (corner === "br") { tri = [[W, H - k], [W, H], [W - k, H]]; m = [0, -1, -1, 0, W + H - k, W + H - k]; at = "100% 100%"; }
      if (corner === "bl") { tri = [[0, H - k], [0, H], [k, H]]; m = [0, 1, 1, 0, k - H, H - k]; at = "0 100%"; }
      var poly = function (pts) { return "polygon(" + pts.map(function (q) { return q[0].toFixed(1) + "px " + q[1].toFixed(1) + "px"; }).join(",") + ")"; };
      var keep = { tl: [[k, 0], [W, 0], [W, H], [0, H], [0, k]], tr: [[0, 0], [W - k, 0], [W, k], [W, H], [0, H]],
        br: [[0, 0], [W, 0], [W, H - k], [W - k, H], [0, H]], bl: [[0, 0], [W, 0], [W, H], [k, H], [0, H - k]] }[corner];
      img.style.clipPath = poly(keep);
      flap.style.display = "block";
      flap.style.transform = "matrix(" + m.join(",") + ")";
      back.style.clipPath = poly(tri);
      back.style.backgroundImage = "radial-gradient(circle " + (k * 1.05).toFixed(1) + "px at " + at + ", #c9bfb5, #e9e3dc 55%, #fbf8f4)";
    }
    function tick() {
      vel += (goal - c) * 0.16; vel *= 0.72; c += vel;
      draw();
      if (Math.abs(goal - c) < 0.3 && Math.abs(vel) < 0.3) { c = goal; draw(); running = false; return; }
      requestAnimationFrame(tick);
    }
    function go(to) { goal = to; if (!running) { running = true; requestAnimationFrame(tick); } }
    hoverEl.addEventListener("pointerenter", function (e) {
      if (e.pointerType === "touch" || hoverEl.classList.contains("is-held")) return;
      over = true;
      var r = hoverEl.getBoundingClientRect();
      if (c < 1) corner = (e.clientY < r.top + r.height / 2 ? "t" : "b") + (e.clientX < r.left + r.width / 2 ? "l" : "r");
      var W = box.offsetWidth, d = cornerDepth(img);
      var edge = d ? d[corner] * W : 0;
      if (c < edge) { c = edge; vel = 0; }
      go(edge + Math.min(W, box.offsetHeight) * 0.26);
    });
    hoverEl.addEventListener("pointerleave", function () {
      over = false;
      var d = cornerDepth(img);
      go(d ? d[corner] * box.offsetWidth * 0.98 : 0);
      setTimeout(function () { if (!over && !running) { goal = 0; c = 0; draw(); } }, 900);
    });
    hoverEl.addEventListener("pointerdown", function () { goal = 0; c = 0; vel = 0; draw(); });
  }

  Object.keys(onSheet).forEach(function (id) {
    var el = onSheet[id];
    peelable(el, el);
    el.addEventListener("pointerdown", function (e) { if (!el.classList.contains("is-peeled")) hold(e, id, el); });
    ["click", "touchstart", "touchend"].forEach(function (t) { el.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });
  });
  function restore() {
    Object.keys(saved).forEach(function (id) {
      var k = saved[id]; if (!onSheet[id]) return;
      var p = placed[id] || makePlaced(id, k.w);
      p.x = k.cx + docMid(); p.y = k.y; p.r = k.r; pose(p, 0, 1);
      onSheet[id].classList.add("is-peeled");
    });
    save();
  }
  window.addEventListener("resize", function () {
    Object.keys(placed).forEach(function (id) { var k = saved[id]; if (k) { placed[id].x = k.cx + docMid(); pose(placed[id], 0, 1); } });
  });
  // call them back: open the book at the sticker sheet and fly each one home
  var recalling = false, audio = null;
  // the whistle: a wiggle, a "TWEET!" and a short, quiet referee trill
  function toot() {
    resetBtn.classList.remove("is-tooting"); void resetBtn.offsetWidth; resetBtn.classList.add("is-tooting");
    try {
      // iPhone: play even when the ring/silent switch is on, since this sound was asked for
      if (navigator.audioSession) navigator.audioSession.type = "playback";
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      var play = function () {
        var t = audio.currentTime + .02, out = audio.createGain();
        out.gain.value = .9; out.connect(audio.destination);
        // the pea rattling: a fast warble on a bright tone, with a little breath of noise
        [[2350, 1], [3520, .35]].forEach(function (tone) {
          var o = audio.createOscillator(), g = audio.createGain(), lfo = audio.createOscillator(), depth = audio.createGain();
          o.type = "sine";
          o.frequency.setValueAtTime(tone[0] * .92, t); o.frequency.exponentialRampToValueAtTime(tone[0], t + .06);
          lfo.type = "square"; lfo.frequency.value = 32; depth.gain.value = tone[0] * .05;
          lfo.connect(depth); depth.connect(o.frequency);
          g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.22 * tone[1], t + .025);
          g.gain.setValueAtTime(.22 * tone[1], t + .38); g.gain.exponentialRampToValueAtTime(.0001, t + .55);
          o.connect(g); g.connect(out);
          o.start(t); lfo.start(t); o.stop(t + .56); lfo.stop(t + .56);
        });
        var len = Math.floor(audio.sampleRate * .5), buf = audio.createBuffer(1, len, audio.sampleRate), d = buf.getChannelData(0);
        for (var k = 0; k < len; k++) d[k] = Math.random() * 2 - 1;
        var nz = audio.createBufferSource(), bp = audio.createBiquadFilter(), ng = audio.createGain();
        nz.buffer = buf; bp.type = "bandpass"; bp.frequency.value = 2600; bp.Q.value = 1.2;
        ng.gain.setValueAtTime(0, t); ng.gain.linearRampToValueAtTime(.05, t + .02); ng.gain.exponentialRampToValueAtTime(.0001, t + .5);
        nz.connect(bp); bp.connect(ng); ng.connect(out); nz.start(t); nz.stop(t + .5);
      };
      if (audio.state === "suspended") audio.resume().then(play, play); else play();
    } catch (e) {}
  }
  var stickerView = sheets.findIndex(function (sh) { return sh[0] === 29; });
  resetBtn.addEventListener("click", function () {
    var ids = Object.keys(placed);
    if (!ids.length || recalling) return;
    recalling = true;
    toot();
    setTimeout(function () { resetBtn.hidden = true; resetBtn.classList.remove("is-tooting"); }, reduce ? 0 : 900);
    if (v !== stickerView || side !== "R") jump(stickerView);
    side = "R"; place(false);
    var r = book.getBoundingClientRect();
    if (r.top < 0 || r.bottom > window.innerHeight) frame.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
    setTimeout(function () {
      ids.forEach(function (id, n) {
        var p = placed[id], home = onSheet[id], t = home.getBoundingClientRect();
        var sc = t.width / p.w, h = p.el.offsetHeight;
        var tx = t.left + window.scrollX - p.w * (1 - sc) / 2, ty = t.top + window.scrollY - h * (1 - sc) / 2;
        var from = p.el.style.transform;
        var mid = "translate(" + ((p.x + tx) / 2) + "px," + (Math.min(p.y, ty) - 80) + "px) rotate(" + (p.r + 12) + "deg) scale(1.12)";
        var to = "translate(" + tx + "px," + ty + "px) rotate(0deg) scale(" + sc + ")";
        p.el.classList.add("is-held");
        p.el.animate([{ transform: from }, { transform: mid, offset: 0.45 }, { transform: to }],
          { duration: reduce ? 0 : 700, delay: reduce ? 0 : n * 90, easing: "cubic-bezier(.5, 0, .25, 1)", fill: "forwards" })
          .finished.then(function () {
            home.classList.remove("is-peeled");
            home.animate([{ transform: "scale(1.06)" }, { transform: "scale(.97)" }, { transform: "scale(1)" }], { duration: reduce ? 0 : 260 });
            p.el.remove();
          });
      });
      placed = {}; saved = {}; save(); recalling = false;
    }, reduce ? 0 : 450);
  });
  restore();

  window.addEventListener("resize", fit);
  fit();
})();
