import { memo } from "react";

const WALLS = ["right", "left", "top", "bottom", "back"] as const;

// Static markup — memoized so slider-driven App re-renders never touch the
// walls' DOM (their CSS animations must keep running untouched).
export const Tunnel = memo(function Tunnel() {
  return (
    <div className="scene" aria-hidden="true">
      {[0, 1].map((i) => (
        <div className="wrap" key={i}>
          {WALLS.map((w) => (
            <div key={w} className={`wall wall-${w}`} />
          ))}
        </div>
      ))}
    </div>
  );
});
