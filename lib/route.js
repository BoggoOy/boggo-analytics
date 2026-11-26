/**
 * Reitin malli kaksoispistemuodossa polusta ja parametreista (Next.js App Router: usePathname ja useParams):
 * /blog/hei-maailma + { slug: "hei-maailma" } → /blog/:slug, catch-all /docs/a/b + { osat: ["a", "b"] } → /docs/:osat*.
 * Parametrit käsitellään viimeisestä ensimmäiseen ja kukin korvaa viimeisen osuman edellisen vasemmalta puolelta, joten staattinen
 * osa, jolla on sama arvo (/kayttaja/kayttaja), ei sekoitu dynaamiseen. Arvo kelpaa sellaisenaan tai URL-koodattuna.
 * Palauttaa polun sellaisenaan, jos parametreja ei ole, ja null, jos polkua ei ole.
 */
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const encodePath = (s) => s.split("/").map(encodeURIComponent).join("/");

export function computeRoute(pathname, params) {
  if (!pathname) return null;
  if (!params || typeof params !== "object") return pathname;
  let route = pathname;
  let end = route.length;
  const entries = Object.entries(params).filter(([, v]) => (Array.isArray(v) ? v.length > 0 : v !== undefined && v !== null && v !== ""));
  for (const [key, value] of entries.reverse()) {
    const many = Array.isArray(value);
    const text = many ? value.map(String).join("/") : String(value);
    const token = `/:${key}${many ? "*" : ""}`;
    let best = -1;
    let bestLength = 0;
    for (const form of new Set([text, encodePath(text)])) {
      const re = new RegExp(`/${escape(form)}(?=/|$)`, "g");
      for (let m = re.exec(route); m; m = re.exec(route)) {
        if (m.index + m[0].length <= end && m.index > best) {
          best = m.index;
          bestLength = m[0].length;
        }
        re.lastIndex = m.index + 1;
      }
    }
    if (best < 0) continue;
    route = route.slice(0, best) + token + route.slice(best + bestLength);
    end = best;
  }
  return route;
}
