// Waffle On: the screens, the remote control and the sounds. The rules live in game.js.
(function () {
  'use strict';

  var G = window.WaffleGame;
  var CATS = G.CATS;

  // Add ?ts=0.1 to the address to make every timer about ten times faster (used by the tests).
  var tsMatch = /[?&]ts=([0-9.]+)/.exec(location.search || '');
  var TS = tsMatch ? parseFloat(tsMatch[1]) : 1;
  if (!(TS > 0)) TS = 1;
  function ms(x) { return x * TS; }

  var $app = document.getElementById('app');
  var $overlay = document.getElementById('overlay');
  var $fx = document.getElementById('fx');

  // ------------------------------------------------------------------ saved settings
  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* not saving is fine */ } }

  var cfg = { teams: 2, track: 30, secs: 60, sound: true, music: true, packs: ['adult', 'adult', 'adult', 'adult'] };
  (function loadCfg() {
    var s = lsGet('wo_cfg');
    if (!s || typeof s !== 'object') return;
    if (s.teams === 2 || s.teams === 3 || s.teams === 4) cfg.teams = s.teams;
    if (G.TRACKS.indexOf(s.track) >= 0) cfg.track = s.track;
    if (G.SECS.indexOf(s.secs) >= 0) cfg.secs = s.secs;
    if (s.sound === false) { cfg.sound = false; cfg.music = false; }
    else if (s.music === false) cfg.music = false;
    if (Array.isArray(s.packs)) for (var i = 0; i < 4; i++) if (s.packs[i] === 'kids') cfg.packs[i] = 'kids';
  })();
  function saveCfg() { lsSet('wo_cfg', cfg); }

  var bank = new G.WordBank(window.WORDS_RAW, {
    load: function () { return lsGet('wo_seen'); },
    save: function (o) { lsSet('wo_seen', o); }
  });

  // ------------------------------------------------------------------ sounds
  var actx = null;
  function audio() {
    if (actx) return actx;
    try {
      var C = window.AudioContext || window.webkitAudioContext;
      if (C) actx = new C();
    } catch (e) { actx = null; }
    return actx;
  }
  function tone(freq, dur, type, vol, delay) {
    if (!cfg.sound) return;
    var a = audio();
    if (!a) return;
    try {
      if (a.state === 'suspended' && a.resume) a.resume();
      var t0 = a.currentTime + (delay || 0);
      var o = a.createOscillator();
      var g = a.createGain();
      o.type = type || 'sine';
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g);
      g.connect(a.destination);
      o.start(t0);
      o.stop(t0 + dur + 0.05);
    } catch (e) { /* no sound is fine */ }
  }
  // Background music (music.js). It follows the screens: a tune most of the time, a quiet tick-tock while a team is describing.
  var music = window.WaffleMusic.create(audio, {
    ticking: function () { return scene.name === 'turn' && !overlayOpen && !scene.data.pick && !scene.data.over; },
    urgent: function () { return scene.name === 'turn' && Math.ceil(Math.max(0, scene.data.left)) <= 10; }
  });
  function musicMode() { return scene.name === 'turn' ? 'turn' : (scene.name === 'count' ? 'hush' : 'tune'); }
  function musicSync() { music.setMode(musicMode()); music.setEnabled(cfg.music); }
  // Leaving the app (Home button, another app) must silence everything.
  document.addEventListener('visibilitychange', function () {
    var a = actx;
    if (!a) return;
    try {
      if (document.hidden && a.suspend) a.suspend();
      else if (!document.hidden && a.resume) a.resume();
    } catch (e) { /* nothing to do */ }
  });

  var sfx = {
    move: function () { tone(520, 0.04, 'sine', 0.07); },
    tick: function () { tone(1400, 0.05, 'square', 0.07); },
    spin: function () { tone(900, 0.035, 'triangle', 0.14); },
    ding: function () { tone(880, 0.12, 'sine', 0.25); tone(1320, 0.22, 'sine', 0.25, 0.1); },
    skip: function () { tone(300, 0.14, 'triangle', 0.22); },
    buzzer: function () { tone(140, 0.9, 'sawtooth', 0.3); tone(110, 0.9, 'square', 0.15); },
    step: function () { tone(660, 0.07, 'triangle', 0.14); },
    count: function () { tone(520, 0.14, 'sine', 0.25); },
    go: function () { tone(1040, 0.35, 'sine', 0.3); },
    win: function () { [523, 659, 784, 1047, 784, 1047].forEach(function (f, i) { tone(f, 0.28, 'triangle', 0.25, i * 0.16); }); }
  };

  // ------------------------------------------------------------------ state and helpers
  var game = null;            // the game being played (see game.js)
  var scene = { name: 'menu', data: {} };
  var scenes = {};
  var overlayOpen = false;

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function go(name, data) {
    var stale = document.querySelectorAll('.timeup');
    for (var i = 0; i < stale.length; i++) stale[i].parentNode.removeChild(stale[i]);
    scene = { name: name, data: data || {} };
    music.setMode(musicMode());
    render();
  }
  function render() {
    var sc = scenes[scene.name];
    $app.innerHTML = sc.render();
    if (sc.after) sc.after();
  }
  // Runs fn later, but only if we are still on the same screen. It waits while the "stop the game?" box is open.
  function later(fn, delay) {
    var me = scene;
    function fire() {
      if (scene !== me) return;
      if (overlayOpen) { setTimeout(fire, 200); return; }
      fn();
    }
    return setTimeout(fire, delay);
  }
  function $(id) { return document.getElementById(id); }

  function teamBadge(t, big) {
    return '<span class="tb' + (big ? ' big' : '') + '" style="background:' + t.color + '"><span class="e">' + t.emoji + '</span>' + esc(t.name) + '</span>';
  }
  function catPill(c, big) {
    return '<span class="pill' + (big ? ' big' : '') + '" style="background:' + c.color + '">' + c.emoji + ' ' + esc(c.name) + '</span>';
  }
  function logoHtml() {
    return '<div class="logo"><span class="l1">Waffle</span><span class="l2">On</span></div>';
  }
  function waffleHtml(small) {
    return '<div class="waffle' + (small ? ' small' : '') + '"><div class="syrup"></div><div class="butter"></div></div>';
  }

  function confetti(n) {
    var colors = ['#ffd23f', '#ff6f91', '#3fcf6e', '#3d8bff', '#e04fd0', '#ff9f1c', '#fff4d6'];
    var html = '';
    for (var i = 0; i < n; i++) {
      html += '<i style="left:' + Math.floor(Math.random() * 100) + '%;background:' + colors[i % colors.length] +
        ';animation-duration:' + (ms(2.5 + Math.random() * 2.5)).toFixed(2) + 's;animation-delay:' + (ms(Math.random() * 1.5)).toFixed(2) + 's"></i>';
    }
    $fx.innerHTML = html;
  }

  // ------------------------------------------------------------------ remote control
  function keyName(e) {
    var k = e.key;
    var c = e.keyCode;
    if (k === 'ArrowLeft' || c === 37) return 'left';
    if (k === 'ArrowRight' || c === 39) return 'right';
    if (k === 'ArrowUp' || c === 38) return 'up';
    if (k === 'ArrowDown' || c === 40) return 'down';
    if (k === 'Enter' || k === ' ' || c === 13 || c === 23 || c === 32 || c === 66) return 'ok';
    if (k === 'Escape' || k === 'Backspace' || c === 27 || c === 8) return 'back';
    return null;
  }
  document.addEventListener('keydown', function (e) {
    var k = keyName(e);
    if (!k) return;
    e.preventDefault();
    if (e.repeat) return;
    if (overlayOpen) {
      if (k === 'ok') endGame();
      else if (k === 'back') closeOverlay();
      return;
    }
    if (k === 'back') { onBack(); return; }
    var sc = scenes[scene.name];
    if (sc && sc.key) sc.key(k);
  });
  document.addEventListener('click', function (e) {
    if (overlayOpen) return;
    var el = e.target;
    while (el && el !== document.body && !(el.getAttribute && el.getAttribute('data-i') !== null)) el = el.parentNode;
    var sc = scenes[scene.name];
    if (!sc) return;
    if (el && el !== document.body && sc.click) sc.click(parseInt(el.getAttribute('data-i'), 10));
    else if (sc.tap) sc.tap();
  });

  function openQuit() {
    overlayOpen = true;
    $overlay.className = 'show';
    $overlay.innerHTML = '<div class="box">Stop this game?<small>OK = yes, back to the menu<br>BACK = keep playing</small></div>';
  }
  function closeOverlay() { overlayOpen = false; $overlay.className = ''; $overlay.innerHTML = ''; }
  function endGame() {
    game = null;
    closeOverlay();
    $fx.innerHTML = '';
    go('menu', { f: 0 });
  }

  // Called by the Android app when the remote's BACK button is pressed. Returns true if we handled it.
  function onBack() {
    if (overlayOpen) { closeOverlay(); return true; }
    var n = scene.name;
    if (n === 'menu') return false;
    if (n === 'how') { go('menu', { f: 1 }); return true; }
    if (n === 'setup') { go('menu', { f: 0 }); return true; }
    if (n === 'winner') { $fx.innerHTML = ''; game = null; go('menu', { f: 0 }); return true; }
    if (n === 'turn' && scene.data.pick && !scene.data.over) { scene.data.pick = null; render(); return true; }
    openQuit();
    return true;
  }

  // ------------------------------------------------------------------ menu
  scenes.menu = {
    render: function () {
      var f = scene.data.f || 0;
      return '<div class="screen menu">' +
        '<div class="menu-left">' + waffleHtml() + '</div>' +
        '<div class="menu-right">' + logoHtml() +
        '<div class="mbtns">' +
        '<div class="mbtn go' + (f === 0 ? ' focus' : '') + '" data-i="0">Play</div>' +
        '<div class="mbtn' + (f === 1 ? ' focus' : '') + '" data-i="1">How to play</div>' +
        '</div></div>' +
        '<div class="hint"><b>\u25B2 \u25BC</b> choose &nbsp;\u00B7&nbsp; <b>OK</b> select &nbsp;\u00B7&nbsp; <b>BACK</b> leave</div>' +
        '</div>';
    },
    key: function (k) {
      var d = scene.data;
      if (k === 'up' && (d.f || 0) > 0) { d.f = 0; sfx.move(); render(); }
      else if (k === 'down' && (d.f || 0) < 1) { d.f = 1; sfx.move(); render(); }
      else if (k === 'ok') {
        if ((d.f || 0) === 0) go('setup', { f: 4 }); else go('how');
      }
    },
    click: function (i) { scene.data.f = i; this.key('ok'); }
  };

  // ------------------------------------------------------------------ how to play
  scenes.how = {
    render: function () {
      return '<div class="screen how">' +
        '<h1>How to play</h1>' +
        '<div class="steps">' +
        '<div class="step"><span class="n">\uD83C\uDFA1</span><b>Spin the wheel</b><br>It picks the category. Land on <b>All Play</b> and every team can shout answers.</div>' +
        '<div class="step"><span class="n">\uD83D\uDE48</span><b>Pass the remote</b><br>One person describes. <b>Everyone else turns away</b> from the TV and listens.</div>' +
        '<div class="step"><span class="n">\uD83D\uDCAC</span><b>Describe it</b><br>The describer sees the word. <b>OK</b> = got it, <b>\u25BC</b> = skip.</div>' +
        '<div class="step"><span class="n">\uD83C\uDFC1</span><b>Race to the end</b><br>Each word moves your team one square. First to the finish wins!</div>' +
        '</div>' +
        '<div class="rules"><b>Not allowed:</b> saying the word or any part of it, spelling it, rhymes or \u201Csounds like\u201D, ' +
        'and gestures or pointing. If someone cheats, change the score on the results screen with \u25C0 \u25B6.</div>' +
        '<div class="hint"><b>OK</b> or <b>BACK</b> to go back</div>' +
        '</div>';
    },
    key: function (k) { if (k === 'ok') go('menu', { f: 1 }); },
    tap: function () { go('menu', { f: 1 }); }
  };

  // ------------------------------------------------------------------ setup
  var SETUP = [
    { label: 'Teams', opts: ['2', '3', '4'],
      get: function () { return cfg.teams - 2; }, set: function (i) { cfg.teams = i + 2; } },
    { label: 'Board', opts: ['Short \u00B7 20 squares', 'Medium \u00B7 30 squares', 'Long \u00B7 40 squares'],
      get: function () { return G.TRACKS.indexOf(cfg.track); }, set: function (i) { cfg.track = G.TRACKS[i]; } },
    { label: 'Turn timer', opts: ['30 seconds', '60 seconds', '90 seconds'],
      get: function () { return G.SECS.indexOf(cfg.secs); }, set: function (i) { cfg.secs = G.SECS[i]; } },
    { label: 'Sound', opts: ['Music and effects', 'Effects only', 'Off'],
      get: function () { return !cfg.sound ? 2 : (cfg.music ? 0 : 1); },
      set: function (i) { cfg.sound = (i !== 2); cfg.music = (i === 0); } }
  ];
  scenes.setup = {
    render: function () {
      var f = scene.data.f;
      var prev = '';
      for (var t = 0; t < cfg.teams; t++) prev += teamBadge(G.TEAMS[t], false);
      var rows = '';
      for (var i = 0; i < SETUP.length; i++) {
        var r = SETUP[i];
        rows += '<div class="row' + (f === i ? ' focus' : '') + '" data-i="' + i + '"><span>' + r.label + '</span><span class="val">\u25C0 ' + r.opts[r.get()] + ' \u25B6</span></div>';
      }
      rows += '<div class="row go' + (f === SETUP.length ? ' focus' : '') + '" data-i="' + SETUP.length + '">Let\'s go!</div>';
      return '<div class="screen setup"><h1>Get set</h1><div class="preview">' + prev + '</div><div class="rows">' + rows + '</div>' +
        '<div class="hint"><b>\u25B2 \u25BC</b> choose &nbsp;\u00B7&nbsp; <b>\u25C0 \u25B6</b> change &nbsp;\u00B7&nbsp; <b>OK</b> select &nbsp;\u00B7&nbsp; <b>BACK</b> menu</div></div>';
    },
    key: function (k) {
      var d = scene.data;
      if (k === 'up' && d.f > 0) { d.f--; sfx.move(); render(); }
      else if (k === 'down' && d.f < SETUP.length) { d.f++; sfx.move(); render(); }
      else if ((k === 'left' || k === 'right') && d.f < SETUP.length) { this.change(d.f, k === 'right' ? 1 : -1); }
      else if (k === 'ok') {
        if (d.f === SETUP.length) startGame();
        else this.change(d.f, 1);
      }
    },
    change: function (row, dir) {
      var r = SETUP[row];
      var n = r.opts.length;
      r.set((r.get() + dir + n) % n);
      saveCfg();
      musicSync();
      sfx.move();
      render();
    },
    click: function (i) {
      scene.data.f = i;
      if (i === SETUP.length) startGame(); else this.change(i, 1);
    }
  };

  function startGame() {
    game = G.createGame(cfg);
    var shown = [];
    for (var i = 0; i < game.teams.length; i++) shown.push(0);
    go('board', { shown: shown, ready: true });
  }

  // ------------------------------------------------------------------ the board
  var COLS = 11, CELL = 5.2, GAP = 0.5;
  function cellXY(i) {
    var row = Math.floor(i / COLS);
    var c = i % COLS;
    var col = (row % 2 === 0) ? c : COLS - 1 - c;
    return { x: col * (CELL + GAP), y: row * (CELL + GAP) };
  }
  function tokenXY(team, pos) {
    var p = cellXY(pos);
    return { x: p.x + 0.2 + (team % 2) * 2.6, y: p.y + 0.2 + Math.floor(team / 2) * 2.6 };
  }
  function boardHtml(g, shown) {
    var rows = Math.ceil((g.track + 1) / COLS);
    var w = COLS * CELL + (COLS - 1) * GAP;
    var h = rows * CELL + (rows - 1) * GAP;
    var out = '<div class="board" style="width:' + w + 'rem;height:' + h + 'rem">';
    for (var i = 0; i <= g.track; i++) {
      var p = cellXY(i);
      var cls = 'sq';
      var label = String(i);
      if (i === 0) { cls += ' start'; label = 'START'; }
      else if (i === g.track) { cls += ' end'; label = '\uD83C\uDFC1'; }
      else if (i % 10 === 0) cls += ' ten';
      else if (i % 2 === 0) cls += ' alt';
      out += '<div class="' + cls + '" style="left:' + p.x + 'rem;top:' + p.y + 'rem">' + label + '</div>';
    }
    for (var t = 0; t < g.teams.length; t++) {
      var tp = tokenXY(t, shown[t]);
      out += '<div class="token" id="tok' + t + '" style="left:' + tp.x + 'rem;top:' + tp.y + 'rem;background:' + g.teams[t].color + '">' + g.teams[t].emoji + '</div>';
    }
    return out + '</div>';
  }
  function panelHtml(g, shown) {
    var out = '<div class="panel">';
    for (var t = 0; t < g.teams.length; t++) {
      var tm = g.teams[t];
      out += '<div class="tcard' + (t === g.turn ? ' now' : '') + '"><div class="nm">' + tm.emoji + ' ' + esc(tm.name) + '</div>' +
        '<div class="sc" id="tsc' + t + '">' + shown[t] + ' / ' + g.track + '</div>' +
        '<div class="bar"><i id="tbar' + t + '" style="width:' + Math.round(100 * shown[t] / g.track) + '%;background:' + tm.color + '"></i></div></div>';
    }
    return out + '</div>';
  }
  function bannerHtml(ready) {
    var t = game.teams[game.turn];
    if (!ready) return '<div class="banner"><div class="go">&nbsp;</div></div>';
    return '<div class="banner">' + teamBadge(t, false) + '<div class="go">It\'s your turn! Press <b>OK</b> to spin the wheel</div></div>';
  }
  scenes.board = {
    render: function () {
      var d = scene.data;
      return '<div class="screen board-screen">' +
        '<div class="top"><div class="tl">First to the \uD83C\uDFC1 wins</div><div class="tr">Turn ' + (game.turns + 1) + '</div></div>' +
        '<div class="board-main">' + boardHtml(game, d.shown) + panelHtml(game, d.shown) + '</div>' +
        '<div id="bn">' + bannerHtml(d.ready && game.winner < 0) + '</div>' +
        '</div>';
    },
    after: function () {
      var d = scene.data;
      if (d.moves && !d.started) { d.started = true; later(stepBoard, ms(500)); }
    },
    key: function (k) {
      var d = scene.data;
      if (k === 'ok' && d.ready && game.winner < 0) go('spin', { phase: 'ready', rot: 0 });
    },
    tap: function () { this.key('ok'); }
  };
  // Walks every team's token forward, one square at a time, until it reaches its new square.
  function stepBoard() {
    var d = scene.data;
    var moved = false;
    for (var t = 0; t < game.teams.length; t++) {
      if (d.shown[t] < game.teams[t].pos) {
        d.shown[t]++;
        moved = true;
        var p = tokenXY(t, d.shown[t]);
        var tok = $('tok' + t);
        if (tok) { tok.style.left = p.x + 'rem'; tok.style.top = p.y + 'rem'; }
        var sc = $('tsc' + t);
        if (sc) sc.textContent = d.shown[t] + ' / ' + game.track;
        var bar = $('tbar' + t);
        if (bar) bar.style.width = Math.round(100 * d.shown[t] / game.track) + '%';
      }
    }
    if (moved) { sfx.step(); later(stepBoard, ms(160)); return; }
    d.ready = true;
    if (game.winner >= 0) later(function () { go('winner', { f: 0 }); }, ms(900));
    else $('bn').innerHTML = bannerHtml(true);
  }

  // ------------------------------------------------------------------ the wheel
  // The name under each wedge's emoji: one line, or the category's own two-line version when the name is long.
  function wheelLabel(c) {
    var lines = c.wheel || [c.name.toUpperCase()], size = lines.length > 1 ? 8.6 : 9.5, out = '', i;
    for (i = 0; i < lines.length; i++) {
      out += '<text x="0" y="' + (17 + i * 9.5) + '" text-anchor="middle" font-size="' + size + '" font-weight="900" fill="#2b1408" font-family="sans-serif-black,Arial Black,sans-serif">' + esc(lines[i]) + '</text>';
    }
    return out;
  }
  function wheelSvg(rot) {
    var n = CATS.length, R = 96, i;
    function pt(deg, r) {
      var a = deg * Math.PI / 180;
      return (r * Math.sin(a)).toFixed(2) + ',' + (-r * Math.cos(a)).toFixed(2);
    }
    var s = '<svg viewBox="-100 -100 200 200"><circle r="99" fill="#120602"/><g id="wheelrot" transform="rotate(' + rot.toFixed(2) + ')">';
    for (i = 0; i < n; i++) {
      var a0 = i * G.WEDGE, a1 = (i + 1) * G.WEDGE, c = CATS[i];
      s += '<path d="M0,0 L' + pt(a0, R) + ' A' + R + ',' + R + ' 0 0 1 ' + pt(a1, R) + ' Z" fill="' + c.color + '" stroke="#120602" stroke-width="2"/>';
      s += '<g class="wl" data-c="' + i + '" transform="rotate(' + (a0 + G.WEDGE / 2) + ') translate(0,-62)">' +
        '<text x="0" y="2" text-anchor="middle" font-size="19">' + c.emoji + '</text>' +
        wheelLabel(c) + '</g>';
    }
    s += '<circle r="13" fill="#fff4d6" stroke="#120602" stroke-width="3"/></g></svg>';
    return s;
  }
  scenes.spin = {
    render: function () {
      var d = scene.data;
      var t = game.teams[game.turn];
      var side;
      if (d.phase === 'landed') {
        var c = CATS[d.cat];
        side = teamBadge(t, false) +
          '<div class="result-card pop" style="background:' + c.color + '"><div class="ci">' + c.emoji + '</div><div class="ct">' + esc(c.name) + '</div><div class="cb">' + esc(c.blurb) + '</div></div>' +
          '<div class="sub">Press <b>OK</b> to carry on</div>';
      } else {
        side = teamBadge(t, false) + '<div class="big">Spin the wheel!</div>' +
          '<div class="sub">' + (d.phase === 'ready' ? 'Press <b>OK</b> to spin' : '&nbsp;') + '</div>';
      }
      return '<div class="screen spin"><div class="wheelbox"><div class="pointer"></div>' + wheelSvg(d.rot) + '</div>' +
        '<div class="spin-side">' + side + '</div></div>';
    },
    key: function (k) {
      var d = scene.data;
      if (k !== 'ok') return;
      if (d.phase === 'ready') startSpin();
      else if (d.phase === 'landed') go('cover', { cat: d.cat });
    },
    tap: function () { this.key('ok'); }
  };
  function startSpin() {
    var d = scene.data;
    d.phase = 'spinning';
    d.cat = G.pickCategory();
    var target = G.spinTarget(d.cat, 4 + Math.floor(Math.random() * 3), (Math.random() - 0.5) * 36);
    var dur = ms(4200);
    var t0 = performance.now();
    var lastWedge = 0;
    var me = scene;
    var sub = document.querySelector('.spin-side .sub');
    if (sub) sub.innerHTML = '&nbsp;';
    function frame() {
      if (scene !== me) return;
      var p = Math.min(1, (performance.now() - t0) / dur);
      var e = 1 - Math.pow(1 - p, 3);
      var rot = target * e;
      var g = $('wheelrot');
      if (g) g.setAttribute('transform', 'rotate(' + rot.toFixed(2) + ')');
      var w = Math.floor(rot / G.WEDGE);
      if (w !== lastWedge) { lastWedge = w; sfx.spin(); }
      d.rot = rot;
      if (p < 1) { requestAnimationFrame(frame); return; }
      d.rot = target;
      d.phase = 'landed';
      sfx.ding();
      render();
    }
    requestAnimationFrame(frame);
  }

  // ------------------------------------------------------------------ pass the remote
  scenes.cover = {
    render: function () {
      var d = scene.data;
      var c = CATS[d.cat];
      var t = game.teams[game.turn];
      var pack = t.pack === 'kids' ? 1 : 0;
      return '<div class="screen cover">' + catPill(c, true) +
        '<div class="l1">Pass the remote to the describer</div>' +
        '<div class="l2">' + teamBadge(t, true) + '</div>' +
        (d.cat === 5 ? '<div class="allplay">ALL PLAY! Every team can shout answers</div>' : '') +
        '<div class="look">\uD83D\uDE48 Everyone else: turn away from the TV!</div>' +
        '<div class="packsel">Words: <span class="val">\u25C0 ' + G.PACKS[pack].name + ' \u25B6</span></div>' +
        '<div class="hint">Describer: press <b>OK</b> when everyone is looking away &nbsp;\u00B7&nbsp; <b>\u25C0 \u25B6</b> change words</div></div>';
    },
    key: function (k) {
      var t = game.teams[game.turn];
      if (k === 'left' || k === 'right') {
        t.pack = t.pack === 'kids' ? 'adult' : 'kids';
        cfg.packs[game.turn] = t.pack;
        saveCfg();
        sfx.move();
        render();
      } else if (k === 'ok') {
        go('count', { cat: scene.data.cat, n: 3 });
      }
    },
    tap: function () { this.key('ok'); }
  };

  // ------------------------------------------------------------------ 3, 2, 1
  scenes.count = {
    render: function () {
      var c = CATS[scene.data.cat];
      return '<div class="screen count">' + catPill(c, false) + '<div class="num" id="cn">' + scene.data.n + '</div><div class="l">Get ready to describe!</div></div>';
    },
    after: function () {
      sfx.count();
      later(countStep, ms(850));
    }
  };
  function countStep() {
    var d = scene.data;
    d.n--;
    if (d.n > 0) {
      var el = $('cn');
      if (el) el.textContent = d.n;
      sfx.count();
      later(countStep, ms(850));
    } else {
      sfx.go();
      startTurn(d.cat);
    }
  }

  // ------------------------------------------------------------------ describing
  var RING = 276.46; // circumference of the timer ring (radius 44)

  function startTurn(cat) {
    var t = game.teams[game.turn];
    var d = {
      cat: cat, team: game.turn, left: game.secs, last: performance.now(),
      word: bank.next(t.pack, CATS[cat].id),
      got: [], skipped: [], events: [], over: false, pick: null, lastShown: game.secs
    };
    go('turn', d);
  }
  function wordSize(len) { return len <= 9 ? 12 : (len <= 14 ? 10 : (len <= 20 ? 8 : 6.4)); }
  function paintTimer() {
    var d = scene.data;
    var left = Math.max(0, d.left);
    var num = $('num'), arc = $('arc'), box = $('timer');
    if (num) num.textContent = Math.ceil(left);
    if (arc) arc.setAttribute('stroke-dashoffset', (RING * (1 - left / game.secs)).toFixed(2));
    if (box) box.className = 'timer' + (left <= 10 ? ' low' : '');
  }
  function pickerHtml(d) {
    var chips = '';
    for (var i = 0; i < game.teams.length; i++) {
      var t = game.teams[i];
      chips += '<span class="tb' + (i === d.pick.sel ? ' focus' : '') + '" style="background:' + t.color + '"><span class="e">' + t.emoji + '</span>' + esc(t.name) + '</span>';
    }
    return '<div class="picker"><h2>Who got it?</h2><div class="chips">' + chips + '</div>' +
      '<div class="p"><b>\u25C0 \u25B6</b> choose &nbsp;\u00B7&nbsp; <b>OK</b> confirm &nbsp;\u00B7&nbsp; <b>BACK</b> cancel (the timer is paused)</div></div>';
  }
  scenes.turn = {
    render: function () {
      var d = scene.data;
      var c = CATS[d.cat];
      var t = game.teams[d.team];
      return '<div class="screen turn">' +
        '<div class="tl">' + catPill(c, false) + '<br>' + teamBadge(t, false) + '</div>' +
        '<div class="timer" id="timer"><svg viewBox="0 0 100 100"><circle class="trk" cx="50" cy="50" r="44"/>' +
        '<circle class="arc" id="arc" cx="50" cy="50" r="44" transform="rotate(-90 50 50)" stroke-dasharray="' + RING + '" stroke-dashoffset="0"/></svg>' +
        '<div class="num" id="num">' + game.secs + '</div></div>' +
        '<div class="wordwrap"><div class="wordcard" id="word" style="background:' + c.color + ';font-size:' + wordSize(d.word.length) + 'rem">' + esc(d.word) + '</div></div>' +
        '<div class="turnfoot"><div class="got">\u2714 <span id="got">' + d.got.length + '</span></div>' +
        '<div class="keys"><b>OK</b> = ' + (d.cat === 5 ? 'someone got it' : 'got it') + ' &nbsp;\u00B7&nbsp; <b>\u25BC</b> = skip</div></div>' +
        (d.pick ? pickerHtml(d) : '') + '</div>';
    },
    after: function () { paintTimer(); },
    key: function (k) {
      var d = scene.data;
      if (d.over) return;
      if (d.pick) {
        if (k === 'left' || k === 'right') {
          var n = game.teams.length;
          d.pick.sel = (d.pick.sel + (k === 'right' ? 1 : n - 1)) % n;
          sfx.move();
          render();
        } else if (k === 'ok') {
          var who = d.pick.sel;
          d.pick = null;
          scoreWord(who);
          render();
        }
        return;
      }
      if (k === 'ok') {
        if (d.cat === 5) { d.pick = { sel: d.team }; render(); }
        else scoreWord(d.team);
      } else if (k === 'down') {
        skipWord();
      }
    },
    tick: function () {
      var d = scene.data;
      var now = performance.now();
      var dt = Math.min(0.5, (now - d.last) / 1000);   // time spent with the app out of sight does not count
      d.last = now;
      if (overlayOpen || d.pick || d.over) return;
      d.left -= dt / TS;
      var shown = Math.ceil(Math.max(0, d.left));
      if (shown !== d.lastShown) {
        d.lastShown = shown;
        if (shown <= 10 && shown > 0 && !cfg.music) sfx.tick();
      }
      paintTimer();
      if (d.left <= 0) endTurn();
    }
  };
  function newWord(kind) {
    var d = scene.data;
    var t = game.teams[d.team];
    d.word = bank.next(t.pack, CATS[d.cat].id);
    var el = $('word');
    if (!el) return;
    el.textContent = d.word;
    el.style.fontSize = wordSize(d.word.length) + 'rem';
    el.className = 'wordcard';
    void el.offsetWidth; // restart the little animation
    el.className = 'wordcard ' + (kind === 'hit' ? 'hit' : 'skipped');
    var g = $('got');
    if (g) g.textContent = d.got.length;
  }
  function scoreWord(teamIdx) {
    var d = scene.data;
    d.got.push(d.word);
    d.events.push(teamIdx);
    sfx.ding();
    newWord('hit');
  }
  function skipWord() {
    var d = scene.data;
    d.skipped.push(d.word);
    sfx.skip();
    newWord('skip');
  }
  function endTurn() {
    var d = scene.data;
    d.over = true;
    d.left = 0;
    paintTimer();
    sfx.buzzer();
    var el = document.createElement('div');
    el.className = 'timeup pop';
    el.textContent = 'TIME\'S UP!';
    document.body.appendChild(el);
    later(function () {
      go('result', {
        team: d.team, cat: d.cat, got: d.got, skipped: d.skipped, events: d.events,
        pts: d.got.length, max: d.got.length + d.skipped.length
      });
    }, ms(1400));
  }

  // ------------------------------------------------------------------ results
  // Word chips for the results. Only as many as fit (by letters used), then "+N more".
  function chips(list, cls, budget) {
    var out = '', used = 0, shown = 0;
    for (var i = 0; i < list.length; i++) {
      var cost = list[i].length + 5;
      if (shown > 0 && used + cost > budget) break;
      used += cost;
      shown++;
      out += '<span class="w ' + cls + '">' + esc(list[i]) + '</span>';
    }
    if (shown < list.length) out += '<span class="w more">+' + (list.length - shown) + ' more</span>';
    return out || '<span class="w no">none</span>';
  }
  scenes.result = {
    render: function () {
      var d = scene.data;
      var t = game.teams[d.team];
      var allPlay = d.cat === 5;
      var mid;
      if (allPlay) {
        var counts = [], i;
        for (i = 0; i < game.teams.length; i++) counts.push(0);
        for (i = 0; i < d.events.length; i++) counts[d.events[i]]++;
        var tl = '';
        for (i = 0; i < game.teams.length; i++) {
          tl += '<span class="tb" style="background:' + game.teams[i].color + '"><span class="e">' + game.teams[i].emoji + '</span>' + esc(game.teams[i].name) + ' <b>+' + counts[i] + '</b></span>';
        }
        mid = '<div class="ap-list">' + tl + '</div>';
      } else {
        mid = '<div class="score"><span class="ar">' + (d.pts > 0 ? '\u25C0' : '&nbsp;') + '</span><span class="n">' + d.pts + '</span><span class="ar">' + (d.pts < d.max ? '\u25B6' : '&nbsp;') + '</span></div>' +
          '<div class="sqs">' + (d.pts === 1 ? 'square' : 'squares') + ' forward</div>';
      }
      return '<div class="screen result"><h1>\u23F1 Time\'s up!</h1>' + teamBadge(t, false) + mid +
        '<div class="lists"><div class="col"><h3>Got it (' + d.got.length + ')</h3>' + chips(d.got, 'ok', 170) + '</div>' +
        '<div class="col"><h3>Skipped (' + d.skipped.length + ')</h3>' + chips(d.skipped, 'no', 170) + '</div></div>' +
        '<div class="hint">' + (allPlay ? '' : '<b>\u25C0 \u25B6</b> change the score &nbsp;\u00B7&nbsp; ') + '<b>OK</b> continue</div></div>';
    },
    key: function (k) {
      var d = scene.data;
      if (d.cat !== 5 && (k === 'left' || k === 'right')) {
        var np = d.pts + (k === 'right' ? 1 : -1);
        if (np >= 0 && np <= d.max) { d.pts = np; sfx.move(); render(); }
      } else if (k === 'ok') {
        finishTurn();
      }
    },
    tap: function () { this.key('ok'); }
  };
  function finishTurn() {
    var d = scene.data;
    var events = d.events;
    if (d.cat !== 5) {
      events = [];
      for (var i = 0; i < d.pts; i++) events.push(d.team);
    }
    var before = G.applyEvents(game, events);
    if (game.winner < 0) G.nextTurn(game);
    go('board', { shown: before, moves: true, ready: false });
  }

  // ------------------------------------------------------------------ winner
  scenes.winner = {
    render: function () {
      var d = scene.data;
      var w = game.teams[game.winner];
      var order = G.standings(game);
      var ords = ['1st', '2nd', '3rd', '4th'];
      var rows = '';
      for (var i = 0; i < order.length; i++) {
        var t = game.teams[order[i]];
        rows += '<div class="r' + (order[i] === game.winner ? ' w' : '') + '"><span class="pl">' + ords[i] + '</span><span class="nm">' + t.emoji + ' ' + esc(t.name) + '</span><span>' + t.pos + ' / ' + game.track + '</span></div>';
      }
      return '<div class="screen winner"><div class="cup">\uD83C\uDFC6</div><h1>And the winner is&hellip;</h1>' + teamBadge(w, true) +
        '<div class="stand">' + rows + '</div>' +
        '<div class="btns"><div class="btn green' + (d.f === 0 ? ' focus' : '') + '" data-i="0">Play again</div>' +
        '<div class="btn pink' + (d.f === 1 ? ' focus' : '') + '" data-i="1">Menu</div></div></div>';
    },
    after: function () {
      if (!scene.data.fx) { scene.data.fx = true; confetti(90); sfx.win(); }
    },
    key: function (k) {
      var d = scene.data;
      if (k === 'left' && d.f > 0) { d.f = 0; sfx.move(); render(); }
      else if (k === 'right' && d.f < 1) { d.f = 1; sfx.move(); render(); }
      else if (k === 'ok') this.click(d.f);
    },
    click: function (i) {
      $fx.innerHTML = '';
      if (i === 0) startGame();
      else { game = null; go('menu', { f: 0 }); }
    }
  };

  // ------------------------------------------------------------------ go
  setInterval(function () {
    var sc = scenes[scene.name];
    if (sc && sc.tick) sc.tick();
  }, 100);

  window.wo = {
    onBack: onBack,
    // for the tests
    _debug: function () { return { scene: scene.name, data: scene.data, game: game, cfg: cfg, overlay: overlayOpen, ts: TS }; },
    _render: render,
    _music: function () { return music.state(); }
  };

  render();
  musicSync();
})();
