// Lamiak case study: theme switch, tabs, glyph inspector, ligatures, type tester, footprint trail.
(function () {
  var root = document.documentElement;

  // ----- Theme switch (light = site theme, dark = Lamiak mode). Not remembered: every visit opens in light mode -----
  try { localStorage.removeItem("lamiak-theme"); } catch (e) {}
  var modeBtns = document.querySelectorAll(".lm-mode button");
  function setTheme(t) {
    root.classList.toggle("lm-dark", t === "dark");
    modeBtns.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-theme") === t ? "true" : "false"); });
    placeFeet();
  }
  // Switching to Lamiak mode curses you: the screen floods with water, then drains into Lamiak mode
  var cursing = false;
  function curse() {
    if (cursing) return;
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) { setTheme("dark"); return; }
    cursing = true;
    var o = document.createElement("div");
    o.className = "lm-curse"; o.setAttribute("aria-hidden", "true");
    var bubbles = "";
    for (var i = 0; i < 18; i++) {
      bubbles += '<i style="left:' + (3 + Math.random() * 94).toFixed(1) + '%;--s:' + (5 + Math.random() * 16).toFixed(0) + 'px;animation-delay:' + (.2 + Math.random() * 2).toFixed(2) + 's;animation-duration:' + (1.8 + Math.random() * 1.4).toFixed(2) + 's"></i>';
    }
    o.innerHTML = '<div class="lm-curse__water">' +
      '<svg class="lm-curse__wave" viewBox="0 0 1200 60" preserveAspectRatio="none"><path class="lm-curse__w2" d="M0 30 Q150 6 300 30 T600 30 T900 30 T1200 30 T1500 30 T1800 30 T2100 30 T2400 30 V60 H0Z"/><path class="lm-curse__w1" d="M0 34 Q150 58 300 34 T600 34 T900 34 T1200 34 T1500 34 T1800 34 T2100 34 T2400 34 V60 H0Z"/></svg>' +
      '<div class="lm-curse__body">' + bubbles + '</div></div>' +
      '<p class="lm-curse__words lm-curse__rule">Rule No.1</p><p class="lm-curse__words lm-curse__never">Never look back</p>';
    document.body.appendChild(o);
    setTimeout(function () { setTheme("dark"); o.classList.add("is-drain"); }, 4500); // both lines are gone by 4.2s
    setTimeout(function () { o.remove(); cursing = false; }, 6100);
  }
  modeBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      var t = b.getAttribute("data-theme");
      if (t === "dark" && !root.classList.contains("lm-dark")) curse();
      else setTheme(t);
    });
  });

  // ----- Tabs -----
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.lm-tabs [role="tab"]'));
  var names = { "panel-type": "type-design", "panel-print": "poster-postcard", "panel-show": "exhibition" };
  function select(tab, focus, scroll) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
    });
    if (focus) tab.focus();
    var id = tab.getAttribute("aria-controls");
    if (history.replaceState) history.replaceState(null, "", "#" + names[id]);
    if (scroll) {
      var bar = document.querySelector(".lm-tabs");
      var y = bar.getBoundingClientRect().top + window.scrollY - 12;
      if (window.scrollY > y) window.scrollTo({ top: y, behavior: "smooth" });
    }
    placeFeet();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { select(t, false, true); });
    t.addEventListener("keydown", function (e) {
      var n = null;
      if (e.key === "ArrowRight") n = tabs[(i + 1) % tabs.length];
      if (e.key === "ArrowLeft") n = tabs[(i - 1 + tabs.length) % tabs.length];
      if (e.key === "Home") n = tabs[0];
      if (e.key === "End") n = tabs[tabs.length - 1];
      if (n) { e.preventDefault(); select(n, true, false); }
    });
  });
  var fromHash = { "#type-design": 0, "#poster-postcard": 1, "#exhibition": 2 }[location.hash];
  var qTab = { "type-design": 0, "poster-postcard": 1, "exhibition": 2 }[new URLSearchParams(location.search).get("tab")];
  if (fromHash === undefined) fromHash = qTab;
  if (fromHash !== undefined) select(tabs[fromHash], false, false);

  // ----- Glyph sets + inspector -----
  var sets = [
    ["Letters", "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("")],
    ["Numbers", "0123456789".split("")],
    ["Accents", "ÁÄÇÉÍÑÓÚÜ".split("")],
    ["Punctuation", "! \" & ( ) , - . : ; ? ~ × – — ” €".split(" ")],
    ["Ligatures", ["DD", "TX", "TZ", "TS", "TT", "RR", "LL"]]
  ];
  var big = document.getElementById("lm-big"), bigName = document.getElementById("lm-big-name"), bigCode = document.getElementById("lm-big-code");
  var holder = document.getElementById("lm-sets");
  function code(g) { return g.length > 1 ? "Ligature · " + g.split("").join(" + ") : "U+" + g.charCodeAt(0).toString(16).toUpperCase().padStart(4, "0"); }
  if (holder) {
    sets.forEach(function (s) {
      var wrap = document.createElement("div");
      wrap.className = "lm-set" + (s[0] === "Ligatures" ? " lm-set--ligs" : "");
      var h = document.createElement("p"); h.textContent = s[0]; wrap.appendChild(h);
      var grid = document.createElement("div");
      s[1].forEach(function (g) {
        var b = document.createElement("button");
        b.type = "button"; b.textContent = g; b.setAttribute("aria-pressed", g === "K" ? "true" : "false");
        b.setAttribute("aria-label", (s[0] === "Ligatures" ? "Ligature " : "") + g);
        b.addEventListener("click", function () {
          holder.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
          b.setAttribute("aria-pressed", "true");
          big.textContent = g; bigName.textContent = s[0] === "Ligatures" ? g + " ligature" : g; bigCode.textContent = code(g);
          big.style.fontSize = g.length > 1 ? "150px" : "";
        });
        grid.appendChild(b);
      });
      wrap.appendChild(grid); holder.appendChild(wrap);
    });
  }

  // ----- Curl family -----
  var fam = document.querySelector(".lm-family");
  if (fam) {
    var curls = "CEFGJKLOQRSTXYZ";
    "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").forEach(function (c) {
      var sp = document.createElement("span"); sp.textContent = c;
      if (curls.indexOf(c) !== -1) sp.className = "on";
      fam.appendChild(sp);
    });
  }

  // ----- Ligature cards (Euskara + English words from our presentation) -----
  var ligs = [
    ["TT", [["TIPI", "Tiny, small"], ["TAKA-TAKA", "Tap-tap"]], ["LETTER, BUTTER"]],
    ["RR", [["ZORAGARRI", "Wonderful"], ["ELURRA", "Snow"]], ["BORROW, MIRROR"]],
    ["LL", [["LABUR", "Short"], ["BELLO", "Warm"]], ["HELLO, YELLOW"]],
    ["DD", [["ANDERE", "Lady"], ["ONDDO", "Mushroom"]], ["LADDER, HIDDEN"]],
    ["TX", [["ETXE", "House"], ["TXAKUR", "Dog"]], null],
    ["TS", [["MAHATS", "Grapes"], ["ITSASO", "Sea"]], ["MEETS, THOUGHTS"]],
    ["TZ", [["ZORTZI", "Eight"], ["HOTZ", "Cold"]], ["BLITZ, PRETZEL"]]
  ];
  var lg = document.getElementById("lm-ligs");
  if (lg) {
    ligs.forEach(function (l) {
      var card = document.createElement("div"); card.className = "lm-lig";
      var html = '<p class="lm-lig__g lm-font">' + l[0] + "<small>" + l[0].split("").join(" + ") + "</small></p><ul>";
      l[1].forEach(function (w) { html += "<li><b>" + w[0] + "</b><span>" + w[1] + "</span></li>"; });
      if (l[2]) html += '<li class="en"><b>' + l[2][0] + "</b><span>English</span></li>";
      card.innerHTML = html + "</ul>";
      lg.appendChild(card);
    });
  }

  // ----- Type tester -----
  var out = document.getElementById("lm-out"), size = document.getElementById("lm-size"), lig = document.getElementById("lm-lig");
  if (out) {
    size.addEventListener("input", function () { out.style.fontSize = size.value + "px"; });
    lig.addEventListener("change", function () { out.style.fontFeatureSettings = lig.checked ? '"dlig" 1' : '"dlig" 0'; });
    out.closest(".lm-tester").querySelectorAll(".lm-presets .chip").forEach(function (c) {
      c.addEventListener("click", function () { out.textContent = c.getAttribute("data-t"); });
    });
    out.addEventListener("paste", function (e) {
      e.preventDefault();
      var t = (e.clipboardData || window.clipboardData).getData("text");
      document.execCommand("insertText", false, t);
    });
  }

  // ----- Experiment: lowercase built with Claude (pairs + its own tester) -----
  var pairs = document.getElementById("lm-pairs");
  if (pairs) {
    "abcdefghijklmnopqrstuvwxyz".split("").forEach(function (c) {
      var d = document.createElement("div"); d.className = "lm-pair";
      d.innerHTML = '<span class="lm-font" aria-hidden="true">' + c.toUpperCase() + '</span><span class="lm-low" aria-label="lowercase ' + c + '">' + c + "</span>";
      pairs.appendChild(d);
    });
  }
  var lowOut = document.getElementById("lm-low-out"), lowSize = document.getElementById("lm-low-size");
  if (lowOut) {
    lowSize.addEventListener("input", function () { lowOut.style.fontSize = lowSize.value + "px"; });
    lowOut.closest(".lm-tester").querySelectorAll(".lm-presets .chip").forEach(function (c) {
      c.addEventListener("click", function () { lowOut.textContent = c.getAttribute("data-t"); });
    });
    lowOut.addEventListener("paste", function (e) {
      e.preventDefault();
      document.execCommand("insertText", false, (e.clipboardData || window.clipboardData).getData("text"));
    });
  }

  // ----- Postcard → duck foot: flip, fold into sixths, pinch, fan out -----
  var fold = document.getElementById("lm-fold");
  if (fold) (function () {
    var NS = "http://www.w3.org/2000/svg";
    var N = 6, SW = 60, W = 360, H = 240, Z = 0; // card art is 360 × 240, shown whole so the orange triangles stay
    var card = document.getElementById("lm-fold-card"), art = document.getElementById("lm-fold-art");
    function el(n, a, parent) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); if (parent) parent.appendChild(e); return e; }
    function zz(k) { return k % 2 ? Z : 0; }
    // back artwork (the real FLIP FLAP FLOP file in melon), in flat-card coordinates
    el("rect", { x: 0, y: 0, width: W, height: H + Z, fill: "#fbf8f0" }, art);
    el("image", { href: "assets/lamiak/postcard-back.jpg", x: 0, y: 0, width: W, height: H + Z, preserveAspectRatio: "none" }, art);
    for (var k = 1; k < N; k++) el("line", { x1: k * SW, y1: 0, x2: k * SW, y2: H + zz(k), stroke: "#000", "stroke-opacity": .08 }, art);
    var outline = [];
    for (var k2 = 0; k2 <= N; k2++) outline.push([k2 * SW, H + zz(k2)]);
    var shapePts = [[0, 0], [W, 0]].concat(outline.reverse());
    document.getElementById("lm-fold-front-shape").setAttribute("points", shapePts.map(function (p) { return p.join(","); }).join(" "));

    // front (the printed postcard photo, cropped to the card)
    var front = el("g", {}, card);
    el("polygon", { points: shapePts.join(" "), fill: "#fbf7ee", stroke: "#cfc4b0" }, front);
    el("image", { href: "assets/lamiak/postcard-front.jpg?v=202612131929", x: 0, y: 0, width: W, height: H + Z, "clip-path": "url(#lm-fold-front-clip)", preserveAspectRatio: "none" }, front);

    // back: six panels, each carrying its slice of the artwork
    var back = el("g", {}, card), strips = [];
    for (var i = 0; i < N; i++) {
      var g = el("g", {}, back);
      var cp = el("clipPath", { id: "lm-fold-c" + i }, art.parentNode);
      el("polygon", { points: [i * SW, -2, (i + 1) * SW, -2, (i + 1) * SW, H + zz(i + 1), i * SW, H + zz(i)].join(" ") }, cp);
      var paper = el("polygon", { fill: "#fbf7ee", stroke: "#cfc4b0", "stroke-width": 1, "stroke-linejoin": "round" }, g);
      var m = el("g", {}, g);
      el("use", { href: "#lm-fold-art", "clip-path": "url(#lm-fold-c" + i + ")" }, m);
      var shade = el("polygon", { fill: "#3b2a12", "fill-opacity": 0 }, g);
      strips.push({ paper: paper, m: m, shade: shade });
    }

    // geometry for one panel in each state: [TL, TR, BR, BL] plus base points for the art transform
    function flat(i, c) {
      var x0 = (W - W * c) / 2 + i * SW * c, x1 = x0 + SW * c;
      return { v: [[x0, 0], [x1, 0], [x1, H + zz(i + 1)], [x0, H + zz(i)]], a: [x0, 0], b: [x0, H], c: [x1, H] };
    }
    function fan(i, deg) {
      var D = deg * Math.PI / 180, P = [W / 2, 0];
      function pt(k, r) { var a = (k - 3) * D; return [P[0] + r * Math.sin(a), P[1] + r * Math.cos(a)]; }
      return { v: [P, P, pt(i + 1, H + zz(i + 1)), pt(i, H + zz(i))], a: P, b: pt(i, H), c: pt(i + 1, H) };
    }
    function lerpP(p, q, u) { return [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]; }
    function lerpS(A, B, u) { return { v: A.v.map(function (p, k) { return lerpP(p, B.v[k], u); }), a: lerpP(A.a, B.a, u), b: lerpP(A.b, B.b, u), c: lerpP(A.c, B.c, u) }; }
    function ease(u) { u = Math.min(1, Math.max(0, u)); return u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; }
    var C = .32; // how flat the folded stack gets (not too scrunched)

    // timeline (seconds): hold front, flip, hold, fold, hold, pinch, hold, fan, hold
    var SPREAD = 6.5; // degrees between folds once it opens into a foot
    var segs = [["front", 1], ["flip", .9], ["back", 1], ["fold", 1.6], ["folded", .5], ["pinch", 1.2], ["pinched", .4], ["fan", 1.1], ["waddle", 3], ["gone", .6]];
    var stepOf = { front: 0, flip: 0, back: 0, fold: 1, folded: 1, pinch: 2, pinched: 2, fan: 3, waddle: 3, gone: 3 };
    var starts = [], total = 0;
    segs.forEach(function (s) { starts.push(total); total += s[1]; });
    var stepBtns = Array.prototype.slice.call(fold.querySelectorAll("[data-step]"));

    function render(t) {
      var k = 0; while (k < segs.length - 1 && t >= starts[k + 1]) k++;
      var name = segs[k][0], raw = Math.min(1, (t - starts[k]) / segs[k][1]), u = ease(raw);
      var flip = name === "front" ? 0 : name === "flip" ? u : 1;
      var showFront = flip < .5;
      front.style.display = showFront ? "" : "none"; back.style.display = showFront ? "none" : "";
      var sx = Math.abs(Math.cos(Math.PI * flip));
      // once it is a foot, turn the toes forward and waddle off to the right
      var rot = 0, dx = 0, dy = 0;
      if (name === "fan") rot = -80 * u;
      if (name === "waddle") { rot = -80 + 13 * Math.sin(raw * Math.PI * 6); dx = raw * 520; dy = -14 * Math.abs(Math.sin(raw * Math.PI * 6)); }
      if (name === "gone") { rot = -80; dx = 520; }
      card.setAttribute("transform", "translate(" + dx.toFixed(1) + " " + dy.toFixed(1) + ") rotate(" + rot.toFixed(2) + " " + W / 2 + " " + H / 2 + ") translate(" + W / 2 + " 0) scale(" + Math.max(sx, .02) + " 1) translate(" + -W / 2 + " 0)");
      var foldAmt = { fold: u, folded: 1, pinch: 1, pinched: 1, fan: 1, waddle: 1, gone: 1 }[name] || 0;
      strips.forEach(function (s, i) {
        var st;
        if (name === "fold") st = flat(i, 1 - (1 - C) * u);
        else if (name === "folded") st = flat(i, C);
        else if (name === "pinch") st = lerpS(flat(i, C), fan(i, 2.2), u);
        else if (name === "pinched") st = fan(i, 2.2);
        else if (name === "fan") st = fan(i, 2.2 + (SPREAD - 2.2) * u);
        else if (name === "waddle" || name === "gone") st = fan(i, SPREAD);
        else st = flat(i, 1);
        var pts = st.v.map(function (p) { return p[0].toFixed(2) + "," + p[1].toFixed(2); }).join(" ");
        s.paper.setAttribute("points", pts); s.shade.setAttribute("points", pts);
        s.shade.setAttribute("fill-opacity", (foldAmt * (i % 2 ? .24 : .03)).toFixed(3));
        var x0 = i * SW, A = st.a, B = st.b, Cc = st.c;
        var a = (Cc[0] - B[0]) / SW, b = (Cc[1] - B[1]) / SW, c = (B[0] - A[0]) / H, d = (B[1] - A[1]) / H;
        s.m.setAttribute("transform", "matrix(" + [a, b, c, d, A[0] - a * x0, A[1] - b * x0].map(function (n) { return n.toFixed(4); }).join(" ") + ")");
      });
      var step = stepOf[name];
      stepBtns.forEach(function (bt, j) { if (j === step) bt.setAttribute("aria-current", "step"); else bt.removeAttribute("aria-current"); });
    }

    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var playBtn = fold.querySelector(".lm-fold__play");
    var playing = !reduce, visible = false, t = reduce ? total - .01 : 0, last = null;
    var stepStart = [0, starts[3], starts[5], starts[7]], stepEnd = [starts[3] - .01, starts[5] - .01, starts[7] - .01, starts[8] - .01];
    function setPlaying(p) { playing = p; playBtn.textContent = p ? "Pause" : "Play"; playBtn.setAttribute("aria-pressed", p ? "true" : "false"); last = null; if (p) requestAnimationFrame(tick); }
    function tick(now) {
      if (!playing || !visible) { last = null; return; }
      if (last !== null) t = (t + (now - last) / 1000) % total;
      last = now; render(t); requestAnimationFrame(tick);
    }
    playBtn.addEventListener("click", function () { setPlaying(!playing); });
    stepBtns.forEach(function (bt, j) {
      bt.addEventListener("click", function () { t = playing ? stepStart[j] : stepEnd[j]; render(t); });
    });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible && playing) { last = null; requestAnimationFrame(tick); } }).observe(fold);
    } else visible = true;
    setPlaying(playing); render(t);
  })();

  // ----- Keep the theme toggle off the footer links: it rides up above the footer bar once that scrolls into view -----
  (function () {
    var toggle = document.querySelector(".lm-mode"), bar = document.querySelector(".footer-bar");
    if (!toggle || !bar) return;
    var queued = false;
    function place() {
      queued = false;
      var lift = Math.max(0, window.innerHeight - bar.getBoundingClientRect().top + 14);
      toggle.style.transform = lift ? "translateY(" + (-lift) + "px)" : "";
    }
    function q() { if (!queued) { queued = true; requestAnimationFrame(place); } }
    window.addEventListener("scroll", q, { passive: true });
    window.addEventListener("resize", q);
    place();
  })();

  // ----- Riso printing: each piece builds up one ink pass at a time -----
  (function () {
    var box = document.getElementById("lm-riso");
    if (!box) return;
    var sheet = box.querySelector(".lm-riso__sheet"), list = box.querySelector(".lm-riso__passes");
    var chips = box.querySelectorAll(".lm-riso__pieces [data-piece]"), playBtn = box.querySelector(".lm-riso__play");
    var INK = { mint: "#82d8d5", melon: "#ffae3b", lake: "#235ba8", teal: "#00838a", black: "#141416" };
    var PIECES = {
      poster: [["mint", "Mint", "the duck feet"], ["melon", "Melon", "the siren"], ["lake", "Lake", "the rippling type"]],
      front: [["mint", "Mint", "the footprints"], ["melon", "Melon", "the siren"], ["teal", "Teal", "LAM IAK"], ["black", "Black", "Never look back"]],
      back: [["melon", "Melon", "FLIP FLAP FLOP"]]
    };
    var ORDER = ["poster", "front", "back"];
    // tiny misregistration, like a real riso: each drum lands a hair off
    var NUDGE = { mint: [-.12, .08], melon: [.06, -.1], lake: [.1, .12], teal: [-.08, -.06], black: [.05, .06] };
    var LEAD = .5, SWEEP = 1.1, GAP = .25, HOLD = 1.8;
    var piece, layers = [], drum, t = 0, playing = true, visible = false, last = 0, raf = 0;
    var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

    function build(name) {
      piece = name;
      sheet.setAttribute("data-piece", name);
      sheet.innerHTML = ""; list.innerHTML = ""; layers = [];
      PIECES[name].forEach(function (p, i) {
        var img = document.createElement("img");
        img.className = "lm-riso__layer"; img.alt = ""; img.decoding = "async";
        img.src = "assets/lamiak/riso/" + name + "-" + p[0] + ".png?v=2";
        var n = NUDGE[p[0]]; img.style.transform = "translate(" + n[0] + "%," + n[1] + "%)";
        sheet.appendChild(img); layers.push(img);
        var li = document.createElement("li");
        li.style.setProperty("--ink", INK[p[0]]);
        li.innerHTML = "<b></b><span>Pass " + (i + 1) + " · " + p[1] + "<small>" + p[2] + "</small></span>";
        list.appendChild(li);
      });
      drum = document.createElement("span"); drum.className = "lm-riso__drum"; sheet.appendChild(drum);
      chips.forEach(function (c) { c.setAttribute("aria-pressed", c.getAttribute("data-piece") === name ? "true" : "false"); });
      t = 0;
    }
    function total() { return LEAD + PIECES[piece].length * (SWEEP + GAP) + HOLD; }
    function render() {
      var items = list.children, now = -1;
      layers.forEach(function (img, i) {
        var start = LEAD + i * (SWEEP + GAP), p = Math.max(0, Math.min(1, (t - start) / SWEEP));
        img.style.clipPath = "inset(0 0 " + ((1 - p) * 100).toFixed(2) + "% 0)";
        if (p > 0 && p < 1) { now = i; drum.style.top = (p * 100).toFixed(2) + "%"; drum.style.setProperty("--ink", INK[PIECES[piece][i][0]]); }
        items[i].className = p >= 1 ? "is-done" : p > 0 ? "is-now" : "";
      });
      drum.style.opacity = now >= 0 ? 1 : 0;
    }
    function next() {
      sheet.classList.add("is-out");
      setTimeout(function () { build(ORDER[(ORDER.indexOf(piece) + 1) % ORDER.length]); render(); sheet.classList.remove("is-out"); }, 450);
    }
    function tick(ts) {
      raf = 0;
      if (!playing || !visible) return;
      var dt = last ? Math.min(.1, (ts - last) / 1000) : 0; last = ts;
      t += dt;
      if (t >= total()) { t = 0; render(); next(); last = 0; raf = setTimeout(function () { raf = requestAnimationFrame(tick); }, 450); return; }
      render(); raf = requestAnimationFrame(tick);
    }
    function go() { if (!raf && playing && visible) { last = 0; raf = requestAnimationFrame(tick); } }
    function setPlaying(v) { playing = v; playBtn.setAttribute("aria-pressed", v ? "true" : "false"); playBtn.textContent = v ? "Pause" : "Play"; go(); }
    chips.forEach(function (c) { c.addEventListener("click", function () { build(c.getAttribute("data-piece")); render(); if (reduce) { t = total() - .01; render(); } }); });
    playBtn.addEventListener("click", function () { setPlaying(!playing); });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; go(); }, { threshold: .25 }).observe(box);
    } else visible = true;
    build("poster");
    if (reduce) { t = total() - .01; render(); setPlaying(false); } else { render(); go(); }
  })();

  // ----- Duck footprints that walk down the page as you scroll (dark mode only) -----
  var feetBox = document.querySelector(".lm-feet"), feet = [];
  function placeFeet() {
    if (!feetBox) return;
    feetBox.innerHTML = ""; feet = [];
    if (!root.classList.contains("lm-dark")) return;
    var n = 26, w = window.innerWidth;
    for (var i = 0; i < n; i++) {
      var s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      s.setAttribute("viewBox", "0 0 100 100");
      s.innerHTML = '<use href="#duckfoot"/>';
      var t = i / (n - 1);
      var side = i % 2 ? 1 : -1;
      // a wandering path that hugs the left margin, then crosses to the right
      var x = (t < 0.5 ? 0.035 : 0.955) * w + Math.sin(t * 9) * 14 + side * 11;
      var y = 6 + t * 88;
      var ang = 180 + Math.cos(t * 9) * 18 + (t < 0.5 ? -8 : 8);
      s.style.left = x + "px"; s.style.top = y + "vh";
      s.style.transform = "rotate(" + ang + "deg)";
      feetBox.appendChild(s); feet.push(s);
    }
    step();
  }
  function step() {
    if (!feet.length) return;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var p = max > 0 ? window.scrollY / max : 0;
    var shown = Math.round(4 + p * (feet.length - 4));
    feet.forEach(function (f, i) { f.classList.toggle("on", i < shown); });
  }
  var ticking = false;
  window.addEventListener("scroll", function () {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () { step(); ticking = false; });
  }, { passive: true });
  window.addEventListener("resize", placeFeet);

  // ----- Ink swatches: a duck foot in each ink color (shown in Lamiak mode) -----
  document.querySelectorAll(".lm-inks span").forEach(function (sp) {
    var f = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    f.setAttribute("class", "lm-ink-foot");
    f.setAttribute("viewBox", "-6 -6 112 112");
    f.setAttribute("aria-hidden", "true");
    f.innerHTML = '<use href="#duckfoot"/>';
    sp.insertBefore(f, sp.firstChild);
  });

  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ----- Bubbles: many sizes, speeds and paths -----
  var bubbles = document.querySelector(".lm-bubbles");
  if (bubbles && !calm) {
    var html = "", n = window.innerWidth < 700 ? 11 : 18;
    for (var b = 0; b < n; b++) {
      var r = Math.random();
      // mostly small, some medium, a few big
      var size = r < 0.55 ? 3 + Math.random() * 6 : r < 0.88 ? 9 + Math.random() * 10 : 20 + Math.random() * 18;
      var dur = 22 - size * 0.35 + Math.random() * 8;           // big bubbles rise a little faster
      html += '<i style="--x:' + (Math.random() * 100).toFixed(1) + '%;--s:' + size.toFixed(1) + 'px;--d:' + dur.toFixed(1) +
        's;--delay:-' + (Math.random() * dur).toFixed(1) + 's;--sway:' + (6 + Math.random() * 22).toFixed(0) + 'px;--o:' +
        (0.45 + Math.random() * 0.5).toFixed(2) + '"></i>';
    }
    bubbles.innerHTML = html;
  }

  // ----- Tap the background to make the water ripple (Lamiak mode) -----
  var sea = document.querySelector(".lm-sea");
  var solid = "a, button, input, label, textarea, select, [contenteditable], img, figure, video, svg, p, h1, h2, h3, li, small, b, " +
    ".cs-card, .lm-hero, .lm-tabs, .lm-mode, .nav, .finale, .lm-steps, .lm-sets, .lm-ligs, .lm-words, .lm-themes, .lm-gallery, .lm-mark";
  document.addEventListener("pointerdown", function (e) {
    if (calm || !sea || !root.classList.contains("lm-dark")) return;
    if (e.button && e.button !== 0) return;
    if (e.target.closest && e.target.closest(solid)) return;   // only the open water, not the content
    var rip = document.createElement("span");
    rip.className = "lm-ripple";
    rip.style.transform = "translate(" + e.clientX + "px," + e.clientY + "px)";
    var parts = "<b></b><b></b><b></b><b></b>";
    for (var k = 0; k < 3; k++) {
      var a = Math.random() * Math.PI * 2, d = 30 + Math.random() * 50;
      parts += '<i style="--s:' + (3 + Math.random() * 5).toFixed(0) + 'px;--dx:' + (Math.cos(a) * d).toFixed(0) +
        'px;--dy:' + (Math.sin(a) * d - 40).toFixed(0) + 'px;animation-delay:' + (Math.random() * 0.2).toFixed(2) + 's"></i>';
    }
    rip.innerHTML = parts;
    sea.appendChild(rip);
    sea.classList.remove("lm-sea--stir"); void sea.offsetWidth; sea.classList.add("lm-sea--stir");
    setTimeout(function () { rip.remove(); }, 2400);
  });

  setTheme(root.classList.contains("lm-dark") ? "dark" : "light", false);
})();

// "Back to top" on the Lamiak page lands on the section tabs, not the very top
(function () {
  var link = document.querySelector("[data-lm-top]"), bar = document.querySelector(".lm-tabs");
  if (!link || !bar) return;
  link.addEventListener("click", function (e) {
    e.preventDefault();
    var prev = bar.style.position;
    bar.style.position = "static";                  // measure where the sticky bar normally sits
    var y = bar.getBoundingClientRect().top + window.scrollY - 48;
    bar.style.position = prev;
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: Math.max(0, y), behavior: reduce ? "auto" : "smooth" });
    var sel = bar.querySelector('[aria-selected="true"]'); if (sel) sel.focus({ preventScroll: true });
  });
})();
