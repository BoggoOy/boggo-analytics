/**
 * @boggo/analytics: kävijämäärät Boggo Cloudin sivustolle ilman evästeitä.
 * inject() lisää sivulle sivuston oman skriptin /_boggo/insights/script.js (reuna palvelee sen), ja pageview() kertoo sivunvaihdon,
 * kun kehys tuntee reitin (React- ja Next.js-komponentit). Kehityksessä mitään ei lähetetä: tapahtumat kirjoitetaan konsoliin.
 */
import { start } from "../src/core.js";

export { computeRoute } from "./route.js";

export const VERSION = "0.1.0";
export const SCRIPT_SRC = "/_boggo/insights/script.js";

const inBrowser = () => typeof window !== "undefined" && typeof document !== "undefined";

/** "development", jos tila on annettu niin tai NODE_ENV on development (kääntäjä korvaa process.env.NODE_ENV:n), muuten "production". */
function resolveMode(mode) {
  if (mode === "development" || mode === "production") return mode;
  try {
    if (process.env.NODE_ENV === "development") return "development";
  } catch {
    // Ei process-oliota selaimessa ilman kääntäjää.
  }
  return "production";
}

/** Komentojono ennen kuin skripti on latautunut (skripti käsittelee jonon window.biq järjestyksessä). */
function queue() {
  window.bi =
    window.bi ||
    function () {
      (window.biq = window.biq || []).push(arguments);
    };
  return window.bi;
}

/**
 * Ottaa analytiikan käyttöön sivulla. Kutsu kerran; toinen kutsu ei lisää skriptiä uudelleen.
 * options: mode ("auto" | "development" | "production"; production välittyy skriptille data-mode-attribuuttina ja lähettää myös
 * localhostissa), beforeSend(e) → e tai null, disableAutoTrack (sivunvaihdot pageview()llä, myös jo sivulla olevan tagin osalta),
 * scriptSrc (oletus /_boggo/insights/script.js).
 */
export function inject(options = {}) {
  if (!inBrowser()) return;
  const bi = queue();
  if (typeof options.beforeSend === "function") bi("beforeSend", options.beforeSend);
  if (resolveMode(options.mode) === "development") {
    start(window, document, { mode: "development", auto: options.disableAutoTrack ? "0" : "1" }, VERSION);
    return;
  }
  const src = options.scriptSrc || SCRIPT_SRC;
  const existing = Array.from(document.scripts || []).find((s) => s.getAttribute("src") === src);
  // Sivulla jo oleva (esim. käsin lisätty) tagi: skripti lukee data-auton joka sivunvaihdossa, joten "0" lopettaa sen oman
  // seurannan ja sivunvaihdot tulevat vain pageview()stä. Muuten sama sivu laskettaisiin kahdesti.
  const script = existing || document.createElement("script");
  if (options.disableAutoTrack) script.dataset.auto = "0";
  if (options.mode === "production") script.dataset.mode = "production";
  if (existing) return;
  script.src = src;
  script.defer = true;
  (document.head || document.documentElement).appendChild(script);
}

/** Kertoo sivunvaihdon: path (oletus nykyinen polku) ja route (reitin malli, esim. /blog/:slug). Skripti poistaa kyselyosan ja ankkurin. */
export function pageview({ path, route } = {}) {
  if (!inBrowser()) return;
  queue()("pageview", { p: path || undefined, d: route || undefined });
}

/** Vaihtaa beforeSend-funktion (esim. Reactin propsin muuttuessa). */
export function setBeforeSend(beforeSend) {
  if (!inBrowser() || typeof beforeSend !== "function") return;
  queue()("beforeSend", beforeSend);
}
