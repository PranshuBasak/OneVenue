import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import axe from "axe-core";
import { beforeEach, describe, expect, it } from "vitest";
import { OneVenueApp } from "@/app/one-venue-app";
import { clearOperationalState } from "@/lib/storage";

function openRole(role: "fan" | "staff" | "accessibility" | "command") {
  const label = role === "accessibility" ? "access" : role;
  fireEvent.click(
    screen.getAllByRole("button", { name: new RegExp(`^${label}$`, "i") })[0],
  );
}

function nextScene() {
  fireEvent.click(screen.getByRole("button", { name: /next scene/i }));
}

describe("connected matchday workflows", () => {
  beforeEach(async () => {
    await clearOperationalState();
  });

  it("executes all eight guided scenes against one shared state", async () => {
    render(<OneVenueApp />);
    fireEvent.click(
      screen.getByRole("button", { name: /start 7-minute guided demo/i }),
    );

    expect(screen.getByText("Step 1 of 8")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /welcome, sofia/i }),
    ).toBeInTheDocument();

    nextScene();
    expect(screen.getByText("Step 2 of 8")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /barrier-free movement/i }),
    ).toBeInTheDocument();

    nextScene();
    expect(screen.getByText("Step 3 of 8")).toBeInTheDocument();
    expect(screen.getByText("92%")).toBeInTheDocument();

    nextScene();
    expect(screen.getByText("Step 4 of 8")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /good shift, alex/i }),
    ).toBeInTheDocument();

    nextScene();
    expect(screen.getByText("Step 5 of 8")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /welcome, james/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/use lift l3 to level 2/i)).toBeInTheDocument();

    nextScene();
    expect(screen.getByText("Step 6 of 8")).toBeInTheDocument();
    expect(screen.getByText("Gate B · North Gate Zone")).toBeInTheDocument();

    nextScene();
    expect(screen.getByText("Step 7 of 8")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /^approved$/i }),
    ).toBeDisabled();

    nextScene();
    expect(screen.getByText("Step 8 of 8")).toBeInTheDocument();
    expect(
      await screen.findByText(/handover: lift l2 failed/i),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /restart demo/i }));
    expect(screen.getByText("Step 1 of 8")).toBeInTheDocument();
  });

  it("propagates an accessibility response into tasks, alerts, and audit history", async () => {
    render(<OneVenueApp />);
    openRole("command");
    fireEvent.click(
      screen.getByRole("button", { name: /trigger lift l2 failure/i }),
    );

    openRole("accessibility");
    fireEvent.click(screen.getByRole("button", { name: /publish route/i }));
    expect(
      await screen.findByText(/lift l3 accessible route is published/i),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /contact volunteer/i }));

    openRole("staff");
    const task = screen.getByText("TASK-89").closest("article");
    expect(task).not.toBeNull();
    expect(within(task!).getByText("in-progress")).toBeInTheDocument();

    openRole("command");
    expect(screen.getByText(/jordan okafor contacted/i)).toBeInTheDocument();
    expect(screen.getByText(/lift l3 reroute published/i)).toBeInTheDocument();
  });

  it("restores hash navigation and responds to browser history", async () => {
    window.history.replaceState(null, "", `${window.location.pathname}#command`);
    render(<OneVenueApp />);
    expect(
      await screen.findByRole("heading", {
        name: /one shared operational picture/i,
      }),
    ).toBeInTheDocument();

    window.history.pushState(null, "", `${window.location.pathname}#fan`);
    window.dispatchEvent(new PopStateEvent("popstate"));
    expect(
      await screen.findByRole("heading", { name: /welcome, sofia/i }),
    ).toBeInTheDocument();
  });

  it("keeps multilingual fan alerts connected to command decisions", () => {
    render(<OneVenueApp />);
    fireEvent.change(screen.getByLabelText(/assistant language/i), {
      target: { value: "fr" },
    });
    openRole("command");
    fireEvent.click(
      screen.getByRole("button", { name: /trigger lift l2 failure/i }),
    );
    openRole("fan");

    expect(
      screen.getByText(/l'ascenseur l2 est indisponible/i),
    ).toBeInTheDocument();
  });

  it.each([
    ["fan", /welcome, sofia/i],
    ["staff", /good shift, alex/i],
    ["accessibility", /barrier-free movement/i],
    ["command", /one shared operational picture/i],
  ] as const)(
    "has no detectable accessibility violations in the %s workspace",
    async (role, heading) => {
      const { container } = render(<OneVenueApp />);
      openRole(role);
      expect(screen.getByRole("heading", { name: heading })).toBeInTheDocument();

      const results = await axe.run(container);
      expect(results.violations).toEqual([]);
    },
  );

  it("reports unavailable geolocation without changing local media state", async () => {
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: undefined,
    });
    render(<OneVenueApp />);
    fireEvent.click(screen.getByRole("button", { name: /privacy/i }));
    fireEvent.click(screen.getByRole("button", { name: /use location/i }));

    await waitFor(() =>
      expect(
        screen.getByText(/geolocation is unavailable/i),
      ).toBeInTheDocument(),
    );
    expect(screen.getByText(/no local captures yet/i)).toBeInTheDocument();
  });

  it("lets the user close the guided demo panel", () => {
    render(<OneVenueApp />);
    fireEvent.click(
      screen.getByRole("button", { name: /start 7-minute guided demo/i }),
    );
    expect(
      screen.getByRole("complementary", { name: /guided demonstration/i }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /close guided demo/i }));
    expect(
      screen.queryByRole("complementary", { name: /guided demonstration/i }),
    ).not.toBeInTheDocument();
  });
});
