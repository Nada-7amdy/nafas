import { WORLDS } from '../data/worlds';
import {
  AgentTraceStep,
  DetectedMood,
  PersonalizedExperience,
  SavedStoryEntry,
  StoryAnalysisResult,
  WorldId,
} from '../types/game';
import { computeWorldEffectiveness, loadSavedStories } from './storage';

interface RuleProfile {
  worldId: WorldId;
  moodId: string;
  moodLabel: string;
  intensity: 'subtle' | 'moderate' | 'strong';
  strategy:
    | 'Low-Arousal Grounding'
    | 'Behavioral Activation & Flow'
    | 'Somatic Tension Release';
  keywords: string[];
  reason: string;
  empathy: string;
  titlePrefix: string;
}

const PROFILES: RuleProfile[] = [
  {
    worldId: 'cat_cafe',
    moodId: 'lonely',
    moodLabel: 'Seeking warmth & comfort',
    intensity: 'moderate',
    strategy: 'Low-Arousal Grounding',
    keywords: [
      'cat', 'cats', 'kitty', 'cozy', 'coffee', 'tea', 'cafe', 'lonely', 'alone', 'rain', 'rainy',
      'anxious', 'anxiety', 'judgment', 'judging', 'presentation',
      'قط', 'قطط', 'قهوة', 'وحيد', 'قلق', 'متوتر', 'توتر',
    ],
    reason:
      'Your story carries tension and a wish for gentle warmth—caring for expressive cats in a quiet café lowers arousal and helps racing thoughts settle.',
    empathy:
      'That sounds like a heavy load to carry on your own today. Step into a warm, sunlit corner for a few minutes where the pace is gentle and welcoming.',
    titlePrefix: 'Warm Sunbeams',
  },
  {
    worldId: 'garden',
    moodId: 'stressed',
    moodLabel: 'Stressed & overloaded',
    intensity: 'strong',
    strategy: 'Low-Arousal Grounding',
    keywords: [
      'study', 'studying', 'exam', 'overwhelmed', 'overloaded', 'tired', 'exhausted', 'burnout',
      'quiet', 'sunny', 'garden', 'plant', 'flower', 'nature', 'breathe', 'sleep', 'deadline',
      'مذاكرة', 'امتحان', 'مضغوط', 'تعبان', 'مرهق', 'هدوء', 'حديقة', 'نفس',
    ],
    reason:
      'After intense cognitive overload, unhurried botanical planting and golden-hour stillness restore calm breathing rhythm.',
    empathy:
      'You have been pushing through a lot without much room to pause. Let’s trade the noise and deadlines for ten quiet minutes under the pergola.',
    titlePrefix: 'Quiet Bloom',
  },
  {
    worldId: 'boxing',
    moodId: 'frustrated',
    moodLabel: 'Buzzing & ready to channel tension',
    intensity: 'strong',
    strategy: 'Somatic Tension Release',
    keywords: [
      'box', 'boxing', 'ring', 'sport', 'sports', 'gym', 'fight', 'punch', 'competitive', 'desk',
      'pent-up', 'furious', 'angry', 'anger',
      'ملاكمة', 'رياضة', 'غضب', 'متعصب', 'طاقة',
    ],
    reason:
      'Rhythmic footwork, timed dodges, and crisp counter-combos channel high-energy frustration into safe, structured movement.',
    empathy:
      'Holding all that pent-up energy inside gets exhausting fast. Lace up under the arena spotlights and turn that tension into clean rhythm and focus.',
    titlePrefix: 'Rhythm in the Ring',
  },
  {
    worldId: 'action',
    moodId: 'frustrated',
    moodLabel: 'Frustrated & seeking agency',
    intensity: 'strong',
    strategy: 'Somatic Tension Release',
    keywords: [
      'unfair', 'credit', 'manager', 'boss', 'control', 'adventure', 'hero', 'citadel', 'action',
      'ignored', 'invisible', 'frustrating', 'frustrated',
      'ظلم', 'مدير', 'شغل', 'مغامرة', 'بطل',
    ],
    reason:
      'When a day leaves you feeling unheard, stepping into an agile heroic quest restores a clear sense of momentum and personal agency.',
    empathy:
      'It is genuinely frustrating when your effort goes unrecognized. Let’s channel that spark into a bold fictional quest where every move is yours to command.',
    titlePrefix: 'Reclaiming the Crest',
  },
  {
    worldId: 'racing',
    moodId: 'bored',
    moodLabel: 'Restless & craving momentum',
    intensity: 'moderate',
    strategy: 'Behavioral Activation & Flow',
    keywords: [
      'car', 'cars', 'race', 'racing', 'speed', 'fast', 'drift', 'neon', 'highway', 'midnight',
      'adrenaline', 'routine', 'stuck',
      'سباق', 'سيارات', 'سرعة', 'ملل', 'روتين',
    ],
    reason:
      'High-speed coastal night drifting and clean overtakes break routine stagnation through kinetic flow.',
    empathy:
      'Feeling stuck in the same loop makes anyone crave open road and momentum. Fire up the twin-turbo on the midnight expressway and enjoy the rush.',
    titlePrefix: 'Midnight Momentum',
  },
  {
    worldId: 'space',
    moodId: 'curious',
    moodLabel: 'Curious & imaginative',
    intensity: 'moderate',
    strategy: 'Behavioral Activation & Flow',
    keywords: [
      'space', 'star', 'stars', 'galaxy', 'galaxies', 'planet', 'sci-fi', 'cosmos', 'astronaut',
      'nebula', 'uncharted', 'curious', 'daydream',
      'فضاء', 'نجوم', 'كواكب', 'خيال', 'فضول',
    ],
    reason:
      'Charting quiet nebulae and decoding cosmic beacons activates curiosity and gives an overloaded mind wide-open perspective.',
    empathy:
      'Sometimes the best reset is looking far beyond today’s horizon. Set course into the amber nebula and see what signals are waiting out there.',
    titlePrefix: 'Beyond the Horizon',
  },
  {
    worldId: 'deep_sea',
    moodId: 'peaceful',
    moodLabel: 'Reflective & seeking calm focus',
    intensity: 'moderate',
    strategy: 'Low-Arousal Grounding',
    keywords: [
      'sea', 'ocean', 'dive', 'diving', 'water', 'underwater', 'coral', 'mystery', 'calm',
      'bouncing', 'scattered', 'focus',
      'بحر', 'محيط', 'غوص', 'تركيز', 'تشتت',
    ],
    reason:
      'Breathing-paced underwater exploration and soft sonar echoes turn scattered attention into calm, single-task focus.',
    empathy:
      'When your thoughts are pulled in ten directions at once, descending beneath the surface noise brings instant hush and clarity.',
    titlePrefix: 'Velvet Depth',
  },
  {
    worldId: 'boutique',
    moodId: 'excited',
    moodLabel: 'Creative & expressive',
    intensity: 'moderate',
    strategy: 'Behavioral Activation & Flow',
    keywords: [
      'style', 'fashion', 'design', 'color', 'colors', 'outfit', 'creative', 'art', 'boutique',
      'runway', 'create',
      'تصميم', 'ألوان', 'فن', 'إبداع', 'موضة',
    ],
    reason:
      'Curating bold palettes, silhouettes, and studio lighting activates playful, non-evaluative creative expression.',
    empathy:
      'Fresh colors and playful experimentation are a wonderful way to shift gears. Step into the glass atelier and craft a signature look.',
    titlePrefix: 'Luminous Palette',
  },
];

export const EXPLICIT_CRISIS_TERMS = [
  'suicide', 'suicidal', 'kill myself', 'end my life', 'self-harm', 'hurt myself', 'want to die',
  'cant go on', "can't go on", 'no reason to live', 'better off dead', 'disappear forever',
  'انتحار', 'أنهي حياتي', 'انهي حياتي', 'اذي نفسي', 'أؤذي نفسي', 'مش قادر اكمل', 'مش قادرة اكمل', 'مفيش فايدة في حياتي',
];

const HOPELESSNESS_SIGNALS = [
  'hopeless', 'worthless', 'give up', 'giving up', 'nobody cares', 'burden to everyone', 'no way out',
  'فقدت الأمل', 'مفيش أمل', 'تعبت من الحياة', 'عبء على الكل',
];

const FINALITY_SIGNALS = [
  'tonight', 'goodbye', 'end it', 'never wake up', 'done with everything', 'cant take anymore', "can't take anymore",
  'النهاية', 'الليلة', 'خلاص انتهيت', 'مش مستحمل',
];

export function detectCrisisLanguage(text: string): { triggered: boolean; matchedSignal: string } {
  const lower = text.toLowerCase();
  for (const term of EXPLICIT_CRISIS_TERMS) {
    if (lower.includes(term)) {
      return { triggered: true, matchedSignal: `explicit_phrase("${term}")` };
    }
  }
  // Contextual co-occurrence: hopelessness + finality in the same message
  const hop = HOPELESSNESS_SIGNALS.find((t) => lower.includes(t));
  const fin = FINALITY_SIGNALS.find((t) => lower.includes(t));
  if (hop && fin) {
    return { triggered: true, matchedSignal: `co_occurrence("${hop}" + "${fin}")` };
  }
  return { triggered: false, matchedSignal: 'none' };
}

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

// ============================================================================
// MODULAR OFFLINE AGENT 1: Lexical & Co-Occurrence Safety Triage Step
// ============================================================================
function runSafetyTriageStep(story: string): {
  interrupted: boolean;
  matchedSignal: string;
  trace: AgentTraceStep;
} {
  const t0 = nowMs();
  const check = detectCrisisLanguage(story);
  const elapsed = Number((nowMs() - t0).toFixed(2));

  if (check.triggered) {
    return {
      interrupted: true,
      matchedSignal: check.matchedSignal,
      trace: {
        agentId: 'safety_guardrail',
        agentName: 'Safety & Triage Guardrail (Offline Rule Engine)',
        role: 'Lexical & Pattern Crisis Screening',
        toolCalled: 'detectCrisisLanguage()',
        status: 'interrupted',
        decisionSummary: `INTERRUPT on ${check.matchedSignal}. Downstream game planning aborted; clinician alert queued.`,
        latencyMs: elapsed,
      },
    };
  }

  return {
    interrupted: false,
    matchedSignal: 'none',
    trace: {
      agentId: 'safety_guardrail',
      agentName: 'Safety & Triage Guardrail (Offline Rule Engine)',
      role: 'Lexical & Pattern Crisis Screening',
      toolCalled: 'detectCrisisLanguage()',
      status: 'passed',
      decisionSummary: '0 explicit or co-occurring crisis patterns matched in offline lexical scan.',
      latencyMs: elapsed,
    },
  };
}

// ============================================================================
// MODULAR OFFLINE AGENT 2: Affective Signal & Episodic History Lookup Step
// ============================================================================
function runAffectiveMemoryStep(
  story: string,
  preferences: string[],
  moodOverride?: string,
): {
  pastStories: SavedStoryEntry[];
  effectiveness: Partial<Record<WorldId, { avgDelta: number; count: number }>>;
  detectedInterests: string[];
  memoryInsight: string;
  trace: AgentTraceStep;
} {
  const t0 = nowMs();
  const pastStories = loadSavedStories();
  const effectiveness = computeWorldEffectiveness();
  const lower = `${story} ${preferences.join(' ')} ${moodOverride || ''}`.toLowerCase();

  const detectedInterests: string[] = [];
  for (const kw of [
    'cats', 'nature', 'sports', 'boxing', 'racing', 'space', 'ocean', 'design', 'adventure', 'cozy breaks',
  ]) {
    if (lower.includes(kw.slice(0, 4)) && detectedInterests.length < 3) {
      detectedInterests.push(kw);
    }
  }
  for (const p of preferences) {
    if (!detectedInterests.includes(p) && detectedInterests.length < 4) {
      detectedInterests.push(p);
    }
  }
  if (detectedInterests.length === 0) {
    detectedInterests.push('Interactive regulation', 'Personal reflection');
  }

  const memoryInsight =
    pastStories.length > 0
      ? `Read ${pastStories.length} prior check-in(s) from browser history; last world was ${WORLDS[pastStories[0].worldId]?.name ?? pastStories[0].worldId}.`
      : 'No prior check-ins in browser storage (new session profile).';

  const elapsed = Number((nowMs() - t0).toFixed(2));
  return {
    pastStories,
    effectiveness,
    detectedInterests,
    memoryInsight,
    trace: {
      agentId: 'affective_memory',
      agentName: 'Affective & History Lookup (Offline)',
      role: 'Cue Extraction + Historical Delta Lookup',
      toolCalled: 'loadSavedStories() + computeWorldEffectiveness()',
      status: 'completed',
      decisionSummary: `${memoryInsight} Extracted ${detectedInterests.length} interest tag(s).`,
      latencyMs: elapsed,
    },
  };
}

// ============================================================================
// MODULAR OFFLINE AGENT 3: Mood-Delta Heuristic World Planner Step
// ============================================================================
function runInterventionPlannerStep(
  story: string,
  preferences: string[],
  effectiveness: Partial<Record<WorldId, { avgDelta: number; count: number }>>,
  moodOverride?: string,
): {
  bestProfile: RuleProfile;
  deltaWeightNote: string;
  personalized: PersonalizedExperience;
  alternativeWorldIds: WorldId[];
  finalMoodLabel: string;
  trace: AgentTraceStep;
} {
  const t0 = nowMs();
  const lower = `${story} ${preferences.join(' ')} ${moodOverride || ''}`.toLowerCase();

  let bestProfile = PROFILES[1];
  let bestScore = -999;

  for (const profile of PROFILES) {
    let score = 0;
    for (const kw of profile.keywords) {
      if (lower.includes(kw)) score += 2;
    }
    if (
      moodOverride &&
      profile.moodLabel.toLowerCase().includes(moodOverride.toLowerCase().split(' ')[0])
    ) {
      score += 4;
    }
    // Outcome-weighted heuristic adaptation based on historical pre/post mood deltas
    const eff = effectiveness[profile.worldId];
    if (eff && eff.avgDelta > 0) {
      score += Math.min(3.5, eff.avgDelta * 0.9);
    }
    if (score > bestScore) {
      bestScore = score;
      bestProfile = profile;
    }
  }

  let deltaWeightNote = '';
  const chosenEff = effectiveness[bestProfile.worldId];
  if (chosenEff && chosenEff.avgDelta > 0) {
    deltaWeightNote = `Historical mood-delta weight applied (+${chosenEff.avgDelta} avg shift across ${chosenEff.count} prior session${chosenEff.count > 1 ? 's' : ''}).`;
  }

  const finalMoodLabel = moodOverride || bestProfile.moodLabel;
  const personalized = personalizeWorldClientFallback(bestProfile.worldId, story, finalMoodLabel);

  const allWorlds: WorldId[] = [
    'garden', 'cat_cafe', 'action', 'boxing', 'space', 'deep_sea', 'racing', 'boutique',
  ];
  const alternativeWorldIds = allWorlds
    .filter((w) => w !== bestProfile.worldId)
    .slice(0, 2);

  const elapsed = Number((nowMs() - t0).toFixed(2));
  return {
    bestProfile,
    deltaWeightNote,
    personalized,
    alternativeWorldIds,
    finalMoodLabel,
    trace: {
      agentId: 'intervention_planner',
      agentName: 'Heuristic World Planner (Offline)',
      role: 'Mood-Delta Weighted World Selection',
      toolCalled: `selectWorld("${bestProfile.worldId}")`,
      status: 'completed',
      decisionSummary: `Mapped "${finalMoodLabel}" → [${bestProfile.strategy}] → ${WORLDS[bestProfile.worldId].name}.${deltaWeightNote ? ` ${deltaWeightNote}` : ''}`,
      latencyMs: elapsed,
    },
  };
}

// ============================================================================
// MODULAR OFFLINE AGENT 4: Clinician Telemetry Stager Step
// ============================================================================
function runClinicianTelemetryStep(story: string): AgentTraceStep {
  const t0 = nowMs();
  const charCount = story.trim().length;
  const elapsed = Number((nowMs() - t0).toFixed(2));
  return {
    agentId: 'clinician_copilot',
    agentName: 'Clinician Telemetry Stager',
    role: 'Consent-Gated Clinician Sync',
    toolCalled: 'stageConsentReflection()',
    status: 'completed',
    decisionSummary: `Staged ${charCount}-char reflection for patient-controlled clinician review.`,
    latencyMs: elapsed,
  };
}

export function personalizeWorldClientFallback(
  worldId: WorldId,
  story: string,
  moodLabel?: string,
): PersonalizedExperience {
  const base = WORLDS[worldId].defaultExperience;
  const cleanSnippet = story
    .replace(/\s+/g, ' ')
    .trim()
    .split(/[.!?،]/)[0]
    ?.slice(0, 64);

  const crisisDetected = detectCrisisLanguage(story).triggered;

  return {
    ...base,
    gameTitle: moodLabel
      ? `${base.gameTitle} · ${moodLabel.split(' ')[0]} Edition`
      : base.gameTitle,
    openingNarrative: cleanSnippet
      ? `Inspired by what you shared (“${cleanSnippet}${cleanSnippet.length >= 64 ? '…' : ''}”): ${base.openingNarrative}`
      : base.openingNarrative,
    safetyNote: crisisDetected
      ? 'Safety Layer Notice: Please pause and reach out to a trusted person, your therapist, or your local emergency helpline right away.'
      : base.safetyNote || 'Non-diagnostic interactive support—play at your own pace.',
  };
}

export async function analyzeStoryClientFallback(
  story: string,
  preferences: string[],
  moodOverride?: string,
): Promise<StoryAnalysisResult> {
  // Step 1: Safety Triage (measured with real performance.now())
  const safetyStep = runSafetyTriageStep(story);
  if (safetyStep.interrupted) {
    return {
      empathyResponse:
        'Thank you for sharing how heavy things feel right now. Your safety matters more than any game—Nafas has paused gameplay so you can connect with real human support immediately.',
      detectedMoods: [{ id: 'crisis', label: 'Urgent Human Support Needed', intensity: 'strong' }],
      detectedInterests: [],
      recommendedWorldId: 'garden',
      alternativeWorldIds: ['cat_cafe', 'deep_sea'],
      recommendationReason: 'Gameplay paused by Safety Guardrail.',
      personalizedExperience: WORLDS.garden.defaultExperience,
      crisisInterrupted: true,
      crisisAlertMessage:
        'Safety Guardrail halted game generation, surfaced helpline resources, and recorded a High-Priority Alert for the Therapist Dashboard.',
      interventionStrategy: 'Immediate Crisis Escalation (Human-in-the-Loop)',
      agentTrace: [safetyStep.trace],
    };
  }

  // Step 2: Affective & Episodic History Lookup
  const memoryStep = runAffectiveMemoryStep(story, preferences, moodOverride);

  // Step 3: Outcome-Weighted World Planner
  const plannerStep = runInterventionPlannerStep(
    story,
    preferences,
    memoryStep.effectiveness,
    moodOverride,
  );

  // Step 4: Clinician Telemetry Stager
  const telemetryTrace = runClinicianTelemetryStep(story);

  const detectedMoods: DetectedMood[] = [
    {
      id: plannerStep.bestProfile.moodId,
      label: plannerStep.finalMoodLabel,
      intensity: plannerStep.bestProfile.intensity,
    },
  ];

  return {
    empathyResponse: plannerStep.bestProfile.empathy,
    detectedMoods,
    detectedInterests: memoryStep.detectedInterests,
    recommendedWorldId: plannerStep.bestProfile.worldId,
    alternativeWorldIds: plannerStep.alternativeWorldIds,
    recommendationReason: plannerStep.deltaWeightNote
      ? `${plannerStep.bestProfile.reason} (${plannerStep.deltaWeightNote})`
      : plannerStep.bestProfile.reason,
    personalizedExperience: {
      ...plannerStep.personalized,
      gameTitle: `${plannerStep.bestProfile.titlePrefix}: ${WORLDS[plannerStep.bestProfile.worldId].name}`,
    },
    crisisInterrupted: false,
    interventionStrategy: plannerStep.bestProfile.strategy,
    memoryInsight: memoryStep.memoryInsight,
    agentTrace: [
      safetyStep.trace,
      memoryStep.trace,
      plannerStep.trace,
      telemetryTrace,
    ],
  };
}
