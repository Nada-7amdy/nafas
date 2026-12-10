import { SavedStoryEntry, WorldId, WorldProgress } from '../types/game';

const STORIES_KEY = 'auraforge_saved_stories_v1';
const PROGRESS_KEY = 'auraforge_world_progress_v1';
const PREFS_KEY = 'auraforge_user_prefs_v1';

export function loadSavedStories(): SavedStoryEntry[] {
  try {
    const raw = localStorage.getItem(STORIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveStoryEntry(entry: SavedStoryEntry): SavedStoryEntry[] {
  const existing = loadSavedStories();
  const next = [entry, ...existing].slice(0, 12);
  try {
    localStorage.setItem(STORIES_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function updateStoryFeedback(
  id: string,
  feedback: 'great' | 'okay' | 'different',
): SavedStoryEntry[] {
  const existing = loadSavedStories();
  const next = existing.map((item) =>
    item.id === id ? { ...item, feedback } : item,
  );
  try {
    localStorage.setItem(STORIES_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function deleteStoryEntry(id: string): SavedStoryEntry[] {
  const next = loadSavedStories().filter((item) => item.id !== id);
  try {
    localStorage.setItem(STORIES_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function clearAllStories(): SavedStoryEntry[] {
  try {
    localStorage.removeItem(STORIES_KEY);
  } catch {
    // Ignore storage errors
  }
  return [];
}

export function loadWorldProgress(): Partial<Record<WorldId, WorldProgress>> {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) || {};
  } catch {
    return {};
  }
}

export function recordWorldSession(
  worldId: WorldId,
  score: number,
  unlockedItem?: string,
): Partial<Record<WorldId, WorldProgress>> {
  const all = loadWorldProgress();
  const prev = all[worldId] ?? { bestScore: 0, plays: 0, unlocks: [] };
  const nextUnlocks =
    unlockedItem && !prev.unlocks.includes(unlockedItem)
      ? [...prev.unlocks, unlockedItem]
      : prev.unlocks;

  const updated: Partial<Record<WorldId, WorldProgress>> = {
    ...all,
    [worldId]: {
      bestScore: Math.max(prev.bestScore, Math.round(score)),
      plays: prev.plays + 1,
      unlocks: nextUnlocks,
    },
  };
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage errors
  }
  return updated;
}

export function loadUserPreferences(): string[] {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveUserPreferences(prefs: string[]): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs.slice(0, 6)));
  } catch {
    // Ignore storage errors
  }
}
