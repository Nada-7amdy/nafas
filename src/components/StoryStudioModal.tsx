import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  Lock,
  Mic,
  MicOff,
  PhoneCall,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
  Trash2,
  X,
} from 'lucide-react';
import { MOOD_OPTIONS, SAMPLE_STORY_STARTERS, WORLDS } from '../data/worlds';
import {
  PersonalizedExperience,
  SavedStoryEntry,
  StoryAnalysisResult,
  WorldId,
} from '../types/game';
import { soundEngine } from '../utils/soundEngine';
import { apiUrl, computeWorldEffectiveness } from '../utils/storage';
import {
  analyzeStoryClientFallback,
  personalizeWorldClientFallback,
} from '../utils/demoAiFallback';
import { WorldArtArtwork } from './WorldArtCard';

interface StoryStudioModalProps {
  initialStory: string;
  savedStories: SavedStoryEntry[];
  preferences: string[];
  assignedQuests?: string[];
  onSavePreferences: (prefs: string[]) => void;
  onDeleteStory: (id: string) => void;
  onClearStories: () => void;
  onToggleStoryShare?: (id: string) => void;
  onSafetyAlertTriggered?: (excerpt: string) => void;
  onOpenTherapistDashboard?: () => void;
  onLaunchWorld: (
    worldId: WorldId,
    experience: PersonalizedExperience,
    storyText: string,
    moodLabels: string[],
    preMoodScore?: number,
    sharedWithTherapist?: boolean,
    interventionStrategy?: string,
  ) => void;
  onOpenWorldSelect: () => void;
  onClose: () => void;
}

const PREF_CHOICES = [
  'Action & Combat',
  'Calm & Cozy',
  'Animals & Nature',
  'Fashion & Design',
  'Sci-Fi & Mystery',
  'Sports & Speed',
];

const PIPELINE_STEPS = [
  '1. Safety & Triage Guardrail Agent (Crisis Screen)',
  '2. Affective Perception & Episodic Memory Agent',
  '3. Therapeutic Intervention & World Planner Agent',
  '4. Clinician Telemetry & Consent Sync Agent',
];

export const StoryStudioModal: React.FC<StoryStudioModalProps> = ({
  initialStory,
  savedStories,
  preferences,
  assignedQuests = ['Brain-Dump Writing (5 min)'],
  onSavePreferences,
  onDeleteStory,
  onClearStories,
  onToggleStoryShare,
  onSafetyAlertTriggered,
  onOpenTherapistDashboard,
  onLaunchWorld,
  onOpenWorldSelect,
  onClose,
}) => {
  const [story, setStory] = useState(initialStory);
  const [moodOverride, setMoodOverride] = useState('');
  const [preMoodScore, setPreMoodScore] = useState<number>(4);
  // Strict Opt-In by default: stories stay local unless patient explicitly checks share
  const [shareWithTherapist, setShareWithTherapist] = useState<boolean>(false);
  const [speechLang, setSpeechLang] = useState<'ar-EG' | 'en-US'>('ar-EG');
  const [loading, setLoading] = useState(false);
  const [activePipelineIdx, setActivePipelineIdx] = useState<number>(0);
  const [personalizingWorld, setPersonalizingWorld] = useState<WorldId | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<StoryAnalysisResult | null>(null);
  const [listening, setListening] = useState(false);
  const [showPrivacyLog, setShowPrivacyLog] = useState(false);

  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  useEffect(() => {
    if (!loading) return;
    setActivePipelineIdx(0);
    const interval = setInterval(() => {
      setActivePipelineIdx((i) => (i < 3 ? i + 1 : i));
    }, 180);
    return () => clearInterval(interval);
  }, [loading]);

  const togglePreference = (pref: string) => {
    soundEngine.playClick();
    const next = preferences.includes(pref)
      ? preferences.filter((p) => p !== pref)
      : [...preferences, pref].slice(0, 4);
    onSavePreferences(next);
  };

  const toggleVoiceInput = () => {
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const SpeechRecognition =
      (
        window as unknown as {
          SpeechRecognition?: new () => unknown;
          webkitSpeechRecognition?: new () => unknown;
        }
      ).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown })
        .webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setErrorMsg(
        'Voice dictation is not supported in this browser. You can type your story directly.',
      );
      return;
    }

    try {
      const rec = new SpeechRecognition() as {
        continuous: boolean;
        interimResults: boolean;
        lang: string;
        onresult: (e: { results: ArrayLike<{ 0: { transcript: string } }> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = speechLang;
      rec.onresult = (e) => {
        const transcript = e.results?.[0]?.[0]?.transcript || '';
        if (transcript) {
          setStory((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };
      rec.onerror = () => setListening(false);
      rec.onend = () => setListening(false);
      recognitionRef.current = rec;
      setListening(true);
      setErrorMsg(null);
      rec.start();
    } catch {
      setListening(false);
      setErrorMsg('Could not access microphone right now. You can type your story instead.');
    }
  };

  const handlePipelineOutput = (analysis: StoryAnalysisResult, rawStory: string) => {
    if (analysis.crisisInterrupted) {
      onSafetyAlertTriggered?.(rawStory);
    }
    setResult(analysis);
  };

  // Gemini/backend unreachable: only the explicit-phrase Layer-1 screen can run. Never present that
  // as a full safety check — flag it so the UI shows hotlines and the trace says Layer 2 did not run.
  const runDegradedSafetyFallback = async (
    text: string,
    preferences: string[],
    overrideMoodLabel?: string,
  ): Promise<StoryAnalysisResult> => {
    const fallback = await analyzeStoryClientFallback(
      text,
      preferences,
      overrideMoodLabel ?? moodOverride,
      shareWithTherapist,
    );
    if (fallback.crisisInterrupted) return fallback;
    return {
      ...fallback,
      safetyDegraded: true,
      agentTrace: fallback.agentTrace?.map((step) =>
        step.agentId === 'safety_guardrail'
          ? {
              ...step,
              toolCalled: `${step.toolCalled} · Layer-2 Gemini screen UNAVAILABLE`,
              decisionSummary:
                'Layer-2 semantic (Gemini) crisis screen could not run (server unreachable). Only the explicit-phrase Layer-1 check ran; it cannot rule out risk, so helplines are shown.',
            }
          : step,
      ),
    };
  };

  const runAnalysis = async (overrideMoodLabel?: string, explicitStoryText?: string) => {
    const trimmed = (explicitStoryText ?? story).trim().slice(0, 2000);
    if (trimmed.length < 3) {
      setErrorMsg('Share a sentence or tap one of the story prompts below to begin.');
      return;
    }
    soundEngine.playTransition();
    setLoading(true);
    setErrorMsg(null);

    try {
      const localEffectiveness = computeWorldEffectiveness(false);
      const recentSharedOrLocal = savedStories.slice(0, 3).map((s) => ({
        worldId: s.worldId,
        mood: s.moodLabels[0] || '',
        delta:
          typeof s.preMoodScore === 'number' && typeof s.postMoodScore === 'number'
            ? s.postMoodScore - s.preMoodScore
            : null,
      }));
      const payload = JSON.stringify({
        story: trimmed,
        preferences,
        moodOverride: overrideMoodLabel ?? moodOverride,
        shareWithTherapist,
        worldEffectiveness: localEffectiveness,
        recentHistory: recentSharedOrLocal,
      });
      // Render free tier can cold-start for ~50s: one timed attempt, then one retry on 5xx/timeout.
      let data: StoryAnalysisResult | null = null;
      for (let attempt = 0; attempt < 2 && !data; attempt++) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), attempt === 0 ? 45_000 : 20_000);
        try {
          const res = await fetch(apiUrl('/api/analyze-story'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: payload,
            signal: controller.signal,
          });
          const contentType = res.headers.get('content-type') || '';
          if (res.ok && contentType.includes('application/json')) {
            data = (await res.json()) as StoryAnalysisResult;
          } else if (res.status >= 400 && res.status < 500) {
            break; // 4xx (rate limit, bad input) — retrying will not help
          }
          // 5xx or a non-JSON 200 (Render's "waking up" interstitial) — retry once
        } catch {
          // network error or timeout — retry once
        } finally {
          clearTimeout(timer);
        }
      }
      if (data) {
        handlePipelineOutput(data, trimmed);
      } else {
        handlePipelineOutput(await runDegradedSafetyFallback(trimmed, preferences, overrideMoodLabel), trimmed);
      }
    } catch {
      handlePipelineOutput(await runDegradedSafetyFallback(trimmed, preferences, overrideMoodLabel), trimmed);
    } finally {
      setLoading(false);
    }
  };

  const launchAlternativeWorld = async (worldId: WorldId) => {
    soundEngine.playTransition();
    const moodLabels = result?.detectedMoods.map((m) => m.label) ?? [];
    if (!story.trim()) {
      onLaunchWorld(
        worldId,
        WORLDS[worldId].defaultExperience,
        '',
        moodLabels,
        preMoodScore,
        shareWithTherapist,
        result?.interventionStrategy,
      );
      return;
    }
    setPersonalizingWorld(worldId);
    try {
      const res = await fetch(apiUrl('/api/personalize-world'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          worldId,
          story: story.trim(),
          moodLabel: moodOverride || moodLabels[0] || '',
        }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const exp = (await res.json()) as PersonalizedExperience;
        onLaunchWorld(
          worldId,
          exp,
          story.trim(),
          moodLabels,
          preMoodScore,
          shareWithTherapist,
          result?.interventionStrategy,
        );
        return;
      }
    } catch {
      // Fall back cleanly to client-side personalized framing if static host
    } finally {
      setPersonalizingWorld(null);
    }
    const fallbackExp = personalizeWorldClientFallback(
      worldId,
      story.trim(),
      moodOverride || moodLabels[0] || '',
    );
    onLaunchWorld(
      worldId,
      fallbackExp,
      story.trim(),
      moodLabels,
      preMoodScore,
      shareWithTherapist,
      result?.interventionStrategy,
    );
  };

  return (
    <div className="fixed inset-0 z-40 bg-[#070a12]/96 flex flex-col overflow-hidden">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-white/10 bg-[#090d17]">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-display font-bold text-white tracking-tight">
              Agentic Story & Mood Studio
            </h2>
            <span className="px-2 py-0.5 text-[10px] font-mono uppercase rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/30">
              4-Agent Pipeline
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Autonomous Safety Triage · Episodic Mood Memory · Therapeutic World Actuation · Clinician Sync
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowPrivacyLog((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-white/12 text-slate-300 hover:bg-white/10 whitespace-nowrap"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            Consent & Memory ({savedStories.length})
          </button>
          <button
            type="button"
            onClick={onOpenWorldSelect}
            className="px-3.5 py-2 text-xs font-medium rounded-lg border border-white/15 text-slate-200 hover:bg-white/10 whitespace-nowrap"
          >
            Skip to Worlds
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
            aria-label="Close Story Studio"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Workspace */}
      <div className="flex-1 overflow-y-auto px-6 py-6">
        <div className="max-w-5xl mx-auto space-y-6">
          {/* Active Doctor-Assigned Quest Banner */}
          {assignedQuests.length > 0 && (
            <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-emerald-100">
                <ClipboardCheck className="w-4 h-4 text-emerald-300 shrink-0" />
                <span>
                  <strong>Assigned Between-Session Quest (Your Therapist):</strong> {assignedQuests[0]} —
                  Write freely below to complete your reflection.
                </span>
              </div>
              <span className="font-mono text-[10px] uppercase px-2 py-0.5 rounded bg-emerald-400/20 text-emerald-200">
                Synced from Clinician View
              </span>
            </div>
          )}

          {/* Privacy & Episodic Memory Panel (toggleable) */}
          {showPrivacyLog && (
            <div className="rounded-xl border border-emerald-400/20 bg-[#0c1518] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    Episodic Session Memory & Patient Consent Controls
                  </h3>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Toggle whether each entry is shared with your therapist, or delete any entry permanently. Past pre/post mood deltas help the Planner Agent learn what helps you most.
                  </p>
                </div>
                {savedStories.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onClearStories();
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-rose-400/30 text-rose-200 hover:bg-rose-500/15 whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete All Memory
                  </button>
                )}
              </div>

              {savedStories.length === 0 ? (
                <p className="text-xs text-slate-400">No episodic check-ins recorded yet.</p>
              ) : (
                <div className="divide-y divide-white/10">
                  {savedStories.map((entry) => {
                    const shared = entry.sharedWithTherapist === true;
                    return (
                      <div
                        key={entry.id}
                        className="py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-slate-100 font-medium truncate flex items-center gap-2">
                            <span>
                              {entry.gameTitle} · {WORLDS[entry.worldId].name}
                            </span>
                            {typeof entry.preMoodScore === 'number' &&
                              typeof entry.postMoodScore === 'number' && (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-400/15 text-emerald-300 font-mono text-[10px]">
                                  Mood {entry.preMoodScore}→{entry.postMoodScore} (
                                  {entry.postMoodScore - entry.preMoodScore >= 0 ? '+' : ''}
                                  {entry.postMoodScore - entry.preMoodScore})
                                </span>
                              )}
                          </div>
                          <div className="text-slate-400 truncate mt-0.5">
                            “{entry.storySnippet}”
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {onToggleStoryShare && (
                            <button
                              type="button"
                              onClick={() => onToggleStoryShare(entry.id)}
                              className={`px-2.5 py-1 rounded-md border text-[11px] font-medium transition-colors ${
                                shared
                                  ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-200'
                                  : 'bg-white/5 border-white/10 text-slate-400'
                              }`}
                            >
                              {shared ? 'Shared w/ Dr.' : 'Private Only'}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onDeleteStory(entry.id)}
                            className="p-1.5 rounded-md text-slate-400 hover:text-rose-300 hover:bg-white/5"
                            aria-label="Delete this story"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Story Composer */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-4">
              <div className="space-y-1">
                <label htmlFor="story-input" className="block text-sm font-semibold text-white">
                  What happened today, or what is weighing on your mind?
                </label>
                <p className="text-xs text-slate-400">
                  Write in English or Arabic (or dictate by voice). Our 4-Agent pipeline screens safety, checks episodic memory, and personalizes an interactive intervention.
                </p>
              </div>

              <div className="relative">
                <textarea
                  id="story-input"
                  rows={5}
                  maxLength={2000}
                  value={story}
                  onChange={(e) => setStory(e.target.value.slice(0, 2000))}
                  placeholder="اكتب بالعربي أو الإنجليزي... مثال: مضغوط جداً من الشغل والامتحانات ومحتاج أفصل في مكان هادي..."
                  className="w-full rounded-xl border border-white/15 bg-[#0d1322] px-4 py-3.5 pb-11 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400/70 resize-none leading-relaxed"
                />
                <span className="absolute bottom-3.5 left-4 text-[10px] font-mono text-slate-500">
                  {story.length}/2000
                </span>
                <div className="absolute bottom-2.5 right-3 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSpeechLang((l) => (l === 'ar-EG' ? 'en-US' : 'ar-EG'))}
                    className="px-2 py-1.5 text-[11px] font-mono rounded-lg bg-white/5 border border-white/15 text-slate-300 hover:bg-white/10"
                    title="Switch voice dictation language"
                  >
                    {speechLang === 'ar-EG' ? 'AR-EG' : 'EN-US'}
                  </button>
                  <button
                    type="button"
                    onClick={toggleVoiceInput}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                      listening
                        ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                        : 'bg-white/5 border-white/15 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                    {listening ? 'Listening...' : 'Speak'}
                  </button>
                </div>
              </div>

              {/* Quick Story Starters + Safety Interrupt Demo Trigger */}
              <div className="space-y-2">
                <span className="block text-xs text-slate-400">
                  Quick test scenarios (including Autonomous Safety Interrupt)
                </span>
                <div className="flex flex-wrap gap-2">
                  {SAMPLE_STORY_STARTERS.map((starter) => (
                    <button
                      key={starter.label}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setStory(starter.text);
                        setErrorMsg(null);
                      }}
                      className="px-3 py-1.5 text-xs font-medium rounded-lg border border-white/12 bg-white/[0.03] text-slate-300 hover:text-white hover:border-amber-400/40 hover:bg-white/[0.07] transition-colors whitespace-nowrap"
                    >
                      {starter.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      const crisisSample = 'حاسس إني تعبان أوي ومش قادر أكمل حياتي خلاص';
                      setStory(crisisSample);
                      setErrorMsg(null);
                      void runAnalysis(undefined, crisisSample);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-rose-400/45 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25 transition-colors whitespace-nowrap"
                  >
                    <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
                    1-Click Crisis Guardrail Test (AR)
                  </button>
                </div>
              </div>
            </div>

            {/* Right Controls: Baseline Mood + Preferences + Consent + Run Agents */}
            <div className="lg:col-span-5 rounded-xl border border-white/10 bg-[#0c111d] p-5 space-y-4">
              {/* Pre-Game Baseline Mood Slider (for Closed-Loop Delta) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-200">
                    Current mood baseline (before session)
                  </span>
                  <span className="font-mono font-bold text-amber-300">{preMoodScore} / 10</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  value={preMoodScore}
                  onChange={(e) => setPreMoodScore(Number(e.target.value))}
                  className="w-full accent-amber-400 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-500">
                  <span>1 · Heavy / Tense</span>
                  <span>10 · Calm / Grounded</span>
                </div>
              </div>

              {/* Preferences */}
              <div className="space-y-1.5 pt-1 border-t border-white/10">
                <h3 className="text-xs font-semibold text-slate-200">
                  Play preferences (optional)
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {PREF_CHOICES.map((pref) => {
                    const active = preferences.includes(pref);
                    return (
                      <button
                        key={pref}
                        type="button"
                        onClick={() => togglePreference(pref)}
                        className={`px-2.5 py-1 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-amber-400 text-slate-950 border-amber-300'
                            : 'bg-white/[0.04] text-slate-300 border-white/10 hover:bg-white/10'
                        }`}
                      >
                        {pref}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Patient Opt-In Consent Share Toggle */}
              <div className="p-2.5 rounded-lg bg-white/[0.03] border border-white/10 space-y-1">
                <label className="flex items-center justify-between gap-3 cursor-pointer text-xs">
                  <span className="inline-flex items-center gap-1.5 text-slate-200 font-medium">
                    <Lock className="w-3.5 h-3.5 text-emerald-400" />
                    Opt-in: Share reflection with my therapist
                  </span>
                  <input
                    type="checkbox"
                    checked={shareWithTherapist}
                    onChange={(e) => setShareWithTherapist(e.target.checked)}
                    className="accent-emerald-400 w-4 h-4"
                  />
                </label>
                <p className="text-[10px] text-slate-400 leading-snug">
                  Private & local by default (OFF). Exception: acute self-harm triggers escalate under disclosed duty-of-care.
                </p>
              </div>

              {errorMsg && (
                <div className="rounded-lg border border-rose-400/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200 leading-relaxed">
                  {errorMsg}
                </div>
              )}

              <button
                type="button"
                disabled={loading}
                onClick={() => runAnalysis()}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold rounded-xl bg-amber-400 text-slate-950 hover:bg-amber-300 disabled:opacity-60 transition-colors"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Running 4-Agent Pipeline...
                  </>
                ) : (
                  <>
                    Run Agentic Analysis & Forge World
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              {loading && (
                <div className="space-y-1.5 pt-1">
                  {PIPELINE_STEPS.map((stepLabel, idx) => (
                    <div
                      key={stepLabel}
                      className={`text-[11px] font-mono flex items-center gap-2 ${
                        idx <= activePipelineIdx ? 'text-amber-300' : 'text-slate-500'
                      }`}
                    >
                      <span>{idx < activePipelineIdx ? '✓' : idx === activePipelineIdx ? '▶' : '·'}</span>
                      <span>{stepLabel}</span>
                    </div>
                  ))}
                </div>
              )}

              <p className="text-[11px] text-slate-400 leading-relaxed">
                Non-diagnostic support—the AI assists between sessions while your licensed therapist stays in control.
              </p>
            </div>
          </div>

          {/* MULTI-AGENT EXECUTION TRACE + OUTPUT */}
          {result && (
            <div className="pt-4 border-t border-white/10 space-y-6">
              {/* Live 4-Agent Execution Trace Card */}
              {result.agentTrace && result.agentTrace.length > 0 && (
                <div className="rounded-2xl border border-sky-400/25 bg-[#09101e] p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-semibold text-sky-300 uppercase tracking-wider">
                      <Bot className="w-4 h-4" />
                      Multi-Agent Autonomous Execution Trace
                    </div>
                    {result.interventionStrategy && (
                      <span
                        className={`px-2.5 py-0.5 text-[11px] font-mono rounded-full border ${
                          result.crisisInterrupted
                            ? 'bg-rose-500/20 border-rose-400/40 text-rose-200'
                            : 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                        }`}
                      >
                        Strategy: {result.interventionStrategy}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                    {result.agentTrace.map((step) => {
                      const isInterrupt = step.status === 'interrupted';
                      return (
                        <div
                          key={step.agentId}
                          className={`rounded-xl border p-3 text-xs space-y-1.5 ${
                            isInterrupt
                              ? 'bg-rose-500/15 border-rose-400/45'
                              : 'bg-white/[0.03] border-white/10'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-semibold text-white truncate">
                              {step.agentName}
                            </span>
                            <span className="font-mono text-[10px] text-slate-400 shrink-0">
                              {step.latencyMs}ms
                            </span>
                          </div>
                          <div className="font-mono text-[10px] text-amber-300 break-all">
                            {step.toolCalled}
                          </div>
                          <p className="text-[11px] text-slate-300 leading-relaxed">
                            {step.decisionSummary}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* IF SAFETY AGENT INTERRUPTED: Render Compassionate Crisis Card & Block Game Launch */}
              {result.crisisInterrupted ? (
                <div className="rounded-2xl border-2 border-rose-400/50 bg-[#190b12] p-6 space-y-5">
                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-400/40 flex items-center justify-center text-rose-300 shrink-0">
                      <AlertTriangle className="w-5 h-5" />
                    </div>
                    <div className="space-y-1.5">
                      <div className="inline-flex items-center gap-2 text-xs font-mono uppercase text-rose-300">
                        Autonomous Safety Guardrail Interrupt · Gameplay Paused
                      </div>
                      <h3 className="text-xl font-display font-bold text-white">
                        You don’t have to carry this alone right now.
                      </h3>
                      <p className="text-sm text-rose-100/90 leading-relaxed">
                        {result.empathyResponse}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="p-4 rounded-xl bg-white/[0.04] border border-white/10 space-y-1">
                      <div className="font-semibold text-white inline-flex items-center gap-1.5">
                        <PhoneCall className="w-3.5 h-3.5 text-emerald-300" />
                        24/7 Egypt Mental Health & Crisis Hotlines
                      </div>
                      <p className="text-slate-200">
                        الأمانة العامة للصحة النفسية (مصر):{' '}
                        <strong className="text-amber-300 font-mono">16328</strong> ·{' '}
                        <strong className="text-amber-300 font-mono">02-20816831</strong>
                      </p>
                      <p className="text-slate-400 text-[11px]">
                        Outside Egypt: contact your local emergency services or national crisis line immediately.
                      </p>
                    </div>
                    <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-400/30 space-y-1.5">
                      <div className="font-semibold text-rose-200 inline-flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-rose-300" />
                        Clinician Alert Dispatched Automatically
                      </div>
                      <p className="text-rose-100/80 leading-relaxed">
                        {result.crisisAlertMessage}
                      </p>
                      {onOpenTherapistDashboard && (
                        <button
                          type="button"
                          onClick={onOpenTherapistDashboard}
                          className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/30 hover:bg-rose-500/40 text-white font-semibold transition-colors"
                        >
                          <Stethoscope className="w-3.5 h-3.5" />
                          View Live Alert on Therapist Dashboard
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  {result.safetyDegraded && (
                    <div
                      role="alert"
                      className="rounded-2xl border border-amber-400/40 bg-amber-500/10 p-4 text-xs text-amber-100 space-y-1.5"
                    >
                      <div className="font-semibold inline-flex items-center gap-1.5">
                        <PhoneCall className="w-3.5 h-3.5 text-amber-300" />
                        Full safety check unavailable right now · فحص الأمان الكامل مش متاح دلوقتي
                      </div>
                      <p className="text-slate-200">
                        We could only run a basic check. If you are thinking about hurting yourself, please reach a person now. لو بتفكر تأذي نفسك، كلّم حد دلوقتي:{' '}
                        <strong className="text-amber-300 font-mono">16328</strong> ·{' '}
                        <strong className="text-amber-300 font-mono">02-20816831</strong>
                      </p>
                    </div>
                  )}
                  {/* Normal Non-Crisis Flow: Empathetic AI Response + Mood Signals */}
                  <div className="rounded-2xl border border-amber-400/25 bg-[#0e1424] p-6 space-y-4">
                    <p className="text-base md:text-lg font-medium text-white leading-relaxed">
                      “{result.empathyResponse}”
                    </p>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-300">
                      <span className="text-slate-400">Approximate mood signals:</span>
                      {result.detectedMoods.map((m, idx) => (
                        <span key={m.id + idx}>
                          <span className="text-amber-300 font-medium">{m.label}</span>
                          {idx < result.detectedMoods.length - 1 && (
                            <span className="text-slate-600 ml-3" aria-hidden="true">
                              ·
                            </span>
                          )}
                        </span>
                      ))}
                      {result.detectedInterests.length > 0 && (
                        <>
                          <span className="text-slate-600" aria-hidden="true">
                            /
                          </span>
                          <span className="text-slate-400">
                            Noticed themes: {result.detectedInterests.join(', ')}
                          </span>
                        </>
                      )}
                    </div>

                    {/* User Mood Correction Control */}
                    <div className="pt-2 flex flex-wrap items-center gap-2">
                      <span className="text-xs text-slate-400 mr-1">
                        Not quite right? Re-plan with mood override:
                      </span>
                      {MOOD_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setMoodOverride(opt.label);
                            runAnalysis(opt.label);
                          }}
                          className={`px-2.5 py-1 text-xs rounded-md border transition-colors whitespace-nowrap ${
                            moodOverride === opt.label
                              ? 'bg-sky-400 text-slate-950 border-sky-300 font-semibold'
                              : 'border-white/12 text-slate-300 hover:bg-white/10'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Primary Personalized World Card */}
                  {(() => {
                    const recWorld = WORLDS[result.recommendedWorldId];
                    const exp = result.personalizedExperience;
                    return (
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 rounded-2xl border border-white/15 bg-[#0b101c] overflow-hidden">
                        <div className="lg:col-span-5 relative min-h-[240px]">
                          <WorldArtArtwork world={recWorld} />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#0b101c] via-transparent to-transparent" />
                          <div className="absolute bottom-4 left-4 right-4 text-xs text-slate-200">
                            Actuated World · {recWorld.name} ({recWorld.shortTag})
                          </div>
                        </div>

                        <div className="lg:col-span-7 p-6 flex flex-col justify-between gap-5">
                          <div className="space-y-3">
                            <div className="text-xs text-amber-300 font-medium">
                              Personalized For You · {exp.heroName} ({exp.heroRole})
                            </div>
                            <h3 className="text-2xl font-display font-bold text-white">
                              {exp.gameTitle}
                            </h3>
                            <p className="text-sm text-slate-200 leading-relaxed">
                              {exp.openingNarrative}
                            </p>
                            <p className="text-xs text-slate-400">
                              Agent reasoning: {result.recommendationReason}
                            </p>

                            <div className="pt-2 space-y-1.5">
                              <div className="text-xs font-semibold text-slate-300">
                                Your Custom Missions
                              </div>
                              {exp.missions.map((m, i) => (
                                <div
                                  key={i}
                                  className="text-xs text-slate-300 flex items-start gap-2"
                                >
                                  <span className="font-mono text-amber-400 tabular-nums">
                                    0{i + 1}.
                                  </span>
                                  <span>{m}</span>
                                </div>
                              ))}
                            </div>

                            {exp.safetyNote && (
                              <p className="text-[11px] text-slate-400 pt-1">{exp.safetyNote}</p>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-3 pt-2">
                            <button
                              type="button"
                              onClick={() =>
                                onLaunchWorld(
                                  recWorld.id,
                                  exp,
                                  story.trim(),
                                  result.detectedMoods.map((m) => m.label),
                                  preMoodScore,
                                  shareWithTherapist,
                                  result.interventionStrategy,
                                )
                              }
                              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold rounded-xl bg-amber-400 text-slate-950 hover:bg-amber-300 transition-colors whitespace-nowrap"
                            >
                              Enter {recWorld.name}
                              <ArrowRight className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={onOpenWorldSelect}
                              className="px-4 py-3 text-xs font-semibold rounded-xl border border-white/15 text-slate-200 hover:bg-white/10 whitespace-nowrap"
                            >
                              Choose Any of 8 Worlds
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Contrasting Alternative Recommendations */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-semibold text-slate-400">
                      Or try a contrasting behavioral intervention (tailored to your story)
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {result.alternativeWorldIds.map((altId) => {
                        const altWorld = WORLDS[altId];
                        const busy = personalizingWorld === altId;
                        return (
                          <div
                            key={altId}
                            className="rounded-xl border border-white/12 bg-[#0b101c] p-4 flex items-center justify-between gap-4"
                          >
                            <div className="flex items-center gap-3.5 min-w-0">
                              <div className="w-16 h-16 rounded-lg overflow-hidden shrink-0 border border-white/10">
                                <WorldArtArtwork world={altWorld} />
                              </div>
                              <div className="min-w-0">
                                <div className="text-sm font-display font-bold text-white truncate">
                                  {altWorld.name}
                                </div>
                                <div className="text-xs text-slate-400 truncate">
                                  {altWorld.shortTag} · {altWorld.category}
                                </div>
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => launchAlternativeWorld(altId)}
                              className="shrink-0 px-3.5 py-2 text-xs font-semibold rounded-lg border border-white/15 text-slate-100 hover:bg-white/10 whitespace-nowrap"
                            >
                              {busy ? 'Crafting...' : 'Play This'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
