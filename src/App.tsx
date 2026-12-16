import React, { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  Check,
  Compass,
  Film,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Stethoscope,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CinematicTrailer } from './components/CinematicTrailer';
import { ProductionBlueprintModal } from './components/ProductionBlueprintModal';
import { StoryStudioModal } from './components/StoryStudioModal';
import { TherapistDashboardModal } from './components/TherapistDashboardModal';
import { WorldArtArtwork } from './components/WorldArtCard';
import { WorldSelectOverlay } from './components/WorldSelectOverlay';
import { HERO_BACKDROP_PATH, WORLD_LIST, WORLDS } from './data/worlds';
import { ActionWorldGame } from './games/ActionWorldGame';
import { BoutiqueWorldGame } from './games/BoutiqueWorldGame';
import { BoxingWorldGame } from './games/BoxingWorldGame';
import { CatCafeWorldGame } from './games/CatCafeWorldGame';
import { DeepSeaWorldGame } from './games/DeepSeaWorldGame';
import { GardenWorldGame } from './games/GardenWorldGame';
import { RacingWorldGame } from './games/RacingWorldGame';
import { SpaceWorldGame } from './games/SpaceWorldGame';
import {
  GameSessionResult,
  GameShellView,
  LiveHudState,
  PersonalizedExperience,
  PlayPhase,
  SafetyAlertEntry,
  SavedStoryEntry,
  WorldId,
  WorldProgress,
} from './types/game';
import { soundEngine } from './utils/soundEngine';
import {
  addAssignedDoctorQuest,
  clearAllStories,
  deleteStoryEntry,
  fetchServerClinicalState,
  loadAssignedDoctorQuests,
  loadSafetyAlerts,
  loadSavedStories,
  loadUserPreferences,
  loadWorldProgress,
  pushSafetyAlert,
  pushServerClinicalState,
  setClinicianToken,
  type ServerSyncMode,
  recordWorldSession,
  resolveSafetyAlert,
  saveStoryEntry,
  saveUserPreferences,
  toggleStoryTherapistShare,
  updateStoryFeedback,
  updateStoryPostMood,
} from './utils/storage';

const DEFAULT_HUD: LiveHudState = {
  primaryLabel: 'Score',
  primaryValue: '0',
  secondaryLabel: 'Progress',
  secondaryValue: '0%',
  missionProgress: [false, false, false],
};

export default function App() {
  const [view, setView] = useState<GameShellView>('TITLE');
  const [activeWorldId, setActiveWorldId] = useState<WorldId>('action');
  const [activeExperience, setActiveExperience] = useState<PersonalizedExperience>(
    WORLDS.action.defaultExperience,
  );
  const [playPhase, setPlayPhase] = useState<PlayPhase>('INTRO');
  const [sessionKey, setSessionKey] = useState(1);
  const [hud, setHud] = useState<LiveHudState>(DEFAULT_HUD);
  const [lastResult, setLastResult] = useState<GameSessionResult | null>(null);
  const [muted, setMuted] = useState(soundEngine.isMuted());

  const [activeStoryId, setActiveStoryId] = useState<string | null>(null);
  const [lastStoryText, setLastStoryText] = useState('');
  const [savedStories, setSavedStories] = useState<SavedStoryEntry[]>(() => loadSavedStories());
  const [worldProgress, setWorldProgress] = useState<Partial<Record<WorldId, WorldProgress>>>(() =>
    loadWorldProgress(),
  );
  const [preferences, setPreferences] = useState<string[]>(() => loadUserPreferences());
  const [feedbackSent, setFeedbackSent] = useState<'great' | 'okay' | 'different' | null>(null);
  const [activePreMood, setActivePreMood] = useState<number>(4);
  const [postMoodScore, setPostMoodScore] = useState<number>(7);
  const [postMoodLogged, setPostMoodLogged] = useState<boolean>(false);
  const [safetyAlerts, setSafetyAlerts] = useState<SafetyAlertEntry[]>(() => loadSafetyAlerts());
  const [assignedQuests, setAssignedQuests] = useState<string[]>(() => loadAssignedDoctorQuests());

  const unresolvedAlertsCount = safetyAlerts.filter((a) => !a.resolved).length;
  const [syncMode, setSyncMode] = useState<ServerSyncMode>('offline');
  const [clinicianAuthError, setClinicianAuthError] = useState<boolean>(false);

  // Pull state from the Express backend: full clinical state with a clinician token,
  // otherwise only the assigned quests (patient devices never read other patients' data).
  const pullServerState = useCallback(async () => {
    const remote = await fetchServerClinicalState();
    setSyncMode(remote.mode);
    setClinicianAuthError(Boolean(remote.authRejected));
    if (!remote.synced) return remote.mode;
    if (remote.stories && remote.stories.length > 0) setSavedStories(remote.stories);
    if (remote.safetyAlerts && remote.safetyAlerts.length > 0) setSafetyAlerts(remote.safetyAlerts);
    if (remote.assignedQuests && remote.assignedQuests.length > 0) setAssignedQuests(remote.assignedQuests);
    return remote.mode;
  }, []);

  useEffect(() => {
    void pullServerState();
  }, [pullServerState]);

  const unlockClinicianAccess = useCallback(
    async (token: string) => {
      setClinicianToken(token.trim());
      return (await pullServerState()) === 'clinician';
    },
    [pullServerState],
  );

  const lockClinicianAccess = useCallback(() => {
    setClinicianToken('');
    void pullServerState();
  }, [pullServerState]);

  // Push updates whenever the backend is reachable (patient = write-only share, clinician = full sync)
  useEffect(() => {
    if (syncMode === 'offline') return;
    void pushServerClinicalState(
      {
        stories: savedStories,
        safetyAlerts,
        assignedQuests,
      },
      syncMode,
    );
  }, [assignedQuests, safetyAlerts, savedStories, syncMode]);

  const launchWorld = useCallback(
    (
      worldId: WorldId,
      experience?: PersonalizedExperience,
      storyText = '',
      moodLabels: string[] = [],
      preMoodScore = 4,
      sharedWithTherapist = false,
      interventionStrategy?: string,
    ) => {
      const exp = experience ?? WORLDS[worldId].defaultExperience;
      setActiveWorldId(worldId);
      setActiveExperience(exp);
      setHud(DEFAULT_HUD);
      setLastResult(null);
      setFeedbackSent(null);
      setActivePreMood(preMoodScore);
      setPostMoodScore(Math.min(10, preMoodScore + 2));
      setPostMoodLogged(false);
      setSessionKey((k) => k + 1);
      setPlayPhase('INTRO');
      setView('PLAYING');

      if (storyText.trim()) {
        setLastStoryText(storyText.trim());
        const id = `story_${Date.now()}`;
        setActiveStoryId(id);
        setSavedStories(
          saveStoryEntry({
            id,
            createdAt: new Date().toISOString(),
            storySnippet: storyText.trim().slice(0, 140),
            moodLabels,
            worldId,
            gameTitle: exp.gameTitle,
            preMoodScore,
            sharedWithTherapist,
            interventionStrategy,
          }),
        );
      } else {
        setActiveStoryId(null);
      }
    },
    [],
  );

  const handleFinishSession = useCallback((result: GameSessionResult) => {
    setLastResult(result);
    setPlayPhase('SUMMARY');
    setWorldProgress(recordWorldSession(result.worldId, result.score, result.unlockedItem));
  }, []);

  const handleHudUpdate = useCallback((nextHud: LiveHudState) => {
    setHud(nextHud);
  }, []);

  // Global keyboard shortcuts matching the Title Screen control hint
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'TEXTAREA' ||
          target.tagName === 'INPUT' ||
          target.isContentEditable);
      if (isTyping) return;

      const k = e.key.toLowerCase();

      if (k === 'm') {
        setMuted(soundEngine.toggleMute());
        return;
      }

      if (view === 'TITLE') {
        if (k === 'enter' || k === ' ') {
          e.preventDefault();
          soundEngine.playTransition();
          setView('STORY_STUDIO');
        } else if (k === 't') {
          soundEngine.playClick();
          setView('TRAILER');
        } else if (k >= '1' && k <= '8') {
          const world = WORLD_LIST[Number(k) - 1];
          if (world) {
            soundEngine.playTransition();
            launchWorld(world.id);
          }
        }
      } else if (view === 'PLAYING') {
        if (k === 'escape') {
          if (playPhase === 'PLAYING') {
            soundEngine.playClick();
            setPlayPhase('PAUSED');
          } else if (playPhase === 'PAUSED') {
            soundEngine.playClick();
            setPlayPhase('PLAYING');
          }
        } else if (playPhase === 'INTRO' && (k === 'enter' || k === ' ')) {
          e.preventDefault();
          soundEngine.playTransition();
          setPlayPhase('PLAYING');
        }
      } else if (k === 'escape') {
        setView('TITLE');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [launchWorld, playPhase, view]);

  const activeWorld = WORLDS[activeWorldId];

  const renderActiveWorld = () => {
    const props = {
      experience: activeExperience,
      paused: playPhase !== 'PLAYING',
      onHudUpdate: handleHudUpdate,
      onFinish: handleFinishSession,
    };

    switch (activeWorldId) {
      case 'action':
        return <ActionWorldGame key={sessionKey} {...props} />;
      case 'garden':
        return <GardenWorldGame key={sessionKey} {...props} />;
      case 'cat_cafe':
        return <CatCafeWorldGame key={sessionKey} {...props} />;
      case 'boutique':
        return <BoutiqueWorldGame key={sessionKey} {...props} />;
      case 'space':
        return <SpaceWorldGame key={sessionKey} {...props} />;
      case 'deep_sea':
        return <DeepSeaWorldGame key={sessionKey} {...props} />;
      case 'boxing':
        return <BoxingWorldGame key={sessionKey} {...props} />;
      case 'racing':
        return <RacingWorldGame key={sessionKey} {...props} />;
    }
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#080b12] text-slate-100 select-none">
      {/* FULL-VIEWPORT TITLE SCREEN */}
      {view === 'TITLE' && (
        <main className="relative w-full h-full flex flex-col justify-between overflow-hidden">
          {/* Generated Atmospheric Key-Art Backdrop */}
          <img
            src={HERO_BACKDROP_PATH}
            alt="Nafas Luminous Prism Sanctuary"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#070a12]/92 via-[#070a12]/58 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#070a12]/90 via-transparent to-[#070a12]/35" />

          {/* Top-right Therapist Dashboard + Audio utility */}
          <div className="relative z-10 flex items-center justify-end gap-2.5 px-8 pt-6">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setView('THERAPIST');
              }}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors ${
                unresolvedAlertsCount > 0
                  ? 'border-rose-400/60 bg-rose-500/20 text-rose-100 hover:bg-rose-500/30'
                  : 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
              }`}
            >
              <Stethoscope className="w-3.5 h-3.5" />
              Therapist Dashboard
              {unresolvedAlertsCount > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] font-mono rounded-full bg-rose-500 text-white">
                  {unresolvedAlertsCount} Alert
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setMuted(soundEngine.toggleMute())}
              className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border border-white/15 bg-[#090d17]/70 text-slate-200 hover:bg-white/10 transition-colors"
            >
              {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              {muted ? 'Sound Off' : 'Sound On'}
            </button>
          </div>

          {/* Left 40% Calm Negative Space — Bespoke Inline SVG Title Lockup & Actions */}
          <div className="relative z-10 max-w-2xl px-8 md:px-14 my-auto space-y-6">
            <div className="space-y-3">
              {/* Bespoke Inline SVG Brand Title Lockup */}
              <svg
                viewBox="0 0 460 72"
                className="w-full max-w-[390px] h-auto"
                role="img"
                aria-label="Nafas (نَفَس)"
              >
                <defs>
                  <linearGradient id="prismStroke" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#fde68a" />
                    <stop offset="55%" stopColor="#f59e0b" />
                    <stop offset="100%" stopColor="#38bdf8" />
                  </linearGradient>
                </defs>
                {/* Geometric Prism Emblem */}
                <polygon
                  points="32,8 58,56 6,56"
                  fill="rgba(245, 158, 11, 0.16)"
                  stroke="url(#prismStroke)"
                  strokeWidth="2.5"
                />
                <polygon
                  points="32,22 47,49 17,49"
                  fill="rgba(56, 189, 248, 0.2)"
                  stroke="#bae6fd"
                  strokeWidth="1.2"
                />
                {/* Crisp Display Wordmark */}
                <text
                  x="76"
                  y="51"
                  fill="#ffffff"
                  fontFamily="Bricolage Grotesque, system-ui, sans-serif"
                  fontWeight="800"
                  fontSize="50"
                  letterSpacing="-0.02em"
                >
                  NAFAS
                </text>
                <text
                  x="270"
                  y="48"
                  fill="#fde68a"
                  fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
                  fontWeight="600"
                  fontSize="28"
                >
                  نَفَس
                </text>
              </svg>

              <div className="inline-flex flex-wrap items-center gap-1.5 px-3 py-1 rounded-full bg-sky-500/15 border border-sky-400/30 text-[11px] font-mono text-sky-200">
                <span>4-Agent Loop</span>
                <span>·</span>
                <span>2-Layer AR/EN Safety Interrupt</span>
                <span>·</span>
                <span>Opt-In Clinician-in-the-Loop</span>
              </div>

              <p className="text-xl md:text-2xl font-display font-medium text-amber-200/95 tracking-tight">
                Between-Session Support That Feels Like Play.
              </p>
              <p className="text-sm md:text-base text-slate-300 max-w-lg leading-relaxed">
                An autonomous agentic companion for the 167 hours between sessions: screening safety in Arabic & English, adapting 8 interactive worlds from measured mood shifts, and syncing strictly opt-in insights to your therapist.
              </p>
            </div>

            {/* Primary & Secondary Launch Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playTransition();
                  setView('STORY_STUDIO');
                }}
                className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold rounded-xl bg-amber-400 text-slate-950 hover:bg-amber-300 transition-colors whitespace-nowrap shadow-lg shadow-amber-500/15"
              >
                <Sparkles className="w-4 h-4" />
                See the Agents Work
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setView('WORLD_SELECT');
                }}
                className="inline-flex items-center gap-2 px-5 py-3.5 text-sm font-semibold rounded-xl border border-white/20 bg-[#0a0f1c]/75 text-white hover:bg-white/12 transition-colors whitespace-nowrap"
              >
                <Compass className="w-4 h-4 text-sky-300" />
                Explore All 8 Worlds
              </button>
            </div>

            {/* Architecture Blueprint & Promo Reel Direct Triggers */}
            <div className="flex flex-wrap items-center gap-5 pt-2 text-xs font-medium text-slate-300">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setView('BLUEPRINT');
                }}
                className="inline-flex items-center gap-1.5 hover:text-amber-300 transition-colors whitespace-nowrap"
              >
                <BookOpen className="w-3.5 h-3.5 text-sky-300" />
                Agentic Architecture & 2-Layer Safety Design
              </button>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playTransition();
                  setView('TRAILER');
                }}
                className="inline-flex items-center gap-1.5 hover:text-amber-300 transition-colors whitespace-nowrap"
              >
                <Film className="w-3.5 h-3.5 text-amber-300" />
                Watch 90s Overview Reel
              </button>
            </div>
          </div>

          {/* Single Flat Control-Hint Line + Featured Quick World Strip */}
          <div className="relative z-10 px-6 md:px-14 pb-5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
            <div className="hidden md:block font-mono">
              Enter Agentic Studio · 1–8 Jump to World · T Overview Reel · M Mute
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playTransition();
                  launchWorld('boxing');
                }}
                className="text-slate-300 hover:text-amber-300 transition-colors whitespace-nowrap"
              >
                Quick Play: Iron Ring Boxing
              </button>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playTransition();
                  launchWorld('racing');
                }}
                className="text-slate-300 hover:text-sky-300 transition-colors whitespace-nowrap"
              >
                Quick Play: Neon Horizon Racing
              </button>
            </div>
          </div>
        </main>
      )}

      {/* ACTIVE FULL-VIEWPORT GAMEPLAY VIEW */}
      {view === 'PLAYING' && (
        <div className="relative w-full h-full overflow-hidden">
          {/* Isolated Full-Viewport Game Canvas / Stage */}
          {renderActiveWorld()}

          {/* Responsive Low-Occlusion World-Matched Perimeter HUD */}
          <div className="pointer-events-none fixed inset-x-0 top-0 z-20 px-3 md:px-5 pt-3 flex flex-wrap items-start justify-between gap-2">
            {/* Left World Identity, Mission Progress & Integrated Health/Meter Bar */}
            <div className="bg-[#080c15]/88 border border-white/12 rounded-xl px-3 md:px-4 py-2 max-w-[60vw] sm:max-w-md">
              <div className="flex items-center gap-1.5 text-xs truncate">
                <span
                  className="font-display font-bold text-xs sm:text-sm truncate"
                  style={{ color: activeExperience.themeAccentHex || activeWorld.accentHex }}
                >
                  {activeExperience.gameTitle}
                </span>
                <span className="hidden sm:inline text-slate-500" aria-hidden="true">·</span>
                <span className="hidden sm:inline text-slate-400 truncate">{activeWorld.name}</span>
              </div>
              <div className="hidden md:flex mt-1.5 flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-300">
                {activeExperience.missions.slice(0, 3).map((m, idx) => {
                  const done = hud.missionProgress[idx];
                  return (
                    <span
                      key={idx}
                      className={`inline-flex items-center gap-1 ${
                        done ? 'text-emerald-300 line-through opacity-80' : 'text-slate-300'
                      }`}
                    >
                      <span className="font-mono tabular-nums">{done ? '✓' : `${idx + 1}.`}</span>
                      <span className="max-w-[165px] truncate">{m}</span>
                    </span>
                  );
                })}
              </div>
              <div className="md:hidden mt-0.5 text-[10px] font-mono text-slate-300">
                Missions: {hud.missionProgress.filter(Boolean).length}/3
              </div>
              {typeof hud.healthPct === 'number' && playPhase === 'PLAYING' && (
                <div className="mt-1.5">
                  <div className="text-[10px] text-slate-300 mb-0.5 truncate">{hud.healthText}</div>
                  <div className="h-1.5 rounded-full bg-white/15 overflow-hidden">
                    <div
                      className="h-full transition-all duration-150"
                      style={{
                        width: `${Math.max(0, Math.min(100, hud.healthPct))}%`,
                        backgroundColor: activeExperience.themeAccentHex || activeWorld.accentHex,
                      }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Center Dynamic Toast (when active) */}
            {hud.toastMessage && playPhase === 'PLAYING' && (
              <div className="hidden xl:block bg-[#080c15]/90 border border-amber-400/30 rounded-lg px-4 py-2 text-xs font-medium text-amber-200 max-w-md text-center">
                {hud.toastMessage}
              </div>
            )}

            {/* Right Tabular Metrics & Pause/Mute Controls */}
            <div className="flex items-center gap-1.5 sm:gap-2.5 ml-auto">
              <div className="bg-[#080c15]/88 border border-white/12 rounded-xl px-2.5 sm:px-4 py-1.5 sm:py-2 flex items-center gap-2.5 sm:gap-4">
                <div>
                  <div className="text-[9px] sm:text-[10px] text-slate-400">{hud.primaryLabel}</div>
                  <div className="text-xs sm:text-sm font-mono font-semibold tabular-nums text-white">
                    {hud.primaryValue}
                  </div>
                </div>
                <div className="h-5 w-px bg-white/10" />
                <div>
                  <div className="text-[9px] sm:text-[10px] text-slate-400">{hud.secondaryLabel}</div>
                  <div className="text-xs sm:text-sm font-mono font-semibold tabular-nums text-amber-300">
                    {hud.secondaryValue}
                  </div>
                </div>
                {hud.tertiaryLabel && (
                  <>
                    <div className="hidden sm:block h-5 w-px bg-white/10" />
                    <div className="hidden sm:block">
                      <div className="text-[10px] text-slate-400">{hud.tertiaryLabel}</div>
                      <div className="text-sm font-mono font-semibold tabular-nums text-sky-300">
                        {hud.tertiaryValue}
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div className="pointer-events-auto flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setMuted(soundEngine.toggleMute())}
                  className="p-2 sm:p-2.5 rounded-xl bg-[#080c15]/90 border border-white/15 text-slate-200 hover:bg-white/15"
                  aria-label={muted ? 'Unmute sound' : 'Mute sound'}
                >
                  {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setPlayPhase((p) => (p === 'PLAYING' ? 'PAUSED' : 'PLAYING'));
                  }}
                  className="inline-flex items-center gap-1 px-2.5 sm:px-3.5 py-2 sm:py-2.5 text-xs font-semibold rounded-xl bg-[#080c15]/90 border border-white/15 text-white hover:bg-white/15 whitespace-nowrap"
                >
                  <Pause className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Pause</span>
                </button>
              </div>
            </div>
          </div>

          {/* QUEST BRIEFING INTRO OVERLAY */}
          {playPhase === 'INTRO' && (
            <div className="fixed inset-0 z-30 bg-[#050810]/88 flex items-center justify-center p-3 sm:p-6">
              <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl border border-white/15 bg-[#0b101d] shadow-2xl">
                <div className="relative h-32 sm:h-44 overflow-hidden">
                  <WorldArtArtwork world={activeWorld} />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0b101d] via-[#0b101d]/40 to-transparent" />
                  <div className="absolute bottom-4 left-6 right-6">
                    <div className="text-xs text-amber-300 font-medium">
                      {activeWorld.name} · {activeExperience.heroName} ({activeExperience.heroRole})
                    </div>
                    <h2 className="text-2xl md:text-3xl font-display font-bold text-white mt-0.5">
                      {activeExperience.gameTitle}
                    </h2>
                  </div>
                </div>

                <div className="p-6 space-y-5">
                  <p className="text-sm text-slate-200 leading-relaxed">
                    {activeExperience.openingNarrative}
                  </p>

                  <div className="text-xs text-slate-400">
                    Featured Figure: <span className="text-slate-200">{activeExperience.companionOrRival}</span>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-slate-300">Missions</div>
                    {activeExperience.missions.map((m, idx) => (
                      <div key={idx} className="text-xs text-slate-300 flex items-center gap-2">
                        <span className="font-mono text-amber-400 tabular-nums">0{idx + 1}.</span>
                        <span>{m}</span>
                      </div>
                    ))}
                  </div>

                  <div className="text-xs font-mono text-slate-400 pt-1">
                    Controls: {activeWorld.controlsHint}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setView('WORLD_SELECT');
                      }}
                      className="px-4 py-2.5 text-xs font-medium rounded-lg border border-white/15 text-slate-300 hover:bg-white/10"
                    >
                      Switch World
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playTransition();
                        setPlayPhase('PLAYING');
                      }}
                      className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold rounded-xl bg-amber-400 text-slate-950 hover:bg-amber-300 transition-colors"
                    >
                      <Play className="w-4 h-4" />
                      Begin Experience (Space)
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PAUSE MODAL */}
          {playPhase === 'PAUSED' && (
            <div className="fixed inset-0 z-30 bg-[#050810]/85 flex items-center justify-center p-6">
              <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0b101d] p-6 space-y-5">
                <div>
                  <h2 className="text-2xl font-display font-bold text-white">Paused</h2>
                  <p className="text-xs text-slate-400 mt-1">
                    {activeExperience.gameTitle} · {activeWorld.controlsHint}
                  </p>
                </div>

                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setPlayPhase('PLAYING');
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold rounded-xl bg-amber-400 text-slate-950 hover:bg-amber-300"
                  >
                    <Play className="w-4 h-4" />
                    Resume
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playTransition();
                      setSessionKey((k) => k + 1);
                      setPlayPhase('PLAYING');
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl border border-white/15 text-slate-100 hover:bg-white/10"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Restart World
                  </button>
                  <button
                    type="button"
                    onClick={() => setView('WORLD_SELECT')}
                    className="w-full px-4 py-2.5 text-xs font-semibold rounded-xl border border-white/15 text-slate-200 hover:bg-white/10"
                  >
                    Switch to Another World
                  </button>
                  <button
                    type="button"
                    onClick={() => setView('TITLE')}
                    className="w-full px-4 py-2.5 text-xs font-medium rounded-xl text-slate-400 hover:text-white hover:bg-white/5"
                  >
                    Return to Title Screen
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* SESSION SUMMARY / VICTORY MODAL */}
          {playPhase === 'SUMMARY' && lastResult && (
            <div className="fixed inset-0 z-30 bg-[#050810]/88 flex items-center justify-center p-6 overflow-y-auto">
              <div className="w-full max-w-lg rounded-2xl border border-white/15 bg-[#0b101d] p-6 space-y-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-xs text-amber-300 font-medium">
                      {lastResult.outcome === 'victory'
                        ? 'World Milestone Complete'
                        : 'Session Complete'}
                    </div>
                    <h2 className="text-2xl font-display font-bold text-white mt-0.5">
                      {activeExperience.gameTitle}
                    </h2>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-amber-400/15 border border-amber-400/40 flex items-center justify-center font-display text-2xl font-extrabold text-amber-300">
                    {lastResult.rank}
                  </div>
                </div>

                {/* Key Tabular Metrics */}
                <div className="grid grid-cols-3 gap-3 py-3 border-y border-white/10 text-center">
                  <div>
                    <div className="text-[11px] text-slate-400">Score</div>
                    <div className="text-lg font-mono font-semibold tabular-nums text-white mt-0.5">
                      {lastResult.score}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">Missions</div>
                    <div className="text-lg font-mono font-semibold tabular-nums text-emerald-300 mt-0.5">
                      {lastResult.missionsCompleted}/{lastResult.totalMissions}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">Duration</div>
                    <div className="text-lg font-mono font-semibold tabular-nums text-sky-300 mt-0.5">
                      {lastResult.durationSec}s
                    </div>
                  </div>
                </div>

                {/* Highlights & Unlock */}
                <div className="space-y-2">
                  {lastResult.highlights.map((hl) => (
                    <div key={hl} className="text-xs text-slate-300 flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>{hl}</span>
                    </div>
                  ))}
                  {lastResult.unlockedItem && (
                    <div className="mt-3 rounded-lg bg-amber-400/10 border border-amber-400/30 px-3.5 py-2.5 text-xs text-amber-200">
                      Unlocked Reward: <span className="font-semibold">{lastResult.unlockedItem}</span>
                    </div>
                  )}
                </div>

                {/* Closed-Loop Autonomous Mood Delta Check (Reinforcement Signal) */}
                <div className="rounded-xl border border-sky-400/25 bg-[#08101e] p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-sky-200">
                      Closed-Loop Reflection: How do you feel now?
                    </span>
                    <span className="font-mono text-amber-300">
                      Before: {activePreMood}/10 → Now: {postMoodScore}/10 (
                      {postMoodScore - activePreMood >= 0 ? '+' : ''}
                      {postMoodScore - activePreMood})
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={10}
                    value={postMoodScore}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setPostMoodScore(val);
                      setPostMoodLogged(false);
                    }}
                    className="w-full accent-emerald-400 cursor-pointer"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-400">
                      {postMoodLogged
                        ? 'Saved to Episodic Agent Memory & Therapist Dashboard.'
                        : 'Log mood shift so the Planner Agent adapts future recommendations.'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setPostMoodLogged(true);
                        if (activeStoryId) {
                          setSavedStories(updateStoryPostMood(activeStoryId, postMoodScore));
                        }
                      }}
                      className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors shrink-0 ${
                        postMoodLogged
                          ? 'bg-emerald-400 text-slate-950'
                          : 'bg-sky-400/20 border border-sky-400/40 text-sky-200 hover:bg-sky-400/30'
                      }`}
                    >
                      {postMoodLogged ? '✓ Delta Logged' : 'Log Mood Delta'}
                    </button>
                  </div>
                </div>

                {/* Optional Recommendation Feedback */}
                <div className="space-y-2 pt-1">
                  <div className="text-xs text-slate-400">
                    Did this world match what you felt like playing? (Optional)
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {([
                      ['great', 'Great fit'],
                      ['okay', 'Good break'],
                      ['different', 'Want a different vibe'],
                    ] as const).map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setFeedbackSent(val);
                          if (activeStoryId) {
                            setSavedStories(updateStoryFeedback(activeStoryId, val));
                          }
                        }}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                          feedbackSent === val
                            ? 'bg-emerald-400 text-slate-950 border-emerald-300'
                            : 'border-white/12 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playTransition();
                      setSessionKey((k) => k + 1);
                      setLastResult(null);
                      setPlayPhase('PLAYING');
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold rounded-xl bg-amber-400 text-slate-950 hover:bg-amber-300 whitespace-nowrap"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Play Again
                  </button>
                  <button
                    type="button"
                    onClick={() => setView('WORLD_SELECT')}
                    className="px-4 py-3 text-xs font-semibold rounded-xl border border-white/15 text-slate-100 hover:bg-white/10 whitespace-nowrap"
                  >
                    Other Worlds
                  </button>
                  <button
                    type="button"
                    onClick={() => setView('STORY_STUDIO')}
                    className="px-4 py-3 text-xs font-semibold rounded-xl border border-white/15 text-slate-200 hover:bg-white/10 whitespace-nowrap"
                  >
                    New Story
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* OVERLAYS */}
      {view === 'STORY_STUDIO' && (
        <StoryStudioModal
          initialStory={lastStoryText}
          savedStories={savedStories}
          preferences={preferences}
          assignedQuests={assignedQuests}
          onSavePreferences={(next) => {
            setPreferences(next);
            saveUserPreferences(next);
          }}
          onDeleteStory={(id) => setSavedStories(deleteStoryEntry(id))}
          onClearStories={() => setSavedStories(clearAllStories())}
          onToggleStoryShare={(id) => setSavedStories(toggleStoryTherapistShare(id))}
          onSafetyAlertTriggered={(excerpt) => setSafetyAlerts(pushSafetyAlert(excerpt))}
          onOpenTherapistDashboard={() => setView('THERAPIST')}
          onLaunchWorld={launchWorld}
          onOpenWorldSelect={() => setView('WORLD_SELECT')}
          onClose={() => setView('TITLE')}
        />
      )}

      {view === 'WORLD_SELECT' && (
        <WorldSelectOverlay
          progress={worldProgress}
          onSelectWorld={(id) => launchWorld(id)}
          onOpenStoryStudio={() => setView('STORY_STUDIO')}
          onClose={() => setView('TITLE')}
        />
      )}

      {view === 'TRAILER' && (
        <CinematicTrailer
          onClose={() => setView('TITLE')}
          onLaunchWorld={(id) => launchWorld(id)}
          onOpenStoryStudio={() => setView('STORY_STUDIO')}
        />
      )}

      {view === 'BLUEPRINT' && (
        <ProductionBlueprintModal onClose={() => setView('TITLE')} />
      )}

      {view === 'THERAPIST' && (
        <TherapistDashboardModal
          savedStories={savedStories}
          safetyAlerts={safetyAlerts}
          onResolveSafetyAlert={(id) => setSafetyAlerts(resolveSafetyAlert(id))}
          onSimulateSafetyAlert={() =>
            setSafetyAlerts(
              pushSafetyAlert(
                'Simulated Crisis Signal: "I feel overwhelmed tonight and cannot go on."',
                'Sara A. (Safety Test)',
              ),
            )
          }
          onAssignQuestToPatient={(questTitle) =>
            setAssignedQuests(addAssignedDoctorQuest(questTitle))
          }
          serverSyncMode={syncMode}
          clinicianAuthError={clinicianAuthError}
          onUnlockClinician={unlockClinicianAccess}
          onLockClinician={lockClinicianAccess}
          onClose={() => setView('TITLE')}
        />
      )}
    </div>
  );
}
