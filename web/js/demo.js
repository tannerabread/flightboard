/* Built-in synthetic data for ?demo=1 (all made up; no real aircraft ids). */
(function () {
  'use strict';
  var FB = window.FB = window.FB || {};
  var G = FB.geo;

  function ap(iata, icao, name, city, country, lat, lon) {
    return { iata: iata, icao: icao, name: name, city: city, country: country, lat: lat, lon: lon };
  }
  var AP = {
    ATL: ap('ATL', 'KATL', 'Hartsfield-Jackson Atlanta International Airport', 'Atlanta', 'United States', 33.6407, -84.4277),
    SEA: ap('SEA', 'KSEA', 'Seattle-Tacoma International Airport', 'Seattle', 'United States', 47.4502, -122.3088),
    LAX: ap('LAX', 'KLAX', 'Los Angeles International Airport', 'Los Angeles', 'United States', 33.9425, -118.4081),
    NRT: ap('NRT', 'RJAA', 'Narita International Airport', 'Tokyo', 'Japan', 35.7647, 140.3864),
    ORD: ap('ORD', 'KORD', "O'Hare International Airport", 'Chicago', 'United States', 41.9742, -87.9073),
    DEN: ap('DEN', 'KDEN', 'Denver International Airport', 'Denver', 'United States', 39.8561, -104.6737),
    MDW: ap('MDW', 'KMDW', 'Midway International Airport', 'Chicago', 'United States', 41.7868, -87.7522),
    LAS: ap('LAS', 'KLAS', 'Harry Reid International Airport', 'Las Vegas', 'United States', 36.084, -115.1537),
    CLT: ap('CLT', 'KCLT', 'Charlotte Douglas International Airport', 'Charlotte', 'United States', 35.214, -80.9431),
    CHS: ap('CHS', 'KCHS', 'Charleston International Airport', 'Charleston', 'United States', 32.8986, -80.0405),
    TEB: ap('TEB', 'KTEB', 'Teterboro Airport', 'Teterboro', 'United States', 40.8501, -74.0608),
    PBI: ap('PBI', 'KPBI', 'Palm Beach International Airport', 'West Palm Beach', 'United States', 26.6832, -80.0956),
    SLC: ap('SLC', 'KSLC', 'Salt Lake City International Airport', 'Salt Lake City', 'United States', 40.7884, -111.9778),
    BOI: ap('BOI', 'KBOI', 'Boise Airport', 'Boise', 'United States', 43.5644, -116.2228)
  };
  function route(a, b) { return { origin: AP[a], destination: AP[b] }; }

  var HOME = { lat: 33.6407, lon: -84.4277 }; // Atlanta airport (public place), demo only

  /* Each sample: closest (position via route fraction f or home-relative), others. */
  var S = [
    { range: 15, home: null, at: { route: ['ATL', 'SEA'], f: 0.6 }, bearing: 0, dist: 6,
      c: { id: 'demo0', callsign: 'DAL1432', flight: 'DL 1432', airline: 'Delta Air Lines', type_code: 'B739', type_name: 'Boeing 737-900',
        category: 'narrow', altitude_ft: 34000, speed_kt: 452, vertical: 'level', route: route('ATL', 'SEA') },
      others: [
        { id: 'demo0a', callsign: 'UAL588', flight: 'UA 588', airline: 'United Airlines', type_code: 'B738', type_name: 'Boeing 737-800', category: 'narrow',
          altitude_ft: 28000, speed_kt: 430, heading_deg: 265, vertical: 'level', dist: 11, bearing: 110, route: route('ORD', 'DEN') },
        { id: 'demo0b', callsign: 'SWA2210', flight: 'SWA 2210', airline: 'Southwest Airlines', type_code: 'B38M', type_name: 'Boeing 737 MAX 8', category: 'narrow',
          altitude_ft: 31000, speed_kt: 441, heading_deg: 265, vertical: 'level', dist: 14, bearing: 235, route: route('MDW', 'LAS') }
      ] },
    { range: 25, at: { route: ['LAX', 'NRT'], f: 0.5 }, bearing: 75, dist: 9.2,
      c: { id: 'demo1', callsign: 'JAL61', flight: 'JL 61', airline: 'Japan Airlines', type_code: 'B77W', type_name: 'Boeing 777-300ER',
        category: 'wide', altitude_ft: 38000, speed_kt: 521, vertical: 'level', route: route('LAX', 'NRT') },
      others: [
        { id: 'demo1a', callsign: 'ANA1007', flight: 'NH 1007', airline: 'All Nippon Airways', type_code: 'B789', type_name: 'Boeing 787-9', category: 'wide',
          altitude_ft: 36000, speed_kt: 505, heading_deg: 95, vertical: 'level', dist: 16.5, bearing: 305, route: route('NRT', 'LAX') },
        { id: 'demo1b', callsign: 'KAL212', flight: 'KE 212', airline: 'Korean Air', type_code: 'A388', type_name: 'Airbus A380-800', category: 'wide',
          altitude_ft: 33000, speed_kt: 489, heading_deg: 270, vertical: 'climbing', dist: 21, bearing: 190, route: null },
        { id: 'demo1c', callsign: null, flight: null, airline: null, type_code: null, type_name: null, category: 'other',
          altitude_ft: 9000, speed_kt: null, heading_deg: null, vertical: null, dist: 23.4, bearing: 20, route: null }
      ] },
    { range: 25, home: HOME, bearing: 200, dist: 4.1,
      c: { id: 'demo2', callsign: 'N123XY', flight: null, airline: null, type_code: 'C172', type_name: 'Cessna 172 Skyhawk',
        category: 'light', altitude_ft: 3500, speed_kt: 105, heading_deg: 220, vertical: 'climbing', route: null },
      others: [
        { id: 'demo2a', callsign: 'DAL2308', flight: 'DL 2308', airline: 'Delta Air Lines', type_code: 'A321', type_name: 'Airbus A321', category: 'narrow',
          altitude_ft: 6200, speed_kt: 245, heading_deg: 90, vertical: 'descending', dist: 7.8, bearing: 330, route: route('SLC', 'BOI') }
      ] },
    { range: 25, home: HOME, bearing: 330, dist: 2.3,
      c: { id: 'demo3', callsign: null, flight: null, airline: null, type_code: 'R44', type_name: 'Robinson R44',
        category: 'heli', altitude_ft: 1400, speed_kt: 88, heading_deg: 95, vertical: 'level', route: null },
      others: [] },
    { status: 'no_aircraft', range: 25 },
    { range: 25, at: { route: ['CLT', 'CHS'], f: 0.45 }, bearing: 140, dist: 8.6,
      c: { id: 'demo5', callsign: 'ENY3120', flight: 'AA 3120', airline: 'American Eagle', type_code: 'AT76', type_name: 'ATR 72-600',
        category: 'turboprop', altitude_ft: 17000, speed_kt: 262, vertical: 'descending', route: route('CLT', 'CHS') },
      others: [
        { id: 'demo5a', callsign: 'N88BQ', flight: null, airline: null, type_code: 'P28A', type_name: 'Piper Cherokee', category: 'light',
          altitude_ft: 4500, speed_kt: 110, heading_deg: 10, vertical: 'level', dist: 12.2, bearing: 60, route: null }
      ] },
    { range: 25, at: { route: ['TEB', 'PBI'], f: 0.35 }, bearing: 20, dist: 14.8,
      c: { id: 'demo6', callsign: 'EJA412', flight: null, airline: null, type_code: 'C68A', type_name: 'Cessna Citation Latitude',
        category: 'bizjet', altitude_ft: 41000, speed_kt: 447, vertical: 'level', route: route('TEB', 'PBI') },
      others: [] },
    { range: 25, at: { route: ['SLC', 'BOI'], f: 0.5 }, bearing: 285, dist: 5.4,
      c: { id: 'demo7', callsign: 'SKW4710', flight: 'UA 4710', airline: 'United Express', type_code: 'E75L', type_name: 'Embraer E175',
        category: 'regional', altitude_ft: 24000, speed_kt: 398, vertical: 'climbing', route: route('SLC', 'BOI') },
      others: [] },
    { range: 25, home: HOME, bearing: 45, dist: 5,
      c: { id: 'demo8', callsign: null, flight: null, airline: null, type_code: null, type_name: null,
        category: 'other', altitude_ft: 12000, speed_kt: null, vertical: null, route: null },
      others: [] }
  ];

  /* extra demo traffic for the "everything nearby" views: d = miles beyond the sample's closest aircraft */
  function x(id, cs, fl, al, tc, tn, cat, alt, spd, hdg, vert, d, b, r) {
    return { d: d, b: b, a: { id: id, callsign: cs, flight: fl, airline: al, type_code: tc, type_name: tn, category: cat,
      altitude_ft: alt, speed_kt: spd, heading_deg: hdg, vertical: vert, route: r ? route(r[0], r[1]) : null } };
  }
  var EXTRA = [
    x('dx1', 'N123XY', null, null, 'C172', 'Cessna 172 Skyhawk', 'light', 3500, 105, 220, 'level', 2.5, 205, null),
    x('dx2', 'UAL1621', 'UA 1621', 'United Airlines', 'A320', 'Airbus A320', 'narrow', 36000, 440, 110, 'level', 4.4, 112, ['ORD', 'DEN']),
    x('dx3', null, null, null, 'R44', 'Robinson R44', 'heli', 1200, 88, 300, 'level', 5.9, 318, null),
    x('dx4', 'SWA2210', 'WN 2210', 'Southwest Airlines', 'B738', 'Boeing 737-800', 'narrow', 38000, 450, 255, 'level', 7.6, 245, ['MDW', 'LAS']),
    x('dx5', 'AAL873', 'AA 873', 'American Airlines', 'A321', 'Airbus A321', 'narrow', 31000, 430, 20, 'climbing', 9.8, 160, ['CLT', 'DEN']),
    x('dx6', 'FDX1207', 'FX 1207', 'FedEx', 'B763', 'Boeing 767-300', 'wide', 37000, 460, 235, 'level', 12.1, 42, ['MEM', 'TEB']),
    x('dx7', 'JBU915', 'B6 915', 'JetBlue', 'BCS3', 'Airbus A220-300', 'narrow', 28000, 420, 330, 'descending', 14.5, 135, ['TEB', 'LAS']),
    x('dx8', 'EJA417', null, null, 'C68A', 'Cessna Citation Latitude', 'bizjet', 41000, 447, 190, 'level', 16.7, 275, ['TEB', 'PBI']),
    x('dx9', 'ASA331', 'AS 331', 'Alaska Airlines', 'B39M', 'Boeing 737 MAX 9', 'narrow', 35000, 470, 100, 'level', 19.2, 340, ['SEA', 'CLT']),
    x('dx10', 'N88BQ', null, null, 'P28A', 'Piper Cherokee', 'light', 4500, 110, 10, 'level', 24, 65, null),
    x('dx11', 'DAL2308', 'DL 2308', 'Delta Air Lines', 'A321', 'Airbus A321', 'narrow', 11000, 300, 90, 'descending', 29, 150, ['SLC', 'BOI']),
    x('dx12', 'SKW4710', 'UA 4710', 'United Express', 'E75L', 'Embraer E175', 'regional', 24000, 398, 280, 'climbing', 33, 225, ['SLC', 'BOI']),
    x('dx13', 'JAL61', 'JL 61', 'Japan Airlines', 'B77W', 'Boeing 777-300ER', 'wide', 39000, 520, 70, 'level', 38, 300, ['LAX', 'NRT']),
    x('dx14', 'ENY3120', 'AA 3120', 'American Eagle', 'AT76', 'ATR 72-600', 'turboprop', 17000, 262, 160, 'descending', 44, 10, ['CLT', 'CHS'])
  ];

  /* what the server would add from the type table + feed: description, wake category, ADS-B emitter category */
  var DT = { B739: ['L2J', 'M', 'A3'], B738: ['L2J', 'M', 'A3'], B38M: ['L2J', 'M', 'A3'], B39M: ['L2J', 'M', 'A3'], A320: ['L2J', 'M', 'A3'],
    A321: ['L2J', 'M', 'A3'], BCS3: ['L2J', 'M', 'A3'], B77W: ['L2J', 'H', 'A5'], B789: ['L2J', 'H', 'A5'], B763: ['L2J', 'H', 'A5'],
    A388: ['L4J', 'H', 'A5'], B748: ['L4J', 'H', 'A5'], C172: ['L1P', 'L', 'A1'], P28A: ['L1P', 'L', 'A1'], R44: ['H1P', 'L', 'A7'],
    AT76: ['L2T', 'M', 'A2'], C68A: ['L2J', 'M', 'A2'], E75L: ['L2J', 'M', 'A2'] };

  function acft(base, pos, dist, bearing) {
    var a = {
      id: null, callsign: null, flight: null, airline: null, type_code: null, type_name: null, category: 'other',
      altitude_ft: null, speed_kt: null, heading_deg: null, heading_compass: null, vertical: null,
      distance_mi: dist, bearing_deg: bearing, bearing_compass: FB.demo.compass(bearing), lat: pos.lat, lon: pos.lon, route: null
    };
    for (var k in base) a[k] = base[k];
    var dt = DT[a.type_code];
    a.type_desc = dt ? dt[0] : null; a.wtc = dt ? dt[1] : null; a.emitter = dt ? dt[2] : null;
    if (a.heading_deg !== null) a.heading_compass = FB.demo.compass(a.heading_deg);
    delete a.dist; delete a.bearing;
    return a;
  }

  var WATCH = ['Boeing 747', 'Airbus A380', 'Airbus A340', 'MD-11 / DC-10', 'Boeing 757', 'Military cargo & bombers',
    'Antonov giants', 'Beluga & Dreamlifter', 'Vintage DC-3 / DC-6', 'Helicopters'];
  /* samples 4 and 8 have no visitor yet (the "none yet" screen); the others show a 747-8 freighter */
  function visitor(i, now) {
    if (i === 4 || i === 8) return { latest: null, counts: [], total: 0, watch: WATCH };
    return { latest: { type_code: 'B748', type_name: 'Boeing 747-8', tier: 'rare', flight: 'PO 61', airline: 'Polar Air Cargo', category: 'wide', type_desc: 'L4J', wtc: 'H', emitter: 'A5', heading_deg: 300,
        route: { origin: AP.ATL, destination: AP.SEA }, altitude_ft: 36000, distance_mi: 14.2, seen_at: now - 840,
        facts: { wingspan_ft: 224.4, length_ft: 250.3, engines: 4, first_flight: 2010 } },
      counts: [{ type_code: 'B748', type_name: 'Boeing 747-8', tier: 'rare', count: 2 }, { type_code: 'A388', type_name: 'Airbus A380-800', tier: 'rare', count: 1 }],
      total: 3, watch: WATCH };
  }

  /* a space station over the Pacific, with a few upcoming passes (all made up) */
  function issDemo(now) {
    var track = [], k;
    for (k = 0; k < 20; k++) { track.push([Math.round(51.6 * Math.sin((k * 18 + 40) * Math.PI / 180) * 10) / 10, ((k * 24 - 170 + 360) % 360) - 180]); }
    return { live: { lat: 22.4, lon: -148.7, altitude_mi: 255, speed_mph: 17150, visibility: 'daylight', age: 3, distance_mi: 2910,
        elevation_deg: -38, azimuth_deg: 281, direction: 'W', above_horizon: false },
      track: track, predicted_at: now - 600,
      passes: [
        { start: now + 2 * 3600 + 540, end: now + 2 * 3600 + 840, max_elevation: 66, max_time: now + 2 * 3600 + 700, from_deg: 315, to_deg: 135, from: 'NW', to: 'SE', visible: true },
        { start: now + 3 * 3600 + 3000, end: now + 3 * 3600 + 3240, max_elevation: 24, max_time: now + 3 * 3600 + 3100, from_deg: 270, to_deg: 180, from: 'W', to: 'S', visible: true },
        { start: now + 5 * 3600 + 1200, end: now + 5 * 3600 + 1500, max_elevation: 38, max_time: now + 5 * 3600 + 1350, from_deg: 225, to_deg: 45, from: 'SW', to: 'NE', visible: false },
        { start: now + 6 * 3600 + 3300, end: now + 6 * 3600 + 3540, max_elevation: 17, max_time: now + 6 * 3600 + 3400, from_deg: 290, to_deg: 200, from: 'WNW', to: 'SSW', visible: false },
        { start: now + 8 * 3600 + 3000, end: now + 8 * 3600 + 3300, max_elevation: 52, max_time: now + 8 * 3600 + 3150, from_deg: 330, to_deg: 120, from: 'NNW', to: 'ESE', visible: false }] };
  }

  function build(i, tick) {
    var s = S[i];
    var st = { updated: Math.floor(Date.now() / 1000), now: Math.floor(Date.now() / 1000), status: 'ok', message: null,
      location_source: 'config', range_mi: s.range, closest: null, others: [] };
    if (s.status === 'no_aircraft') {
      st.visitor = visitor(i, st.now);
      st.iss = issDemo(st.now);
      st.status = 'no_aircraft'; st.message = 'No aircraft within ' + s.range + ' miles';
      return st;
    }
    var k = tick ? tick % 3 : 0;               // tiny per-tick drift so numbers update in place
    var c = JSON.parse(JSON.stringify(s.c));
    var pos, home;
    if (s.at) {
      var r = s.at.route, A = AP[r[0]], B = AP[r[1]];
      pos = G.gcPoint(A.lat, A.lon, B.lat, B.lon, s.at.f);
      var ahead = G.gcPoint(A.lat, A.lon, B.lat, B.lon, s.at.f + 0.01);
      c.heading_deg = Math.round(G.bearing(pos.lat, pos.lon, ahead.lat, ahead.lon));
      home = G.dest(pos.lat, pos.lon, s.bearing + 180, s.dist);
    } else {
      home = s.home;
      pos = G.dest(home.lat, home.lon, s.bearing, s.dist);
    }
    var hd = c.heading_deg === undefined ? null : c.heading_deg;
    if (hd !== null && k) pos = G.dest(pos.lat, pos.lon, hd, 0.3 * k);
    var dist = s.dist + 0.1 * k;
    if (c.altitude_ft !== null && k) c.altitude_ft += 100 * k;
    st.closest = acft(c, pos, dist, s.bearing);
    (s.others || []).forEach(function (o) {
      var p = G.dest(home.lat, home.lon, o.bearing, o.dist);
      var oc = JSON.parse(JSON.stringify(o));
      st.others.push(acft(oc, p, o.dist, o.bearing));
    });
    st.visitor = visitor(i, st.now);
    st.iss = issDemo(st.now);
    st.all_range_mi = 50;
    st.all = [st.closest].concat(st.others);
    EXTRA.forEach(function (e) {
      var d = s.dist + e.d;
      if (d > 49) return;
      var ex = JSON.parse(JSON.stringify(e.a));
      st.all.push(acft(ex, G.dest(home.lat, home.lon, e.b, d), Math.round(d * 10) / 10, e.b));
    });
    st.all.sort(function (a, b) { return a.distance_mi - b.distance_mi; });
    return st;
  }

  /* a followed flight: always the ATL-SEA 737 about 62% of the way, so the screen can be checked offline */
  function follow(flight) {
    if (flight === 'MISMATCH') {   /* adsbdb route that does not fit the plane's position */
      var f0 = follow('DL1432'); f0.route_mismatch = true; f0.progress = f0.flown_mi = f0.to_go_mi = f0.total_mi = f0.eta = null;
      f0.aircraft.lat = 29.51; f0.aircraft.lon = -93.7; f0.aircraft.heading_deg = 272; return f0;
    }
    var A = AP.ATL, B = AP.SEA, f = 0.62;
    var pos = G.gcPoint(A.lat, A.lon, B.lat, B.lon, f), ahead = G.gcPoint(A.lat, A.lon, B.lat, B.lon, f + 0.01);
    var now = Math.floor(Date.now() / 1000), disp = String(flight).replace(/^([A-Z0-9]{2,3}?)(\d+)$/, '$1 $2');
    return { flight: String(flight), display: disp, callsign: 'DAL1432', airline: 'Delta Air Lines', status: 'tracking', started: now - 9000, last_seen: now - 6,
      aircraft: { lat: pos.lat, lon: pos.lon, altitude_ft: 34000, on_ground: false, speed_kt: 452, heading_deg: Math.round(G.bearing(pos.lat, pos.lon, ahead.lat, ahead.lon)),
        vertical: 'level', type_code: 'B739', type_name: 'Boeing 737-900', category: 'narrow', type_desc: 'L2J', wtc: 'M', emitter: 'A3' },
      route: route('ATL', 'SEA'), stage: 'cruising', progress: f, flown_mi: 1352, to_go_mi: 829, total_mi: 2181,
      eta: now + 98 * 60, eta_label: 'estimate' };
  }

  /* ?demo=1&alert=lookup|iss: a takeover that starts now (countdown 40 s, auto-return after 90 s) */
  function alertDemo(kind) {
    var now = Math.floor(Date.now() / 1000);
    if (kind === 'iss') {
      return { kind: 'iss', key: 'demo-iss', title: 'SPACE STATION', eta_at: now + 40, until: now + 330, starts: now, direction_deg: 315, direction: 'NW',
        elevation_deg: 12, from: 'NW', to: 'SE', from_deg: 315, to_deg: 135, max_elevation: 66, visible: true, altitude_mi: 255, speed_mph: 17150,
        path: [[315, 10], [300, 24], [270, 48], [200, 66], [150, 45], [140, 22], [135, 10]] };
    }
    return { kind: 'lookup', key: 'demo-lookup', title: 'LOOK UP!', eta_at: now + 40, until: now + 90, starts: now, direction_deg: 135, direction: 'SE', elevation_deg: 66,
      flight: 'DL 1432', airline: 'Delta Air Lines', type_name: 'Boeing 737-900', altitude_ft: 9500, distance_mi: 0.7, speed_kt: 452,
      aircraft: { route: route('ATL', 'SEA'), category: 'narrow', type_code: 'B739', type_desc: 'L2J', wtc: 'M', emitter: 'A3', heading_deg: 300 }, from: 'SE', to: 'NW', from_deg: 135, to_deg: 315,
      path: [[135, 6], [135, 25], [135, 45], [135, 66], [315, 72], [315, 50], [315, 28], [315, 8]] };
  }

  FB.demo = {
    alert: alertDemo,
    follow: follow,
    count: S.length,
    compass: function (deg) {
      var P = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
      return P[Math.floor((((deg % 360) + 360) % 360 + 11.25) / 22.5) % 16];
    },
    state: build
  };
})();
