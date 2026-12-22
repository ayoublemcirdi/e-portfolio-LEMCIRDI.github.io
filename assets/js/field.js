/*
 * Background: a bundle of optical fibres carrying light, bent by the pointer
 * the way a magnet would (a nod to the TIPE project). One fragment shader, no
 * library. Without WebGL 2 the page keeps the CSS gradient behind the canvas.
 *
 * window.FIELD.go(index)  glides to another part of the field (one per page)
 */
(function () {
  'use strict';
  window.FIELD = { go: function () {} };

  var canvas = document.getElementById('field');
  var gl = canvas && canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return;

  var VERTEX = '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  var FRAGMENT = `#version 300 es
  precision highp float;
  uniform vec2 size;
  uniform float time, seed, calm, rush, magnet;
  uniform vec2 pointer;
  out vec4 color;

  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * f * (f * (f * 6. - 15.) + 10.);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y) * 2. - 1.;
  }

  /* Each fibre is a level line of "flow", so they never cross. */
  float flow(vec2 p, float t) {
    vec2 q = p * vec2(.75, .95) + vec2(seed * 3.1 - t * .05, seed * 1.7);
    float a = noise(q + vec2(0., t * .04));
    float b = noise(q * 1.9 + vec2(a * .8 - t * .07, 4.2));
    vec2 d = p - pointer;
    float pull = magnet * d.y / (dot(d, d) * 9. + .22);
    return p.y * 1.2 + p.x * .22 * sin(seed * 1.3 + .6) + a * .40 + b * .11 - pull * .34;
  }

  float strands(float f, float x, float count, float t, float shift) {
    float l = f * count + shift;
    float w = max(fwidth(l), .001);
    float id = floor(l);
    float r = hash(vec2(id, 7.3 + shift));
    float d = abs(fract(l) - .5);
    float line = 1. - smoothstep(w * .35, w * 1.35 + .015, d);
    float halo = exp(-d * 9.) * .22;
    float pulse = pow(.5 + .5 * sin(x * (1.6 + r * 1.8) - t * (.5 + r * .9) + r * 60.), 14.);
    float fade = 1. - smoothstep(.22, .6, w);
    return (line + halo) * (.10 + r * .28 + pulse * (1.5 + rush * 3.)) * fade;
  }

  void main() {
    vec2 p = (gl_FragCoord.xy - .5 * size) / size.y;
    float t = time;
    float f = flow(p, t);
    float far = flow(p * .8 + vec2(3.7, .6), t * .6);

    /* Broad folds of light, like silk, under the fibres. */
    float fold = pow(.5 + .5 * sin(f * 6.2 + t * .1), 2.6);
    float deep = pow(.5 + .5 * sin(far * 4.4 - t * .07 + 1.), 2.2);
    float band = exp(-pow(f * 1.25 + .05, 2.) * 2.4);

    vec3 wine = vec3(.17, .008, .035), crimson = vec3(.80, .035, .11), hot = vec3(1., .50, .44);
    vec3 c = vec3(.022, .010, .016);
    c += wine * deep * .6;
    c += mix(wine, crimson, fold * .75) * fold * band * .40;

    float near = strands(f, p.x, 36., t, 0.) * (.25 + band);
    float back = strands(far, p.x + 2., 30., t * .7, 11.) * .22;
    c += crimson * back * (1. - calm * .5);
    c += mix(crimson, hot, clamp(near * .7, 0., 1.)) * near * .85;

    /* Glow behind the portrait on the home page. */
    c += crimson * exp(-dot(p - vec2(0., .10), p - vec2(0., .10)) * 6.) * .32 * (1. - calm);
    c += crimson * rush * .10;

    c *= mix(mix(.62, 1., smoothstep(.5, 1.3, size.x / size.y)), .30, calm);
    c *= 1. - .55 * smoothstep(.35, 1.15, length(p * vec2(.75, 1.05)));
    c = c / (1. + c * .35);
    c = pow(c, vec3(.88)) + (hash(gl_FragCoord.xy + fract(t)) - .5) / 90.;
    color = vec4(c, 1.);
  }`;

  function compile(type, source) {
    var shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    return shader;
  }

  var program = gl.createProgram();
  try {
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  } catch (e) { console.warn('Background disabled:', e.message); return; }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(gl.getAttribLocation(program, 'a'));
  gl.vertexAttribPointer(gl.getAttribLocation(program, 'a'), 2, gl.FLOAT, false, 0, 0);
  var at = {};
  ['size', 'time', 'seed', 'calm', 'rush', 'magnet', 'pointer'].forEach(function (n) { at[n] = gl.getUniformLocation(program, n); });

  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var scale = Math.min(window.devicePixelRatio || 1, 1.5);
  var clock = 20, last = 0, frame = 0, slow = 0, lost = false;
  var now = { seed: 0, calm: 0, rush: 0, magnet: 0, x: 0.4, y: 0 };
  var goal = { seed: 0, calm: 0, magnet: 0, x: 0.4, y: 0 };

  function resize() {
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * scale));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * scale));
    gl.viewport(0, 0, canvas.width, canvas.height);
  }

  function draw() {
    gl.uniform2f(at.size, canvas.width, canvas.height);
    gl.uniform1f(at.time, clock);
    ['seed', 'calm', 'rush', 'magnet'].forEach(function (n) { gl.uniform1f(at[n], now[n]); });
    gl.uniform2f(at.pointer, now.x, now.y);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function tick(stamp) {
    frame = 0;
    if (lost) return;
    var gap = last ? stamp - last : 16;
    var dt = Math.min(gap, 50) / 1000;
    last = stamp;
    // Too slow for this device: lower the resolution, then settle for a still picture.
    slow = gap > 34 && gap < 400 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 24) {
      slow = 0;
      if (scale > 0.5) { scale = Math.max(0.5, scale * 0.7); resize(); } else still = true;
    }
    var ease = function (rate) { return 1 - Math.exp(-dt * rate); };
    ['seed', 'calm', 'magnet'].forEach(function (n) { now[n] += (goal[n] - now[n]) * ease(n === 'magnet' ? 4 : 2.6); });
    now.x += (goal.x - now.x) * ease(7);
    now.y += (goal.y - now.y) * ease(7);
    now.rush *= Math.exp(-dt * 1.7);
    clock += dt * (1 + now.rush * 5);
    draw();
    start();
  }

  function start() { if (!frame && !still && !document.hidden) frame = requestAnimationFrame(tick); }
  function jump() { ['seed', 'calm'].forEach(function (n) { now[n] = goal[n]; }); draw(); }

  window.addEventListener('pointermove', function (e) {
    goal.x = (e.clientX - window.innerWidth / 2) / window.innerHeight;
    goal.y = 0.5 - e.clientY / window.innerHeight;
    goal.magnet = 1;
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', function () { goal.magnet = 0; });
  window.addEventListener('pointerup', function (e) { if (e.pointerType !== 'mouse') goal.magnet = 0; });
  window.addEventListener('pointercancel', function () { goal.magnet = 0; });
  document.addEventListener('visibilitychange', function () { last = 0; start(); });
  canvas.addEventListener('webglcontextlost', function () { lost = true; canvas.hidden = true; });
  new ResizeObserver(function () { resize(); draw(); }).observe(canvas);

  window.FIELD.go = function (index, first) {
    goal.seed = index * 0.9;
    goal.calm = index ? 1 : 0;
    if (first || still) jump(); else now.rush = 1;
  };
  resize();
  draw();
  start();
})();
