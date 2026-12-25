import { SavedSession, ThemeId, VisualizerMode } from "../types";

const SESSIONS_KEY = "codelyrics_sessions_v1";
const PREFS_KEY = "codelyrics_prefs_v1";

export interface StudioPrefs {
  theme: ThemeId;
  visualizerMode: VisualizerMode;
  autoScroll: boolean;
  showTimestamps: boolean;
  rainIntensity: number; // 0 = off, 1 = subtle, 2 = full
}

const DEFAULT_PREFS: StudioPrefs = {
  theme: "matrix",
  visualizerMode: "bars",
  autoScroll: true,
  showTimestamps: true,
  rainIntensity: 1,
};

export function loadSessions(): SavedSession[] {
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSessions(sessions: SavedSession[]): void {
  try {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions.slice(0, 30)));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function loadPrefs(): StudioPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function savePrefs(prefs: StudioPrefs): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors cleanly
  }
}
