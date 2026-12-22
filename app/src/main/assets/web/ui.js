// Waffle On: the screens, the remote control and the sounds. The rules live in game.js, the pictures in icons.js.
(function () {
  'use strict';

  var G = window.WaffleGame;
  var I = window.WaffleIcons;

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

  var cfg = {
    teams: 2, track: 30, secs: 60, sound: true, music: true, packs: ['adult', 'adult', 'adult', 'adult'],
    cats: 'all', pick: 'wheel', spin: true, control: true, steal: false, players: 0,
    names: ['', '', '', ''], phoneCard: true
  };
  // A team name typed on a phone: letters, numbers and a few marks, 16 at most.
  function cleanName(v) {
    v = String(v === null || v === undefined ? '' : v).replace(/[^A-Za-z0-9 '&!.\-\u00C0-\u017F]/g, '').replace(/\s+/g, ' ').replace(/^ | $/g, '');
    return v.slice(0, 16);
  }
  function validPack(id) {
    for (var i = 0; i < G.PACKS.length; i++) if (G.PACKS[i].id === id) return true;
    return false;
  }
  (function loadCfg() {
    var s = lsGet('wo_cfg');
    if (!s || typeof s !== 'object') return;
    if (s.teams === 2 || s.teams === 3 || s.teams === 4) cfg.teams = s.teams;
    if (G.TRACKS.indexOf(s.track) >= 0) cfg.track = s.track;
    if (G.SECS.indexOf(s.secs) >= 0) cfg.secs = s.secs;
    if (s.sound === false) { cfg.sound = false; cfg.music = false; }
    else if (s.music === false) cfg.music = false;
    if (Array.isArray(s.packs)) for (var i = 0; i < 4; i++) if (validPack(s.packs[i])) cfg.packs[i] = s.packs[i];
    if (s.cats === 'classic') cfg.cats = 'classic';
    if (s.pick === 'square') cfg.pick = 'square';
    if (typeof s.spin === 'boolean') cfg.spin = s.spin;
    if (typeof s.control === 'boolean') cfg.control = s.control;
    if (typeof s.steal === 'boolean') cfg.steal = s.steal;
    if (G.PLAYERS.indexOf(s.players) >= 0) cfg.players = s.players;
    if (Array.isArray(s.names)) for (var j = 0; j < 4; j++) if (typeof s.names[j] === 'string') cfg.names[j] = cleanName(s.names[j]);
    if (typeof s.phoneCard === 'boolean') cfg.phoneCard = s.phoneCard;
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
  // One soft note. freq2 (optional) makes it glide from freq to freq2.
  function tone(freq, dur, type, vol, delay, freq2) {
    if (!cfg.sound) return;
    var a = audio();
    if (!a) return;
    try {
      if (a.state === 'suspended' && a.resume) a.resume();
      var t0 = a.currentTime + (delay || 0);
      var o = a.createOscillator();
      var g = a.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t0);
      if (freq2) o.frequency.exponentialRampToValueAtTime(freq2, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + Math.min(0.02, dur / 3));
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
    urgent: function () { return scene.name === 'turn' && Math.ceil(Math.max(0, scene.data.left)) <= 10; },
    left: function () { return scene.name === 'turn' ? Math.max(0, scene.data.left) : 10; }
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
    move: function () { tone(640, 0.05, 'sine', 0.08); },
    tick: function () { tone(1400, 0.05, 'square', 0.06); },
    // the wheel's pegs clicking past the pointer
    spin: function () { tone(1250, 0.03, 'triangle', 0.13); tone(620, 0.04, 'sine', 0.06); },
    // a word was right: a bright two-note chime
    ding: function () { tone(988, 0.2, 'sine', 0.2); tone(1480, 0.36, 'sine', 0.2, 0.09); tone(1976, 0.4, 'sine', 0.05, 0.09); },
    skip: function () { tone(360, 0.16, 'triangle', 0.18, 0, 220); },
    buzzer: function () { tone(150, 0.9, 'sawtooth', 0.2); tone(113, 0.9, 'square', 0.1); tone(75, 0.9, 'sine', 0.2); },
    step: function () { tone(660, 0.07, 'triangle', 0.13); },
    count: function () { tone(520, 0.16, 'sine', 0.22); tone(260, 0.16, 'sine', 0.12); },
    go: function () { tone(500, 0.3, 'triangle', 0.16, 0, 1500); tone(1040, 0.4, 'sine', 0.22, 0.1); tone(1560, 0.4, 'sine', 0.1, 0.1); },
    // the category is revealed
    reveal: function () { tone(330, 0.3, 'triangle', 0.14, 0, 990); tone(784, 0.5, 'sine', 0.16, 0.22); tone(1175, 0.5, 'sine', 0.12, 0.22); },
    win: function () {
      [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.3, 'triangle', 0.2, i * 0.15); tone(f * 2, 0.3, 'sine', 0.05, i * 0.15); });
      [523, 659, 784, 1047].forEach(function (f) { tone(f, 1.1, 'triangle', 0.14, 0.7); });
    }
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
    if (name === 'cover') phone.claim = '';     // a new turn: whoever described last no longer holds the word
    music.setMode(musicMode());
    render();
    // Each new screen fades in. (A plain re-render, such as moving the focus, does not.)
    var s = $app.firstChild;
    if (s && s.className && s.className.indexOf('screen') >= 0) {
      s.className += ' enter';
      s.style.animationDuration = Math.max(0.01, 0.35 * TS) + 's';
    }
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

  // The categories of the game being played (all nine, or the classic six), and the next word for one of them.
  function isAll(i) { return !!game && !!game.cats[i] && game.cats[i].id === 'random'; }
  function catIds() {
    var out = [];
    for (var i = 0; i < game.cats.length; i++) out.push(game.cats[i].id);
    return out;
  }
  function nextWord(team, cat) {
    return bank.next(game.teams[team].pack, game.cats[cat].id, catIds());
  }

  // ---- little pieces of markup
  function ic(name, cls) { return I.svg(name, cls); }
  function K(text) { return '<span class="key">' + text + '</span>'; }       // a key cap with words
  function KI(name) { return '<span class="key">' + ic(name) + '</span>'; }  // a key cap with an arrow
  function hint(parts) { return '<div class="hint">' + parts.join('<span class="sep"></span>') + '</div>'; }

  // size: 'big', 'small' or nothing (true also means big). focus puts the gold ring on it.
  function teamBadge(t, size, focus) {
    var cls = 'tb' + (size === true || size === 'big' ? ' big' : (size === 'small' ? ' small' : '')) + (focus ? ' focus' : '');
    return '<span class="' + cls + '"><span class="e" style="background:' + t.color + '">' + ic(t.icon) + '</span>' + esc(t.name) + '</span>';
  }
  function catPill(c, big) {
    return '<span class="pill' + (big ? ' big' : '') + '" style="background:' + c.color + '"><span class="e">' + ic(c.icon) + '</span>' + esc(c.name) + '</span>';
  }
  function logoHtml() {
    return '<div class="logo"><span class="l1">Waffle</span> <span class="l2">On</span></div>';
  }

  // Mixes a #rrggbb colour with white (amount > 0) or black (amount < 0).
  function tint(hex, amount) {
    var n = parseInt(hex.slice(1), 16), out = [], i, v;
    var target = amount < 0 ? 0 : 255, f = Math.abs(amount);
    for (i = 16; i >= 0; i -= 8) {
      v = (n >> i) & 255;
      out.push(Math.round(v + (target - v) * f));
    }
    return 'rgb(' + out.join(',') + ')';
  }
  // A big, faint copy of an icon for the corner of a card (as a CSS background picture).
  function watermark(name) {
    var body = I.body(name).replace(/currentColor/g, '#2a1508');
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><g opacity=".13">' + body + '</g></svg>';
    return "url('data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg).replace(/'/g, '%27') + "')";
  }
  function cardBg(c, mark) {
    return 'background:' + (mark ? watermark(c.icon) + ' right -1.5rem bottom -2rem / 17rem 17rem no-repeat, ' : '') +
      'linear-gradient(160deg,' + tint(c.color, 0.26) + ',' + c.color + ' 70%,' + tint(c.color, -0.08) + ')';
  }

  function confetti(n) {
    var colors = ['#f4b63f', '#f0486e', '#4ccb6e', '#3c8df5', '#b35be0', '#f2733f', '#fff4d6'];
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
    $overlay.innerHTML = '<div class="box">Stop this game?<small>' + K('OK') + ' Yes, back to the menu<br>' + K('BACK') + ' Keep playing</small></div>';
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
    if (n === 'update') { go('menu', { f: menuIndex('upd') }); return true; }
    if (n === 'phone') { go('menu', { f: menuIndex('phone') }); return true; }
    if (n === 'setup') {
      if (scene.data.page) { scene.data.page = 0; scene.data.f = SETUP.length; render(); }
      else go('menu', { f: 0 });
      return true;
    }
    if (n === 'winner') { $fx.innerHTML = ''; game = null; go('menu', { f: 0 }); return true; }
    if (n === 'turn' && scene.data.pick && !scene.data.over) { scene.data.pick = null; render(); return true; }
    openQuit();
    return true;
  }

  // ------------------------------------------------------------------ updates
  // The Android app offers "WaffleNative" (Updater.java). In a desktop browser there is none, and the menu has no Updates row.
  var NATIVE = (window.WaffleNative && typeof window.WaffleNative.check === 'function') ? window.WaffleNative : null;
  var upd = { state: 'idle', version: '', notes: '', pct: 0, message: '', current: '' };
  if (NATIVE) {
    try { upd.current = JSON.parse(NATIVE.version()).name || ''; } catch (e) { upd.current = ''; }
  }
  // What Updater.java tells us: {state: checking | none | available | downloading | ready | permission | installing | error, ...}
  function onUpdate(o) {
    if (!o || typeof o.state !== 'string') return;
    var was = upd.state;
    upd.state = o.state;
    if (typeof o.version === 'string') upd.version = o.version;
    if (typeof o.notes === 'string') upd.notes = o.notes;
    if (typeof o.pct === 'number') upd.pct = o.pct;
    upd.message = typeof o.message === 'string' ? o.message : '';
    if (scene.name === 'update' || scene.name === 'menu') {
      var bar = $('updbar'), pc = $('updpct');
      if (was === 'downloading' && upd.state === 'downloading' && bar && pc) {   // only the bar moved
        bar.style.width = upd.pct + '%';
        pc.textContent = upd.pct + '%';
      } else {
        render();
      }
    }
  }
  // The short words shown on the menu's Updates row.
  function updShort() {
    switch (upd.state) {
      case 'checking': return 'Checking\u2026';
      case 'available': return upd.version ? 'v' + upd.version + ' ready' : 'Update ready';
      case 'downloading': return upd.pct + '%';
      case 'ready': return 'Install now';
      case 'permission': return 'One more step';
      case 'installing': return 'Installing\u2026';
      case 'error': return 'Try again';
      default: return upd.current ? 'v' + upd.current : 'Up to date';
    }
  }
  function updPress() {
    if (!NATIVE) return;
    var s2 = upd.state;
    if (s2 === 'available') NATIVE.download();
    else if (s2 === 'ready' || s2 === 'permission') NATIVE.install();
    else if (s2 === 'idle' || s2 === 'none' || s2 === 'error') NATIVE.check();
  }
  // A moment after the game opens, quietly look for a newer version.
  if (NATIVE) setTimeout(function () { if (upd.state === 'idle') NATIVE.check(); }, 2500);

  // ------------------------------------------------------------------ menu
  // The menu's rows: Play and How to play always, Phones and Updates only in the Android app.
  function menuItems() {
    var a = ['play', 'how'];
    if (PHONE) a.push('phone');
    if (NATIVE) a.push('upd');
    return a;
  }
  function menuIndex(id) { var a = menuItems(), i = a.indexOf(id); return i < 0 ? 0 : i; }
  scenes.menu = {
    render: function () {
      var f = scene.data.f || 0, items = menuItems(), rows = '', i;
      for (i = 0; i < items.length; i++) {
        var id = items[i], foc = f === i ? ' focus' : '';
        if (id === 'play') rows += '<div class="mbtn go' + foc + '" data-i="' + i + '"><span>Play</span>' + ic('chevR') + '</div>';
        else if (id === 'how') rows += '<div class="mbtn' + foc + '" data-i="' + i + '"><span>How to play</span>' + ic('chevR') + '</div>';
        else if (id === 'phone') rows += '<div class="mbtn upd' + foc + '" data-i="' + i + '"><span>Phones</span><span class="st">' + phoneShort() + '</span></div>';
        else rows += '<div class="mbtn upd' + foc + (upd.state === 'available' || upd.state === 'ready' ? ' hot' : '') + '" data-i="' + i + '"><span>Updates</span><span class="st">' + updShort() + '</span></div>';
      }
      return '<div class="screen menu">' +
        '<div class="menu-left"><div class="mark">' + ic('logo') + '</div></div>' +
        '<div class="menu-right">' + logoHtml() + '<div class="tag">Describe it. Don\'t say it!</div>' +
        '<div class="mbtns">' + rows + '</div></div>' +
        hint([KI('chevU') + KI('chevD') + 'Choose', K('OK') + 'Select', K('BACK') + 'Leave']) +
        '</div>';
    },
    key: function (k) {
      var d = scene.data, f = d.f || 0, items = menuItems();
      if (k === 'up' && f > 0) { d.f = f - 1; sfx.move(); render(); }
      else if (k === 'down' && f < items.length - 1) { d.f = f + 1; sfx.move(); render(); }
      else if (k === 'ok') {
        var id = items[f];
        if (id === 'play') go('setup', { f: SETUP.length + 1, page: 0 });
        else if (id === 'how') go('how');
        else if (id === 'phone') { go('phone', { f: 0 }); phoneStart(); }
        else { go('update'); if (upd.state === 'idle' || upd.state === 'none' || upd.state === 'error') updPress(); }
      }
    },
    click: function (i) { scene.data.f = i; this.key('ok'); }
  };

  // ------------------------------------------------------------------ phones
  // The Android app offers "WafflePhone" (Phone.java): a little web server so phones on the same Wi-Fi can show the
  // describer's word. In a desktop browser there is none, and the menu has no Phones row.
  var PHONE = (window.WafflePhone && typeof window.WafflePhone.start === 'function') ? window.WafflePhone : null;
  var phone = { on: false, url: '', err: '', count: 0, claim: '', last: '', polled: 0 };
  function phoneStart() {
    if (!PHONE || phone.on) return;
    phone.err = '';
    try {
      var r = JSON.parse(PHONE.start());
      if (r && r.ok && typeof r.url === 'string') { phone.on = true; phone.url = r.url; }
      else phone.err = (r && typeof r.error === 'string') ? r.error : 'The phone connection could not start.';
    } catch (e) { phone.err = 'The phone connection could not start.'; }
    phone.last = '';
    phonePush();
    if (scene.name === 'phone') render();
  }
  // Phones can show the word only when one is connected and the player has not switched it off.
  function phoneCardActive() { return !!(PHONE && phone.on && cfg.phoneCard && phone.count > 0); }
  function phoneShort() {
    if (!phone.on) return 'Off';
    return phone.count === 1 ? '1 connected' : (phone.count > 1 ? phone.count + ' connected' : 'Ready');
  }
  function phoneTeams() {
    var list = [], n = game ? game.teams.length : cfg.teams, i;
    for (i = 0; i < n; i++) {
      list.push({ n: game ? game.teams[i].name : (cfg.names[i] || G.TEAMS[i].name), d: G.TEAMS[i].name, c: G.TEAMS[i].color, custom: !!cfg.names[i] });
    }
    return list;
  }
  // What the phones are shown. The word is only in here while a describer's phone is the card.
  function phoneState() {
    var st = { sc: scene.name, teams: phoneTeams(), cl: phone.claim }, d = scene.data, c;
    if (game) st.tm = game.turn;
    if (scene.name === 'cover' || scene.name === 'count') {
      c = game.cats[d.cat];
      st.cb = phoneCardActive();
      st.rs = respinOk();
      st.cn = d.control ? 'Control round' : c.name;
      st.cc = d.control ? '#f4b63f' : c.color;
      if (scene.name === 'count') st.n = d.n;
    } else if (scene.name === 'turn') {
      c = game.cats[d.cat];
      st.tm = d.team;
      st.cn = d.control ? 'Control round' : c.name;
      st.cc = d.control ? '#f4b63f' : c.color;
      st.ap = isAll(d.cat) || !!d.control;
      st.ctl = !!d.control;
      st.l = Math.ceil(Math.max(0, d.left));
      st.ws = d.ws;
      st.g = d.got.length;
      st.ph = !!d.phone;
      if (d.phone) st.w = d.word;
    }
    return JSON.stringify(st);
  }
  function phonePush() {
    if (!PHONE || !phone.on) return;
    try {
      var js = phoneState();
      if (js !== phone.last) { phone.last = js; PHONE.push(js); }
    } catch (e) { /* the phones just won't update */ }
  }
  // Keeps the phones up to date and the connected count fresh.
  function phoneTick() {
    if (!PHONE || !phone.on) return;
    var now = Date.now();
    if (now - phone.polled > 600) {
      phone.polled = now;
      var n = 0;
      try { n = PHONE.count() | 0; } catch (e) { n = 0; }
      if (n !== phone.count) {
        phone.count = n;
        if (scene.name === 'phone' || scene.name === 'menu') render();
        else if (scene.name === 'cover') render();
      }
    }
    phonePush();
  }
  function setNames(list) {
    if (!Array.isArray(list)) return;
    for (var i = 0; i < 4 && i < list.length; i++) {
      if (typeof list[i] !== 'string') continue;
      var n = cleanName(list[i]);
      cfg.names[i] = n;
      if (game && game.teams[i]) game.teams[i].name = n || G.TEAMS[i].name;
    }
    saveCfg();
    var sc = scene.name;
    if (sc === 'menu' || sc === 'setup' || sc === 'cover' || sc === 'phone' || (sc === 'board' && scene.data.ready)) render();
  }
  // A word button on the describer's phone: only the phone that claimed this turn, and only for the word it is showing.
  function phoneWord(m, id) {
    var d = scene.data;
    if (scene.name !== 'turn' || !d.phone || d.over || d.pick || overlayOpen || phone.claim !== id || m.ws !== d.ws) return;
    if (m.c === 'skip') { skipWord(); return; }
    if (d.control || isAll(d.cat)) {
      var t = m.t;
      if (typeof t !== 'number' || t < 0 || t >= game.teams.length || t % 1 !== 0) return;
      if (d.control) endControlTurn(t); else scoreWord(t);
    } else {
      scoreWord(d.team);
    }
  }
  // Everything a phone can ask for. The page only ever hands over parsed JSON, and each case checks what it is given.
  function onPhone(m) {
    if (!m || typeof m !== 'object' || typeof m.c !== 'string') return;
    var id = (typeof m.id === 'string' && /^[A-Za-z0-9]{1,24}$/.test(m.id)) ? m.id : '';
    if (m.c === 'names') setNames(m.names);
    else if (!id) return;
    else if (m.c === 'claim') {
      if (scene.name === 'cover' && phoneCardActive() && !phone.claim) { phone.claim = id; sfx.ding(); render(); }
    } else if (m.c === 'unclaim') {
      if (scene.name === 'cover' && phone.claim === id) { phone.claim = ''; render(); }
    } else if (m.c === 'start') {
      if (scene.name === 'cover' && phone.claim === id) scenes.cover.key('ok');
    } else if (m.c === 'respin') {
      if (scene.name === 'cover' && (!phone.claim || phone.claim === id)) respin();
    } else if (m.c === 'got' || m.c === 'skip') phoneWord(m, id);
    phonePush();
  }

  // The "Phones" screen: the QR code, how many phones have joined, and whether the word appears on the phone.
  scenes.phone = {
    render: function () {
      var f = scene.data.f || 0, body, rows = '';
      if (phone.err || !phone.on) {
        body = '<div class="perr">' + ic('phone') + '<div>' + esc(phone.err || 'Getting ready\u2026') + '</div></div>' +
          '<p class="pnote">Make sure the TV is connected to your home Wi-Fi, then try again.</p>';
        rows = '<div class="row btn go' + (f === 0 ? ' focus' : '') + '" data-i="0">Try again</div>';
      } else {
        var qr = window.WaffleQR ? window.WaffleQR.svg(phone.url, 'qr') : '';
        var shown = phone.url.replace(/^http:\/\//, '');
        body = '<div class="pcols"><div class="qrbox">' + qr + '</div><div class="pinfo">' +
          '<ol><li>Join the same Wi-Fi as this TV.</li><li>Scan the code with your phone\u2019s camera.</li>' +
          '<li>The describer taps <b>I\u2019m describing</b> to get the word on their phone. Anyone can set the team names.</li></ol>' +
          '<div class="purl">' + esc(shown) + '</div>' +
          '<div class="pcount' + (phone.count ? ' on' : '') + '"><i></i>' + (phone.count === 1 ? '1 phone connected' : (phone.count || 'No') + ' phones connected') + '</div></div></div>';
        rows = '<div class="row' + (f === 0 ? ' focus' : '') + '" data-i="0"><span>Word on the phone</span><span class="val">' + ic('chevL') + (cfg.phoneCard ? 'On' : 'Off') + ic('chevR') + '</span></div>' +
          '<div class="row btn go' + (f === 1 ? ' focus' : '') + '" data-i="1">Done</div>';
      }
      return '<div class="screen phones"><h1>Use your phones</h1>' + body + '<div class="prows">' + rows + '</div>' +
        hint([KI('chevU') + KI('chevD') + 'Choose', KI('chevL') + KI('chevR') + 'Change', K('OK') + 'Select', K('BACK') + 'Back']) + '</div>';
    },
    key: function (k) {
      var d = scene.data, f = d.f || 0, bad = phone.err || !phone.on, last = bad ? 0 : 1;
      if (k === 'up' && f > 0) { d.f = f - 1; sfx.move(); render(); }
      else if (k === 'down' && f < last) { d.f = f + 1; sfx.move(); render(); }
      else if (bad) { if (k === 'ok') { phoneStart(); sfx.move(); render(); } }
      else if (f === 0 && (k === 'left' || k === 'right' || k === 'ok')) { cfg.phoneCard = !cfg.phoneCard; saveCfg(); sfx.move(); render(); }
      else if (f === 1 && k === 'ok') onBack();
    },
    click: function (i) { scene.data.f = i; this.key('ok'); }
  };

  // ------------------------------------------------------------------ the update screen
  function notesHtml(text) {
    var lines = String(text || '').replace(/\r/g, '').split('\n'), out = [], i;
    for (i = 0; i < lines.length && out.length < 5; i++) {
      var t = lines[i].replace(/^[\s*#>-]+/, '').replace(/\s+$/, '');
      if (t) out.push('<li>' + esc(t.length > 110 ? t.slice(0, 107) + '...' : t) + '</li>');
    }
    return out.length ? '<ul>' + out.join('') + '</ul>' : '';
  }
  scenes.update = {
    render: function () {
      var st = upd.state, title, sub = '', body = '', action = '', icon = 'download';
      if (st === 'checking') { title = 'Checking for updates\u2026'; icon = 'refresh'; }
      else if (st === 'available') {
        title = 'Update available';
        sub = 'Version ' + esc(upd.version) + (upd.current ? ' (you have ' + esc(upd.current) + ')' : '');
        body = notesHtml(upd.notes) ? '<div class="notes"><h3>What\u2019s new</h3>' + notesHtml(upd.notes) + '</div>' : '';
        action = 'Download update';
      } else if (st === 'downloading') {
        title = 'Downloading\u2026';
        body = '<div class="prog"><i id="updbar" style="width:' + upd.pct + '%"></i></div><div class="pct" id="updpct">' + upd.pct + '%</div>';
      } else if (st === 'ready') {
        title = 'Ready to install';
        sub = 'Android will ask you to confirm. When it finishes, open Waffle On again.';
        action = 'Install now';
      } else if (st === 'permission') {
        title = 'One quick setting';
        sub = 'Allow Waffle On to install updates: turn on the switch on the screen that just opened, press BACK, then press OK here.';
        action = 'Install now';
      } else if (st === 'installing') { title = 'Installing\u2026'; sub = 'Confirm on the screen that opened.'; }
      else if (st === 'error') { title = 'Couldn\u2019t update'; sub = esc(upd.message || 'Something went wrong.'); action = 'Try again'; icon = 'refresh'; }
      else {
        title = 'You\u2019re up to date';
        sub = upd.current ? 'Waffle On ' + esc(upd.current) : '';
        action = 'Check again';
        icon = 'check';
      }
      return '<div class="screen updscreen"><div class="uico">' + ic(icon) + '</div><h1>' + title + '</h1>' +
        (sub ? '<div class="usub">' + sub + '</div>' : '') + body +
        (action ? '<div class="mbtn go focus ubtn" data-i="0"><span>' + action + '</span></div>' : '') +
        hint([K('OK') + 'Select', K('BACK') + 'Menu']) + '</div>';
    },
    key: function (k) { if (k === 'ok') updPress(); },
    click: function () { updPress(); }
  };

  // ------------------------------------------------------------------ how to play
  function step(n, icon, title, text) {
    return '<div class="step"><span class="no">' + n + '</span><div class="ico">' + ic(icon) + '</div><h3>' + title + '</h3>' + text + '</div>';
  }
  scenes.how = {
    render: function () {
      return '<div class="screen how">' +
        '<h1>How to play</h1>' +
        '<div class="steps">' +
        step(1, 'wheel', 'Spin the wheel', 'It picks the category, and you get one free spin again if you don\u2019t fancy it. Land on <strong>All Play</strong> and every team can shout answers.') +
        step(2, 'remote', 'Pass the remote', 'One person describes. <strong>Everyone else turns away</strong> from the TV and listens.') +
        step(3, 'chat', 'Describe it', 'The describer sees the word. ' + K('OK') + ' = got it, ' + KI('chevD') + ' = skip.') +
        step(4, 'flag', 'Race to the end', 'Each word moves your team one square. Stop on a spin square for a bonus, then win the <strong>Control</strong> round at the flag!') +
        '</div>' +
        '<div class="rules"><strong>Not allowed:</strong> saying the word or any part of it, spelling it, rhymes or \u201Csounds like\u201D, ' +
        'and gestures or pointing. If someone cheats, change the score on the results screen with ' + KI('chevL') + KI('chevR') + '.</div>' +
        hint([K('OK') + 'or' + K('BACK') + 'Back to the menu']) +
        '</div>';
    },
    key: function (k) { if (k === 'ok') go('menu', { f: 1 }); },
    tap: function () { go('menu', { f: 1 }); }
  };

  // ------------------------------------------------------------------ setup
  // Page 1 has the everyday choices. "More options" opens page 2 with the Articulate-style rules.
  function onOff(key) {
    return {
      opts: ['On', 'Off'],
      get: function () { return cfg[key] ? 0 : 1; },
      set: function (i) { cfg[key] = (i === 0); }
    };
  }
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
  var OPTIONS = [
    { label: 'Categories', opts: ['All nine', 'Classic six'],
      get: function () { return cfg.cats === 'classic' ? 1 : 0; }, set: function (i) { cfg.cats = i === 1 ? 'classic' : 'all'; },
      note: 'Play with all nine categories, or the classic six: Person, World, Object, Action, Nature and All Play.' },
    { label: 'Category chosen by', opts: ['Spinning the wheel', 'The board square'],
      get: function () { return cfg.pick === 'square' ? 1 : 0; }, set: function (i) { cfg.pick = i === 1 ? 'square' : 'wheel'; },
      note: 'Spin the wheel every turn, or let the square your team stands on decide the category.' },
    { label: 'Spin squares', opts: onOff('spin').opts, get: onOff('spin').get, set: onOff('spin').set,
      note: 'Finish a turn on a square with a spin arrow and spin for a bonus: jump ahead, or send a rival back.' },
    { label: 'Final Control round', opts: onOff('control').opts, get: onOff('control').get, set: onOff('control').set,
      note: 'Reaching the flag is not enough. Win the Control round, where every team can shout, to take the game.' },
    { label: 'Steal the last word', opts: onOff('steal').opts, get: onOff('steal').get, set: onOff('steal').set,
      note: 'When time runs out, a rival team gets one guess at the word on screen. A right guess moves them one square.' },
    { label: 'Players per team', opts: ['Not tracked', '2', '3', '4', '5', '6'],
      get: function () { return G.PLAYERS.indexOf(cfg.players); }, set: function (i) { cfg.players = G.PLAYERS[i]; },
      note: 'Shows which player describes next, so everyone in a team gets a turn.' }
  ];
  function setupItems() {
    var page = scene.data.page || 0, list = page ? OPTIONS : SETUP, items = [], i;
    for (i = 0; i < list.length; i++) items.push({ row: list[i] });
    if (page === 0) {
      items.push({ btn: 'More options', act: function () { scene.data.page = 1; scene.data.f = 0; sfx.move(); render(); } });
      items.push({ btn: 'Let\u2019s go!', go: true, act: startGame });
    } else {
      items.push({ btn: 'Done', go: true, act: function () { scene.data.page = 0; scene.data.f = SETUP.length; sfx.move(); render(); } });
    }
    return items;
  }
  scenes.setup = {
    render: function () {
      var d = scene.data, f = d.f, page = d.page || 0, items = setupItems();
      var rows = '';
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        if (it.row) {
          rows += '<div class="row' + (f === i ? ' focus' : '') + '" data-i="' + i + '"><span>' + it.row.label + '</span><span class="val">' + ic('chevL') + it.row.opts[it.row.get()] + ic('chevR') + '</span></div>';
        } else {
          rows += '<div class="row btn' + (it.go ? ' go' : '') + (f === i ? ' focus' : '') + '" data-i="' + i + '">' + it.btn + '</div>';
        }
      }
      var hints = hint([KI('chevU') + KI('chevD') + 'Choose', KI('chevL') + KI('chevR') + 'Change', K('OK') + 'Select', K('BACK') + (page ? 'Back' : 'Menu')]);
      if (page) {
        var cur = items[f] && items[f].row;
        return '<div class="screen setup opts"><h1>Game options</h1><div class="cols"><div class="rows">' + rows + '</div>' +
          '<div class="sidenote"><h3>' + (cur ? cur.label : 'All set?') + '</h3><p>' + (cur ? cur.note : 'Press OK to go back to the main settings.') + '</p></div></div>' + hints + '</div>';
      }
      var prev = '';
      for (var t = 0; t < cfg.teams; t++) prev += teamBadge({ name: cfg.names[t] || G.TEAMS[t].name, icon: G.TEAMS[t].icon, color: G.TEAMS[t].color });
      return '<div class="screen setup"><h1>Get set</h1><div class="preview">' + prev + '</div><div class="rows">' + rows + '</div>' + hints + '</div>';
    },
    key: function (k) {
      var d = scene.data, items = setupItems(), it = items[d.f];
      if (k === 'up' && d.f > 0) { d.f--; sfx.move(); render(); }
      else if (k === 'down' && d.f < items.length - 1) { d.f++; sfx.move(); render(); }
      else if ((k === 'left' || k === 'right') && it.row) { this.change(d.f, k === 'right' ? 1 : -1); }
      else if (k === 'ok') {
        if (it.row) this.change(d.f, 1); else it.act();
      }
    },
    change: function (row, dir) {
      var r = setupItems()[row].row;
      var n = r.opts.length;
      r.set((r.get() + dir + n) % n);
      saveCfg();
      musicSync();
      sfx.move();
      render();
    },
    click: function (i) {
      var it = setupItems()[i];
      if (!it) return;
      scene.data.f = i;
      if (it.row) this.change(i, 1); else it.act();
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
    // the path the teams follow: a gold line behind the squares that shows between them
    var pts = [];
    for (var j = 0; j <= g.track; j++) {
      var q = cellXY(j);
      pts.push((q.x + CELL / 2).toFixed(2) + ',' + (q.y + CELL / 2).toFixed(2));
    }
    out += '<svg class="trk" viewBox="0 0 ' + w + ' ' + h + '"><polyline points="' + pts.join(' ') + '" fill="none" stroke="#f4b63f" stroke-opacity=".42" stroke-width=".7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    for (var i = 0; i <= g.track; i++) {
      var p = cellXY(i);
      var cls = 'sq';
      var label = String(i);
      var extra = '';
      if (i === 0) { cls += ' start'; label = 'START'; }
      else if (i === g.track) { cls += ' end'; label = ic('flag'); }
      else {
        if (g.opts.pick === 'square') {
          // every square has its own category, shown by its colour and icon
          var sc = g.cats[G.catAt(g, i)];
          cls += ' cat';
          extra = ';background:linear-gradient(155deg,' + tint(sc.color, 0.22) + ',' + sc.color + ' 75%,' + tint(sc.color, -0.1) + ')';
          label = '<span class="n">' + i + '</span><span class="ci">' + ic(sc.icon) + '</span>';
        } else if (i % 10 === 0) cls += ' ten';
        else if (i % 2 === 0) cls += ' alt';
        if (G.isSpinSquare(g, i)) {
          cls += ' spin';
          label += '<span class="sp">' + ic('refresh') + '</span>';
        }
      }
      out += '<div class="' + cls + '" style="left:' + p.x + 'rem;top:' + p.y + 'rem' + extra + '">' + label + '</div>';
    }
    for (var t = 0; t < g.teams.length; t++) {
      var tp = tokenXY(t, shown[t]);
      out += '<div class="token' + (t === g.turn ? ' now' : '') + '" id="tok' + t + '" style="left:' + tp.x + 'rem;top:' + tp.y + 'rem;background:' + g.teams[t].color + '">' + ic(g.teams[t].icon) + '</div>';
    }
    return out + '</div>';
  }
  function panelHtml(g, shown) {
    var out = '<div class="panel">';
    for (var t = 0; t < g.teams.length; t++) {
      var tm = g.teams[t];
      out += '<div class="tcard' + (t === g.turn ? ' now' : '') + '"><div class="hd"><span class="e" style="background:' + tm.color + '">' + ic(tm.icon) + '</span><span class="nm">' + esc(tm.name) + '</span></div>' +
        '<div class="sc" id="tsc' + t + '">' + shown[t] + ' / ' + g.track + '</div>' +
        '<div class="bar"><i id="tbar' + t + '" style="width:' + Math.round(100 * shown[t] / g.track) + '%;background:' + tm.color + '"></i></div></div>';
    }
    return out + '</div>';
  }
  function bannerHtml(ready) {
    var t = game.teams[game.turn];
    if (!ready) return '<div class="banner"><div class="go">&nbsp;</div></div>';
    if (G.inControl(game, game.turn)) {
      return '<div class="banner">' + teamBadge(t) + '<div class="go"><span class="ctl">CONTROL ROUND</span>' + K('OK') + 'Start</div></div>';
    }
    if (game.opts.pick === 'square') {
      return '<div class="banner">' + teamBadge(t) + '<div class="go">' + catPill(game.cats[G.catAt(game, t.pos)], false) + K('OK') + 'Go</div></div>';
    }
    return '<div class="banner">' + teamBadge(t) + '<div class="go">Your turn!' + K('OK') + 'Spin the wheel</div></div>';
  }
  scenes.board = {
    render: function () {
      var d = scene.data;
      return '<div class="screen board-screen">' +
        '<div class="top"><div class="tl">' + (game.opts.control ? 'Reach the ' + ic('flag') + ' and win Control' : 'First to the ' + ic('flag') + ' wins') + '</div><div class="tr">Turn ' + (game.turns + 1) + '</div></div>' +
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
      if (k === 'ok' && d.ready && game.winner < 0) beginTurn();
    },
    tap: function () { this.key('ok'); }
  };
  // Free re-spins left this turn: one when the wheel picks the category, none when a board square or Control does.
  var respins = 0;
  function respinOk() {
    return scene.name === 'cover' && respins > 0 && !scene.data.control && !scene.data.fromSquare;
  }
  // Back to the wheel for a different category. It starts spinning by itself, and the describer starts again.
  function respin() {
    if (!respinOk()) return;
    respins--;
    phone.claim = '';
    sfx.move();
    go('spin', { phase: 'ready', rot: 0, auto: true, avoid: scene.data.cat });
  }
  // The team up next: a Control round if it is on the finish, otherwise the wheel or its square decides the category.
  function beginTurn() {
    var t = game.turn;
    respins = (game.opts.pick === 'square' || G.inControl(game, t)) ? 0 : 1;
    if (G.inControl(game, t)) { go('cover', { cat: G.catIndex(game.cats, 'random'), control: true }); return; }
    if (game.opts.pick === 'square') { go('cover', { cat: G.catAt(game, game.teams[t].pos), fromSquare: true }); return; }
    go('spin', { phase: 'ready', rot: 0 });
  }
  // Walks every team's token forward, one square at a time, until it reaches its new square.
  function stepBoard() {
    var d = scene.data;
    var moved = false;
    for (var t = 0; t < game.teams.length; t++) {
      if (d.shown[t] !== game.teams[t].pos) {
        d.shown[t] += d.shown[t] < game.teams[t].pos ? 1 : -1;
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
    if (game.winner >= 0) { later(function () { go('winner', { f: 0 }); }, ms(900)); return; }
    if (d.bonusQueue && d.bonusQueue.length) {
      later(function () {
        var team = d.bonusQueue.shift();
        go('bonus', { team: team, queue: d.bonusQueue, phase: 'ready' });
      }, ms(700));
      return;
    }
    $('bn').innerHTML = bannerHtml(true);
  }

  // ------------------------------------------------------------------ the wheel
  // The name under each wedge's icon: one line, or the category's own two-line version when the name is long.
  function wheelLabel(c, n) {
    var lines = c.wheel || [c.name.toUpperCase()], out = '', i;
    var size = n > 6 ? (lines.length > 1 ? 6.9 : 7.4) : (lines.length > 1 ? 8 : 8.8);
    var step = n > 6 ? 8 : 9.4;
    for (i = 0; i < lines.length; i++) {
      out += '<text x="0" y="' + ((n > 6 ? 7.5 : 9) + i * step) + '" text-anchor="middle" font-size="' + size + '" font-weight="800" letter-spacing=".4" fill="#2a1508" font-family="Montserrat,Arial,sans-serif">' + esc(lines[i]) + '</text>';
    }
    return out;
  }
  function wheelSvg(rot, landed) {
    var n = game.cats.length, W = G.wedgeSize(n), R = 96, i;
    var isz = n > 6 ? 19 : 22;
    function pt(deg, r) {
      var a = deg * Math.PI / 180;
      return (r * Math.sin(a)).toFixed(2) + ',' + (-r * Math.cos(a)).toFixed(2);
    }
    var s = '<svg viewBox="-106 -106 212 212">' +
      '<defs>' +
      '<linearGradient id="rimg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe9a8"/><stop offset=".5" stop-color="#f4b63f"/><stop offset="1" stop-color="#a8650f"/></linearGradient>' +
      '<radialGradient id="depth" cx="0" cy="0" r="96" gradientUnits="userSpaceOnUse"><stop offset=".4" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".32"/></radialGradient>' +
      '</defs>' +
      '<circle r="105" fill="url(#rimg)"/><circle r="97.5" fill="#1a0e08"/>' +
      '<g id="wheelrot" transform="rotate(' + rot.toFixed(2) + ')">';
    for (i = 0; i < n; i++) {
      var a0 = i * W, a1 = (i + 1) * W, c = game.cats[i];
      var dim = (landed !== undefined && landed !== i) ? ' dim' : '';
      s += '<g class="wg' + dim + '"><path d="M0,0 L' + pt(a0, R) + ' A' + R + ',' + R + ' 0 0 1 ' + pt(a1, R) + ' Z" fill="' + c.color + '" stroke="#1a0e08" stroke-width="1.4"/>' +
        '<g class="wl" data-c="' + i + '" transform="rotate(' + (a0 + W / 2) + ') translate(0,' + (n > 6 ? -68 : -66) + ')">' +
        '<g transform="translate(' + (-isz / 2) + ',' + (n > 6 ? -25 : -27) + ') scale(' + (isz / 64).toFixed(4) + ')" style="color:#2a1508">' + I.body(c.icon) + '</g>' +
        wheelLabel(c, n) + '</g></g>';
    }
    s += '</g><circle r="96" fill="url(#depth)"/>';
    if (landed !== undefined) {
      s += '<path d="M0,0 L' + pt(landed * W, R) + ' A' + R + ',' + R + ' 0 0 1 ' + pt((landed + 1) * W, R) + ' Z" transform="rotate(' + rot.toFixed(2) + ')" fill="none" stroke="#fff4d6" stroke-width="2.2" stroke-linejoin="round"/>';
    }
    // the rim lights: they chase each other while the wheel spins
    s += '<g class="lights">';
    for (i = 0; i < 20; i++) {
      var an = i * 18 * Math.PI / 180;
      s += '<circle class="' + (i % 2 ? 'b' : 'a') + '" cx="' + (101.3 * Math.sin(an)).toFixed(2) + '" cy="' + (-101.3 * Math.cos(an)).toFixed(2) + '" r="2.3" fill="#fffaf0"/>';
    }
    s += '</g>' +
      // the hub, with the logo
      '<circle r="19" fill="url(#rimg)"/><circle r="15.5" fill="#1a0e08"/>' +
      '<g transform="translate(-11,-11) scale(' + (22 / 64).toFixed(4) + ')">' + I.body('logo') + '</g>' +
      // the pointer: it flicks aside as each peg passes
      '<g id="flap" transform="translate(0,-102)"><path d="M-10,-4 C-10,-13 10,-13 10,-4 L0,19 Z" fill="url(#rimg)" stroke="#1a0e08" stroke-width="1.4" stroke-linejoin="round"/>' +
      '<circle r="4.4" fill="#1a0e08"/><circle r="2" fill="#f4b63f"/></g>' +
      '</svg>';
    return s;
  }
  scenes.spin = {
    render: function () {
      var d = scene.data;
      var t = game.teams[game.turn];
      var side;
      var landed = d.phase === 'landed';
      if (landed) {
        var c = game.cats[d.cat];
        side = teamBadge(t) +
          '<div class="result-card pop" style="' + cardBg(c, false) + '"><div class="ci">' + ic(c.icon) + '</div><div class="ct">' + esc(c.name) + '</div><div class="cb">' + esc(c.blurb) + '</div></div>' +
          '<div class="sub">' + K('OK') + 'Carry on</div>';
      } else {
        side = teamBadge(t) + '<div class="big">Spin the wheel!</div>' +
          '<div class="sub">' + (d.phase === 'ready' ? K('OK') + 'Spin' : '&nbsp;') + '</div>';
      }
      return '<div class="screen spin"><div class="wheelbox' + (landed ? ' landed' : '') + '" id="wbox">' + wheelSvg(d.rot, landed ? d.cat : undefined) + '</div>' +
        '<div class="spin-side">' + side + '</div></div>';
    },
    after: function () {
      var d = scene.data;
      if (d.phase === 'landed') sfx.reveal();
      else if (d.auto && d.phase === 'ready') { d.auto = false; later(function () { if (scene.data.phase === 'ready') startSpin(); }, ms(450)); }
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
    var n = game.cats.length, W = G.wedgeSize(n);
    d.cat = G.pickCategory(undefined, n);
    // a re-spin always lands somewhere new
    if (d.avoid !== undefined && n > 1 && d.cat === d.avoid) d.cat = (d.cat + 1 + Math.floor(Math.random() * (n - 1))) % n;
    var target = G.spinTarget(d.cat, 4 + Math.floor(Math.random() * 3), (Math.random() - 0.5) * W * 0.8, n);
    var dur = ms(4200);
    var t0 = performance.now();
    var lastWedge = 0;
    var flick = 0;
    var me = scene;
    var sub = document.querySelector('.spin-side .sub');
    if (sub) sub.innerHTML = '&nbsp;';
    var box = $('wbox');
    if (box) box.className = 'wheelbox spinning';
    function frame() {
      if (scene !== me) return;
      var p = Math.min(1, (performance.now() - t0) / dur);
      var e = 1 - Math.pow(1 - p, 3);
      var rot = target * e;
      var g = $('wheelrot');
      if (g) g.setAttribute('transform', 'rotate(' + rot.toFixed(2) + ')');
      var w = Math.floor(rot / W);
      if (w !== lastWedge) { lastWedge = w; flick = 1; sfx.spin(); }
      var fl = $('flap');
      if (fl) fl.setAttribute('transform', 'translate(0,-102) rotate(' + (-28 * flick).toFixed(1) + ')');
      flick *= 0.8;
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
      var c = game.cats[d.cat];
      var t = game.teams[game.turn];
      var pi = G.packIndex(t.pack);
      var who = G.describer(game, game.turn);
      var head = d.control
        ? '<div class="ctlhead">CONTROL ROUND</div>'
        : catPill(c, true);
      return '<div class="screen cover">' + head +
        '<div class="l1">Pass the remote to the describer</div>' +
        '<div class="l2">' + teamBadge(t, true) + '</div>' +
        (who ? '<div class="who">Player ' + who + ' describes</div>' : '') +
        (d.control
          ? '<div class="allplay">One word. Get it and ' + esc(t.name) + ' win! Every team can shout.</div>'
          : (c.id === 'random' ? '<div class="allplay">ALL PLAY! Every team can shout answers</div>' : '')) +
        (phoneCardActive()
          ? '<div class="phoneline' + (phone.claim ? ' ready' : '') + '">' + ic('phone') + (phone.claim ? 'Describer ready! The word will be on their phone.' : 'Describer: tap \u201cI\u2019m describing\u201d on your phone to get the word there.') + '</div>'
          : '') +
        (phone.claim && phoneCardActive()
          ? '<div class="look">' + ic('eyeOff') + 'Everyone else: don\u2019t peek at the describer\u2019s phone!</div>'
          : '<div class="look">' + ic('eyeOff') + 'Everyone else: turn away from the TV!</div>') +
        '<div class="packsel">Words<span class="val">' + ic('chevL') + G.PACKS[pi].name + ic('chevR') + '</span></div>' +
        hint([K('OK') + 'Start when everyone is looking away', KI('chevL') + KI('chevR') + 'Change words'].concat(respinOk() ? [KI('chevD') + 'Spin again (once)'] : [])) + '</div>';
    },
    after: function () { if (scene.data.fromSquare || scene.data.control) sfx.reveal(); },
    key: function (k) {
      var t = game.teams[game.turn];
      if (k === 'left' || k === 'right') {
        var n = G.PACKS.length;
        t.pack = G.PACKS[(G.packIndex(t.pack) + (k === 'right' ? 1 : n - 1)) % n].id;
        cfg.packs[game.turn] = t.pack;
        saveCfg();
        sfx.move();
        render();
      } else if (k === 'down') {
        respin();
      } else if (k === 'ok') {
        go('count', { cat: scene.data.cat, n: 3, control: scene.data.control, phone: !!phone.claim && phoneCardActive() });
      }
    },
    tap: function () { this.key('ok'); }
  };

  // ------------------------------------------------------------------ 3, 2, 1
  // Draws the ring around the number again, emptying over one count.
  function restartRing() {
    var arc = $('carc');
    if (!arc) return;
    arc.style.animation = 'none';
    void arc.getBoundingClientRect();
    arc.style.animation = 'drain ' + (0.85 * TS).toFixed(3) + 's linear forwards';
    var num = $('cn');
    if (num) { num.className = 'num'; void num.offsetWidth; num.className = 'num pop'; }
  }
  scenes.count = {
    render: function () {
      var c = game.cats[scene.data.cat];
      return '<div class="screen count">' + catPill(c, false) +
        '<div class="ringbox"><svg viewBox="0 0 100 100"><circle class="trk" cx="50" cy="50" r="44"/>' +
        '<circle class="arc" id="carc" cx="50" cy="50" r="44" transform="rotate(-90 50 50)"/></svg>' +
        '<div class="num" id="cn">' + scene.data.n + '</div></div>' +
        '<div class="l">Get ready to describe!</div></div>';
    },
    after: function () {
      sfx.count();
      restartRing();
      later(countStep, ms(850));
    }
  };
  function countStep() {
    var d = scene.data;
    d.n--;
    if (d.n > 0) {
      var el = $('cn');
      if (el) el.textContent = d.n;
      restartRing();
      sfx.count();
      later(countStep, ms(850));
    } else {
      sfx.go();
      startTurn(d.cat, d.control, d.phone);
    }
  }

  // ------------------------------------------------------------------ describing
  var RING = 276.46; // circumference of the timer ring (radius 44)

  function startTurn(cat, control, viaPhone) {
    var d = {
      cat: cat, team: game.turn, left: game.secs, last: performance.now(),
      word: nextWord(game.turn, cat), control: !!control, phone: !!viaPhone && phoneCardActive(), ws: 1,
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
    for (var i = 0; i < game.teams.length; i++) chips += teamBadge(game.teams[i], false, i === d.pick.sel);
    return '<div class="picker"><h2>Who got it?</h2><div class="chips">' + chips + '</div>' +
      '<div class="p">' + KI('chevL') + KI('chevR') + 'Choose<span class="sep"></span>' + K('OK') + 'Confirm<span class="sep"></span>' + K('BACK') + 'Cancel (the timer is paused)</div></div>';
  }
  scenes.turn = {
    render: function () {
      var d = scene.data;
      var c = game.cats[d.cat];
      var t = game.teams[d.team];
      return '<div class="screen turn">' +
        '<div class="tl"><div>' + (d.control ? '<span class="ctlpill">CONTROL</span>' : catPill(c, false)) + '</div><div>' + teamBadge(t) + '</div></div>' +
        '<div class="timer" id="timer"><svg viewBox="0 0 100 100"><circle class="trk" cx="50" cy="50" r="44"/>' +
        '<circle class="arc" id="arc" cx="50" cy="50" r="44" transform="rotate(-90 50 50)" stroke-dasharray="' + RING + '" stroke-dashoffset="0"/></svg>' +
        '<div class="num" id="num">' + game.secs + '</div></div>' +
        (d.phone
          ? '<div class="wordwrap"><div class="wordcard phonecard" style="' + cardBg(c, false) + '">' + ic('phone') + '<div class="pt">The word is on the describer\u2019s phone</div></div></div>'
          : '<div class="wordwrap"><div class="wordcard" id="word" style="' + cardBg(c, true) + ';font-size:' + wordSize(d.word.length) + 'rem">' + esc(d.word) + '</div></div>') +
        '<div class="turnfoot"><div class="got">' + ic('check') + '<span id="got">' + d.got.length + '</span></div>' +
        (d.phone
          ? '<div class="keys">Describer: use your phone<span class="sep"></span>' + KI('chevU') + 'Show the word here</div>'
          : '<div class="keys">' + K('OK') + (isAll(d.cat) ? 'Someone got it' : 'Got it') + '<span class="sep"></span>' + KI('chevD') + 'Skip</div>') + '</div>' +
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
          if (d.control) { endControlTurn(who); return; }
          scoreWord(who);
          render();
        }
        return;
      }
      if (d.phone) {
        if (k === 'up') { d.phone = false; render(); }       // the way back if the phone drops out: the word shows on the TV
        return;
      }
      if (k === 'ok') {
        if (isAll(d.cat)) { d.pick = { sel: d.team }; render(); }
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
    d.word = nextWord(d.team, d.cat);
    d.ws++;
    var g = $('got');
    if (g) g.textContent = d.got.length;
    var el = $('word');
    if (!el) return;
    el.textContent = d.word;
    el.style.fontSize = wordSize(d.word.length) + 'rem';
    el.className = 'wordcard';
    void el.offsetWidth; // restart the little animation
    el.className = 'wordcard ' + (kind === 'hit' ? 'hit' : 'skipped');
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
      if (d.control) { go('control', { team: d.team, got: -1, word: d.word }); return; }
      var res = {
        team: d.team, cat: d.cat, allPlay: isAll(d.cat), got: d.got, skipped: d.skipped, events: d.events,
        pts: d.got.length, max: d.got.length + d.skipped.length, steal: -1, stealWord: ''
      };
      // One last chance for a rival team: guess the word that was on screen. (All Play already lets everyone guess.)
      if (game.opts.steal && !res.allPlay && game.teams.length > 1) go('steal', { res: res, word: d.word, sel: 0 });
      else go('result', res);
    }, ms(1400));
  }
  // Someone got the Control word (or nobody did and time ran out).
  function endControlTurn(who) {
    var d = scene.data;
    d.over = true;
    sfx.ding();
    go('control', { team: d.team, got: who, word: d.word });
  }

  // ------------------------------------------------------------------ bonus spin (spin squares)
  var BONUS_TILES = { f2: ['+2', 'Forward'], f3: ['+3', 'Forward'], b2: ['-2', 'Rival back'], b3: ['-3', 'Rival back'], no: ['X', 'No luck'] };
  scenes.bonus = {
    render: function () {
      var d = scene.data, t = game.teams[d.team], i, tiles = '', msg = '', sub = '';
      for (i = 0; i < G.BONUS.length; i++) {
        var tt = BONUS_TILES[G.BONUS[i].id];
        tiles += '<div class="btile' + (d.hi === i ? ' hi' : '') + (d.phase === 'landed' && d.hi !== i ? ' dim' : '') + '" id="bt' + i + '"><span class="bn">' + tt[0] + '</span><span class="bc">' + tt[1] + '</span></div>';
      }
      if (d.phase === 'ready') sub = hint([K('OK') + 'Spin']);
      else if (d.phase === 'landed') {
        var b = G.BONUS[d.b], rivals = G.rivals(game, d.team);
        if (b.who === 'self') {
          msg = '<b>' + esc(t.name) + '</b> jump forward ' + b.d + ' squares!';
          sub = hint([K('OK') + 'Carry on']);
        } else if (b.who === 'other' && rivals.length > 1) {
          var chipsHtml = '';
          for (i = 0; i < rivals.length; i++) chipsHtml += teamBadge(game.teams[rivals[i]], false, d.sel === i);
          msg = 'Send which rival back ' + (-b.d) + '?<div class="chips">' + chipsHtml + '</div>';
          sub = hint([KI('chevL') + KI('chevR') + 'Choose', K('OK') + 'Confirm']);
        } else if (b.who === 'other' && rivals.length === 1) {
          msg = '<b>' + esc(game.teams[rivals[0]].name) + '</b> go back ' + (-b.d) + ' squares!';
          sub = hint([K('OK') + 'Carry on']);
        } else if (b.who === 'other') {
          msg = 'No rival can be sent back, so nothing happens.';
          sub = hint([K('OK') + 'Carry on']);
        } else {
          msg = 'No luck this time.';
          sub = hint([K('OK') + 'Carry on']);
        }
      }
      return '<div class="screen bonus"><div class="bhead">' + ic('refresh') + 'Spin square!</div>' + teamBadge(t, true) +
        '<div class="btiles">' + tiles + '</div><div class="bmsg">' + (msg || '&nbsp;') + '</div>' + sub + '</div>';
    },
    key: function (k) {
      var d = scene.data;
      if (d.phase === 'ready' && k === 'ok') { startBonusSpin(); return; }
      if (d.phase !== 'landed') return;
      var b = G.BONUS[d.b], rivals = G.rivals(game, d.team);
      if (b.who === 'other' && rivals.length > 1 && (k === 'left' || k === 'right')) {
        d.sel = (d.sel + (k === 'right' ? 1 : rivals.length - 1)) % rivals.length;
        sfx.move();
        render();
      } else if (k === 'ok') {
        finishBonus(b.who === 'other' ? rivals[rivals.length > 1 ? d.sel : 0] : -1);
      }
    },
    tap: function () { this.key('ok'); }
  };
  function startBonusSpin() {
    var d = scene.data, n = G.BONUS.length;
    d.phase = 'spinning';
    d.b = G.pickBonus();
    d.sel = 0;
    var start = Math.floor(Math.random() * n), i = 0, steps = 15 + ((d.b - start + n * 4) % n);
    var sub = document.querySelector('.bonus .hint');
    if (sub) sub.innerHTML = '&nbsp;';
    function tick() {
      d.hi = (start + i) % n;
      for (var j = 0; j < n; j++) {
        var el = $('bt' + j);
        if (el) el.className = 'btile' + (j === d.hi ? ' hi' : '');
      }
      sfx.spin();
      if (i >= steps) {
        d.phase = 'landed';
        sfx.reveal();
        render();
        return;
      }
      i++;
      later(tick, ms(60 + i * i * 1.1));
    }
    tick();
  }
  function finishBonus(target) {
    var d = scene.data, before = [], i;
    for (i = 0; i < game.teams.length; i++) before.push(game.teams[i].pos);
    G.applyBonus(game, d.team, d.b, target);
    go('board', { shown: before, moves: true, ready: false, bonusQueue: d.queue });
  }

  // ------------------------------------------------------------------ steal the last word
  scenes.steal = {
    options: function () {
      var out = [-1];
      for (var i = 0; i < game.teams.length; i++) if (i !== scene.data.res.team) out.push(i);
      return out;
    },
    render: function () {
      var d = scene.data, c = game.cats[d.res.cat], opts = this.options(), chipsHtml = '', i;
      for (i = 0; i < opts.length; i++) {
        chipsHtml += opts[i] < 0
          ? '<span class="tb none' + (d.sel === i ? ' focus' : '') + '"><span class="e">' + ic('chevR') + '</span>No one</span>'
          : teamBadge(game.teams[opts[i]], false, d.sel === i);
      }
      return '<div class="screen steal"><div class="stealhead">' + ic('medal') + 'Steal the last word!</div>' +
        '<div class="stealsub">Rival teams: you get <b>one guess</b>. Keep looking away from the screen.</div>' +
        '<div class="wordcard small" style="' + cardBg(c, true) + '">' + esc(d.word) + '</div>' +
        '<div class="stealq">Who guessed it?</div><div class="chips">' + chipsHtml + '</div>' +
        hint([KI('chevL') + KI('chevR') + 'Choose', K('OK') + 'Confirm']) + '</div>';
    },
    key: function (k) {
      var d = scene.data, n = this.options().length;
      if (k === 'left' || k === 'right') { d.sel = (d.sel + (k === 'right' ? 1 : n - 1)) % n; sfx.move(); render(); }
      else if (k === 'ok') {
        var who = this.options()[d.sel];
        d.res.steal = who;
        d.res.stealWord = who >= 0 ? d.word : '';
        if (who >= 0) sfx.ding();
        go('result', d.res);
      }
    },
    click: function (i) { scene.data.sel = i; this.key('ok'); }
  };

  // ------------------------------------------------------------------ the Control round result
  scenes.control = {
    render: function () {
      var d = scene.data, t = game.teams[d.team], title, sub, icon;
      if (d.got === d.team) { title = 'Control won!'; sub = esc(t.name) + ' got the word and win the game!'; icon = 'trophy'; }
      else if (d.got >= 0) {
        title = 'Stolen!';
        sub = esc(game.teams[d.got].name) + ' shouted it first, so they take the next turn. ' + esc(t.name) + ' stay on the finish.';
        icon = 'medal';
      } else { title = 'Nobody got it'; sub = esc(t.name) + ' stay on the finish and try again next turn.'; icon = 'clock'; }
      return '<div class="screen ctlres"><div class="uico">' + ic(icon) + '</div><h1>' + title + '</h1>' +
        (d.got >= 0 ? '<div class="who">' + teamBadge(game.teams[d.got], true) + '</div>' : '') +
        '<div class="usub">' + sub + '</div><div class="ctlword">The word was <b>' + esc(d.word) + '</b></div>' +
        hint([K('OK') + 'Continue']) + '</div>';
    },
    key: function (k) {
      if (k !== 'ok') return;
      var d = scene.data;
      G.applyControl(game, d.team, d.got);
      var shown = [];
      for (var i = 0; i < game.teams.length; i++) shown.push(game.teams[i].pos);
      if (game.winner >= 0) go('winner', { f: 0 });
      else go('board', { shown: shown, ready: true });
    },
    tap: function () { this.key('ok'); }
  };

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
      var allPlay = d.allPlay;
      var mid;
      if (allPlay) {
        var counts = [], i;
        for (i = 0; i < game.teams.length; i++) counts.push(0);
        for (i = 0; i < d.events.length; i++) counts[d.events[i]]++;
        var tl = '';
        for (i = 0; i < game.teams.length; i++) {
          tl += '<span class="tb"><span class="e" style="background:' + game.teams[i].color + '">' + ic(game.teams[i].icon) + '</span>' + esc(game.teams[i].name) + ' <b>+' + counts[i] + '</b></span>';
        }
        mid = '<div class="ap-list">' + tl + '</div>';
      } else {
        mid = '<div class="score"><span class="ar' + (d.pts > 0 ? '' : ' off') + '">' + ic('chevL') + '</span><span class="n">' + d.pts + '</span><span class="ar' + (d.pts < d.max ? '' : ' off') + '">' + ic('chevR') + '</span></div>' +
          '<div class="sqs">' + (d.pts === 1 ? 'square' : 'squares') + ' forward</div>';
      }
      return '<div class="screen result"><h1>' + ic('clock') + 'Time\'s up!</h1>' + teamBadge(t) + mid +
        (d.steal >= 0 ? '<div class="stolen">' + teamBadge(game.teams[d.steal], 'small') + 'stole <b>' + esc(d.stealWord) + '</b> and moves 1 square</div>' : '') +
        '<div class="lists"><div class="col"><h3>Got it (' + d.got.length + ')</h3>' + chips(d.got, 'ok', 170) + '</div>' +
        '<div class="col"><h3>Skipped (' + d.skipped.length + ')</h3>' + chips(d.skipped, 'no', 170) + '</div></div>' +
        hint((allPlay ? [] : [KI('chevL') + KI('chevR') + 'Change the score']).concat([K('OK') + 'Continue'])) + '</div>';
    },
    key: function (k) {
      var d = scene.data;
      if (!d.allPlay && (k === 'left' || k === 'right')) {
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
    if (!d.allPlay) {
      events = [];
      for (var i = 0; i < d.pts; i++) events.push(d.team);
      if (d.steal >= 0) events.push(d.steal);
    }
    var before = G.applyEvents(game, events);
    G.countTurn(game, d.team);
    if (game.winner < 0) G.nextTurn(game);
    // Teams that moved and now stand on a spin square get a bonus spin once the tokens have finished moving.
    var queue = [];
    for (var j = 0; j < game.teams.length; j++) {
      if (game.teams[j].pos !== before[j] && G.isSpinSquare(game, game.teams[j].pos)) queue.push(j);
    }
    go('board', { shown: before, moves: true, ready: false, bonusQueue: queue });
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
        rows += '<div class="r' + (order[i] === game.winner ? ' w' : '') + '"><span class="pl">' + ords[i] + '</span><span class="nm"><span class="e" style="background:' + t.color + '">' + ic(t.icon) + '</span>' + esc(t.name) + '</span><span>' + t.pos + ' / ' + game.track + '</span></div>';
      }
      return '<div class="screen winner"><div class="cup">' + ic('trophy') + '</div><h1>And the winner is&hellip;</h1>' + teamBadge(w, true) +
        '<div class="stand">' + rows + '</div>' +
        '<div class="btns"><div class="btn green' + (d.f === 0 ? ' focus' : '') + '" data-i="0">Play again</div>' +
        '<div class="btn' + (d.f === 1 ? ' focus' : '') + '" data-i="1">Menu</div></div>' +
        hint([KI('chevL') + KI('chevR') + 'Choose', K('OK') + 'Select']) + '</div>';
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
    phoneTick();
  }, 100);

  window.wo = {
    onBack: onBack,
    // for the tests
    _debug: function () { return { scene: scene.name, data: scene.data, game: game, cfg: cfg, overlay: overlayOpen, ts: TS }; },
    _render: render,
    onUpdate: onUpdate,
    onPhone: onPhone,
    _music: function () { return music.state(); }
  };

  render();
  musicSync();
})();
