import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Bot,
  Brain,
  CheckCircle2,
  ClipboardList,
  FileText,
  Lock,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { SafetyAlertEntry, SavedStoryEntry, WorldId } from '../types/game';
import { WORLDS } from '../data/worlds';
import { apiUrl, computeWorldEffectiveness, type ServerSyncMode } from '../utils/storage';
import {
  LiveClinicalAnalysis,
  synthesizeLocalClinicalCopilot,
} from '../utils/vectorRag';

interface TherapistDashboardModalProps {
  savedStories: SavedStoryEntry[];
  safetyAlerts?: SafetyAlertEntry[];
  onResolveSafetyAlert?: (id: string) => void;
  onSimulateSafetyAlert?: () => void;
  onClose: () => void;
  onAssignQuestToPatient?: (questTitle: string) => void;
  serverSyncMode?: ServerSyncMode;
  clinicianAuthError?: boolean;
  onUnlockClinician?: (token: string) => Promise<boolean>;
  onLockClinician?: () => void;
}

interface PatientProfile {
  id: string;
  name: string;
  age: number;
  isLiveUser?: boolean;
  riskLevel: 'green' | 'amber' | 'red';
  interests: string[];
  goals: string[];
  moodTimeline: { day: string; mood: string; score: number }[];
  latestVenting: string;
  aiMood: { label: string; confidence: number; themes: string[] };
  recommendedWorld: WorldId;
  recommendedReason: string;
  tasksCompleted: string;
}

const DEMO_PATIENTS: PatientProfile[] = [
  {
    id: 'p1',
    name: 'Sara A.',
    age: 27,
    riskLevel: 'amber',
    interests: ['cats', 'baking', 'cozy games'],
    goals: ['Reduce social anxiety', 'Improve sleep wind-down'],
    moodTimeline: [
      { day: 'Mon', mood: 'Calm', score: 7 },
      { day: 'Tue', mood: 'Tense', score: 4 },
      { day: 'Wed', mood: 'Anxious', score: 3 },
      { day: 'Thu', mood: 'Tense', score: 4 },
      { day: 'Fri', mood: 'Okay', score: 6 },
    ],
    latestVenting:
      'Everyone at work seems to be judging me after the presentation. I keep replaying it and I cannot switch my brain off.',
    aiMood: {
      label: 'Anxious',
      confidence: 0.72,
      themes: ['work stress', 'fear of judgment', 'rumination'],
    },
    recommendedWorld: 'cat_cafe',
    recommendedReason:
      'Low-Arousal Grounding: caring for expressive cats helps lower racing thoughts.',
    tasksCompleted: '4 / 5 this week',
  },
  {
    id: 'p2',
    name: 'Omar K.',
    age: 31,
    riskLevel: 'green',
    interests: ['fantasy stories', 'boxing', 'football'],
    goals: ['Channel workplace frustration constructively', 'Assertive communication'],
    moodTimeline: [
      { day: 'Mon', mood: 'Steady', score: 6 },
      { day: 'Tue', mood: 'Frustrated', score: 3 },
      { day: 'Wed', mood: 'Focused', score: 6 },
      { day: 'Thu', mood: 'Calm', score: 7 },
      { day: 'Fri', mood: 'Confident', score: 8 },
    ],
    latestVenting:
      'My manager took credit for my work again. I felt furious and invisible during the review.',
    aiMood: {
      label: 'Frustrated',
      confidence: 0.81,
      themes: ['recognition', 'injustice', 'boundaries'],
    },
    recommendedWorld: 'boxing',
    recommendedReason:
      'Somatic Tension Release: rhythmic non-graphic boxing rounds channel anger safely.',
    tasksCompleted: '5 / 5 this week',
  },
  {
    id: 'p3',
    name: 'Youssef M.',
    age: 24,
    riskLevel: 'green',
    interests: ['space', 'ocean documentaries', 'sci-fi'],
    goals: ['Build daily focus routine', 'Reduce restlessness'],
    moodTimeline: [
      { day: 'Mon', mood: 'Restless', score: 5 },
      { day: 'Tue', mood: 'Curious', score: 7 },
      { day: 'Wed', mood: 'Focused', score: 7 },
      { day: 'Thu', mood: 'Calm', score: 8 },
      { day: 'Fri', mood: 'Energized', score: 8 },
    ],
    latestVenting:
      'I feel stuck in the same routine and my mind keeps bouncing between ten unfinished tasks.',
    aiMood: {
      label: 'Restless',
      confidence: 0.68,
      themes: ['routine fatigue', 'scattered focus', 'novelty seeking'],
    },
    recommendedWorld: 'deep_sea',
    recommendedReason:
      'Behavioral Activation & Flow: breathing-paced underwater exploration restores focus.',
    tasksCompleted: '4 / 4 this week',
  },
];

const QUEST_LIBRARY = [
  {
    title: 'Brain-Dump Writing (5 min)',
    desc: 'Free-write unfiltered thoughts before sleep, then release them.',
  },
  {
    title: 'CBT Thought Record',
    desc: 'Capture an automatic thought, check the evidence, and reframe gently.',
  },
  {
    title: 'Sunlit Garden Grounding',
    desc: '10 minutes of paced breathing + planting in the Relaxing Garden world.',
  },
  {
    title: 'Gratitude Trio',
    desc: 'Log 3 small moments of relief or kindness from today.',
  },
];

export const TherapistDashboardModal: React.FC<TherapistDashboardModalProps> = ({
  savedStories,
  safetyAlerts = [],
  onResolveSafetyAlert,
  onSimulateSafetyAlert,
  onClose,
  onAssignQuestToPatient,
  serverSyncMode = 'offline',
  clinicianAuthError = false,
  onUnlockClinician,
  onLockClinician,
}) => {
  const [tokenInput, setTokenInput] = useState<string>('');
  const [unlocking, setUnlocking] = useState<boolean>(false);
  const [unlockFailed, setUnlockFailed] = useState<boolean>(false);
  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUnlockClinician || !tokenInput.trim()) return;
    setUnlocking(true);
    const ok = await onUnlockClinician(tokenInput);
    setUnlocking(false);
    setUnlockFailed(!ok);
    if (ok) setTokenInput('');
  };
  const sharedLiveStories = useMemo(
    () => savedStories.filter((s) => s.sharedWithTherapist === true),
    [savedStories],
  );
  const unresolvedAlerts = useMemo(
    () => safetyAlerts.filter((a) => !a.resolved),
    [safetyAlerts],
  );
  // Strictly compute mood-delta weights ONLY over opt-in shared stories (zero private leakage!)
  const worldEffectiveness = useMemo(() => computeWorldEffectiveness(true), [savedStories]);

  // Build a live dynamic patient profile ONLY from opt-in shared stories (with real recorded scores only!)
  const patientsList: PatientProfile[] = useMemo(() => {
    if (sharedLiveStories.length === 0) return DEMO_PATIENTS;
    const latest = sharedLiveStories[0];
    const realPts: { day: string; mood: string; score: number }[] = [];
    for (const [idx, s] of [...sharedLiveStories].slice(0, 4).reverse().entries()) {
      if (typeof s.preMoodScore === 'number') {
        realPts.push({ day: `#${idx + 1} Pre`, mood: 'Baseline', score: s.preMoodScore });
      }
      if (typeof s.postMoodScore === 'number') {
        realPts.push({ day: `#${idx + 1} Post`, mood: 'Post-Play', score: s.postMoodScore });
      }
    }
    const livePatient: PatientProfile = {
      id: 'live_user',
      name: 'Live Opt-In Patient (You)',
      age: 24,
      isLiveUser: true,
      riskLevel: unresolvedAlerts.length > 0 ? 'red' : 'green',
      interests: ['opt-in check-in', latest.interventionStrategy || 'adaptive play'],
      goals: ['Between-session emotional regulation', 'Closed-loop mood tracking'],
      moodTimeline: realPts,
      latestVenting: latest.storySnippet,
      aiMood: {
        label: latest.moodLabels[0] || 'Reflective',
        confidence: 0.84,
        themes: [latest.interventionStrategy || 'Agentic World Actuation'],
      },
      recommendedWorld: latest.worldId,
      recommendedReason: `Actuated by 4-Agent Pipeline (${latest.gameTitle}).`,
      tasksCompleted: `${sharedLiveStories.length} opt-in check-in(s)`,
    };
    return [livePatient, ...DEMO_PATIENTS];
  }, [sharedLiveStories, unresolvedAlerts.length]);

  const [selectedPatientId, setSelectedPatientId] = useState<string>(patientsList[0].id);
  const [aiTab, setAiTab] = useState<'summary' | 'soap' | 'similar'>('summary');
  const [selectedQuest, setSelectedQuest] = useState<string>(QUEST_LIBRARY[0].title);
  const [customNote, setCustomNote] = useState<string>(
    'Write for 5 minutes about what is on your mind. No editing, no judgment.',
  );
  const [assignedQuests, setAssignedQuests] = useState<Record<string, string[]>>({
    p1: ['Brain-Dump Writing (5 min)'],
    live_user: ['Brain-Dump Writing (5 min)'],
  });
  const [toast, setToast] = useState<string | null>(null);
  const [runningCopilot, setRunningCopilot] = useState<boolean>(false);

  const patient =
    patientsList.find((p) => p.id === selectedPatientId) ?? patientsList[0];

  const [clinicalAnalysis, setClinicalAnalysis] = useState<LiveClinicalAnalysis>(() =>
    synthesizeLocalClinicalCopilot(
      patient.name,
      patient.isLiveUser ? sharedLiveStories : [],
      patient.latestVenting,
      safetyAlerts,
    ),
  );

  // Recompute local Cosine Similarity & SOAP notes automatically when patient OR safetyAlerts change
  useEffect(() => {
    setClinicalAnalysis(
      synthesizeLocalClinicalCopilot(
        patient.name,
        patient.isLiveUser ? sharedLiveStories : [],
        patient.latestVenting,
        safetyAlerts,
      ),
    );
  }, [
    patient.id,
    patient.isLiveUser,
    patient.latestVenting,
    patient.name,
    safetyAlerts,
    sharedLiveStories,
  ]);

  const runLiveClinicianCopilot = async () => {
    setRunningCopilot(true);
    const reflections =
      patient.isLiveUser && sharedLiveStories.length > 0
        ? sharedLiveStories.map((s) => s.storySnippet)
        : [patient.latestVenting];
    const moodDeltas =
      patient.isLiveUser
        ? sharedLiveStories
            .filter((s) => typeof s.preMoodScore === 'number' && typeof s.postMoodScore === 'number')
            .map((s) => ({
              world: s.worldId,
              pre: s.preMoodScore,
              post: s.postMoodScore,
              delta: s.postMoodScore! - s.preMoodScore!,
            }))
        : [];

    try {
      const res = await fetch(apiUrl('/api/clinical-copilot'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientName: patient.name,
          reflections,
          moodDeltas,
          safetyAlerts,
        }),
      });
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) {
        const data = (await res.json()) as LiveClinicalAnalysis;
        setClinicalAnalysis(data);
        setToast('Clinician Copilot updated via live Gemini API + gemini-embedding-2.');
        setTimeout(() => setToast(null), 3500);
        setRunningCopilot(false);
        return;
      }
    } catch {
      // Fall back to deterministic client-side Lexical Concept-Vector Cosine
    }

    const localResult = synthesizeLocalClinicalCopilot(
      patient.name,
      patient.isLiveUser ? sharedLiveStories : [],
      patient.latestVenting,
      safetyAlerts,
    );
    setClinicalAnalysis(localResult);
    setToast('Offline Fallback: Recomputed template SOAP & 10-D lexical cosine similarity.');
    setTimeout(() => setToast(null), 3500);
    setRunningCopilot(false);
  };

  const handleAssign = () => {
    setAssignedQuests((prev) => ({
      ...prev,
      [patient.id]: [selectedQuest, ...(prev[patient.id] ?? [])],
    }));
    onAssignQuestToPatient?.(selectedQuest);
    setToast(`Assigned "${selectedQuest}" to ${patient.name} — synced live to Story Studio!`);
    setTimeout(() => setToast(null), 3500);
  };

  const riskBadge = (level: 'green' | 'amber' | 'red') => {
    if (level === 'red') return 'bg-rose-500/20 text-rose-300 border-rose-400/40';
    if (level === 'amber') return 'bg-amber-500/20 text-amber-300 border-amber-400/40';
    return 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#050811]/90 p-3 md:p-6 overflow-hidden">
      <div className="relative w-full max-w-6xl h-[92vh] rounded-2xl border border-white/15 bg-[#0b101d] text-slate-100 shadow-2xl flex flex-col overflow-hidden">
        {/* Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-white/10 bg-[#080c17]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-400/15 border border-emerald-400/30 flex items-center justify-center text-emerald-300">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display font-bold text-base text-white">
                  Nafas (نَفَس) · Agentic Clinician Dashboard
                </h2>
                <span className="px-2 py-0.5 text-[10px] font-mono uppercase rounded-full bg-sky-400/15 text-sky-300 border border-sky-400/30">
                  SOAP + Vector Cosine RAG
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Assigned Therapist Portal · Human-in-the-Loop Decision Support (Single-Device / LAN Sync Demo)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {onSimulateSafetyAlert && (
              <button
                type="button"
                onClick={onSimulateSafetyAlert}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-rose-400/35 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20 transition-colors"
              >
                <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                Trigger Safety Interrupt Test
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-white/10 hover:bg-white/15 text-white transition-colors"
            >
              <X className="w-4 h-4" />
              Back to Patient View
            </button>
          </div>
        </div>

        {/* Clinician server access (token typed by the clinician, kept in sessionStorage only) */}
        {serverSyncMode === 'clinician' && (
          <div className="px-5 py-2 bg-emerald-500/10 border-b border-emerald-400/25 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-200">
            <span className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-300" />
              Clinician access verified · shared patient data synced from the secure server
            </span>
            {onLockClinician && (
              <button
                type="button"
                onClick={onLockClinician}
                className="px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/15 text-white font-semibold"
              >
                Lock
              </button>
            )}
          </div>
        )}
        {serverSyncMode === 'patient' && onUnlockClinician && (
          <form
            onSubmit={handleUnlock}
            className="px-5 py-2 bg-amber-500/10 border-b border-amber-400/25 flex flex-wrap items-center gap-2 text-xs text-amber-100"
          >
            <Lock className="w-4 h-4 text-amber-300 shrink-0" />
            <span>Server patient data is locked. Enter the clinician access token to view shared check-ins and alerts:</span>
            <input
              type="password"
              autoComplete="off"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder="Clinician token"
              className="px-2 py-1 rounded-md bg-black/40 border border-white/15 text-white min-w-[180px]"
            />
            <button
              type="submit"
              disabled={unlocking || !tokenInput.trim()}
              className="px-2.5 py-1 rounded-md bg-amber-500 text-black font-semibold disabled:opacity-50"
            >
              {unlocking ? 'Checking…' : 'Unlock'}
            </button>
            {(unlockFailed || clinicianAuthError) && (
              <span className="text-rose-300">Token rejected or clinician access not configured on the server.</span>
            )}
          </form>
        )}

        {/* Live Unresolved Autonomous Safety Alerts */}
        {unresolvedAlerts.map((alert) => (
          <div
            key={alert.id}
            className="px-5 py-2.5 bg-rose-500/20 border-b border-rose-400/50 flex flex-wrap items-center justify-between gap-2 text-xs"
          >
            <div className="flex items-center gap-2 text-rose-100">
              <AlertTriangle className="w-4 h-4 text-rose-300 shrink-0" />
              <span>
                <strong>AUTONOMOUS SAFETY GUARDRAIL ALERT ({alert.patientName}):</strong>{' '}
                Gameplay paused & helpline surfaced. Trigger excerpt: “{alert.triggerExcerpt}”
              </span>
            </div>
            {onResolveSafetyAlert && (
              <button
                type="button"
                onClick={() => onResolveSafetyAlert(alert.id)}
                className="px-2.5 py-1 rounded-md bg-rose-500 text-white hover:bg-rose-400 font-semibold"
              >
                Acknowledge & Log Follow-Up
              </button>
            )}
          </div>
        ))}

        {/* Toast */}
        {toast && (
          <div className="px-5 py-2 bg-emerald-500/15 border-b border-emerald-400/30 text-xs text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-300" />
            {toast}
          </div>
        )}

        {/* Main 3-Column Body */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-y-auto lg:overflow-hidden">
          {/* Left Sidebar: Patient List + Closed-Loop Reinforcement Leaderboard */}
          <aside className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-white/10 p-4 overflow-y-auto space-y-4 bg-[#090e1a]">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-wider">
                <Users className="w-3.5 h-3.5" /> Patients ({patientsList.length})
              </span>
              <span className="text-emerald-300">Consent Sync</span>
            </div>

            <div className="space-y-2">
              {patientsList.map((p) => {
                const active = p.id === patient.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedPatientId(p.id)}
                    className={`w-full text-left p-3 rounded-xl border transition-all ${
                      active
                        ? 'bg-white/10 border-amber-400/50 shadow-md'
                        : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.06]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-white truncate">
                        {p.name}
                      </span>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-mono uppercase rounded-full border shrink-0 ${riskBadge(
                          p.riskLevel,
                        )}`}
                      >
                        {p.isLiveUser ? 'LIVE' : p.riskLevel}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400">
                      <span className="truncate">Mood: {p.aiMood.label}</span>
                      <span className="shrink-0">{p.tasksCompleted}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Historical Mood-Delta Heuristic Weights */}
            <div className="pt-3 border-t border-white/10 space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-sky-300 uppercase tracking-wider">
                <TrendingUp className="w-3.5 h-3.5" />
                Historical Mood-Delta Weights
              </div>
              {Object.keys(worldEffectiveness).length === 0 ? (
                <p className="text-xs text-slate-400 leading-relaxed">
                  Complete a short game session and log your <strong>Post-Session Mood Delta</strong> to watch the Planner Agent learn which interventions work best.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {Object.entries(worldEffectiveness).map(([wId, stat]) =>
                    stat ? (
                      <div
                        key={wId}
                        className="p-2 rounded-lg bg-sky-500/10 border border-sky-400/25 flex items-center justify-between text-xs"
                      >
                        <span className="text-slate-200 font-medium truncate">
                          {WORLDS[wId as WorldId]?.name ?? wId}
                        </span>
                        <span className="font-mono text-emerald-300 shrink-0">
                          {stat.avgDelta >= 0 ? `+${stat.avgDelta}` : stat.avgDelta} avg ({stat.count}x)
                        </span>
                      </div>
                    ) : null,
                  )}
                </div>
              )}
            </div>

            {/* Live Consent-Synced Feed */}
            <div className="pt-3 border-t border-white/10 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-semibold text-amber-300 uppercase tracking-wider">
                <span>Consent-Shared Check-ins</span>
                <span className="font-mono">{sharedLiveStories.length}</span>
              </div>
              {sharedLiveStories.length === 0 ? (
                <p className="text-xs text-slate-400 leading-relaxed">
                  Share a story in <strong>Story Studio</strong> (with consent toggle on) and it syncs here automatically.
                </p>
              ) : (
                <div className="space-y-2">
                  {sharedLiveStories.slice(0, 3).map((s) => (
                    <div
                      key={s.id}
                      className="p-2.5 rounded-lg bg-amber-400/10 border border-amber-400/25 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between text-[10px] text-amber-200">
                        <span className="font-semibold">{WORLDS[s.worldId]?.name ?? s.worldId}</span>
                        <span className="inline-flex items-center gap-1">
                          <Lock className="w-2.5 h-2.5" />
                          {typeof s.preMoodScore === 'number' && typeof s.postMoodScore === 'number'
                            ? `${s.preMoodScore}→${s.postMoodScore}`
                            : 'Shared'}
                        </span>
                      </div>
                      <p className="text-slate-200 line-clamp-2">“{s.storySnippet}”</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>

          {/* Center Column: Patient Timeline, Shared Reflection & Assign Quest */}
          <section className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-white/10 p-5 overflow-y-auto space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-xl font-bold text-white">{patient.name}</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Goals: {patient.goals.join(' · ')}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {patient.interests.map((tag) => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 text-[11px] rounded-md bg-white/5 border border-white/10 text-slate-300"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Mood Trajectory */}
            <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-200">Between-Session Mood Trajectory</span>
                <span className="text-slate-400">Recorded Scores Only (1–10)</span>
              </div>
              {patient.moodTimeline.length === 0 ? (
                <p className="text-xs text-slate-400 py-4">
                  No numeric mood scores logged yet for this opt-in session.
                </p>
              ) : (
                <div
                  className="grid gap-2 items-end h-28 pt-2"
                  style={{
                    gridTemplateColumns: `repeat(${Math.max(1, patient.moodTimeline.length)}, minmax(0, 1fr))`,
                  }}
                >
                  {patient.moodTimeline.map((pt, idx) => (
                    <div
                      key={`${pt.day}_${idx}`}
                      className="flex flex-col items-center gap-1.5 h-full justify-end"
                    >
                      <span className="text-[10px] font-mono text-slate-300">{pt.score}/10</span>
                      <div className="w-full max-w-[36px] bg-white/5 rounded-t-lg overflow-hidden h-16 flex items-end">
                        <div
                          className="w-full rounded-t-lg transition-all"
                          style={{
                            height: `${Math.min(100, Math.max(10, pt.score * 10))}%`,
                            background:
                              pt.score <= 4
                                ? 'linear-gradient(to top, #f59e0b, #fbbf24)'
                                : 'linear-gradient(to top, #10b981, #34d399)',
                          }}
                        />
                      </div>
                      <span className="text-[11px] text-slate-400 truncate max-w-full">{pt.day}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Latest Consent-Shared Reflection */}
            <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-200 inline-flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-amber-300" /> Latest Consent-Shared Reflection
                </span>
                <span className="text-[11px] text-emerald-300 inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" /> Patient Approved
                </span>
              </div>
              <p className="text-sm text-slate-200 italic leading-relaxed">
                “{patient.latestVenting}”
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
                <span className="px-2 py-0.5 rounded-md bg-amber-400/15 text-amber-200 border border-amber-400/30">
                  Signal: {patient.aiMood.label}
                </span>
                {patient.aiMood.themes.map((th) => (
                  <span key={th} className="px-2 py-0.5 rounded-md bg-white/5 text-slate-300">
                    {th}
                  </span>
                ))}
              </div>
              <div className="p-3 rounded-lg bg-sky-500/10 border border-sky-400/25 text-xs text-sky-100">
                <strong>Actuated Intervention:</strong> {WORLDS[patient.recommendedWorld].name} —{' '}
                {patient.recommendedReason}
              </div>
            </div>

            {/* Assign Therapeutic Quest */}
            <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-200 inline-flex items-center gap-1.5">
                  <ClipboardList className="w-3.5 h-3.5 text-emerald-300" /> Assign Between-Session Quest
                </span>
                <span className="text-emerald-300 text-[11px]">Syncs live to Story Studio</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {QUEST_LIBRARY.map((q) => (
                  <button
                    key={q.title}
                    type="button"
                    onClick={() => setSelectedQuest(q.title)}
                    className={`text-left p-2.5 rounded-lg border text-xs transition-colors ${
                      selectedQuest === q.title
                        ? 'bg-emerald-400/15 border-emerald-400/40 text-white'
                        : 'bg-white/[0.02] border-white/10 text-slate-300 hover:bg-white/5'
                    }`}
                  >
                    <div className="font-semibold">{q.title}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{q.desc}</div>
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={customNote}
                onChange={(e) => setCustomNote(e.target.value)}
                placeholder="Personal clinician instruction..."
                className="w-full px-3 py-2 text-xs rounded-lg bg-[#080c17] border border-white/15 text-slate-100 focus:outline-none focus:border-amber-400/50"
              />
              <div className="flex items-center justify-between gap-3">
                <span className="text-[11px] text-slate-400">
                  Assigned: {(assignedQuests[patient.id] ?? []).length}
                </span>
                <button
                  type="button"
                  onClick={handleAssign}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-amber-400 text-slate-950 hover:bg-amber-300 transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  Assign Quest
                </button>
              </div>
            </div>
          </section>

          {/* Right Column: Live Clinician Copilot Agent (SOAP + Real Vector Cosine Similarity) */}
          <aside className="lg:col-span-4 p-5 overflow-y-auto space-y-4 bg-[#090e1a]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Brain className="w-4 h-4 text-amber-300" />
                <h4 className="font-display font-bold text-sm text-white">
                  Clinician Copilot Agent
                </h4>
              </div>
              <button
                type="button"
                disabled={runningCopilot}
                onClick={runLiveClinicianCopilot}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg bg-sky-500/20 border border-sky-400/40 text-sky-200 hover:bg-sky-500/30 disabled:opacity-60 transition-colors"
              >
                <RefreshCw className={`w-3 h-3 ${runningCopilot ? 'animate-spin' : ''}`} />
                {runningCopilot ? 'Running Agent...' : 'Re-Run Live Agent'}
              </button>
            </div>

            <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-white/[0.03] border border-white/10 text-[11px] text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <Bot className="w-3.5 h-3.5 text-sky-300" />
                Mode:
              </span>
              <span className="font-mono text-emerald-300">
                {clinicalAnalysis.engineMode === 'gemini-api-rag'
                  ? 'Live Gemini SOAP + gemini-embedding-2'
                  : 'Offline Template + 10-D Lexical Cosine'}
              </span>
            </div>

            {/* Tabs */}
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-white/[0.04] border border-white/10 text-xs">
              {(
                [
                  ['summary', 'Summary'],
                  ['soap', 'SOAP Notes'],
                  ['similar', 'Vector RAG'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setAiTab(id)}
                  className={`py-1.5 rounded-lg font-medium transition-colors ${
                    aiTab === id
                      ? 'bg-amber-400 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:bg-white/5'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {aiTab === 'summary' && (
              <div className="space-y-3 text-xs">
                <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 space-y-1">
                  <div className="text-amber-300 font-semibold uppercase text-[10px]">
                    Chief Concerns
                  </div>
                  <p className="text-slate-200 leading-relaxed">{clinicalAnalysis.chiefConcerns}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 space-y-1">
                  <div className="text-emerald-300 font-semibold uppercase text-[10px]">
                    Closed-Loop Progress
                  </div>
                  <p className="text-slate-200 leading-relaxed">{clinicalAnalysis.progress}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 space-y-1">
                  <div className="text-sky-300 font-semibold uppercase text-[10px]">
                    Autonomous Safety Scan
                  </div>
                  <p className="text-slate-200 leading-relaxed">{clinicalAnalysis.risks}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 space-y-1.5">
                  <div className="text-slate-300 font-semibold uppercase text-[10px]">
                    Recommended Next Steps
                  </div>
                  <ul className="space-y-1 text-slate-200 list-disc pl-4">
                    {clinicalAnalysis.nextSteps.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {aiTab === 'soap' && (
              <div className="space-y-2.5 text-xs">
                {(
                  [
                    ['Subjective (S)', clinicalAnalysis.soapOutline.subjective],
                    ['Objective (O)', clinicalAnalysis.soapOutline.objective],
                    ['Assessment (A)', clinicalAnalysis.soapOutline.assessment],
                    ['Plan (P)', clinicalAnalysis.soapOutline.plan],
                  ] as const
                ).map(([heading, text]) => (
                  <div
                    key={heading}
                    className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 space-y-1"
                  >
                    <div className="text-amber-300 font-semibold text-[11px]">{heading}</div>
                    <p className="text-slate-200 leading-relaxed">{text}</p>
                  </div>
                ))}
              </div>
            )}

            {aiTab === 'similar' && (
              <div className="space-y-3 text-xs">
                <p className="text-slate-400 leading-relaxed">
                  Cosine Similarity (<code className="text-sky-300">cos θ = A·B / ‖A‖‖B‖</code>) against 6 synthetic benchmark cases ({clinicalAnalysis.engineMode === 'gemini-api-rag' ? 'Gemini dense embeddings' : '10-D lexical concept vectors in static browser demo'}):
                </p>
                {clinicalAnalysis.similarCases.map((c) => (
                  <div
                    key={c.id}
                    className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-white">{c.id}</span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-400/15 text-emerald-300 font-mono text-[10px] shrink-0">
                        cos={c.cosineScore} ({c.match}%)
                      </span>
                    </div>
                    <p className="text-slate-300">
                      <strong className="text-slate-200">Pattern:</strong> {c.pattern}
                    </p>
                    <p className="text-sky-200">
                      <strong>What helped:</strong> {c.whatHelped}
                    </p>
                    {c.sharedConcepts.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {c.sharedConcepts.map((sc) => (
                          <span
                            key={sc}
                            className="px-1.5 py-0.5 rounded bg-white/5 text-[10px] text-slate-400"
                          >
                            {sc}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Responsible AI Disclaimer */}
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-400/25 text-[11px] text-emerald-100/90 leading-relaxed flex items-start gap-2">
              <Sparkles className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
              <span>
                <strong>Human-in-the-Loop Governance:</strong> Nafas is non-diagnostic. All Agentic
                summaries, SOAP outlines, and Vector RAG matches are decision-support tools—the
                licensed therapist always decides.
              </span>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
