import type { ReactNode } from "react";
import type { OperationalState } from "@/lib/types";

export type PillTone = "neutral" | "good" | "watch" | "danger" | "info";

export function Pill({
  tone = "neutral",
  children,
}: {
  tone?: PillTone;
  children: ReactNode;
}) {
  return <span className={`pill pill-${tone}`}>{children}</span>;
}

export function SectionHeader({
  eyebrow,
  title,
  detail,
  action,
}: {
  eyebrow: string;
  title: string;
  detail?: string;
  action?: ReactNode;
}) {
  return (
    <div className="section-header">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        {detail ? <p className="section-detail">{detail}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function StadiumMap({
  state,
  compact = false,
}: {
  state: OperationalState;
  compact?: boolean;
}) {
  const liftClosed = state.lifts.L2 === "unavailable";

  return (
    <div
      className={`stadium-map ${compact ? "map-compact" : ""}`}
      role="img"
      aria-label={`Unity Arena schematic. North Gate is ${state.zones.north.occupancy}% occupied. Lift L2 is ${state.lifts.L2}.`}
    >
      <div className="map-grid" aria-hidden="true" />
      <div className="stadium-bowl">
        <div className="pitch">
          <span>UNITY ARENA</span>
          <small>Match-ready</small>
        </div>
      </div>
      <div className="map-node node-north">
        <span>Gate B</span>
        <strong>{state.zones.north.occupancy}%</strong>
      </div>
      <div className="map-node node-east">
        <span>Food East</span>
        <strong>6m</strong>
      </div>
      <div className="map-node node-west">
        <span>Lift L2</span>
        <strong className={liftClosed ? "text-danger" : "text-good"}>
          {liftClosed ? "Closed" : "Open"}
        </strong>
      </div>
      <div className="map-node node-south">
        <span>Gate C</span>
        <strong>{state.zones.south.queueMinutes}m</strong>
      </div>
      <div className={`route-line ${liftClosed ? "route-rerouted" : ""}`}>
        <i />
        <i />
        <i />
        <i />
      </div>
      <div className="map-legend">
        <span>
          <i className="legend-dot legend-live" /> Live simulation
        </span>
        <span>
          <i className="legend-dot legend-route" /> Accessible route
        </span>
      </div>
    </div>
  );
}
