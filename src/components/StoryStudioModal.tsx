import React, { useRef, useState } from 'react';
import { ArrowRight, Mic, MicOff, RefreshCw, ShieldCheck, Trash2, X } from 'lucide-react';
import { MOOD_OPTIONS, SAMPLE_STORY_STARTERS, WORLDS } from '../data/worlds';
import {
  PersonalizedExperience,
  SavedStoryEntry,
  StoryAnalysisResult,
  WorldId,
} from '../types/game';
import { soundEngine } from '../utils/soundEngine';
import {
  analyzeStoryClientFallback,
  personalizeWorldClientFallback,
} from '../utils/demoAiFallback';
import { WorldArtArtwork } from './WorldArtCard';

interface StoryStudioModalProps {
  initialStory: string;
  savedStories: SavedStoryEntry[];
  preferences: string[];
  onSavePreferences: (prefs: string[]) => void;
  onDeleteStory: (id: string) => void;
  onClearStories: () => void;
  onLaunchWorld: (
    worldId: WorldId,
    experience: PersonalizedExperience,
    storyText: string,
    moodLabels: string[],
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

export const StoryStudioModal: React.FC<StoryStudioModalProps> = ({
  initialStory,
  savedStories,
  preferences,
  onSavePreferences,
  onDeleteStory,
  onClearStories,
  onLaunchWorld,
  onOpenWorldSelect,
  onClose,
}) => {
  const [story, setStory] = useState(initialStory);
  const [moodOverride, setMoodOverride] = useState('');
  const [loading, setLoading] = useState(false);
  const [personalizingWorld, setPersonalizingWorld] = useState<WorldId | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<StoryAnalysisResult | null>(null);
  const [listening, setListening] = useState(false);
  const [showPrivacyLog, setShowPrivacyLog] = useState(false);

  const recognitionRef = useRef<{ stop: () => void } | null>(null);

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
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setErrorMsg('Voice dictation is not supported in this browser. You can type your story directly.');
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
      rec.lang = 'en-US';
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

  const runAnalysis = async (overrideMoodLabel?: string) => {
    const trimmed = story.trim();
    if (trimmed.length < 3) {
      setErrorMsg('Share a sentence or tap one of the story prompts below to begin.');
      return;
    }
    soundEngine.playTransition();
    setLoading(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/analyze-story', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          story: trimmed,
          preferences,
          moodOverride: overrideMoodLabel ?? moodOverride,
        }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const data = await res.json();
        setResult(data as StoryAnalysisResult);
      } else {
        // Graceful client-side Agentic fallback (e.g. on static GitHub Pages demo)
        const fallbackResult = await analyzeStoryClientFallback(
          trimmed,
          preferences,
          overrideMoodLabel ?? moodOverride,
        );
        setResult(fallbackResult);
      }
    } catch {
      const fallbackResult = await analyzeStoryClientFallback(
        trimmed,
        preferences,
        overrideMoodLabel ?? moodOverride,
      );
      setResult(fallbackResult);
    } finally {
      setLoading(false);
    }
  };

  const launchAlternativeWorld = async (worldId: WorldId) => {
    soundEngine.playTransition();
    const moodLabels = result?.detectedMoods.map((m) => m.label) ?? [];
    if (!story.trim()) {
      onLaunchWorld(worldId, WORLDS[worldId].defaultExperience, '', moodLabels);
      return;
    }
    setPersonalizingWorld(worldId);
    try {
      const res = await fetch('/api/personalize-world', {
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
        onLaunchWorld(worldId, exp, story.trim(), moodLabels);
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
    onLaunchWorld(worldId, fallbackExp, story.trim(), moodLabels);
  };

  return (
    <div className="fixed inset-0 z-40 bg-[#070a12]/96 flex flex-col overflow-hidden">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-white/10 bg-[#090d17]">
        <div>
          <h2 className="text-lg font-display font-bold text-white tracking-tight">
            Story Studio
          </h2>
          <p className="text-xs text-slate-400">
            Share your day · AI crafts an approximate mood reflection & personalized playable world
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowPrivacyLog((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-white/12 text-slate-300 hover:bg-white/10 whitespace-nowrap"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            Privacy & History ({savedStories.length})
          </button>
          <button
            type="button"
            onClick={onOpenWorldSelect}
            className="px-3.5 py-2 text-xs font-medium rounded-lg border border-white/15 text-slate-200 hover:bg-white/10 whitespace-nowrap"
          >
            Skip Mood Check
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
      <div className="flex-1 overflow-y-auto px-6 py-8">
        <div className="max-w-5xl mx-auto space-y-8">
          {/* Privacy & Local Story History Panel (toggleable) */}
          {showPrivacyLog && (
            <div className="rounded-xl border border-emerald-400/20 bg-[#0c1518] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-white">Privacy & Story Controls</h3>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Your stories are saved only in your browser and never used for clinical profiling or gender stereotyping. Delete any entry anytime.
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
                    Delete All Stories
                  </button>
                )}
              </div>

              {savedStories.length === 0 ? (
                <p className="text-xs text-slate-400">No stories saved yet.</p>
              ) : (
                <div className="divide-y divide-white/10">
                  {savedStories.map((entry) => (
                    <div
                      key={entry.id}
                      className="py-2.5 flex items-center justify-between gap-4 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="text-slate-100 font-medium truncate">
                          {entry.gameTitle} · {WORLDS[entry.worldId].name}
                        </div>
                        <div className="text-slate-400 truncate mt-0.5">
                          “{entry.storySnippet}”
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteStory(entry.id)}
                        className="shrink-0 p-1.5 rounded-md text-slate-400 hover:text-rose-300 hover:bg-white/5"
                        aria-label="Delete this story"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Story Composer */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="story-input" className="block text-sm font-semibold text-white">
                  What happened today, or what kind of world feels right?
                </label>
                <p className="text-xs text-slate-400">
                  Write freely or use voice dictation. The AI creates a fictional hero, opening narrative, and custom missions inspired by your words.
                </p>
              </div>

              <div className="relative">
                <textarea
                  id="story-input"
                  rows={5}
                  value={story}
                  onChange={(e) => setStory(e.target.value)}
                  placeholder="Example: I had a frustrating afternoon where nothing went to plan, and I want an active challenge to blow off steam..."
                  className="w-full rounded-xl border border-white/15 bg-[#0d1322] px-4 py-3.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400/70 resize-none leading-relaxed"
                />
                <button
                  type="button"
                  onClick={toggleVoiceInput}
                  className={`absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                    listening
                      ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                      : 'bg-white/5 border-white/15 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                  {listening ? 'Listening...' : 'Speak'}
                </button>
              </div>

              {/* Quick Story Starters */}
              <div className="space-y-2">
                <span className="block text-xs text-slate-400">Or try a realistic example story</span>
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
                </div>
              </div>
            </div>

            {/* Preferences & Launch CTA */}
            <div className="lg:col-span-5 rounded-xl border border-white/10 bg-[#0c111d] p-5 space-y-5">
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-slate-200">
                  Your play preferences (optional)
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Two people feeling the exact same way may want completely different games. Pick what you enjoy.
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {PREF_CHOICES.map((pref) => {
                    const active = preferences.includes(pref);
                    return (
                      <button
                        key={pref}
                        type="button"
                        onClick={() => togglePreference(pref)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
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
                    Crafting Your World...
                  </>
                ) : (
                  <>
                    Analyze Story & Create World
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <p className="text-[11px] text-slate-400 leading-relaxed">
                Approximate reflection only—never a medical or psychological diagnosis. You can always adjust the mood or pick any of the 8 worlds freely.
              </p>
            </div>
          </div>

          {/* AI Mood Reflection & Personalized Recommendation Result */}
          {result && (
            <div className="pt-4 border-t border-white/10 space-y-6">
              {/* Empathetic AI Response + Approximate Mood Signals + Mood Override */}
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
                        <span className="text-slate-600 ml-3" aria-hidden="true">·</span>
                      )}
                    </span>
                  ))}
                  {result.detectedInterests.length > 0 && (
                    <>
                      <span className="text-slate-600" aria-hidden="true">/</span>
                      <span className="text-slate-400">
                        Noticed themes: {result.detectedInterests.join(', ')}
                      </span>
                    </>
                  )}
                </div>

                {/* User Mood Correction Control */}
                <div className="pt-2 flex flex-wrap items-center gap-2">
                  <span className="text-xs text-slate-400 mr-1">Not quite right? Adjust mood:</span>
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
                        Recommended World · {recWorld.name} ({recWorld.shortTag})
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
                          Why this suggestion: {result.recommendationReason}
                        </p>

                        <div className="pt-2 space-y-1.5">
                          <div className="text-xs font-semibold text-slate-300">Your Custom Missions</div>
                          {exp.missions.map((m, i) => (
                            <div key={i} className="text-xs text-slate-300 flex items-start gap-2">
                              <span className="font-mono text-amber-400 tabular-nums">0{i + 1}.</span>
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
                  Or try a contrasting direction (tailored to your story)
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
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
