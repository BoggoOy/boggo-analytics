# @boggo/analytics

Kävijämäärät Boggo Cloudin sivustolle ilman evästeitä. Skripti ladataan sivuston omasta osoitteesta (`/_boggo/insights/script.js`),
joten tiukka CSP (`script-src 'self'`) ei estä sitä, eikä mitään lähetetä kolmannelle osapuolelle.

## Asennus

Next.js (App Router), juuren layout:

```tsx
import { Analytics } from "@boggo/analytics/next";

export default function RootLayout({ children }) {
  return (
    <html lang="fi">
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
```

React: `import { Analytics } from "@boggo/analytics/react"`. Muut (Vite, Astro, Nuxt, SvelteKit): `import { inject } from "@boggo/analytics"; inject();`
tai ilman pakettia:

```html
<script defer src="/_boggo/insights/script.js"></script>
```

Käytä yhtä tapaa: älä lisää sekä käsin kirjoitettua `<script>`-tagia että `<Analytics />`-komponenttia. Jos molemmat ovat sivulla,
komponentti asettaa tagiin `data-auto="0"` ja lähettää sivunvaihdot itse, jotta samaa sivua ei lasketa kahdesti. Skripti voi silti
ehtiä lähettää ensimmäisen sivun ilman reitin mallia, ja tunnistus edellyttää, että tagin `src` on täsmälleen `/_boggo/insights/script.js`.

Skripti seuraa sivunvaihtoja History API:n kautta (`pushState`, `replaceState`, `popstate`). Hash-reititys (`/#/sivu`) ei näy
sivunvaihtona, koska polku ei muutu: käytä reitittimen history-tilaa tai kutsu `pageview({ path })` itse.

## Mitä lähetetään

`POST /_boggo/insights/view` (`text/plain`, JSON, ei evästeitä, `credentials: "omit"`):

| Kenttä | Sisältö |
|---|---|
| `p` | polku ilman kyselyosaa ja ankkuria (enintään 200 merkkiä) |
| `d` | reitin malli, esim. `/blog/:slug` tai `/docs/:osat*` (Next.js) |
| `r` | viittaajan isäntänimi, vain ensimmäisellä sivulla eikä omaa sivustoa (`www.`-alkuinen lasketaan omaksi) |
| `us`, `um`, `uc` | `utm_source`, `utm_medium`, `utm_campaign` (enintään 100 merkkiä) |
| `v` | skriptin versio |

Kyselyosa ja ankkuri poistetaan aina kentistä `p` ja `d`, myös kun ne annetaan `pageview()`lle. Tyhjät kentät jätetään pois.
Ei aikaleimaa, näytön kokoa, kieltä, evästeitä eikä selaimen tallennustilaa. Selaimen Do Not Track ja Global Privacy Control estävät lähetyksen kokonaan. Kehityksessä (`NODE_ENV=development` tai localhost) tapahtumat vain konsoliin;
`mode: "production"` (tai `data-mode="production"` tagissa) lähettää myös localhostissa.

## beforeSend

```tsx
<Analytics beforeSend={(e) => (e.p.startsWith("/admin") ? null : e)} />
```

Ilman pakettia: `window.bi = window.bi || function () { (window.biq = window.biq || []).push(arguments); }; bi("beforeSend", fn);` ennen skriptiä.

## Kehitys

Versio 0.1.1. Muista järjestys: **`npm run build` ennen `npm test`**.

`npm run build` kääntää `dist/script.js`:n (`src/core.js`, SHA-256 `dist/script.js.sha256`) ja ottaa version `package.json`:sta.
`npm test` ajaa testit ilman verkkoa eikä käännä itse: se kaatuu, jos commitoitu `dist/` ei vastaa lähdettä, joten aja
`npm run build` ja commitoi `dist/` aina kun muutat `src/core.js`:ää tai versiota. CI tarkistaa saman
(`npm run build && git diff --exit-code dist/`).

Koon raja: skriptin pitää olla alle 1 536 t sekä sellaisenaan että pakattuna, muuten käännös kaatuu. Nyt se on noin 1 500 t
(gzip noin 970 t), joten varaa on vain muutama kymmenen tavua: jokainen lisäys `src/core.js`:ään pitää mitata.

Testit vaativat Node 22.15+ (`module.registerHooks`, ks. `.nvmrc`). Paketti itse toimii Node 18:sta alkaen. Ei riippuvuuksia;
React ja Next.js ovat valinnaisia vertaisriippuvuuksia.

## English

Cookieless page views for sites on Boggo Cloud. Same-origin script, no cookies or storage, honours Do Not Track and Global Privacy
Control, logs to the console in development. Query strings and fragments are always stripped. History API navigation only (no hash
routing); use either the script tag or `<Analytics />`, not both. Tests need Node 22.15+.
`import { Analytics } from "@boggo/analytics/next"` and render `<Analytics />` in the root layout.

MIT © Boggo Oy
