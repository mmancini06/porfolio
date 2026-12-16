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
  var TURN = reduce ? 0 : 1250;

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
    return '<div class="' + cls + '">' + inner + '<span class="sb-shade"></span></div>';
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
    book.style.setProperty("--loops", Math.max(8, Math.round(book.clientHeight / 22)));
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

  // a paper-like turn: the sheet lifts from the outer edge, bows as it crosses the spine, then settles
  function flip(leaf, forward) {
    var P = "perspective(120cqw) ";
    var kf = [
      { transform: P + "rotateY(0deg) skewY(0deg) scaleX(1)" },
      { transform: P + "rotateY(-28deg) skewY(-3deg) scaleX(.985)", offset: .25 },
      { transform: P + "rotateY(-90deg) skewY(-1.5deg) scaleX(.97)", offset: .55 },
      { transform: P + "rotateY(-158deg) skewY(1.5deg) scaleX(.99)", offset: .82 },
      { transform: P + "rotateY(-180deg) skewY(0deg) scaleX(1)" }
    ];
    if (!forward) kf = kf.slice().reverse().map(function (f, i, a) { return { transform: f.transform, offset: i === 0 ? 0 : i === a.length - 1 ? 1 : 1 - kf[a.length - 1 - i].offset }; });
    var opts = { duration: TURN, easing: "cubic-bezier(.42, 0, .3, 1)" };
    var front = leaf.querySelector(".sb-front .sb-shade"), back = leaf.querySelector(".sb-back .sb-shade");
    var dim = [{ opacity: 0 }, { opacity: .45, offset: .5 }, { opacity: 0 }];
    var anims = [leaf.animate(kf, opts)];
    // the face going away darkens as it tips toward the spine; the face arriving lightens as it lands
    anims.push(front.animate(forward ? [{ opacity: 0 }, { opacity: .5, offset: .5 }, { opacity: .5 }] : [{ opacity: .5 }, { opacity: .5, offset: .5 }, { opacity: 0 }], opts));
    anims.push(back.animate(forward ? [{ opacity: .5 }, { opacity: .5, offset: .5 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: .5, offset: .5 }, { opacity: .5 }], opts));
    // the lifted sheet casts a soft shadow on the page it's uncovering
    cast.classList.toggle("is-left", !forward);
    anims.push(cast.animate(dim, opts));
    return anims[0].finished;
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
