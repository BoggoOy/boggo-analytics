import "./setup.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { computeRoute } from "../lib/route.js";

test("kaksoispistemuoto, ei hakasulkuja", () => {
  assert.equal(computeRoute("/blog/hei-maailma", { slug: "hei-maailma" }), "/blog/:slug");
  assert.equal(computeRoute("/kauppa/kengat/123", { kategoria: "kengat", id: "123" }), "/kauppa/:kategoria/:id");
});

test("catch-all ja valinnainen catch-all", () => {
  assert.equal(computeRoute("/docs/aloitus/asennus", { osat: ["aloitus", "asennus"] }), "/docs/:osat*");
  assert.equal(computeRoute("/docs", { osat: [] }), "/docs");
  assert.equal(computeRoute("/fi/docs/a/b", { kieli: "fi", osat: ["a", "b"] }), "/:kieli/docs/:osat*");
});

test("staattinen osa samalla arvolla ei sekoitu", () => {
  assert.equal(computeRoute("/kayttaja/kayttaja", { id: "kayttaja" }), "/kayttaja/:id");
  assert.equal(computeRoute("/boggo/boggo", { org: "boggo", repo: "boggo" }), "/:org/:repo");
});

test("osittainen osuma ei kelpaa, koodattu arvo kelpaa", () => {
  assert.equal(computeRoute("/blog/hei-maailma", { slug: "hei" }), "/blog/hei-maailma");
  assert.equal(computeRoute("/haku/%C3%A4%C3%A4kk%C3%B6set", { sana: "ääkköset" }), "/haku/:sana");
  assert.equal(computeRoute("/haku/a.b", { sana: "a.b" }), "/haku/:sana");
  assert.equal(computeRoute("/haku/axb", { sana: "a.b" }), "/haku/axb");
});

test("ilman parametreja polku sellaisenaan, ilman polkua null", () => {
  assert.equal(computeRoute("/tietoa", {}), "/tietoa");
  assert.equal(computeRoute("/tietoa", null), "/tietoa");
  assert.equal(computeRoute(null, { a: "b" }), null);
});
