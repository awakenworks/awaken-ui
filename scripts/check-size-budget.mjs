import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const pkgRoot = fileURLToPath(new URL("../", import.meta.url));
const esbuildBin = resolve(
  pkgRoot,
  process.platform === "win32" ? "node_modules/.bin/esbuild.cmd" : "node_modules/.bin/esbuild",
);

/**
 * Explicit byte budgets (gzipped) for published CSS/pure entrypoints and
 * real tree-shaken esbuild consumer bundles so dependency bloat or
 * tree-shaking regressions are caught immediately in CI.
 */
const FILE_BUDGETS = [
  { path: "dist/styles/contract.css", maxGzipBytes: 2_500 },
  { path: "dist/styles/core.css", maxGzipBytes: 18_000 },
  { path: "dist/styles/ai.css", maxGzipBytes: 6_500 },
  { path: "dist/styles/workbench.css", maxGzipBytes: 5_000 },
  { path: "dist/styles/glassbox.css", maxGzipBytes: 4_500 },
  { path: "dist/styles.css", maxGzipBytes: 28_000 },
  { path: "dist/pure/index.js", maxGzipBytes: 3_000 },
  { path: "dist/core/index.js", maxGzipBytes: 4_000 },
];

const BUNDLE_BUDGETS = [
  {
    name: "tree-shaken Button-only",
    code: 'export { Button } from "./dist/core/index.js";',
    maxGzipBytes: 2_000,
  },
  {
    name: "console CRUD subset",
    code: 'export { AwakenUiProvider, BulkActionBar, Button, Card, CardHeader, DataGrid, FilterBar, FormDrawer } from "./dist/core/index.js";',
    maxGzipBytes: 68_000,
  },
  {
    name: "full @awaken/ui/core",
    code: 'export * from "./dist/core/index.js";',
    maxGzipBytes: 135_000,
  },
];

const failures = [];
for (const budget of FILE_BUDGETS) {
  const abs = resolve(pkgRoot, budget.path);
  const raw = readFileSync(abs);
  const gz = gzipSync(raw, { level: 9 }).length;
  if (gz > budget.maxGzipBytes) {
    failures.push(`${budget.path}: ${gz} B gzip exceeds budget ${budget.maxGzipBytes} B`);
  }
}

for (const bundle of BUNDLE_BUDGETS) {
  const out = execFileSync(
    esbuildBin,
    [
      "--bundle",
      "--format=esm",
      "--minify",
      "--external:react",
      "--external:react-dom",
      "--external:react/jsx-runtime",
      "--loader=js",
    ],
    { cwd: pkgRoot, input: bundle.code, maxBuffer: 10 * 1024 * 1024 },
  );
  const gz = gzipSync(out, { level: 9 }).length;
  if (gz > bundle.maxGzipBytes) {
    failures.push(`bundle(${bundle.name}): ${gz} B gzip exceeds budget ${bundle.maxGzipBytes} B`);
  }
}

if (failures.length > 0) {
  console.error(`Bundle size budget exceeded:\n${failures.join("\n")}`);
  process.exitCode = 1;
} else {
  console.log(
    `All ${FILE_BUDGETS.length} file budgets and ${BUNDLE_BUDGETS.length} tree-shaken bundle budgets passed.`,
  );
}
