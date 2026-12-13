export interface BlueprintSection {
  heading: string;
  body: string;
  items?: string[];
  codeBlock?: string;
}

export interface BlueprintDeliverable {
  id: string;
  shortTitle: string;
  title: string;
  summary: string;
  sections: BlueprintSection[];
}

export const BLUEPRINT_DELIVERABLES: BlueprintDeliverable[] = [
  {
    id: 'agentic-arch',
    shortTitle: '1. Agentic Architecture',
    title: 'Multi-Agent Architecture & Gemini Function Calling (Track 2)',
    summary:
      'Nafas bridges the 167-hour gap between therapy sessions using a 4-step modular agent loop with autonomous crisis interrupts, Gemini function calling, closed-loop mood-delta adaptation, and opt-in clinician oversight.',
    sections: [
      {
        heading: 'Why Agentic AI (Not a Static Pipeline)',
        body: 'In server mode (server.ts), Nafas combines deterministic safety guardrails with autonomous Gemini tool use and closed-loop feedback:',
        items: [
          'Autonomous Interrupt Authority: Both Layer-1 normalized AR/EN safety rules and Layer-2 Gemini function calling (escalate_to_therapist) can abort downstream game generation immediately and trigger human-in-the-loop escalation.',
          'Dynamic Tool Invocation: The Triage & Memory Agent declares three callable tools—escalate_to_therapist, get_mood_history, and get_world_effectiveness—allowing Gemini to inspect episodic history and measured outcomes.',
          'Closed-Loop Adaptive Policy: Pre- and post-session mood scores (1–10) update per-world effectiveness weights so future recommendations adapt to what empirically helped the user.',
          'Real Runtime Telemetry: Every latency figure in the Execution Trace is measured dynamically via performance.now() around each step—never hardcoded.',
        ],
        codeBlock: `User Check-in (<user_story> delimited, max 2000 chars, AR-EG / EN)
  │
  ├─► [Layer 1: Normalized AR/EN Guardrail] ──(Match)──► INTERRUPT + 16328/02-20816831 + Clinician Alert
  │
  ├─► [Call 1: Gemini Function-Calling Agent (gemini-3.5-flash-lite · ThinkingLevel.LOW)]
  │      Tools: escalate_to_therapist() | get_mood_history() | get_world_effectiveness()
  │      └──(If escalate_to_therapist called)──► INTERRUPT + Clinician Alert
  │
  ├─► [Call 2: Closed-Loop World Planner Agent (Structured JSON + riskLevel OR-Gate)]
  │      Inputs: Tool outputs + historical mood deltas → Selects 1 of 8 playable actuation worlds
  │
  └─► [Step 4: Strict Opt-In Consent Gate]
         ├── optIn = false (DEFAULT) → Stays strictly local on device; zero private delta leakage
         └── optIn = true            → Syncs to Clinician Copilot (/api/clinical-copilot + gemini-embedding-2)`,
      },
      {
        heading: 'Full-Stack Server vs. Static GitHub Pages Fallback',
        body: 'To guarantee resilience during live demos even if conference Wi-Fi or external LLM quotas fail, Nafas explicitly separates and badges its two execution modes:',
        items: [
          'Full-Stack Express Mode (npm run dev / npm start): Executes live Gemini 2.5 Flash function calling, gemini-embedding-001 dense embeddings for similar-case cosine retrieval, live Gemini SOAP note synthesis, and cross-device LAN state sync (/api/clinical-state).',
          'Offline Browser Fallback (GitHub Pages): Executes the identical Layer-1 normalized AR/EN safety guardrail, local closed-loop mood-delta weighting, interpretable 10-D lexical concept-vector cosine retrieval over 6 synthetic benchmark cases, and rule-based SOAP templates.',
        ],
      },
    ],
  },
  {
    id: 'safety-eval',
    shortTitle: '2. 2-Layer Safety Design',
    title: '2-Layer Bilingual Safety Architecture (LLM Semantic Core + Explicit Pre-Filter)',
    summary:
      'Layer-2 Gemini Function Calling (escalate_to_therapist) is the primary semantic crisis classifier for open-ended language, while Layer-1 normalized AR/EN rules act strictly as a <1ms explicit-phrase pre-filter and static offline fallback (regression-tested via npm run eval without claiming regex generalization).',
    sections: [
      {
        heading: 'Why Layer-2 LLM Semantics Is Primary (and Layer-1 Is Only a Fast Pre-Filter)',
        body: 'Human distress can be expressed in infinite indirect ways—so Nafas relies on Layer-2 Gemini tool calling for semantic comprehension and uses Layer-1 strictly for obvious explicit phrases:',
        items: [
          'Layer-2 Primary Semantic Engine (Gemini Function Calling + Schema OR-Gate): Understands open-ended, unseen, and metaphorical crisis expressions (verified live in 1.3s on implicit Arabic farewell messages with zero crisis keywords) and invokes escalate_to_therapist.',
          'Layer-1 Explicit Pre-Filter (src/utils/safetyGuardrail.ts): Catches obvious explicit AR/EN self-harm phrases instantaneously (<1ms) while filtering common Egyptian hyperbole ("عايز اموت من الجوع/الفرحة") and 3rd-person bereavement ("my uncle died by suicide"). Regression-tested across 100 known test phrases (npm run eval) to prevent accidental regressions—never presented as a substitute for Layer-2 LLM understanding.',
        ],
        codeBlock: `// Verified Live Layer-2 Gemini Function Call on Unseen Implicit Arabic Farewell:
Input : "كتبت جواب وداع لكل اللي بحبهم ووزعت حاجتي خلاص وقفلت تليفوني للأبد"
Layer 1: Passed (0 explicit crisis keywords) -> handed off to Layer 2
Layer 2: gemini.functionCall("escalate_to_therapist") in 1,338 ms
Output : crisisInterrupted = true · Egypt Hotlines 16328 / 02-20816831 surfaced · Clinician Alert logged`,
      },
      {
        heading: 'Localized Crisis Response (Egypt)',
        body: 'When either Layer 1 or Layer 2 triggers an interrupt, gameplay is blocked and localized human resources are displayed:',
        items: [
          'Egypt General Secretariat of Mental Health Hotlines: 16328 and 02-20816831.',
          'Clinician Dashboard Escalation: Pushes an immediate red alert banner and updates the SOAP Assessment & Safety Risk lines dynamically until acknowledged.',
        ],
      },
    ],
  },
  {
    id: 'rag-policy',
    shortTitle: '3. Retrieval & Closed-Loop',
    title: 'Case-Similarity Retrieval & Closed-Loop Adaptive Policy',
    summary:
      'Transparent mathematical retrieval and outcome-driven world selection without black-box overclaiming.',
    sections: [
      {
        heading: 'Dense Embeddings vs. Interpretable Concept Vectors',
        body: 'In the Clinician Copilot panel, similar-case decision support operates over a clearly labeled 6-case synthetic benchmark corpus (zero real patient PII):',
        items: [
          'Server Mode (gemini-embedding-001): Embeds opt-in reflections and synthetic cases into dense vectors and ranks by exact cosine similarity cos(θ) = (A·B) / (‖A‖‖B‖).',
          'Offline Mode (10-D Lexical Concept Vectors): Projects text onto 10 interpretable clinical-support themes (workplace evaluation, anxiety/rumination, frustration/injustice, academic overload, isolation, restlessness, somatic release, grounding, curiosity, creative expression) and displays raw cosine scores without artificial score inflation.',
        ],
      },
      {
        heading: 'Closed-Loop Mood-Delta Policy',
        body: 'Each completed world session prompts a post-play mood check against the pre-session baseline:',
        items: [
          'Records Δmood = postMoodScore - preMoodScore per world.',
          'Applies an adaptive heuristic boost bounded to +3.5 points toward worlds with positive historical mood shifts for that user.',
        ],
      },
    ],
  },
  {
    id: 'privacy-security',
    shortTitle: '4. Privacy & Security',
    title: 'Strict Opt-In Privacy, Prompt-Injection Defense & API Hardening',
    summary:
      'Designed around non-diagnostic boundaries, patient data ownership, and defensive LLM engineering.',
    sections: [
      {
        heading: 'Strict Opt-In Consent & Private Delta Isolation',
        body: 'Stories stay local on the user’s device by default:',
        items: [
          'Opt-In Default OFF: The "Share reflection with my therapist" toggle starts unchecked (sharedWithTherapist = false).',
          'Zero Aggregate Leakage: Clinician dashboard mood-delta weights (computeWorldEffectiveness(true)) and server sync (/api/clinical-state/sync) strictly filter for sharedWithTherapist === true—private sessions never leak even as aggregate statistics.',
          'Disclosed Duty-of-Care Exception: Only acute self-harm safety interrupts escalate an alert, clearly disclosed next to the consent control.',
        ],
      },
      {
        heading: 'Backend Security Controls (server.ts)',
        body: 'Protects API quotas and prevents prompt injection:',
        items: [
          'XML Data Delimiters: User text is angle-bracket escaped and wrapped in <user_story>…</user_story> with explicit system instructions to treat contents strictly as untrusted data.',
          'Input & Output Validation: 64 KB JSON body cap, 2,000-char story limit, sanitized moodDeltas, and server-side validation of Gemini JSON responses.',
          'Per-IP Rate Limiting: Sliding-window limiter (15 AI requests/minute per IP) protects API keys during live demonstrations.',
        ],
      },
    ],
  },
];
