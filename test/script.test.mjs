import "./setup.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import { gzipSync } from "node:zlib";
import { build, LIMIT_BYTES } from "../scripts/build.mjs";
import { browser } from "./browser.mjs";

const { script, sha256, version } = build();

/** Ajaa käännetyn skriptin kuten selain: globaalit ovat window-olion kentät. */
function run(opts) {
  const b = browser(opts);
  vm.runInNewContext(script, b.w);
  return b;
}

test("koko alle 1,5 kt sellaisenaan ja pakattuna, tarkistussumma vastaa tiedostoa", () => {
  assert.ok(Buffer.byteLength(script) < LIMIT_BYTES, `${Buffer.byteLength(script)} t`);
  assert.ok(gzipSync(script).length < LIMIT_BYTES);
  assert.equal(readFileSync(new URL("../dist/script.js", import.meta.url), "utf8"), script);
  assert.equal(readFileSync(new URL("../dist/script.js.sha256", import.meta.url), "utf8"), `${sha256}  script.js\n`);
});

test("ei evästeitä, tallennusta, evalia eikä sivun sisältöä", () => {
  for (const banned of ["cookie", "localStorage", "sessionStorage", "indexedDB", "eval(", "Function(", "innerHTML", "canvas", "screen.", "querySelector", "sendBeacon"])
    assert.ok(!script.includes(banned), banned);
});

test("ensimmäinen lataus: polku ilman kyselyosaa, utm-kentät, viittaajan isäntä ja versio", () => {
  const b = run({ url: "https://kauppa.boggo.app/tuotteet?email=a@b.fi&utm_source=uutiskirje&utm_medium=email&utm_campaign=joulu#x", referrer: "https://www.google.com/search?q=salainen" });
  assert.equal(b.sent.length, 1);
  const [{ to, init, body }] = b.sent;
  assert.equal(to, "/_boggo/insights/view");
  assert.equal(init.method, "POST");
  assert.equal(init.credentials, "omit");
  assert.equal(init.keepalive, true);
  assert.equal(init.headers, undefined, "merkkijonorunko = text/plain, ei esikyselyä");
  assert.deepEqual(body, { p: "/tuotteet", r: "www.google.com", us: "uutiskirje", um: "email", uc: "joulu", v: version });
  assert.ok(!JSON.stringify(body).includes("salainen") && !JSON.stringify(body).includes("a@b.fi"));
});

test("oma sivusto viittaajana ja tyhjät kentät jäävät pois", () => {
  const b = run({ referrer: "https://kauppa.boggo.app/edellinen" });
  assert.deepEqual(b.sent[0].body, { p: "/", v: version });
});

test("sivunvaihdot: pushState ja popstate lähettävät, saman polun replaceState ei; viittaaja vain ensimmäisellä", () => {
  const b = run({ referrer: "https://duckduckgo.com/" });
  b.navigate("/blogi/eka");
  b.replace("/blogi/eka?sivu=2");
  b.navigate("/blogi/toka");
  b.back("/blogi/eka");
  assert.deepEqual(b.sent.map((s) => s.body.p), ["/", "/blogi/eka", "/blogi/toka", "/blogi/eka"]);
  assert.equal(b.sent[0].body.r, "duckduckgo.com");
  assert.ok(b.sent.slice(1).every((s) => !("r" in s.body)));
});

test("Do Not Track ja Global Privacy Control: ei lähetetä mitään", () => {
  assert.equal(run({ navigator: { doNotTrack: "1" } }).sent.length, 0);
  assert.equal(run({ doNotTrack: "1" }).sent.length, 0);
  assert.equal(run({ navigator: { globalPrivacyControl: true } }).sent.length, 0);
  assert.equal(run({ navigator: { doNotTrack: "0", globalPrivacyControl: false } }).sent.length, 1);
});

test("kehitys: localhost, *.localhost ja data-mode=development vain konsoliin", () => {
  for (const opts of [{ url: "http://localhost:3000/" }, { url: "http://127.0.0.1:5173/a" }, { url: "http://kauppa.localhost/" }, { dataset: { mode: "development" } }]) {
    const b = run(opts);
    assert.equal(b.sent.length, 0, JSON.stringify(opts));
    assert.equal(b.logs.length, 1);
    assert.match(b.logs[0][0], /kehitystila/);
  }
  assert.equal(run({ url: "http://localhost:3000/", dataset: { mode: "production" } }).sent.length, 1);
});

test("data-auto=0: jonon beforeSend ja pageview reitin mallilla, ei omaa seurantaa", () => {
  const b = browser({ url: "https://kauppa.boggo.app/blog/hei", dataset: { auto: "0" } });
  b.w.biq = [["beforeSend", (e) => ({ ...e, p: e.p.toUpperCase() })], ["pageview", { p: "/blog/hei", d: "/blog/:slug" }]];
  vm.runInNewContext(script, b.w);
  b.navigate("/muu");
  assert.deepEqual(b.sent.map((s) => s.body), [{ p: "/BLOG/HEI", d: "/blog/:slug", v: version }]);
  b.w.bi("pageview", { p: "/muu", d: "/muu" });
  b.w.bi("pageview", { p: "/muu", d: "/muu" });
  assert.equal(b.sent.length, 2, "sama sivu peräkkäin lähetetään kerran");
});

test("beforeSend: null tai virhe pudottaa tapahtuman", () => {
  const b = browser({ dataset: { auto: "0" } });
  b.w.biq = [["beforeSend", (e) => (e.p.startsWith("/admin") ? null : e)]];
  vm.runInNewContext(script, b.w);
  b.w.bi("pageview", { p: "/admin/x" });
  b.w.bi("pageview", { p: "/ok" });
  b.w.bi("beforeSend", () => {
    throw new Error("x");
  });
  b.w.bi("pageview", { p: "/kaatuu" });
  assert.deepEqual(b.sent.map((s) => s.body.p), ["/ok"]);
});

test("pitkät arvot katkaistaan (polku 200, utm 100)", () => {
  const b = run({ url: `https://kauppa.boggo.app/${"a".repeat(300)}?utm_source=${"b".repeat(150)}` });
  assert.equal(b.sent[0].body.p.length, 200);
  assert.equal(b.sent[0].body.us.length, 100);
});

test("skripti latautuu kerran, vaikka se olisi sivulla kahdesti", () => {
  const b = browser();
  vm.runInNewContext(script, b.w);
  vm.runInNewContext(script, b.w);
  b.navigate("/x");
  assert.equal(b.sent.length, 2);
});

test("verkkovirhe ei kaada sivua", () => {
  const b = browser();
  b.w.fetch = () => {
    throw new Error("offline");
  };
  assert.doesNotThrow(() => vm.runInNewContext(script, b.w));
});
