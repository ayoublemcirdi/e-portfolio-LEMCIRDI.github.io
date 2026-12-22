/*
 * Small interactive demos shown next to the projects.
 * Each one is a function (root, lang) that fills `root`. They are called again
 * when the language changes, so anything worth keeping lives outside of them.
 */
(function () {
  'use strict';

  var TEXT = {
    en: {
      field: 'Magnetic field B', fibre: 'Fibre, 2 cm long', bare: 'Bare silica', coated: 'Coated with CoFe₂O₄',
      polIn: 'Polarisation in', polOut: 'Polarisation out', rotation: 'Rotation', light: 'Light received',
      curve: 'Light received as the field increases',
      faradayHint: 'Move the slider to apply a field, then switch fibre: bare silica barely reacts.',
      faradayNote: 'Written for this site with the parameters of my TIPE (Langevin saturation, then Malus’s law).',
      expression: 'Type an expression', examples: 'Or try', stack: 'Stack', emptyStack: 'empty', replay: 'Replay',
      push: function (c) { return c + ' opens: push it.'; },
      pop: function (c, o) { return c + ' closes ' + o + ': pop it.'; },
      ok: 'Everything is closed and the stack is empty: the expression is valid.',
      mismatch: function (c, o, i) { return 'Error at position ' + i + ': ' + c + ' can’t close ' + o + '.'; },
      extra: function (c, i) { return 'Error at position ' + i + ': ' + c + ' closes nothing.'; },
      unclosed: function (o, i) { return 'Error at position ' + i + ': ' + o + ' is never closed.'; },
      start: 'Reading from left to right.', nothing: 'Type something with ( ) or [ ].',
      stackNote: 'A JavaScript version of the algorithm I wrote in Ada.',
      matrixHint: 'An image is just a matrix. Draw on it, or run a command.',
      cell: function (r, c, v) { return 'A(' + r + ',' + c + ') = ' + v; }, size: 'A is 16 × 16, values from 0 to 255',
      canvas: '16 by 16 image you can draw on',
      cmd: { "A'": 'transpose', 'fliplr(A)': 'mirror', '255 - A': 'negative', "conv2(A,ones(3)/9,'same')": 'blur', 'randi([0 255],16)': 'random', 'zeros(16)': 'clear' },
      matrixNote: 'Made for this site, to show the matrix operations from my MATLAB labs.'
    },
    fr: {
      field: 'Champ magnétique B', fibre: 'Fibre de 2 cm', bare: 'Silice nue', coated: 'Revêtue de CoFe₂O₄',
      polIn: 'Polarisation à l’entrée', polOut: 'À la sortie', rotation: 'Rotation', light: 'Lumière reçue',
      curve: 'Lumière reçue quand le champ augmente',
      faradayHint: 'Déplacez le curseur pour appliquer un champ, puis changez de fibre : la silice nue réagit à peine.',
      faradayNote: 'Écrit pour ce site avec les paramètres de mon TIPE (saturation de Langevin, puis loi de Malus).',
      expression: 'Tapez une expression', examples: 'Ou essayez', stack: 'Pile', emptyStack: 'vide', replay: 'Rejouer',
      push: function (c) { return c + ' ouvre : on l’empile.'; },
      pop: function (c, o) { return c + ' ferme ' + o + ' : on dépile.'; },
      ok: 'Tout est refermé et la pile est vide : l’expression est valide.',
      mismatch: function (c, o, i) { return 'Erreur en position ' + i + ' : ' + c + ' ne peut pas fermer ' + o + '.'; },
      extra: function (c, i) { return 'Erreur en position ' + i + ' : ' + c + ' ne ferme rien.'; },
      unclosed: function (o, i) { return 'Erreur en position ' + i + ' : ' + o + ' n’est jamais refermé.'; },
      start: 'Lecture de gauche à droite.', nothing: 'Tapez quelque chose avec ( ) ou [ ].',
      stackNote: 'Une version JavaScript de l’algorithme que j’ai écrit en Ada.',
      matrixHint: 'Une image n’est qu’une matrice. Dessinez dessus, ou lancez une commande.',
      cell: function (r, c, v) { return 'A(' + r + ',' + c + ') = ' + v; }, size: 'A fait 16 × 16, valeurs de 0 à 255',
      canvas: 'Image de 16 par 16 sur laquelle dessiner',
      cmd: { "A'": 'transposer', 'fliplr(A)': 'miroir', '255 - A': 'négatif', "conv2(A,ones(3)/9,'same')": 'flouter', 'randi([0 255],16)': 'aléatoire', 'zeros(16)': 'effacer' },
      matrixNote: 'Fait pour ce site, pour montrer les opérations matricielles de mes TP MATLAB.'
    }
  };

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var number = function (x, digits, lang) {
    return x.toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-GB', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  };

  /* ---------------------------------------------------------------- TIPE
   * Parameters from the report, section 8.1.
   * Coated fibre: θ = Γ·θspec·L·(coth x − 1/x), x = m·B / kT
   * Bare silica:  θ = V·B·L
   * Detector:     I/I0 = cos²θ
   */
  var FIELD_MAX = 0.25;                                  // T
  var LENGTH = 2;                                        // cm
  var VERDET_SILICA = 0.3;                               // °/cm/T
  var THETA_SAT = 0.08 * 200 * LENGTH;                   // °
  var MOMENT = 4.25e5 * Math.PI / 6 * Math.pow(10e-9, 3); // A·m², 10 nm particle
  var KT = 1.380649e-23 * 300;

  function rotation(B, coated) {
    if (!coated) return VERDET_SILICA * B * LENGTH;
    var x = MOMENT * B / KT;
    return x < 1e-3 ? THETA_SAT * x / 3 : THETA_SAT * (1 / Math.tanh(x) - 1 / x);
  }
  function malus(deg) { return Math.pow(Math.cos(deg * Math.PI / 180), 2); }

  var faradayState = { B: 0.06, coated: true };

  function faraday(root, lang) {
    var t = TEXT[lang], s = faradayState;
    root.innerHTML =
      '<p class="demo-hint">' + t.faradayHint + '</p>' +
      '<div class="switch" role="group" aria-label="' + t.fibre + '">' +
        '<button type="button" data-coated="0">' + t.bare + '</button>' +
        '<button type="button" data-coated="1">' + t.coated + '</button></div>' +
      '<svg class="fa-chain" aria-hidden="true"></svg>' +
      '<label class="fa-field"><span>' + t.field + '</span><output></output>' +
        '<input type="range" min="0" max="250" step="1" value="' + Math.round(s.B * 1000) + '"></label>' +
      '<p class="demo-label">' + t.curve + '</p>' +
      '<svg class="fa-curve" aria-hidden="true"></svg>' +
      '<p class="demo-note">' + t.faradayNote + '</p>';

    var chain = root.querySelector('.fa-chain'), curve = root.querySelector('.fa-curve');
    var range = root.querySelector('input'), out = root.querySelector('output');
    var buttons = root.querySelectorAll('[data-coated]');

    function arrow(cx, cy, r, deg, cls) {
      var a = deg * Math.PI / 180, dx = r * Math.sin(a), dy = r * Math.cos(a);
      return '<line class="' + cls + '" x1="' + (cx - dx) + '" y1="' + (cy + dy) + '" x2="' + (cx + dx) + '" y2="' + (cy - dy) + '"/>';
    }

    function draw() {
      var theta = rotation(s.B, s.coated), I = malus(theta);
      var w = chain.clientWidth || 560, h = 150, cy = 62;
      var x1 = 26, x2 = w - 88, r = 24, gap = w < 420 ? 34 : 46, a = x1 + gap, b = x2 - gap, i;
      var svg = '<line class="fa-beam" x1="0" x2="' + a + '" y1="' + cy + '" y2="' + cy + '"/>' +
        '<line class="fa-beam" x1="' + b + '" x2="' + (w - 26) + '" y1="' + cy + '" y2="' + cy + '" style="opacity:' + I + '"/>' +
        '<rect class="fa-tube' + (s.coated ? ' is-coated' : '') + '" x="' + a + '" y="' + (cy - 21) + '" width="' + (b - a) + '" height="42" rx="21"/>';
      var n = Math.max(5, Math.floor((b - a) / 26));
      for (i = 0; i < n; i++) {
        var f = (i + 0.5) / n;
        svg += arrow(a + 14 + (b - a - 28) * f, cy, 13, theta * f, 'fa-inner');
      }
      // field lines, more opaque as B grows
      for (i = 0; i < 2; i++) {
        var fy = cy + (i ? 34 : -34);
        svg += '<path class="fa-lines" style="opacity:' + (s.B / FIELD_MAX) + '" d="M' + (a + 12) + ' ' + fy + 'H' + (b - 12) + 'm-7 -5l7 5l-7 5"/>';
      }
      [[x1, 0], [x2, theta]].forEach(function (d) {
        svg += '<circle class="fa-dial" cx="' + d[0] + '" cy="' + cy + '" r="' + r + '"/>' +
          '<line class="fa-axis" x1="' + d[0] + '" x2="' + d[0] + '" y1="' + (cy - r) + '" y2="' + (cy + r) + '"/>' +
          arrow(d[0], cy, r - 5, d[1], 'fa-arrow');
      });
      svg += '<circle class="fa-glow" cx="' + (w - 26) + '" cy="' + cy + '" r="17" style="opacity:' + Math.pow(I, 2.4) + '"/><circle class="fa-dial" cx="' + (w - 26) + '" cy="' + cy + '" r="17"/>' +
        '<text x="' + (x1 - r) + '" y="116">' + t.polIn + '</text>' +
        '<text x="' + w + '" y="116" text-anchor="end">' + t.rotation + ' <tspan class="fa-value">' + number(theta, theta < 1 ? 2 : 1, lang) + '°</tspan></text>' +
        '<text x="' + w + '" y="139" text-anchor="end">' + t.light + ' <tspan class="fa-value">' + number(I * 100, theta < 1 ? 2 : 1, lang) + ' %</tspan></text>';
      chain.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
      chain.innerHTML = svg;

      var W = curve.clientWidth || 560, H = 170, L = 54, B = H - 26, top = 12;
      var px = function (field) { return L + (W - L - 10) * field / FIELD_MAX; };
      var py = function (i0) { return top + (B - top) * (1 - i0) / 0.3; };
      var line = function (coated) {
        var d = '';
        for (var k = 0; k <= 80; k++) {
          var f = FIELD_MAX * k / 80;
          d += (k ? 'L' : 'M') + px(f).toFixed(1) + ' ' + py(malus(rotation(f, coated))).toFixed(1);
        }
        return d;
      };
      var c = [1, 0.9, 0.8, 0.7].map(function (v) {
        return '<line class="fa-grid" x1="' + L + '" x2="' + (W - 10) + '" y1="' + py(v) + '" y2="' + py(v) + '"/><text x="' + (L - 8) + '" y="' + (py(v) + 4) + '" text-anchor="end">' + Math.round(v * 100) + ' %</text>';
      }).join('');
      c += [0, 0.1, 0.2].map(function (f) { return '<text x="' + px(f) + '" y="' + (H - 6) + '" text-anchor="' + (f ? 'middle' : 'start') + '">' + Math.round(f * 1000) + (f ? '' : ' mT') + '</text>'; }).join('');
      c += '<path class="fa-line is-off" d="' + line(!s.coated) + '"/><path class="fa-line" d="' + line(s.coated) + '"/>' +
        '<circle class="fa-point" r="7" cx="' + px(s.B) + '" cy="' + py(I) + '"/>';
      curve.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      curve.innerHTML = c;

      out.textContent = Math.round(s.B * 1000) + ' mT';
      range.setAttribute('aria-valuetext', Math.round(s.B * 1000) + ' mT, ' + t.rotation + ' ' + number(theta, 1, lang) + '°, ' + t.light + ' ' + number(I * 100, 1, lang) + ' %');
      range.style.setProperty('--fill', (s.B / FIELD_MAX * 100) + '%');
      buttons.forEach(function (btn) { btn.setAttribute('aria-pressed', String((btn.dataset.coated === '1') === s.coated)); });
    }

    range.addEventListener('input', function () { s.B = range.value / 1000; draw(); });
    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () { s.coated = btn.dataset.coated === '1'; draw(); });
    });
    onResize(root, draw);
    draw();
  }

  /* ----------------------------------------------------------------- Ada */
  var EXAMPLES = ['[(a + b) * c]', 'f(x[1)]', '((a + b) * c'];
  var CLOSES = { ')': '(', ']': '[' };
  var stackState = { text: EXAMPLES[0] };

  /* Every step of the algorithm, so that it can be replayed at reading speed. */
  function check(text) {
    var stack = [], steps = [];
    for (var i = 0; i < text.length; i++) {
      var c = text[i], top = stack[stack.length - 1];
      if (c === '(' || c === '[') {
        stack.push({ c: c, i: i });
        steps.push({ i: i, kind: 'push', args: [c] });
      } else if (CLOSES[c]) {
        if (!top) { steps.push({ i: i, kind: 'extra', args: [c, i + 1], stack: [] }); return steps; }
        if (top.c !== CLOSES[c]) { steps.push({ i: i, kind: 'mismatch', args: [c, top.c, i + 1], stack: stack.slice() }); return steps; }
        stack.pop();
        steps.push({ i: i, kind: 'pop', args: [c, top.c] });
      } else continue;
      steps[steps.length - 1].stack = stack.slice();
    }
    if (!steps.length) return steps;
    if (stack.length) {
      var o = stack[stack.length - 1];
      steps.push({ i: o.i, kind: 'unclosed', args: [o.c, o.i + 1], stack: stack.slice() });
    } else steps.push({ i: -1, kind: 'ok', args: [], stack: [] });
    return steps;
  }

  function stackDemo(root, lang) {
    var t = TEXT[lang], timer = 0;
    root.innerHTML =
      '<label class="st-input"><span class="demo-label">' + t.expression + '</span>' +
        '<input type="text" maxlength="28" autocomplete="off" autocapitalize="off" spellcheck="false" value="' + esc(stackState.text) + '"></label>' +
      '<div class="st-examples"><span>' + t.examples + '</span>' + EXAMPLES.map(function (e) { return '<button type="button" data-example="' + esc(e) + '">' + esc(e) + '</button>'; }).join('') + '</div>' +
      '<div class="st-run"><div class="st-tape" aria-hidden="true"></div>' +
        '<div class="st-stack"><span class="demo-label">' + t.stack + '</span><ol aria-hidden="true"></ol></div></div>' +
      '<div class="st-foot"><p class="st-message" role="status"></p><button type="button" class="st-replay">' + t.replay + '</button></div>' +
      '<p class="demo-note">' + t.stackNote + '</p>';
    var input = root.querySelector('input'), tape = root.querySelector('.st-tape');
    var pile = root.querySelector('ol'), message = root.querySelector('.st-message');

    function show(step, silent) {
      var bad = step && ['extra', 'mismatch', 'unclosed'].indexOf(step.kind) > -1;
      tape.innerHTML = stackState.text.split('').map(function (c, i) {
        var cls = step && i === step.i ? (bad ? 'is-bad' : 'is-now') : (step && (step.i < 0 || i < step.i || step.kind === 'unclosed') ? 'is-read' : '');
        return '<span class="' + cls + '">' + (c === ' ' ? '&nbsp;' : esc(c)) + '</span>';
      }).join('');
      var items = step ? step.stack : [];
      pile.innerHTML = items.length ? items.map(function (o, k) {
        return '<li class="' + (step.kind === 'push' && k === items.length - 1 ? 'is-new' : '') + '">' + o.c + '</li>';
      }).join('') : '<li class="is-empty">' + t.emptyStack + '</li>';
      message.className = 'st-message' + (bad ? ' is-bad' : step && step.kind === 'ok' ? ' is-ok' : '');
      if (!silent) message.textContent = step ? (typeof t[step.kind] === 'function' ? t[step.kind].apply(null, step.args) : t[step.kind]) : (check(stackState.text).length ? t.start : t.nothing);
    }

    function run() {
      clearTimeout(timer);
      var steps = check(stackState.text);
      if (!steps.length || reduceMotion) { show(steps[steps.length - 1]); return; }
      show(null);
      var k = 0;
      (function next() {
        timer = setTimeout(function () {
          if (!root.isConnected) return;
          show(steps[k++]);
          if (k < steps.length) next();
        }, k ? 750 : 450);
      })();
    }

    input.addEventListener('input', function () {
      stackState.text = input.value;
      clearTimeout(timer);
      var steps = check(input.value);
      show(steps[steps.length - 1]);
    });
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') run(); });
    root.querySelectorAll('[data-example]').forEach(function (b) {
      b.addEventListener('click', function () { stackState.text = input.value = b.dataset.example; run(); });
    });
    root.querySelector('.st-replay').addEventListener('click', run);

    show(null);
    whenSeen(root, run);
  }

  /* -------------------------------------------------------------- MATLAB */
  var N = 16;
  var LETTERS = [ // "N7", the school's nickname
    '................', '................', '................',
    '.#....#..######.', '.##...#..######.', '.##...#......##.', '.###..#......##.', '.#.#..#.....##..',
    '.#.##.#.....##..', '.#..#.#....##...', '.#..###....##...', '.#...##...##....', '.#....#...##....',
    '................', '................', '................'
  ];
  var A = LETTERS.map(function (row, i) {
    return row.split('').map(function (c, j) { return c === '#' ? 235 : 12 + (i + j) * 2; });
  });
  var map = function (fn) { return A.map(function (row, i) { return row.map(function (v, j) { return fn(i, j, v); }); }); };
  var COMMANDS = {
    "A'": function () { return map(function (i, j) { return A[j][i]; }); },
    'fliplr(A)': function () { return map(function (i, j) { return A[i][N - 1 - j]; }); },
    '255 - A': function () { return map(function (i, j, v) { return 255 - v; }); },
    "conv2(A,ones(3)/9,'same')": function () {
      return map(function (i, j) {
        var sum = 0;
        for (var a = -1; a < 2; a++) for (var b = -1; b < 2; b++) sum += (A[i + a] && A[i + a][j + b]) || 0;
        return Math.round(sum / 9);
      });
    },
    'randi([0 255],16)': function () { return map(function () { return Math.floor(Math.random() * 256); }); },
    'zeros(16)': function () { return map(function () { return 0; }); }
  };

  function matrix(root, lang) {
    var t = TEXT[lang];
    root.innerHTML =
      '<p class="demo-hint">' + t.matrixHint + '</p>' +
      '<div class="mx"><div><canvas width="640" height="640" role="img" aria-label="' + t.canvas + '"></canvas>' +
        '<p class="mx-cell">' + t.size + '</p></div>' +
        '<div class="mx-commands">' + Object.keys(COMMANDS).map(function (c) {
          return '<button type="button" data-cmd="' + esc(c) + '"><code>' + esc(c) + '</code><span>' + t.cmd[c] + '</span></button>';
        }).join('') + '</div></div>' +
      '<p class="demo-note">' + t.matrixNote + '</p>';
    var canvas = root.querySelector('canvas'), ctx = canvas.getContext('2d'), cell = root.querySelector('.mx-cell');
    var size = canvas.width / N, drawing = false, frame = 0;

    function paint(values) {
      for (var i = 0; i < N; i++) for (var j = 0; j < N; j++) {
        var v = values[i][j] / 255; // colour map: navy → electric blue → white
        var c = v < 0.5 ? mix([11, 24, 66], [31, 63, 230], v * 2) : mix([31, 63, 230], [255, 255, 255], v * 2 - 1);
        ctx.fillStyle = 'rgb(' + c + ')';
        ctx.fillRect(j * size, i * size, size, size);
      }
    }
    function mix(a, b, k) { return a.map(function (x, i) { return Math.round(x + (b[i] - x) * k); }).join(','); }

    function apply(name) {
      var from = A, to = COMMANDS[name](), start = performance.now();
      A = to;
      cancelAnimationFrame(frame);
      if (reduceMotion) { paint(A); return; }
      (function step(now) {
        var k = Math.min(1, Math.max(0, (now - start) / 260));
        paint(from.map(function (row, i) { return row.map(function (v, j) { return v + (to[i][j] - v) * k; }); }));
        if (k < 1) frame = requestAnimationFrame(step);
      })(start);
    }

    function at(e) {
      var box = canvas.getBoundingClientRect();
      var j = Math.floor((e.clientX - box.left) / box.width * N), i = Math.floor((e.clientY - box.top) / box.height * N);
      return i >= 0 && j >= 0 && i < N && j < N ? { i: i, j: j } : null;
    }
    function move(e) {
      var p = at(e);
      if (!p) return;
      if (drawing) { cancelAnimationFrame(frame); A[p.i][p.j] = 255; paint(A); }
      cell.textContent = t.cell(p.i + 1, p.j + 1, A[p.i][p.j]);
    }
    canvas.addEventListener('pointerdown', function (e) { drawing = true; canvas.setPointerCapture(e.pointerId); move(e); });
    canvas.addEventListener('pointermove', move);
    ['pointerup', 'pointercancel'].forEach(function (n) { canvas.addEventListener(n, function () { drawing = false; }); });
    canvas.addEventListener('pointerleave', function () { cell.textContent = t.size; });
    root.querySelectorAll('[data-cmd]').forEach(function (b) { b.addEventListener('click', function () { apply(b.dataset.cmd); }); });
    paint(A);
  }

  /* ------------------------------------------------------------- Helpers */
  function onResize(root, fn) {
    var width = root.clientWidth;
    new ResizeObserver(function () { if (root.clientWidth !== width) { width = root.clientWidth; fn(); } }).observe(root);
  }
  function whenSeen(root, fn) {
    var io = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { io.disconnect(); fn(); }
    }, { threshold: 0.5 });
    io.observe(root);
  }

  window.DEMOS = { faraday: faraday, stack: stackDemo, matrix: matrix };
})();
