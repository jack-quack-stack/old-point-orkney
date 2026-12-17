/* Old Point Orkney — site behaviour */
(function () {
   'use strict';
   var doc = document.documentElement;
   doc.classList.add('js');
   var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

   /* ---------- Nav: scrolled state + mobile menu ---------- */
   var nav = document.querySelector('.site-nav');
   var toggle = document.querySelector('.nav-toggle');
   var backTop = document.querySelector('.back-top');
   var ring = backTop && backTop.querySelector('.ring circle');
   var ringLen = ring ? 2 * Math.PI * ring.getAttribute('r') : 0;
   if (ring) { ring.style.strokeDasharray = ringLen; ring.style.strokeDashoffset = ringLen; }

   var ticking = false;
   function onScroll() {
      var y = window.scrollY;
      if (nav) nav.classList.toggle('scrolled', y > 24);
      if (backTop) {
         backTop.classList.toggle('show', y > window.innerHeight * 0.6);
         if (ring) {
            var max = document.documentElement.scrollHeight - window.innerHeight;
            var p = max > 0 ? Math.min(1, y / max) : 0;
            ring.style.strokeDashoffset = ringLen * (1 - p);
         }
      }
      ticking = false;
   }
   window.addEventListener('scroll', function () {
      if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
   }, { passive: true });
   onScroll();

   function setMenu(open) {
      document.body.classList.toggle('nav-open', open);
      if (toggle) toggle.setAttribute('aria-expanded', String(open));
   }
   if (toggle) {
      toggle.addEventListener('click', function () {
         setMenu(!document.body.classList.contains('nav-open'));
      });
      document.querySelectorAll('.nav-links a').forEach(function (a) {
         a.addEventListener('click', function () { setMenu(false); });
      });
      document.addEventListener('keydown', function (e) {
         if (e.key === 'Escape') setMenu(false);
      });
   }

   if (backTop) {
      backTop.addEventListener('click', function (e) {
         e.preventDefault();
         window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
      });
   }

   /* =====================================================================
      Page content: runs on load and again after every in-place page change.
      `signal` removes this page's window/document listeners when it is left.
      ===================================================================== */
   function initPage(signal) {

   /* ---------- Scroll reveal (with auto-stagger in groups) ---------- */
   document.querySelectorAll('[data-stagger]').forEach(function (group) {
      var step = parseFloat(group.getAttribute('data-stagger')) || 0.08;
      Array.prototype.forEach.call(group.children, function (child, i) {
         child.classList.add('reveal');
         child.style.setProperty('--d', (i * step).toFixed(2) + 's');
      });
   });
   var reveals = document.querySelectorAll('.reveal');
   if ('IntersectionObserver' in window && !reduceMotion) {
      var io = new IntersectionObserver(function (entries) {
         entries.forEach(function (entry) {
            if (entry.isIntersecting) {
               entry.target.classList.add('in');
               io.unobserve(entry.target);
            }
         });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
      reveals.forEach(function (el) { io.observe(el); });
   } else {
      reveals.forEach(function (el) { el.classList.add('in'); });
   }

   /* ---------- Gentle parallax on hero content ---------- */
   var heroInner = document.querySelector('.hero-inner');
   if (heroInner && !reduceMotion) {
      var hTick = false;
      window.addEventListener('scroll', function () {
         if (hTick) return;
         hTick = true;
         requestAnimationFrame(function () {
            var y = window.scrollY;
            if (y < window.innerHeight) {
               heroInner.style.transform = 'translate3d(0,' + (y * 0.28).toFixed(1) + 'px,0)';
               heroInner.style.opacity = String(Math.max(0, 1 - y / (window.innerHeight * 0.75)));
            }
            hTick = false;
         });
      }, { passive: true, signal: signal });
   }

   /* ---------- Lightbox ---------- */
   var items = Array.prototype.slice.call(document.querySelectorAll('.gallery-item'));
   if (items.length) {
      var icon = {
         close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
         prev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
         next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>'
      };
      var lb = document.createElement('div');
      lb.className = 'lightbox';
      lb.setAttribute('role', 'dialog');
      lb.setAttribute('aria-modal', 'true');
      lb.setAttribute('aria-label', 'Photo viewer');
      lb.innerHTML =
         '<span class="lb-count"></span>' +
         '<button class="lb-btn lb-close" aria-label="Close">' + icon.close + '</button>' +
         '<button class="lb-btn lb-prev" aria-label="Previous photo">' + icon.prev + '</button>' +
         '<button class="lb-btn lb-next" aria-label="Next photo">' + icon.next + '</button>' +
         '<div class="lb-stage"><img class="lb-img" alt=""><p class="lb-caption"></p></div>';
      document.body.appendChild(lb);

      var lbImg = lb.querySelector('.lb-img');
      var lbCap = lb.querySelector('.lb-caption');
      var lbCount = lb.querySelector('.lb-count');
      var current = 0, lastFocus = null;

      function show(i) {
         current = (i + items.length) % items.length;
         var src = items[current].querySelector('img');
         var cap = items[current].querySelector('figcaption');
         lbImg.classList.remove('ready');
         var next = new Image();
         next.onload = function () {
            lbImg.src = next.src;
            lbImg.alt = src.alt;
            /* don't blow tiny photos up past ~1.6x their real size */
            lbImg.style.maxWidth = 'min(' + Math.round(next.naturalWidth * 1.6) + 'px, 100%)';
            requestAnimationFrame(function () { lbImg.classList.add('ready'); });
         };
         next.src = src.currentSrc || src.src;
         lbCap.textContent = cap ? cap.textContent : src.alt;
         lbCount.textContent = String(current + 1).padStart(2, '0') + ' / ' + String(items.length).padStart(2, '0');
      }
      function open(i) {
         lastFocus = document.activeElement;
         show(i);
         lb.classList.add('open');
         document.body.classList.add('lb-lock');
         lb.querySelector('.lb-close').focus({ preventScroll: true });
      }
      function close() {
         lb.classList.remove('open');
         document.body.classList.remove('lb-lock');
         if (lastFocus) lastFocus.focus({ preventScroll: true });
      }

      items.forEach(function (item, i) {
         item.setAttribute('tabindex', '0');
         item.setAttribute('role', 'button');
         var img = item.querySelector('img');
         item.setAttribute('aria-label', 'View larger: ' + (img ? img.alt : 'photo'));
         if (!item.querySelector('.zoom')) {
            var z = document.createElement('span');
            z.className = 'zoom';
            z.setAttribute('aria-hidden', 'true');
            z.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/></svg>';
            item.appendChild(z);
         }
         item.addEventListener('click', function () { open(i); });
         item.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(i); }
         });
      });

      lb.querySelector('.lb-close').addEventListener('click', close);
      lb.querySelector('.lb-prev').addEventListener('click', function () { show(current - 1); });
      lb.querySelector('.lb-next').addEventListener('click', function () { show(current + 1); });
      lb.addEventListener('click', function (e) {
         if (e.target === lb || e.target.classList.contains('lb-stage')) close();
      });
      document.addEventListener('keydown', function (e) {
         if (!lb.classList.contains('open')) return;
         if (e.key === 'Escape') close();
         else if (e.key === 'ArrowLeft') show(current - 1);
         else if (e.key === 'ArrowRight') show(current + 1);
      }, { signal: signal });
      var sx = null;
      lb.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
      lb.addEventListener('touchend', function (e) {
         if (sx === null) return;
         var dx = e.changedTouches[0].clientX - sx;
         if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
         sx = null;
      });
   }

   /* ---------- Availability filter ---------- */
   var filter = document.querySelector('.filter');
   var months = document.querySelector('.months');
   if (filter && months) {
      var pill = filter.querySelector('.filter-pill');
      var buttons = filter.querySelectorAll('button');
      function movePill(btn) {
         pill.style.width = btn.offsetWidth + 'px';
         pill.style.transform = 'translateX(' + (btn.offsetLeft - 4) + 'px)';
      }
      buttons.forEach(function (btn) {
         btn.addEventListener('click', function () {
            buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
            months.classList.toggle('only-available', btn.dataset.filter === 'available');
            movePill(btn);
         });
      });
      var active = filter.querySelector('[aria-pressed="true"]');
      movePill(active);
      window.addEventListener('resize', function () { movePill(filter.querySelector('[aria-pressed="true"]')); }, { signal: signal });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { movePill(filter.querySelector('[aria-pressed="true"]')); });

      /* count + enquire links for available weeks */
      var avail = months.querySelectorAll('.week.is-available');
      var countEl = document.querySelector('[data-available-count]');
      if (countEl) countEl.textContent = avail.length;
      avail.forEach(function (w) {
         var month = w.closest('.month').querySelector('h3').textContent.trim();
         var dates = w.querySelector('.dates').textContent.replace(/\s+/g, ' ').trim();
         var a = document.createElement('a');
         a.className = 'book-link';
         a.textContent = 'Enquire';
         a.href = 'mailto:orkneyshorecottage@gmail.com?subject=' +
            encodeURIComponent('Booking enquiry: ' + month + ' ' + dates) +
            '&body=' + encodeURIComponent('Hello,\n\nI would like to enquire about booking Old Point for ' + month + ' ' + dates + '.\n\n');
         w.appendChild(a);
      });
   }

   /* ---------- Contact form → compose email ---------- */
   var form = document.querySelector('[data-mail-form]');
   if (form) {
      form.addEventListener('submit', function (e) {
         e.preventDefault();
         var name = form.elements.name.value.trim();
         var email = form.elements.email.value.trim();
         var dates = form.elements.dates ? form.elements.dates.value.trim() : '';
         var msg = form.elements.message.value.trim();
         var body = msg + '\n\n' +
            (dates ? 'Preferred dates: ' + dates + '\n' : '') +
            '— ' + name + (email ? ' (' + email + ')' : '');
         window.location.href = 'mailto:orkneyshorecottage@gmail.com?subject=' +
            encodeURIComponent('Web Query' + (name ? ' from ' + name : '')) +
            '&body=' + encodeURIComponent(body);
      });
   }

   /* ---------- what3words copy ---------- */
   document.querySelectorAll('[data-copy]').forEach(function (el) {
      el.addEventListener('click', function () {
         var text = el.getAttribute('data-copy');
         if (navigator.clipboard) {
            navigator.clipboard.writeText(text).then(function () {
               el.classList.add('is-copied');
               setTimeout(function () { el.classList.remove('is-copied'); }, 1800);
            });
         }
      });
   });

   } /* end initPage */

   /* ---------- Footer year ---------- */
   document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

   var pageScope = new AbortController();
   initPage(pageScope.signal);

   /* =====================================================================
      Background video: keeps playing while you move between pages.
      Links swap only the page content, so the <video> is never reloaded.
      ===================================================================== */
   var video = document.querySelector('.bg-video');

   /* Fallback for full page loads (a refresh, or opening the files directly
      without a web server): carry on from roughly where the video was. */
   if (video) {
      try {
         var saved = JSON.parse(sessionStorage.getItem('bgVideo') || 'null');
         if (saved && Date.now() - saved.at < 30000) {
            var resume = function () {
               if (video.duration) video.currentTime = (saved.t + (Date.now() - saved.at) / 1000) % video.duration;
            };
            if (video.readyState >= 1) resume();
            else video.addEventListener('loadedmetadata', resume, { once: true });
         }
      } catch (e) { /* storage unavailable */ }
      window.addEventListener('pagehide', function () {
         try { sessionStorage.setItem('bgVideo', JSON.stringify({ t: video.currentTime, at: Date.now() })); } catch (e) { /* ignore */ }
      });
   }

   /* Browsers don't allow fetch() on file:// pages, so use normal links there. */
   if (!/^https?:$/.test(location.protocol) || !window.fetch || !window.DOMParser) return;

   function pageKey(url) { return url.pathname.replace(/\/index\.html$/, '/'); }
   function isPage(url) {
      return url.origin === location.origin && /(\/|\.html)$/.test(url.pathname);
   }
   var currentKey = pageKey(location);
   var cache = {};
   var navId = 0;
   var saveTimer = null;

   function load(url) {
      var key = pageKey(url);
      if (!cache[key]) {
         cache[key] = fetch(url.pathname).then(function (res) {
            if (!res.ok) throw new Error('HTTP ' + res.status);
            return res.text();
         });
         cache[key].catch(function () { delete cache[key]; });
      }
      return cache[key];
   }

   function scrollInstant(y) { window.scrollTo({ top: y, behavior: 'instant' }); }

   function swap(url, html, y) {
      var next = new DOMParser().parseFromString(html, 'text/html');
      var parts = ['.hero', '#main'].map(function (sel) {
         return [document.querySelector(sel), next.querySelector(sel)];
      });
      if (parts.some(function (p) { return !p[0] || !p[1]; })) throw new Error('Unexpected page');

      pageScope.abort();
      document.querySelectorAll('.lightbox').forEach(function (el) { el.remove(); });
      document.body.classList.remove('lb-lock');
      parts.forEach(function (p) { p[0].replaceWith(document.importNode(p[1], true)); });

      document.title = next.title;
      ['meta[name="description"]', 'meta[property="og:title"]', 'meta[property="og:description"]'].forEach(function (sel) {
         var a = document.querySelector(sel), b = next.querySelector(sel);
         if (a && b) a.setAttribute('content', b.getAttribute('content'));
      });
      document.querySelectorAll('.nav-link').forEach(function (a) {
         var on = pageKey(new URL(a.href)) === pageKey(url);
         a.classList.toggle('active', on);
         if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      });

      currentKey = pageKey(url);
      var target = url.hash && document.getElementById(url.hash.slice(1));
      if (y === null && target) target.scrollIntoView({ behavior: 'instant' });
      else scrollInstant(y || 0);

      pageScope = new AbortController();
      initPage(pageScope.signal);
      onScroll();

      var h1 = document.querySelector('.hero-title');
      if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
   }

   /* y: scroll position to restore on back/forward, or null for a new visit */
   function go(url, push, y) {
      var id = ++navId;
      clearTimeout(saveTimer);
      setMenu(false);
      var leaving = document.querySelectorAll('.hero, #main');
      leaving.forEach(function (el) { el.classList.add('page-leaving'); });
      var faded = new Promise(function (done) { setTimeout(done, reduceMotion ? 0 : 240); });

      Promise.all([load(url), faded]).then(function (res) {
         if (id !== navId) return;
         if (push) {
            history.replaceState({ y: window.scrollY }, '');
            history.pushState({ y: 0 }, '', url.href);
         }
         swap(url, res[0], y);
      }).catch(function () {
         if (id === navId) location.href = url.href; /* plain navigation if anything goes wrong */
      });
   }

   if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
   if (history.state && typeof history.state.y === 'number') scrollInstant(history.state.y);

   window.addEventListener('scroll', function () {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(function () { history.replaceState({ y: window.scrollY }, ''); }, 150);
   }, { passive: true });

   window.addEventListener('popstate', function (e) {
      clearTimeout(saveTimer);
      var y = e.state && typeof e.state.y === 'number' ? e.state.y : null;
      var url = new URL(location.href);
      if (pageKey(url) !== currentKey) { go(url, false, y); return; }
      navId++; /* cancel a page change still in progress */
      document.querySelectorAll('.page-leaving').forEach(function (el) { el.classList.remove('page-leaving'); });
      if (y !== null) scrollInstant(y);
   });

   function pageLink(e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || a.target || a.hasAttribute('download')) return null;
      var url = new URL(a.href);
      return isPage(url) ? url : null;
   }

   document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var url = pageLink(e);
      if (!url) return;
      if (pageKey(url) === currentKey) {
         if (url.hash) return; /* ordinary in-page jump */
         e.preventDefault();
         window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
         return;
      }
      e.preventDefault();
      go(url, true, null);
   });

   /* Fetch a page as soon as its link is pointed at, so the change feels instant */
   ['pointerover', 'focusin'].forEach(function (type) {
      document.addEventListener(type, function (e) {
         var url = pageLink(e);
         if (url && pageKey(url) !== currentKey) load(url).catch(function () {});
      }, { passive: true });
   });
})();
