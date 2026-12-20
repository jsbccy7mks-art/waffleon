// Tests for the game rules and the word lists. No browser needed:  node tests/game.test.js
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const web = path.join(__dirname, '..', 'app', 'src', 'main', 'assets', 'web');
const G = require(path.join(web, 'game.js'));
const RAW = require(path.join(web, 'words.js'));

let passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('PASS ' + name); }
  catch (e) { console.log('FAIL ' + name + '\n     ' + e.message); process.exitCode = 1; }
}

// a repeatable random number generator
function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

// ------------------------------------------------------------------ word lists
test('both packs have all six categories', () => {
  ['adult', 'kids'].forEach((p) => {
    G.CATS.forEach((c) => assert.ok(RAW[p][c.id], p + ' is missing ' + c.id));
  });
});

test('enough words in each pack and category', () => {
  const total = { adult: 0, kids: 0 };
  ['adult', 'kids'].forEach((p) => {
    G.CATS.forEach((c) => {
      const n = RAW[p][c.id].split('|').length;
      total[p] += n;
      assert.ok(n >= (p === 'adult' ? 120 : 70), p + '/' + c.id + ' only has ' + n);
    });
  });
  assert.ok(total.adult >= 900, 'adult total ' + total.adult);
  assert.ok(total.kids >= 480, 'kids total ' + total.kids);
});

test('no word is repeated inside a pack, and none is blank or has stray spaces', () => {
  ['adult', 'kids'].forEach((p) => {
    const seen = {};
    G.CATS.forEach((c) => {
      RAW[p][c.id].split('|').forEach((w) => {
        assert.ok(w.length > 0, 'blank word in ' + p + '/' + c.id);
        assert.strictEqual(w, w.trim(), 'stray space around "' + w + '"');
        const k = w.toLowerCase();
        assert.ok(!seen[k], '"' + w + '" appears twice in ' + p + ' (' + seen[k] + ' and ' + c.id + ')');
        seen[k] = c.id;
        assert.ok(w.length <= 32, '"' + w + '" is too long to fit on screen');
      });
    });
  });
});

// ------------------------------------------------------------------ the word bank
test('a bank never repeats a word until a category runs out, then starts again', () => {
  const bank = new G.WordBank(RAW, null, seeded(1));
  const n = bank.count('kids', 'object');
  const got = {};
  for (let i = 0; i < n; i++) {
    const w = bank.next('kids', 'object');
    assert.ok(w, 'got nothing');
    assert.ok(!got[w], 'repeat before the list ran out: ' + w);
    got[w] = true;
  }
  assert.ok(bank.next('kids', 'object'), 'should start over, not run dry');
});

test('the random category draws from the whole pack and still never repeats early', () => {
  const bank = new G.WordBank(RAW, null, seeded(2));
  const got = {};
  const cats = {};
  for (let i = 0; i < 300; i++) {
    const w = bank.next('adult', 'random');
    assert.ok(!got[w], 'repeat: ' + w);
    got[w] = true;
    G.CATS.forEach((c) => { if (RAW.adult[c.id].split('|').indexOf(w) >= 0) cats[c.id] = true; });
  }
  assert.ok(Object.keys(cats).length >= 5, 'random should mix categories, saw ' + Object.keys(cats));
});

test('words used in one game are remembered for the next (through the store)', () => {
  let saved = null;
  const store = { load: () => saved, save: (o) => { saved = JSON.parse(JSON.stringify(o)); } };
  const first = new G.WordBank(RAW, store, seeded(3));
  const used = {};
  for (let i = 0; i < 50; i++) used[first.next('adult', 'person')] = true;
  const second = new G.WordBank(RAW, store, seeded(3));
  for (let i = 0; i < 50; i++) {
    const w = second.next('adult', 'person');
    assert.ok(!used[w], 'second bank repeated ' + w);
  }
});

test('a damaged store does not break the bank', () => {
  [null, 'junk', 5, { 'adult/person': 'nope' }, { 'adult/person': [99999, -1, 'x'] }].forEach((bad) => {
    const bank = new G.WordBank(RAW, { load: () => bad, save: () => {} }, seeded(4));
    assert.ok(bank.next('adult', 'person'));
  });
  const throwing = new G.WordBank(RAW, { load: () => { throw new Error('x'); }, save: () => { throw new Error('y'); } }, seeded(5));
  assert.ok(throwing.next('kids', 'action'));
});

test('an unknown pack falls back to grown-up words', () => {
  const bank = new G.WordBank(RAW, null, seeded(6));
  assert.ok(bank.next('nonsense', 'sport'));
});

// ------------------------------------------------------------------ the spinner
test('the wheel lands on the wedge that was chosen, whatever the wobble', () => {
  for (let i = 0; i < G.CATS.length; i++) {
    for (let turns = 3; turns <= 6; turns++) {
      for (let j = -25; j <= 25; j += 5) {
        const r = G.spinTarget(i, turns, j);
        assert.strictEqual(G.wedgeUnderPointer(r), i, 'wedge ' + i + ' turns ' + turns + ' jitter ' + j);
      }
    }
  }
});

test('every category gets picked by the random choice', () => {
  const rng = seeded(7);
  const seen = {};
  for (let i = 0; i < 400; i++) seen[G.pickCategory(rng)] = true;
  assert.strictEqual(Object.keys(seen).length, G.CATS.length);
});

// ------------------------------------------------------------------ turns and scoring
function game(teams, track) {
  return G.createGame({ teams: teams, track: track || 30, secs: 60, packs: ['adult', 'kids', 'adult', 'kids'] });
}

test('a new game starts everyone on square 0 with the right words', () => {
  const g = game(3);
  assert.strictEqual(g.teams.length, 3);
  assert.deepStrictEqual(g.teams.map((t) => t.pos), [0, 0, 0]);
  assert.deepStrictEqual(g.teams.map((t) => t.pack), ['adult', 'kids', 'adult']);
  assert.strictEqual(g.winner, -1);
});

test('words scored move that team along, one square each', () => {
  const g = game(2);
  const before = G.applyEvents(g, [0, 0, 0]);
  assert.deepStrictEqual(before, [0, 0]);
  assert.strictEqual(g.teams[0].pos, 3);
  assert.strictEqual(g.teams[1].pos, 0);
});

test('turns go round the teams in order and wrap', () => {
  const g = game(3);
  assert.strictEqual(g.turn, 0);
  assert.strictEqual(G.nextTurn(g), 1);
  assert.strictEqual(G.nextTurn(g), 2);
  assert.strictEqual(G.nextTurn(g), 0);
  assert.strictEqual(g.turns, 3);
});

test('reaching the end wins straight away and stops at the last square', () => {
  const g = game(2, 20);
  g.teams[0].pos = 18;
  G.applyEvents(g, [0, 0, 0, 0, 0]);
  assert.strictEqual(g.teams[0].pos, 20);
  assert.strictEqual(g.winner, 0);
});

test('in an All Play turn the first team to the end wins, even if another one finishes later in the same turn', () => {
  const g = game(2, 20);
  g.teams[0].pos = 19;
  g.teams[1].pos = 19;
  G.applyEvents(g, [1, 0, 1, 0]);
  assert.strictEqual(g.winner, 1);
  assert.strictEqual(g.teams[0].pos, 19, 'points after the win should not count');
});

test('a turn that scores nothing changes nothing', () => {
  const g = game(2);
  G.applyEvents(g, []);
  assert.deepStrictEqual(g.teams.map((t) => t.pos), [0, 0]);
  assert.strictEqual(g.winner, -1);
});

test('standings put the furthest team first and keep team order for ties', () => {
  const g = game(4);
  g.teams[0].pos = 5; g.teams[1].pos = 9; g.teams[2].pos = 5; g.teams[3].pos = 0;
  assert.deepStrictEqual(G.standings(g), [1, 0, 2, 3]);
});

test('settings choices are all sensible', () => {
  assert.deepStrictEqual(G.TRACKS, [20, 30, 40]);
  assert.deepStrictEqual(G.SECS, [30, 60, 90]);
  assert.strictEqual(G.TEAMS.length, 4);
  assert.strictEqual(G.CATS.length, 6);
});

// ------------------------------------------------------------------ music (the notes; how it sounds is checked in the browser test)
const M = require(path.join(web, 'music.js'));

test('the tune is 16 bars of 8 eighth notes with a chord under every bar', () => {
  assert.strictEqual(M.BARS, 16);
  assert.strictEqual(M.MELODY.length, 16);
  assert.strictEqual(M.CHORDS.length, 16);
  M.MELODY.forEach((bar, i) => assert.strictEqual(bar.length, 8, 'bar ' + (i + 1) + ' has ' + bar.length + ' steps'));
});

test('every melody note is a real chord or scale note in a singable range, with no big jumps', () => {
  const scale = [0, 2, 4, 5, 7, 9, 11];                     // C major
  let prev = 0;
  M.MELODY.concat([M.MELODY[0]]).forEach((bar, b) => {
    bar.forEach((n) => {
      if (!n) return;
      assert.ok(n >= 60 && n <= 88, 'note ' + n + ' is out of range');
      assert.ok(scale.indexOf(n % 12) >= 0, 'note ' + n + ' is not in C major');
      if (prev) assert.ok(Math.abs(n - prev) <= 9, 'jump of ' + Math.abs(n - prev) + ' semitones in bar ' + (b + 1));
      prev = n;
    });
  });
});

test('the melody lands on notes that belong to the chord on the strong beats', () => {
  M.MELODY.forEach((bar, b) => {
    const c = M.CHORDS[b];
    const tones = [0, c.m ? 3 : 4, 7].map((x) => (c.r + x) % 12);
    [0, 4].forEach((i) => {
      if (bar[i]) assert.ok(tones.indexOf(bar[i] % 12) >= 0, 'bar ' + (b + 1) + ' beat ' + (i / 2 + 1) + ' note ' + bar[i] + ' clashes with the chord');
    });
  });
});

test('the tune is a sensible speed and the ticks speed up at the end', () => {
  assert.ok(M.BPM >= 90 && M.BPM <= 125);
  assert.ok(M.TICK_FAST < M.TICK_SLOW);
  assert.ok(M.TICK_SLOW >= 0.5 && M.TICK_FAST >= 0.3);
});

// ------------------------------------------------------------------ old TVs
test('the game code is plain old JavaScript, so older TV web views can run it', () => {
  ['game.js', 'music.js', 'icons.js', 'ui.js', 'words.js'].forEach((f) => {
    const src = fs.readFileSync(path.join(web, f), 'utf8').replace(/^\s*\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
    assert.ok(!/=>/.test(src), f + ' uses an arrow function');
    assert.ok(!/^\s*(let|const|class)\s/m.test(src), f + ' uses let, const or class');
    assert.ok(!/`/.test(src), f + ' uses a template string');
    assert.ok(!/\?\.[a-zA-Z_]|\?\?/.test(src.replace(/'[^']*'|"[^"]*"/g, '')), f + ' uses ?. or ??');
  });
});

// ------------------------------------------------------------------ the look: icons, no emojis, bundled font
const Icons = require(path.join(web, 'icons.js'));
const read = (f) => fs.readFileSync(path.join(web, f), 'utf8');
test('every icon the game asks for exists and is a proper SVG', () => {
  const used = {};
  G.CATS.forEach((c) => { used[c.icon] = 1; });
  G.TEAMS.forEach((t) => { used[t.icon] = 1; });
  // icons named in the screen code: ic('name'), KI('name'), ic("name")
  const ui = read('ui.js');
  let m;
  const re = /\b(?:ic|KI)\('([a-zA-Z]+)'/g;
  while ((m = re.exec(ui))) used[m[1]] = 1;
  const re2 = /\bstep\(\d, '([a-zA-Z]+)'/g;
  while ((m = re2.exec(ui))) used[m[1]] = 1;
  Object.keys(used).forEach((n) => {
    assert.ok(Icons.names.indexOf(n) >= 0, 'missing icon: ' + n);
    const svg = Icons.svg(n);
    assert.ok(/^<svg [^>]*viewBox="0 0 64 64"/.test(svg) && /<\/svg>$/.test(svg), n + ' is not a complete svg');
    assert.ok(Icons.body(n).length > 40, n + ' is empty');
  });
  assert.ok(Object.keys(used).length >= 20, 'expected to find the icons the screens use, found ' + Object.keys(used).length);
});
test('no emojis or text symbols are left in the game (the icons draw everything)', () => {
  ['game.js', 'ui.js', 'icons.js', 'index.html', 'style.css'].forEach((f) => {
    const src = read(f);
    assert.ok(!/[\uD83C-\uD83E][\uDC00-\uDFFF]/.test(src), f + ' has an emoji');
    assert.ok(!/[\u2190-\u21FF\u23E9-\u23FF\u25A0-\u27BF\u2B00-\u2BFF]/.test(src), f + ' has a symbol character (arrow, tick, clock...)');
  });
});
test('the font is bundled inside the app, so nothing is downloaded', () => {
  const css = read('fonts.css');
  assert.ok(/@font-face/.test(css) && /font-family:\s*'?Montserrat/.test(css), 'fonts.css should define Montserrat');
  assert.ok(!/url\((?!['"]?data:)/.test(css), 'fonts.css should only use embedded data, no web addresses');
  const html = read('index.html');
  assert.ok(html.indexOf('fonts.css') < html.indexOf('style.css'), 'fonts.css should load before style.css');
  assert.ok(html.indexOf('icons.js') < html.indexOf('ui.js'), 'icons.js must load before ui.js');
  assert.ok(!/https?:\/\//.test(html + read('style.css')), 'the page must not load anything from the internet');
});

console.log('\n' + passed + ' passed' + (process.exitCode ? ', some FAILED' : ''));
