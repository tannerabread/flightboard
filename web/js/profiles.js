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
  add('E145',
    tail('M47 65L30 11H49L95 57Z', 'M44 21L74 49L54 39Z') +
    path('stab', 'M15 15L31 7H70L46 15Z', true) +
    jet('M18 57L109 54H319Q345 54 365 67Q395 76 395 80Q391 85 350 85H131Q88 85 18 61Z',
      'M73 76L142 81H391L350 85H131Q104 85 73 76Z',
      'M79 64L142 72H345L326 75H138Z', 'M332 60H342L344 67H332ZM344 60L351 61L362 67H346Z') +
    cabin(66, [316], 10, { span: [127, 316], hatches: [196] }) +
    path('pylon', 'M56 58L102 53L112 70H61Z', true) + engine(82, 60, 0.82) +
    wing('M146 79H222L134 99H114Z', 'M114 99L122 94L134 99Z', 'M114 99L206 83L134 99Z'));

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
  add('AT43 AT45',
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

  add('LJ45',
    tail('M42 58L27 10H47L91 48L115 54Z', 'M40 17L76 46L48 35Z') +
    path('stab', 'M15 15L31 6H77L54 15Z', true) +
    path('stab', 'M54 68L44 86L103 78Z', true) +
    jet('M16 54L134 44H291Q313 44 340 65Q377 71 395 82Q388 90 347 91H158Q107 90 16 59Z',
      'M79 78L168 85H390L347 91H158Z', 'M74 62Q174 79 372 72L338 77H166Z',
      'M293 50L309 51L313 64H291ZM314 52L333 64H318Z') +
    ovalWindows(140, 8, 18, 5.8) + engine(77, 54, 1.14) +
    wing('M149 82H234L179 101H139Z', 'M139 101L126 81H134L159 101Z', 'M139 101L219 85L179 101Z'));

  FB.sideProfile = function (code) { return profiles[code] || null; };
})();
