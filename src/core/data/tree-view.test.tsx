import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TreeView } from "./tree-view.js";

describe("TreeView", () => {
  const nodes = [
    {
      id: "root",
      label: "Workspace",
      children: [
        { id: "agents", label: "Agents" },
        { id: "vaults", label: "Vaults", disabled: true },
        { id: "skills", label: "Skills" },
      ],
    },
  ];

  it("supports keyboard expand/collapse/descend/ascend, disabled skipping, and selection", () => {
    const onActivate = vi.fn();
    render(<TreeView label="Project tree" nodes={nodes} onActivate={onActivate} />);

    const rootItem = screen.getByRole("treeitem", { name: "Workspace" });
    rootItem.focus();
    expect(rootItem).toHaveAttribute("aria-expanded", "false");

    // Expand with ArrowRight
    fireEvent.keyDown(rootItem, { key: "ArrowRight" });
    expect(rootItem).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("treeitem", { name: "Agents" })).toBeVisible();

    // Descend to first child
    fireEvent.keyDown(rootItem, { key: "ArrowRight" });
    const agentsItem = screen.getByRole("treeitem", { name: "Agents" });
    expect(agentsItem).toHaveFocus();

    // Skip disabled Vaults -> Skills
    fireEvent.keyDown(agentsItem, { key: "ArrowDown" });
    const skillsItem = screen.getByRole("treeitem", { name: "Skills" });
    expect(skillsItem).toHaveFocus();

    // Select with Enter
    fireEvent.keyDown(skillsItem, { key: "Enter" });
    expect(skillsItem).toHaveAttribute("aria-selected", "true");
    expect(onActivate).toHaveBeenCalledWith(expect.objectContaining({ id: "skills" }));

    // Ascend with ArrowLeft
    fireEvent.keyDown(skillsItem, { key: "ArrowLeft" });
    expect(rootItem).toHaveFocus();
  });

  it("inverts expand/collapse keys in RTL direction", () => {
    render(
      <div dir="rtl">
        <TreeView label="RTL tree" nodes={nodes} />
      </div>,
    );
    const rootItem = screen.getByRole("treeitem", { name: "Workspace" });
    rootItem.focus();
    fireEvent.keyDown(rootItem, { key: "ArrowLeft" });
    expect(rootItem).toHaveAttribute("aria-expanded", "true");
    fireEvent.keyDown(rootItem, { key: "ArrowRight" });
    expect(rootItem).toHaveAttribute("aria-expanded", "false");
  });
});
