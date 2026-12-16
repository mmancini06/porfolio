// Small enhancements: project carousel, filter chips, contact form.
(function () {
  // ----- Carousel -----
  document.querySelectorAll("[data-carousel]").forEach(function (root) {
    var track = root.querySelector(".carousel__track");
    var slides = Array.prototype.slice.call(track.children);
    var dots = Array.prototype.slice.call(root.querySelectorAll(".dots button"));
    var current = 0;

    function go(i) {
      i = Math.max(0, Math.min(slides.length - 1, i));
      var s = slides[i];
      track.scrollTo({ left: s.offsetLeft - (track.clientWidth - s.clientWidth) / 2, behavior: "smooth" });
    }
    function mark(i) {
      current = i;
      dots.forEach(function (d, k) { d.setAttribute("aria-current", k === i ? "true" : "false"); });
    }
    root.querySelector("[data-prev]").addEventListener("click", function () { go(current - 1); });
    root.querySelector("[data-next]").addEventListener("click", function () { go(current + 1); });
    dots.forEach(function (d, k) { d.addEventListener("click", function () { go(k); }); });
    track.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); go(current + 1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); go(current - 1); }
    });

    var ticking = false;
    track.addEventListener("scroll", function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var mid = track.scrollLeft + track.clientWidth / 2, best = 0, bestD = Infinity;
        slides.forEach(function (s, k) {
          var d = Math.abs(s.offsetLeft + s.clientWidth / 2 - mid);
          if (d < bestD) { bestD = d; best = k; }
        });
        mark(best);
        ticking = false;
      });
    });
    mark(0);
  });

  // ----- Filter chips (Work + Archives) -----
  document.querySelectorAll("[data-filters]").forEach(function (group) {
    var target = document.querySelector(group.getAttribute("data-filters"));
    if (!target) return;
    var chips = group.querySelectorAll(".chip");
    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        var f = chip.getAttribute("data-filter");
        chips.forEach(function (c) { c.setAttribute("aria-pressed", c === chip ? "true" : "false"); });
        target.querySelectorAll("[data-cat]").forEach(function (item) {
          var cats = item.getAttribute("data-cat").split(" ");
          item.hidden = !(f === "all" || cats.indexOf(f) !== -1);
        });
        var note = document.querySelector(".empty-note");
        if (note) note.hidden = !!target.querySelector("[data-cat]:not([hidden])");
      });
    });
  });

  // ----- Archives viewer: click a piece to see all of its pages -----
  var viewer = document.getElementById("viewer");
  if (viewer && viewer.showModal) {
    var vTitle = viewer.querySelector("#viewer-title"), vMeta = viewer.querySelector(".viewer__meta"),
        vDesc = viewer.querySelector(".viewer__desc"), vPages = viewer.querySelector(".viewer__pages");
    document.querySelectorAll("button.archive__open").forEach(function (btn) {
      btn.addEventListener("click", function () {
        vTitle.textContent = btn.dataset.title;
        vMeta.textContent = btn.dataset.meta;
        vDesc.textContent = btn.dataset.desc;
        vPages.innerHTML = "";
        btn.dataset.pages.split(",").forEach(function (src, i) {
          var img = document.createElement("img");
          img.src = src; img.alt = btn.dataset.title + " — image " + (i + 1); img.loading = "lazy";
          vPages.appendChild(img);
        });
        viewer.showModal();
        viewer.scrollTop = 0;
      });
    });
    viewer.querySelector(".viewer__close").addEventListener("click", function () { viewer.close(); });
    viewer.addEventListener("click", function (e) { if (e.target === viewer) viewer.close(); });
  }


  // ----- Live prototype: scale the 1440px app to fit the laptop screen -----
  document.querySelectorAll("[data-live-scale]").forEach(function (box) {
    function fit() { box.style.setProperty("--s", box.clientWidth / 1440); }
    fit(); window.addEventListener("resize", fit);
  });

  // ----- Mobile menu -----
  var navToggle = document.querySelector(".nav__toggle");
  if (navToggle) {
    var navEl = navToggle.closest(".nav");
    navToggle.addEventListener("click", function () {
      var open = navEl.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", open ? "true" : "false");
      navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
  }

  // ----- Contact form: opens the visitor's email app with the message filled in -----
  var form = document.getElementById("contact-form");
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var to = form.getAttribute("data-to");
      var status = form.querySelector(".form-status");
      if (!to || to.indexOf("@") === -1) {
        status.textContent = "Email isn’t set up yet — please use the links on the right for now.";
        return;
      }
      var name = form.elements.name.value.trim();
      var email = form.elements.email.value.trim();
      var topic = (form.querySelector("input[name=topic]:checked") || {}).value || "Hello";
      var msg = form.elements.message.value.trim();
      var subject = encodeURIComponent(topic + " — from " + (name || "your portfolio"));
      var body = encodeURIComponent(msg + "\n\n— " + name + (email ? " (" + email + ")" : ""));
      window.location.href = "mailto:" + to + "?subject=" + subject + "&body=" + body;
      status.textContent = "Opening your email app…";
    });
  }
})();

// ----- Sliding toggles: one highlight glides between the options of every toggle group -----
(function () {
  var GROUPS = ".filters, .lm-mode, .lm-tabs, .lm-riso__pieces";
  function activeIn(g) { return g.querySelector('[aria-pressed="true"], [aria-selected="true"]'); }
  function sync(g) {
    var ind = g.querySelector(":scope > .slide-ind"), a = activeIn(g);
    if (!ind || !a || !a.offsetWidth) return;
    ind.style.width = a.offsetWidth + "px"; ind.style.height = a.offsetHeight + "px";
    ind.style.transform = "translate(" + a.offsetLeft + "px," + a.offsetTop + "px)";
  }
  document.querySelectorAll(GROUPS).forEach(function (g) {
    if (!activeIn(g) && !g.querySelector("[aria-pressed], [aria-selected]")) return;
    var ind = document.createElement("span");
    ind.className = "slide-ind"; ind.setAttribute("aria-hidden", "true");
    g.insertBefore(ind, g.firstChild);
    g.classList.add("has-slide");
    sync(g);
    requestAnimationFrame(function () { requestAnimationFrame(function () { g.classList.add("slide-ready"); }); });
    new MutationObserver(function () { sync(g); }).observe(g, { subtree: true, attributes: true, attributeFilter: ["aria-pressed", "aria-selected"] });
    if ("ResizeObserver" in window) new ResizeObserver(function () { sync(g); }).observe(g);
    window.addEventListener("resize", function () { sync(g); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { sync(g); });
  });
})();
