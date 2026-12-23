// @vitest-environment node
import { describe, expect, it } from "vitest";
import { buildSymbolToSubpathMap, transformSource } from "./codemod-subpaths.mjs";

describe("@awaken/ui subpath & deprecation codemod", () => {
  const symbolMap = buildSymbolToSubpathMap();

  it("splits mixed root imports into narrow L0-L4 subpaths while preserving type modifiers and aliases", () => {
    const input = `import {
  Button,
  type ButtonProps,
  ChatComposer,
  ConfirmCard,
  DesignWorkbench,
  SuiteSwitcher as AppSuiteMenu,
  useFrozenCommand,
  redactSensitive,
} from "@awaken/ui";\n`;

    const result = transformSource(input, symbolMap);
    expect(result.changed).toBe(true);
    expect(result.unknownSymbols).toEqual([]);
    expect(result.code).toContain('from "@awaken/ui/core"');
    expect(result.code).toContain("Button");
    expect(result.code).toContain("type ButtonProps");
    expect(result.code).toContain('import { ChatComposer } from "@awaken/ui/ai";');
    expect(result.code).toContain('import { ConfirmCard } from "@awaken/ui/glassbox";');
    expect(result.code).toContain('import { DesignWorkbench } from "@awaken/ui/workbench";');
    expect(result.code).toContain('import { SuiteSwitcher as AppSuiteMenu } from "@awaken/ui/suite";');
    expect(result.code).toContain('import { useFrozenCommand } from "@awaken/ui/headless";');
    expect(result.code).not.toContain('from "@awaken/ui";');

    // Idempotent on second run
    const second = transformSource(result.code, symbolMap);
    expect(second.changed).toBe(false);
    expect(second.code).toBe(result.code);
  });

  it("upgrades safe deprecated aliases and legacy tones when fixDeprecated is enabled", () => {
    const input = [
      'import { FieldShell, SelectFieldShell, StatusPill } from "@awaken/ui";',
      'export const view = () => <FieldShell label="A"><SelectFieldShell /><StatusPill tone="status">Ok</StatusPill><StatusPill tone="priority">High</StatusPill></FieldShell>;',
    ].join("\n");

    const result = transformSource(input, symbolMap, { fixDeprecated: true });
    expect(result.changed).toBe(true);
    expect(result.code).toContain('import { Field, SelectField, StatusPill } from "@awaken/ui/core";');
    expect(result.code).toContain('<Field label="A"><SelectField />');
    expect(result.code).toContain('tone="success"');
    expect(result.code).toContain('tone="warning"');
  });

  it("keeps unknown symbols safely on root without dropping them", () => {
    const input = 'import { Button, HypotheticalFutureWidget } from "@awaken/ui";\n';
    const result = transformSource(input, symbolMap);
    expect(result.unknownSymbols).toEqual(["HypotheticalFutureWidget"]);
    expect(result.code).toContain('import { Button } from "@awaken/ui/core";');
    expect(result.code).toContain('import { HypotheticalFutureWidget } from "@awaken/ui";');
  });

  it("never bleeds across preceding import statements in the same file", () => {
    const input = [
      'import { useState } from "react";',
      'import { Plus, X } from "@awaken/ui/icons";',
      'import { Button, ChatComposer } from "@awaken/ui";',
      "",
    ].join("\n");
    const result = transformSource(input, symbolMap);
    expect(result.changed).toBe(true);
    expect(result.unknownSymbols).toEqual([]);
    expect(result.code).toBe(
      [
        'import { useState } from "react";',
        'import { Plus, X } from "@awaken/ui/icons";',
        'import { Button } from "@awaken/ui/core";',
        'import { ChatComposer } from "@awaken/ui/ai";',
        "",
      ].join("\n"),
    );
  });
});
