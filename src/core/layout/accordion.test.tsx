import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Accordion, AccordionItem, AccordionPanel, AccordionTrigger } from "./accordion.js";

describe("Accordion", () => {
  it("toggles single section by default and supports multiple mode + disabled items", async () => {
    const user = userEvent.setup();
    render(
      <Accordion defaultValue={["a"]}>
        <AccordionItem value="a">
          <AccordionTrigger>Section A</AccordionTrigger>
          <AccordionPanel>Body A</AccordionPanel>
        </AccordionItem>
        <AccordionItem value="b">
          <AccordionTrigger>Section B</AccordionTrigger>
          <AccordionPanel>Body B</AccordionPanel>
        </AccordionItem>
        <AccordionItem value="c" disabled>
          <AccordionTrigger>Section C</AccordionTrigger>
          <AccordionPanel>Body C</AccordionPanel>
        </AccordionItem>
      </Accordion>,
    );

    expect(screen.getByText("Body A")).toBeVisible();
    expect(screen.queryByText("Body B")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Section B" }));
    expect(screen.getByText("Body B")).toBeVisible();
    expect(screen.queryByText("Body A")).not.toBeInTheDocument();

    const disabledTrigger = screen.getByRole("button", { name: "Section C" });
    expect(disabledTrigger).toHaveAttribute("aria-disabled", "true");
    await user.click(disabledTrigger);
    expect(screen.queryByText("Body C")).not.toBeInTheDocument();
  });

  it("allows expanding multiple sections simultaneously when multiple is true", async () => {
    const user = userEvent.setup();
    render(
      <Accordion multiple defaultValue={["a"]}>
        <AccordionItem value="a">
          <AccordionTrigger>First</AccordionTrigger>
          <AccordionPanel>First body</AccordionPanel>
        </AccordionItem>
        <AccordionItem value="b">
          <AccordionTrigger>Second</AccordionTrigger>
          <AccordionPanel>Second body</AccordionPanel>
        </AccordionItem>
      </Accordion>,
    );

    await user.click(screen.getByRole("button", { name: "Second" }));
    expect(screen.getByText("First body")).toBeVisible();
    expect(screen.getByText("Second body")).toBeVisible();
  });
});
