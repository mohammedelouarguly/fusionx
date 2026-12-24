/* FusionX behaviour: shared effects + page modules. Data lives in data.js. */
(function () {
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia && matchMedia("(hover: hover) and (pointer: fine)").matches;
  var $ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var money = function (n) { return "$" + n.toFixed(2); };

  /* ---------- backdrop + progress ---------- */
  var bg = document.createElement("div"); bg.className = "bg"; bg.setAttribute("aria-hidden", "true"); bg.innerHTML = '<i class="b1"></i><i class="b2"></i><i class="b3"></i>'; document.body.prepend(bg);
  var pr = document.createElement("div"); pr.className = "progress"; pr.setAttribute("aria-hidden", "true"); document.body.prepend(pr);

  /* ---------- header ---------- */
  var bar = $(".bar")[0], mb = $(".menu-btn")[0];
  if (mb) {
    mb.addEventListener("click", function () { var o = bar.classList.toggle("open"); mb.setAttribute("aria-expanded", o); });
    $(".nav a").forEach(function (a) { a.addEventListener("click", function () { bar.classList.remove("open"); mb.setAttribute("aria-expanded", "false"); }); });
  }
  var here = (location.pathname.split("/").pop() || "index.html");
  var spyLinks = $(".nav a").filter(function (a) { var h = a.getAttribute("href"); return h.indexOf("#") > -1 && (h.split("#")[0] === "" || h.split("#")[0] === here); });
  var spySecs = spyLinks.map(function (a) { return document.getElementById(a.getAttribute("href").split("#")[1]); });
  $(".nav a").forEach(function (a) { var h = a.getAttribute("href"); if (h.indexOf("#") < 0 && h === here) a.setAttribute("aria-current", "true"); });

  /* ---------- scroll-linked ---------- */
  var stage = $(".stage")[0], wm = $(".wm")[0], ticking = false;
  function onScroll() {
    var y = window.scrollY, h = document.documentElement.scrollHeight - innerHeight;
    pr.style.transform = "scaleX(" + (h > 0 ? Math.min(1, y / h) : 0) + ")";
    if (bar) bar.classList.toggle("scrolled", y > 10);
    if (stage && !reduce) { var r = stage.getBoundingClientRect(); stage.style.setProperty("--p", Math.max(0, Math.min(1, (innerHeight * .95 - r.top) / (innerHeight * .75))).toFixed(3)); }
    if (wm && !reduce) { var q = wm.getBoundingClientRect(); wm.style.transform = "translateY(" + Math.max(0, (innerHeight - q.top) * -.05).toFixed(1) + "px)"; }
    if (spyLinks.length) {
      var cur = -1, line = y + 160; spySecs.forEach(function (s, i) { if (s && s.offsetTop <= line) cur = i; });
      spyLinks.forEach(function (a, i) { if (i === cur) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
    }
    ticking = false;
  }
  addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  if (stage && reduce) stage.style.setProperty("--p", 1);

  /* ---------- page modules ---------- */
  function buildPlans(root, plans, label) {
    var fs = $(".plans", root)[0], name = $("[data-sum-name]", root)[0], plan = $("[data-sum-plan]", root)[0], price = $("[data-sum-price]", root)[0], go = $("[data-checkout]", root)[0];
    var cur = 1;
    function paint() {
      fs.innerHTML = plans.map(function (p, i) {
        return '<label class="plan' + (p.wide ? " wide" : "") + '"><input type="radio" name="plan-' + label + '" value="' + i + '"' + (i === cur ? " checked" : "") + '><span>' +
          (p.tag ? '<em class="tag">' + esc(p.tag) + "</em>" : "") + '<span class="nm">' + esc(p.name) + '</span><span class="pr">' + money(p.price) + '</span><span class="nt">' + esc(p.note) + "</span></span></label>";
      }).join("");
      $("input", fs).forEach(function (r) { r.addEventListener("change", function () { cur = +r.value; sum(); }); });
      $(".plan > span", fs).forEach(function (n) { n.style.position = "relative"; });
      spotlight(fs);
      sum();
    }
    function sum() { var p = plans[cur]; plan.textContent = p.name; price.textContent = money(p.price); name.textContent = label; if (go) go.href = FX_CONFIG.checkout || "index.html#support"; }
    paint();
    return { set: function (pl, lb) { plans = pl; label = lb; cur = Math.min(1, plans.length - 1); paint(); } };
  }
  var pricing = $("#pricing")[0];
  if (pricing && window.ROB_PLANS) {
    var rust = $("[data-tabs]", pricing)[0];
    var pp = buildPlans(pricing, ROB_PLANS, "Rob Run External");
    if (rust) $("[role=tab]", rust).forEach(function (t) { t.addEventListener("click", function () {
      $("[role=tab]", rust).forEach(function (x) { x.setAttribute("aria-selected", x === t ? "true" : "false"); });
      if (t.dataset.p === "rust") pp.set(RUST_PLANS, "Rust External"); else pp.set(ROB_PLANS, "Rob Run External");
    }); });
  }
  var rp = $("#rust-plans")[0];
  if (rp && window.RUST_PLANS) buildPlans(rp, RUST_PLANS, "Rust External");

  $("[data-features]").forEach(function (root) {
    var groups = window[root.dataset.features], list = $(".fx-list", root)[0], panel = $(".fx-panel", root)[0], cur = 0;
    list.innerHTML = groups.map(function (g, i) { return '<button type="button" role="tab" aria-selected="' + (i === 0) + '" data-i="' + i + '"><i>' + String(i + 1).padStart(2, "0") + "</i>" + esc(g.label) + "<em>" + (g.items.length + (g.more || 0)) + "</em></button>"; }).join("");
    function show(i, anim) {
      var g = groups[i]; cur = i;
      $("button", list).forEach(function (b, k) { b.setAttribute("aria-selected", k === i); });
      panel.innerHTML = '<span class="mono">' + esc(g.label) + " · " + (g.items.length + (g.more || 0)) + ' features</span><h3>' + esc(g.title) + "</h3><p>" + esc(g.desc) + '</p><div class="chips">' +
        g.items.map(function (x) { return '<span class="chip">' + esc(x) + "</span>"; }).join("") + (g.more ? '<span class="chip more">+' + g.more + " more</span>" : "") + "</div>";
      if (anim) { panel.classList.remove("swap"); void panel.offsetWidth; panel.classList.add("swap"); }
    }
    list.addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) show(+b.dataset.i, true); });
    show(0, false);
  });

  var gal = $("#gallery-grid")[0];
  if (gal && window.SHOTS) {
    gal.innerHTML = SHOTS.map(function (s, i) { return '<button class="shot rv" type="button" data-i="' + i + '" aria-label="Open ' + esc(s[1]) + '"><img src="' + s[0] + '" alt="' + esc(s[1]) + ' screenshot" loading="lazy"><span>' + esc(s[1]) + "</span></button>"; }).join("");
    var g$ = function (i) { return document.getElementById(i); }, lb = g$("lb"), li = g$("lb-img"), idx = 0;
    var open = function (i) { idx = (i + SHOTS.length) % SHOTS.length; li.src = SHOTS[idx][0]; li.alt = SHOTS[idx][1]; lb.hidden = false; document.body.style.overflow = "hidden"; };
    var close = function () { lb.hidden = true; document.body.style.overflow = ""; };
    gal.addEventListener("click", function (e) { var b = e.target.closest(".shot"); if (b) open(+b.dataset.i); });
    g$("lb-close").onclick = close; g$("lb-prev").onclick = function () { open(idx - 1); }; g$("lb-next").onclick = function () { open(idx + 1); };
    lb.addEventListener("click", function (e) { if (e.target === lb) close(); });
    addEventListener("keydown", function (e) { if (lb.hidden) return; if (e.key === "Escape") close(); if (e.key === "ArrowLeft") open(idx - 1); if (e.key === "ArrowRight") open(idx + 1); });
  }

  $("[data-discord]").forEach(function (a) { a.href = FX_CONFIG.discord; });

  var grid = $("#pgrid")[0];
  if (grid) {
    var none = document.getElementById("pnone"), q = document.getElementById("q"), sort = document.getElementById("sort"), cards = $(".pcard", grid), order = cards.slice(), chips = $("#fchips .fchip"), rows = $("#ctable tr"), game = "all";
    var prm = (location.search.match(/[?&]game=(\w+)/) || [])[1];
    if (prm && chips.some(function (c) { return c.dataset.f === prm; })) game = prm;
    var apply = function () {
      var t = q.value.trim().toLowerCase(), n = 0;
      cards.forEach(function (c) { var ok = (game === "all" || c.dataset.game === game) && (!t || c.dataset.search.indexOf(t) > -1); c.hidden = !ok; if (ok) n++; });
      rows.forEach(function (r) { r.hidden = !(game === "all" || r.dataset.game === game); });
      none.hidden = n > 0; chips.forEach(function (c) { c.setAttribute("aria-pressed", c.dataset.f === game ? "true" : "false"); });
    };
    chips.forEach(function (c) { c.addEventListener("click", function () { game = c.dataset.f; apply(); }); });
    q.addEventListener("input", apply);
    sort.addEventListener("change", function () { var l = order.slice(); if (sort.value !== "featured") l.sort(function (a, b) { return (a.dataset.price - b.dataset.price) * (sort.value === "low" ? 1 : -1); }); l.forEach(function (c) { grid.insertBefore(c, none); }); });
    document.getElementById("reset").addEventListener("click", function () { game = "all"; q.value = ""; apply(); });
    apply();
  }

  /* ---------- marquee duplicate ---------- */
  var ul = $(".ticker ul")[0];
  if (ul) { ul.innerHTML += ul.innerHTML; $("li", ul).forEach(function (l, i) { if (i >= ul.children.length / 2) l.setAttribute("aria-hidden", "true"); }); }

  /* ---------- orbit borders ---------- */
  var orbits = [[".win", 0, "7s"], [".menu-shot", 0, "7s"], [".b-cta", 0, "6s"], [".cta-panel", 0, "7s"], [".summary", 0, "6s"], [".bcard:not(.b-cta)", 1, "5.5s"], [".pcard", 1, "5s"], [".perk", 1, "5s"], [".fx-panel", 1, "6s"], [".rel", 1, "5s"]];
  orbits.forEach(function (o) { $(o[0]).forEach(function (n, i) {
    var d = document.createElement("i"); d.className = "orbit" + (o[1] ? " hv" : ""); d.setAttribute("aria-hidden", "true");
    d.style.setProperty("--dur", o[2]); d.style.setProperty("--dl", (-(i * 1.3 % 5)).toFixed(1) + "s"); n.appendChild(d);
  }); });

  /* ---------- reveal ---------- */
  var groups = [".hero .eyebrow", ".hero h1", ".hero .lead", ".hero .cta-row", ".hero-stats", ".stage", ".phead > .wrap > *", ".rhero .crumbs", ".rhero h1", ".rhero .lead", ".rprice", ".rhero .cta-row", ".menu-shot", ".sec-head", ".bento > *", ".ptabs", ".pricing > *", ".fxwrap > *", ".table-wrap", ".faq > *", ".support > *", ".helps > *", ".pgrid > .pcard", ".perks > *", ".tech > *", ".related > *", ".toolbar"];
  groups.forEach(function (sel) { $(sel).forEach(function (n, i) { if (!n.classList.contains("rv")) { n.classList.add("rv"); n.style.setProperty("--i", Math.min(i % 6, 5)); } }); });
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, { rootMargin: "0px 0px -6% 0px", threshold: .06 });
    $(".rv").forEach(function (n) { io.observe(n); });
    setTimeout(function () { $(".rv:not(.in)").forEach(function (n) { if (n.getBoundingClientRect().top < innerHeight) n.classList.add("in"); }); }, 1200);
  } else $(".rv").forEach(function (n) { n.classList.add("in"); });

  /* ---------- count up ---------- */
  $("[data-count]").forEach(function (n) {
    var to = +n.dataset.count, done = false; if (reduce) { n.textContent = to; return; }
    new IntersectionObserver(function (es, ob) { es.forEach(function (e) { if (e.isIntersecting && !done) { done = true; ob.disconnect(); var t0 = performance.now(); (function step(t) { var p = Math.min(1, (t - t0) / 1100); n.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); })(t0); } }); }).observe(n);
  });

  /* ---------- pointer effects ---------- */
  function spotlight(root) { $(".bcard,.pcard,.perk,.help,.plan > span,.summary,.rel", root || document).forEach(function (n) { n.classList.add("spot"); }); }
  spotlight();
  if (fine && !reduce) {
    document.addEventListener("pointermove", function (e) {
      var t = e.target.closest && e.target.closest(".spot"); if (!t) return;
      var r = t.getBoundingClientRect(); t.style.setProperty("--mx", (e.clientX - r.left) + "px"); t.style.setProperty("--my", (e.clientY - r.top) + "px");
    });
    $(".btn-primary").forEach(function (b) {
      b.addEventListener("pointermove", function (e) { var r = b.getBoundingClientRect(); b.style.transform = "translate(" + ((e.clientX - r.left - r.width / 2) * .14).toFixed(1) + "px," + ((e.clientY - r.top - r.height / 2) * .22).toFixed(1) + "px)"; });
      b.addEventListener("pointerleave", function () { b.style.transform = ""; });
    });
  }
  onScroll();
})();
