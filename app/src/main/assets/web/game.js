// Waffle On: the game rules, with no screen code in it so they can be tested in Node.
// The screens (ui.js) call into this. Everything here is plain data and functions.
(function (root) {
  'use strict';

  // The wedges of the spinner, in the order they appear going clockwise from the top.
  var CATS = [
    { id: 'object', name: 'Object', emoji: '\uD83D\uDCE6', color: '#ffd23f', blurb: 'Things you can touch' },
    { id: 'nature', name: 'Nature', emoji: '\uD83C\uDF33', color: '#3fcf6e', blurb: 'Animals, plants and weather' },
    { id: 'action', name: 'Action', emoji: '\uD83C\uDFC3', color: '#3d8bff', blurb: 'Things people do' },
    { id: 'sport', name: 'Sport & Hobbies', emoji: '\u26BD', color: '#ff7a3d', blurb: 'Sports, games and pastimes', wheel: ['SPORT &', 'HOBBIES'] },
    { id: 'person', name: 'Person', emoji: '\uD83D\uDC64', color: '#e04fd0', blurb: 'Real and made-up people' },
    { id: 'random', name: 'All Play', emoji: '\uD83C\uDFB2', color: '#19c3d6', blurb: 'Anything goes. Every team can guess!' }
  ];
  var WEDGE = 360 / CATS.length;

  var TEAMS = [
    { name: 'Syrup Squad', emoji: '\uD83C\uDF6F', color: '#ff9f1c' },
    { name: 'Berry Bunch', emoji: '\uD83C\uDF53', color: '#ff4f6d' },
    { name: 'Grape Gang', emoji: '\uD83C\uDF47', color: '#a66bff' },
    { name: 'Kiwi Crew', emoji: '\uD83E\uDD5D', color: '#4be08a' }
  ];

  var PACKS = [
    { id: 'adult', name: 'Grown-up words' },
    { id: 'kids', name: "Kids' words" }
  ];

  var TRACKS = [20, 30, 40];
  var SECS = [30, 60, 90];

  function catIndex(id) {
    for (var i = 0; i < CATS.length; i++) if (CATS[i].id === id) return i;
    return -1;
  }

  // ---------------------------------------------------------------- the game
  function createGame(cfg) {
    var teams = [];
    for (var i = 0; i < cfg.teams; i++) {
      var t = TEAMS[i];
      teams.push({
        name: t.name, emoji: t.emoji, color: t.color,
        pos: 0,
        pack: (cfg.packs && cfg.packs[i]) || 'adult'
      });
    }
    return {
      teams: teams,
      track: cfg.track,
      secs: cfg.secs,
      turn: 0,       // whose go it is
      turns: 0,      // how many turns have been played
      winner: -1     // index of the winning team, or -1
    };
  }

  // Moves teams forward. "events" is the list of teams that scored a word, in the order the words were
  // scored. The first team to reach the end wins, so with an All Play turn the order matters.
  // Returns the positions before the turn so the screen can animate the move.
  function applyEvents(game, events) {
    var before = [];
    var i;
    for (i = 0; i < game.teams.length; i++) before.push(game.teams[i].pos);
    for (i = 0; i < events.length && game.winner < 0; i++) {
      var t = game.teams[events[i]];
      if (!t) continue;
      t.pos = Math.min(game.track, t.pos + 1);
      if (t.pos >= game.track) game.winner = events[i];
    }
    return before;
  }

  function nextTurn(game) {
    game.turn = (game.turn + 1) % game.teams.length;
    game.turns++;
    return game.turn;
  }

  // Team indexes from furthest ahead to furthest behind (ties keep team order).
  function standings(game) {
    var order = [];
    for (var i = 0; i < game.teams.length; i++) order.push(i);
    order.sort(function (a, b) {
      return (game.teams[b].pos - game.teams[a].pos) || (a - b);
    });
    return order;
  }

  // ---------------------------------------------------------------- the spinner
  // The wheel is drawn with wedge 0 starting at the top and going clockwise, and the pointer is at the top.
  // To land on a wedge the wheel is turned anticlockwise-ish: rotation r (degrees, clockwise) puts the point
  // at angle (360 - r) mod 360 under the pointer.
  function spinTarget(index, extraTurns, jitter) {
    var centre = index * WEDGE + WEDGE / 2;
    return 360 * extraTurns + (360 - centre) + jitter;
  }
  function wedgeUnderPointer(rotation) {
    var a = (((-rotation) % 360) + 360) % 360;
    return Math.floor(a / WEDGE) % CATS.length;
  }
  function pickCategory(rng) {
    return Math.floor((rng || Math.random)() * CATS.length);
  }

  // ---------------------------------------------------------------- words
  // Hands out words without repeating one until all the words in that pack and category have been used.
  // "store" remembers which words were used, so a new game doesn't start with the same words again.
  // store = { load(): object | null, save(object) }
  function WordBank(raw, store, rng) {
    this.rng = rng || Math.random;
    this.store = store || { load: function () { return null; }, save: function () {} };
    this.lists = {};
    for (var p in raw) {
      if (!raw.hasOwnProperty(p)) continue;
      this.lists[p] = {};
      for (var c in raw[p]) {
        if (!raw[p].hasOwnProperty(c)) continue;
        this.lists[p][c] = raw[p][c].split('|');
      }
    }
    this.seen = {};   // "pack/category" -> { index: true }
    var saved = null;
    try { saved = this.store.load(); } catch (e) { saved = null; }
    if (saved && typeof saved === 'object') {
      for (var key in saved) {
        if (!saved.hasOwnProperty(key) || !Array.isArray(saved[key])) continue;
        var m = {};
        for (var i = 0; i < saved[key].length; i++) m[saved[key][i]] = true;
        this.seen[key] = m;
      }
    }
  }

  WordBank.prototype.count = function (pack, cat) {
    return (this.lists[pack] && this.lists[pack][cat]) ? this.lists[pack][cat].length : 0;
  };

  WordBank.prototype._persist = function () {
    var out = {};
    for (var key in this.seen) {
      if (!this.seen.hasOwnProperty(key)) continue;
      var arr = [];
      for (var idx in this.seen[key]) if (this.seen[key].hasOwnProperty(idx)) arr.push(parseInt(idx, 10));
      if (arr.length) out[key] = arr;
    }
    try { this.store.save(out); } catch (e) { /* not saving is fine */ }
  };

  // Every word of a pack that hasn't been used yet, as [category, index] pairs.
  WordBank.prototype._unused = function (pack, cats) {
    var list = [];
    for (var ci = 0; ci < cats.length; ci++) {
      var cat = cats[ci];
      var words = this.lists[pack][cat];
      if (!words) continue;
      var seen = this.seen[pack + '/' + cat] || {};
      for (var i = 0; i < words.length; i++) if (!seen[i]) list.push([cat, i]);
    }
    return list;
  };

  // The next word for a category ("random" draws from every category of the pack).
  WordBank.prototype.next = function (pack, catId) {
    if (!this.lists[pack]) pack = 'adult';
    var cats = catId === 'random' ? Object.keys(this.lists[pack]) : [catId];
    var pool = this._unused(pack, cats);
    if (!pool.length) {
      for (var c = 0; c < cats.length; c++) delete this.seen[pack + '/' + cats[c]];
      pool = this._unused(pack, cats);
    }
    if (!pool.length) return null;
    var pick = pool[Math.floor(this.rng() * pool.length) % pool.length];
    var key = pack + '/' + pick[0];
    if (!this.seen[key]) this.seen[key] = {};
    this.seen[key][pick[1]] = true;
    this._persist();
    return this.lists[pack][pick[0]][pick[1]];
  };

  var api = {
    CATS: CATS, WEDGE: WEDGE, TEAMS: TEAMS, PACKS: PACKS, TRACKS: TRACKS, SECS: SECS,
    catIndex: catIndex,
    createGame: createGame, applyEvents: applyEvents, nextTurn: nextTurn, standings: standings,
    spinTarget: spinTarget, wedgeUnderPointer: wedgeUnderPointer, pickCategory: pickCategory,
    WordBank: WordBank
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.WaffleGame = api;
})(this);
