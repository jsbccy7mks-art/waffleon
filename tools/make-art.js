// Draws the app icon and the Android TV banner (the picture on the TV home screen) from the game's own logo and font.
//
//   node tools/make-art.js
//
// Needs the Playwright module and Chrome (the same as tests/e2e.js; set CHROME=/path/to/chrome if it is not at the usual place).
// Writes app/src/main/res/drawable-xxhdpi/ic_launcher.png (192 x 192) and drawable-xhdpi/banner.png (640 x 360).
const path = require('path');
const fs = require('fs');
let pw;
try { pw = require('playwright'); } catch (e) { pw = require('/opt/node22/lib/node_modules/playwright'); }

const WEB = path.join(__dirname, '..', 'app', 'src', 'main', 'assets', 'web');
const RES = path.join(__dirname, '..', 'app', 'src', 'main', 'res');
const Icons = require(path.join(WEB, 'icons.js'));
const fonts = fs.readFileSync(path.join(WEB, 'fonts.css'), 'utf8');

const logo = '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" style="display:block;width:100%;height:100%">' + Icons.body('logo') + '</svg>';

const bannerHtml = '<html><head><style>' + fonts + '\n' +
  '*{margin:0;box-sizing:border-box} body{width:640px;height:360px;overflow:hidden;position:relative;font-family:Montserrat,sans-serif;color:#fbf1e1;' +
  'background:radial-gradient(ellipse at 22% 45%,rgba(244,182,63,.34),rgba(244,182,63,0) 60%),radial-gradient(ellipse at 100% 100%,rgba(179,91,224,.16),rgba(179,91,224,0) 55%),linear-gradient(180deg,#1f130d,#0f0806)}' +
  '.grid{position:absolute;left:0;top:0;right:0;bottom:0;background:linear-gradient(rgba(255,226,180,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(255,226,180,.035) 1px,transparent 1px);background-size:24px 24px}' +
  '.mark{position:absolute;left:48px;top:92px;width:176px;height:176px;filter:drop-shadow(0 10px 16px rgba(0,0,0,.55))}' +
  '.t{position:absolute;left:250px;top:120px}' +
  '.l1{font-weight:900;font-size:58px;line-height:1;letter-spacing:-1.5px;white-space:nowrap}' +
  '.l1 span{background:linear-gradient(180deg,#ffe3a0,#f4b63f 60%,#d98e1f);-webkit-background-clip:text;color:transparent}' +
  '.tag{margin-top:12px;font-weight:600;font-size:19px;color:#b79c84;white-space:nowrap}' +
  '</style></head><body><div class="grid"></div><div class="mark">' + logo + '</div>' +
  '<div class="t"><div class="l1">Waffle <span>On</span></div><div class="tag">Describe it. Don\'t say it!</div></div></body></html>';

const iconHtml = '<html><head><style>*{margin:0} body{width:192px;height:192px;background:transparent}' +
  '.m{width:180px;height:180px;margin:6px}</style></head><body><div class="m">' + logo + '</div></body></html>';

(async () => {
  const browser = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  async function draw(html, w, h, file, transparent) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    await page.setContent(html);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: file, omitBackground: !!transparent });
    await page.close();
    console.log('wrote ' + path.relative(path.join(__dirname, '..'), file));
  }
  await draw(bannerHtml, 640, 360, path.join(RES, 'drawable-xhdpi', 'banner.png'), false);
  await draw(iconHtml, 192, 192, path.join(RES, 'drawable-xxhdpi', 'ic_launcher.png'), true);
  await browser.close();
})();
