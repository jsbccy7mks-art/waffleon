// End-to-end test: plays the real game in a real (headless) Chrome at TV size, using the arrow keys, OK and BACK
// just like the remote does. It checks the rules AND that every screen fits on the TV (nothing cut off or overlapping).
//
//   node tests/e2e.js              (screenshots go to /tmp/shots, or set SHOTS=folder)
//   CHROME=/path/to/chrome node tests/e2e.js
//
// Needs the Playwright module and a Chrome. Not run by the build; the build runs tests/game.test.js.
const path = require('path');
const fs = require('fs');
let pw;
try { pw = require('playwright'); } catch (e) { pw = require('/opt/node22/lib/node_modules/playwright'); }

const WEB = path.join(__dirname, '..', 'app', 'src', 'main', 'assets', 'web');
const URL = 'file://' + path.join(WEB, 'index.html') + '?ts=0.05';
const SHOTS = process.env.SHOTS || '/tmp/shots';
const RAW = require(path.join(WEB, 'words.js'));
fs.mkdirSync(SHOTS, { recursive: true });

let failures = 0;
function ok(cond, name) { console.log((cond ? 'PASS ' : 'FAIL ') + name); if (!cond) { failures++; process.exitCode = 1; } }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function until(fn, what, ms = 8000) {
  const t0 = Date.now();
  for (;;) {
    let v;
    try { v = await fn(); } catch (e) { v = false; }
    if (v) return v;
    if (Date.now() - t0 > ms) throw new Error('timed out waiting for ' + what);
    await sleep(30);
  }
}

async function open(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  // lets a test decide what "random" gives (null = really random)
  await page.addInitScript(() => {
    window.__rnd = null;
    const orig = Math.random;
    Math.random = () => (window.__rnd !== null ? window.__rnd : orig());
  });
  await page.goto(URL);
  await until(() => page.evaluate(() => !!window.wo), 'page ready');
  page.errors = errors;
  return page;
}

const dbg = (page) => page.evaluate(() => {
  const d = window.wo._debug();
  return { scene: d.scene, overlay: d.overlay, data: JSON.parse(JSON.stringify(d.data)), game: d.game && JSON.parse(JSON.stringify(d.game)), cfg: d.cfg };
});
const press = async (page, key) => { await page.keyboard.press(key); await sleep(20); };
const rnd = (page, v) => page.evaluate((x) => { window.__rnd = x; }, v);
// make the next wheel spin land on a category by its id (the wheel's order depends on the categories in play)
const rndFor = (page, id) => page.evaluate((c) => {
  const cats = window.wo._debug().cfg.cats === 'classic' ? ['object', 'world', 'action', 'nature', 'person', 'random'] : ['object', 'world', 'food', 'action', 'nature', 'person', 'sport', 'random', 'telly'];
  window.__rnd = (cats.indexOf(c) + 0.5) / cats.length;
  return cats.indexOf(c);
}, id);
// the plain game (no extra rules), so the basic flows below stay simple; extras are tested separately
const plain = (page, extra) => page.evaluate((x) => {
  const c = window.wo._debug().cfg;
  c.spin = false; c.control = false; c.steal = false; c.players = 0; c.cats = 'all'; c.pick = 'wheel';
  Object.keys(x || {}).forEach((k) => { c[k] = x[k]; });
}, extra || null);
const spinWheel = async (page) => {
  await press(page, 'Enter'); await waitScene(page, 'spin'); await press(page, 'Enter');
  await until(async () => (await dbg(page)).data.phase === 'landed', 'wheel to stop');
};
// waits for the screen's little entrance animations (about 0.5 s) to finish so the picture shows the real look
const shot = async (page, name) => { await sleep(550); await page.screenshot({ path: path.join(SHOTS, name + '.png') }); };
const scene = async (page) => (await dbg(page)).scene;
const waitScene = (page, name, ms) => until(async () => (await scene(page)) === name, 'scene ' + name, ms);

// Anything cut off by the edge of the screen, or text sitting on top of the hint line at the bottom?
async function layout(page, label) {
  const problems = await page.evaluate(() => {
    const out = [];
    const W = innerWidth, H = innerHeight;
    const name = (el) => el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ').join('.') : '') + ' "' + (el.textContent || '').slice(0, 24) + '"';
    const hint = document.querySelector('#app .hint');
    const hr = hint ? hint.getBoundingClientRect() : null;
    document.querySelectorAll('#app *').forEach((el) => {
      if (el.closest('.waffle') || el.closest('svg')) return;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') return;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      if (r.left < -14 || r.top < -14 || r.right > W + 14 || r.bottom > H + 14) out.push('off screen: ' + name(el));
      if (hr && !el.closest('.hint')) {
        const hasText = Array.prototype.some.call(el.childNodes, (n) => n.nodeType === 3 && n.textContent.trim());
        if (hasText) {
          const ox = Math.min(r.right, hr.right) - Math.max(r.left, hr.left);
          const oy = Math.min(r.bottom, hr.bottom) - Math.max(r.top, hr.top);
          if (ox > 4 && oy > 4) out.push('covers the hint line: ' + name(el));
        }
      }
      if (el.scrollWidth > el.clientWidth + 4 && cs.overflow === 'visible' && el.children.length === 0 && cs.whiteSpace === 'nowrap') out.push('text too wide: ' + name(el));
    });
    return out;
  });
  ok(problems.length === 0, 'layout fits on screen: ' + label + (problems.length ? '  -> ' + problems.slice(0, 4).join(' | ') : ''));
}

async function startFromMenu(page) {
  // menu -> Play -> setup (focus is already on "Let's go!") -> board
  await press(page, 'Enter');
  await waitScene(page, 'setup');
  await press(page, 'Enter');
  await waitScene(page, 'board');
}

// Which wedge label is closest to the pointer at the top of the wheel?
const labelUnderPointer = (page) => page.evaluate(() => {
  const box = document.querySelector('.wheelbox').getBoundingClientRect();
  const px = box.left + box.width / 2, py = box.top + box.height * 0.06;
  let best = -1, bd = 1e9;
  document.querySelectorAll('.wl').forEach((el) => {
    const r = el.getBoundingClientRect();
    const d = Math.hypot(r.left + r.width / 2 - px, r.top + r.height / 2 - py);
    if (d < bd) { bd = d; best = parseInt(el.getAttribute('data-c'), 10); }
  });
  return best;
});

(async () => {
  const browser = await pw.chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/google-chrome',
    args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required']
  });

  // ================================================================ menu, how to play, setup
  {
    const page = await open(browser);
    ok((await scene(page)) === 'menu', 'starts on the menu');
    await shot(page, '01-menu'); await layout(page, 'menu');
    await press(page, 'ArrowDown'); await press(page, 'Enter');
    ok((await scene(page)) === 'how', 'How to play opens');
    await shot(page, '02-how'); await layout(page, 'how to play');
    await press(page, 'Escape');
    ok((await scene(page)) === 'menu', 'BACK from How to play returns to the menu');
    await press(page, 'ArrowUp'); await press(page, 'Enter');
    ok((await scene(page)) === 'setup' && (await dbg(page)).data.f === 5, 'Play opens setup with "Let\'s go" focused');
    await shot(page, '03-setup'); await layout(page, 'setup');
    // change settings with the arrow keys
    await press(page, 'ArrowUp'); await press(page, 'ArrowUp');   // past "More options" to the Sound row
    await press(page, 'ArrowRight');                    // effects only
    const mid = await dbg(page);
    ok(mid.cfg.sound === true && mid.cfg.music === false, 'Sound row: second choice is effects only');
    await press(page, 'ArrowRight');                    // everything off
    await press(page, 'ArrowUp'); await press(page, 'ArrowRight'); // timer 90
    await press(page, 'ArrowUp'); await press(page, 'ArrowLeft');  // board 20
    await press(page, 'ArrowUp'); await press(page, 'ArrowRight'); await press(page, 'ArrowRight'); // 4 teams
    let d = await dbg(page);
    ok(d.cfg.teams === 4 && d.cfg.track === 20 && d.cfg.secs === 90 && d.cfg.sound === false && d.cfg.music === false, 'arrow keys change every setting');
    await shot(page, '04-setup-4-teams'); await layout(page, 'setup with 4 teams');
    await press(page, 'ArrowLeft'); await press(page, 'ArrowLeft'); await press(page, 'ArrowLeft'); // wraps round
    d = await dbg(page);
    ok(d.cfg.teams >= 2 && d.cfg.teams <= 4, 'teams stays between 2 and 4 when wrapping');
    // settings are remembered after a reload
    await page.reload();
    await until(() => page.evaluate(() => !!window.wo), 'reload');
    d = await dbg(page);
    ok(d.cfg.track === 20 && d.cfg.secs === 90 && d.cfg.sound === false, 'settings are remembered after a restart');
    await press(page, 'Escape');
    ok((await scene(page)) === 'menu', 'BACK from setup returns to the menu');
    ok((await page.evaluate(() => window.wo.onBack())) === false, 'BACK on the menu is not handled, so the app closes');
    await page.click('.mbtn.go');
    ok((await scene(page)) === 'setup', 'clicking or tapping Play works too');
    ok(page.errors.length === 0, 'no errors in menus: ' + page.errors.join('; '));
    await page.context().close();
  }

  // ================================================================ a normal turn, start to finish
  {
    const page = await open(browser);
    await plain(page);
    await startFromMenu(page);
    let d = await dbg(page);
    ok(d.game.teams.length === 2 && d.game.track === 30 && d.game.secs === 60, 'default game: 2 teams, 30 squares, 60 seconds');
    ok(d.game.cats.length === 9, 'the wheel has all nine categories');
    await shot(page, '05-board-start'); await layout(page, 'board at the start');

    await rnd(page, 0.05);                      // the wheel will pick wedge 0 (Object)
    await press(page, 'Enter');
    await waitScene(page, 'spin');
    await shot(page, '06-spin-ready'); await layout(page, 'spin screen');
    await press(page, 'Enter');                 // spin
    await until(async () => (await dbg(page)).data.phase === 'landed', 'wheel to stop');
    d = await dbg(page);
    ok(d.data.cat === 0, 'wheel picks the category it was told to');
    ok((await labelUnderPointer(page)) === 0, 'the wedge under the pointer matches the chosen category');
    await shot(page, '07-spin-landed'); await layout(page, 'spin result');

    await press(page, 'Enter');
    await waitScene(page, 'cover');
    await shot(page, '08-cover'); await layout(page, 'pass the remote');
    await press(page, 'ArrowRight');
    d = await dbg(page);
    ok(d.game.teams[0].pack === 'brainy' && d.cfg.packs[0] === 'brainy', 'RIGHT switches to the Brainy words');
    await shot(page, '09-cover-brainy'); await layout(page, 'pass the remote (Brainy words)');
    await press(page, 'ArrowLeft'); await press(page, 'ArrowLeft');
    d = await dbg(page);
    ok(d.game.teams[0].pack === 'kids', 'LEFT twice goes to the kids words');
    await press(page, 'ArrowRight');
    d = await dbg(page);
    ok(d.game.teams[0].pack === 'adult', '...and back to grown-up words');

    await press(page, 'Enter');
    await waitScene(page, 'count');
    await page.screenshot({ path: path.join(SHOTS, '10-countdown.png') }); await layout(page, 'countdown');   // no wait: the countdown is short
    await waitScene(page, 'turn');
    d = await dbg(page);
    ok(RAW.adult.object.split('|').indexOf(d.data.word) >= 0, 'the word comes from the Object list: ' + d.data.word);
    await shot(page, '11-turn'); await layout(page, 'describing turn');

    // got three words and skip two
    const words = [d.data.word];
    for (let i = 0; i < 3; i++) { await press(page, 'Enter'); words.push((await dbg(page)).data.word); }
    for (let i = 0; i < 2; i++) { await press(page, 'ArrowDown'); words.push((await dbg(page)).data.word); }
    d = await dbg(page);
    ok(d.data.got.length === 3 && d.data.skipped.length === 2, 'OK counts a word, DOWN skips one');
    ok(new Set(words).size === words.length, 'no word repeated within the turn');
    ok(d.data.got[0] === words[0] && d.data.skipped[0] === words[3], 'the right words are recorded as got and skipped');
    await shot(page, '12-turn-after-words');

    // BACK pauses the timer and asks about stopping
    await press(page, 'Escape');
    d = await dbg(page);
    ok(d.overlay === true, 'BACK during a turn asks "Stop this game?"');
    const left1 = (await dbg(page)).data.left;
    await sleep(500);
    const left2 = (await dbg(page)).data.left;
    ok(Math.abs(left1 - left2) < 0.01, 'the timer is paused while that box is open');
    await shot(page, '13-quit-box');
    await press(page, 'Escape');
    ok((await dbg(page)).overlay === false, 'BACK again keeps playing');
    await sleep(200);
    ok((await dbg(page)).data.left < left2, 'and the timer runs again');

    // run out the clock
    await waitScene(page, 'result', 10000);
    d = await dbg(page);
    ok(d.data.pts === 3 && d.data.max === 5, 'results show 3 words got, 5 words seen');
    await shot(page, '14-result'); await layout(page, 'results');
    await press(page, 'ArrowRight'); await press(page, 'ArrowRight'); await press(page, 'ArrowRight');
    ok((await dbg(page)).data.pts === 5, 'the score can be raised up to the words seen but no further');
    await press(page, 'ArrowLeft'); await press(page, 'ArrowLeft'); await press(page, 'ArrowLeft'); await press(page, 'ArrowLeft');
    await press(page, 'ArrowLeft'); await press(page, 'ArrowLeft'); await press(page, 'ArrowLeft');
    ok((await dbg(page)).data.pts === 0, 'and lowered to 0 but not below');
    await press(page, 'ArrowRight'); await press(page, 'ArrowRight');
    await press(page, 'Enter');
    await waitScene(page, 'board');
    await until(async () => (await dbg(page)).data.ready === true, 'tokens to finish moving');
    d = await dbg(page);
    ok(d.game.teams[0].pos === 2 && d.game.teams[1].pos === 0 && d.game.turn === 1, 'team 1 moved 2 squares and it is team 2\'s turn');
    await sleep(350);                         // the token slides along; let it settle
    const tok = await page.evaluate(() => { const r = document.getElementById('tok0').getBoundingClientRect(); const s = [...document.querySelectorAll('.sq')][2].getBoundingClientRect(); return [r.left - s.left, r.top - s.top]; });
    ok(Math.abs(tok[0]) < 80 && Math.abs(tok[1]) < 80, 'the token is drawn on square 2');
    await shot(page, '15-board-after-turn'); await layout(page, 'board after a turn');
    ok(page.errors.length === 0, 'no errors in a normal turn: ' + page.errors.join('; '));
    await page.context().close();
  }

  // ================================================================ All Play (the "Random" wedge)
  {
    const page = await open(browser);
    await plain(page);
    await startFromMenu(page);
    const ap = await rndFor(page, 'random');   // All Play
    await press(page, 'Enter'); await waitScene(page, 'spin'); await press(page, 'Enter');
    await until(async () => (await dbg(page)).data.phase === 'landed', 'wheel to stop');
    ok((await dbg(page)).data.cat === ap && (await labelUnderPointer(page)) === ap, 'wheel lands on All Play');
    await press(page, 'Enter'); await waitScene(page, 'cover');
    await shot(page, '16-cover-allplay'); await layout(page, 'pass the remote (All Play)');
    await press(page, 'Enter'); await waitScene(page, 'turn');
    await rnd(page, null);
    let d = await dbg(page);
    ok(!!d.data.word, 'All Play has a word: ' + d.data.word);
    await press(page, 'Enter');                 // someone got it -> who?
    d = await dbg(page);
    ok(d.data.pick && d.data.pick.sel === 0, 'OK in All Play asks who got it (describing team first)');
    await shot(page, '17-picker'); await layout(page, 'who got it');
    const before = d.data.left;
    await sleep(400);
    ok(Math.abs((await dbg(page)).data.left - before) < 0.01, 'the timer pauses while choosing');
    await press(page, 'ArrowRight');
    ok((await dbg(page)).data.pick.sel === 1, 'RIGHT picks the other team');
    await press(page, 'Enter');
    d = await dbg(page);
    ok(d.data.got.length === 1 && d.data.events[0] === 1 && !d.data.pick, 'the other team gets the point');
    // cancel with BACK: nothing counted
    await press(page, 'Enter'); await press(page, 'Escape');
    d = await dbg(page);
    ok(!d.data.pick && d.data.got.length === 1 && d.overlay === false, 'BACK in the picker cancels without counting');
    await press(page, 'Enter'); await press(page, 'Enter');     // describing team gets one
    await waitScene(page, 'result', 10000);
    await shot(page, '18-result-allplay'); await layout(page, 'All Play results');
    d = await dbg(page);
    await press(page, 'Enter'); await waitScene(page, 'board');
    await until(async () => (await dbg(page)).data.ready === true, 'tokens to finish moving');
    d = await dbg(page);
    ok(d.game.teams[0].pos === 1 && d.game.teams[1].pos === 1, 'each team moved by the words it was given');
    ok(page.errors.length === 0, 'no errors in All Play: ' + page.errors.join('; '));
    await page.context().close();
  }

  // ================================================================ winning, and starting again
  {
    const page = await open(browser);
    await plain(page);
    await startFromMenu(page);
    await page.evaluate(() => { window.wo._debug().game.teams[0].pos = 29; });   // one square from the end of 30
    await rndFor(page, 'action');
    await press(page, 'Enter'); await waitScene(page, 'spin'); await press(page, 'Enter');
    await until(async () => (await dbg(page)).data.phase === 'landed', 'wheel to stop');
    await press(page, 'Enter'); await waitScene(page, 'cover'); await press(page, 'Enter'); await waitScene(page, 'turn');
    await press(page, 'Enter'); await press(page, 'Enter');
    await waitScene(page, 'result', 10000);
    await press(page, 'Enter');
    await waitScene(page, 'winner', 8000);
    const d = await dbg(page);
    ok(d.game.winner === 0 && d.game.teams[0].pos === 30, 'reaching the end wins and stops on the last square');
    await sleep(300);
    await shot(page, '19-winner'); await layout(page, 'winner');
    ok((await page.evaluate(() => document.querySelectorAll('#fx i').length)) > 0, 'confetti is flying');
    await press(page, 'Enter');                  // Play again
    await waitScene(page, 'board');
    const d2 = await dbg(page);
    ok(d2.game.winner === -1 && d2.game.teams.every((t) => t.pos === 0) && d2.game.turn === 0, 'Play again starts a fresh game');
    ok((await page.evaluate(() => document.querySelectorAll('#fx i').length)) === 0, 'confetti is cleared');
    // a turn with no words, then team 2 wins and BACK on the winner screen goes to the menu
    await page.evaluate(() => { window.wo._debug().game.teams[1].pos = 29; });
    await rndFor(page, 'action');
    await press(page, 'Enter'); await waitScene(page, 'spin'); await press(page, 'Enter');
    await until(async () => (await dbg(page)).data.phase === 'landed', 'wheel to stop');
    await press(page, 'Enter'); await waitScene(page, 'cover'); await press(page, 'Enter'); await waitScene(page, 'turn');
    await page.evaluate(() => { window.wo._debug().data.left = 0.01; });     // end the turn at once with no words
    await waitScene(page, 'result', 8000);
    await press(page, 'Enter'); await waitScene(page, 'board');
    await until(async () => (await dbg(page)).data.ready === true, 'board ready');
    const d3 = await dbg(page);
    ok(d3.game.turn === 1 && d3.game.winner === -1, 'a turn with no words changes nothing and passes to the next team');
    await rndFor(page, 'object');
    await press(page, 'Enter'); await waitScene(page, 'spin'); await press(page, 'Enter');
    await until(async () => (await dbg(page)).data.phase === 'landed', 'wheel to stop');
    await press(page, 'Enter'); await waitScene(page, 'cover'); await press(page, 'Enter'); await waitScene(page, 'turn');
    await press(page, 'Enter');
    await waitScene(page, 'result', 10000);
    await press(page, 'Enter');
    await waitScene(page, 'winner', 8000);
    ok((await dbg(page)).game.winner === 1, 'the second team can win too');
    await press(page, 'Escape');
    ok((await scene(page)) === 'menu', 'BACK on the winner screen goes to the menu');
    ok((await page.evaluate(() => document.querySelectorAll('#fx i').length)) === 0, 'and the confetti stops');
    ok(page.errors.length === 0, 'no errors in a win: ' + page.errors.join('; '));
    await page.context().close();
  }

  // ================================================================ the wheel is honest for every wedge, and BACK works everywhere
  {
    const page = await open(browser);
    await plain(page);
    await startFromMenu(page);
    for (let i = 0; i < 9; i++) {
      await rnd(page, (i + 0.5) / 9);
      await press(page, 'Enter'); await waitScene(page, 'spin'); await press(page, 'Enter');
      await until(async () => (await dbg(page)).data.phase === 'landed', 'wheel to stop');
      const cat = (await dbg(page)).data.cat;
      const seen = await labelUnderPointer(page);
      ok(cat === i && seen === i, 'wedge ' + i + ' chosen and shown under the pointer (chosen ' + cat + ', shown ' + seen + ')');
      if (i === 7) { await shot(page, '20-spin-allplay-result'); await layout(page, 'spin result (All Play)'); }
      if (i === 5 || i === 8) await layout(page, 'spin result (wedge ' + i + ')');
      // BACK -> stop the game box -> OK to leave
      await press(page, 'Escape');
      ok((await dbg(page)).overlay === true, 'BACK on the wheel asks to stop');
      await shot(page, i === 0 ? '21-quit' : '99-tmp');
      await press(page, 'Enter');
      await waitScene(page, 'menu');
      await press(page, 'Enter'); await waitScene(page, 'setup'); await press(page, 'Enter'); await waitScene(page, 'board');
      await plain(page);
    }
    ok(page.errors.length === 0, 'no errors on the wheel: ' + page.errors.join('; '));
    await page.context().close();
  }

  // ================================================================ long words, 4 teams, every category fits
  {
    const page = await open(browser);
    await page.evaluate(() => { localStorage.setItem('wo_cfg', JSON.stringify({ teams: 4, track: 40, secs: 30, sound: false, packs: ['adult', 'kids', 'adult', 'kids'] })); });
    await page.reload(); await until(() => page.evaluate(() => !!window.wo), 'reload');
    await startFromMenu(page);
    let d = await dbg(page);
    ok(d.game.teams.length === 4 && d.game.track === 40 && d.game.teams[1].pack === 'kids', '4 teams, long board, saved packs');
    await shot(page, '22-board-4-teams'); await layout(page, 'board with 4 teams and 40 squares');
    // move the teams around to check crowding
    await page.evaluate(() => { const g = window.wo._debug().game; g.teams[0].pos = 7; g.teams[1].pos = 7; g.teams[2].pos = 7; g.teams[3].pos = 39; const sh = window.wo._debug().data.shown; sh[0] = 7; sh[1] = 7; sh[2] = 7; sh[3] = 39; window.wo._render(); });
    await shot(page, '23-board-crowded'); await layout(page, 'board crowded');
    await rnd(page, 0.05);
    await press(page, 'Enter'); await waitScene(page, 'spin'); await press(page, 'Enter');
    await until(async () => (await dbg(page)).data.phase === 'landed', 'wheel to stop');
    await press(page, 'Enter'); await waitScene(page, 'cover'); await press(page, 'Enter'); await waitScene(page, 'count'); await waitScene(page, 'turn');
    const longest = (pack) => {
      let best = '';
      Object.keys(RAW[pack]).forEach((c) => RAW[pack][c].split('|').forEach((w) => { if (w.length > best.length) best = w; }));
      return best;
    };
    for (const w of [longest('adult'), 'Wellington boot', 'Toaster', 'Leaning Tower of Pisa', 'Decorating a Christmas tree']) {
      await page.evaluate((word) => { window.wo._debug().data.word = word; window.wo._render(); }, w);
      const fit = await page.evaluate(() => {
        const r = document.getElementById('word').getBoundingClientRect();
        const wrap = document.querySelector('.wordwrap').getBoundingClientRect();
        return { w: r.width, h: r.height, inside: r.left >= wrap.left - 2 && r.right <= wrap.right + 2 && r.top >= wrap.top - 2 && r.bottom <= wrap.bottom + 2 };
      });
      ok(fit.inside, 'the word "' + w + '" fits its box (' + Math.round(fit.w) + ' x ' + Math.round(fit.h) + ')');
      await layout(page, 'turn with "' + w + '"');
      if (w === longest('adult')) await shot(page, '24-turn-longest-word');
    }
    // lots of words on the results screen
    await page.evaluate(() => {
      const d = window.wo._debug().data;
      d.got = []; d.skipped = [];
      for (let i = 0; i < 30; i++) d.got.push('Decorating a Christmas tree');
      for (let i = 0; i < 20; i++) d.skipped.push('Leaning Tower of Pisa');
      d.left = 0.05;
    });
    await waitScene(page, 'result', 8000);
    await page.evaluate(() => { const d = window.wo._debug().data; d.pts = 30; d.max = 50; window.wo._render(); });
    await shot(page, '25-result-many-words'); await layout(page, 'results with lots of words');
    ok(page.errors.length === 0, 'no errors with long words: ' + page.errors.join('; '));
    await page.context().close();
  }

  // ================================================================ background music
  {
    const page = await open(browser);
    const music = () => page.evaluate(() => window.wo._music());

    // how the music sounds, measured by rendering it offline: not silent, not clipping, not too loud, no gaps
    const stats = await page.evaluate(async () => {
      const M = window.WaffleMusic, SR = 44100;
      async function render(seconds, level, fill) {
        const ctx = new OfflineAudioContext(1, SR * seconds, SR);
        const out = ctx.createGain(); out.gain.value = level;
        const comp = ctx.createDynamicsCompressor();
        out.connect(comp); comp.connect(ctx.destination);
        fill(ctx, out);
        const d = (await ctx.startRendering()).getChannelData(0);
        let peak = 0, sum = 0, bad = 0, minSec = 1;
        for (let s = 0; s < seconds - 2; s++) {
          let e = 0;
          for (let i = s * SR; i < (s + 1) * SR; i++) { const v = d[i]; if (v !== v) bad++; if (Math.abs(v) > peak) peak = Math.abs(v); e += v * v; sum += v * v; }
          minSec = Math.min(minSec, Math.sqrt(e / SR));
        }
        return { peak, rms: Math.sqrt(sum / (SR * (seconds - 2))), bad, minSec };
      }
      return {
        tune: await render(38, 0.6, (c, o) => M.scheduleTune(c, o, 0.1, 128, 0)),
        funk: await render(36, 0.6, (c, o) => M.scheduleTune(c, o, 0.1, 128, 1)),
        disco: await render(34, 0.6, (c, o) => M.scheduleTune(c, o, 0.1, 128, 2)),
        island: await render(41, 0.6, (c, o) => M.scheduleTune(c, o, 0.1, 128, 3)),
        slow: await render(12, 0.8, (c, o) => M.scheduleTicks(c, o, 0.1, 16, false)),
        fast: await render(12, 0.8, (c, o) => M.scheduleTicks(c, o, 0.1, 28, true))
      };
    });
    const f3 = (x) => x.toFixed(3);
    ok(stats.tune.bad === 0 && stats.tune.peak < 0.65 && stats.tune.rms > 0.02 && stats.tune.rms < 0.12 && stats.tune.minSec > 0.01,
      'the tune renders cleanly: peak ' + f3(stats.tune.peak) + ', average ' + f3(stats.tune.rms) + ', quietest second ' + f3(stats.tune.minSec));
    ['funk', 'disco', 'island'].forEach((k) => {
      const x = stats[k];
      ok(x.bad === 0 && x.peak < 0.65 && x.rms > 0.02 && x.rms < 0.12 && x.minSec > 0.008,
        'the ' + k + ' song renders cleanly: peak ' + f3(x.peak) + ', average ' + f3(x.rms) + ', quietest second ' + f3(x.minSec));
    });
    ok(stats.slow.bad === 0 && stats.slow.peak < 0.5 && stats.slow.rms > 0.003 && stats.slow.minSec > 0.002,
      'the tick-tock beat renders and is soft: peak ' + f3(stats.slow.peak) + ', average ' + f3(stats.slow.rms));
    ok(stats.fast.bad === 0 && stats.fast.peak < 0.6 && stats.fast.rms > stats.slow.rms,
      'the last-10-seconds beat is busier than the normal one: ' + f3(stats.fast.rms) + ' vs ' + f3(stats.slow.rms));

    // it follows the screens
    let m = await music();
    ok(m.enabled && m.mode === 'tune', 'the tune starts on the menu');
    await sleep(1200);
    const m2 = await music();
    if (m2.ctx === 'running') ok(m2.steps > m.steps, 'notes keep being handed to the audio engine (' + m.steps + ' -> ' + m2.steps + ')');
    else console.log('NOTE audio context is "' + m2.ctx + '" here, so the live scheduling check was skipped');

    await startFromMenu(page);
    await press(page, 'Enter'); await waitScene(page, 'spin'); await press(page, 'Enter');
    await until(async () => (await dbg(page)).data.phase === 'landed', 'wheel to stop');
    await press(page, 'Enter'); await waitScene(page, 'cover'); await press(page, 'Enter');
    const want = { menu: 'tune', setup: 'tune', board: 'tune', spin: 'tune', cover: 'tune', count: 'hush', turn: 'turn', result: 'tune' };
    const seen = {};
    await until(async () => {
      const r = await page.evaluate(() => ({ scene: window.wo._debug().scene, mode: window.wo._music().mode }));
      seen[r.scene] = r.mode;
      return r.scene === 'turn';
    }, 'the turn to start');
    ok(Object.keys(seen).every((k) => seen[k] === want[k]), 'music mode matches each screen: ' + JSON.stringify(seen));
    ok(seen.turn === 'turn', 'the tick-tock beat is on during the turn');

    // the beat stops while the "stop the game?" box is open, and carries on after
    await sleep(900);
    const t1 = await music();
    if (t1.ctx === 'running') {
      ok(t1.ticks > 0, 'ticks are being scheduled during the turn (' + t1.ticks + ')');
      await press(page, 'Escape');
      await sleep(300);
      const a = (await music()).ticks;
      await sleep(900);
      const b = (await music()).ticks;
      ok(a === b, 'no ticks while the quit box is open (' + a + ' -> ' + b + ')');
      await press(page, 'Escape');
    } else { await press(page, 'Escape'); await press(page, 'Escape'); }

    // ...and it goes back to the tune when the turn ends
    await page.evaluate(() => { window.wo._debug().data.left = 0.01; });
    await waitScene(page, 'result', 12000);
    ok((await music()).mode === 'tune', 'the tune is back on the results screen');
    ok((await music()).song === 1, 'and it is a different song after the turn (song ' + (await music()).song + ')');
    ok(page.errors.length === 0, 'no errors with music on: ' + page.errors.join('; '));
    await page.context().close();
  }

  // the Sound row: music and effects / effects only / off
  {
    const page = await open(browser);
    const music = () => page.evaluate(() => window.wo._music());
    await press(page, 'Enter'); await waitScene(page, 'setup');
    await press(page, 'ArrowUp'); await press(page, 'ArrowUp');   // up past "More options" to the Sound row
    ok((await music()).enabled === true, 'music is on by default');
    await press(page, 'ArrowRight');
    ok((await music()).enabled === false && (await dbg(page)).cfg.sound === true, 'effects only: music stops, effects stay');
    await press(page, 'ArrowRight');
    ok((await music()).enabled === false && (await dbg(page)).cfg.sound === false, 'off: music and effects both stop');
    await press(page, 'ArrowRight');
    ok((await music()).enabled === true && (await dbg(page)).cfg.music === true, 'and back to music and effects');
    await press(page, 'ArrowRight'); await press(page, 'ArrowRight');   // off again, then reload
    await page.reload();
    await until(() => page.evaluate(() => !!window.wo), 'reload');
    ok((await music()).enabled === false, 'the choice to switch everything off is remembered after a restart');
    await page.context().close();
  }

  // ================================================================ the Sport & Hobbies category
  {
    const page = await open(browser);
    await plain(page);
    await startFromMenu(page);
    const sp = await rndFor(page, 'sport');
    await press(page, 'Enter'); await waitScene(page, 'spin'); await press(page, 'Enter');
    await until(async () => (await dbg(page)).data.phase === 'landed', 'wheel to stop');
    let d = await dbg(page);
    ok(d.data.cat === sp, 'the Sport & Hobbies wedge is picked');
    ok((await labelUnderPointer(page)) === sp, 'the Sport & Hobbies wedge is the one under the pointer');
    const cardText = await page.evaluate(() => document.querySelector('.result-card').textContent);
    ok(/Sport & Hobbies/.test(cardText) && !/World/.test(cardText), 'the result card says Sport & Hobbies: ' + cardText);
    await shot(page, '30-sport-landed'); await layout(page, 'spin result (Sport & Hobbies)');
    await press(page, 'Enter'); await waitScene(page, 'cover');
    await shot(page, '31-sport-cover'); await layout(page, 'pass the remote (Sport & Hobbies)');
    await press(page, 'Enter'); await waitScene(page, 'turn');
    d = await dbg(page);
    ok(RAW.adult.sport.split('|').indexOf(d.data.word) >= 0, 'the word comes from the Sport & Hobbies list: ' + d.data.word);
    await shot(page, '32-sport-turn'); await layout(page, 'describing turn (Sport & Hobbies)');
    for (const w of ['Synchronised swimming', 'Clay pigeon shooting', 'Football sticker album']) {
      await page.evaluate((word) => { window.wo._debug().data.word = word; window.wo._render(); }, w);
      await layout(page, 'turn with "' + w + '"');
    }
    await press(page, 'Escape'); await press(page, 'Enter'); await waitScene(page, 'menu');
    ok(page.errors.length === 0, 'no errors in the Sport & Hobbies turn: ' + page.errors.join('; '));
    await page.context().close();
  }

  // the kids' words for the same category
  {
    const page = await open(browser);
    await plain(page);
    await startFromMenu(page);
    await rndFor(page, 'sport');
    await press(page, 'Enter'); await waitScene(page, 'spin'); await press(page, 'Enter');
    await until(async () => (await dbg(page)).data.phase === 'landed', 'wheel to stop');
    await press(page, 'Enter'); await waitScene(page, 'cover');
    await press(page, 'ArrowLeft');
    await press(page, 'Enter'); await waitScene(page, 'turn');
    const d = await dbg(page);
    ok(RAW.kids.sport.split('|').indexOf(d.data.word) >= 0, 'kids pack: the word comes from the kids Sport & Hobbies list: ' + d.data.word);
    await page.context().close();
  }

  // ================================================================ words are not repeated from game to game
  {
    const page = await open(browser);
    await startFromMenu(page);
    const play = async () => {
      await rnd(page, 0.05);
      await press(page, 'Enter'); await waitScene(page, 'spin'); await press(page, 'Enter');
      await until(async () => (await dbg(page)).data.phase === 'landed', 'wheel to stop');
      await press(page, 'Enter'); await waitScene(page, 'cover'); await press(page, 'Enter'); await waitScene(page, 'turn');
      const got = [(await dbg(page)).data.word];
      for (let i = 0; i < 10; i++) { await press(page, 'Enter'); got.push((await dbg(page)).data.word); }
      await press(page, 'Escape'); await press(page, 'Enter'); await waitScene(page, 'menu');
      await press(page, 'Enter'); await waitScene(page, 'setup'); await press(page, 'Enter'); await waitScene(page, 'board');
      return got;
    };
    const a = await play();
    const b = await play();
    ok(a.every((w) => b.indexOf(w) < 0), 'a new game does not repeat words used in the last one');
    ok(page.errors.length === 0, 'no errors: ' + page.errors.join('; '));
    await page.context().close();
  }

  // ================================================================ in-app updates (a pretend Android bridge)
  {
    // Updater.java is only on the TV, so here a small fake "WaffleNative" plays its part and calls back like the real one.
    const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
    await page.addInitScript(() => {
      window.__calls = [];
      const say = (o, ms) => setTimeout(() => window.wo.onUpdate(o), ms || 30);
      window.WaffleNative = {
        version: () => JSON.stringify({ name: '1.0.2', code: 2 }),
        check: () => { window.__calls.push('check'); say({ state: 'checking' }); say({ state: 'available', version: '1.0.9', notes: '- A brand new look\n- Many more words\n- Updates inside the app', size: 3200000 }, 120); },
        download: () => { window.__calls.push('download'); say({ state: 'downloading', pct: 0 }); say({ state: 'downloading', pct: 40 }, 90); say({ state: 'ready' }, 200); },
        install: () => { window.__calls.push('install'); say({ state: 'installing' }); }
      };
    });
    await page.goto(URL);
    await until(() => page.evaluate(() => !!window.wo), 'page ready');
    const calls = () => page.evaluate(() => window.__calls.slice());
    const text = () => page.evaluate(() => document.querySelector('#app').innerText);

    ok((await page.$$('.mbtn')).length === 3, 'menu shows Play, How to play and Updates when the TV app can update');
    ok(/v1\.0\.2/.test(await text()), 'the Updates row shows the installed version');
    await shot(page, '40-menu-updates'); await layout(page, 'menu with updates row');

    await press(page, 'ArrowDown'); await press(page, 'ArrowDown'); await press(page, 'Enter');
    await waitScene(page, 'update');
    await until(async () => /Update available/.test(await text()), 'an update to be offered');
    ok((await calls()).join() === 'check', 'opening Updates asks the app to check once');
    ok(/1\.0\.9/.test(await text()) && /brand new look/.test(await text()), 'the new version and what is new are shown');
    await shot(page, '41-update-available'); await layout(page, 'update available');

    await press(page, 'Enter');
    await until(async () => /Downloading/.test(await text()), 'download to start');
    await shot(page, '42-update-downloading'); await layout(page, 'update downloading');
    await until(async () => /Ready to install/.test(await text()), 'download to finish');
    ok((await calls()).join() === 'check,download', 'OK on the update starts the download');
    await shot(page, '43-update-ready'); await layout(page, 'update ready');

    await press(page, 'Enter');
    await until(async () => (await calls()).indexOf('install') >= 0, 'install to be requested');
    await until(async () => /Installing/.test(await text()), 'the installing message');
    ok(true, 'while Android installs, the screen says so');

    // the other states the app can report
    await page.evaluate(() => window.wo.onUpdate({ state: 'permission' }));
    await until(async () => /One quick setting/.test(await text()), 'permission message');
    await shot(page, '44-update-permission'); await layout(page, 'update permission step');
    await page.evaluate(() => window.wo.onUpdate({ state: 'error', message: 'No internet connection' }));
    await until(async () => /Couldn.t update/.test(await text()) && /No internet/.test(await text()), 'error message');
    await shot(page, '45-update-error'); await layout(page, 'update error');
    await page.evaluate(() => window.wo.onUpdate({ state: 'none' }));
    await until(async () => /up to date/.test(await text()), 'up to date message');
    await shot(page, '46-update-uptodate'); await layout(page, 'update up to date');
    await page.evaluate(() => window.wo.onUpdate({ state: 'sideways' }));
    await page.evaluate(() => window.wo.onUpdate(null));
    ok(/up to date/.test(await text()), 'nonsense from the bridge is ignored');

    await press(page, 'Escape');
    await waitScene(page, 'menu');
    ok((await dbg(page)).data.f === 2, 'BACK from Updates returns to the Updates row of the menu');
    ok(errors.length === 0, 'no errors: ' + errors.join('; '));
    await ctx.close();
  }

  // a desktop browser has no bridge: no Updates row at all
  {
    const page = await open(browser);
    ok((await page.$$('.mbtn')).length === 2, 'without the TV app, the menu has only Play and How to play');
    await press(page, 'ArrowDown'); await press(page, 'ArrowDown');
    ok((await dbg(page)).data.f === 1, 'the focus stops at How to play');
    ok(page.errors.length === 0, 'no errors: ' + page.errors.join('; '));
    await page.context().close();
  }

  // ================================================================ release 2: options, board squares, bonus, steal, Control, players
  // plays one quick turn from the board: wheel -> cover -> turn, scores `words` words, runs the clock out, takes the result
  const quickTurn = async (page, catId, words, opts) => {
    opts = opts || {};
    await rndFor(page, catId);
    await press(page, 'Enter'); await waitScene(page, 'spin'); await press(page, 'Enter');
    await until(async () => (await dbg(page)).data.phase === 'landed', 'wheel to stop');
    await press(page, 'Enter'); await waitScene(page, 'cover');
    await press(page, 'Enter'); await waitScene(page, 'turn');
    for (let i = 0; i < words; i++) await press(page, 'Enter');
    await page.evaluate(() => { window.wo._debug().data.left = 0.01; });
    if (opts.stop) return;
    await waitScene(page, 'result', 12000);
  };
  const setCfg = (page, extra) => page.evaluate((x) => { const c = window.wo._debug().cfg; Object.keys(x).forEach((k) => { c[k] = x[k]; }); }, extra);

  // the game options page
  {
    const page = await open(browser);
    await press(page, 'Enter'); await waitScene(page, 'setup');
    ok((await page.$$('.row')).length === 6, 'the first setup page has four settings plus More options and Let\'s go');
    await shot(page, '50-setup-main'); await layout(page, 'setup (main page)');
    await press(page, 'ArrowUp'); await press(page, 'Enter');
    ok((await dbg(page)).data.page === 1, 'More options opens the second page');
    ok((await page.$$('.row')).length === 7 && !!(await page.$('.sidenote')), 'the options page lists six options and a Done button, with a description card');
    await shot(page, '51-setup-options'); await layout(page, 'game options (first row)');
    await press(page, 'ArrowRight');
    ok((await dbg(page)).cfg.cats === 'classic', 'Categories can be switched to the classic six');
    const note1 = await page.evaluate(() => document.querySelector('.sidenote').textContent);
    await press(page, 'ArrowDown');
    const note2 = await page.evaluate(() => document.querySelector('.sidenote').textContent);
    ok(note1 !== note2 && /spin the wheel|square/i.test(note2), 'the description card follows the focused option');
    for (let i = 0; i < 5; i++) { await press(page, 'ArrowDown'); await layout(page, 'game options (row ' + (i + 2) + ')'); }
    ok((await dbg(page)).data.f === 6, 'focus ends on the Done button');
    await shot(page, '52-setup-options-done'); await layout(page, 'game options (Done)');
    await press(page, 'Escape');
    ok((await dbg(page)).data.page === 0 && (await dbg(page)).data.f === 4, 'BACK from the options page returns to More options');
    await press(page, 'ArrowDown'); await press(page, 'Enter'); await waitScene(page, 'board');
    ok((await dbg(page)).game.cats.length === 6, 'the game uses the six classic categories');
    ok((await page.$$('.sq.spin')).length > 0, 'spin squares are drawn on the board');
    await shot(page, '53-board-spin-squares'); await layout(page, 'board with spin squares');
    await press(page, 'Enter'); await waitScene(page, 'spin');
    ok((await page.$$('.wl')).length === 6, 'the wheel has six wedges');
    await shot(page, '54-wheel-six'); await layout(page, 'classic wheel');
    ok(page.errors.length === 0, 'no errors on the options page: ' + page.errors.join('; '));
    await page.context().close();
  }

  // the category comes from the board square
  {
    const page = await open(browser);
    await setCfg(page, { pick: 'square', spin: false, control: false });
    await startFromMenu(page);
    ok((await page.$$('.sq.cat')).length > 10, 'the board squares are coloured by category');
    await shot(page, '55-board-squares'); await layout(page, 'board with category squares');
    await press(page, 'Enter'); await waitScene(page, 'cover');
    let d = await dbg(page);
    ok(d.data.fromSquare === true && d.data.cat >= 0, 'with square mode there is no wheel: the cover opens straight away');
    const want = await page.evaluate(() => { const g = window.wo._debug().game; return window.WaffleGame.catAt(g, g.teams[g.turn].pos); });
    ok(d.data.cat === want, 'the category is the one on the team\'s own square');
    await shot(page, '56-cover-from-square'); await layout(page, 'cover from a square');
    await press(page, 'Enter'); await waitScene(page, 'turn');
    ok((await dbg(page)).data.cat === want, 'and the turn plays that category');
    ok(page.errors.length === 0, 'no errors in square mode: ' + page.errors.join('; '));
    await page.context().close();
  }

  // a spin square: forward bonus
  {
    const page = await open(browser);
    await plain(page, { spin: true });
    await startFromMenu(page);
    await page.evaluate(() => { window.wo._debug().game.teams[0].pos = 4; });
    await quickTurn(page, 'action', 1);
    await press(page, 'Enter'); await waitScene(page, 'board');
    ok((await dbg(page)).game.teams[0].pos === 5, 'one word moves the team onto square 5');
    await waitScene(page, 'bonus', 8000);
    await shot(page, '57-bonus-ready'); await layout(page, 'bonus spin (ready)');
    await rnd(page, 0.1);                                    // "Forward 2"
    await press(page, 'Enter');
    await until(async () => (await dbg(page)).data.phase === 'landed', 'bonus spin to land');
    ok((await dbg(page)).data.b === 0 && /jump forward 2/.test(await page.evaluate(() => document.querySelector('.bmsg').textContent)), 'the bonus says jump forward 2');
    await shot(page, '58-bonus-forward'); await layout(page, 'bonus spin (forward)');
    await press(page, 'Enter'); await waitScene(page, 'board');
    await until(async () => (await dbg(page)).data.ready === true, 'tokens to move');
    ok((await dbg(page)).game.teams[0].pos === 7, 'the bonus moved the team 2 squares forward');
    ok(page.errors.length === 0, 'no errors on a bonus: ' + page.errors.join('; '));
    await page.context().close();
  }

  // a spin square: send a rival back (three teams, so the player chooses)
  {
    const page = await open(browser);
    await plain(page, { spin: true, teams: 3 });
    await startFromMenu(page);
    await page.evaluate(() => { const g = window.wo._debug().game; g.teams[0].pos = 4; g.teams[1].pos = 10; g.teams[2].pos = 12; const sh = window.wo._debug().data.shown; sh[0] = 4; sh[1] = 10; sh[2] = 12; window.wo._render(); });
    await quickTurn(page, 'action', 1);
    await press(page, 'Enter'); await waitScene(page, 'bonus', 12000);
    await rnd(page, 0.7);                                    // "Send a rival back 3"
    await press(page, 'Enter');
    await until(async () => (await dbg(page)).data.phase === 'landed', 'bonus spin to land');
    ok((await dbg(page)).data.b === 3 && (await page.$$('.bmsg .tb')).length === 2, 'two rivals to choose from');
    await shot(page, '59-bonus-rival'); await layout(page, 'bonus spin (send a rival back)');
    await press(page, 'ArrowRight'); await press(page, 'Enter'); await waitScene(page, 'board');
    await until(async () => (await dbg(page)).data.ready === true, 'tokens to move');
    const g = (await dbg(page)).game;
    ok(g.teams[2].pos === 9 && g.teams[1].pos === 10 && g.teams[0].pos === 5, 'the chosen rival went back 3 and nobody else moved: ' + g.teams.map((t) => t.pos).join(','));
    ok(page.errors.length === 0, 'no errors sending a rival back: ' + page.errors.join('; '));
    await page.context().close();
  }

  // steal the last word
  {
    const page = await open(browser);
    await plain(page, { steal: true });
    await startFromMenu(page);
    await quickTurn(page, 'action', 1, { stop: true });
    await waitScene(page, 'steal', 12000);
    const stealWord = (await dbg(page)).data.word;
    const shownWord = await page.evaluate(() => document.querySelector('.wordcard').textContent);
    ok(shownWord === stealWord && stealWord.length > 0, 'the steal screen shows the word that was on screen: ' + stealWord);
    ok((await page.$$('.steal .chips .tb')).length === 2, 'the choices are No one and the other team');
    await shot(page, '60-steal'); await layout(page, 'steal the last word');
    await press(page, 'ArrowRight'); await press(page, 'Enter'); await waitScene(page, 'result');
    ok(/stole/.test(await page.evaluate(() => document.querySelector('.stolen') ? document.querySelector('.stolen').textContent : '')), 'the result says who stole the word');
    await shot(page, '61-steal-result'); await layout(page, 'result with a steal');
    await press(page, 'Enter'); await waitScene(page, 'board');
    await until(async () => (await dbg(page)).data.ready === true, 'tokens to move');
    const g = (await dbg(page)).game;
    ok(g.teams[0].pos === 1 && g.teams[1].pos === 1, 'the describer moved 1 and the stealing team moved 1');
    await page.context().close();
  }
  {
    const page = await open(browser);
    await plain(page, { steal: true });
    await startFromMenu(page);
    await quickTurn(page, 'action', 1, { stop: true });
    await waitScene(page, 'steal', 12000);
    await press(page, 'Enter'); await waitScene(page, 'result');
    ok((await page.$$('.stolen')).length === 0, 'choosing No one leaves no steal on the result');
    await page.context().close();
  }
  {
    // All Play already lets everyone guess, so there is nothing to steal
    const page = await open(browser);
    await plain(page, { steal: true });
    await startFromMenu(page);
    await quickTurn(page, 'random', 0, { stop: true });
    await waitScene(page, 'result', 12000);
    ok(true, 'an All Play turn goes straight to the results, with no steal');
    await page.context().close();
  }

  // the Control round
  {
    const page = await open(browser);
    await plain(page, { control: true });
    await startFromMenu(page);
    // a team that reaches the end is not the winner yet
    await page.evaluate(() => { window.wo._debug().game.teams[0].pos = 29; });
    await quickTurn(page, 'action', 1);
    await press(page, 'Enter'); await waitScene(page, 'board');
    await until(async () => (await dbg(page)).data.ready === true, 'tokens to move');
    let d = await dbg(page);
    ok(d.game.teams[0].pos === 30 && d.game.winner === -1, 'reaching the flag does not win when Control is on');
    ok(/Reach the/.test(await page.evaluate(() => document.querySelector('.board-screen .tl').textContent)), 'the board explains the Control round');
    // team 2 plays, then team 1 is up for Control
    await quickTurn(page, 'action', 0);
    await press(page, 'Enter'); await waitScene(page, 'board');
    await until(async () => (await dbg(page)).data.ready === true, 'tokens to move');
    d = await dbg(page);
    ok(d.game.turn === 0, 'it is the team on the flag\'s turn again');
    ok(/CONTROL/i.test(await page.evaluate(() => document.querySelector('#bn').textContent)), 'the banner says CONTROL ROUND');
    await shot(page, '62-board-control'); await layout(page, 'board with the Control banner');
    await press(page, 'Enter'); await waitScene(page, 'cover');
    ok((await dbg(page)).data.control === true, 'the Control round has its own cover');
    await shot(page, '63-cover-control'); await layout(page, 'Control cover');
    await press(page, 'Enter'); await waitScene(page, 'turn');
    ok((await dbg(page)).data.control === true && !!(await page.$('.ctlpill')), 'the turn is marked CONTROL');
    await shot(page, '64-turn-control'); await layout(page, 'Control turn');
    await press(page, 'Enter');                                // "got it": who got it?
    ok(!!(await dbg(page)).data.pick, 'everyone can shout, so it asks who got it');
    await press(page, 'Enter');                                // the team on the flag
    await waitScene(page, 'control');
    ok(/Control won/.test(await page.evaluate(() => document.querySelector('.ctlres h1').textContent)), 'the team on the flag wins Control');
    await shot(page, '65-control-won'); await layout(page, 'Control won');
    await press(page, 'Enter'); await waitScene(page, 'winner');
    ok((await dbg(page)).game.winner === 0, 'and wins the game');
    await page.context().close();
  }
  {
    // another team shouts it first: that team plays next, the leader stays on the flag
    const page = await open(browser);
    await plain(page, { control: true });
    await startFromMenu(page);
    await page.evaluate(() => { window.wo._debug().game.teams[0].pos = 30; const sh = window.wo._debug().data.shown; sh[0] = 30; window.wo._render(); });
    await press(page, 'Enter'); await waitScene(page, 'cover'); await press(page, 'Enter'); await waitScene(page, 'turn');
    await press(page, 'Enter'); await press(page, 'ArrowRight'); await press(page, 'Enter');
    await waitScene(page, 'control');
    ok(/Stolen/.test(await page.evaluate(() => document.querySelector('.ctlres h1').textContent)), 'a rival who shouts it first steals the round');
    await shot(page, '66-control-stolen'); await layout(page, 'Control stolen');
    await press(page, 'Enter'); await waitScene(page, 'board');
    const g = (await dbg(page)).game;
    ok(g.winner === -1 && g.turn === 1 && g.teams[0].pos === 30, 'nobody wins; the rival plays next; the leader stays on the flag');
    await page.context().close();
  }
  {
    // nobody gets it
    const page = await open(browser);
    await plain(page, { control: true });
    await startFromMenu(page);
    await page.evaluate(() => { window.wo._debug().game.teams[0].pos = 30; const sh = window.wo._debug().data.shown; sh[0] = 30; window.wo._render(); });
    await press(page, 'Enter'); await waitScene(page, 'cover'); await press(page, 'Enter'); await waitScene(page, 'turn');
    await page.evaluate(() => { window.wo._debug().data.left = 0.01; });
    await waitScene(page, 'control', 12000);
    ok(/Nobody/.test(await page.evaluate(() => document.querySelector('.ctlres h1').textContent)), 'if time runs out nobody wins the round');
    await shot(page, '67-control-nobody'); await layout(page, 'Control nobody');
    await press(page, 'Enter'); await waitScene(page, 'board');
    const g = (await dbg(page)).game;
    ok(g.winner === -1 && g.teams[0].pos === 30, 'the team stays on the flag and the game goes on');
    await page.context().close();
  }

  // players per team: the describer rotates
  {
    const page = await open(browser);
    await plain(page, { players: 3 });
    await startFromMenu(page);
    const who = () => page.evaluate(() => { const e = document.querySelector('.cover .who'); return e ? e.textContent : ''; });
    await rndFor(page, 'action');
    await press(page, 'Enter'); await waitScene(page, 'spin'); await press(page, 'Enter');
    await until(async () => (await dbg(page)).data.phase === 'landed', 'wheel to stop');
    await press(page, 'Enter'); await waitScene(page, 'cover');
    ok(/Player 1 describes/.test(await who()), 'team 1 starts with Player 1: ' + await who());
    await shot(page, '68-cover-player'); await layout(page, 'cover with a player name');
    await press(page, 'Enter'); await waitScene(page, 'turn');
    await page.evaluate(() => { window.wo._debug().data.left = 0.01; });
    await waitScene(page, 'result', 12000);
    await press(page, 'Enter'); await waitScene(page, 'board');
    await quickTurn(page, 'action', 0);
    await press(page, 'Enter'); await waitScene(page, 'board');
    await until(async () => (await dbg(page)).data.ready === true, 'tokens to move');
    await rndFor(page, 'action');
    await press(page, 'Enter'); await waitScene(page, 'spin'); await press(page, 'Enter');
    await until(async () => (await dbg(page)).data.phase === 'landed', 'wheel to stop');
    await press(page, 'Enter'); await waitScene(page, 'cover');
    ok(/Player 2 describes/.test(await who()), 'the next time team 1 plays it is Player 2: ' + await who());
    await page.context().close();
  }

  await browser.close();
  console.log('\n' + (failures ? failures + ' check(s) FAILED' : 'all checks passed') + '  (screenshots in ' + SHOTS + ')');
})().catch((e) => { console.log('FAIL test crashed: ' + e.stack); process.exit(1); });
