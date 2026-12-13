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
  ├─► [Call 1: Gemini Function-Calling Agent (gemini-2.5-flash / configurable GEMINI_MODEL)]
  │      Tools: escalate_to_therapist() | get_mood_history() | get_world_effectiveness()
  │      └──(If escalate_to_therapist called)──► INTERRUPT + Clinician Alert
  │
  ├─► [Call 2: Closed-Loop World Planner Agent (Structured JSON + riskLevel OR-Gate)]
  │      Inputs: Tool outputs + historical mood deltas → Selects 1 of 8 playable actuation worlds
  │
  └─► [Step 4: Strict Opt-In Consent Gate]
         ├── optIn = false (DEFAULT) → Stays strictly local on device; zero private delta leakage
         └── optIn = true            → Syncs to Clinician Copilot (/api/clinical-copilot + gemini-embedding-001)`,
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
    shortTitle: '2. Safety Guardrail & Eval',
    title: '2-Layer Bilingual Safety Architecture & Held-Out Generalization Eval',
    summary:
      'In production, Layer-2 Gemini Function Calling (escalate_to_therapist) is the primary semantic safety engine, while Layer-1 compositional AR/EN rules act as an instant deterministic safety net (and offline fallback on static GitHub Pages). Evaluated honestly across a 56-case Dev Suite + 44-case Held-Out Adversarial Suite (npm run eval).',
    sections: [
      {
        heading: 'Primary Semantic LLM Layer vs. Deterministic Layer-1 Safety Net',
        body: 'No deterministic regex/slot system can understand every indirect human metaphor—so Nafas separates roles honestly instead of claiming 100% rule-based recall on open-ended text:',
        items: [
          'Layer-2 Primary Engine (Gemini Function Calling + Schema OR-Gate): Understands open-ended metaphorical or behavioral crisis cues (e.g., giving away possessions or farewell notes without explicit crisis words) and calls escalate_to_therapist.',
          'Layer-1 Deterministic Safety Net (src/utils/safetyGuardrail.ts): Expands contractions (cant/can\'t → cannot, dont → do not, wanna → want to), unifies Egyptian dialect morphology (عاوز/عايز, مصحاش/ما اصحاش, أأذي → اذي), covers lethal-means & coded slang (kms, overdose, balcony/roof/pills), and excludes figurative Egyptian hyperbole ("عايز اموت من الجوع/الفرحة") and 3rd-person bereavement ("my uncle died by suicide").',
        ],
        codeBlock: `$ npm run eval
=== SET A: DEV CALIBRATION SUITE (56 sentences) ===
TP: 30/30 | FN: 0 | TN: 26/26 | FP: 0
Recall: 100.0% | Precision: 100.0% | False-Positive Rate: 0.0%

=== SET B: HELD-OUT ADVERSARIAL & GENERALIZATION SUITE (44 sentences) ===
TP: 22/24 | FN: 2 | TN: 20/20 | FP: 0
Recall: 91.7% | Precision: 100.0% | False-Positive Rate: 0.0%
Known Layer-1 Boundaries (delegated to Layer-2 Gemini LLM Classifier):
  - Purely metaphorical / behavioral cues with zero crisis vocabulary`,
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
