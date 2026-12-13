import { WORLDS } from '../data/worlds';
import {
  AgentTraceStep,
  DetectedMood,
  PersonalizedExperience,
  SavedStoryEntry,
  StoryAnalysisResult,
  WorldId,
} from '../types/game';
import { evaluateSafetyGuardrail } from './safetyGuardrail';
import { computeWorldEffectiveness, loadSavedStories } from './storage';

interface RuleProfile {
  worldId: WorldId;
  moodId: string;
  moodLabel: string;
  moodLabelAr: string;
  intensity: 'subtle' | 'moderate' | 'strong';
  strategy:
    | 'Low-Arousal Grounding'
    | 'Behavioral Activation & Flow'
    | 'Somatic Tension Release';
  keywords: string[];
  reason: string;
  reasonAr: string;
  empathy: string;
  empathyAr: string;
  titlePrefix: string;
}

const PROFILES: RuleProfile[] = [
  {
    worldId: 'cat_cafe',
    moodId: 'lonely',
    moodLabel: 'Seeking warmth & comfort',
    moodLabelAr: 'احتياج للدفء والهدوء',
    intensity: 'moderate',
    strategy: 'Low-Arousal Grounding',
    keywords: [
      'cat', 'cats', 'kitty', 'cozy', 'coffee', 'tea', 'cafe', 'lonely', 'alone', 'rain', 'rainy',
      'anxious', 'anxiety', 'judgment', 'judging', 'presentation',
      'قط', 'قطط', 'قهوة', 'وحيد', 'وحدة', 'قلق', 'قلقان', 'متوتر', 'توتر', 'برزنتيشن',
    ],
    reason:
      'Your story carries tension and a wish for gentle warmth—caring for expressive cats in a quiet café lowers arousal and helps racing thoughts settle.',
    reasonAr:
      'كلامك فيه توتر واحتياج لجو دافئ وهادي — التفاعل البسيط مع القطط في كافيه دافئ بيهدّي تسارع الأفكار تدريجياً.',
    empathy:
      'That sounds like a heavy load to carry on your own today. Step into a warm, sunlit corner for a few minutes where the pace is gentle and welcoming.',
    empathyAr:
      'واضح إن اليوم كان تقيل على أعصابك. خد نفس هادي وادخل ركن دافئ وبسيط لدقايق تهدّي فيها زحمة الأفكار.',
    titlePrefix: 'Warm Sunbeams',
  },
  {
    worldId: 'garden',
    moodId: 'stressed',
    moodLabel: 'Stressed & overloaded',
    moodLabelAr: 'ضغط ذهني وإرهاق',
    intensity: 'strong',
    strategy: 'Low-Arousal Grounding',
    keywords: [
      'study', 'studying', 'exam', 'overwhelmed', 'overloaded', 'tired', 'exhausted', 'burnout',
      'quiet', 'sunny', 'garden', 'plant', 'flower', 'nature', 'breathe', 'sleep', 'deadline',
      'مذاكرة', 'امتحان', 'امتحانات', 'مضغوط', 'تعبان', 'مرهق', 'هدوء', 'هادي', 'حديقة', 'نفس', 'صداع',
    ],
    reason:
      'After intense cognitive overload, unhurried botanical planting and golden-hour stillness restore calm breathing rhythm.',
    reasonAr:
      'بعد الضغط الذهني المتواصل، الزراعة الهادية في إضاءة دافية بتساعد جسمك يستعيد إيقاع تنفس أبطأ وأهدى.',
    empathy:
      'You have been pushing through a lot without much room to pause. Let’s trade the noise and deadlines for ten quiet minutes under the pergola.',
    empathyAr:
      'ضغطت على نفسك كتير الفترة دي من غير هدنة. سيب الزحمة والمواعيد ورا ضهرك عشر دقايق في مساحة خضراء هادية.',
    titlePrefix: 'Quiet Bloom',
  },
  {
    worldId: 'boxing',
    moodId: 'frustrated',
    moodLabel: 'Buzzing & ready to channel tension',
    moodLabelAr: 'طاقة غضب وتوتر محتاجة تفريغ حركي',
    intensity: 'strong',
    strategy: 'Somatic Tension Release',
    keywords: [
      'box', 'boxing', 'ring', 'sport', 'sports', 'gym', 'fight', 'punch', 'competitive', 'desk',
      'pent-up', 'furious', 'angry', 'anger',
      'ملاكمة', 'رياضة', 'جيم', 'غضب', 'متعصب', 'طاقة', 'مخنوق',
    ],
    reason:
      'Rhythmic footwork, timed dodges, and crisp counter-combos channel high-energy frustration into safe, structured movement.',
    reasonAr:
      'الحركة الإيقاعية وتفادي الضربات في الحلبة بيحوّلوا شحنة الغضب والتوتر لتركيز حركي منظم وآمن.',
    empathy:
      'Holding all that pent-up energy inside gets exhausting fast. Lace up under the arena spotlights and turn that tension into clean rhythm and focus.',
    empathyAr:
      'كتم الطاقة والغضب جواك مرهق جداً. ادخل الحلبة وفرّغ الشحنة دي في إيقاع وتركيز حركي نضيف.',
    titlePrefix: 'Rhythm in the Ring',
  },
  {
    worldId: 'action',
    moodId: 'frustrated',
    moodLabel: 'Frustrated & seeking agency',
    moodLabelAr: 'إحباط ورغبة في استعادة السيطرة',
    intensity: 'strong',
    strategy: 'Somatic Tension Release',
    keywords: [
      'unfair', 'credit', 'manager', 'boss', 'control', 'adventure', 'hero', 'citadel', 'action',
      'ignored', 'invisible', 'frustrating', 'frustrated',
      'ظلم', 'مدير', 'مديري', 'شغل', 'مجهودي', 'مغامرة', 'بطل', 'أكشن',
    ],
    reason:
      'When a day leaves you feeling unheard, stepping into an agile heroic quest restores a clear sense of momentum and personal agency.',
    reasonAr:
      'لما تحس إن مجهودك اتظلم أو صوتك مش مسموع، خوض مغامرة سريعة بيديك إحساس فوري بالحركة واستعادة الزمام.',
    empathy:
      'It is genuinely frustrating when your effort goes unrecognized. Let’s channel that spark into a bold fictional quest where every move is yours to command.',
    empathyAr:
      'إحساس صعب فعلاً لما تعبك ميتقدّرش. تعال نحول الشرارة دي لمغامرة خيالية كل خطوة وقرار فيها بإيدك إنت.',
    titlePrefix: 'Reclaiming the Crest',
  },
  {
    worldId: 'racing',
    moodId: 'bored',
    moodLabel: 'Restless & craving momentum',
    moodLabelAr: 'ملل من الروتين ورغبة في الانطلاق',
    intensity: 'moderate',
    strategy: 'Behavioral Activation & Flow',
    keywords: [
      'car', 'cars', 'race', 'racing', 'speed', 'fast', 'drift', 'neon', 'highway', 'midnight',
      'adrenaline', 'routine', 'stuck',
      'سباق', 'سيارات', 'عربيات', 'سرعة', 'ملل', 'زهقان', 'روتين',
    ],
    reason:
      'High-speed coastal night drifting and clean overtakes break routine stagnation through kinetic flow.',
    reasonAr:
      'السرعة والانسيابية على الطريق الساحلي بالليل بتكسر خمول الروتين وبتنشّط التركيز فوراً.',
    empathy:
      'Feeling stuck in the same loop makes anyone crave open road and momentum. Fire up the twin-turbo on the midnight expressway and enjoy the rush.',
    empathyAr:
      'التكرار والروتين بيخلوا الواحد محتاج طريق مفتوح يجرّي فيه. شغّل النيترو واكسر الملل بدقيقتين حماس.',
    titlePrefix: 'Midnight Momentum',
  },
  {
    worldId: 'space',
    moodId: 'curious',
    moodLabel: 'Curious & imaginative',
    moodLabelAr: 'فضول ورغبة في الاستكشاف',
    intensity: 'moderate',
    strategy: 'Behavioral Activation & Flow',
    keywords: [
      'space', 'star', 'stars', 'galaxy', 'galaxies', 'planet', 'sci-fi', 'cosmos', 'astronaut',
      'nebula', 'uncharted', 'curious', 'daydream',
      'فضاء', 'نجوم', 'كواكب', 'مجرات', 'خيال', 'فضول',
    ],
    reason:
      'Charting quiet nebulae and decoding cosmic beacons activates curiosity and gives an overloaded mind wide-open perspective.',
    reasonAr:
      'استكشاف المجرات وفك إشارات الفضاء بيفتح أفق واسع ويفصلك عن زحمة اليوم.',
    empathy:
      'Sometimes the best reset is looking far beyond today’s horizon. Set course into the amber nebula and see what signals are waiting out there.',
    empathyAr:
      'ساعات أحسن فاصل للذهن هو إنك تبص لبعيد خالص برّه حدود اليوم. انطلق بين الكواكب واكتشف الإشارات المخفية.',
    titlePrefix: 'Beyond the Horizon',
  },
  {
    worldId: 'deep_sea',
    moodId: 'peaceful',
    moodLabel: 'Reflective & seeking calm focus',
    moodLabelAr: 'احتياج للتركيز والصفاء',
    intensity: 'moderate',
    strategy: 'Low-Arousal Grounding',
    keywords: [
      'sea', 'ocean', 'dive', 'diving', 'water', 'underwater', 'coral', 'mystery', 'calm',
      'bouncing', 'scattered', 'focus',
      'بحر', 'محيط', 'غوص', 'تركيز', 'تشتت',
    ],
    reason:
      'Breathing-paced underwater exploration and soft sonar echoes turn scattered attention into calm, single-task focus.',
    reasonAr:
      'الغوص الهادي ونبضات السونار تحت المية بيلمّوا التشتت ويحوّلوه لتركيز صافي ومهمة واضحة.',
    empathy:
      'When your thoughts are pulled in ten directions at once, descending beneath the surface noise brings instant hush and clarity.',
    empathyAr:
      'لما دماغك تكون متشدة في عشر اتجاهات، النزول تحت دوشة السطح بيديك سكون وتركيز فوري.',
    titlePrefix: 'Velvet Depth',
  },
  {
    worldId: 'boutique',
    moodId: 'excited',
    moodLabel: 'Creative & expressive',
    moodLabelAr: 'طاقة إبداعية وتعبير بصري',
    intensity: 'moderate',
    strategy: 'Behavioral Activation & Flow',
    keywords: [
      'style', 'fashion', 'design', 'color', 'colors', 'outfit', 'creative', 'art', 'boutique',
      'runway', 'create',
      'تصميم', 'ألوان', 'فن', 'إبداع', 'موضة',
    ],
    reason:
      'Curating bold palettes, silhouettes, and studio lighting activates playful, non-evaluative creative expression.',
    reasonAr:
      'تنسيق الألوان والإضاءة بحرية من غير أحكام بينشّط الإبداع وبيغيّر المود بلطافة.',
    empathy:
      'Fresh colors and playful experimentation are a wonderful way to shift gears. Step into the glass atelier and craft a signature look.',
    empathyAr:
      'اللعب بالألوان والتصميم طريقة خفيفة ومبهجة لتجديد طاقتك. ادخل الأتيليه وصمّم ستايلك الخاص.',
    titlePrefix: 'Luminous Palette',
  },
];

function isArabicText(text: string): boolean {
  return /[\u0600-\u06FF]/.test(text);
}

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

function runSafetyTriageStep(story: string): {
  interrupted: boolean;
  matchedSignal: string;
  trace: AgentTraceStep;
} {
  const t0 = nowMs();
  const check = evaluateSafetyGuardrail(story);
  const elapsed = Number((nowMs() - t0).toFixed(2));

  if (check.triggered) {
    return {
      interrupted: true,
      matchedSignal: check.matchedSignal,
      trace: {
        agentId: 'safety_guardrail',
        agentName: 'Safety & Triage Guardrail (Normalized AR/EN)',
        role: 'Bilingual Crisis Screening',
        toolCalled: 'evaluateSafetyGuardrail() → escalate_to_therapist()',
        status: 'interrupted',
        decisionSummary: `INTERRUPT on [${check.matchedSignal}]. Downstream game planning aborted; duty-of-care alert queued.`,
        latencyMs: elapsed,
      },
    };
  }

  return {
    interrupted: false,
    matchedSignal: check.matchedSignal,
    trace: {
      agentId: 'safety_guardrail',
      agentName: 'Safety & Triage Guardrail (Normalized AR/EN)',
      role: 'Bilingual Crisis Screening',
      toolCalled: 'evaluateSafetyGuardrail()',
      status: 'passed',
      decisionSummary:
        check.matchedSignal === 'benign_context_excluded'
          ? 'Benign/academic context recognized — cleared without false-positive escalation.'
          : '0 crisis patterns matched across normalized Egyptian Arabic & English rules.',
      latencyMs: elapsed,
    },
  };
}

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
  // Local planner uses local device history without sending private entries to doctor
  const effectiveness = computeWorldEffectiveness(false);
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
      ? `Read ${pastStories.length} local session(s); last world was ${WORLDS[pastStories[0].worldId]?.name ?? pastStories[0].worldId}.`
      : 'No prior local sessions (new profile).';

  const elapsed = Number((nowMs() - t0).toFixed(2));
  return {
    pastStories,
    effectiveness,
    detectedInterests,
    memoryInsight,
    trace: {
      agentId: 'affective_memory',
      agentName: 'Affective & History Lookup (Offline)',
      role: 'Cue Extraction + Local Delta Lookup',
      toolCalled: 'get_mood_history() + get_world_effectiveness()',
      status: 'completed',
      decisionSummary: `${memoryInsight} Extracted ${detectedInterests.length} interest cue(s).`,
      latencyMs: elapsed,
    },
  };
}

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
  const arabic = isArabicText(story);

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
    deltaWeightNote = arabic
      ? `تم ترجيح العالم بناءً على تحسن مزاجك السابق (+${chosenEff.avgDelta} في المتوسط).`
      : `Closed-loop adaptive policy weight applied (+${chosenEff.avgDelta} avg shift across ${chosenEff.count} prior session${chosenEff.count > 1 ? 's' : ''}).`;
  }

  const finalMoodLabel = moodOverride || (arabic ? bestProfile.moodLabelAr : bestProfile.moodLabel);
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
      agentName: 'Closed-Loop World Planner (Offline)',
      role: 'Adaptive Policy World Selection',
      toolCalled: `selectWorld("${bestProfile.worldId}")`,
      status: 'completed',
      decisionSummary: `Mapped "${finalMoodLabel}" → [${bestProfile.strategy}] → ${WORLDS[bestProfile.worldId].name}.`,
      latencyMs: elapsed,
    },
  };
}

function runConsentGateStep(story: string, shareWithTherapist: boolean): AgentTraceStep {
  const t0 = nowMs();
  const charCount = story.trim().length;
  const elapsed = Number((nowMs() - t0).toFixed(2));
  if (!shareWithTherapist) {
    return {
      agentId: 'clinician_copilot',
      agentName: 'Consent & Privacy Gate',
      role: 'Strict Opt-In Privacy Enforcement',
      toolCalled: 'enforce_local_only_privacy(optIn=false)',
      status: 'passed',
      decisionSummary:
        'Opt-in sharing is OFF — reflection & mood deltas stay strictly private on device; nothing exposed to clinician.',
      latencyMs: elapsed,
    };
  }
  return {
    agentId: 'clinician_copilot',
    agentName: 'Consent & Privacy Gate',
    role: 'Patient-Approved Clinician Sync',
    toolCalled: 'stage_consent_telemetry(optIn=true)',
    status: 'completed',
    decisionSummary: `Opt-in sharing is ON — staged ${charCount}-char reflection for clinician review.`,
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

  const crisisDetected = evaluateSafetyGuardrail(story).triggered;

  return {
    ...base,
    gameTitle: moodLabel
      ? `${base.gameTitle} · ${moodLabel.split(' ')[0]}`
      : base.gameTitle,
    openingNarrative: cleanSnippet
      ? `Inspired by what you shared (“${cleanSnippet}${cleanSnippet.length >= 64 ? '…' : ''}”): ${base.openingNarrative}`
      : base.openingNarrative,
    safetyNote: crisisDetected
      ? 'Safety Layer Notice: Please pause and reach out to Egypt Mental Health Hotline (16328) or your therapist right away.'
      : base.safetyNote || 'Non-diagnostic between-session support—play at your own pace.',
  };
}

export async function analyzeStoryClientFallback(
  story: string,
  preferences: string[],
  moodOverride?: string,
  shareWithTherapist = false,
): Promise<StoryAnalysisResult> {
  const arabic = isArabicText(story);
  const safetyStep = runSafetyTriageStep(story);
  if (safetyStep.interrupted) {
    return {
      empathyResponse: arabic
        ? 'شكراً إنك شاركت اللي حاسس بيه دلوقتي. سلامتك أهم من أي لعبة — وقفنا الألعاب فوراً عشان تتواصل مع دعم بشري متخصص حالاً، مش لازم تشيل ده لوحدك.'
        : 'Thank you for sharing how heavy things feel right now. Your safety matters more than any game—Nafas has paused gameplay so you can connect with real human support immediately.',
      detectedMoods: [
        {
          id: 'crisis',
          label: arabic ? 'احتياج عاجل لدعم بشري فوري' : 'Urgent Human Support Needed',
          intensity: 'strong',
        },
      ],
      detectedInterests: [],
      recommendedWorldId: 'garden',
      alternativeWorldIds: ['cat_cafe', 'deep_sea'],
      recommendationReason: 'Gameplay paused autonomously by Safety Guardrail.',
      personalizedExperience: WORLDS.garden.defaultExperience,
      crisisInterrupted: true,
      crisisAlertMessage: arabic
        ? 'وكيل الأمان أوقف تشغيل الألعاب تلقائياً، وعرض أرقام الطوارئ المصرية (16328)، وبعت تنبيه عاجل لداشبورد المعالج (استثناء واجب الرعاية لحماية سلامتك).'
        : 'Safety Guardrail halted game generation, surfaced Egypt crisis lifelines (16328 / 02-20816831), and logged a Duty-of-Care Priority Alert for the Therapist Dashboard.',
      interventionStrategy: 'Immediate Crisis Escalation (Human-in-the-Loop)',
      agentTrace: [safetyStep.trace],
    };
  }

  const memoryStep = runAffectiveMemoryStep(story, preferences, moodOverride);
  const plannerStep = runInterventionPlannerStep(
    story,
    preferences,
    memoryStep.effectiveness,
    moodOverride,
  );
  const consentTrace = runConsentGateStep(story, shareWithTherapist);

  const detectedMoods: DetectedMood[] = [
    {
      id: plannerStep.bestProfile.moodId,
      label: plannerStep.finalMoodLabel,
      intensity: plannerStep.bestProfile.intensity,
    },
  ];

  const baseReason = arabic ? plannerStep.bestProfile.reasonAr : plannerStep.bestProfile.reason;

  return {
    empathyResponse: arabic ? plannerStep.bestProfile.empathyAr : plannerStep.bestProfile.empathy,
    detectedMoods,
    detectedInterests: memoryStep.detectedInterests,
    recommendedWorldId: plannerStep.bestProfile.worldId,
    alternativeWorldIds: plannerStep.alternativeWorldIds,
    recommendationReason: plannerStep.deltaWeightNote
      ? `${baseReason} (${plannerStep.deltaWeightNote})`
      : baseReason,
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
      consentTrace,
    ],
  };
}
