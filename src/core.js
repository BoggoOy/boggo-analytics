/**
 * Boggo Analytics: sivulatausten lähetys selaimessa. Yksi lähde kahdelle käytölle:
 * - reunan skripti /_boggo/insights/script.js (scripts/build.mjs kääntää tästä dist/script.js:n)
 * - paketin kehitystila (lib/index.js), joka kirjoittaa konsoliin eikä lähetä mitään.
 *
 * Tietosuoja (portaalin docs/analytiikka-tagi-suunnitelma.md luku 3): ei evästeitä, ei localStoragea, ei sivun sisältöä eikä
 * sormenjälkitekniikoita. Kyselyosasta vain utm_source, utm_medium ja utm_campaign. Do Not Track ja Global Privacy Control estävät
 * lähetyksen kokonaan.
 *
 * Kirjoitustapa: käännös poistaa vain kommentit ja tyhjän, joten jokainen lause päättyy puolipisteeseen tai aaltosulkeeseen,
 * merkkijonot ovat lainausmerkeissä ilman kenoviivaa, eikä koodissa ole kahta kauttaviivaa peräkkäin. Nimet ovat lyhyitä, koska
 * skriptin pitää olla alle 1,5 kt myös pakkaamattomana:
 *   w window, d document, c asetukset { mode, auto, v }, l location, o sivuston isäntä, dev kehitystila, off Do Not Track tai GPC,
 *   b beforeSend, z viimeksi lähetetty (polku ja malli), f ensimmäinen lähetys (viittaaja vain silloin), Q komentojono window.biq,
 *   cut katkaisu, send lähetys, cmd komento, page sivunvaihto.
 */
export function start(w, d, c) {
  if (w.__boggoBI) return;
  w.__boggoBI = 1;
  var n = w.navigator, l = w.location, o = l.hostname, b, z, f = 1, Q = w.biq || [], i;
  var dev = c.mode == "development" || (c.mode != "production" && /^(localhost|127\.0\.0\.1|\[::1\])$|\.localhost$/.test(o));
  var off = n.globalPrivacyControl === true || n.doNotTrack == "1" || w.doNotTrack == "1";
  var cut = (x, m) => (x ? String(x).slice(0, m) : "");
  var send = (a) => {
    var p = cut(a.p || l.pathname, 200), t = cut(a.d, 200), e = { p: p, v: c.v }, q = new URLSearchParams(l.search), k, x;
    if (p + " " + t == z) return;
    z = p + " " + t;
    if (t) e.d = t;
    if (f) {
      f = 0;
      try {
        x = new URL(d.referrer).hostname;
        if (x && x != o) e.r = x;
      } catch (_) {}
    }
    for (k = 0; k < 3; k++) {
      x = cut(q.get("utm_" + ["source", "medium", "campaign"][k]), 100);
      if (x) e["u" + "smc"[k]] = x;
    }
    if (b) {
      try {
        e = b(e);
      } catch (_) {
        e = null;
      }
    }
    if (!e || off || dev) {
      if (dev) w.console.log("[Boggo Analytics] kehitystila, ei lähetetä", e, off ? "(Do Not Track / GPC)" : "");
      return;
    }
    try {
      w.fetch("/_boggo/insights/view", { method: "POST", body: JSON.stringify(e), keepalive: true, credentials: "omit" }).catch(() => {});
    } catch (_) {}
  };
  var cmd = (a) => {
    if (a[0] == "beforeSend") b = a[1];
    if (a[0] == "pageview") send(a[1] || {});
  };
  w.bi = (...a) => cmd(a);
  for (i = 0; i < Q.length; i++) cmd(Q[i]);
  if (c.auto) {
    var h = w.history, page = () => send({});
    ["pushState", "replaceState"].forEach((k) => {
      var g = h[k];
      h[k] = function () {
        var r = g.apply(this, arguments);
        page();
        return r;
      };
    });
    w.addEventListener("popstate", page);
    page();
  }
}
