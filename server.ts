import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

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
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are the creative AI Narrative & Mood Director for AuraForge, an interactive emotional gaming platform. You listen with warmth, transparency, and imagination, transforming everyday experiences into safe, personalized fictional mini-game worlds.',
          responseMimeType: 'application/json',
          responseSchema: ANALYSIS_SCHEMA,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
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

      return res.json({
        ...parsed,
        recommendedWorldId,
        alternativeWorldIds: alternatives.slice(0, 2),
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
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are the AuraForge World Designer. Craft concise, evocative, personalized game framing and 3 playable missions tailored to the chosen mini-game world.',
          responseMimeType: 'application/json',
          responseSchema: PERSONALIZE_WORLD_SCHEMA,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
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
    console.log(`AuraForge server running on http://0.0.0.0:${PORT}`);
  });
}

createServer();
