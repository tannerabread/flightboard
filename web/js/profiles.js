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

  add('BE20 B350 B360', group(32, 0, 0.88, tTail() +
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
  add('GLF5 GLF6', tTail() +
    jet('M16 48L109 44H313Q329 44 350 61Q403 76 394 81L358 85H148Q96 85 16 54Z',
      'M86 75L167 80H392L358 85H146Z', 'M80 60Q155 80 364 70L324 76Q145 81 80 60Z',
      'M306 52H318L320 61H306ZM321 52H331L344 62H324Z') +
    ovalWindows(133, 8, 21, 7.5) + engine(69, 51, 1.24) +
    wing('M141 77H221L98 98H80Z', 'M80 98L67 74H74L98 98Z', 'M80 98L201 81L98 98Z'));

  add('C550 C551 C55B C560',
    tail('M62 64L34 4H53L113 56Z', 'M51 17L81 47L61 39Z') +
    path('stab', 'M29 30L48 23H95L63 30Z', true) +
    jet('M16 53L134 40H281Q301 40 331 63Q373 69 395 83Q383 92 331 92H191Q112 92 16 57Z',
      'M110 80L200 85H388L338 92H191Z', 'M106 62L201 75H362L305 80H215Z',
      'M275 49H289L294 63H275ZM293 49L305 52L323 64H299Z') +
    ovalWindows(148, 6, 21, 4.7) + engine(78, 54, 1.28) +
    path('wing', 'M171 85H249L196 103H153Z', true) + path('stab', 'M153 103L231 89L196 103Z'));

  function rotors(x, y) {
    return path('pylon', 'M212 35L220 9H229L234 35Z', true) +
      path('dark', 'M56 6H216L224 2L233 6H396L391 11H61Z') +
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


  FB.sideProfile = function (code) { return profiles[code] || null; };
})();
