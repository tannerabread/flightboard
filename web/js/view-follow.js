/* Follow a flight: on-screen keypad to enter "DL 1432", then progress, stage, landing estimate and a map.
   The server does the lookups (api/follow); this view only shows model.follow. */
(function () {
  'use strict';
  var FB = window.FB, E = FB.el, V = FB.vx;
  var ROWS = ['1234567890', 'QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
  var STAGES = [['Took off', 'up'], ['Climbing', 'climbing'], ['Cruising', 'cruising'], ['Descending', 'descending'], ['Landed', 'landed']];
  var FLIGHT_RE = /^([A-Z0-9]{2,3}?)(\d{1,4})$/;

  function spaced(buf) {
    var m = FLIGHT_RE.exec(buf);
    return m ? m[1] + ' ' + m[2] : buf;
  }
  function validCode(buf) { var m = FLIGHT_RE.exec(buf); return !!m && /[A-Z]/.test(m[1]); }

  function relAgo(now, t) {
    var s = Math.max(0, (now || Math.floor(Date.now() / 1000)) - t);
    return s < 90 ? s + ' s ago' : s < 5400 ? Math.round(s / 60) + ' min ago' : Math.round(s / 3600) + ' h ago';
  }

  V.define('follow', 'FOLLOW A FLIGHT', function (sh, theme) {
    var body = sh.body, buf = '', msg = '', busy = false, model = null;
    var entry = E('div', 'fw-entry', body), live = E('div', 'fw-live', body);

    /* ---- keypad ---- */
    V.el(entry, 'vw-cap fw-hint', 'TYPE THE AIRLINE CODE AND FLIGHT NUMBER', 0, 92, 1024);
    var disp = E('div', 'fw-disp vw-panel', entry), dtxt = E('span', '', disp), caret = E('i', '', disp);
    var emsg = V.el(entry, 'fw-msg', '', 0, 214, 1024);
    var keys = E('div', 'fw-keys', entry), keyEls = {};
    ROWS.forEach(function (row, ri) {
      var r = E('div', 'fw-row r' + ri, keys);
      row.split('').forEach(function (ch) {
        var b = E('button', 'fw-key', r, ch); b.type = 'button'; b.setAttribute('data-tap', '');
        b.addEventListener('click', function () { press(ch); });
        keyEls[ch] = b;
      });
      if (ri === 3) {
        var del = E('button', 'fw-key wide', r, 'DEL'); del.type = 'button'; del.setAttribute('data-tap', '');
        del.addEventListener('click', function () { buf = buf.slice(0, -1); msg = ''; paint(); });
        var clr = E('button', 'fw-key wide', r, 'CLEAR'); clr.type = 'button'; clr.setAttribute('data-tap', '');
        clr.addEventListener('click', function () { buf = ''; msg = ''; paint(); });
      }
    });
    var go = E('button', 'fw-go', entry, 'FOLLOW'); go.type = 'button'; go.setAttribute('data-tap', '');
    go.addEventListener('click', function () {
      if (!validCode(buf) || busy) return;
      busy = true; msg = ''; paint();
      FB.followApi.start(buf).then(function () { buf = ''; busy = false; paint(); },
        function () { busy = false; msg = "Couldn't start following. Check the flight number."; paint(); });
    });

    function press(ch) {
      var isDigit = ch >= '0' && ch <= '9';
      if (buf.length >= 7) return;
      if (!isDigit && /\d/.test(buf) && !/^\d$/.test(buf)) return;   // letters only in the airline code, before the number
      if (!isDigit && buf.length >= 3) return;
      buf += ch; msg = ''; paint();
    }

    function paint() {
      var t = spaced(buf);
      FB.setText(dtxt, t); disp.classList.toggle('empty', !t);
      if (!t) FB.setText(dtxt, 'DL 1432');
      FB.setText(emsg, msg);
      go.disabled = !validCode(buf) || busy;
      go.classList.toggle('busy', busy);
    }

    /* ---- following ---- */
    var badge = V.el(live, 'fw-badge', 'FOLLOWING', 24, 82);
    var fl = V.cell(live, 'fw-flight', '', 24, 112, 530, 84, 76, 32);
    var fsub = V.cell(live, 'fw-fsub', '', 26, 198, 530, 24, 20, 12);
    var rp = E('div', 'fw-route vw-panel', live);
    var oc = V.cell(rp, 'fw-code', '', 18, 12, 190, 64, 58, 28), dc = V.cell(rp, 'fw-code r', '', 328, 12, 190, 64, 58, 28);
    var arrow = V.el(rp, 'fw-arrow', '→', 238, 24);
    var ocity = V.cell(rp, 'fw-city', '', 20, 78, 220, 20, 16, 10), dcity = V.cell(rp, 'fw-city r', '', 298, 78, 220, 20, 16, 10);
    var bar = E('div', 'fw-bar', rp), fill = E('i', '', bar), pct = V.el(rp, 'fw-pct', '', 0, 100);
    var flown = V.el(rp, 'fw-flown', '', 18, 128), togo = V.el(rp, 'fw-flown', '', null, 128); togo.style.right = '18px';
    var sp = E('div', 'fw-steps vw-panel', live), steps = STAGES.map(function (s) { var d = E('div', 'fw-step', sp); E('i', '', d); E('span', '', d, s[0]); return d; });
    var tiles = [['ALTITUDE', 'FEET'], ['SPEED', 'KNOTS'], ['HEADING', '']].map(function (t, i) {
      var p = E('div', 'fw-tile vw-panel', live); p.style.left = (24 + i * 182) + 'px';
      V.el(p, 'vw-cap', t[0], 14, 12); var v = V.el(p, 'fw-tv', '', 14, 34); var u = V.el(p, 'fw-tu', t[1], 14, 66);
      return { v: v, u: u };
    });
    var lands = E('div', 'fw-lands vw-panel', live);
    var lcap = V.el(lands, 'vw-cap', 'LANDS IN', 20, 16), lbig = V.cell(lands, 'fw-lbig', '', 20, 44, 376, 64, 58, 24), lsub = V.cell(lands, 'fw-lsub', '', 20, 118, 376, 20, 16, 10);
    var mp = E('div', 'fw-map vw-panel', live), msvg = FB.svg('svg', { 'class': 'map', viewBox: '0 0 416 246' }, mp), map = FB.map.create(msvg);
    var mcap = V.el(mp, 'vw-cap', 'ROUTE', 16, 12), mpct = V.el(mp, 'vw-cap fw-mpct', '', null, 12); mpct.style.right = '16px';
    var stop = E('button', 'fw-stop', live, 'STOP FOLLOWING'); stop.type = 'button'; stop.setAttribute('data-tap', '');
    stop.addEventListener('click', function () { FB.followApi.stop(); });
    var upd = V.el(live, 'fw-upd', '', 804, 566);
    var status = V.el(live, 'fw-status', '', 584, 520);
    status.style.display = 'none';

    function hm(sec) {
      var m = Math.max(0, Math.round(sec / 60)), h = Math.floor(m / 60);
      return h ? [h + ' h ', (m % 60) + ' min'] : ['', m + ' min'];
    }

    function renderLive(m, f) {
      var ac = f.aircraft, d = FB.describe({ flight: f.display, callsign: f.callsign, airline: f.airline, route: f.route_mismatch ? null : f.route, lat: ac && ac.lat, lon: ac && ac.lon,
        heading_deg: ac ? ac.heading_deg : null, category: ac ? ac.category : 'jet', type_code: ac && ac.type_code, type_name: ac && ac.type_name });
      var nowS = m.now || Math.floor(Date.now() / 1000);
      fl.setText(f.display);
      fsub.setText([d.airline, d.typeLabel].filter(Boolean).join(' · ') || (f.callsign || ''));
      var rt = d.route, mism = !!f.route_mismatch;
      rp.classList.toggle('mism', mism);
      oc.setText(rt ? rt.o.code : '···'); dc.setText(rt ? rt.d.code : '···');
      ocity.setText(rt ? rt.o.city || '' : ''); dcity.setText(rt ? rt.d.city || '' : '');
      var p = f.progress;
      fill.style.width = (p === null ? 0 : Math.round(p * 1000) / 10) + '%';
      pct.style.left = 'calc(' + (p === null ? 0 : p * 100) + '% * 0.94 + 18px)'; pct.style.display = p === null ? 'none' : '';
      FB.setText(pct, p === null ? '' : Math.round(p * 100) + '%');
      FB.setText(flown, mism ? "Route data doesn't match where this plane is" : p === null ? (rt ? 'Distance unknown' : 'Route unknown') : FB.fmt.int(f.flown_mi) + ' mi flown');
      FB.setText(togo, p === null ? '' : FB.fmt.int(f.to_go_mi) + ' mi to go');
      FB.setText(mpct, p === null ? '' : Math.round(p * 100) + '% FLOWN');
      /* stage steps */
      var idx = { climbing: 1, cruising: 2, low: 2, descending: 3 }[f.stage], airborne = idx !== undefined;
      steps.forEach(function (s, i) { s.classList.toggle('done', airborne && i < idx || (i === 0 && airborne)); s.classList.toggle('now', airborne && i === idx); });
      /* landing estimate */
      var lt = f.stage === 'not_airborne' ? 'On the ground' : f.stage === 'not_seen' ? 'Not seen yet' : null;
      if (mism && airborne) {
        lcap.textContent = 'STATUS'; lbig.setText('In the air'); lsub.setText('Landing estimate unavailable');
      } else if (f.eta && airborne) {
        var parts = hm(f.eta - nowS);
        lcap.textContent = 'LANDS IN'; lbig.setText(f.eta - nowS < 90 ? 'any minute' : parts[0] + parts[1]);
        var at = new Date(f.eta * 1000);
        lsub.setText('about ' + FB.fmt.clock(at) + ' · estimate');
      } else {
        lcap.textContent = 'STATUS'; lbig.setText(lt || (airborne ? 'In the air' : 'Waiting'));
        lsub.setText(f.stage === 'not_seen' ? 'Waiting for ' + f.display + ' to show up on the feed' : f.stage === 'not_airborne' ? 'Not airborne yet' : 'No landing estimate available');
      }
      /* numbers */
      var mph = theme === 'ace';
      FB.setText(tiles[0].v, ac && ac.altitude_ft !== null && ac.altitude_ft !== undefined ? FB.fmt.alt(ac.altitude_ft) : '—');
      FB.setText(tiles[1].v, ac && ac.speed_kt !== null && ac.speed_kt !== undefined ? (mph ? FB.fmt.mph(ac.speed_kt) : FB.fmt.spd(ac.speed_kt)) : '—');
      FB.setText(tiles[1].u, mph ? 'MPH' : 'KNOTS');
      FB.setText(tiles[2].v, ac && ac.heading_deg !== null && ac.heading_deg !== undefined ? ac.heading_deg + '°' : '—');
      FB.setText(tiles[2].u, ac && ac.heading_deg !== null && ac.heading_deg !== undefined ? FB.upper(d.headingCompass || '') : '');
      map.render(d, { w: 416, h: 246, pad: { t: 46, r: 28, b: 28, l: 28 }, icon: 1.45, label: 21 });
      FB.setText(upd, f.last_seen && ac ? 'Position updated ' + relAgo(nowS, f.last_seen) : '');
      var st = f.status === 'unknown_airline' ? "Airline code '" + f.flight.replace(/\d+$/, '') + "' wasn't found" : f.status === 'error' ? "Can't reach the flight feed right now" : '';
      FB.setText(status, st); status.style.display = st ? '' : 'none';
    }

    return {
      show: function () { paint(); },
      render: function (m) {
        model = m;
        var f = m.follow;
        entry.hidden = !!f; live.hidden = !f;
        sh.sub(f ? 'Following ' + f.display : '');
        if (f) renderLive(m, f); else paint();
      }
    };
  });
})();
