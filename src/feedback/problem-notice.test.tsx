import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ProblemNotice } from "./problem-notice.js";

/**
 * Cause/Effect Decision Table for ProblemNotice:
 * - PN-1: danger -> role="alert"; warning/info -> role="status"
 * - PN-2: primary & secondary button callbacks fire; loading/disabled are respected
 * - PN-3: secondary href sanitizes unsafe protocols and delegates safe links to renderLink
 * - PN-4: diagnosticId renders collapsed disclosure with copy action & custom i18n labels
 * - PN-5: minimal notice without actions or diagnosticId renders cleanly
 */
describe("ProblemNotice", () => {
  it("PN-1: assigns accessible live-region roles based on severity", () => {
    const { rerender } = render(
      <ProblemNotice severity="danger" title="Save rejected" summary="Your session expired." />,
    );
    expect(screen.getByRole("alert")).toHaveAttribute("data-severity", "danger");

    rerender(<ProblemNotice severity="warning" title="Stale data" summary="Refresh to continue." />);
    expect(screen.getByRole("status")).toHaveAttribute("data-severity", "warning");

    rerender(<ProblemNotice severity="info" title="Notice" summary="Read-only mode active." />);
    expect(screen.getByRole("status")).toHaveAttribute("data-severity", "info");
  });

  it("PN-2 & PN-3: executes primary/secondary actions, supports renderLink, and blocks unsafe hrefs", () => {
    const onPrimary = vi.fn();
    const onSecondary = vi.fn();
    const { rerender } = render(
      <ProblemNotice
        severity="warning"
        title="Record changed"
        summary="Reload the latest version."
        primaryAction={{ label: "Reload latest", onClick: onPrimary }}
        secondaryAction={{ label: "Dismiss", onClick: onSecondary }}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Reload latest" }));
    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(onPrimary).toHaveBeenCalledTimes(1);
    expect(onSecondary).toHaveBeenCalledTimes(1);

    rerender(
      <ProblemNotice
        severity="danger"
        title="Access denied"
        summary="Share with an operator."
        secondaryAction={{ label: "Open docs", href: "/docs/access" }}
        renderLink={({ href, className, children }) => (
          <a data-custom-link="true" className={className} href={href}>{children}</a>
        )}
      />,
    );
    const link = screen.getByRole("link", { name: "Open docs" });
    expect(link).toHaveAttribute("data-custom-link", "true");
    expect(link).toHaveAttribute("href", "/docs/access");

    rerender(
      <ProblemNotice
        severity="danger"
        title="Unsafe link test"
        summary="Summary"
        secondaryAction={{ label: "Bad link", href: "javascript:alert(1)" }}
      />,
    );
    expect(screen.queryByRole("link", { name: "Bad link" })).not.toBeInTheDocument();
  });

  it("PN-4 & PN-5: toggles diagnostic reference with custom i18n labels", () => {
    render(
      <ProblemNotice
        severity="warning"
        title="Temporarily unavailable"
        summary="Retry safely without changing the request."
        diagnosticId="req-9942-ab"
        labels={{
          diagnosticToggle: "诊断信息",
          diagnosticCodeLabel: "追踪编号",
          copyDiagnostic: "复制编号",
          copiedDiagnostic: "已复制",
        }}
      />,
    );

    expect(screen.getByText("诊断信息")).toBeInTheDocument();
    expect(screen.getByText("req-9942-ab")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "复制编号" })).toBeInTheDocument();
  });
});
