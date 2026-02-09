# Promptly Trainer — Implementation Plan

## What This Is

A gamified web app where users practice and improve their prompt engineering skills through scored exercises. Companion product to the Promptly Cursor extension and landing page at promptly.app.

The core loop: user picks a difficulty → plays a 5-exercise set → writes prompts for real-world scenarios → gets scored per exercise → at the end, sees final score + all enhanced prompts revealed.

---

## Stack & Architecture

### Frontend
- **Vite + React + TypeScript**
- **Tailwind CSS** for styling
- **React Context + useReducer** for state (no Redux — overkill for this)
- **Framer Motion** for animations (score reveals, transitions, confetti)
- **localStorage** for persistence (progress, scores, streaks, achievements, settings)

### Backend (minimal)
- **Vercel Serverless Functions** (`/api/` directory) — only purpose is proxying LLM calls to keep API keys server-side
- No database. All user state lives in localStorage with a versioned schema for future migrations

### AI Scoring
- **Primary**: Groq API (llama-3.1-8b-instant) — free tier, sub-1s responses, structured JSON output
- **Fallback**: Anthropic API — user can optionally provide their own API key in settings
- Scoring endpoint: `/api/score` — receives user prompt + exercise context, returns CICS scores + feedback as JSON
- Use `response_format: { type: "json_object" }` with Groq, `temperature: 0.2` for consistency

### Social Sharing
- **Vercel OG** (@vercel/og / Satori) for dynamic Open Graph image generation at `/api/og`
- **Clipboard API** for one-tap emoji grid sharing (Wordle-style)

### Deployment
- **Vercel** with GitHub auto-deploy
- Environment variables for API keys (`GROQ_API_KEY`, `ANTHROPIC_API_KEY`) — never prefixed with `VITE_`

---

## Design System — Match Existing Promptly Branding

The app must feel like part of the Promptly family. Pull from the landing page's design tokens:

- **Dark theme**: `--bg: #0a0a0a`, `--bg-card: #141414`, `--bg-card-alt: #1a1a1a`
- **Text**: `--text-primary: #f5f5f5`, `--text-secondary: #a0a0a0`, `--text-muted: #666666`
- **Accent**: `--accent: #3b82f6` (blue), `--green: #22c55e`, `--orange: #f59e0b`, `--red: #ef4444`
- **Fonts**: `Outfit` (display/headings), `DM Sans` (body), `JetBrains Mono` (code/scores)
- **Style**: Clean, minimal, serious-game aesthetic. Not playful/cartoonish. Think terminal meets game UI

Add game-specific additions:
- Score colors: green (85+), orange (60-84), red (<60)
- Subtle glow effects on score animations
- Progress bars with smooth transitions
- Card-based layout for exercises

---

## App Structure & Routes

```
/                → Home / Dashboard (streak, stats, start a set)
/play            → Exercise set flow (5-exercise sequence)
/play/results    → End-of-set results with enhanced prompt reveals
/achievements    → Badge gallery and progress
/settings        → API key config, framework preferences
/leaderboard     → Weekly league (future — can stub out)
```

---

## Core Game Flow

### 1. Home / Dashboard
- Greeting with streak count and streak flame animation
- "Daily Challenge" card (same set for everyone each day — enables shared conversation)
- "Practice" card (pick your own difficulty + framework)
- Quick stats: total sets completed, average score, current rank/level
- Link back to promptly.app landing page

### 2. Pre-Set Configuration
- **Difficulty selection** with three tiers:
  - 🟢 **Autocomplete** (Easy) — straightforward scenarios, generous scoring
  - 🟡 **Copilot** (Medium) — realistic workplace scenarios, standard scoring
  - 🔴 **Hallucination Mode** (Hard) — complex multi-requirement scenarios, strict scoring
- **Framework selection**: CICS (default), SLIM, Custom, or "No Framework" (freeform)
- When a framework is selected, show a small reference card with the framework's dimensions as a guide during exercises

### 3. Exercise Flow (5 exercises per set)
- One exercise per screen
- Top: progress indicator (e.g., "3 of 5") + timer (optional, for bonus XP)
- Middle: scenario card with the situation/problem description
- Below: text area for the user's prompt + character/token count
- If a framework is selected, show dimension labels alongside the text area as subtle guides (e.g., small CICS labels)
- On submit: brief loading state → score animation (number counting up + color indicator) → 1-2 sentence micro-feedback (e.g., "Strong context, but your intent could be more specific") → auto-advance button to next exercise
- **Do NOT reveal the enhanced prompt yet** — that's the end-of-set payoff

### 4. Results Screen (after exercise 5)
- Build anticipation: brief "calculating final results..." animation
- **Overall score** with celebratory animation (confetti for 85+, encouraging message for lower)
- **CICS radar chart** showing dimension breakdown (Context, Intent, Clarity, Specificity averaged across all 5)
- **XP earned** this set
- **Scrollable reveal cards**: for each exercise, show:
  - The scenario (brief reminder)
  - The user's prompt
  - The score with CICS dimension breakdown
  - The **enhanced prompt** (revealed now for the first time) with annotations highlighting what was improved and why
- **Share button**: generates emoji grid + copies to clipboard
- **CTA buttons**: "Play Again", "Try Harder Difficulty", "View Achievements"

---

## Exercise Content

### Storage Format
- Static JSON files in `/src/data/exercises/`
- Organized by difficulty and category
- Each exercise includes: id, difficulty, category, scenario text, CICS rubric weights, hints (for easier modes), tags

### Exercise Types (mix these within sets)
1. **Scenario Writing** — write a prompt from scratch for a given situation (primary type, ~60% of exercises)
2. **Bad Prompt Debugging** — given a flawed prompt, rewrite it to fix CICS deficiencies
3. **Constraint Challenge** — write a prompt under constraints (word limit, specific format requirement)
4. **Comparison** — choose the better prompt from two options and explain why (lower cognitive load, good for warm-ups)
5. **Framework Application** — fill in each CICS dimension separately, then combine

### Content Sourcing
- Draw scenarios from workshop materials (agentic coding patterns, compliance bias, sunk cost, etc.)
- Real-world categories: code generation, data analysis, writing, summarization, creative, debugging, enterprise/professional
- Start with **30-50 exercises** (10+ per difficulty) for MVP. Expand later

---

## Scoring System

### LLM-as-Judge Pattern
The `/api/score` serverless function:
1. Receives: user prompt, exercise scenario, selected framework, difficulty level
2. Sends to Groq with a system prompt that scores on CICS dimensions (each 1-10)
3. Returns JSON:
```json
{
  "scores": { "context": 8, "intent": 7, "clarity": 9, "specificity": 6 },
  "overall": 75,
  "feedback": "Strong context setting, but specificity could improve...",
  "enhanced_prompt": "...",
  "improvements": ["Added explicit output format", "Specified audience", "..."]
}
```
4. Overall score formula: weighted average of dimensions × difficulty multiplier, scaled to 0-100

### XP System
- Base XP per exercise: 10 (Autocomplete), 20 (Copilot), 35 (Hallucination Mode)
- Score bonus: `floor(score / 10)` additional XP
- Streak bonus: +10% XP if streak is active
- Speed bonus: +5 XP if completed under par time (optional)
- **Levels**: every 500 XP = 1 level. Display as "Prompt Engineer Rank" with themed titles

### Rank Titles (progressive)
1. Intern (0-499 XP)
2. Copy-Paster (500-1499)
3. Template Tweaker (1500-2999)
4. Prompt Crafter (3000-4999)
5. Context Architect (5000-7999)
6. Token Whisperer (8000-11999)
7. Prompt Engineer (12000-17999)
8. Prompt Sorcerer (18000+)

---

## Gamification Features

### Streaks
- Tracked daily. Completing at least 1 full set (5 exercises) counts as a day
- Visual: flame icon with day count in header
- Milestones: 7, 30, 100, 365 days with celebratory modals
- **Streak Shield**: earn 1 shield per 7-day milestone. Protects 1 missed day. Max 3 shields banked

### Achievements (Badges)
Keep to **~20 badges** across 4 categories. Each badge has an icon, title, description, and rarity tier (common/rare/epic/legendary).

**Mastery** (skill-based):
- Prompt Whisperer — first 90+ score
- Perfect Set — all 5 exercises score 85+
- CICS Master — 90+ on all four dimensions in one exercise
- One-Shot Wonder — 95+ on a Hallucination Mode exercise

**Consistency** (streak-based):
- Daily Driver — 7-day streak
- Prompt Machine — 30-day streak
- Centurion — 100-day streak

**Exploration** (breadth-based):
- Genre Bender — complete sets in 5+ categories
- Framework Collector — use all available frameworks
- Difficulty Climber — complete sets at all 3 difficulty levels
- Night Owl — complete a set between midnight and 5am

**Hidden** (surprise — don't show these in the gallery until earned):
- Efficiency Expert — score 80+ with a prompt under 50 words
- The Reversal — perfectly debug a notoriously hard bad-prompt exercise
- Speedrunner — complete a full set in under 3 minutes

### Social Sharing
- **Emoji grid** (one-tap copy to clipboard):
```
🧠 Promptly #42
⭐⭐⭐⭐ 85/100
🟩🟩🟨🟩🟩
C:🟩 I:🟩 C:🟨 S:🟩
🔥 7-day streak
promptly.app/play
```
- **OG image**: dynamic card generated at `/api/og?score=85&streak=7&day=42&rank=Token+Whisperer`
- Share targets: Twitter/X, LinkedIn, copy link

---

## Daily Challenge System

- One curated exercise set per day, same for all users
- Driven by a static JSON schedule (`/src/data/daily.json`) mapping dates to exercise set IDs
- Enables the "everyone solving the same thing" dynamic that made Wordle viral
- Daily challenge has its own leaderboard/comparison (future enhancement)
- After completing the daily, users can still do unlimited practice sets

---

## API Architecture

### Endpoints

```
POST /api/score
  Body: { prompt, scenario, framework, difficulty }
  Returns: { scores, overall, feedback, enhanced_prompt, improvements }

GET /api/og?score=X&streak=Y&day=Z&rank=R
  Returns: PNG image (1200x630) for social sharing

POST /api/score-anthropic (optional)
  Same as /api/score but uses user-provided Anthropic key
  Key passed in Authorization header, never stored
```

### Rate Limiting
- Client-side: disable submit button during API call, debounce
- Server-side: basic in-memory rate limiting per IP (10 requests/minute) to prevent abuse of Groq free tier

---

## Key UX Principles

1. **Speed is feel** — scoring must feel instant. Use optimistic UI: show loading animation, but make it snappy (<1s with Groq)
2. **Delayed gratification works** — the enhanced prompt reveal at the end is the payoff. Don't undermine it with too much mid-set feedback
3. **Micro-feedback, not micro-lessons** — per-exercise feedback should be 1-2 sentences max. The learning happens through comparison at the reveal
4. **The share is the growth engine** — make sharing frictionless, fun, and non-spoilery
5. **Respect the user's time** — a full set should take 5-10 minutes. No filler screens, no mandatory tutorials
6. **Progressive disclosure** — new users see a simple "Start Playing" flow. Achievements, frameworks, and settings reveal as they engage more

---

## Project Structure

```
promptly-trainer/
├── api/                        # Vercel serverless functions
│   ├── score.ts                # Groq scoring proxy
│   ├── score-anthropic.ts      # Anthropic scoring (optional)
│   └── og.ts                   # OG image generation
├── src/
│   ├── components/             # React components
│   │   ├── layout/             # Header, Footer, Navigation
│   │   ├── game/               # ExerciseCard, ScoreAnimation, ResultsReveal, ProgressBar
│   │   ├── dashboard/          # StreakDisplay, StatsCard, DailyChallenge
│   │   ├── achievements/       # BadgeCard, BadgeGallery
│   │   └── shared/             # Button, Modal, RadarChart, EmojiShare
│   ├── data/
│   │   ├── exercises/          # Static JSON exercise files by difficulty
│   │   ├── daily.json          # Daily challenge schedule
│   │   ├── achievements.json   # Badge definitions
│   │   └── frameworks.json     # CICS, SLIM, etc. definitions and reference cards
│   ├── hooks/                  # useGameState, useStreak, useAchievements, useScoring
│   ├── context/                # GameContext (reducer-based state management)
│   ├── lib/                    # Scoring API client, share utilities, storage helpers
│   ├── pages/                  # Route-level components
│   └── styles/                 # Tailwind config extensions, global styles
├── public/                     # Static assets, favicon, manifest
├── tailwind.config.ts
├── vite.config.ts
├── vercel.json
└── package.json
```

---

## MVP Scope (v1.0)

### Must Have
- [ ] Home dashboard with daily challenge + practice mode
- [ ] 3 difficulty levels (Autocomplete / Copilot / Hallucination Mode)
- [ ] CICS framework guide shown during exercises
- [ ] 5-exercise flow with per-exercise scoring
- [ ] End-of-set results with enhanced prompt reveals
- [ ] Groq-powered scoring via serverless function
- [ ] XP + leveling system
- [ ] Streak tracking with shield mechanic
- [ ] 8-10 achievement badges
- [ ] Emoji grid sharing (clipboard)
- [ ] localStorage persistence
- [ ] Responsive design (mobile-first)
- [ ] 30+ exercises across difficulties
- [ ] Link to/from Promptly landing page
- [ ] Deploy to Vercel

### Nice to Have (v1.1+)
- [ ] Anthropic API fallback with user-provided key
- [ ] Dynamic OG image generation for social sharing
- [ ] More frameworks beyond CICS (SLIM, custom)
- [ ] Timed mode with speed bonuses
- [ ] "Promptly Wrapped" — monthly stats summary (Spotify-style)
- [ ] Weekly leagues / leaderboard
- [ ] PWA support (offline static content, installable)
- [ ] Exercise submission / community exercises
- [ ] Sound effects and haptic feedback
- [ ] Dark/light theme toggle (dark is default)

---

## Content Connection to Workshops

The exercises should directly reinforce concepts from the agentic coding workshops:

- **Compliance bias scenarios**: exercises where a naive prompt would trigger AI's "Sure thing!" compliance without actually solving the problem
- **Active Partner prompts**: exercises that reward users for including pushback permissions ("challenge my assumptions", "ask clarifying questions first")
- **CICS self-review**: the framework is both the scoring rubric and the teaching tool
- **Sunk cost recognition**: debugging exercises where the "fix" is to rewrite, not patch
- **Context management**: exercises that penalize over-stuffed prompts and reward curated context
- **Agentic patterns**: scenarios specifically about writing prompts for coding agents (plan-then-implement, checkpoint patterns)

This connects the app directly to the workshop content, making it a practical training companion rather than a generic prompt quiz.
