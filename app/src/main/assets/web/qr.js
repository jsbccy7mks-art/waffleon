// Waffle On: a tiny QR code maker, so the TV can show a code that a phone camera opens.
// Byte mode only, error-correction level M, versions 1 to 6 (up to 106 letters): plenty for a web address.
// Based on the standard QR Code algorithm (ISO/IEC 18004); plain ES5 like the rest of the game.
(function (root) {
  'use strict';

  var ECC_PER_BLOCK = [-1, 10, 16, 26, 18, 24, 16];          // level M, versions 1 to 6
  var NUM_BLOCKS = [-1, 1, 1, 1, 2, 2, 4];
  var MAX_VERSION = 6;

  function rawModules(ver) {
    var r = (16 * ver + 128) * ver + 64;
    if (ver >= 2) {
      var na = Math.floor(ver / 7) + 2;
      r -= (25 * na - 10) * na - 55;
    }
    return r;
  }
  function dataCodewords(ver) { return Math.floor(rawModules(ver) / 8) - ECC_PER_BLOCK[ver] * NUM_BLOCKS[ver]; }

  // --- arithmetic in GF(256) for the Reed-Solomon error correction
  function gmul(x, y) {
    var z = 0;
    for (var i = 7; i >= 0; i--) {
      z = (z << 1) ^ ((z >>> 7) * 0x11D);
      z ^= ((y >>> i) & 1) * x;
    }
    return z & 255;
  }
  function rsDivisor(degree) {
    var r = [], i, j, root = 1;
    for (i = 0; i < degree - 1; i++) r.push(0);
    r.push(1);
    for (i = 0; i < degree; i++) {
      for (j = 0; j < degree; j++) {
        r[j] = gmul(r[j], root);
        if (j + 1 < degree) r[j] ^= r[j + 1];
      }
      root = gmul(root, 2);
    }
    return r;
  }
  function rsRemainder(data, div) {
    var r = [], i;
    for (i = 0; i < div.length; i++) r.push(0);
    for (var k = 0; k < data.length; k++) {
      var factor = data[k] ^ r.shift();
      r.push(0);
      for (i = 0; i < div.length; i++) r[i] ^= gmul(div[i], factor);
    }
    return r;
  }

  function utf8(text) {
    var out = [], i;
    var s = unescape(encodeURIComponent(text));
    for (i = 0; i < s.length; i++) out.push(s.charCodeAt(i));
    return out;
  }

  function bitsFor(bytes, ver) {
    var bits = [], i, b;
    function put(val, len) { for (var k = len - 1; k >= 0; k--) bits.push((val >>> k) & 1); }
    put(4, 4);                          // byte mode
    put(bytes.length, 8);               // character count (8 bits up to version 9)
    for (i = 0; i < bytes.length; i++) put(bytes[i], 8);
    var cap = dataCodewords(ver) * 8;
    put(0, Math.min(4, cap - bits.length));
    while (bits.length % 8) bits.push(0);
    var pad = [0xEC, 0x11], p = 0;
    while (bits.length < cap) { put(pad[p], 8); p ^= 1; }
    var out = [];
    for (i = 0; i < bits.length; i += 8) {
      b = 0;
      for (var k = 0; k < 8; k++) b = (b << 1) | bits[i + k];
      out.push(b);
    }
    return out;
  }

  function addEcc(data, ver) {
    var nb = NUM_BLOCKS[ver], eccLen = ECC_PER_BLOCK[ver];
    var raw = Math.floor(rawModules(ver) / 8);
    var shortBlocks = nb - raw % nb, shortLen = Math.floor(raw / nb);
    var blocks = [], div = rsDivisor(eccLen), i, j, k = 0;
    for (i = 0; i < nb; i++) {
      var dat = data.slice(k, k + shortLen - eccLen + (i < shortBlocks ? 0 : 1));
      k += dat.length;
      var ecc = rsRemainder(dat, div);
      if (i < shortBlocks) dat.push(0);
      blocks.push(dat.concat(ecc));
    }
    var out = [];
    for (i = 0; i < blocks[0].length; i++) {
      for (j = 0; j < nb; j++) {
        if (i !== shortLen - eccLen || j >= shortBlocks) out.push(blocks[j][i]);
      }
    }
    return out;
  }

  function alignPositions(ver) {
    if (ver === 1) return [];
    var n = Math.floor(ver / 7) + 2;
    var step = Math.ceil((ver * 4 + 4) / (n * 2 - 2)) * 2;
    var size = ver * 4 + 17, res = [6];
    for (var pos = size - 7; res.length < n; pos -= step) res.splice(1, 0, pos);
    return res;
  }

  function build(bytes, ver) {
    var size = ver * 4 + 17, x, y, i;
    var mod = [], fn = [];
    for (y = 0; y < size; y++) { mod.push([]); fn.push([]); for (x = 0; x < size; x++) { mod[y].push(false); fn[y].push(false); } }
    function setFn(px, py, dark) { mod[py][px] = dark; fn[py][px] = true; }

    // timing patterns
    for (i = 0; i < size; i++) { setFn(6, i, i % 2 === 0); setFn(i, 6, i % 2 === 0); }
    // finder patterns, with their white border
    function finder(cx, cy) {
      for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
        var dist = Math.max(Math.abs(dx), Math.abs(dy)), px = cx + dx, py = cy + dy;
        if (px >= 0 && px < size && py >= 0 && py < size) setFn(px, py, dist !== 2 && dist !== 4);
      }
    }
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
    // alignment patterns
    var ap = alignPositions(ver);
    for (i = 0; i < ap.length; i++) for (var j = 0; j < ap.length; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === ap.length - 1) || (i === ap.length - 1 && j === 0)) continue;
      for (var ay = -2; ay <= 2; ay++) for (var ax = -2; ax <= 2; ax++) setFn(ap[i] + ax, ap[j] + ay, Math.max(Math.abs(ax), Math.abs(ay)) !== 1);
    }
    // reserve the format bits (drawn properly once the mask is known)
    function formatBits(mask) {
      var data = (0 << 3) | mask;                  // level M is 0
      var rem = data;
      for (var k = 0; k < 10; k++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      return ((data << 10) | rem) ^ 0x5412;
    }
    function drawFormat(mask) {
      var bits = formatBits(mask), k;
      function bit(n) { return ((bits >>> n) & 1) !== 0; }
      for (k = 0; k <= 5; k++) setFn(8, k, bit(k));
      setFn(8, 7, bit(6)); setFn(8, 8, bit(7)); setFn(7, 8, bit(8));
      for (k = 9; k < 15; k++) setFn(14 - k, 8, bit(k));
      for (k = 0; k < 8; k++) setFn(size - 1 - k, 8, bit(k));
      for (k = 8; k < 15; k++) setFn(8, size - 15 + k, bit(k));
      setFn(8, size - 8, true);                    // the one always-dark module
    }
    drawFormat(0);

    // the data, zig-zagging up and down in pairs of columns
    var codewords = addEcc(bitsFor(bytes, ver), ver);
    var n = 0;
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < size; vert++) {
        for (var jj = 0; jj < 2; jj++) {
          var cx = right - jj, upward = ((right + 1) & 2) === 0, cy = upward ? size - 1 - vert : vert;
          if (!fn[cy][cx] && n < codewords.length * 8) {
            mod[cy][cx] = ((codewords[n >>> 3] >>> (7 - (n & 7))) & 1) !== 0;
            n++;
          }
        }
      }
    }
    return { mod: mod, fn: fn, size: size, drawFormat: drawFormat };
  }

  var MASKS = [
    function (x, y) { return (x + y) % 2 === 0; },
    function (x, y) { return y % 2 === 0; },
    function (x, y) { return x % 3 === 0; },
    function (x, y) { return (x + y) % 3 === 0; },
    function (x, y) { return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; },
    function (x, y) { return x * y % 2 + x * y % 3 === 0; },
    function (x, y) { return (x * y % 2 + x * y % 3) % 2 === 0; },
    function (x, y) { return ((x + y) % 2 + x * y % 3) % 2 === 0; }
  ];
  function applyMask(q, m) {
    for (var y = 0; y < q.size; y++) for (var x = 0; x < q.size; x++) if (!q.fn[y][x] && MASKS[m](x, y)) q.mod[y][x] = !q.mod[y][x];
  }
  // A simple penalty: long runs of one colour, 2x2 blocks of one colour, and too many dark or light modules.
  function penalty(q) {
    var size = q.size, score = 0, x, y, run, dark = 0;
    for (var pass = 0; pass < 2; pass++) {
      for (y = 0; y < size; y++) {
        run = 1;
        for (x = 1; x < size; x++) {
          var a = pass ? q.mod[x][y] : q.mod[y][x], b = pass ? q.mod[x - 1][y] : q.mod[y][x - 1];
          if (a === b) { run++; if (run === 5) score += 3; else if (run > 5) score++; } else run = 1;
        }
      }
    }
    for (y = 0; y < size - 1; y++) for (x = 0; x < size - 1; x++) {
      var c = q.mod[y][x];
      if (c === q.mod[y][x + 1] && c === q.mod[y + 1][x] && c === q.mod[y + 1][x + 1]) score += 3;
    }
    for (y = 0; y < size; y++) for (x = 0; x < size; x++) if (q.mod[y][x]) dark++;
    score += Math.floor(Math.abs(dark * 20 - size * size * 10) / (size * size)) * 10;
    return score;
  }

  // The code for some text, as rows of true (dark) and false (light). Returns null if the text is too long.
  function matrix(text) {
    var bytes = utf8(String(text)), ver = 0, v;
    for (v = 1; v <= MAX_VERSION; v++) {
      if (bytes.length + 2 <= dataCodewords(v)) { ver = v; break; }      // 4 + 8 bits of header and up to 4 of terminator
    }
    if (!ver) return null;
    var best = null, bestScore = 1e9, m;
    for (m = 0; m < 8; m++) {
      var q = build(bytes, ver);
      applyMask(q, m);
      q.drawFormat(m);
      var p = penalty(q);
      if (p < bestScore) { bestScore = p; best = q; }
    }
    return best.mod;
  }

  // The code as an SVG picture: dark squares on a white card with a quiet border.
  function svg(text, cls) {
    var m = matrix(text);
    if (!m) return '';
    var n = m.length, pad = 3, d = '', x, y;
    for (y = 0; y < n; y++) {
      for (x = 0; x < n; x++) {
        if (!m[y][x]) continue;
        var run = 1;
        while (x + run < n && m[y][x + run]) run++;
        d += 'M' + (x + pad) + ' ' + (y + pad) + 'h' + run + 'v1h-' + run + 'z';
        x += run - 1;
      }
    }
    var s = n + pad * 2;
    return '<svg class="' + (cls || 'qr') + '" viewBox="0 0 ' + s + ' ' + s + '" shape-rendering="crispEdges">' +
      '<rect width="' + s + '" height="' + s + '" fill="#fff"/><path d="' + d + '" fill="#1a0e08"/></svg>';
  }

  var api = { matrix: matrix, svg: svg };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.WaffleQR = api;
})(typeof window !== 'undefined' ? window : this);
