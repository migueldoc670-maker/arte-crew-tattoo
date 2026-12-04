/* IES Nuestra Señora de Alharilla — interacciones (IIFE, sin módulos) */
(function () {
  "use strict";

  function safe(fn, name) {
    try { fn(); } catch (e) { if (window.console) console.warn("[init] " + name + " falló:", e); }
  }

  /* Cabecera: fondo sólido al hacer scroll */
  function initHeader() {
    var header = document.querySelector("[data-header]");
    if (!header) return;
    var onScroll = function () { header.classList.toggle("is-solid", window.scrollY > 40); };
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

  /* Aparición al entrar en pantalla (con red de seguridad) */
  function initReveal() {
    var items = Array.prototype.slice.call(document.querySelectorAll(".reveal"));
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

  function init() {
    document.documentElement.classList.remove("no-js");
    safe(initHeader, "header");
    safe(initMenu, "menu");
    safe(initReveal, "reveal");
    safe(initCounters, "counters");
    safe(initNews, "news");
    safe(initParallax, "parallax");
    safe(initYear, "year");
    safe(initPending, "pending");
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
