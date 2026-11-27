/**
 * Jokaisen testitiedoston alussa: verkko kielletty ja react sekä next/navigation ohjattu testiversioihin (paketissa ei ole riippuvuuksia).
 */
import * as nodeModule from "node:module";

if (typeof nodeModule.registerHooks !== "function")
  throw new Error(`Testit vaativat Node 22.15+ (module.registerHooks), nyt ${process.version}. Ks. .nvmrc.`);
const { registerHooks } = nodeModule;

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
