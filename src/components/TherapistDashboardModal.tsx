import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Brain,
  CheckCircle2,
  ClipboardList,
  FileText,
  Lock,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { SavedStoryEntry, WorldId } from '../types/game';
import { WORLDS } from '../data/worlds';

interface TherapistDashboardModalProps {
  savedStories: SavedStoryEntry[];
  onClose: () => void;
  onAssignQuestToPatient?: (questTitle: string) => void;
}

interface PatientProfile {
  id: string;
  name: string;
  age: number;
  riskLevel: 'green' | 'amber' | 'red';
  interests: string[];
  goals: string[];
  moodTimeline: { day: string; mood: string; score: number }[];
  latestVenting: string;
  aiMood: { label: string; confidence: number; themes: string[] };
  recommendedWorld: WorldId;
  recommendedReason: string;
  tasksCompleted: string;
  aiSummary: {
    chiefConcerns: string;
    progress: string;
    risks: string;
    nextSteps: string[];
  };
  soapOutline: {
    subjective: string;
    objective: string;
    assessment: string;
    plan: string;
  };
  similarCases: {
    id: string;
    match: number;
    pattern: string;
    whatHelped: string;
  }[];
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
      'Loves cats and experiences racing thoughts; gentle care tasks help lower arousal.',
    tasksCompleted: '4 / 5 this week',
    aiSummary: {
      chiefConcerns: 'Post-presentation rumination and fear of negative evaluation at work.',
      progress: 'Completed 4/5 assigned quests; self-reported mood improved from 4 to 6 after Cat Café.',
      risks: 'No self-harm language detected. Mild sleep disruption reported on Wed/Thu.',
      nextSteps: [
        'Continue graded exposure to team meetings',
        'Assign evening Brain-Dump Writing + Sunlit Garden wind-down',
        'Review cognitive reframing triggers in next session',
      ],
    },
    soapOutline: {
      subjective: 'Client reports persistent replay of workplace presentation and feeling scrutinized.',
      objective: 'Logged 4 therapeutic exercises; engaged 14 mins in Whisker Hearth Cat Café.',
      assessment: 'Moderate performance anxiety with rumination; responsive to cozy grounding play.',
      plan: 'Assign 5-min Brain-Dump quest before bed; evaluate sleep quality next Tuesday.',
    },
    similarCases: [
      {
        id: 'Case #104 (Anonymized)',
        match: 87,
        pattern: 'Performance anxiety with post-event rumination',
        whatHelped: 'Brain-dump writing + behavioral experiments',
      },
      {
        id: 'Case #077 (Anonymized)',
        match: 81,
        pattern: 'Social evaluation fear & sleep disruption',
        whatHelped: 'Evening wind-down routine + CBT thought records',
      },
      {
        id: 'Case #031 (Anonymized)',
        match: 76,
        pattern: 'Workplace tension & avoidance cycle',
        whatHelped: 'Graded exposure + low-arousal relaxation games',
      },
    ],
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
      'High-energy frustration channeled safely through rhythmic, non-graphic boxing rounds and story framing.',
    tasksCompleted: '5 / 5 this week',
    aiSummary: {
      chiefConcerns: 'Workplace credit dispute triggering anger and feelings of invisibility.',
      progress: 'Used Iron Ring Boxing & Action Citadel to decompress before sending a calm follow-up email.',
      risks: 'Low risk. Strong emotional regulation recovery within 24 hours.',
      nextSteps: [
        'Role-play assertive boundary setting',
        'Keep tracking anger-to-action cooldown time',
      ],
    },
    soapOutline: {
      subjective: 'Expressed anger over manager taking credit; noted feeling unheard.',
      objective: 'Completed 5/5 tasks; high engagement in Action & Boxing worlds.',
      assessment: 'Situational frustration; effective use of gamified emotional release.',
      plan: 'Prepare structured 1-on-1 talking points for upcoming sprint review.',
    },
    similarCases: [
      {
        id: 'Case #089 (Anonymized)',
        match: 84,
        pattern: 'Workplace boundary frustration',
        whatHelped: 'Active somatic release + assertive script rehearsal',
      },
      {
        id: 'Case #052 (Anonymized)',
        match: 78,
        pattern: 'Anger rumination after unfair feedback',
        whatHelped: 'Story-based perspective reframing quests',
      },
    ],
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
      'Paced underwater exploration turns restless energy into calm, mission-based focus.',
    tasksCompleted: '4 / 4 this week',
    aiSummary: {
      chiefConcerns: 'Task switching and restlessness during study blocks.',
      progress: 'Deep-Sea Dive and Astral Drift sessions preceded 45-min focused study sprints.',
      risks: 'No risk indicators.',
      nextSteps: ['Pair 10-min Deep Sea Dive with Pomodoro study blocks'],
    },
    soapOutline: {
      subjective: 'Reports feeling scattered and bored with repetitive academic routine.',
      objective: 'Completed 4/4 quests; high completion rate in exploration worlds.',
      assessment: 'Restlessness responds positively to structured novelty and breathing-paced exploration.',
      plan: 'Continue gamified focus warm-ups and weekly goal check-ins.',
    },
    similarCases: [
      {
        id: 'Case #112 (Anonymized)',
        match: 83,
        pattern: 'Restlessness & task-initiation friction',
        whatHelped: 'Short adventure warm-up + micro-mission chunking',
      },
    ],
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
  onClose,
  onAssignQuestToPatient,
}) => {
  const [selectedPatientId, setSelectedPatientId] = useState<string>(DEMO_PATIENTS[0].id);
  const [aiTab, setAiTab] = useState<'summary' | 'soap' | 'similar'>('summary');
  const [selectedQuest, setSelectedQuest] = useState<string>(QUEST_LIBRARY[0].title);
  const [customNote, setCustomNote] = useState<string>(
    'Write for 5 minutes about what is on your mind. No editing, no judgment.',
  );
  const [assignedQuests, setAssignedQuests] = useState<Record<string, string[]>>({
    p1: ['Brain-Dump Writing (5 min)'],
  });
  const [toast, setToast] = useState<string | null>(null);
  const [crisisSimActive, setCrisisSimActive] = useState<boolean>(false);

  const patient = DEMO_PATIENTS.find((p) => p.id === selectedPatientId) ?? DEMO_PATIENTS[0];

  const handleAssign = () => {
    setAssignedQuests((prev) => ({
      ...prev,
      [patient.id]: [selectedQuest, ...(prev[patient.id] ?? [])],
    }));
    onAssignQuestToPatient?.(selectedQuest);
    setToast(`Assigned "${selectedQuest}" to ${patient.name} — synced to Patient App.`);
    setTimeout(() => setToast(null), 3500);
  };

  const riskBadge = (level: 'green' | 'amber' | 'red') => {
    if (level === 'red')
      return 'bg-rose-500/20 text-rose-300 border-rose-400/40';
    if (level === 'amber')
      return 'bg-amber-500/20 text-amber-300 border-amber-400/40';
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
                  Nafas (نَفَس) · Therapist Follow-Up Dashboard
                </h2>
                <span className="px-2 py-0.5 text-[10px] font-mono uppercase rounded-full bg-sky-400/15 text-sky-300 border border-sky-400/30">
                  Clinician View
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Dr. Mona Hassan · Serenity Clinic · Between-Session AI Decision Support
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setCrisisSimActive((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                crisisSimActive
                  ? 'bg-rose-500/25 border-rose-400/50 text-rose-200'
                  : 'border-white/15 text-slate-300 hover:bg-white/10'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
              {crisisSimActive ? 'Resolve Safety Alert' : 'Simulate Safety Alert'}
            </button>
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

        {/* Optional Crisis Safety Layer Banner */}
        {crisisSimActive && (
          <div className="px-5 py-2.5 bg-rose-500/15 border-b border-rose-400/40 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-rose-200">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>
                <strong>Safety Layer Triggered (Demo):</strong> Crisis language detected in a patient check-in.
                Game flow paused automatically, emergency helpline surfaced to patient, and priority alert routed here.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setCrisisSimActive(false)}
              className="px-2.5 py-1 rounded-md bg-rose-500/30 text-rose-100 hover:bg-rose-500/40 font-semibold"
            >
              Acknowledge & Follow Up
            </button>
          </div>
        )}

        {/* Toast */}
        {toast && (
          <div className="px-5 py-2 bg-emerald-500/15 border-b border-emerald-400/30 text-xs text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-300" />
            {toast}
          </div>
        )}

        {/* Main 3-Column Body */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-y-auto lg:overflow-hidden">
          {/* Left Sidebar: Patient List */}
          <aside className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-white/10 p-4 overflow-y-auto space-y-4 bg-[#090e1a]">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-wider">
                <Users className="w-3.5 h-3.5" /> Active Patients ({DEMO_PATIENTS.length})
              </span>
              <span className="text-emerald-300">Consent Sync On</span>
            </div>

            <div className="space-y-2">
              {DEMO_PATIENTS.map((p) => {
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
                      <span className="font-semibold text-sm text-white">
                        {p.name} <span className="text-xs font-normal text-slate-400">· {p.age}y</span>
                      </span>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-mono uppercase rounded-full border ${riskBadge(
                          p.riskLevel,
                        )}`}
                      >
                        {p.riskLevel}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400">
                      <span>Mood: {p.aiMood.label}</span>
                      <span>{p.tasksCompleted}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Live Patient App Sync Box */}
            <div className="pt-3 border-t border-white/10 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-semibold text-amber-300 uppercase tracking-wider">
                <span>Live App Check-ins</span>
                <span className="font-mono">{savedStories.length}</span>
              </div>
              {savedStories.length === 0 ? (
                <p className="text-xs text-slate-400 leading-relaxed">
                  Share a story in <strong>Patient View → Story Studio</strong> and it will appear here in real time.
                </p>
              ) : (
                <div className="space-y-2">
                  {savedStories.slice(0, 3).map((s) => (
                    <div
                      key={s.id}
                      className="p-2.5 rounded-lg bg-amber-400/10 border border-amber-400/25 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between text-[10px] text-amber-200">
                        <span className="font-semibold">{WORLDS[s.worldId]?.name ?? s.worldId}</span>
                        <span className="inline-flex items-center gap-1">
                          <Lock className="w-2.5 h-2.5" /> Shared
                        </span>
                      </div>
                      <p className="text-slate-200 line-clamp-2">“{s.storySnippet}”</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>

          {/* Center Column: Patient Timeline, Shared Venting & Assign Quest */}
          <section className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-white/10 p-5 overflow-y-auto space-y-5">
            {/* Patient Header */}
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

            {/* 5-Day Mood Timeline */}
            <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-200">Between-Session Mood Trend</span>
                <span className="text-slate-400">1 = Low · 10 = Calm/Balanced</span>
              </div>
              <div className="grid grid-cols-5 gap-2 items-end h-28 pt-2">
                {patient.moodTimeline.map((pt) => (
                  <div key={pt.day} className="flex flex-col items-center gap-1.5 h-full justify-end">
                    <span className="text-[10px] font-mono text-slate-300">{pt.score}/10</span>
                    <div className="w-full max-w-[36px] bg-white/5 rounded-t-lg overflow-hidden h-16 flex items-end">
                      <div
                        className="w-full rounded-t-lg transition-all"
                        style={{
                          height: `${pt.score * 10}%`,
                          background:
                            pt.score <= 4
                              ? 'linear-gradient(to top, #f59e0b, #fbbf24)'
                              : 'linear-gradient(to top, #10b981, #34d399)',
                        }}
                      />
                    </div>
                    <span className="text-[11px] text-slate-400">{pt.day}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Shared Entry + AI Game Recommendation */}
            <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-200 inline-flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-amber-300" /> Latest Shared Reflection
                </span>
                <span className="text-[11px] text-emerald-300 inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" /> Patient Shared
                </span>
              </div>
              <p className="text-sm text-slate-200 italic leading-relaxed">
                “{patient.latestVenting}”
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
                <span className="px-2 py-0.5 rounded-md bg-amber-400/15 text-amber-200 border border-amber-400/30">
                  Detected: {patient.aiMood.label} ({Math.round(patient.aiMood.confidence * 100)}%)
                </span>
                {patient.aiMood.themes.map((th) => (
                  <span key={th} className="px-2 py-0.5 rounded-md bg-white/5 text-slate-300">
                    {th}
                  </span>
                ))}
              </div>
              <div className="p-3 rounded-lg bg-sky-500/10 border border-sky-400/25 text-xs text-sky-100">
                <strong>AI Recommended World:</strong> {WORLDS[patient.recommendedWorld].name} —{' '}
                {patient.recommendedReason}
              </div>
            </div>

            {/* Assign Therapeutic Quest */}
            <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-200 inline-flex items-center gap-1.5">
                  <ClipboardList className="w-3.5 h-3.5 text-emerald-300" /> Assign Therapeutic Quest
                </span>
                <span className="text-slate-400">Appears instantly in Patient App</span>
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
                placeholder="Optional personal instruction for the patient..."
                className="w-full px-3 py-2 text-xs rounded-lg bg-[#080c17] border border-white/15 text-slate-100 focus:outline-none focus:border-amber-400/50"
              />
              <div className="flex items-center justify-between gap-3">
                <span className="text-[11px] text-slate-400">
                  Active quests: {(assignedQuests[patient.id] ?? []).length}
                </span>
                <button
                  type="button"
                  onClick={handleAssign}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-amber-400 text-slate-950 hover:bg-amber-300 transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  Assign to {patient.name}
                </button>
              </div>
            </div>
          </section>

          {/* Right Column: AI Clinical Assistant Panel */}
          <aside className="lg:col-span-4 p-5 overflow-y-auto space-y-4 bg-[#090e1a]">
            <div className="flex items-center gap-2">
              <Brain className="w-4 h-4 text-amber-300" />
              <h4 className="font-display font-bold text-sm text-white">
                AI Clinical Assistant (Decision Support)
              </h4>
            </div>

            {/* Tabs */}
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-white/[0.04] border border-white/10 text-xs">
              {(
                [
                  ['summary', 'Summarize'],
                  ['soap', 'SOAP Notes'],
                  ['similar', 'Similar Cases'],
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
                  <div className="text-amber-300 font-semibold uppercase text-[10px]">Chief Concerns</div>
                  <p className="text-slate-200 leading-relaxed">{patient.aiSummary.chiefConcerns}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 space-y-1">
                  <div className="text-emerald-300 font-semibold uppercase text-[10px]">Weekly Progress</div>
                  <p className="text-slate-200 leading-relaxed">{patient.aiSummary.progress}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 space-y-1">
                  <div className="text-sky-300 font-semibold uppercase text-[10px]">Safety & Risk Scan</div>
                  <p className="text-slate-200 leading-relaxed">{patient.aiSummary.risks}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 space-y-1.5">
                  <div className="text-slate-300 font-semibold uppercase text-[10px]">Suggested Next Steps</div>
                  <ul className="space-y-1 text-slate-200 list-disc pl-4">
                    {patient.aiSummary.nextSteps.map((step, i) => (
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
                    ['Subjective (S)', patient.soapOutline.subjective],
                    ['Objective (O)', patient.soapOutline.objective],
                    ['Assessment (A)', patient.soapOutline.assessment],
                    ['Plan (P)', patient.soapOutline.plan],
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
                  Anonymized case-embedding matches for clinician reference only (no PII stored in vectors):
                </p>
                {patient.similarCases.map((c) => (
                  <div
                    key={c.id}
                    className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-white">{c.id}</span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-400/15 text-emerald-300 font-mono text-[10px]">
                        {c.match}% match
                      </span>
                    </div>
                    <p className="text-slate-300">
                      <strong className="text-slate-200">Pattern:</strong> {c.pattern}
                    </p>
                    <p className="text-sky-200">
                      <strong>What helped:</strong> {c.whatHelped}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Responsible AI Disclaimer */}
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-400/25 text-[11px] text-emerald-100/90 leading-relaxed flex items-start gap-2">
              <Sparkles className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
              <span>
                <strong>Responsible AI:</strong> Nafas is a non-diagnostic therapy-support platform.
                All AI summaries and similar-case suggestions require therapist review—the AI assists,
                the therapist always decides.
              </span>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
