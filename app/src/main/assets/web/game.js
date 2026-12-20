// Waffle On: the game rules, with no screen code in it so they can be tested in Node.
// The screens (ui.js) call into this. Everything here is plain data and functions.
(function (root) {
  'use strict';

  // Every category, in the order they sit on the wheel (going clockwise from the top). The colours are chosen so that
  // neighbours never look alike, both with all nine and with the classic six.
  var CATS = [
    { id: 'object', name: 'Object', icon: 'object', color: '#f2b544', blurb: 'Things you can touch', wheel: ['OBJECT'] },
    { id: 'world', name: 'World', icon: 'world', color: '#16a79e', blurb: 'Places, landmarks and countries', wheel: ['WORLD'] },
    { id: 'food', name: 'Food & Drink', icon: 'food', color: '#e5484d', blurb: 'Meals, snacks and drinks', wheel: ['FOOD &', 'DRINK'] },
    { id: 'action', name: 'Action', icon: 'action', color: '#3c8df5', blurb: 'Things people do', wheel: ['ACTION'] },
    { id: 'nature', name: 'Nature', icon: 'nature', color: '#34b67c', blurb: 'Animals, plants and weather', wheel: ['NATURE'] },
    { id: 'person', name: 'Person', icon: 'person', color: '#b35be0', blurb: 'Real and made-up people', wheel: ['PERSON'] },
    { id: 'sport', name: 'Sport & Hobbies', icon: 'sport', color: '#f2733f', blurb: 'Sports, games and pastimes', wheel: ['SPORT &', 'HOBBIES'] },
    { id: 'random', name: 'All Play', icon: 'allplay', color: '#22b8cf', blurb: 'Anything goes. Every team can guess!', wheel: ['ALL', 'PLAY'] },
    { id: 'telly', name: 'Telly & Films', icon: 'telly', color: '#e8559f', blurb: 'Shows, films and stars of the screen', wheel: ['TELLY &', 'FILMS'] }
  ];
  // The six categories of the board game this is inspired by.
  var CLASSIC = ['person', 'world', 'object', 'action', 'nature', 'random'];
  var CAT_MODES = [
    { id: 'all', name: 'All 9 categories' },
    { id: 'classic', name: 'Classic six' }
  ];
  function activeCats(mode) {
    if (mode !== 'classic') return CATS.slice();
    var out = [];
    for (var i = 0; i < CATS.length; i++) if (CLASSIC.indexOf(CATS[i].id) >= 0) out.push(CATS[i]);
    return out;
  }
  function wedgeSize(n) { return 360 / n; }

  var TEAMS = [
    { name: 'Syrup Squad', icon: 'syrup', color: '#f4a62a' },
    { name: 'Berry Bunch', icon: 'berry', color: '#f0486e' },
    { name: 'Grape Gang', icon: 'grape', color: '#8e63f0' },
    { name: 'Kiwi Crew', icon: 'kiwi', color: '#4ccb6e' }
  ];

  // From easiest to hardest.
  var PACKS = [
    { id: 'kids', name: "Kids' words" },
    { id: 'adult', name: 'Grown-up words' },
    { id: 'brainy', name: 'Brainy words' }
  ];

  var TRACKS = [20, 30, 40];
  var SECS = [30, 60, 90];

  var PLAYERS = [0, 2, 3, 4, 5, 6];       // 0 = don't track who describes
  var PICKS = [{ id: 'wheel', name: 'Spin the wheel' }, { id: 'square', name: 'The board square' }];

  function packIndex(id) {
    for (var i = 0; i < PACKS.length; i++) if (PACKS[i].id === id) return i;
    return 1;
  }
  function catIndex(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return i;
    return -1;
  }

  // ---------------------------------------------------------------- the game
  // cfg: teams, track, secs, packs[], and the options: cats ('all' | 'classic'), pick ('wheel' | 'square'),
  // spin (bonus squares), control (a final round to win), steal (the last word), players (who describes next)
  function createGame(cfg) {
    var teams = [];
    for (var i = 0; i < cfg.teams; i++) {
      var t = TEAMS[i];
      teams.push({
        name: (cfg.names && typeof cfg.names[i] === 'string' && cfg.names[i]) || t.name, icon: t.icon, color: t.color,
        pos: 0,
        turns: 0,      // turns this team has played, so "Player 2 describes" can rotate
        pack: (cfg.packs && cfg.packs[i]) || 'adult'
      });
    }
    return {
      teams: teams,
      cats: activeCats(cfg.cats),
      track: cfg.track,
      secs: cfg.secs,
      opts: {
        pick: cfg.pick === 'square' ? 'square' : 'wheel',
        spin: !!cfg.spin,
        control: !!cfg.control,
        steal: !!cfg.steal,
        players: PLAYERS.indexOf(cfg.players) >= 0 ? cfg.players : 0
      },
      turn: 0,       // whose go it is
      turns: 0,      // how many turns have been played
      winner: -1     // index of the winning team, or -1
    };
  }

  // Moves teams forward. "events" is the list of teams that scored a word, in the order the words were
  // scored. The first team to reach the end wins, so with an All Play turn the order matters.
  // With the Control round switched on, reaching the end only puts a team "in control": it still has to win the
  // Control round (see applyControl). Returns the positions before the turn so the screen can animate the move.
  function applyEvents(game, events) {
    var before = [];
    var i;
    for (i = 0; i < game.teams.length; i++) before.push(game.teams[i].pos);
    for (i = 0; i < events.length && game.winner < 0; i++) {
      var t = game.teams[events[i]];
      if (!t) continue;
      t.pos = Math.min(game.track, t.pos + 1);
      if (t.pos >= game.track && !game.opts.control) game.winner = events[i];
    }
    return before;
  }

  function nextTurn(game) {
    game.turn = (game.turn + 1) % game.teams.length;
    game.turns++;
    return game.turn;
  }
  // A turn was played by this team (used to rotate the describer).
  function countTurn(game, team) {
    if (game.teams[team]) game.teams[team].turns++;
  }
  // 0 when describers are not tracked, otherwise 1..players: who describes for this team now.
  function describer(game, team) {
    var n = game.opts.players;
    if (!n || !game.teams[team]) return 0;
    return (game.teams[team].turns % n) + 1;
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

  // ---------------------------------------------------------------- the board
  // In "board square" mode the category comes from the square a team is standing on. The squares step through the
  // categories by a number that has no common factor with how many there are, so the pattern looks shuffled but is
  // the same every game and every neighbour differs.
  function stride(n) {
    var tries = [4, 5, 7, 3, 2];
    for (var i = 0; i < tries.length; i++) if (tries[i] < n && gcd(tries[i], n) === 1) return tries[i];
    return 1;
  }
  function gcd(a, b) { return b ? gcd(b, a % b) : a; }
  function catAt(game, pos) {
    var n = game.cats.length;
    return (pos * stride(n)) % n;
  }
  // Orange squares: land on one and you spin for a bonus. Never the start, and never the last two squares.
  function isSpinSquare(game, pos) {
    return !!game.opts.spin && pos > 0 && pos % 7 === 5 && pos <= game.track - 3;
  }
  function onFinish(game, team) {
    return game.teams[team].pos >= game.track;
  }
  // The team that has to play the Control round now: the current team, if it is on the finish and Control is on.
  function inControl(game, team) {
    return !!game.opts.control && game.winner < 0 && onFinish(game, team);
  }

  // ---------------------------------------------------------------- spin squares
  var BONUS = [
    { id: 'f2', who: 'self', d: 2, name: 'Forward 2' },
    { id: 'f3', who: 'self', d: 3, name: 'Forward 3' },
    { id: 'b2', who: 'other', d: -2, name: 'Send a rival back 2' },
    { id: 'b3', who: 'other', d: -3, name: 'Send a rival back 3' },
    { id: 'no', who: 'none', d: 0, name: 'No luck this time' }
  ];
  function pickBonus(rng) {
    return Math.floor((rng || Math.random)() * BONUS.length);
  }
  // Rivals that can be sent back: not the spinner, not at the start, not on the finish.
  function rivals(game, team) {
    var out = [];
    for (var i = 0; i < game.teams.length; i++) {
      if (i !== team && game.teams[i].pos > 0 && !onFinish(game, i)) out.push(i);
    }
    return out;
  }
  // Applies a bonus. "target" is the rival for a send-back. Bonus moves never reach the finish by themselves, so a
  // team still has to earn the last square with a word. Returns { moved: [team indexes], text }.
  function applyBonus(game, team, bonusIndex, target) {
    var b = BONUS[bonusIndex];
    var me = game.teams[team];
    if (b.who === 'self') {
      me.pos = Math.min(game.track - 1, me.pos + b.d);
      return { moved: [team] };
    }
    if (b.who === 'other' && game.teams[target] && rivals(game, team).indexOf(target) >= 0) {
      var r = game.teams[target];
      r.pos = Math.max(0, r.pos + b.d);
      return { moved: [target] };
    }
    return { moved: [] };
  }

  // ---------------------------------------------------------------- the Control round
  // The team on the finish describes one All Play word. If that team gets it, it wins. If another team shouts it
  // first, that team takes the next turn. If nobody gets it, play carries on and the team tries again next time.
  // gotBy is a team index, or -1 for nobody. Returns 'win', 'steal' or 'miss'.
  function applyControl(game, team, gotBy) {
    if (gotBy === team) { game.winner = team; return 'win'; }
    if (gotBy >= 0 && game.teams[gotBy]) { game.turn = gotBy; game.turns++; return 'steal'; }
    nextTurn(game);
    return 'miss';
  }

  // ---------------------------------------------------------------- the spinner
  // The wheel is drawn with wedge 0 starting at the top and going clockwise, and the pointer is at the top.
  // To land on a wedge the wheel is turned anticlockwise-ish: rotation r (degrees, clockwise) puts the point
  // at angle (360 - r) mod 360 under the pointer. n is how many wedges the wheel has.
  function spinTarget(index, extraTurns, jitter, n) {
    var w = wedgeSize(n || CATS.length);
    var centre = index * w + w / 2;
    return 360 * extraTurns + (360 - centre) + jitter;
  }
  function wedgeUnderPointer(rotation, n) {
    n = n || CATS.length;
    var a = (((-rotation) % 360) + 360) % 360;
    return Math.floor(a / wedgeSize(n)) % n;
  }
  function pickCategory(rng, n) {
    return Math.floor((rng || Math.random)() * (n || CATS.length));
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

  // The next word for a category. "random" (All Play) draws from the pack's All Play list and from every category in
  // "allowed" (a list of category ids; leave it out for all of them).
  WordBank.prototype.next = function (pack, catId, allowed) {
    if (!this.lists[pack]) pack = 'adult';
    var cats;
    if (catId === 'random') {
      cats = [];
      var have = Object.keys(this.lists[pack]);
      for (var h = 0; h < have.length; h++) {
        if (have[h] === 'random' || !allowed || allowed.indexOf(have[h]) >= 0) cats.push(have[h]);
      }
    } else {
      cats = [catId];
    }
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
    CATS: CATS, CLASSIC: CLASSIC, CAT_MODES: CAT_MODES, TEAMS: TEAMS, PACKS: PACKS, PLAYERS: PLAYERS, PICKS: PICKS,
    TRACKS: TRACKS, SECS: SECS, BONUS: BONUS,
    activeCats: activeCats, wedgeSize: wedgeSize, packIndex: packIndex, catIndex: catIndex,
    createGame: createGame, applyEvents: applyEvents, nextTurn: nextTurn, countTurn: countTurn, describer: describer,
    standings: standings,
    catAt: catAt, isSpinSquare: isSpinSquare, onFinish: onFinish, inControl: inControl,
    pickBonus: pickBonus, rivals: rivals, applyBonus: applyBonus, applyControl: applyControl,
    spinTarget: spinTarget, wedgeUnderPointer: wedgeUnderPointer, pickCategory: pickCategory,
    WordBank: WordBank
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.WaffleGame = api;
})(this);
