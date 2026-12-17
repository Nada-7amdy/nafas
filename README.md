# Nafas (نَفَس) — Agentic Between-Session Support Platform

> **“Between-session support that feels like play.”**  
> Built by **Team Technova Girls** (Arab Open University — Egypt) for **AI Summit 2026 Hackathon** · **Track 2: Agentic AI & Autonomous Intelligent Systems**.  
> **Live Full-Stack Cloud Demo (Render + Live Gemini API):** [https://nafas-agentic-support.onrender.com](https://nafas-agentic-support.onrender.com)  
> **GitHub Pages Mirror (Connected to Render API + Offline Fallback):** [https://nada-7amdy.github.io/nafas/](https://nada-7amdy.github.io/nafas/)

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

**Nafas** implements a **4-Step Modular Agent Pipeline** where interactive mini-game worlds serve as **Behavioral Actuation Tools** under licensed clinician oversight. All per-agent execution times in the UI trace are measured dynamically at runtime via `performance.now()` (never hardcoded):

1. **Agent 1 — 2-Layer Bilingual Safety Architecture (`server.ts` + `src/utils/safetyGuardrail.ts`):**  
   - **Layer 2 Primary Semantic Classifier (Live Server):** Gemini function calling (`escalate_to_therapist`) + schema `riskLevel` OR-gate provides true semantic comprehension of unseen, indirect, and metaphorical crisis expressions (verified live in ~1.3s on implicit Arabic farewell notes containing zero crisis keywords).
   - **Layer 1 Explicit-Phrase Pre-Filter:** Normalized Egyptian Arabic & English rule pre-filter catches obvious explicit self-harm phrases in `<1ms` while filtering common Egyptian hyperbole (`"عايز اموت من الجوع/الفرحة"`) and 3rd-person bereavement (`"my uncle died by suicide"`). Regression-tested via `npm run eval` (100 regression phrases) without claiming open-ended linguistic generalization from regexes.
   - **Honest scope:** the regression set includes phrases from earlier reviews, so its pass rate is regression coverage, not a held-out generalization score. If the server or Gemini is unreachable, the app does **not** silently pass the user through on Layer 1 alone: it labels the check as degraded in the agent trace and shows Egyptian crisis hotlines (16328).
   - **Clinician data access:** `/api/clinical-state` requires `CLINICAL_API_TOKEN` (fails closed in production). Patient devices are write-only via `/api/patient/share`; the clinician types the token into the dashboard (kept in `sessionStorage`, never in the client bundle).
   - Upon crisis detection, halts gameplay, displays Egypt Mental Health Hotlines (`16328` / `02-20816831`), and records an append-only priority alert on the Clinician Dashboard.
2. **Agent 2 — Autonomous Tool & Episodic Memory Agent (`get_mood_history`, `get_world_effectiveness`):**  
   Invokes Gemini function calling on the server to inspect prior session history and measured pre/post mood shifts.
3. **Agent 3 — Closed-Loop World Planner Agent (`agent3` / `runInterventionPlannerStep`):**  
   Combines affective cues with **closed-loop adaptive policy weights** (from measured pre/post-play mood deltas) to select 1 of **8 touch- & keyboard-playable worlds** and generate 3 custom missions in the user's language (Arabic or English).
4. **Agent 4 — Strict Opt-In Consent Gate & Clinician Copilot (`/api/clinical-copilot` & `src/utils/vectorRag.ts`):**  
   - **Strict Opt-In Privacy:** Sharing is **OFF by default** (`sharedWithTherapist = false`). Private sessions never leak into clinician feeds or aggregate mood-delta tables.
   - **Full-Stack Server Mode:** Uses **Google Gemini `gemini-embedding-2`** (3072-D dense embeddings) + exact Cosine Similarity ($\cos \theta = \frac{A \cdot B}{\|A\|\|B\|}$) over a 6-case synthetic benchmark corpus, live Gemini (`gemini-3.5-flash-lite`) SOAP Note synthesis (reflecting active/resolved safety alerts), `<user_story>` prompt-injection delimiters, and per-IP rate limiting.
   - **Static GitHub Pages Mode:** Transparently switches to a deterministic clinical template + 10-D interpretable lexical concept-vector Cosine Similarity and browser `localStorage`.

```text
Patient Check-in (Text/Voice + Baseline Mood 1–10)
   │
   ▼
[Agent 1: Safety Guardrail] ──(Crisis Detected)──► AUTONOMOUS INTERRUPT + Helpline + Doctor Red Alert
   │ (Cleared)
   ▼
[Agent 2: Affective & Episodic Memory] ◄─── Closed-Loop Post-Game Mood Delta (Heuristic Weights)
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
