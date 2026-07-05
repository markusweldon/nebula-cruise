// Canvas warp-streak starfield. Streak length comes from per-frame travel,
// so stars are dots at warp 1 and proper light-lines at warp 30.
const FAR = 1000;
const FOCAL = 400;

interface Star {
  x: number;
  y: number;
  z: number;
  pz: number;
}

export class Starfield {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private stars: Star[] = [];
  private speed = 1;
  private tint = { r: 230, g: 230, b: 255 };
  private rafId: number | null = null;
  private lastTime = 0;
  private width = 0;
  private height = 0;
  private onResize = () => this.resize();

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d")!;
    window.addEventListener("resize", this.onResize);
    this.resize();
  }

  private respawn(star: Star, depth?: number): Star {
    star.x = (Math.random() - 0.5) * this.width * 3;
    star.y = (Math.random() - 0.5) * this.height * 3;
    star.z = depth !== undefined ? depth : FAR;
    star.pz = star.z;
    return star;
  }

  private resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = this.width * dpr;
    this.canvas.height = this.height * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = this.width < 600 ? 180 : 350;
    while (this.stars.length < count) {
      this.stars.push(this.respawn({ x: 0, y: 0, z: 0, pz: 0 }, Math.random() * (FAR - 1) + 1));
    }
    this.stars.length = count;
  }

  private frame = (t: number) => {
    this.rafId = requestAnimationFrame(this.frame);
    // Clamp dt so a background-tab resume doesn't smear stars across the screen
    const dt = Math.min((t - this.lastTime) / 1000, 0.05);
    this.lastTime = t;
    const velocity = 40 + this.speed * 60;
    const cx = this.width / 2;
    const cy = this.height / 2;
    const ctx = this.ctx;

    ctx.clearRect(0, 0, this.width, this.height);
    ctx.lineCap = "round";

    for (const s of this.stars) {
      s.pz = s.z;
      s.z -= velocity * dt;
      if (s.z <= 1) {
        this.respawn(s);
        continue;
      }
      const k = FOCAL / s.z;
      const sx = cx + s.x * k;
      const sy = cy + s.y * k;
      if (sx < -50 || sx > this.width + 50 || sy < -50 || sy > this.height + 50) {
        this.respawn(s);
        continue;
      }
      const depth = 1 - s.z / FAR; // 0 = far, 1 = in your face
      const pk = FOCAL / s.pz;
      ctx.strokeStyle =
        "rgba(" + this.tint.r + "," + this.tint.g + "," + this.tint.b + "," +
        (0.2 + depth * 0.8).toFixed(2) + ")";
      ctx.lineWidth = 0.5 + depth * 2;
      ctx.beginPath();
      ctx.moveTo(cx + s.x * pk, cy + s.y * pk);
      ctx.lineTo(sx, sy);
      ctx.stroke();
    }
  };

  start() {
    if (this.rafId !== null) return;
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.frame);
  }

  stop() {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.rafId = null;
  }

  setSpeed(value: number) {
    this.speed = value;
  }

  setTint(hex: string) {
    // "#rrggbb" → rgb, lightened halfway to white so streaks stay starry
    const n = parseInt(hex.slice(1), 16);
    this.tint = {
      r: Math.round((((n >> 16) & 255) + 255) / 2),
      g: Math.round((((n >> 8) & 255) + 255) / 2),
      b: Math.round(((n & 255) + 255) / 2),
    };
  }

  dispose() {
    this.stop();
    window.removeEventListener("resize", this.onResize);
  }
}
