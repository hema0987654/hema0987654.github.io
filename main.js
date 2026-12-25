(function () {
  "use strict";

  var REDUCE = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var FINE = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ── Intro: the page boots like a NestJS server, then the log panel lifts away.
        About 1.4 s, once per visit, skipped by any key, tap, click or scroll. ── */
  var PLAN = [".brand", ".hero__status", ".hero__name", ".hero__role", ".hero__lede", ".hero__ctas", ".hero__portrait", ".statuscard", ".nums"];
  var BOOT = [
    '<span class="p">$</span> npm run start:prod',
    '<span class="g">[Nest] LOG</span> <span class="y">[NestFactory]</span> <span class="g">Starting Nest application...</span>',
    '<span class="g">[Nest] LOG</span> <span class="y">[InstanceLoader]</span> <span class="g">TypeOrmModule dependencies initialized</span> <span class="y">+{t}ms</span>',
    '<span class="g">[Nest] LOG</span> <span class="y">[InstanceLoader]</span> <span class="g">PaymentsModule dependencies initialized</span> <span class="y">+{t}ms</span>',
    '<span class="g">[Nest] LOG</span> <span class="y">[RoutesResolver]</span> <span class="g">CaseStudiesController {/case-studies}:</span> <span class="y">+{t}ms</span>',
    '<span class="g">[Nest] LOG</span> <span class="y">[NestApplication]</span> <span class="g">Nest application successfully started</span> <span class="y">+{t}ms</span>'
  ];

  function seen() {
    try { return sessionStorage.getItem("introSeen") === "1"; } catch (e) { return false; }
  }
  function markSeen() {
    try { sessionStorage.setItem("introSeen", "1"); } catch (e) {}
  }

  function runIntro() {
    var intro = document.getElementById("intro");
    if (!intro) { if (!REDUCE) heroQuick(); return; }
    if (REDUCE || seen() || /nointro/.test(location.search)) {
      intro.parentNode.removeChild(intro);
      if (!REDUCE) heroQuick();
      return;
    }
    markSeen();
    hideHero();

    var log = intro.querySelector(".boot");
    var timers = [], done = false, last = performance.now();
    function at(ms, fn) { timers.push(setTimeout(fn, ms)); }

    BOOT.forEach(function (line, i) {
      at(90 + i * 125, function () {
        var now = performance.now();
        var row = document.createElement("span");
        row.className = "boot__l";
        row.innerHTML = line.replace("{t}", Math.max(1, Math.round(now - last)));
        last = now;
        log.appendChild(row);
      });
    });

    function finish() {
      if (done) return;
      done = true;
      timers.forEach(clearTimeout);
      intro.classList.add("is-out");
      heroQuick();
      setTimeout(function () { if (intro.parentNode) intro.parentNode.removeChild(intro); }, 800);
    }
    at(90 + BOOT.length * 125 + 280, finish);
    ["wheel", "touchstart", "keydown", "click"].forEach(function (ev) {
      window.addEventListener(ev, finish, { passive: true, once: true });
    });
  }

  /* ── Fit the big background word to the screen width ── */
  function fitWord() {
    var w = document.querySelector(".hero__word");
    if (!w || window.innerWidth <= 900) { if (w) w.style.fontSize = ""; return; }
    var probe = document.createElement("span");
    probe.textContent = w.textContent;
    probe.style.cssText = "position:absolute;left:-9999px;visibility:hidden;white-space:nowrap;font-size:100px;font-family:" + getComputedStyle(w).fontFamily;
    document.body.appendChild(probe);
    var base = probe.getBoundingClientRect().width;
    document.body.removeChild(probe);
    if (base) w.style.fontSize = Math.min(window.innerWidth * 0.94 / base * 100, 420).toFixed(1) + "px";
  }

  /* ── Highlight the nav link for the section on screen ── */
  function initNav() {
    var links = Array.prototype.slice.call(document.querySelectorAll("[data-nav]"));
    var map = { "case-services": ["case-services", "case-shop", "case-attendance"] };
    var ticking = false, prev;
    function sync() {
      ticking = false;
      var line = window.scrollY + window.innerHeight * 0.4, current = "top";
      ["work", "rack", "arch", "case-services", "case-shop", "case-attendance", "experience", "contact"].forEach(function (id) {
        var s = document.getElementById(id);
        if (s && s.offsetTop <= line) current = id;
      });
      links.forEach(function (a) {
        var key = a.getAttribute("data-nav");
        var group = map[key] || [key];
        a.classList.toggle("is-active", group.indexOf(current) !== -1);
      });
      if (current !== prev) { prev = current; onRoute(current); }
    }
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(sync); }
    }, { passive: true });
    sync();
  }


  /* ── Motion layer: everything below only runs when the visitor allows motion ── */
  var heroDone = false;

  var heroStarted = false;
  function heroEls() {
    return PLAN.map(function (sel) { return document.querySelector(sel); }).filter(function (el) {
      return el && !(el.classList.contains("hero__portrait") && el.classList.contains("decode"));
    });
  }
  /* hide the hero at once, with no fade-out first */
  function hideHero() {
    heroEls().forEach(function (el) { el.classList.add("rv"); });
    document.body.classList.add("no-tr", "pre");
    void document.body.offsetWidth;
    document.body.classList.remove("no-tr");
  }
  /* Hero entrance, after the boot log or straight away on repeat visits (about 0.9 s) */
  function heroQuick() {
    if (heroStarted) return;
    heroStarted = true;
    var els = heroEls();
    hideHero();
    tryDecode();
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        document.body.classList.add("word-in");
        els.forEach(function (el, i) { setTimeout(function () { el.classList.add("is-in"); }, 40 + i * 60); });
        setTimeout(function () { document.body.classList.remove("pre"); heroAfter(); }, 40 + els.length * 60 + 450);
      });
    });
  }

  /* Things that start once the hero is on screen: number count-up and the typed role line */
  function heroAfter() {
    if (heroDone) return;
    heroDone = true;
    document.body.classList.add("word-in", "hero-live");
    Array.prototype.forEach.call(document.querySelectorAll(".num dt"), function (dt) {
      var target = parseInt(dt.getAttribute("data-n") || dt.textContent, 10);
      if (!target) return;
      var t0 = null, dur = 700;
      (function tick(now) {
        if (!t0) t0 = now;
        var p = Math.min((now - t0) / dur, 1), e = 1 - Math.pow(1 - p, 3);
        dt.textContent = ("0" + Math.round(target * e)).slice(-2);
        if (p < 1) requestAnimationFrame(tick);
      })(performance.now());
    });
  }

  /* Split a heading at its <br> tags so each line can slide up out of a mask */
  function splitLines(h) {
    if (h.getAttribute("data-split")) return;
    h.setAttribute("data-split", "1");
    h.innerHTML = h.innerHTML.split(/<br\s*\/?>/i).map(function (part) {
      return '<span class="ln"><span>' + part.trim() + "</span></span>";
    }).join("");
  }

  /* Wrap each code line so the excerpt can write itself in */
  function splitCode(pre) {
    var code = pre.querySelector("code");
    if (!code || code.getAttribute("data-split")) return;
    code.setAttribute("data-split", "1");
    code.innerHTML = code.innerHTML.split("\n").map(function (line, i) {
      return '<span class="cl" style="--i:' + i + '">' + (line || " ") + "</span>";
    }).join("\n") + '<span class="caret" aria-hidden="true"></span>';
  }

  /* Scroll reveal: fade and rise, staggered among siblings */
  var REVEAL = [
    [".sec__k", "r--line"], [".sec__lede", ""], [".index li", ""],
    [".case__head > .label", ""], [".facts > div", ""], [".case__body h3", ""], [".case__body > p", ""],
    [".decisions li", "r--side"], [".results > div", "r--up"], [".case__links", ""],
    [".diagram", ""], [".code", ""], [".shot", "r--wipe"], [".poster", "r--wipe"],
    [".traj__row", ""], [".stack", ""], [".crow li", "r--side"], ["#contact .hero__ctas", ""], [".foot", ""]
  ];

  function initReveal() {
    var items = [];
    if (LITE) REVEAL.forEach(function (pair) { if (pair[1] === "r--wipe") pair[1] = ""; });
    if (LITE) Array.prototype.forEach.call(document.querySelectorAll(".shot img, .case img"), function (im) { im.loading = "eager"; });
    Array.prototype.forEach.call(document.querySelectorAll(".sec .h2"), function (h) {
      splitLines(h);
      h.classList.add("r", "r--lines");
      items.push(h);
    });
    REVEAL.forEach(function (pair) {
      Array.prototype.forEach.call(document.querySelectorAll(pair[0]), function (el) {
        if (el.closest(".hero")) return;
        el.classList.add("r");
        if (pair[1]) el.classList.add(pair[1]);
        var sib = Array.prototype.filter.call(el.parentNode.children, function (c) { return c.matches(pair[0]); });
        var k = sib.indexOf(el);
        if (k > 0) el.style.setProperty("--d", Math.min(k * 80, 480) + "ms");
        items.push(el);
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll(".code pre"), splitCode);
    Array.prototype.forEach.call(document.querySelectorAll(".sec__k, .case__head > .label, .diagram > figcaption"), function (el) {
      if (el.children.length || el.closest(".hero")) return;
      el.setAttribute("data-scramble", el.textContent);
      if (!el.classList.contains("r")) { el.classList.add("r", "r--plain"); items.push(el); }
    });

    if (!("IntersectionObserver" in window)) { items.forEach(function (el) { el.classList.add("in"); }); return; }
    function show(el) {
      if (el.classList.contains("in")) return;
      el.classList.add("in");
      if (el.hasAttribute("data-scramble")) scramble(el, el.getAttribute("data-scramble"), 520);
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        show(en.target);
        io.unobserve(en.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    items.forEach(function (el) { io.observe(el); });

    /* a scroll check backs the observer up everywhere: a fully clipped element (the wipe) reports no intersection in Chrome */
    var left = items.slice(), raf = 0;
    function check() {
      raf = 0;
      var vh = window.innerHeight || 1;
      left = left.filter(function (el) {
        if (el.classList.contains("in")) return false;
        var r = el.getBoundingClientRect();
        if (r.top < vh * 0.94 && r.bottom > 0) { show(el); io.unobserve(el); return false; }
        return true;
      });
      if (!left.length) window.removeEventListener("scroll", ask);
    }
    function ask() { if (!raf) raf = requestAnimationFrame(check); }
    window.addEventListener("scroll", ask, { passive: true });
    setTimeout(check, 900);
  }

  /* ── Live diagrams: a red request travels through each system while it is on screen ── */
  function center(el, box, edge) {
    var r = el.getBoundingClientRect(), b = box.getBoundingClientRect();
    var y = edge === "top" ? r.top : edge === "bottom" ? r.bottom : r.top + r.height / 2;
    return { x: r.left + r.width / 2 - b.left, y: y - b.top };
  }
  function wait(ms) { return new Promise(function (res) { setTimeout(res, ms); }); }
  function travel(box, a, b, dur) {
    var p = document.createElement("span");
    p.className = "pkt";
    box.appendChild(p);
    var anim = p.animate([
      { transform: "translate(" + a.x + "px," + a.y + "px) scale(.4)", opacity: 0 },
      { transform: "translate(" + a.x + "px," + a.y + "px) scale(1)", opacity: 1, offset: 0.12 },
      { transform: "translate(" + b.x + "px," + b.y + "px) scale(1)", opacity: 1, offset: 0.88 },
      { transform: "translate(" + b.x + "px," + b.y + "px) scale(.4)", opacity: 0 }
    ], { duration: dur, easing: "cubic-bezier(.5,0,.3,1)" });
    return anim.finished.then(function () { p.remove(); }, function () { p.remove(); });
  }
  function flash(el, cls) {
    el.classList.remove(cls || "hot");
    void el.offsetWidth;
    el.classList.add(cls || "hot");
    setTimeout(function () { el.classList.remove(cls || "hot"); }, 900);
  }

  function liveLoop(fig, cycle) {
    var on = false, running = false;
    function go() {
      if (running || !on || document.hidden) return;
      running = true;
      cycle().then(function () { return wait(1400); }).then(function () { running = false; go(); });
    }
    new IntersectionObserver(function (en) { on = en[0].isIntersecting; if (on) setTimeout(go, 1300); }, { threshold: 0.35 }).observe(fig);
    document.addEventListener("visibilitychange", go);
  }

  function initSystemDiagram(fig) {
    var dg = fig.querySelector(".dg");
    var rows = dg.querySelectorAll(".dg__row");
    if (rows.length < 3) return;
    var app = rows[0].querySelector(".node"), core = rows[1].querySelector(".node");
    var deps = rows[2].querySelectorAll(".node"), side = rows[3] ? rows[3].querySelectorAll(".node") : [];
    liveLoop(fig, function () {
      flash(app);
      return travel(dg, center(app, dg, "bottom"), center(core, dg, "top"), 760).then(function () {
        flash(core, "hot-core");
        return wait(260);
      }).then(function () {
        return Promise.all(Array.prototype.map.call(deps, function (n, i) {
          return wait(i * 110).then(function () {
            return travel(dg, center(core, dg, "bottom"), center(n, dg, "top"), 640);
          }).then(function () { flash(n); });
        }));
      }).then(function () {
        Array.prototype.forEach.call(side, function (n, i) { setTimeout(function () { flash(n); }, i * 120); });
        return wait(380);
      }).then(function () {
        return travel(dg, center(core, dg, "top"), center(app, dg, "bottom"), 640);
      }).then(function () { flash(app); });
    });
  }

  function initFlow(fig) {
    var flow = fig.querySelector(".flow");
    var steps = Array.prototype.slice.call(flow.children);
    if (steps.length < 2) return;
    liveLoop(fig, function () {
      var chain = Promise.resolve();
      steps.forEach(function (li, i) {
        chain = chain.then(function () {
          li.classList.add("is-hot");
          setTimeout(function () { li.classList.remove("is-hot"); }, 1100);
          if (i === steps.length - 1) return wait(500);
          var a = li.getBoundingClientRect(), n = steps[i + 1].getBoundingClientRect(), b = flow.getBoundingClientRect();
          var x = a.left - b.left + 17;
          return travel(flow, { x: x, y: a.top - b.top + 34 }, { x: x, y: n.top - b.top }, 460);
        });
      });
      return chain;
    });
  }

  /* ── Scroll progress bar and a little depth in the hero ── */
  function initScrollFx() {
    var bar = document.createElement("div");
    bar.className = "progress";
    bar.setAttribute("aria-hidden", "true");
    document.body.appendChild(bar);
    var word = document.querySelector(".hero__word"), portrait = document.querySelector(".hero__portrait");
    var heads = Array.prototype.slice.call(document.querySelectorAll(".case__head[data-no]"));
    var ticking = false;
    function paint() {
      ticking = false;
      var y = window.scrollY, max = document.documentElement.scrollHeight - window.innerHeight, vh = window.innerHeight;
      heads.forEach(function (h) {
        var r = h.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) return;
        h.style.setProperty("--gy", ((r.top - vh * 0.35) * -0.18).toFixed(1) + "px");
      });
      bar.style.transform = "scaleX(" + (max > 0 ? y / max : 0).toFixed(4) + ")";
      if (y < window.innerHeight * 1.2) {
        if (word) word.style.translate = "0 " + (y * 0.28).toFixed(1) + "px";
        if (portrait) portrait.style.translate = "0 " + (y * -0.06).toFixed(1) + "px";
      }
    }
    window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(paint); } }, { passive: true });
    paint();
  }

  /* A soft red light that follows the pointer across the hero (mouse and trackpad only) */
  function initSpotlight() {
    if (!FINE) return;
    var hero = document.querySelector(".hero");
    if (!hero) return;
    var raf = 0, mx = 0, my = 0;
    hero.addEventListener("pointermove", function (e) {
      var r = hero.getBoundingClientRect();
      mx = e.clientX - r.left; my = e.clientY - r.top;
      if (!raf) raf = requestAnimationFrame(function () {
        raf = 0;
        hero.style.setProperty("--mx", mx + "px");
        hero.style.setProperty("--my", my + "px");
        hero.classList.add("lit");
      });
    });
    hero.addEventListener("pointerleave", function () { hero.classList.remove("lit"); });
  }

  /* ── Terminal decode: text runs through random glyphs, then settles left to right ── */
  var GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/<>{}[]_=+#*";
  function scramble(el, text, dur) {
    if (el._scr) cancelAnimationFrame(el._scr);
    var t0 = performance.now(), n = text.length;
    (function frame(now) {
      var p = Math.min((now - t0) / (dur || 500), 1), fixed = Math.floor(p * n), out = "";
      for (var i = 0; i < n; i++) {
        var c = text.charAt(i);
        out += (i < fixed || c === " " || c === "·") ? c : GLYPHS.charAt((Math.random() * GLYPHS.length) | 0);
      }
      el.textContent = out;
      if (p < 1) el._scr = requestAnimationFrame(frame);
      else { el.textContent = text; el._scr = 0; }
    })(t0);
  }

  /* ── The portrait is drawn from code first, then a red scan line renders the photo over it.
        Afterwards: hover it on a computer to "view source" through a lens, and every few
        seconds a thin band of code passes over it while it is on screen. ── */
  var CODE = "@Post('webhooks/:gateway') async handle(@Param('gateway') gw, @Req() req) { const event = this.gateways.get(gw).verify(req); if (await this.events.seen(event.id)) return; await this.db.transaction(async (tx) => { await tx.bookings.markPaid(event.bookingId); await tx.wallet.credit(event.amount, event.id); }); } SELECT * FROM appointments WHERE clinic_id = $1 AND starts_at >= now(); @Cron('0 9 * * *') sendReminders() { } @UseGuards(JwtAuthGuard, TenantGuard, RolesGuard) ";
  var tryDecode = function () {};

  function initPortrait() {
    var fig = document.querySelector(".hero__portrait");
    var img = fig && fig.querySelector("img");
    var map = window.PORTRAIT_MAP;
    if (!img || !map || map.length !== 16384) return;
    var cv = document.createElement("canvas");
    if (!cv.getContext) return;
    var ctx = cv.getContext("2d");
    cv.className = "src";
    cv.setAttribute("aria-hidden", "true");
    var scan = document.createElement("i");
    scan.className = "scan";
    scan.setAttribute("aria-hidden", "true");
    var box = document.createElement("span");
    box.className = "bbox";
    box.setAttribute("aria-hidden", "true");
    box.innerHTML = '<i></i><i></i><i></i><i></i><b class="bbox__tag"></b>';
    var lens = document.createElement("span");
    lens.className = "lens";
    lens.setAttribute("aria-hidden", "true");
    lens.innerHTML = '<b>view-source</b>';
    fig.appendChild(cv); fig.appendChild(scan); fig.appendChild(box); fig.appendChild(lens);
    fig.classList.add("decode");

    var W = 0, H = 0, L = 0, T = 0, state = "wait", visible = false, idleT = 0, banding = false;

    /* where the photo actually sits: object-fit cover, anchored to the top */
    function geo() {
      var nw = img.naturalWidth || 1254, nh = img.naturalHeight || 1254;
      var s = Math.max(W / nw, H / nh);
      return { s: s, dw: nw * s, dh: nh * s, ox: (W - nw * s) / 2, oy: 0 };
    }

    function render() {
      W = img.offsetWidth; H = img.offsetHeight; L = img.offsetLeft; T = img.offsetTop;
      if (!W || !H) return false;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cv.style.cssText = "left:" + L + "px;top:" + T + "px;width:" + W + "px;height:" + H + "px";
      scan.style.cssText = "left:" + L + "px;top:" + T + "px;width:" + W + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      var cw = W < 420 ? 4.4 : 5.2, fs = cw / 0.6, ch = fs * 0.95;
      ctx.font = "500 " + fs.toFixed(1) + 'px "JetBrains Mono", "MonoLocal", ui-monospace, monospace';
      ctx.textBaseline = "middle";
      var g = geo(), cols = Math.ceil(W / cw), rows = Math.ceil(H / ch), n = CODE.length, lastA = -1;
      for (var r = 0; r < rows; r++) {
        var v = (r * ch + ch / 2 - g.oy) / g.dh;
        if (v < 0 || v >= 1) continue;
        var row = Math.floor(v * 128) * 128;
        for (var c = 0; c < cols; c++) {
          var u = (c * cw + cw / 2 - g.ox) / g.dw;
          if (u < 0 || u >= 1) continue;
          var lv = parseInt(map.charAt(row + Math.floor(u * 128)), 16);
          if (!lv) continue;
          var a = lv / 15;
          /* a dark cell under each character, so the figure is solid and the background stays see-through */
          ctx.fillStyle = "#050507";
          ctx.fillRect(c * cw, r * ch, cw + 0.5, ch + 0.5);
          lastA = -1;
          if (lv !== lastA) {
            lastA = lv;
            ctx.fillStyle = lv >= 13 ? "rgba(255,255,255," + a + ")" : lv <= 3 ? "rgba(255,74,44," + Math.min(1, a * 2.4).toFixed(2) + ")" : "rgba(226,226,234," + (a * 0.92).toFixed(2) + ")";
          }
          ctx.fillText(CODE.charAt((r * 41 + c) % n), c * cw, r * ch + ch / 2);
        }
      }
      placeBox();
      return true;
    }

    /* a thin bracket box around the head, like an inspector selection */
    function placeBox() {
      var g = geo();
      var x1 = g.ox + 0.345 * g.dw, x2 = g.ox + 0.625 * g.dw, y1 = g.oy + 0.06 * g.dh, y2 = g.oy + 0.4 * g.dh;
      box.style.cssText = "left:" + (L + x1).toFixed(1) + "px;top:" + (T + y1).toFixed(1) + "px;width:" + (x2 - x1).toFixed(1) + "px;height:" + (y2 - y1).toFixed(1) + "px";
    }

    function ease(p) { return 1 - Math.pow(1 - p, 3); }
    function easeIO(p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }
    function clamp(p) { return p < 0 ? 0 : p > 1 ? 1 : p; }

    function decode() {
      state = "decoding";
      var ok = false;
      try { ok = render(); } catch (e) { ok = false; }
      if (!ok) { finish(); return; }
      fig.classList.add("decoding");
      var t0 = performance.now(), A = 700, S0 = 380, S = 1250;
      (function frame(now) {
        var t = now - t0, a = ease(clamp(t / A)), s = easeIO(clamp((t - S0) / S));
        cv.style.clipPath = "inset(" + (s * 100).toFixed(2) + "% 0 " + ((1 - a) * 100).toFixed(2) + "% 0)";
        img.style.clipPath = "inset(0 0 " + ((1 - s) * 100).toFixed(2) + "% 0)";
        scan.style.transform = "translateY(" + (s * H).toFixed(1) + "px)";
        scan.style.opacity = s > 0 && s < 1 ? 1 : 0;
        if (t < S0 + S) requestAnimationFrame(frame);
        else finish();
      })(t0);
    }

    function finish() {
      state = "done";
      img.style.clipPath = ""; cv.style.clipPath = "inset(0 0 100% 0)"; scan.style.opacity = 0;
      fig.classList.remove("decoding", "decode");
      fig.classList.add("decoded");
      setTimeout(function () { scramble(box.querySelector(".bbox__tag"), "GET /me  200 OK", 600); }, 250);
      queueIdle();
    }

    tryDecode = function () {
      if (state === "wait" && visible && heroStarted) setTimeout(function () { if (state === "wait") decode(); }, 160);
    };
    new IntersectionObserver(function (en) {
      visible = en[0].isIntersecting;
      tryDecode();
      if (visible) queueIdle();
    }, { threshold: 0.3 }).observe(fig);
    /* never leave the photo hidden: if nothing has started it after 7 s, show it */
    setTimeout(function () { if (state === "wait" && visible) { state = "done"; fig.classList.remove("decode"); fig.classList.add("decoded"); } }, 7000);

    /* a band of code passes over the photo now and then */
    function queueIdle() {
      clearTimeout(idleT);
      if (state !== "done") return;
      idleT = setTimeout(band, 6500 + Math.random() * 4000);
    }
    function band() {
      if (!visible || document.hidden || fig.classList.contains("lensing") || banding) { queueIdle(); return; }
      banding = true;
      var t0 = performance.now(), D = 1500, bh = 26;
      fig.classList.add("banding");
      (function frame(now) {
        var p = clamp((now - t0) / D), y = easeIO(p) * (H + bh) - bh;
        if (!fig.classList.contains("lensing")) cv.style.clipPath = "inset(" + Math.max(0, y).toFixed(1) + "px 0 " + Math.max(0, H - y - bh).toFixed(1) + "px 0)";
        scan.style.transform = "translateY(" + Math.max(0, y + bh).toFixed(1) + "px)";
        scan.style.opacity = p < 0.95 ? 0.7 : 0;
        if (p < 1) requestAnimationFrame(frame);
        else {
          banding = false; fig.classList.remove("banding"); scan.style.opacity = 0;
          if (!fig.classList.contains("lensing")) cv.style.clipPath = "inset(0 0 100% 0)";
          queueIdle();
        }
      })(t0);
    }

    /* view-source lens, mouse and trackpad only */
    if (FINE) {
      var raf = 0, lx = 0, ly = 0;
      fig.addEventListener("pointermove", function (e) {
        if (state !== "done") return;
        if (e.target && e.target.closest && e.target.closest(".tool, .scanctl")) return;
        var r = img.getBoundingClientRect();
        lx = e.clientX - r.left; ly = e.clientY - r.top;
        if (lx < 0 || ly < 0 || lx > r.width || ly > r.height) return;
        if (!raf) raf = requestAnimationFrame(function () {
          raf = 0;
          fig.classList.add("lensing");
          cv.style.clipPath = "circle(78px at " + lx.toFixed(0) + "px " + ly.toFixed(0) + "px)";
          lens.style.transform = "translate(" + (L + lx).toFixed(0) + "px," + (T + ly).toFixed(0) + "px)";
        });
      });
      fig.addEventListener("pointerleave", function () {
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        fig.classList.remove("lensing");
        if (!banding) cv.style.clipPath = "inset(0 0 100% 0)";
      });
    }

    /* on a touch screen: tap the photo to send a band of code over it,
       press and hold to look through the lens, and drag to move it */
    if (!FINE) {
      var holdT = 0, holding = false, moved = false, sx = 0, sy = 0, traf = 0;
      var lensAt = function (cx, cy) {
        var r = img.getBoundingClientRect();
        var x = clamp((cx - r.left) / r.width) * r.width, y = clamp((cy - r.top) / r.height) * r.height;
        if (traf) return;
        traf = requestAnimationFrame(function () {
          traf = 0;
          fig.classList.add("lensing");
          cv.style.clipPath = "circle(78px at " + x.toFixed(0) + "px " + (y - 70).toFixed(0) + "px)";
          lens.style.transform = "translate(" + (L + x).toFixed(0) + "px," + (T + y - 70).toFixed(0) + "px)";
        });
      };
      var unlens = function () {
        holding = false;
        if (traf) { cancelAnimationFrame(traf); traf = 0; }
        fig.classList.remove("lensing");
        if (!banding) cv.style.clipPath = "inset(0 0 100% 0)";
      };
      var onTool = function (e) { return e.target && e.target.closest && e.target.closest(".tool, .scanctl"); };
      fig.addEventListener("touchstart", function (e) {
        if (state !== "done" || e.touches.length > 1) return;
        if (onTool(e)) { moved = true; return; }
        moved = false; sx = e.touches[0].clientX; sy = e.touches[0].clientY;
        clearTimeout(holdT);
        holdT = setTimeout(function () { holding = true; buzz(12); lensAt(sx, sy); }, 300);
      }, { passive: true });
      fig.addEventListener("touchmove", function (e) {
        var t = e.touches[0];
        if (!holding) {
          if (Math.abs(t.clientX - sx) + Math.abs(t.clientY - sy) > 10) { moved = true; clearTimeout(holdT); }
          return;
        }
        e.preventDefault();
        lensAt(t.clientX, t.clientY);
      }, { passive: false });
      fig.addEventListener("touchend", function () {
        clearTimeout(holdT);
        if (holding) { unlens(); return; }
        if (!moved && state === "done" && !banding) { buzz(6); band(); }
      });
      fig.addEventListener("touchcancel", function () { clearTimeout(holdT); unlens(); });
      fig.addEventListener("contextmenu", function (e) { if (state === "done") e.preventDefault(); });
    }

    var rz;
    window.addEventListener("resize", function () {
      clearTimeout(rz);
      rz = setTimeout(function () { if (state === "done") render(); }, 200);
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (state === "done") render(); });

  }

  /* ── Request status line: the section you are reading, logged like an API call ── */
  var ROUTES = {
    top: ["GET", "/", "200 OK"], work: ["GET", "/work", "200 OK"], rack: ["GET", "/rack", "200 OK"], arch: ["GET", "/architecture", "200 OK"],
    "case-services": ["GET", "/case-studies/services", "200 OK"],
    "case-shop": ["GET", "/case-studies/shopsphere", "200 OK"],
    "case-attendance": ["GET", "/case-studies/attendance", "200 OK"],
    experience: ["GET", "/experience", "200 OK"], contact: ["POST", "/contact", "201 Created"]
  };
  var hud = null, hudRoute = null;
  function initHud() {
    hud = document.createElement("div");
    hud.className = "hud";
    hud.setAttribute("aria-hidden", "true");
    hud.innerHTML = '<i class="hud__dot"></i><b class="hud__m"></b><span class="hud__p"></span><span class="hud__s"></span><span class="hud__t"></span>';
    document.body.appendChild(hud);
    /* the real time this page took to load, from the browser's own timing */
    var nav = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
    var ms = nav && nav.domContentLoadedEventEnd ? Math.round(nav.domContentLoadedEventEnd) : 0;
    hud.querySelector(".hud__t").textContent = ms ? ms + " ms" : "";
    setTimeout(function () { hud.classList.add("on"); if (hudRoute) paintRoute(hudRoute, true); }, 2600);
  }
  function paintRoute(id, first) {
    var r = ROUTES[id] || ROUTES.top;
    if (id !== "top") first = false;
    hud.querySelector(".hud__m").textContent = r[0];
    scramble(hud.querySelector(".hud__p"), r[1], 380);
    hud.querySelector(".hud__s").textContent = r[2];
    hud.classList.toggle("is-post", r[0] === "POST");
    if (!first) { hud.querySelector(".hud__t").textContent = ""; hud.classList.remove("ping"); void hud.offsetWidth; hud.classList.add("ping"); }
  }
  function onRoute(id) {
    traceRoute(id);
    var changed = hudRoute !== null && hudRoute !== id;
    hudRoute = id;
    if (hud && hud.classList.contains("on") && changed) paintRoute(id, false);
  }

  /* ══════════════════════════════════════════════════════════════
     MOTION, PART 3: the rest of the page behaves like the system it describes
     ══════════════════════════════════════════════════════════════ */
  function each(sel, fn, root) { Array.prototype.forEach.call((root || document).querySelectorAll(sel), fn); }
  function onView(el, fn, opts) {
    if (!("IntersectionObserver" in window)) { fn(true); return; }
    new IntersectionObserver(function (en) { fn(en[0].isIntersecting); }, opts || { threshold: 0.3 }).observe(el);
  }
  function hash7(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return ("0000000" + (h >>> 0).toString(16)).slice(-7);
  }

  /* Work index: a preview card follows the pointer over each row (mouse and trackpad only) */
  var PEEK = {
    "case-services": { route: "GET /case-studies/services", img: "assets/services-home.webp" },
    "case-shop": { route: "GET /case-studies/shopsphere", code: ["await client.query(\"BEGIN\");", "const pay = await payments", "  .getByOrderIdForUpdate(client, id);", "if (pay.status === \"success\") throw 400;", "await client.query(\"COMMIT\");"] },
    "case-attendance": { route: "GET /case-studies/attendance", img: "assets/attendance-day.webp" }
  };
  function initIndexPeek() {
    var list = document.querySelector(".index");
    if (!list || !FINE) return;
    var peek = document.createElement("div");
    peek.className = "peek";
    peek.setAttribute("aria-hidden", "true");
    peek.innerHTML = '<span class="peek__route"></span><div class="peek__body"></div>';
    document.body.appendChild(peek);
    var route = peek.querySelector(".peek__route"), body = peek.querySelector(".peek__body");
    var x = 0, y = 0, tx = 0, ty = 0, raf = 0, on = false;
    function loop() {
      var dx = tx - x;
      x += dx * 0.16; y += (ty - y) * 0.16;
      var tilt = Math.max(-8, Math.min(8, dx * 0.08));
      peek.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0) rotate(" + tilt.toFixed(2) + "deg)";
      raf = (on || Math.abs(dx) > 0.5) ? requestAnimationFrame(loop) : 0;
    }
    function show(id) {
      var p = PEEK[id];
      if (!p) return;
      route.textContent = "";
      scramble(route, p.route, 360);
      if (p.img) body.innerHTML = '<img src="' + p.img + '" alt="">';
      else body.innerHTML = '<pre>' + p.code.map(function (l) { return l.replace(/&/g, "&amp;").replace(/</g, "&lt;"); }).join("\n") + "</pre>";
      peek.classList.add("on");
    }
    each(".index a", function (a) {
      var id = (a.getAttribute("href") || "").slice(1);
      var no = a.querySelector(".index__no");
      a.addEventListener("pointerenter", function (e) {
        if (!on) { x = tx = e.clientX + 24; y = ty = e.clientY - 90; }
        on = true; show(id);
        if (no) scramble(no, no.textContent, 300);
        if (!raf) raf = requestAnimationFrame(loop);
      });
      a.addEventListener("pointermove", function (e) { tx = e.clientX + 24; ty = e.clientY - 90; });
    });
    list.addEventListener("pointerleave", function () { on = false; peek.classList.remove("on"); });
    window.addEventListener("scroll", function () { if (on) { on = false; peek.classList.remove("on"); } }, { passive: true });
  }

  /* Each design decision lights the parts of the diagram it is about, while you read it */
  var TIES = {
    "case-services": [["Stripe", "Moyasar"], ["Stripe", "Moyasar", "NestJS API"], ["PostgreSQL"]],
    "case-shop": [["BEGIN", "COMMIT or ROLLBACK"], ["SELECT … FOR UPDATE"], ["pg Pool"]],
    "case-attendance": [["Check in"], ["Four photos", "Check out"], ["Daily job"]]
  };
  function initDecisionTies() {
    Object.keys(TIES).forEach(function (id) {
      var sec = document.getElementById(id);
      if (!sec) return;
      var lis = Array.prototype.slice.call(sec.querySelectorAll(".decisions > li"));
      var parts = Array.prototype.slice.call(sec.querySelectorAll(".diagram .node, .diagram .flow > li"));
      function label(n) { var b = n.querySelector("b"); return ((b ? b.textContent : n.firstChild && n.firstChild.textContent) || "").trim(); }
      function light(i) {
        lis.forEach(function (li, k) { li.classList.toggle("is-live", k === i); });
        var names = i >= 0 ? TIES[id][i] || [] : [];
        parts.forEach(function (n) { n.classList.toggle("tied", names.indexOf(label(n)) > -1); });
      }
      var current = -1;
      lis.forEach(function (li, i) {
        if (FINE) {
          li.addEventListener("pointerenter", function () { light(i); });
          li.addEventListener("pointerleave", function () { light(current); });
        }
      });
      if (!("IntersectionObserver" in window)) return;
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          var i = lis.indexOf(en.target);
          if (en.isIntersecting) current = i;
          else if (current === i) current = -1;
        });
        light(current);
      }, { rootMargin: "-42% 0px -42% 0px", threshold: 0 });
      lis.forEach(function (li) { io.observe(li); });
    });
  }

  /* Code excerpt: an execution marker steps through the lines while it is on screen */
  function initCodeTrace() {
    each(".code", function (fig) {
      var pre = fig.querySelector("pre"), lines = fig.querySelectorAll(".cl");
      if (!pre || !lines.length) return;
      pre.style.position = "relative";
      var bar = document.createElement("span");
      bar.className = "trace";
      bar.setAttribute("aria-hidden", "true");
      pre.insertBefore(bar, pre.firstChild);
      var i = -1, timer = 0, visible = false;
      function step() {
        timer = 0;
        if (!visible) { bar.classList.remove("on"); return; }
        i = (i + 1) % (lines.length + 3);
        if (i >= lines.length) { bar.classList.remove("on"); timer = setTimeout(step, 600); return; }
        var l = lines[i];
        if (!l.textContent.trim()) { step(); return; }
        bar.style.transform = "translate3d(0," + l.offsetTop + "px,0)";
        bar.style.height = l.offsetHeight + "px";
        bar.classList.add("on");
        each(".cl.is-run", function (c) { c.classList.remove("is-run"); }, fig);
        l.classList.add("is-run");
        timer = setTimeout(step, 620);
      }
      onView(fig, function (v) {
        visible = v;
        if (v && !timer) timer = setTimeout(step, 1600);
        if (!v) each(".cl.is-run", function (c) { c.classList.remove("is-run"); }, fig);
      }, { threshold: 0.5 });
    });
  }

  /* Experience as a git log: the branch line draws itself as you scroll, each role is a commit */
  function initGitLog() {
    var list = document.querySelector(".traj__list");
    if (!list) return;
    list.classList.add("gitlog");
    var rail = document.createElement("span");
    rail.className = "gitlog__rail";
    rail.setAttribute("aria-hidden", "true");
    rail.innerHTML = "<i></i>";
    list.insertBefore(rail, list.firstChild);
    var rows = Array.prototype.slice.call(list.querySelectorAll(".traj__row"));
    rows.forEach(function (row, i) {
      var y = row.querySelector(".traj__y");
      var tag = document.createElement("span");
      tag.className = "gitlog__h";
      tag.setAttribute("aria-hidden", "true");
      tag.textContent = hash7(row.textContent) + (i === 0 ? "  (HEAD -> main)" : "");
      if (y) y.appendChild(tag);
      var dot = document.createElement("i");
      dot.className = "gitlog__dot";
      dot.setAttribute("aria-hidden", "true");
      row.insertBefore(dot, row.firstChild);
    });
    var fill = rail.querySelector("i"), ticking = false;
    function paint() {
      ticking = false;
      var r = list.getBoundingClientRect(), vh = window.innerHeight;
      if (r.bottom < -100 || r.top > vh + 100) return;
      var mark = vh * 0.62 - r.top;
      var p = Math.max(0, Math.min(1, mark / r.height));
      fill.style.transform = "scaleY(" + p.toFixed(4) + ")";
      rows.forEach(function (row) {
        row.classList.toggle("is-on", row.offsetTop + 30 <= mark);
      });
    }
    window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(paint); } }, { passive: true });
    window.addEventListener("resize", paint);
    paint();
  }

  /* Stack: each tool resolves like a package install when the panel comes into view */
  function initStackInstall() {
    var stack = document.querySelector(".stack");
    if (!stack) return;
    var deps = [];
    each("dd", function (dd) {
      dd.innerHTML = dd.textContent.split(" · ").map(function (t) { return '<span class="dep">' + t + "</span>"; }).join(" · ");
      each(".dep", function (d) { deps.push(d); }, dd);
    }, stack);
    var cmd = document.createElement("p");
    cmd.className = "stack__cmd";
    cmd.setAttribute("aria-hidden", "true");
    cmd.innerHTML = '<span class="p">$</span> npm ls --depth=0';
    var lbl = stack.querySelector(".label");
    stack.insertBefore(cmd, lbl ? lbl.nextSibling : stack.firstChild);
    var done = document.createElement("p");
    done.className = "stack__done";
    done.setAttribute("aria-hidden", "true");
    stack.appendChild(done);
    var ran = false;
    onView(stack, function (v) {
      if (!v || ran) return;
      ran = true;
      stack.classList.add("installing");
      deps.forEach(function (d, i) { setTimeout(function () { d.classList.add("ok"); }, 500 + i * 95); });
      setTimeout(function () {
        stack.classList.remove("installing");
        scramble(done, "✓ " + deps.length + " tools resolved", 420);
      }, 600 + deps.length * 95);
    }, { threshold: 0.45 });
  }

  /* Contact: a request to /contact types itself out, then answers 201 */
  function initContactTerm() {
    var host = document.querySelector("#contact .contact > div");
    if (!host) return;
    var term = document.createElement("figure");
    term.className = "cterm";
    term.setAttribute("aria-hidden", "true");
    term.innerHTML = '<div class="cterm__bar"><i></i><i></i><i></i><span>bash</span></div><pre></pre>';
    host.appendChild(term);
    var pre = term.querySelector("pre");
    var SCRIPT = [
      ["c", "$ curl -X POST /contact \\"],
      ["c", "    -d '{\"project\": \"yours\", \"stack\": \"NestJS\"}'"],
      ["o", ""],
      ["g", "HTTP/1.1 201 Created"],
      ["o", "{ \"to\": \"Ibrahem\", \"status\": \"received\" }"]
    ];
    var ran = false;
    onView(term, function (v) {
      if (!v || ran) return;
      ran = true;
      var li = 0, ci = 0, cur = null;
      (function type() {
        if (li >= SCRIPT.length) { pre.insertAdjacentHTML("beforeend", '<span class="caret"></span>'); term.classList.add("done"); return; }
        var kind = SCRIPT[li][0], text = SCRIPT[li][1];
        if (!cur) { cur = document.createElement("span"); cur.className = "t--" + kind; pre.appendChild(cur); }
        if (kind !== "c") { cur.textContent = text; ci = text.length; }
        else cur.textContent = text.slice(0, ++ci);
        if (ci >= text.length) { pre.appendChild(document.createTextNode("\n")); li++; ci = 0; cur = null; setTimeout(type, kind === "c" ? 260 : 140); }
        else setTimeout(type, 18 + Math.random() * 26);
      })();
    }, { threshold: 0.6 });
  }

  /* Buttons lean toward the pointer a little (mouse and trackpad only) */
  function initMagnet() {
    if (!FINE) return;
    each(".btn", function (b) {
      b.classList.add("mag");
      b.addEventListener("pointermove", function (e) {
        var r = b.getBoundingClientRect();
        var dx = (e.clientX - r.left - r.width / 2) / r.width, dy = (e.clientY - r.top - r.height / 2) / r.height;
        b.style.transform = "translate3d(" + (dx * 10).toFixed(1) + "px," + (dy * 8).toFixed(1) + "px,0)";
      });
      b.addEventListener("pointerleave", function () { b.style.transform = ""; });
    });
  }

  /* Footer: how long this page has been up, and the errors it has logged (counted for real) */
  function initUptime() {
    var foot = document.querySelector(".foot");
    if (!foot) return;
    var up = document.createElement("span");
    up.className = "label foot__up";
    up.setAttribute("aria-hidden", "true");
    foot.insertBefore(up, foot.lastElementChild);
    var errors = 0, t0 = Date.now(), timer = 0;
    window.addEventListener("error", function () { errors++; });
    function pad(n) { return (n < 10 ? "0" : "") + n; }
    function tick() {
      var s = Math.floor((Date.now() - t0) / 1000);
      up.innerHTML = '<i class="foot__dot"></i>uptime ' + pad(Math.floor(s / 3600)) + ":" + pad(Math.floor(s / 60) % 60) + ":" + pad(s % 60) + " · " + errors + (errors === 1 ? " error" : " errors");
    }
    tick();
    onView(foot, function (v) {
      window.clearInterval(timer);
      if (v) { tick(); timer = window.setInterval(tick, 1000); }
    }, { threshold: 0 });
  }

  /* A small terminal, opened with the ` key or the footer button. Works without motion too. */
  function initTerminal() {
    var foot = document.querySelector(".foot");
    var open = document.createElement("button");
    open.type = "button";
    open.className = "label foot__term";
    open.innerHTML = '<span aria-hidden="true">&gt;_</span> Terminal';
    open.setAttribute("aria-label", "Open the terminal");
    if (foot) foot.appendChild(open);

    var box = document.createElement("div");
    box.className = "tty";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", "Terminal");
    box.hidden = true;
    box.innerHTML = '<div class="tty__win"><div class="tty__bar"><i></i><i></i><i></i><span>ibrahem@portfolio: ~</span><button type="button" class="tty__x" aria-label="Close the terminal">esc</button></div>' +
      '<div class="tty__out" aria-live="polite"></div><form class="tty__in"><label><span aria-hidden="true">~ $</span><input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Command"></label></form></div>';
    document.body.appendChild(box);
    var out = box.querySelector(".tty__out"), input = box.querySelector("input"), last = null;
    var hist = [], hi = 0;

    function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
    function print(html, cls) { var p = document.createElement("div"); p.className = "tty__l" + (cls ? " " + cls : ""); p.innerHTML = html; out.appendChild(p); out.scrollTop = out.scrollHeight; }
    function go(id) { close(); var el = document.getElementById(id); if (el) setTimeout(function () { el.scrollIntoView({ behavior: REDUCE ? "auto" : "smooth" }); }, 60); }
    var CASES = { services: "case-services", shopsphere: "case-shop", shop: "case-shop", attendance: "case-attendance" };
    var CMDS = {
      help: function () {
        print('<b>whoami</b>      who built this', "dim");
        print('<b>ls</b>          list the case studies', "dim");
        print('<b>cat &lt;name&gt;</b>  open one: services, shopsphere, attendance', "dim");
        print('<b>stack</b>       tools I reach for', "dim");
        print('<b>contact</b>     where to reach me', "dim");
        print('<b>inspect</b>     open the page the way DevTools sees it', "dim");
        print('<b>trace</b>       this visit as a request trace', "dim");
        print('<b>clear</b>       clear the screen · <b>exit</b> close', "dim");
      },
      whoami: function () { print("Ibrahem Mahmoud, backend developer in Hurghada, Egypt. NestJS, TypeScript, PostgreSQL."); },
      ls: function () { print("services/  shopsphere/  attendance/"); },
      cat: function (a) { var id = CASES[(a || "").replace(/\/$/, "")]; if (id) { print("opening " + esc(a) + " ..."); setTimeout(function () { go(id); }, 350); } else print("cat: " + esc(a || "") + ": try services, shopsphere or attendance", "err"); },
      cd: function (a) { var t = (a || "").replace(/\/$/, ""); var id = CASES[t] || ({ work: "work", experience: "experience", contact: "contact", "~": "top", "": "top" })[t]; if (id) go(id); else print("cd: no such section: " + esc(a), "err"); },
      stack: function () { each(".stack dt", function (dt) { var dd = dt.nextElementSibling; print("<b>" + esc(dt.textContent) + "</b>  " + esc(dd ? dd.textContent : "")); }); },
      contact: function () {
        each(".crow li", function (li) {
          var k = li.querySelector(".label"), v = li.querySelector(".crow__v"), a = li.querySelector("a[href]");
          if (!k || !v) return;
          var val = a ? '<a href="' + esc(a.getAttribute("href")) + '"' + (a.target ? ' target="_blank" rel="noopener"' : "") + ">" + esc(v.textContent) + "</a>" : esc(v.textContent);
          print("<b>" + esc(k.textContent) + "</b>  " + val);
        });
      },
      sudo: function (a) { if (/hire/.test(a || "")) { print("[sudo] permission granted.", "ok"); CMDS.contact(); } else print("sudo: nice try.", "err"); },
      clear: function () { out.innerHTML = ""; },
      exit: function () { close(); },
      inspect: function () { print("opening the inspector ...", "ok"); setTimeout(function () { close(); if (inspectToggle) inspectToggle(true); }, 300); },
      trace: function () { print("collecting spans ...", "ok"); setTimeout(function () { close(); if (traceToggle) traceToggle(true); }, 300); }
    };
    function run(line) {
      print('<span class="tty__ps">~ $</span> ' + esc(line));
      var parts = line.trim().split(/\s+/), c = parts.shift().toLowerCase();
      if (!c) return;
      if (CMDS[c]) CMDS[c](parts.join(" "));
      else print(esc(c) + ": command not found. Type <b>help</b>.", "err");
    }
    function show() {
      if (!box.hidden) return;
      last = document.activeElement;
      box.hidden = false;
      if (!out.childNodes.length) { print("Ibrahem's portfolio, running. Type <b>help</b> to see the commands.", "dim"); }
      requestAnimationFrame(function () { box.classList.add("on"); input.focus(); });
    }
    function close() {
      if (box.hidden) return;
      box.classList.remove("on");
      setTimeout(function () { box.hidden = true; }, REDUCE ? 0 : 220);
      if (last && last.focus) last.focus();
    }
    open.addEventListener("click", show);
    box.querySelector(".tty__x").addEventListener("click", close);
    box.addEventListener("click", function (e) { if (e.target === box) close(); });
    box.querySelector("form").addEventListener("submit", function (e) {
      e.preventDefault();
      var v = input.value;
      if (v.trim()) { hist.push(v); hi = hist.length; }
      input.value = "";
      run(v);
    });
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowUp" && hi > 0) { hi--; input.value = hist[hi]; e.preventDefault(); }
      else if (e.key === "ArrowDown") { hi = Math.min(hist.length, hi + 1); input.value = hist[hi] || ""; e.preventDefault(); }
      else if (e.key === "Tab") {
        e.preventDefault();
        var v = input.value, names = Object.keys(CMDS).concat(Object.keys(CASES).map(function (k) { return "cat " + k; }));
        var hit = names.filter(function (n) { return v && n.indexOf(v) === 0; });
        if (hit.length === 1) input.value = hit[0] + " ";
        else if (hit.length > 1) print(hit.join("   "), "dim");
      }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !box.hidden) { close(); return; }
      if (e.key !== "`" || e.ctrlKey || e.metaKey || e.altKey) return;
      var t = e.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      e.preventDefault();
      if (box.hidden) show(); else close();
    });
  }

  function initPart3() {
    initIndexPeek();
    initDecisionTies();
    initCodeTrace();
    initGitLog();
    initStackInstall();
    initContactTerm();
    initMagnet();
    initUptime();
  }

  /* ══════════════════════════════════════════════════════════════
     PART 4: the phone version. Thumb-first navigation, touch instead of hover,
     cards that stack as you scroll, and small haptic taps where the phone has them.
     ══════════════════════════════════════════════════════════════ */
  var NARROW = window.matchMedia("(max-width: 900px)").matches;
  var COARSE = window.matchMedia("(pointer: coarse)").matches;
  function buzz(ms) { try { if (window.navigator.vibrate) window.navigator.vibrate(ms || 8); } catch (e) { /* not allowed here */ } }

  /* Route dock: the section you are in, as a request, at the bottom where the thumb is.
     Tap it for every route, the terminal included. Works with or without motion. */
  var DOCK = [["top", "Top"], ["work", "Selected work"], ["rack", "Inside the rack"], ["arch", "How it fits together"], ["case-services", "Services platform"], ["case-shop", "ShopSphere"], ["case-attendance", "Attendance system"], ["experience", "Experience"], ["contact", "Contact"]];
  function initDock() {
    var dock = document.createElement("div");
    dock.className = "dock";
    dock.innerHTML = '<button type="button" class="dock__bar" aria-expanded="false" aria-controls="dock-sheet" aria-label="Sections menu"><i class="dock__dot" aria-hidden="true"></i><b class="dock__m">GET</b><span class="dock__p">/</span><span class="dock__s">200</span><span class="dock__ic" aria-hidden="true"><i></i><i></i></span></button>' +
      '<div class="dock__sheet" id="dock-sheet" role="dialog" aria-modal="true" aria-label="Sections" hidden><span class="dock__grip" aria-hidden="true"></span><p class="label dock__k">Routes</p><ul class="dock__list"></ul><button type="button" class="dock__term"><span aria-hidden="true">&gt;_</span> Open the terminal</button></div>' +
      '<div class="dock__shade" hidden></div>';
    document.body.appendChild(dock);
    var bar = dock.querySelector(".dock__bar"), sheet = dock.querySelector(".dock__sheet"), shade = dock.querySelector(".dock__shade");
    var list = dock.querySelector(".dock__list");
    DOCK.forEach(function (d) {
      var r = ROUTES[d[0]];
      if (!document.getElementById(d[0]) || !r) return;
      list.insertAdjacentHTML("beforeend", '<li><a href="#' + d[0] + '" data-id="' + d[0] + '"><b>' + r[0] + '</b><span class="dock__path">' + r[1] + '</span><span class="dock__name">' + d[1] + "</span></a></li>");
    });
    var isOpen = false, cur = null;
    function open() {
      if (isOpen) return;
      isOpen = true; buzz(8);
      sheet.hidden = false; shade.hidden = false;
      bar.setAttribute("aria-expanded", "true");
      requestAnimationFrame(function () { dock.classList.add("is-open"); var a = sheet.querySelector("a.is-cur") || sheet.querySelector("a"); if (a) a.focus({ preventScroll: true }); });
    }
    function close(noFocus) {
      if (!isOpen) return;
      isOpen = false;
      dock.classList.remove("is-open");
      sheet.style.transform = "";
      bar.setAttribute("aria-expanded", "false");
      setTimeout(function () { if (!isOpen) { sheet.hidden = true; shade.hidden = true; } }, REDUCE ? 0 : 320);
      if (!noFocus) bar.focus({ preventScroll: true });
    }
    bar.addEventListener("click", function () { if (isOpen) close(); else open(); });
    shade.addEventListener("click", function () { close(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && isOpen) close(); });
    list.addEventListener("click", function (e) {
      var a = e.target.closest("a");
      if (!a) return;
      e.preventDefault();
      buzz(6);
      close(true);
      var el = document.getElementById(a.getAttribute("data-id"));
      if (el) setTimeout(function () { el.scrollIntoView({ behavior: REDUCE ? "auto" : "smooth" }); }, REDUCE ? 0 : 180);
    });
    dock.querySelector(".dock__term").addEventListener("click", function () {
      close(true);
      var b = document.querySelector(".foot__term");
      if (b) setTimeout(function () { b.click(); }, REDUCE ? 0 : 200);
    });
    /* drag the sheet down to close it */
    var y0 = 0, dy = 0, dragging = false;
    sheet.addEventListener("touchstart", function (e) { if (sheet.scrollTop > 0) return; dragging = true; y0 = e.touches[0].clientY; dy = 0; sheet.style.transition = "none"; }, { passive: true });
    sheet.addEventListener("touchmove", function (e) { if (!dragging) return; dy = Math.max(0, e.touches[0].clientY - y0); sheet.style.transform = "translateY(" + dy + "px)"; }, { passive: true });
    sheet.addEventListener("touchend", function () { if (!dragging) return; dragging = false; sheet.style.transition = ""; if (dy > 80) close(); else sheet.style.transform = ""; });

    function setRoute(id) {
      if (id === cur) return;
      cur = id;
      var r = ROUTES[id] || ROUTES.top;
      dock.querySelector(".dock__m").textContent = r[0];
      var p = dock.querySelector(".dock__p");
      if (REDUCE) p.textContent = r[1]; else scramble(p, r[1], 340);
      dock.querySelector(".dock__s").textContent = r[2].split(" ")[0];
      dock.classList.toggle("is-post", r[0] === "POST");
      Array.prototype.forEach.call(list.querySelectorAll("a"), function (a) {
        var on = a.getAttribute("data-id") === id;
        a.classList.toggle("is-cur", on);
        if (on) a.setAttribute("aria-current", "location"); else a.removeAttribute("aria-current");
      });
      if (!REDUCE) { dock.classList.remove("ping"); void dock.offsetWidth; dock.classList.add("ping"); }
    }
    var ids = DOCK.map(function (d) { return d[0]; }).filter(function (id) { return document.getElementById(id); });
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) setRoute(en.target.id); });
      }, { rootMargin: "-45% 0px -50% 0px", threshold: 0 });
      ids.forEach(function (id) { io.observe(document.getElementById(id)); });
    }
    setRoute("top");
    /* the dock comes up once the hero has been seen, and steps aside for the terminal */
    var hero = document.getElementById("top"), shown = false, tick = false;
    function check() {
      tick = false;
      var past = window.scrollY > (hero ? hero.offsetHeight * 0.45 : 200);
      if (past !== shown) { shown = past; dock.classList.toggle("on", past); bar.tabIndex = past ? 0 : -1; if (!past) close(true); }
    }
    window.addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(check); } }, { passive: true });
    check();
  }

  /* Work index on a phone: each project becomes a card with its screen on it.
     The pictures are added on narrow screens only, so the desktop index stays as it was. */
  function initIndexCards() {
    if (!NARROW) return;
    Array.prototype.forEach.call(document.querySelectorAll(".index a"), function (a) {
      var p = PEEK[(a.getAttribute("href") || "").slice(1)];
      if (!p || a.querySelector(".index__pic")) return;
      var pic = document.createElement("span");
      pic.className = "index__pic";
      pic.setAttribute("aria-hidden", "true");
      pic.innerHTML = '<span class="index__route">' + p.route + "</span>" + (p.img ? '<img src="' + p.img + '" alt="" loading="lazy">' : "<pre>" + p.code.join("\n").replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</pre>");
      a.appendChild(pic);
    });
  }
  /* ...and with motion on, the cards stick and stack: the one underneath sinks back as the next slides over it */
  function initCardStack() {
    if (!NARROW) return;
    var ul = document.querySelector(".index");
    if (!ul) return;
    ul.classList.add("is-stack");
    var lis = Array.prototype.slice.call(ul.children);
    lis.forEach(function (li, i) { li.style.setProperty("--k", i); });
    var tick = false;
    function paint() {
      tick = false;
      var r = ul.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      for (var i = 0; i < lis.length; i++) {
        var a = lis[i].firstElementChild, next = lis[i + 1];
        if (!a) continue;
        var cover = 0;
        if (next) {
          var me = lis[i].getBoundingClientRect(), nr = next.getBoundingClientRect();
          cover = Math.max(0, Math.min(1, 1 - (nr.top - me.top) / Math.max(1, me.height)));
        }
        a.style.transform = cover ? "scale(" + (1 - cover * 0.07).toFixed(4) + ")" : "";
        a.style.setProperty("--cover", cover.toFixed(3));
      }
    }
    window.addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(paint); } }, { passive: true });
    window.addEventListener("resize", paint);
    paint();
  }

  /* A red ripple where the finger lands, on things you can press */
  function initRipples() {
    if (!COARSE) return;
    document.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse") return;
      var el = e.target.closest(".btn, .index a, .crow a, .dock__bar, .dock__list a, .dock__term, .foot__term, .nav__cta");
      if (!el) return;
      el.classList.add("tap");
      var r = el.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2.2;
      var s = document.createElement("span");
      s.className = "ripple";
      s.setAttribute("aria-hidden", "true");
      s.style.width = s.style.height = d + "px";
      s.style.left = (e.clientX - r.left - d / 2) + "px";
      s.style.top = (e.clientY - r.top - d / 2) + "px";
      el.appendChild(s);
      setTimeout(function () { s.remove(); }, 650);
    }, { passive: true });
  }

  /* Section titles lean a little with the speed of the scroll, then settle (phones only) */
  function initScrollLean() {
    if (!NARROW) return;
    var root = document.documentElement, last = window.scrollY, sk = 0, raf = 0;
    function frame() {
      var y = window.scrollY, v = y - last;
      last = y;
      var target = Math.max(-3, Math.min(3, v * -0.12));
      sk += (target - sk) * 0.18;
      if (Math.abs(sk) < 0.02 && Math.abs(target) < 0.02) { sk = 0; root.style.setProperty("--lean", "0deg"); raf = 0; return; }
      root.style.setProperty("--lean", sk.toFixed(3) + "deg");
      raf = requestAnimationFrame(frame);
    }
    window.addEventListener("scroll", function () { if (!raf) { last = window.scrollY; raf = requestAnimationFrame(frame); } }, { passive: true });
  }

  /* A strip of each case's request and stack runs sideways as you scroll past it (phones only) */
  function initMarquees() {
    if (!NARROW) return;
    var strips = [];
    Array.prototype.forEach.call(document.querySelectorAll(".case"), function (sec) {
      var r = ROUTES[sec.id];
      var head = sec.querySelector(".case__head");
      if (!r || !head) return;
      var words = [r[0] + " " + r[1], r[2]];
      Array.prototype.forEach.call(sec.querySelectorAll(".facts dd"), function (dd) { words.push(dd.textContent); });
      var unit = words.map(function (w) { return "<b>" + w.replace(/[<>&]/g, "") + "</b>"; }).join('<i>/</i>') + '<i>/</i>';
      var mq = document.createElement("div");
      mq.className = "mq";
      mq.setAttribute("aria-hidden", "true");
      mq.innerHTML = '<div class="mq__t"><span>' + unit + "</span><span>" + unit + "</span><span>" + unit + "</span></div>";
      sec.insertBefore(mq, head);
      strips.push(mq);
    });
    var tick = false;
    function paint() {
      tick = false;
      var vh = window.innerHeight;
      strips.forEach(function (mq, i) {
        var r = mq.getBoundingClientRect();
        if (r.bottom < -50 || r.top > vh + 50) return;
        var t = mq.firstElementChild, w = t.firstElementChild.offsetWidth || 1;
        var x = ((vh - r.top) * 0.6) % w;
        t.style.transform = "translate3d(" + (i % 2 ? x - w : -x).toFixed(1) + "px,0,0)";
      });
    }
    window.addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(paint); } }, { passive: true });
    paint();
  }

  /* Terminal on a phone: commands you can tap, so nobody has to type on glass */
  function initTerminalChips() {
    var form = document.querySelector(".tty__in");
    if (!form) return;
    var chips = document.createElement("div");
    chips.className = "tty__chips";
    ["help", "whoami", "ls", "cat shopsphere", "stack", "trace", "contact", "sudo hire ibrahem"].forEach(function (c) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = c;
      b.addEventListener("click", function () {
        buzz(6);
        var input = form.querySelector("input");
        input.value = c;
        if (form.requestSubmit) form.requestSubmit(); else form.dispatchEvent(new window.Event("submit", { cancelable: true }));
      });
      chips.appendChild(b);
    });
    form.parentNode.insertBefore(chips, form);
  }

  /* A one-time hint under the photo on touch screens */
  function initTouchHint() {
    if (FINE) return;
    var fig = document.querySelector(".hero__portrait");
    if (!fig) return;
    var hint = document.createElement("span");
    hint.className = "phint";
    hint.setAttribute("aria-hidden", "true");
    hint.textContent = "hold the photo to view its source";
    fig.appendChild(hint);
    var t = window.setInterval(function () {
      if (!fig.classList.contains("decoded")) return;
      window.clearInterval(t);
      hint.classList.add("on");
      setTimeout(function () { hint.classList.remove("on"); }, 5200);
    }, 400);
    fig.addEventListener("touchstart", function () { hint.classList.remove("on"); }, { passive: true });
  }

  function initPhone() {
    initCardStack();
    initRipples();
    initScrollLean();
    initMarquees();
    initTouchHint();
  }

  /* ══════════════════════════════════════════════════════════════
     PART 5: the scan brings out the tools.
     A scan line runs down the photo with an X-ray of the system under it. The code that
     draws the photo peels off behind the line and regroups into the marks of the tools,
     which then orbit by role: core closest, data next, delivery and integrations outside.
     Each one types its import line as it lands, opens a card when pressed, and can be
     dragged and thrown. Further down, the same marks fly into the stack panel.
     ══════════════════════════════════════════════════════════════ */
  var RINGS = { 1: "Core", 2: "Data", 3: "Delivery and integrations" };
  function toolIcon(t) {
    return t.path ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + t.path + '"/></svg>' : '<b class="tool__ltr" data-l="' + t.name.charAt(0) + '"></b>';
  }
  function mk(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; }

  function initToolScan() {
    var TL = window.TOOLS, map = window.PORTRAIT_MAP;
    var fig = document.querySelector(".hero__portrait"), hero = document.getElementById("top");
    var img = fig && fig.querySelector("img");
    if (!TL || !TL.length || !fig || !img || !hero || !map || map.length !== 16384) return;
    var SZ = NARROW ? 30 : 38, half = SZ / 2;
    var back = mk("div", "orb orb--back"), front = mk("div", "orb orb--front");
    var xr = mk("div", "xray"), xline = mk("span", "xscan"), pc = mk("canvas", "toolfx");
    var ctl = mk("div", "scanctl");
    var run = mk("button", "scanctl__b", '<span aria-hidden="true">&#9654;</span> Run scan');
    run.type = "button";
    ctl.appendChild(run);
    [back, front, xr, xline, pc].forEach(function (e) { e.setAttribute("aria-hidden", "true"); fig.appendChild(e); });
    fig.appendChild(ctl);
    var card = mk("div", "tcard");
    card.setAttribute("role", "status");
    document.body.appendChild(card);
    var pctx = pc.getContext("2d");

    /* the tools */
    var count = { 1: 0, 2: 0, 3: 0 }, seen = { 1: 0, 2: 0, 3: 0 };
    TL.forEach(function (d) { count[d.ring]++; });
    var SPEED = { 1: 0.24, 2: -0.16, 3: 0.1 };
    var tools = TL.map(function (d) {
      var el = mk("span", "tool", toolIcon(d) + '<i class="tool__imp"></i>');
      el.style.setProperty("--c", "#" + d.hex);
      el.style.width = el.style.height = SZ + "px";
      back.appendChild(el);
      var k = seen[d.ring]++;
      return { d: d, el: el, imp: el.querySelector(".tool__imp"), a: (k / count[d.ring]) * Math.PI * 2 + d.ring * 0.7, x: 0, y: 0, s: 1, front: false, mode: "orbit", vx: 0, vy: 0, shown: false, pts: null, hist: [] };
    });

    /* geometry, in the figure's own pixels */
    var G = null;
    function geom() {
      var fr = fig.getBoundingClientRect(), hr = hero.getBoundingClientRect();
      var W = img.offsetWidth, H = img.offsetHeight, L = img.offsetLeft, T = img.offsetTop;
      var nw = img.naturalWidth || 1254, nh = img.naturalHeight || 1254, s = Math.max(W / nw, H / nh);
      var dw = nw * s, dh = nh * s, ox = L + (W - dw) / 2, oy = T;
      var hx1 = ox + 0.345 * dw, hx2 = ox + 0.625 * dw, hy1 = oy + 0.06 * dh, hy2 = oy + 0.4 * dh;
      var minX = hr.left - fr.left + half + 6, maxX = hr.right - fr.left - half - 6;
      var minY = hr.top - fr.top + half + 6, maxY = hr.bottom - fr.top - half - 6;
      var cx = (hx1 + hx2) / 2, cy = hy2 + (hy2 - hy1) * 0.05;
      var room = Math.max(60, Math.min(cx - minX, maxX - cx));
      var rx = {}, ry = {};
      [1, 2, 3].forEach(function (r) {
        rx[r] = Math.min([0, 0.36, 0.52, 0.7][r] * W, room * [0, 0.52, 0.76, 1][r]);
        ry[r] = rx[r] * (NARROW ? 0.36 : 0.3);
      });
      G = { W: W, H: H, L: L, T: T, dw: dw, dh: dh, ox: ox, oy: oy, hx1: hx1, hx2: hx2, hy1: hy1, hy2: hy2, cx: cx, cy: cy, rx: rx, ry: ry, minX: minX, maxX: maxX, minY: minY, maxY: Math.min(maxY, T + H + 40) };
      return G;
    }

    /* X-ray layer: the system drawn where the body is */
    function buildXray() {
      var g = G, x = g.cx, w = Math.max(120, (g.hx2 - g.hx1) * 1.05);
      var y1 = (g.hy1 + g.hy2) / 2, y2 = Math.min(g.T + g.H * 0.6, g.hy2 + (g.hy2 - g.hy1) * 0.75), y3 = Math.min(g.T + g.H * 0.82, y2 + (y2 - y1) * 0.85);
      function nodeAt(y, name, sub, cyl) {
        var bw = w, bh = 40, l = x - bw / 2, t = y - bh / 2;
        return (cyl
          ? '<path d="M' + l + " " + (t + 6) + " a" + bw / 2 + " 6 0 0 0 " + bw + " 0 v" + (bh - 12) + " a" + bw / 2 + " 6 0 0 1 -" + bw + " 0 z M" + l + " " + (t + 6) + " a" + bw / 2 + " 6 0 0 1 " + bw + ' 0"/>'
          : '<rect x="' + l + '" y="' + t + '" width="' + bw + '" height="' + bh + '" rx="6"/>') +
          '<text x="' + x + '" y="' + (y - 2) + '" class="xt">' + name + '</text><text x="' + x + '" y="' + (y + 12) + '" class="xs">' + sub + "</text>";
      }
      var ribs = "";
      for (var i = 0; i < 7; i++) {
        var ry0 = y1 + 34 + i * ((y3 - y1 - 60) / 7), rw = w * (0.9 + 0.25 * Math.sin((i + 1) / 8 * Math.PI));
        ribs += '<path class="xr" d="M' + (x - 4) + " " + ry0 + " q-" + rw * 0.45 + " 6 -" + rw * 0.62 + " 22 M" + (x + 4) + " " + ry0 + " q" + rw * 0.45 + " 6 " + rw * 0.62 + ' 22"/>';
      }
      xr.style.cssText = "left:0;top:0;width:" + (g.L + g.W) + "px;height:" + (g.T + g.H) + "px";
      xr.innerHTML = '<svg width="' + (g.L + g.W) + '" height="' + (g.T + g.H) + '">' + ribs +
        '<path class="xsp" d="M' + x + " " + (y1 + 20) + " V" + (y3 - 20) + '"/>' +
        nodeAt(y1, "API", "NestJS · JWT · Socket.IO") + nodeAt(y2, "CACHE", "Redis") + nodeAt(y3, "DATA", "PostgreSQL", true) + "</svg>";
    }

    /* the code characters the photo is made of, as starting points */
    var cells = [];
    function buildCells() {
      cells = [];
      var g = G;
      for (var r = 0; r < 128; r += 1) for (var c = 0; c < 128; c += 1) {
        var lv = parseInt(map.charAt(r * 128 + c), 16);
        if (lv < 5) continue;
        cells.push({ x: g.ox + (c + 0.5) / 128 * g.dw, y: g.oy + (r + 0.5) / 128 * g.dh });
      }
    }
    /* sample each mark into points, at the size it is drawn */
    function sample(t) {
      if (t.pts) return t.pts;
      var n = Math.round(SZ * 0.62), c = document.createElement("canvas");
      c.width = c.height = n;
      var x = c.getContext("2d"), pts = [];
      if (!x) return (t.pts = []);
      if (t.d.path && window.Path2D) { x.scale(n / 24, n / 24); x.fill(new window.Path2D(t.d.path)); }
      else { x.font = "700 " + n + "px sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(t.d.name.charAt(0), n / 2, n / 2 + 1); }
      var data = x.getImageData(0, 0, n, n).data, step = NARROW ? 3 : 2;
      for (var yy = 0; yy < n; yy += step) for (var xx = 0; xx < n; xx += step) if (data[(yy * n + xx) * 4 + 3] > 110) pts.push([xx - n / 2, yy - n / 2]);
      return (t.pts = pts);
    }

    /* orbit position for a tool at angle a */
    var tilt = { x: 0, y: 0, gx: 0, gy: 0 };
    function slot(t) {
      var r = t.d.ring;
      return { x: G.cx + tilt.x * 16 * r / 3 + Math.cos(t.a) * G.rx[r], y: G.cy + tilt.y * 10 * r / 3 + Math.sin(t.a) * G.ry[r], depth: Math.sin(t.a) };
    }

    /* the loop: runs only while the hero is on screen */
    var visible = false, raf = 0, last = 0, started = false, scanning = null, cardFor = null;
    function wake() { if (!raf && visible && started && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }
    function frame(now) {
      raf = 0;
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      tilt.x += (tilt.gx - tilt.x) * 0.08; tilt.y += (tilt.gy - tilt.y) * 0.08;
      tools.forEach(function (t) {
        t.a += SPEED[t.d.ring] * dt;
        var o = slot(t);
        if (t.mode === "orbit") { t.x = o.x; t.y = o.y; t.depth = o.depth; }
        else if (t.mode === "free") {
          t.vx += tilt.gx * 900 * dt; t.vy += tilt.gy * 900 * dt;
          var f = Math.pow(0.18, dt);
          t.vx *= f; t.vy *= f;
          t.x += t.vx * dt; t.y += t.vy * dt;
          if (t.x < G.minX) { t.x = G.minX; t.vx = Math.abs(t.vx) * 0.72; }
          if (t.x > G.maxX) { t.x = G.maxX; t.vx = -Math.abs(t.vx) * 0.72; }
          if (t.y < G.minY) { t.y = G.minY; t.vy = Math.abs(t.vy) * 0.72; }
          if (t.y > G.maxY) { t.y = G.maxY; t.vy = -Math.abs(t.vy) * 0.72; }
          var slow = Math.abs(t.vx) + Math.abs(t.vy) < 40;
          if ((slow && now - t.freeAt > 2200) || now - t.freeAt > 6000) { t.mode = "back"; t.rt = now; t.r0 = { x: t.x, y: t.y }; }
          t.depth = 1;
        } else if (t.mode === "back") {
          var p = Math.min(1, (now - t.rt) / 800), e = 1 - Math.pow(1 - p, 3);
          t.x = t.r0.x + (o.x - t.r0.x) * e; t.y = t.r0.y + (o.y - t.r0.y) * e;
          t.depth = p < 0.8 ? 1 : o.depth;
          if (p >= 1) t.mode = "orbit";
        }
      });
      /* thrown marks knock into the others */
      for (var i = 0; i < tools.length; i++) {
        var A = tools[i];
        if (A.mode !== "free") continue;
        for (var j = 0; j < tools.length; j++) {
          if (i === j) continue;
          var B = tools[j], dx = B.x - A.x, dy = B.y - A.y, dist = Math.sqrt(dx * dx + dy * dy) || 0.01, min = SZ * 0.95;
          if (dist >= min) continue;
          var nx = dx / dist, ny = dy / dist, push = min - dist;
          if (B.mode === "free") {
            A.x -= nx * push / 2; A.y -= ny * push / 2; B.x += nx * push / 2; B.y += ny * push / 2;
            var rel = (A.vx - B.vx) * nx + (A.vy - B.vy) * ny;
            if (rel > 0) { A.vx -= rel * nx * 0.9; A.vy -= rel * ny * 0.9; B.vx += rel * nx * 0.9; B.vy += rel * ny * 0.9; }
          } else if (B.mode === "orbit") {
            A.x -= nx * push; A.y -= ny * push;
            var rv = A.vx * nx + A.vy * ny;
            if (rv > 0) { A.vx -= 1.7 * rv * nx; A.vy -= 1.7 * rv * ny; }
            B.el.classList.remove("bump"); void B.el.offsetWidth; B.el.classList.add("bump");
          }
        }
      }
      tools.forEach(function (t) {
        var fr = t.depth > -0.05;
        if (fr !== t.front) { t.front = fr; (fr ? front : back).appendChild(t.el); }
        t.s = t.mode === "drag" ? 1.18 : 0.8 + 0.2 * (t.depth + 1) / 2;
        t.el.style.transform = "translate3d(" + (t.x - half).toFixed(1) + "px," + (t.y - half).toFixed(1) + "px,0) scale(" + t.s.toFixed(3) + ")";
        t.el.style.opacity = t.shown ? (t.front ? 1 : 0.5) : 0;
      });
      if (scanning) drawScan(now);
      if (cardFor) placeCard(cardFor);
      if (visible && !document.hidden) raf = requestAnimationFrame(frame);
    }

    /* the scan itself */
    var CODECH = CODE.replace(/\s+/g, "");
    function runScan() {
      if (scanning) return;
      geom(); buildXray(); buildCells();
      closeCard();
      var pad = 30, cl = G.minX - half - pad, ct = G.minY - half - pad, cw = G.maxX - G.minX + SZ + pad * 2, ch = G.maxY - G.minY + SZ + pad * 2;
      var dpr = Math.min(window.devicePixelRatio || 1, NARROW ? 1.5 : 2);
      pc.width = Math.round(cw * dpr); pc.height = Math.round(ch * dpr);
      pc.style.cssText = "left:" + cl + "px;top:" + ct + "px;width:" + cw + "px;height:" + ch + "px";
      pctx.setTransform(dpr, 0, 0, dpr, -cl * dpr, -ct * dpr);
      var D = NARROW ? 1500 : 1800, t0 = performance.now(), parts = [], k = 0;
      tools.forEach(function (t, ti) {
        t.shown = false; t.el.classList.remove("on"); t.imp.textContent = ""; t.mode = "orbit"; t.landed = false;
        var pts = sample(t), arrive = 0;
        pts.forEach(function (p) {
          var src = cells[(Math.random() * cells.length) | 0] || { x: G.cx, y: G.cy };
          var delay = Math.max(0, (src.y - G.T) / G.H) * D + Math.random() * 140, dur = 800 + Math.random() * 380;
          arrive = Math.max(arrive, delay + dur);
          parts.push({ t: t, ox: p[0], oy: p[1], sx: src.x, sy: src.y, delay: delay, dur: dur, bend: (Math.random() - 0.5) * 120, ch: CODECH.charAt(k++ % CODECH.length) });
        });
        t.arrive = arrive + ti * 12;
      });
      scanning = { t0: t0, D: D, parts: parts, end: t0 + D + 1700 };
      fig.classList.add("xscanning");
      xline.style.cssText = "left:" + G.L + "px;width:" + G.W + "px";
      wake();
    }
    function drawScan(now) {
      var S = scanning, el = now - S.t0, g = G;
      var p = Math.min(1, el / S.D), e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      var ly = g.T + e * g.H;
      xline.style.transform = "translateY(" + ly.toFixed(1) + "px)";
      xline.style.opacity = p < 1 ? 1 : 0;
      var band = NARROW ? 110 : 150;
      xr.style.clipPath = p < 1 ? "inset(" + Math.max(0, ly - band).toFixed(1) + "px 0 " + Math.max(0, g.T + g.H - ly).toFixed(1) + "px 0)" : "inset(100% 0 0 0)";
      pctx.clearRect(g.minX - 200, g.minY - 200, g.maxX - g.minX + 400, g.maxY - g.minY + 400);
      pctx.font = "500 " + (NARROW ? 6 : 7) + 'px "JetBrains Mono", ui-monospace, monospace';
      pctx.textAlign = "center"; pctx.textBaseline = "middle";
      var live = 0;
      for (var i = 0; i < S.parts.length; i++) {
        var q = S.parts[i], t = q.t, lt = (el - q.delay) / q.dur;
        if (lt <= 0) continue;
        var fade = 1;
        if (t.landed) { fade = 1 - (now - t.landedAt) / 260; if (fade <= 0) continue; }
        live++;
        var u = Math.min(1, lt), ee = 1 - Math.pow(1 - u, 3);
        var tx = t.x + q.ox, ty = t.y + q.oy;
        var mx = (q.sx + tx) / 2 + q.bend, my = (q.sy + ty) / 2 - Math.abs(q.bend) * 0.6;
        var x = (1 - ee) * (1 - ee) * q.sx + 2 * (1 - ee) * ee * mx + ee * ee * tx;
        var y = (1 - ee) * (1 - ee) * q.sy + 2 * (1 - ee) * ee * my + ee * ee * ty;
        pctx.globalAlpha = fade * (u < 1 ? 0.95 : 1);
        pctx.fillStyle = u < 0.7 ? "#ff5a3c" : "#ffffff";
        pctx.fillText(q.ch, x, y);
      }
      pctx.globalAlpha = 1;
      tools.forEach(function (t, ti) {
        if (!t.landed && el >= t.arrive) { t.landed = true; t.landedAt = now; land(t, ti); }
      });
      if (now > S.end && !live) {
        scanning = null;
        pctx.setTransform(1, 0, 0, 1, 0, 0); pctx.clearRect(0, 0, pc.width, pc.height);
        fig.classList.remove("xscanning");
      }
    }
    function land(t, ti) {
      t.shown = true;
      t.el.classList.add("on");
      typeImport(t, ti);
    }
    function typeImport(t, ti) {
      var s = t.d.imp, n = 0;
      t.imp.classList.add("on");
      t.imp.classList.toggle("left", t.x > G.cx);
      (function step() {
        if (n > s.length) { setTimeout(function () { t.imp.classList.remove("on"); }, 900 + ti * 30); return; }
        t.imp.textContent = s.slice(0, n++);
        setTimeout(step, 14);
      })();
    }

    /* cards */
    function placeCard(t) {
      var r = t.el.getBoundingClientRect(), cw = card.offsetWidth, chh = card.offsetHeight, vw = window.innerWidth, vh = window.innerHeight;
      var x, y = r.top - 8;
      if (r.right + 12 + cw <= vw - 10) x = r.right + 12;
      else if (r.left - 12 - cw >= 10) x = r.left - cw - 12;
      else { x = Math.max(10, Math.min(vw - cw - 10, r.left + r.width / 2 - cw / 2)); y = r.bottom + 10; if (y + chh > vh - 90) y = r.top - chh - 10; }
      y = Math.max(10, Math.min(vh - chh - 10, y));
      card.style.transform = "translate3d(" + x.toFixed(0) + "px," + y.toFixed(0) + "px,0)";
    }
    function openCard(t) {
      var d = t.d;
      var used = d.used.length ? d.used.map(function (u) { return "<b>" + u + "</b>"; }).join(" · ") : '<span class="ph">[the project you used it in]</span>';
      card.innerHTML = '<p class="tcard__h"><span class="tcard__ic">' + toolIcon(d) + "</span><b>" + d.name + '</b><span class="tcard__r">' + RINGS[d.ring] + "</span></p>" +
        '<code class="tcard__imp"></code>' +
        '<dl><div><dt>Used in</dt><dd>' + used + '</dd></div><div><dt>Using it since</dt><dd><span class="ph">[year]</span></dd></div></dl>';
      card.style.setProperty("--c", "#" + d.hex);
      cardFor = t;
      placeCard(t);
      card.classList.add("on");
      scramble(card.querySelector(".tcard__imp"), d.imp, 380);
      tools.forEach(function (o) { o.el.classList.toggle("is-sel", o === t); });
      wake();
    }
    function closeCard() {
      if (!cardFor) return;
      cardFor = null;
      card.classList.remove("on");
      tools.forEach(function (o) { o.el.classList.remove("is-sel"); });
    }
    document.addEventListener("pointerdown", function (e) { if (cardFor && !e.target.closest(".tool, .tcard")) closeCard(); }, { passive: true });
    window.addEventListener("scroll", function () { if (cardFor && !visible) closeCard(); }, { passive: true });

    /* drag and throw */
    tools.forEach(function (t) {
      var down = null;
      t.el.addEventListener("pointerdown", function (e) {
        if (!t.shown) return;
        e.preventDefault();
        down = { x: e.clientX, y: e.clientY, moved: false, id: e.pointerId };
        try { t.el.setPointerCapture(e.pointerId); } catch (err) { /* older browsers */ }
        t.hist = [[performance.now(), e.clientX, e.clientY]];
      });
      t.el.addEventListener("pointermove", function (e) {
        if (!down || e.pointerId !== down.id) return;
        if (!down.moved && Math.abs(e.clientX - down.x) + Math.abs(e.clientY - down.y) > 5) {
          down.moved = true; t.mode = "drag"; closeCard(); t.el.classList.add("is-drag"); buzz(6);
        }
        if (!down.moved) return;
        var fr = fig.getBoundingClientRect();
        t.x = Math.max(G.minX, Math.min(G.maxX, e.clientX - fr.left));
        t.y = Math.max(G.minY, Math.min(G.maxY, e.clientY - fr.top));
        t.depth = 1;
        t.hist.push([performance.now(), e.clientX, e.clientY]);
        if (t.hist.length > 5) t.hist.shift();
        wake();
      });
      function up(e) {
        if (!down || e.pointerId !== down.id) return;
        var moved = down.moved;
        down = null;
        t.el.classList.remove("is-drag");
        if (!moved) { if (cardFor === t) closeCard(); else openCard(t); return; }
        var h = t.hist, a = h[0], b = h[h.length - 1], dtt = Math.max(16, b[0] - a[0]) / 1000;
        t.vx = Math.max(-2600, Math.min(2600, (b[1] - a[1]) / dtt));
        t.vy = Math.max(-2600, Math.min(2600, (b[2] - a[2]) / dtt));
        t.mode = "free"; t.freeAt = performance.now();
        buzz(10);
        wake();
      }
      t.el.addEventListener("pointerup", up);
      t.el.addEventListener("pointercancel", up);
      if (FINE) {
        t.el.addEventListener("pointerenter", function () { if (t.shown && t.mode === "orbit" && !down) openCard(t); });
        t.el.addEventListener("pointerleave", function () { if (cardFor === t && !down) closeCard(); });
      }
    });

    /* phone tilt moves the rings, and pulls thrown marks downhill */
    function onTilt(e) {
      if (e.gamma == null) return;
      tilt.gx = Math.max(-1, Math.min(1, e.gamma / 30));
      tilt.gy = Math.max(-1, Math.min(1, ((e.beta || 0) - 40) / 30));
    }
    if (COARSE && window.DeviceOrientationEvent) {
      var DOE = window.DeviceOrientationEvent;
      if (typeof DOE.requestPermission === "function") {
        var tb = mk("button", "scanctl__b scanctl__tilt", '<span aria-hidden="true">&#8634;</span> Tilt to move');
        tb.type = "button";
        ctl.appendChild(tb);
        tb.addEventListener("click", function () {
          DOE.requestPermission().then(function (s) {
            if (s === "granted") { window.addEventListener("deviceorientation", onTilt); tb.remove(); }
            else tb.textContent = "Tilt is off";
          }, function () { tb.textContent = "Tilt is off"; });
        });
      } else {
        window.addEventListener("deviceorientation", onTilt);
      }
    }

    run.addEventListener("click", function () { buzz(8); runScan(); });

    /* start once the photo has been rendered, and only run while the hero is on screen */
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (!visible) closeCard(); wake(); }, { threshold: 0 }).observe(hero);
    document.addEventListener("visibilitychange", wake);
    var rz;
    window.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(function () { if (started) { geom(); buildXray(); } }, 160); });
    var poll = window.setInterval(function () {
      if (!fig.classList.contains("decoded") || !img.offsetWidth) return;
      window.clearInterval(poll);
      geom();
      started = true;
      fig.classList.add("has-tools");
      setTimeout(runScan, 650);
    }, 250);
  }

  /* Further down: the marks fly into the stack panel as it resolves */
  function initToolLanding() {
    var TL = window.TOOLS, stack = document.querySelector(".stack");
    if (!TL || !stack || !stack.querySelector(".dep")) return;
    var byName = {};
    TL.forEach(function (t) { byName[t.name.toLowerCase()] = t; });
    var deps = [];
    Array.prototype.forEach.call(stack.querySelectorAll(".dep"), function (d) {
      var t = byName[d.textContent.trim().toLowerCase()];
      if (!t) return;
      var ic = mk("i", "dep__ic", toolIcon(t));
      ic.setAttribute("aria-hidden", "true");
      ic.style.setProperty("--c", "#" + t.hex);
      d.insertBefore(ic, d.firstChild);
      deps.push(ic);
    });
    var ran = false;
    onView(stack, function (v) {
      if (!v || ran) return;
      ran = true;
      if (LITE) { deps.forEach(function (ic, i) { setTimeout(function () { ic.classList.add("on"); }, i * 45); }); return; }
      deps.forEach(function (ic, i) {
        var r = ic.getBoundingClientRect();
        if (!document.body.animate) { ic.classList.add("on"); return; }
        var g = mk("span", "ghost", ic.innerHTML);
        g.setAttribute("aria-hidden", "true");
        g.style.setProperty("--c", ic.style.getPropertyValue("--c"));
        document.body.appendChild(g);
        var sx = window.innerWidth * (0.15 + Math.random() * 0.7), sy = -60, tx = r.left + r.width / 2, ty = r.top + r.height / 2;
        var mx = (sx + tx) / 2 + (Math.random() - 0.5) * 180, my = Math.min(sy, ty) + (ty - sy) * 0.35;
        var a = g.animate([
          { transform: "translate(" + sx + "px," + sy + "px) rotate(-160deg) scale(1.6)", opacity: 0 },
          { transform: "translate(" + mx + "px," + my + "px) rotate(-40deg) scale(1.3)", opacity: 1, offset: 0.55 },
          { transform: "translate(" + tx + "px," + ty + "px) rotate(0deg) scale(1)", opacity: 1 }
        ], { duration: 760, delay: 280 + i * 95, easing: "cubic-bezier(.22,.9,.3,1)", fill: "both" });
        a.onfinish = function () { g.remove(); ic.classList.add("on"); };
        a.oncancel = a.onfinish;
      });
    }, { threshold: 0.45 });
  }

  /* phones and touch screens get the light cut: no tool flights, no pinned
     architecture scene, a shorter rack and thinner letters. The creative parts stay. */
  var LITE = window.matchMedia("(max-width: 900px), (pointer: coarse)").matches;
  /* phones up to 760px wide: no pinned scenes at all, everything reads as a plain page */
  var PHONE = !!(window.matchMedia && window.matchMedia("(max-width: 760px)").matches);
  function initPart5() {
    if (!LITE) initToolScan();
    initToolLanding();
  }

  /* ══════════════════════════════════════════════════════════════
     PART 6: the system builds itself as you scroll, and an Inspect mode
     that opens the page the way DevTools would.
     ══════════════════════════════════════════════════════════════ */
  var SVGNS = "http://www.w3.org/2000/svg";
  function sv(tag, attrs, parent) {
    var n = document.createElementNS(SVGNS, tag);
    for (var k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k)) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  /* four slabs, bottom to top; the top face is drawn in its own square space and
     sheared into isometric with one matrix, so the labels lie flat on the slab */
  var ARCH = [
    { k: "DATA", name: "PostgreSQL", y: 404, detail: "tables" },
    { k: "CACHE", name: "Redis", y: 310, detail: "keys" },
    { k: "API", name: "NestJS", y: 216, detail: "modules" },
    { k: "CLIENT", name: "Mobile + web", y: 122, detail: "apps" }
  ];
  var ARCH_A = 180, ARCH_B = 90, ARCH_T = 22, ARCH_CX = 280;
  var archLayers = [];
  function buildArch() {
    var svg = document.querySelector(".arch__svg");
    if (!svg) return;
    var g = svg.querySelector(".arch__layers");
    if (!svg.querySelector(".arch__tags")) sv("g", { "class": "arch__tags" }, svg);
    ARCH.forEach(function (L, i) {
      var a = ARCH_A, b = ARCH_B, t = ARCH_T, cx = ARCH_CX, y = L.y;
      var grp = sv("g", { "class": "arch__l", "data-i": i }, g);
      var inner = sv("g", { "class": "arch__li" }, grp);
      sv("polygon", { "class": "arch__side", fill: "url(#archL)", points: [cx - a, y, cx, y + b, cx, y + b + t, cx - a, y + t].join(" ") }, inner);
      sv("polygon", { "class": "arch__side", fill: "url(#archR)", points: [cx, y + b, cx + a, y, cx + a, y + t, cx, y + b + t].join(" ") }, inner);
      sv("polygon", { "class": "arch__top", points: [cx, y - b, cx + a, y, cx, y + b, cx - a, y].join(" ") }, inner);
      sv("polyline", { "class": "arch__edge", points: [cx - a, y, cx, y + b, cx + a, y].join(" ") }, inner);
      var face = sv("g", { "class": "arch__face", transform: "matrix(1,0.5,-1,0.5," + cx + "," + y + ")" }, inner);
      /* local square: u, v from -90 to 90 */
      if (L.detail === "tables") {
        [[-70, 18], [-12, 18], [46, 18]].forEach(function (p, j) {
          sv("rect", { x: p[0], y: p[1], width: 44, height: 52, rx: 2, "class": "arch__d" }, face);
          for (var q = 1; q < 4; q++) sv("line", { x1: p[0], x2: p[0] + 44, y1: p[1] + q * 13, y2: p[1] + q * 13, "class": "arch__dl" }, face);
          if (j < 2) sv("line", { x1: p[0] + 44, x2: p[0] + 58, y1: p[1] + 20, y2: p[1] + 20, "class": "arch__dl arch__rel" }, face);
        });
      } else if (L.detail === "keys") {
        for (var r = 0; r < 2; r++) for (var c = 0; c < 6; c++) sv("rect", { x: -70 + c * 24, y: 22 + r * 24, width: 18, height: 18, rx: 2, "class": "arch__d arch__key" }, face);
      } else if (L.detail === "modules") {
        ["auth", "bookings", "payments"].forEach(function (m, j) {
          sv("rect", { x: -72 + j * 50, y: 20, width: 44, height: 44, rx: 3, "class": "arch__d arch__mod" }, face);
          var tx = sv("text", { x: -50 + j * 50, y: 46, "class": "arch__mt", "text-anchor": "middle" }, face);
          tx.textContent = m;
        });
      } else {
        sv("rect", { x: -66, y: 14, width: 30, height: 56, rx: 6, "class": "arch__d" }, face);
        sv("rect", { x: -26, y: 14, width: 92, height: 56, rx: 3, "class": "arch__d" }, face);
        sv("line", { x1: -26, x2: 66, y1: 24, y2: 24, "class": "arch__dl" }, face);
      }
      var k = sv("text", { x: -72, y: -36, "class": "arch__k" }, face);
      k.textContent = L.k;
      var n = sv("text", { x: -72, y: -12, "class": "arch__nm" }, face);
      n.textContent = L.name;
      archLayers.push(grp);
      /* the still picture names each slab in plain, level text beside its right corner */
      var tag = sv("g", { "class": "arch__side-l", transform: "translate(" + (cx + a + 12) + "," + y + ")" }, svg.querySelector(".arch__tags") || g);
      sv("line", { x1: -10, x2: -2, y1: 0, y2: 0, "class": "arch__lead" }, tag);
      var tk = sv("text", { x: 2, y: -6, "class": "arch__sk" }, tag);
      tk.textContent = L.k;
      var tn = sv("text", { x: 2, y: 16, "class": "arch__sn" }, tag);
      tn.textContent = L.name;
    });
    /* pipes between the slabs; the requests travel on them */
    var pipes = svg.querySelector(".arch__pipes");
    [-46, 0, 46].forEach(function (dx) {
      sv("line", { x1: ARCH_CX + dx, x2: ARCH_CX + dx, y1: ARCH[3].y + 6, y2: ARCH[0].y + 6, "class": "arch__pipe" }, pipes);
    });
    /* the finished state, for reduced motion; the scroll version starts from empty instead */
    Array.prototype.forEach.call(document.querySelectorAll(".arch__up i"), function (i) { i.classList.add("ok"); });
    var now = document.querySelector(".arch__now"), cnt = document.querySelector(".arch__cnt");
    if (now) now.textContent = "All four layers";
    if (cnt) cnt.textContent = "4 / 4";
  }

  function initArch() {
    var sec = document.getElementById("arch");
    if (!sec || !archLayers.length) return;
    var steps = sec.querySelectorAll(".arch__steps li");
    var svcs = sec.querySelectorAll(".arch__up i");
    var now = sec.querySelector(".arch__now"), cnt = sec.querySelector(".arch__cnt");
    var pk = sec.querySelector(".arch__pk");
    var stage = -1, landed = [false, false, false, false], live = false, visible = false, raf = 0;
    sec.classList.add("is-scrolly");
    Array.prototype.forEach.call(svcs, function (i) { i.classList.remove("ok"); });
    function seg(p, a, b) { return Math.max(0, Math.min(1, (p - a) / (b - a))); }
    function out3(x) { return 1 - Math.pow(1 - x, 3); }
    function frame() {
      raf = 0;
      var r = sec.getBoundingClientRect(), vh = window.innerHeight || 1;
      var span = Math.max(1, r.height - vh), p = Math.max(0, Math.min(1, -r.top / span));
      archLayers.forEach(function (grp, i) {
        var s = 0.04 + i * 0.16, k = out3(seg(p, s, s + 0.12));
        var inner = grp.firstChild;
        inner.style.transform = "translate(0px," + ((1 - k) * -70).toFixed(1) + "px)";
        inner.style.opacity = (k < 0.02 ? 0 : Math.min(1, k * 1.6)).toFixed(3);
        var on = k > 0.98;
        if (on !== landed[i]) {
          landed[i] = on;
          grp.classList.toggle("is-in", on);
          if (svcs[i]) svcs[i].classList.toggle("ok", on);
          if (on && COARSE) buzz(5);
        }
      });
      var st = p >= 0.72 ? 4 : Math.max(0, Math.min(3, Math.floor((p - 0.04) / 0.16)));
      if (st !== stage) {
        stage = st;
        Array.prototype.forEach.call(steps, function (li, i) { li.classList.toggle("is-on", i === st); li.classList.toggle("is-done", i < st); });
        var title = steps[st] ? steps[st].querySelector("b").textContent : "";
        now.textContent = title;
        cnt.textContent = st >= 4 ? "live" : (st + 1) + " / 4";
        sec.classList.toggle("is-live", st >= 4);
      }
      var shouldLive = st >= 4 && visible;
      if (shouldLive !== live) { live = shouldLive; if (live) startPackets(); }
    }
    function ask() { if (!raf) raf = requestAnimationFrame(frame); }
    onView(sec, function (v) {
      visible = v;
      if (v) { window.addEventListener("scroll", ask, { passive: true }); ask(); }
      else { window.removeEventListener("scroll", ask); live = false; }
    }, { threshold: 0 });
    window.addEventListener("resize", ask, { passive: true });
    frame();

    /* requests: down from the apps, a hit at the cache or a trip to the database, then back up */
    var FLOWS = [
      { dx: -46, to: 1, label: "GET /bookings", back: "cache hit" },
      { dx: 0, to: 0, label: "POST /bookings", back: "201" },
      { dx: 46, to: 2, label: "socket", back: "chat.message", up: true },
      { dx: -46, to: 0, label: "GET /wallet", back: "200" },
      { dx: 46, to: 1, label: "GET /offices", back: "cache hit" }
    ];
    var fi = 0, timer = 0;
    function flash(i) {
      var grp = archLayers[i];
      if (!grp) return;
      grp.classList.remove("hit"); void grp.getBoundingClientRect(); grp.classList.add("hit");
    }
    function startPackets() {
      if (timer) return;
      (function next() {
        if (!live) { timer = 0; return; }
        send(FLOWS[fi++ % FLOWS.length]);
        timer = setTimeout(next, NARROW ? 900 : 650);
      })();
    }
    function send(f) {
      var x = ARCH_CX + f.dx, yTop = ARCH[3].y + 6, yEnd = ARCH[f.to].y + 6;
      var dot = sv("circle", { cx: x, cy: f.up ? yEnd : yTop, r: 4.5, "class": "arch__dot" + (f.up ? " is-push" : "") }, pk);
      var tag = sv("text", { x: x + 10, y: (f.up ? yEnd : yTop) + 4, "class": "arch__tag" }, pk);
      tag.textContent = f.label;
      var a = f.up ? yEnd : yTop, b = f.up ? yTop : yEnd;
      var dur = 700 + Math.abs(b - a) * 1.6, t0 = 0, back = false;
      function step(ts) {
        if (!t0) t0 = ts;
        var k = Math.min(1, (ts - t0) / dur), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        var y = a + (b - a) * e;
        dot.setAttribute("cy", y.toFixed(1)); tag.setAttribute("y", (y + 4).toFixed(1));
        /* light each slab the request passes */
        ARCH.forEach(function (L, i) { if (Math.abs(y - (L.y + 6)) < 4 && !dot["_h" + i]) { dot["_h" + i] = 1; flash(i); } });
        if (k < 1) { requestAnimationFrame(step); return; }
        if (!back && !f.up) {
          back = true; a = b; b = yTop; t0 = 0; dur *= 0.8;
          tag.textContent = f.back; dot.setAttribute("class", "arch__dot is-back");
          ARCH.forEach(function (L, i) { dot["_h" + i] = 0; });
          requestAnimationFrame(step); return;
        }
        if (f.up) { tag.textContent = f.back; flash(3); }
        dot.setAttribute("class", dot.getAttribute("class") + " is-gone");
        setTimeout(function () { if (dot.parentNode) dot.parentNode.removeChild(dot); if (tag.parentNode) tag.parentNode.removeChild(tag); }, 400);
      }
      requestAnimationFrame(step);
    }
  }

  /* ── Inspect mode: the page as DevTools sees it ──
     Works with or without motion. Everything it shows is read from the page itself. */
  var inspectToggle = null;
  function initInspect() {
    var root = document.documentElement, on = false;
    var nav = document.querySelector(".nav"), cta = document.querySelector(".nav__cta");
    var btn = document.createElement("button");
    btn.type = "button"; btn.className = "nav__insp"; btn.setAttribute("aria-pressed", "false");
    btn.setAttribute("aria-label", "Inspect mode");
    btn.title = "Inspect mode (i)";
    btn.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 3h9v2H5v7H3zM8 8l9 3.5-3.6 1.4L12 16.5z"/></svg><span>Inspect</span>';
    if (nav) nav.insertBefore(btn, cta || null);

    var layer = document.createElement("div");
    layer.className = "insp"; layer.setAttribute("aria-hidden", "true");
    layer.innerHTML = '<div class="insp__boxes"></div><div class="insp__sel"><i class="insp__mg"></i><i class="insp__pd"></i><i class="insp__ct"></i></div><div class="insp__tip"></div><div class="insp__vp"></div>';
    document.body.appendChild(layer);
    var boxes = layer.querySelector(".insp__boxes"), sel = layer.querySelector(".insp__sel"), tip = layer.querySelector(".insp__tip"), vp = layer.querySelector(".insp__vp");
    var mg = sel.querySelector(".insp__mg"), pd = sel.querySelector(".insp__pd"), ct = sel.querySelector(".insp__ct");

    var panel = document.createElement("section");
    panel.className = "dt"; panel.hidden = true; panel.setAttribute("aria-label", "Inspector");
    panel.innerHTML = '<div class="dt__bar"><span class="dt__grip" aria-hidden="true"></span><div class="dt__tabs" role="tablist">' +
      '<button type="button" role="tab" aria-selected="true" data-tab="el">Elements</button><button type="button" role="tab" aria-selected="false" data-tab="net">Network</button><button type="button" role="tab" aria-selected="false" data-tab="perf">Performance</button></div>' +
      '<button type="button" class="dt__x" aria-label="Close inspect mode">×</button></div>' +
      '<div class="dt__body"><div class="dt__pane" data-pane="el"></div><div class="dt__pane" data-pane="net" hidden></div><div class="dt__pane" data-pane="perf" hidden></div></div>';
    document.body.appendChild(panel);
    var paneEl = panel.querySelector('[data-pane="el"]'), paneNet = panel.querySelector('[data-pane="net"]'), panePerf = panel.querySelector('[data-pane="perf"]');

    function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
    function own(el) { return !el || el.closest(".insp, .dt, .nav__insp, .dock, .hud, .tty, .toolfx, .intro"); }
    function name(el) {
      var n = el.tagName.toLowerCase();
      if (el.id) n += "#" + el.id;
      var c = typeof el.className === "string" ? el.className.trim().split(/\s+/).filter(function (x) { return x && !/^(r|in|is-|on$|anim)/.test(x); })[0] : "";
      if (c) n += "." + c;
      return n;
    }
    /* what gets an outline: the page's sections, their blocks, and the parts inside them */
    var LEVELS = [
      "body > header, body > section, body > footer, main > section, .sec",
      ".sec > *, .case__head, .index li, .traj__list > li, .stack, .crow li, .arch__fig, .arch__copy",
      "h2, figure, pre, canvas, svg.arch__svg, .btn, img"
    ];
    var cands = [];
    function collect() {
      cands = [];
      var seen = [];
      LEVELS.forEach(function (q, lv) {
        Array.prototype.forEach.call(document.querySelectorAll(q), function (el) {
          if (seen.indexOf(el) >= 0 || own(el)) return;
          seen.push(el); cands.push({ el: el, lv: lv });
        });
      });
    }
    var pool = [], MAX = NARROW ? 34 : 70, fresh = true;
    function box(i) {
      if (!pool[i]) { var d = document.createElement("div"); d.innerHTML = "<b></b>"; boxes.appendChild(d); pool[i] = d; }
      return pool[i];
    }
    var ticking = false;
    function paint() {
      ticking = false;
      if (!on) return;
      var vw = window.innerWidth, vh = window.innerHeight, n = 0;
      for (var j = 0; j < cands.length && n < MAX; j++) {
        var c = cands[j], r = c.el.getBoundingClientRect();
        if (r.width < 6 || r.height < 6 || r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw) continue;
        var d = box(n), w = Math.round(r.width), h = Math.round(r.height);
        d.className = "insp__b lv" + c.lv + (fresh && !REDUCE ? " in" : "");
        if (fresh) d.style.animationDelay = (n * 18) + "ms";
        d.style.transform = "translate(" + Math.round(r.left) + "px," + Math.round(r.top) + "px)";
        d.style.width = w + "px"; d.style.height = h + "px";
        var label = name(c.el) + "  " + w + " × " + h;
        if (d._l !== label) { d._l = label; d.firstChild.textContent = label; }
        d.hidden = false; n++;
      }
      for (var k = n; k < pool.length; k++) pool[k].hidden = true;
      fresh = false;
      if (picked) place(picked, true);
    }
    function ask() { if (!ticking) { ticking = true; requestAnimationFrame(paint); } }

    /* the box model of one element: margin, padding, content, in DevTools' colours */
    var picked = null, hover = null;
    function px(v) { return parseFloat(v) || 0; }
    function place(el, withTip) {
      var r = el.getBoundingClientRect(), cs = window.getComputedStyle(el);
      var m = [px(cs.marginTop), px(cs.marginRight), px(cs.marginBottom), px(cs.marginLeft)];
      var p = [px(cs.paddingTop), px(cs.paddingRight), px(cs.paddingBottom), px(cs.paddingLeft)];
      var b = [px(cs.borderTopWidth), px(cs.borderRightWidth), px(cs.borderBottomWidth), px(cs.borderLeftWidth)];
      function set(n, x, y, w, h) { n.style.transform = "translate(" + x + "px," + y + "px)"; n.style.width = Math.max(0, w) + "px"; n.style.height = Math.max(0, h) + "px"; }
      set(mg, r.left - m[3], r.top - m[0], r.width + m[1] + m[3], r.height + m[0] + m[2]);
      set(pd, r.left + b[3], r.top + b[0], r.width - b[1] - b[3], r.height - b[0] - b[2]);
      set(ct, r.left + b[3] + p[3], r.top + b[0] + p[0], r.width - b[1] - b[3] - p[1] - p[3], r.height - b[0] - b[2] - p[0] - p[2]);
      sel.hidden = false;
      if (!withTip) return;
      var font = (cs.fontFamily || "").split(",")[0].replace(/["']/g, "").replace(/Local$/, "");
      tip.innerHTML = '<b>' + esc(name(el)) + '</b> <span>' + Math.round(r.width) + " × " + Math.round(r.height) + '</span><br><i style="background:' + esc(cs.color) + '"></i>' + esc(cs.color) + " · " + esc(font) + " " + esc(cs.fontSize);
      tip.hidden = false;
      var tw = tip.offsetWidth || 220, th = tip.offsetHeight || 40;
      var tx = Math.max(6, Math.min(window.innerWidth - tw - 6, r.left));
      var ty = r.top - th - 8 < 6 ? Math.min(window.innerHeight - th - 6, r.bottom + 8) : r.top - th - 8;
      tip.style.transform = "translate(" + Math.round(tx) + "px," + Math.round(ty) + "px)";
    }
    function chain(el) {
      var list = [];
      for (var n = el; n && n.nodeType === 1; n = n.parentElement) list.unshift(n);
      return list;
    }
    var PROPS = ["display", "position", "width", "height", "margin", "padding", "font-family", "font-size", "line-height", "color", "background-color", "border-radius", "transform"];
    function showEl(el) {
      if (!el) { paneEl.innerHTML = '<p class="dt__hint">' + (FINE ? "Hover anything on the page, then click it to look inside." : "Tap anything on the page to look inside.") + "</p>"; return; }
      var cs = window.getComputedStyle(el), r = el.getBoundingClientRect();
      var crumbs = chain(el).map(function (n, i, a) { return '<button type="button" data-up="' + (a.length - 1 - i) + '"' + (n === el ? ' class="is-cur"' : "") + ">" + esc(name(n)) + "</button>"; }).join('<span aria-hidden="true">›</span>');
      var attrs = Array.prototype.map.call(el.attributes, function (a) {
        if (a.name === "style") return "";
        var v = a.value.length > 40 ? a.value.slice(0, 40) + "…" : a.value;
        return ' <span class="dt__an">' + esc(a.name) + '</span>=<span class="dt__av">"' + esc(v) + '"</span>';
      }).join("");
      var tag = el.tagName.toLowerCase(), kids = el.children.length;
      var rows = PROPS.map(function (k) {
        var v = k === "width" ? Math.round(r.width) + "px" : k === "height" ? Math.round(r.height) + "px" : cs.getPropertyValue(k);
        if (k === "font-family") v = (v || "").split(",")[0].replace(/["']/g, "");
        if (!v) return "";
        var sw = /color/.test(k) ? '<i class="dt__sw" style="background:' + esc(v) + '"></i>' : "";
        return "<tr><th>" + k + "</th><td>" + sw + esc(v) + "</td></tr>";
      }).join("");
      paneEl.innerHTML = '<nav class="dt__crumbs" aria-label="Element path">' + crumbs + "</nav>" +
        '<div class="dt__grid"><pre class="dt__dom"><span class="dt__tg">&lt;' + tag + "</span>" + attrs + '<span class="dt__tg">&gt;</span>\n  ' +
        (kids ? '<span class="dt__dim">' + kids + " child element" + (kids > 1 ? "s" : "") + "</span>" : '<span class="dt__dim">' + esc((el.textContent || "").trim().slice(0, 60)) + "</span>") +
        '\n<span class="dt__tg">&lt;/' + tag + '&gt;</span></pre><table class="dt__css"><caption>Computed</caption>' + rows + "</table></div>";
    }
    paneEl.addEventListener("click", function (e) {
      var b = e.target.closest("[data-up]");
      if (!b || !picked) return;
      var el = picked;
      for (var i = +b.getAttribute("data-up"); i > 0 && el.parentElement; i--) el = el.parentElement;
      pick(el);
    });
    function pick(el) { picked = el; place(el, true); showEl(el); tab("el"); }

    function fmtB(n) { return n >= 1048576 ? (n / 1048576).toFixed(1) + " MB" : n >= 1024 ? Math.round(n / 1024) + " kB" : n ? n + " B" : "—"; }
    function showNet() {
      var P = window.performance, list = P && P.getEntriesByType ? P.getEntriesByType("resource") : [];
      var navE = P && P.getEntriesByType ? P.getEntriesByType("navigation")[0] : null;
      var all = (navE ? [navE] : []).concat(list);
      if (!all.length) { paneNet.innerHTML = '<p class="dt__hint">This browser does not share its network timings with the page.</p>'; return; }
      var end = all.reduce(function (m, e) { return Math.max(m, e.responseEnd || e.duration || 0); }, 1), total = 0;
      var rows = all.slice(0, 40).map(function (e) {
        var nm = (e.name || "").split("?")[0].split("/").pop() || "index.html", size = e.transferSize || e.encodedBodySize || 0;
        total += size;
        var l = (e.startTime / end * 100).toFixed(1), w = Math.max(0.8, (e.duration / end * 100)).toFixed(1);
        return "<tr><td>" + esc(nm.slice(0, 34)) + "</td><td>" + esc(e.initiatorType || "document") + "</td><td>" + fmtB(size) + "</td><td>" + Math.round(e.duration) + ' ms</td><td class="dt__wf"><i style="left:' + l + "%;width:" + w + '%"></i></td></tr>';
      }).join("");
      paneNet.innerHTML = '<table class="dt__net"><thead><tr><th>Name</th><th>Type</th><th>Size</th><th>Time</th><th>Waterfall</th></tr></thead><tbody>' + rows + "</tbody></table>" +
        '<p class="dt__sum">' + all.length + " requests · " + fmtB(total) + " transferred · finished in " + Math.round(end) + " ms. Read from this browser's own timings just now.</p>";
    }
    var fpsRaf = 0, frames = 0, fpsT = 0;
    function showPerf() {
      var P = window.performance, nv = P && P.getEntriesByType ? P.getEntriesByType("navigation")[0] : null;
      var paints = P && P.getEntriesByType ? P.getEntriesByType("paint") : [];
      var fcp = paints.filter(function (p) { return p.name === "first-contentful-paint"; })[0];
      function cell(k, v) { return '<div class="dt__m"><span>' + k + "</span><b>" + v + "</b></div>"; }
      panePerf.innerHTML = '<div class="dt__ms">' +
        cell("First byte", nv ? Math.round(nv.responseStart) + " ms" : "—") +
        cell("First paint", fcp ? Math.round(fcp.startTime) + " ms" : "—") +
        cell("DOM ready", nv ? Math.round(nv.domContentLoadedEventEnd) + " ms" : "—") +
        cell("Load", nv && nv.loadEventEnd ? Math.round(nv.loadEventEnd) + " ms" : "—") +
        cell("DOM nodes", document.getElementsByTagName("*").length) +
        cell("Frame rate", '<span class="dt__fps">…</span>') + "</div>" +
        '<p class="dt__sum">Measured in this browser, on this visit. The frame rate is live while this tab is open.</p>';
      var out = panePerf.querySelector(".dt__fps");
      frames = 0; fpsT = 0;
      cancelAnimationFrame(fpsRaf);
      (function loop(ts) {
        if (!on || cur !== "perf") return;
        if (!fpsT) fpsT = ts;
        frames++;
        if (ts - fpsT >= 1000) { out.textContent = Math.round(frames * 1000 / (ts - fpsT)) + " fps"; frames = 0; fpsT = ts; }
        fpsRaf = requestAnimationFrame(loop);
      })(0);
    }
    var cur = "el";
    function tab(t) {
      cur = t;
      Array.prototype.forEach.call(panel.querySelectorAll("[role=tab]"), function (b) { b.setAttribute("aria-selected", b.getAttribute("data-tab") === t ? "true" : "false"); });
      Array.prototype.forEach.call(panel.querySelectorAll(".dt__pane"), function (p) { p.hidden = p.getAttribute("data-pane") !== t; });
      if (t === "net") showNet();
      if (t === "perf") showPerf();
    }
    panel.querySelector(".dt__tabs").addEventListener("click", function (e) { var b = e.target.closest("[data-tab]"); if (b) { tab(b.getAttribute("data-tab")); buzz(4); } });
    panel.querySelector(".dt__x").addEventListener("click", function () { set(false); });

    function onMove(e) {
      if (e.pointerType && e.pointerType !== "mouse") return;
      var el = document.elementFromPoint(e.clientX, e.clientY);
      if (!el || own(el) || el === document.documentElement || el === document.body) { if (!picked) { sel.hidden = true; tip.hidden = true; } return; }
      if (el === hover) return;
      hover = el;
      if (!picked) place(el, true);
    }
    function onPick(e) {
      var el = e.target;
      if (!el || el.nodeType !== 1 || own(el)) return;
      e.preventDefault(); e.stopPropagation();
      buzz(6);
      pick(el);
    }
    var vpT = 0;
    function showVp() {
      vp.textContent = window.innerWidth + " × " + window.innerHeight;
      vp.classList.add("on"); clearTimeout(vpT);
      vpT = setTimeout(function () { vp.classList.remove("on"); }, 1400);
    }
    function onResize() { collect(); ask(); showVp(); }
    function set(v) {
      if (v === on) return;
      on = v;
      root.classList.toggle("inspect", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      if (on) {
        collect(); fresh = true; picked = null; hover = null;
        sel.hidden = true; tip.hidden = true;
        panel.hidden = false; showEl(null); tab("el");
        requestAnimationFrame(function () { panel.classList.add("on"); });
        paint(); showVp();
        window.addEventListener("scroll", ask, { passive: true });
        window.addEventListener("resize", onResize, { passive: true });
        document.addEventListener("pointermove", onMove, { passive: true });
        document.addEventListener("click", onPick, true);
        buzz(10);
      } else {
        panel.classList.remove("on");
        setTimeout(function () { if (!on) panel.hidden = true; }, REDUCE ? 0 : 260);
        window.removeEventListener("scroll", ask);
        window.removeEventListener("resize", onResize);
        document.removeEventListener("pointermove", onMove);
        document.removeEventListener("click", onPick, true);
        cancelAnimationFrame(fpsRaf);
        pool.forEach(function (d) { d.hidden = true; });
        sel.hidden = true; tip.hidden = true; picked = null;
      }
    }
    inspectToggle = function (v) { set(typeof v === "boolean" ? v : !on); };
    btn.addEventListener("click", function () { inspectToggle(); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && on) { if (picked) { picked = null; sel.hidden = true; tip.hidden = true; showEl(null); } else set(false); return; }
      if ((e.key !== "i" && e.key !== "I") || e.ctrlKey || e.metaKey || e.altKey) return;
      var t = e.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      var tty = document.querySelector(".tty");
      if (tty && !tty.hidden) return;
      inspectToggle();
    });
    /* the route sheet on phones gets its own way in */
    var term = document.querySelector(".dock__term");
    if (term) {
      var ib = document.createElement("button");
      ib.type = "button"; ib.className = "dock__term dock__insp";
      ib.innerHTML = '<span aria-hidden="true">⬚</span> Inspect this page';
      term.parentNode.insertBefore(ib, term.nextSibling);
      ib.addEventListener("click", function () {
        var bar = document.querySelector(".dock__bar");
        if (bar && bar.getAttribute("aria-expanded") === "true") bar.click();
        setTimeout(function () { inspectToggle(true); }, REDUCE ? 0 : 260);
      });
    }
  }

  /* ══════════════════════════════════════════════════════════════
     PART 7 (v6): each case's key decision runs in front of you, the visit
     is kept as a trace, and the work index opens a case like a portal.
     ══════════════════════════════════════════════════════════════ */
  var RUN_STOP = { stop: true };
  function rn(tag, a, p, txt) {
    var n = document.createElementNS(SVGNS, tag);
    for (var k in a) if (Object.prototype.hasOwnProperty.call(a, k)) n.setAttribute(k, a[k]);
    if (txt != null) n.textContent = txt;
    if (p) p.appendChild(n);
    return n;
  }
  function ease7(p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }

  /* drawing kit shared by the three scenes */
  function runKit(root, logEl, narrow) {
    var kit = { narrow: narrow, root: root };
    kit.box = function (x, y, w, h, title, sub, cls) {
      var g = rn("g", { "class": "rb" + (cls ? " " + cls : "") }, root);
      g.r = rn("rect", { x: x, y: y, width: w, height: h, rx: 4 }, g);
      if (title) g.t = rn("text", { x: x + 12, y: y + 24, "class": "rb__t" }, g, title);
      if (sub) g.s = rn("text", { x: x + 12, y: y + 42, "class": "rb__s" }, g, sub);
      g.cx = x + w / 2; g.cy = y + h / 2;
      return g;
    };
    kit.chip = function (x, y, w, h, txt, cls) {
      var g = rn("g", { "class": "rc" + (cls ? " " + cls : "") }, root);
      g.r = rn("rect", { x: x, y: y, width: w, height: h, rx: h / 2 }, g);
      g.t = rn("text", { x: x + w / 2, y: y + h / 2 + 4, "text-anchor": "middle" }, g, txt);
      g.cx = x + w / 2; g.cy = y + h / 2;
      return g;
    };
    kit.wire = function (pts, cls) {
      return rn("path", { d: "M" + pts.map(function (q) { return q[0] + " " + q[1]; }).join(" L"), "class": "rw" + (cls ? " " + cls : "") }, root);
    };
    kit.text = function (x, y, txt, cls, anchor) { return rn("text", { x: x, y: y, "class": cls || "rb__s", "text-anchor": anchor || "start" }, root, txt); };
    kit.log = function (tag, msg, cls) {
      if (!logEl) return;
      var p = document.createElement("p");
      p.className = "run__ln" + (cls ? " " + cls : "");
      var b = document.createElement("b"); b.textContent = "[" + tag + "] ";
      p.appendChild(b); p.appendChild(document.createTextNode(msg));
      logEl.appendChild(p);
      while (logEl.children.length > 9) logEl.removeChild(logEl.firstChild);
    };
    kit.on = function (g, cls, ms) {
      g.classList.add(cls || "is-hot");
      if (ms) setTimeout(function () { g.classList.remove(cls || "is-hot"); }, ms);
    };
    kit.off = function (g, cls) { g.classList.remove(cls || "is-hot"); };
    return kit;
  }

  /* a timeline that pauses while the scene is off screen or the tab is hidden */
  function runClock(state) {
    var c = {};
    c.alive = function (t) { return t === state.tok; };
    c.tween = function (t, dur, fn) {
      return new Promise(function (res, rej) {
        var el = 0, last = performance.now();
        function f(now) {
          if (!c.alive(t)) { rej(RUN_STOP); return; }
          var dt = Math.min(now - last, 64); last = now;
          if (state.vis && !document.hidden) el += dt;
          var p = Math.min(1, el / dur);
          fn(ease7(p), p);
          if (p < 1) requestAnimationFrame(f); else res();
        }
        requestAnimationFrame(f);
      });
    };
    c.wait = function (t, ms) { return c.tween(t, ms, function () {}); };
    return c;
  }
  function pathAt(pts, d) {
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (d <= l || i === pts.length - 1) { var k = l ? Math.min(1, d / l) : 1; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }
      d -= l;
    }
    return pts[pts.length - 1];
  }
  function pathLen(pts) { var L = 0; for (var i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; }

  /* a packet travels a path with its label; bounce sends it back from the end */
  function runSend(kit, clock, t, pts, label, cls, opts) {
    opts = opts || {};
    var g = rn("g", { "class": "rp" + (cls ? " " + cls : "") }, kit.root);
    rn("circle", { r: 6 }, g);
    var tx = rn("text", { y: -12, "text-anchor": "middle" }, g, label || "");
    var L = pathLen(pts), dur = opts.dur || Math.max(520, Math.min(1100, L * 2.4));
    function put(d) { var q = pathAt(pts, d); g.setAttribute("transform", "translate(" + q[0].toFixed(1) + " " + q[1].toFixed(1) + ")"); }
    put(0);
    var go = clock.tween(t, dur, function (e) { put(e * L); });
    if (opts.bounce) {
      go = go.then(function () { g.classList.add("is-bounce"); tx.textContent = opts.bounce; return clock.wait(t, 380); })
        .then(function () { return clock.tween(t, dur * 0.7, function (e) { put(L * (1 - e)); g.style.opacity = String(1 - e * 0.9); }); });
    }
    return go.then(function () { if (!opts.keep) g.remove(); return g; }, function (e) { g.remove(); throw e; });
  }
  function rev(pts) { return pts.slice().reverse(); }

  /* ── Scene 1: services platform. One gateway interface, webhook as the truth,
        a repeated webhook ignored, a ledger instead of a balance column. ── */
  var runPlays = { services: 0, shop: 0, attendance: 0 };
  function sceneServices(kit, clock) {
    var N = kit.narrow;
    var L = N ? {
      vb: "0 0 360 650",
      app: [110, 10, 140, 54], api: [60, 104, 240, 126], chip: [76, 182, 208, 30],
      gw: [30, 280, 300, 104], st: [48, 336, 124, 32], mo: [188, 336, 124, 32],
      led: [30, 428, 300, 212], row: function (i) { return [46, 488 + i * 36, 268, 28]; }, bal: [46, 628],
      w_app: [[180, 64], [180, 104]], w_gw: function (c) { return [[180, 230], [180, 300], [c, 300], [c, 336]]; },
      w_led: [[60, 160], [16, 160], [16, 534], [30, 534]]
    } : {
      vb: "0 0 960 320",
      app: [16, 128, 140, 64], api: [226, 92, 210, 136], chip: [242, 176, 178, 30],
      gw: [504, 92, 220, 136], st: [520, 150, 92, 32], mo: [620, 150, 92, 32],
      led: [774, 34, 172, 272], row: function (i) { return [788, 94 + i * 36, 144, 28]; }, bal: [788, 292],
      w_app: [[156, 160], [226, 160]], w_gw: function (c) { return [[436, 166], [480, 166], [480, 142], [c, 142], [c, 150]]; },
      w_led: [[331, 92], [331, 18], [860, 18], [860, 34]]
    };
    kit.root.ownerSVGElement.setAttribute("viewBox", L.vb);
    var useMo = runPlays.services % 2 === 1;
    function B(a, t, s, c) { return kit.box(a[0], a[1], a[2], a[3], t, s, c); }
    kit.wire(L.w_app); var wGw = [L.w_gw(L.st[0] + L.st[2] / 2), L.w_gw(L.mo[0] + L.mo[2] / 2)];
    kit.wire(wGw[0]); kit.wire(wGw[1]); kit.wire(L.w_led);
    var app = B(L.app, "Mobile app", "client");
    var api = B(L.api, "NestJS API", "bookings · wallet", "rb--core");
    var bk = kit.chip(L.chip[0], L.chip[1], L.chip[2], L.chip[3], "booking b1 · —", "rc--bk");
    var gw = B(L.gw, "PaymentGateway", "one interface for both");
    var st = kit.chip(L.st[0], L.st[1], L.st[2], L.st[3], "Stripe");
    var mo = kit.chip(L.mo[0], L.mo[1], L.mo[2], L.mo[3], "Moyasar");
    var led = B(L.led, "wallet_entries", "the ledger");
    var bal = kit.text(L.bal[0], L.bal[1], "0 entries", "rb__s rb__bal");
    var rows = 0;
    function addRow(txt, cls) {
      var r = L.row(rows++);
      var g = kit.chip(r[0], r[1], r[2], r[3], txt, "rc--row " + (cls || ""));
      g.classList.add("is-new");
      bal.textContent = rows + (rows === 1 ? " entry" : " entries") + " · balance = sum";
      return g;
    }
    var gchip = useMo ? mo : st, gname = useMo ? "moyasar" : "stripe", wg = useMo ? wGw[1] : wGw[0];
    function S(t, pts, label, cls, o) { return runSend(kit, clock, t, pts, label, cls, o); }
    return {
      final: function () {
        bk.t.textContent = "booking b1 · refunded"; bk.classList.add("is-paid");
        addRow("+ payment · evt_1"); addRow("− refund · evt_2", "is-neg");
        kit.log("Bookings", "POST /bookings · b1 created, pending");
        kit.log("Payments", "charge sent through PaymentGateway → " + gname);
        kit.log("Webhooks", "evt_1 signature ok · not seen before");
        kit.log("Wallet", "tx: booking paid + entry written");
        kit.log("Webhooks", "evt_1 again · already seen · ignored", "is-warn");
        kit.log("Wallet", "refund · one more entry · balance rebuilt");
      },
      play: function (t, step) {
        step(0); kit.on(app);
        return S(t, L.w_app, "POST /bookings").then(function () {
          kit.off(app); kit.on(api, "is-hot", 500);
          bk.t.textContent = "booking b1 · pending"; bk.classList.add("is-on");
          kit.log("Bookings", "POST /bookings · b1 created, pending");
          return clock.wait(t, 500);
        }).then(function () {
          step(1); kit.on(gw); kit.on(gchip);
          kit.log("Payments", "charge sent through PaymentGateway → " + gname);
          return S(t, wg, "charge");
        }).then(function () {
          return clock.wait(t, 650);
        }).then(function () {
          step(2);
          kit.log("Webhooks", "evt_1 arrives · signature ok");
          return S(t, rev(wg), "webhook evt_1", "rp--red");
        }).then(function () {
          kit.on(api, "is-hot", 700);
          kit.log("Webhooks", "events.seen(evt_1) → false");
          return clock.wait(t, 350);
        }).then(function () {
          return S(t, L.w_led, "credit", "rp--red");
        }).then(function () {
          addRow("+ payment · evt_1");
          bk.t.textContent = "booking b1 · paid"; bk.classList.add("is-paid");
          kit.log("Wallet", "tx commit · booking paid + 1 entry", "is-ok");
          return clock.wait(t, 900);
        }).then(function () {
          step(3);
          kit.log("Webhooks", "gateway retries evt_1 ...");
          return S(t, rev(wg), "webhook evt_1", "rp--red", { bounce: "200 · ignored" });
        }).then(function () {
          kit.on(api, "is-shield", 900);
          kit.log("Webhooks", "evt_1 already seen · ignored, nothing written", "is-warn");
          kit.on(led, "is-hot", 700);
          return clock.wait(t, 1000);
        }).then(function () {
          step(4);
          kit.log("Payments", "refund requested for b1");
          return S(t, wg, "refund");
        }).then(function () {
          return S(t, rev(wg), "webhook evt_2", "rp--red");
        }).then(function () {
          return S(t, L.w_led, "debit", "rp--red");
        }).then(function () {
          addRow("− refund · evt_2", "is-neg");
          bk.t.textContent = "booking b1 · refunded";
          kit.off(gw); kit.off(gchip);
          kit.log("Wallet", "one more entry · balance rebuilt from entries", "is-ok");
        });
      }
    };
  }

  /* ── Scene 2: ShopSphere. Hand-written SQL, one transaction per order,
        a row lock so a double tap can only charge once. ── */
  function sceneShop(kit, clock) {
    var N = kit.narrow;
    var L = N ? {
      vb: "0 0 360 650",
      A: [16, 10, 156, 50], Bs: [188, 10, 156, 50], api: [20, 100, 186, 56], tx: [20, 190, 186, 56], lock: [20, 280, 186, 56],
      gw: [218, 184, 126, 86], db: [20, 372, 324, 268], row: function (i) { return [36, 428 + i * 38, 292, 28]; },
      pA: [[94, 60], [94, 80], [113, 80], [113, 100]], pB: [[266, 60], [266, 80], [113, 80], [113, 100]],
      p1: [[113, 156], [113, 190]], p2: [[113, 246], [113, 280]], p3: [[113, 336], [113, 372]]
    } : {
      vb: "0 0 960 320",
      A: [16, 40, 156, 50], Bs: [16, 230, 156, 50], api: [212, 128, 150, 64], tx: [388, 128, 150, 64], lock: [564, 128, 150, 64],
      gw: [388, 214, 150, 92], db: [748, 20, 198, 286], row: function (i) { return [762, 76 + i * 40, 170, 30]; },
      pA: [[172, 65], [192, 65], [192, 160], [212, 160]], pB: [[172, 255], [192, 255], [192, 160], [212, 160]],
      p1: [[362, 160], [388, 160]], p2: [[538, 160], [564, 160]], p3: [[714, 160], [748, 160]]
    };
    kit.root.ownerSVGElement.setAttribute("viewBox", L.vb);
    function B(a, t, s, c) { return kit.box(a[0], a[1], a[2], a[3], t, s, c); }
    [L.pA, L.pB, L.p1, L.p2, L.p3].forEach(function (p) { kit.wire(p); });
    var A = B(L.A, "Pay, tap 1", "order 41", "rb--a");
    var Bc = B(L.Bs, "Pay, tap 2", "same order, again", "rb--b");
    var api = B(L.api, "Express API", "POST /payments/41");
    var tx = B(L.tx, "Transaction", "BEGIN … COMMIT");
    var lock = B(L.lock, "Row lock", "SELECT … FOR UPDATE");
    var gw = B(L.gw, "Gateway", null, "rb--roles");
    var g1 = kit.text(L.gw[0] + 12, L.gw[1] + 48, "charge 1 ✓", "rb__s rb__perm");
    var g2 = kit.text(L.gw[0] + 12, L.gw[1] + 70, "charge 2 ✗", "rb__s rb__perm");
    var db = B(L.db, "PostgreSQL", "pg, hand-written SQL");
    var rows = [
      kit.chip(L.row(0)[0], L.row(0)[1], L.row(0)[2], L.row(0)[3], "orders 41 · pending", "rc--row rc--a"),
      kit.chip(L.row(1)[0], L.row(1)[1], L.row(1)[2], L.row(1)[3], "payments 41 · pending", "rc--row rc--a"),
      kit.chip(L.row(2)[0], L.row(2)[1], L.row(2)[2], L.row(2)[3], "order_items 41 · 2 rows", "rc--row rc--b"),
      kit.chip(L.row(3)[0], L.row(3)[1], L.row(3)[2], L.row(3)[3], "products 7 · stock 3", "rc--row rc--b"),
      kit.chip(L.row(4)[0], L.row(4)[1], L.row(4)[2], L.row(4)[3], "cart_items · cleared", "rc--row rc--b")
    ];
    function label(i, t) { var x = rows[i].querySelector("text"); if (x) x.textContent = t; }
    var held = kit.text(L.lock[0] + 12, L.lock[1] + L.lock[3] + 18, "", "rb__s rb__scope");
    function only(ix) { rows.forEach(function (g, i) { g.classList.toggle("is-on", ix && ix.indexOf(i) > -1); g.classList.toggle("is-dim", ix && ix.indexOf(i) < 0); }); }
    function S(t, pts, lb, cls, o) { return runSend(kit, clock, t, pts, lb, cls, o); }
    return {
      final: function () {
        only([0, 1]); label(0, "orders 41 · paid"); label(1, "payments 41 · success"); g2.classList.add("is-no");
        kit.log("Tx", "BEGIN · payment 41 locked");
        kit.log("Gateway", "charge 1 ✓ · COMMIT · lock released");
        kit.log("Tx", "tap 2 waited on the lock");
        kit.log("Tx", "already paid → 400 · ROLLBACK", "is-warn");
        kit.log("Order", "one transaction: all rows or none");
      },
      play: function (t, step) {
        label(0, "orders 41 · pending"); label(1, "payments 41 · pending"); g2.classList.remove("is-no"); held.textContent = "";
        step(0); kit.on(A);
        return S(t, L.pA, "POST /payments/41", "rp--a").then(function () {
          kit.on(api, "is-hot", 600); return S(t, L.p1, "BEGIN", "rp--a");
        }).then(function () {
          kit.on(tx, "is-hot", 700); return S(t, L.p2, "FOR UPDATE", "rp--a");
        }).then(function () {
          return S(t, L.p3, "payment 41", "rp--a");
        }).then(function () {
          only([1]); kit.on(lock, "is-shield", 900); held.textContent = "held by tap 1";
          kit.log("Tx", "BEGIN · payment 41 locked", "is-ok");
          return clock.wait(t, 600);
        }).then(function () {
          step(1); kit.on(Bc);
          return S(t, L.pB, "POST /payments/41", "rp--b");
        }).then(function () {
          kit.on(api, "is-hot", 600); return S(t, L.p1, "BEGIN", "rp--b");
        }).then(function () {
          return S(t, L.p2, "FOR UPDATE", "rp--b", { bounce: "wait" });
        }).then(function () {
          kit.log("Tx", "tap 2 waits: row is locked", "is-warn");
          step(2); kit.on(gw, "is-hot", 900); kit.on(g1, "is-yes", 900);
          return clock.wait(t, 700);
        }).then(function () {
          only([0, 1]); label(1, "payments 41 · success"); label(0, "orders 41 · paid");
          kit.log("Gateway", "charge 1 ✓ · order paid · COMMIT", "is-ok");
          held.textContent = "released"; kit.off(A);
          return clock.wait(t, 800);
        }).then(function () {
          step(3); held.textContent = "held by tap 2";
          return S(t, L.p2, "FOR UPDATE", "rp--b");
        }).then(function () {
          return S(t, L.p3, "payment 41", "rp--b");
        }).then(function () {
          kit.on(rows[1], "is-miss", 1200); g2.classList.add("is-no");
          kit.log("Tx", "already paid → 400 · ROLLBACK", "is-warn");
          return S(t, rev(L.p1), "400", "rp--b");
        }).then(function () {
          kit.off(Bc); held.textContent = "";
          step(4); only([0, 1, 2, 3, 4]);
          kit.log("Order", "order, payment, stock, items, cart: one COMMIT or one ROLLBACK", "is-ok");
          return clock.wait(t, 1200);
        });
      }
    };
  }

  /* ── Scene 3: attendance. Distance checked on the server, check-out earned,
        the day closed by a job. ── */
  function sceneAttendance(kit, clock) {
    var N = kit.narrow;
    var L = N ? {
      vb: "0 0 360 680",
      map: [16, 10, 328, 236], pin: [180, 128], rad: 72, out: [306, 36], inn: [206, 150],
      api: [96, 276, 168, 58], card: [16, 372, 328, 298],
      ci: [32, 420], ph: [32, 458], slot: function (i) { return [32 + i * 76, 470, 60, 54]; },
      co: [32, 540, 296, 38], rep: [32, 600, 296, 32],
      toApi: [180, 276], apiCard: [[180, 334], [180, 372]]
    } : {
      vb: "0 0 960 320",
      map: [16, 16, 404, 290], pin: [218, 162], rad: 86, out: [372, 56], inn: [250, 196],
      api: [456, 130, 156, 64], card: [650, 16, 296, 290],
      ci: [666, 72], ph: [666, 104], slot: function (i) { return [666 + i * 68, 116, 56, 52]; },
      co: [666, 192, 264, 40], rep: [666, 252, 264, 36],
      toApi: [456, 162], apiCard: [[612, 162], [650, 162]]
    };
    kit.root.ownerSVGElement.setAttribute("viewBox", L.vb);
    var m = kit.box(L.map[0], L.map[1], L.map[2], L.map[3], "Branch", "map", "rb--map");
    for (var gx = 1; gx < 6; gx++) kit.wire([[L.map[0] + gx * L.map[2] / 6, L.map[1] + 50], [L.map[0] + gx * L.map[2] / 6, L.map[1] + L.map[3] - 8]], "rw--grid");
    for (var gy = 1; gy < 4; gy++) kit.wire([[L.map[0] + 8, L.map[1] + 40 + gy * (L.map[3] - 40) / 4], [L.map[0] + L.map[2] - 8, L.map[1] + 40 + gy * (L.map[3] - 40) / 4]], "rw--grid");
    void m;
    rn("circle", { cx: L.pin[0], cy: L.pin[1], r: L.rad, "class": "ra__rad" }, kit.root);
    rn("circle", { cx: L.pin[0], cy: L.pin[1], r: 7, "class": "ra__pin" }, kit.root);
    kit.text(L.pin[0], L.pin[1] + L.rad + 18, "branch radius", "rb__s", "middle");
    var dist = rn("line", { x1: L.pin[0], y1: L.pin[1], x2: L.pin[0], y2: L.pin[1], "class": "ra__dist" }, kit.root);
    var seller = rn("g", { "class": "ra__seller" }, kit.root);
    rn("circle", { r: 14, "class": "ra__halo" }, seller); rn("circle", { r: 6 }, seller);
    rn("text", { y: -20, "text-anchor": "middle" }, seller, "seller");
    var api = kit.box(L.api[0], L.api[1], L.api[2], L.api[3], "API", "distance · shift · photos", "rb--core");
    kit.wire(L.apiCard);
    var card = kit.box(L.card[0], L.card[1], L.card[2], L.card[3], "Seller's day", null);
    var ci = kit.text(L.ci[0], L.ci[1], "check-in · —", "rb__s rb__ci");
    kit.text(L.ph[0], L.ph[1], "photos", "rb__s");
    var phn = kit.text(L.ph[0] + 64, L.ph[1], "0 / 4", "rb__s rb__phn");
    var slots = [0, 1, 2, 3].map(function (i) { var s = L.slot(i); return kit.box(s[0], s[1], s[2], s[3], null, null, "rb--slot"); });
    var co = kit.chip(L.co[0], L.co[1], L.co[2], L.co[3], "check-out · locked", "rc--co");
    var rep = kit.chip(L.rep[0], L.rep[1], L.rep[2], L.rep[3], "branch report · not yet", "rc--rep");
    var pos = L.out.slice();
    function place(p) { pos = p; seller.setAttribute("transform", "translate(" + p[0].toFixed(1) + " " + p[1].toFixed(1) + ")"); }
    place(L.out);
    function measure(inside) {
      dist.setAttribute("x2", pos[0]); dist.setAttribute("y2", pos[1]);
      dist.classList.toggle("is-out", !inside); dist.classList.add("is-on");
    }
    function S(t, pts, label, cls, o) { return runSend(kit, clock, t, pts, label, cls, o); }
    function photo(t, i) {
      return S(t, rev(L.apiCard), "photo " + (i + 1) + "/4", null, { dur: 420 }).then(function () {
        slots[i].classList.add("is-in"); phn.textContent = (i + 1) + " / 4";
      });
    }
    return {
      final: function () {
        place(L.inn); measure(true);
        ci.textContent = "checked in · compared with shift"; ci.classList.add("is-ok");
        slots.forEach(function (s) { s.classList.add("is-in"); }); phn.textContent = "4 / 4";
        co.t.textContent = "checked out"; co.classList.add("is-open");
        rep.t.textContent = "branch report · ready"; rep.classList.add("is-open");
        kit.log("CheckIn", "outside branch radius → refused (403)", "is-warn");
        kit.log("CheckIn", "inside radius → accepted, time vs shift", "is-ok");
        kit.log("CheckOut", "photos 0/4 → locked", "is-warn");
        kit.log("CheckOut", "photos 4/4 → checked out", "is-ok");
        kit.log("Cron", "day closed · branch report prepared", "is-ok");
      },
      play: function (t, step) {
        step(0); seller.classList.add("is-on");
        return clock.wait(t, 400).then(function () {
          return S(t, [pos, L.toApi], "POST /check-in");
        }).then(function () {
          kit.on(api, "is-hot", 600); measure(false);
          return clock.wait(t, 500);
        }).then(function () {
          kit.on(api, "is-shield", 800);
          kit.log("CheckIn", "distance > branch radius → refused (403)", "is-warn");
          return S(t, L.apiCard, "403", "rp--red");
        }).then(function () {
          ci.textContent = "check-in · refused, outside branch"; ci.classList.add("is-no");
          return clock.wait(t, 900);
        }).then(function () {
          step(1); dist.classList.remove("is-on");
          var a = pos.slice();
          return clock.tween(t, 1100, function (e) { place([a[0] + (L.inn[0] - a[0]) * e, a[1] + (L.inn[1] - a[1]) * e]); });
        }).then(function () {
          return S(t, [pos, L.toApi], "POST /check-in");
        }).then(function () {
          kit.on(api, "is-hot", 600); measure(true);
          kit.log("CheckIn", "inside radius → accepted · time vs shift", "is-ok");
          return S(t, L.apiCard, "201", "rp--ok");
        }).then(function () {
          ci.classList.remove("is-no"); ci.textContent = "checked in · compared with shift"; ci.classList.add("is-ok");
          return clock.wait(t, 800);
        }).then(function () {
          step(2);
          return S(t, rev(L.apiCard), "POST /check-out");
        }).then(function () {
          kit.on(api, "is-shield", 800);
          kit.log("CheckOut", "photos 0/4 → check-out locked", "is-warn");
          return S(t, L.apiCard, "locked", "rp--red");
        }).then(function () {
          kit.on(co, "is-shake", 600);
          return clock.wait(t, 700);
        }).then(function () {
          step(3);
          return photo(t, 0).then(function () { return photo(t, 1); }).then(function () { return photo(t, 2); }).then(function () { return photo(t, 3); });
        }).then(function () {
          kit.log("Photos", "4 of 4 uploaded");
          return S(t, rev(L.apiCard), "POST /check-out");
        }).then(function () {
          kit.on(api, "is-hot", 600);
          kit.log("CheckOut", "photos 4/4 → checked out", "is-ok");
          return S(t, L.apiCard, "200", "rp--ok");
        }).then(function () {
          co.t.textContent = "checked out"; co.classList.add("is-open");
          return clock.wait(t, 900);
        }).then(function () {
          step(4); kit.on(api, "is-job");
          kit.log("Cron", "daily job · closing the day");
          return S(t, L.apiCard, "report", "rp--red");
        }).then(function () {
          kit.off(api, "is-job");
          rep.t.textContent = "branch report · ready"; rep.classList.add("is-open");
          kit.log("Cron", "day closed · branch report prepared", "is-ok");
          void card;
        });
      }
    };
  }

  var SCENES = { services: sceneServices, shop: sceneShop, attendance: sceneAttendance };
  var runs = [];
  /* built for everyone: with motion off, each scene shows its finished state and the full log */
  function buildRuns() {
    each(".run", function (fig) {
      var name = fig.getAttribute("data-run"), make = SCENES[name];
      var svg = fig.querySelector(".run__svg"), logEl = fig.querySelector(".run__log");
      if (!make || !svg) return;
      var steps = Array.prototype.slice.call(fig.querySelectorAll(".run__steps li"));
      var state = { vis: false, tok: 0, played: false, narrow: window.matchMedia("(max-width: 700px)").matches };
      var clock = runClock(state);
      function fresh() {
        while (svg.firstChild) svg.removeChild(svg.firstChild);
        if (logEl) logEl.innerHTML = "";
        var root = rn("g", { "class": "run__root" }, svg);
        return make(runKit(root, logEl, state.narrow), clock);
      }
      function step(i) {
        steps.forEach(function (li, k) { li.classList.toggle("is-on", k === i); li.classList.toggle("is-done", k < i); });
      }
      function stillShot() {
        state.tok++;
        fresh().final();
        steps.forEach(function (li) { li.classList.remove("is-on"); li.classList.add("is-done"); });
        fig.classList.add("is-done");
      }
      function play() {
        var t = ++state.tok;
        state.played = true;
        fig.classList.remove("is-done"); fig.classList.add("is-playing");
        var sc = fresh();
        step(-1);
        sc.play(t, step).then(function () {
          if (!clock.alive(t)) return;
          runPlays[name]++;
          steps.forEach(function (li) { li.classList.remove("is-on"); li.classList.add("is-done"); });
          fig.classList.remove("is-playing"); fig.classList.add("is-done");
        }, function (e) { if (e !== RUN_STOP && window.console) console.error(e); });
      }
      var r = { fig: fig, state: state, play: play, still: stillShot };
      runs.push(r);
      stillShot();
      var mq = window.matchMedia("(max-width: 700px)");
      var onMq = function () {
        state.narrow = mq.matches;
        if (fig.classList.contains("is-playing")) play(); else stillShot();
      };
      if (mq.addEventListener) mq.addEventListener("change", onMq); else if (mq.addListener) mq.addListener(onMq);
    });
  }
  /* with motion: each scene plays the first time it is well in view, pauses off screen, and can be replayed */
  function initRuns() {
    runs.forEach(function (r) {
      var btn = r.fig.querySelector(".run__go");
      if (btn) { btn.hidden = false; btn.addEventListener("click", function () { r.play(); }); }
      var stage = r.fig.querySelector(".run__stage") || r.fig;
      if (!("IntersectionObserver" in window)) { r.state.vis = true; r.play(); return; }
      new IntersectionObserver(function (en) {
        var k = en[0].isIntersecting ? en[0].intersectionRatio : 0;
        r.state.vis = k > 0.12;
        if (k >= 0.4 && !r.state.played) r.play();
      }, { threshold: [0, 0.15, 0.4, 0.6] }).observe(stage);
    });
  }

  /* ── The visit as a trace: each section is a span, timed by this browser while it is on screen ── */
  var TRACE = { id: "", spans: {}, order: [], cur: null, since: 0 };
  (function () {
    var h = "";
    try { var a = new Uint8Array(8); window.crypto.getRandomValues(a); for (var i = 0; i < a.length; i++) h += ("0" + a[i].toString(16)).slice(-2); }
    catch (e) { h = hash7(String(Date.now())) + hash7(String(Math.random())); }
    TRACE.id = h;
  })();
  function traceNow() { return window.performance && performance.now ? performance.now() : Date.now(); }
  function traceRoute(id) {
    var now = traceNow();
    if (TRACE.cur && !document.hidden) TRACE.spans[TRACE.cur].dur += now - TRACE.since;
    if (!TRACE.spans[id]) { TRACE.spans[id] = { id: id, start: now, dur: 0, visits: 0 }; TRACE.order.push(id); }
    TRACE.spans[id].visits++;
    TRACE.cur = id; TRACE.since = now;
  }
  document.addEventListener("visibilitychange", function () {
    var now = traceNow();
    if (document.hidden) { if (TRACE.cur) TRACE.spans[TRACE.cur].dur += now - TRACE.since; }
    TRACE.since = now;
  });
  function fmtMs(ms) { return ms < 1000 ? Math.round(ms) + " ms" : ms < 60000 ? (ms / 1000).toFixed(1) + " s" : Math.floor(ms / 60000) + " m " + Math.round((ms % 60000) / 1000) + " s"; }
  var traceToggle = null;
  function initTrace() {
    var box = document.createElement("div");
    box.className = "trc";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-labelledby", "trc-h");
    box.hidden = true;
    box.innerHTML = '<div class="trc__shade"></div><div class="trc__win">' +
      '<div class="trc__bar"><span class="trc__h" id="trc-h">Trace of this visit</span><code class="trc__id"></code><button type="button" class="trc__x" aria-label="Close the trace">esc</button></div>' +
      '<p class="trc__sum"><b>GET</b> /portfolio <span class="trc__tot"></span> <span class="trc__n"></span></p>' +
      '<div class="trc__axis" aria-hidden="true"><span>0</span><span class="trc__a1"></span><span class="trc__a2"></span></div>' +
      '<ol class="trc__rows"></ol>' +
      '<p class="trc__note">Your own timings on this visit, measured in your browser while each part was on screen. Nothing is sent anywhere.</p></div>';
    document.body.appendChild(box);
    box.querySelector(".trc__id").textContent = "trace " + TRACE.id;
    var rowsEl = box.querySelector(".trc__rows"), timer = null, lastFocus = null;
    function rowsData() {
      var now = traceNow(), list = [];
      var nav = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
      if (nav && nav.domContentLoadedEventEnd) list.push({ m: "GET", p: "document", start: 0, dur: nav.domContentLoadedEventEnd, n: 1, cls: "is-doc" });
      TRACE.order.forEach(function (id) {
        var s = TRACE.spans[id], r = ROUTES[id] || ["GET", "/" + id, ""];
        var d = s.dur + (id === TRACE.cur && !document.hidden ? now - TRACE.since : 0);
        list.push({ m: r[0], p: r[1], start: s.start, dur: d, n: s.visits, cls: id === TRACE.cur ? "is-cur" : "" });
      });
      return { list: list, total: now };
    }
    function paint(first) {
      var d = rowsData(), T = Math.max(1, d.total);
      box.querySelector(".trc__tot").textContent = fmtMs(T);
      box.querySelector(".trc__n").textContent = "· " + d.list.length + " spans";
      box.querySelector(".trc__a1").textContent = fmtMs(T / 2);
      box.querySelector(".trc__a2").textContent = fmtMs(T);
      if (first) {
        rowsEl.innerHTML = "";
        d.list.forEach(function (s, i) {
          var li = document.createElement("li");
          li.className = s.cls;
          li.style.setProperty("--i", i);
          li.innerHTML = '<span class="trc__name"><b></b> <span></span></span><span class="trc__track"><i></i></span><span class="trc__ms"></span>';
          li.querySelector("b").textContent = s.m;
          li.querySelector(".trc__name span").textContent = s.p;
          if (s.m === "POST") li.classList.add("is-post");
          rowsEl.appendChild(li);
        });
      }
      var lis = rowsEl.children;
      d.list.forEach(function (s, i) {
        var li = lis[i];
        if (!li) return;
        li.className = (s.cls || "") + (s.m === "POST" ? " is-post" : "");
        var left = Math.min(99, s.start / T * 100), w = Math.max(0.6, Math.min(100 - left, s.dur / T * 100));
        var bar = li.querySelector("i");
        bar.style.left = left.toFixed(2) + "%"; bar.style.width = w.toFixed(2) + "%";
        li.querySelector(".trc__ms").textContent = fmtMs(s.dur) + (s.n > 1 ? " ×" + s.n : "");
      });
      if (d.list.length !== lis.length) paint(true);
    }
    function open() {
      if (!box.hidden) return;
      lastFocus = document.activeElement;
      box.hidden = false; paint(true);
      requestAnimationFrame(function () { box.classList.add("is-open"); box.querySelector(".trc__x").focus({ preventScroll: true }); });
      timer = setInterval(function () { paint(false); }, 250);
    }
    function close() {
      if (box.hidden) return;
      clearInterval(timer);
      box.classList.remove("is-open");
      setTimeout(function () { box.hidden = true; }, REDUCE ? 0 : 260);
      if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    }
    traceToggle = function (v) { if (v === false || (v !== true && !box.hidden)) close(); else open(); };
    box.querySelector(".trc__x").addEventListener("click", close);
    box.querySelector(".trc__shade").addEventListener("click", close);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !box.hidden) { close(); return; }
      if ((e.key !== "t" && e.key !== "T") || e.ctrlKey || e.metaKey || e.altKey) return;
      var t = e.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      var tty = document.querySelector(".tty");
      if (tty && !tty.hidden) return;
      traceToggle();
    });
    /* ways in: footer button, the phone's route sheet */
    var foot = document.querySelector(".foot");
    if (foot) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "label foot__term foot__trace";
      b.innerHTML = '<span aria-hidden="true">┤├</span> Trace';
      b.setAttribute("aria-label", "Open the trace of this visit");
      b.addEventListener("click", function () { traceToggle(true); });
      foot.appendChild(b);
    }
    var term = document.querySelector(".dock__term");
    if (term) {
      var tb = document.createElement("button");
      tb.type = "button"; tb.className = "dock__term dock__trace";
      tb.innerHTML = '<span aria-hidden="true">┤├</span> Trace of this visit';
      term.parentNode.appendChild(tb);
      tb.addEventListener("click", function () {
        var bar = document.querySelector(".dock__bar");
        if (bar && bar.getAttribute("aria-expanded") === "true") bar.click();
        setTimeout(function () { traceToggle(true); }, REDUCE ? 0 : 260);
      });
    }
  }

  /* ── Work index → case: the row opens like a portal and closes onto the case heading ── */
  var morphing = false;
  function initMorph() {
    var list = document.querySelector(".index");
    if (!list || REDUCE || !document.body.animate) return;
    list.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#case-"]');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
      var target = document.getElementById(a.getAttribute("href").slice(1));
      if (!target) return;
      e.preventDefault();
      morphTo(a, target);
    });
  }
  function morphTo(a, target) {
    if (morphing) return;
    morphing = true;
    var W = window.innerWidth, H = window.innerHeight, r = a.getBoundingClientRect();
    var m = document.createElement("div");
    m.className = "morph";
    m.setAttribute("aria-hidden", "true");
    m.innerHTML = '<div class="morph__in"><span class="morph__route"></span><span class="morph__no"></span><span class="morph__name"></span><span class="morph__scan"></span></div>';
    var no = a.querySelector(".index__no"), nm = a.querySelector(".index__t b");
    m.querySelector(".morph__no").textContent = no ? no.textContent : "";
    m.querySelector(".morph__name").textContent = nm ? nm.textContent : "";
    m.querySelector(".morph__route").textContent = (ROUTES[target.id] || ["GET", "/"]).slice(0, 2).join(" ");
    document.body.appendChild(m);
    function ins(q) {
      var t = Math.max(0, q.top), l = Math.max(0, q.left), b = Math.max(0, H - q.bottom), rr = Math.max(0, W - q.right);
      return "inset(" + t.toFixed(0) + "px " + rr.toFixed(0) + "px " + b.toFixed(0) + "px " + l.toFixed(0) + "px)";
    }
    var inner = m.querySelector(".morph__in");
    var done = function () { m.remove(); morphing = false; };
    try {
      var grow = m.animate([{ clipPath: ins(r) }, { clipPath: "inset(0px 0px 0px 0px)" }], { duration: 460, easing: "cubic-bezier(.65,0,.35,1)", fill: "forwards" });
      inner.animate([{ opacity: 0, transform: "translateY(24px) scale(.96)" }, { opacity: 1, transform: "none" }], { duration: 420, delay: 140, easing: "cubic-bezier(.16,.84,.24,1)", fill: "both" });
      grow.finished.then(function () {
        return new Promise(function (res) { setTimeout(res, 220); });
      }).then(function () {
        var y = target.getBoundingClientRect().top + window.scrollY - 20;
        window.scrollTo({ top: y, left: 0, behavior: "instant" });
        return new Promise(function (res) { requestAnimationFrame(function () { requestAnimationFrame(res); }); });
      }).then(function () {
        var head = target.querySelector(".case__head") || target;
        var hr = head.getBoundingClientRect();
        var shrink = m.animate([{ clipPath: "inset(0px 0px 0px 0px)", opacity: 1 }, { clipPath: ins(hr), opacity: 0 }], { duration: 560, easing: "cubic-bezier(.65,0,.35,1)", fill: "forwards" });
        inner.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-30px)" }], { duration: 300, easing: "ease-in", fill: "forwards" });
        var h2 = head.querySelector("h2");
        if (h2) { h2.setAttribute("tabindex", "-1"); h2.focus({ preventScroll: true }); }
        return shrink.finished;
      }).then(done, function () { done(); target.scrollIntoView(); });
    } catch (err) { done(); target.scrollIntoView(); }
  }

  /* tidy entry for part 7: scenes play, the portal is on */
  function initPart7() {
    initRuns();
    initMorph();
  }

  /* ══════════════════════════════════════════════════════════════
     PART 8 (v7): the portrait in depth. The code portrait is split into three
     layers by brightness and set apart in 3D. It turns with the mouse or the
     phone's tilt, drifts on its own when left alone, and comes apart into its
     layers as you scroll out of the hero. At rest the layers line up into the
     same picture the scan draws.
     ══════════════════════════════════════════════════════════════ */
  function initDepth() {
    var fig = document.querySelector(".hero__portrait");
    var img = fig && fig.querySelector("img");
    var hero = document.getElementById("top");
    var map = window.PORTRAIT_MAP;
    if (!img || !hero || !map || map.length !== 16384) return;
    var probe = document.createElement("canvas");
    if (!probe.getContext || !probe.getContext("2d")) return;
    var src = fig.querySelector("canvas.src");
    /* back: the shadows, in red; middle: the mid tones; front: the highlights */
    var BANDS = [{ z: -46, lo: 1, hi: 5 }, { z: 26, lo: 6, hi: 11 }, { z: 78, lo: 12, hi: 15 }];
    var layers = BANDS.map(function (b, i) {
      var c = document.createElement("canvas");
      c.className = "dep3 dep3--" + i;
      c.setAttribute("aria-hidden", "true");
      fig.appendChild(c);
      return { c: c, ctx: c.getContext("2d"), b: b };
    });
    var glare = document.createElement("i");
    glare.className = "dep3__glare";
    glare.setAttribute("aria-hidden", "true");
    var read = document.createElement("span");
    read.className = "dep3__hud";
    read.setAttribute("aria-hidden", "true");
    fig.appendChild(glare); fig.appendChild(read);

    var W = 0, H = 0, L = 0, T = 0;
    function draw() {
      W = img.offsetWidth; H = img.offsetHeight; L = img.offsetLeft; T = img.offsetTop;
      if (!W || !H) return false;
      var dpr = Math.min(window.devicePixelRatio || 1, NARROW ? 1.5 : 2);
      var nw = img.naturalWidth || 1254, nh = img.naturalHeight || 1254, s = Math.max(W / nw, H / nh);
      var dw = nw * s, dh = nh * s, ox = (W - dw) / 2, oy = 0;
      var cw = W < 420 ? 4.4 : 5.2, fs = cw / 0.6, ch = fs * 0.95;
      var cols = Math.ceil(W / cw), rows = Math.ceil(H / ch), n = CODE.length;
      var box = "left:" + L + "px;top:" + T + "px;width:" + W + "px;height:" + H + "px";
      glare.style.cssText = box;
      read.style.cssText = "left:" + (L + 12) + "px;top:" + (T + H * 0.62) + "px";
      layers.forEach(function (ly, i) {
        var c = ly.c, ctx = ly.ctx, b = ly.b;
        c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
        c.style.cssText = box;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, W, H);
        ctx.font = (i === 2 ? "600 " : "500 ") + fs.toFixed(1) + 'px "JetBrains Mono", "MonoLocal", ui-monospace, monospace';
        ctx.textBaseline = "middle";
        for (var r = 0; r < rows; r++) {
          var v = (r * ch + ch / 2 - oy) / dh;
          if (v < 0 || v >= 1) continue;
          var row = Math.floor(v * 128) * 128;
          for (var k = 0; k < cols; k++) {
            var u = (k * cw + cw / 2 - ox) / dw;
            if (u < 0 || u >= 1) continue;
            var lv = parseInt(map.charAt(row + Math.floor(u * 128)), 16);
            if (lv < b.lo || lv > b.hi) continue;
            var a = lv / 15;
            ctx.fillStyle = i === 0 ? "rgba(255,74,44," + Math.min(1, 0.35 + a * 1.6).toFixed(2) + ")" : i === 1 ? "rgba(226,226,234," + (0.25 + a * 0.75).toFixed(2) + ")" : "rgba(255,255,255," + a.toFixed(2) + ")";
            ctx.fillText(CODE.charAt((r * 41 + k) % n), k * cw, r * ch + ch / 2);
          }
        }
      });
      return true;
    }

    /* what moves it: the mouse over the hero, the phone's tilt, the scroll, or nothing at all */
    var ptr = { on: false, x: 0, y: 0, t: 0 }, gyro = { on: false, x: 0, y: 0, t: 0, b0: null };
    var cur = { rx: 0, ry: 0, sp: 0, q: 0 }, ready = false, visible = false, raf = 0, t0 = 0, frame = 0;
    if (FINE) {
      hero.addEventListener("pointermove", function (e) {
        if (e.pointerType && e.pointerType !== "mouse") return;
        var r = hero.getBoundingClientRect();
        ptr.on = true; ptr.t = performance.now();
        ptr.x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
        ptr.y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / Math.min(r.height, window.innerHeight)) * 2 - 1));
        wake();
      }, { passive: true });
      hero.addEventListener("pointerleave", function () { ptr.on = false; });
    }
    if (COARSE && window.DeviceOrientationEvent) {
      /* on iPhone this starts once the visitor allows motion with the Tilt button */
      window.addEventListener("deviceorientation", function (e) {
        if (e.gamma == null || e.beta == null) return;
        if (gyro.b0 === null) gyro.b0 = e.beta;
        gyro.b0 += (e.beta - gyro.b0) * 0.01; /* the resting angle follows slowly, so any way of holding the phone works */
        gyro.on = true; gyro.t = performance.now();
        gyro.x = Math.max(-1, Math.min(1, e.gamma / 25));
        gyro.y = Math.max(-1, Math.min(1, (e.beta - gyro.b0) / 20));
        wake();
      });
    }
    function quiet() { return fig.classList.contains("lensing") || fig.classList.contains("banding") || fig.classList.contains("xscanning"); }
    function tick(now) {
      raf = 0;
      if (!t0) t0 = now;
      var t = (now - t0) / 1000;
      var hr = hero.getBoundingClientRect();
      var q = Math.max(0, Math.min(1, -hr.top / Math.max(1, hr.height * 0.75)));
      var tx = 0, ty = 0, sp = 0.16, live = false;
      if (ptr.on && now - ptr.t < 2500) { ty = ptr.x * 11; tx = -ptr.y * 8; sp = 0.32 + Math.min(0.3, Math.abs(ptr.x) * 0.35); live = true; }
      else if (gyro.on && now - gyro.t < 1500) { ty = gyro.x * 12; tx = -gyro.y * 9; sp = 0.3 + Math.min(0.35, (Math.abs(gyro.x) + Math.abs(gyro.y)) * 0.25); live = true; }
      if (!live) { ty = Math.sin(t * 0.55) * 5; tx = Math.cos(t * 0.41) * 3; }
      if (quiet()) { tx *= 0.2; ty *= 0.2; sp = 0; }
      /* scrolling out of the hero takes it apart */
      tx += q * 24; sp += q * 1.7;
      var k = live ? 0.09 : 0.05;
      cur.rx += (tx - cur.rx) * k; cur.ry += (ty - cur.ry) * k; cur.sp += (sp - cur.sp) * 0.08; cur.q += (q - cur.q) * 0.12;
      var base = "perspective(1100px) rotateX(" + cur.rx.toFixed(2) + "deg) rotateY(" + cur.ry.toFixed(2) + "deg)";
      img.style.transform = base;
      img.style.opacity = (1 - cur.q * 0.7).toFixed(3);
      if (src) src.style.transform = base;
      var op = Math.max(0, Math.min(1, (cur.sp - 0.08) * 1.25));
      layers.forEach(function (ly, i) {
        ly.c.style.transform = base + " translateZ(" + (ly.b.z * cur.sp).toFixed(1) + "px)";
        ly.c.style.opacity = (op * (i === 1 ? 0.8 : 0.95)).toFixed(3);
      });
      var mag = Math.min(1, (Math.abs(cur.rx) + Math.abs(cur.ry)) / 16);
      glare.style.transform = base;
      glare.style.setProperty("--gx", (50 + cur.ry * 4).toFixed(1) + "%");
      glare.style.setProperty("--gy", (40 - cur.rx * 3).toFixed(1) + "%");
      glare.style.opacity = (mag * 0.9).toFixed(3);
      if (++frame % 5 === 0) {
        read.textContent = "rotateX " + cur.rx.toFixed(1) + "°  rotateY " + cur.ry.toFixed(1) + "°  z ×" + (cur.sp * 3).toFixed(1);
        read.classList.toggle("on", cur.sp > 0.28 && cur.q < 0.6);
      }
      if (visible && !document.hidden) raf = requestAnimationFrame(tick);
    }
    function wake() { if (ready && visible && !document.hidden && !raf) raf = requestAnimationFrame(tick); }
    function begin() {
      if (ready) return;
      var ok = false;
      try { ok = draw(); } catch (e) { ok = false; }
      if (!ok) return;
      ready = true;
      fig.classList.add("depth");
      img.style.transition = "filter 1.2s ease";
      wake();
    }
    onView(hero, function (v) { visible = v; wake(); }, { threshold: 0 });
    window.addEventListener("scroll", wake, { passive: true });
    document.addEventListener("visibilitychange", wake);
    if (fig.classList.contains("decoded")) begin();
    else if ("MutationObserver" in window) {
      var mo = new window.MutationObserver(function () { if (fig.classList.contains("decoded")) { mo.disconnect(); setTimeout(begin, 400); } });
      mo.observe(fig, { attributes: true, attributeFilter: ["class"] });
    }
    var rz;
    window.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(function () { if (ready) draw(); }, 220); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (ready) draw(); });
  }

  /* ══════════════════════════════════════════════════════════════
     PART 10 (v9): a server rack you fly into, headings with depth,
     and a box of tools with real physics. No libraries: CSS 3D and canvas.
     ══════════════════════════════════════════════════════════════ */
  var RACK = [
    { id: "SRV-01", nm: "services-api", core: "NestJS API",
      mods: ["auth", "offices", "services", "bookings", "chat", "wallet", "ads"],
      ext: ["Mobile app", "Stripe", "Moyasar", "Firebase", "Brevo"] },
    { id: "SRV-02", nm: "shop-api", core: "Express API",
      mods: ["auth · OTP", "products", "cart", "orders", "payments", "reviews", "admin"],
      ext: ["Shoppers", "PostgreSQL", "Swagger"] },
    { id: "SRV-03", nm: "attendance-api", core: "API",
      mods: ["check-in", "branch radius", "4 photos", "check-out", "daily job", "reports"],
      ext: ["Mobile app", "Branch managers"] }
  ];
  function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function seg10(p, a, b) { return clamp01((p - a) / (b - a)); }
  function io10(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function lerp10(a, b, t) { return a + (b - a) * t; }

  /* a flat face, centred on its parent's origin before its own transform */
  function face3(parent, cls, w, h, tf) {
    var e = document.createElement("div");
    e.className = "f3 " + cls;
    e.style.width = w + "px";
    e.style.height = h + "px";
    e.style.marginLeft = (-w / 2) + "px";
    e.style.marginTop = (-h / 2) + "px";
    e.style.transform = tf;
    parent.appendChild(e);
    return e;
  }
  /* a box of faces; skip lists the faces nobody will ever see */
  function box3(parent, cls, w, h, d, at, skip) {
    var g = document.createElement("div");
    g.className = "b3 " + cls;
    g.style.transform = "translate3d(" + at[0] + "px," + at[1] + "px," + at[2] + "px)";
    parent.appendChild(g);
    skip = skip || {};
    var f = {};
    if (!skip.front) f.front = face3(g, "f3--front", w, h, "translateZ(" + d / 2 + "px)");
    if (!skip.back) f.back = face3(g, "f3--back", w, h, "rotateY(180deg) translateZ(" + d / 2 + "px)");
    if (!skip.left) f.left = face3(g, "f3--side f3--l", d, h, "rotateY(-90deg) translateZ(" + w / 2 + "px)");
    if (!skip.right) f.right = face3(g, "f3--side f3--r", d, h, "rotateY(90deg) translateZ(" + w / 2 + "px)");
    if (!skip.top) f.top = face3(g, "f3--top", w, d, "rotateX(90deg) translateZ(" + h / 2 + "px)");
    if (!skip.bottom) f.bottom = face3(g, "f3--bot", w, d, "rotateX(-90deg) translateZ(" + h / 2 + "px)");
    return { el: g, f: f };
  }

  /* the board on top of a server: the API in the middle, its modules around it, and what it talks to along the back */
  function rackBoard(face, u, w, d) {
    face.classList.add("rkb");
    var NS = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "rkb__svg");
    svg.setAttribute("viewBox", "0 0 " + w + " " + d);
    face.appendChild(svg);
    var cx = w / 2, cy = d * 0.56;
    var slots = [[0.17, 0.34], [0.83, 0.34], [0.15, 0.56], [0.85, 0.56], [0.17, 0.79], [0.83, 0.79], [0.5, 0.88]];
    var items = [];
    function chip(cls, txt, x, y) {
      var c = document.createElement("span");
      c.className = "rkb__c " + cls;
      c.textContent = txt;
      c.style.left = x.toFixed(1) + "px";
      c.style.top = y.toFixed(1) + "px";
      face.appendChild(c);
      return c;
    }
    function trace(dpath) {
      var p = document.createElementNS(NS, "path");
      p.setAttribute("d", dpath);
      p.setAttribute("class", "rkb__t");
      svg.appendChild(p);
      return p;
    }
    u.mods.forEach(function (m, i) {
      var s = slots[i % slots.length], x = s[0] * w, y = s[1] * d;
      var t = trace("M" + cx + " " + cy + " H" + x.toFixed(1) + " V" + y.toFixed(1));
      items.push({ c: chip("rkb__mod", m, x, y), t: t });
    });
    var n = u.ext.length, ey = d * 0.085;
    u.ext.forEach(function (e, i) {
      var x = w * (0.14 + (n === 1 ? 0.36 : (0.72 * i) / (n - 1)));
      var t = trace("M" + cx + " " + cy + " V" + (d * 0.2).toFixed(1) + " H" + x.toFixed(1) + " V" + ey.toFixed(1));
      items.push({ c: chip("rkb__ext", e, x, ey), t: t });
    });
    var core = chip("rkb__core", u.core, cx, cy);
    core.innerHTML = "<i>" + u.id + "</i>" + u.core;
    return { core: core, items: items };
  }

  /* the front panel of one unit in the rack */
  var RACK_SPEC = [{ k: "patch", h: 36 }, { k: "app", h: 80, i: 0 }, { k: "app", h: 80, i: 1 }, { k: "app", h: 80, i: 2 }, { k: "cache", h: 56 }, { k: "db", h: 112 }];
  function rackFront(fr, s) {
    if (s.k === "patch") {
      var ports = "";
      for (var q = 0; q < 24; q++) ports += "<i></i>";
      fr.innerHTML = '<span class="ru__ports">' + ports + "</span>";
    } else if (s.k === "app") {
      var u = RACK[s.i];
      fr.innerHTML = '<i class="ru__led"></i><i class="ru__led ru__led--act"></i><b class="ru__id">' + u.id + '</b><span class="ru__nm">' + u.nm + '</span><span class="ru__vent"></span><span class="ru__pull" aria-hidden="true"></span>';
    } else if (s.k === "cache") {
      fr.innerHTML = '<i class="ru__led ru__led--on"></i><i class="ru__led ru__led--act ru__led--fast"></i><b class="ru__id">CACHE-01</b><span class="ru__nm">redis</span><span class="ru__vent"></span>';
    } else {
      var bays = "";
      for (var k = 0; k < 8; k++) bays += '<span class="ru__bay"><i></i></span>';
      fr.innerHTML = '<i class="ru__led ru__led--on"></i><b class="ru__id">DB-01</b><span class="ru__nm">postgresql</span><span class="ru__bays">' + bays + "</span>";
    }
  }

  function initRack() {
    var sec = document.getElementById("rack");
    var stage = sec && sec.querySelector(".rack__stage");
    if (!sec || !stage) return;
    var cam = stage.querySelector(".rack__cam"), world = stage.querySelector(".rack__world");
    if (!cam || !world) return;
    var lis = sec.querySelectorAll(".rack__units li"), cnt = sec.querySelector(".rack__cnt");
    var RW = 560, RH = 640, RD = 440, UW = 496, UD = 390, GAP = 10, OUT = 300;
    if (PHONE) { sec.classList.add("is-list"); return; }
    sec.classList.add("is-3d");
    if (LITE) { initRackFlat(sec, stage, false); return; }

    /* floor, rack shell and its two front rails */
    face3(world, "rk__floor", 1500, 1100, "translateY(" + (RH / 2 + 1) + "px) rotateX(90deg)");
    var shell = box3(world, "rk", RW, RH, RD, [0, 0, 0], { front: true });
    shell.f.top.classList.add("rk__roof");
    [-1, 1].forEach(function (s) {
      box3(world, "rk__rail", 22, RH - 8, 14, [s * (RW / 2 - 18), 0, RD / 2 - 7], { back: true });
    });

    /* the units, top to bottom */
    var spec = RACK_SPEC;
    var total = spec.reduce(function (a, s) { return a + s.h; }, 0) + GAP * (spec.length - 1);
    var y = -total / 2, zU = RD / 2 - UD / 2 - 8, apps = [];
    spec.forEach(function (s) {
      var cyU = y + s.h / 2;
      y += s.h + GAP;
      var b = box3(world, "ru ru--" + s.k, UW, s.h, UD, [0, cyU, zU], { back: true, bottom: s.k !== "app" });
      rackFront(b.f.front, s);
      if (s.k === "app") {
        var board = rackBoard(b.f.top, RACK[s.i], UW, UD);
        apps.push({ b: b, cy: cyU, h: s.h, out: -1, lit: -1, up: false, board: board, li: lis[s.i] });
      }
    });

    var W = 0, H = 0, Sov = 1, Sf = 1;
    function size() {
      var r = stage.getBoundingClientRect();
      W = r.width || 1; H = r.height || 1;
      Sov = Math.min(W / 780, H / 840);
      Sf = Math.min((W * 0.86) / 560, (H * 0.86) / 440);
    }
    size();

    var px = 0, py = 0, pxT = 0, pyT = 0, raf = 0, visible = false, last = "";
    function frame() {
      raf = 0;
      var r = sec.getBoundingClientRect(), vh = window.innerHeight || 1;
      var p = clamp01(-r.top / Math.max(1, r.height - vh));
      var intro = io10(seg10(p, 0, 0.1)), outro = io10(seg10(p, 0.86, 1));
      var cur = -1, f = 0, k = 0, light = 0;
      for (var i = 0; i < apps.length; i++) {
        var a = 0.1 + i * 0.25;
        if (p >= a && p < a + 0.25) {
          var t = (p - a) / 0.25;
          cur = i;
          f = io10(seg10(t, 0, 0.32)) * (1 - io10(seg10(t, 0.8, 1)));
          k = io10(seg10(t, 0.02, 0.3)) * (1 - io10(seg10(t, 0.82, 0.98)));
          light = seg10(t, 0.3, 0.72);
        }
      }
      apps.forEach(function (ap, j) {
        var out = j === cur ? k : 0;
        if (Math.abs(out - ap.out) > 0.001) {
          ap.out = out;
          ap.b.el.style.transform = "translate3d(0px," + ap.cy + "px," + (zU + out * OUT).toFixed(1) + "px)";
          ap.b.el.classList.toggle("is-out", out > 0.02);
        }
        var L = j === cur ? light : (ap.up ? 1 : 0);
        var n = ap.board.items.length, on = Math.round(L * n);
        if (on !== ap.lit) {
          ap.lit = on;
          ap.board.items.forEach(function (it, q) {
            it.c.classList.toggle("on", q < on);
            it.t.classList.toggle("on", q < on);
          });
          ap.board.core.classList.toggle("on", on > 0);
          if (on >= n && !ap.up) {
            ap.up = true;
            ap.b.el.classList.add("is-up");
            if (COARSE) buzz(6);
          }
        }
        if (ap.li) {
          ap.li.classList.toggle("is-on", j === cur);
          ap.li.classList.toggle("is-done", ap.up && j !== cur);
        }
      });
      var ups = apps.filter(function (ap) { return ap.up; }).length;
      var txt = ups + " / " + apps.length;
      if (cnt && txt !== last) { last = txt; cnt.textContent = txt; }
      sec.classList.toggle("is-between", cur < 0);
      sec.classList.toggle("is-all", ups === apps.length);

      /* the camera: far and turned at first, then down onto the open drawer, then back out */
      var c = { S: Sov, rx: lerp10(-4, -12, intro), ry: lerp10(-60, -30, intro) + outro * 18, z: lerp10(-1500, -120, intro) + outro * 30, tx: 0, ty: 0, tz: 0 };
      if (cur >= 0) {
        var ap0 = apps[cur];
        var fc = { S: Sf, rx: -44, ry: -12 + cur * 6, z: 0, tx: 0, ty: ap0.cy - ap0.h / 2 + 24, tz: zU + OUT + 18 };
        Object.keys(c).forEach(function (key) { c[key] = lerp10(c[key], fc[key], f); });
      }
      px += (pxT - px) * 0.08;
      py += (pyT - py) * 0.08;
      c.ry += px * 9;
      c.rx += py * 6;
      cam.style.transform = "scale3d(" + c.S.toFixed(4) + "," + c.S.toFixed(4) + "," + c.S.toFixed(4) + ") translateZ(" + c.z.toFixed(1) + "px) rotateX(" + c.rx.toFixed(2) + "deg) rotateY(" + c.ry.toFixed(2) + "deg) translate3d(" + (-c.tx).toFixed(1) + "px," + (-c.ty).toFixed(1) + "px," + (-c.tz).toFixed(1) + "px)";
      if (visible && (Math.abs(pxT - px) > 0.002 || Math.abs(pyT - py) > 0.002)) ask();
    }
    function ask() { if (!raf) raf = requestAnimationFrame(frame); }
    window.addEventListener("scroll", function () { if (visible) ask(); }, { passive: true });
    var rz;
    window.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(function () { size(); ask(); }, 120); });
    onView(sec, function (v) { visible = v; if (v) { size(); ask(); } }, { threshold: 0 });
    if (FINE) {
      stage.addEventListener("pointermove", function (e) {
        var r = stage.getBoundingClientRect();
        pxT = ((e.clientX - r.left) / r.width - 0.5) * 2;
        pyT = ((e.clientY - r.top) / r.height - 0.5) * 2;
        ask();
      });
      stage.addEventListener("pointerleave", function () { pxT = 0; pyT = 0; ask(); });
    }
    frame();
  }

  /* ── The rack on a phone or a touch screen: the same three servers, drawn flat so that every phone browser
        shows it. Scrolling lights one server at a time, pulls it forward, and flips its board up to read.
        With reduced motion it is a still picture of the rack with all three servers up. ── */
  function initRackFlat(sec, stage, still) {
    var lis = sec.querySelectorAll(".rack__units li"), cnt = sec.querySelector(".rack__cnt");
    var CW = 560, CH = 532, UW = 496, UD = 390;
    sec.classList.add("is-flat");
    stage.innerHTML = "";
    var root = document.createElement("div");
    root.className = "rkf";
    stage.appendChild(root);
    var cab = document.createElement("div");
    cab.className = "rkf__cab";
    root.appendChild(cab);
    var apps = [];
    RACK_SPEC.forEach(function (s) {
      var u = document.createElement("div");
      u.className = "ru ru--" + s.k + " rkf__u";
      var fr = document.createElement("div");
      fr.className = "f3 f3--front";
      fr.style.height = s.h + "px";
      u.appendChild(fr);
      cab.appendChild(u);
      rackFront(fr, s);
      if (s.k !== "app") return;
      var bd = document.createElement("div");
      bd.className = "rkf__board";
      root.appendChild(bd);
      var board = rackBoard(bd, RACK[s.i], UW, UD);
      apps.push({ u: u, bd: bd, board: board, li: lis[s.i], out: -1, lit: -1, up: false, shown: false });
    });

    var W = 0, H = 0, S = 1, SB = 1;
    function size() {
      var r = stage.getBoundingClientRect();
      W = r.width || 1; H = r.height || 1;
      if (still) H = W * (CH / CW);
      S = Math.min((W * 0.96) / CW, (H * 0.96) / CH);
      SB = Math.min((W * 0.98) / UW, Math.max(60, H - 110) / UD);
    }
    size();

    function light(ap, L) {
      var n = ap.board.items.length, on = Math.round(L * n);
      if (on === ap.lit) return;
      ap.lit = on;
      ap.board.items.forEach(function (it, q) {
        it.c.classList.toggle("on", q < on);
        it.t.classList.toggle("on", q < on);
      });
      ap.board.core.classList.toggle("on", on > 0);
      if (on >= n && !ap.up) {
        ap.up = true;
        ap.u.classList.add("is-up");
        if (!still && COARSE) buzz(6);
      }
    }

    if (still) {
      sec.classList.add("is-still", "is-all");
      cab.style.transform = "translate(-50%, -50%) scale(" + S.toFixed(4) + ")";
      apps.forEach(function (ap) { light(ap, 1); });
      if (cnt) cnt.textContent = apps.length + " / " + apps.length;
      var rs;
      window.addEventListener("resize", function () {
        clearTimeout(rs);
        rs = setTimeout(function () { size(); cab.style.transform = "translate(-50%, -50%) scale(" + S.toFixed(4) + ")"; }, 120);
      });
      return;
    }

    var raf = 0, visible = false, last = "";
    function frame() {
      raf = 0;
      var r = sec.getBoundingClientRect(), vh = window.innerHeight || 1;
      var p = clamp01(-r.top / Math.max(1, r.height - vh));
      /* the rack rises in while the section comes up the screen, so it is there as soon as the title is */
      var intro = io10(clamp01((vh - r.top) / (vh * 0.8)));
      var cur = -1, f = 0, k = 0, lt = 0;
      for (var i = 0; i < apps.length; i++) {
        var a = 0.1 + i * 0.25;
        if (p >= a && p < a + 0.25) {
          var t = (p - a) / 0.25;
          cur = i;
          f = io10(seg10(t, 0.08, 0.34)) * (1 - io10(seg10(t, 0.8, 0.97)));
          k = io10(seg10(t, 0, 0.2)) * (1 - io10(seg10(t, 0.86, 1)));
          lt = seg10(t, 0.3, 0.72);
        }
      }

      /* the cabinet: rises in, then shrinks to a small map at the top while a board is open below it */
      var bh = UD * SB, csOpen = Math.min(S, Math.max(0.12, (H - bh - 12) / CH));
      var cs = lerp10(S * (0.9 + 0.1 * intro), csOpen, f);
      var lift = -Math.max(0, H / 2 - (CH * cs) / 2) * f;
      cab.style.transform = "translate(-50%, -50%) translateY(" + ((1 - intro) * 40 + lift).toFixed(1) + "px) scale(" + cs.toFixed(4) + ")";
      cab.style.opacity = intro.toFixed(3);

      apps.forEach(function (ap, j) {
        var out = j === cur ? k : 0;
        if (Math.abs(out - ap.out) > 0.001) {
          ap.out = out;
          ap.u.style.transform = out > 0.001 ? "scale(" + (1 + 0.05 * out).toFixed(4) + ")" : "";
          ap.u.classList.toggle("is-out", out > 0.02);
        }
        /* its board flips up from below like a lid */
        var fo = j === cur ? f : 0;
        if (fo > 0.002) {
          var dy = Math.max(0, H / 2 - bh / 2);
          ap.bd.style.transform = "translate(-50%, -50%) translateY(" + (dy + (1 - fo) * 50).toFixed(1) + "px) perspective(1100px) rotateX(" + ((1 - fo) * 72).toFixed(2) + "deg) scale(" + SB.toFixed(4) + ")";
          ap.bd.style.opacity = Math.min(1, fo * 1.6).toFixed(3);
          if (!ap.shown) { ap.shown = true; ap.bd.classList.add("is-shown"); }
        } else if (ap.shown) {
          ap.shown = false;
          ap.bd.classList.remove("is-shown");
          ap.bd.style.opacity = "0";
        }
        light(ap, j === cur ? lt : (ap.up ? 1 : 0));
        if (ap.li) {
          ap.li.classList.toggle("is-on", j === cur);
          ap.li.classList.toggle("is-done", ap.up && j !== cur);
        }
      });
      var ups = apps.filter(function (ap) { return ap.up; }).length;
      var txt = ups + " / " + apps.length;
      if (cnt && txt !== last) { last = txt; cnt.textContent = txt; }
      sec.classList.toggle("is-between", cur < 0);
      sec.classList.toggle("is-all", ups === apps.length);
    }
    function ask() { if (!raf) raf = requestAnimationFrame(frame); }
    window.addEventListener("scroll", function () { if (visible) ask(); }, { passive: true });
    var rz;
    window.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(function () { size(); ask(); }, 120); });
    onView(sec, function (v) { visible = v; if (v) { size(); ask(); } }, { threshold: 0 });
    frame();
  }

  /* with reduced motion the rack is still drawn, as a picture */
  function initRackStill() {
    var sec = document.getElementById("rack");
    var stage = sec && sec.querySelector(".rack__stage");
    if (!sec || !stage) return;
    if (PHONE) { sec.classList.add("is-list"); return; }
    initRackFlat(sec, stage, true);
  }

  /* ── Headings with depth: each letter flips up out of the page, the letters keep a thickness
        that leans toward the middle of the screen as you scroll, and on a desktop they rise under the pointer ── */
  function initHeads3D() {
    var heads = [];
    each(".sec .h2", function (h) {
      if (h.getAttribute("data-3d")) return;
      h.setAttribute("data-3d", "1");
      var n = 0, chars = [];
      var lines = h.querySelectorAll(".ln > span");
      var label = lines.length ? Array.prototype.map.call(lines, function (l) { return l.textContent; }).join(" ") : h.textContent;
      h.setAttribute("aria-label", label.replace(/\s+/g, " ").trim());
      var roots = lines.length ? Array.prototype.slice.call(lines) : [h];
      roots.forEach(function (root) {
        var flat = [];
        (function walk(node, cls) {
          Array.prototype.forEach.call(node.childNodes, function (c) {
            if (c.nodeType === 3) {
              for (var i = 0; i < c.textContent.length; i++) flat.push([c.textContent.charAt(i), cls]);
            } else if (c.nodeType === 1) {
              walk(c, (cls + " " + (c.getAttribute("class") || "")).trim());
            }
          });
        })(root, "");
        root.textContent = "";
        var wd = null;
        flat.forEach(function (pair) {
          if (/\s/.test(pair[0])) {
            if (wd) { root.appendChild(document.createTextNode(" ")); wd = null; }
            return;
          }
          if (!wd) { wd = document.createElement("span"); wd.className = "wd"; root.appendChild(wd); }
          var ch = document.createElement("span");
          ch.className = "ch" + (pair[1] ? " " + pair[1] : "");
          ch.textContent = pair[0];
          ch.style.setProperty("--i", n++);
          wd.appendChild(ch);
          chars.push(ch);
        });
      });
      h.classList.add("h3d");
      heads.push({ h: h, chars: chars, n: n, on: false, ex: 9, ey: 9 });
    });
    if (!heads.length) return;

    /* the entry flip runs once; after it the letters answer the pointer quickly */
    heads.forEach(function (o) {
      var set = false;
      onView(o.h, function (v) {
        o.on = v;
        if (v) ask();
        if (!v || set) return;
        set = true;
        setTimeout(function () { o.h.classList.add("is-set"); }, 1300 + o.n * 32);
      }, { threshold: 0 });
    });

    var raf = 0, mx = 0;
    function frame() {
      raf = 0;
      var vh = window.innerHeight || 1, vw = window.innerWidth || 1;
      heads.forEach(function (o) {
        if (!o.on) return;
        var r = o.h.getBoundingClientRect();
        var sy = Math.max(-1, Math.min(1, (r.top + r.height / 2 - vh / 2) / (vh / 2)));
        var sx = Math.max(-1, Math.min(1, (r.left + r.width / 2 - vw / 2) / (vw / 2)));
        var ey = 0.45 - sy * 0.75, ex = -sx * 0.4 - mx * 0.6;
        if (Math.abs(ey - o.ey) > 0.02 || Math.abs(ex - o.ex) > 0.02) {
          o.ey = ey; o.ex = ex;
          o.h.style.setProperty("--ey", ey.toFixed(3));
          o.h.style.setProperty("--ex", ex.toFixed(3));
        }
      });
    }
    function ask() { if (!raf) raf = requestAnimationFrame(frame); }
    window.addEventListener("scroll", ask, { passive: true });
    frame();

    if (!FINE) return;
    window.addEventListener("pointermove", function (e) {
      mx = (e.clientX / (window.innerWidth || 1) - 0.5) * 2;
      ask();
    }, { passive: true });
    heads.forEach(function (o) {
      var boxes = null;
      o.h.addEventListener("pointerenter", function () {
        boxes = o.chars.map(function (c) { var r = c.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.height]; });
      });
      o.h.addEventListener("pointermove", function (e) {
        if (!boxes || !o.h.classList.contains("is-set")) return;
        o.chars.forEach(function (c, i) {
          var b = boxes[i], dx = Math.abs(e.clientX - b[0]), dy = Math.abs(e.clientY - b[1]);
          var v = Math.max(0, 1 - dx / (b[2] * 1.1)) * (dy < b[2] ? 1 : 0);
          c.style.setProperty("--h", v.toFixed(2));
        });
      });
      o.h.addEventListener("pointerleave", function () {
        boxes = null;
        o.chars.forEach(function (c) { c.style.setProperty("--h", "0"); });
      });
    });
  }

  /* ── The toolbox: every tool mark is a disc with weight. They drop in when the box comes into view,
        roll and stack, can be grabbed and thrown, jump when you scroll hard, and slide when a phone tilts ── */
  function initPit() {
    var fig = document.querySelector(".pit"), TL = window.TOOLS;
    var cv = fig && fig.querySelector(".pit__cv"), tip = fig && fig.querySelector(".pit__tip");
    if (!fig || !cv || !TL || !TL.length || !cv.getContext) return;
    var ctx = cv.getContext("2d");
    if (!ctx) return;
    fig.classList.add("is-live");
    var DPR = Math.min(window.devicePixelRatio || 1, 2), W = 0, H = 0, R = 30, G = 2200;
    var bodies = [], grab = null, gx = 0, raf = 0, lastT = 0, visible = false, dropped = false, quiet = 0;
    var hist = [], downAt = null;
    TL.forEach(function (t) {
      var dark = parseInt(t.hex.slice(0, 2), 16) * 0.3 + parseInt(t.hex.slice(2, 4), 16) * 0.59 + parseInt(t.hex.slice(4, 6), 16) * 0.11 < 60;
      bodies.push({ t: t, x: 0, y: -999, vx: 0, vy: 0, a: 0, w: 0, r: R, inb: false, live: false,
        col: dark ? "#f2f2f5" : "#" + t.hex, p: t.path && window.Path2D ? new window.Path2D(t.path) : null });
    });
    function size() {
      var r = cv.getBoundingClientRect();
      W = Math.max(200, r.width);
      H = Math.max(160, r.height);
      cv.width = Math.round(W * DPR);
      cv.height = Math.round(H * DPR);
      R = W < 600 ? Math.max(19, Math.min(26, W / 15)) : Math.max(20, Math.min(34, W / 22));
      G = H * (W < 600 ? 4.5 : 6);
      bodies.forEach(function (b) {
        b.r = R * (b.t.ring === 1 ? 1.18 : b.t.ring === 2 ? 1.04 : 0.92);
        if (b.live) { b.x = Math.max(b.r, Math.min(W - b.r, b.x)); b.y = Math.min(H - b.r, b.y); }
      });
    }
    function drop() {
      if (dropped) return;
      dropped = true;
      /* on a narrow box they fall in columns, so the pile settles into neat rows */
      var cols = Math.max(3, Math.floor(W / (R * 2.25)));
      bodies.forEach(function (b, i) {
        setTimeout(function () {
          b.x = W < 600 ? (((i % cols) + 0.5) * W) / cols + (Math.random() - 0.5) * 4 : b.r + Math.random() * (W - 2 * b.r);
          b.y = -b.r - 10;
          b.vx = (Math.random() - 0.5) * 240;
          b.vy = 0;
          b.w = (Math.random() - 0.5) * 6;
          b.live = true;
          wake();
        }, i * 90);
      });
    }
    function wall(b, nx, ny, e) {
      var rcx = -nx * b.r, rcy = -ny * b.r;
      var vcx = b.vx - b.w * rcy, vcy = b.vy + b.w * rcx;
      var vn = vcx * nx + vcy * ny;
      if (vn >= 0) return;
      var m = b.r * b.r, I = 0.5 * m * b.r * b.r;
      var jn = -(1 + e) * vn * m;
      b.vx += (jn * nx) / m; b.vy += (jn * ny) / m;
      var tx = -ny, ty = nx, vt = vcx * tx + vcy * ty;
      var jt = -vt / (1 / m + (b.r * b.r) / I);
      var lim = 0.5 * jn;
      jt = Math.max(-lim, Math.min(lim, jt));
      b.vx += (jt * tx) / m; b.vy += (jt * ty) / m;
      b.w += (rcx * (jt * ty) - rcy * (jt * tx)) / I;
    }
    function step(dt) {
      bodies.forEach(function (b) {
        if (!b.live) return;
        if (b === grab) return;
        b.vy += G * dt;
        b.vx += gx * G * dt;
        b.vx *= 0.999; b.vy *= 0.999; b.w *= 0.996;
        b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt;
        if (b.y > b.r) b.inb = true;
      });
      for (var i = 0; i < bodies.length; i++) {
        var A = bodies[i];
        if (!A.live) continue;
        for (var j = i + 1; j < bodies.length; j++) {
          var B = bodies[j];
          if (!B.live) continue;
          var dx = B.x - A.x, dy = B.y - A.y, rr = A.r + B.r, d2 = dx * dx + dy * dy;
          if (d2 >= rr * rr || d2 < 0.0001) continue;
          var d = Math.sqrt(d2), nx = dx / d, ny = dy / d, pen = rr - d;
          var ma = A === grab ? 0 : 1 / (A.r * A.r), mb = B === grab ? 0 : 1 / (B.r * B.r);
          if (ma + mb === 0) continue;
          var corr = Math.max(0, pen - 0.3) / (ma + mb) * 0.8;
          A.x -= nx * corr * ma; A.y -= ny * corr * ma;
          B.x += nx * corr * mb; B.y += ny * corr * mb;
          var rax = nx * A.r, ray = ny * A.r, rbx = -nx * B.r, rby = -ny * B.r;
          var vax = A.vx - A.w * ray, vay = A.vy + A.w * rax;
          var vbx = B.vx - B.w * rby, vby = B.vy + B.w * rbx;
          var rvx = vbx - vax, rvy = vby - vay, vn = rvx * nx + rvy * ny;
          if (vn >= 0) continue;
          var jn = (-(1 + 0.35) * vn) / (ma + mb);
          A.vx -= jn * nx * ma; A.vy -= jn * ny * ma;
          B.vx += jn * nx * mb; B.vy += jn * ny * mb;
          var tx = -ny, ty = nx, vt = rvx * tx + rvy * ty;
          var Ia = ma ? 1 / (0.5 * A.r * A.r * A.r * A.r) : 0, Ib = mb ? 1 / (0.5 * B.r * B.r * B.r * B.r) : 0;
          var jt = -vt / (ma + mb + A.r * A.r * Ia + B.r * B.r * Ib);
          var lim = 0.3 * jn;
          jt = Math.max(-lim, Math.min(lim, jt));
          A.vx -= jt * tx * ma; A.vy -= jt * ty * ma;
          B.vx += jt * tx * mb; B.vy += jt * ty * mb;
          A.w += (rax * (-jt * ty) - ray * (-jt * tx)) * Ia;
          B.w += (rbx * (jt * ty) - rby * (jt * tx)) * Ib;
        }
      }
      bodies.forEach(function (b) {
        if (!b.live || b === grab) return;
        if (b.y > H - b.r) { b.y = H - b.r; wall(b, 0, -1, 0.3); }
        if (b.x < b.r) { b.x = b.r; wall(b, 1, 0, 0.45); }
        if (b.x > W - b.r) { b.x = W - b.r; wall(b, -1, 0, 0.45); }
        if (b.inb && b.y < b.r) { b.y = b.r; wall(b, 0, 1, 0.3); }
      });
      if (W < 600) relax();
    }
    /* pushes overlapping marks apart and keeps them inside the box; no change to their speed */
    function relax() {
      for (var it = 0; it < 3; it++) {
        for (var i = 0; i < bodies.length; i++) {
          var A = bodies[i];
          if (!A.live) continue;
          for (var j = i + 1; j < bodies.length; j++) {
            var B = bodies[j];
            if (!B.live) continue;
            var dx = B.x - A.x, dy = B.y - A.y, rr = A.r + B.r, d2 = dx * dx + dy * dy;
            if (d2 >= rr * rr) continue;
            var d = Math.sqrt(d2) || 0.01, nx = d2 ? dx / d : 1, ny = d2 ? dy / d : 0, pen = rr - d;
            var ma = A === grab ? 0 : 1, mb = B === grab ? 0 : 1;
            if (ma + mb === 0) continue;
            var c = pen / (ma + mb);
            A.x -= nx * c * ma; A.y -= ny * c * ma;
            B.x += nx * c * mb; B.y += ny * c * mb;
          }
        }
        bodies.forEach(function (b) {
          if (!b.live || b === grab) return;
          if (b.y > H - b.r) b.y = H - b.r;
          if (b.x < b.r) b.x = b.r;
          if (b.x > W - b.r) b.x = W - b.r;
        });
      }
    }
    function draw() {
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.clearRect(0, 0, W, H);
      bodies.forEach(function (b) {
        if (!b.live || b.y < -b.r * 2) return;
        var held = b === grab, rr = b.r * (held ? 1.08 : 1);
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.fillStyle = "rgba(0,0,0,.35)";
        ctx.beginPath(); ctx.arc(0, rr * 0.12, rr, 0, Math.PI * 2); ctx.fill();
        ctx.rotate(b.a);
        ctx.fillStyle = "#17171f";
        ctx.beginPath(); ctx.arc(0, 0, rr, 0, Math.PI * 2); ctx.fill();
        ctx.lineWidth = held ? 2.5 : 1.5;
        ctx.strokeStyle = held ? "#ff3f1c" : "rgba(255,255,255,.16)";
        ctx.stroke();
        ctx.fillStyle = b.col;
        if (b.p) {
          var s = (rr * 1.04) / 24;
          ctx.scale(s, s);
          ctx.translate(-12, -12);
          ctx.fill(b.p);
        } else {
          ctx.font = "400 " + Math.round(rr * 1.05) + "px Anton, Impact, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(b.t.name.charAt(0), 0, rr * 0.06);
        }
        ctx.restore();
      });
    }
    function moving() {
      if (grab) return true;
      return bodies.some(function (b) { return b.live && (Math.abs(b.vx) + Math.abs(b.vy) > 6 || Math.abs(b.w) > 0.08 || b.y < 0); });
    }
    function loop(now) {
      raf = 0;
      var dt = Math.min(0.033, lastT ? (now - lastT) / 1000 : 0.016);
      lastT = now;
      var subs = 4;
      for (var s = 0; s < subs; s++) step(dt / subs);
      draw();
      quiet = moving() ? 0 : quiet + dt;
      if (visible && quiet < 0.6) raf = requestAnimationFrame(loop);
      else lastT = 0;
    }
    function wake() { quiet = 0; if (!raf && visible) { lastT = 0; raf = requestAnimationFrame(loop); } }

    function at(e) { var r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    function hit(x, y) {
      for (var i = bodies.length - 1; i >= 0; i--) {
        var b = bodies[i];
        if (b.live && (b.x - x) * (b.x - x) + (b.y - y) * (b.y - y) < b.r * b.r * 1.2) return b;
      }
      return null;
    }
    var tilt = false;
    function askTilt() {
      if (tilt || !COARSE || !window.DeviceOrientationEvent) return;
      tilt = true;
      var DOE = window.DeviceOrientationEvent;
      function on() { window.addEventListener("deviceorientation", function (ev) { if (!visible || ev.gamma == null) return; var g = Math.max(-0.9, Math.min(0.9, Math.sin((ev.gamma * Math.PI) / 180) * 1.3)); if (Math.abs(g - gx) > 0.03) { gx = g; wake(); } }); }
      if (typeof DOE.requestPermission === "function") DOE.requestPermission().then(function (s) { if (s === "granted") on(); }).catch(function () { /* not allowed */ });
      else on();
    }
    cv.addEventListener("touchstart", function (e) {
      var t = e.touches[0], r = cv.getBoundingClientRect();
      if (t && hit(t.clientX - r.left, t.clientY - r.top)) e.preventDefault();
    }, { passive: false });
    cv.addEventListener("pointerdown", function (e) {
      askTilt();
      var p = at(e), b = hit(p[0], p[1]);
      if (!b) return;
      grab = b;
      b.inb = true;
      b.gox = b.x - p[0]; b.goy = b.y - p[1];
      hist = [[p[0], p[1], performance.now()]];
      downAt = [p[0], p[1], performance.now()];
      try { cv.setPointerCapture(e.pointerId); } catch (err) { /* fine */ }
      cv.classList.add("is-grab");
      if (COARSE) buzz(5);
      wake();
    });
    cv.addEventListener("pointermove", function (e) {
      var p = at(e);
      if (!grab) { if (FINE) cv.classList.toggle("is-over", !!hit(p[0], p[1])); return; }
      grab.x = Math.max(grab.r, Math.min(W - grab.r, p[0] + grab.gox));
      grab.y = Math.max(grab.r, Math.min(H - grab.r, p[1] + grab.goy));
      var now = performance.now();
      hist.push([p[0], p[1], now]);
      while (hist.length > 2 && now - hist[0][2] > 80) hist.shift();
      wake();
    });
    function release(e) {
      if (!grab) return;
      var b = grab, now = performance.now(), h0 = hist[0], p = at(e);
      var dtv = Math.max(16, now - h0[2]) / 1000;
      b.vx = Math.max(-2600, Math.min(2600, (p[0] - h0[0]) / dtv));
      b.vy = Math.max(-2600, Math.min(2600, (p[1] - h0[1]) / dtv));
      b.w = b.vx / b.r * 0.4;
      var tap = downAt && Math.hypot(p[0] - downAt[0], p[1] - downAt[1]) < 6 && now - downAt[2] < 260;
      if (tap) {
        b.vy = -G * 0.32;
        b.w = (Math.random() - 0.5) * 12;
        if (tip) tip.textContent = b.t.name + (b.t.used && b.t.used.length ? ": " + b.t.used.join(", ") : "");
      }
      grab = null;
      cv.classList.remove("is-grab");
      wake();
    }
    cv.addEventListener("pointerup", release);
    cv.addEventListener("pointercancel", release);

    /* a hard scroll makes the pile jump */
    var lastY = window.scrollY;
    window.addEventListener("scroll", function () {
      var yy = window.scrollY, v = yy - lastY;
      lastY = yy;
      if (!visible || !dropped || Math.abs(v) < 40) return;
      var kick = Math.max(-1, Math.min(1, v / 160));
      bodies.forEach(function (b) { if (b.live && b !== grab) { b.vy += kick * G * 0.12; b.vx += (Math.random() - 0.5) * 120; } });
      wake();
    }, { passive: true });

    var rz;
    window.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(function () { size(); draw(); wake(); }, 120); });
    size();
    onView(fig, function (v) {
      visible = v;
      if (v) { size(); drop(); wake(); }
    }, { threshold: 0.35 });
  }

  function initMotion() {
    if (REDUCE) { initRackStill(); return; }
    document.documentElement.classList.add("anim");
    if (LITE) document.documentElement.classList.add("lite");
    initPortrait();
    /* the hero numbers start at 00 and count up once the hero is in; a timer makes sure they always do */
    Array.prototype.forEach.call(document.querySelectorAll(".num dt"), function (dt) {
      dt.setAttribute("data-n", dt.textContent);
      dt.setAttribute("aria-label", dt.textContent);
      dt.textContent = "00";
    });
    setTimeout(heroAfter, 4000);
    initReveal();
    Array.prototype.forEach.call(document.querySelectorAll(".diagram"), function (fig) {
      if (!fig.animate) return;
      if (fig.querySelector(".dg")) initSystemDiagram(fig);
      else if (fig.querySelector(".flow")) initFlow(fig);
    });
    initScrollFx();
    initSpotlight();
    initHud();
    initPart3();
    initPhone();
    initPart5();
    if (!LITE) initArch();
    initPart7();
    initDepth();
    initRack();
    initHeads3D();
    initPit();
  }

  function start() {
    Array.prototype.forEach.call(document.querySelectorAll(".case__head"), function (h, i) {
      h.setAttribute("data-no", ("0" + (i + 1)).slice(-2));
    });
    fitWord();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitWord);
    var rz;
    window.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(fitWord, 120); });
    initNav();
    buildArch();
    buildRuns();
    initIndexCards();
    initMotion();
    initTerminal();
    initTerminalChips();
    initDock();
    initInspect();
    initTrace();
    runIntro();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
