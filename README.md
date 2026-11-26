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

## Mitä lähetetään

`POST /_boggo/insights/view` (`text/plain`, JSON, ei evästeitä, `credentials: "omit"`):

| Kenttä | Sisältö |
|---|---|
| `p` | polku ilman kyselyosaa ja ankkuria (enintään 200 merkkiä) |
| `d` | reitin malli, esim. `/blog/:slug` tai `/docs/:osat*` (Next.js) |
| `r` | viittaajan isäntänimi, vain ensimmäisellä sivulla eikä omaa sivustoa |
| `us`, `um`, `uc` | `utm_source`, `utm_medium`, `utm_campaign` (enintään 100 merkkiä) |
| `v` | skriptin versio |

Tyhjät kentät jätetään pois. Ei aikaleimaa, näytön kokoa, kieltä, evästeitä eikä selaimen tallennustilaa. Selaimen Do Not Track ja
Global Privacy Control estävät lähetyksen kokonaan. Kehityksessä (`NODE_ENV=development` tai localhost) tapahtumat vain konsoliin.

## beforeSend

```tsx
<Analytics beforeSend={(e) => (e.p.startsWith("/admin") ? null : e)} />
```

Ilman pakettia: `window.bi = window.bi || function () { (window.biq = window.biq || []).push(arguments); }; bi("beforeSend", fn);` ennen skriptiä.

## Kehitys

`npm test` kääntää `dist/script.js`:n (`src/core.js`, alle 1,5 kt, SHA-256 `dist/script.js.sha256`) ja ajaa testit ilman verkkoa.
Ei riippuvuuksia; React ja Next.js ovat valinnaisia vertaisriippuvuuksia.

## English

Cookieless page views for sites on Boggo Cloud. Same-origin script, no cookies or storage, honours Do Not Track and Global Privacy
Control, logs to the console in development. `import { Analytics } from "@boggo/analytics/next"` and render `<Analytics />` in the root layout.

MIT © Boggo Oy
