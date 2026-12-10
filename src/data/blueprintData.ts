export interface BlueprintDeliverable {
  id: string;
  shortTitle: string;
  title: string;
  summary: string;
  sections: Array<{
    heading: string;
    body: string;
    items?: string[];
    codeBlock?: string;
  }>;
}

export const BLUEPRINT_DELIVERABLES: BlueprintDeliverable[] = [
  {
    id: 'concept',
    shortTitle: '1. Creative Concept',
    title: 'Deliverable 1 — Creative Concept & Platform Identity',
    summary:
      'AuraForge transforms everyday stories and expressed feelings into personalized interactive mini-game worlds—never stereotyping, never diagnosing, always keeping the player in charge.',
    sections: [
      {
        heading: 'Project Identity & Core Premise',
        body: 'AuraForge (“Your Story. Your Mood. Your World.”) is an AI-powered emotional gaming experience. Rather than offering a static catalog of unrelated games, players open a quiet studio canvas, share a few lines about their day by text or voice, and watch the AI refract their story into a bespoke hero persona, fictional narrative, and playable mini-game world.',
      },
      {
        heading: 'Unique Selling Proposition & Differentiators',
        body: 'Existing casual game portals rely on genre search; mood trackers stop at journaling. AuraForge bridges expression and interactive play.',
        items: [
          'Story-to-World Personalization: Generates a custom title, hero role, fictional companion or rival, palette tint, and 3 concrete playable missions tied to the player’s words.',
          'Transparent, Approximate Mood Reading: Presents emotional signals strictly as gentle approximations—never medical or psychological diagnoses—with one-click mood correction or full Skip Mood Check.',
          'Zero-Stereotype Recommendation Engine: Never infers game preferences from gender or demographics. Every player has unrestricted access to all 8 worlds (Action, Garden, Cat Café, Boutique, Space, Deep Sea, Boxing, Car Racing).',
          'Privacy-First Memory: Stories are stored locally with instant single-story deletion or full wipe, plus optional post-game feedback to refine future suggestions.',
        ],
      },
      {
        heading: 'Target Audience & Core User Journey',
        body: 'Designed for everyday adults, students, and casual-to-midcore players seeking a 3–10 minute imaginative reset between work, study, or life moments.',
        items: [
          'Step 1 · Real-Life Experience → User opens AuraForge after a stressful, frustrating, lonely, bored, or joyful moment.',
          'Step 2 · Emotional Expression → Types or speaks naturally (or skips directly to World Select).',
          'Step 3 · AI Mood & Interest Synthesis → Structured Gemini NLP extracts approximate emotional tone and stated interests.',
          'Step 4 · Transparent Recommendation → Explains why a world fits and offers 2 contrasting alternatives plus all 8 worlds.',
          'Step 5 · AI-Generated Game Framing → Injects custom title, hero, narrative intro, and missions into the chosen world engine.',
          'Step 6 · Interactive Play & Reflection → 60fps gameplay followed by rank summary, unlocks, and optional recommendation feedback.',
        ],
      },
    ],
  },
  {
    id: 'script',
    shortTitle: '2. Video Script',
    title: 'Deliverable 2 — 90-Second Cinematic Promotional Video Script',
    summary:
      'A unified cinematic launch film blending grounded human realism with luminous visual transitions and explicit live gameplay across all eight worlds—including Boxing and Car Racing.',
    sections: [
      {
        heading: 'Scene 1 — The Human Experience (0:00 – 0:14 · 14s)',
        body: 'CAMERA: Anamorphic 35mm slow dolly across four natural-light vignettes (overwhelmed student at desk lamps; creator closing a tense laptop; commuter watching neon rain on glass; someone curled up seeking warmth). LIGHTING: Documentary naturalism, cool shadows, soft practical lamps. MUSIC/SFX: Solo felt piano, soft room tone, muffled sigh.',
        items: [
          'VO: “What if your everyday experiences… could become something extraordinary?”',
          'ON-SCREEN TEXT (minimal, lower third): None—let the faces carry the emotion.',
          'TRANSITION: Match-cut from a finger touching a glowing phone/tablet screen into the AuraForge dark glass canvas.',
        ],
      },
      {
        heading: 'Scene 2 — The AI Listens (0:14 – 0:28 · 14s)',
        body: 'CAMERA: Intimate over-the-shoulder push-in as the user writes: “Someone treated me unfairly today and I am buzzing with frustration.” Soft amber waveform ribbons lift off the text into three translucent approximate mood notes and a personalized recommendation card: “Your Story: The Forgotten Hero.” MUSIC/SFX: Crystalline pulse joins the piano.',
        items: [
          'VO: “An intelligent experience that listens to your story, understands what you express, and creates a world tailored to you.”',
          'ON-SCREEN TEXT: Your Story · Approximate Mood · Tailored World',
          'TRANSITION: Camera plunges directly into the floating glass AuraForge Prism.',
        ],
      },
      {
        heading: 'Scene 3 — The Transformation (0:28 – 0:38 · 10s)',
        body: 'CAMERA: Seamless orbital crane spin through the glass prism. Lines of typed text fracture into glowing architectural stone, flower petals, starlight trails, ring ropes, and coastal highway asphalt. MUSIC/SFX: Swelling orchestral riser + resonant prism chord hit.',
        items: [
          'VO: “Your words shape the hero, the mission, and the horizon.”',
          'TRANSITION: Kinetic whip-pan straight into live gameplay.',
        ],
      },
      {
        heading: 'Scene 4 — The Eight Mini-Game Worlds (0:38 – 1:12 · 34s)',
        body: 'CAMERA: Fast, rhythmic match-cuts synced to actual interactive gameplay actions—zero static slides. Every world retains its distinct lighting and sound identity while sharing the subtle amber/prism HUD motif.',
        items: [
          '4A · Action World (0:38–0:42): Hero dashes across obsidian runes, unleashing a glowing amber crescent slash that shatters a telegraphing sentinel in 50ms hitstop.',
          '4B · Boxing Mini-Game — EXPLICIT SPOTLIGHT (0:42–0:47): Dramatic overhead tungsten spotlights in Iron Ring. Player slips right past a glowing red hook, triggering brief cinematic slow-motion, then answers with a crisp rising uppercut and gold sparks. SFX: Sharp ring bell + leather impact.',
          '4C · Car Racing — EXPLICIT SPOTLIGHT (0:47–0:52): Low tracking shot behind a sleek Cobalt GT drifting around a wet coastal night expressway curve. Player triggers Nitro Boost—twin cyan jets flare as the car blasts through a turquoise Speed Gate past two rival racers at 320 km/h. SFX: Turbo spool + kinetic wind rush.',
          '4D · Relaxing Garden (0:52–0:56): Tempo breathes out. Watering can ripples turn pastel lavender buds into golden-hour blooms as butterflies lift into sunbeams. SFX: Pentatonic harp arpeggio.',
          '4E · Cat Café (0:56–1:00): Cozy honey-oak café. Cursor pets calico Mochi—eyes curve into happy arcs, hearts rise, fairy lights flicker warm overhead. SFX: Soft purr + ceramic cup clink.',
          '4F · Virtual Style Boutique (1:00–1:04): Sleek runway snap cuts—jacket silhouettes and iridescent palettes swap in real time under editorial spotlights.',
          '4G · Space Exploration (1:04–1:08): Starship banks through a turquoise nebula, firing an expanding orbital scan wave around a ringed planet.',
          '4H · Deep-Sea Exploration (1:08–1:12): Bathysphere headlight sweeps a velvet trench; sonar ring illuminates translucent jellyfish and a sunken golden astrolabe. SFX: Resonant sonar ping.',
        ],
      },
      {
        heading: 'Scene 5 — The Personalized Experience (1:12 – 1:22 · 10s)',
        body: 'CAMERA: Clean split-screen pull-back showing two different players smiling in their real rooms—one finishing a thrilling Neon Horizon lap, the other lighting lanterns in Sunlit Sanctuary. Subtle UI overlay demonstrates clicking “Change World” and “Adjust Mood.”',
        items: [
          'VO: “Different stories. Different moments. Every world shaped by you—never assumed for you.”',
          'TRANSITION: Iris dissolve back to the calm twilight studio vista.',
        ],
      },
      {
        heading: 'Scene 6 — The Final Message (1:22 – 1:30 · 8s)',
        body: 'CAMERA: Slow symmetric pull-out over dark water as the AuraForge glass prism locks into the clean typographic title screen. MUSIC/SFX: Warm brass and strings resolve into a single pure chime.',
        items: [
          'VO: “Turn your feelings into experiences. AuraForge.”',
          'ON-SCREEN TAGLINE: Your Story. Your Mood. Your World.',
        ],
      },
    ],
  },
  {
    id: 'storyboard',
    shortTitle: '3. Storyboard',
    title: 'Deliverable 3 — Shot-by-Shot Visual Storyboard',
    summary:
      'Production-ready framing, lighting, character action, VFX, and transition notes for every scene and all eight mini-game worlds.',
    sections: [
      {
        heading: 'Shots 01–04 · Opening Realism & AI Listening',
        body: 'Establishes emotional authenticity before introducing technology.',
        items: [
          'Shot 01 (Wide-to-Tight Dolly): Student rubs eyes beside stacked textbooks; warm desk lamp key light (2700K), cool blue window fill. Cut on blink.',
          'Shot 02 (Medium Close-Up): Frustrated worker closes laptop lid firmly; shallow f/1.8 depth of field; dust motes catch amber sunset strip. Match-cut on hand movement.',
          'Shot 03 (Macro UI Focus): AuraForge Story Studio opens—clean obsidian glass, subtle amber waveform echoing spoken words, transparent “Approximate Indicators” strip. VFX: Delicate gold ink threads.',
          'Shot 04 (360° Orbital Transition): Typed sentence lifts into 3D space, enters the floating prism, and refracts into 8 distinct color corridors.',
        ],
      },
      {
        heading: 'Shots 05–12 · All Eight Interactive Gameplay Worlds',
        body: 'Every shot captures unmistakable player agency—movement, timing, and tangible world feedback.',
        items: [
          'Shot 05 · Action Citadel: Top-down 45° camera follows hero dashing through glowing ember runes; crescent blade VFX slices a sentinel; 55ms impact freeze. Whip-pan right into ring ropes.',
          'Shot 06 · Iron Ring Boxing: Low ringside tracking angle beneath volumetric tungsten beams; opponent’s right glove flashes gold windup telegraph; player slips left, camera drops to 40% speed as rising uppercut connects with crisp spark shower. Match-cut sparks into car headlights.',
          'Shot 07 · Neon Horizon Car Racing: Low chase-cam hugging rain-slicked highway asphalt; cobalt sports car drifts hard right around coastal bend, twin cyan nitro flames ignite as speedometer crosses 320 km/h through a turquoise speed gate. Light-streak wipe into golden sunlight.',
          'Shot 08 · Sunlit Sanctuary Garden: Gentle crane tilt across sunlit stone plots; water droplets ripple across soil as lavender and hydrangeas unfurl in soft pastel light; butterflies drift across lens. Soft focus dissolve into café window.',
          'Shot 09 · Whisker Hearth Cat Café: Warm eye-level dolly past honey-oak shelves; calico cat stretches as player strokes head, golden purr ring fills and string lights glow warm. Smooth wipe across boutique mirror.',
          'Shot 10 · Atelier Prism Boutique: Editorial portrait framing; crisp strobe cuts cycle draped silk cape, techwear bomber, and prism visor under shifting fuchsia/cyan studio spots. Light flare cut into starfield.',
          'Shot 11 · Astral Drift Space: Sweeping parallax starship bank past a turquoise ringed planet; circular blue radar scan pulse expands across planetary rings. Dive transition down into ocean water.',
          'Shot 12 · Abyssal Glow Deep Sea: Submersible amber spotlight slices deep cobalt water; teal sonar ring reveals glowing moon jellyfish and golden astrolabe on the seabed.',
        ],
      },
      {
        heading: 'Shots 13–14 · Human Joy & Final Lockup',
        body: 'Grounds the spectacle back in everyday delight and player control.',
        items: [
          'Shot 13 (Split Frame Pull-Back): Diverse players relaxing and smiling—demonstrating distinct personalized worlds without clichés.',
          'Shot 14 (Hero End Card): Floating glass prism over calm nocturnal water on right; crisp AuraForge wordmark + “Your Story. Your Mood. Your World.” over calm negative space on left.',
        ],
      },
    ],
  },
  {
    id: 'prompts',
    shortTitle: '4. AI Prompts',
    title: 'Deliverable 4 — Ready-to-Use AI Production Prompts',
    summary:
      'Copy-ready prompts for generating consistent environments, characters, personalized game stories, video shots, and AI UI visualizations.',
    sections: [
      {
        heading: 'Environment & Video Shot Prompts (Boxing, Racing & Worlds)',
        body: 'Engineered for unified cinematic color grading across Veo / Omni video generation and Imagen / Nano Banana concept frames.',
        codeBlock: `[HERO PRISM TRANSITION SHOT]
Cinematic 24fps anamorphic shot of a luminous cut-glass prism floating above calm dark water at twilight, refracting warm amber and soft teal light trails toward eight distant stylized miniature game worlds on the horizon, volumetric haze, Leica 35mm depth of field, no text.

[SCENARIO G — BOXING MINI-GAME GAMEPLAY SHOT]
Dynamic ringside tracking shot inside a stylized championship boxing arena, dramatic overhead warm tungsten spotlights slicing through light arena haze, crisp canvas ring with crimson and gold ropes, athletic stylized boxer slipping a telegraphed punch in brief cinematic slow motion and landing a clean non-graphic counter uppercut with crisp golden energy sparks.

[SCENARIO H — CAR RACING GAMEPLAY SHOT]
Low chase-camera high-speed tracking shot behind a sleek cobalt futuristic grand touring car drifting around a sweeping elevated coastal night expressway, rain-slicked asphalt reflecting warm amber street lamps and electric city skyline, twin cyan nitro exhaust jets igniting as the car slices through a glowing speed gate past rival racers, cinematic motion blur.

[SCENARIO B — RELAXING GARDEN SHOT]
Sun-drenched hillside botanical terrace at golden hour, pastel lavender beds and blooming hydrangeas along warm flagstone pathways, soft watering droplets catching sunbeams, gentle swallowtail butterflies rising into warm light, serene painterly 3D game aesthetic.`,
      },
      {
        heading: 'Personalized Story & World Framing Prompt (LLM Runtime)',
        body: 'Used live by AuraForge’s /api/analyze-story endpoint with strict JSON Schema output.',
        codeBlock: `System Role: You are the empathetic, non-clinical Narrative & Mood Director for AuraForge.
Input: { userStory, statedPreferences, optionalMoodOverride }
Rules:
1. Extract 1-3 approximate emotional indicators (never medical/clinical diagnoses).
2. Extract stated interests without ever inferring preferences from gender or demographics.
3. Recommend 1 primary world + 2 contrasting alternatives from: [action, garden, cat_cafe, boutique, space, deep_sea, boxing, racing].
4. Generate JSON containing: empathyResponse, recommendationReason, gameTitle, heroName, heroRole, worldSetting, openingNarrative, companionOrRival, and 3 actionable playable missions inspired by the user's words.`,
      },
      {
        heading: 'AI Interface Visualization & Character Prompts',
        body: 'For motion graphics designers and asset pipelines.',
        codeBlock: `[AI INTERFACE VISUALIZATION]
Minimalist dark obsidian glass interface floating in dark studio space, subtle golden acoustic waveform responding to a spoken personal story, clean unboxed typography displaying approximate mood tags and a glowing world preview card, zero clutter, Apple-keynote-grade industrial polish.

[CHARACTER SHEET — CITADEL HERO & CAT CAFÉ]
Stylized agile adventure protagonist wearing a midnight-blue flowing mantle and warm amber energy visor, clean painterly shapes, crisp readable silhouette for top-down action gameplay, neutral dark slate backdrop.

Cute expressive calico cat with warm cream, amber, and charcoal fur lounging on a knitted window cushion in afternoon sunlight, stylized 3D-inspired cozy game art, joyful curved-eye purr expression.`,
      },
    ],
  },
  {
    id: 'architecture',
    shortTitle: '5. Technical Architecture',
    title: 'Deliverable 5 — Modular Technical Architecture & MVP Realism',
    summary:
      'Pragmatic separation between real-time LLM narrative/parameter generation and deterministic 60fps playable game templates.',
    sections: [
      {
        heading: 'System Architecture & AI Processing Pipeline',
        body: 'AuraForge uses a decoupled client-server architecture where the server shields Gemini API keys and enforces strict JSON schemas, while the browser runs an isolated 60fps Canvas/React game shell.',
        codeBlock: `[Client SPA — React 19 + Tailwind + 60fps Canvas Worlds]
   ├── Game Shell (Title / Story Studio / 8 Worlds / Trailer / Blueprint)
   ├── Web Speech API (Optional spoken story capture) + Privacy Local Storage
   ├── Procedural Web Audio Synth (8 distinct world sound palettes)
   └── Isolated 60fps Canvas Loop (clamped dt, hitstop, particles, camera shake)
             │
             ▼  HTTPS POST /api/analyze-story & /api/personalize-world
[API Server — Node.js + Express + @google/genai]
   ├── Input Validation & Safety/Moderation Framing Layer
   ├── Gemini 4 Hydrogen (Structured JSON Schema + Low Latency Thinking)
   ├── Non-Stereotype World Router (Mood + Preferences + Contrast Alternatives)
   └── Dynamic Experience Generator (Title, Hero, Setting, Narrative, 3 Missions)`,
      },
      {
        heading: 'Game Engine Evaluation & MVP Choice',
        body: 'Selecting the right rendering stack determines whether 8 distinct genres load in under 1 second or stall behind gigabyte downloads.',
        items: [
          'HTML5 Canvas 2D + SVG Hybrid (CHOSEN FOR MVP — Live Here): Instant zero-download web load, rock-solid 60fps across all 8 distinct genres (pseudo-3D outrun racing, perspective boxing, top-down action, cozy garden/cat café), lightweight memory footprint, effortless injection of AI-generated titles/palettes/missions.',
          'Three.js / WebGL (Phase 2 Upgrade): Ideal for upgrading Space, Deep Sea, and Car Racing to full 3D shaders and camera orbits inside the same React web shell.',
          'Unity / Godot (Phase 3 Native/Desktop Expansion): Best when graduating to AAA physics, high-poly 3D rigged characters (Cat Café & Boxing), and mobile App Store binaries via WebAssembly or native builds.',
        ],
      },
      {
        heading: 'Realistic AI Distinction: Now vs. Future',
        body: 'We explicitly avoid claiming that an LLM compiles brand-new 3D game engines from scratch in 2 seconds.',
        items: [
          'IMPLEMENTED NOW (MVP): Real-time LLM mood interpretation, transparent recommendation explanation, dynamic narrative/hero/rival/mission generation, adaptive theme accent tinting, and 8 handcrafted configurable playable game templates.',
          'NEAR-TERM EVOLUTION (Phase 2): Runtime procedural level parameter tuning (enemy cadence, garden seed tables, runway briefs, rival speeds), Gemini TTS narration of the opening quest, and on-demand key-art generation.',
          'ADVANCED FUTURE R&D (Phase 3): Generative interactive world models (e.g., Genie-class real-time video world simulation) and AI-authored custom physics/puzzle scripts in sandboxed runtimes.',
        ],
      },
      {
        heading: 'Data Model & API Design',
        body: 'Minimal-collection schema prioritizing user deletion rights.',
        codeBlock: `POST /api/analyze-story      { story, preferences[], moodOverride? } -> StoryAnalysisResult
POST /api/personalize-world  { worldId, story, moodLabel }           -> PersonalizedExperience
GET  /api/health             -> { ok, aiReady }

Local/DB Entities (Optional Cloud Sync in Phase 2):
- UserProfile:      { id, displayName, preferredGenres[], accessibilitySettings }
- StorySession:     { id, snippet, approximateMoods[], chosenWorldId, feedback, deletable: true }
- WorldProgression: { worldId, bestScore, plays, unlockedCosmetics[] }`,
      },
    ],
  },
  {
    id: 'roadmap',
    shortTitle: '6. Development Plan',
    title: 'Deliverable 6 — Phased Development Plan',
    summary:
      'Concrete engineering roadmap from working MVP (live in this app) through multi-device cloud accounts and rich 3D visual upgrades.',
    sections: [
      {
        heading: 'Phase 1 · Interactive Web MVP (Completed Here · Complexity: Medium)',
        body: 'Priority P0 — Prove the full emotional story-to-playable-world loop end-to-end.',
        items: [
          'Express + Gemini 4 Hydrogen structured story analysis & world personalization endpoints.',
          'All 8 playable mini-game worlds (Action, Garden, Cat Café, Boutique, Space, Deep Sea, Boxing, Car Racing) with 60fps loops & Web Audio SFX.',
          'Privacy-first local story memory with instant deletion, mood override, Skip Mood Check, and post-game feedback.',
        ],
      },
      {
        heading: 'Phase 2 · Voice, Narration & Cloud Profiles (Weeks 4–8 · Complexity: Medium-High)',
        body: 'Priority P1 — Deepen immersion and cross-device continuity.',
        items: [
          'Optional user accounts (Firebase Auth + Firestore) with explicit opt-in consent and zero-retention ephemeral story mode.',
          'Gemini TTS opening quest narration with world-matched voice personas & ambient adaptive music stems.',
          'Expanded unlockable cosmetics, leaderless personal milestones, and accessibility presets (reduced motion, high contrast, remappable keys).',
        ],
      },
      {
        heading: 'Phase 3 · 3D Upgraded Worlds & Dynamic Level Tuning (Months 3–5 · Complexity: High)',
        body: 'Priority P2 — Elevate signature worlds to stylized WebGL / Three.js.',
        items: [
          '3D Three.js upgrades for Iron Ring Boxing, Neon Horizon Racing, and Astral Drift Space.',
          'AI parameter mapper adjusting enemy patterns, weather/lighting presets, and styling briefs directly from story themes.',
          'Safety red-teaming, bias auditing across demographic-neutral prompts, and crisis-resource gentle handoff verification.',
        ],
      },
    ],
  },
  {
    id: 'production',
    shortTitle: '7. Production Package',
    title: 'Deliverable 7 — Final Promotional Production Package & Ethics Charter',
    summary:
      'End-to-end video assembly workflow, tool stack, visual consistency lock, and Responsible AI compliance checklist.',
    sections: [
      {
        heading: 'Tool Pipeline for Final 90-Second Video Assembly',
        body: 'Combine live gameplay capture from this working AuraForge build with bespoke cinematic live-action and transition shots.',
        items: [
          'Live Gameplay Capture (Scenes 2 & 4): Record 60fps 1440p captures directly inside AuraForge (Action Citadel, Iron Ring Boxing slow-motion counter, Neon Horizon Nitro Drift, Garden, Cat Café, Boutique, Space, Deep Sea) using OBS Studio.',
          'Human Vignettes & Prism Transitions (Scenes 1, 3, 5, 6): Generate cohesive anamorphic shots with Veo / Gemini Omni Flash using locked seed lighting descriptors (“35mm anamorphic, twilight obsidian & warm amber tungsten rim”).',
          'Voice-Over & Adaptive Score: Generate warm studio VO via Gemini Flash TTS / ElevenLabs; layer bespoke genre stems (piano, boxing bell/thud, synthwave engine, harp, sonar) in DaVinci Resolve Fairlight or Ableton.',
          'Color & Typography Consistency: Apply a unified Rec.709 film LUT across live-action and UI inserts; lock Bricolage Grotesque display titles + clean unboxed metadata labels.',
        ],
      },
      {
        heading: 'Responsible AI, Privacy & Anti-Stereotyping Sign-Off',
        body: 'Non-negotiable safeguards enforced across both the promotional message and live software.',
        items: [
          'Informed Consent & Data Minimization: Stories stay local by default and can be deleted individually or wiped completely in one click.',
          'Non-Diagnostic Language: Mood analysis is always framed as an approximate reflection of expressed words—never therapy or clinical advice.',
          'Zero Gender or Demographic Stereotyping: All 8 worlds are offered equally to every user; recommendations follow expressed feelings and stated preferences only.',
          'User Agency Always Wins: Players can adjust the detected mood, skip mood analysis completely, or switch to any of the 8 worlds at any moment.',
        ],
      },
    ],
  },
];
