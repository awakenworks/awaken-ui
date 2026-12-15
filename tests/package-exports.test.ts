import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const pkgRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

type ExportTarget = string | { import?: string; types?: string };
type PackageJson = {
  exports: Record<string, ExportTarget>;
};
type TsConfig = {
  compilerOptions?: {
    types?: string[];
  };
  include?: string[];
  exclude?: string[];
};

describe("package exports integrity and browser/Node TypeScript isolation", () => {
  it("backs every package.json exports target (import, types, and static assets) on disk", () => {
    const pkg = JSON.parse(readFileSync(resolve(pkgRoot, "package.json"), "utf8")) as PackageJson;
    expect(existsSync(resolve(pkgRoot, "dist")), "dist/ must be built before verifying exports").toBe(true);

    const missing: string[] = [];
    for (const [subpath, target] of Object.entries(pkg.exports)) {
      const files =
        typeof target === "string"
          ? [target]
          : [target.import, target.types].filter((value): value is string => typeof value === "string");
      expect(files.length, `export "${subpath}" must declare at least one target`).toBeGreaterThan(0);

      for (const rel of files) {
        if (!existsSync(resolve(pkgRoot, rel))) {
          missing.push(`${subpath} -> ${rel}`);
        }
      }
    }

    expect(missing).toEqual([]);
  });

  it("enforces zero Node global types in tsconfig.build.json and isolates Node types to tsconfig.testing.json", () => {
    const buildConfig = JSON.parse(
      readFileSync(resolve(pkgRoot, "tsconfig.build.json"), "utf8"),
    ) as TsConfig;
    const testingConfig = JSON.parse(
      readFileSync(resolve(pkgRoot, "tsconfig.testing.json"), "utf8"),
    ) as TsConfig;

    expect(buildConfig.compilerOptions?.types).toEqual([]);
    expect(buildConfig.exclude).toContain("src/testing/**");

    expect(testingConfig.compilerOptions?.types).toEqual(["node"]);
    expect(testingConfig.include).toEqual(["src/testing"]);
  });
});
