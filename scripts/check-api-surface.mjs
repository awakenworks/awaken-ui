import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const pkgRoot = fileURLToPath(new URL("../", import.meta.url));
const pkg = JSON.parse(readFileSync(resolve(pkgRoot, "package.json"), "utf8"));
const snapshotPath = resolve(pkgRoot, "api-surface.snapshot.json");
const updateMode = process.argv.includes("--update");

const entrypoints = Object.entries(pkg.exports ?? {})
  .filter(([, target]) => typeof target === "object" && target !== null && typeof target.types === "string")
  .map(([subpath, target]) => [subpath, resolve(pkgRoot, target.types)])
  .sort(([a], [b]) => a.localeCompare(b, "en"));

const program = ts.createProgram(
  entrypoints.map(([, dtsPath]) => dtsPath),
  {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.NodeNext,
    moduleResolution: ts.ModuleResolutionKind.NodeNext,
    skipLibCheck: true,
    noEmit: true,
  },
);
const checker = program.getTypeChecker();

const currentSurface = {};
for (const [subpath, dtsPath] of entrypoints) {
  const sourceFile = program.getSourceFile(dtsPath);
  if (!sourceFile) {
    throw new Error(`Missing built declaration file for ${subpath}: ${dtsPath}`);
  }
  const moduleSymbol = checker.getSymbolAtLocation(sourceFile);
  if (!moduleSymbol) {
    currentSurface[subpath] = [];
    continue;
  }
  const exports = checker.getExportsOfModule(moduleSymbol);
  currentSurface[subpath] = exports
    .map((sym) => {
      const resolved = sym.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(sym) : sym;
      const isValue = Boolean(resolved.flags & ts.SymbolFlags.Value);
      const isType = Boolean(resolved.flags & ts.SymbolFlags.Type);
      const kind = isValue && isType ? "value+type" : isValue ? "value" : "type";
      return `${sym.getName()}:${kind}`;
    })
    .sort((a, b) => a.localeCompare(b, "en"));
}

const serialized = `${JSON.stringify(currentSurface, null, 2)}\n`;

if (updateMode || !existsSync(snapshotPath)) {
  writeFileSync(snapshotPath, serialized, "utf8");
  console.log(`Updated API surface snapshot (${entrypoints.length} entrypoints) at api-surface.snapshot.json.`);
  process.exit(0);
}

const expected = readFileSync(snapshotPath, "utf8");
if (expected !== serialized) {
  const prev = JSON.parse(expected);
  const diffs = [];
  const allKeys = new Set([...Object.keys(prev), ...Object.keys(currentSurface)]);
  for (const key of [...allKeys].sort()) {
    const oldSet = new Set(prev[key] ?? []);
    const newSet = new Set(currentSurface[key] ?? []);
    const removed = [...oldSet].filter((x) => !newSet.has(x));
    const added = [...newSet].filter((x) => !oldSet.has(x));
    if (removed.length > 0) diffs.push(`${key} REMOVED: ${removed.join(", ")}`);
    if (added.length > 0) diffs.push(`${key} ADDED: ${added.join(", ")}`);
  }
  console.error(
    `API surface snapshot drift detected. Review changes and run "pnpm check:api:update" if intentional:\n${diffs.join("\n")}`,
  );
  process.exitCode = 1;
} else {
  console.log(`API surface snapshot verified across ${entrypoints.length} entrypoints.`);
}
