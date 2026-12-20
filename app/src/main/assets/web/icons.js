// Waffle On: the icon set. Every icon is drawn here as a small SVG (no emojis, no image files), so the game looks
// the same on every TV. Most icons are one colour and take their colour from the CSS "color" of the place they sit in.
// The logo and the trophy have their own colours. Plain ES5, like the rest of the game.
(function (root) {
  'use strict';

  var NS = 'xmlns="http://www.w3.org/2000/svg"';
  var DARK = 'fill="#000" fill-opacity=".34"';
  var LINE = 'fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"';

  // The body of each icon, on a 64 x 64 canvas.
  var ICONS = {
    // ---- categories
    object: '<path d="M32 5 57 19.5 32 34 7 19.5z" fill="currentColor"/>' +
      '<path d="M7 19.5 32 34v25L7 44.5z" fill="currentColor" fill-opacity=".62"/>' +
      '<path d="M57 19.5 32 34v25l25-14.5z" fill="currentColor" fill-opacity=".82"/>',
    nature: '<path d="M9 55C6 29 22 9 56 8c2 32-13 49-40 48-2 0-5-.4-7-1z" fill="currentColor"/>' +
      '<path d="M15 49C25 37 34 28 46 19" fill="none" stroke="#000" stroke-opacity=".34" stroke-width="3.2" stroke-linecap="round"/>' +
      '<path d="M30 33l1-11M37 27l5 1M24 41l-8-3" fill="none" stroke="#000" stroke-opacity=".28" stroke-width="2.6" stroke-linecap="round"/>',
    action: '<path d="M38 5 12 37h17l-4 22 27-33H35z" fill="currentColor" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>',
    sport: '<circle cx="32" cy="32" r="26" fill="currentColor"/>' +
      '<g fill="none" stroke="#000" stroke-opacity=".36" stroke-width="2.8" stroke-linecap="round">' +
      '<path d="M32 6v52M6 32h52"/><path d="M13 13c9 8 9 30 0 38M51 13c-9 8-9 30 0 38"/></g>',
    person: '<circle cx="32" cy="21" r="12" fill="currentColor"/>' +
      '<path d="M8 58c0-14 10-22 24-22s24 8 24 22z" fill="currentColor"/>',
    allplay: '<path d="M27 5c2 15 8 21 23 23-15 2-21 8-23 23-2-15-8-21-23-23 15-2 21-8 23-23z" fill="currentColor"/>' +
      '<path d="M50 3c.9 6.5 3.2 9 9.5 10-6.3 1-8.6 3.500-9.5 10-.9-6.500-3.200-9-9.500-10C46.800 12 49.100 9.500 50 3z" fill="currentColor"/>' +
      '<path d="M49 40c.8 5.500 2.800 7.500 8 8.500-5.200 1-7.200 3-8 8.500-.8-5.500-2.800-7.500-8-8.500 5.200-1 7.200-3 8-8.500z" fill="currentColor"/>',

    world: '<circle cx="32" cy="32" r="26" fill="currentColor"/>' +
      '<g fill="none" stroke="#000" stroke-opacity=".36" stroke-width="2.8" stroke-linecap="round">' +
      '<ellipse cx="32" cy="32" rx="11" ry="26"/><path d="M6 32h52M10 19h44M10 45h44M32 6v52"/></g>',
    food: '<path d="M16 5v15a8 8 0 0 0 16 0V5M24 5v54" ' + LINE + ' stroke-width="5.500"/>' +
      '<path d="M46 59V5c-9 4-12 16-12 27h12" fill="currentColor" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>',
    telly: '<path d="M22 6l10 9 10-9" ' + LINE + ' stroke-width="4.500"/>' +
      '<rect x="5" y="15" width="54" height="38" rx="8" fill="currentColor"/>' +
      '<rect x="11" y="21" width="34" height="26" rx="4" fill="#000" fill-opacity=".34"/>' +
      '<g ' + DARK + '><circle cx="52" cy="26" r="2.800"/><circle cx="52" cy="35" r="2.800"/></g>' +
      '<path d="M17 58h30" ' + LINE + ' stroke-width="4.500"/>',

    // ---- teams
    syrup: '<path d="M32 4C32 4 12 27 12 41c0 12 8.500 19 20 19s20-7 20-19C52 27 32 4 32 4z" fill="currentColor"/>' +
      '<path d="M21 41c0 6.500 3.500 11 9 13" ' + LINE.replace('currentColor', '#000') + ' stroke-opacity=".3" stroke-width="4"/>',
    berry: '<path d="M32 59C16 49 7 36 10.500 25.500 14 16 25 16 32 22c7-6 18-6 21.500 3.500C57 36 48 49 32 59z" fill="currentColor"/>' +
      '<g ' + DARK + '><ellipse cx="22" cy="31" rx="2.200" ry="3.200"/><ellipse cx="32" cy="38" rx="2.200" ry="3.200"/><ellipse cx="42" cy="31" rx="2.200" ry="3.200"/>' +
      '<ellipse cx="27" cy="46" rx="2" ry="3"/><ellipse cx="37" cy="46" rx="2" ry="3"/></g>' +
      '<path d="M32 22c-4-5-10-6-14-4 3 4 8 6 14 4zM32 22c4-5 10-6 14-4-3 4-8 6-14 4zM32 22l0-12" ' + LINE + ' stroke-width="4.500"/>',
    grape: '<g fill="currentColor"><circle cx="19" cy="25" r="9"/><circle cx="33" cy="25" r="9"/><circle cx="47" cy="25" r="9"/>' +
      '<circle cx="26" cy="38" r="9"/><circle cx="40" cy="38" r="9"/><circle cx="33" cy="51" r="9"/></g>' +
      '<g fill="#fff" fill-opacity=".38"><circle cx="16" cy="22" r="2.600"/><circle cx="30" cy="22" r="2.600"/><circle cx="44" cy="22" r="2.600"/>' +
      '<circle cx="23" cy="35" r="2.600"/><circle cx="37" cy="35" r="2.600"/><circle cx="30" cy="48" r="2.600"/></g>' +
      '<path d="M33 15V6M33 9c5-5 12-5 16-1-5 4-11 4-16 1z" ' + LINE + ' stroke-width="4"/>',
    kiwi: '<circle cx="32" cy="32" r="27" fill="currentColor"/>' +
      '<circle cx="32" cy="32" r="21" fill="#000" fill-opacity=".22"/>' +
      '<g fill="#fff" fill-opacity=".9"><ellipse cx="32" cy="17" rx="2" ry="3.500"/><ellipse cx="45" cy="23" rx="2" ry="3.500" transform="rotate(60 45 23)"/>' +
      '<ellipse cx="45" cy="41" rx="2" ry="3.500" transform="rotate(120 45 41)"/><ellipse cx="32" cy="47" rx="2" ry="3.500"/>' +
      '<ellipse cx="19" cy="41" rx="2" ry="3.500" transform="rotate(60 19 41)"/><ellipse cx="19" cy="23" rx="2" ry="3.500" transform="rotate(120 19 23)"/></g>' +
      '<circle cx="32" cy="32" r="6.500" fill="#fff" fill-opacity=".9"/>',

    // ---- interface
    phone: '<rect x="17" y="4" width="30" height="56" rx="7" fill="none" stroke="currentColor" stroke-width="5"/>' +
      '<circle cx="32" cy="50" r="3.200" fill="currentColor"/><path d="M27 12h10" ' + LINE + ' stroke-width="3.500"/>',
    download: '<path d="M32 8v31M18 27l14 14 14-14" ' + LINE + ' stroke-width="7"/><path d="M10 52h44" ' + LINE + ' stroke-width="7"/>',
    refresh: '<path d="M52 32a20 20 0 1 1-6-14.200" ' + LINE + ' stroke-width="6.500"/><path d="M48 6v14H34" ' + LINE + ' stroke-width="6.500"/>',
    check: '<path d="M13 34l13 13 25-30" ' + LINE + ' stroke-width="9"/>',
    chevL: '<path d="M41 11 20 32l21 21" ' + LINE + ' stroke-width="9"/>',
    chevR: '<path d="M23 11l21 21-21 21" ' + LINE + ' stroke-width="9"/>',
    chevU: '<path d="M11 41l21-21 21 21" ' + LINE + ' stroke-width="9"/>',
    chevD: '<path d="M11 23l21 21 21-21" ' + LINE + ' stroke-width="9"/>',
    clock: '<circle cx="32" cy="33" r="22" ' + LINE + ' stroke-width="6"/><path d="M32 20v14l9 6" ' + LINE + ' stroke-width="6"/>' +
      '<path d="M25 5h14" ' + LINE + ' stroke-width="6"/>',
    eyeOff: '<path d="M4 32C12 19 21 13 32 13s20 6 28 19c-8 13-17 19-28 19S12 45 4 32z" ' + LINE + ' stroke-width="5.500"/>' +
      '<circle cx="32" cy="32" r="8" fill="currentColor"/><path d="M10 56 54 8" ' + LINE + ' stroke-width="7"/>',
    wheel: '<circle cx="32" cy="35" r="24" ' + LINE + ' stroke-width="5.500"/>' +
      '<path d="M32 11v48M11 23l42 24M11 47l42-24" ' + LINE + ' stroke-width="3.500"/>' +
      '<circle cx="32" cy="35" r="6" fill="currentColor"/><path d="M26 3h12l-6 11z" fill="currentColor"/>',
    chat: '<path d="M10 10h44a5 5 0 0 1 5 5v26a5 5 0 0 1-5 5H33L19 58V46h-9a5 5 0 0 1-5-5V15a5 5 0 0 1 5-5z" fill="currentColor"/>' +
      '<g ' + DARK + '><circle cx="20" cy="28" r="3.500"/><circle cx="32" cy="28" r="3.500"/><circle cx="44" cy="28" r="3.500"/></g>',
    remote: '<rect x="19" y="3" width="26" height="58" rx="13" fill="currentColor"/>' +
      '<circle cx="32" cy="20" r="6.500" ' + DARK + '/><g ' + DARK + '><circle cx="32" cy="37" r="3.200"/><circle cx="32" cy="47" r="3.200"/></g>',
    flag: '<rect x="10" y="5" width="5.500" height="54" rx="2.750" fill="currentColor"/>' +
      '<g fill="currentColor"><rect x="17" y="7" width="10" height="9.500"/><rect x="37" y="7" width="10" height="9.500"/><rect x="27" y="16.500" width="10" height="9.500"/>' +
      '<rect x="47" y="16.500" width="10" height="9.500"/><rect x="17" y="26" width="10" height="9.500"/><rect x="37" y="26" width="10" height="9.500"/></g>' +
      '<g fill="currentColor" fill-opacity=".3"><rect x="27" y="7" width="10" height="9.500"/><rect x="47" y="7" width="10" height="9.500"/><rect x="17" y="16.500" width="10" height="9.500"/>' +
      '<rect x="37" y="16.500" width="10" height="9.500"/><rect x="27" y="26" width="10" height="9.500"/><rect x="47" y="26" width="10" height="9.500"/></g>',
    medal: '<path d="M18 4h10l4 14-9 4zM46 4H36l-4 14 9 4z" fill="currentColor" fill-opacity=".6"/>' +
      '<circle cx="32" cy="40" r="17" fill="currentColor"/><path d="M32 30l3 6.500 7 .8-5.200 4.700 1.500 7L32 45.500 25.700 49l1.500-7-5.200-4.700 7-.8z" ' + DARK + '/>'
  };

  // Full-colour artwork. Each one is used once per screen, so the gradient ids can be fixed.
  var ART = {
    logo: function () {
      return '<defs><linearGradient id="wl-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd98a"/><stop offset="1" stop-color="#e8982a"/></linearGradient>' +
        '<linearGradient id="wl-s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8531a"/><stop offset="1" stop-color="#8a3510"/></linearGradient>' +
        '<linearGradient id="wl-b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6c2"/><stop offset="1" stop-color="#ffe27a"/></linearGradient>' +
        '<clipPath id="wl-c"><rect x="3" y="3" width="58" height="58" rx="14"/></clipPath></defs>' +
        '<rect x="3" y="3" width="58" height="58" rx="14" fill="url(#wl-g)"/>' +
        '<g clip-path="url(#wl-c)" stroke="#b4701c" stroke-width="3.400" stroke-linecap="round" opacity=".85">' +
        '<path d="M22.300 0v64M41.700 0v64M0 22.300h64M0 41.700h64"/></g>' +
        '<g clip-path="url(#wl-c)"><path d="M3 3h58v20c-5 0-5 9-10 9s-4-7-9-7-4 12-9 12-5-9-10-9-5 9-10 9-5-6-10-6z" fill="url(#wl-s)" opacity=".92"/></g>' +
        '<rect x="22" y="27" width="21" height="15" rx="3.500" fill="url(#wl-b)" transform="rotate(-6 32 34)"/>' +
        '<rect x="24" y="29" width="17" height="3" rx="1.500" fill="#fff" opacity=".6" transform="rotate(-6 32 34)"/>' +
        '<rect x="3" y="3" width="58" height="58" rx="14" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1.500"/>';
    },
    trophy: function () {
      return '<defs><linearGradient id="tr-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe9a8"/><stop offset=".55" stop-color="#f4b63f"/><stop offset="1" stop-color="#c9801a"/></linearGradient>' +
        '<linearGradient id="tr-d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4b63f"/><stop offset="1" stop-color="#b8741a"/></linearGradient></defs>' +
        '<path d="M17 11H8c0 13 4 20 14 23M47 11h9c0 13-4 20-14 23" fill="none" stroke="url(#tr-d)" stroke-width="5" stroke-linecap="round"/>' +
        '<path d="M16 5h32v19c0 11-7 19-16 19S16 35 16 24z" fill="url(#tr-g)"/>' +
        '<path d="M22 10v14c0 8 4 14 10 16" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/>' +
        '<rect x="28" y="42" width="8" height="9" fill="url(#tr-d)"/>' +
        '<rect x="19" y="50" width="26" height="8" rx="3" fill="url(#tr-g)"/>' +
        '<path d="M32 15l2.600 5.400 5.900.8-4.300 4.100 1.100 5.900L32 28.400l-5.300 2.800 1.100-5.900-4.300-4.100 5.900-.8z" fill="#fff" fill-opacity=".85"/>';
    }
  };

  function svg(name, cls) {
    var body = ICONS[name] || (ART[name] ? ART[name]() : '');
    return '<svg class="ic ic-' + name + (cls ? ' ' + cls : '') + '" viewBox="0 0 64 64" ' + NS + ' aria-hidden="true" focusable="false">' + body + '</svg>';
  }

  // Just the drawing (no <svg> around it), for placing an icon inside a bigger SVG such as the wheel.
  function body(name) { return ICONS[name] || (ART[name] ? ART[name]() : ''); }

  var api = { svg: svg, body: body, names: Object.keys(ICONS).concat(Object.keys(ART)) };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.WaffleIcons = api;
})(typeof window !== 'undefined' ? window : this);
