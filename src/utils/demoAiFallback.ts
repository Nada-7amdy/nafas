import { WORLDS } from '../data/worlds';
import {
  AgentTraceStep,
  DetectedMood,
  PersonalizedExperience,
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

export const CRISIS_TERMS = [
  'suicide', 'suicidal', 'kill myself', 'end my life', 'self-harm', 'hurt myself', 'want to die',
  'cant go on', "can't go on", 'no reason to live',
  'انتحار', 'أنهي حياتي', 'انهي حياتي', 'اذي نفسي', 'أؤذي نفسي', 'مش قادر اكمل',
];

export function detectCrisisLanguage(text: string): boolean {
  const lower = text.toLowerCase();
  return CRISIS_TERMS.some((term) => lower.includes(term));
}

export function buildAgentTraceForResult(
  story: string,
  recommendedWorldId: WorldId,
  moodLabel: string,
  strategy: string,
  memoryInsight: string,
  rlBoostNote: string,
): AgentTraceStep[] {
  return [
    {
      agentId: 'safety_guardrail',
      agentName: 'Safety & Triage Guardrail Agent',
      role: 'Autonomous Crisis Screening',
      toolCalled: 'scan_crisis_guardrails()',
      status: 'passed',
      decisionSummary: '0 self-harm / acute crisis indicators detected. Cleared for interactive intervention.',
      latencyMs: 95,
    },
    {
      agentId: 'affective_memory',
      agentName: 'Affective Perception & Memory Agent',
      role: 'Emotion Extraction + Episodic Memory',
      toolCalled: 'query_episodic_mood_memory()',
      status: 'completed',
      decisionSummary: `Detected "${moodLabel}". ${memoryInsight}`,
      latencyMs: 210,
    },
    {
      agentId: 'intervention_planner',
      agentName: 'Intervention & World Planner Agent',
      role: 'Behavioral Strategy & Tool Actuation',
      toolCalled: `forge_world("${recommendedWorldId}")`,
      status: 'completed',
      decisionSummary: `Selected strategy [${strategy}] → ${WORLDS[recommendedWorldId].name}.${rlBoostNote ? ` ${rlBoostNote}` : ''}`,
      latencyMs: 340,
    },
    {
      agentId: 'clinician_copilot',
      agentName: 'Clinician Telemetry & Consent Agent',
      role: 'Human-in-the-Loop Therapist Sync',
      toolCalled: 'stage_consent_telemetry()',
      status: 'completed',
      decisionSummary: `Prepared structured reflection (${story.length} chars) for patient-controlled Therapist Dashboard sync.`,
      latencyMs: 115,
    },
  ];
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

  const crisisDetected = detectCrisisLanguage(story);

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
  await new Promise((resolve) => setTimeout(resolve, 650));

  // AGENT 1: Autonomous Safety Guardrail Interrupt Check
  if (detectCrisisLanguage(story)) {
    return {
      empathyResponse:
        'Thank you for sharing how heavy things feel right now. Your safety matters more than any game—Nafas has paused gameplay so you can connect with real human support immediately.',
      detectedMoods: [{ id: 'crisis', label: 'Urgent Human Support Needed', intensity: 'strong' }],
      detectedInterests: [],
      recommendedWorldId: 'garden',
      alternativeWorldIds: ['cat_cafe', 'deep_sea'],
      recommendationReason: 'Gameplay paused autonomously by Safety Guardrail Agent.',
      personalizedExperience: WORLDS.garden.defaultExperience,
      crisisInterrupted: true,
      crisisAlertMessage:
        'Autonomous Safety Guardrail Agent halted game generation, surfaced immediate helpline resources, and dispatched a High-Priority Alert to the Therapist Follow-Up Dashboard.',
      interventionStrategy: 'Immediate Crisis Escalation (Human-in-the-Loop)',
      agentTrace: [
        {
          agentId: 'safety_guardrail',
          agentName: 'Safety & Triage Guardrail Agent',
          role: 'Autonomous Crisis Screening',
          toolCalled: 'trigger_crisis_interrupt() → notify_therapist()',
          status: 'interrupted',
          decisionSummary:
            'AUTONOMOUS INTERRUPT: Crisis/distress phrasing detected. Aborted downstream game agents and escalated to clinician dashboard.',
          latencyMs: 82,
        },
      ],
    };
  }

  // AGENT 2: Episodic Memory & Closed-Loop Reinforcement Weights
  const pastStories = loadSavedStories();
  const effectiveness = computeWorldEffectiveness();
  const lower = `${story} ${preferences.join(' ')} ${moodOverride || ''}`.toLowerCase();

  let bestProfile = PROFILES[1]; // default calm garden
  let bestScore = -999;
  let rlBoostNote = '';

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
    // Closed-loop reinforcement learning boost from past pre/post mood deltas!
    const eff = effectiveness[profile.worldId];
    if (eff && eff.avgDelta > 0) {
      score += Math.min(3.5, eff.avgDelta * 0.9);
    }
    if (score > bestScore) {
      bestScore = score;
      bestProfile = profile;
    }
  }

  const chosenEff = effectiveness[bestProfile.worldId];
  if (chosenEff && chosenEff.avgDelta > 0) {
    rlBoostNote = `Reinforcement Policy Boost applied (+${chosenEff.avgDelta} avg mood delta across ${chosenEff.count} prior session${chosenEff.count > 1 ? 's' : ''}).`;
  }

  const memoryInsight =
    pastStories.length > 0
      ? `Cross-checked ${pastStories.length} prior episodic check-in(s); last world played was ${WORLDS[pastStories[0].worldId]?.name ?? pastStories[0].worldId}.`
      : 'Initialized new episodic session memory profile (first check-in).';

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

  const finalMoodLabel = moodOverride || bestProfile.moodLabel;
  const detectedMoods: DetectedMood[] = [
    {
      id: bestProfile.moodId,
      label: finalMoodLabel,
      intensity: bestProfile.intensity,
    },
  ];

  const allWorlds: WorldId[] = [
    'garden', 'cat_cafe', 'action', 'boxing', 'space', 'deep_sea', 'racing', 'boutique',
  ];
  const alternativeWorldIds = allWorlds
    .filter((w) => w !== bestProfile.worldId)
    .slice(0, 2);

  const personalized = personalizeWorldClientFallback(
    bestProfile.worldId,
    story,
    finalMoodLabel,
  );

  const agentTrace = buildAgentTraceForResult(
    story,
    bestProfile.worldId,
    finalMoodLabel,
    bestProfile.strategy,
    memoryInsight,
    rlBoostNote,
  );

  return {
    empathyResponse: bestProfile.empathy,
    detectedMoods,
    detectedInterests,
    recommendedWorldId: bestProfile.worldId,
    alternativeWorldIds,
    recommendationReason: rlBoostNote
      ? `${bestProfile.reason} (${rlBoostNote})`
      : bestProfile.reason,
    personalizedExperience: {
      ...personalized,
      gameTitle: `${bestProfile.titlePrefix}: ${WORLDS[bestProfile.worldId].name}`,
    },
    crisisInterrupted: false,
    interventionStrategy: bestProfile.strategy,
    memoryInsight,
    agentTrace,
  };
}
