import { fireEvent, render, screen } from "@testing-library/react";
import axe from "axe-core";
import { describe, expect, it } from "vitest";
import { OneVenueApp } from "@/app/one-venue-app";

describe("OneVenue application shell", () => {
  it("offers the connected role workspaces and guided demo", () => {
    render(<OneVenueApp />);

    expect(
      screen.getByRole("heading", { name: /one shared picture/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /fan experience/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /command center/i }),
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
    const results = await axe.run(container, {
      rules: {
        "color-contrast": { enabled: false },
      },
    });

    expect(results.violations).toEqual([]);
  });
});
