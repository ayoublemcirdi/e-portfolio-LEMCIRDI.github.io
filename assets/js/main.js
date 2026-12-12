/* Portfolio — Ayoub Lemcirdi. Vanilla JS, no build step. */
(function () {
  'use strict';

  var I18N = window.I18N;
  var PROJECTS = window.PROJECTS || [];
  var LANGS = ['en', 'fr'];
  var STORAGE_KEY = 'portfolio-lang';
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var state = { lang: 'en', filter: 'all', openProject: null, lastFocus: null };

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var esc = function (s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };
  /* Localised value: {en, fr} object or plain string. */
  var L = function (v) { return (v && typeof v === 'object' && !Array.isArray(v)) ? (v[state.lang] || v.en) : v; };
  var ui = function (key) { return I18N.UI[state.lang][key]; };

  /* ------------------------------------------------------------------
   * Legacy URLs (#/fr/projects, #/en/tipe-project, …) from the previous
   * single-page version keep working.
   * ------------------------------------------------------------------ */
  var LEGACY = {
    home: 'top', projects: 'projects', skills: 'skills', journey: 'education',
    mobility: 'about', experience: 'about', engagement: 'about', beyond: 'about',
    contact: 'contact', pitch: 'pitch', courses: 'projects',
    'tipe-project': 'project-tipe', 'matlab-project': 'project-matlab', 'ada-project': 'project-ada'
  };

  function readLegacyHash() {
    var m = location.hash.match(/^#\/(en|fr)(?:\/([\w-]+))?/);
    if (!m) return null;
    if (m[2] === 'atelier') { location.replace('atelier.html?lang=' + m[1]); return null; }
    return { lang: m[1], target: LEGACY[m[2]] || 'top' };
  }

  function initialLang(legacy) {
    var param = new URLSearchParams(location.search).get('lang');
    if (LANGS.indexOf(param) > -1) return param;
    if (legacy) return legacy.lang;
    try {
      var saved = localStorage.getItem(STORAGE_KEY);
      if (LANGS.indexOf(saved) > -1) return saved;
    } catch (e) { /* storage unavailable */ }
    var nav = (navigator.languages || [navigator.language || 'en'])[0] || 'en';
    return nav.toLowerCase().indexOf('fr') === 0 ? 'fr' : 'en';
  }

  /* ------------------------------------------------------------------
   * Language
   * ------------------------------------------------------------------ */
  var originals = new Map();
  var originalAria = new Map();

  function applyLang(lang) {
    state.lang = lang;
    document.documentElement.lang = lang;

    $$('[data-i18n]').forEach(function (el) {
      if (!originals.has(el)) originals.set(el, el.innerHTML);
      var key = el.getAttribute('data-i18n');
      var fr = I18N.STATIC_FR[key];
      el.innerHTML = (lang === 'fr' && fr !== undefined) ? fr : originals.get(el);
    });
    $$('[data-i18n-aria]').forEach(function (el) {
      if (!originalAria.has(el)) originalAria.set(el, el.getAttribute('aria-label'));
      var fr = I18N.ATTR_FR[el.getAttribute('data-i18n-aria')];
      el.setAttribute('aria-label', (lang === 'fr' && fr) ? fr : originalAria.get(el));
    });

    document.title = ui('title');
    var desc = $('meta[name="description"]');
    if (desc) desc.setAttribute('content', ui('description'));
    $$('[data-cv]').forEach(function (a) { a.setAttribute('href', ui('cv')); });

    $$('[data-lang]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === lang));
    });

    try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) { /* ignore */ }

    renderProjects();
    if (state.openProject) renderDialog(state.openProject);
    var playBtn = $('#video-play');
    if (playBtn) playBtn.setAttribute('aria-label', ui('videoTitle'));
  }

  function initLangSwitch() {
    $$('[data-lang]').forEach(function (b) {
      b.addEventListener('click', function () {
        var lang = b.getAttribute('data-lang');
        if (lang === state.lang) return;
        applyLang(lang);
        var url = new URL(location.href);
        if (url.searchParams.has('lang')) {
          url.searchParams.set('lang', lang);
          history.replaceState(history.state, '', url);
        }
      });
    });
  }

  /* ------------------------------------------------------------------
   * Header: scrolled state, mobile menu, active section
   * ------------------------------------------------------------------ */
  function initHeader() {
    var header = $('.site-header');
    var toggle = $('.menu-toggle');
    var nav = $('#site-nav');

    var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 8); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    var setOpen = function (open) {
      toggle.setAttribute('aria-expanded', String(open));
      header.classList.toggle('menu-open', open);
      document.body.classList.toggle('no-scroll', open);
    };
    toggle.addEventListener('click', function () {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });
    $$('a', nav).forEach(function (a) { a.addEventListener('click', function () { setOpen(false); }); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && header.classList.contains('menu-open')) { setOpen(false); toggle.focus(); }
    });
    window.matchMedia('(min-width: 861px)').addEventListener('change', function (mq) { if (mq.matches) setOpen(false); });

    if (!('IntersectionObserver' in window)) return;
    var links = $$('a[href^="#"]', nav);
    var byId = {};
    links.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        links.forEach(function (a) { a.removeAttribute('aria-current'); });
        var link = byId[entry.target.id];
        if (link) link.setAttribute('aria-current', 'true');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(byId).forEach(function (id) { var s = document.getElementById(id); if (s) io.observe(s); });
  }

  /* ------------------------------------------------------------------
   * Reveal on scroll (discreet, disabled with reduced motion)
   * ------------------------------------------------------------------ */
  function initReveal() {
    var items = $$('.reveal');
    if (reduceMotion || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add('is-visible'); io.unobserve(entry.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    items.forEach(function (el) { io.observe(el); });
  }

  /* ------------------------------------------------------------------
   * Projects gallery
   * ------------------------------------------------------------------ */
  function catLabel(c) { return I18N.CATEGORIES[state.lang][c]; }

  function cardHTML(p, i) {
    var tags = (p.tags || []).map(function (t) { return '<li>' + esc(L(t)) + '</li>'; }).join('');
    var cats = p.categories.map(catLabel).join(' · ');
    return '' +
      '<article class="project-card" data-categories="' + esc(p.categories.join(' ')) + '">' +
        '<div class="pc-top">' +
          '<span class="pc-index">' + String(i + 1).padStart(2, '0') + '</span>' +
          '<span class="pc-year">' + esc(p.year) + ' · ' + esc(L(p.label)) + '</span>' +
        '</div>' +
        '<p class="pc-cat">' + esc(cats) + '</p>' +
        '<h3 class="pc-title"><a href="#project-' + esc(p.id) + '" class="pc-link">' + esc(L(p.title)) + '</a></h3>' +
        '<p class="pc-summary">' + esc(L(p.summary)) + '</p>' +
        '<ul class="pc-tags" aria-label="' + esc(ui('tech')) + '">' + tags + '</ul>' +
        '<span class="pc-more" aria-hidden="true">' + esc(ui('readCase')) +
          '<svg class="icon"><use href="#i-arrow-right"/></svg></span>' +
      '</article>';
  }

  function renderProjects() {
    var grid = $('#project-grid');
    if (!grid) return;
    var list = PROJECTS.filter(function (p) {
      return state.filter === 'all' || p.categories.indexOf(state.filter) > -1;
    });
    if (!list.length) {
      grid.innerHTML = '<div class="project-empty"><p>' + esc(ui('emptyCat')) + '</p><p class="todo">' + esc(ui('emptyCatTodo')) + '</p></div>';
    } else {
      grid.innerHTML = list.map(function (p) { return cardHTML(p, PROJECTS.indexOf(p)); }).join('');
    }
    // whole card clickable, while keeping a single real link for a11y
    $$('.project-card', grid).forEach(function (card) {
      card.addEventListener('click', function (e) {
        if (e.target.closest('a')) return;
        var sel = window.getSelection && String(window.getSelection());
        if (sel) return;
        $('.pc-link', card).click();
      });
    });
    // counts
    $$('[data-count]').forEach(function (el) {
      var c = el.getAttribute('data-count');
      el.textContent = c === 'all' ? PROJECTS.length : PROJECTS.filter(function (p) { return p.categories.indexOf(c) > -1; }).length;
    });
  }

  function initFilters() {
    $$('.filter').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.filter = btn.getAttribute('data-filter');
        $$('.filter').forEach(function (b) {
          var on = b === btn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-pressed', String(on));
        });
        var grid = $('#project-grid');
        if (reduceMotion) { renderProjects(); return; }
        grid.classList.add('is-switching');
        setTimeout(function () { renderProjects(); grid.classList.remove('is-switching'); }, 160);
      });
    });
  }

  /* ------------------------------------------------------------------
   * Project detail dialog (deep-linkable: #project-<id>)
   * ------------------------------------------------------------------ */
  var dialog = null;

  function block(title, body) {
    return '<section class="pd-block"><h3 class="pd-label">' + esc(title) + '</h3><div class="pd-content">' + body + '</div></section>';
  }
  function para(v, todoKey) {
    var t = L(v);
    return t ? '<p>' + esc(t) + '</p>' : '<p class="todo">' + esc(ui(todoKey || 'todo')) + '</p>';
  }

  function renderDialog(id) {
    var idx = PROJECTS.findIndex(function (p) { return p.id === id; });
    var p = PROJECTS[idx];
    if (!p) return false;
    var prev = PROJECTS[(idx - 1 + PROJECTS.length) % PROJECTS.length];
    var next = PROJECTS[(idx + 1) % PROJECTS.length];

    var approach = L(p.approach) || [];
    var approachHTML = approach.length ? '<ol class="pd-steps">' + approach.map(function (s) {
      return '<li><strong>' + esc(s[0]) + '</strong><span>' + esc(s[1]) + '</span></li>';
    }).join('') + '</ol>' : '';

    var tech = '<ul class="pc-tags pd-tags">' + (p.tech || []).map(function (t) { return '<li>' + esc(L(t)) + '</li>'; }).join('') + '</ul>';

    var results = '';
    if (p.stat) results += '<p class="pd-stat"><span>' + esc(p.stat.value) + '</span>' + esc(L(p.stat.label)) + '</p>';
    results += p.results ? '<p>' + esc(L(p.results)) + '</p>' : '<p class="todo">' + esc(ui('todoResults')) + '</p>';
    if (p.resultsHint) results += '<p class="pd-hint">' + esc(L(p.resultsHint)) + '</p>';
    if (p.figure) {
      results += '<figure class="pd-figure"><picture><source type="image/webp" srcset="' + esc(p.figure.src) + '">' +
        '<img src="' + esc(p.figure.fallback || p.figure.src) + '" width="' + p.figure.width + '" height="' + p.figure.height + '" alt="' + esc(L(p.figure.alt)) + '" loading="lazy"></picture>' +
        '<figcaption>' + esc(L(p.figure.caption)) + '</figcaption></figure>';
    }

    var links = '<div class="pd-links">';
    (p.documents || []).forEach(function (d) {
      links += '<a class="btn btn-ghost-dark" href="' + esc(d.href) + '" target="_blank" rel="noopener">' + esc(L(d.label)) + '<svg class="icon" aria-hidden="true"><use href="#i-file"/></svg></a>';
    });
    links += p.github
      ? '<a class="btn btn-primary" href="' + esc(p.github) + '" target="_blank" rel="noopener noreferrer"><svg class="icon" aria-hidden="true"><use href="#i-github"/></svg>' + esc(ui('github')) + '</a>'
      : '<span class="todo">' + esc(ui('todoGithub')) + '</span>';
    links += '</div>';

    $('#pd-content').innerHTML = '' +
      '<header class="pd-head">' +
        '<div class="pd-meta"><span>' + esc(p.year) + '</span><span>' + esc(L(p.label)) + '</span></div>' +
        '<button type="button" class="pd-close" data-close><span class="sr-only">' + esc(ui('close')) + '</span><svg class="icon" aria-hidden="true"><use href="#i-close"/></svg></button>' +
        '<p class="pc-cat">' + esc(p.categories.map(catLabel).join(' · ')) + '</p>' +
        '<h2 id="pd-title" class="pd-title">' + esc(L(p.title)) + '</h2>' +
        '<p class="pd-summary">' + esc(L(p.summary)) + '</p>' +
      '</header>' +
      '<div class="pd-body">' +
        block(ui('context'), para(p.context)) +
        block(ui('goals'), para(p.goals)) +
        (approachHTML ? block(ui('approach'), approachHTML) : '') +
        block(ui('tech'), tech) +
        block(ui('challenges'), para(p.challenges, 'todoChallenges')) +
        block(ui('results'), results) +
        block(ui('links'), links) +
      '</div>' +
      '<nav class="pd-nav" aria-label="Projects">' +
        '<a href="#project-' + esc(prev.id) + '" class="pd-prev"><svg class="icon flip" aria-hidden="true"><use href="#i-arrow-right"/></svg><span><small>' + esc(ui('prev')) + '</small>' + esc(L(prev.title)) + '</span></a>' +
        '<a href="#project-' + esc(next.id) + '" class="pd-next"><span><small>' + esc(ui('next')) + '</small>' + esc(L(next.title)) + '</span><svg class="icon" aria-hidden="true"><use href="#i-arrow-right"/></svg></a>' +
      '</nav>';

    $('[data-close]', dialog).addEventListener('click', closeDialog);
    return true;
  }

  function openDialog(id) {
    if (!dialog) return;
    if (!renderDialog(id)) return;
    if (!dialog.open) {
      state.lastFocus = document.activeElement;
      if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open', '');
      document.body.classList.add('no-scroll');
    }
    state.openProject = id;
    dialog.scrollTop = 0;
    $('.pd-inner', dialog).scrollTop = 0;
    var title = $('#pd-title');
    if (title) { title.setAttribute('tabindex', '-1'); title.focus({ preventScroll: true }); }
  }

  function closeDialog() {
    if (!dialog || !state.openProject) return;
    var id = state.openProject;
    state.openProject = null;
    if (dialog.open) { if (typeof dialog.close === 'function') dialog.close(); else dialog.removeAttribute('open'); }
    document.body.classList.remove('no-scroll');
    if (location.hash.indexOf('#project-') === 0) {
      history.replaceState(null, '', location.pathname + location.search + '#projects');
    }
    var link = $('.pc-link[href="#project-' + id + '"]');
    (link || state.lastFocus || document.body).focus({ preventScroll: true });
  }

  function initDialog() {
    dialog = $('#project-dialog');
    if (!dialog) return;
    dialog.addEventListener('cancel', function (e) { e.preventDefault(); closeDialog(); });
    dialog.addEventListener('click', function (e) { if (e.target === dialog) closeDialog(); });
  }

  /* ------------------------------------------------------------------
   * Routing (hash)
   * ------------------------------------------------------------------ */
  function route() {
    var legacy = readLegacyHash();
    var hash = legacy ? '#' + legacy.target : location.hash;
    if (legacy) {
      if (legacy.lang !== state.lang) applyLang(legacy.lang);
      history.replaceState(null, '', location.pathname + location.search + hash);
    }
    var m = hash.match(/^#project-([\w-]+)$/);
    if (m) {
      var target = document.getElementById('projects');
      if (target && !state.openProject) target.scrollIntoView({ behavior: 'instant', block: 'start' });
      openDialog(m[1]);
      return;
    }
    if (state.openProject) closeDialog();
    if (legacy) {
      var el = document.getElementById(legacy.target);
      if (el) el.scrollIntoView({ behavior: 'instant', block: 'start' });
    }
  }

  /* ------------------------------------------------------------------
   * Video pitch (click-to-load facade; config in video-config.js)
   * ------------------------------------------------------------------ */
  function youtubeId(url) {
    try {
      if (/^[\w-]{11}$/.test(url)) return url;
      var u = new URL(url);
      var host = u.hostname.replace(/^www\.|^m\./, '');
      if (host === 'youtu.be') return u.pathname.split('/')[1] || null;
      if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
        if (u.pathname === '/watch') return u.searchParams.get('v');
        var parts = u.pathname.split('/').filter(Boolean);
        if (['embed', 'shorts', 'live'].indexOf(parts[0]) > -1) return parts[1] || null;
      }
    } catch (e) { /* invalid URL */ }
    return null;
  }

  function initVideo() {
    var facade = $('#video-play');
    var box = $('#video');
    if (!facade || !box) return;
    var cfg = window.PORTFOLIO_VIDEO || {};
    var id = cfg.source === 'youtube' ? youtubeId(String(cfg.youtube || '')) : null;
    var mp4 = cfg.source === 'mp4' && typeof cfg.mp4 === 'string' ? cfg.mp4.trim() : '';

    if (!(id && /^[\w-]{11}$/.test(id)) && !mp4) {
      facade.hidden = true;
      $('#video-empty').hidden = false;
      return;
    }
    facade.addEventListener('click', function () {
      var el;
      if (id) {
        el = document.createElement('iframe');
        el.src = 'https://www.youtube-nocookie.com/embed/' + id + '?rel=0&autoplay=1';
        el.title = ui('videoTitle');
        el.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
        el.referrerPolicy = 'strict-origin-when-cross-origin';
        el.allowFullscreen = true;
      } else {
        el = document.createElement('video');
        el.src = mp4; el.controls = true; el.autoplay = true; el.playsInline = true;
        el.setAttribute('aria-label', ui('videoTitle'));
        el.addEventListener('error', function () { el.remove(); $('#video-empty').hidden = false; });
      }
      el.className = 'video-frame';
      facade.replaceWith(el);
      el.focus();
    });
  }

  /* ------------------------------------------------------------------
   * Contact form → pre-filled email (static hosting, no backend)
   * ------------------------------------------------------------------ */
  function initForm() {
    var form = $('#contact-form');
    if (!form) return;
    var status = $('#form-status');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = form.name.value.trim();
      var email = form.email.value.trim();
      var subject = form.subject.value.trim();
      var message = form.message.value.trim();
      var valid = name && message && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      $$('input[required], textarea[required]', form).forEach(function (f) {
        var bad = !f.value.trim() || (f.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.value.trim()));
        f.setAttribute('aria-invalid', String(bad));
      });
      if (!valid) {
        status.textContent = ui('formMissing');
        status.className = 'form-status is-error';
        var first = $('[aria-invalid="true"]', form);
        if (first) first.focus();
        return;
      }
      var body = message + '\n\n— ' + ui('mailIntro') + ' ' + name + ' <' + email + '>';
      var href = 'mailto:ayoublemcirdi1@gmail.com?subject=' + encodeURIComponent(subject || 'Portfolio — ' + name) +
        '&body=' + encodeURIComponent(body);
      status.textContent = ui('formOpened');
      status.className = 'form-status is-ok';
      window.location.href = href;
    });
  }

  /* ------------------------------------------------------------------ */
  function init() {
    var legacy = readLegacyHash();
    applyLang(initialLang(legacy));
    initLangSwitch();
    initHeader();
    initFilters();
    initDialog();
    initVideo();
    initForm();
    initReveal();
    window.addEventListener('hashchange', route);
    route();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
