// Drive speed via the Web Animations API playbackRate instead of swapping
// animation-duration — the latter re-maps elapsed time and snaps the tunnel.
// The CSS --duration stays put as each animation's base; we just scale rate,
// so the half-cycle cross-fade offset (a delay ratio) is preserved too.
export function setTunnelRate(root: HTMLElement, speed: number, gentleDrift: boolean) {
  root.querySelectorAll<HTMLElement>(".wrap, .wall").forEach((el) => {
    el.getAnimations().forEach((a) => {
      if (gentleDrift) {
        a.updatePlaybackRate(1);
        return;
      }
      const timing = a.effect?.getTiming();
      const baseMs = typeof timing?.duration === "number" ? timing.duration : 30000;
      a.updatePlaybackRate(baseMs / ((31 - speed) * 1000));
    });
  });
}

// Fully load + decode an image before it's painted anywhere, so wall textures
// never pop in half-rendered. Resolves false if the image can't load.
export async function decodeImage(url: string): Promise<boolean> {
  const img = new Image();
  img.src = url;
  try {
    await img.decode();
    return true;
  } catch {
    return false;
  }
}
