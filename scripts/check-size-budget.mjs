import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const pkgRoot = fileURLToPath(new URL("../", import.meta.url));

/**
 * Explicit byte budgets (gzipped) for published entrypoints so accidental
 * dependency bloat or CSS explosion is caught immediately in CI.
 */
const BUDGETS = [
  { path: "dist/styles/contract.css", maxGzipBytes: 2_500 },
  { path: "dist/styles/core.css", maxGzipBytes: 18_000 },
  { path: "dist/styles/ai.css", maxGzipBytes: 6_500 },
  { path: "dist/styles/workbench.css", maxGzipBytes: 5_000 },
  { path: "dist/styles/glassbox.css", maxGzipBytes: 4_500 },
  { path: "dist/styles.css", maxGzipBytes: 28_000 },
  { path: "dist/pure/index.js", maxGzipBytes: 3_000 },
  { path: "dist/core/index.js", maxGzipBytes: 4_000 },
];

const failures = [];
for (const budget of BUDGETS) {
  const abs = resolve(pkgRoot, budget.path);
  const raw = readFileSync(abs);
  const gz = gzipSync(raw, { level: 9 }).length;
  if (gz > budget.maxGzipBytes) {
    failures.push(`${budget.path}: ${gz} B gzip exceeds budget ${budget.maxGzipBytes} B`);
  }
}

if (failures.length > 0) {
  console.error(`Bundle size budget exceeded:\n${failures.join("\n")}`);
  process.exitCode = 1;
} else {
  console.log(`All ${BUDGETS.length} bundle size budgets passed.`);
}
