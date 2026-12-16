import { SafetyAlertEntry, SavedStoryEntry, WorldId, WorldProgress } from '../types/game';

const STORIES_KEY = 'nafas_saved_stories_v1';
const PROGRESS_KEY = 'nafas_world_progress_v1';
const PREFS_KEY = 'nafas_user_prefs_v1';
const ALERTS_KEY = 'nafas_safety_alerts_v1';
const QUESTS_KEY = 'nafas_assigned_quests_v1';

export const API_BASE = ((import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_BASE_URL || '').replace(/\/$/, '');

export function apiUrl(path: string): string {
  return `${API_BASE}${path}`;
}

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
  // Strict Opt-In by default: sharedWithTherapist is false unless explicitly opted in
  const next = [{ ...entry, sharedWithTherapist: entry.sharedWithTherapist === true }, ...existing].slice(0, 16);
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

export function updateStoryPostMood(
  id: string,
  postMoodScore: number,
): SavedStoryEntry[] {
  const existing = loadSavedStories();
  const next = existing.map((item) =>
    item.id === id ? { ...item, postMoodScore } : item,
  );
  try {
    localStorage.setItem(STORIES_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function toggleStoryTherapistShare(id: string): SavedStoryEntry[] {
  const existing = loadSavedStories();
  const next = existing.map((item) =>
    item.id === id
      ? { ...item, sharedWithTherapist: item.sharedWithTherapist === true ? false : true }
      : item,
  );
  try {
    localStorage.setItem(STORIES_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function computeWorldEffectiveness(
  onlySharedWithTherapist = false,
): Partial<Record<WorldId, { avgDelta: number; count: number }>> {
  const stories = loadSavedStories().filter((s) =>
    onlySharedWithTherapist ? s.sharedWithTherapist === true : true,
  );
  const sums: Partial<Record<WorldId, { total: number; count: number }>> = {};
  for (const s of stories) {
    if (typeof s.preMoodScore === 'number' && typeof s.postMoodScore === 'number') {
      const delta = s.postMoodScore - s.preMoodScore;
      const cur = sums[s.worldId] ?? { total: 0, count: 0 };
      sums[s.worldId] = { total: cur.total + delta, count: cur.count + 1 };
    }
  }
  const out: Partial<Record<WorldId, { avgDelta: number; count: number }>> = {};
  for (const [wId, val] of Object.entries(sums)) {
    if (val && val.count > 0) {
      out[wId as WorldId] = {
        avgDelta: Number((val.total / val.count).toFixed(1)),
        count: val.count,
      };
    }
  }
  return out;
}

export function loadSafetyAlerts(): SafetyAlertEntry[] {
  try {
    const raw = localStorage.getItem(ALERTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function pushSafetyAlert(triggerExcerpt: string, patientName = 'Live Patient Session'): SafetyAlertEntry[] {
  const existing = loadSafetyAlerts();
  const alert: SafetyAlertEntry = {
    id: `alert_${Date.now()}`,
    createdAt: new Date().toISOString(),
    patientName,
    triggerExcerpt: triggerExcerpt.slice(0, 140),
    resolved: false,
  };
  const next = [alert, ...existing].slice(0, 10);
  try {
    localStorage.setItem(ALERTS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function resolveSafetyAlert(id: string): SafetyAlertEntry[] {
  const next = loadSafetyAlerts().map((a) => (a.id === id ? { ...a, resolved: true } : a));
  try {
    localStorage.setItem(ALERTS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function loadAssignedDoctorQuests(): string[] {
  try {
    const raw = localStorage.getItem(QUESTS_KEY);
    if (!raw) return ['Brain-Dump Writing (5 min)'];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : ['Brain-Dump Writing (5 min)'];
  } catch {
    return ['Brain-Dump Writing (5 min)'];
  }
}

export function addAssignedDoctorQuest(title: string): string[] {
  const existing = loadAssignedDoctorQuests();
  const next = [title, ...existing.filter((q) => q !== title)].slice(0, 6);
  try {
    localStorage.setItem(QUESTS_KEY, JSON.stringify(next));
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

// Optional cross-device sync when running against the Express backend (server.ts).
// Silently no-ops when hosted on static GitHub Pages.
// Clinician token lives only in this tab's sessionStorage (typed by the clinician, never bundled).
const CLINICIAN_TOKEN_KEY = 'nafas_clinician_token';

export function getClinicianToken(): string {
  try {
    return sessionStorage.getItem(CLINICIAN_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setClinicianToken(token: string): void {
  try {
    if (token) sessionStorage.setItem(CLINICIAN_TOKEN_KEY, token);
    else sessionStorage.removeItem(CLINICIAN_TOKEN_KEY);
  } catch {
    // Ignore storage errors
  }
}

/** offline: no backend · patient: backend reachable, no clinician access · clinician: full access */
export type ServerSyncMode = 'offline' | 'patient' | 'clinician';

export async function fetchServerClinicalState(): Promise<{
  synced: boolean;
  mode: ServerSyncMode;
  authRejected?: boolean;
  stories?: SavedStoryEntry[];
  safetyAlerts?: SafetyAlertEntry[];
  assignedQuests?: string[];
}> {
  let authRejected = false;
  const token = getClinicianToken();
  try {
    if (token) {
      const res = await fetch(apiUrl('/api/clinical-state'), {
        headers: { Authorization: `Bearer ${token}` },
      });
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) {
        const data = await res.json();
        return {
          synced: true,
          mode: 'clinician',
          stories: Array.isArray(data.stories) ? data.stories : undefined,
          safetyAlerts: Array.isArray(data.safetyAlerts) ? data.safetyAlerts : undefined,
          assignedQuests: Array.isArray(data.assignedQuests) ? data.assignedQuests : undefined,
        };
      }
      if (res.status === 401 || res.status === 503) {
        authRejected = true;
        setClinicianToken('');
      }
    }
    const res = await fetch(apiUrl('/api/patient/quests'));
    const ct = res.headers.get('content-type') || '';
    if (!res.ok || !ct.includes('application/json')) return { synced: false, mode: 'offline', authRejected };
    const data = await res.json();
    return {
      synced: true,
      mode: 'patient',
      authRejected,
      assignedQuests: Array.isArray(data.assignedQuests) ? data.assignedQuests : undefined,
    };
  } catch {
    return { synced: false, mode: 'offline', authRejected };
  }
}

export async function pushServerClinicalState(
  payload: {
    stories?: SavedStoryEntry[];
    safetyAlerts?: SafetyAlertEntry[];
    assignedQuests?: string[];
  },
  mode: ServerSyncMode,
): Promise<void> {
  if (mode === 'offline') return;
  try {
    const token = getClinicianToken();
    if (mode === 'clinician' && token) {
      await fetch(apiUrl('/api/clinical-state/sync'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      });
      return;
    }
    // Patient devices are write-only: share opt-in stories and new alerts, nothing else.
    await fetch(apiUrl('/api/patient/share'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        stories: (payload.stories ?? []).filter((s) => s.sharedWithTherapist === true),
        safetyAlerts: (payload.safetyAlerts ?? []).filter((a) => !a.resolved),
      }),
    });
  } catch {
    // Static host (GitHub Pages) — local browser storage remains active
  }
}
