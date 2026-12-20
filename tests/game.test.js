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
const PACKS = ['adult', 'kids', 'brainy'];
test('every pack has all nine categories', () => {
  assert.strictEqual(G.CATS.length, 9);
  PACKS.forEach((p) => {
    G.CATS.forEach((c) => assert.ok(RAW[p][c.id], p + ' is missing ' + c.id));
    assert.strictEqual(Object.keys(RAW[p]).length, 9, p + ' has a category that is not on the wheel');
  });
  assert.deepStrictEqual(G.PACKS.map((x) => x.id), ['kids', 'adult', 'brainy'], 'packs go from easiest to hardest');
});

test('enough words in each pack and category', () => {
  const total = { adult: 0, kids: 0, brainy: 0 };
  const least = { adult: 120, kids: 70, brainy: 55 };
  PACKS.forEach((p) => {
    G.CATS.forEach((c) => {
      const n = RAW[p][c.id].split('|').length;
      total[p] += n;
      assert.ok(n >= least[p], p + '/' + c.id + ' only has ' + n);
    });
  });
  assert.ok(total.adult >= 1800, 'adult total ' + total.adult);
  assert.ok(total.kids >= 1200, 'kids total ' + total.kids);
  assert.ok(total.brainy >= 600, 'brainy total ' + total.brainy);
});

test('no word is repeated inside a pack, and none is blank or has stray spaces', () => {
  PACKS.forEach((p) => {
    const seen = {};
    G.CATS.forEach((c) => {
      RAW[p][c.id].split('|').forEach((w) => {
        assert.ok(w.length > 0, 'blank word in ' + p + '/' + c.id);
        assert.strictEqual(w, w.trim(), 'stray space around "' + w + '"');
        const k = w.toLowerCase();
        assert.ok(!seen[k], '"' + w + '" appears twice in ' + p + ' (' + seen[k] + ' and ' + c.id + ')');
        seen[k] = c.id;
        assert.ok(w.length <= 32, '"' + w + '" is too long to fit on screen');
        assert.ok(/^[\x20-\x7E]+$/.test(w) && w.indexOf('|') < 0, '"' + w + '" has a character the font may not have');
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
test('the wheel lands on the wedge that was chosen, whatever the wobble, with all nine or the classic six', () => {
  [9, 6].forEach((n) => {
    for (let i = 0; i < n; i++) {
      for (let turns = 3; turns <= 6; turns++) {
        const w = G.wedgeSize(n);
        for (let j = -w * 0.4; j <= w * 0.4; j += w / 10) {
          const r = G.spinTarget(i, turns, j, n);
          assert.strictEqual(G.wedgeUnderPointer(r, n), i, n + ' wedges: wedge ' + i + ' turns ' + turns + ' jitter ' + j);
        }
      }
    }
  });
});

test('every category gets picked by the random choice', () => {
  [9, 6].forEach((n) => {
    const rng = seeded(7);
    const seen = {};
    for (let i = 0; i < 600; i++) seen[G.pickCategory(rng, n)] = true;
    assert.strictEqual(Object.keys(seen).length, n);
  });
});

test('the classic six are the six categories of the board game, and the colours never clash with a neighbour', () => {
  const classic = G.activeCats('classic');
  assert.deepStrictEqual(classic.map((c) => c.id).sort(), ['action', 'nature', 'object', 'person', 'random', 'world']);
  assert.strictEqual(G.activeCats('all').length, 9);
  assert.strictEqual(G.activeCats('junk').length, 9);
  [G.activeCats('all'), classic].forEach((list) => {
    list.forEach((c, i) => {
      const o = list[(i + 1) % list.length];
      assert.notStrictEqual(c.color, o.color);
      const d = (x, y) => { const f = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16)); const a = f(x), b = f(y); return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]); };
      assert.ok(d(c.color, o.color) > 150, c.id + ' and ' + o.id + ' are too alike');
    });
  });
  const ids = {};
  G.CATS.forEach((c) => { assert.ok(!ids[c.id] && !ids[c.color], 'repeated id or colour ' + c.id); ids[c.id] = ids[c.color] = 1; assert.ok(c.wheel && c.wheel.length <= 2); });
});

// ------------------------------------------------------------------ turns and scoring
function game(teams, track, extra) {
  return G.createGame(Object.assign({ teams: teams, track: track || 30, secs: 60, packs: ['adult', 'kids', 'adult', 'kids'] }, extra || {}));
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
  assert.deepStrictEqual(G.PLAYERS, [0, 2, 3, 4, 5, 6]);
});

// ------------------------------------------------------------------ the Articulate-style rules
test('a plain game has every option off and uses all nine categories', () => {
  const g = game(2);
  assert.strictEqual(g.cats.length, 9);
  assert.deepStrictEqual(g.opts, { pick: 'wheel', spin: false, control: false, steal: false, players: 0 });
  assert.strictEqual(game(2, 30, { cats: 'classic' }).cats.length, 6);
  assert.strictEqual(game(2, 30, { players: 9 }).opts.players, 0, 'a silly number of players is ignored');
});

test('on the board each square has a category, neighbours differ and every category turns up', () => {
  [['all', 9], ['classic', 6]].forEach((m) => {
    const g = game(2, 40, { cats: m[0], pick: 'square' });
    const seen = {};
    for (let i = 0; i <= 40; i++) {
      const c = G.catAt(g, i);
      assert.ok(c >= 0 && c < m[1]);
      seen[c] = true;
      assert.notStrictEqual(c, G.catAt(g, i + 1), 'two squares in a row with the same category at ' + i);
    }
    assert.strictEqual(Object.keys(seen).length, m[1]);
  });
});

test('spin squares are every seventh square, never the start or the last two, and only when switched on', () => {
  const at = (track) => { const g = game(2, track, { spin: true }); const o = []; for (let i = 0; i <= track; i++) if (G.isSpinSquare(g, i)) o.push(i); return o; };
  assert.deepStrictEqual(at(20), [5, 12]);
  assert.deepStrictEqual(at(30), [5, 12, 19, 26]);
  assert.deepStrictEqual(at(40), [5, 12, 19, 26, 33]);
  assert.ok(!G.isSpinSquare(game(2, 30), 5), 'off by default');
});

test('bonus spins: forward moves stop one short of the finish, rivals are sent back, nothing goes below the start', () => {
  const g = game(3, 20, { spin: true });
  const idx = (id) => G.BONUS.map((b) => b.id).indexOf(id);
  g.teams[0].pos = 5;
  assert.deepStrictEqual(G.applyBonus(g, 0, idx('f3')).moved, [0]);
  assert.strictEqual(g.teams[0].pos, 8);
  g.teams[0].pos = 18;
  G.applyBonus(g, 0, idx('f3'));
  assert.strictEqual(g.teams[0].pos, 19, 'a bonus cannot win the game by itself');
  g.teams[1].pos = 7; g.teams[2].pos = 1;
  assert.deepStrictEqual(G.rivals(g, 0), [1, 2]);
  G.applyBonus(g, 0, idx('b3'), 1);
  assert.strictEqual(g.teams[1].pos, 4);
  G.applyBonus(g, 0, idx('b3'), 2);
  assert.strictEqual(g.teams[2].pos, 0);
  assert.deepStrictEqual(G.applyBonus(g, 0, idx('b2'), 0).moved, [], 'you cannot send yourself back');
  assert.deepStrictEqual(G.applyBonus(g, 0, idx('no')).moved, []);
  g.teams[1].pos = 20;
  assert.ok(G.rivals(g, 0).indexOf(1) < 0, 'a team on the finish is safe');
  assert.deepStrictEqual(G.applyBonus(g, 0, idx('b2'), 1).moved, []);
  const rng = seeded(9), seen = {};
  for (let i = 0; i < 200; i++) seen[G.pickBonus(rng)] = true;
  assert.strictEqual(Object.keys(seen).length, G.BONUS.length);
});

test('with the Control round on, reaching the finish does not win: the team has to win Control', () => {
  const g = game(2, 20, { control: true });
  g.teams[0].pos = 18;
  G.applyEvents(g, [0, 0, 0]);
  assert.strictEqual(g.teams[0].pos, 20);
  assert.strictEqual(g.winner, -1);
  assert.ok(G.inControl(g, 0) && !G.inControl(g, 1));
  assert.ok(!G.inControl(game(2, 20), 0), 'no Control round when it is off');
});

test('Control round: the team in control wins by getting the word, a rival gets the next turn by shouting it, nobody means try again later', () => {
  let g = game(3, 20, { control: true });
  g.teams[1].pos = 20; g.turn = 1;
  assert.strictEqual(G.applyControl(g, 1, 1), 'win');
  assert.strictEqual(g.winner, 1);

  g = game(3, 20, { control: true });
  g.teams[1].pos = 20; g.turn = 1;
  assert.strictEqual(G.applyControl(g, 1, 2), 'steal');
  assert.strictEqual(g.winner, -1);
  assert.strictEqual(g.turn, 2, 'the team that shouted it plays next');
  assert.strictEqual(g.teams[1].pos, 20, 'the team in control stays on the finish');

  g = game(3, 20, { control: true });
  g.teams[1].pos = 20; g.turn = 1;
  assert.strictEqual(G.applyControl(g, 1, -1), 'miss');
  assert.strictEqual(g.turn, 2);
  assert.strictEqual(g.winner, -1);
});

test('describers take turns inside a team when that option is on', () => {
  const g = game(2, 30, { players: 3 });
  const seq = [];
  for (let i = 0; i < 5; i++) { seq.push(G.describer(g, 0)); G.countTurn(g, 0); }
  assert.deepStrictEqual(seq, [1, 2, 3, 1, 2]);
  assert.strictEqual(G.describer(g, 1), 1, 'each team keeps its own count');
  assert.strictEqual(G.describer(game(2), 0), 0, 'off means no describer number');
});

test('All Play only draws from the categories in play, and the Brainy pack works', () => {
  const bank = new G.WordBank(RAW, null, seeded(8));
  const allowed = ['person', 'world'];
  const ok = {};
  allowed.concat(['random']).forEach((c) => RAW.adult[c].split('|').forEach((w) => { ok[w] = 1; }));
  for (let i = 0; i < 200; i++) {
    const w = bank.next('adult', 'random', allowed);
    assert.ok(ok[w], '"' + w + '" is not from a category that is in play');
  }
  assert.ok(bank.next('brainy', 'telly'));
  assert.ok(bank.next('brainy', 'random'));
});

// ------------------------------------------------------------------ music (the notes; how it sounds is checked in the browser test)
const M = require(path.join(web, 'music.js'));

test('there are four songs, each 16 bars of 8 eighth notes with a chord under every bar', () => {
  assert.strictEqual(M.BARS, 16);
  assert.strictEqual(M.SONGS.length, 4);
  assert.strictEqual(new Set(M.SONGS.map((x) => x.id)).size, 4);
  M.SONGS.forEach((song) => {
    assert.strictEqual(song.melody.length, 16, song.id);
    assert.strictEqual(song.chords.length, 16, song.id);
    song.melody.forEach((bar, i) => assert.strictEqual(bar.length, 8, song.id + ' bar ' + (i + 1) + ' has ' + bar.length + ' steps'));
    assert.ok(song.name && song.bpm >= 90 && song.bpm <= 125, song.id + ' has a name and a sensible speed');
  });
  assert.strictEqual(M.MELODY, M.SONGS[0].melody);
});

test('the songs are in different keys and at different speeds', () => {
  assert.strictEqual(new Set(M.SONGS.map((x) => x.key)).size, 4);
  assert.ok(new Set(M.SONGS.map((x) => x.bpm)).size >= 3);
});

test('every melody note is in the song\'s key and a singable range, with no big jumps', () => {
  M.SONGS.forEach((song) => {
    const scale = [0, 2, 4, 5, 7, 9, 11].map((x) => (x + song.key) % 12);
    let prev = 0;
    song.melody.concat([song.melody[0]]).forEach((bar, b) => {
      bar.forEach((n) => {
        if (!n) return;
        assert.ok(n >= 60 && n <= 88, song.id + ': note ' + n + ' is out of range');
        assert.ok(scale.indexOf(n % 12) >= 0, song.id + ': note ' + n + ' is not in the key');
        if (prev) assert.ok(Math.abs(n - prev) <= 9, song.id + ': jump of ' + Math.abs(n - prev) + ' semitones in bar ' + (b + 1));
        prev = n;
      });
    });
  });
});

test('every melody lands on notes that belong to the chord on the strong beats', () => {
  M.SONGS.forEach((song) => {
    song.melody.forEach((bar, b) => {
      const c = song.chords[b];
      const tones = [0, c.m ? 3 : 4, 7].map((x) => (c.r + x) % 12);
      [0, 4].forEach((i) => {
        if (bar[i]) assert.ok(tones.indexOf(bar[i] % 12) >= 0, song.id + ' bar ' + (b + 1) + ' beat ' + (i / 2 + 1) + ' note ' + bar[i] + ' clashes with the chord');
      });
      assert.ok(c.r >= 36 && c.r <= 52, song.id + ' bar ' + (b + 1) + ': bass root ' + c.r + ' is out of range');
    });
  });
});

test('every song\'s chords belong to its key', () => {
  M.SONGS.forEach((song) => {
    const scale = [0, 2, 4, 5, 7, 9, 11].map((x) => (x + song.key) % 12);
    song.chords.forEach((c, b) => {
      const tones = [0, c.m ? 3 : 4, 7].map((x) => (c.r + x) % 12);
      tones.forEach((n) => assert.ok(scale.indexOf(n) >= 0, song.id + ' bar ' + (b + 1) + ': chord note ' + n + ' is not in the key'));
    });
  });
});

test('the ticks speed up through the last 10 seconds', () => {
  assert.ok(M.TICK_END < M.TICK_FAST && M.TICK_FAST < M.TICK_SLOW);
  assert.ok(M.TICK_SLOW >= 0.5 && M.TICK_END >= 0.2);
  assert.strictEqual(M.tickGap(0), M.TICK_FAST);
  assert.ok(Math.abs(M.tickGap(1) - M.TICK_END) < 1e-9);
  let prev = 9;
  [0, 0.25, 0.5, 0.75, 1].forEach((k) => { assert.ok(M.tickGap(k) < prev); prev = M.tickGap(k); });
});

test('a different song comes back after every turn', () => {
  const ctx = {
    currentTime: 0, state: 'running', sampleRate: 8000,
    createGain: () => ({ gain: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {}, setTargetAtTime() {} }, connect() {} }),
    destination: {}
  };
  const p = M.create(() => ctx, {});
  assert.strictEqual(p.state().song, 0);
  const seen = [];
  for (let r = 0; r < 5; r++) { p.setMode('hush'); p.setMode('turn'); p.setMode('tune'); seen.push(p.state().song); }
  assert.deepStrictEqual(seen, [1, 2, 3, 0, 1], 'the songs take turns');
  p.setMode('hush'); p.setMode('tune');
  assert.strictEqual(p.state().song, 1, 'coming back from the countdown does not skip a song');
});

// ------------------------------------------------------------------ old TVs
test('the game code is plain old JavaScript, so older TV web views can run it', () => {
  ['game.js', 'music.js', 'icons.js', 'ui.js', 'words.js', 'qr.js'].forEach((f) => {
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
