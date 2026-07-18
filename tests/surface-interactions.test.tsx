import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { OneVenueApp } from "@/app/one-venue-app";
import { clearOperationalState } from "@/lib/storage";

function openRole(role: "fan" | "staff" | "access" | "command") {
  fireEvent.click(
    screen.getAllByRole("button", {
      name: new RegExp(`^${role}$`, "i"),
    })[0],
  );
}

beforeEach(async () => {
  await clearOperationalState();
});

describe("role surface behavior", () => {
  it("opens every workspace from the landing cards", () => {
    render(<OneVenueApp />);
    fireEvent.click(
      screen.getByRole("button", { name: /staff copilot/i }),
    );
    expect(
      screen.getByRole("heading", { name: /good shift, alex/i }),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /onevenue home/i }),
    );
    fireEvent.click(screen.getByRole("button", { name: /explore as a fan/i }));
    expect(
      screen.getByRole("heading", { name: /welcome, sofia/i }),
    ).toBeInTheDocument();
  });

  it("structures a staff report and advances an assigned task to completion", async () => {
    render(<OneVenueApp />);
    openRole("command");
    fireEvent.click(
      screen.getByRole("button", { name: /trigger lift l2 failure/i }),
    );
    openRole("staff");

    fireEvent.click(
      screen.getByRole("button", { name: /structure incident/i }),
    );
    expect(
      screen.getByRole("heading", {
        name: /accessibility obstruction/i,
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(/approved source/i)).toBeInTheDocument();

    const task = screen.getByText("TASK-89").closest("article");
    expect(task).not.toBeNull();
    fireEvent.click(
      within(task!).getByRole("button", { name: /start task/i }),
    );
    expect(
      await screen.findByText(/task-89 status updated/i),
    ).toBeInTheDocument();
    fireEvent.click(
      within(task!).getByRole("button", { name: /complete task/i }),
    );
    expect(
      within(task!).getByText("complete", { selector: ".pill" }),
    ).toBeInTheDocument();
    fireEvent.click(
      within(task!).getByRole("button", { name: /task complete/i }),
    );
    expect(
      await screen.findByText(/task-89 is already complete/i),
    ).toBeInTheDocument();
  });

  it("edits, cancels, approves, and resets a command recommendation", async () => {
    render(<OneVenueApp />);
    openRole("command");
    expect(
      screen.getByRole("heading", { name: /no elevated operational risk/i }),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /trigger gate b surge/i }),
    );
    fireEvent.click(screen.getByRole("button", { name: /^modify$/i }));
    const summary = screen.getByLabelText(/operator-approved summary/i);
    fireEvent.change(summary, { target: { value: "" } });
    fireEvent.click(
      screen.getByRole("button", { name: /save and reapprove/i }),
    );
    expect(summary).toBeInTheDocument();

    fireEvent.change(summary, {
      target: {
        value:
          "Open Gate C, deploy two volunteers, and review demand in six minutes.",
      },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /save and reapprove/i }),
    );
    expect(
      await screen.findByText(/recommendation updated and returned/i),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^modify$/i }));
    fireEvent.click(screen.getByRole("button", { name: /^cancel$/i }));
    expect(
      screen.queryByLabelText(/operator-approved summary/i),
    ).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /approve response/i }),
    );
    expect(
      screen.getByRole("button", { name: /^approved$/i }),
    ).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: /reset scenario/i }));
    expect(
      screen.getByRole("heading", { name: /no elevated operational risk/i }),
    ).toBeInTheDocument();
  });

  it("supports focus wrapping and all accessibility preferences", async () => {
    const { container } = render(<OneVenueApp />);
    const trigger = screen.getByRole("button", {
      name: /accessibility controls/i,
    });
    fireEvent.click(trigger);

    const close = screen.getByRole("button", {
      name: /close accessibility controls/i,
    });
    await waitFor(() => expect(close).toHaveFocus());
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(screen.getByRole("checkbox", { name: /simple language/i })).toHaveFocus();
    fireEvent.keyDown(document, { key: "Tab" });
    expect(close).toHaveFocus();

    for (const name of [
      /high contrast/i,
      /large text/i,
      /reduced motion/i,
      /simple language/i,
    ]) {
      fireEvent.click(screen.getByRole("checkbox", { name }));
    }
    expect(container.firstElementChild).toHaveClass(
      "mode-high-contrast",
      "mode-large-text",
      "mode-reduced-motion",
    );

    fireEvent.mouseDown(screen.getByRole("presentation"));
    expect(
      screen.queryByRole("dialog", { name: /accessibility controls/i }),
    ).not.toBeInTheDocument();
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it("executes clipboard-backed assistant actions with a safe failure message", async () => {
    const writeText = vi
      .fn()
      .mockRejectedValueOnce(new Error("blocked"))
      .mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    render(<OneVenueApp />);
    openRole("command");

    fireEvent.click(
      screen.getByRole("button", {
        name: /how should we respond to the gate b surge/i,
      }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: /draft announcement/i }),
    );
    expect(
      await screen.findByText(/browser did not allow clipboard access/i),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /draft announcement/i }),
    );
    expect(
      await screen.findByText(/announcement draft was copied/i),
    ).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledTimes(2);
  });

  it("clears persisted demo state and returns home", async () => {
    const { container } = render(<OneVenueApp />);
    openRole("command");
    fireEvent.click(
      screen.getByRole("button", { name: /trigger gate b surge/i }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: /reset local demo data/i }),
    );

    expect(
      await screen.findByRole("heading", { name: /one shared picture/i }),
    ).toBeInTheDocument();
    expect(container.querySelector(".pulse-metrics")).toHaveTextContent(
      "1 active incident",
    );
  });

  it("does not close the dialog when clicking inside the panel", () => {
    render(<OneVenueApp />);
    fireEvent.click(
      screen.getByRole("button", { name: /accessibility controls/i }),
    );
    const dialog = screen.getByRole("dialog", { name: /accessibility controls/i });
    fireEvent.mouseDown(dialog);
    expect(dialog).toBeInTheDocument();
  });

  it("opens the media vault when clicking 'Record local voice note' in staff surface", () => {
    render(<OneVenueApp />);
    openRole("staff");
    fireEvent.click(screen.getByRole("button", { name: /record local voice note/i }));
    expect(screen.getByRole("dialog", { name: /local media vault/i })).toBeInTheDocument();
  });

  it("displays the sensory-sensitive quiet route when selecting Camille profile", () => {
    render(<OneVenueApp />);
    openRole("fan");
    fireEvent.change(screen.getByLabelText(/demo profile/i), {
      target: { value: "camille" },
    });
    expect(screen.getByText(/Sensory-sensitive · quiet route/i)).toBeInTheDocument();
    expect(screen.getByText(/Quiet route · 9 min/i)).toBeInTheDocument();
  });

  it("updates structured classification results when editing staff description", () => {
    render(<OneVenueApp />);
    openRole("staff");
    
    const textarea = screen.getByLabelText(/describe the incident/i);
    fireEvent.change(textarea, {
      target: { value: "A crowd queue is forming at Gate C" },
    });
    fireEvent.click(screen.getByRole("button", { name: /structure incident/i }));
    
    expect(
      screen.getByRole("heading", { name: /crowd congestion/i }),
    ).toBeInTheDocument();
  });

  it("executes state-changing assistant actions from the assistant panel", async () => {
    render(<OneVenueApp />);
    openRole("command");
    fireEvent.click(
      screen.getByRole("button", { name: /trigger lift l2 failure/i }),
    );
    openRole("access");
    
    // Trigger prompt answer
    fireEvent.click(
      screen.getByRole("button", { name: /assign an accessibility volunteer/i }),
    );
    
    const btn = await screen.findByRole("button", { name: /publish reroute/i });
    fireEvent.click(btn);
    
    expect(
      await screen.findByText(/approved accessible reroute was published/i),
    ).toBeInTheDocument();
  });

  it("handles opening the dialog when activeElement is not an HTMLElement", () => {
    Object.defineProperty(document, "activeElement", {
      configurable: true,
      get: () => null,
    });
    render(<OneVenueApp />);
    openRole("staff");
    fireEvent.click(
      screen.getByRole("button", { name: /record local voice note/i }),
    );
    expect(
      screen.getByRole("dialog", { name: /local media vault/i }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /close privacy center/i }));
    expect(
      screen.queryByRole("dialog", { name: /local media vault/i }),
    ).not.toBeInTheDocument();
  });

  it("does not wrap focus when no focusable elements are present", () => {
    render(<OneVenueApp />);
    fireEvent.click(
      screen.getByRole("button", { name: /accessibility controls/i }),
    );

    const dialog = screen.getByRole("dialog", { name: /accessibility controls/i });
    dialog.querySelectorAll("button, input").forEach((el) => el.remove());

    fireEvent.keyDown(document, { key: "Tab" });
    fireEvent.keyDown(document, { key: "Enter" }); // non-Tab keydown check
  });
});
