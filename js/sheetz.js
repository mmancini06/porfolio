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

  function file(n) { return "assets/sheetz/page-" + String(n).padStart(2, "0") + ".jpg"; }
  function face(side, n) {
    var cls = "sb-face sb-" + side, inner = "";
    if (n === "v") inner = '<img data-src="assets/sheetz/page-28-vellum.png" alt="' + (side === "front" ? "Page 28, the logo printed on vellum" : "") + '" draggable="false">';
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
    frame.style.setProperty("--frame-w", Math.round(Math.min(root.clientWidth, maxH * 2)) + "px");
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

  var swiped = false;
  book.addEventListener("click", function (e) {
    if (swiped) return;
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

  window.addEventListener("resize", fit);
  fit();
})();
