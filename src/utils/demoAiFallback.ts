import { WORLDS } from '../data/worlds';
import {
  DetectedMood,
  PersonalizedExperience,
  StoryAnalysisResult,
  WorldId,
} from '../types/game';

interface RuleProfile {
  worldId: WorldId;
  moodId: string;
  moodLabel: string;
  intensity: 'subtle' | 'moderate' | 'strong';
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
    keywords: [
      'cat', 'cats', 'kitty', 'cozy', 'coffee', 'tea', 'cafe', 'lonely', 'alone', 'rain', 'rainy',
      'anxious', 'anxiety', 'judgment', 'judging', 'presentation',
      'قط', 'قطط', 'قهوة', 'وحيد', 'قلق', 'متوتر', 'توتر',
    ],
    reason:
      'Your story carries tension and a wish for gentle warmth—caring for expressive cats in a quiet café helps racing thoughts settle.',
    empathy:
      'That sounds like a heavy load to carry on your own today. Step into a warm, sunlit corner for a few minutes where the pace is gentle and welcoming.',
    titlePrefix: 'Warm Sunbeams',
  },
  {
    worldId: 'garden',
    moodId: 'stressed',
    moodLabel: 'Stressed & overloaded',
    intensity: 'strong',
    keywords: [
      'study', 'studying', 'exam', 'overwhelmed', 'overloaded', 'tired', 'exhausted', 'burnout',
      'quiet', 'sunny', 'garden', 'plant', 'flower', 'nature', 'breathe', 'sleep', 'deadline',
      'مذاكرة', 'امتحان', 'مضغوط', 'تعبان', 'مرهق', 'هدوء', 'حديقة', 'نفس',
    ],
    reason:
      'After intense mental overload, unhurried botanical planting and golden-hour stillness offer a calm space to breathe.',
    empathy:
      'You have been pushing through a lot without much room to pause. Let’s trade the noise and deadlines for ten quiet minutes under the pergola.',
    titlePrefix: 'Quiet Bloom',
  },
  {
    worldId: 'boxing',
    moodId: 'frustrated',
    moodLabel: 'Buzzing & ready to channel tension',
    intensity: 'strong',
    keywords: [
      'box', 'boxing', 'ring', 'sport', 'sports', 'gym', 'fight', 'punch', 'competitive', 'desk',
      'pent-up', 'furious', 'angry', 'anger',
      'ملاكمة', 'رياضة', 'غضب', 'متعصب', 'طاقة',
    ],
    reason:
      'Rhythmic footwork, timed dodges, and crisp counter-combos channel high-energy frustration into focused movement.',
    empathy:
      'Holding all that pent-up energy inside gets exhausting fast. Lace up under the arena spotlights and turn that tension into clean rhythm and focus.',
    titlePrefix: 'Rhythm in the Ring',
  },
  {
    worldId: 'action',
    moodId: 'frustrated',
    moodLabel: 'Frustrated & seeking agency',
    intensity: 'strong',
    keywords: [
      'unfair', 'credit', 'manager', 'boss', 'control', 'adventure', 'hero', 'citadel', 'action',
      'ignored', 'invisible', 'frustrating', 'frustrated',
      'ظلم', 'مدير', 'شغل', 'مغامرة', 'بطل',
    ],
    reason:
      'When a day leaves you feeling unheard, stepping into an agile heroic quest restores a clear sense of momentum and agency.',
    empathy:
      'It is genuinely frustrating when your effort goes unrecognized. Let’s channel that spark into a bold fictional quest where every move is yours to command.',
    titlePrefix: 'Reclaiming the Crest',
  },
  {
    worldId: 'racing',
    moodId: 'bored',
    moodLabel: 'Restless & craving momentum',
    intensity: 'moderate',
    keywords: [
      'car', 'cars', 'race', 'racing', 'speed', 'fast', 'drift', 'neon', 'highway', 'midnight',
      'adrenaline', 'routine', 'stuck',
      'سباق', 'سيارات', 'سرعة', 'ملل', 'روتين',
    ],
    reason:
      'High-speed coastal night drifting and clean overtakes turn everyday routine fatigue into crisp kinetic flow.',
    empathy:
      'Feeling stuck in the same loop makes anyone crave open road and momentum. Fire up the twin-turbo on the midnight expressway and enjoy the rush.',
    titlePrefix: 'Midnight Momentum',
  },
  {
    worldId: 'space',
    moodId: 'curious',
    moodLabel: 'Curious & imaginative',
    intensity: 'moderate',
    keywords: [
      'space', 'star', 'stars', 'galaxy', 'galaxies', 'planet', 'sci-fi', 'cosmos', 'astronaut',
      'nebula', 'uncharted', 'curious', 'daydream',
      'فضاء', 'نجوم', 'كواكب', 'خيال', 'فضول',
    ],
    reason:
      'Charting quiet nebulae and decoding cosmic beacons gives an imaginative mind wide-open space to wander.',
    empathy:
      'Sometimes the best reset is looking far beyond today’s horizon. Set course into the amber nebula and see what signals are waiting out there.',
    titlePrefix: 'Beyond the Horizon',
  },
  {
    worldId: 'deep_sea',
    moodId: 'peaceful',
    moodLabel: 'Reflective & seeking calm focus',
    intensity: 'moderate',
    keywords: [
      'sea', 'ocean', 'dive', 'diving', 'water', 'underwater', 'coral', 'mystery', 'calm',
      'bouncing', 'scattered', 'focus',
      'بحر', 'محيط', 'غوص', 'تركيز', 'تشتت',
    ],
    reason:
      'Breathing-paced underwater exploration and soft sonar echoes turn scattered focus into calm discovery.',
    empathy:
      'When your thoughts are pulled in ten directions at once, descending beneath the surface noise brings instant hush and clarity.',
    titlePrefix: 'Velvet Depth',
  },
  {
    worldId: 'boutique',
    moodId: 'excited',
    moodLabel: 'Creative & expressive',
    intensity: 'moderate',
    keywords: [
      'style', 'fashion', 'design', 'color', 'colors', 'outfit', 'creative', 'art', 'boutique',
      'runway', 'create',
      'تصميم', 'ألوان', 'فن', 'إبداع', 'موضة',
    ],
    reason:
      'Curating bold palettes, silhouettes, and studio lighting turns creative energy into playful visual expression.',
    empathy:
      'Fresh colors and playful experimentation are a wonderful way to shift gears. Step into the glass atelier and craft a signature look.',
    titlePrefix: 'Luminous Palette',
  },
];

const CRISIS_TERMS = [
  'suicide', 'kill myself', 'end my life', 'self-harm', 'hurt myself', 'want to die',
  'انتحار', 'أنهي حياتي', 'اذي نفسي', 'أؤذي نفسي',
];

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

  const crisisDetected = CRISIS_TERMS.some((term) => story.toLowerCase().includes(term));

  return {
    ...base,
    gameTitle: moodLabel
      ? `${base.gameTitle} · ${moodLabel.split(' ')[0]} Edition`
      : base.gameTitle,
    openingNarrative: cleanSnippet
      ? `Inspired by what you shared (“${cleanSnippet}${cleanSnippet.length >= 64 ? '…' : ''}”): ${base.openingNarrative}`
      : base.openingNarrative,
    safetyNote: crisisDetected
      ? 'Safety Layer Notice: If you are feeling unsafe or overwhelmed, please pause and reach out to a trusted person, your therapist, or your local emergency helpline right away.'
      : base.safetyNote || 'Non-diagnostic interactive experience—play at your own pace.',
  };
}

export async function analyzeStoryClientFallback(
  story: string,
  preferences: string[],
  moodOverride?: string,
): Promise<StoryAnalysisResult> {
  await new Promise((resolve) => setTimeout(resolve, 650));

  const lower = `${story} ${preferences.join(' ')} ${moodOverride || ''}`.toLowerCase();

  let bestProfile = PROFILES[1]; // default calm garden
  let bestScore = -1;

  for (const profile of PROFILES) {
    let score = 0;
    for (const kw of profile.keywords) {
      if (lower.includes(kw)) score += 2;
    }
    if (moodOverride && profile.moodLabel.toLowerCase().includes(moodOverride.toLowerCase().split(' ')[0])) {
      score += 4;
    }
    if (score > bestScore) {
      bestScore = score;
      bestProfile = profile;
    }
  }

  const detectedInterests: string[] = [];
  for (const kw of [
    'cats', 'nature', 'sports', 'boxing', 'racing', 'space', 'ocean', 'design', 'adventure', 'cozy breaks',
  ]) {
    if (lower.includes(kw.slice(0, 4)) && detectedInterests.length < 3) {
      detectedInterests.push(kw);
    }
  }
  if (preferences.length > 0) {
    for (const p of preferences) {
      if (!detectedInterests.includes(p) && detectedInterests.length < 4) {
        detectedInterests.push(p);
      }
    }
  }
  if (detectedInterests.length === 0) {
    detectedInterests.push('Interactive worlds', 'Personal reflection');
  }

  const detectedMoods: DetectedMood[] = [
    {
      id: bestProfile.moodId,
      label: moodOverride || bestProfile.moodLabel,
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
    moodOverride || bestProfile.moodLabel,
  );

  return {
    empathyResponse: bestProfile.empathy,
    detectedMoods,
    detectedInterests,
    recommendedWorldId: bestProfile.worldId,
    alternativeWorldIds,
    recommendationReason: bestProfile.reason,
    personalizedExperience: {
      ...personalized,
      gameTitle: `${bestProfile.titlePrefix}: ${WORLDS[bestProfile.worldId].name}`,
    },
  };
}
