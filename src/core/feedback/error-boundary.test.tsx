import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ErrorBoundary } from "./error-boundary.js";

function ThrowingChild({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) throw new Error("Simulated failure");
  return <div data-testid="ok-child">Healthy</div>;
}

describe("ErrorBoundary", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("catches errors, invokes onError, and recovers via retry button or resetKeys change", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const onError = vi.fn();
    const onReset = vi.fn();

    const { rerender } = render(
      <ErrorBoundary
        title="Module error"
        retryLabel="Try again"
        resetKeys={["/a"]}
        onError={onError}
        onReset={onReset}
      >
        <ThrowingChild shouldThrow />
      </ErrorBoundary>,
    );

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByText("Module error")).toBeInTheDocument();
    expect(screen.getByText("Simulated failure")).toBeInTheDocument();
    expect(onError).toHaveBeenCalledTimes(1);

    rerender(
      <ErrorBoundary
        title="Module error"
        retryLabel="Try again"
        resetKeys={["/b"]}
        onError={onError}
        onReset={onReset}
      >
        <ThrowingChild shouldThrow={false} />
      </ErrorBoundary>,
    );

    expect(screen.getByTestId("ok-child")).toBeInTheDocument();
    expect(onReset).toHaveBeenCalledTimes(1);
  });

  it("supports custom fallback renderer with manual reset callback", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    let broken = true;
    function Flaky() {
      if (broken) throw new Error("Chunk load error");
      return <span data-testid="flaky-ok">Recovered</span>;
    }

    render(
      <ErrorBoundary
        fallback={({ error, reset }) => (
          <div>
            <span>Custom: {error.message}</span>
            <button type="button" onClick={reset}>Reload section</button>
          </div>
        )}
      >
        <Flaky />
      </ErrorBoundary>,
    );

    expect(screen.getByText("Custom: Chunk load error")).toBeInTheDocument();
    broken = false;
    fireEvent.click(screen.getByRole("button", { name: "Reload section" }));
    expect(screen.getByTestId("flaky-ok")).toBeInTheDocument();
  });

  it("supports formatError redaction and panel variant in default fallback", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    function LeakyChild(): never {
      throw new Error("Upstream failed with Bearer secret_xyz_123");
    }

    render(
      <ErrorBoundary
        title="Panel fault"
        variant="panel"
        formatError={(err) => err.message.replace(/Bearer\s+\S+/g, "[REDACTED]")}
      >
        <LeakyChild />
      </ErrorBoundary>,
    );

    const alert = screen.getByRole("alert");
    expect(alert).toHaveAttribute("data-variant", "panel");
    expect(alert).toHaveTextContent("Upstream failed with [REDACTED]");
    expect(alert).not.toHaveTextContent("secret_xyz_123");
  });
});
