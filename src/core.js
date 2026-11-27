/**
 * Boggo Analytics: sivulatausten lähetys selaimessa. Yksi lähde kahdelle käytölle:
 * - reunan skripti /_boggo/insights/script.js (scripts/build.mjs kääntää tästä dist/script.js:n)
 * - paketin kehitystila (lib/index.js), joka kirjoittaa konsoliin eikä lähetä mitään.
 *
 * Tietosuoja (portaalin docs/analytiikka-tagi-suunnitelma.md luku 3): ei evästeitä, ei localStoragea, ei sivun sisältöä eikä
 * sormenjälkitekniikoita. Polusta ja reitin mallista poistetaan aina kyselyosa ja ankkuri, myös kun ne on annettu pageview()lle.
 * Kyselyosasta vain utm_source, utm_medium ja utm_campaign. Do Not Track ja Global Privacy Control estävät lähetyksen kokonaan.
 *
 * Asetukset c ovat skriptitagin dataset (data-mode, data-auto) ja luetaan joka sivunvaihdossa: kun <Analytics /> asettaa
 * data-auto="0" jo sivulla olevaan tagiin, skriptin oma History API -seuranta lakkaa ja komponentti lähettää sivunvaihdot.
 * Peräkkäinen sama polku lähetetään kerran, joten ensimmäinen sivu ei tuplaannu, vaikka skripti ehtisi lähettää sen ensin.
 *
 * Kirjoitustapa: käännös poistaa vain kommentit ja tyhjän, joten jokainen lause päättyy puolipisteeseen tai aaltosulkeeseen,
 * merkkijonot ovat lainausmerkeissä ilman kenoviivaa, eikä koodissa ole kahta kauttaviivaa peräkkäin. Nimet ovat lyhyitä, koska
 * skriptin pitää olla alle 1,5 kt myös pakkaamattomana:
 *   w window, d document, c asetukset { mode, auto }, v versio, l location, o sivuston isäntä, dev kehitystila, off Do Not Track
 *   tai GPC, b beforeSend, z viimeksi lähetetty polku, f ensimmäinen lähetys (viittaaja vain silloin), cut katkaisu, P polku tai
 *   malli ilman kyselyosaa ja ankkuria, W isäntä ilman www-alkua, send lähetys, cmd komento, page sivunvaihto.
 */
export function start(w, d, c, v) {
  if (w.__boggoBI) return;
  w.__boggoBI = 1;
  var n = w.navigator, l = w.location, W = (h) => h.replace(/^www\./, ""), o = W(l.hostname), b, z, f = 1;
  var dev = c.mode == "development" || (c.mode != "production" && /^(localhost|127\.0\.0\.1|\[::1\])$|\.localhost$/.test(o));
  var off = n.globalPrivacyControl === true || n.doNotTrack == "1" || w.doNotTrack == "1";
  var cut = (x, m) => (x ? String(x).slice(0, m) : "");
  var P = (x) => cut(x, 200).split(/[?#]/)[0];
  var send = (a) => {
    var p = P(a.p) || P(l.pathname), t = P(a.d), e = { p, v }, q = new URLSearchParams(l.search), k, x;
    if (p == z) return;
    z = p;
    if (t) e.d = t;
    if (f) {
      f = 0;
      try {
        x = new URL(d.referrer).hostname;
        if (x && W(x) != o) e.r = x;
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
  (w.biq || []).forEach(cmd);
  if (c.auto != "0") {
    var h = w.history, page = () => c.auto != "0" && send({});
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
