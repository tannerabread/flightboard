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
  // Positions run tail to nose. Upper decks can extend beyond their doors.
  function cabin(y, doors, pitch, options) {
    options = options || {};
    var scale = options.scale || 1, hatches = options.hatches || [];
    var span = options.span || [doors[0], doors[doors.length - 1]];
    var art = '', x;
    function exit(center, width, height, top) {
      art += '<rect x="' + (center - width * scale / 2) + '" y="' + (y - top * scale) +
        '" width="' + (width * scale) + '" height="' + (height * scale) +
        '" rx="' + (2 * scale) + '" fill="none" stroke="var(--s-pylon)" stroke-width="1.3"/>';
    }
    doors.forEach(function (d) { exit(d, 8, 17, 6); });
    hatches.forEach(function (h) { exit(h, 6, 9, 4); });
    function nearDoor(d) { return Math.abs(x - d) < 4 * scale + 3; }
    function nearHatch(h) { return Math.abs(x - h) < 3 * scale + 3; }
    for (x = span[0]; x <= span[1]; x += pitch) {
      if (doors.some(nearDoor) || hatches.some(nearHatch)) continue;
      art += '<rect class="s-dark" x="' + (x - 1.6) + '" y="' + (y - 2.4) + '" width="3.2" height="4.8" rx="1.4"/>';
    }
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

  function boeing737(stretch, max, hatches, midExit) {
    return tail('M52 55L24 5H40L88 43L120 52Z', 'M38 15L72 43L53 35Z') +
      jet('M17 52L85 49H345Q363 49 375 61Q397 67 397 73Q397 83 351 85H126Q81 85 17 57Z',
        'M41 65Q95 79 145 79H351L390 78Q379 85 351 85H126Q86 85 41 65Z',
        'M47 55Q87 70 139 70H367Q354 73 315 73H136Q82 73 47 55Z',
        'M352 56H358V62H352ZM360 56H365L373 62H360Z') +
      cabin(63, midExit ? [89, 145, 340] : [stretch ? 89 : 94, 340], stretch ? 6 : 7, { hatches: hatches }) +
      path('stab', 'M16 67L55 57H82L37 68Z', true) +
      path('pylon', 'M198 78H244L262 92H218Z', true) + engine(231, 94, max ? 1.06 : 0.87) +
      wing('M158 78H232L128 94H111Z', 'M111 94L98 72H105L128 94Z', 'M129 90L211 81L128 94H111Z') +
      (max ? path('fin', 'M111 92L103 105L125 93Z') : '');
  }
  add('B737', boeing737(false, false, [192]));
  add('B738 B73H', boeing737(false, false, [188, 200]));
  add('B739', boeing737(true, false, [188, 200]));
  add('B37M B38M', boeing737(false, true, [188, 200]));
  // Show the optional aft mid-cabin exit active on the MAX 10 only.
  add('B39M', boeing737(true, true, [188, 200]));
  add('B3XM', boeing737(true, true, [188, 200], true));

  function airbus(long, neo, hatches) {
    var doors = long ? (neo ? [86, 146, 336] : [86, 146, 244, 336]) : [91, 336];
    return tail('M52 52L21 3H40L94 50Z', 'M35 11L71 40L54 34Z') +
      jet('M15 50L84 45H342Q363 45 377 59C404 65 404 84 367 85H120Q81 85 15 55Z',
        'M48 67Q92 78 147 78H371L392 75Q388 85 367 85H120Q87 85 48 67Z',
        'M61 52Q80 68 144 68H360L341 71H131Q78 71 61 52Z',
        'M350 54L357 53L358 60L350 61ZM359 53H366L375 60H360Z') +
      cabin(60, doors, long ? 6 : 7.5, { hatches: hatches }) +
      path('stab', 'M16 66L51 54H77L34 67Z', true) +
      path('pylon', 'M192 78H246L260 94H224Z', true) + engine(226, 94, neo ? 1.13 : 1) +
      wing('M152 76H234L125 93H109Z', neo ? 'M109 93L95 71H102L125 93Z' : 'M108 88L122 92L110 98Z', 'M109 93L217 79L125 93Z');
  }
  add('A319', airbus(false, false, [195]));
  add('A320', airbus(false, false, [189, 201]));
  add('A321', airbus(true, false));
  add('A19N', airbus(false, true, [195]));
  add('A20N', airbus(false, true, [189, 201]));
  add('A21N', airbus(true, true, [189, 201]));

  function embraer(long) {
    return tail('M55 54L27 3H43L96 51Z', 'M41 13L79 44L56 35Z') +
      jet('M20 51L93 47H332Q353 47 373 61C393 67 398 72 396 76Q390 84 353 84H117Q82 84 20 55Z',
        'M53 68Q97 79 145 78H359L391 77Q385 84 353 84H117Q86 84 53 68Z',
        'M59 53Q93 68 140 68H339L324 71H137Q91 71 59 53Z',
        'M342 55L352 54L353 61L342 62ZM354 54L361 55L371 62L355 61Z') +
      cabin(61, [94, 326], long ? 8 : 10, { hatches: long ? [206] : [] }) + path('stab', 'M19 65L56 54H81L35 67Z', true) +
      path('pylon', 'M211 77H247L263 93H224Z', true) + engine(228, 94, 1.08) +
      wing('M169 75H240L147 95H132Z', 'M132 95L120 70H126L147 95Z', 'M132 95L223 79L147 95Z');
  }
  add('E170 E75L E75S E175', embraer(false));
  add('E190 E195', embraer(true));

  function crj(hatches) {
    return tail('M49 65L25 12H45L96 59Z', 'M39 21L72 53L53 42Z') +
      path('stab', 'M14 15L27 8H69L46 14Z', true) +
      jet('M20 56L114 53H342Q354 53 372 64Q395 72 397 78Q394 83 360 83H125Q82 83 20 60Z',
        'M69 73L143 79H391L359 83H125Q97 83 69 73Z',
        'M73 62L147 71H333L316 73H140Z', 'M342 59H351L353 65H342ZM353 59H358L370 65H355Z') +
      cabin(65, [331], 8, { span: [127, 331], hatches: hatches }) + engine(75, 58, 0.91) +
      wing('M139 77H213L118 97H101Z', 'M101 97L94 81H99L118 97Z', 'M101 97L197 81L118 97Z');
  }
  add('CRJ7', crj([191]));
  add('CRJ9 CRJX', crj([185, 197]));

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
    cabin(58, [90, 157, 226, 293, 359], 5.5, { scale: 0.75 }) +
    cabin(42, [305], 6, { scale: 0.75, span: [275, 341] }) +
    path('stab', 'M15 59L48 50H73L34 61Z', true) + fourEngines() +
    wing('M149 72H240L106 89H92Z', 'M92 89L86 75H91L106 89Z', 'M92 89L226 74L106 89Z'));

  add('A388',
    tail('M52 44L22 3H45L112 41Z', 'M42 14L78 34L58 29Z') +
    jet('M15 44Q54 36 101 36H334Q363 36 378 54C403 63 403 84 363 84H123Q78 84 15 49Z',
      'M57 69Q95 78 153 78H366L391 74Q382 84 356 84H123Q88 84 57 69Z',
      'M52 53Q81 69 132 69H375L362 72H132Q87 72 52 53Z',
      'M353 49H362L363 55H353ZM364 49L371 50L377 56L365 55Z') +
    cabin(46, [130, 221, 310], 6, { scale: 0.75, span: [100, 340] }) +
    cabin(62, [88, 153, 221, 287, 345], 6, { scale: 0.75 }) +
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

  function boeing757(stretch) {
    return tail('M53 56L29 6H44L87 47L108 54Z', 'M42 15L73 42L55 35Z') +
      jet('M17 54L98 51H341Q360 51 375 65Q396 72 396 77Q393 83 355 83H124Q78 83 17 58Z',
        'M51 70Q89 78 133 78H352L392 79Q382 83 355 83H124Q87 83 51 70Z',
        'M54 58Q92 69 139 69H368L351 72H137Q90 72 54 58Z',
        'M349 59H355L356 65H349ZM357 59H363L372 65H358Z') +
      cabin(64, [90, 149, 249, 337], 6.5, { hatches: stretch ? [198] : [] }) + path('stab', 'M16 68L55 59H79L35 69Z', true) +
      path('pylon', 'M202 77H244L257 93H219Z', true) + engine(227, 95, 0.91) +
      wing('M162 77H231L140 94H122Z', 'M122 94Q116 93 108 67H114L129 86L140 94Z', 'M122 94L219 80L140 94Z');
  }
  add('B752', boeing757(false));
  add('B753', boeing757(true));

  function boeing767(doors, hatches) {
    return tail('M49 50L24 5H43L93 45L111 48Z', 'M40 14L78 40L56 33Z') +
      jet('M17 49L96 44H335Q356 44 374 60C385 64 396 70 396 74Q394 83 354 84H119Q75 84 17 54Z',
        'M50 69Q91 77 135 77H358L392 76Q386 83 354 84H119Q84 84 50 69Z',
        'M49 54Q87 66 140 66H372L351 69H137Q91 69 49 54Z',
        'M345 53H352L353 60H345ZM354 53H361L372 60H355Z') +
      cabin(59, doors, 6, { hatches: hatches, scale: 0.875 }) + path('stab', 'M16 63L53 54H81L37 65Z', true) +
      path('pylon', 'M194 75H247L264 91H219Z', true) + engine(228, 93, 1.04) +
      wing('M147 75H231L119 92H99Z', 'M99 92L91 90L112 87L119 92Z', 'M99 92L218 78L119 92Z');
  }
  add('B762', boeing767([89, 332], [195]));
  add('B763', boeing767([89, 332], [189, 201]));
  add('B764', boeing767([89, 143, 253, 332]));

  function boeing777(doors) {
    return tail('M54 48L23 5H44L98 43L120 47Z', 'M43 15L82 39L59 32Z') +
      jet('M16 49L105 43H338Q357 43 376 58C386 62 396 68 396 72Q395 81 353 82H123Q79 82 16 52Z',
        'M53 67Q95 75 143 75H361L393 74Q383 81 353 82H123Q90 82 53 67Z',
        'M46 53Q91 65 145 65H376L354 68H140Q88 68 46 53Z',
        'M349 51H355V58H348ZM357 51H364L374 58H357Z') +
      cabin(58, doors, 5.5, { scale: 0.75 }) + path('stab', 'M16 61L59 53H83L35 63Z', true) +
      path('pylon', 'M192 73H247L269 90H216Z', true) + engine(224, 90, 1.31) +
      wing('M152 73H234L112 91H96Z', 'M96 91L71 85L88 86L112 91Z', 'M96 91L220 76L112 91Z');
  }
  add('B772 B77L B778', boeing777([90, 147, 256, 336]));
  add('B773 B77W B779', boeing777([90, 142, 213, 273, 336]));

  add('B788 B789 B78X',
    tail('M52 48L26 5H42Q87 43 110 45Z', 'M42 15Q62 34 80 40L57 33Z') +
    jet('M16 48Q58 42 106 42H321C360 42 364 54 384 63Q396 69 396 73Q395 82 350 82H126Q78 82 16 52Z',
      'M56 68Q95 76 143 76H353L393 75Q385 82 350 82H126Q89 82 56 68Z',
      'M47 52Q86 65 142 65H377Q365 68 338 68H142Q87 68 47 52Z',
      'M345 53Q350 50 357 51L356 58L344 60ZM359 51Q369 54 375 60L358 58Z') +
    cabin(58, [87, 153, 253, 333], 6, { scale: 0.75 }) + path('stab', 'M16 62L55 52H84L35 64Z', true) +
    path('pylon', 'M197 73H248L264 89H218Z', true) + engine(227, 92, 1.17) +
    path('eng', 'M232 80L220 82L228 85L219 88L228 91L218 94L228 97L220 100L232 103Z', true) +
    wing('M150 73H237Q149 91 108 87L94 83Z', 'M94 83Q80 79 69 69Q93 80 115 84L108 87Z', 'M94 83Q126 87 220 76Q142 91 108 87Z'));

  function a330(neo) {
    return tail('M53 49L23 5H43L102 46Z', 'M39 13L83 40L56 31Z') +
      jet('M16 48L92 43H337Q359 43 376 58C388 61 396 67 396 72Q396 83 359 83H118Q76 83 16 53Z',
        'M50 68Q90 76 139 76H362L394 73Q390 83 359 83H118Q82 83 50 68Z',
        'M51 53Q89 65 142 65H368L348 68H136Q87 68 51 53Z',
        'M347 53L356 51L357 58L348 60ZM358 51H365L374 58H359Z') +
      (neo ? path('dark', 'M343 55Q345 49 361 49Q369 50 377 59L348 62Q341 62 343 55Z') +
        path('glass', 'M347 54L355 52L356 58L347 59ZM358 52H364L372 57L359 58Z') : '') +
      cabin(58, [85, 147, 252, 332], 6, { scale: 0.75 }) + path('stab', 'M16 63L55 52H82L34 65Z', true) +
      path('pylon', 'M195 74H248L261 92H217Z', true) + engine(226, 92, neo ? 1.19 : 1.04) +
      wing('M147 74H232L114 91H98Z', neo ? 'M98 91Q86 88 74 68Q95 84 114 91Z' : 'M98 91L91 74H97L114 91Z', 'M98 91L215 77L114 91Z');
  }
  add('A332 A333', a330(false));
  add('A338 A339', a330(true));

  add('A359 A35K',
    tail('M54 47L24 5H43Q92 41 111 44Z', 'M43 15L81 38L60 32Z') +
    jet('M16 47Q59 42 107 42H326Q357 42 377 58Q396 67 396 73Q395 81 353 82H122Q79 82 16 51Z',
      'M51 66Q92 75 143 75H357L393 75Q383 81 353 82H122Q87 82 51 66Z',
      'M49 52Q89 64 145 64H377Q363 67 340 67H139Q89 67 49 52Z',
      'M341 55Q344 48 359 49Q369 50 379 60Q364 58 349 62Q339 63 341 55Z') +
    path('glass', 'M345 54L354 52L355 58L345 59ZM357 52H363L373 57L358 58Z') +
    cabin(57, [85, 148, 256, 330], 5.5, { scale: 0.75 }) + path('stab', 'M16 61L54 51H83L36 63Z', true) +
    path('pylon', 'M194 73H246L264 90H220Z', true) + engine(225, 91, 1.22) +
    wing('M145 73H235Q145 89 107 89L94 86Z', 'M94 86Q82 82 74 61Q88 78 109 85L107 89Z', 'M94 86Q133 85 218 76Q145 89 107 89Z'));

  add('MD11',
    tail('M45 51L26 5H44L91 47Z', 'M40 12L65 31L51 27Z') +
    path('pylon', 'M37 35H77L98 51H45Z', true) + engine(34, 34, 0.95) +
    jet('M17 50L99 46H337Q359 46 373 59Q396 67 396 74Q395 84 354 84H119Q79 84 17 55Z',
      'M53 70Q94 77 139 77H367L393 76Q386 84 354 84H119Q88 84 53 70Z',
      'M52 55Q89 67 140 67H374L357 70H133Q87 70 52 55Z',
      'M345 53H351L352 60H345ZM353 53H360L370 60H354Z') +
    cabin(60, [91, 150, 251, 333], 6, { scale: 0.75 }) + path('stab', 'M16 63L52 54H77L36 65Z', true) +
    path('pylon', 'M190 76H239L255 93H214Z', true) + engine(222, 94, 0.99) +
    wing('M141 76H223L114 93H98Z', 'M98 93L90 74H96L114 93L94 101Z', 'M98 93L209 79L114 93Z'));


  function propeller(x, y, size) {
    return group(x, y, size,
      '<ellipse class="s-prop" rx="8" ry="42"/>' +
      path('dark', 'M-2 -40L2 -41L3 40L-1 41Z') +
      path('fin', 'M-5 -6Q20 0 -5 6Z', true));
  }
  function nacelle(x, y, size) {
    return group(x, y, size,
      path('eng', 'M-92 -7L-37 -12L-5 -7V7Q-33 14 -53 9L-91 -3Z', true) +
      path('body', 'M-72 -6L-37 -10L-12 -6L-45 -5Z') +
      path('dark', 'M-46 3L-19 1L-21 6L-43 7Z') + propeller(0, 0, 1));
  }
  function tTail() {
    return tail('M49 58L24 11H47L103 54Z', 'M41 20L76 47L52 37Z') +
      path('stab', 'M14 15L31 7H80L48 14Z', true);
  }
  add('AT72 AT73 AT75 AT76', tTail() +
    jet('M19 50L99 46H340Q357 46 377 61Q411 76 380 85L346 88H127Q85 88 19 55Z',
      'M68 76L149 82H386L348 88H127Q95 87 68 76Z',
      'M48 55L127 71H373L337 75H137Z', 'M342 53H352V62H342ZM355 53H361L373 62H355Z') +
    cabin(63, [101, 320], 10) + path('stab', 'M134 84Q176 78 237 86L228 90H148Z', true) +
    path('wing', 'M146 51L155 41H229L240 49Z', true) + nacelle(249, 60, 0.98));

  add('DH8D', tTail() +
    jet('M22 52L95 49H342Q355 49 373 63C398 73 405 80 378 83H117Q84 83 22 57Z',
      'M65 72L132 78H392L378 83H117Z', 'M72 61L129 70H369L349 73H134Z',
      'M345 55H353L354 63H345ZM356 55H361L370 63H357Z') +
    cabin(64, [96, 329], 8.5) + path('wing', 'M147 48L156 42H214L229 49Z', true) +
    path('pylon', 'M105 49L181 45L193 65L124 60Z', true) + nacelle(235, 58, 0.95));

  add('BE20 BE30 B350 B360', group(32, 0, 0.88, tTail() +
    jet('M21 54L106 48H288Q308 48 335 68C384 76 416 91 365 98H196Q130 98 21 60Z',
      'M101 82Q180 93 240 91H391L365 98H196Z', 'M62 61L189 77H370L334 82H199Z',
      'M286 54L303 56L307 68H286ZM307 57L329 68H312Z') +
    ovalWindows(140, 7, 20, 5) +
    path('wing', 'M141 98L196 85H252L204 105Z', true) + nacelle(277, 86, 0.97)));

  add('C130 C30J', group(41, 16, 0.82,
    tail('M42 60L15 4H39L82 35L138 46Z', 'M31 13L69 42L49 36Z') +
    jet('M19 49L90 43H329Q358 43 371 69Q394 74 395 89Q393 107 357 107H139L19 56Z',
      'M97 88L161 98H389L358 107H139Z', 'M72 59L139 76H380L365 80H140Z',
      'M328 54H339V67H328ZM342 54H351L354 67H342ZM354 55L362 58L368 68H357Z') +
    path('stab', 'M15 67L51 49H85L39 68Z', true) +
    path('wing', 'M155 49L163 39H237L249 46Z', true) +
    path('stab', 'M109 96Q120 85 167 85H241L254 100L152 104Z', true) +
    '<circle class="s-dark" cx="111" cy="65" r="4"/><circle class="s-dark" cx="302" cy="66" r="4"/>' +
    nacelle(272, 57, 1.15) + nacelle(215, 61, 1.12)));

  add('C17', tTail() +
    jet('M17 44L134 37H329Q350 37 370 57Q414 73 383 89Q366 94 330 94H126L17 49Z',
      'M93 80L145 86H386L361 94H127Z', 'M46 52L130 69H369L340 73H128Z',
      'M323 46H335V57H323ZM338 46H349L351 57H338ZM352 47L365 57H355Z') +
    path('stab', 'M116 88Q134 75 236 78L264 94H139Z', true) +
    path('pylon', 'M154 58H200L207 84H175ZM226 48H256L270 74H245Z', true) +
    engine(239, 76, 1.12) + engine(173, 82, 1.1) +
    wing('M146 43H246L111 69H93Z', 'M94 69L81 48H88L111 69Z', 'M94 69L226 47L111 69Z'));

  function ovalWindows(start, count, pitch, radius) {
    var art = '';
    for (var i = 0; i < count; i++) {
      art += '<ellipse class="s-dark" cx="' + (start + i * pitch) + '" cy="62" rx="' + radius + '" ry="6"/>';
    }
    return art;
  }
  function modernGulfstream(count) {
    return tTail() +
      jet('M16 48L109 44H313Q329 44 350 61Q403 76 394 81L358 85H148Q96 85 16 54Z',
        'M86 75L167 80H392L358 85H146Z', 'M80 60Q155 80 364 70L324 76Q145 81 80 60Z',
        'M306 52H318L320 61H306ZM321 52H331L344 62H324Z') +
      ovalWindows(133, count, 147 / (count - 1), count > 8 ? 6.5 : 7.5) + engine(69, 51, 1.24) +
      wing('M141 77H221L98 98H80Z', 'M80 98L67 74H74L98 98Z', 'M80 98L201 81L98 98Z');
  }
  add('GA5C', modernGulfstream(7));
  add('GLF5 GLF6 GA6C GA8C', modernGulfstream(8));
  add('GA7C', modernGulfstream(10));

  add('C550 C551 C55B C560',
    tail('M62 64L34 4H53L113 56Z', 'M51 17L81 47L61 39Z') +
    path('stab', 'M29 30L48 23H95L63 30Z', true) +
    jet('M16 53L134 40H281Q301 40 331 63Q373 69 395 83Q383 92 331 92H191Q112 92 16 57Z',
      'M110 80L200 85H388L338 92H191Z', 'M106 62L201 75H362L305 80H215Z',
      'M275 49H289L294 63H275ZM293 49L305 52L323 64H299Z') +
    ovalWindows(148, 6, 21, 4.7) + engine(78, 54, 1.28) +
    path('wing', 'M171 85H249L196 103H153Z', true) + path('stab', 'M153 103L231 89L196 103Z'));

  add('C500 C501', group(30, 4, 0.86,
    tail('M65 62L39 4H60L116 54Z', 'M57 18L88 48L67 41Z') +
    path('stab', 'M27 33L49 24H95L59 33Z', true) +
    jet('M18 52L145 38H272Q298 38 331 63Q376 71 395 84Q377 97 324 97H190Q108 97 18 57Z',
      'M104 81L199 90H381L333 97H190Z', 'M99 63L205 76H361L296 82H208Z',
      'M271 48H286L291 64H271ZM291 48L304 52L323 64H297Z') +
    ovalWindows(157, 5, 22, 5.4) + engine(77, 52, 1.38) +
    path('wing', 'M163 89H249L198 109H145Z', true) + path('stab', 'M145 109L228 93L198 109Z')));

  function mainRotor() {
    return path('pylon', 'M212 35L220 9H229L234 35Z', true) +
      path('dark', 'M56 6H216L224 2L233 6H396L391 11H61Z');
  }
  function rotors(x, y) {
    return mainRotor() +
      group(x, y, 1, '<circle class="s-prop" r="25"/>' +
        path('dark', 'M-20 -16L22 11L19 16L-23 -11Z') + '<circle class="s-body" r="5"/>');
  }
  add('B06 B407', group(37, 22, 0.8,
    line('skid', 'M187 85L181 108M268 85L275 108M146 109H303Q315 109 322 100', 5) +
    tail('M42 60L19 21H33L70 58L60 87H49Z', 'M33 31L49 48L39 44Z') +
    path('body', 'M46 45L159 49L188 33L258 36C301 36 344 81 312 91H183L151 66L46 55Z', true) +
    path('wing', 'M165 48L182 25H241L267 40L211 39Z', true) +
    path('dark', 'M179 34L185 28H206L203 34ZM193 49H219V67H193ZM225 45H251V68H225ZM257 45Q287 44 306 72L257 68Z') +
    path('fin2', 'M62 50L157 57L207 74L319 79L308 84L201 79L150 61Z') +
    path('stab', 'M70 54L100 52L116 59L76 60Z') + rotors(40, 48)));

  add('A139', group(35, 22, 0.82,
    tail('M54 60L26 14H44L90 58Z', 'M44 26L65 49L50 40Z') +
    path('body', 'M45 44L165 42L183 30H260Q292 30 321 62Q373 87 322 97H195L149 69L56 55Z', true) +
    path('wing', 'M151 46L178 26H258L277 40Z', true) +
    path('dark', 'M160 38L173 30H194L188 38ZM240 30H257L264 36H244ZM183 53H201V70H183ZM208 51H227V70H208ZM234 49H251V70H234ZM259 46H280L287 71H259ZM286 46L302 53L321 70H295Z') +
    path('fin2', 'M50 48L155 57L190 75L342 78L330 84H191L151 62Z') +
    path('stab', 'M162 89L209 80H235L224 97H188Z', true) +
    path('stab', 'M22 23L45 16H86L61 23Z', true) + rotors(44, 33)));

  function skids() {
    return line('skid', 'M186 87L177 108M273 89L283 108M148 109H305Q316 109 325 100', 5);
  }
  add('EC35', group(41, 22, 0.79, skids() + mainRotor() +
    tail('M58 69L27 20H57L93 62L74 85Z', 'M46 26L74 48L57 42Z') +
    path('body', 'M56 42L163 48L196 31H260C323 32 357 96 301 96H203L154 69L60 60Z', true) +
    path('wing', 'M159 47L179 31L240 25L267 39L193 43Z', true) +
    path('dark', 'M180 39L191 31H208L201 37ZM201 50H222V70L201 67ZM229 46H256V73H229ZM263 45H278Q310 52 318 74H263Z') +
    path('glass', 'M280 49Q302 55 312 70L295 66Z') +
    path('fin2', 'M73 49L160 56Q195 79 319 81Q227 96 157 61Z') +
    path('stab', 'M95 62L111 54H146L137 62Z', true) +
    // Enclosed tail fan rather than a separate two-blade rotor.
    '<circle class="p s-fin" cx="55" cy="58" r="24"/><circle class="s-dark" cx="55" cy="58" r="18"/>' +
    line('strut', 'M39 58H71M55 42V74M44 47L66 69M44 69L66 47', 3) +
    '<circle class="s-body" cx="55" cy="58" r="6"/>'));

  add('AS50 AS55', group(42, 21, 0.8, skids() +
    tail('M47 57L29 18H44L75 51L57 80Z', 'M44 29L62 49L52 46Z') +
    path('body', 'M44 47L157 46L217 33H260C306 35 345 89 299 93H201Q181 89 152 64L46 56Z', true) +
    path('wing', 'M143 47L171 31L217 26L252 37L192 42Z', true) +
    path('dark', 'M152 41L169 31H190L181 39ZM202 52L229 44V68L205 65ZM236 43H256V73H236ZM262 43Q301 49 310 76L267 71Z') +
    path('fin2', 'M63 51L156 53Q209 81 300 85L247 86L193 78L154 58Z') +
    path('stab', 'M74 60L95 48H124L109 59Z', true) + rotors(43, 48)));

  add('S76', group(31, 23, 0.84,
    tail('M48 62L23 16H40L86 56Z', 'M42 28L62 49L48 43Z') +
    path('body', 'M49 48L151 52Q179 34 250 35Q281 35 318 63Q382 84 317 92H198L142 69L55 58Z', true) +
    path('wing', 'M145 53L171 30H232L266 42Z', true) +
    path('dark', 'M161 44L171 33H197L190 41ZM181 56H201V68H181ZM207 54H227V69H207ZM233 52H252V69H233ZM259 48H281L286 68H259ZM286 49L312 65L292 68Z') +
    path('fin2', 'M87 56L155 60Q204 78 340 75L319 81H199L149 65Z') +
    path('stab', 'M176 89L238 83H267L251 94H200Z', true) + rotors(40, 34)));

  add('H60', group(36, 22, 0.78,
    line('strut', 'M106 58L91 92M274 74L285 101', 5) + wheel(92, 91) + wheel(285, 101) +
    tail('M48 50L25 13H41L90 54Z', 'M43 25L67 45L51 38Z') +
    path('body', 'M40 44L163 41L198 35H285L316 61L343 70L329 88H186L132 65L43 55Z', true) +
    path('wing', 'M130 44L164 26H252L279 39L212 51Z', true) +
    path('dark', 'M136 40L156 30H189L180 42ZM223 32H250L263 39H223ZM191 54H211V70H191ZM219 54H239V70H219ZM259 45H282V70H259ZM288 45L309 63L290 69Z') +
    path('fin2', 'M65 49L146 52L190 76H326L316 81H184L143 57Z') +
    path('stab', 'M24 61L52 49H103L82 61Z', true) + rotors(36, 26)));

  // The Chinook's aft rotor sits higher so the disks can overlap.
  add('H47', group(43, 8, 0.88,
    line('strut', 'M119 84L114 102M260 87L263 102', 5) + wheel(114, 104) + wheel(263, 104) +
    path('body', 'M88 43L119 38H264Q304 38 315 79L305 91H129L87 69Z', true) +
    tail('M87 56L91 15H115L155 48Z', 'M100 21L126 44L108 38Z') +
    path('wing', 'M229 43L253 28H277L287 42Z', true) +
    path('pylon', 'M97 18V7H106V18ZM260 30V20H269V30Z', true) +
    path('dark', 'M7 4H200L194 9H12ZM164 17H365L359 22H170Z') +
    path('eng', 'M79 42L102 35L147 38L150 52H92Z', true) +
    path('dark', 'M78 41L99 39L91 50L76 48ZM257 48H275L279 65H257ZM280 48L293 51L306 71L285 65Z') +
    path('fin2', 'M95 61L148 72H306L292 77H146Z') +
    path('stab', 'M102 72L150 78H275L260 88H137Z', true) +
    '<g transform="translate(0 1)">' + ovalWindows(151, 5, 21, 5.8) + '</g>'));

  function citationJet(windows) {
    return tTail() +
      jet('M23 55L136 41H275Q293 42 327 64Q369 68 394 84Q386 93 333 94H175Q122 94 23 59Z',
        'M98 79L194 87H389L333 94H175Z', 'M84 63Q179 81 359 74Q193 94 84 63Z',
        'M270 50H288L292 64H270ZM293 51L318 64H297Z') +
      ovalWindows(246 - (windows - 1) * 19, windows, 19, 4.7) + engine(76, 51, 1.25) +
      path('wing', 'M161 84H240L193 101H145Z', true) + path('stab', 'M145 101L226 87L193 101Z');
  }
  add('C525 C25M', citationJet(4));
  add('C25A', citationJet(5));
  add('C25B C25C', citationJet(6));

  add('C68A',
    tail('M55 54L21 4H44L105 49Z', 'M39 14L76 42L54 32Z') +
    path('stab', 'M23 26L42 17H88L58 26Z', true) +
    jet('M17 51L129 39H300Q316 40 341 60Q391 71 397 82Q384 92 343 92H157Q99 92 17 57Z',
      'M79 76Q144 86 221 86H390L345 92H157Z', 'M96 64Q192 83 365 73L328 80H183Z',
      'M291 48L305 49L309 62H291ZM310 49L333 62H314Z') +
    ovalWindows(145, 7, 20, 5.8) + engine(75, 47, 1.29) +
    wing('M158 83H237L157 102H124Z', 'M124 102L114 87H123L151 102Z', 'M131 102L222 86L157 102Z'));

  add('CL30 CL35', tTail() +
    jet('M17 55L122 40H294Q315 40 344 64Q405 78 393 87Q383 93 343 93H163Q110 93 17 60Z',
      'M83 77L176 86H393L347 93H163Z', 'M93 65Q171 78 367 73Q187 92 93 65Z',
      'M289 49L304 48L309 63H289ZM309 49L319 51L336 64H314Z') +
    ovalWindows(149, 6, 22, 5.6) + engine(72, 48, 1.48) +
    wing('M148 81H229L113 102H90Z', 'M90 102L78 71H86L113 102Z', 'M90 102L212 85L113 102Z'));

  // Falcon trijets have a dorsal intake feeding the center engine.
  function falcon(long) {
    return tail('M50 51L20 4H39L100 48Z', 'M38 14L65 34L49 30Z') +
      path('stab', 'M14 32L39 21H77L48 31Z', true) +
      path('eng', 'M16 48L75 29Q88 30 87 44L54 59H20Z', true) +
      '<ellipse class="s-dark" cx="81" cy="37" rx="4" ry="7"/>' +
      jet('M17 54L117 43H313Q330 44 357 64Q408 78 392 84L360 87H148Q96 87 17 58Z',
        'M84 73L172 81H395L358 87H148Z', 'M78 60L164 73H363L322 77H165Z',
        'M305 50H318L321 61H305ZM322 51L332 53L348 63H326Z') +
      ovalWindows(142, long ? 14 : 12, long ? 10.5 : 12.5, 3.8) + engine(75, 56, 1.14) +
      wing('M141 80H223L96 101H75Z', long ? 'M75 101L64 79H70L96 101Z' : 'M75 101L69 96L96 101Z', 'M75 101L205 84L96 101Z');
  }
  add('F900', falcon(false));
  add('FA7X FA8X', falcon(true));

  // Fixed-gear singles with streamlined wheel pants.
  function fairedWheel(x, y) {
    return wheel(x, y) + group(x, y, 1,
      path('body', 'M-22 0Q-7 -11 5 -9Q15 -7 13 2L-4 3Z', true) +
      path('fin2', 'M-15 -2Q-1 -6 10 -4L11 -1Z'));
  }
  add('SR20 SR22 S22T', group(58, 6, 0.72,
    tail('M44 69L21 5H40Q77 53 122 61Z', 'M36 18L72 53L47 41Z') +
    line('strut', 'M226 93L203 132M315 94L332 132', 6) +
    jet('M24 64Q143 60 180 43C222 23 267 23 290 46L307 58Q371 58 373 72L371 84Q349 104 239 103Q198 103 161 90L24 72Z',
      'M79 76Q216 103 364 87Q321 105 224 102L164 90Z',
      'M43 68Q128 62 236 79Q297 89 365 73Q321 95 226 84Z',
      'M166 58Q198 37 220 37L208 64Q183 63 166 58ZM228 36Q244 32 263 39L274 63L216 64ZM270 40L301 59L281 62Z') +
    path('glass', 'M234 39L255 39L231 61H221Z') +
    path('stab', 'M15 78L52 64H94L51 79Z', true) +
    wing('M164 90Q231 79 274 90L157 105H119Z', 'M120 105L111 98L145 101Z', 'M151 101L249 91L162 105H129Z') +
    path('dark', 'M352 67L368 69V76L354 73Z') + propeller(378, 76, 1.16) +
    fairedWheel(203, 132) + fairedWheel(332, 132)));

  // Cherokee / Archer and conventional-tail Arrow in cruise.
  function cherokee(arrow) {
    return group(57, 6, 0.72,
      tail('M39 71L25 6H48L92 61L136 65Z', 'M39 17L70 55L46 41Z') +
      (arrow ? '' : line('strut', 'M222 94V132M327 95L331 132', 6)) +
      jet('M22 62L143 57L188 35Q197 31 211 31H262L301 56L359 60Q378 63 371 85L357 96L303 102H201L22 72Z',
        'M75 80L214 94L361 91L340 99L300 102H201Z',
        'M41 66L219 73L367 69L340 77H219Z',
        'M160 58L191 40H202V61ZM209 39H256L265 61H209ZM264 40L294 57L273 60Z') +
      path('stab', 'M15 82L32 70L94 69L66 82Z', true) +
      path('wing', 'M168 92Q204 84 266 90L203 108H124Z', true) +
      path('stab', 'M124 108L175 95H192L158 108Z') +
      path('dark', 'M351 66H367V74L353 73ZM310 85H336L330 89H311Z') +
      propeller(377, 76, 1.12) + (arrow ? '' : fairedWheel(222, 132) + fairedWheel(331, 132)));
  }
  add('PA28 P28A P28B', cherokee(false));
  add('P28R P28S', cherokee(true));

  add('C182', group(58, 6, 0.72,
    tail('M47 61L20 5H45L95 55Z', 'M39 17L71 49L49 38Z') +
    line('strut', 'M239 95L222 132M333 97L340 132', 6) +
    jet('M25 57L147 51L195 31H274L311 53L364 59Q378 67 370 89L343 101L229 104L180 89L25 68Z',
      'M72 74L226 94L359 92L343 101L229 104L180 89Z',
      'M33 62L215 72L362 70L316 78H218Z',
      'M159 54L196 39L208 40V61ZM216 39H267L278 65H216ZM275 39L303 56L286 62Z') +
    path('stab', 'M15 73L43 59H94L60 73Z', true) +
    line('strut', 'M266 99L188 37', 5) +
    path('wing', 'M143 30L276 27Q310 28 288 39L158 41Z', true) +
    path('stab', 'M152 33L276 30L193 36Z') +
    path('dark', 'M354 65H369V74H356ZM308 88L327 85L322 92H308Z') +
    propeller(378, 76, 1.16) + fairedWheel(222, 132) + fairedWheel(340, 132)));

  // Caravan: unfaired wheels, belly cargo pod and braced high wing.
  add('C208', group(40, 2, 0.81,
    tail('M47 55L21 5H42L90 46L127 49Z', 'M40 17L76 46L51 35Z') +
    line('strut', 'M211 79L194 119M308 81L316 119', 6) +
    jet('M23 48L113 42L151 33H269L302 52L366 59L373 75L345 84L285 91H157L23 57Z',
      'M80 70L155 83L344 81L283 91H157Z', 'M43 54L147 67H363L328 73H156Z',
      'M121 48H139V61H121ZM146 45H164V61H146ZM171 45H189V61H171ZM196 45H214V61H196ZM221 45H239V61H221ZM247 43H267L274 61H247ZM274 44L296 55L281 60Z') +
    path('stab', 'M16 63L51 50H90L52 63Z', true) +
    path('wing', 'M108 80L288 88L269 104H159Z', true) +
    path('stab', 'M143 92H272L263 100H165Z') +
    line('strut', 'M244 90L179 35', 5) +
    path('wing', 'M127 31L251 30Q269 32 253 39L148 41Z', true) +
    path('dark', 'M313 72L338 71L331 78L312 77ZM351 77H369L356 81Z') +
    propeller(377, 68, 0.93) + wheel(194, 119) + wheel(316, 119)));

  add('DA40', group(49, 6, 0.77,
    tail('M44 69L25 7H49L84 60L122 65Z', 'M44 20L67 54L49 42Z') +
    path('stab', 'M16 13L29 5H83L60 13Z', true) +
    line('strut', 'M225 90L203 121M305 88L326 121', 5) +
    jet('M35 62Q143 64 174 50C226 21 268 24 307 55L360 59Q382 64 369 82Q326 96 238 96Q207 96 169 83L35 70Z',
      'M91 73Q234 97 365 81Q322 96 238 96L170 83Z',
      'M63 66Q145 66 229 80L353 71Q273 91 213 82Z',
      'M169 62Q190 42 222 39L208 69ZM230 38Q264 33 301 58Q270 71 216 69Z') +
    path('glass', 'M235 40L254 41L233 65H220Z') +
    wing('M172 88Q212 79 268 85L153 102H102Z', 'M102 102L87 84H96L124 102Z', 'M112 100L231 87L153 102Z') +
    path('dark', 'M351 65L367 66V72H353Z') + propeller(378, 71, 1.05) +
    fairedWheel(203, 121) + fairedWheel(326, 121)));

  // Pressurized turboprop singles, gear stowed.
  add('PC12', group(20, 1, 0.91,
    tail('M44 68L23 6H47L95 55L138 59Z', 'M43 18L77 51L49 38Z') +
    path('stab', 'M15 14L30 5H85L60 14Z', true) +
    path('fin', 'M40 66L64 95H77L73 68Z', true) +
    jet('M22 59L97 52L143 42H259Q276 42 300 60L365 63L374 78L347 88L277 96H163L22 68Z',
      'M72 77L163 89L347 86L277 96H163Z', 'M39 64L155 77L365 69L326 77L161 82Z',
      'M250 50H268L273 65H250ZM275 52L294 62L280 65Z') +
    ovalWindows(128, 6, 20, 6) +
    path('stab', 'M135 91Q180 82 238 88L220 100H162Z', true) +
    wing('M161 91Q212 82 245 91L135 110H103Z', 'M103 110L86 87H95L121 110Z', 'M113 107L214 92L135 110Z') +
    path('dark', 'M306 74L328 71L324 79H305ZM351 80H370L357 85H350Z') + propeller(378, 71, 1)));

  function daher(winglet) {
    return group(22, 1, 0.9,
      tail('M51 63L26 5H47L103 54L146 56Z', 'M46 18L83 52L54 39Z') +
      jet('M21 56L106 49L165 36H252Q273 37 297 56L367 61L373 78Q347 94 255 96H177L21 65Z',
        'M82 77L178 89L350 85L290 95L176 96Z', 'M47 62Q183 87 361 67L326 77Q162 91 47 62Z',
        'M143 54Q143 49 149 49H159V65H143ZM171 47H188V65H171ZM200 47H217V65H200ZM232 45H253L261 64H232ZM261 45L289 57L269 63Z') +
      path('stab', 'M15 75L52 58H103L57 75Z', true) +
      path('wing', 'M162 90Q202 82 261 88L153 109H114Z', true) +
      path('stab', 'M119 106L224 92L153 109H118Z') +
      (winglet ? path('fin', 'M114 109L97 88H105L136 109Z', true) : '') +
      path('dark', 'M311 73L335 70L331 78L309 80ZM353 79L370 77L360 83H352Z') + propeller(378, 70, 1));
  }
  add('TBM7 TBM8', daher(false));
  add('TBM9', daher(true));

  // Bonanza and twin-engine Baron: shared cabin, distinct empennages and noses.
  function beechPiston(twin, longCabin, vTail) {
    return group(42, 3, 0.8,
      (vTail ? tail('M25 68L15 26H41L104 67Z', 'M34 36L77 60L44 53Z') :
        tail('M47 67L21 4H44L91 52L142 59Z', 'M40 17L76 51L50 39Z')) +
      (twin ? nacelle(321, 71, 0.98) : '') +
      jet(twin ? 'M23 60L126 51L187 32H261Q280 33 305 57Q373 60 387 79Q373 102 259 102H189L23 70Z' :
        'M23 60L126 51L187 32H261Q280 33 305 57L366 62Q381 79 361 94L263 102H189L23 70Z',
        'M80 80L195 95L351 92L265 102H189Z', 'M39 65L185 78L361 72L325 80L187 84Z',
        (longCabin ? 'M137 58L166 48V67H137Z' : '') +
        'M174 47L189 40H209V67H174ZM217 40H256L265 67H217ZM264 40L298 59L272 65Z') +
      (vTail ? tail('M23 69L16 32H43L96 70Z', 'M28 42L72 64L36 56Z') :
        path('stab', 'M15 79L48 62H101L54 79Z', true)) +
      path('wing', 'M151 91Q220 82 277 90L159 112H106Z', true) +
      path('stab', 'M110 110L242 92L159 112Z') +
      (twin ? nacelle(291, 86, 1.02) :
        path('dark', 'M348 68H367V76H353ZM302 87L326 84L321 91H304Z') + propeller(377, 78, 1.16)));
  }
  add('BE33', beechPiston(false, false, false));
  add('BE35', beechPiston(false, false, true));
  add('BE36', beechPiston(false, true, false));
  add('BE55', beechPiston(true, false, false));
  add('BE58', beechPiston(true, true, false));


  // Representative passenger layouts, port side only. The ventral stairs
  // and tailcone exits of rear-engined jets aren't side doors.
  function a220(stretch) {
    return tail('M51 53L24 5H41Q76 41 98 48Z', 'M39 14L74 42L53 33Z') +
      jet('M15 51L91 46H324Q350 46 370 60Q396 71 395 76Q393 84 352 84H121Q82 84 15 56Z',
        'M50 69Q98 78 153 78H361L392 77Q385 84 352 84H121Q88 84 50 69Z',
        'M60 54Q95 68 142 68H353L335 71H132Q95 71 60 54Z',
        'M340 55Q345 50 358 54L371 62L346 63Q339 62 340 55Z') +
      path('glass', 'M343 56L351 54L352 61H344ZM353 54L359 56L367 61H354Z') +
      // Forward and rear doors plus a single overwing hatch.
      cabin(61, [stretch ? 91 : 99, 328], stretch ? 7 : 8, { hatches: [198] }) +
      path('stab', 'M15 65L52 54H80L32 67Z', true) +
      path('pylon', 'M193 76H247L260 91H218Z', true) + engine(221, 92, 1.16) +
      wing('M155 76H230L121 94H104Z', 'M104 94L92 70H100L121 94Z', 'M104 94L210 80L121 94Z');
  }
  add('BCS1', a220(false));
  add('BCS3', a220(true));

  // A340-200/300: four floor-level doors, no overwing hatches.
  add('A342 A343',
    tail('M52 48L23 4H44L96 46Z', 'M40 14L77 39L54 30Z') +
    jet('M15 48L89 44H339Q360 44 376 59Q395 65 395 72Q395 83 360 83H115Q81 83 15 53Z',
      'M51 68Q95 76 143 76H364L393 74Q388 83 360 83H115Q84 83 51 68Z',
      'M55 54Q92 66 143 66H370L352 69H136Q90 69 55 54Z',
      'M348 54L356 52L357 59L349 60ZM358 52H365L374 59H359Z') +
    cabin(59, [85, 146, 253, 334], 6, { scale: 0.76 }) +
    path('stab', 'M16 63L52 52H79L35 65Z', true) +
    path('pylon', 'M153 78L192 80L206 91H174ZM213 76H249L264 93H232Z', true) +
    engine(172, 92, 0.78) + engine(231, 95, 0.86) +
    wing('M145 74H237L110 90H94Z', 'M94 90L86 72H92L110 90Z', 'M94 90L219 77L110 90Z'));

  // Douglas twins: two overwing hatches. The long MD-80 has an aft
  // galley door on this side as well as the forward boarding door.
  function douglasTwin(short) {
    return tail('M42 58L31 9H50L88 53Z', 'M44 18L68 44L49 34Z') +
      path('stab', 'M15 14L32 6H72L47 14Z', true) +
      jet('M16 56L86 51H338Q361 51 375 64Q395 70 395 76Q393 84 356 84H119Q76 84 16 62Z',
        'M62 76Q103 80 160 79H365L392 77Q388 84 356 84H119Q91 84 62 76Z',
        'M75 63L128 70H365L340 73H125Z',
        'M346 58H353V65L346 64ZM355 58H362L373 65H355Z') +
      cabin(64, short ? [332] : [124, 332], short ? 8.5 : 6.5,
        { span: [124, 332], hatches: [176, 189], scale: 0.92 }) +
      path('pylon', 'M45 56L94 51L102 65H50Z', true) +
      (short ? engine(74, 56, 0.97) :
        path('eng', 'M39 51L101 48Q108 49 103 65L39 62Z', true) +
        path('body', 'M49 52L97 50V53L49 55Z') +
        path('dark', 'M37 52H46V62H37ZM49 59L98 61L101 65L49 62ZM103 49C108 50 108 64 103 65C99 64 99 50 103 49Z')) +
      wing('M133 77H211L117 97H98Z', 'M98 97L106 92L117 97Z', 'M98 97L194 81L117 97Z');
  }
  add('B712', douglasTwin(true));
  add('MD80 MD81 MD82 MD83 MD88', douglasTwin(false));

  // 727-200: second floor-level exit ahead of the two wing hatches.
  add('B722',
    tail('M35 59L26 9H45L88 55Z', 'M39 17L62 39L45 33Z') +
    path('stab', 'M15 13L29 5H67L44 13Z', true) +
    path('eng', 'M19 53L44 43Q53 33 83 34Q88 39 83 49L57 56H19Z', true) +
    path('dark', 'M18 52H29V61H18ZM83 35C88 36 88 48 83 49C79 48 79 36 83 35Z') +
    jet('M26 55L94 50H348Q363 50 376 62Q395 68 395 73Q394 83 352 84H128Q85 84 26 61Z',
      'M65 74L136 79H362L391 76Q384 84 352 84H128Q92 84 65 74Z',
      'M77 61L126 70H367L342 73H124Z',
      'M352 56H358V63H352ZM360 56H366L374 63H360Z') +
    cabin(64, [236, 339], 6.5, { span: [123, 339], hatches: [172, 185], scale: 0.9 }) +
    path('eng', 'M48 54L111 52Q118 57 112 69L48 67Z', true) +
    path('body', 'M55 55L107 54V57L55 58Z') +
    path('dark', 'M42 56H52V66H42ZM112 53C117 54 117 68 112 69C108 68 108 54 112 53Z') +
    wing('M135 77H217L104 98H87Z', 'M87 98L96 92L104 98Z', 'M87 98L201 81L104 98Z'));

  // ERJ-145: forward airstair and one overwing exit.
  function erj145(xr) {
    return tail('M47 65L30 11H49L95 57Z', 'M44 21L74 49L54 39Z') +
      path('stab', 'M15 15L31 7H70L46 15Z', true) +
      jet('M18 57L109 54H319Q345 54 365 67Q395 76 395 80Q391 85 350 85H131Q88 85 18 61Z',
        'M73 76L142 81H391L350 85H131Q104 85 73 76Z',
        'M79 64L142 72H345L326 75H138Z', 'M332 60H342L344 67H332ZM344 60L351 61L362 67H346Z') +
      cabin(66, [316], 10, { span: [127, 316], hatches: [196] }) +
      path('pylon', 'M56 58L102 53L112 70H61Z', true) + engine(82, 60, 0.82) +
      wing('M146 79H222L134 99H114Z', xr ? 'M114 99L102 78H108L134 99Z' : 'M114 99L122 94L134 99Z', 'M114 99L206 83L134 99Z');
  }
  add('E145', erj145(false));
  add('E45X', erj145(true));

  // E2: end doors, one wing hatch on the -190, two on the -195.
  function embraerE2(stretch) {
    return tail('M51 54L26 5H44L96 50Z', 'M40 14L78 44L55 34Z') +
      jet('M16 52L91 48H332Q355 48 373 62Q395 71 395 76Q390 84 354 84H116Q83 84 16 56Z',
        'M52 69Q98 78 149 78H361L392 77Q385 84 354 84H116Q85 84 52 69Z',
        'M61 55Q93 69 143 69H353L330 72H137Q92 72 61 55Z',
        'M343 56L352 55L354 62L343 63ZM354 55L361 56L371 63L356 62Z') +
      cabin(62, [stretch ? 87 : 94, 328], stretch ? 7 : 8, { hatches: stretch ? [197, 210] : [204] }) +
      path('stab', 'M16 66L55 55H81L35 68Z', true) +
      path('pylon', 'M202 76H252L266 92H224Z', true) + engine(228, 92, 1.18) +
      wing('M162 76H239Q152 96 111 94L94 91Z', 'M94 91L77 85L112 89L119 94Z', 'M94 91Q151 91 221 80Q139 99 94 91Z');
  }
  add('E290', embraerE2(false));
  add('E295', embraerE2(true));

  // Passenger DC-10: four floor-level doors; plain tips, no MD-11 winglets.
  add('DC10',
    tail('M44 51L26 4H46L95 49Z', 'M40 11L67 32L53 28Z') +
    path('pylon', 'M36 34H79L103 51H45Z', true) + engine(37, 33, 1.02) +
    jet('M16 49L99 43H334Q357 43 374 58Q395 66 395 73Q394 84 351 84H118Q78 84 16 54Z',
      'M51 69Q96 77 143 77H365L392 75Q384 84 351 84H118Q86 84 51 69Z',
      'M52 54Q89 66 139 66H372L351 69H131Q87 69 52 54Z',
      'M344 51H351L352 59H344ZM353 51H361L372 59H354Z') +
    cabin(59, [94, 153, 249, 331], 6.5, { scale: 0.82 }) +
    path('stab', 'M15 64L53 53H80L37 66Z', true) +
    path('pylon', 'M189 76H239L257 93H213Z', true) + engine(220, 93, 1.05) +
    wing('M141 75H226L101 95H81Z', 'M81 95L91 89L101 95Z', 'M81 95L210 78L101 95Z'));

  // Oversize freighters. The Beluga's flight deck sits below its nose cargo door.
  function beluga(xl) {
    return tail('M54 56L27 5H46L108 48Z', 'M42 15L77 42L54 33Z') +
      jet(xl ? 'M17 53L73 43Q91 27 118 27H351Q396 27 384 67Q403 74 389 83Q376 91 344 91H133Q80 91 17 58Z'
        : 'M17 53L78 44Q119 28 162 28H329Q394 28 381 65Q411 80 380 90H132Q95 90 17 58Z',
        'M73 77Q119 84 164 84H386L366 91H129Z', 'M65 54Q132 71 327 64L308 69Q133 78 65 54Z',
        'M350 68H361V75H350ZM363 68H374L382 75H364Z') +
      line('strut', 'M321 28Q346 41 344 64H381', 1.4) +
      path('stab', 'M17 67L60 54H88L42 68Z', true) +
      path('fin', 'M32 70L25 45H32L47 66L42 76Z', true) +
      path('pylon', 'M204 79H251L261 96H225Z', true) + engine(232, 97, 0.97) +
      wing('M152 78H239L125 96H105Z', 'M105 96L98 81H103L125 96Z', 'M105 96L222 81L125 96Z');
  }
  add('A3ST', beluga(false));
  add('A337', beluga(true));

  add('BLCF', tail('M52 52L22 4H42L101 44Z', 'M40 14L82 42L58 34Z') +
    jet('M16 49L78 43Q95 26 136 26H296Q315 26 329 39H351Q368 39 378 55C405 65 401 82 361 84H113Q76 84 16 54Z',
      'M67 74L147 78H390L360 84H113Z', 'M53 55Q142 68 378 63L344 68H143Z',
      'M348 45H357L358 51H348ZM360 45H367L375 52H361Z') +
    line('strut', 'M114 29L110 83M330 40L345 63', 1.4) +
    path('stab', 'M16 63L46 52H75L34 64Z', true) + fourEngines() +
    path('wing', 'M149 72H240L106 89H92Z', true));

  // High-wing transports: only the near-side engine row is visible.
  function highPods() {
    return path('pylon', 'M141 53H169L189 75H163ZM202 45H237L252 67H222Z', true) +
      engine(221, 72, 1.05) + engine(156, 80, 1.02);
  }
  add('C5M', tTail() +
    jet('M16 50L112 39H332Q358 39 375 56Q419 71 372 86H127L16 54Z',
      'M89 75L128 79H387L371 86H127Z', 'M52 51L126 62H377L352 65H125Z',
      'M331 45H342V52H331ZM345 45H354L357 53H346ZM357 46L370 54H361Z') +
    line('strut', 'M347 59L356 85M100 61L123 83', 1.3) +
    path('stab', 'M119 82L153 75H261L283 85L255 91H144Z', true) + highPods() +
    path('wing', 'M148 45L173 36H224L248 45L106 66H87Z', true) + path('stab', 'M87 66L225 48L106 66Z'));

  add('A124', tail('M51 53L21 4H43L111 48Z', 'M39 14L82 41L56 31Z') +
    jet('M16 49Q85 40 120 40H329Q353 40 371 53Q412 66 386 81Q370 90 346 90H132L16 54Z',
      'M99 79H388L347 90H133Z', 'M43 51Q147 63 389 60L379 65H133Z',
      'M328 46H337V53H328ZM340 46H350L352 53H341ZM353 47L366 54H355Z') +
    path('stab', 'M19 62L49 51H82L36 63Z', true) + line('strut', 'M344 57L356 88', 1.3) +
    path('stab', 'M113 83L153 77H258L295 87L264 96H149Z', true) + highPods() +
    path('wing', 'M155 42H240L108 64H89Z', true) + path('stab', 'M89 64L218 46L108 64Z'));

  add('A400', group(38, 9, 0.84, tTail() +
    jet('M16 49L130 41H318Q347 41 367 65Q422 94 368 103H135L16 56Z',
      'M96 86L158 96H389L369 103H135Z', 'M56 57L140 75H382L361 80H140Z',
      'M315 52H326V65H315ZM330 52H342L346 65H332ZM346 54L361 66H351Z') +
    path('stab', 'M106 88L142 80H246L276 100L151 107Z', true) +
    path('wing', 'M138 53L178 36H237L247 45L126 62Z', true) +
    nacelle(271, 62, 1.26) + nacelle(208, 69, 1.22)));

  add('K35R K35E', tail('M45 58L22 4H38L99 56Z', 'M36 15L72 42L51 34Z') +
    jet('M19 55L88 51H343Q364 51 376 66Q419 81 365 84H114Q77 84 19 59Z',
      'M72 75L153 80H385L364 84H114Z', 'M57 60L134 69H373L356 72H135Z',
      'M344 58H356V65H344ZM359 58H366L375 66H360Z') +
    path('stab', 'M20 65L54 55H77L40 67Z', true) +
    path('pylon', 'M102 79L21 99H13L82 74Z', true) + path('fin', 'M17 98L43 86L51 92L39 100Z') +
    fourEngines() + path('wing', 'M157 76H236L113 92H95Z', true));

  add('E2', group(35, 6, 0.84,
    tail('M47 78L28 20H49L87 69Z', 'M43 32L68 64L49 49Z') +
    path('stab', 'M19 70L47 57H110L55 74Z', true) +
    jet('M25 63L116 55H320Q346 55 361 77Q416 91 374 105H153L25 70Z',
      'M104 90L172 99H388L373 105H153Z', 'M72 69L156 84H374L354 88H161Z',
      'M306 63H321V78H306ZM325 63H336L342 78H326ZM341 66L355 78H346Z') +
    path('pylon', 'M128 58L155 25H172L155 57ZM192 55L176 26H192L221 55Z', true) +
    path('wing', 'M134 58L170 49H254L270 59Z', true) + nacelle(279, 72, 1.05) +
    '<ellipse class="p s-body" cx="164" cy="21" rx="103" ry="14"/>' +
    path('stab', 'M62 22Q159 40 266 22Q247 35 165 35Q89 35 62 22Z')));

  // Osprey in transition, near nacelle tilted partway up.
  add('V22', group(56, 12, 0.72,
    tail('M42 88L23 29H48L90 89Z', 'M43 43L65 75L48 62Z') +
    jet('M23 78L115 69H301Q335 69 368 100Q412 121 365 129H148L23 83Z',
      'M118 117L188 122H388L360 129H148Z', 'M78 83L153 102H364L353 107H151Z',
      'M287 78H305V98H287ZM309 78H325L330 98H310ZM330 81L361 101H337Z') +
    path('stab', 'M18 92L51 74H110L68 93Z', true) +
    path('stab', 'M107 115L162 108H256L281 130H162Z', true) +
    path('wing', 'M103 77L149 59L244 60L254 72Z', true) +
    '<g transform="translate(231 54) rotate(-47)">' +
      path('eng', 'M-98 -5L-69 -20L-15 -17L-6 -10V11L-31 16L-94 10Z', true) +
      path('dark', 'M-93 -3L-79 -11L-74 9H-95ZM-28 7L-10 5L-15 12H-28Z') +
      '</g><g transform="translate(231 54) rotate(-47)">' + propeller(0, 0, 1.45) + '</g>'));

  add('P8', tail('M52 55L24 5H40L88 43L120 52Z', 'M38 15L72 43L53 35Z') +
    jet('M17 52L85 49H345Q363 49 375 61Q397 67 397 73Q397 83 351 85H126Q81 85 17 57Z',
      'M41 65Q95 79 145 79H351L390 78Q379 85 351 85H126Q86 85 41 65Z',
      'M47 55Q87 70 139 70H367L334 73H136Z', 'M352 56H358V62H352ZM360 56H365L373 62H360Z') +
    '<circle class="s-dark" cx="116" cy="63" r="4"/><circle class="s-dark" cx="294" cy="63" r="4"/>' +
    path('stab', 'M16 67L55 57H82L37 68Z', true) +
    path('pylon', 'M198 78H244L262 92H218ZM133 49L135 40L144 49ZM276 49L282 43L286 49Z', true) +
    engine(231, 94, 0.87) + wing('M158 78H232L117 94H97Z', 'M97 94L74 88L117 94Z', 'M117 94H97L211 81Z'));

  // ATR 42: rear boarding stairs, small forward exit behind the baggage bay.
  add('AT43 AT44 AT46 AT45',
    tail('M45 55L28 10H51L93 43L121 48Z', 'M42 16L81 42L54 32Z') +
    path('stab', 'M15 13L34 5H84L52 13Z', true) +
    jet('M19 50L111 45H329Q350 45 373 62Q395 70 395 78Q393 90 344 91H133Q81 91 19 56Z',
      'M63 76Q101 85 149 84H361L390 82Q378 91 344 91H133Q96 91 63 76Z',
      'M53 56Q101 73 145 73H370L337 77H143Q95 75 53 56Z',
      'M336 53L347 54V63H336ZM350 54L357 55L370 63H350Z') +
    cabin(65, [104], 12, { span: [116, 288], hatches: [288], scale: 1.34 }) +
    path('stab', 'M124 85Q161 76 228 83L247 89L226 94H150Z', true) +
    path('wing', 'M131 50L157 39H225L244 49Z', true) +
    path('fin', 'M132 50L156 41L180 44Z') + nacelle(256, 56, 0.92));

  // Classic Dash 8: airstair ahead of the wing, hatch aft of the long gear pod.
  function regionalDashClassic(series300) {
    return tail('M46 54L32 10H54L92 43L118 47Z', 'M45 16L76 39L52 30Z') +
      path('stab', 'M16 13L34 5H89L57 13Z', true) +
      jet('M20 51L99 46H330Q350 46 369 63L385 70C395 75 395 84 375 87H119Q84 87 20 57Z',
        'M64 74L132 81H387L375 87H119Q95 87 64 74Z',
        'M54 58L135 72H361L341 75H134Z',
        'M335 53H346L347 63H335ZM349 54L355 55L366 63H350Z') +
      cabin(65, [316], series300 ? 11 : 14, {
        span: [series300 ? 99 : 113, 316], hatches: [series300 ? 120 : 127], scale: 1.22
      }) +
      path('wing', 'M143 48L158 39H220L241 49Z', true) +
      path('eng', 'M103 50L178 43L212 48L200 68L138 61Z', true) +
      path('dark', 'M109 51L174 55L197 66L140 60Z') + nacelle(251, 56, 0.92);
  }
  add('DH8A DH8B', regionalDashClassic(false));
  add('DH8C', regionalDashClassic(true));

  // Saab 340: low tailplane, tapered dorsal fillet and short, low-set wing.
  add('SF34',
    tail('M42 60L23 7H45L78 37L140 49Z', 'M36 14L71 42L47 33Z') +
    jet('M17 53L105 47H315Q341 47 363 65Q395 73 395 81Q391 89 348 89H131Q86 89 17 58Z',
      'M69 76L150 83H383L347 89H131Q98 89 69 76Z',
      'M60 58L129 71H360L331 75H130Z',
      'M324 54L336 55L338 65H324ZM339 55L347 57L360 65H341Z') +
    cabin(64, [303], 14, { span: [115, 303], hatches: [199], scale: 1.25 }) +
    path('stab', 'M15 66L56 54H91L38 67Z', true) +
    wing('M146 81L226 78L172 97H132Z', 'M132 97L141 91L153 97Z', 'M135 96L209 83L171 97Z') +
    path('eng', 'M145 80L202 73L225 86L183 91Z', true) + nacelle(261, 78, 0.68));

  // Brasilia: T-tail, pointed nose and underslung ventral fairing.
  add('E120',
    tail('M44 59L28 11H50L99 48L124 51Z', 'M43 18L81 47L52 35Z') +
    path('stab', 'M15 14L29 5H79L53 14Z', true) +
    jet('M19 54L96 49H309Q333 49 354 63C375 70 395 76 395 81Q393 88 338 89H124Q83 89 19 59Z',
      'M65 75Q113 84 153 83H384L338 89H124Q96 89 65 75Z',
      'M55 60L137 71H354L327 74H135Z',
      'M315 55L328 56L330 64H315ZM331 56L339 57L352 64H333Z') +
    cabin(64, [296], 15, { span: [117, 296], hatches: [192], scale: 1.22 }) +
    path('stab', 'M110 86L180 81L238 86L211 94H150Z', true) +
    wing('M143 82H219L163 99H124Z', 'M124 99L134 93L145 99Z', 'M126 98L198 85L163 99Z') +
    path('pylon', 'M142 82L195 75L218 88L173 91Z', true) + nacelle(249, 76, 0.72));

  // Wheeled long-nose Twin Otter: paired rear door leaves and separate crew door.
  add('DHC6',
    tail('M37 53L28 5H52L75 34L124 42Z', 'M41 12L68 37L44 29Z') +
    line('strut', 'M198 79L182 98M329 78L335 99', 5) +
    jet('M18 46L122 39H304Q318 39 337 59Q391 66 395 74Q395 82 341 83H141L18 52Z',
      'M86 69L151 78H380L341 83H141Z', 'M63 52L148 67H372L345 71H146Z',
      'M295 46H312L315 59H295ZM315 47L322 48L334 59H318Z') +
    cabin(58, [130, 146], 15, { span: [161, 280], hatches: [249], scale: 1.8 }) +
    '<rect x="291" y="43" width="26" height="34" rx="3" fill="none" stroke="var(--s-pylon)" stroke-width="1.5"/>' +
    path('stab', 'M15 56L41 45H82L39 57Z', true) +
    path('wing', 'M145 42L166 32H247L253 41Z', true) +
    line('strut', 'M166 42L213 82', 4) + nacelle(273, 49, 0.57) +
    wheel(182, 98) + group(335, 99, 0.76, wheel(0, 0)));

  // CRJ100/200: short cabin, one wing hatch, tall canted winglet.
  add('CRJ1 CRJ2',
    tail('M47 62L27 10H48L94 52L114 56Z', 'M41 18L74 48L51 36Z') +
    path('stab', 'M15 14L30 5H73L47 14Z', true) +
    jet('M19 55L110 51H327Q347 51 367 65Q395 75 395 80Q391 86 348 86H130Q86 86 19 60Z',
      'M66 74L145 81H388L348 86H130Q100 86 66 74Z',
      'M77 62L142 71H346L322 74H141Z',
      'M333 57H344L345 65H333ZM347 57L354 58L364 65H348Z') +
    cabin(66, [317], 12, { span: [139, 317], hatches: [199], scale: 1.06 }) +
    path('pylon', 'M58 55L111 52L127 72H72Z', true) + engine(84, 59, 1.02) +
    wing('M140 80H222L124 100H104Z', 'M104 100L94 78H101L124 100Z', 'M105 99L197 84L124 100Z'));

  // ERJ-135: one forward door and a single hatch, plain swept tips.
  add('E135',
    tail('M43 61L29 10H51L99 54Z', 'M43 18L76 46L52 33Z') +
    path('stab', 'M15 15L31 6H77L49 15Z', true) +
    jet('M18 55L106 51H306Q333 51 357 65L382 74C395 79 395 87 361 87H127Q87 87 18 60Z',
      'M68 75L141 82H390L361 87H127Q101 87 68 75Z',
      'M70 61L140 71H347L318 74H139Z',
      'M320 57H331L333 65H320ZM334 57L342 58L354 65H336Z') +
    cabin(65, [301], 12.5, { span: [137, 301], hatches: [187], scale: 1.1 }) +
    path('pylon', 'M55 56L104 51L125 71H65Z', true) + engine(87, 58, 0.94) +
    wing('M136 81H214L125 101H102Z', 'M102 101L113 95L125 101Z', 'M103 100L192 85L125 101Z'));

  // BAe 146 / Avro RJ: two visible suspended engines and floor-level end doors.
  function regionalWhisperJet(size) {
    var inset = size * 6;
    return tail('M48 56L31 10H53L103 46Z', 'M45 17L82 43L57 33Z') +
      path('stab', 'M15 14L34 5H88L54 14Z', true) +
      jet('M18 48L98 43H334Q359 43 375 59Q395 66 395 76Q394 90 349 91H127Q79 91 18 56Z',
        'M56 73Q103 85 153 84H358L391 80Q380 91 349 91H127Q91 91 56 73Z',
        'M54 55L126 72H372L345 76H125Z',
        'M343 50H354L355 59H343ZM357 50L364 51L373 59H358Z') +
      cabin(65, [101 - inset, 319 + inset], 11 - size, { scale: 1.31 }) +
      path('stab', 'M117 85Q170 75 242 85L228 95H147Z', true) +
      path('wing', 'M126 50L169 36H238L254 46Z', true) +
      path('pylon', 'M192 44H228L238 64H202Z', true) + engine(216, 67, 1.03) +
      path('pylon', 'M134 52L165 46L177 66H144Z', true) + engine(150, 70, 0.96) +
      wing('M167 39L244 44L128 55H105Z', 'M105 55L114 49L128 55Z', 'M107 54L223 44L128 55Z');
  }
  add('B461 RJ70', regionalWhisperJet(-1));
  add('B462 RJ85 AR85', regionalWhisperJet(0));
  add('B463 RJ1H', regionalWhisperJet(1));

  // Fokker: forward stairs, one wing exit on the 70 and two on the 100.
  function regionalFokkerJet(longBody) {
    return tail('M46 60L26 10H50L93 44L123 52Z', 'M41 16L77 44L51 33Z') +
      path('stab', 'M15 14L31 5H80L51 14Z', true) +
      jet('M18 54L107 48H332Q355 48 373 63Q395 70 395 77Q393 87 350 88H125Q78 88 18 61Z',
        'M63 76Q111 83 148 82H384L350 88H125Q93 88 63 76Z',
        'M61 59L141 70H365L342 73H140Z',
        'M341 55H351L352 63H341ZM354 55L361 56L370 63H355Z') +
      cabin(64, [322], longBody ? 8 : 10, {
        span: [longBody ? 122 : 132, 322], hatches: longBody ? [183, 195] : [192], scale: 1.13
      }) +
      path('pylon', 'M49 52L108 50L119 70H68Z', true) +
      path('eng', 'M43 49L104 46Q116 47 111 70L43 66Z', true) +
      path('body', 'M50 51L104 48V52L50 54Z') +
      path('dark', 'M34 52H46V64H34ZM48 61L106 65L109 70L48 66ZM110 48C116 49 116 69 110 70C105 69 105 49 110 48Z') +
      wing('M133 80H218L121 100H99Z', 'M99 100L108 94L121 100Z', 'M100 99L195 84L121 100Z');
  }
  add('F70', regionalFokkerJet(false));
  add('F100', regionalFokkerJet(true));

  // Vision Jet: the single dorsal intake sits between the cabin and the V-tail.
  add('SF50',
    path('stab', 'M55 60L16 13H39L113 56Z', true) +
    path('fin', 'M49 65L30 91H46L92 70Z', true) +
    jet('M22 58L137 45L211 32Q252 25 285 34Q308 39 341 64C364 70 395 75 395 84Q392 96 327 98H209Q158 97 117 83L22 65Z',
      'M78 74Q172 91 233 90L392 86Q378 97 327 98H209Q160 97 117 83Z',
      'M55 62Q140 78 224 79L365 76Q255 89 190 84Q128 79 55 62Z',
      'M161 55Q163 49 186 46L184 68L165 66ZM192 45L219 41V69H190ZM226 40Q246 36 261 38L266 68H226ZM270 39Q299 40 331 65L274 68Z') +
    path('pylon', 'M102 54L128 27L196 30L220 43Z', true) +
    path('dark', 'M79 24L110 21V38L79 35Z') +
    path('eng', 'M94 21Q127 10 184 14C195 15 195 41 184 43L94 37Z', true) +
    path('body', 'M101 22Q138 13 177 17L175 21Z') +
    path('dark', 'M98 33L179 38L184 43L98 37ZM185 16C191 16 192 40 185 41C179 40 179 17 185 16Z') +
    tail('M34 65L22 5H43L96 60L114 70Z', 'M34 15L76 54L43 39Z') +
    path('wing', 'M147 86Q194 82 242 87L190 104H134Z', true) +
    path('stab', 'M134 104L227 89L190 104Z') + path('fin', 'M134 104L127 92H136L154 104Z', true));

  // HondaJet: a narrow strut rises from the wing, not the aft fuselage.
  add('HDJT',
    tail('M46 59L30 9H58L100 53Z', 'M46 17L81 48L56 39Z') +
    path('stab', 'M15 13L37 5H86L57 14Z', true) +
    jet('M22 56Q68 54 148 40L262 38C288 38 304 42 321 59C334 70 377 64 395 83Q389 94 328 95H172Q117 95 22 61Z',
      'M73 77Q147 90 227 88L391 85Q379 94 328 95H172Q128 94 73 77Z',
      'M56 60Q145 83 354 74L322 80Q162 88 56 60Z',
      'M269 46Q279 44 289 47L293 62L269 64ZM294 48Q306 51 319 63H298Z') +
    ovalWindows(176, 4, 24, 6.8) +
    path('pylon', 'M127 43L147 39L178 89H147Z', true) +
    path('stab', 'M142 49L173 87H158Z') + engine(107, 34, 1.31) +
    wing('M144 85Q181 81 234 86L170 102H127Z', 'M128 102L110 80H120L151 102Z', 'M128 102L221 87L170 102Z'));

  // PC-24: large aft cargo hatch and a nearly straight, plain-tipped wing.
  add('PC24',
    tail('M40 59L27 9H49L92 49L132 54Z', 'M40 17L76 48L46 34Z') +
    path('stab', 'M15 14L33 5H81L54 14Z', true) +
    jet('M18 53L134 40H285Q310 40 337 63Q387 73 395 83Q389 94 346 95H148Q108 93 18 59Z',
      'M70 78Q127 88 177 88H389Q378 95 346 95H148Q118 94 70 78Z',
      'M71 61L161 76L370 72L334 79H157Z', 'M283 47H301L304 63H282ZM306 49L330 63H309Z') +
    line('strut', 'M125 83V50Q125 46 130 46H165Q170 46 170 51V83ZM251 85V50Q251 46 256 46H268Q273 46 273 50V85Z', 1.4) +
    ovalWindows(140, 7, 20, 5.5) + engine(69, 54, 1.32) +
    path('wing', 'M140 86Q185 82 239 86L204 102H151Z', true) +
    path('stab', 'M151 102L228 88L204 102Z') + path('fin', 'M151 102L147 98L167 100L174 102Z'));

  // Citation X: high stabilizer, large fan cases and steep wing sweep.
  add('C750',
    tail('M53 58L19 5H42L98 45L138 51Z', 'M34 12L80 42L55 34Z') +
    path('stab', 'M15 23L41 15H81L54 23Z', true) +
    jet('M17 54L133 44H289Q316 44 343 64Q381 71 395 82Q389 88 337 90H172Q118 90 17 59Z',
      'M79 77L162 84H391L337 90H172Q123 90 79 77Z', 'M90 66Q178 79 373 72L337 77H167Z',
      'M296 50L310 51L314 64H295ZM315 52L336 64H319Z') +
    ovalWindows(155, 7, 18, 4.6) + engine(75, 48, 1.6) +
    path('wing', 'M139 81Q192 78 241 82L108 104H82Z', true) +
    path('stab', 'M82 104L218 84L108 104Z') + path('fin', 'M82 104L76 100L116 99L108 104Z'));

  add('C56X',
    tail('M39 60L26 5H48L91 45L125 51Z', 'M38 14L75 44L45 33Z') +
    jet('M19 54L130 40H281Q306 41 332 64Q378 70 395 84Q382 93 343 93H154Q105 92 19 59Z',
      'M83 80Q140 89 203 87H388L343 93H154Q121 92 83 80Z', 'M81 61L167 75H364L336 80H166Z',
      'M281 48H299L303 63H281ZM304 50L325 63H308Z') +
    ovalWindows(146, 7, 19, 5.1) + engine(79, 53, 1.23) +
    path('stab', 'M15 57L42 48H89L54 58Z', true) +
    path('wing', 'M149 84H231L201 102H147Z', true) + path('stab', 'M147 102L219 87L201 102Z'));

  // Phenom cabin lights have a broad shoulder and a tapered lower edge.
  function phenomLights(first, count, pitch) {
    var art = '';
    for (var i = 0; i < count; i++) {
      art += group(first + pitch * i, 62, 1,
        path('dark', 'M-7 -3Q-7 -8 0 -8Q7 -8 7 -3L5 5Q0 10 -5 5Z'));
    }
    return art;
  }
  add('E50P',
    tail('M48 58L27 9H51L105 51Z', 'M41 16L81 44L52 34Z') +
    path('stab', 'M15 14L34 5H88L60 14Z', true) +
    jet('M21 52L134 37H264Q294 37 321 61Q380 71 395 86Q384 97 317 97H161Q112 96 21 58Z',
      'M78 80Q154 93 230 90L391 88Q371 97 317 97H161Z', 'M90 64Q158 83 365 75L328 82H168Z',
      'M261 46Q274 43 284 47L290 63L261 65ZM289 48L314 62L295 63Z') +
    phenomLights(151, 4, 26) + engine(77, 51, 1.38) +
    path('wing', 'M144 87Q183 83 232 88L190 104H141Z', true) + path('stab', 'M141 104L220 89L190 104Z'));

  add('E55P', tTail() +
    jet('M17 53L126 41H285Q311 41 338 63Q380 71 395 84Q381 93 337 94H158Q115 93 17 58Z',
      'M78 79Q153 90 232 87H388L337 94H158Z', 'M77 63Q171 81 367 74L332 80H168Z',
      'M284 49Q293 46 304 49L309 63L283 65ZM309 50L331 63H314Z') +
    phenomLights(141, 6, 22) + engine(74, 52, 1.24) +
    wing('M142 84H236L156 102H121Z', 'M121 102L105 81H113L142 102Z', 'M121 102L220 87L156 102Z'));

  add('CL60',
    tail('M43 54L28 10H50L93 44L120 49Z', 'M41 17L76 43L52 35Z') +
    path('stab', 'M15 14L34 5H79L52 14Z', true) +
    jet('M16 51L126 38H301Q321 39 344 61C362 67 392 70 395 83Q392 95 346 96H153Q102 94 16 57Z',
      'M74 79Q131 89 173 89H390Q378 96 346 96H153Z', 'M95 66L159 76H372L347 81H157Z',
      'M297 46H311L315 61H296ZM315 47L324 50L337 61H320Z') +
    ovalWindows(145, 7, 19, 5.4) + cabin(62, [278], 10, { scale: 2.2 }) + engine(72, 50, 1.46) +
    wing('M139 85H234L143 104H109Z', 'M109 104L97 84H105L130 104Z', 'M109 104L217 88L143 104Z'));

  // Learjet 35 tip tank; the later 45 trades the tank for a winglet.
  add('LJ35',
    tail('M40 60L31 10H52L88 49L125 55Z', 'M43 18L73 47L48 37Z') +
    path('stab', 'M15 15L33 6H78L54 15Z', true) +
    jet('M17 55L140 45H278Q303 45 331 65Q378 72 395 83Q388 90 338 91H158Q113 91 17 60Z',
      'M87 81L175 85H391L338 91H158Z', 'M71 64L173 74H360L334 78H165Z',
      'M273 52H295L297 65H272ZM300 53L324 65H302Z') +
    ovalWindows(148, 5, 24, 6.8) + engine(80, 55, 1.12) +
    path('wing', 'M150 83H235L184 99H137Z', true) +
    path('eng', 'M104 97Q138 90 196 92Q221 93 230 99Q215 106 177 105Q132 105 104 100Z', true) +
    path('body', 'M122 97Q182 90 217 98Z') + path('fin', 'M105 98L149 95L138 103L105 100Z'));

  add('LJ45 LJ40',
    tail('M42 58L27 10H47L91 48L115 54Z', 'M40 17L76 46L48 35Z') +
    path('stab', 'M15 15L31 6H77L54 15Z', true) +
    path('stab', 'M54 68L44 86L103 78Z', true) +
    jet('M16 54L134 44H291Q313 44 340 65Q377 71 395 82Q388 90 347 91H158Q107 90 16 59Z',
      'M79 78L168 85H390L347 91H158Z', 'M74 62Q174 79 372 72L338 77H166Z',
      'M293 50L309 51L313 64H291ZM314 52L333 64H318Z') +
    ovalWindows(140, 8, 18, 5.8) + engine(77, 54, 1.14) +
    wing('M149 82H234L179 101H139Z', 'M139 101L126 81H134L159 101Z', 'M139 101L219 85L179 101Z'));

  // Commuter turboprops. The nearer propeller masks part of the window row.
  function lowPropWing(x, y, size) {
    return group(x, y, size,
      path('wing', 'M-138 6L-80 -1L-24 1L-77 21H-124Z', true) +
      path('stab', 'M-124 21L-42 5L-77 21Z') +
      path('eng', 'M-128 -2L-64 -9L-45 7L-90 10Z', true) + nacelle(0, 0, 0.84));
  }
  add('SB20', tail('M42 59L25 8H45L83 42L145 51Z', 'M41 18L72 44L49 35Z') +
    jet('M15 54L92 49H323Q343 49 364 66Q393 74 396 81Q389 87 352 87H126Q81 87 15 58Z',
      'M72 76L136 81H392L353 87H126Z', 'M50 59L138 72H365L333 75H134Z',
      'M329 55H340L342 65H329ZM343 55L351 57L360 65H345Z') +
    cabin(64, [310], 10, { span: [102, 310], hatches: [196], scale: 1.05 }) +
    path('stab', 'M15 67L56 54H86L37 67Z', true) + lowPropWing(268, 77, 0.9));

  function jetstream(longBody) {
    return group(26, 3, 0.9,
      tail('M54 62L32 6H52L98 51L147 56Z', 'M48 16L85 48L58 39Z') +
      jet('M20 52L132 43H298Q316 43 344 63C375 70 400 78 394 86L355 94H152Q107 94 20 58Z',
        'M84 79L171 87H390L348 94H152Z', 'M55 58Q175 84 365 70L329 78H159Z',
        'M297 51H312L316 64H297ZM316 51L337 64H320Z') +
      ovalWindows(longBody ? 115 : 142, longBody ? 10 : 7, longBody ? 17 : 21, 5.5) +
      path('stab', 'M15 67L50 52H88L37 69Z', true) + lowPropWing(longBody ? 265 : 279, 83, 1.05));
  }
  add('JS31 JS32', jetstream(false));
  add('JS41', jetstream(true));

  add('B190', tTail() +
    jet('M19 54L113 44H300Q317 44 343 63L383 74L395 84L363 90H146Q101 90 19 59Z',
      'M84 77L169 84H393L360 90H146Z', 'M61 58Q169 78 363 71L325 78H158Z',
      'M304 52H317L320 64H304ZM321 53L337 64H324Z') +
    ovalWindows(127, 10, 16, 4.5) + path('stab', 'M15 73L61 59H83L49 72Z', true) +
    path('fin', 'M67 73L88 75L102 91H91Z') + lowPropWing(264, 78, 0.88));

  add('SW4', tail('M51 62L30 8H49L94 54Z', 'M43 16L79 49L53 37Z') +
    jet('M18 54L99 49H309Q323 49 342 65L386 75L397 81Q389 86 350 86H132Q93 86 18 59Z',
      'M72 74L138 81H394L355 86H132Z', 'M68 60L128 72H362L318 75H140Z',
      'M306 54H318L321 65H306ZM321 55L337 65H325Z') +
    ovalWindows(119, 11, 15, 4.3) + path('stab', 'M15 69L47 54H83L38 69Z', true) +
    lowPropWing(251, 76, 0.86));

  add('D328', group(24, 1, 0.91, tTail() +
    jet('M18 45L105 40H315Q343 40 368 62C411 76 393 94 344 96H136Q93 96 18 50Z',
      'M82 79L147 87H385L345 96H136Z', 'M54 52L134 72H370L334 77H133Z',
      'M320 49H333L336 62H320ZM337 49H348L363 62H340Z') +
    cabin(62, [109, 303], 14, { scale: 1.4 }) +
    path('wing', 'M141 46L154 34H231L256 46Z', true) +
    path('stab', 'M124 92L158 84H232L251 93L212 101H145Z', true) + nacelle(265, 60, 1.22)));

  function smallKingAir(highTail, stretch) {
    return group(34, 3, 0.86,
      (highTail ? tTail() : tail('M43 61L26 5H48L92 50L124 54Z', 'M44 19L76 46L55 37Z')) +
      jet('M18 54L144 43H284Q306 43 328 65L371 74Q415 91 355 100H190L18 61Z',
        'M109 82L193 92H385L356 100H190Z', 'M54 61L201 78L361 73L325 82H195Z',
        'M280 51H294L298 66H280ZM298 51L307 54L322 66H303Z') +
      ovalWindows(stretch ? 136 : 158, stretch ? 6 : 5, 22, 6) +
      (highTail ? '' : path('stab', 'M16 72L56 53H98L52 73Z', true)) + lowPropWing(276, 84, 1.08));
  }
  add('BE9L', smallKingAir(false, false));
  add('BE9T', smallKingAir(true, false));
  add('BE10', smallKingAir(false, true));

  add('P46T M600 M700', group(35, 4, 0.85,
    tail('M52 59L30 4H50L106 55Z', 'M47 17L86 48L58 36Z') +
    jet('M17 55L118 49L160 35H246Q261 35 292 56L372 63L375 81Q347 98 256 98H168L17 62Z',
      'M89 79L190 90L354 87L302 98H168Z', 'M47 61L197 78L358 70L312 80H196Z',
      'M152 50H171V65H152ZM183 46H202V65H183ZM214 44H242L247 65H214ZM248 44L282 57L256 63Z') +
    path('stab', 'M15 72L54 57H99L51 73Z', true) +
    path('wing', 'M159 90L214 85L258 89L176 109H131Z', true) +
    path('dark', 'M304 77L327 74L322 82L301 83ZM353 81H372L356 87Z') + propeller(379, 72, 1.07)));

  add('C441', group(35, 2, 0.86,
    tail('M49 57L26 5H49L101 48Z', 'M43 16L77 43L55 36Z') +
    jet('M17 54L150 40H273Q301 40 330 60Q385 70 394 84Q380 96 330 98H178L17 60Z',
      'M101 80L197 91L382 88L337 98H178Z', 'M48 61L189 77L360 69L330 77H174Z',
      'M268 48H286L292 62H268ZM292 49L319 61H298Z') +
    ovalWindows(141, 6, 19, 5) + path('stab', 'M16 61L47 46H92L51 61Z', true) + lowPropWing(293, 82, 1.1)));

  add('AN32', group(35, 9, 0.85,
    tail('M58 58L33 5H53L97 43L141 51Z', 'M49 15L85 43L57 33Z') +
    jet('M15 50L141 47H317Q350 47 369 68Q404 78 389 96L354 104H135L15 55Z',
      'M96 86L163 95H387L354 104H135Z', 'M71 63L146 79H377L345 84H141Z',
      'M325 55H336V68H325ZM339 55H348L352 68H340ZM351 56L365 68H356Z') +
    path('stab', 'M17 66L53 51H83L38 67Z', true) +
    group(0, 7, 1, ovalWindows(114, 7, 24, 4.8)) +
    path('wing', 'M122 56L166 42H244L259 54Z', true) +
    path('stab', 'M143 94L195 87H245L264 101L184 107Z', true) + nacelle(272, 45, 1.04)));

  // More light aircraft, agricultural planes and trainers.
  function taildragger(longCabin) {
    return group(56, 4, 0.73,
      line('strut', 'M209 96L254 131L288 96M48 75L40 93', 5) + wheel(254, 133) + group(17, 38, 0.58, wheel(40, 96)) +
      (longCabin ? tail('M47 72L24 10H44L101 64Z', 'M43 23L74 56L52 45Z') :
        tail('M28 70Q11 12 46 18Q68 19 85 61Z', 'M36 28Q48 25 64 49L45 43Z')) +
      jet('M21 67L130 58L191 32H274L314 61L365 65Q378 73 366 93L245 105L21 73Z',
        'M85 82L243 97L363 90L341 97L245 105Z', 'M51 70L239 79L359 72L331 81L241 85Z',
        longCabin ? 'M165 58L195 44H212V63ZM219 43H268L280 65H219ZM277 43L305 61L288 64Z' :
          'M181 57L209 42H233V65H181ZM240 42H269L284 65H240ZM279 43L306 62L292 64Z') +
      path('stab', 'M12 81L38 67H89L52 82Z', true) + line('strut', 'M250 98L182 39M250 98L286 39', 5) +
      path('wing', 'M130 36L291 27L310 36L163 43Z', true) + propeller(374, 77, 1.18));
  }
  add('J3 PA18', taildragger(false));
  add('C180 C185', taildragger(true));

  add('AT3T AT5T AT6T AT8T', group(38, 0, 0.82,
    line('strut', 'M243 91L263 120M46 79L40 94', 5) + wheel(263, 122) + group(18, 40, 0.56, wheel(40, 96)) +
    tail('M44 76L26 8H52L89 61Z', 'M46 20L72 55L52 43Z') +
    jet('M18 65L116 57L133 28H175L202 51L274 55L304 63L368 67L371 85L276 100H187L18 72Z',
      'M90 84L190 94L348 87L275 100H187Z', 'M48 69L217 79L357 70L318 79L211 84Z',
      'M128 56L139 34H152V57ZM158 34H171L191 54L158 57Z') +
    path('stab', 'M17 81L54 66H99L51 81Z', true) +
    path('wing', 'M169 91H263L191 107H128Z', true) + line('strut', 'M124 111H193', 2) +
    path('dark', 'M292 79L320 76L315 84L294 86Z') + propeller(377, 75, 1.31)));

  add('TEX2', group(33, 3, 0.86,
    tail('M51 64L28 6H52L108 58Z', 'M47 17L80 48L54 35Z') +
    jet('M16 58L130 53L194 40L273 54L368 63L376 81Q359 95 243 96H164L16 65Z',
      'M92 81L190 91L347 86L316 94L166 96Z', 'M71 65L177 75L363 68L315 76L174 81Z',
      'M122 52Q147 21 194 31L198 54ZM199 32Q241 29 272 56L204 54Z') +
    path('glass', 'M144 42Q167 30 186 35L171 42ZM211 36L239 42L221 43Z') +
    path('stab', 'M15 73L54 58H94L48 74Z', true) +
    path('wing', 'M151 85H237L159 106H117Z', true) + propeller(381, 71, 1.1)));

  add('C408', group(34, 5, 0.83,
    line('strut', 'M194 84L186 115M334 84L338 115', 5) + wheel(186, 115) + wheel(338, 115) +
    tail('M46 60L23 6H48L98 47Z', 'M42 15L74 41L55 36Z') +
    jet('M14 52L109 38H304Q328 38 354 64Q399 73 394 83Q390 95 344 95H133L14 58Z',
      'M90 81L140 87H390L353 95H133Z', 'M61 61L136 74H374L341 78H132Z',
      'M303 46H317L320 63H303ZM322 47L349 63H326Z') +
    path('stab', 'M18 69L56 51H102L55 69Z', true) + line('strut', 'M115 46H184V87H115Z', 1.7) +
    path('wing', 'M112 40L132 31H233L254 41Z', true) + line('strut', 'M131 42L203 90', 5) + nacelle(273, 58, 1.18)));

  // Offshore twins: high engine fairings, low flotation sponsons and wheeled gear.
  function offshore(longBody) {
    return heliFrame(heliGear(180, 309) +
      tail('M43 55L21 8H39L84 52Z', 'M40 22L64 46L48 37Z') +
      jet(longBody ? 'M42 39L126 44L166 32H278L311 57Q359 69 347 88L320 94H164L114 63L45 52Z'
          : 'M42 41L142 46L171 33H265Q287 35 318 63Q371 88 321 92H187L136 65L46 53Z',
        'M147 71L199 83H346L319 92H187Z', 'M58 47L141 55L175 71H345L344 77H165L132 60Z',
        'M257 45H278L286 66H257ZM285 46L310 65L292 68Z') +
      ovalWindows(longBody ? 148 : 164, longBody ? 7 : 6, 16, 5.7) +
      path('wing', 'M131 47L159 25H244L270 41Z', true) +
      path('dark', 'M145 42L159 29H191L184 39ZM222 30H246L258 38H222Z') +
      path('stab', 'M134 83L173 76H226L260 90L181 95ZM27 59L60 47H93L70 60Z', true) +
      heliRotor(34, 28, longBody ? 5 : 3));
  }
  add('EC75', offshore(false));
  add('EC25', offshore(true));

  function bizDoor(x, scale) {
    return cabin(62, [x], 10, { scale: scale });
  }

  // Mustang: short pressure cabin, high tailplane and straight, untipped wing.
  add('C510',
    tail('M47 61L27 11H52L101 48L138 53Z', 'M42 18L81 45L52 36Z') +
    path('stab', 'M15 16L32 6H91L62 16Z', true) +
    jet('M18 54L129 38Q148 35 173 35H254Q283 35 316 62Q372 70 395 85Q386 96 321 97H180Q114 97 18 60Z',
      'M70 80Q167 97 390 88Q372 97 321 97H180Q119 97 70 80Z', 'M81 60Q181 86 363 76L327 82Q170 90 81 60Z',
      'M256 44Q270 42 279 46L284 63L255 65ZM284 48L309 62L290 63Z') +
    ovalWindows(151, 3, 30, 7) + bizDoor(235, 2.7) + engine(76, 53, 1.35) +
    path('wing', 'M143 87Q193 83 241 88L209 104H150Z', true) + path('stab', 'M150 104L227 90L209 104Z'));

  add('C680',
    tail('M48 59L24 5H45L97 46L127 51Z', 'M39 14L79 44L51 34Z') +
    path('stab', 'M15 28L42 19H87L54 28Z', true) +
    jet('M17 53L136 42H297Q320 42 346 63Q382 70 395 81Q389 90 340 91H161Q106 91 17 58Z',
      'M76 78Q143 88 390 84L340 91H161Q118 91 76 78Z', 'M81 62L165 73H369L332 77H164Z',
      'M298 49H313L317 63H297ZM317 50L339 63H322Z') +
    ovalWindows(141, 9, 15, 4.4) + bizDoor(281, 2.1) + engine(74, 53, 1.22) +
    path('wing', 'M146 82Q188 79 233 83L184 102H140Z', true) + path('stab', 'M140 102L217 86L184 102Z'));

  add('C700', tTail() +
    jet('M16 52L123 40H300Q325 40 348 62Q386 72 395 82Q384 91 339 92H158Q101 92 16 58Z',
      'M77 78Q157 91 388 85L339 92H158Q118 92 77 78Z', 'M84 63Q164 80 371 71L335 77Q159 84 84 63Z',
      'M299 48L315 47L320 62L298 64ZM320 49L342 62H325Z') +
    ovalWindows(145, 7, 20, 5.8) + bizDoor(282, 2.2) + engine(73, 49, 1.39) +
    wing('M144 82H234L130 103H100Z', 'M100 103L84 75H91L119 103Z', 'M100 103L217 85L130 103Z'));

  // Legacy 450 and the stretched 500 share the faceted windscreen and tall winglets.
  function bizLegacy(stretch) {
    return tail('M44 58L25 10H49L96 45L123 49Z', 'M40 16L78 42L51 35Z') +
      path('stab', 'M15 14L33 5H83L53 14Z', true) +
      jet('M18 52L128 39H292Q316 39 344 62Q384 71 395 83Q390 94 332 94H162Q102 94 18 58Z',
        'M80 79Q149 92 391 86Q377 94 332 94H162Q118 94 80 79Z', 'M83 62L175 76L373 72L327 79H166Z',
        'M292 48L310 46L316 62L291 65ZM315 48L337 62H321Z') +
      phenomLights(145, stretch ? 7 : 6, stretch ? 19 : 23) + bizDoor(276, 2.3) + engine(73, 50, 1.43) +
      wing('M143 83Q191 79 235 84L132 103H102Z', 'M102 103Q95 100 86 72H94L120 103Z', 'M102 103L216 86L132 103Z');
  }
  add('E545', bizLegacy(false));
  add('E550', bizLegacy(true));

  // Spey-powered Gulfstreams: long narrow exhausts. The III adds winglets.
  function bizSpey(three) {
    return tail('M46 57L23 11H45L92 45L119 51Z', 'M39 18L73 41L51 36Z') +
      path('stab', 'M15 15L30 6H82L51 15Z', true) +
      jet('M17 51L127 41H298Q322 41 348 63Q389 73 395 83Q381 91 339 91H151Q94 91 17 57Z',
        'M77 78L162 85H390L339 91H151Q109 91 77 78Z', 'M86 62L167 75H365L327 79H164Z',
        'M300 49H312L316 62H299ZM316 49L325 51L341 63H320Z') +
      ovalWindows(151, 6, 23, 8.4) + bizDoor(283, 2.2) +
      path('dark', 'M35 49L70 43V62L35 58Z') + engine(76, 53, 1.14) +
      path('wing', 'M145 82H234L115 102H88Z', true) + path('stab', 'M88 102L214 85L115 102Z') +
      (three ? path('fin', 'M88 102L74 77H81L107 102Z', true) : '');
  }
  add('GLF2', bizSpey(false));
  add('GLF3', bizSpey(true));
  add('GLF4', tTail() +
    jet('M16 50L121 42H306Q327 42 351 62Q389 73 395 82Q381 89 347 89H148Q98 89 16 55Z',
      'M79 76L157 83H391L347 89H148Q109 89 79 76Z', 'M83 60Q183 82 371 71L327 77Q155 82 83 60Z',
      'M304 49H317L320 61H303ZM321 50L331 53L344 62H325Z') +
    ovalWindows(144, 6, 25, 8.2) + bizDoor(288, 2.1) + engine(70, 50, 1.38) +
    wing('M139 80H226L106 101H81Z', 'M81 101L68 75H75L101 101Z', 'M81 101L205 84L106 101Z'));

  // Global series: long pointed radome, deep wing-body fairing and swept tips.
  function bizGlobal(count, pitch, flagship) {
    return tail('M44 54L24 10H42L91 44L123 49Z', 'M38 17L74 40L49 34Z') +
      path('stab', 'M15 14L30 6H73L50 14Z', true) +
      jet('M16 50L111 43H310Q331 43 353 61Q386 72 395 81Q391 86 346 87H139Q88 87 16 55Z',
        'M77 75L157 81H394L346 87H139Q102 87 77 75Z', 'M76 60Q155 78 373 70L336 75Q143 80 76 60Z',
        'M311 50L324 49L327 61L310 62ZM328 50L335 52L347 61H331Z') +
      ovalWindows(130, count, pitch, flagship ? 4.6 : 4) + bizDoor(295, 1.9) + engine(64, 49, 1.28) +
      path('stab', 'M106 79L214 76L251 86Q155 99 106 79Z', true) +
      wing('M134 78H224L99 100H77Z', flagship ? 'M77 100L52 79H60L99 100Z' : 'M77 100L65 75H72L94 100Z', 'M77 100L203 81L99 100Z');
  }
  add('GL5T', bizGlobal(12, 13.5, false));
  add('GL6T GLEX', bizGlobal(13, 12.5, false));
  add('GL7T', bizGlobal(14, 11.5, true));

  // Galaxy cruciform empennage versus the G280's T-tail and new wing.
  add('GALX',
    tail('M48 56L24 5H45L102 46L131 51Z', 'M39 14L82 44L53 37Z') +
    path('stab', 'M15 30L44 20H91L57 30Z', true) +
    jet('M18 53L132 37H283Q309 37 337 62Q384 72 395 84Q388 95 337 95H170Q105 95 18 59Z',
      'M73 79L176 88H391L337 95H170Q113 95 73 79Z', 'M82 62L166 76H367L327 81H165Z',
      'M282 46H300L304 62H281ZM305 47L330 62H310Z') +
    ovalWindows(145, 7, 17, 5.4) + bizDoor(265, 2.4) + engine(73, 52, 1.44) +
    wing('M148 84H240L153 103H120Z', 'M120 103L110 84H117L139 103Z', 'M120 103L223 87L153 103Z'));
  add('G280 G250', tTail() +
    jet('M17 52L126 38H289Q314 38 341 62Q383 71 395 84Q384 94 339 94H162Q101 94 17 58Z',
      'M76 79L172 87H391L339 94H162Q114 94 76 79Z', 'M80 61Q170 82 366 73L328 79Q154 85 80 61Z',
      'M288 46H304L309 62H287ZM309 47L334 62H314Z') +
    ovalWindows(141, 9, 14, 4.7) + bizDoor(271, 2.4) + engine(71, 50, 1.39) +
    wing('M141 83H235L119 103H92Z', 'M92 103L80 73H87L112 103Z', 'M92 103L215 86L119 103Z'));

  // Falcon 50: separate center exhaust and lip above the side-mounted fans.
  add('FA50',
    tail('M49 51L19 5H39L97 47Z', 'M36 13L69 39L46 31Z') +
    path('stab', 'M15 28L40 18H83L49 28Z', true) +
    path('dark', 'M15 45L42 40V57H15Z') + path('eng', 'M26 43L75 28Q88 26 87 46L56 56H26Z', true) +
    path('body', 'M33 43L77 30L76 34Z') + '<ellipse class="s-dark" cx="81" cy="37" rx="4" ry="8"/>' +
    jet('M22 55L131 42H297Q321 42 347 63Q387 73 395 83Q388 90 344 91H155Q97 91 22 60Z',
      'M85 77L168 85H391L344 91H155Q112 91 85 77Z', 'M83 63L171 74H370L332 78H166Z',
      'M296 49H310L314 62H295ZM314 50L323 52L340 63H319Z') +
    ovalWindows(145, 8, 16, 4.8) + bizDoor(278, 2.1) + engine(75, 58, 1.18) +
    path('wing', 'M144 82H233L109 102H84Z', true) + path('stab', 'M84 102L214 85L109 102Z'));

  add('F2TH',
    tail('M54 57L24 4H46L102 43L129 47Z', 'M40 13L83 41L53 32Z') +
    path('stab', 'M15 35L46 25H93L57 35Z', true) +
    jet('M18 51L129 37H287Q313 37 343 62Q388 73 395 84Q390 95 333 96H163Q99 96 18 58Z',
      'M76 79Q158 93 391 87Q372 96 333 96H163Q115 96 76 79Z', 'M84 62L164 76H371L331 81H164Z',
      'M286 46H302L307 62H285ZM307 47L317 50L336 63H312Z') +
    ovalWindows(146, 9, 13, 4.3) + bizDoor(268, 2.5) + engine(73, 53, 1.46) +
    wing('M146 85H239L123 104H94Z', 'M94 104L79 77H87L114 104Z', 'M94 104L218 88L123 104Z'));

  add('LJ60',
    tail('M45 59L31 10H54L92 47L123 52Z', 'M44 17L75 45L50 35Z') +
    path('stab', 'M15 15L34 6H82L55 15Z', true) + path('stab', 'M50 65L43 86L104 77Z', true) +
    jet('M18 52L131 41H279Q306 41 334 64Q380 72 395 84Q389 92 337 93H162Q103 93 18 58Z',
      'M81 79L171 86H390L337 93H162Q117 93 81 79Z', 'M84 63L172 75H367L329 79H166Z',
      'M279 49H298L302 64H277ZM303 50L327 64H307Z') +
    ovalWindows(148, 5, 23, 7.2) + bizDoor(260, 2.3) + engine(78, 52, 1.37) +
    wing('M150 84H239L177 103H135Z', 'M135 103L123 78H131L156 103Z', 'M135 103L222 87L177 103Z'));

  // Learjet 75: twin ventral fins in projection and canted, swept winglets.
  add('LJ75',
    tail('M42 58L27 10H47L91 48L115 54Z', 'M40 17L76 46L48 35Z') +
    path('stab', 'M15 15L31 6H77L54 15Z', true) + path('stab', 'M54 68L44 86L103 78Z', true) +
    jet('M16 54L134 44H291Q313 44 340 65Q377 71 395 82Q388 90 347 91H158Q107 90 16 59Z',
      'M79 78L168 85H390L347 91H158Z', 'M74 62Q174 79 372 72L338 77H166Z',
      'M293 50L309 51L313 64H291ZM314 52L333 64H318Z') +
    ovalWindows(140, 8, 17, 5.8) + bizDoor(276, 2) + engine(77, 54, 1.14) +
    wing('M149 82H234L172 102H134Z', 'M134 102Q124 98 110 78H118L155 102Z', 'M134 102L219 85L172 102Z'));

  add('H25B',
    tail('M54 59L24 5H48L102 43L144 51Z', 'M41 14L82 41L55 34Z') +
    path('stab', 'M15 30L43 20H96L60 30Z', true) +
    jet('M17 52L127 38H279Q305 38 332 61C364 65 393 76 395 84Q389 96 339 96H170Q104 96 17 59Z',
      'M73 79Q156 92 391 87Q375 96 339 96H170Q116 96 73 79Z', 'M84 60L175 76H371L331 82H166Z',
      'M279 46H293L297 61H278ZM297 47L308 50L325 61H302Z') +
    ovalWindows(149, 6, 18, 5.6) + bizDoor(260, 2.5) + engine(76, 54, 1.41) +
    path('wing', 'M145 85Q192 80 241 86L154 104H117Z', true) + path('stab', 'M117 104L221 88L154 104Z'));

  // Premier's bulbous composite cabin narrows quickly behind the wing.
  add('PRM1',
    tail('M43 58L25 10H53L97 46L136 52Z', 'M42 17L78 43L51 34Z') +
    path('stab', 'M15 16L35 6H93L58 16Z', true) +
    jet('M18 52C93 47 126 34 177 34H253Q289 34 317 62Q380 73 395 87Q380 98 306 98H181C124 98 107 73 18 59Z',
      'M94 78Q155 96 390 89Q366 98 306 98H181Q139 98 94 78Z', 'M86 60Q174 87 364 75L323 82Q161 90 86 60Z',
      'M256 44Q271 40 282 46L288 63L254 66ZM287 48L310 62H294Z') +
    ovalWindows(145, 4, 22, 6.6) + bizDoor(235, 2.8) + engine(74, 50, 1.33) +
    path('wing', 'M146 88Q189 83 239 89L173 105H131Z', true) + path('stab', 'M131 105L220 91L173 105Z'));

  add('BE40 BE4W',
    tail('M44 58L28 10H52L95 46L132 52Z', 'M42 18L76 44L51 36Z') +
    path('stab', 'M15 15L34 6H85L56 15Z', true) +
    jet('M18 53L134 40H273Q299 40 328 63Q379 71 395 85Q386 94 335 94H159Q103 94 18 59Z',
      'M77 79L172 87H391L335 94H159Q118 94 77 79Z', 'M83 63L169 75H366L324 80H166Z',
      'M273 48H292L296 63H271ZM297 49L321 63H301Z') +
    ovalWindows(143, 5, 22, 6.1) + bizDoor(253, 2.4) + engine(75, 53, 1.28) +
    path('wing', 'M143 85Q187 81 236 86L188 103H141Z', true) + path('stab', 'M141 103L219 88L188 103Z'));

  function heliRotor(x, y, blades) {
    var art = '<circle class="s-prop" r="25"/>', i;
    for (i = 0; i < blades; i++) {
      art += '<g transform="rotate(' + (32 + i * 360 / blades) + ')">' +
        path('dark', 'M0 -2L24 -3V2H0Z') + path('fin2', 'M20 -3H24V2H20Z') + '</g>';
    }
    return group(x, y, 1, art + '<circle class="s-body" r="5"/>');
  }
  function heliFan(scale) {
    return group(51, 50, scale,
      '<circle class="p s-fin" r="26"/><circle class="s-dark" r="20"/>' +
      line('strut', 'M-17 0H17M0 -17V17M-12 -12L12 12M-12 12L12 -12', 3) +
      '<circle class="s-body" r="6"/>');
  }
  function heliGear(rear, front) {
    return line('strut', 'M' + rear + ' 81v19M' + front + ' 81l5 19', 5) +
      wheel(rear, 100) + group(front + 5, 101, 0.8, wheel(0, 0));
  }
  function heliFrame(art) {
    return group(37, 26, 0.71, mainRotor() + art);
  }
  function heliRobinson(turbine) {
    return heliFrame(tail('M39 52L24 15H35L60 50L53 84H44Z', 'M35 26L49 44L41 40Z') +
      path('pylon', 'M212 30H234L239 55H205Z') +
      (turbine ? skids() +
        jet('M37 44L160 52L194 37H266Q302 38 328 73Q339 95 301 95H191L158 68L37 50Z',
          'M165 70L210 88H328L305 95H191Z', 'M50 48L163 57L221 77L329 82L290 85L214 82L161 62Z',
          'M167 55L187 44H201L194 56ZM208 45H247V72L208 65ZM253 45H271L290 75L253 73ZM279 46Q307 52 322 77H296Z') +
        path('eng', 'M155 42L181 40L178 50L153 49Z', true) + path('glass', 'M287 51Q306 57 316 72L301 66Z') :
        line('skid', 'M212 78L202 109M276 85L286 109M172 109H310Q320 109 324 100', 5) +
        line('strut', 'M168 61L204 89L232 53M194 60L228 92', 4) +
        path('eng', 'M182 69H226V88H198L182 80Z', true) + path('dark', 'M189 72H212V76H189ZM197 79H212V83H197Z') +
        jet('M37 45L207 55Q224 36 263 38C310 40 341 95 285 95H236Q216 93 210 66L37 50Z',
          'M215 76Q250 93 311 84L292 95H236Z', 'M54 48L210 59Q242 84 313 79Q251 95 209 63Z',
          'M220 58Q231 43 256 44L265 75Q236 72 220 58ZM262 44Q301 46 309 75H272Z') +
        path('glass', 'M271 48Q293 53 302 70L284 64Z')) + heliRotor(37, 48, 2));
  }
  add('R22', heliRobinson(false));
  add('R66', heliRobinson(true));

  function heliSingle(wide) {
    return heliFrame(skids() + tail('M46 62L23 12H44L91 52L64 82Z', 'M37 21L69 46L49 40Z') +
      (wide ? jet('M51 42L147 46L195 32H264C318 32 365 96 303 96H192L144 66L54 59Z',
        'M154 70L216 87L330 84Q324 96 303 96H192Z', 'M71 48L148 54Q211 82 330 79L313 85Q203 85 146 59Z',
        'M190 50L218 45V69L190 64ZM224 44H255V73L224 70ZM261 43H277L297 75H261ZM284 45Q318 53 326 76H303Z') :
        jet('M51 43L166 49L211 34H253C306 34 341 91 294 95H204Q179 86 159 65L54 57Z',
          'M175 76L222 88H309L295 95H204Z', 'M67 49L166 55Q236 85 314 79L300 85Q232 87 163 60Z',
          'M202 49L229 43V70L198 64ZM235 42H254L266 73L235 71ZM261 43Q300 47 310 75H272Z')) +
      path('wing', 'M145 48L180 29L226 25L262 39L188 43Z', true) +
      path('dark', 'M159 42L181 31H200L190 39ZM231 30L249 36H232Z') +
      path('stab', 'M87 61L105 50H139L119 61Z', true) + heliFan(wide ? 1 : 0.88));
  }
  add('EC20', heliSingle(false));
  add('EC30', heliSingle(true));

  // Original EC145 with exposed tail rotor and endplate stabilizer.
  add('EC45 BK17', heliFrame(skids() + tail('M51 58L25 9H42L87 53Z', 'M41 19L66 44L48 36Z') +
    jet('M42 42L143 42L173 31H269Q297 31 324 60Q357 95 308 95H185L140 63L45 52Z',
      'M147 65L198 86H332L311 95H185Z', 'M61 47L148 50L190 74L333 79L322 84H188L145 56Z',
      'M175 51H194V68H175ZM200 48H225V69H200ZM231 47H254V70H231ZM260 44H279L287 73H260ZM285 45L299 49L326 74H293Z') +
    path('wing', 'M138 44L164 25H247L276 39L183 45Z', true) +
    path('dark', 'M147 40L164 29H191L180 38ZM232 29H245L258 36H235Z') +
    path('stab', 'M64 58L84 46H122L106 57Z', true) + path('fin', 'M75 67L68 34H79L94 56L87 67Z') + heliRotor(38, 29, 2)));

  add('EC55', heliFrame(heliGear(195, 318) + tail('M49 59L22 6H42L91 46L70 74Z', 'M36 15L69 39L48 31Z') +
    jet('M53 39L152 42L184 32H266Q301 32 324 59Q397 82 330 91H198L143 62L53 56Z',
      'M147 63L212 83L353 80L331 91H198Z', 'M68 46L149 50Q213 80 353 74L341 79H207L145 55Z',
      'M184 50H205V66H184ZM211 48H232V67H211ZM238 47H260V68H238ZM266 44H286L292 67H266ZM292 45L306 50L324 65L298 67Z') +
    path('wing', 'M148 43L175 27H253L277 39Z', true) + path('dark', 'M158 40L176 30H199L190 37ZM240 31H255L264 36H241Z') +
    path('stab', 'M160 80L201 75H236L218 89H187ZM86 56L101 46H141L127 56Z', true) + heliFan(1.05)));

  add('B412 B212', heliFrame(skids() + tail('M54 58L24 11H42L87 56Z', 'M41 22L67 47L49 40Z') +
    jet('M46 46L142 48L169 38H287L318 62Q355 81 326 94H174L138 67L49 55Z',
      'M147 70L185 86H334L326 94H174Z', 'M58 50L143 54L179 74H332L336 80H177L139 59Z',
      'M166 51H183V68H166ZM190 47H213V69H190ZM220 47H243V69H220ZM250 47H265V70H250ZM272 45H287L295 70H272ZM293 47L319 68H301ZM307 82L304 73L323 76L326 82Z') +
    path('wing', 'M137 49L164 22H251L273 40L201 44Z', true) +
    path('eng', 'M134 29L172 25L163 38L130 38Z', true) + path('dark', 'M133 31L146 29L142 36H131ZM222 27H248L259 36H222Z') +
    path('stab', 'M68 60L94 49H122L104 60Z', true) + heliRotor(35, 26, 2)));

  add('B429', heliFrame(skids() + tail('M47 57L19 14H36L84 54L59 79H47Z', 'M35 25L65 48L42 40Z') +
    jet('M41 41L146 47L181 32H263Q300 32 338 70Q357 94 310 96H196Q170 90 142 65L43 53Z',
      'M158 75L218 88L340 84Q334 96 310 96H196Z', 'M51 46L150 54Q227 86 341 76L333 83Q219 90 146 59Z',
      'M185 52L208 48V67L185 63ZM214 47H242V71L214 68ZM248 45H265L270 73H248ZM271 43L288 45L301 74H276ZM295 47Q312 52 334 73H308Z') +
    path('wing', 'M142 47L173 25H238L274 39L200 44Z', true) + path('dark', 'M154 43L176 29H195L182 39ZM224 29H239L256 36H225Z') +
    path('glass', 'M305 54L327 70L313 67Z') + path('stab', 'M68 57L91 47H121L103 58Z', true) + heliRotor(39, 45, 4)));

  add('B505', heliFrame(skids() + tail('M39 55L21 13H35L72 52L54 86H46Z', 'M33 22L54 47L39 40Z') +
    jet('M41 45L163 49L207 34H257Q289 34 319 72Q335 95 298 95H204L157 65L41 54Z',
      'M169 70L217 87H319L301 95H204Z', 'M51 49L162 54L222 76L310 84L218 81L159 59Z',
      'M196 53L220 45L224 68L198 62ZM226 43H249L254 76L230 71ZM255 42L270 43L290 80L260 77ZM277 45Q300 53 316 80H296Z') +
    path('wing', 'M153 49L180 31L222 26L252 37L189 43Z', true) + path('dark', 'M165 43L181 34H201L193 40Z') +
    path('glass', 'M284 51L309 73L298 69Z') + path('stab', 'M72 58L92 49H121L108 59Z', true) + heliRotor(39, 49, 2)));

  add('S92', heliFrame(heliGear(178, 332) + tail('M46 55L20 7H42L93 51Z', 'M39 18L71 42L48 33Z') +
    jet('M39 39L124 46L168 33H295L328 59Q382 69 359 88L326 93H155L111 63L42 52Z',
      'M121 67L172 84H361L326 93H155Z', 'M58 45L124 53L163 72H363L361 78H157L120 59Z',
      'M271 45H293L300 67H271ZM300 46L328 64L306 67ZM316 68L331 64L348 69Z') + ovalWindows(160, 7, 16, 6) +
    path('wing', 'M119 48L151 24H252L279 41L180 49Z', true) + path('eng', 'M126 30L171 28L160 43L121 42Z', true) +
    path('dark', 'M125 32L144 31L138 40H122ZM221 29H252L267 39H221Z') +
    path('stab', 'M118 84L165 75H228L249 86L224 95H152ZM23 59L56 45H99L76 59Z', true) + heliRotor(34, 26, 4)));

  function heliAgusta(single) {
    return heliFrame((single ? skids() : heliGear(201, 307)) +
      tail('M44 58L24 12H40L82 54L57 74Z', 'M39 23L62 45L46 38Z') +
      jet('M42 45L153 49L192 36H263Q292 36 317 62Q393 84 322 92H204L149 65L45 54Z',
        'M161 69L215 86L352 81L324 92H204Z', 'M55 49L154 55Q231 86 350 76L332 82Q227 89 150 60Z',
        'M195 53L219 48V68L195 64ZM225 46H249V70H225ZM255 44H275L287 70H255ZM282 45Q296 48 319 68H294Z') +
      (single ? path('wing', 'M150 49L177 34L218 27L263 40Z', true) + path('dark', 'M162 45L178 36H195L187 42Z') :
        path('wing', 'M146 50L180 26H243L268 40Z', true) + path('dark', 'M159 44L179 30H204L193 40ZM228 30H244L254 37H229Z') +
        path('stab', 'M174 84L208 78H239L224 92H194Z', true)) +
      path('stab', 'M23 21L40 13H80L61 21Z', true) + heliRotor(41, 46, 2));
  }
  add('A109', heliAgusta(false));
  add('A119', heliAgusta(true));

  // The 520N keeps the little egg cabin but replaces the shaft with a NOTAR duct.
  function heliHughes(notar) {
    return heliFrame(line('skid', 'M200 82L185 109M265 86L279 109M160 109H297Q308 109 314 100', 5) +
      (notar ? heliDuct() : tail('M47 56L30 11H45L74 51L56 76Z', 'M43 23L59 45L48 40Z') +
        path('body', 'M41 48L192 54V68L41 54Z', true) + path('stab', 'M16 19L33 10H86L70 19Z', true) + heliRotor(41, 51, 2)) +
      jet('M160 60Q177 31 230 30C297 29 335 98 266 98H223Q183 96 160 60Z',
        'M174 76Q222 97 297 85Q290 98 266 98H223Z', 'M169 56Q221 83 299 81Q241 94 169 61Z',
        'M177 52L194 42H204L196 55ZM211 43L233 38L240 72L209 64ZM239 38L257 41L274 79L246 74ZM264 43Q295 55 297 78H280Z') +
      path('glass', 'M273 50Q291 61 292 73L282 67Z') + path('eng', 'M153 64L183 60L186 71L151 73Z', true));
  }
  function heliDuct() {
    return tail('M61 63L42 16H58L85 49L75 76Z', 'M55 26L72 46L59 39Z') +
      path('stab', 'M29 27L49 19H106L81 27Z', true) + path('fin', 'M77 44L70 9H83L98 41Z') +
      path('body', 'M33 44L190 49V71L33 60Z', true) + path('fin2', 'M45 51L176 57V63L45 55Z') +
      path('eng', 'M23 41H45V63H23Q15 53 23 41Z', true) + path('dark', 'M22 46H37V58H22Z');
  }
  add('H500', heliHughes(false));
  add('MD52', heliHughes(true));
  add('EXPL', heliFrame(skids() + heliDuct() +
    jet('M132 52L189 33H263C316 33 358 94 305 96H195L146 71Z',
      'M154 74L214 87H327L305 96H195Z', 'M139 55Q218 85 329 78L318 84Q219 91 143 62Z',
      'M175 51H198V65L175 62ZM204 48H228V70L204 67ZM234 45H255V72H234ZM261 43H279L293 74H261ZM285 45Q312 54 323 74H300Z') +
    path('wing', 'M139 50L171 26H246L270 41Z', true) + path('dark', 'M149 45L171 30H198L185 41ZM229 30H246L258 37H230Z')));

  add('H64', heliFrame(line('strut', 'M79 54L63 91M267 76L278 101M252 78L278 101', 5) +
    group(63, 92, 0.8, wheel(0, 0)) + wheel(278, 101) +
    tail('M48 58L24 7H42L92 55Z', 'M39 17L65 42L47 34Z') +
    jet('M41 43L158 49L191 37H253L263 27H283L300 46H321L339 67L358 71L354 83L317 89H198L147 68L45 54Z',
      'M156 70L226 81L354 78L317 89H198Z', 'M48 47L159 55L207 72L156 61Z',
      'M263 33H280L293 51H261ZM298 52H317L331 67H299ZM269 56H293V65H269Z') +
    path('eng', 'M132 38L171 30H238L256 43L245 59H169L132 50Z', true) +
    path('dark', 'M134 41H162L169 51L134 48ZM227 35H237L249 44L241 54H224Z') +
    path('stab', 'M25 63L55 48H103L79 63ZM153 76L194 57H244L211 78Z', true) +
    path('pylon', 'M172 76H221V85H172ZM284 87H309V96H284Z', true) +
    line('strut', 'M304 93H339', 4) + group(355, 78, 1, wheel(0, 0)) +
    group(36, 26, 1, '<circle class="s-prop" r="25"/>' + path('dark', 'M-24 -9L24 5V10L-24 -4ZM-18 13L16 -17L20 -13L-15 17Z') +
      '<circle class="s-body" r="5"/>')));

  // Light singles: fixed legs remain visible; retractables shown clean.
  function gaCowl() {
    return path('dark', 'M352 66L368 68V75L354 73ZM314 86L331 84L326 90H314Z') +
      propeller(378, 77, 1.08);
  }
  function gaHighWing() {
    return path('wing', 'M145 33L268 30Q303 31 286 40L167 43Z', true) +
      path('stab', 'M154 35L277 33L198 39Z') + path('fin', 'M146 33L164 33L181 42L167 43Z');
  }
  add('C150 C152', group(58, 8, 0.7,
    tail('M48 64L17 5H41L91 59Z', 'M34 14L72 51L46 38Z') +
    line('strut', 'M257 94L241 132M334 94L342 132', 6) +
    jet('M24 60L169 55L218 33H284L317 56L365 61Q378 67 370 89L344 101H233L187 88L24 69Z',
      'M99 77L239 95L354 93L344 101H233L187 88Z', 'M38 64L231 71L365 78L229 77Z',
      'M186 57L221 41H232V63ZM240 41H278L288 65H240ZM286 42L310 57L295 63Z') +
    path('stab', 'M15 76L47 61H89L57 76Z', true) + line('strut', 'M277 99L203 39', 5) +
    group(17, 0, 1, gaHighWing()) + gaCowl() + wheel(241, 132) + wheel(342, 132)));

  // Cardinal: wing set aft of the long windshield, no lift strut.
  add('C177', group(58, 8, 0.7,
    tail('M45 62L16 7H38L99 55L141 59Z', 'M32 15L81 49L45 34Z') +
    line('strut', 'M229 93L206 132M321 94L332 132', 6) +
    jet('M22 58L134 55L198 33H254Q267 33 314 58L362 61Q375 64 371 85L353 95Q299 105 217 100L22 67Z',
      'M87 77Q251 100 364 89L353 95Q299 105 217 100Z', 'M57 65Q168 62 223 75L358 78H219Z',
      'M153 57L200 41H208L202 62ZM216 41H249L268 64H210ZM258 41L306 59L276 63Z') +
    path('stab', 'M14 74L40 59H108L63 75Z', true) + group(0, 3, 0.93, gaHighWing()) +
    gaCowl() + fairedWheel(206, 132) + fairedWheel(332, 132)));

  function gaSixCessna(stationair) {
    return group(58, 8, 0.7,
      tail('M47 63L20 4H43L91 51L132 56Z', 'M38 16L72 47L48 35Z') +
      (stationair ? line('strut', 'M219 95L199 132M325 91L333 132', 6) : '') +
      jet('M23 57L113 50L162 33H267L306 55L364 60Q376 65 371 89L339 100H183L23 68Z',
        'M75 78L191 93H356L339 100H183Z', 'M47 63L171 70L366 77H171Z',
        'M126 53L163 41H172V63L126 59ZM180 41H212V64H180ZM220 41H261L271 64H220ZM270 41L299 56L279 63Z') +
      path('stab', 'M15 73L42 59H95L55 73Z', true) +
      (stationair ? line('strut', 'M251 96L180 39', 5) + wheel(199, 132) + wheel(333, 132) : '') +
      gaHighWing() + gaCowl());
  }
  add('C206 C205 C207', gaSixCessna(true));
  add('C210', gaSixCessna(false));

  // Swept tuna tanks on the 310 and 340; wet-wing 421C has plain tips.
  function gaCessnaTwin(series) {
    var golden = series === 421;
    return group(42, 5, 0.8,
      tail('M51 65L19 5H42L98 50L136 56Z', 'M36 14L79 44L48 33Z') + nacelle(327, 72, 0.98) +
      jet(golden ? 'M24 57L105 48Q139 31 164 31H261Q279 31 301 55Q380 60 389 78Q383 100 314 101H161L24 68Z' :
        'M24 57L126 49L184 34H260Q277 34 302 56Q371 58 389 76Q380 96 301 101H193L24 68Z',
        'M88 80L194 94L365 91Q344 101 302 101H193Z', 'M37 63L167 72H368L324 78H179Z',
        (series === 310 ? 'M144 56L182 43H194V65H144ZM201 42H226V65H201Z' :
          (golden ? 'M125 48Q133 42 141 48V61Q133 67 125 61Z' : '') +
          'M151 46Q159 40 167 46V61Q159 67 151 61ZM179 45Q187 39 195 45V61Q187 67 179 61ZM207 45Q215 39 223 45V61Q215 67 207 61Z') +
        'M234 41H260L269 65H234ZM268 42L295 57L276 63Z') +
      path('stab', 'M15 77L53 59H102L54 77Z', true) +
      path('wing', 'M151 90Q221 81 272 90L153 111H109Z', true) + path('stab', 'M117 109L240 91L154 110Z') +
      (golden ? '' : path('eng', 'M74 105Q111 98 158 101Q188 105 161 112Q116 116 74 105Z', true) +
        path('fin', 'M82 105L173 106Q150 116 82 105Z')) + nacelle(285, 85, 1.01));
  }
  add('C310', gaCessnaTwin(310));
  add('C340', gaCessnaTwin(340));
  add('C421 C414', gaCessnaTwin(421));

  function gaPiperWing() {
    return path('wing', 'M163 91Q212 83 267 90L190 109H114Z', true) +
      path('stab', 'M118 107L190 92H210L160 107Z');
  }
  // Cherokee Six and Seneca share the wide cabin and low stabilator.
  function gaWidePiper(twin) {
    return group(58, 8, 0.7,
      tail('M39 70L24 6H46L87 53L129 60Z', 'M37 17L71 51L45 39Z') +
      (twin ? nacelle(326, 74, 1) : line('strut', 'M211 92V132M327 95L333 132', 6)) +
      jet(twin ? 'M23 60L121 55L163 34H260L302 57Q378 60 388 79Q377 100 312 102H177L23 71Z' :
        'M23 60L121 55L163 34H260L302 57L365 61Q377 67 371 86L357 96L312 102H177L23 71Z',
        'M84 83L183 95L356 94L312 102H177Z', 'M35 65L173 73L367 70L341 77H173Z',
        'M134 57L165 41H173V63ZM180 41H209V64H180ZM217 41H256L265 64H217ZM264 42L294 58L273 63Z') +
      path('stab', 'M15 82L35 69H100L64 82Z', true) + gaPiperWing() +
      (twin ? nacelle(284, 86, 1.04) : gaCowl() + fairedWheel(211, 132) + fairedWheel(333, 132)));
  }
  add('PA32', gaWidePiper(false));
  add('PA34', gaWidePiper(true));
  add('PA44', group(42, 5, 0.8,
    tail('M42 68L27 8H54L94 58Z', 'M41 16L77 53L46 40Z') +
    path('stab', 'M15 14L35 5H96L61 14Z', true) + nacelle(324, 74, 1) +
    jet('M26 61L151 55L191 34H265L302 56Q370 57 386 78Q383 99 297 102H201L26 70Z',
      'M104 84L211 95L357 93L295 102H201Z', 'M40 65L198 73L369 70L328 78H201Z',
      'M166 57L194 41H208V64ZM216 41H259L269 64H216ZM268 42L295 57L277 62Z') +
    gaPiperWing() + nacelle(281, 85, 1.02)));
  add('PA46', group(42, 5, 0.8,
    tail('M47 66L21 5H44L85 49L138 57Z', 'M39 15L69 46L46 37Z') +
    jet('M24 58L98 51Q143 32 176 32H244Q258 32 286 56L362 60Q378 64 371 84Q336 101 263 101H183L24 69Z',
      'M71 78L196 95L358 88Q327 101 263 101H183Z', 'M47 63L170 71L362 77H167Z',
      'M132 49L153 43V62H132ZM162 42H184V62H162ZM193 42H214V62H193ZM223 40H244L253 62H223ZM252 41L280 56L261 61Z') +
    path('stab', 'M14 78L44 61H103L55 78Z', true) +
    wing('M145 90Q210 82 260 89L150 108H92Z', 'M93 108L87 101L118 106Z', 'M102 106L228 90L151 107Z') + gaCowl()));

  // Mooney's nearly vertical fin leading edge and forward-raked rudder.
  add('M20P M20T', group(42, 5, 0.8,
    tail('M26 66L54 7H76L79 54L112 58Z', 'M55 24L71 14L72 44Z') +
    jet('M26 57L119 53L179 35Q219 29 246 34L300 58L363 61Q378 66 370 86L339 96L221 101L26 68Z',
      'M80 77L227 94L364 89L339 96L221 101Z', 'M36 62L200 76L365 71L323 78L204 81Z',
      'M144 55L180 41L201 40V64ZM209 40H241L254 63H209ZM250 41L292 58L262 62Z') +
    path('stab', 'M15 77L46 61H101L58 77Z', true) +
    path('wing', 'M161 90Q215 82 279 89L161 111H107Z', true) +
    path('stab', 'M115 109L244 90L162 110Z') + gaCowl()));

  function gaDiamondTwin(large) {
    return group(42, 5, 0.8,
      tail('M47 70L24 8H47L91 59L133 66Z', 'M40 18L76 55L48 41Z') +
      path('stab', 'M14 14L30 5H87L54 14Z', true) + nacelle(325, 74, 1) +
      jet(large ? 'M34 62Q119 59 148 44Q176 30 223 31Q261 31 300 57Q380 65 388 81Q376 103 228 103L158 90L34 71Z' :
        'M34 62Q153 63 178 47Q241 10 296 57Q377 66 388 82Q374 102 233 102L173 87L34 71Z',
        'M116 81Q259 103 378 88Q349 103 233 102L175 89Z', 'M66 66Q173 64 222 78L366 76Q254 91 210 81Z',
        (large ? 'M139 59L169 43L182 42L174 65ZM191 40L219 38L211 67H182Z' :
          'M173 60Q197 41 222 40L211 67Z') + 'M230 38Q259 37 291 58L270 67H219Z') +
      path('glass', 'M235 41L254 44L234 64H224Z') +
      wing('M157 89Q214 82 274 88L144 110H90Z', 'M90 110L73 83H82L112 110Z', 'M98 108L236 90L144 110Z') +
      path('eng', 'M153 90Q206 72 271 74L257 95L202 98Z', true) + nacelle(284, 85, 1.02));
  }
  add('DA42', gaDiamondTwin(false));
  add('DA62', gaDiamondTwin(true));

  add('AA5', group(58, 8, 0.7,
    tail('M37 66L24 9H47L81 55L116 59Z', 'M38 20L65 51L43 41Z') +
    line('strut', 'M224 93L211 132M312 91L334 132', 6) +
    jet('M23 59L144 55L187 35Q225 30 266 36L303 58L364 61Q378 66 370 88L338 98H206L23 69Z',
      'M91 80L209 92H355L338 98H206Z', 'M39 64L202 71L363 77H207Z',
      'M159 57L191 40H209V64H159ZM216 40H260L271 64H216ZM268 42L297 58L279 63Z') +
    path('glass', 'M224 43H245L226 61H219Z') + line('strut', 'M148 67H267', 2) +
    path('stab', 'M15 75L38 61H97L63 75Z', true) + gaPiperWing() + gaCowl() +
    fairedWheel(211, 132) + fairedWheel(334, 132)));

  // RV-7 (not the nosewheel -7A), with two forward mains and a tail spring.
  add('RV7 RV6 RV9 RV14', group(58, 8, 0.7,
    tail('M39 68L22 17Q21 5 42 6Q63 7 90 59Z', 'M35 16Q54 17 70 49L39 32Z') +
    line('strut', 'M63 70L31 91', 4) + group(30, 92, 0.63, wheel(0, 0)) +
    line('strut', 'M277 93L252 132', 7) +
    jet('M24 60L152 56Q173 54 193 40C224 22 260 30 288 56L361 60Q376 64 370 88L336 99L230 104L24 70Z',
      'M112 84L233 97L361 91L336 99L230 104Z', 'M45 65Q155 59 232 80L364 71Q268 90 226 84Z',
      'M168 60Q216 13 264 46L255 65ZM270 49L283 59L262 64Z') +
    path('glass', 'M206 43Q225 34 244 40L214 62H186Z') +
    path('stab', 'M14 79L39 61H107L64 79Z', true) +
    path('wing', 'M174 92Q232 82 286 91L223 111H124Z', true) +
    path('stab', 'M132 109L210 92H237L183 109Z') + gaCowl() + fairedWheel(252, 132)));

  add('T34P', group(42, 5, 0.8,
    tail('M40 65L26 6H50L88 55L128 60Z', 'M40 16L73 50L46 38Z') +
    jet('M24 58L125 53L161 36Q217 25 263 36L301 58L362 61Q377 65 370 87L336 98L214 102L24 69Z',
      'M98 82L217 95L361 90L336 98L214 102Z', 'M50 64L211 73L363 72L326 79H212Z',
      'M140 54L164 40L172 60ZM171 39L207 36L211 61H180ZM215 36L255 39L266 62H219ZM264 42L293 57L274 61Z') +
    line('strut', 'M133 65H280', 2) + path('stab', 'M15 78L43 60H102L57 78Z', true) +
    wing('M154 91Q225 82 273 89L161 111H103Z', 'M104 111L98 105L129 109Z', 'M120 109L234 90L161 111Z') + gaCowl()));

  // Cozy: aft pusher, swept wing with tip rudders, raised nose leg and fixed mains.
  add('COZY', group(58, 8, 0.7,
    tail('M104 65L65 6H86L153 61Z', 'M80 16L128 54L96 39Z') +
    '<g transform="translate(33 67) scale(-1 1)">' + propeller(0, 0, 1.32) + '</g>' +
    line('strut', 'M182 83L156 132', 7) +
    jet('M40 55L133 52Q156 50 180 37Q218 19 262 45L289 60Q360 62 388 80Q386 96 209 98L95 89L40 78Z',
      'M56 81L192 90L378 85Q350 97 209 98L95 89Z', 'M47 62L189 76L375 78L205 82Z',
      'M149 60L186 41L207 37L199 65ZM216 37Q241 36 280 60L208 66Z') +
    path('glass', 'M222 40L242 45L224 62H214Z') + path('dark', 'M50 70L85 72L77 78L50 75Z') +
    wing('M91 79Q146 72 223 80L105 99H50Z', 'M50 99L26 31H45L100 96L69 106Z', 'M71 97L198 81L105 99Z') +
    path('body', 'M39 44L79 87L52 73Z') + path('stab', 'M279 81L322 70H361L321 82Z', true) +
    fairedWheel(156, 132)));

  // Short A318: extra fin height, small wingtip fences and one wing exit.
  add('A318', group(22, 1, 0.91,
    tail('M57 54L24 4H46L103 50Z', 'M40 13L78 41L56 34Z') +
    jet('M16 51L89 46H334Q358 46 373 61C402 69 400 88 359 90H125Q83 90 16 57Z',
      'M46 69Q98 83 150 82H362L389 79Q382 90 359 90H125Q84 90 46 69Z',
      'M59 54Q85 71 141 71H357L339 74H129Q84 74 59 54Z',
      'M342 56L350 54L351 62L342 63ZM352 54H360L371 62H353Z') +
    cabin(63, [103, 328], 8.5, { hatches: [197], scale: 1.1 }) +
    path('stab', 'M17 68L54 55H84L37 69Z', true) +
    path('pylon', 'M198 82H244L263 98H219Z', true) + engine(225, 101, 1.07) +
    wing('M149 80H238L126 99H108Z', 'M107 93L124 98L110 105Z', 'M108 99L220 83L126 99Z')));

  // Long, slim JT8D installation with a separate exhaust collar.
  function paxJt8d(x, y, scale) {
    return group(x, y, scale,
      path('dark', 'M-7 -5H6V6H-7Z') + path('pylon', 'M0 -6H15V7H0Z') +
      path('eng', 'M7 -6L60 -9Q69 -9 64 9L7 7Z', true) +
      path('body', 'M10 -5L59 -7V-4L10 -2Z') + path('dark', 'M9 4L60 5L63 9L9 7Z') +
      '<ellipse class="s-body" cx="63" rx="3.8" ry="9"/><ellipse class="s-dark" cx="64" rx="2.6" ry="7.5"/>');
  }
  // Short 727: no extra forward mid-cabin door. The centre intake feeds an S-duct.
  add('B721',
    tail('M40 56L28 10H48L93 51Z', 'M41 16L69 42L48 34Z') +
    path('stab', 'M16 14L32 5H72L48 14Z', true) +
    path('eng', 'M19 52L45 42Q55 31 87 32Q94 39 87 48L57 55H19Z', true) +
    path('body', 'M48 43Q61 33 83 34V37L65 38Z') +
    path('dark', 'M17 51H31V61H17ZM87 33C92 34 92 47 87 48C82 48 82 34 87 33Z') +
    jet('M27 54L97 48H342Q360 48 375 61Q394 67 394 74Q392 85 348 86H132Q83 86 27 61Z',
      'M63 74L135 80H362L391 77Q379 86 348 86H132Q92 86 63 74Z',
      'M76 60L133 70H368L343 73H125Z',
      'M348 55H355V63H348ZM357 55H365L374 63H357ZM352 51H361L357 53H352Z') +
    cabin(64, [333], 7.8, { span: [129, 333], hatches: [176, 190] }) +
    line('strut', 'M62 72L112 80H125', 1.3) + paxJt8d(47, 60, 1.1) +
    wing('M133 78H225L106 100H87Z', 'M87 100L96 94L106 100Z', 'M87 100L207 82L106 100Z'));

  // Scale the common shell by series length; keep engines and tail details distinct.
  function pax737(x, size, pitch, original, ng, hatches) {
    return group(x, 3, size,
      tail(original ? 'M52 55L25 5H42L92 51Z' : 'M52 55L25 5H42L88 43L119 51Z', 'M39 15L73 43L54 35Z') +
      jet('M17 52L85 49H345Q363 49 375 61Q394 67 394 73Q394 83 351 85H126Q81 85 17 57Z',
        'M41 65Q95 79 145 79H351L388 78Q379 85 351 85H126Q86 85 41 65Z',
        'M47 55Q87 70 139 70H367Q354 73 315 73H136Q82 73 47 55Z',
        'M352 56H358V62H352ZM360 56H365L373 62H360Z' + (ng ? '' : 'M354 52H363L359 54H354Z')) +
      cabin(63, [94, 340], pitch, { hatches: hatches }) +
      path('stab', 'M16 67L55 57H82L37 68Z', true) +
      (original ? path('pylon', 'M183 78H232L242 91H191Z', true) + paxJt8d(176, 92, 1.22) :
        path('pylon', 'M198 78H244L262 92H218Z', true) + engine(229, 93, ng ? 1 : 0.86)) +
      (ng ? wing('M151 77H236L115 97H96Z', 'M96 97L106 91L115 97Z', 'M96 97L218 80L115 97Z') :
        wing('M160 78H231L134 94H116Z', 'M116 94L124 89L134 94Z', 'M116 94L211 81L134 94Z')));
  }
  add('B732', pax737(25, 0.89, 8.2, true, false, [192]));
  add('B733', pax737(14, 0.94, 7.3, false, false, [192]));
  add('B734', pax737(2, 0.99, 6.5, false, false, [186, 198]));
  add('B735', pax737(24, 0.89, 8, false, false, [192]));
  add('B736', pax737(24, 0.89, 8, false, true, [192]));

  // Douglas twins: pointed DC-9 cone versus the later flat screwdriver fairing.
  function paxDouglas(x, size, pitch, md, v2500) {
    return group(x, 4, size,
      tail(md ? 'M44 56L32 5H48L50 12L91 54Z' : 'M44 56L32 12H51L88 54Z', 'M45 20L68 43L50 35Z') +
      path('stab', 'M16 16L34 8H74L48 16Z', true) +
      jet((md ? 'M17 55L84 51' : 'M16 59L84 51') + 'H338Q361 51 375 64Q394 70 394 76Q391 84 356 84H119Q76 84 ' + (md ? '17 63Z' : '16 59Z'),
        'M63 76Q103 80 160 79H365L391 77Q388 84 356 84H119Q91 84 63 76Z',
        'M75 63L128 70H365L340 73H125Z', 'M346 58H353V65L346 64ZM355 58H362L373 65H355Z') +
      cabin(64, v2500 ? [121, 332] : [332], pitch, { span: [121, 332], hatches: [175, 188], scale: 0.92 }) +
      path('pylon', 'M45 56L94 51L102 65H50Z', true) +
      (v2500 ? engine(68, 56, 0.99) : paxJt8d(44, 57, md ? 1.05 : 0.94)) +
      wing('M133 77H211L117 97H98Z', 'M98 97L106 92L117 97Z', 'M98 97L194 81L117 97Z'));
  }
  add('DC93', paxDouglas(30, 0.86, 8.6, false, false));
  add('DC95', paxDouglas(18, 0.92, 7.3, false, false));
  add('MD87', paxDouglas(23, 0.89, 8.1, true, false));
  add('MD90', paxDouglas(0, 1, 6.1, true, true));

  add('C919',
    tail('M54 53L23 5H44L94 46L113 50Z', 'M40 16L78 43L54 34Z') +
    jet('M16 51L89 47H335Q356 47 374 60C389 66 394 70 394 74Q391 85 351 85H120Q79 85 16 56Z',
      'M52 69L133 79H363L390 76Q383 85 351 85H120Q79 85 52 69Z',
      'M57 54Q83 69 142 69H357L343 72H133Q82 72 57 54Z',
      'M343 56Q353 52 366 55L375 62L359 61L344 64Z') +
    line('strut', 'M356 54L358 62', 1.5) + cabin(62, [92, 331], 7, { hatches: [185, 198] }) +
    path('stab', 'M17 67L53 55H78L36 68Z', true) +
    path('pylon', 'M198 78H243L260 91H223Z', true) + engine(227, 93, 1.08) +
    wing('M151 77H232L121 96H105Z', 'M105 96L88 76H94L121 96Z', 'M105 96L216 80L121 96Z'));

  add('SU95', group(29, 6, 0.86,
    tail('M56 51L25 4H47L104 48Z', 'M42 15L80 42L60 34Z') +
    jet('M16 50L88 45H329Q354 45 372 60Q394 69 394 76Q391 88 352 88H131Q82 88 16 56Z',
      'M52 69Q96 81 149 81H359L390 78Q383 88 352 88H131Q90 88 52 69Z',
      'M65 54Q94 69 142 69H349L333 72H133Q89 72 65 54Z',
      'M340 55L350 53L352 61L341 63ZM352 53H360L371 61H354Z') +
    cabin(61, [102, 325], 10, { scale: 1.13 }) + path('stab', 'M17 67L55 54H85L39 68Z', true) +
    path('pylon', 'M206 79H248L267 99H224Z', true) + engine(228, 99, 1.14) +
    wing('M161 79H247L140 99H120Z', 'M120 99L129 93L140 99Z', 'M120 99L226 83L140 99Z')));

  // Early Airbus widebodies. The shortened A310 has a single wing exit.
  function paxA300(short) {
    return group(short ? 20 : 0, short ? 4 : 0, short ? 0.9 : 1,
      tail('M54 49L25 5H46L98 46Z', 'M41 15L79 41L56 34Z') +
      jet('M16 48L89 42H332Q357 42 373 58Q394 65 394 73Q392 86 354 86H122Q80 86 16 54Z',
        'M49 68Q92 79 146 79H364L390 76Q382 86 354 86H122Q85 86 49 68Z',
        'M57 53Q94 67 143 67H363L346 70H137Q88 70 57 53Z',
        'M341 53L350 51L352 59L342 60ZM352 51H360L372 59H354Z') +
      (short ? cabin(59, [94, 328], 6.7, { hatches: [193], scale: 0.91 }) :
        cabin(59, [89, 143, 251, 328], 5.8, { scale: 0.86 })) +
      path('stab', 'M17 64L54 52H81L36 66Z', true) +
      path('pylon', 'M188 78H238L257 94H214Z', true) + engine(220, 94, short ? 1.13 : 0.99) +
      wing('M143 77H234L121 96H102Z', short ? 'M101 89L121 96L104 102Z' : 'M102 92L121 96L103 99Z',
        'M102 96L216 80L121 96Z'));
  }
  add('A306 A30B', paxA300(false));
  add('A310', paxA300(true));

  // Trent-powered A340s; the -600 adds a fifth floor-level exit over the wing.
  function paxTrent340(long) {
    return group(long ? 0 : 16, long ? 0 : 3, long ? 1 : 0.92,
      tail('M50 50L23 6H42L93 48Z', 'M39 16L75 42L54 32Z') +
      jet('M16 49L86 46H340Q362 46 376 60Q394 66 394 72Q393 82 360 82H111Q79 82 16 54Z',
        'M52 68Q98 76 145 76H363L391 74Q383 82 360 82H111Q84 82 52 68Z',
        'M58 55Q93 66 140 66H367L350 69H134Q87 69 58 55Z',
        'M348 55L356 53L357 60L349 61ZM358 53H365L374 60H359Z') +
      cabin(60, long ? [80, 139, 200, 264, 336] : [85, 144, 257, 336], long ? 5.2 : 5.8, { scale: 0.73 }) +
      path('stab', 'M17 63L51 53H76L34 65Z', true) +
      path('pylon', 'M145 76L185 78L201 90H166ZM207 75H247L264 93H226Z', true) +
      engine(166, 91, 0.89) + engine(226, 94, 0.98) +
      wing('M140 74H239L104 91H88Z', 'M88 91L79 74H85L104 91Z', 'M88 91L218 77L104 91Z'));
  }
  add('A345', paxTrent340(false));
  add('A346', paxTrent340(true));

  // Classic 747s have clean wingtips. Show the original three-window lounge
  // on the -100, extended upper deck on the -300 and unladen shuttle carrier.
  function paxClassic747(series) {
    var carrier = series === 0, stretched = series === 300;
    var hump = stretched ? 'H225C255 44 254 32 279 32' : 'H265C286 44 287 32 304 32';
    var upper = stretched ? cabin(41, [303], 6, { scale: 0.72, span: [273, 341] }) :
      cabin(41, [], series === 200 ? 5.3 : 10, { hatches: [296], scale: 0.72, span: [series === 200 ? 301 : 313, 342] });
    return tail('M53 51L24 5H44L103 49Z', 'M41 16L79 41L56 35Z') +
      (carrier ? path('fin', 'M57 56L49 30H60L76 54ZM72 44L80 34H85L91 44ZM249 44L255 35H260L266 44Z', true) : '') +
      jet('M16 47L91 44' + hump + 'H349Q366 32 377 50C396 58 405 80 365 82H113Q80 82 16 51Z',
        'M54 67Q94 75 139 75H366L392 71Q385 82 359 82H113Q86 82 54 67Z',
        'M53 51Q85 65 136 65H382L368 68H131Q83 68 53 51Z',
        'M349 40H358L359 46H349ZM360 40H367L374 47L361 46Z') +
      cabin(58, [90, 157, 226, 293, 359], 5.5, { scale: 0.75 }) + upper +
      path('stab', 'M16 59L48 50H73L34 61Z', true) +
      (carrier ? tail('M29 61L22 36H34L49 60L44 70H34Z', 'M31 43L43 59L36 55Z') : '') +
      fourEngines() + wing('M149 72H240L106 89H92Z', 'M92 89L100 84L106 89Z', 'M92 89L226 74L106 89Z');
  }
  add('BSCA', paxClassic747(0));
  add('B741 B74R', paxClassic747(100));
  add('B742', paxClassic747(200));
  add('B743', paxClassic747(300));

  add('IL96',
    tail('M51 50L21 5H46L91 41L125 47Z', 'M38 14L77 40L54 33Z') +
    jet('M16 48L97 42H326Q353 42 371 58Q393 66 394 74Q391 85 351 85H126Q85 85 16 54Z',
      'M47 68Q87 78 145 78H367L391 75Q384 85 351 85H126Q84 85 47 68Z',
      'M56 53Q88 67 141 67H365L342 70H133Q85 70 56 53Z',
      'M336 52L344 51L345 59L336 60ZM346 51H354L357 59H347ZM356 51L363 52L371 59H359Z') +
    cabin(59, [91, 147, 249, 324], 5.9, { scale: 0.83 }) +
    path('stab', 'M17 65L52 52H81L36 67Z', true) +
    path('pylon', 'M149 78H188L207 90H170ZM207 78H247L261 94H226Z', true) +
    engine(168, 92, 0.83) + engine(225, 95, 0.9) +
    wing('M140 76H237L109 94H91Z', 'M91 94L82 71H89L109 94Z', 'M91 94L215 80L109 94Z'));

  // Mriya: stagger the endplates in projection, and expose all three near pylons.
  add('A225',
    tail('M53 50L38 7H57L89 46Z', 'M51 16L77 42L59 33Z') +
    path('stab', 'M43 50L76 40H100L69 51Z', true) +
    path('pylon', 'M104 42L111 35H117L123 42ZM264 42L270 34H276L283 42Z', true) +
    jet('M16 49L122 40H327Q353 40 369 54Q394 62 394 72Q393 87 348 88H138L16 54Z',
      'M101 77H389Q378 87 348 88H138Z', 'M52 51Q138 63 389 60L377 64H136Z',
      'M325 46H334V53H325ZM337 46H347L350 53H338ZM350 47L357 48L366 55H353Z') +
    line('strut', 'M341 57L354 87M307 44V56H315V44Z', 1.2) +
    path('stab', 'M115 82L147 75H270L297 85L264 95H148Z', true) +
    path('stab', 'M16 62L54 50H84L34 64Z', true) +
    tail('M30 62L17 18H36L63 59L52 66H36Z', 'M30 28L52 55L37 47Z') +
    path('pylon', 'M100 59H131L145 80H117ZM155 51H188L200 75H171ZM211 45H244L259 70H229Z', true) +
    engine(225, 73, 0.94) + engine(168, 79, 0.89) + engine(112, 85, 0.84) +
    path('wing', 'M154 44L177 37H222L247 44L92 69H73Z', true) + path('stab', 'M73 69L225 47L92 69Z'));

  // Twin fins, twin exhausts and tall, swept side intakes.
  add('F15',
    path('stab', 'M35 66L25 10H56L104 60Z', true) +
    tail('M54 70L49 5H82L131 62Z', 'M63 16H76L99 47L68 34Z') +
    path('dark', 'M28 66L67 62L74 89L29 85Z') +
    jet('M48 64L119 55L199 54Q245 47 256 40Q278 23 312 53L354 60L396 73L365 77L275 79L239 92H100L51 85Z',
      'M49 79L220 82L275 73H376L282 79L240 92H100Z', 'M116 61L239 60L218 65H119Z',
      'M251 48Q273 23 294 43L300 52ZM297 44L310 55H303Z') +
    path('glass', 'M264 42Q278 34 287 41L276 45Z') +
    path('eng', 'M140 66L268 57L242 94H117Z', true) +
    path('dark', 'M244 65L268 57L242 94L229 91Z') +
    path('wing', 'M85 73L238 65L135 85H78Z', true) +
    path('stab', 'M16 90L60 73H106L52 90Z', true));

  // Single fin, bubble canopy and chin intake.
  add('F16',
    tail('M73 62L24 5H57L129 54L185 63Z', 'M47 15L98 51L67 39Z') +
    path('dark', 'M16 68L58 61V88L16 82Z') +
    jet('M39 65L208 55L238 51Q278 9 315 56L357 66L396 83L333 82L282 79L184 90H104L39 84Z',
      'M43 80L197 82L292 73L382 81L282 79L184 90H104Z', 'M102 60L238 57L217 63H115Z',
      'M241 52Q278 14 311 56Z') +
    path('glass', 'M259 45Q279 30 294 44L280 47Z') +
    path('fin', 'M89 84H119L95 109H81Z', true) +
    path('eng', 'M124 86L231 83L248 86Q278 82 267 102L218 101L181 96Z', true) +
    path('dark', 'M254 87Q275 83 266 101L247 99Z') +
    path('stab', 'M14 89L63 73H127L55 89Z', true) +
    path('wing', 'M96 71L242 64L147 86H87Z', true) + path('fin', 'M70 83H147L137 87H70Z'));

  add('T38',
    tail('M52 69L19 8H41L115 63Z', 'M36 20L84 55L51 39Z') +
    path('dark', 'M18 69L56 65V86L17 83Z') +
    jet('M33 65L164 57L205 49Q229 31 251 44Q285 34 310 61L352 72L395 82L320 81L218 79L173 85H52L33 83Z',
      'M46 79H219L316 75L383 81L221 79L173 85H52Z', 'M95 65H321L288 69H121Z',
      'M205 54Q232 32 248 48L243 56ZM253 46Q279 38 303 60L250 56Z') +
    path('glass', 'M217 50L235 43L228 51ZM263 48L283 49L274 54Z') +
    path('eng', 'M59 74L194 65L185 84H80Z', true) + path('dark', 'M185 68L198 65L187 84H178Z') +
    path('stab', 'M14 89L61 74H98L48 89Z', true) + path('wing', 'M106 76L198 72L153 91H104Z', true));

  // Two paired engine pods on the visible wing of the B-52.
  function bomberPod(x, y) {
    return group(x, y, 0.67,
      path('pylon', 'M-24 -31L10 -33L27 -9H5Z', true) +
      engine(8, -3, 0.95) + engine(-2, 2, 0.95));
  }
  add('B52', tail('M56 56L25 7H44L100 50Z', 'M40 16L78 45L57 37Z') +
    jet('M15 54L74 50H319L334 42H349L362 54Q393 57 396 69Q391 77 362 78H113L15 59Z',
      'M81 71H393L365 78H113Z', 'M52 57L136 63H332L305 66H136Z',
      'M326 51L335 45H342V52ZM345 45H350L358 53H345Z') +
    path('stab', 'M15 69L47 56H79L29 69Z', true) +
    path('eng', 'M129 69L144 65H188L196 81H135Z', true) +
    bomberPod(140, 94) + bomberPod(211, 87) +
    path('wing', 'M142 51H234L85 81H67Z', true) + path('stab', 'M67 81L202 56L85 81Z'));

  // The H160 has a shrouded tail fan and two stacked horizontal stabilizers.
  add('H160', heliFrame(
    tail('M52 70L27 6H43L92 52L72 82Z', 'M45 20L69 46L50 37Z') +
    jet('M51 42L136 48Q174 31 210 33H267Q295 36 316 65Q364 88 313 95H186L135 65L53 58Z',
      'M153 70L207 86H334L316 95H185Z', 'M66 51L140 54Q222 90 333 75L310 84L189 79L137 60Z',
      'M181 51H199V68L181 64ZM206 49H226V70H206ZM232 46H252V71H232ZM258 44H278L288 72H258ZM284 46L296 50L316 69L295 71Z') +
    path('wing', 'M137 48L162 27L244 23L269 39Z', true) +
    path('dark', 'M149 41L166 30H193L180 41ZM222 29H247L256 36H222Z') +
    path('stab', 'M161 86L193 80L249 87L227 96H192Z', true) + heliFan(1) +
    path('wing', 'M74 43L91 36H130L116 43ZM77 68L96 61H137L121 68Z', true)));

  // Van's RV-8 is tandem; the RV-10 has a second row of seats.
  add('RV8', group(57, 7, 0.71,
    tail('M41 68L19 9H41L95 62Z', 'M36 19L72 54L47 40Z') +
    line('strut', 'M67 71L36 92M281 90L259 132', 6) + group(36, 92, 0.6, wheel(0, 0)) +
    jet('M22 61L130 53Q207 2 297 58L365 61L371 88L313 99H223L22 72Z',
      'M113 84L231 93L361 90L321 99H217Z', 'M64 64L188 68L350 81L238 80Z',
      'M134 55Q191 21 258 43L266 60ZM265 45L293 59H273Z') +
    path('glass', 'M163 47Q192 34 225 41L192 52Z') + path('stab', 'M15 77L41 63H103L58 78Z', true) +
    gaPiperWing() + gaCowl() + fairedWheel(259, 132)));

  add('RV10', group(57, 7, 0.71,
    tail('M49 64L31 5H52L101 54L139 58Z', 'M48 16L81 48L56 36Z') +
    line('strut', 'M241 91L215 132M324 91L345 132', 6) +
    jet('M20 57L115 53L179 33Q205 23 253 32L307 55L363 60L373 85Q343 101 283 101H191L20 69Z',
      'M92 82L192 94L358 91L293 101H191Z', 'M41 62L201 74L361 70L309 80H199Z',
      'M147 55L187 38H206V61ZM214 36H249L260 61H214ZM258 39L298 57L269 60Z') +
    path('stab', 'M15 76L45 59H107L56 76Z', true) + gaPiperWing() + gaCowl() +
    fairedWheel(215, 132) + fairedWheel(345, 132)));

  add('RV12', group(56, 8, 0.7,
    tail('M49 72L27 8H49L107 60Z', 'M44 19L84 55L53 39Z') +
    line('strut', 'M234 95L218 131M319 90L341 131', 5) +
    jet('M19 63L132 56Q226 -3 295 60L363 65L370 84Q358 104 230 104L19 71Z',
      'M85 81L236 96L359 92L276 104H219Z', 'M61 68L207 75L355 72L295 82H218Z',
      'M158 54Q237 8 288 60L197 64Z') + path('glass', 'M193 46Q223 29 260 44L218 55Z') +
    path('stab', 'M14 78L53 62H103L56 79Z', true) + gaPiperWing() + gaCowl() +
    wheel(218, 131) + wheel(341, 131)));

  // Citation III: long pointed radome, swept supercritical wing and high T-tail.
  add('C650',
    tail('M43 57L27 9H48L93 44L134 51Z', 'M40 16L76 44L48 34Z') +
    path('stab', 'M16 13L36 5H84L53 14Z', true) +
    jet('M18 52L118 43Q146 40 175 40H283Q311 40 337 63Q377 71 394 82Q388 90 335 92H168Q117 92 18 58Z',
      'M80 78L166 86H355L390 84Q375 92 330 92H168Q124 92 80 78Z',
      'M49 57Q129 73 185 72L366 71L342 75L178 77Q106 75 49 57Z',
      'M284 48L302 49L306 63L283 64ZM306 50L315 52L331 63H311Z') +
    ovalWindows(143, 7, 18, 5.3) + bizDoor(268, 2.25) + engine(79, 53, 1.27) +
    path('pylon', 'M124 82L209 79L252 87L212 94H162Z', true) +
    path('wing', 'M148 84Q190 80 236 84L134 103L105 102Z', true) +
    path('stab', 'M106 102L214 86L134 103Z'));

  // Learjet 31A: small cabin, Delta fins and long wing without tip tanks.
  add('LJ31',
    tail('M41 59L32 10H53L89 48L118 54Z', 'M43 18L73 47L48 38Z') +
    path('stab', 'M16 16L34 6H79L51 16Z', true) +
    path('pylon', 'M66 64L60 81L108 75Z', true) +
    path('stab', 'M52 63L43 88L104 76Z', true) +
    jet('M18 54L127 45H271Q298 45 325 65Q376 72 394 84Q384 91 334 92H158Q108 92 18 60Z',
      'M80 80Q135 89 233 86L390 85Q379 92 333 92H158Z',
      'M44 60L157 73H359L326 77H156Z', 'M269 52H288L291 65H267ZM293 53Q309 57 319 65H296Z') +
    ovalWindows(146, 4, 25, 7.5) + bizDoor(248, 2.15) + engine(82, 55, 1.16) +
    wing('M152 83L201 81L230 84L178 103H136Z', 'M136 103L122 77H130L156 103Z', 'M136 103L216 85L178 103Z'));

  // Learjet 55: broad stand-up cabin above the narrow wing saddle.
  add('LJ55',
    tail('M44 59L33 11H55L94 45L128 52Z', 'M46 19L77 45L51 38Z') +
    path('stab', 'M16 15L35 6H83L53 15Z', true) +
    jet('M18 52L92 44Q126 37 157 37H269C301 37 313 50 332 64Q377 72 394 84Q383 94 327 94H158C108 94 66 73 18 58Z',
      'M78 80Q132 91 195 87L390 86Q374 94 327 94H158Q111 94 78 80Z',
      'M52 58Q119 73 178 73L365 72L327 77H167Q104 75 52 58Z',
      'M275 46L295 48L300 63L272 65ZM300 49Q313 54 325 64H305Z') +
    ovalWindows(144, 5, 22, 7.6) + bizDoor(254, 2.55) + engine(78, 51, 1.25) +
    path('pylon', 'M117 82L197 78L246 85L208 97H156Z', true) +
    wing('M146 84Q193 79 234 85L174 104H132Z', 'M132 104L118 77H126L155 104Z', 'M132 104L217 87L174 104Z'));

  // Falcon 6X: two large fans, low tailplane and a broad, flowing cockpit.
  add('FA6X',
    tail('M52 55L20 5H42L100 42L139 49Z', 'M37 13L82 42L54 33Z') +
    jet('M19 50L95 40Q120 36 159 36H302C329 36 338 47 353 61C371 66 394 76 394 81Q393 92 340 92H158Q116 92 19 56Z',
      'M81 78Q154 90 295 86L392 83Q387 92 340 92H158Q122 92 81 78Z',
      'M61 57Q123 74 189 73L376 70L345 75L184 78Q115 78 61 57Z',
      'M301 45Q311 42 323 46L328 61L299 64ZM327 47Q338 51 347 61H333Z') +
    path('glass', 'M306 47H319L309 56H303Z') +
    path('stab', 'M16 65L48 51H97L41 66Z', true) +
    group(0, 3, 0.91, ovalWindows(154, 14, 9.9, 3.8)) + bizDoor(277, 2.5) +
    engine(69, 48, 1.57) + path('pylon', 'M112 81L196 78L252 85L214 95H157Z', true) +
    wing('M142 83Q188 78 239 84L118 103H93Z', 'M93 103Q83 98 73 76H80L111 103Z', 'M94 103L215 86L118 103Z'));

  // Astra-derived G150: cruciform tail, deep forward glazing and short winglets.
  add('G150',
    tail('M47 57L23 5H46L96 44L132 51Z', 'M39 14L79 44L52 35Z') +
    path('stab', 'M16 33L45 22H93L57 33Z', true) +
    jet('M18 53Q111 40 149 39H274Q306 39 333 63Q382 73 394 85Q386 95 326 95H164Q108 95 18 60Z',
      'M77 80Q127 89 201 88L390 86Q374 95 326 95H164Q114 95 77 80Z',
      'M56 59Q129 76 214 74L364 73L332 79H169Q110 78 56 59Z',
      'M276 47H293L299 63L274 66ZM298 48L307 51L326 64H304Z') +
    ovalWindows(145, 6, 18.5, 6.3) + bizDoor(258, 2.5) + engine(75, 54, 1.34) +
    wing('M144 85Q187 80 235 85L149 104H114Z', 'M114 104L104 85H111L132 104Z', 'M114 104L218 87L149 104Z'));

  // Legacy 600/650: slender ERJ cabin, belly fairing and tall winglets.
  add('E35L',
    tail('M46 60L29 11H50L96 51L120 55Z', 'M43 20L78 48L52 39Z') +
    path('stab', 'M16 15L32 6H74L48 15Z', true) +
    jet('M18 54L111 48H312Q340 48 359 65Q390 76 394 81Q390 87 344 87H132Q85 87 18 59Z',
      'M74 76L143 82H391L349 87H132Q97 87 74 76Z', 'M52 60L148 72L372 71L347 75H142Z',
      'M323 55H334L336 65H322ZM337 55L345 58L353 65H340Z') +
    cabin(63, [306], 11.5, { span: [130, 293], scale: 1.55 }) +
    path('pylon', 'M59 56L103 48L119 69H67Z', true) + engine(81, 57, 0.97) +
    path('pylon', 'M110 78L211 77L253 84L218 91H155Z', true) +
    wing('M144 80Q184 77 227 81L134 101H111Z', 'M111 101L96 74H103L127 101Z', 'M111 101L211 83L134 101Z'));

  // Duchess: T-tail, retractable gear and a pair of broad piston cowls.
  function biz6DuchessPod(x, y) {
    return group(x, y, 1,
      path('eng', 'M-112 9L-79 -9Q-60 -15 -14 -13Q-2 -12 -3 2L-11 13L-55 16Z', true) +
      path('body', 'M-83 -5Q-53 -15 -12 -10L-15 -6Z') +
      path('dark', 'M-22 -5H-5L-7 2H-19ZM-61 7L-38 5L-42 10L-58 12Z') + propeller(0, 0, 0.93));
  }
  add('BE76',
    tail('M48 65L32 11H60L99 52L135 59Z', 'M47 19L83 51L56 39Z') +
    path('stab', 'M16 17L35 6H104L68 17Z', true) + biz6DuchessPod(320, 66) +
    jet('M29 59L136 50L189 35Q204 31 254 33Q271 33 304 56L361 62Q389 66 394 77Q385 93 295 95H189L29 68Z',
      'M70 74L187 88L374 85Q344 95 295 95H189Z', 'M41 63L186 73L386 71L367 77L187 79Z',
      'M150 54L183 44L189 65H148ZM190 43L213 40H225V65H196ZM233 40H253L265 65H233ZM261 41L296 57L272 64Z') +
    path('glass', 'M237 44H251L239 59Z') +
    path('wing', 'M141 85Q221 78 277 86L203 104H144Z', true) +
    path('stab', 'M145 104L255 88L203 104Z') + biz6DuchessPod(285, 67));

  // Musketeer: fixed tricycle gear, constant-chord wing and low stabilator.
  add('BE23',
    tail('M48 58L25 5H53L95 45L148 53Z', 'M42 14L79 44L52 33Z') +
    line('strut', 'M213 77L194 98M344 75L350 98M332 78L349 92', 4) +
    wheel(194, 97) + wheel(350, 97) +
    jet('M26 52L127 46L183 33Q203 28 256 30Q274 30 304 53L367 55Q379 60 377 72L363 80L278 84H202L26 61Z',
      'M76 67L205 77L367 75L355 81L278 84H202Z', 'M41 56L188 64L372 62L365 67L188 70Z',
      'M143 48L180 39L187 58H142ZM187 38L219 36V58H194ZM227 36H255L267 58H227ZM263 37L296 53L274 58Z') +
    path('glass', 'M231 39H249L232 54Z') +
    path('stab', 'M16 71L44 56H111L73 71Z', true) +
    path('wing', 'M161 75Q215 69 274 75L239 88H132Z', true) +
    path('stab', 'M133 88L252 77L239 88Z') +
    path('dark', 'M353 58H373L371 64H357ZM308 73L332 71L327 77H308Z') + propeller(383, 66, 0.92));

  // Beech 99: conventional tail, long baggage nose and PT6 exhaust stacks.
  function biz6Turbine(x, y) {
    return group(x, y, 1,
      path('eng', 'M-121 12L-77 -5L-27 -10L-5 -6V7L-23 15L-78 14Z', true) +
      path('body', 'M-76 -3L-28 -8L-9 -5L-33 -3Z') +
      path('dark', 'M-69 3L-42 -2L-37 3L-65 9ZM-27 8L-7 5L-15 11L-26 12Z') + propeller(0, 0, 0.92));
  }
  add('BE99',
    tail('M44 59L25 5H47L92 47L128 51Z', 'M40 14L75 45L51 35Z') +
    biz6Turbine(283, 66) +
    jet('M18 53L120 44H285Q304 44 326 62L376 72Q391 75 394 81Q386 89 341 90H165Q134 90 18 60Z',
      'M82 76L165 84L390 82Q380 90 341 90H165Z', 'M42 59L168 72L365 70L338 76H164Z',
      'M282 50H298L302 63H281ZM302 51L310 54L320 63H306Z') +
    bizDoor(107, 1.66) + ovalWindows(127, 8, 19, 5.4) +
    path('stab', 'M16 71L47 54H98L52 71Z', true) +
    path('wing', 'M138 81Q189 75 248 82L178 103H128Z', true) +
    path('stab', 'M129 103L229 84L178 103Z') + biz6Turbine(254, 67));

  // Skycatcher: short two-seat cabin, deep side glass and fixed tricycle gear.
  add('C162', group(59, 7, 0.7,
    tail('M46 64L19 6H44L92 51L141 58Z', 'M36 15L74 49L47 36Z') +
    line('strut', 'M251 95L230 133M327 94L339 133', 5) +
    jet('M23 58L174 55L222 34H279L317 59L362 62Q377 67 371 86L347 99Q296 108 238 101L185 84L23 67Z',
      'M88 74L241 94L360 92L347 99Q296 108 238 101L185 84Z', 'M39 62L234 74L367 70L334 77L234 80Z',
      'M204 56L226 42H274L285 69Q259 76 220 65ZM282 42L310 59L292 65Z') +
    path('stab', 'M15 72L46 59H94L59 73Z', true) + line('strut', 'M274 100L196 39', 5) +
    group(17, 0, 1, gaHighWing()) + gaCowl() + wheel(230, 133) + wheel(339, 133)));

  // Round-tail 170B and early straight-fin Skylark, before the swept tail.
  function ga6Classic(skylark) {
    return group(59, 7, 0.7,
      (skylark ? tail('M34 64L33 6H55Q62 44 105 54L130 58Z', 'M40 15L67 50L43 39Z') +
        line('strut', 'M246 94L229 132M331 93L340 132', 6) + wheel(229, 132) + wheel(340, 132) :
        tail('M31 66C20 30 25 8 43 8Q60 8 69 34Q75 51 110 58Z', 'M35 21Q45 11 60 44L36 35Z') +
        line('strut', 'M232 96L258 132M48 70L33 87', 6) + wheel(258, 132) + group(32, 88, 0.6, wheel(0, 0))) +
      jet('M22 58L129 51L201 33H278L312 56L364 61Q377 67 371 88L344 100H227L174 87L22 68Z',
        'M83 75L229 93L361 92L344 100H227L174 87Z', 'M38 63L214 72L365 70L331 77H214Z',
        'M163 53L201 42H218V64L163 60ZM225 42H273L282 65H225ZM281 43L305 57L289 62Z') +
      path('stab', 'M14 75L39 60H98L59 76Z', true) + line('strut', 'M265 98L191 39', 5) +
      gaHighWing() + (skylark ? path('body', 'M312 57Q345 47 365 62L366 65Z', true) : '') + gaCowl());
  }
  add('C170', ga6Classic(false));
  add('C175', ga6Classic(true));

  // RG singles in cruise. Only the Cardinal has a cantilever wing.
  add('C72R', group(58, 7, 0.76,
    tail('M51 66L18 5H40L89 59Z', 'M37 17L72 54L52 39Z') +
    jet('M22 60L163 54Q203 50 221 34H288L326 57L366 62Q377 71 370 88L342 99H231L183 87L22 69Z',
      'M92 77L231 92H360L342 99H231L183 87Z', 'M40 65L226 77L365 73L322 80H226Z',
      'M198 57L222 42H246V65L201 61ZM253 42H283L295 65H253ZM291 43L316 58L302 62Z') +
    path('stab', 'M14 74L43 60L89 62L54 74Z', true) + line('strut', 'M275 98L203 39', 5) +
    group(13, 0, 1, gaHighWing()) + gaCowl()));
  add('C77R', group(58, 7, 0.76,
    tail('M45 62L16 7H38L99 55L141 59Z', 'M32 15L81 49L45 34Z') +
    jet('M22 58L134 55L198 33H254Q267 33 314 58L362 61Q375 64 371 85L353 95Q299 105 217 100L22 67Z',
      'M87 77Q251 100 364 89L353 95Q299 105 217 100Z', 'M57 65Q168 62 223 75L358 78H219Z',
      'M153 57L200 41H208L202 62ZM216 41H249L268 64H210ZM258 41L306 59L276 63Z') +
    path('stab', 'M14 74L40 59H108L63 75Z', true) + group(0, 3, 0.93, gaHighWing()) + gaCowl()));
  add('C82R', group(53, 7, 0.78,
    tail('M47 61L20 5H45L95 55Z', 'M39 17L71 49L49 38Z') +
    jet('M25 57L147 51L195 31H274L311 53L364 59Q378 67 370 89L343 101L229 104L180 89L25 68Z',
      'M72 74L226 94L359 92L343 101L229 104L180 89Z', 'M33 62L215 72L362 70L316 78H218Z',
      'M159 54L196 41L208 41V61ZM216 41H267L278 65H216ZM275 41L303 56L286 62Z') +
    path('stab', 'M15 73L43 59H94L60 73Z', true) + line('strut', 'M266 99L188 37', 5) +
    gaHighWing() + gaCowl()));

  // Wet-wing 402C, stretched Titan and PT6-powered Conquest I.
  function ga6Twin(series) {
    var titan = series === 404, turbine = series === 425;
    function motor(x, y) {
      return turbine ? group(x, y, 1,
        path('eng', 'M-117 -3L-61 -13L-6 -7V7L-14 14H-38L-51 9L-91 7Z', true) +
        path('body', 'M-93 -5L-62 -11L-14 -6L-61 -6Z') +
        path('dark', 'M-38 -4L-59 2L-65 -3L-43 -8ZM-24 8H-9L-15 13H-25Z') + propeller(0, 0, 1.04)) :
        nacelle(x, y, titan ? 1.04 : 0.98);
    }
    return group(47, 6, 0.78,
      tail('M48 62L19 5H41L96 48L133 54Z', 'M36 14L78 43L49 34Z') + motor(turbine ? 348 : 330, 70) +
      jet(titan ? 'M22 54L91 47Q115 32 137 32H267Q285 32 308 55Q377 60 391 76Q381 97 307 98H138L22 64Z' :
        'M22 54L112 47Q141 32 163 32H267Q285 32 308 55Q377 60 391 76Q381 97 307 98H165L22 64Z',
        titan ? 'M78 80L141 91H358L307 98H138Z' : 'M89 80L171 91H358L307 98H165Z',
        'M37 59L166 69H367L329 75H169Z', 'M239 41H265L275 62H239ZM273 42L301 56L282 61Z') +
      (turbine ? group(0, -10, 1, ovalWindows(136, 4, 27, 8)) :
        path('dark', (titan ? 'M111 46L126 42V62H111Z' : '') +
          'M136 44H151V62H136ZM161 42H177V62H161ZM187 42H203V62H187ZM213 42H229V62H213Z')) +
      path('stab', 'M15 73L49 56H100L55 73Z', true) +
      path('wing', 'M144 88Q200 79 268 87L151 108H99Z', true) + path('stab', 'M107 106L237 89L150 107Z') +
      motor(turbine ? 307 : 287, 84));
  }
  add('C402', ga6Twin(402));
  add('C404', ga6Twin(404));
  add('C425', ga6Twin(425));

  // Comanche and Twin Comanche: swept fin, low stabilator, tapered wing.
  function ga6Comanche(twin) {
    return group(53, 7, 0.77,
      tail('M41 69L19 6H43L93 55L135 61Z', 'M35 16L73 51L46 40Z') +
      (twin ? nacelle(330, 71, 0.95) : '') +
      jet(twin ? 'M22 61L141 54L185 34H253Q268 34 300 56Q368 60 388 78Q375 97 302 99H194L22 71Z' :
        'M22 61L141 54L185 34H253Q268 34 300 56L364 61Q377 69 371 86L350 96L302 99H194L22 71Z',
        'M87 81L202 92H360L302 99H194Z', 'M42 66L208 71L363 68L338 75H209Z',
        'M158 56L189 41H205L200 62H158ZM213 41H252L264 62H208ZM261 42L293 57L271 61Z') +
      path('stab', 'M15 79L39 66H98L53 79Z', true) +
      path('wing', 'M163 89Q223 81 272 88L174 108H119Z', true) + path('stab', 'M124 106L240 89L175 107Z') +
      (twin ? nacelle(287, 84, 0.98) : gaCowl()));
  }
  add('PA24', ga6Comanche(false));
  add('PA30', ga6Comanche(true));

  // P32R: original low-tail Lance. P32T: Turbo Lance II with a T-tail, like both Arrow IVs.
  function ga6Piper(wide, turbo) {
    var lowTail = wide && !turbo;
    return group(54, 7, 0.77,
      (lowTail ? tail('M39 70L24 6H46L87 53L129 60Z', 'M37 17L71 51L45 39Z') :
        tail('M42 67L25 10H51L89 56L128 61Z', 'M38 20L72 53L47 43Z') +
        path('stab', 'M14 15L36 5H94L53 16Z', true)) +
      jet(wide ? 'M23 60L121 55L163 34H260L302 57L365 61Q377 67 371 86L357 96L312 102H177L23 71Z' :
        'M22 62L143 57L188 35Q197 31 211 31H262L301 56L359 60Q378 63 371 85L357 96L303 102H201L22 72Z',
        wide ? 'M84 83L183 95L356 94L312 102H177Z' : 'M75 80L214 94L361 91L340 99L303 102H201Z',
        'M41 66L219 73L367 69L340 77H219Z',
        wide ? 'M134 57L165 41H173V63ZM180 41H209V64H180ZM217 41H256L265 64H217ZM264 42L294 58L273 63Z' :
        'M160 58L191 40H202V61ZM209 39H256L265 61H209ZM264 40L294 57L273 60Z') +
      (lowTail ? path('stab', 'M15 82L35 69H100L64 82Z', true) : '') + gaPiperWing() +
      (turbo ? path('eng', 'M316 93L363 87L353 100L326 103Z', true) +
        path('dark', 'M343 93L360 90L353 97H342Z') : '') + gaCowl());
  }
  add('P32R', ga6Piper(true, false));
  add('P32T', ga6Piper(true, true));
  add('P28T', ga6Piper(false, false));
  add('P28U', ga6Piper(false, true));

  // Hornet: slender pointed nose, forward bubble canopy, LERX line to the wing,
  // intake below and behind the cockpit, mid-fuselage fins canted outward.
  add('F18H',
    path('stab', 'M88 60L64 14H92L132 58Z', true) +
    path('dark', 'M18 66L56 62V80L22 78Z') +
    path('stab', 'M24 86L66 74H110L62 88Z', true) +
    tail('M110 60L94 6H126L170 58Z', 'M110 16H122L142 42L112 34Z') +
    jet('M32 66L120 60L210 58L256 54L264 52Q282 42 306 47L322 54L398 76L378 79L300 80L256 84L230 90H112L36 82Z',
      'M40 80H232L300 80L378 79L256 84L230 90H112Z', 'M112 63L240 59L222 64H114Z',
      'M268 52Q284 42 304 48L296 53Z') +
    path('glass', 'M272 51Q285 44 301 48L294 52Z') +
    path('dark', 'M366 70L398 76L372 77Z') +
    path('wing', 'M170 63L262 54L292 54L206 70Z', true) +
    path('fin2', 'M200 62L292 54L288 56L206 66Z') +
    path('wing', 'M118 72L214 68L168 86H112Z', true) +
    path('eng', 'M186 66L252 62L266 66V84L250 88L210 90H186Z', true) +
    path('dark', 'M246 64L262 63L266 66V84L256 87Z') +
    path('pylon', 'M122 86H190L186 90H126Z'));

  // Super Hornet: larger and longer, big caret intake and a longer LERX.
  add('F18S',
    path('stab', 'M84 58L56 8H90L132 56Z', true) +
    path('dark', 'M12 66L52 62V84L16 80Z') +
    path('stab', 'M14 88L60 75H108L56 90Z', true) +
    tail('M104 58L86 2H126L174 56Z', 'M106 14H120L144 42L108 32Z') +
    jet('M20 64L110 56L200 54L252 50L258 48Q278 36 306 42L330 52L400 76L380 80L300 82L264 88L238 96H100L24 84Z',
      'M30 82H240L300 82L380 80L264 88L238 96H100Z', 'M104 62L238 57L220 63H106Z',
      'M262 48Q280 38 304 43L294 50Z') +
    path('glass', 'M267 47Q281 40 301 44L292 49Z') +
    path('dark', 'M366 69L400 76L372 78Z') +
    path('wing', 'M140 62L258 51L296 52L180 76Z', true) +
    path('fin2', 'M190 60L296 52L290 55L196 66Z') +
    path('wing', 'M104 72L206 68L156 90H98Z', true) +
    path('eng', 'M192 62H270V90L238 96H192Z', true) +
    path('dark', 'M248 64L270 62V90L256 94Z') +
    path('body', 'M192 62H270L268 66H194Z') +
    path('pylon', 'M110 90H190L186 94H114Z'));

  // Raptor: chined wedge nose, frameless teardrop canopy, trapezoid intake, huge aft fins.
  add('F22',
    path('stab', 'M30 60L40 12H74L108 58Z', true) +
    path('stab', 'M10 80L58 66H118L66 82Z', true) +
    path('dark', 'M14 62H36V80H16Z') +
    tail('M44 60L58 4H94L130 58Z', 'M66 16H82L98 42L70 34Z') +
    jet('M24 62L86 60L200 56L232 53L316 54L396 76L380 78L300 82L252 84L226 92H96L28 82Z',
      'M30 80H228L252 84L300 82L380 78L226 92H96Z', 'M90 62L226 58L212 62H92Z',
      'M300 54L396 76L330 62Z') +
    line('stab', 'M316 54L300 82', 1.2) +
    path('wing', 'M108 70L232 62L248 66L204 90H98Z', true) +
    path('dark', 'M222 58L252 58L262 68V84L230 90L222 80Z') +
    path('body', 'M222 58H252L254 61H224Z') +
    path('glass', 'M256 54Q272 43 296 43Q308 47 314 54Z'));

  // F-35: short, deep fuselage, framed canopy, DSI bump, round nozzle, short fins.
  add('F35 VF35',
    '<ellipse class="s-eng" cx="46" cy="74" rx="11" ry="14"/><ellipse class="s-dark" cx="44" cy="74" rx="7" ry="10"/>' +
    path('stab', 'M62 58L56 28H84L112 56Z', true) +
    path('stab', 'M24 88L66 76H112L66 90Z', true) +
    tail('M74 58L68 22H100L132 56Z', 'M80 30H92L106 44L82 40Z') +
    jet('M42 64L116 56L210 54L240 48Q268 34 296 42L318 54L384 76L350 82L262 88L234 98H104L46 86Z',
      'M48 84H236L262 88L350 82L234 98H104Z', 'M110 60L226 56L212 61H114Z',
      'M246 52L240 48Q268 36 296 43L286 52Z') +
    path('glass', 'M246 50Q268 40 292 44L284 51Z') +
    line('body', 'M268 40L266 52', 1.6) +
    path('wing', 'M100 72L214 66L188 92H94Z', true) +
    path('body', 'M228 60L262 57Q276 66 272 78L256 88L230 90Z', true) +
    path('dark', 'M256 60Q272 68 268 80L258 86L254 70Z'));

  // A-10: small forward bubble canopy, round engine pods on pylons above the
  // rear fuselage, tailplane with end-plate fins, nose gun and thick straight wing.
  add('A10',
    path('stab', 'M16 54L26 50H84L78 60H22Z', true) +
    path('stab', 'M42 52L38 22H68L76 52Z', true) +
    path('fin', 'M30 58L26 16H60L72 58Z', true) + path('body', 'M36 26H50L58 46L38 40Z') +
    jet('M44 60L150 55L250 52L284 50L322 52L352 60L394 70V78L352 82L260 86L150 84L44 70Z',
      'M50 72L150 82L260 86L352 82L394 78L260 83L150 80Z', 'M100 59L250 55L236 59H104Z',
      'M298 52Q310 41 326 44L336 54Z') +
    path('glass', 'M301 51Q311 44 324 46L331 52Z') +
    path('dark', 'M366 76H404V81H370Z') +
    path('pylon', 'M110 52H196L190 62H116Z', true) +
    path('stab', 'M98 28Q140 20 206 24Q222 28 224 40Q222 52 206 54Q140 58 98 52Q90 40 98 28Z', true) +
    path('eng', 'M86 32Q130 26 196 30Q214 32 216 45Q214 58 196 60Q130 64 86 58Q78 46 86 32Z', true) +
    path('body', 'M96 34Q140 30 196 33L200 38Q140 36 96 40Z') +
    path('dark', 'M210 34Q220 45 210 57L202 57Q210 45 202 34Z') + path('dark', 'M82 34Q76 46 82 58L90 58Q84 46 90 34Z') +
    path('wing', 'M146 70L264 68L272 82L142 84Z', true) +
    path('stab', 'M142 82L272 82L268 86H144Z') +
    path('pylon', 'M176 84H240Q252 92 238 97H182Q166 92 176 84Z', true));

  // B-1B: blended body thickest at mid, dorsal spine, swept wing and nacelles
  // attached under the wing roots with front intakes and rear exhausts.
  add('B1',
    path('stab', 'M12 66L40 58H102L56 70Z', true) +
    tail('M46 56L28 6H64L108 50Z', 'M50 16H62L86 40L54 32Z') +
    jet('M22 62L110 54L200 47L292 50L330 56L398 77L330 84L260 90L190 93L110 88L26 71Z',
      'M30 72L120 88L190 93L260 90L330 84L398 77L330 82L190 90L110 84Z', 'M44 60L110 54L200 47L292 50L200 52L110 58Z',
      'M312 54L326 55L340 62L318 60Z') +
    path('wing', 'M232 64L262 66L124 80L84 82Z', true) +
    path('stab', 'M84 82L124 80L240 66L120 82Z') +
    path('eng', 'M122 82L248 80L258 90L250 102H128L120 92Z', true) +
    path('dark', 'M244 82L252 84L258 90L252 100L246 102Z') + path('dark', 'M120 86L128 84V100H122L118 92Z') +
    line('pylon', 'M126 91H250', 1.2));

  // B-2: flying wing in profile, thin lens, cockpit hump and zigzag trailing edge.
  add('B2',
    path('dark', 'M24 74L40 70L46 74L60 69L68 73L82 68L92 72L108 66L112 72L36 78Z') +
    jet('M24 74L110 66L200 60L256 56Q280 46 306 52L340 62L396 76L330 84L200 86L110 82Z',
      'M40 80L200 86L330 84L396 76L340 82L200 83L110 81Z', 'M112 68L200 63L260 60L206 66Z',
      'M262 54L286 47L306 53L296 58Z') +
    path('glass', 'M268 53L286 49L300 54L292 57Z') +
    path('eng', 'M170 62L214 56L246 58L214 64L180 66Z', true) +
    path('dark', 'M214 57L244 58L228 61ZM180 63L208 59L190 66Z') +
    path('wing', 'M84 76L200 68L250 72L140 82L112 80Z', true) +
    path('stab', 'M112 80L246 72L140 82Z') +
    path('dark', 'M52 71L110 67L108 70L56 74Z'));

  // Hawk / T-45: short rounded nose, tandem canopies, side intake beside the rear seat.
  add('HAWK',
    path('stab', 'M18 84L60 74H102L56 86Z', true) +
    path('dark', 'M22 66L50 64L52 80L24 78Z') +
    tail('M62 64L44 12H78L120 58Z', 'M58 22H72L92 44L62 34Z') +
    jet('M30 68L130 62L196 58L226 52Q240 42 262 40Q290 38 306 48L340 57L376 65Q392 70 392 74Q390 79 370 80L258 82L226 88H110L36 80Z',
      'M38 80H228L258 82L360 80L226 88H110Z', 'M112 66L226 62L212 66H116Z',
      'M234 55Q244 42 262 42L266 55ZM270 47Q290 43 306 52L296 56L270 56Z') +
    path('glass', 'M238 54Q246 45 260 44L263 54ZM274 49Q290 46 302 53L294 55L274 55Z') +
    path('eng', 'M202 60L240 58L246 70L238 78L206 76Z', true) +
    path('dark', 'M232 59L240 58L246 70L238 77Z') +
    path('wing', 'M112 78L232 72L168 90H104Z', true) +
    path('pylon', 'M138 90H200L196 94H142Z') + path('stab', 'M104 90L226 74L168 90Z'));

  // ---- Military transports, 707 derivatives and utility/heavy helicopters ----
  function mil7hRotor(x, y, blades, half, mastTop) {
    var art = path('pylon', 'M' + (x - 8) + ' ' + mastTop + 'L' + (x - 3) + ' ' + (y + 4) +
      'H' + (x + 3) + 'L' + (x + 8) + ' ' + mastTop + 'Z', true) +
      path('dark', 'M' + (x - half) + ' ' + y + 'H' + (x + half) + 'L' + (x + half - 5) + ' ' + (y + 5) +
        'H' + (x - half + 5) + 'Z');
    if (blades > 2) {
      // Second blade pair seen foreshortened, drooping from a wide hub.
      art += path('dark', 'M' + (x - 72) + ' ' + (y + 10) + 'L' + (x - 18) + ' ' + (y + 3) + 'H' + (x + 18) +
        'L' + (x + 72) + ' ' + (y + 10) + 'L' + (x + 68) + ' ' + (y + 13) + 'L' + (x + 16) + ' ' + (y + 7) +
        'H' + (x - 16) + 'L' + (x - 68) + ' ' + (y + 13) + 'Z') +
        '<rect class="s-body" x="' + (x - 14) + '" y="' + (y - 3) + '" width="28" height="12" rx="4"/>';
    } else {
      art += line('strut', 'M' + (x - 46) + ' ' + (y + 12) + 'H' + (x + 46), 2.5) +
        '<rect class="s-body" x="' + (x - 9) + '" y="' + (y - 2) + '" width="18" height="9" rx="3"/>';
    }
    return art;
  }
  // Symmetric cross-tube arcs about center c, skid tube at the bottom with an upturned front.
  function mil7hSkids(c, d, top, bottom) {
    return line('skid', 'M' + (c - d) + ' ' + top + 'Q' + (c - d - 1) + ' ' + (bottom - 8) + ' ' + (c - d - 9) + ' ' + (bottom - 1) +
      'M' + (c + d) + ' ' + top + 'Q' + (c + d + 1) + ' ' + (bottom - 8) + ' ' + (c + d + 9) + ' ' + (bottom - 1) +
      'M' + (c - d - 50) + ' ' + bottom + 'H' + (c + d + 50) + 'Q' + (c + d + 60) + ' ' + bottom + ' ' + (c + d + 66) + ' ' + (bottom - 9), 5);
  }

  // 707 airframe shared by the E-3, E-6 and RC/NC-135 drawings.
  function mil7h707(body, shade, ribbon, glass) {
    return tail('M45 58L22 4H38L99 56Z', 'M36 15L72 42L51 34Z') +
      jet(body, shade, ribbon, glass) +
      path('stab', 'M20 65L54 55H77L40 67Z', true);
  }
  function mil7hStrake() {
    return path('wing', 'M157 76H236L113 92H95Z', true) + path('stab', 'M97 91L208 78L117 91Z');
  }

  add('E3TF E3CF',
    mil7h707('M19 55L88 51H336Q362 51 376 62Q398 70 398 76Q396 84 360 84H114Q77 84 19 59Z',
      'M72 75L153 80H385L360 84H114Z', 'M57 60L134 69H373L356 72H135Z',
      'M340 57H351V63H340ZM354 57H360L373 65H355Z') +
    cabin(63, [96, 330], 15, { scale: 0.9, span: [150, 300] }) +
    // Rotodome on twin struts above the rear fuselage.
    line('strut', 'M128 51L142 33M216 51L200 33', 6) +
    path('fin2', 'M120 51H224L218 54H126Z') +
    '<ellipse class="p s-body" cx="171" cy="23" rx="64" ry="10"/>' +
    path('stab', 'M110 23Q171 31 232 23Q208 33 171 33Q134 33 110 23Z') +
    path('dark', 'M152 16H190V19H152Z') +
    mil7hStrake() + fourEngines());

  add('E6',
    mil7h707('M19 55L88 51H336Q362 51 378 64Q401 70 400 77Q397 84 360 84H114Q77 84 19 59Z',
      'M72 75L153 80H386L360 84H114Z', 'M57 60L134 69H373L356 72H135Z',
      'M340 57H351V63H340ZM354 57H360L374 65H355Z') +
    cabin(63, [96, 330], 14, { scale: 0.9, span: [140, 300] }) +
    // VLF antenna blades and a belly fairing for the trailing-wire reel.
    path('stab', 'M126 51L132 42H158L156 51Z', true) + path('stab', 'M206 84L214 91H252L256 84Z', true) +
    mil7hStrake() + '<ellipse class="p s-eng" cx="101" cy="92" rx="17" ry="5.5"/>' +
    path('pylon', 'M152 75L192 77L201 93H173ZM214 78H252L263 96H232Z', true) +
    engine(169, 91, 0.97) + engine(229, 96, 1.08));

  add('R135 C135',
    mil7h707('M19 55L88 51H316Q346 51 366 56Q403 62 403 74Q401 90 362 88L340 84H114Q77 84 19 59Z',
      'M72 75L153 80H340L362 88H342L114 84Z', 'M57 60L134 69H345L330 72H135Z',
      'M336 57H350V63H336ZM352 57H358L368 64H352Z') +
    cabin(63, [96], 14, { scale: 0.9, span: [150, 290] }) +
    // Cheek fairings, antenna blade and in-flight refueling receptacle hump.
    path('stab', 'M246 66Q290 62 340 66Q358 70 354 79Q350 82 340 82H252Q244 78 246 66Z', true) +
    path('dark', 'M262 70H334L338 74H262Z') +
    path('stab', 'M290 51L296 42H312L316 51Z', true) +
    path('stab', 'M170 84L176 91H208L210 84Z', true) +
    mil7hStrake() + fourEngines());

  add('C27J G222', tail('M72 60L40 6H66L124 52Z', 'M56 16L88 44L64 38Z') +
    path('stab', 'M24 52L60 46H104L68 58Z', true) +
    jet('M24 66L120 50H316Q352 50 372 64Q390 74 387 88Q383 98 350 98H176Q150 98 130 92L24 70Z',
      'M138 90L184 98H350Q383 98 387 88L388 82L342 94H190Z', 'M64 66L128 58H318L338 66H132Z',
      'M338 56H356Q372 60 376 70H344Z') +
    // Rear loading ramp seam and paratroop door.
    path('dark', 'M30 70L130 90H138L40 66Z') + cabin(78, [232], 10, { span: [232, 232] }) +
    path('stab', 'M166 90H290Q298 100 284 106H186Q166 102 166 90Z', true) +
    path('wing', 'M164 50L176 38H262L278 49Z', true) +
    path('pylon', 'M236 49H280L276 54H240Z') + nacelle(288, 55, 1.0));

  // CH-53 family: heavy body with side sponsons, canted tail pylon and probe.
  add('H53 H53S',
    line('strut', 'M236 98L234 104M340 92L342 106', 5) + wheel(234, 106) + group(342, 108, 0.8, wheel(0, 0)) +
    tail('M88 60L58 14H80L124 48Z', 'M70 25L98 45L80 40Z') +
    path('body', 'M98 52L150 46H252L296 42Q330 44 346 62L372 70L378 80L346 92H138L100 72L74 58Z', true) +
    path('stab', 'M98 62L124 52H158L132 66Z', true) +
    path('eng', 'M224 42L240 31H292L308 42Z', true) +
    path('dark', 'M286 34H298L306 41H288ZM148 46L152 38H180L184 48Z') +
    path('stab', 'M178 74H294L304 90Q292 101 270 101H198Q178 97 176 86Z', true) +
    path('dark', 'M300 48L328 50Q340 56 346 62H304ZM212 58H224V68H212ZM234 58H246V68H234ZM256 56H268V68H256Z') +
    path('fin2', 'M80 64L140 80H342L350 86H138L90 70Z') +
    line('strut', 'M330 50L394 36', 4) +
    '<circle class="s-prop" cx="54" cy="26" r="18"/>' + path('dark', 'M42 14L68 38L65 41L39 17Z') +
    '<circle class="s-body" cx="54" cy="26" r="4"/>' + mil7hRotor(207, 12, 6, 186, 42));

  // Dauphin: sleek body with Fenestron and sponsons for the retractable gear.
  add('AS65 S65C', heliFrame(
    tail('M46 54L28 6H46L82 46Z', 'M38 17L60 42L46 36Z') +
    path('body', 'M56 40L162 42L192 31H262Q300 31 330 56Q374 76 346 91Q330 97 300 96H200L148 70L56 58Z', true) +
    path('wing', 'M142 45L170 28H250L274 38Z', true) +
    path('dark', 'M154 40L172 31H196L186 38ZM232 31H250L258 36H234ZM194 54H214V70H194ZM220 52H240V70H220Z') +
    path('glass', 'M266 40Q300 44 320 62L284 62ZM246 50H262L282 70H246Z') +
    path('fin2', 'M64 52L156 56L200 78H340L330 86L196 84L150 62Z') +
    path('stab', 'M158 74Q200 70 262 78L274 94H204Q160 92 158 74Z', true) +
    path('dark', 'M198 78H258L264 88H202Z') +
    path('stab', 'M82 58L102 48H142L128 60Z', true) + heliFan(1)));

  function mil7hHuey(y4) {
    var nose = y4 ? 394 : 350;
    var body = y4 ?
      'M148 54Q170 46 198 44H262Q318 46 350 62L' + nose + ' 80Q390 90 378 92H196Q168 92 146 80Z' :
      'M148 54Q170 46 198 44H264Q310 44 336 60Q358 78 348 92H196Q168 92 146 80Z';
    return group(34, 22, 0.82, mil7hSkids(250, 70, 88, 111) +
      path('body', 'M158 56L44 46L38 54L158 74Z', true) +
      tail('M70 52L44 6H62L90 48Z', 'M54 18L78 44L60 38Z') +
      path('body', body, true) +
      (y4 ? path('wing', 'M352 62L394 80Q390 90 378 92H330Q352 84 352 62Z', true) +
        path('dark', 'M364 74L384 82L372 88Z') : '') +
      path('stab', 'M96 54L118 46H148L132 58Z', true) +
      path('wing', y4 ? 'M158 46L184 24H268L292 42Z' : 'M168 45L192 32H252L272 43Z', true) +
      (y4 ? path('dark', 'M196 28H226V34H196ZM262 28L280 40H262Z') : '') +
      path('dark', 'M176 52H202V72H176ZM208 52H234V72H208Z') +
      path('glass', y4 ? 'M300 52Q330 58 350 72L306 74Z' : 'M304 50Q330 56 342 76H306Z') +
      path('fin2', 'M70 52L150 62L196 84H' + (nose - 24) + 'L' + (nose - 30) + ' 90H196L146 68Z') +
      heliRotor(32, 28, y4 ? 4 : 2) + mil7hRotor(212, 8, y4 ? 4 : 2, 190, y4 ? 40 : 44));
  }
  add('UH1', mil7hHuey(false));
  add('UH1Y', mil7hHuey(true));

  // HueyCobra: very narrow slab body, stepped tandem canopies, stub wings with pod, chin turret.
  add('HUCO', group(30, 24, 0.85, mil7hSkids(240, 62, 76, 102) +
    path('body', 'M30 52L150 52Q160 42 190 40H226L236 52H296L304 58H322Q352 60 376 70Q368 78 346 78H176Q158 74 148 66L30 56Z', true) +
    path('dark', 'M196 43H222V50H196ZM152 53L162 45L166 53Z') +
    tail('M56 52L30 6H48L82 50Z', 'M41 16L64 42L48 36Z') +
    path('stab', 'M92 54L110 48H136L122 56Z', true) +
    path('fin2', 'M40 53L148 57L176 72H334L330 75H174L146 61Z') +
    path('glass', 'M246 52L256 36H286L298 52Z') + path('glass', 'M306 58L318 47H338L352 61Z') +
    line('strut', 'M226 70V76M262 70V76', 3) +
    path('wing', 'M200 64L246 60H282L270 70H206Z', true) +
    path('eng', 'M204 75H284L291 80L284 85H204Z', true) +
    path('dark', 'M340 77H368L372 87H344Z') + line('strut', 'M368 85L394 88', 3) +
    heliRotor(26, 26, 2) + mil7hRotor(238, 6, 2, 186, 52)));

  FB.sideProfile = function (code) { return profiles[code] || null; };
})();
