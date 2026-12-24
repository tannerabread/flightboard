/* Closest aircraft: original side profiles, looking slightly into the intake.
   Each family has its own outline. Shared details use the silhouette palette. */
(function () {
  'use strict';
  var FB = window.FB = window.FB || {};
  var profiles = Object.create(null);
  function add(codes, art) {
    codes.split(' ').forEach(function (code) { profiles[code] = art; });
  }
  function path(color, d, outline) {
    return '<path class="' + (outline ? 'p ' : '') + 's-' + color + '" d="' + d + '"/>';
  }
  function line(color, d, width) {
    return '<path class="s-' + color + '" d="' + d + '" stroke-width="' + width + '"/>';
  }
  function group(x, y, scale, art) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + scale + ')">' + art + '</g>';
  }
  function tail(fin, flash) {
    return path('fin', fin, true) + path('body', flash);
  }
  function cabin(y, doors, pitch) {
    var art = '', x;
    doors.forEach(function (door, i) {
      art += '<rect x="' + (door - 4) + '" y="' + (y - 6) + '" width="8" height="17" rx="2" fill="none" stroke="var(--s-pylon)" stroke-width="1.3"/>';
      if (!i) return;
      for (x = doors[i - 1] + 10; x <= door - 9; x += pitch) {
        art += '<rect class="s-dark" x="' + (x - 1.6) + '" y="' + (y - 2.4) + '" width="3.2" height="4.8" rx="1.4"/>';
      }
    });
    return art;
  }
  function engine(x, y, scale) {
    return group(x, y, scale,
      path('dark', 'M-17 2L8 -6V8L-9 6Z') +
      path('pylon', 'M-9 -6L12 -9V10L-9 8Z') +
      path('eng', 'M1 -10Q18 -15 38 -12C44 -11 44 11 38 12Q18 14 1 9Z', true) +
      path('body', 'M4 -9Q19 -13 34 -10L33 -7L4 -6Z') +
      path('dark', 'M2 5Q20 10 34 7L37 12Q15 13 2 9Z') +
      '<ellipse class="s-body" cx="38" rx="5" ry="12"/><ellipse class="s-dark" cx="39" rx="3.5" ry="10"/>');
  }
  function wing(root, tip, stripe) {
    return path('wing', root, true) + path('stab', stripe) + path('fin', tip, true);
  }
  function jet(body, shade, ribbon, glass) {
    return path('body', body, true) + path('wing', shade) + path('fin2', ribbon) + path('dark', glass);
  }

  function boeing737(stretch, max) {
    return tail('M52 55L24 5H40L88 43L120 52Z', 'M38 15L72 43L53 35Z') +
      jet('M17 52L85 49H345Q363 49 375 61Q397 67 397 73Q397 83 351 85H126Q81 85 17 57Z',
        'M41 65Q95 79 145 79H351L390 78Q379 85 351 85H126Q86 85 41 65Z',
        'M47 55Q87 70 139 70H367Q354 73 315 73H136Q82 73 47 55Z',
        'M352 56H358V62H352ZM360 56H365L373 62H360Z') +
      cabin(63, stretch ? [85, 153, 203, 340] : [94, 192, 340], stretch ? 6 : 7) +
      path('stab', 'M16 67L55 57H82L37 68Z', true) +
      path('pylon', 'M198 78H244L262 92H218Z', true) + engine(231, 94, max ? 1.06 : 0.87) +
      wing('M158 78H232L128 94H111Z', 'M111 94L98 72H105L128 94Z', 'M129 90L211 81L128 94H111Z') +
      (max ? path('fin', 'M111 92L103 105L125 93Z') : '');
  }
  add('B737 B738 B73H', boeing737(false, false));
  add('B739', boeing737(true, false));
  add('B37M B38M', boeing737(false, true));
  add('B39M B3XM', boeing737(true, true));

  function airbus(long, neo) {
    return tail('M52 52L21 3H40L94 50Z', 'M35 11L71 40L54 34Z') +
      jet('M15 50L84 45H342Q363 45 377 59C404 65 404 84 367 85H120Q81 85 15 55Z',
        'M48 67Q92 78 147 78H371L392 75Q388 85 367 85H120Q87 85 48 67Z',
        'M61 52Q80 68 144 68H360L341 71H131Q78 71 61 52Z',
        'M350 54L357 53L358 60L350 61ZM359 53H366L375 60H360Z') +
      cabin(60, long ? [81, 146, 244, 336] : [91, 195, 336], long ? 6 : 7.5) +
      path('stab', 'M16 66L51 54H77L34 67Z', true) +
      path('pylon', 'M192 78H246L260 94H224Z', true) + engine(226, 94, neo ? 1.13 : 1) +
      wing('M152 76H234L125 93H109Z', neo ? 'M109 93L95 71H102L125 93Z' : 'M108 88L122 92L110 98Z', 'M109 93L217 79L125 93Z');
  }
  add('A319 A320', airbus(false, false));
  add('A321', airbus(true, false));
  add('A19N A20N', airbus(false, true));
  add('A21N', airbus(true, true));

  add('E170 E75L E75S E175 E190 E195',
    tail('M55 54L27 3H43L96 51Z', 'M41 13L79 44L56 35Z') +
    jet('M20 51L93 47H332Q353 47 373 61C393 67 398 72 396 76Q390 84 353 84H117Q82 84 20 55Z',
      'M53 68Q97 79 145 78H359L391 77Q385 84 353 84H117Q86 84 53 68Z',
      'M59 53Q93 68 140 68H339L324 71H137Q91 71 59 53Z',
      'M342 55L352 54L353 61L342 62ZM354 54L361 55L371 62L355 61Z') +
    cabin(61, [94, 326], 10) + path('stab', 'M19 65L56 54H81L35 67Z', true) +
    path('pylon', 'M211 77H247L263 93H224Z', true) + engine(228, 94, 1.08) +
    wing('M169 75H240L147 95H132Z', 'M132 95L120 70H126L147 95Z', 'M132 95L223 79L147 95Z'));

  add('CRJ7 CRJ9 CRJX',
    tail('M49 65L25 12H45L96 59Z', 'M39 21L72 53L53 42Z') +
    path('stab', 'M14 15L27 8H69L46 14Z', true) +
    jet('M20 56L114 53H342Q354 53 372 64Q395 72 397 78Q394 83 360 83H125Q82 83 20 60Z',
      'M69 73L143 79H391L359 83H125Q97 83 69 73Z',
      'M73 62L147 71H333L316 73H140Z', 'M342 59H351L353 65H342ZM353 59H358L370 65H355Z') +
    cabin(65, [127, 222, 331], 8) + engine(75, 58, 0.91) +
    wing('M139 77H213L118 97H101Z', 'M101 97L94 81H99L118 97Z', 'M101 97L197 81L118 97Z'));

  function fourEngines() {
    return path('pylon', 'M152 75L192 77L201 93H173ZM214 78H252L263 96H232Z', true) +
      engine(169, 91, 0.85) + engine(229, 96, 0.96);
  }
  add('B744 B748',
    tail('M54 51L25 4H44L104 49Z', 'M42 16L80 41L57 35Z') +
    jet('M16 47L91 44H231C257 44 257 33 280 33H351Q367 33 377 50C404 58 406 80 367 82H113Q80 82 16 51Z',
      'M54 67Q94 75 139 75H366L393 71Q388 82 359 82H113Q86 82 54 67Z',
      'M53 51Q85 65 136 65H382L368 68H131Q83 68 53 51Z',
      'M349 40H358L359 46H349ZM360 40H367L374 47L361 46Z') +
    cabin(58, [90, 157, 226, 293, 359], 5.5) + cabin(42, [275, 337], 6) +
    path('stab', 'M15 59L48 50H73L34 61Z', true) + fourEngines() +
    wing('M149 72H240L106 89H92Z', 'M92 89L86 75H91L106 89Z', 'M92 89L226 74L106 89Z'));

  add('A388',
    tail('M52 44L22 3H45L112 41Z', 'M42 14L78 34L58 29Z') +
    jet('M15 44Q54 36 101 36H334Q363 36 378 54C403 63 403 84 363 84H123Q78 84 15 49Z',
      'M57 69Q95 78 153 78H366L391 74Q382 84 356 84H123Q88 84 57 69Z',
      'M52 53Q81 69 132 69H375L362 72H132Q87 72 52 53Z',
      'M353 49H362L363 55H353ZM364 49L371 50L377 56L365 55Z') +
    cabin(46, [105, 192, 266, 335], 6) + cabin(62, [88, 153, 221, 287, 345], 6) +
    path('stab', 'M15 59L49 45H76L34 60Z', true) + fourEngines() +
    wing('M147 74H240L112 93H99Z', 'M99 86L114 92L100 98Z', 'M99 93L223 77L112 93Z'));

  function wheel(x, y) {
    return group(x, y, 1, '<circle r="9" class="s-dark"/><circle r="4" class="s-stab"/>');
  }
  add('C172', group(60, 7, 0.71,
    tail('M52 68L19 4H41L88 60Z', 'M42 20L71 56L57 44Z') +
    path('prop', 'M381 22C392 23 392 130 381 131C370 130 370 23 381 22Z') +
    line('strut', 'M258 87L247 131M342 91L349 131', 6) +
    jet('M22 61L166 53Q202 51 226 34H290L327 57L368 63Q378 78 364 95L317 101H233Q211 100 186 88L22 69Z',
      'M101 76L227 92H365L319 101H233L186 88Z', 'M42 65L229 78L363 75L318 82H225Z',
      'M203 57L226 44H251V65L207 61ZM258 44H285L295 65H258ZM293 44L316 59L302 62Z') +
    path('fin', 'M24 61L65 64L90 73L48 70Z') + path('stab', 'M13 73L43 60L86 62L54 74Z', true) +
    line('strut', 'M276 98L207 37', 5) +
    path('wing', 'M154 32L292 28Q317 29 305 39L176 42Z', true) +
    path('dark', 'M379 25L384 23V130L379 127Z') + path('fin', 'M372 66Q415 77 372 85Z', true) +
    wheel(247, 133) + wheel(349, 133)));

  add('R44', group(45, 25, 0.76,
    line('skid', 'M205 88L189 109M280 88L289 109M159 110H313Q323 110 331 101', 5) +
    path('pylon', 'M221 45L228 12H235L240 45Z', true) +
    path('dark', 'M65 4L224 5L230 1L239 5L398 6L394 10H70Z') +
    path('fin', 'M37 57L26 23H37L62 54L53 84H45Z', true) +
    path('body', 'M42 47L179 57Q202 32 250 33C300 29 327 63 326 79Q324 95 293 95H210L176 74L42 52Z', true) +
    path('wing', 'M184 73L238 87L324 83Q321 95 294 95H210Z') +
    path('fin2', 'M45 49L181 62Q236 84 308 83Q230 89 178 67Z') +
    path('dark', 'M201 59Q214 41 248 40L246 69ZM254 40L270 41L290 77L252 71ZM277 42Q311 50 320 77H296Z') +
    path('glass', 'M285 48Q308 55 316 72L304 68Z') +
    '<circle class="s-prop" cx="41" cy="50" r="26"/>' + path('dark', 'M20 34L65 61L62 66L17 39Z') +
    '<circle class="s-body" cx="41" cy="50" r="5"/>'));

  FB.sideProfile = function (code) { return profiles[code] || null; };
})();
