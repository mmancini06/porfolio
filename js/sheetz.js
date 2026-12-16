// Sheetz brand book: a double-sided, spiral-bound book that opens to spreads.
// Leaves turn right-to-left around the coil; after the back cover it starts over from the front.
(function () {
  var root = document.querySelector("[data-flipbook]");
  if (!root) return;
  var frame = root.querySelector(".sb-frame"), book = root.querySelector(".sb-book");
  var stackL = root.querySelector(".sb-stack--l"), stackR = root.querySelector(".sb-stack--r");
  var count = root.querySelector(".sb-count"), range = root.querySelector(".sb-range");
  var prevBtn = root.querySelector("[data-prev]"), nextBtn = root.querySelector("[data-next]");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // the sheets of the printed book: [front, back]; 0 = blank side, "v" = the vellum sheet
  var sheets = [];
  for (var p = 1; p <= 25; p += 2) sheets.push([p, p + 1]);   // 1|2 … 25|26
  sheets.push([27, 0]);                                       // 27 backs onto a blank side
  sheets.push(["v", "v"]);                                     // page 28, its own vellum sheet over 29
  sheets.push([29, 30]);                                      // sticker sheet, back cover
  var L = sheets.length;                                       // views 0 … L (closed front … closed back)

  function file(n) { return "assets/sheetz/page-" + String(n).padStart(2, "0") + ".jpg"; }
  function face(side, n) {
    if (n === "v") return '<div class="sb-face sb-' + side + '"><img data-src="assets/sheetz/page-28-vellum.png" alt="' + (side === "front" ? "Page 28 of the Sheetz brand guidelines, printed on vellum" : "") + '" draggable="false"></div>';
    if (!n) return '<div class="sb-face sb-' + side + ' is-blank"></div>';
    return '<div class="sb-face sb-' + side + '"><img data-src="' + file(n) + '" alt="Page ' + n + ' of the Sheetz brand guidelines" draggable="false"></div>';
  }
  var leaves = sheets.map(function (s) {
    var el = document.createElement("div");
    el.className = "sb-leaf" + (s[0] === "v" ? " sb-leaf--vellum" : "");
    el.innerHTML = face("front", s[0]) + face("back", s[1]);
    book.insertBefore(el, book.querySelector(".sb-coil"));
    return el;
  });

  var v = 0, side = "R", narrow = false, busy = null;

  function load(i) {
    if (i < 0 || i >= L) return;
    leaves[i].querySelectorAll("img[data-src]").forEach(function (im) { im.src = im.dataset.src; im.removeAttribute("data-src"); });
  }

  // fit the open book on screen: as wide as the column allows, but no taller than the space left below it
  function fit() {
    var avail = root.clientWidth;
    var top = frame.getBoundingClientRect().top + window.scrollY;
    var maxH = Math.max(150, window.innerHeight - Math.min(top, 300) - 150);
    narrow = avail / 4 < 170;
    frame.classList.toggle("is-narrow", narrow);
    var w = narrow ? Math.min(avail, maxH * 2) : Math.min(avail, maxH * 4);
    frame.style.setProperty("--frame-w", Math.round(w) + "px");
    book.style.setProperty("--loops", Math.max(8, Math.round(book.clientHeight / 22)));
    if (!narrow) side = "R";
    place(false);
  }

  function label() {
    var s = v > 0 ? sheets[v - 1][1] : null, f = v < L ? sheets[v][0] : null;
    function name(n) { return n === "v" ? 28 : n; }
    if (narrow) { var n = side === "L" ? s : f; return n ? "Page " + name(n) + " / 30" : "Blank page"; }
    if (v === 0) return "Cover";
    if (v === L) return "Back cover";
    var a = name(s), b = name(f);
    return (a && b) ? "Pages " + a + "–" + b + " / 30" : "Page " + (a || b) + " / 30";
  }

  function place(animate) {
    if (!animate || reduce) book.classList.add("no-anim");
    leaves.forEach(function (el, i) {
      var turned = i < v;
      el.classList.toggle("is-turned", turned);
      el.classList.toggle("is-hidden", i < v - 2 || i > v + 1);
      if (el !== busy) el.style.zIndex = turned ? i + 1 : 100 - i;
    });
    for (var k = v - 2; k <= v + 2; k++) load(k);
    stackL.classList.toggle("is-empty", v === 0);
    stackR.classList.toggle("is-empty", v === L);
    stackL.style.setProperty("--dl", (Math.min(v, 16) * 0.03 + 0.1).toFixed(2) + "cqw");
    stackR.style.setProperty("--dr", (Math.min(L - v, 16) * 0.03 + 0.1).toFixed(2) + "cqw");
    var x;
    if (narrow) x = side === "R" ? "-50%" : "0%";
    else x = v === 0 ? "-25%" : v === L ? "25%" : "0%";
    book.style.transform = "translateX(" + x + ")";
    count.textContent = label();
    range.value = v;
    if (!animate || reduce) { void book.offsetWidth; book.classList.remove("no-anim"); }
  }

  function turn(to) {
    var leaf = leaves[Math.min(v, to)];
    busy = leaf; leaf.style.zIndex = 500;
    v = to;
    place(true);
    var done = function (e) {
      if (e && (e.target !== leaf || e.propertyName !== "transform")) return;
      leaf.removeEventListener("transitionend", done);
      if (busy === leaf) busy = null;
      place(false);
    };
    leaf.addEventListener("transitionend", done);
    if (reduce) done();
  }

  function restart(to, toSide) {
    book.classList.add("is-fading");
    setTimeout(function () {
      v = to; side = toSide; busy = null;
      place(false);
      book.classList.remove("is-fading");
    }, reduce ? 0 : 260);
  }

  function next() {
    if (narrow) {
      if (side === "L" && v < L) { side = "R"; place(true); return; }
      if (v < L) { side = "L"; turn(v + 1); return; }
      return restart(0, "R");
    }
    if (v < L) turn(v + 1); else restart(0, "R");
  }
  function prev() {
    if (narrow) {
      if (side === "R" && v > 0) { side = "L"; place(true); return; }
      if (v > 0) { side = "R"; turn(v - 1); return; }
      return restart(L, "L");
    }
    if (v > 0) turn(v - 1); else restart(L, "L");
  }
  function jump(to) { v = Math.max(0, Math.min(L, to)); side = v === L ? "L" : "R"; place(false); }

  prevBtn.addEventListener("click", prev);
  nextBtn.addEventListener("click", next);
  range.max = L;
  range.addEventListener("input", function () { jump(+range.value); });

  var swiped = false;
  book.addEventListener("click", function (e) {
    if (swiped) return;
    var r = frame.getBoundingClientRect();
    if (e.clientX - r.left < r.width * (narrow ? 0.3 : 0.5)) prev(); else next();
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

  // #page-N opens the spread that shows page N
  var want = parseInt((location.hash.match(/page-(\d+)/) || [])[1], 10);
  if (want) sheets.forEach(function (s, i) {
    if (s[0] === want || (want === 28 && s[0] === "v")) v = i;
    if (s[1] === want) v = i + 1;
  });

  window.addEventListener("resize", fit);
  fit();
})();
