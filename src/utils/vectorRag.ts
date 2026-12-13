import { WORLDS } from '../data/worlds';
import { SafetyAlertEntry, SavedStoryEntry } from '../types/game';

export interface SyntheticClinicalCase {
  id: string;
  pattern: string;
  narrativeCorpus: string;
  whatHelped: string;
  recommendedQuest: string;
}

export interface VectorCaseMatch {
  id: string;
  match: number;
  cosineScore: number;
  pattern: string;
  whatHelped: string;
  recommendedQuest: string;
  sharedConcepts: string[];
}

export interface LiveClinicalAnalysis {
  engineMode: 'gemini-api-rag' | 'offline-template-cosine';
  chiefConcerns: string;
  progress: string;
  risks: string;
  nextSteps: string[];
  soapOutline: {
    subjective: string;
    objective: string;
    assessment: string;
    plan: string;
  };
  similarCases: VectorCaseMatch[];
}

export const SYNTHETIC_CASE_CORPUS: SyntheticClinicalCase[] = [
  {
    id: 'Synthetic Case #104',
    pattern: 'Workplace performance anxiety & post-presentation rumination',
    narrativeCorpus:
      'anxious presentation work judging colleague manager replay thoughts rumination scrutiny meeting fear evaluation nervous',
    whatHelped: '5-min Brain-Dump Writing + cozy low-arousal grounding (Cat Café) + graded exposure',
    recommendedQuest: 'Brain-Dump Writing (5 min)',
  },
  {
    id: 'Synthetic Case #089',
    pattern: 'Workplace recognition frustration & boundary tension',
    narrativeCorpus:
      'unfair manager boss credit work furious angry frustrated invisible ignored anger boundary active release boxing action',
    whatHelped: 'Active somatic tension release (Boxing / Citadel) + assertive 1-on-1 script rehearsal',
    recommendedQuest: 'CBT Thought Record',
  },
  {
    id: 'Synthetic Case #077',
    pattern: 'Academic/exam overload, burnout & sleep disruption',
    narrativeCorpus:
      'studying study exam deadline overwhelmed overloaded tired exhausted burnout sleep quiet breathe garden calm stress',
    whatHelped: 'Evening Sunlit Garden grounding + structured worry-time window before sleep',
    recommendedQuest: 'Sunlit Garden Grounding',
  },
  {
    id: 'Synthetic Case #112',
    pattern: 'Routine fatigue, scattered focus & task-initiation friction',
    narrativeCorpus:
      'stuck routine bored restless bouncing tasks unfinished focus scattered procrastination speed adventure space sea dive',
    whatHelped: '10-min Behavioral Activation warm-up (Deep Sea / Space) paired with 25-min focus blocks',
    recommendedQuest: 'Sunlit Garden Grounding',
  },
  {
    id: 'Synthetic Case #063',
    pattern: 'Social isolation, rainy-day low mood & comfort seeking',
    narrativeCorpus:
      'lonely alone sad rainy low isolated missing company comfort warm cozy cat tea coffee gentle',
    whatHelped: 'Warm companionship simulation (Whisker Hearth) + Gratitude Trio journaling',
    recommendedQuest: 'Gratitude Trio',
  },
  {
    id: 'Synthetic Case #141',
    pattern: 'Creative block & emotional flatness needing expressive play',
    narrativeCorpus:
      'creative block numb uninspired expression colors design style fashion art fresh palette',
    whatHelped: 'Expressive non-evaluative styling play (Atelier Prism) + self-compassion prompts',
    recommendedQuest: 'Gratitude Trio',
  },
];

// 10-dimensional lexical concept-frequency vector (bilingual EN + AR) used ONLY as an
// honest offline fallback on static GitHub Pages when Gemini gemini-embedding-001 is unreachable.
const CONCEPT_DIMENSIONS: { name: string; terms: string[] }[] = [
  {
    name: 'workplace & evaluation',
    terms: ['work', 'presentation', 'judging', 'manager', 'boss', 'meeting', 'colleague', 'شغل', 'مدير', 'تقييم'],
  },
  {
    name: 'anxiety & rumination',
    terms: ['anxious', 'anxiety', 'tense', 'worry', 'replay', 'overthinking', 'nervous', 'قلق', 'متوتر', 'توتر', 'تفكير'],
  },
  {
    name: 'frustration & injustice',
    terms: ['angry', 'anger', 'furious', 'frustrated', 'frustrating', 'unfair', 'credit', 'invisible', 'غضب', 'ظلم', 'متعصب'],
  },
  {
    name: 'academic & cognitive overload',
    terms: ['study', 'studying', 'exam', 'overwhelmed', 'overloaded', 'deadline', 'burnout', 'tired', 'مذاكرة', 'امتحان', 'مضغوط', 'مرهق'],
  },
  {
    name: 'isolation & comfort seeking',
    terms: ['lonely', 'alone', 'sad', 'rainy', 'cozy', 'cat', 'cats', 'warm', 'comfort', 'وحيد', 'حزين', 'قطط', 'دفء'],
  },
  {
    name: 'restlessness & scattered focus',
    terms: ['bored', 'routine', 'stuck', 'restless', 'bouncing', 'scattered', 'focus', 'tasks', 'ملل', 'روتين', 'تشتت', 'تركيز'],
  },
  {
    name: 'somatic & active release',
    terms: ['box', 'boxing', 'ring', 'sport', 'action', 'energy', 'speed', 'race', 'drift', 'ملاكمة', 'رياضة', 'طاقة', 'سباق'],
  },
  {
    name: 'grounding & nature stillness',
    terms: ['quiet', 'breathe', 'garden', 'sunny', 'calm', 'sleep', 'peaceful', 'plant', 'هدوء', 'نفس', 'حديقة', 'نوم'],
  },
  {
    name: 'curiosity & exploration',
    terms: ['space', 'galaxy', 'stars', 'sea', 'ocean', 'dive', 'curious', 'mystery', 'فضاء', 'بحر', 'غوص', 'فضول'],
  },
  {
    name: 'creative self-expression',
    terms: ['style', 'fashion', 'design', 'color', 'creative', 'art', 'boutique', 'تصميم', 'ألوان', 'إبداع', 'فن'],
  },
];

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2);
}

export function buildLexicalConceptVector(text: string): {
  vector: number[];
  activeConcepts: string[];
} {
  const lower = text.toLowerCase();
  const tokens = tokenize(text);
  const activeConcepts: string[] = [];

  const vector = CONCEPT_DIMENSIONS.map((dim) => {
    let hits = 0;
    for (const term of dim.terms) {
      if (lower.includes(term)) hits += 1;
      for (const tok of tokens) {
        if (tok.startsWith(term.slice(0, 4)) && term.length >= 4) {
          hits += 0.5;
        }
      }
    }
    if (hits > 0) activeConcepts.push(dim.name);
    return hits;
  });

  const norm = Math.sqrt(vector.reduce((acc, v) => acc + v * v, 0));
  if (norm === 0) {
    return {
      vector: vector.map(() => 1 / Math.sqrt(vector.length)),
      activeConcepts: ['general reflection'],
    };
  }
  return { vector: vector.map((v) => v / norm), activeConcepts };
}

export function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export function retrieveSimilarCasesOfflineCosine(queryText: string, topK = 3): VectorCaseMatch[] {
  const queryVec = buildLexicalConceptVector(queryText);

  const scored = SYNTHETIC_CASE_CORPUS.map((c) => {
    const caseVec = buildLexicalConceptVector(`${c.pattern} ${c.narrativeCorpus} ${c.whatHelped}`);
    const cos = cosineSimilarity(queryVec.vector, caseVec.vector);
    const shared = queryVec.activeConcepts.filter((concept) =>
      caseVec.activeConcepts.includes(concept),
    );
    const pct = Math.round(cos * 100);
    return {
      id: c.id,
      match: pct,
      cosineScore: Number(cos.toFixed(3)),
      pattern: c.pattern,
      whatHelped: c.whatHelped,
      recommendedQuest: c.recommendedQuest,
      sharedConcepts:
        cos < 0.2
          ? ['low lexical overlap (cos < 0.20)']
          : shared.length > 0
            ? shared
            : queryVec.activeConcepts.slice(0, 2),
    };
  });

  return scored.sort((a, b) => b.cosineScore - a.cosineScore).slice(0, topK);
}

export function synthesizeLocalClinicalCopilot(
  _patientName: string,
  stories: SavedStoryEntry[],
  fallbackVenting: string,
  safetyAlerts: SafetyAlertEntry[] = [],
): LiveClinicalAnalysis {
  const sharedStories = stories.filter((s) => s.sharedWithTherapist !== false);
  const combinedCorpus =
    sharedStories.length > 0
      ? sharedStories.map((s) => `${s.storySnippet} ${s.moodLabels.join(' ')}`).join('. ')
      : fallbackVenting;

  const similarCases = retrieveSimilarCasesOfflineCosine(combinedCorpus, 3);
  const topCase = similarCases[0];

  const unresolvedAlerts = safetyAlerts.filter((a) => !a.resolved);
  const resolvedAlerts = safetyAlerts.filter((a) => a.resolved);

  const deltas = sharedStories
    .filter((s) => typeof s.preMoodScore === 'number' && typeof s.postMoodScore === 'number')
    .map((s) => ({
      worldName: WORLDS[s.worldId]?.name ?? s.worldId,
      pre: s.preMoodScore!,
      post: s.postMoodScore!,
      delta: s.postMoodScore! - s.preMoodScore!,
    }));

  const avgDelta =
    deltas.length > 0
      ? (deltas.reduce((acc, d) => acc + d.delta, 0) / deltas.length).toFixed(1)
      : null;

  const latestStory = sharedStories[0];
  const worldNamesUsed = Array.from(
    new Set(sharedStories.map((s) => WORLDS[s.worldId]?.name ?? s.worldId)),
  );

  // Dynamic, accurate safety risk reporting reflecting real active/resolved alerts!
  const risksLine =
    unresolvedAlerts.length > 0
      ? `URGENT PRIORITY: ${unresolvedAlerts.length} UNRESOLVED Safety Guardrail Alert(s) active! Latest excerpt: “${unresolvedAlerts[0].triggerExcerpt}”. Self-guided gameplay halted; immediate human clinician outreach required.`
      : resolvedAlerts.length > 0
        ? `0 currently unresolved alerts, though ${resolvedAlerts.length} prior Safety Guardrail Alert(s) were logged and acknowledged earlier in this history (latest: “${resolvedAlerts[0].triggerExcerpt}”). Maintain close clinical follow-up.`
        : 'Safety Guardrail scanned all shared reflections: 0 crisis or self-harm triggers recorded in current session history.';

  const nextSteps =
    unresolvedAlerts.length > 0
      ? [
          'PRIORITY 1: Contact patient directly and review unresolved Safety Guardrail Alert before assigning self-guided quests',
          'Confirm crisis helpline & safety plan readiness with patient',
          `Defer automated quest ("${topCase.recommendedQuest}") until clinical safety check is complete`,
        ]
      : [
          `Consider assigning "${topCase.recommendedQuest}" (matched to ${topCase.id}, cos=${topCase.cosineScore})`,
          `Review patient response to ${worldNamesUsed[0] ?? 'selected interactive world'} in upcoming session`,
          'Maintain patient-controlled consent sharing and evening wind-down pacing',
        ];

  return {
    engineMode: 'offline-template-cosine',
    chiefConcerns: latestStory
      ? `Patient logged ${sharedStories.length} consent-shared check-in(s). Key lexical themes: ${topCase.sharedConcepts.join(' & ')} (“${latestStory.storySnippet.slice(0, 95)}”).`
      : `Primary presentation centers on ${topCase.sharedConcepts.join(' & ')}: “${fallbackVenting.slice(0, 100)}”.`,
    progress:
      deltas.length > 0
        ? `Pre/post mood tracking across ${deltas.length} completed game session(s) shows a mean mood delta of ${Number(avgDelta) >= 0 ? `+${avgDelta}` : avgDelta} points (latest: ${deltas[0].worldName}, ${deltas[0].pre}/10 → ${deltas[0].post}/10).`
        : sharedStories.length > 0
          ? `Launched ${sharedStories.length} interactive world session(s) (${worldNamesUsed.join(', ')}); no post-session mood delta logged yet.`
          : 'Demo baseline: 4/5 between-session grounding quests completed.',
    risks: risksLine,
    nextSteps,
    soapOutline: {
      subjective: latestStory
        ? `Client shared via Story Studio: “${latestStory.storySnippet}” (Mood tags: ${latestStory.moodLabels.join(', ') || 'Reflective'}).`
        : `Client reported: “${fallbackVenting}”`,
      objective: `Consent-synced entries: ${sharedStories.length}. Active safety alerts: ${unresolvedAlerts.length} (resolved: ${resolvedAlerts.length}). Worlds played: ${worldNamesUsed.join(', ') || 'Whisker Hearth Cat Café'}.${avgDelta ? ` Mean mood delta: +${avgDelta}.` : ''}`,
      assessment:
        unresolvedAlerts.length > 0
          ? `ACUTE SAFETY ALERT PENDING REVIEW (“${unresolvedAlerts[0].triggerExcerpt}”). Automated intervention suspended pending licensed clinician assessment.`
          : `Rule-based template synthesis: closest synthetic benchmark is "${topCase.pattern}" (10-D lexical concept cosine=${topCase.cosineScore}).`,
      plan:
        unresolvedAlerts.length > 0
          ? '1) Execute immediate clinician safety check-in. 2) Acknowledge & document safety follow-up before resuming between-session quests.'
          : `1) Assign ${topCase.recommendedQuest}. 2) Discuss ${topCase.sharedConcepts[0] ?? 'recent stressors'} in next 1-on-1 therapy session.`,
    },
    similarCases,
  };
}
