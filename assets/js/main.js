/* Portfolio — Ayoub Lemcirdi. Vanilla JS, no build step. */
(function () {
  'use strict';

  var I18N = window.I18N;
  var PROJECTS = window.PROJECTS || [];
  var LANGS = ['en', 'fr'];
  var STORAGE_KEY = 'portfolio-lang';
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var state = { lang: 'en', page: 'top', project: null, say: null, openProject: null, lastFocus: null };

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

    setTitle();
    var desc = $('meta[name="description"]');
    if (desc) desc.setAttribute('content', ui('description'));
    $$('[data-cv]').forEach(function (a) { a.setAttribute('href', ui('cv')); });

    $$('[data-lang]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === lang));
    });

    try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) { /* ignore */ }

    renderProjects();
    if (state.say) say(state.say);
    showScore();
    if (state.openProject) renderDialog(state.openProject);
    var playBtn = $('#video-play');
    if (playBtn) playBtn.setAttribute('aria-label', ui('videoTitle'));
  }

  function initLangSwitch() {
    $$('[data-lang]').forEach(function (b) {
      b.addEventListener('click', function () {
        var lang = b.getAttribute('data-lang');
        if (lang === state.lang) return;
        smoothly(function () { applyLang(lang); });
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

  }

  /* ------------------------------------------------------------------
   * Projects: one tab each, with its demo
   * ------------------------------------------------------------------ */
  function catLabel(c) { return I18N.CATEGORIES[state.lang][c]; }

  function rowHTML(p) {
    return '' +
      '<article class="project" id="row-' + esc(p.id) + '" role="tabpanel" aria-labelledby="tab-' + esc(p.id) + '">' +
        '<div class="project-text">' +
          '<p class="project-label">' + esc(L(p.label)) + ', ' + esc(p.year) + '</p>' +
          '<h3>' + esc(L(p.title)) + '</h3>' +
          '<p>' + esc(L(p.summary)) + '</p>' +
          (p.stat ? '<p class="project-stat"><strong>' + esc(p.stat.value) + '</strong> ' + esc(L(p.stat.label)) + '</p>' : '') +
          '<a class="project-link" href="#project-' + esc(p.id) + '">' + esc(ui('readCase')) + '<span class="sr-only">: ' + esc(L(p.title)) + '</span>' +
            '<svg class="icon" aria-hidden="true"><use href="#i-arrow-right"/></svg></a>' +
        '</div>' +
        (p.demo ? '<div class="demo demo-' + esc(p.demo) + '"></div>' : '') +
      '</article>';
  }

  function selectProject(id) {
    state.project = id;
    $$('.tabs [role="tab"]').forEach(function (tab) {
      var on = tab.id === 'tab-' + id;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
    });
    PROJECTS.forEach(function (p) { $('#row-' + p.id).hidden = p.id !== id; });
  }

  function renderProjects() {
    $('.tabs').innerHTML = PROJECTS.map(function (p) {
      return '<button type="button" role="tab" id="tab-' + esc(p.id) + '" aria-controls="row-' + esc(p.id) + '">' +
        '<strong>' + esc(L(p.title)) + '</strong><span>' + esc(p.categories.map(catLabel).join(', ')) + '</span></button>';
    }).join('');
    $('#project-list').innerHTML = PROJECTS.map(rowHTML).join('');
    $('#showcase').innerHTML = PROJECTS.map(function (p) {
      return '<a class="show" href="#row-' + esc(p.id) + '">' + ((window.ART || {})[p.id] || '') +
        '<strong>' + esc(L(p.title)) + '</strong><span>' + esc(L(p.label)) + '</span></a>';
    }).join('');
    PROJECTS.forEach(function (p) {
      var demo = window.DEMOS && window.DEMOS[p.demo];
      if (demo) demo($('#row-' + p.id + ' .demo'), state.lang);
    });
    selectProject(state.project || PROJECTS[0].id);
  }

  function initTabs() {
    var tabs = $('.tabs');
    tabs.addEventListener('click', function (e) {
      var tab = e.target.closest('[role="tab"]');
      if (tab) smoothly(function () { selectProject(tab.id.slice(4)); });
    });
    tabs.addEventListener('keydown', function (e) {
      var move = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!move) return;
      e.preventDefault();
      var ids = PROJECTS.map(function (p) { return p.id; });
      selectProject(ids[(ids.indexOf(state.project) + move + ids.length) % ids.length]);
      $('#tab-' + state.project).focus();
    });
  }

  /* Cross-fade a DOM change where the browser supports it. */
  function smoothly(change) {
    if (document.startViewTransition && !reduceMotion) document.startViewTransition(change);
    else change();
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

    var tech = '<ul class="pd-tags">' + (p.tech || []).map(function (t) { return '<li>' + esc(L(t)) + '</li>'; }).join('') + '</ul>';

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
      links += '<a class="btn btn-line" href="' + esc(d.href) + '" target="_blank" rel="noopener">' + esc(L(d.label)) + '<svg class="icon" aria-hidden="true"><use href="#i-file"/></svg></a>';
    });
    links += p.github
      ? '<a class="btn btn-accent" href="' + esc(p.github) + '" target="_blank" rel="noopener noreferrer"><svg class="icon" aria-hidden="true"><use href="#i-github"/></svg>' + esc(ui('github')) + '</a>'
      : '<span class="todo">' + esc(ui('todoGithub')) + '</span>';
    links += '</div>';

    $('#pd-content').innerHTML = '' +
      '<header class="pd-head">' +
        '<p class="pd-meta">' + esc(L(p.label)) + ', ' + esc(p.year) + '</p>' +
        '<button type="button" class="pd-close" data-close><span class="sr-only">' + esc(ui('close')) + '</span><svg class="icon" aria-hidden="true"><use href="#i-close"/></svg></button>' +
        '<p class="pd-cat">' + esc(p.categories.map(catLabel).join(' · ')) + '</p>' +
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
    selectProject(id);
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
    var link = $('.project-link[href="#project-' + id + '"]');
    (link || state.lastFocus || document.body).focus({ preventScroll: true });
  }

  function initDialog() {
    dialog = $('#project-dialog');
    if (!dialog) return;
    dialog.addEventListener('cancel', function (e) { e.preventDefault(); closeDialog(); });
    dialog.addEventListener('click', function (e) { if (e.target === dialog) closeDialog(); });
  }

  /* ------------------------------------------------------------------
   * Pages: one .page visible at a time, chosen by the URL hash.
   * Five strips cover the switch while the background glides to another place.
   * ------------------------------------------------------------------ */
  var pages = $$('.page');
  var turn = 0;

  function pageName(id) {
    if (id === 'top') return ui('home');
    return $('.nav a[href="#' + id + '"]').textContent;
  }

  function setTitle() {
    document.title = state.page === 'top' ? ui('title') : pageName(state.page) + ' | Ayoub Lemcirdi';
  }

  function swap(id, first) {
    state.page = id;
    window.FIELD.go(pages.findIndex(function (p) { return p.id === id; }), first);
    pages.forEach(function (p) { p.classList.toggle('is-active', p.id === id); });
    $$('.nav a').forEach(function (a) {
      if (a.getAttribute('href') === '#' + id) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    window.scrollTo({ top: 0, behavior: 'instant' });
    setTitle();
    window.dispatchEvent(new Event('resize')); // the timeline measures itself once visible
  }

  function showPage(id, then) {
    var mine = ++turn;
    if (id === state.page) { if (then) then(); else window.scrollTo({ top: 0 }); return; }
    var finish = function () {
      swap(id);
      if (then) then();
      else $('h1, h2', document.getElementById(id)).focus({ preventScroll: true });
    };
    var curtain = $('#curtain');
    if (reduceMotion || !curtain.animate) { finish(); return; }

    var strips = $$('i', curtain);
    var title = $('b', curtain);
    var play = function (el, from, to, duration, delay) {
      return el.animate([{ transform: from }, { transform: to }], { duration: duration, delay: delay, easing: 'cubic-bezier(.7, 0, .2, 1)', fill: 'both' });
    };
    curtain.getAnimations({ subtree: true }).forEach(function (a) { a.cancel(); });
    curtain.classList.add('is-on');
    title.textContent = pageName(id);
    play(title, 'translateY(110%)', 'none', 420, 170);
    strips.map(function (s, i) { return play(s, 'translateY(101%)', 'none', 380, i * 40); }).pop().finished.then(function () {
      if (mine !== turn) return null;
      finish();
      play(title, 'none', 'translateY(-110%)', 320, 130);
      return strips.map(function (s, i) { return play(s, 'none', 'translateY(-101%)', 460, 200 + i * 40); }).pop().finished;
    }).then(function () {
      if (mine === turn) curtain.classList.remove('is-on');
    }, function () { /* cancelled by a newer page change */ });
  }

  function route(first) {
    var legacy = readLegacyHash();
    var hash = legacy ? '#' + legacy.target : location.hash;
    if (legacy) {
      if (legacy.lang !== state.lang) applyLang(legacy.lang);
      history.replaceState(null, '', location.pathname + location.search + hash);
    }
    if (hash === '#main') return;
    var project = hash.match(/^#(project|row)-([\w-]+)$/);
    if (project && !PROJECTS.some(function (p) { return p.id === project[2]; })) project = null;
    var target = project ? $('#projects') : document.getElementById(hash.slice(1));
    var page = (target && target.closest('.page')) || pages[0];
    var then = null;
    if (project) {
      selectProject(project[2]);
      if (project[1] === 'project') then = function () { openDialog(project[2]); };
    } else if (target && target !== page) {
      then = function () { target.scrollIntoView({ behavior: 'instant', block: 'start' }); };
    }
    if (state.openProject && !then) closeDialog();
    if (first === true) { swap(page.id, true); if (then) then(); }
    else showPage(page.id, then);
  }

  /* Home: name and portrait sit at different depths and follow the pointer.
     Cards lean towards it and catch the light. */
  function initDepth() {
    if (reduceMotion || !window.matchMedia('(hover: hover)').matches) return;
    var stage = $('#stage');
    window.addEventListener('pointermove', function (e) {
      if (state.page === 'top') {
        stage.style.setProperty('--x', (e.clientX / window.innerWidth - 0.5).toFixed(3));
        stage.style.setProperty('--y', (e.clientY / window.innerHeight - 0.5).toFixed(3));
      }
      var card = e.target.closest && e.target.closest('.show, .tile, .cta');
      if (!card) return;
      var box = card.getBoundingClientRect();
      var x = (e.clientX - box.left) / box.width, y = (e.clientY - box.top) / box.height;
      card.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
      card.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      card.style.setProperty('--ry', ((x - 0.5) * 9).toFixed(2) + 'deg');
      card.style.setProperty('--rx', ((0.5 - y) * 9).toFixed(2) + 'deg');
    }, { passive: true });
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
   * About: the same sentence in the four languages
   * ------------------------------------------------------------------ */
  var SENTENCES = {
    ar: 'مرحبًا، اسمي أيوب.',
    fr: 'Bonjour, je m’appelle Ayoub.',
    en: 'Hello, my name is Ayoub.',
    de: 'Hallo, ich heiße Ayoub.'
  };

  function say(lang) {
    state.say = lang;
    var el = $('#say');
    el.lang = lang;
    el.dir = lang === 'ar' ? 'rtl' : 'ltr';
    el.textContent = SENTENCES[lang];
    $$('[data-say]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-say') === lang)); });
  }

  function initSay() {
    $$('[data-say]').forEach(function (b) {
      b.addEventListener('click', function () { say(b.getAttribute('data-say')); });
    });
    say('ar');
  }

  /* ------------------------------------------------------------------
   * Timeline: the line fills in as you read down
   * ------------------------------------------------------------------ */
  function initTimeline() {
    var list = $('#timeline');
    var items = $$('li', list);
    var queued = false;
    function update() {
      queued = false;
      var box = list.getBoundingClientRect();
      var read = Math.max(0, Math.min(box.height, window.innerHeight * 0.62 - box.top));
      list.style.setProperty('--read', read + 'px');
      items.forEach(function (li) { li.classList.toggle('is-read', li.offsetTop <= read); });
    }
    var queue = function () { if (!queued) { queued = true; requestAnimationFrame(update); } };
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    update();
  }

  /* ------------------------------------------------------------------
   * Volleyball: keep the ball off the floor
   * ------------------------------------------------------------------ */
  var score = { passes: 0, best: 0 };

  function showScore() {
    $('#ball-score').textContent = score.passes || score.best ? ui('passes')(score.passes, score.best) : '';
  }

  function initBall() {
    var court = $('#court'), ball = $('#ball');
    var GRAVITY = 1100, x = 0, y = 0, vx = 0, vy = 0, last = 0, frame = 0;
    var bounds = function () { return { w: court.clientWidth - ball.offsetWidth, h: court.clientHeight - ball.offsetHeight }; };
    var place = function () { ball.style.transform = 'translate(' + x + 'px,' + y + 'px) rotate(' + x * 1.2 + 'deg)'; };

    function rest() { var b = bounds(); x = Math.min(x || b.w * 0.5, b.w); y = b.h; place(); }

    function step(now) {
      var dt = Math.max(0, Math.min(0.032, (now - last) / 1000)), b = bounds();
      last = now;
      vy += GRAVITY * dt;
      x += vx * dt;
      y += vy * dt;
      if (x < 0 || x > b.w) { vx *= -0.8; x = Math.max(0, Math.min(b.w, x)); }
      if (y < 0) { y = 0; vy = Math.abs(vy) * 0.4; }
      if (y >= b.h && vy > 0) {
        y = b.h;
        if (score.passes) { score.passes = 0; showScore(); }
        vy = -Math.abs(vy) * 0.5;
        vx *= 0.7;
        if (Math.abs(vy) < 60) { frame = 0; place(); return; }
      }
      place();
      frame = requestAnimationFrame(step);
    }

    function hit(e) {
      // Hitting the ball off-centre sends it to the other side.
      var box = ball.getBoundingClientRect();
      var off = e.type === 'pointerdown' ? Math.max(-0.5, Math.min(0.5, (e.clientX - box.left) / box.width - 0.5)) : Math.random() - 0.5;
      vx = vx * 0.3 - off * 420;
      vy = -Math.min(640, Math.sqrt(2 * GRAVITY * Math.max(90, bounds().h * 0.72)));
      score.passes += 1;
      score.best = Math.max(score.best, score.passes);
      showScore();
      if (!frame) { last = performance.now(); frame = requestAnimationFrame(step); }
    }

    // A moving ball is hard to tap, so near misses count.
    court.addEventListener('pointerdown', function (e) {
      var box = ball.getBoundingClientRect();
      var distance = Math.hypot(e.clientX - box.left - box.width / 2, e.clientY - box.top - box.height / 2);
      if (distance < box.width * 0.85) { e.preventDefault(); hit(e); }
    });
    ball.addEventListener('keydown', function (e) {
      if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); hit(e); }
    });
    // Assistive technologies send a click without a pointer event.
    ball.addEventListener('click', function (e) { if (e.detail === 0) hit(e); });
    new ResizeObserver(function () { if (!frame) rest(); }).observe(court);
    rest();
  }

  /* ------------------------------------------------------------------
   * Contact form → Web3Forms (key in contact-config.js), which emails
   * the message. If that fails, a pre-filled email is offered instead.
   * ------------------------------------------------------------------ */
  function initCopy() {
    var btn = $('#copy-mail');
    if (!navigator.clipboard) { btn.hidden = true; return; }
    btn.addEventListener('click', function () {
      navigator.clipboard.writeText('ayoublemcirdi1@gmail.com').then(function () {
        var label = btn.textContent;
        if (label === ui('copied')) return;
        btn.textContent = ui('copied');
        setTimeout(function () { if (btn.textContent === ui('copied')) btn.textContent = label; }, 1800);
      }, function () { btn.hidden = true; });
    });
  }

  function sendMessage(fields) {
    if (!window.CONTACT_KEY) return Promise.reject(new Error('CONTACT_KEY is empty'));
    var abort = new AbortController();
    var timer = setTimeout(function () { abort.abort(); }, 15000);
    return fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(Object.assign({ access_key: window.CONTACT_KEY }, fields)),
      signal: abort.signal
    }).then(function (res) { return res.json(); }).then(function (data) {
      if (!data.success) throw new Error(data.message);
    }).finally(function () { clearTimeout(timer); });
  }

  function initForm() {
    var form = $('#contact-form');
    if (!form) return;
    var status = $('#form-status');
    var sending = false;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (sending) return;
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
      subject = subject || 'Portfolio, ' + name;
      sending = true;
      status.textContent = ui('formSending');
      status.className = 'form-status';
      sendMessage({
        name: name, email: email, subject: subject, message: message,
        from_name: 'Portfolio'
      }).then(function () {
        form.reset();
        status.textContent = ui('formSent');
        status.className = 'form-status is-ok';
      }, function (err) {
        console.warn('Contact form:', err);
        var body = message + '\n\n— ' + ui('mailIntro') + ' ' + name + ' <' + email + '>';
        var link = document.createElement('a');
        link.href = 'mailto:ayoublemcirdi1@gmail.com?subject=' + encodeURIComponent(subject) +
          '&body=' + encodeURIComponent(body);
        link.textContent = ui('formFallback');
        status.textContent = ui('formFailed') + ' ';
        status.appendChild(link);
        status.className = 'form-status is-error';
      }).then(function () { sending = false; });
    });
  }

  /* ------------------------------------------------------------------ */
  function init() {
    var legacy = readLegacyHash();
    applyLang(initialLang(legacy));
    initLangSwitch();
    initHeader();
    initTabs();
    initDepth();
    initDialog();
    initVideo();
    initForm();
    initSay();
    initTimeline();
    initBall();
    initCopy();
    window.addEventListener('hashchange', route);
    route(true);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
