import { describe, expect, it } from "vitest";
import { collectExpandableTreeIds, flattenVisibleTree } from "./tree-view.js";

describe("pure tree-view helpers", () => {
  const tree = [
    {
      id: "org",
      label: "Organization",
      children: [
        {
          id: "eng",
          label: "Engineering",
          children: [{ id: "fe", label: "Frontend" }],
        },
        { id: "ops", label: "Operations" },
      ],
    },
  ];

  it("flattens visible nodes according to expandedIds and auto-expands matching ancestors on query", () => {
    expect(flattenVisibleTree(tree, new Set()).map((n) => n.id)).toEqual(["org"]);
    expect(flattenVisibleTree(tree, new Set(["org"])).map((n) => n.id)).toEqual(["org", "eng", "ops"]);
    expect(flattenVisibleTree(tree, new Set(), "front").map((n) => n.id)).toEqual(["org", "eng", "fe"]);
    expect(collectExpandableTreeIds(tree)).toEqual(["org", "eng"]);
  });
});
