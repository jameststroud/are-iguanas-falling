/* Private visitor dashboard for areiguanasfallinginflorida.com.
 * Same design and data handling as thestroudlab.com/stats/, plus a US map,
 * Florida and Spanish-language tiles, readable event names, and the raw
 * visit log from GoatCounter's export.
 *
 * Reads statistics from the GoatCounter API (https://www.goatcounter.com/help/api)
 * using a key the owner pastes in once. The key is kept in this browser's
 * storage and only ever sent to iguanas.goatcounter.com. Nothing here is
 * secret: without a valid key the page cannot show anything.
 *
 * GoatCounter allows 4 API requests per second and 500 per hour. Each call
 * also sends a CORS preflight, so calls are queued 550 ms apart, retried on
 * 429, and cached in sessionStorage for five minutes.
 */
(function () {
  'use strict';

  var app = document.getElementById('app');
  var $ = function (id) { return document.getElementById(id); };
  var SVGNS = 'http://www.w3.org/2000/svg';
  var KEY = 'gcdash.v1';
  var OLD_KEY = 'gcStatsToken';  // where the previous version of this page kept the key
  var CACHE_MS = 5 * 60 * 1000;
  var MAX_PAGES = 500;
  var creds = null;
  var state = { range: '30', from: null, to: null, data: null, map: 'world' };
  var geo = null;

  /* ---------------------------------------------------------------- storage */

  function store(kind) {
    try { return kind === 'local' ? window.localStorage : window.sessionStorage; } catch (e) { return null; }
  }
  function loadCreds() {
    var s = store('local'), t = store('session'), raw = null, old = null;
    try { raw = (s && s.getItem(KEY)) || (t && t.getItem(KEY)); } catch (e) {}
    try { if (raw) return JSON.parse(raw); } catch (e) {}
    try { old = (s && s.getItem(OLD_KEY)) || (t && t.getItem(OLD_KEY)); } catch (e) {}
    return old ? { site: app.dataset.site, token: old } : null;
  }
  function saveCreds(c, remember) {
    var s = store(remember ? 'local' : 'session');
    try { if (s) s.setItem(KEY, JSON.stringify(c)); } catch (e) {}
  }
  function clearCreds() {
    ['local', 'session'].forEach(function (k) {
      var s = store(k);
      try {
        if (!s) return;
        s.removeItem(KEY); s.removeItem(OLD_KEY); s.removeItem('gcLastExport');
        for (var i = s.length - 1; i >= 0; i--) {
          var key = s.key(i);
          if (key && key.indexOf('gcdash.cache:') === 0) s.removeItem(key);
        }
      } catch (e) {}
    });
  }

  /* ------------------------------------------------------------------- API */

  var queue = Promise.resolve();
  var lastCall = 0;
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

  function qs(params) {
    var out = [];
    Object.keys(params || {}).forEach(function (k) {
      var v = params[k];
      if (v == null) return;
      (Array.isArray(v) ? v : [v]).forEach(function (x) { out.push(encodeURIComponent(k) + '=' + encodeURIComponent(x)); });
    });
    return out.join('&');
  }

  // opts.fresh: skip the cache. opts.method/opts.body: for the export POST.
  // opts.raw: return the Response itself (never cached).
  function api(path, params, opts) {
    opts = opts || {};
    var q = qs(params);
    var url = 'https://' + creds.site + '.goatcounter.com/api/v0' + path + (q ? '?' + q : '');
    var cacheKey = 'gcdash.cache:' + url;
    var cache = opts.raw || opts.method ? null : store('session');
    if (!opts.fresh && cache) {
      try {
        var hit = JSON.parse(cache.getItem(cacheKey) || 'null');
        if (hit && Date.now() - hit.t < CACHE_MS) return Promise.resolve(hit.v);
      } catch (e) {}
    }
    var run = function () { return attempt(url, 0, opts); };
    var p = queue.then(run, run);
    queue = p.catch(function () {});
    return p.then(function (v) {
      try { if (cache) cache.setItem(cacheKey, JSON.stringify({ t: Date.now(), v: v })); } catch (e) {}
      return v;
    });
  }

  function attempt(url, tries, opts) {
    var wait = Math.max(0, 550 - (Date.now() - lastCall));
    return sleep(wait).then(function () {
      lastCall = Date.now();
      var headers = { Authorization: 'Bearer ' + creds.token };
      if (opts.body) headers['Content-Type'] = 'application/json';
      return fetch(url, { method: opts.method || 'GET', headers: headers, body: opts.body ? JSON.stringify(opts.body) : undefined, credentials: 'omit', cache: 'no-store' });
    }).then(function (res) {
      if (res.status === 429 && tries < 4 && !opts.method) {
        var ra = parseFloat(res.headers.get('Retry-After'));
        setStatus('GoatCounter asked us to slow down, retrying…');
        return sleep((isFinite(ra) ? ra * 1000 : 1500) * (tries + 1)).then(function () { return attempt(url, tries + 1, opts); });
      }
      // GoatCounter answers the very first request made with a new key with a
      // 404 page; the same request succeeds straight after. Retry once.
      if (res.status === 404 && tries === 0 && !opts.raw) {
        return sleep(600).then(function () { return attempt(url, 1, opts); });
      }
      if (res.status === 401 || res.status === 403 || (!res.ok && !opts.raw)) {
        return res.text().then(function (t) {
          var msg = t;
          try { var j = JSON.parse(t); msg = j.error || (j.errors && JSON.stringify(j.errors)) || t; } catch (e) {
            var h = /<h1>([\s\S]*?)<\/h1>\s*<p>([\s\S]*?)<\/p>/.exec(t);  // HTML error page
            if (h) msg = (h[1] + ': ' + h[2]).replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
          }
          var err = new Error(res.status + ': ' + msg);
          err.status = res.status;
          throw err;
        });
      }
      return opts.raw ? res : res.json();
    });
  }

  // /stats/hits returns 100 paths at most; ask again without the ones we have.
  function allHits(q, o) {
    var base = { start: q.start, end: q.end, limit: 100 };
    return api('/stats/hits', base, o).then(function (first) {
      var all = first.hits || [];
      var step = function (more) {
        if (!more || all.length >= MAX_PAGES) return { hits: all, more: more };
        var p = Object.assign({}, base, { exclude_paths: all.map(function (h) { return h.path_id; }) });
        return api('/stats/hits', p, o).then(function (n) { all = all.concat(n.hits || []); return step(n.more && (n.hits || []).length > 0); });
      };
      return step(first.more);
    });
  }

  /* ----------------------------------------------------------------- dates */

  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseYmd(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function startOfDay(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function iso(d) { return new Date(Math.floor(d.getTime() / 3600000) * 3600000).toISOString().replace(/\.\d{3}Z$/, 'Z'); }
  function dayCount(a, b) { return Math.round((startOfDay(b) - startOfDay(a)) / 86400000) + 1; }
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  function fmtDay(s, withYear) {
    var d = parseYmd(s);
    return d.getDate() + ' ' + MONTHS[d.getMonth()] + (withYear ? ' ' + d.getFullYear() : '');
  }

  function currentRange() {
    var today = startOfDay(new Date());
    var from, to;
    if (state.range === 'custom') { from = parseYmd(state.from); to = parseYmd(state.to); }
    else if (state.range === 'today') { from = today; to = today; }
    else { to = today; from = addDays(today, -(parseInt(state.range, 10) - 1)); }
    var n = dayCount(from, to);
    var pTo = addDays(from, -1), pFrom = addDays(from, -n);
    return {
      from: from, to: to, days: n, prevFrom: pFrom, prevTo: pTo,
      q: { start: iso(from), end: iso(new Date(addDays(to, 1).getTime() - 1000)) },
      pq: { start: iso(pFrom), end: iso(new Date(addDays(pTo, 1).getTime() - 1000)) }
    };
  }

  // Per-day visitors and hourly counts from the page list (events left out),
  // one entry for every day of the range, zeros included.
  function series(hits, from, n) {
    var byDay = {}, out = [];
    for (var i = 0; i < n; i++) {
      var day = ymd(addDays(from, i));
      byDay[day] = { day: day, daily: 0, hourly: new Array(24).fill(0) };
      out.push(byDay[day]);
    }
    hits.forEach(function (h) {
      if (h.event) return;
      (h.stats || []).forEach(function (s) {
        var d = byDay[s.day];
        if (!d) return;
        d.daily += s.daily || 0;
        (s.hourly || []).forEach(function (v, k) { d.hourly[k] += v; });
      });
    });
    return out;
  }

  /* ---------------------------------------------------------------- format */

  function num(n) { return (+n || 0).toLocaleString('en-US'); }
  function compact(n) {
    if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(/\.0$/, '') + 'M';
    if (n >= 1e4) return (n / 1e3).toFixed(n >= 1e5 ? 0 : 1).replace(/\.0$/, '') + 'K';
    return num(n);
  }
  function pct(a, b) { return b ? (100 * a / b) : 0; }
  function pctTxt(a, b) { var p = pct(a, b); return p.toFixed(p > 0 && p < 10 ? 1 : 0) + '%'; }
  function flag(code) {
    if (!code || !/^[A-Z]{2}$/.test(code)) return '';
    return String.fromCodePoint(0x1F1E6 + code.charCodeAt(0) - 65, 0x1F1E6 + code.charCodeAt(1) - 65);
  }
  var SIZE_NAMES = { phone: 'Phones', tablet: 'Tablets', desktop: 'Computers', desktophd: 'Large monitors', unknown: 'Unknown' };

  /* ------------------------------------------------------------------- DOM */

  function el(tag, attrs, kids) {
    var n = /^(svg|g|path|rect|line|circle|text|polyline|title)$/.test(tag) ? document.createElementNS(SVGNS, tag) : document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (attrs[k] == null) return;
      if (k === 'text') n.textContent = attrs[k];
      else if (k === 'class') n.setAttribute('class', attrs[k]);
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), attrs[k]);
      else n.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c != null) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }
  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); return node; }
  function empty(node, msg) { clear(node).appendChild(el('div', { class: 'empty', text: msg || 'Nothing recorded in this period yet.' })); }
  function setStatus(t) { $('status').textContent = t || ''; }

  /* --------------------------------------------------------------- tooltip */

  var tip = $('tip');
  function showTip(evt, rows) {
    clear(tip);
    rows.forEach(function (r) { tip.appendChild(r); });
    tip.hidden = false;
    var x = evt.clientX + 14, y = evt.clientY + 14;
    var w = tip.offsetWidth, h = tip.offsetHeight;
    if (x + w > window.innerWidth - 8) x = evt.clientX - w - 14;
    if (y + h > window.innerHeight - 8) y = evt.clientY - h - 14;
    tip.style.left = Math.max(8, x) + 'px';
    tip.style.top = Math.max(8, y) + 'px';
  }
  function hideTip() { tip.hidden = true; }
  function tipLine(value, label, color) {
    return el('div', { class: 'row' }, [
      color ? el('span', { class: 'key', style: 'background:' + color }) : null,
      el('strong', { text: value }), el('span', { class: 'sub', text: label })
    ]);
  }

  /* ------------------------------------------------------------ bar lists */

  function barList(node, items, opts) {
    opts = opts || {};
    clear(node);
    if (!items.length) return empty(node, opts.emptyMsg);
    var max = Math.max.apply(null, items.map(function (i) { return i.count; })) || 1;
    var total = opts.total || items.reduce(function (s, i) { return s + i.count; }, 0);
    items.forEach(function (it) {
      var clickable = !!(opts.onClick && it.clickable !== false);
      var row = el(clickable ? 'button' : 'div', { class: 'bl-row', type: clickable ? 'button' : null, title: it.hint || null });
      var name = el('span', { class: 'bl-name' }, [
        it.flag ? el('span', { class: 'bl-flag', text: it.flag }) : null,
        it.name,
        it.sub ? el('small', { text: it.sub }) : null
      ]);
      row.appendChild(name);
      row.appendChild(el('span', { class: 'bl-num' }, [num(it.count), opts.noPct ? null : el('small', { text: total ? pctTxt(it.count, total) : '' })]));
      row.appendChild(el('span', { class: 'bl-bar' }, [el('i', { style: 'width:' + (100 * it.count / max).toFixed(2) + '%' })]));
      if (clickable) row.addEventListener('click', function () { opts.onClick(it); });
      node.appendChild(row);
    });
    if (opts.more) node.appendChild(el('div', { class: 'muted small', style: 'padding:6px 8px', text: 'Showing the top ' + items.length + '.' }));
  }

  /* -------------------------------------------------------------- drawer */

  function openDrawer(title, sub, loader) {
    $('drawer-title').textContent = title;
    $('drawer-sub').textContent = sub || '';
    var body = $('drawer-body');
    empty(body, 'Loading…');
    $('drawer').hidden = false;
    $('drawer-close').focus();
    loader().then(function (r) { barList(body, r.items, r.opts); }).catch(function (e) { empty(body, 'Could not load: ' + e.message); });
  }
  function closeDrawer() { $('drawer').hidden = true; }
  $('drawer-close').addEventListener('click', closeDrawer);
  $('drawer').addEventListener('click', function (e) { if (e.target === $('drawer')) closeDrawer(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeDrawer(); });

  function detail(page, id, title, sub, mapper) {
    var r = currentRange();
    openDrawer(title, sub, function () {
      return api('/stats/' + page + '/' + encodeURIComponent(id), { start: r.q.start, end: r.q.end, limit: 100 }).then(function (d) {
        return { items: (d.stats || []).map(mapper || function (s) { return { name: s.name || '(unknown)', count: s.count }; }), opts: { more: d.more } };
      });
    });
  }

  /* ---------------------------------------------------------- load & draw */

  var loadSeq = 0;
  function load(fresh) {
    var seq = ++loadSeq;
    var r = currentRange();
    var o = fresh ? { fresh: true } : null;
    var q = r.q, lim = function (n) { return { start: q.start, end: q.end, limit: n }; };
    $('main').classList.add('is-loading');
    setStatus('Loading…');
    var jobs = [
      api('/stats/total', q, o),
      api('/stats/total', r.pq, o),
      allHits(q, o),
      allHits(r.pq, o),
      api('/stats/locations', lim(100), o),
      api('/stats/toprefs', lim(50), o),
      api('/stats/browsers', lim(20), o),
      api('/stats/systems', lim(20), o),
      api('/stats/sizes', lim(20), o),
      api('/stats/languages', lim(50), o),
      api('/stats/campaigns', lim(20), o)
    ];
    return Promise.all(jobs).then(function (res) {
      if (seq !== loadSeq) return;
      var locs = res[4];
      var hasUS = (locs.stats || []).some(function (s) { return s.id === 'US'; });
      return (hasUS ? api('/stats/locations/US', lim(100), o) : Promise.resolve({ stats: [] })).then(function (us) {
        if (seq !== loadSeq) return;  // a newer range was picked while this one loaded
        var d = {
          range: r, total: res[0], prev: res[1], hits: res[2], prevHits: res[3], locations: locs, refs: res[5],
          browsers: res[6], systems: res[7], sizes: res[8], languages: res[9], campaigns: res[10], us: us
        };
        d.days = series(d.hits.hits, r.from, r.days);
        d.prevDays = series(d.prevHits.hits, r.prevFrom, r.days);
        state.data = d;
        draw(d);
        if (raw.rows) drawRaw();
        setStatus('Updated ' + new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }));
      });
    }).catch(function (e) {
      if (seq !== loadSeq) return;
      if (e.status === 401 || e.status === 403) {
        lock('GoatCounter refused that key (' + e.message + '). Make sure it has the “Read statistics” permission.');
        return;
      }
      setStatus('Could not load: ' + e.message);
    }).then(function () { if (seq === loadSeq) $('main').classList.remove('is-loading'); });
  }

  function draw(d) {
    var r = d.range;
    $('from').value = ymd(r.from); $('to').value = ymd(r.to);
    $('top-sub').textContent = app.dataset.domain + ' · ' +
      (r.days === 1 ? fmtDay(ymd(r.from), true) : fmtDay(ymd(r.from), r.from.getFullYear() !== r.to.getFullYear()) + ' to ' + fmtDay(ymd(r.to), true));
    var pages = (d.hits.hits || []).filter(function (h) { return !h.event; });
    var events = (d.hits.hits || []).filter(function (h) { return h.event; });
    drawTiles(d, events);
    drawTrend(d);
    drawMap(d);
    drawHeat(d);
    drawRefs(d);
    drawPages(pages, d);
    drawEvents(events);
    drawTech(d);
  }

  /* ---------------------------------------------------------------- tiles */

  function tile(label, value, deltaNode, opts) {
    opts = opts || {};
    return el('div', { class: 'tile' + (opts.hero ? ' tile--hero' : '') }, [
      el('div', { class: 'tile__label', text: label }),
      el('div', { class: 'tile__value' + (opts.text ? ' tile__value--text' : ''), text: value, title: opts.text ? value : null }),
      deltaNode ? el('div', { class: 'tile__delta' }, deltaNode) : null,
      opts.spark || null
    ]);
  }

  function drawTiles(d, events) {
    var node = clear($('tiles'));
    var r = d.range;
    var cur = (d.total.total || 0) - (d.total.total_events || 0);
    var prev = (d.prev.total || 0) - (d.prev.total_events || 0);
    var totalUTC = d.total.total_utc || d.total.total || 1;
    var days = d.days;
    var span = r.days === 1 ? 'day' : r.days + ' days';
    var delta;
    if (prev > 0) {
      var ch = 100 * (cur - prev) / prev;
      delta = [el('b', { class: ch >= 0 ? 'up' : 'down', text: (ch >= 0 ? '▲ ' : '▼ ') + Math.abs(ch).toFixed(Math.abs(ch) < 10 ? 1 : 0) + '%' }),
        ' vs the previous ' + span + ' (' + num(prev) + ')'];
    } else {
      delta = [prev === 0 && cur > 0 ? 'No visits in the previous period to compare with' : 'Previous ' + span + ': ' + num(prev)];
    }
    var sparkVals = r.days === 1 ? hourlyOf(days) : days.map(function (s) { return s.daily; });
    node.appendChild(tile('Visitors', compact(cur), delta, { hero: true, spark: sparkline(sparkVals, 320, 36, 'tile__spark') }));

    if (r.days > 1) {
      var busiest = days.reduce(function (b, s) { return s.daily > (b ? b.daily : -1) ? s : b; }, null);
      node.appendChild(tile('Daily average', num(Math.round(cur / Math.max(1, days.length))), ['across ' + days.length + ' days']));
      node.appendChild(tile('Busiest day', busiest && busiest.daily ? num(busiest.daily) : '–', busiest && busiest.daily ? [fmtDay(busiest.day, true)] : null));
    } else {
      var hrs = hourlyOf(days), peak = hrs.indexOf(Math.max.apply(null, hrs.concat([0])));
      node.appendChild(tile('Busiest hour', hrs[peak] ? hourLabel(peak) : '–', hrs[peak] ? [num(hrs[peak]) + ' visitors'] : null));
      var top = (d.hits.hits || []).filter(function (h) { return !h.event; })[0];
      node.appendChild(tile('Top page', top ? (top.title || top.path) : '–', top ? [num(top.count) + ' visitors'] : null, { text: true }));
    }

    var fl = (d.us.stats || []).filter(function (s) { return s.name === 'Florida'; })[0];
    node.appendChild(tile('From Florida', fl ? pctTxt(fl.count, totalUTC) : '0%', [fl ? num(fl.count) + ' visitors' : 'none yet']));

    var locs = (d.locations.stats || []).filter(function (s) { return s.id; });
    node.appendChild(tile('Countries', num(locs.length) + (d.locations.more ? '+' : ''),
      locs[0] ? [flag(locs[0].id) + ' ' + locs[0].name + ' leads with ' + pctTxt(locs[0].count, sumCount(d.locations.stats))] : null));

    var phone = (d.sizes.stats || []).filter(function (s) { return s.id === 'phone'; })[0];
    node.appendChild(tile('On a phone', phone ? pctTxt(phone.count, sumCount(d.sizes.stats)) : '0%', ['screens up to 600 px wide']));

    var langs = (d.languages.stats || []).filter(function (s) { return s.name && s.name !== '(unknown)'; });
    var es = langs.filter(function (s) { return s.id === 'es' || /^spanish/i.test(s.name); }).reduce(function (a, s) { return a + s.count; }, 0);
    node.appendChild(tile('Spanish-language browsers', langs.length ? pctTxt(es, sumCount(langs)) : '–',
      [langs.length ? num(es) + ' visitors' : 'turn on language collection in GoatCounter']));

    var refs = (d.refs.stats || []).filter(function (s) { return s.name; });
    node.appendChild(tile('Top source', refs[0] ? refName(refs[0].name) : '–', refs[0] ? [num(refs[0].count) + ' visitors'] : null, { text: true }));

    var shares = events.filter(function (e) { return e.path === 'share'; }).reduce(function (s, e) { return s + e.count; }, 0);
    node.appendChild(tile('Clicks and tools used', num(d.total.total_events || 0), [num(shares) + ' share image' + (shares === 1 ? '' : 's') + ' made']));
  }
  function sumCount(stats) { return (stats || []).reduce(function (s, x) { return s + x.count; }, 0); }
  function hourlyOf(days) {
    var h = new Array(24).fill(0);
    days.forEach(function (s) { (s.hourly || []).forEach(function (v, i) { h[i] += v; }); });
    return h;
  }
  function hourLabel(h) { return (h % 12 || 12) + (h < 12 ? ' am' : ' pm'); }

  function sparkline(vals, w, h, cls) {
    var svg = el('svg', { viewBox: '0 0 ' + w + ' ' + h, preserveAspectRatio: 'none', class: cls || null, 'aria-hidden': 'true', width: cls ? null : w, height: cls ? null : h });
    if (!vals.length) return svg;
    var max = Math.max.apply(null, vals) || 1, n = vals.length;
    var xs = function (i) { return n === 1 ? w / 2 : 1 + i * (w - 2) / (n - 1); };
    var ys = function (v) { return h - 2 - (v / max) * (h - 4); };
    var pts = vals.map(function (v, i) { return xs(i).toFixed(1) + ',' + ys(v).toFixed(1); });
    svg.appendChild(el('path', { class: 'area', d: 'M' + xs(0) + ',' + h + ' L' + pts.join(' L') + ' L' + xs(n - 1) + ',' + h + ' Z' }));
    svg.appendChild(el('polyline', { class: 'line', points: pts.join(' '), 'vector-effect': 'non-scaling-stroke' }));
    return svg;
  }

  /* ---------------------------------------------------------------- trend */

  function bucket(stats, days) {
    // Returns [{label, day, value}] at hourly (1 day), daily (<=120 days) or weekly resolution.
    if (days === 1) {
      return hourlyOf(stats).map(function (v, i) { return { label: hourLabel(i), value: v }; });
    }
    var pts = stats.map(function (s) { return { label: fmtDay(s.day), day: s.day, value: s.daily }; });
    if (days <= 120) return pts;
    // Whole weeks counted back from the last day, so the newest point is a
    // full week; a leftover part-week at the start is left off the chart.
    var out = [];
    for (var i = pts.length - 7; i >= 0; i -= 7) {
      var chunk = pts.slice(i, i + 7);
      out.unshift({ label: 'Week of ' + chunk[0].label, day: chunk[0].day, value: chunk.reduce(function (s, p) { return s + p.value; }, 0) });
    }
    return out;
  }

  function niceMax(v) {
    if (v <= 4) return 4;
    var p = Math.pow(10, Math.floor(Math.log10(v))), m = v / p;
    return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p;
  }

  function drawTrend(d) {
    var node = clear($('trend'));
    var r = d.range;
    var cur = bucket(d.days, r.days);
    var prev = bucket(d.prevDays, r.days);
    var legend = clear($('trend-legend'));
    legend.appendChild(el('span', {}, [el('i', { style: 'background:var(--accent)' }), 'This period']));
    legend.appendChild(el('span', {}, [el('i', { style: 'background:var(--compare)' }), 'Previous period']));
    if (!cur.length) return empty(node);

    var W = 1000, H = 280, L = 44, R = 12, T = 12, B = 28;
    var n = cur.length;
    var max = niceMax(Math.max.apply(null, cur.concat(prev).map(function (p) { return p.value; }).concat([1])));
    var x = function (i) { return L + (n === 1 ? (W - L - R) / 2 : i * (W - L - R) / (n - 1)); };
    var y = function (v) { return T + (H - T - B) * (1 - v / max); };
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Visitors per ' + (r.days === 1 ? 'hour' : r.days > 120 ? 'week' : 'day') });

    var grid = el('g', { class: 'grid' });
    for (var t = 0; t <= 4; t++) {
      var v = max * t / 4, yy = y(v);
      if (t > 0) grid.appendChild(el('line', { x1: L, x2: W - R, y1: yy, y2: yy }));
      svg.appendChild(el('text', { x: L - 8, y: yy + 4, 'text-anchor': 'end', text: compact(Math.round(v)) }));
    }
    svg.appendChild(grid);
    svg.appendChild(el('line', { class: 'baseline', x1: L, x2: W - R, y1: y(0), y2: y(0) }));

    var ticks = Math.min(n, 7);
    for (var k = 0; k < ticks; k++) {
      var i = Math.round(k * (n - 1) / Math.max(1, ticks - 1));
      svg.appendChild(el('text', { x: x(i), y: H - 8, 'text-anchor': k === 0 && n > 1 ? 'start' : k === ticks - 1 && n > 1 ? 'end' : 'middle', text: cur[i].label.replace('Week of ', '') }));
    }

    var path = function (pts) { return pts.map(function (p, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ',' + y(p.value).toFixed(1); }).join(' '); };
    if (prev.length) svg.appendChild(el('path', { class: 'line line--compare', d: path(prev.slice(0, n)) }));
    svg.appendChild(el('path', { class: 'area', d: path(cur) + ' L' + x(n - 1) + ',' + y(0) + ' L' + x(0) + ',' + y(0) + ' Z' }));
    svg.appendChild(el('path', { class: 'line', d: path(cur) }));

    var cross = el('line', { class: 'cross', y1: T, y2: y(0), visibility: 'hidden' });
    var dot = el('circle', { class: 'dot', r: 5, visibility: 'hidden' });
    svg.appendChild(cross); svg.appendChild(dot);
    var hit = el('rect', { x: L, y: 0, width: W - L - R, height: H, fill: 'transparent', tabindex: 0 });
    svg.appendChild(hit);
    var move = function (evt, idx) {
      if (idx == null) {
        var box = svg.getBoundingClientRect();
        var px = (evt.clientX - box.left) * W / box.width;
        idx = Math.max(0, Math.min(n - 1, Math.round((px - L) / ((W - L - R) / Math.max(1, n - 1)))));
      }
      cross.setAttribute('x1', x(idx)); cross.setAttribute('x2', x(idx)); cross.setAttribute('visibility', 'visible');
      dot.setAttribute('cx', x(idx)); dot.setAttribute('cy', y(cur[idx].value)); dot.setAttribute('visibility', 'visible');
      var rows = [el('div', { class: 'sub', text: cur[idx].label + (cur[idx].day && r.days > 1 && r.days <= 120 ? ', ' + DOW[(parseYmd(cur[idx].day).getDay() + 6) % 7] : '') }),
        tipLine(num(cur[idx].value), 'visitors', 'var(--accent)')];
      if (prev[idx]) rows.push(tipLine(num(prev[idx].value), 'previous period (' + prev[idx].label + ')', 'var(--compare)'));
      showTip(evt, rows);
    };
    var focusIdx = n - 1;
    hit.addEventListener('pointermove', function (e) { move(e); });
    hit.addEventListener('pointerleave', function () { cross.setAttribute('visibility', 'hidden'); dot.setAttribute('visibility', 'hidden'); hideTip(); });
    hit.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      focusIdx = Math.max(0, Math.min(n - 1, focusIdx + (e.key === 'ArrowRight' ? 1 : -1)));
      var b = svg.getBoundingClientRect();
      move({ clientX: b.left + x(focusIdx) * b.width / W, clientY: b.top + y(cur[focusIdx].value) * b.height / H }, focusIdx);
    });
    hit.addEventListener('blur', hideTip);
    node.appendChild(svg);

    var tw = clear($('trend-table'));
    var table = el('table', {}, [el('thead', {}, [el('tr', {}, [el('th', { text: r.days === 1 ? 'Hour' : r.days > 120 ? 'Week' : 'Day' }), el('th', { class: 'num', text: 'Visitors' }), el('th', { class: 'num', text: 'Previous period' })])])]);
    var tb = el('tbody');
    cur.forEach(function (p, i) { tb.appendChild(el('tr', {}, [el('td', { text: p.label }), el('td', { class: 'num', text: num(p.value) }), el('td', { class: 'num', text: prev[i] ? num(prev[i].value) : '–' })])); });
    table.appendChild(tb);
    tw.appendChild(table);
  }
  $('btn-trend-table').addEventListener('click', function () {
    var t = $('trend-table'); t.hidden = !t.hidden;
    this.textContent = t.hidden ? 'Table' : 'Hide table';
  });

  /* ------------------------------------------------------------------ map */

  function seqColor(v, max) {
    if (!v) return 'var(--seq-0)';
    var t = Math.sqrt(v / max);  // square-root scale so small places still show
    return 'var(--seq-' + Math.max(1, Math.min(7, Math.ceil(t * 7))) + ')';
  }

  function markMap() {
    Array.prototype.forEach.call($('map-tabs').children, function (b) {
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', String(b.dataset.map === state.map));
    });
  }
  $('map-tabs').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-map]');
    if (!b || b.dataset.map === state.map) return;
    state.map = b.dataset.map;
    try { store('local').setItem('gcdash.map', state.map); } catch (err) {}
    markMap();
    if (state.data) drawMap(state.data);
  });

  function drawMap(d) {
    var world = state.map === 'world';
    markMap();
    $('places-head').textContent = world ? 'Countries' : 'US states';
    $('map-hint').textContent = world ? 'Click a country for regions' : 'Share of US visitors';
    var stats = world ? (d.locations.stats || []) : (d.us.stats || []);
    var keyOf = function (s) { return world ? s.id : s.name; };
    var byKey = {};
    stats.forEach(function (s) { if (keyOf(s)) byKey[keyOf(s)] = s; });
    var total = sumCount(stats);
    var max = Math.max.apply(null, stats.map(function (s) { return s.count; }).concat([1]));

    barList($('countries'), stats.map(function (s) {
      return world
        ? { id: s.id, name: s.name || 'Unknown', flag: flag(s.id), count: s.count, clickable: !!s.id }
        : { name: s.name || '(region not known)', count: s.count };
    }), { total: total, more: world ? d.locations.more : d.us.more, onClick: world ? function (it) { countryDetail(it.id, it.name); } : null,
      emptyMsg: world ? null : 'No visitors from the United States in this period.' });

    var node = $('map');
    var paint = function () {
      clear(node);
      var src = world ? geo.world : geo.us;
      var svg = el('svg', { viewBox: '0 0 ' + src.w + ' ' + src.h, role: 'img', 'aria-label': (world ? 'World' : 'United States') + ' map of visitors' });
      Object.keys(src.paths).forEach(function (k) {
        var s = byKey[k];
        var label = world ? ((s && s.name) || geo.names[k] || k) : k;
        var p = el('path', { d: src.paths[k], class: s && world ? 'has' : null, style: 'fill:' + seqColor(s ? s.count : 0, max) });
        p.addEventListener('pointermove', function (e) {
          showTip(e, [el('div', { class: 'sub', text: (world ? flag(k) + ' ' : '') + label }),
            tipLine(s ? num(s.count) : '0', s ? 'visitors · ' + pctTxt(s.count, total) + (world ? '' : ' of US') : 'visitors')]);
        });
        p.addEventListener('pointerleave', hideTip);
        if (s && world) p.addEventListener('click', function () { hideTip(); countryDetail(k, label); });
        svg.appendChild(p);
      });
      node.appendChild(svg);
      var scale = el('div', { class: 'heat-scale' }, ['Fewer']);
      for (var i = 1; i <= 7; i++) scale.appendChild(el('span', { class: 'sw', style: 'background:var(--seq-' + i + ')' }));
      scale.appendChild(document.createTextNode('More (max ' + num(max) + ')'));
      node.appendChild(scale);
    };
    if (geo) return paint();
    empty(node, 'Loading map…');
    fetch('geo.json').then(function (r) { return r.json(); }).then(function (g) { geo = g; paint(); })
      .catch(function () { empty(node, 'Map unavailable.'); });
  }

  function countryDetail(id, name) {
    detail('locations', id, flag(id) + ' ' + name, 'Visitors by region or state', function (s) {
      return { name: s.name || '(region not known)', count: s.count };
    });
  }

  /* -------------------------------------------------------------- heatmap */

  function drawHeat(d) {
    var node = clear($('heat'));
    node.classList.add('heat');
    var grid = [0, 1, 2, 3, 4, 5, 6].map(function () { return new Array(24).fill(0); });
    var dayCounts = new Array(7).fill(0);
    d.days.forEach(function (s) {
      var w = (parseYmd(s.day).getDay() + 6) % 7;
      dayCounts[w]++;
      s.hourly.forEach(function (v, h) { grid[w][h] += v; });
    });
    var max = Math.max.apply(null, [].concat.apply([], grid).concat([0]));
    $('tz-note').textContent = 'Hours in your GoatCounter time zone';
    if (!max) return empty(node);

    var cw = 22, ch = 22, L = 36, T = 18;
    var W = L + 24 * cw, H = T + 7 * ch;
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Visitors by weekday and hour' });
    [0, 6, 12, 18].forEach(function (h) { svg.appendChild(el('text', { x: L + h * cw + 2, y: 11, text: hourLabel(h) })); });
    grid.forEach(function (row, w) {
      svg.appendChild(el('text', { x: 0, y: T + w * ch + 15, text: DOW[w] }));
      row.forEach(function (v, h) {
        var c = el('rect', { class: 'cell', x: L + h * cw, y: T + w * ch, width: cw, height: ch, style: 'fill:' + seqColor(v, max) });
        c.addEventListener('pointermove', function (e) {
          showTip(e, [el('div', { class: 'sub', text: DOW[w] + ', ' + hourLabel(h) + ' to ' + hourLabel((h + 1) % 24) }),
            tipLine(num(v), 'visitors' + (dayCounts[w] > 1 ? ' over ' + dayCounts[w] + ' ' + DOW[w] + 's' : ''))]);
        });
        c.addEventListener('pointerleave', hideTip);
        svg.appendChild(c);
      });
    });
    node.appendChild(svg);
    var best = { v: -1 };
    grid.forEach(function (row, w) { row.forEach(function (v, h) { if (v > best.v) best = { v: v, w: w, h: h }; }); });
    node.appendChild(el('div', { class: 'heat-scale' }, [
      el('span', { style: 'margin-right:auto', text: 'Peak: ' + DOW[best.w] + ' around ' + hourLabel(best.h) }), 'Fewer'
    ].concat([1, 2, 3, 4, 5, 6, 7].map(function (i) { return el('span', { class: 'sw', style: 'background:var(--seq-' + i + ')' }); })).concat(['More'])));
  }

  /* ------------------------------------------------------------ referrers */

  var SCHEME = { c: 'campaign', g: 'search or app' };
  function refName(n) { return (n || '').replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, ''); }
  function drawRefs(d) {
    var stats = d.refs.stats || [];
    barList($('refs'), stats.map(function (s) {
      return { id: s.id, name: refName(s.name) || 'Direct, bookmarks, or unknown', hint: s.name || null, sub: s.ref_scheme && SCHEME[s.ref_scheme] ? SCHEME[s.ref_scheme] : '', count: s.count, clickable: !!s.name };
    }), { more: d.refs.more, onClick: function (it) {
      detail('toprefs', it.id, it.name, 'Exact referring links', function (s) { return { name: refName(s.name) || '(no path)', count: s.count }; });
    } });
  }

  /* ---------------------------------------------------------------- pages */

  function drawPages(pages, d) {
    var node = clear($('pages'));
    if (!pages.length) return empty(node);
    var max = Math.max.apply(null, pages.map(function (p) { return p.count; }));
    var table = el('table', {}, [el('thead', {}, [el('tr', {}, [
      el('th', { text: 'Page' }), el('th', { class: 'spark', text: 'Trend' }), el('th', { class: 'num', text: 'Visitors' })
    ])])]);
    var tb = el('tbody');
    pages.forEach(function (p) {
      var one = series([p], d.range.from, d.range.days);
      var vals = d.range.days === 1 ? hourlyOf(one) : one.map(function (s) { return s.daily; });
      var tr = el('tr', { class: 'clickable', tabindex: 0 }, [
        el('td', {}, [el('span', { class: 'pg-title', text: p.title || p.path }), el('span', { class: 'pg-path', text: p.path })]),
        el('td', { class: 'spark' }, [sparkline(vals, 120, 26)]),
        el('td', { class: 'num' }, [
          el('div', { text: num(p.count) }),
          el('div', { class: 'bl-bar', style: 'height:4px;margin-top:3px' }, [el('i', { style: 'width:' + (100 * p.count / max).toFixed(1) + '%;margin-left:auto;border-radius:3px 0 0 3px' })])
        ])
      ]);
      var open = function () {
        var r = currentRange();
        openDrawer(p.title || p.path, 'Where visitors to ' + p.path + ' came from', function () {
          return api('/stats/hits/' + p.path_id, { start: r.q.start, end: r.q.end, limit: 100 }).then(function (res) {
            return { items: (res.refs || []).map(function (s) { return { name: refName(s.name) || 'Direct, bookmarks, or unknown', count: s.count }; }), opts: { more: res.more } };
          });
        });
      };
      tr.addEventListener('click', open);
      tr.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
      tb.appendChild(tr);
    });
    table.appendChild(tb);
    node.appendChild(el('div', { class: 'tablewrap', style: 'max-height:32rem;margin:0' }, [table]));
    if (d.hits.more) node.appendChild(el('p', { class: 'muted small', text: 'Showing the top ' + (d.hits.hits || []).length + ' pages and events.' }));
  }

  /* --------------------------------------------------------------- events */

  // The site's counter sends short names (see assets/analytics.js and the
  // README's event table). Old names stay as they are so history lines up;
  // this turns them into words. Unknown names show as they are.
  function deslug(s) { return s.replace(/[-_]+/g, ' ').replace(/\b\w/g, function (c) { return c.toUpperCase(); }); }
  function eventLabel(p) {
    var m;
    if (p === 'share') return ['Made a share image', 'Sharing'];
    if ((m = /^sim-(-?[\d.]+)$/.exec(p))) return ['Simulator set to ' + m[1] + '°F', 'Make it cold!'];
    if (p === 'iykyk-open') return ['iykyk animation, from the Live tab', 'Fun'];
    if (p === 'iykyk-sim') return ['iykyk animation, from the simulator', 'Fun'];
    if ((m = /^unit-([FC])$/.exec(p))) return ['Switched to °' + m[1], 'Settings'];
    if ((m = /^lang-switch-to-(\w+)$/.exec(p))) return ['Switched to ' + ({ es: 'Spanish', en: 'English' }[m[1]] || m[1]), 'Language'];
    if (p === 'zip-lookup') return ['Looked up a ZIP code', 'Forecast'];
    if ((m = /^city-(.+)$/.exec(p))) return [m[1] === 'all' ? 'Showed all cities' : 'Picked ' + deslug(m[1]), 'Forecast'];
    if (p === 'inaturalist-click') return ['Clicked a link to iNaturalist', 'iNaturalist'];
    if ((m = /^inat-(.+)$/.exec(p))) return [{ logo: 'iNaturalist logo', open: 'Go to iNaturalist button', taxon: 'Green iguana sightings link' }[m[1]] || deslug(m[1]), 'iNaturalist'];
    if ((m = /^ig-(.+)$/.exec(p))) return [{ handle: '@iguanasarefalling link', follow: 'Follow on Instagram', copy: 'Copied the tags', gallery: 'Showed the Instagram posts' }[m[1]] || deslug(m[1]), 'Instagram'];
    if ((m = /^sticker-(.+)$/.exec(p))) return ['Sticker: ' + ({ 'fell-en': '“I saw one fall!”', 'fell-es': '“¡Vi una caer!”', timber: '“Timber!”', handle: 'name tag' }[m[1]] || m[1]), 'Download'];
    if ((m = /^press-download-(.+)$/.exec(p))) return [m[1], 'Press kit download'];
    if (p === 'press-news-click') return ['Opened a news story', 'Press'];
    if (p === 'press-email') return ['Clicked the press email', 'Press'];
    if (p === 'press-ig') return ['Clicked Instagram on the press page', 'Press'];
    if (p === 'classroom-visit') return ['Opened the Classroom page', 'Classroom'];
    return [p, 'Event'];
  }
  function drawEvents(events) {
    barList($('events'), events.map(function (e) {
      var l = eventLabel(e.path);
      return { name: l[0], sub: l[1], hint: e.path, count: e.count };
    }), { emptyMsg: 'No clicks recorded yet. Shares, the simulator, downloads and links out are counted automatically.' });
  }

  /* ----------------------------------------------------------------- tech */

  function drawTech(d) {
    var total = sumCount(d.sizes.stats);
    barList($('sizes'), (d.sizes.stats || []).filter(function (s) { return s.count; }).map(function (s) {
      return { id: s.id, name: SIZE_NAMES[s.id] || s.name || s.id, count: s.count };
    }), { total: total, onClick: function (it) {
      detail('sizes', it.id, it.name, 'Exact screen widths', function (s) { return { name: /^\d+$/.test(s.name) ? s.name + ' px wide' : (s.name || '(unknown)'), count: s.count }; });
    } });

    barList($('browsers'), (d.browsers.stats || []).map(function (s) { return { id: s.id, name: s.name || 'Unknown', count: s.count, clickable: !!s.name }; }),
      { more: d.browsers.more, onClick: function (it) { detail('browsers', it.id || it.name, it.name, 'Browser versions'); } });
    barList($('systems'), (d.systems.stats || []).map(function (s) { return { id: s.id, name: s.name || 'Unknown', count: s.count, clickable: !!s.name }; }),
      { more: d.systems.more, onClick: function (it) { detail('systems', it.id || it.name, it.name, 'System versions'); } });
    var langs = (d.languages.stats || []).filter(function (s) { return s.name && s.name !== '(unknown)'; });
    barList($('languages'), langs.slice(0, 20).map(function (s) { return { name: s.name, count: s.count }; }),
      { total: sumCount(langs), more: d.languages.more || langs.length > 20, emptyMsg: 'No language data. Tick “Collect language” under Settings in GoatCounter to record it.' });
    barList($('campaigns'), (d.campaigns.stats || []).map(function (s) { return { id: s.id, name: s.name || 'Unknown', count: s.count }; }),
      { more: d.campaigns.more, emptyMsg: 'No campaign links used yet. Add ?utm_campaign=name to a link you share to track it here.',
        onClick: function (it) { detail('campaigns', it.id, it.name, 'Sources for this campaign'); } });
  }

  /* ------------------------------------------------------ raw visit log */

  var raw = { rows: null, csv: null, feedN: 20 };

  function parseCSV(t) {
    var rows = [], row = [], f = '', q = false;
    for (var i = 0; i < t.length; i++) {
      var c = t[i];
      if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else if (c === '"') q = true;
      else if (c === ',') { row.push(f); f = ''; }
      else if (c === '\n') { row.push(f); rows.push(row); row = []; f = ''; }
      else if (c !== '\r') f += c;
    }
    if (f || row.length) { row.push(f); rows.push(row); }
    return rows;
  }

  function loadRaw() {
    var msg = $('raw-msg'), btn = $('raw-btn');
    btn.disabled = true;
    var ls = store('local');
    var ex = null;
    try { ex = JSON.parse((ls && ls.getItem('gcLastExport')) || 'null'); } catch (e) {}
    var start = Promise.resolve(ex);
    if (!ex || Date.now() - ex.t > 23 * 36e5) {
      msg.textContent = 'Asking GoatCounter for a fresh export…';
      start = api('/export', null, { method: 'POST', body: { format: 'csv' }, raw: true }).then(function (r) {
        if (r.status === 429) throw new Error('GoatCounter allows one new export per hour. Try again later.');
        if (!r.ok && r.status !== 202) return r.json().catch(function () { return {}; }).then(function (j) { throw new Error('Export failed' + (j.error ? ': ' + j.error : '')); });
        return r.json().then(function (j) {
          var x = { id: j.id, t: Date.now() };
          try { if (ls) ls.setItem('gcLastExport', JSON.stringify(x)); } catch (e) {}
          return x;
        });
      });
    }
    start.then(function (x) {
      ex = x;
      var poll = function (i) {
        msg.textContent = 'GoatCounter is preparing the file' + '.'.repeat(i % 4);
        return api('/export/' + ex.id + '/download', null, { raw: true }).then(function (res) {
          if (res.status === 202 && i < 60) return sleep(3000).then(function () { return poll(i + 1); });
          return res;
        });
      };
      return poll(0);
    }).then(function (res) {
      if (res.status === 400 || res.status === 404) {
        try { if (ls) ls.removeItem('gcLastExport'); } catch (e) {}
        throw new Error('That export expired. Press the button again for a fresh one.');
      }
      if (!res.ok) throw new Error('Download failed (' + res.status + ').');
      msg.textContent = 'Unpacking…';
      return res.arrayBuffer();
    }).then(function (buf) {
      return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).text()
        .catch(function () { return new TextDecoder().decode(buf); });
    }).then(function (text) {
      raw.csv = text;
      var rows = parseCSV(text), head = rows.shift() || [];
      var ix = function (n) { return head.findIndex(function (h) { return h.replace(/^\d+/, '') === n; }); };
      var I = { path: ix('Path'), event: ix('Event'), br: ix('Browser'), sys: ix('System'), ses: ix('Session'), ref: ix('Referrer'), size: ix('Screen size'), loc: ix('Location'), date: ix('Date') };
      raw.rows = rows.filter(function (r) { return r.length >= head.length; }).map(function (r) {
        return { path: r[I.path], event: r[I.event] === 'true', br: r[I.br], sys: r[I.sys], ses: r[I.ses], ref: r[I.ref], size: parseInt(r[I.size], 10) || 0, loc: r[I.loc], t: new Date(r[I.date]) };
      });
      msg.textContent = num(raw.rows.length) + ' pageviews loaded (export from ' + new Date(ex.t).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) + ').';
      $('raw-dl').hidden = false;
      btn.textContent = 'Reload the visit log';
      drawRaw();
    }).catch(function (e) {
      if (e.status === 401) { lock('That key did not work.'); return; }
      msg.textContent = e.status === 403 ? 'This key is missing the Export permission.' : e.message;
    }).then(function () { btn.disabled = false; });
  }

  var regionNames = (function () { try { return new Intl.DisplayNames(['en'], { type: 'region' }); } catch (e) { return null; } })();
  var US_STATES = { AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', PR: 'Puerto Rico', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming' };
  function where(loc) {
    if (!loc) return 'Unknown';
    var p = loc.split('-'), c = p[0], r = p[1], n = c;
    try { if (regionNames) n = regionNames.of(c); } catch (e) {}
    if (c === 'US' && r) return (US_STATES[r] || r) + ', US';
    return flag(c) + ' ' + n + (r ? ' (' + r + ')' : '');
  }
  function device(w) { return !w ? 'Unknown' : w <= 600 ? 'Phone' : w <= 1000 ? 'Tablet' : w <= 1920 ? 'Computer' : 'Large screen'; }

  function histo(node, buckets, unit) {
    clear(node);
    var max = Math.max.apply(null, buckets.map(function (b) { return b.v; }).concat([1]));
    var W = 520, H = 170, L = 4, B = 22, T = 16, bw = (W - L * 2) / buckets.length;
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': unit });
    svg.appendChild(el('line', { class: 'baseline', x1: L, x2: W - L, y1: H - B, y2: H - B }));
    buckets.forEach(function (b, i) {
      var h = (H - B - T) * b.v / max, x = L + i * bw + 3, y = H - B - h;
      var r = el('rect', { x: x, y: y, width: bw - 6, height: Math.max(0, h), rx: 3 });
      r.addEventListener('pointermove', function (e) { showTip(e, [el('div', { class: 'sub', text: b.k }), tipLine(num(b.v), unit)]); });
      r.addEventListener('pointerleave', hideTip);
      svg.appendChild(r);
      svg.appendChild(el('text', { x: x + (bw - 6) / 2, y: H - 6, 'text-anchor': 'middle', text: b.k }));
      if (b.v) svg.appendChild(el('text', { class: 'v', x: x + (bw - 6) / 2, y: y - 4, 'text-anchor': 'middle', text: num(b.v) }));
    });
    node.appendChild(svg);
  }

  function drawRaw() {
    var rg = currentRange(), f = rg.from, t = addDays(rg.to, 1);
    var rows = raw.rows.filter(function (r) { return r.t >= f && r.t < t && !r.event; }).sort(function (a, b) { return a.t - b.t; });
    $('raw').hidden = false;
    var ses = {};
    rows.forEach(function (r) { (ses[r.ses] = ses[r.ses] || []).push(r); });
    var S = Object.keys(ses).map(function (k) { return ses[k]; });
    var multi = S.filter(function (s) { return s.length > 1; });
    var dur = multi.map(function (s) { return (s[s.length - 1].t - s[0].t) / 1000; }).filter(function (x) { return x < 4 * 3600; }).sort(function (a, b) { return a - b; });
    var med = dur.length ? dur[Math.floor(dur.length / 2)] : 0;

    var tiles = clear($('raw-tiles'));
    tiles.appendChild(tile('Pageviews', num(rows.length), ['every page load']));
    tiles.appendChild(tile('Visits', num(S.length), ['one browser, one sitting']));
    tiles.appendChild(tile('Pages per visit', S.length ? (rows.length / S.length).toFixed(2) : '0', null));
    tiles.appendChild(tile('Looked at 2+ pages', S.length ? pctTxt(multi.length, S.length) : '0%', [num(multi.length) + ' visits']));
    tiles.appendChild(tile('Typical time on site', multi.length ? (med < 60 ? Math.round(med) + ' s' : Math.round(med / 60) + ' min') : '–', ['median, visits with 2+ pages']));

    var count = function (arr) {
      var m = {};
      arr.forEach(function (k) { m[k] = (m[k] || 0) + 1; });
      return Object.keys(m).map(function (k) { return { name: k, count: m[k] }; }).sort(function (a, b) { return b.count - a.count; });
    };
    barList($('raw-entries'), count(S.map(function (s) { return s[0].path; })).slice(0, 30), { total: S.length, emptyMsg: 'No visits in this range.' });
    var fl = [];
    S.forEach(function (s) { for (var i = 1; i < s.length; i++) if (s[i].path !== s[i - 1].path) fl.push(s[i - 1].path + '  →  ' + s[i].path); });
    barList($('raw-flows'), count(fl).slice(0, 30), { emptyMsg: 'No one moved between pages in this range.' });

    var dk = ['1', '2', '3', '4', '5', '6+'];
    histo($('raw-depth'), dk.map(function (k, i) { return { k: k, v: S.filter(function (s) { return i < 5 ? s.length === i + 1 : s.length >= 6; }).length }; }), 'visits');
    var wb = [[1, 400, '<400'], [400, 601, '400–600'], [601, 801, '601–800'], [801, 1001, '801–1000'], [1001, 1367, '1001–1366'], [1367, 1681, '1367–1680'], [1681, 1921, '1681–1920'], [1921, 1e9, '1920+']];
    histo($('raw-widths'), wb.map(function (w) { return { k: w[2], v: rows.filter(function (r) { return r.size && r.size >= w[0] && r.size < w[1]; }).length }; }), 'pageviews');

    var tb = clear(document.querySelector('#feed tbody'));
    var latest = rows.slice(-raw.feedN).reverse();
    if (!latest.length) tb.appendChild(el('tr', {}, [el('td', { colspan: 6, class: 'empty', text: 'No visits in this range.' })]));
    latest.forEach(function (r) {
      tb.appendChild(el('tr', {}, [
        el('td', { text: r.t.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) }),
        el('td', { text: r.path }),
        el('td', { text: where(r.loc) }),
        el('td', {}, [device(r.size), r.size ? el('span', { class: 'pg-path', text: r.size + ' px' }) : null]),
        el('td', {}, [r.br || '', el('span', { class: 'pg-path', text: r.sys || '' })]),
        el('td', { text: r.ref ? refName(r.ref) : 'direct' })
      ]));
    });
    $('feed-more').hidden = rows.length <= raw.feedN;
  }
  $('raw-btn').addEventListener('click', loadRaw);
  $('feed-more').addEventListener('click', function () { raw.feedN += 50; drawRaw(); });
  $('raw-dl').addEventListener('click', function () {
    if (!raw.csv) return;
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([raw.csv], { type: 'text/csv' }));
    a.download = 'goatcounter-' + creds.site + '-' + ymd(new Date()) + '.csv';
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  });

  /* ------------------------------------------------------------- controls */

  function markRange() {
    Array.prototype.forEach.call($('ranges').children, function (b) {
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', String(b.dataset.range === state.range));
    });
  }
  $('ranges').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-range]');
    if (!b) return;
    state.range = b.dataset.range;
    markRange();
    try { store('local').setItem('gcdash.range', state.range); } catch (err) {}
    load();
  });
  $('btn-custom').addEventListener('click', function () {
    var f = $('from').value, t = $('to').value;
    if (!f || !t) return setStatus('Pick both dates first.');
    if (f > t) { var x = f; f = t; t = x; }
    state.range = 'custom'; state.from = f; state.to = t;
    markRange();
    load();
  });
  $('btn-refresh').addEventListener('click', function () { load(true); });
  $('btn-lock').addEventListener('click', function () { clearCreds(); raw.rows = raw.csv = null; lock(); });

  // GoatCounter's count.js skips any browser with localStorage.skipgc = 't'.
  // Same origin as the site, so toggling it here covers every page.
  function paintSkip() {
    var on = false;
    try { on = localStorage.getItem('skipgc') === 't'; } catch (e) {}
    var b = $('btn-skip');
    b.setAttribute('aria-pressed', String(on));
    b.textContent = on ? '✓ Not counting my visits' : 'Stop counting my visits';
  }
  $('btn-skip').addEventListener('click', function () {
    try {
      if (localStorage.getItem('skipgc') === 't') localStorage.removeItem('skipgc');
      else localStorage.setItem('skipgc', 't');
    } catch (e) {}
    paintSkip();
  });

  /* ------------------------------------------------------------ lock flow */

  function lock(msg) {
    creds = null;
    $('dash').hidden = true;
    $('lock').hidden = false;
    $('lock-error').textContent = msg || '';
    $('lock-token').value = '';
    $('lock-token').focus();
  }

  function unlock() {
    $('lock').hidden = true;
    $('dash').hidden = false;
    $('gc-link').href = 'https://' + creds.site + '.goatcounter.com/';
    var today = ymd(new Date());
    $('to').value = today; $('to').max = today; $('from').max = today;
    $('from').value = ymd(addDays(new Date(), -29));
    try {
      var saved = localStorage.getItem('gcdash.range'); if (saved && saved !== 'custom') state.range = saved;
      var m = localStorage.getItem('gcdash.map'); if (m === 'us' || m === 'world') state.map = m;
    } catch (e) {}
    markRange();
    markMap();
    paintSkip();
    load();
  }

  $('lock-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var token = $('lock-token').value.trim();
    if (!token) { $('lock-error').textContent = 'Paste a key first.'; return; }
    creds = { site: app.dataset.site, token: token };
    $('lock-error').textContent = 'Checking…';
    api('/stats/total', { start: iso(startOfDay(new Date())) }, { fresh: true }).then(function () {
      saveCreds(creds, $('lock-remember').checked);
      $('lock-error').textContent = '';
      unlock();
    }).catch(function (err) {
      creds = null;
      $('lock-error').textContent = err.status === 401 || err.status === 403
        ? 'GoatCounter refused that key. Check it has the “Read statistics” permission.'
        : 'Could not reach GoatCounter (' + err.message + ').';
    });
  });

  creds = loadCreds();
  if (creds && creds.site && creds.token) unlock(); else lock();
})();
