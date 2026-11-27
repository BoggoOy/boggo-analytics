import "./setup.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { beforeEach, test } from "node:test";
import vm from "node:vm";
import { browser } from "./browser.mjs";
import { runEffects } from "./fakes/react.mjs";
import { state } from "./fakes/next-navigation.mjs";
// Dynaamisesti, jotta setup.mjs:n ohjaus (react, next/navigation) on voimassa ennen tuontien ratkaisua.
const { inject, pageview, VERSION } = await import("../lib/index.js");
const { Analytics: ReactAnalytics } = await import("../lib/react.js");
const { Analytics: NextAnalytics } = await import("../lib/next.js");
const SCRIPT = readFileSync(new URL("../dist/script.js", import.meta.url), "utf8");

let b;
beforeEach(() => {
  b = browser();
  globalThis.window = b.w;
  globalThis.document = b.w.document;
  process.env.NODE_ENV = "production";
});

test("versio sama kuin package.jsonissa", () => {
  assert.equal(VERSION, JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).version);
});

test("palvelimella (ei windowia) ei tee mitään", () => {
  delete globalThis.window;
  delete globalThis.document;
  assert.doesNotThrow(() => inject());
  assert.doesNotThrow(() => pageview({ path: "/" }));
});

test("tuotanto: lisää sivuston oman skriptin kerran, jono säilyttää järjestyksen", () => {
  const before = (e) => e;
  inject({ beforeSend: before, disableAutoTrack: true });
  pageview({ path: "/blog/hei", route: "/blog/:slug" });
  assert.equal(b.head.children.length, 1);
  const [s] = b.head.children;
  assert.equal(s.src, "/_boggo/insights/script.js");
  assert.equal(s.defer, true);
  assert.equal(s.dataset.auto, "0");
  assert.deepEqual(b.w.biq.map((a) => a[0]), ["beforeSend", "pageview"]);
  assert.deepEqual(b.w.biq[1][1], { p: "/blog/hei", d: "/blog/:slug" });
  b.w.document.scripts = [s];
  inject();
  assert.equal(b.head.children.length, 1);
  assert.equal(b.sent.length, 0, "paketti ei lähetä itse, vain skripti");
});

test("kehitys (NODE_ENV=development): ei skriptiä eikä lähetystä, tapahtuma konsoliin", () => {
  process.env.NODE_ENV = "development";
  inject();
  assert.equal(b.head.children.length, 0);
  assert.equal(b.sent.length, 0);
  assert.equal(b.logs.length, 1);
  assert.deepEqual(b.logs[0][1], { p: "/", v: VERSION });
});

test("mode=development voittaa NODE_ENV:n, mode=production samoin", () => {
  inject({ mode: "development" });
  assert.equal(b.head.children.length, 0);
  b = browser();
  globalThis.window = b.w;
  globalThis.document = b.w.document;
  process.env.NODE_ENV = "development";
  inject({ mode: "production" });
  assert.equal(b.head.children.length, 1);
});

test("React ilman reittiä: skripti seuraa sivunvaihtoja itse", () => {
  assert.equal(ReactAnalytics({}), null);
  runEffects();
  assert.equal(b.head.children[0].dataset.auto, undefined);
  assert.equal(b.w.biq, undefined);
});

test("Next.js: polku ja reitin malli usePathnamesta ja useParamsista", () => {
  state.pathname = "/blog/hei-maailma";
  state.params = { slug: "hei-maailma" };
  const el = NextAnalytics({});
  assert.equal(el.type, ReactAnalytics);
  assert.equal(el.props.path, "/blog/hei-maailma");
  assert.equal(el.props.route, "/blog/:slug");
  ReactAnalytics(el.props);
  runEffects();
  assert.equal(b.head.children[0].dataset.auto, "0");
  assert.deepEqual(Array.from(b.w.biq.at(-1)), ["pageview", { p: "/blog/hei-maailma", d: "/blog/:slug" }]);
});

test("Next.js kehityksessä: konsoliin reitin mallin kanssa", () => {
  process.env.NODE_ENV = "development";
  state.pathname = "/docs/a/b";
  state.params = { osat: ["a", "b"] };
  const el = NextAnalytics({});
  ReactAnalytics(el.props);
  runEffects();
  assert.equal(b.sent.length, 0);
  assert.deepEqual(b.logs.at(-1)[1], { p: "/docs/a/b", d: "/docs/:osat*", v: VERSION });
});

test("mode=production välittyy skriptille (data-mode), auto ei aseta mitään", () => {
  inject({ mode: "production" });
  assert.equal(b.head.children[0].dataset.mode, "production");
  b = browser();
  globalThis.window = b.w;
  globalThis.document = b.w.document;
  inject();
  assert.equal(b.head.children[0].dataset.mode, undefined);
});

test("mode=production localhostissa: skripti lähettää eikä mene kehitystilaan", () => {
  b = browser({ url: "http://localhost:3000/" });
  globalThis.window = b.w;
  globalThis.document = b.w.document;
  inject({ mode: "production" });
  const tag = b.head.children[0];
  b.w.document.currentScript = tag;
  vm.runInNewContext(SCRIPT, b.w);
  assert.equal(b.sent.length, 1);
  assert.equal(b.logs.length, 0);
});

test("käsin lisätty skripti ja Next.js-komponentti: jokainen sivu lasketaan kerran", () => {
  b = browser({ url: "https://kauppa.boggo.app/blog/hei" });
  globalThis.window = b.w;
  globalThis.document = b.w.document;
  b.w.document.scripts = [b.tag];
  vm.runInNewContext(SCRIPT, b.w); // käsin lisätty <script>, oma seuranta päällä
  state.pathname = "/blog/hei";
  state.params = { slug: "hei" };
  let el = NextAnalytics({});
  ReactAnalytics(el.props);
  runEffects();
  assert.equal(b.tag.dataset.auto, "0", "komponentti ottaa sivunvaihdot itselleen");
  assert.equal(b.head.children.length, 0, "toista skriptiä ei lisätä");
  b.navigate("/blog/toka"); // Next.js kutsuu pushStatea, sitten komponentti renderöityy uudella polulla
  state.pathname = "/blog/toka";
  state.params = { slug: "toka" };
  el = NextAnalytics({});
  ReactAnalytics(el.props);
  runEffects();
  assert.deepEqual(b.sent.map((s) => s.body), [
    { p: "/blog/hei", v: VERSION },
    { p: "/blog/toka", d: "/blog/:slug", v: VERSION },
  ]);
});
