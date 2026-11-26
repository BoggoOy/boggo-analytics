/**
 * Jokaisen testitiedoston alussa: verkko kielletty ja react sekä next/navigation ohjattu testiversioihin (paketissa ei ole riippuvuuksia).
 */
import { registerHooks } from "node:module";

const fakes = {
  react: new URL("./fakes/react.mjs", import.meta.url).href,
  "next/navigation": new URL("./fakes/next-navigation.mjs", import.meta.url).href,
};
registerHooks({
  resolve(specifier, context, next) {
    if (fakes[specifier]) return { url: fakes[specifier], shortCircuit: true };
    return next(specifier, context);
  },
});

const denied = () => {
  throw new Error("Testit eivät saa ottaa verkkoyhteyttä");
};
globalThis.fetch = denied;
