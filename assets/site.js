// LigeroNex site: menu, header state, reveal on scroll, network canvas, video glimpse, card glow.
// No tracking, no third parties. Respects prefers-reduced-motion.
(function () {
  var doc = document.documentElement;
  doc.classList.remove('no-js');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;

  // Mobile menu
  var menu = document.querySelector('.menu');
  var links = document.getElementById('nav-links');
  if (menu && links) {
    menu.addEventListener('click', function () {
      var open = links.classList.toggle('open');
      menu.setAttribute('aria-expanded', String(open));
    });
    links.addEventListener('click', function (e) {
      if (e.target.closest('a')) { links.classList.remove('open'); menu.setAttribute('aria-expanded', 'false'); }
    });
  }

  // Header background once scrolled
  var header = document.querySelector('.site-header');
  var onScroll = function () { if (header) header.classList.toggle('scrolled', window.scrollY > 12); };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // Reveal on scroll
  var items = document.querySelectorAll('.reveal');
  if (reduce || !hasIO) {
    items.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(function (el) { io.observe(el); });
    // Backstop: anything that has reached the viewport, or been scrolled past, is always shown.
    var pending = false;
    var sweep = function () {
      pending = false;
      var limit = window.innerHeight * 0.95;
      document.querySelectorAll('.reveal:not(.in)').forEach(function (el) {
        if (el.getBoundingClientRect().top < limit) { el.classList.add('in'); io.unobserve(el); }
      });
    };
    window.addEventListener('scroll', function () { if (!pending) { pending = true; requestAnimationFrame(sweep); } }, { passive: true });
    window.addEventListener('load', sweep);
  }

  // Card glow follows the pointer
  document.querySelectorAll('.glowcard').forEach(function (card) {
    card.addEventListener('pointermove', function (e) {
      var r = card.getBoundingClientRect();
      card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      card.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  // Network canvas: points of light joined by lines, drifting slowly
  function network(canvas) {
    var ctx = canvas.getContext('2d'); if (!ctx) return;
    var soft = canvas.classList.contains('net-soft');
    var hive = canvas.classList.contains('net-hive');
    var pts = [], w = 0, h = 0, raf = 0, running = false, mouse = null, last = 0;
    var LINK = soft ? 120 : 140;
    function size() {
      var r = canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width; h = r.height; if (!w || !h) return;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.round(Math.min(soft ? 60 : 120, (w * h) / (soft ? 20000 : 12000)));
      pts = [];
      for (var i = 0; i < n; i++) {
        pts.push({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 0.3, vy: (Math.random() - 0.5) * 0.3, r: Math.random() * 1.6 + 0.6, p: Math.random() * 6.28, gold: hive && Math.random() < 0.25 });
      }
    }
    function frame(t) {
      var dt = last ? Math.min((t - last) / 16.7, 3) : 1; last = t;
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < pts.length; i++) {
        var a = pts[i];
        if (!reduce) { a.x += a.vx * dt; a.y += a.vy * dt; }
        if (a.x < -20) a.x = w + 20; if (a.x > w + 20) a.x = -20; if (a.y < -20) a.y = h + 20; if (a.y > h + 20) a.y = -20;
        for (var j = i + 1; j < pts.length; j++) {
          var b = pts[j], dx = a.x - b.x, dy = a.y - b.y, d = dx * dx + dy * dy;
          if (d < LINK * LINK) {
            var al = (1 - Math.sqrt(d) / LINK) * (soft ? 0.18 : 0.3);
            ctx.strokeStyle = 'rgba(69,216,255,' + al.toFixed(3) + ')'; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
        if (mouse) {
          var mx = a.x - mouse.x, my = a.y - mouse.y, md = Math.sqrt(mx * mx + my * my);
          if (md < 180) { ctx.strokeStyle = 'rgba(255,194,74,' + ((1 - md / 180) * 0.45).toFixed(3) + ')'; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke(); }
        }
        var tw = reduce ? 0.8 : 0.55 + 0.45 * Math.sin(t / 900 + a.p);
        ctx.fillStyle = a.gold ? 'rgba(255,194,74,' + (0.85 * tw).toFixed(3) + ')' : 'rgba(150,225,255,' + (0.9 * tw).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, 6.283); ctx.fill();
      }
      if (running) raf = requestAnimationFrame(frame);
    }
    function start() { if (running || reduce) return; running = true; last = 0; raf = requestAnimationFrame(frame); }
    function stop() { running = false; cancelAnimationFrame(raf); }
    size();
    if (reduce) frame(0);
    var host = canvas.parentElement;
    host.addEventListener('pointermove', function (e) { var r = canvas.getBoundingClientRect(); mouse = { x: e.clientX - r.left, y: e.clientY - r.top }; });
    host.addEventListener('pointerleave', function () { mouse = null; });
    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { size(); if (reduce) frame(0); }, 150); });
    var onScreen = true;
    if (hasIO) { new IntersectionObserver(function (es) { es.forEach(function (e) { onScreen = e.isIntersecting; if (onScreen && !document.hidden) start(); else stop(); }); }).observe(canvas); }
    else start();
    document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else if (onScreen) start(); });
  }
  document.querySelectorAll('canvas.net').forEach(network);

  // Video glimpse: plays only while on screen, can be paused, never autoplays with reduced motion
  document.querySelectorAll('video.glimpse').forEach(function (v) {
    var btn = v.parentElement.querySelector('.vid-toggle');
    var userPaused = reduce, visible = !hasIO;
    function setIcon(playing) {
      if (!btn) return;
      btn.setAttribute('aria-label', playing ? 'Pause video' : 'Play video');
      var ic = btn.firstElementChild; if (ic) ic.className = playing ? 'ic-pause' : 'ic-play';
    }
    function sync() {
      if (visible && !userPaused) { var p = v.play(); if (p && p.catch) p.catch(function () { setIcon(false); }); }
      else if (!v.paused) v.pause();
    }
    v.addEventListener('play', function () { setIcon(true); });
    v.addEventListener('pause', function () { setIcon(false); });
    setIcon(false);
    if (btn) btn.addEventListener('click', function () { userPaused = !v.paused; if (!userPaused) visible = true; sync(); });
    if (hasIO) { new IntersectionObserver(function (es) { es.forEach(function (e) { visible = e.isIntersecting; sync(); }); }, { threshold: 0.3 }).observe(v); }
    else sync();
  });

  // Footer year
  document.querySelectorAll('.year').forEach(function (y) { y.textContent = String(new Date().getFullYear()); });
})();
