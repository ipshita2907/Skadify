// The six trinkets that drop onto the mini-pegboard on the loading screen.
// Users can customize these; the choice is saved locally.
const STORAGE = "skadify:loader-icons";

export const DEFAULT_LOADER_ICONS = ["🪴", "⭐", "🦋", "💎", "🐚", "📌"];
export const LOADER_SLOTS = DEFAULT_LOADER_ICONS.length;

export function getLoaderIcons(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length === LOADER_SLOTS) {
        return parsed.map((x) => String(x));
      }
    }
  } catch {
    /* ignore */
  }
  return [...DEFAULT_LOADER_ICONS];
}

export function setLoaderIcons(icons: string[]) {
  try {
    localStorage.setItem(STORAGE, JSON.stringify(icons.slice(0, LOADER_SLOTS)));
  } catch {
    /* ignore */
  }
}
