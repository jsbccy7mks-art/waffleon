// Waffle On: the background music.
// There are no sound files. Everything is made on the spot with the browser's audio:
//   "tune"  one of four songs (a marimba tune, a funky one, a disco one and an island one), each with its own
//           instruments and drums. A different song comes back after every turn, so the game never loops one tune.
//   "turn"  a soft tick-tock beat while a team is describing words. In the last 10 seconds it builds: the beat
//           speeds up, climbs in pitch and gets busier until time is up.
//   "hush"  silence between the two (the 3-2-1 countdown)
// Plain ES5 on purpose, like the rest of the game, so older TV web views can run it.
(function (root) {
  'use strict';

  var BARS = 16;
  var TICK_SLOW = 0.6;           // seconds between ticks
  var TICK_FAST = 0.36;          // ...when the last 10 seconds start
  var TICK_END = 0.22;           // ...and in the very last second
  var AHEAD = 0.3;               // how far ahead notes are handed to the audio engine

  // Every song is 16 bars of 8 eighth notes (verse, verse again, chorus, chorus climbing and settling back).
  // Melody numbers are MIDI notes (72 = C5), 0 is a rest. Each bar has a chord: its root (MIDI) and whether it is minor.
  // "key" is the tonic's pitch class (0 = C), used by the tests to check the notes belong to the scale.
  var SONGS = [
    { id: 'marimba', name: 'Sunny marimba', bpm: 108, swing: 0.12, key: 0,
      melody: [
        [76, 0, 79, 76, 0, 74, 72, 0],
        [72, 0, 76, 72, 0, 69, 72, 0],
        [77, 0, 76, 74, 72, 0, 69, 0],
        [74, 0, 71, 74, 79, 0, 76, 74],
        [79, 0, 76, 79, 84, 0, 79, 76],
        [81, 0, 79, 76, 72, 0, 76, 0],
        [77, 77, 0, 72, 0, 77, 76, 74],
        [74, 0, 79, 0, 71, 0, 74, 0],
        [72, 0, 77, 0, 81, 0, 77, 72],
        [74, 0, 79, 0, 74, 0, 71, 0],
        [72, 0, 76, 0, 79, 76, 72, 0],
        [76, 0, 72, 0, 69, 0, 72, 76],
        [77, 0, 81, 0, 84, 0, 81, 77],
        [79, 0, 83, 0, 86, 0, 83, 79],
        [84, 0, 79, 0, 76, 0, 72, 0],
        [72, 0, 76, 0, 79, 0, 0, 0]
      ],
      chords: [
        { r: 48, m: false }, { r: 45, m: true }, { r: 41, m: false }, { r: 43, m: false },
        { r: 48, m: false }, { r: 45, m: true }, { r: 41, m: false }, { r: 43, m: false },
        { r: 41, m: false }, { r: 43, m: false }, { r: 48, m: false }, { r: 45, m: true },
        { r: 41, m: false }, { r: 43, m: false }, { r: 48, m: false }, { r: 48, m: false }
      ] },
    { id: 'funk', name: 'Funky pluck', bpm: 116, swing: 0.16, key: 7,          // G major
      melody: [
        [79, 0, 0, 76, 74, 0, 71, 0],
        [76, 0, 79, 0, 71, 0, 74, 76],
        [72, 0, 76, 0, 79, 0, 76, 72],
        [78, 0, 81, 78, 74, 0, 69, 0],
        [74, 74, 0, 79, 0, 76, 74, 0],
        [71, 0, 74, 76, 79, 0, 76, 0],
        [76, 0, 72, 76, 0, 79, 81, 0],
        [78, 0, 0, 74, 78, 0, 81, 0],
        [79, 0, 79, 0, 76, 0, 72, 0],
        [78, 0, 78, 0, 74, 0, 69, 0],
        [71, 0, 74, 0, 79, 0, 74, 71],
        [76, 0, 79, 0, 83, 0, 79, 76],
        [84, 0, 0, 79, 0, 76, 79, 0],
        [86, 0, 81, 0, 78, 0, 74, 0],
        [79, 0, 74, 0, 71, 0, 74, 0],
        [67, 0, 71, 0, 74, 0, 0, 0]
      ],
      chords: [
        { r: 43, m: false }, { r: 40, m: true }, { r: 48, m: false }, { r: 50, m: false },
        { r: 43, m: false }, { r: 40, m: true }, { r: 48, m: false }, { r: 50, m: false },
        { r: 48, m: false }, { r: 50, m: false }, { r: 43, m: false }, { r: 40, m: true },
        { r: 48, m: false }, { r: 50, m: false }, { r: 43, m: false }, { r: 43, m: false }
      ] },
    { id: 'disco', name: 'Glitter disco', bpm: 120, swing: 0.04, key: 5,        // F major
      melody: [
        [77, 0, 81, 77, 0, 72, 0, 0],
        [74, 0, 77, 74, 0, 69, 0, 74],
        [70, 0, 74, 70, 0, 77, 74, 70],
        [72, 0, 76, 0, 79, 0, 76, 72],
        [81, 0, 77, 81, 0, 84, 81, 0],
        [81, 0, 77, 74, 0, 77, 81, 0],
        [82, 0, 0, 77, 74, 0, 70, 0],
        [79, 0, 76, 72, 0, 76, 79, 0],
        [77, 0, 77, 0, 74, 0, 69, 0],
        [74, 0, 74, 0, 70, 0, 74, 77],
        [81, 0, 81, 0, 77, 0, 72, 0],
        [79, 0, 76, 0, 79, 0, 84, 0],
        [86, 0, 82, 0, 77, 0, 82, 0],
        [84, 0, 79, 0, 76, 0, 72, 0],
        [77, 0, 81, 0, 84, 0, 81, 77],
        [77, 0, 72, 0, 69, 0, 0, 0]
      ],
      chords: [
        { r: 41, m: false }, { r: 50, m: true }, { r: 46, m: false }, { r: 48, m: false },
        { r: 41, m: false }, { r: 50, m: true }, { r: 46, m: false }, { r: 48, m: false },
        { r: 50, m: true }, { r: 46, m: false }, { r: 41, m: false }, { r: 48, m: false },
        { r: 46, m: false }, { r: 48, m: false }, { r: 41, m: false }, { r: 41, m: false }
      ] },
    { id: 'island', name: 'Island breeze', bpm: 100, swing: 0.08, key: 2,        // D major
      melody: [
        [78, 0, 0, 74, 0, 78, 81, 0],
        [83, 0, 0, 81, 0, 78, 0, 74],
        [79, 0, 0, 83, 0, 79, 0, 74],
        [73, 0, 76, 0, 81, 0, 0, 76],
        [74, 0, 78, 0, 81, 0, 78, 0],
        [83, 0, 78, 0, 74, 0, 78, 0],
        [79, 0, 0, 83, 86, 0, 83, 79],
        [85, 0, 81, 0, 76, 0, 0, 0],
        [83, 0, 0, 79, 0, 74, 0, 79],
        [81, 0, 0, 76, 0, 73, 0, 76],
        [78, 0, 0, 81, 0, 78, 0, 74],
        [71, 0, 74, 0, 78, 0, 74, 71],
        [79, 0, 83, 0, 86, 0, 83, 0],
        [85, 0, 81, 0, 76, 0, 81, 0],
        [78, 0, 81, 0, 86, 0, 81, 78],
        [74, 0, 78, 0, 81, 0, 0, 0]
      ],
      chords: [
        { r: 50, m: false }, { r: 47, m: true }, { r: 43, m: false }, { r: 45, m: false },
        { r: 50, m: false }, { r: 47, m: true }, { r: 43, m: false }, { r: 45, m: false },
        { r: 43, m: false }, { r: 45, m: false }, { r: 50, m: false }, { r: 47, m: true },
        { r: 43, m: false }, { r: 45, m: false }, { r: 50, m: false }, { r: 50, m: false }
      ] }
  ];
  // Song 0 under its old names, which the tests and the page's own checks still use.
  var MELODY = SONGS[0].melody;
  var CHORDS = SONGS[0].chords;
  var BPM = SONGS[0].bpm;
  function stepLen(song) { return 60 / song.bpm / 2; }       // one eighth note, in seconds
  var STEP = stepLen(SONGS[0]);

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
  // A soft note through a low-pass filter: the basis of the warmer sounds below.
  function filtered(ctx, dest, type, freq, t, vol, attack, decay, cutoff) {
    var lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = cutoff;
    lp.connect(dest);
    osc(ctx, lp, type, freq, t, vol, attack, decay);
  }

  // --- pitched instruments
  function marimba(ctx, dest, midi, t, vol) {
    var f = mtof(midi);
    var decay = Math.max(0.25, Math.min(0.6, 0.55 - (midi - 60) * 0.004));
    osc(ctx, dest, 'sine', f, t, vol, 0.004, decay);
    osc(ctx, dest, 'sine', f * 3.9, t, vol * 0.22, 0.002, decay * 0.25);
  }
  // Electric piano: a round sine with a bell-like tap at the start.
  function epiano(ctx, dest, midi, t, vol) {
    var f = mtof(midi);
    osc(ctx, dest, 'sine', f, t, vol, 0.005, 0.5);
    osc(ctx, dest, 'sine', f * 2, t, vol * 0.3, 0.004, 0.3);
    osc(ctx, dest, 'sine', f * 7, t, vol * 0.07, 0.002, 0.07);
  }
  // Vibraphone: a long, shimmering ring.
  function vibes(ctx, dest, midi, t, vol) {
    var f = mtof(midi);
    osc(ctx, dest, 'sine', f, t, vol, 0.004, 0.75);
    osc(ctx, dest, 'sine', f * 4, t, vol * 0.1, 0.003, 0.35);
    osc(ctx, dest, 'sine', f * 1.003, t, vol * 0.5, 0.004, 0.6);          // a hair out of tune, for the shimmer
  }
  // Steel drum: a warm ping with a little glide up into the note.
  function steel(ctx, dest, midi, t, vol) {
    var f = mtof(midi);
    var o = ctx.createOscillator();
    var g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(f * 0.97, t);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.03);
    envelope(g, t, vol, 0.004, 0.5);
    o.connect(g);
    g.connect(dest);
    o.start(t);
    o.stop(t + 0.6);
    osc(ctx, dest, 'sine', f * 2.01, t, vol * 0.45, 0.003, 0.3);
    osc(ctx, dest, 'triangle', f * 3, t, vol * 0.12, 0.003, 0.15);
  }
  // Guitar-ish strum note: a plucked triangle with the brightness dying away.
  function pluck(ctx, dest, midi, t, vol) {
    filtered(ctx, dest, 'triangle', mtof(midi), t, vol, 0.003, 0.28, 2400);
  }
  // A soft pad: two slightly detuned saw waves per note behind a low-pass filter, swelling in and fading out.
  function pad(ctx, dest, notes, t, dur, vol) {
    var lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1100;
    lp.Q.value = 0.4;
    var g = ctx.createGain();
    var att = Math.min(0.25, dur / 3);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + att);
    g.gain.setValueAtTime(vol, t + dur - 0.2);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    lp.connect(g);
    g.connect(dest);
    for (var i = 0; i < notes.length; i++) {
      var f = mtof(notes[i]);
      for (var k = 0; k < 2; k++) {
        var o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(f * (k ? 1.004 : 0.996), t);
        o.connect(lp);
        o.start(t);
        o.stop(t + dur + 0.05);
      }
    }
  }
  // --- bass
  function bass(ctx, dest, midi, t, vol) {
    var f = mtof(midi);
    var lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 900;
    lp.connect(dest);
    osc(ctx, lp, 'triangle', f, t, vol, 0.006, 0.24);
    osc(ctx, lp, 'sine', f * 2, t, vol * 0.35, 0.006, 0.16);   // a little octave on top so small TV speakers can hear it
  }
  // A funky plucked bass: a saw wave whose brightness snaps shut.
  function pluckBass(ctx, dest, midi, t, vol, len) {
    var f = mtof(midi);
    var lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1500, t);
    lp.frequency.exponentialRampToValueAtTime(260, t + 0.12);
    lp.connect(dest);
    osc(ctx, lp, 'sawtooth', f, t, vol, 0.004, len || 0.2);
    osc(ctx, dest, 'sine', f, t, vol * 0.6, 0.004, (len || 0.2) * 0.9);
  }
  // --- drums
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
  function clap(ctx, dest, noise, t, vol) { burst(ctx, dest, noise, t, vol, 'bandpass', 2200, 0.07); }
  function hat(ctx, dest, noise, t, vol, open) { burst(ctx, dest, noise, t, vol, 'highpass', open ? 7000 : 8500, open ? 0.1 : 0.035); }

  // ------------------------------------------------------------------ the arrangements
  // Every style plays one eighth note of its song: c = the bar's chord, m = the melody note (0 = rest),
  // i = which eighth of the bar (0 to 7), bar = which bar of the 16, t = when.
  function chordNotes(c, base) {                      // the chord's three notes, with the root at or above "base"
    var r = c.r;
    while (r < base) r += 12;
    return [r, r + (c.m ? 3 : 4), r + 7];
  }
  var STYLES = {
    // sunny marimba: bouncy tune, walking bass, clap, off-beat chord stabs and a shaker
    marimba: function (ctx, dest, noise, c, m, i, bar, t, len) {
      if (m) marimba(ctx, dest, m, t, 0.2);
      if (i === 0 || i === 4) { bass(ctx, dest, c.r, t, 0.3); kick(ctx, dest, t, 0.2); }
      if (i === 2 || i === 6) {
        bass(ctx, dest, c.r + 7, t, 0.22);
        clap(ctx, dest, noise, t, 0.07);                                // a soft clap on beats 2 and 4
      }
      if (i === 3 || i === 7) {                                           // short chord stabs on the off-beats
        var top = c.r + 12 >= 57 ? c.r + 12 : c.r + 24;
        var third = c.m ? 3 : 4;
        marimba(ctx, dest, top, t, 0.07);
        marimba(ctx, dest, top + third, t, 0.07);
        marimba(ctx, dest, top + 7, t, 0.07);
      }
      if (i % 2 === 1) hat(ctx, dest, noise, t, 0.035, false);            // shaker
      if (i === 0 && bar % 2 === 0) pad(ctx, dest, chordNotes(c, 55), t, len * 16, 0.018);   // a quiet pad under every other bar
    },
    // funky pluck: electric piano, snappy bass, a snare on 2 and 4, busy hats
    funk: function (ctx, dest, noise, c, m, i, bar, t, len) {
      if (m) epiano(ctx, dest, m, t, 0.17);
      if (i === 0) pad(ctx, dest, chordNotes(c, 55), t, len * 8, 0.03);
      if (i === 0 || i === 3 || i === 6) pluckBass(ctx, dest, c.r, t, 0.2, 0.2);
      if (i === 5) pluckBass(ctx, dest, c.r + 7, t, 0.17, 0.14);
      if (i === 0 || i === 3 || i === 5) kick(ctx, dest, t, i === 0 ? 0.22 : 0.15);
      if (i === 2 || i === 6) clap(ctx, dest, noise, t, 0.1);
      hat(ctx, dest, noise, t, i % 2 ? 0.05 : 0.025, i === 7);
      if (i === 1 || i === 5) {                                           // comping stabs
        var cn = chordNotes(c, 60);
        epiano(ctx, dest, cn[0], t, 0.05);
        epiano(ctx, dest, cn[1], t, 0.05);
        epiano(ctx, dest, cn[2], t, 0.05);
      }
    },
    // glitter disco: four on the floor, pumping octave bass, open hats, strings and vibes
    disco: function (ctx, dest, noise, c, m, i, bar, t, len) {
      if (m) vibes(ctx, dest, m, t, 0.17);
      if (i === 0) pad(ctx, dest, chordNotes(c, 57), t, len * 8, 0.04);
      if (i % 2 === 0) kick(ctx, dest, t, 0.21);
      if (i === 2 || i === 6) clap(ctx, dest, noise, t, 0.09);
      hat(ctx, dest, noise, t, i % 2 ? 0.06 : 0.02, i % 2 === 1);
      bass(ctx, dest, c.r + (i % 2 ? 12 : 0), t, i % 2 ? 0.13 : 0.22);
      if (i === 3 || i === 7) {                                           // little string-ish stabs
        var cn = chordNotes(c, 64);
        pluck(ctx, dest, cn[1], t, 0.05);
        pluck(ctx, dest, cn[2], t, 0.05);
      }
    },
    // island breeze: steel drum, a bossa bass, clave clicks, a soft shaker and a warm pad
    island: function (ctx, dest, noise, c, m, i, bar, t, len) {
      if (m) steel(ctx, dest, m, t, 0.18);
      if (i === 0) pad(ctx, dest, chordNotes(c, 55), t, len * 8, 0.032);
      if (i === 0 || i === 4) kick(ctx, dest, t, 0.15);
      if (i === 0 || i === 4) bass(ctx, dest, c.r, t, 0.26);
      if (i === 3 || i === 7) bass(ctx, dest, c.r + 7, t, 0.2);
      var clave = bar % 2 === 0 ? (i === 0 || i === 3 || i === 6) : (i === 2 || i === 4);   // a 3-2 pattern over two bars
      if (clave) woodblock(ctx, dest, t, 1900, 0.06);
      if (i % 2 === 1 || i === 4) hat(ctx, dest, noise, t, 0.03, false);
      if (i === 2 || i === 5) {                                           // soft guitar strums
        var cn = chordNotes(c, 60);
        pluck(ctx, dest, cn[0], t, 0.06);
        pluck(ctx, dest, cn[1], t + 0.012, 0.06);
        pluck(ctx, dest, cn[2], t + 0.024, 0.06);
      }
    }
  };

  function tuneStep(ctx, dest, noise, song, step, t0) {
    var bar = Math.floor(step / 8) % BARS;
    var i = step % 8;
    var len = stepLen(song);
    var t = t0 + (i % 2 ? song.swing * len : 0);
    (STYLES[song.id] || STYLES.marimba)(ctx, dest, noise, song.chords[bar], song.melody[bar][i], i, bar, t, len);
  }

  // The tick-tock while a team describes. "k" (0 to 1) is how far the last-10-seconds build-up has got.
  var RISE = [72, 74, 76, 79, 81, 84, 86, 88];       // the pitches the build-up climbs through
  function tickGap(k) { return TICK_FAST - (TICK_FAST - TICK_END) * k; }
  function tickStep(ctx, dest, noise, step, t, urgent, k) {
    k = urgent ? Math.max(0, Math.min(1, k || 0)) : 0;
    woodblock(ctx, dest, t, step % 2 === 0 ? 1320 : 990, urgent ? 0.2 : 0.12);
    if (step % 4 === 0 || urgent) kick(ctx, dest, t, urgent ? 0.2 + 0.05 * k : 0.14);
    if (!urgent) return;
    hat(ctx, dest, noise, t, 0.03 + 0.05 * k, false);
    // a bright note that climbs a step each tick, getting louder, so it feels like time is closing in
    var idx = Math.min(RISE.length - 1, Math.floor(k * RISE.length));
    osc(ctx, dest, 'sine', mtof(RISE[idx]), t, 0.04 + 0.08 * k, 0.003, 0.09);
    if (k > 0.55) osc(ctx, dest, 'sine', mtof(RISE[idx] - 5), t, 0.03 + 0.05 * k, 0.003, 0.09);
    if (k > 0.8 && step % 2 === 0) burst(ctx, dest, noise, t, 0.045, 'bandpass', 3000, 0.1);   // a snare roll at the very end
  }

  // For tests: hands a stretch of music to any audio context (including an offline one) in one go.
  function scheduleTune(ctx, dest, start, steps, songIndex) {
    var noise = noiseFor(ctx);
    var song = SONGS[songIndex || 0];
    for (var s = 0; s < steps; s++) tuneStep(ctx, dest, noise, song, s, start + s * stepLen(song));
  }
  function scheduleTicks(ctx, dest, start, count, urgent) {
    var noise = noiseFor(ctx), t = start;
    for (var s = 0; s < count; s++) {
      var k = urgent ? s / Math.max(1, count - 1) : 0;
      tickStep(ctx, dest, noise, s, t, urgent, k);
      t += urgent ? tickGap(k) : TICK_SLOW;
    }
  }

  // ------------------------------------------------------------------ the player
  // getCtx() gives the page's audio context (or null when there is none).
  // hooks.ticking() says whether the timer is running right now; hooks.urgent() whether the last 10 seconds have started;
  // hooks.left() how many seconds are left (for the build-up).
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
    this.echo = null;
    this.noise = null;
    this.song = 0;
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
    // a soft echo behind the songs, timed to a dotted eighth note: it makes the sound roomier and warmer
    if (ctx.createDelay && ctx.createBiquadFilter) {
      this.echo = ctx.createDelay(1);
      var lp = ctx.createBiquadFilter();
      var fb = ctx.createGain();
      var wet = ctx.createGain();
      lp.type = 'lowpass';
      lp.frequency.value = 2200;
      fb.gain.value = 0.3;
      wet.gain.value = 0.22;
      this.echo.delayTime.value = stepLen(SONGS[this.song]) * 1.5;
      this.tuneGain.connect(this.echo);
      this.echo.connect(lp);
      lp.connect(fb);
      fb.connect(this.echo);
      lp.connect(wet);
      wet.connect(this.out);
    }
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
  // Moves on to the next song, starting it from its first bar.
  Player.prototype._nextSong = function () {
    this.song = (this.song + 1) % SONGS.length;
    this.tuneStep = 0;
    this.tuneTime = 0;
    if (this.echo) {
      try { this.echo.delayTime.value = stepLen(SONGS[this.song]) * 1.5; } catch (e) { /* the echo just stays as it was */ }
    }
  };
  Player.prototype.setMode = function (mode) {
    if (mode !== 'tune' && mode !== 'turn' && mode !== 'hush') return;
    if (mode === this.mode) return;
    if (mode === 'tune') {
      if (this.mode === 'turn') this._nextSong();            // a round just finished: a different song comes back
      else this.tuneStep = Math.ceil(this.tuneStep / 8) * 8;   // come back in at the start of a bar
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
        var song = SONGS[this.song], len = stepLen(song);
        if (this.tuneTime < now) this.tuneTime = now + 0.06;
        while (this.tuneTime < now + AHEAD) {
          tuneStep(ctx, this.tuneGain, this.noise, song, this.tuneStep, this.tuneTime);
          this.tuneStep++;
          this.steps++;
          this.tuneTime += len;
        }
      } else if (this.mode === 'turn') {
        if (this.hooks.ticking && !this.hooks.ticking()) { this.tickTime = 0; return; }
        var urgent = !!(this.hooks.urgent && this.hooks.urgent());
        var k = 0;
        if (urgent) {
          var left = this.hooks.left ? this.hooks.left() : 5;
          k = Math.max(0, Math.min(1, 1 - left / 10));
        }
        if (this.tickTime < now) this.tickTime = now + 0.05;
        while (this.tickTime < now + AHEAD) {
          tickStep(ctx, this.tickGain, this.noise, this.tickStep, this.tickTime, urgent, k);
          this.tickStep++;
          this.ticks++;
          this.tickTime += urgent ? tickGap(k) : TICK_SLOW;
        }
      }
    } catch (e) { /* music is a nice extra: a hiccup must never stop the game */ }
  };
  Player.prototype.state = function () {
    return { mode: this.mode, enabled: this.enabled, steps: this.steps, ticks: this.ticks, song: this.song, ctx: this.ctx ? this.ctx.state : 'none' };
  };

  var api = {
    create: function (getCtx, hooks) { return new Player(getCtx, hooks); },
    scheduleTune: scheduleTune,
    scheduleTicks: scheduleTicks,
    SONGS: SONGS, stepLen: stepLen, tickGap: tickGap,
    MELODY: MELODY, CHORDS: CHORDS, STEP: STEP, BARS: BARS, BPM: BPM,
    TICK_SLOW: TICK_SLOW, TICK_FAST: TICK_FAST, TICK_END: TICK_END
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.WaffleMusic = api;
})(typeof window !== 'undefined' ? window : this);
