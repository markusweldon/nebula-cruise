interface Props {
  reducedMotion: boolean;
  onEngage: () => void;
}

export function Overlay({ reducedMotion, onEngage }: Props) {
  return (
    <div className="fixed inset-0 z-40 flex flex-col items-center justify-center gap-6 bg-black/85 p-6 text-center backdrop-blur-sm">
      <h1 className="font-display text-4xl font-semibold tracking-[0.25em] text-white drop-shadow-[0_0_18px_rgba(255,255,255,0.45)] sm:text-5xl">
        🚀 NEBULA CRUISE
      </h1>
      <p className="max-w-md text-sm leading-relaxed text-amber-300/90">
        ⚠️ Fast-moving, flashing visuals ahead. If you have photosensitive
        epilepsy or get motion sick, please be careful out there.
      </p>
      {reducedMotion && (
        <p className="text-sm text-sky-300">
          Reduced-motion detected — starting at a gentle drift.
        </p>
      )}
      <button
        type="button"
        id="engage"
        onClick={onEngage}
        className="cursor-pointer rounded-full bg-gradient-to-br from-purple-800 to-[var(--accent)] px-10 py-4 font-display text-lg tracking-[0.2em] text-white shadow-[0_0_28px_color-mix(in_srgb,var(--accent)_60%,transparent)] transition hover:scale-105 hover:shadow-[0_0_40px_color-mix(in_srgb,var(--accent)_80%,transparent)] active:scale-100"
      >
        ENGAGE HYPERDRIVE
      </button>
      <p className="text-xs tracking-[0.2em] text-white/40">
        ↑ ↓ speed · M sound · F fullscreen
      </p>
    </div>
  );
}
