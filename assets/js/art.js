/*
 * One small animated drawing per project, keyed by the project id.
 * Purely decorative: every drawing is hidden from assistive technologies.
 */
window.ART = (function () {
  'use strict';
  var range = function (n) { return Array.from({ length: n }, function (_, i) { return i; }); };
  var svg = function (name, body) {
    return '<svg class="art art-' + name + '" viewBox="0 0 320 170" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + body + '</svg>';
  };

  // The polarisation turns a little more at each step along the fibre.
  var fibre = '<path class="art-beam" d="M0 85H320"/><rect class="art-tube" x="42" y="52" width="236" height="66" rx="33"/>' +
    range(10).map(function (i) {
      return '<g transform="translate(' + (66 + i * 20) + ' 85)"><path class="art-spin" style="--turn:' + (i * 8) + 'deg" d="M0-22V22"/></g>';
    }).join('') + '<circle class="art-photon" r="5" cy="85"/>';

  // Brackets, and the stack they fill.
  var stack = '<g class="art-brackets"><text x="26" y="112">[</text><text x="64" y="112">(</text><text x="118" y="112">)</text><text x="156" y="112">]</text></g>' +
    '<path class="art-well" d="M222 26V140H290V26"/>' +
    range(3).map(function (i) { return '<rect class="art-block" style="--i:' + i + '" x="230" y="' + (106 - i * 32) + '" width="52" height="26" rx="4"/>'; }).join('');

  // A matrix whose values ripple like an image.
  var matrix = range(6).map(function (r) {
    return range(12).map(function (c) {
      return '<rect class="art-cell" style="--d:' + ((r * 1.3 + c + Math.sin(r * c) * 2) * 0.16).toFixed(2) + 's" x="' + (4 + c * 26.2) + '" y="' + (7 + r * 26.2) + '" width="23" height="23" rx="3"/>';
    }).join('');
  }).join('');

  return { tipe: svg('fibre', fibre), ada: svg('stack', stack), matlab: svg('matrix', matrix) };
})();
