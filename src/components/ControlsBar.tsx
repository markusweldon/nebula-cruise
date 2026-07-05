import type { Galaxy } from "../lib/galaxies";

interface Props {
  speed: number;
  onSpeed: (v: number) => void;
  soundOn: boolean;
  onSound: () => void;
  themeId: string;
  galaxies: Galaxy[];
  onTheme: (id: string) => void;
  onAddGalaxy: () => void;
  fullscreenSupported: boolean;
  onFullscreen: () => void;
}

const iconBtn =
  "grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border border-white/10 bg-white/5 text-lg text-white transition hover:border-[var(--accent)] hover:bg-white/10 active:scale-95";

export function ControlsBar({
  speed,
  onSpeed,
  soundOn,
  onSound,
  themeId,
  galaxies,
  onTheme,
  onAddGalaxy,
  fullscreenSupported,
  onFullscreen,
}: Props) {
  const fill = ((speed - 1) / 29) * 100;
  return (
    <div className="fixed bottom-[calc(env(safe-area-inset-bottom)+16px)] left-1/2 z-30 flex w-[calc(100%-24px)] max-w-xl -translate-x-1/2 flex-wrap items-center justify-center gap-3 rounded-3xl border border-white/10 bg-black/45 px-5 py-3.5 shadow-[0_10px_50px_rgba(0,0,0,0.6)] backdrop-blur-2xl sm:w-auto sm:min-w-[540px] sm:flex-nowrap sm:rounded-full">
      <div className="order-first w-full sm:order-none sm:w-auto sm:flex-1">
        <label
          htmlFor="speedRange"
          className="mb-1.5 block text-center font-display text-[0.65rem] tracking-[0.3em] text-white/80"
        >
          WARP {speed.toFixed(1)}
        </label>
        <input
          type="range"
          id="speedRange"
          className="warp-slider"
          min={1}
          max={30}
          step={0.1}
          value={speed}
          style={{ "--fill": `${fill}%` } as React.CSSProperties}
          aria-label="Hyperspace speed"
          aria-valuetext={`warp ${speed.toFixed(1)}`}
          onChange={(e) => onSpeed(parseFloat(e.target.value))}
        />
      </div>
      <button
        type="button"
        id="soundToggle"
        aria-label="Toggle sound"
        aria-pressed={soundOn}
        onClick={onSound}
        className={`${iconBtn} ${soundOn ? "border-[var(--accent)] bg-white/10" : ""}`}
      >
        {soundOn ? "🔊" : "🔇"}
      </button>
      <select
        id="theme"
        aria-label="Galaxy theme"
        value={themeId}
        onChange={(e) => onTheme(e.target.value)}
        className="glass-select h-11 min-w-0 cursor-pointer rounded-full border border-white/10 bg-white/5 pl-4 pr-9 font-display text-[0.7rem] tracking-wider text-white transition hover:border-[var(--accent)]"
      >
        {galaxies.map((g) => (
          <option key={g.id} value={g.id}>
            {g.name}
          </option>
        ))}
      </select>
      <button
        type="button"
        id="addGalaxyBtn"
        aria-label="Add your own galaxy"
        title="Add your own galaxy"
        onClick={onAddGalaxy}
        className={iconBtn}
      >
        ＋
      </button>
      {fullscreenSupported && (
        <button
          type="button"
          id="fullscreenToggle"
          aria-label="Toggle fullscreen"
          onClick={onFullscreen}
          className={iconBtn}
        >
          ⛶
        </button>
      )}
    </div>
  );
}
