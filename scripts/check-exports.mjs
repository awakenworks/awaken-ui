import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const pkgRoot = fileURLToPath(new URL("../", import.meta.url));
const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));

// 1. Validate package.json exports, files, and module format via publint
execFileSync("pnpm", ["exec", "publint", "--strict"], {
  cwd: pkgRoot,
  stdio: "inherit",
});

// 2. Validate TypeScript module resolution across every JS/TS subpath via attw
//    (CSS/JSON asset subpaths and the untyped Node build script are excluded from TS resolution.)
const excludeEntrypoints = Object.entries(pkg.exports ?? {})
  .filter(
    ([subpath, target]) =>
      typeof target === "string"
      && (target.endsWith(".css") || target.endsWith(".json") || subpath === "./build/console-artifact"),
  )
  .map(([subpath]) => subpath.replace(/^\.\//, ""));

const attwArgs = [
  "exec",
  "attw",
  "--pack",
  "--profile",
  "esm-only",
  ...excludeEntrypoints.flatMap((entry) => ["--exclude-entrypoints", entry]),
];

execFileSync("pnpm", attwArgs, {
  cwd: pkgRoot,
  stdio: "inherit",
});
