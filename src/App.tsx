import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ControlsBar } from "./components/ControlsBar";
import { GalaxyPicker } from "./components/GalaxyPicker";
import { Overlay } from "./components/Overlay";
import { Toast } from "./components/Toast";
import { Tunnel } from "./components/Tunnel";
import { EngineAudio } from "./engine/audio";
import { Starfield } from "./engine/starfield";
import { decodeImage, setTunnelRate } from "./engine/tunnel";
import { BUILT_IN, DEFAULT_ACCENT, DEFAULT_TRACK, type Galaxy } from "./lib/galaxies";
import { KEYS, loadJSON, saveJSON } from "./lib/storage";

// Hyperspace jump: whoosh once when you push up past lightspeed, re-arm on slow-down
const JUMP_SPEED = 25;
const JUMP_REARM = 20;
// How long the stage's opacity transition takes before the heavy layers can be freed
const FADE_MS = 260;

export default function App() {
  const reducedMotion = useMemo(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    [],
  );

  const [engaged, setEngaged] = useState(false);
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [gentleDrift, setGentleDrift] = useState(reducedMotion);
  const [soundOn, setSoundOn] = useState(false);
  const [customGalaxies, setCustomGalaxies] = useState<Galaxy[]>(() =>
    loadJSON<Galaxy[]>(KEYS.galaxies, []),
  );
  const [pickerOpen, setPickerOpen] = useState(false);
  const [stageDimmed, setStageDimmed] = useState(false);
  const [stageFreed, setStageFreed] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const galaxies = useMemo(() => [...BUILT_IN, ...customGalaxies], [customGalaxies]);
  const [themeId, setThemeId] = useState(() => {
    const saved = localStorage.getItem(KEYS.theme);
    const all = [...BUILT_IN, ...loadJSON<Galaxy[]>(KEYS.galaxies, [])];
    return saved && all.some((g) => g.id === saved) ? saved : BUILT_IN[0].id;
  });
  const theme = galaxies.find((g) => g.id === themeId) ?? BUILT_IN[0];

  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const starfieldRef = useRef<Starfield | null>(null);
  const jumpArmed = useRef(true);
  const freeTimer = useRef<number | undefined>(undefined);
  const soundArmed = useRef(localStorage.getItem(KEYS.sound) === "on");

  // ── Engine lifecycle ──────────────────────────────────────────────────────
  useEffect(() => {
    const sf = new Starfield(canvasRef.current!);
    starfieldRef.current = sf;
    return () => {
      sf.dispose();
      starfieldRef.current = null;
    };
  }, []);

  // ── Theme → CSS vars + starfield tint (texture pre-decoded by callers) ───
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--wall-texture", `url("${theme.texture}")`);
    root.style.setProperty("--accent", theme.accent || DEFAULT_ACCENT);
    root.style.setProperty("--track", theme.track || DEFAULT_TRACK);
    starfieldRef.current?.setTint(theme.accent || DEFAULT_ACCENT);
    localStorage.setItem(KEYS.theme, theme.id);
  }, [theme]);

  // ── Speed → tunnel playbackRate, starfield, engine audio ────────────────
  useEffect(() => {
    if (stageRef.current) setTunnelRate(stageRef.current, speed, gentleDrift);
    starfieldRef.current?.setSpeed(gentleDrift ? 0.2 : speed);
    EngineAudio.setSpeed(gentleDrift ? 1 : speed);
  }, [speed, gentleDrift]);

  // Jump whoosh with hysteresis — keyed on speed alone so toggling sound or
  // engaging never fires it by itself.
  const soundOnRef = useRef(soundOn);
  soundOnRef.current = soundOn;
  const engagedRef = useRef(engaged);
  engagedRef.current = engaged;
  useEffect(() => {
    if (!soundOnRef.current || !engagedRef.current) return;
    if (jumpArmed.current && speed >= JUMP_SPEED) {
      EngineAudio.jump();
      jumpArmed.current = false;
    } else if (!jumpArmed.current && speed < JUMP_REARM) {
      jumpArmed.current = true;
    }
  }, [speed]);

  const userSetSpeed = useCallback((v: number) => {
    setGentleDrift(false);
    setSpeed(Math.min(30, Math.max(1, v)));
  }, []);

  // ── Sound ────────────────────────────────────────────────────────────────
  const setSound = useCallback((on: boolean) => {
    setSoundOn(on);
    localStorage.setItem(KEYS.sound, on ? "on" : "off");
    EngineAudio.setMuted(!on);
  }, []);

  // ── Engage (the audio-unlock user gesture) ───────────────────────────────
  const engage = useCallback(() => {
    setEngaged(true);
    starfieldRef.current?.start();
    if (soundArmed.current) setSound(true);
  }, [setSound]);

  // ── Fullscreen ───────────────────────────────────────────────────────────
  const fullscreenSupported = !!document.documentElement.requestFullscreen;
  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen();
  }, []);

  // ── Keyboard shortcuts ───────────────────────────────────────────────────
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (pickerOpen) return; // dialog owns the keyboard while open
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
      if (e.key === "ArrowUp" || e.key === "ArrowRight") userSetSpeed(speed + 1);
      else if (e.key === "ArrowDown" || e.key === "ArrowLeft") userSetSpeed(speed - 1);
      else if (e.key === "f" || e.key === "F") toggleFullscreen();
      else if (e.key === "m" || e.key === "M") setSound(!soundOn);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pickerOpen, speed, soundOn, userSetSpeed, toggleFullscreen, setSound]);

  // ── Tab hidden → pause everything ────────────────────────────────────────
  useEffect(() => {
    const onVis = () => {
      setPaused(document.hidden);
      if (!engagedRef.current) return;
      if (document.hidden) {
        starfieldRef.current?.stop();
        EngineAudio.suspend();
      } else {
        if (!pickerOpen) starfieldRef.current?.start();
        EngineAudio.resume();
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [pickerOpen]);

  // ── Galaxy picker open/close with smooth scene handoff ──────────────────
  // Open: fade the stage out, then free the wall textures + stop the
  // starfield so the NASA gallery never decodes on top of the full scene
  // (the mobile OOM that used to reload the tab). Close: restore textures,
  // wait for decode, then fade back in — no pops, playbackRate preserved.
  const openPicker = useCallback(() => {
    setPickerOpen(true);
    setStageDimmed(true);
    window.clearTimeout(freeTimer.current);
    freeTimer.current = window.setTimeout(() => {
      setStageFreed(true);
      starfieldRef.current?.stop();
    }, FADE_MS);
  }, []);

  const closePicker = useCallback(
    async (nextTexture?: string) => {
      setPickerOpen(false);
      window.clearTimeout(freeTimer.current);
      setStageFreed(false);
      await decodeImage(nextTexture ?? theme.texture); // cached → instant
      setStageDimmed(false);
      if (engagedRef.current && !document.hidden) starfieldRef.current?.start();
    },
    [theme.texture],
  );

  // ── Custom galaxies ──────────────────────────────────────────────────────
  const applyCustom = useCallback(
    (texture: string, label: string) => {
      const g: Galaxy = {
        id: "custom-" + Date.now(),
        name: label || "My Galaxy",
        texture,
        accent: DEFAULT_ACCENT,
        track: DEFAULT_TRACK,
      };
      const next = [...customGalaxies, g];
      setCustomGalaxies(next);
      if (!saveJSON(KEYS.galaxies, next)) {
        setToast("Storage is full — this galaxy will last for this visit only.");
      }
      setThemeId(g.id);
      void closePicker(texture);
    },
    [customGalaxies, closePicker],
  );

  // Built-in theme switch: pre-decode so the walls never paint half an image
  const switchTheme = useCallback(
    (id: string) => {
      const g = galaxies.find((x) => x.id === id);
      if (!g) return;
      void decodeImage(g.texture).then(() => setThemeId(id));
    },
    [galaxies],
  );

  const stageClass = [
    "stage",
    engaged && "engaged",
    paused && "paused",
    stageDimmed && "dimmed",
    stageFreed && "freed",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <>
      <div ref={stageRef} className={stageClass}>
        <Tunnel />
        <canvas id="stars" ref={canvasRef} />
      </div>

      {!engaged && <Overlay reducedMotion={reducedMotion} onEngage={engage} />}

      <ControlsBar
        speed={speed}
        onSpeed={userSetSpeed}
        soundOn={soundOn}
        onSound={() => setSound(!soundOn)}
        themeId={themeId}
        galaxies={galaxies}
        onTheme={switchTheme}
        onAddGalaxy={openPicker}
        fullscreenSupported={fullscreenSupported}
        onFullscreen={toggleFullscreen}
      />

      <GalaxyPicker
        open={pickerOpen}
        onClose={() => void closePicker()}
        onApply={applyCustom}
        onError={setToast}
      />

      {toast && <Toast message={toast} onDone={() => setToast(null)} />}
    </>
  );
}
