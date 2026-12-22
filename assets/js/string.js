/*
 * The edge between two sections behaves like a guitar string: cross it with the
 * pointer and a wave travels along it (1D wave equation, with a little damping).
 * <canvas data-string>       paints the page colour below the string
 * <canvas data-string="top"> paints the page colour above it
 */
(function () {
  'use strict';
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var STEP = 10;        // px between two points
  var SPEED = 0.22;     // (c·dt/dx)², must stay below 1 to be stable
  var DAMPING = 0.988;
  var SPRING = 0.0012;  // pulls the string back to rest

  function makeString(canvas) {
    var ctx = canvas.getContext('2d');
    var host = canvas.parentElement;
    var fillTop = canvas.dataset.string === 'top';
    var y = [], v = [], width, height, frame = 0, visible = false, last = null;

    function resize() {
      var ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      var n = Math.ceil(width / STEP) + 2;
      y = new Array(n).fill(0);
      v = new Array(n).fill(0);
      draw();
    }

    function draw() {
      var mid = height / 2, max = mid - 4;
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.moveTo(0, fillTop ? 0 : height);
      for (var i = 0; i < y.length; i++) {
        ctx.lineTo(i * STEP, mid + Math.max(-max, Math.min(max, y[i])));
      }
      ctx.lineTo(width + STEP, fillTop ? 0 : height);
      ctx.fill();
    }

    function tick() {
      var energy = 0, n = y.length, i;
      for (var pass = 0; pass < 3; pass++) {
        for (i = 0; i < n; i++) {
          var left = y[i ? i - 1 : 0], right = y[i < n - 1 ? i + 1 : n - 1];
          v[i] = (v[i] + SPEED * (left + right - 2 * y[i]) - SPRING * y[i]) * DAMPING;
        }
        for (i = 0; i < n; i++) y[i] += v[i];
      }
      for (i = 0; i < n; i++) energy += Math.abs(v[i]) + Math.abs(y[i]) * 0.05;
      if (energy / n < 0.004) { y.fill(0); v.fill(0); }
      draw();
      frame = visible && energy / n >= 0.004 ? requestAnimationFrame(tick) : 0;
    }

    function pluck(x, force, spread) {
      for (var i = 0; i < y.length; i++) {
        var d = (i * STEP - x) / spread;
        v[i] += force * Math.exp(-d * d);
      }
      if (!frame && visible) frame = requestAnimationFrame(tick);
    }

    host.addEventListener('pointermove', function (e) {
      var box = canvas.getBoundingClientRect();
      var now = { x: e.clientX - box.left, y: e.clientY - box.top - box.height / 2 };
      if (last) {
        var crossed = last.y * now.y <= 0 && last.y !== now.y;
        var near = Math.abs(now.y) < 26;
        var dy = Math.max(-40, Math.min(40, now.y - last.y));
        if (crossed) pluck(now.x, dy * 0.16 || 1, 46);
        else if (near) pluck(now.x, (dy + Math.abs(now.x - last.x) * 0.25) * 0.05, 40);
      }
      last = now;
    });
    host.addEventListener('pointerleave', function () { last = null; });

    new IntersectionObserver(function (entries) {
      var was = visible;
      visible = entries[0].isIntersecting;
      if (visible && !was) pluck(width * 0.62, fillTop ? -4 : 5, 70);
    }).observe(canvas);
    new ResizeObserver(function () { if (canvas.clientWidth !== width) resize(); }).observe(canvas);
    resize();
  }

  document.querySelectorAll('canvas[data-string]').forEach(makeString);
})();
