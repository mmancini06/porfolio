// Sheetz brand book: spiral-bound flipbook. Pages turn up and over the coil along the top edge.
(function () {
  var root = document.querySelector("[data-flipbook]");
  if (!root) return;
  var book = root.querySelector(".sb-book"), stack = root.querySelector(".sb-stack");
  var count = root.querySelector(".sb-count"), range = root.querySelector(".sb-range");
  var prevBtn = root.querySelector("[data-prev]"), nextBtn = root.querySelector("[data-next]");
  var N = +root.dataset.pages, vellum = +root.dataset.vellum, cur = 0, pages = [];
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function src(i) { return i + 1 === vellum ? "assets/sheetz/page-28-vellum.png" : "assets/sheetz/page-" + String(i + 1).padStart(2, "0") + ".jpg"; }

  for (var i = 0; i < N; i++) {
    var p = document.createElement("div");
    p.className = "sb-page" + (i + 1 === vellum ? " sb-page--vellum" : "");
    p.style.zIndex = N - i;
    p.innerHTML = '<div class="sb-face sb-front"><img alt="Page ' + (i + 1) + ' of the Sheetz brand guidelines" draggable="false"></div>' +
      '<div class="sb-face sb-back">' + (i + 1 === vellum ? '<img alt="" draggable="false">' : "") + "</div>";
    book.insertBefore(p, book.querySelector(".sb-coil"));
    pages.push(p);
  }

  function load(i) {
    if (i < 0 || i >= N) return;
    pages[i].querySelectorAll("img").forEach(function (im) { if (!im.src) im.src = src(i); });
  }

  // loops along the top: about one every 32px of book width, matching the punched holes
  function sizeCoil() { book.style.setProperty("--loops", Math.max(14, Math.round(book.clientWidth / 32))); }
  sizeCoil(); window.addEventListener("resize", sizeCoil);

  function render(animate) {
    if (!animate || reduce) book.classList.add("no-anim");
    pages.forEach(function (p, i) {
      var turned = i < cur;
      p.classList.toggle("is-turned", turned);
      p.classList.toggle("is-far", i > cur + 1);
      if (!turned) p.classList.remove("is-gone");
      else if (!animate || reduce || i < cur - 1) p.classList.add("is-gone");
    });
    for (var k = cur - 1; k <= cur + 2; k++) load(k);
    stack.style.setProperty("--depth", (Math.min(N - 1 - cur, 30) * 0.04).toFixed(2) + "cqw");
    count.textContent = (cur + 1) + " / " + N;
    range.value = cur + 1;
    prevBtn.disabled = cur === 0; nextBtn.disabled = cur === N - 1;
    if (!animate || reduce) { void book.offsetWidth; book.classList.remove("no-anim"); }
  }

  function go(to, animate) {
    to = Math.max(0, Math.min(N - 1, to));
    if (to === cur) return;
    var back = to < cur, step = Math.abs(to - cur) === 1 && animate !== false;
    if (back && step) { var p = pages[to]; p.classList.remove("is-gone"); void p.offsetWidth; }
    cur = to;
    render(step);
  }

  pages.forEach(function (p) {
    p.addEventListener("transitionend", function (e) {
      if (e.propertyName === "transform" && p.classList.contains("is-turned")) p.classList.add("is-gone");
    });
  });

  prevBtn.addEventListener("click", function () { go(cur - 1); });
  nextBtn.addEventListener("click", function () { go(cur + 1); });
  range.addEventListener("input", function () { go(+range.value - 1, false); });
  book.addEventListener("click", function (e) {
    var r = book.getBoundingClientRect();
    go((e.clientX - r.left) < r.width * 0.25 ? cur - 1 : cur + 1);
  });
  book.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === " ") { e.preventDefault(); go(cur + 1); }
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); go(cur - 1); }
    if (e.key === "Home") { e.preventDefault(); go(0, false); }
    if (e.key === "End") { e.preventDefault(); go(N - 1, false); }
  });

  // swipe: left or up turns forward, right or down turns back
  var sx = 0, sy = 0, swiped = false;
  book.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; swiped = false; }, { passive: true });
  book.addEventListener("touchend", function (e) {
    var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 40) return;
    swiped = true;
    if (Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? cur + 1 : cur - 1); else go(dy < 0 ? cur + 1 : cur - 1);
    setTimeout(function () { swiped = false; }, 400);
  });
  book.addEventListener("click", function (e) { if (swiped) e.stopImmediatePropagation(); }, true);

  range.max = N;
  var start = parseInt((location.hash.match(/page-(\d+)/) || [])[1], 10);
  if (start) cur = Math.max(0, Math.min(N - 1, start - 1));
  render(false);
})();
