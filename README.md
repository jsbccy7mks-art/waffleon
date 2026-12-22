# Waffle On

A team word-describing game for Android TV, in the style of the board game Articulate. Teams race along a
waffle-grid board. On your turn you spin the wheel for a category, then describe as many words as you can before
the timer runs out while your team shouts the answers. Every word moves your team one square. First team to the
finish wins.

This is an independent game with its own name and its own word lists. It is not affiliated with Articulate.

## How to play

1. **Spin the wheel.** It picks the category. There are nine: Object, Person, Action, Nature, World, Sport & Hobbies,
   Food & Drink, Telly & Films, and **All Play**. (Or play the classic six: Person, World, Object, Action, Nature, All Play.)
2. **Pass the remote** to the describer. **Everyone else turns away from the TV**, because the word is shown on the screen.
   Switch on **Players per team** and it tells you whose turn it is to describe, so everybody takes a go.
3. **Describe it.** Don't say the word or any part of it, don't spell it, no rhymes or "sounds like", no gestures.
   **OK** = got it, **down** = skip (free, but you can't go back to it).
4. When the buzzer goes, the results screen shows what you got and skipped. If someone cheated or a button was pressed
   by mistake, change the score with **left/right** before carrying on.

**Spin again:** if the wheel gives a category nobody fancies, the describer can press **down** on the "pass the remote"
screen (or tap **Spin the wheel again** on their phone) for one free re-spin per turn. It always lands somewhere new, and
the next team gets its own. There is no re-spin when a board square picks the category, or in the Control round.

**All Play:** every team can shout answers. When the describer presses OK, they choose which team got it, and the
timer pauses while they do.

**Spin squares:** a few squares on the board carry a spin arrow. Finish a turn on one and you spin for a bonus: jump
forward 2 or 3, send a rival back 2 or 3 (you choose which, if there are several), or no luck. Bonuses never carry you
onto the finish, so the last square always has to be earned with words.

**The Control round:** reaching the flag doesn't win by itself. On its next turn the team on the flag gets one All Play
word. If it gets it, it wins. If another team shouts it first, that team plays next. If nobody does, the team stays on
the flag and tries again. Switch it off for a plain race to the finish.

**Steal the last word** (off by default): when time runs out, a rival team gets one guess at the word on screen. A right
guess moves them one square.

**Category from the square** (instead of the wheel): every square has a category colour, and a team plays whichever
category it is standing on.

All of these are on the **More options** page in setup.

**Words:** three packs: grown-up, kids' and Brainy (trickier words). On the "pass the remote" screen press
**left/right** to switch the pack for that team (it's remembered). A child's turn can use the kids' words while an adult
team uses the grown-up ones. There are several thousand words in all, spread over the nine categories.

2 to 4 teams. The board is 20, 30 or 40 squares, and the turn timer is 30, 60 or 90 seconds.

**Sound:** four songs (a sunny marimba tune, a funky one, a disco one and an island one) play on the menus, the board
and the results, and a different one comes back after every turn. While a team is describing there is only a soft
tick-tock. In the last 10 seconds it builds: it speeds up, climbs in pitch and gets busier until the buzzer. The Sound row
in setup switches between music and effects, effects only, and off.

## Using phones (Android TV app)

Open **Phones** in the main menu. The TV shows a QR code. Scan it with a phone on the same Wi-Fi and the phone opens a
small page served by the TV itself: nothing is installed on the phone and nothing goes through the internet.

- **Word on the phone.** On the "pass the remote" screen the describer taps **I'm describing** on their phone, then
  **Start**. The word appears on their phone with **Got it** and **Skip** buttons (in All Play and the Control round it
  asks which team got it). The TV hides the word, so nobody has to turn away. If nobody claims the turn, or a phone drops
  out, the word shows on the TV as usual; press **up** on the remote to bring it back during a turn. Switch this off with
  **Word on the phone** on the Phones screen.
- **Team names.** Anyone connected can type team names on their phone. They are remembered.

How it works: `Phone.java` and `PhoneServer.java` run a tiny web server on port 8765 (or the next free one) only after the
Phones screen has been opened. Every request needs the 4-digit key that is in the QR code. The phone page is
`app/src/main/assets/phone/index.html`, and `qr.js` draws the code. The server has no Android parts, so it can be tested
on a normal computer. If the TV is not on a network the screen says so instead.

## Installing on the TV

1. Push to `main`. GitHub Actions builds the APK and publishes it as a release (Actions tab, then Releases).
2. On the TV, open **Downloader** and enter
   `https://github.com/jsbccy7mks-art/waffleon/releases/latest/download/WaffleOn.apk`
3. Install and open **Waffle On**. Nothing else is needed: no phones, no Wi-Fi, no accounts.

### Updating without uninstalling

Android only installs an update over an app if both are signed with the same key. The build looks after this for you:
the first time it runs it makes one permanent key and keeps it in a hidden **draft release called `signing-key`**
(drafts can only be seen by people who can push to the repo, so the key stays private). Every later build is signed with
that same key, so there is nothing to set up. Please don't delete or publish that draft. If it is ever deleted, a new key is
made and the app has to be uninstalled and installed again once.

Builds from before the permanent key (v1.0.2 and earlier) were signed with a temporary key, so move from those by
uninstalling once. After that, open **Updates** in the menu: it checks GitHub for a newer release, shows what is new,
downloads it and hands it to Android to install. The first time, Android asks you to allow Waffle On to install apps; turn
that on, press BACK, and press OK again. The app also checks quietly a moment after it opens, and puts a dot next to Updates
when something newer is ready. The "what is new" text is the commit message of the push that made the release.

Prefer your own key? Run `tools/make-keystore.sh --set` (needs the GitHub CLI, `gh`, logged in). It stores the four signing
secrets (`WO_KEYSTORE_BASE64`, `WO_KEYSTORE_PASSWORD`, `WO_KEY_ALIAS`, `WO_KEY_PASSWORD`) in the repository, and the build
uses those instead of the hidden draft. Keep `waffleon-release.jks` safe and never commit it.

## How it works

The app is a thin Android shell (`MainActivity.java`, plus `Updater.java` for in-app updates and `Phone.java` for phones) that shows a web page in a WebView. The whole game is in
`app/src/main/assets/web`:

| File | What it does |
| --- | --- |
| `game.js` | The rules: teams, the board, the wheel and categories, spin squares, the Control round, and the word bank that never repeats a word |
| `ui.js` | The screens, the remote control keys, sound effects, and the timer |
| `icons.js` | Every icon (categories, teams, arrows, logo, trophy), drawn as small SVGs. There are no emojis and no image files |
| `qr.js` | Draws the QR code for the Phones screen |
| `music.js` | The four songs and the tick-tock build-up, made on the spot with the browser's audio (no sound files) |
| `words.js` | The word lists |
| `style.css` | How it looks: a dark espresso backdrop, one gold accent, soft shadows (sized for a 1080p TV, scales to any size) |
| `fonts.css` | The Montserrat font, embedded in the app so it looks the same on every TV (see Credits) |

The remote's BACK button goes to the game first (`window.wo.onBack()`): it closes boxes, goes back a screen, or asks
"Stop this game?", and only leaves the app from the main menu.

Settings (teams, board length, timer, sound, the game options, each team's word pack) and which words have already been used are
remembered on the TV, so a new game doesn't start with the same words.

### Changing the words

Edit `words.js`. Each pack has nine categories, and each category is one string with words separated by `|`. Keep every
word unique within its pack, plain letters only (no accents or symbols), and under about 30 letters. `node tests/game.test.js` checks the counts and finds duplicates.

## Working on it without a TV

Open `app/src/main/assets/web/index.html` in a desktop browser. Use the arrow keys, Enter (OK) and Escape (BACK).
Add `?ts=0.1` to the address to make every timer about ten times faster.

```
node tests/game.test.js     # rules, word lists, plain-JavaScript check (this is what the build runs)
node tests/e2e.js           # plays whole games in a real Chrome at TV size and checks every screen fits
                            # (needs the Playwright module and Chrome; set CHROME=/path/to/chrome)
node tools/make-art.js      # redraws the app icon and TV banner from the logo (needs Playwright and Chrome)
python3 tools/make-fonts.py # rebuilds fonts.css from the Montserrat font file (needs fontTools)
```

## Building the APK yourself

Needs JDK 17 and the Android SDK (platform 35): `./gradlew assembleRelease`. The APK lands in
`app/build/outputs/apk/release/`.

## Credits

The font is [Montserrat](https://github.com/JulietaUla/Montserrat) (copyright The Montserrat Project Authors), used under the SIL Open Font
License 1.1 (`licenses/OFL-Montserrat.txt`).

## Ideas for later

- A choice of skip rules (limited skips, or skipping costs a point)
