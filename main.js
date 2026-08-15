(function () {
  'use strict';

  function safe(fn, name) {
    try { fn(); } catch (e) { console.warn('[Arte Crew]', name, 'failed:', e); }
  }

  function initYear() {
    var el = document.getElementById('year');
    if (el) el.textContent = new Date().getFullYear();
  }

  function initHeaderScroll() {
    var header = document.querySelector('.site-header');
    if (!header) return;
    function onScroll() {
      if (window.scrollY > 30) header.classList.add('is-scrolled');
      else header.classList.remove('is-scrolled');
    }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  function initMobileNav() {
    var toggle = document.querySelector('.nav-toggle');
    var panel = document.querySelector('.mobile-nav');
    if (!toggle || !panel) return;
    toggle.addEventListener('click', function () {
      var open = toggle.classList.toggle('is-open');
      panel.classList.toggle('is-open', open);
      document.body.style.overflow = open ? 'hidden' : '';
    });
    panel.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        toggle.classList.remove('is-open');
        panel.classList.remove('is-open');
        document.body.style.overflow = '';
      });
    });
  }

  function initActiveNav() {
    var links = document.querySelectorAll('.main-nav a[href^="#"]');
    var sections = [];
    links.forEach(function (a) {
      var id = a.getAttribute('href').slice(1);
      var sec = document.getElementById(id);
      if (sec) sections.push({ link: a, sec: sec });
    });
    if (!sections.length || !('IntersectionObserver' in window)) return;
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var match = sections.find(function (s) { return s.sec === entry.target; });
        if (!match) return;
        if (entry.isIntersecting) {
          sections.forEach(function (s) { s.link.classList.remove('is-active'); });
          match.link.classList.add('is-active');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(function (s) { obs.observe(s.sec); });
  }

  function initReveal() {
    var items = document.querySelectorAll('[data-reveal]');
    if (!items.length || !('IntersectionObserver' in window)) return;
    items.forEach(function (el) { el.classList.add('js-armed'); });
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.05, rootMargin: '0px 0px -80px 0px' });
    items.forEach(function (el) { obs.observe(el); });
    setTimeout(function () {
      items.forEach(function (el) { el.classList.add('is-visible'); });
    }, 6000);
  }

  function initCounters() {
    var nums = document.querySelectorAll('[data-count]');
    if (!nums.length || !('IntersectionObserver' in window)) return;
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        var target = parseInt(el.getAttribute('data-count'), 10) || 0;
        var duration = 1300;
        var startTime = null;
        function step(ts) {
          if (!startTime) startTime = ts;
          var progress = Math.min((ts - startTime) / duration, 1);
          var eased = 1 - Math.pow(1 - progress, 3);
          el.textContent = Math.round(target * eased);
          if (progress < 1) requestAnimationFrame(step);
          else el.textContent = target;
        }
        requestAnimationFrame(step);
        obs.unobserve(el);
      });
    }, { threshold: 0.4 });
    nums.forEach(function (el) { obs.observe(el); });
  }

  // Signature motif: an ink drop travels down a rail as the whole page scrolls,
  // landing in the ink cup once the reader reaches the bottom of the page.
  function initInkTrail() {
    var trail = document.querySelector('.ink-trail');
    var drop = trail && trail.querySelector('.drop');
    var rail = trail && trail.querySelector('.rail');
    var cupFill = document.getElementById('cupFill');
    if (!trail || !drop || !rail) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (window.innerWidth < 861) return;

    trail.classList.add('is-active');
    var ticking = false;
    var CUP_TOP = 9, CUP_BOTTOM = 20.7, CUP_MAX_FILL = CUP_BOTTOM - CUP_TOP;

    function update() {
      ticking = false;
      var railRect = rail.getBoundingClientRect();
      var trailRect = trail.getBoundingClientRect();
      var railHeight = railRect.height;
      var maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      var progress = maxScroll > 0 ? Math.min(Math.max(window.scrollY / maxScroll, 0), 1) : 0;
      var travel = railHeight * progress;
      var railTopWithinTrail = railRect.top - trailRect.top;
      drop.style.transform = 'translate(-50%, ' + (railTopWithinTrail + travel) + 'px)';
      drop.style.opacity = progress > 0.98 ? '0' : '1';

      if (cupFill) {
        var fillAmount = CUP_MAX_FILL * progress;
        cupFill.setAttribute('y', CUP_BOTTOM - fillAmount);
        cupFill.setAttribute('height', fillAmount);
      }
    }

    function onScroll() {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
  }

  function initContactForm() {
    var form = document.getElementById('contact-form');
    var summaryCard = document.getElementById('summary-card');
    var summaryText = document.getElementById('summary-text');
    var copyBtn = document.getElementById('summary-copy');
    if (!form || !summaryCard || !summaryText) return;

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var nombre = form.nombre.value.trim();
      var telefono = form.telefono.value.trim();
      var servicio = form.servicio.value;
      var mensaje = form.mensaje.value.trim();
      if (!nombre || !telefono) {
        form.reportValidity();
        return;
      }
      var lines = [
        'Hola Arte Crew, quiero reservar cita:',
        'Nombre: ' + nombre,
        'Teléfono: ' + telefono,
        'Me interesa: ' + servicio
      ];
      if (mensaje) lines.push('Idea: ' + mensaje);
      summaryText.textContent = lines.join('\n');
      summaryCard.classList.add('is-visible');
      summaryCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });

    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var text = summaryText.textContent;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () {
            copyBtn.textContent = 'Copiado ✓';
            setTimeout(function () { copyBtn.textContent = 'Copiar mensaje'; }, 2000);
          }).catch(function () {});
        }
      });
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    safe(initYear, 'initYear');
    safe(initHeaderScroll, 'initHeaderScroll');
    safe(initMobileNav, 'initMobileNav');
    safe(initActiveNav, 'initActiveNav');
    safe(initReveal, 'initReveal');
    safe(initCounters, 'initCounters');
    safe(initContactForm, 'initContactForm');
    safe(initInkTrail, 'initInkTrail');
  });
})();
