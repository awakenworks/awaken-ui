import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { bundle } from "lightningcss";

const pkgRoot = fileURLToPath(new URL("../", import.meta.url));
const pkg = JSON.parse(await readFile(resolve(pkgRoot, "package.json"), "utf8"));
const LAYER_ORDER = "@layer awaken.tokens,awaken.base,awaken.components;";

const cssTargets = new Set();
for (const target of Object.values(pkg.exports ?? {})) {
  if (typeof target === "string" && target.endsWith(".css")) {
    cssTargets.add(target);
  }
}

for (const distRel of cssTargets) {
  const srcRel = distRel.replace(/^\.\/dist\//, "src/");
  const srcAbs = resolve(pkgRoot, srcRel);
  const distAbs = resolve(pkgRoot, distRel);
  const { code } = bundle({
    filename: srcAbs,
    minify: true,
    sourceMap: false,
  });
  const body = Buffer.from(code)
    .toString("utf8")
    .replace(/@layer\s+awaken\.tokens,\s*awaken\.base,\s*awaken\.components;/g, "")
    .trimStart();
  await mkdir(dirname(distAbs), { recursive: true });
  await writeFile(distAbs, `${LAYER_ORDER}\n${body}`, "utf8");
}
