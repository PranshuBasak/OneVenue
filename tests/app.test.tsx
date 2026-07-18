import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import axe from "axe-core";
import { describe, expect, it } from "vitest";
import { OneVenueApp } from "@/app/one-venue-app";
import { createInitialState } from "@/lib/mock-data";
import { saveOperationalState } from "@/lib/storage";

describe("OneVenue application shell", () => {
  it("offers the connected role workspaces and guided demo", () => {
    render(<OneVenueApp />);

    expect(
      screen.getByRole("heading", { name: /one shared picture/i }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("button", { name: /fan experience/i })[0],
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("button", { name: /command center/i })[0],
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /start 7-minute guided demo/i }),
    );
    expect(
      screen.getByRole("complementary", { name: /guided demonstration/i }),
    ).toBeInTheDocument();
    expect(screen.getByText("Step 1 of 8")).toBeInTheDocument();
  });

  it("lets a keyboard user open accessibility controls and enable large text", () => {
    const { container } = render(<OneVenueApp />);
    fireEvent.click(
      screen.getByRole("button", { name: /accessibility controls/i }),
    );

    const largeText = screen.getByRole("checkbox", { name: /large text/i });
    fireEvent.click(largeText);

    expect(largeText).toBeChecked();
    expect(container.firstElementChild).toHaveClass("mode-large-text");
  });

  it("has no automatically detectable accessibility violations on the landing view", async () => {
    const { container } = render(<OneVenueApp />);
    const results = await axe.run(container);

    expect(results.violations).toEqual([]);
  });

  it("traps dialog focus, closes with Escape, and restores the trigger", async () => {
    render(<OneVenueApp />);
    const privacy = screen.getByRole("button", { name: /privacy/i });
    fireEvent.click(privacy);

    const dialog = screen.getByRole("dialog", { name: /local media vault/i });
    expect(dialog).toBeInTheDocument();
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: /close privacy center/i }),
      ).toHaveFocus(),
    );

    fireEvent.keyDown(document, { key: "Escape" });
    expect(
      screen.queryByRole("dialog", { name: /local media vault/i }),
    ).not.toBeInTheDocument();
    await waitFor(() => expect(privacy).toHaveFocus());
  });

  it("makes alerts, tasks, recommendations, and profile routes interactive", () => {
    render(<OneVenueApp />);
    fireEvent.click(
      screen.getAllByRole("button", { name: /^command$/i })[0],
    );
    fireEvent.click(
      screen.getByRole("button", { name: /trigger lift l2 failure/i }),
    );

    fireEvent.click(screen.getAllByRole("button", { name: /^fan$/i })[0]);
    fireEvent.click(screen.getByRole("button", { name: /view details/i }));
    expect(screen.getByRole("region", { name: /alert details/i })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/demo profile/i), {
      target: { value: "sofia" },
    });
    expect(screen.getByText(/continue to section 118/i)).toBeInTheDocument();

    fireEvent.click(
      screen.getAllByRole("button", { name: /^command$/i })[0],
    );
    fireEvent.click(screen.getByRole("button", { name: /^modify$/i }));
    expect(
      screen.getByLabelText(/operator-approved summary/i),
    ).toBeInTheDocument();
  });

  it("handles denied recording permission without leaving the dialog busy", async () => {
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: {
        getUserMedia: () =>
          Promise.reject(new DOMException("Denied", "NotAllowedError")),
      },
    });
    Object.defineProperty(window, "MediaRecorder", {
      configurable: true,
      value: function MockMediaRecorder() {},
    });
    render(<OneVenueApp />);
    fireEvent.click(screen.getByRole("button", { name: /privacy/i }));
    fireEvent.click(screen.getByRole("button", { name: /^record audio/i }));

    expect(
      await screen.findByText(/permission was denied.*continue without recording/i),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^record video/i })).toBeEnabled();
  });

  it("hydrates state from storage on mount", async () => {
    const initialState = createInitialState("2026-07-18T12:00:00Z");
    initialState.lifts.L2 = "unavailable";
    await saveOperationalState(initialState);
    render(<OneVenueApp />);
    const nav = screen.getByRole("navigation", { name: /^role workspaces$/i });
    fireEvent.click(within(nav).getByRole("button", { name: /access/i }));
    // Wait for hydration to complete and display route disruption indicator
    expect(await screen.findByText(/1 route disruption/i)).toBeInTheDocument();
  });
});
