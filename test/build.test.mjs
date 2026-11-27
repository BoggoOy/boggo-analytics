import "./setup.mjs";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

const root = new URL("../", import.meta.url);

test("npm run build toimii polussa, jossa on välilyönti, ääkkösiä ja symbolinen linkki (macOS:n tmpdir)", () => {
  const base = mkdtempSync(join(tmpdir(), "boggo-analytics-"));
  try {
    const dir = join(base, "Työt ja ääkköset", "boggo analytics");
    mkdirSync(join(dir, "scripts"), { recursive: true });
    mkdirSync(join(dir, "src"));
    for (const f of ["package.json", "scripts/build.mjs", "src/core.js"]) cpSync(new URL(f, root), join(dir, f));
    const out = execFileSync(process.execPath, [join(dir, "scripts", "build.mjs")], { encoding: "utf8" });
    assert.match(out, /SHA-256 [0-9a-f]{64}/);
    assert.ok(existsSync(join(dir, "dist", "script.js")), "dist/script.js kirjoitettiin");
    assert.equal(readFileSync(join(dir, "dist", "script.js"), "utf8"), readFileSync(new URL("dist/script.js", root), "utf8"));
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});
