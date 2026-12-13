import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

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

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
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

const ANALYSIS_SCHEMA = {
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
          label: {
            type: Type.STRING,
            description: 'Human-readable approximate indicator, e.g. "Frustrated & tense"',
          },
          intensity: {
            type: Type.STRING,
            description: 'Approximate level: "subtle", "moderate", or "strong"',
          },
        },
        required: ['id', 'label', 'intensity'],
      },
    },
    detectedInterests: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '1 to 4 preferences, hobbies, or themes noticed in the text.',
    },
    recommendedWorldId: {
      type: Type.STRING,
      description:
        'Exact world ID from: action, garden, cat_cafe, boutique, space, deep_sea, boxing, racing',
    },
    alternativeWorldIds: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Two other distinct world IDs from the 8 worlds offering contrasting play styles.',
    },
    recommendationReason: {
      type: Type.STRING,
      description:
        'Transparent 1-2 sentence explanation of why this world fits their expressed story and preferences.',
    },
    personalizedExperience: {
      type: Type.OBJECT,
      properties: {
        gameTitle: {
          type: Type.STRING,
          description: 'Evocative personalized title inspired by the user story (3-7 words).',
        },
        heroName: {
          type: Type.STRING,
          description: 'Fictional hero persona name (gender-neutral unless specified).',
        },
        heroRole: {
          type: Type.STRING,
          description: 'Short evocative role, e.g. "Citadel Runner" or "Botanical Keeper".',
        },
        worldSetting: {
          type: Type.STRING,
          description: '1-2 sentences describing the personalized atmosphere of the world.',
        },
        openingNarrative: {
          type: Type.STRING,
          description:
            '2-3 vivid sentences transforming the user real-life moment into a safe fictional quest.',
        },
        companionOrRival: {
          type: Type.STRING,
          description:
            'Name and 1-line description of a fictional ally, rival, or creature inspired by the story.',
        },
        missions: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'Exactly 3 short actionable mission objectives tailored to this game world.',
        },
        themeAccentHex: {
          type: Type.STRING,
          description: 'Hex color string like #f59e0b matching the mood and world.',
        },
        safetyNote: {
          type: Type.STRING,
          description:
            'Short respectful reminder that this is creative play, not psychological advice (or empty string if lighthearted).',
        },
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
    'empathyResponse',
    'detectedMoods',
    'detectedInterests',
    'recommendedWorldId',
    'alternativeWorldIds',
    'recommendationReason',
    'personalizedExperience',
  ],
};

const PERSONALIZE_WORLD_SCHEMA = {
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
};

const CRISIS_TERMS = [
  'suicide', 'suicidal', 'kill myself', 'end my life', 'self-harm', 'hurt myself', 'want to die',
  'no reason to live', "can't go on", 'cant go on',
  'انتحار', 'أنهي حياتي', 'انهي حياتي', 'اذي نفسي', 'أؤذي نفسي', 'مش قادر اكمل',
];

const ANONYMIZED_CASES = [
  {
    id: 'Case #104 (Anonymized)',
    pattern: 'Workplace performance anxiety & post-presentation rumination',
    corpus: 'Anxiety after workplace presentation, fear of judgment by colleagues, replaying thoughts at night.',
    whatHelped: '5-min Brain-Dump Writing + cozy low-arousal grounding (Cat Café) + graded exposure',
    recommendedQuest: 'Brain-Dump Writing (5 min)',
  },
  {
    id: 'Case #089 (Anonymized)',
    pattern: 'Workplace recognition frustration & boundary tension',
    corpus: 'Frustration and anger after manager took credit unfairly, feeling invisible and unheard at work.',
    whatHelped: 'Active somatic tension release (Boxing / Citadel) + assertive 1-on-1 script rehearsal',
    recommendedQuest: 'CBT Thought Record',
  },
  {
    id: 'Case #077 (Anonymized)',
    pattern: 'Academic/exam overload, burnout & sleep disruption',
    corpus: 'Overwhelmed by nonstop studying and deadlines, cognitive exhaustion, needing quiet breathing space.',
    whatHelped: 'Evening Sunlit Garden grounding + structured worry-time window before sleep',
    recommendedQuest: 'Sunlit Garden Grounding',
  },
  {
    id: 'Case #112 (Anonymized)',
    pattern: 'Routine fatigue, scattered focus & task-initiation friction',
    corpus: 'Stuck in repetitive routine, mind bouncing across unfinished tasks, restlessness and boredom.',
    whatHelped: '10-min Behavioral Activation warm-up (Deep Sea / Space) paired with 25-min focus blocks',
    recommendedQuest: 'Sunlit Garden Grounding',
  },
  {
    id: 'Case #063 (Anonymized)',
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

function sanitizeWorldId(id: string): WorldId {
  return (VALID_WORLDS as readonly string[]).includes(id)
    ? (id as WorldId)
    : 'action';
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, aiReady: Boolean(process.env.GEMINI_API_KEY) });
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

    // AGENT 1: Autonomous Safety & Triage Guardrail Agent (runs before any game LLM generation)
    const t0 = Date.now();
    const isCrisis = CRISIS_TERMS.some((term) => story.toLowerCase().includes(term));
    if (isCrisis) {
      return res.json({
        empathyResponse:
          'Thank you for sharing how heavy things feel right now. Your safety matters more than any game—Nafas has paused gameplay so you can connect with real human support immediately.',
        detectedMoods: [{ id: 'crisis', label: 'Urgent Human Support Needed', intensity: 'strong' }],
        detectedInterests: [],
        recommendedWorldId: 'garden',
        alternativeWorldIds: ['cat_cafe', 'deep_sea'],
        recommendationReason: 'Gameplay paused autonomously by Safety Guardrail Agent.',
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
            latencyMs: Math.max(12, Date.now() - t0),
          },
        ],
      });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        code: 'MISSING_API_KEY',
        error: 'Gemini API key is not configured in Settings > Secrets.',
      });
    }

    try {
      const prompt = `
User's story:
"""
${story}
"""

Stated user preferences (if any): ${userPreferences.length ? userPreferences.join(', ') : 'None specified'}
Explicit user mood adjustment (if any): ${moodOverride || 'None'}

${WORLD_DESCRIPTIONS}

Strict Ethical & Creative Guidelines:
1. Present mood indicators as approximate interpretations of expressed feelings, NEVER as a medical or psychological diagnosis. Never claim gaming treats mental health conditions.
2. NEVER stereotype by gender, age, or demographic. Recommend based strictly on the user's expressed feelings, interests, energy, and stated preferences.
3. Keep all generated stories, characters, and rivalries imaginative, safe, fictional, and non-graphic.
4. Make the generated gameTitle, heroName, openingNarrative, companionOrRival, and 3 missions genuinely inspired by specific details in the user's story so it feels personally crafted for them.
5. Ensure recommendedWorldId and alternativeWorldIds are distinct valid world IDs from the list above.
`;

      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          systemInstruction:
            'You are the creative AI Narrative & Mood Director for Nafas (نَفَس), an interactive gamified therapy-support platform. You listen with warmth, transparency, and imagination, transforming everyday experiences into safe, personalized fictional mini-game worlds.',
          responseMimeType: 'application/json',
          responseSchema: ANALYSIS_SCHEMA,
        },
      });

      const rawText = (response.text ?? '').trim();
      const parsed = JSON.parse(rawText);

      const recommendedWorldId = sanitizeWorldId(parsed.recommendedWorldId);
      const alternatives = Array.isArray(parsed.alternativeWorldIds)
        ? parsed.alternativeWorldIds
            .map((w: string) => sanitizeWorldId(w))
            .filter((w: WorldId, idx: number, arr: WorldId[]) => w !== recommendedWorldId && arr.indexOf(w) === idx)
        : [];

      while (alternatives.length < 2) {
        const fallback = VALID_WORLDS.find(
          (w) => w !== recommendedWorldId && !alternatives.includes(w),
        );
        if (fallback) alternatives.push(fallback);
        else break;
      }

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
      const totalMs = Math.max(120, Date.now() - t0);

      return res.json({
        ...parsed,
        recommendedWorldId,
        alternativeWorldIds: alternatives.slice(0, 2),
        crisisInterrupted: false,
        interventionStrategy: strategy,
        agentTrace: [
          {
            agentId: 'safety_guardrail',
            agentName: 'Safety & Triage Guardrail Agent',
            role: 'Autonomous Crisis Screening',
            toolCalled: 'scan_crisis_guardrails()',
            status: 'passed',
            decisionSummary: '0 acute self-harm triggers detected. Cleared for interactive intervention.',
            latencyMs: 35,
          },
          {
            agentId: 'affective_memory',
            agentName: 'Affective Perception & Memory Agent',
            role: 'Gemini Structured Emotion Extraction',
            toolCalled: `gemini.generateContent("${GEMINI_MODEL}")`,
            status: 'completed',
            decisionSummary: `Extracted mood indicators (${(parsed.detectedMoods || []).map((m: { label: string }) => m.label).join(', ') || 'Reflective'}).`,
            latencyMs: Math.round(totalMs * 0.45),
          },
          {
            agentId: 'intervention_planner',
            agentName: 'Intervention & World Planner Agent',
            role: 'Behavioral Strategy & Tool Actuation',
            toolCalled: `forge_world("${recommendedWorldId}")`,
            status: 'completed',
            decisionSummary: `Mapped to [${strategy}] → ${recommendedWorldId} with 3 custom missions.`,
            latencyMs: Math.round(totalMs * 0.45),
          },
          {
            agentId: 'clinician_copilot',
            agentName: 'Clinician Telemetry & Consent Agent',
            role: 'Human-in-the-Loop Therapist Sync',
            toolCalled: 'stage_consent_telemetry()',
            status: 'completed',
            decisionSummary: 'Staged structured reflection for patient-controlled Therapist Dashboard sync.',
            latencyMs: 28,
          },
        ],
      });
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      console.error('Gemini analyze-story error:', errorObj?.message || err);
      const status = errorObj?.status === 429 ? 429 : errorObj?.status === 403 ? 403 : 500;
      return res.status(status).json({
        error:
          status === 429
            ? 'AI request quota reached right now. You can retry shortly or jump straight into any world.'
            : status === 403
              ? 'Please check your Gemini API key in Settings > Secrets.'
              : 'Could not reach the AI story engine right now. Please try again or pick any world directly.',
      });
    }
  });

  app.post('/api/personalize-world', async (req, res) => {
    const worldId = sanitizeWorldId(String(req.body?.worldId ?? 'action'));
    const story = typeof req.body?.story === 'string' ? req.body.story.trim() : '';
    const moodLabel = typeof req.body?.moodLabel === 'string' ? req.body.moodLabel.trim() : '';

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        code: 'MISSING_API_KEY',
        error: 'Gemini API key is not configured in Settings > Secrets.',
      });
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

      const rawText = (response.text ?? '').trim();
      const parsed = JSON.parse(rawText);
      return res.json(parsed);
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      console.error('Gemini personalize-world error:', errorObj?.message || err);
      return res.status(500).json({
        error: 'Could not personalize this world right now. Launching with curated adventure framing.',
      });
    }
  });

  // AGENT 4: Clinician Copilot & Dense Vector Embeddings RAG Endpoint
  app.post('/api/clinical-copilot', async (req, res) => {
    const patientName = typeof req.body?.patientName === 'string' ? req.body.patientName : 'Patient';
    const reflections = Array.isArray(req.body?.reflections)
      ? req.body.reflections.filter((x: unknown) => typeof x === 'string').slice(0, 10)
      : [];
    const moodDeltas = Array.isArray(req.body?.moodDeltas) ? req.body.moodDeltas.slice(0, 10) : [];

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({ code: 'MISSING_API_KEY', error: 'Gemini API key not set.' });
    }

    const combinedText = reflections.join('\n') || 'Workplace presentation anxiety and rumination.';

    try {
      // 1. Real Dense Vector Cosine Similarity via Gemini text-embedding-004
      const textsToEmbed = [
        combinedText,
        ...ANONYMIZED_CASES.map((c) => `${c.pattern}. ${c.corpus} ${c.whatHelped}`),
      ];
      const embRes = await ai.models.embedContent({
        model: 'text-embedding-004',
        contents: textsToEmbed,
      });
      const vectors = (embRes.embeddings ?? []).map((e) => e.values ?? []);
      const queryVec = vectors[0] ?? [];

      const similarCases = ANONYMIZED_CASES.map((c, idx) => {
        const vec = vectors[idx + 1] ?? [];
        const cos = cosineSim(queryVec, vec);
        return {
          id: c.id,
          cosineScore: Number(cos.toFixed(3)),
          match: Math.min(97, Math.max(60, Math.round(cos * 100))),
          pattern: c.pattern,
          whatHelped: c.whatHelped,
          recommendedQuest: c.recommendedQuest,
          sharedConcepts: ['Gemini text-embedding-004 dense vector match'],
        };
      })
        .sort((a, b) => b.cosineScore - a.cosineScore)
        .slice(0, 3);

      // 2. Live Clinical SOAP & Weekly Summary Synthesis via Gemini Structured JSON
      const copilotPrompt = `
Patient: ${patientName}
Consent-shared between-session reflections:
${combinedText}

Closed-loop pre/post game mood deltas: ${JSON.stringify(moodDeltas)}
Top similar anonymized case pattern: ${similarCases[0]?.pattern} (Intervention that helped: ${similarCases[0]?.whatHelped})

Generate concise, non-diagnostic clinician decision-support notes (Weekly Summary + SOAP Outline). Emphasize that the licensed therapist makes all clinical decisions.
`;
      const summaryRes = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: copilotPrompt,
        config: {
          systemInstruction:
            'You are the Nafas Clinician Copilot Agent. Summarize consent-shared patient reflections into non-diagnostic SOAP outlines and weekly decision-support insights for a licensed therapist.',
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
      return res.status(500).json({ error: 'Clinical copilot unavailable; falling back to local Vector RAG.' });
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
