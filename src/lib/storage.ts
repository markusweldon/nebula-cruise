// localStorage keys are unchanged from v1 so visitors keep their saved theme,
// sound preference, and custom galaxies across the redesign.
export const KEYS = {
  theme: "nebula.theme",
  sound: "nebula.sound",
  galaxies: "nebula.galaxies",
} as const;

export function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function saveJSON(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false; // over quota (big data URLs) — caller keeps it session-only
  }
}
