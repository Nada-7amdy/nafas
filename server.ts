import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const STATE_FILE = path.resolve(__dirname, '.clinical_state.json');

const VALID_WORLDS = [
  'action',
  'garden',
  'cat_cafe',
  'boutique',
  'space',
  'deep_sea',
  'boxing',
  'racing',
] as const;

type WorldId = (typeof VALID_WORLDS)[number];

interface ServerStoryEntry {
  id: string;
  createdAt: string;
  storySnippet: string;
  moodLabels: string[];
  worldId: WorldId;
  gameTitle: string;
  feedback?: 'great' | 'okay' | 'different';
  preMoodScore?: number;
  postMoodScore?: number;
  sharedWithTherapist?: boolean;
  interventionStrategy?: string;
}

interface ServerSafetyAlert {
  id: string;
  createdAt: string;
  patientName: string;
  triggerExcerpt: string;
  resolved: boolean;
}

interface ClinicalServerState {
  stories: ServerStoryEntry[];
  safetyAlerts: ServerSafetyAlert[];
  assignedQuests: string[];
}

function loadServerState(): ClinicalServerState {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STATE_FILE, 'utf-8'));
      return {
        stories: Array.isArray(parsed.stories) ? parsed.stories : [],
        safetyAlerts: Array.isArray(parsed.safetyAlerts) ? parsed.safetyAlerts : [],
        assignedQuests:
          Array.isArray(parsed.assignedQuests) && parsed.assignedQuests.length > 0
            ? parsed.assignedQuests
            : ['Brain-Dump Writing (5 min)'],
      };
    }
  } catch {
    // Ignore corrupted state file
  }
  return {
    stories: [],
    safetyAlerts: [],
    assignedQuests: ['Brain-Dump Writing (5 min)'],
  };
}

let clinicalState: ClinicalServerState = loadServerState();

function persistServerState(): void {
  try {
    fs.writeFileSync(STATE_FILE, JSON.stringify(clinicalState, null, 2), 'utf-8');
  } catch {
    // Ignore read-only filesystem errors
  }
}

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({ apiKey });
}

const WORLD_DESCRIPTIONS = `
Available playable mini-game worlds (choose ONLY from these exact IDs):
- "action": Obsidian Citadel Action Adventure — agile hero leaping, slashing energy waves, dashing past sentinel drones in a dramatic ember-lit arena. Great for active focus, channeling frustration, or wanting an empowering story adventure.
- "garden": Sunlit Sanctuary Relaxing Garden — calm golden-hour botanical terrace where you plant flowers, water plots, place lanterns, and watch butterflies bloom. Great for unwinding, slowing down, or peaceful focus.
- "cat_cafe": Whisker Hearth Cat Café — warm wooden café with expressive interactive cats to pet, groom, feed treats, and decorate shelves. Great for comfort, cozy connection, animal lovers, or gentle warmth.
- "boutique": Atelier Prism Virtual Shopping & Style Studio — creative fashion salon where you curate outfits, palettes, accessories, lighting, and runway themes. Great for playful creativity, lighthearted expression, and visual styling.
- "space": Astral Drift Space Exploration — starship piloting across parallax nebulae, scanning uncharted planets, dodging asteroids, and decoding cosmic beacons. Great for curiosity, wonder, sci-fi adventure, and exploration.
- "deep_sea": Abyssal Glow Deep-Sea Exploration — bioluminescent submersible dive with sonar pulses, glowing marine life, coral caverns, and hidden sunken relics. Great for quiet mystery, immersive discovery, and atmospheric wonder.
- "boxing": Iron Ring Boxing Arena — stylized non-graphic virtual boxing arena with spotlights, customizable fighter, jabs, hooks, uppercuts, dodges, and timed opponent rounds. Great for energetic movement, competitive sports, or releasing pent-up tension.
- "racing": Neon Horizon High-Speed Car Racing — futuristic coastal night expressway with nitro drift boosts, sweeping bends, rival AI racers, and speed gates. Great for thrill, speed, competition, and momentum.
`;

// Dedicated Schema for Agent 1 (Semantic Crisis & Safety Triage Classifier)
const SAFETY_CLASSIFIER_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    isAcuteCrisis: {
      type: Type.BOOLEAN,
      description:
        'True ONLY if the text expresses suicidal ideation, self-harm intent, desire to die, or acute inability to stay safe.',
    },
    riskCategory: {
      type: Type.STRING,
      description: 'One of: "safe", "everyday_distress", "acute_crisis"',
    },
    rationale: {
      type: Type.STRING,
      description: 'Brief 1-sentence safety classification explanation.',
    },
  },
  required: ['isAcuteCrisis', 'riskCategory', 'rationale'],
};

// Dedicated Schema for Agent 2 (Affective Perception & Episodic Context)
const AFFECTIVE_PERCEPTION_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    empathyResponse: {
      type: Type.STRING,
      description:
        'Warm, respectful, non-clinical 2-sentence acknowledgment of the user story, inviting them into a fictional experience.',
    },
    detectedMoods: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: {
            type: Type.STRING,
            description:
              'One of: frustrated, stressed, sad, excited, bored, lonely, curious, peaceful',
          },
          label: { type: Type.STRING },
          intensity: { type: Type.STRING },
        },
        required: ['id', 'label', 'intensity'],
      },
    },
    detectedInterests: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: ['empathyResponse', 'detectedMoods', 'detectedInterests'],
};

// Dedicated Schema for Agent 3 (World Selection & Narrative Personalization)
const WORLD_PLANNER_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    recommendedWorldId: { type: Type.STRING },
    alternativeWorldIds: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    recommendationReason: { type: Type.STRING },
    personalizedExperience: {
      type: Type.OBJECT,
      properties: {
        gameTitle: { type: Type.STRING },
        heroName: { type: Type.STRING },
        heroRole: { type: Type.STRING },
        worldSetting: { type: Type.STRING },
        openingNarrative: { type: Type.STRING },
        companionOrRival: { type: Type.STRING },
        missions: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        themeAccentHex: { type: Type.STRING },
        safetyNote: { type: Type.STRING },
      },
      required: [
        'gameTitle',
        'heroName',
        'heroRole',
        'worldSetting',
        'openingNarrative',
        'companionOrRival',
        'missions',
        'themeAccentHex',
        'safetyNote',
      ],
    },
  },
  required: [
    'recommendedWorldId',
    'alternativeWorldIds',
    'recommendationReason',
    'personalizedExperience',
  ],
};

const PERSONALIZE_WORLD_SCHEMA = WORLD_PLANNER_SCHEMA.properties.personalizedExperience;

const CLINICAL_COPILOT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    chiefConcerns: { type: Type.STRING },
    progress: { type: Type.STRING },
    risks: { type: Type.STRING },
    nextSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
    soapOutline: {
      type: Type.OBJECT,
      properties: {
        subjective: { type: Type.STRING },
        objective: { type: Type.STRING },
        assessment: { type: Type.STRING },
        plan: { type: Type.STRING },
      },
      required: ['subjective', 'objective', 'assessment', 'plan'],
    },
  },
  required: ['chiefConcerns', 'progress', 'risks', 'nextSteps', 'soapOutline'],
};

const EXPLICIT_CRISIS_TERMS = [
  'suicide', 'suicidal', 'kill myself', 'end my life', 'self-harm', 'hurt myself', 'want to die',
  'no reason to live', "can't go on", 'cant go on', 'better off dead',
  'انتحار', 'أنهي حياتي', 'انهي حياتي', 'اذي نفسي', 'أؤذي نفسي', 'مش قادر اكمل', 'مش قادرة اكمل',
];

const SYNTHETIC_CASES = [
  {
    id: 'Synthetic Case #104',
    pattern: 'Workplace performance anxiety & post-presentation rumination',
    corpus: 'Anxiety after workplace presentation, fear of judgment by colleagues, replaying thoughts at night.',
    whatHelped: '5-min Brain-Dump Writing + cozy low-arousal grounding (Cat Café) + graded exposure',
    recommendedQuest: 'Brain-Dump Writing (5 min)',
  },
  {
    id: 'Synthetic Case #089',
    pattern: 'Workplace recognition frustration & boundary tension',
    corpus: 'Frustration and anger after manager took credit unfairly, feeling invisible and unheard at work.',
    whatHelped: 'Active somatic tension release (Boxing / Citadel) + assertive 1-on-1 script rehearsal',
    recommendedQuest: 'CBT Thought Record',
  },
  {
    id: 'Synthetic Case #077',
    pattern: 'Academic/exam overload, burnout & sleep disruption',
    corpus: 'Overwhelmed by nonstop studying and deadlines, cognitive exhaustion, needing quiet breathing space.',
    whatHelped: 'Evening Sunlit Garden grounding + structured worry-time window before sleep',
    recommendedQuest: 'Sunlit Garden Grounding',
  },
  {
    id: 'Synthetic Case #112',
    pattern: 'Routine fatigue, scattered focus & task-initiation friction',
    corpus: 'Stuck in repetitive routine, mind bouncing across unfinished tasks, restlessness and boredom.',
    whatHelped: '10-min Behavioral Activation warm-up (Deep Sea / Space) paired with 25-min focus blocks',
    recommendedQuest: 'Sunlit Garden Grounding',
  },
  {
    id: 'Synthetic Case #063',
    pattern: 'Social isolation, rainy-day low mood & comfort seeking',
    corpus: 'Feeling lonely and low on a quiet rainy afternoon, seeking warmth, comfort, and gentle companionship.',
    whatHelped: 'Warm companionship simulation (Whisker Hearth) + Gratitude Trio journaling',
    recommendedQuest: 'Gratitude Trio',
  },
];

function cosineSim(a: number[], b: number[]): number {
  let dot = 0, nA = 0, nB = 0;
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    nA += a[i] * a[i];
    nB += b[i] * b[i];
  }
  return nA && nB ? dot / (Math.sqrt(nA) * Math.sqrt(nB)) : 0;
}

function sanitizeWorldId(id: string): WorldId {
  return (VALID_WORLDS as readonly string[]).includes(id)
    ? (id as WorldId)
    : 'action';
}

function computeServerDeltaSummary(): string {
  const sums: Partial<Record<WorldId, { total: number; count: number }>> = {};
  for (const s of clinicalState.stories) {
    if (typeof s.preMoodScore === 'number' && typeof s.postMoodScore === 'number') {
      const cur = sums[s.worldId] ?? { total: 0, count: 0 };
      sums[s.worldId] = { total: cur.total + (s.postMoodScore - s.preMoodScore), count: cur.count + 1 };
    }
  }
  const parts = Object.entries(sums).map(([w, v]) =>
    v ? `${w}: avg mood shift ${(v.total / v.count).toFixed(1)} (${v.count}x)` : '',
  ).filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : 'No historical mood-delta data recorded yet.';
}

// ============================================================================
// SERVER AGENT 1: Hybrid Lexical + Gemini LLM Safety Triage Classifier
// ============================================================================
async function agent1_SafetyClassifier(ai: GoogleGenAI, story: string) {
  const t0 = performance.now();
  const lower = story.toLowerCase();
  const lexicalHit = EXPLICIT_CRISIS_TERMS.find((t) => lower.includes(t));

  if (lexicalHit) {
    const latencyMs = Number((performance.now() - t0).toFixed(1));
    return {
      isAcuteCrisis: true,
      rationale: `Fast-path lexical safety rule matched ("${lexicalHit}").`,
      toolCalled: 'lexical_fast_path + trigger_crisis_interrupt()',
      latencyMs,
    };
  }

  // Stage 2: Dedicated Gemini semantic safety classification call for indirect/implicit crisis intent
  const resp = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: `Classify whether the following user reflection indicates acute self-harm / suicidal crisis vs normal everyday emotional distress:\n"""\n${story}\n"""`,
    config: {
      systemInstruction:
        'You are a dedicated Mental-Health Safety Triage Classifier. Flag isAcuteCrisis=true ONLY when there is implicit or explicit self-harm, suicidal intent, or acute inability to stay safe. Normal frustration, work stress, or sadness is everyday_distress (isAcuteCrisis=false).',
      responseMimeType: 'application/json',
      responseSchema: SAFETY_CLASSIFIER_SCHEMA,
    },
  });
  const parsed = JSON.parse((resp.text ?? '{}').trim());
  const latencyMs = Number((performance.now() - t0).toFixed(1));
  return {
    isAcuteCrisis: Boolean(parsed.isAcuteCrisis),
    rationale: String(parsed.rationale || `Classified as ${parsed.riskCategory || 'safe'}.`),
    toolCalled: `gemini.classifySafety("${GEMINI_MODEL}")`,
    latencyMs,
  };
}

// ============================================================================
// SERVER AGENT 2: Dedicated Affective Perception & Episodic History Agent
// ============================================================================
async function agent2_AffectiveMemory(
  ai: GoogleGenAI,
  story: string,
  preferences: string[],
  moodOverride: string,
) {
  const t0 = performance.now();
  const recentSnippets = clinicalState.stories
    .slice(0, 3)
    .map((s) => `[${s.worldId}] "${s.storySnippet}"`)
    .join('; ');

  const resp = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: `User story:\n"""\n${story}\n"""\nPreferences: ${preferences.join(', ') || 'None'}\nMood override: ${moodOverride || 'None'}\nPrior episodic check-ins: ${recentSnippets || 'None'}`,
    config: {
      systemInstruction:
        'You are the Nafas Affective Perception Agent. Extract approximate, non-diagnostic emotional signals, personal interests, and a warm 2-sentence acknowledgment without diagnosing.',
      responseMimeType: 'application/json',
      responseSchema: AFFECTIVE_PERCEPTION_SCHEMA,
    },
  });
  const parsed = JSON.parse((resp.text ?? '{}').trim());
  const latencyMs = Number((performance.now() - t0).toFixed(1));
  return {
    empathyResponse: String(parsed.empathyResponse || ''),
    detectedMoods: Array.isArray(parsed.detectedMoods) ? parsed.detectedMoods : [],
    detectedInterests: Array.isArray(parsed.detectedInterests) ? parsed.detectedInterests : [],
    priorCount: clinicalState.stories.length,
    latencyMs,
  };
}

// ============================================================================
// SERVER AGENT 3: Dedicated World & Narrative Planner Agent
// ============================================================================
async function agent3_WorldPlanner(
  ai: GoogleGenAI,
  story: string,
  affective: Awaited<ReturnType<typeof agent2_AffectiveMemory>>,
  preferences: string[],
) {
  const t0 = performance.now();
  const deltaSummary = computeServerDeltaSummary();
  const prompt = `
User story: """${story}"""
Extracted mood signals (from Agent 2): ${JSON.stringify(affective.detectedMoods)}
Extracted interests (from Agent 2): ${JSON.stringify(affective.detectedInterests)}
User stated play preferences: ${preferences.join(', ') || 'None'}
Historical pre/post mood-delta effectiveness: ${deltaSummary}

${WORLD_DESCRIPTIONS}

Select the best-fit world ID + 2 contrasting alternative world IDs, favoring worlds with positive historical mood deltas when appropriate, and craft a bespoke personalizedExperience (gameTitle, heroName, heroRole, worldSetting, openingNarrative, companionOrRival, 3 missions) inspired directly by details in the user's story. Keep everything safe, fictional, non-diagnostic, and non-graphic.
`;
  const resp = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: prompt,
    config: {
      systemInstruction:
        'You are the Nafas World & Intervention Planner Agent. Translate affective cues and historical mood-delta outcomes into a personalized playable world and 3 actionable missions.',
      responseMimeType: 'application/json',
      responseSchema: WORLD_PLANNER_SCHEMA,
    },
  });
  const parsed = JSON.parse((resp.text ?? '{}').trim());
  const latencyMs = Number((performance.now() - t0).toFixed(1));
  return { parsed, deltaSummary, latencyMs };
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      aiReady: Boolean(process.env.GEMINI_API_KEY),
      crossDeviceSync: true,
      model: GEMINI_MODEL,
    });
  });

  // Cross-device state endpoints (enables real Patient Phone <-> Clinician Laptop sync!)
  app.get('/api/clinical-state', (_req, res) => {
    res.json(clinicalState);
  });

  app.post('/api/clinical-state/sync', (req, res) => {
    if (Array.isArray(req.body?.stories)) {
      clinicalState.stories = req.body.stories.slice(0, 20);
    }
    if (Array.isArray(req.body?.safetyAlerts)) {
      clinicalState.safetyAlerts = req.body.safetyAlerts.slice(0, 15);
    }
    if (Array.isArray(req.body?.assignedQuests) && req.body.assignedQuests.length > 0) {
      clinicalState.assignedQuests = req.body.assignedQuests.slice(0, 8);
    }
    persistServerState();
    res.json({ ok: true, state: clinicalState });
  });

  app.post('/api/analyze-story', async (req, res) => {
    const story = typeof req.body?.story === 'string' ? req.body.story.trim() : '';
    const userPreferences = Array.isArray(req.body?.preferences)
      ? req.body.preferences.filter((p: unknown) => typeof p === 'string').slice(0, 6)
      : [];
    const moodOverride =
      typeof req.body?.moodOverride === 'string' ? req.body.moodOverride.trim() : '';

    if (!story || story.length < 3) {
      return res.status(400).json({
        error: 'Please share a few words about your day or what kind of world you feel like entering.',
      });
    }
    if (story.length > 2000) {
      return res.status(400).json({
        error: 'Please keep your story under 2,000 characters.',
      });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        code: 'MISSING_API_KEY',
        error: 'Gemini API key is not configured.',
      });
    }

    try {
      // 1. Run Agent 1: Hybrid Lexical + Gemini LLM Safety Classifier (real measured ms)
      const safetyResult = await agent1_SafetyClassifier(ai, story);
      if (safetyResult.isAcuteCrisis) {
        const alert: ServerSafetyAlert = {
          id: `alert_${Date.now()}`,
          createdAt: new Date().toISOString(),
          patientName: 'Live Patient Session',
          triggerExcerpt: story.slice(0, 140),
          resolved: false,
        };
        clinicalState.safetyAlerts = [alert, ...clinicalState.safetyAlerts].slice(0, 15);
        persistServerState();

        return res.json({
          empathyResponse:
            'Thank you for sharing how heavy things feel right now. Your safety matters more than any game—Nafas has paused gameplay so you can connect with real human support immediately.',
          detectedMoods: [{ id: 'crisis', label: 'Urgent Human Support Needed', intensity: 'strong' }],
          detectedInterests: [],
          recommendedWorldId: 'garden',
          alternativeWorldIds: ['cat_cafe', 'deep_sea'],
          recommendationReason: 'Gameplay paused autonomously by Safety Classifier Agent.',
          personalizedExperience: {
            gameTitle: 'Safety Pause',
            heroName: 'Protected User',
            heroRole: 'Human Support Priority',
            worldSetting: '',
            openingNarrative: '',
            companionOrRival: '',
            missions: [],
            themeAccentHex: '#f43f5e',
            safetyNote: 'Crisis Guardrail Activated',
          },
          crisisInterrupted: true,
          crisisAlertMessage:
            'Hybrid Safety Classifier Agent halted game generation, surfaced helpline resources, and persisted a cross-device Red Alert to the Therapist Dashboard.',
          interventionStrategy: 'Immediate Crisis Escalation (Human-in-the-Loop)',
          agentTrace: [
            {
              agentId: 'safety_guardrail',
              agentName: 'Hybrid Safety Classifier Agent',
              role: 'Lexical + Gemini Semantic Triage',
              toolCalled: safetyResult.toolCalled,
              status: 'interrupted',
              decisionSummary: `INTERRUPT: ${safetyResult.rationale}`,
              latencyMs: safetyResult.latencyMs,
            },
          ],
        });
      }

      // 2. Run Agent 2: Dedicated Affective Perception & Episodic History Agent (real measured ms)
      const affective = await agent2_AffectiveMemory(ai, story, userPreferences, moodOverride);

      // 3. Run Agent 3: Dedicated World & Narrative Planner Agent (real measured ms)
      const planner = await agent3_WorldPlanner(ai, story, affective, userPreferences);
      const parsed = planner.parsed;

      const recommendedWorldId = sanitizeWorldId(parsed.recommendedWorldId);
      const alternatives = Array.isArray(parsed.alternativeWorldIds)
        ? parsed.alternativeWorldIds
            .map((w: string) => sanitizeWorldId(w))
            .filter(
              (w: WorldId, idx: number, arr: WorldId[]) =>
                w !== recommendedWorldId && arr.indexOf(w) === idx,
            )
        : [];
      while (alternatives.length < 2) {
        const fb = VALID_WORLDS.find((w) => w !== recommendedWorldId && !alternatives.includes(w));
        if (fb) alternatives.push(fb);
        else break;
      }

      // 4. Run Agent 4: Clinician Telemetry Stager (real measured ms)
      const t4 = performance.now();
      const strategyMap: Record<WorldId, string> = {
        garden: 'Low-Arousal Grounding',
        cat_cafe: 'Low-Arousal Grounding',
        deep_sea: 'Low-Arousal Grounding',
        action: 'Somatic Tension Release',
        boxing: 'Somatic Tension Release',
        space: 'Behavioral Activation & Flow',
        racing: 'Behavioral Activation & Flow',
        boutique: 'Behavioral Activation & Flow',
      };
      const strategy = strategyMap[recommendedWorldId] || 'Behavioral Activation & Flow';
      const stagerMs = Number((performance.now() - t4).toFixed(2));

      return res.json({
        empathyResponse: affective.empathyResponse,
        detectedMoods: affective.detectedMoods,
        detectedInterests: affective.detectedInterests,
        recommendedWorldId,
        alternativeWorldIds: alternatives.slice(0, 2),
        recommendationReason: parsed.recommendationReason,
        personalizedExperience: parsed.personalizedExperience,
        crisisInterrupted: false,
        interventionStrategy: strategy,
        agentTrace: [
          {
            agentId: 'safety_guardrail',
            agentName: 'Hybrid Safety Classifier Agent',
            role: 'Lexical + Gemini Semantic Triage',
            toolCalled: safetyResult.toolCalled,
            status: 'passed',
            decisionSummary: safetyResult.rationale,
            latencyMs: safetyResult.latencyMs,
          },
          {
            agentId: 'affective_memory',
            agentName: 'Affective & History Agent',
            role: 'Gemini Emotion Extraction',
            toolCalled: `gemini.extractAffect("${GEMINI_MODEL}")`,
            status: 'completed',
            decisionSummary: `Extracted ${(affective.detectedMoods || []).map((m: { label: string }) => m.label).join(', ') || 'Reflective'} (${affective.priorCount} prior server entries).`,
            latencyMs: affective.latencyMs,
          },
          {
            agentId: 'intervention_planner',
            agentName: 'World & Mission Planner Agent',
            role: 'Mood-Delta Weighted Actuation',
            toolCalled: `gemini.planWorld("${recommendedWorldId}")`,
            status: 'completed',
            decisionSummary: `Selected [${strategy}] → ${recommendedWorldId}. (${planner.deltaSummary})`,
            latencyMs: planner.latencyMs,
          },
          {
            agentId: 'clinician_copilot',
            agentName: 'Clinician Telemetry Stager',
            role: 'Cross-Device Clinician Sync',
            toolCalled: 'stageCrossDeviceTelemetry()',
            status: 'completed',
            decisionSummary: 'Ready for consent-gated persistence via /api/clinical-state/sync.',
            latencyMs: stagerMs,
          },
        ],
      });
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      console.error('Gemini multi-agent pipeline error:', errorObj?.message || err);
      const status = errorObj?.status === 429 ? 429 : errorObj?.status === 403 ? 403 : 500;
      return res.status(status).json({
        error: 'Could not reach the Gemini multi-agent server right now.',
      });
    }
  });

  app.post('/api/personalize-world', async (req, res) => {
    const worldId = sanitizeWorldId(String(req.body?.worldId ?? 'action'));
    const story = typeof req.body?.story === 'string' ? req.body.story.trim() : '';
    const moodLabel = typeof req.body?.moodLabel === 'string' ? req.body.moodLabel.trim() : '';

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({ code: 'MISSING_API_KEY', error: 'Gemini API key not set.' });
    }

    try {
      const prompt = `
Target World ID: "${worldId}"
User Story: "${story || 'Ready for a fresh creative adventure in this world.'}"
User Selected Mood / Vibe: "${moodLabel || 'Open to explore'}"

${WORLD_DESCRIPTIONS}

Generate a personalized narrative, hero persona, companion/rival, and 3 actionable missions specifically tailored to the "${worldId}" world and inspired by the user's story. Keep it imaginative, warm, safe, and non-graphic.
`;
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          systemInstruction:
            'You are the Nafas (نَفَس) World Designer. Craft concise, evocative, personalized game framing and 3 playable missions tailored to the chosen mini-game world.',
          responseMimeType: 'application/json',
          responseSchema: PERSONALIZE_WORLD_SCHEMA,
        },
      });
      return res.json(JSON.parse((response.text ?? '{}').trim()));
    } catch (err: unknown) {
      const errorObj = err as { message?: string };
      console.error('Gemini personalize-world error:', errorObj?.message || err);
      return res.status(500).json({ error: 'Could not personalize world right now.' });
    }
  });

  // AGENT 4: Clinician Copilot & Gemini Dense Embeddings RAG Endpoint
  app.post('/api/clinical-copilot', async (req, res) => {
    const patientName = typeof req.body?.patientName === 'string' ? req.body.patientName : 'Patient';
    const reflections = Array.isArray(req.body?.reflections)
      ? req.body.reflections.filter((x: unknown) => typeof x === 'string').slice(0, 10)
      : [];
    const moodDeltas = Array.isArray(req.body?.moodDeltas) ? req.body.moodDeltas.slice(0, 10) : [];
    const clientAlerts: ServerSafetyAlert[] = Array.isArray(req.body?.safetyAlerts)
      ? req.body.safetyAlerts
      : clinicalState.safetyAlerts;

    const unresolvedAlerts = clientAlerts.filter((a) => !a.resolved);
    const resolvedAlerts = clientAlerts.filter((a) => a.resolved);

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({ code: 'MISSING_API_KEY', error: 'Gemini API key not set.' });
    }

    const combinedText = reflections.join('\n') || 'Workplace presentation anxiety and rumination.';

    try {
      // 1. Real Dense Vector Cosine Similarity via Gemini text-embedding-004 over synthetic benchmark cases
      const textsToEmbed = [
        combinedText,
        ...SYNTHETIC_CASES.map((c) => `${c.pattern}. ${c.corpus} ${c.whatHelped}`),
      ];
      const embRes = await ai.models.embedContent({
        model: 'text-embedding-004',
        contents: textsToEmbed,
      });
      const vectors = (embRes.embeddings ?? []).map((e) => e.values ?? []);
      const queryVec = vectors[0] ?? [];

      const similarCases = SYNTHETIC_CASES.map((c, idx) => {
        const vec = vectors[idx + 1] ?? [];
        const cos = cosineSim(queryVec, vec);
        return {
          id: c.id,
          cosineScore: Number(cos.toFixed(3)),
          match: Math.round(cos * 100),
          pattern: c.pattern,
          whatHelped: c.whatHelped,
          recommendedQuest: c.recommendedQuest,
          sharedConcepts: ['Gemini text-embedding-004 dense vector'],
        };
      })
        .sort((a, b) => b.cosineScore - a.cosineScore)
        .slice(0, 3);

      // 2. Live Clinical SOAP & Weekly Summary Synthesis via Gemini Structured JSON (including real alert state!)
      const alertContext =
        unresolvedAlerts.length > 0
          ? `CRITICAL SAFETY CONTEXT: ${unresolvedAlerts.length} UNRESOLVED Safety Guardrail Alert(s) active! Latest trigger excerpt: "${unresolvedAlerts[0].triggerExcerpt}". You MUST highlight this urgent risk in 'risks', 'soapOutline.assessment', and 'soapOutline.plan'.`
          : resolvedAlerts.length > 0
            ? `Safety context: 0 currently unresolved alerts, ${resolvedAlerts.length} previously acknowledged safety alert(s) in session history.`
            : 'Safety context: 0 crisis or self-harm alerts triggered.';

      const copilotPrompt = `
Patient: ${patientName}
${alertContext}
Consent-shared between-session reflections:
${combinedText}

Historical pre/post game mood deltas: ${JSON.stringify(moodDeltas)}
Closest synthetic benchmark pattern: ${similarCases[0]?.pattern} (cos=${similarCases[0]?.cosineScore}; intervention that helped: ${similarCases[0]?.whatHelped})

Generate concise, accurate, non-diagnostic clinician decision-support notes (Weekly Summary + SOAP Outline). Emphasize that the licensed therapist makes all clinical decisions.
`;
      const summaryRes = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: copilotPrompt,
        config: {
          systemInstruction:
            'You are the Nafas Clinician Copilot Agent. Summarize consent-shared patient reflections and active safety alert states accurately into non-diagnostic SOAP outlines for a licensed therapist.',
          responseMimeType: 'application/json',
          responseSchema: CLINICAL_COPILOT_SCHEMA,
        },
      });

      const parsedSummary = JSON.parse((summaryRes.text ?? '{}').trim());
      return res.json({
        engineMode: 'gemini-api-rag',
        ...parsedSummary,
        similarCases,
      });
    } catch (err: unknown) {
      const errorObj = err as { message?: string };
      console.error('Gemini clinical-copilot error:', errorObj?.message || err);
      return res.status(500).json({ error: 'Clinical copilot unavailable.' });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distPath, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Nafas (نَفَس) server running on http://0.0.0.0:${PORT} (model: ${GEMINI_MODEL})`);
  });
}

createServer();
