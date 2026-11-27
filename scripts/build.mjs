/**
 * Kääntää reunan skriptin: src/core.js → dist/script.js (+ dist/script.js.sha256). Ei riippuvuuksia eikä verkkoa.
 * Pienennys on tarkoituksella yksinkertainen ja varma: kommentit ja tyhjä pois, merkkijonot koskematta (src/core.js:n kirjoitustapa).
 * Raja: alle 1,5 kt sekä sellaisenaan että pakattuna (gzip). Ylitys kaataa käännöksen.
 */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { gzipSync } from "node:zlib";

export const LIMIT_BYTES = 1536;

const root = new URL("../", import.meta.url);
const { version } = JSON.parse(readFileSync(new URL("package.json", root), "utf8"));

/** Pienentää koodin: lohkokommentit, kokonaiset kommenttirivit ja tyhjä pois; merkkijonojen sisältö säilyy. */
export function minify(source) {
  const noBlocks = source.replace(/\/\*[\s\S]*?\*\//g, "");
  const lines = noBlocks
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("//"));
  // Merkkijonot (vain lainausmerkit, ei kenoviivaa) erotetaan, ja vain niiden välistä tyhjää tiivistetään.
  return lines
    .join("\n")
    .split(/("[^"\n]*")/)
    .map((part, i) =>
      i % 2 === 1
        ? part
        : part
            .replace(/\s+/g, " ")
            .replace(/ ?([{}()[\];,=:+<>!|&?.]) ?/g, "$1"),
    )
    .join("");
}

/** Kääntää muistiin kirjoittamatta mitään (testit vertaavat tätä commitoituun dist/script.js:ään). */
export function compile() {
  const core = readFileSync(new URL("src/core.js", root), "utf8");
  if (/\/\/[^\n]*\S/.test(core.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")))
    throw new Error("src/core.js: kaksi kauttaviivaa koodirivillä (pienennys ei tue niitä)");
  const body = minify(core.replace(/^export /m, ""));
  const entry = `var s=document.currentScript;start(window,document,s&&s.dataset||{},"${version}");`;
  const script = `/*! @boggo/analytics ${version} MIT */\n!function(){${body}${entry}}();\n`;
  const raw = Buffer.byteLength(script);
  const gz = gzipSync(script, { level: 9 }).length;
  if (raw >= LIMIT_BYTES || gz >= LIMIT_BYTES) throw new Error(`Skripti on liian iso: ${raw} t (gzip ${gz} t), raja ${LIMIT_BYTES} t`);
  const sha256 = createHash("sha256").update(script).digest("hex");
  return { script, raw, gz, sha256, version };
}

/** Kääntää ja kirjoittaa dist/script.js:n ja dist/script.js.sha256:n. */
export function build() {
  const out = compile();
  const { script, sha256 } = out;
  mkdirSync(new URL("dist/", root), { recursive: true });
  writeFileSync(new URL("dist/script.js", root), script);
  writeFileSync(new URL("dist/script.js.sha256", root), `${sha256}  script.js\n`);
  return out;
}

// Suora merkkijonovertailu ei täsmää Windowsissa, polussa, jossa on välilyönti tai ääkkönen (URL-koodaus), eikä symbolisen
// linkin kautta (import.meta.url on aina todellinen polku, esim. macOS:n /var → /private/var).
if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  const { raw, gz, sha256, version: v } = build();
  console.log(`dist/script.js ${v}: ${raw} t, gzip ${gz} t, SHA-256 ${sha256}`);
}
