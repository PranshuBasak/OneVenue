import { Pill } from "./stadium-ui";
import { GUIDED_STEPS } from "@/lib/mock-data";

export function GuidedDemo({
  step,
  onAdvance,
  onClose,
}: {
  step: number;
  onAdvance: () => void;
  onClose: () => void;
}) {
  const current = GUIDED_STEPS[step];
  const progress = ((step + 1) / GUIDED_STEPS.length) * 100;

  return (
    <aside className="guided-demo" aria-label="Guided demonstration">
      <div className="demo-topline">
        <Pill tone="info">Guided demo</Pill>
        <span>
          Step {step + 1} of {GUIDED_STEPS.length}
        </span>
        <button className="icon-button" type="button" onClick={onClose}>
          <span aria-hidden="true">×</span>
          <span className="sr-only">Close guided demo</span>
        </button>
      </div>
      <div className="demo-progress">
        <i style={{ width: `${progress}%` }} />
      </div>
      <p className="eyebrow">Scene {step + 1}</p>
      <h2>{current.title}</h2>
      <p>{current.detail}</p>
      <button className="button button-primary" type="button" onClick={onAdvance}>
        {step === GUIDED_STEPS.length - 1 ? "Restart demo" : "Next scene"}
      </button>
    </aside>
  );
}
