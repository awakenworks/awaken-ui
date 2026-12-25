import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { build as viteBuild } from "vite";

const pkgRoot = fileURLToPath(new URL("../", import.meta.url));
const coreEntry = resolve(pkgRoot, "dist/core/index.js").replaceAll("\\", "/");

/**
 * Explicit byte budgets (gzipped) for published CSS/pure entrypoints and
 * real tree-shaken consumer bundles so dependency bloat or tree-shaking
 * regressions are caught immediately in CI.
 */
const FILE_BUDGETS = [
  { path: "dist/styles/contract.css", maxGzipBytes: 2_500 },
  { path: "dist/styles/core.css", maxGzipBytes: 18_000 },
  { path: "dist/styles/ai.css", maxGzipBytes: 6_500 },
  { path: "dist/styles/workbench.css", maxGzipBytes: 5_000 },
  { path: "dist/styles/glassbox.css", maxGzipBytes: 4_500 },
  { path: "dist/styles/suite.css", maxGzipBytes: 2_500 },
  { path: "dist/styles/preset-console.css", maxGzipBytes: 24_000 },
  { path: "dist/styles.css", maxGzipBytes: 28_000 },
  { path: "dist/pure/index.js", maxGzipBytes: 3_000 },
  { path: "dist/core/index.js", maxGzipBytes: 4_000 },
];

const BUNDLE_BUDGETS = [
  {
    name: "tree-shaken Button-only",
    code: `export { Button } from "${coreEntry}";\n`,
    maxGzipBytes: 2_000,
  },
  {
    name: "console CRUD subset",
    code: `export { AwakenUiProvider, BulkActionBar, Button, Card, CardHeader, DataGrid, FilterBar, FormDrawer } from "${coreEntry}";\n`,
    maxGzipBytes: 75_000,
  },
  {
    name: "full @awaken/ui/core",
    code: `export * from "${coreEntry}";\n`,
    maxGzipBytes: 150_000,
  },
];

async function measureBundleGzip(code) {
  const dir = mkdtempSync(join(tmpdir(), "awaken-ui-size-"));
  try {
    const entry = join(dir, "entry.mjs");
    writeFileSync(entry, code, "utf8");
    const result = await viteBuild({
      root: pkgRoot,
      configFile: false,
      logLevel: "silent",
      build: {
        write: false,
        minify: true,
        sourcemap: false,
        lib: {
          entry,
          formats: ["es"],
          fileName: "bundle",
        },
        rollupOptions: {
          external: ["react", "react-dom", "react/jsx-runtime"],
        },
      },
    });
    const outputs = Array.isArray(result) ? result : [result];
    let total = 0;
    for (const out of outputs) {
      for (const chunk of out.output) {
        if (chunk.type === "chunk") {
          total += gzipSync(Buffer.from(chunk.code, "utf8"), { level: 9 }).length;
        }
      }
    }
    return total;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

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
  const gz = await measureBundleGzip(bundle.code);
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
