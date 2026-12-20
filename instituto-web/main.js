/* IES Nuestra Señora de Alharilla — interacciones (IIFE, sin módulos) */
(function () {
  "use strict";

  function safe(fn, name) {
    try { fn(); } catch (e) { if (window.console) console.warn("[init] " + name + " falló:", e); }
  }

  // ---------- Seguridad ----------
  // Evita que otra web cargue esta dentro de un marco invisible (clickjacking).
  if (window.top !== window.self) {
    document.documentElement.style.display = "none";
    try { window.top.location = window.self.location.href; } catch (e) {}
  }
  // Formularios aún sin servicio: no envían nada a ningún sitio.
  function initForms() {
    Array.prototype.forEach.call(document.querySelectorAll("form.login-form, form.ampa-form"), function (f) {
      f.addEventListener("submit", function (e) { e.preventDefault(); });
    });
  }

  // ---------- Modo oscuro ----------
  function initTheme() {
    var root = document.documentElement;
    var btns = document.querySelectorAll("[data-theme-toggle]");
    function sync() {
      var dark = root.classList.contains("dark");
      btns.forEach(function (b) {
        b.setAttribute("aria-label", dark ? "Activar modo claro" : "Activar modo oscuro");
        b.setAttribute("aria-pressed", dark ? "true" : "false");
      });
    }
    function wanted() {
      var t = null;
      try { t = localStorage.getItem("alharilla-tema"); } catch (e) {}
      if (t === "dark") return true;
      if (t === "light") return false;
      return !!(window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches);
    }
    function apply(dark) {
      if (root.classList.contains("dark") === dark) { sync(); return; }
      root.classList.add("theme-switching");
      root.classList.toggle("dark", dark);
      sync();
      requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.remove("theme-switching"); }); });
    }
    btns.forEach(function (b) {
      b.addEventListener("click", function () {
        var dark = !root.classList.contains("dark");
        try { localStorage.setItem("alharilla-tema", dark ? "dark" : "light"); } catch (e) {}
        apply(dark);
      });
    });
    /* al volver atrás o cambiar en otra pestaña, aplicar el tema guardado sin recargar */
    window.addEventListener("pageshow", function () { apply(wanted()); });
    window.addEventListener("storage", function (e) { if (e.key === "alharilla-tema") apply(wanted()); });
    document.addEventListener("visibilitychange", function () { if (!document.hidden) apply(wanted()); });
    apply(wanted());
  }


  /* Cabecera: fondo sólido al hacer scroll */
  function initHeader() {
    var header = document.querySelector("[data-header]");
    if (!header) return;
    var solid = null;
    var onScroll = function () {
      var now = window.scrollY > 40;
      if (now !== solid) { solid = now; header.classList.toggle("is-solid", now); }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* Menú móvil */
  function initMenu() {
    var btn = document.querySelector("[data-burger]");
    var nav = document.querySelector("[data-nav]");
    if (!btn || !nav) return;
    var root = document.documentElement;
    var close = function () { root.classList.remove("menu-open"); btn.setAttribute("aria-expanded", "false"); };
    btn.addEventListener("click", function () {
      var open = root.classList.toggle("menu-open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.addEventListener("click", function (e) { if (e.target.closest("a")) close(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
  }

  /* Menús desplegables (clic en móvil y en ordenador; hover en ordenador por CSS) */
  function initDropdowns() {
    var dds = Array.prototype.slice.call(document.querySelectorAll(".dd"));
    if (!dds.length) return;
    var closeAll = function (except) {
      dds.forEach(function (dd) {
        if (dd === except) return;
        dd.classList.remove("open");
        var b = dd.querySelector(".dd-btn"); if (b) b.setAttribute("aria-expanded", "false");
      });
    };
    dds.forEach(function (dd) {
      var btn = dd.querySelector(".dd-btn");
      if (!btn) return;
      if (dd.querySelector('[aria-current="page"]')) dd.classList.add("has-current");
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        var open = !dd.classList.contains("open");
        closeAll(open ? dd : null);
        dd.classList.toggle("open", open);
        btn.setAttribute("aria-expanded", open ? "true" : "false");
      });
    });
    document.addEventListener("click", function (e) { if (!e.target.closest(".dd")) closeAll(null); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeAll(null); });
  }

  /* Aparición al entrar en pantalla (con red de seguridad) */
  function initReveal() {
    var items = Array.prototype.slice.call(document.querySelectorAll(".reveal, .pop"));
    if (!items.length) return;
    var showAll = function () { items.forEach(function (el) { el.classList.add("is-in"); }); };
    if (!("IntersectionObserver" in window)) { showAll(); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        var siblings = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
        el.style.transitionDelay = Math.min(siblings, 5) * 80 + "ms";
        el.classList.add("is-in");
        setTimeout(function () { el.style.transitionDelay = ""; }, 1300);
        io.unobserve(el);
      });
    }, { threshold: 0.05, rootMargin: "0px 0px -5% 0px" });
    items.forEach(function (el) { io.observe(el); });
    setTimeout(showAll, 6000);
  }

  /* Contadores de cifras */
  function initCounters() {
    var nums = document.querySelectorAll("[data-count]");
    if (!nums.length || !("IntersectionObserver" in window)) return;
    var run = function (el) {
      var target = parseInt(el.getAttribute("data-count"), 10) || 0;
      var start = null, dur = 1600;
      var step = function (t) {
        if (!start) start = t;
        var p = Math.min((t - start) / dur, 1);
        var eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(target * eased);
        if (p < 1) requestAnimationFrame(step); else el.textContent = target;
      };
      requestAnimationFrame(step);
    };
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { run(entry.target); io.unobserve(entry.target); }
      });
    }, { threshold: 0.05 });
    Array.prototype.forEach.call(nums, function (el) { io.observe(el); });
  }

  /* Carrusel de noticias (flechas) */
  function initNews() {
    var track = document.querySelector("[data-news-track]");
    if (!track) return;
    var move = function (dir) {
      var card = track.querySelector(".news-card");
      var w = card ? card.getBoundingClientRect().width + 22 : track.clientWidth * 0.8;
      track.scrollBy({ left: dir * w, behavior: "smooth" });
    };
    var prev = document.querySelector("[data-news-prev]");
    var next = document.querySelector("[data-news-next]");
    if (prev) prev.addEventListener("click", function () { move(-1); });
    if (next) next.addEventListener("click", function () { move(1); });

    /* Puntos indicadores */
    var dotsBox = document.querySelector("[data-news-dots]");
    var cards = track.querySelectorAll(".news-card");
    if (!dotsBox || !cards.length || dotsBox.children.length > 0) return;
    var dots = Array.prototype.map.call(cards, function (card, i) {
      var d = document.createElement("button");
      d.setAttribute("aria-label", "Noticia " + (i + 1));
      d.addEventListener("click", function () {
        var left = i === cards.length - 1 ? track.scrollWidth : card.offsetLeft - track.offsetLeft - 6;
        track.scrollTo({ left: left, behavior: "smooth" });
      });
      dotsBox.appendChild(d);
      return d;
    });
    var update = function () {
      var idx = 0, best = Infinity;
      Array.prototype.forEach.call(cards, function (c, i) {
        var dist = Math.abs(c.offsetLeft - track.offsetLeft - track.scrollLeft);
        if (dist < best) { best = dist; idx = i; }
      });
      var maxScroll = track.scrollWidth - track.clientWidth;
      if (track.scrollLeft >= maxScroll - 8) idx = cards.length - 1;
      else if (track.scrollLeft <= 8) idx = 0;
      dots.forEach(function (d, i) { d.classList.toggle("on", i === idx); });
    };
    update();
    var nt = false;
    track.addEventListener("scroll", function () {
      if (nt) return; nt = true;
      requestAnimationFrame(function () { update(); nt = false; });
    }, { passive: true });
  }

  /* Dibujitos que se mueven un poco con el ratón */
  function initDoodles() {
    var box = document.querySelector("[data-doodles]");
    if (!box || !window.matchMedia("(hover: hover)").matches) return;
    var items = box.querySelectorAll(".doodle");
    var mx = 0, my = 0, ticking = false;
    window.addEventListener("mousemove", function (e) {
      mx = e.clientX; my = e.clientY;
      if (ticking || window.scrollY > window.innerHeight) return;
      ticking = true;
      requestAnimationFrame(function () {
        var x = (mx / window.innerWidth - 0.5) * 2;
        var y = (my / window.innerHeight - 0.5) * 2;
        Array.prototype.forEach.call(items, function (el, i) {
          var depth = 8 + (i % 4) * 7;
          el.style.translate = (x * depth).toFixed(1) + "px " + (y * depth).toFixed(1) + "px";
        });
        ticking = false;
      });
    }, { passive: true });
  }

  /* Pausar animaciones que no se ven (menos trabajo = más fluido) */
  function initPause() {
    if (!("IntersectionObserver" in window)) return;
    var els = document.querySelectorAll(".hero, .ribbon, .social, .page-hero");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { en.target.classList.toggle("is-off", !en.isIntersecting); });
    }, { rootMargin: "100px" });
    Array.prototype.forEach.call(els, function (el) { io.observe(el); });
  }

  /* Botón volver arriba */
  function initToTop() {
    var btn = document.querySelector("[data-to-top]");
    if (!btn) return;
    var shown = null;
    window.addEventListener("scroll", function () {
      var now = window.scrollY > 700;
      if (now !== shown) { shown = now; btn.classList.toggle("show", now); }
    }, { passive: true });
    btn.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });
  }

  /* Parallax suave de la foto de portada */
  function initParallax() {
    var img = document.querySelector("[data-parallax]");
    if (!img) return;
    var ticking = false;
    window.addEventListener("scroll", function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        if (window.scrollY > window.innerHeight * 1.2) { ticking = false; return; }
        var y = Math.min(window.scrollY, window.innerHeight);
        img.style.translate = "0 " + (y * 0.18) + "px";
        ticking = false;
      });
    }, { passive: true });
  }

  /* Año del pie */
  function initYear() {
    var el = document.querySelector("[data-year]");
    if (el) el.textContent = new Date().getFullYear();
  }

  /* Enlaces aún sin dirección real: avisar en vez de recargar la página */
  function initPending() {
    document.addEventListener("click", function (e) {
      var a = e.target.closest("a[data-pending]");
      if (!a) return;
      e.preventDefault();
      if (a.dataset.noted) return;
      a.dataset.noted = "1";
      var tip = document.createElement("span");
      tip.textContent = " (enlace próximamente)";
      tip.style.opacity = ".7";
      tip.style.fontSize = ".8em";
      (a.querySelector("small") || a).appendChild(tip);
    });
  }

  /* Botones de compartir con la dirección de la página actual */
  function initShare() {
    var links = document.querySelectorAll("[data-share]");
    if (!links.length) return;
    var url = encodeURIComponent(location.href);
    var text = encodeURIComponent(document.title);
    var map = {
      fb: "https://www.facebook.com/sharer/sharer.php?u=" + url,
      x: "https://twitter.com/intent/tweet?url=" + url + "&text=" + text,
      wa: "https://wa.me/?text=" + text + "%20" + url
    };
    Array.prototype.forEach.call(links, function (a) { a.href = map[a.getAttribute("data-share")] || "#"; });
  }

  /* Visor de fotos a pantalla completa */
  function initLightbox() {
    var links = Array.prototype.slice.call(document.querySelectorAll("a[data-lightbox]"));
    if (!links.length || document.querySelector(".lb")) return;
    var box = document.createElement("div");
    box.className = "lb";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.innerHTML = '<button class="lb-close" aria-label="Cerrar">×</button><button class="lb-prev" aria-label="Anterior">‹</button><figure><img alt=""><figcaption></figcaption></figure><button class="lb-next" aria-label="Siguiente">›</button><span class="lb-count"></span>';
    document.body.appendChild(box);
    var img = box.querySelector("img"), cap = box.querySelector("figcaption"), count = box.querySelector(".lb-count");
    var group = [], idx = 0;
    var show = function (i) {
      idx = (i + group.length) % group.length;
      var a = group[idx];
      img.src = a.getAttribute("href");
      img.alt = (a.querySelector("img") || {}).alt || "";
      cap.textContent = a.getAttribute("data-caption") || "";
      count.textContent = group.length > 1 ? (idx + 1) + " / " + group.length : "";
      box.classList.toggle("single", group.length < 2);
    };
    var close = function () { box.classList.remove("open"); document.documentElement.style.overflow = ""; };
    links.forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        var name = a.getAttribute("data-lightbox");
        group = links.filter(function (l) { return l.getAttribute("data-lightbox") === name; });
        show(group.indexOf(a));
        box.classList.add("open");
        document.documentElement.style.overflow = "hidden";
      });
    });
    box.querySelector(".lb-close").addEventListener("click", close);
    box.querySelector(".lb-prev").addEventListener("click", function () { show(idx - 1); });
    box.querySelector(".lb-next").addEventListener("click", function () { show(idx + 1); });
    box.addEventListener("click", function (e) { if (e.target === box) close(); });
    document.addEventListener("keydown", function (e) {
      if (!box.classList.contains("open")) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") show(idx - 1);
      if (e.key === "ArrowRight") show(idx + 1);
    });
    var sx = null;
    box.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
    box.addEventListener("touchend", function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1));
      sx = null;
    });
  }

  /* Aviso de cookies (mismo texto que la web original) y contenido de terceros */
  function initCookies() {
    var KEY = "alharilla-cookies";
    var get = function () { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
    var set = function (v) { try { localStorage.setItem(KEY, v); } catch (e) {} };
    var frames = document.querySelectorAll("iframe[data-src]");

    function load(f) {
      if (f.getAttribute("src")) return;
      f.setAttribute("src", f.getAttribute("data-src"));
      var ph = f.parentNode.querySelector(".consent-ph");
      if (ph) ph.remove();
    }
    function placeholders() {
      Array.prototype.forEach.call(frames, function (f) {
        if (f.getAttribute("src") || f.parentNode.querySelector(".consent-ph")) return;
        var ph = document.createElement("div");
        ph.className = "consent-ph";
        var who = f.getAttribute("data-consent") === "YouTube" ? "YouTube" : "Google Maps";
        ph.innerHTML = '<span class="consent-ico">' + (who === "YouTube" ? "▶️" : "🗺️") + '</span>' +
          '<p>Este contenido de <strong>' + who + '</strong> puede usar cookies.</p>' +
          '<button type="button" class="btn">Cargar ' + (who === "YouTube" ? "vídeo" : "mapa") + '</button>';
        ph.querySelector("button").addEventListener("click", function () { load(f); });
        f.parentNode.appendChild(ph);
      });
    }
    function apply(v) {
      if (v === "all") Array.prototype.forEach.call(frames, load);
      else placeholders();
    }

    var bar = document.createElement("div");
    bar.className = "cookie-bar";
    bar.setAttribute("role", "dialog");
    bar.setAttribute("aria-label", "Aviso de cookies");
    bar.innerHTML = '<button type="button" class="cookie-x" aria-label="Cerrar">×</button>' +
      '<span class="cookie-ico" aria-hidden="true">🍪</span>' +
      '<p>Utilizamos cookies para permitir un correcto funcionamiento y seguro en nuestra página web, y para ofrecer la mejor experiencia posible al usuario.</p>' +
      '<div class="cookie-btns"><button type="button" class="btn cookie-min">Aceptar solo lo necesario</button>' +
      '<button type="button" class="btn cookie-all">Aceptar todo</button></div>';
    document.body.appendChild(bar);
    var open = function () { bar.classList.add("is-open"); };
    var close = function () { bar.classList.remove("is-open"); };
    bar.querySelector(".cookie-min").addEventListener("click", function () { set("necessary"); apply("necessary"); close(); });
    bar.querySelector(".cookie-all").addEventListener("click", function () { set("all"); apply("all"); close(); });
    bar.querySelector(".cookie-x").addEventListener("click", function () { if (!get()) { set("necessary"); apply("necessary"); } close(); });
    document.addEventListener("click", function (e) {
      var a = e.target.closest("a[data-cookies]");
      if (!a) return;
      e.preventDefault();
      open();
    });

    var v = get();
    apply(v === "all" ? "all" : "necessary");
    if (!v) setTimeout(open, 600);
  }

  function init() {
    document.documentElement.classList.remove("no-js");
    safe(initForms, "forms");
    safe(initTheme, "theme");
    safe(initHeader, "header");
    safe(initPause, "pause");
    safe(initMenu, "menu");
    safe(initDropdowns, "dropdowns");
    safe(initReveal, "reveal");
    safe(initCounters, "counters");
    safe(initNews, "news");
    safe(initParallax, "parallax");
    safe(initDoodles, "doodles");
    safe(initToTop, "to-top");
    safe(initShare, "share");
    safe(initLightbox, "lightbox");
    safe(initYear, "year");
    safe(initPending, "pending");
    safe(initCookies, "cookies");
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
