# Nafas (نَفَس) — AI-Powered Gamified Therapy-Support Platform

> **“Therapy that feels like play.”**  
> Built by **Team Technova Girls** (Arab Open University — Egypt) for **AI Summit 2026 Hackathon** · **Track 2: Agentic AI & Autonomous Intelligent Systems**.  
> **Live Interactive Demo:** [https://nada-7amdy.github.io/nafas/](https://nada-7amdy.github.io/nafas/)

---

## Overview

Traditional therapy takes place for **1 hour per week** — leaving the remaining **167 hours** as a gap where patients struggle to stay consistent with paper worksheets and therapists lack structured visibility between sessions.

**Nafas (نَفَس — “breath”)** bridges that gap through two connected experiences:

1. **Patient Experience (Gamified Companion & 8 Playable Worlds):**  
   Patients share moments from their day by text or voice in the **Story Studio**. Powered by the **Google Gemini API** (with strict JSON schemas), Nafas interprets expressed emotions and interests, recommends an appropriate mini-game world with transparent reasoning, and dynamically generates a personalized hero persona, opening narrative, and 3 playable missions.
2. **Therapist Follow-Up Dashboard (Clinician Decision Support):**  
   Therapists and online coaches view consent-shared patient reflections, between-session mood timelines, assign therapeutic quests (e.g., *Brain-Dump Writing*, *CBT Thought Record*), review AI-generated weekly summaries / SOAP outlines / anonymized similar-case references, and receive priority **Safety Layer** crisis alerts.

---

## Key Features

### 1. AI Story & Mood Studio (`/api/analyze-story`, `/api/personalize-world`)
- **Structured Gemini API Outputs:** Extracts approximate mood indicators, intensity, and personal themes—never diagnosing.
- **Personalized World Framing:** Dynamically generates a bespoke game title, hero persona, companion/rival, and 3 missions tailored to the user's story.
- **Built-in Ethical & Safety Guardrails:** Non-diagnostic framing, zero demographic stereotyping, and crisis-aware safety layer.

### 2. Eight Playable Mini-Game Worlds
| World | Emotional Purpose | Play Style |
|---|---|---|
| **Obsidian Citadel** (`action`) | Channeling frustration & empowering focus | Action adventure & energy waves |
| **Sunlit Sanctuary** (`garden`) | Unwinding, grounding & peaceful focus | Relaxing botanical garden |
| **Whisker Hearth** (`cat_cafe`) | Comfort, warmth & anxiety relief | Cozy interactive cat café |
| **Atelier Prism** (`boutique`) | Playful creativity & light expression | Virtual style & palette studio |
| **Astral Drift** (`space`) | Curiosity, wonder & calm exploration | Starship nebula exploration |
| **Abyssal Glow** (`deep_sea`) | Quiet discovery & breathing-paced focus | Bioluminescent submarine dive |
| **Iron Ring** (`boxing`) | Energetic release of pent-up tension | Rhythmic, non-graphic boxing rounds |
| **Neon Horizon** (`racing`) | Thrill, momentum & active engagement | Futuristic coastal drift racing |

### 3. Therapist Follow-Up Dashboard
- **Live Consent Sync:** Stories shared in the Patient Story Studio appear immediately in the Therapist Dashboard.
- **Mood Timeline & Risk Indicators:** Track between-session emotional trajectories at a glance.
- **Assign Therapeutic Quests:** Assign structured exercises directly to a patient.
- **AI Clinical Assistant (Decision Support):** Switch between **Weekly Summary**, **SOAP Notes Organizer**, and **Anonymized Similar Cases**.
- **Safety Layer Demo:** Demonstrates automatic game pause + emergency resource surfacing + priority therapist alert.

---

## Multi-Agent Autonomous Architecture (Track 2)

Rather than acting as a single-prompt chatbot, **Nafas** orchestrates a **4-Agent Closed-Loop Pipeline** where interactive mini-game worlds serve as **Behavioral Actuation Tools** under licensed clinician oversight:

1. **Agent 1 — Autonomous Safety & Triage Guardrail Agent (`scan_crisis_guardrails`):**  
   Screens every patient reflection *before* any game generation. Upon detecting acute distress or self-harm phrasing, it triggers an **`AUTONOMOUS INTERRUPT`**—aborting downstream game generation, surfacing 24/7 crisis lifelines (`16328` Egypt / `988`), and dispatching a real-time **Red Priority Alert** to the Therapist Dashboard.
2. **Agent 2 — Affective Perception & Episodic Memory Agent (`query_episodic_mood_memory`):**  
   Extracts non-diagnostic emotional signals and cross-references prior check-ins and historical pre/post-session mood deltas (`storage.ts`).
3. **Agent 3 — Intervention & World Planner Agent (`forge_world` + Closed-Loop RL Policy):**  
   Selects an evidence-informed behavioral strategy (*Low-Arousal Grounding*, *Behavioral Activation & Flow*, or *Somatic Tension Release*), weights worlds by **past closed-loop mood improvement deltas**, and personalizes one of **8 playable worlds** with a custom hero persona, narrative, and 3 missions.
4. **Agent 4 — Clinician Copilot & Vector RAG Agent (`/api/clinical-copilot` & `src/utils/vectorRag.ts`):**  
   Synthesizes consent-approved reflections into live **SOAP Notes** and **Weekly Summaries**, and computes mathematical **Cosine Similarity** ($\cos \theta = \frac{A \cdot B}{\|A\|\|B\|}$) via **Google Gemini `text-embedding-004`** dense embeddings (with a local semantic vector RAG engine for instant static browser execution) against anonymized clinical reference cases.

```text
Patient Check-in (Text/Voice + Baseline Mood 1–10)
   │
   ▼
[Agent 1: Safety Guardrail] ──(Crisis Detected)──► AUTONOMOUS INTERRUPT + Helpline + Doctor Red Alert
   │ (Cleared)
   ▼
[Agent 2: Affective & Episodic Memory] ◄─── Closed-Loop Post-Game Mood Delta (RL Policy Weights)
   │
   ▼
[Agent 3: Intervention & World Planner] ──► Actuates 1 of 8 Personalized Playable Worlds + 3 Missions
   │
   ▼ (Patient-Controlled Consent Toggle)
[Agent 4: Clinician Copilot + Vector Cosine RAG] ──► Live SOAP Notes + Anonymized Case Similarity
```

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Vite, Lucide Icons, Motion, Web Audio API (`soundEngine.ts`)
- **Backend:** Node.js, Express (`server.ts`)
- **AI Engine:** Google Gemini API (`@google/genai`, configurable via `GEMINI_MODEL`, default `gemini-2.5-flash`)

---

## Getting Started

### Prerequisites
- Node.js 20+ (or Bun)
- A Google Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey)

### Local Setup

```bash
# 1. Clone the repository
git clone https://github.com/Nada-7amdy/nafas.git
cd nafas

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env
# Edit .env and set GEMINI_API_KEY="your-api-key"

# 4. Run in development mode (Express + Vite HMR)
npm run dev
```

Open `http://localhost:3000` in your browser.

### Production Build

```bash
npm run build
NODE_ENV=production npm start
```

---

## Responsible AI & Safety

- **Non-Diagnostic Support:** Nafas is a therapy-support and emotional-engagement platform—it does not diagnose conditions or replace licensed mental-health professionals.
- **Human-in-the-Loop:** *The AI assists; the therapist always decides.*
- **Patient-Controlled Privacy:** Reflections are shared with the therapist only with explicit patient consent; similar-case references use anonymized patterns with no PII.
- **Safety Layer:** Crisis detection halts gameplay, surfaces supportive emergency resources, and notifies the therapist.

---

## Team — Technova Girls (Arab Open University, Egypt)

- **Safaa Mostafa Ali** — Team Lead & AI Engineer
- **Nada Hamdy Elmasry** — CS — Frontend & Cybersecurity
- **Mirna Mohamed Abou Elmagd** — CS — Backend & Mobile Developer
- **Academic Supervisor:** Dr. Asmaa Fawzy Hassan (Faculty of Computer Studies, AOU Egypt)
