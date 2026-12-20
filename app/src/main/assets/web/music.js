// Waffle On: the background music.
// There are no sound files. Everything is made on the spot with the browser's audio:
//   "tune"  a bouncy marimba tune with a bass line and light percussion (menus, board, results)
//   "turn"  a soft tick-tock beat while a team is describing words, quicker in the last 10 seconds
//   "hush"  silence between the two (the 3-2-1 countdown)
// Plain ES5 on purpose, like the rest of the game, so older TV web views can run it.
(function (root) {
  'use strict';

  var BPM = 108;
  var STEP = 60 / BPM / 2;       // one eighth note, in seconds
  var SWING = 0.12;              // every second eighth note lands a little late, which makes it bounce
  var BARS = 16;
  var TICK_SLOW = 0.6;           // seconds between ticks
  var TICK_FAST = 0.36;          // ...in the last 10 seconds
  var AHEAD = 0.3;               // how far ahead notes are handed to the audio engine

  // The tune: 16 bars of 8 eighth notes. Numbers are MIDI notes (72 = C5), 0 is a rest.
  var MELODY = [
    // A: C, Am, F, G
    [76, 0, 79, 76, 0, 74, 72, 0],
    [72, 0, 76, 72, 0, 69, 72, 0],
    [77, 0, 76, 74, 72, 0, 69, 0],
    [74, 0, 71, 74, 79, 0, 76, 74],
    // A again with a few more notes
    [79, 0, 76, 79, 84, 0, 79, 76],
    [81, 0, 79, 76, 72, 0, 76, 0],
    [77, 77, 0, 72, 0, 77, 76, 74],
    [74, 0, 79, 0, 71, 0, 74, 0],
    // B: F, G, C, Am
    [72, 0, 77, 0, 81, 0, 77, 72],
    [74, 0, 79, 0, 74, 0, 71, 0],
    [72, 0, 76, 0, 79, 76, 72, 0],
    [76, 0, 72, 0, 69, 0, 72, 76],
    // B again, climbing up and then settling back to the start
    [77, 0, 81, 0, 84, 0, 81, 77],
    [79, 0, 83, 0, 86, 0, 83, 79],
    [84, 0, 79, 0, 76, 0, 72, 0],
    [72, 0, 76, 0, 79, 0, 0, 0]
  ];
  // The chord under each bar: its root note (MIDI) and whether it is minor.
  var CHORDS = [
    { r: 48, m: false }, { r: 45, m: true }, { r: 41, m: false }, { r: 43, m: false },
    { r: 48, m: false }, { r: 45, m: true }, { r: 41, m: false }, { r: 43, m: false },
    { r: 41, m: false }, { r: 43, m: false }, { r: 48, m: false }, { r: 45, m: true },
    { r: 41, m: false }, { r: 43, m: false }, { r: 48, m: false }, { r: 48, m: false }
  ];

  // ------------------------------------------------------------------ the instruments
  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function envelope(g, t, peak, attack, decay) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }
  function osc(ctx, dest, type, freq, t, vol, attack, decay) {
    var o = ctx.createOscillator();
    var g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    envelope(g, t, vol, attack, decay);
    o.connect(g);
    g.connect(dest);
    o.start(t);
    o.stop(t + attack + decay + 0.05);
  }
  // A few seconds of noise, made the same way every time, for the shaker and the clap.
  function noiseFor(ctx) {
    var n = Math.floor(ctx.sampleRate * 0.5);
    var buf = ctx.createBuffer(1, n, ctx.sampleRate);
    var data = buf.getChannelData(0);
    var seed = 12345;
    for (var i = 0; i < n; i++) {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      data[i] = seed / 1073741824 - 1;
    }
    return buf;
  }
  function burst(ctx, dest, buf, t, vol, filterType, freq, decay) {
    var s = ctx.createBufferSource();
    var f = ctx.createBiquadFilter();
    var g = ctx.createGain();
    s.buffer = buf;
    f.type = filterType;
    f.frequency.value = freq;
    envelope(g, t, vol, 0.002, decay);
    s.connect(f);
    f.connect(g);
    g.connect(dest);
    s.start(t);
    s.stop(t + decay + 0.05);
  }
  function marimba(ctx, dest, midi, t, vol) {
    var f = mtof(midi);
    var decay = Math.max(0.25, Math.min(0.6, 0.55 - (midi - 60) * 0.004));
    osc(ctx, dest, 'sine', f, t, vol, 0.004, decay);
    osc(ctx, dest, 'sine', f * 3.9, t, vol * 0.22, 0.002, decay * 0.25);
  }
  function bass(ctx, dest, midi, t, vol) {
    var f = mtof(midi);
    var lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 900;
    lp.connect(dest);
    osc(ctx, lp, 'triangle', f, t, vol, 0.006, 0.24);
    osc(ctx, lp, 'sine', f * 2, t, vol * 0.35, 0.006, 0.16);   // a little octave on top so small TV speakers can hear it
  }
  function kick(ctx, dest, t, vol) {
    var o = ctx.createOscillator();
    var g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(140, t);
    o.frequency.exponentialRampToValueAtTime(48, t + 0.12);
    envelope(g, t, vol, 0.004, 0.16);
    o.connect(g);
    g.connect(dest);
    o.start(t);
    o.stop(t + 0.25);
  }
  function woodblock(ctx, dest, t, freq, vol) {
    osc(ctx, dest, 'sine', freq, t, vol, 0.002, 0.07);
    osc(ctx, dest, 'triangle', freq * 2.4, t, vol * 0.4, 0.001, 0.03);
  }

  // ------------------------------------------------------------------ one step of each kind of music
  function tuneStep(ctx, dest, noise, step, t0) {
    var bar = Math.floor(step / 8) % BARS;
    var i = step % 8;
    var t = t0 + (i % 2 ? SWING * STEP : 0);
    var chord = CHORDS[bar];
    var m = MELODY[bar][i];
    if (m) marimba(ctx, dest, m, t, 0.2);
    if (i === 0 || i === 4) { bass(ctx, dest, chord.r, t, 0.3); kick(ctx, dest, t, 0.2); }
    if (i === 2 || i === 6) {
      bass(ctx, dest, chord.r + 7, t, 0.22);
      burst(ctx, dest, noise, t, 0.07, 'bandpass', 2200, 0.07);        // a soft clap on beats 2 and 4
    }
    if (i === 3 || i === 7) {                                           // short chord stabs on the off-beats
      var top = chord.r + 12 >= 57 ? chord.r + 12 : chord.r + 24;
      var third = chord.m ? 3 : 4;
      marimba(ctx, dest, top, t, 0.07);
      marimba(ctx, dest, top + third, t, 0.07);
      marimba(ctx, dest, top + 7, t, 0.07);
    }
    if (i % 2 === 1) burst(ctx, dest, noise, t, 0.035, 'highpass', 8000, 0.04);   // shaker
  }
  function tickStep(ctx, dest, noise, step, t, urgent) {
    woodblock(ctx, dest, t, step % 2 === 0 ? 1320 : 990, urgent ? 0.2 : 0.12);
    if (step % 4 === 0 || urgent) kick(ctx, dest, t, urgent ? 0.22 : 0.14);
    if (urgent) burst(ctx, dest, noise, t, 0.04, 'highpass', 7000, 0.04);
  }

  // For tests: hands a stretch of music to any audio context (including an offline one) in one go.
  function scheduleTune(ctx, dest, start, steps) {
    var noise = noiseFor(ctx);
    for (var s = 0; s < steps; s++) tuneStep(ctx, dest, noise, s, start + s * STEP);
  }
  function scheduleTicks(ctx, dest, start, count, urgent) {
    var noise = noiseFor(ctx);
    for (var s = 0; s < count; s++) tickStep(ctx, dest, noise, s, start + s * (urgent ? TICK_FAST : TICK_SLOW), urgent);
  }

  // ------------------------------------------------------------------ the player
  // getCtx() gives the page's audio context (or null when there is none).
  // hooks.ticking() says whether the timer is running right now; hooks.urgent() whether the last 10 seconds have started.
  function Player(getCtx, hooks) {
    this.getCtx = getCtx;
    this.hooks = hooks || {};
    this.mode = 'tune';
    this.enabled = false;
    this.ctx = null;
    this.timer = null;
    this.out = null;
    this.tuneGain = null;
    this.tickGain = null;
    this.noise = null;
    this.tuneStep = 0;
    this.tuneTime = 0;
    this.tickStep = 0;
    this.tickTime = 0;
    this.steps = 0;
    this.ticks = 0;
  }
  Player.prototype._build = function () {
    var ctx = this.ctx;
    this.out = ctx.createGain();
    this.out.gain.value = 0;
    this.tuneGain = ctx.createGain();
    this.tickGain = ctx.createGain();
    this.tuneGain.gain.value = 0;
    this.tickGain.gain.value = 0;
    this.tuneGain.connect(this.out);
    this.tickGain.connect(this.out);
    if (ctx.createDynamicsCompressor) {
      var c = ctx.createDynamicsCompressor();
      this.out.connect(c);
      c.connect(ctx.destination);
    } else {
      this.out.connect(ctx.destination);
    }
    this.noise = noiseFor(ctx);
  };
  Player.prototype._fade = function (gain, target) {
    var ctx = this.ctx;
    try {
      gain.gain.cancelScheduledValues(ctx.currentTime);
      gain.gain.setTargetAtTime(target, ctx.currentTime, 0.12);
    } catch (e) { gain.gain.value = target; }
  };
  Player.prototype._applyMode = function () {
    if (!this.ctx || !this.tuneGain) return;
    this._fade(this.tuneGain, this.mode === 'tune' ? 0.6 : 0);
    this._fade(this.tickGain, this.mode === 'turn' ? 0.8 : 0);
  };
  Player.prototype.setMode = function (mode) {
    if (mode !== 'tune' && mode !== 'turn' && mode !== 'hush') return;
    if (mode === this.mode) return;
    if (mode === 'tune') {
      this.tuneStep = Math.ceil(this.tuneStep / 8) * 8;   // come back in at the start of a bar
      this.tuneTime = 0;
    }
    if (mode === 'turn') { this.tickStep = 0; this.tickTime = 0; }
    this.mode = mode;
    this._applyMode();
  };
  Player.prototype.setEnabled = function (on) {
    var self = this;
    on = !!on;
    if (on === this.enabled) return;
    if (on) {
      this.ctx = this.getCtx();
      if (!this.ctx) return;               // no audio on this device: no music, and that is fine
      if (!this.out) this._build();
      this.enabled = true;
      this.tuneTime = 0;
      this.tickTime = 0;
      this._fade(this.out, 1);
      this._applyMode();
      if (!this.timer) this.timer = setInterval(function () { self.pump(); }, 40);
      this.pump();
    } else {
      this.enabled = false;
      if (this.timer) { clearInterval(this.timer); this.timer = null; }
      if (this.out) this._fade(this.out, 0);
    }
  };
  // Hands the next few notes to the audio engine. Runs every 40 ms while music is on.
  Player.prototype.pump = function () {
    var ctx = this.ctx;
    if (!this.enabled || !ctx) return;
    try {
      if (ctx.state === 'suspended' && ctx.resume) ctx.resume();
      var now = ctx.currentTime;
      if (this.mode === 'tune') {
        if (this.tuneTime < now) this.tuneTime = now + 0.06;
        while (this.tuneTime < now + AHEAD) {
          tuneStep(ctx, this.tuneGain, this.noise, this.tuneStep, this.tuneTime);
          this.tuneStep++;
          this.steps++;
          this.tuneTime += STEP;
        }
      } else if (this.mode === 'turn') {
        if (this.hooks.ticking && !this.hooks.ticking()) { this.tickTime = 0; return; }
        var urgent = !!(this.hooks.urgent && this.hooks.urgent());
        if (this.tickTime < now) this.tickTime = now + 0.05;
        while (this.tickTime < now + AHEAD) {
          tickStep(ctx, this.tickGain, this.noise, this.tickStep, this.tickTime, urgent);
          this.tickStep++;
          this.ticks++;
          this.tickTime += urgent ? TICK_FAST : TICK_SLOW;
        }
      }
    } catch (e) { /* music is a nice extra: a hiccup must never stop the game */ }
  };
  Player.prototype.state = function () {
    return { mode: this.mode, enabled: this.enabled, steps: this.steps, ticks: this.ticks, ctx: this.ctx ? this.ctx.state : 'none' };
  };

  var api = {
    create: function (getCtx, hooks) { return new Player(getCtx, hooks); },
    scheduleTune: scheduleTune,
    scheduleTicks: scheduleTicks,
    MELODY: MELODY, CHORDS: CHORDS, STEP: STEP, BARS: BARS, BPM: BPM,
    TICK_SLOW: TICK_SLOW, TICK_FAST: TICK_FAST
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.WaffleMusic = api;
})(typeof window !== 'undefined' ? window : this);
