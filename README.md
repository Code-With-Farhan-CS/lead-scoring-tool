# Lead Scoring Console — Week 5 (FE1)

Generative UI demo: an AI chat route that calls a server-side lead-scoring
tool and a client-confirmation CRM tool, with all four tool lifecycle
states rendered as distinct, designed components.

## Run it

```bash
npm install
cp .env.example .env.local   # add your GOOGLE_GENERATIVE_AI_API_KEY
npm run dev
```

Get a free key (no credit card) at https://aistudio.google.com/apikey — click
"Create API key". This runs on Gemini 2.5 Flash's free tier.

Open `http://localhost:3000`. Three example prompts are shown on first
load, including one (`trigger-error`) that deliberately fails so the
error state is easy to demo without hunting for a real failure.

### Deploying for the preview URL

```bash
npx vercel
```
Add `GOOGLE_GENERATIVE_AI_API_KEY` in the Vercel project's Environment
Variables before the first deploy (or `vercel env add`).

## Tool contract

### `scoreLead` (server tool — runs immediately)

Defined in `app/api/chat/route.ts`, logic in `lib/scoring.ts`.

**Input schema** (Zod, all fields except `companyName` optional so the
model never has to invent a signal it wasn't given):

| field              | type                                                 | notes                                  |
|--------------------|------------------------------------------------------|-----------------------------------------|
| `companyName`      | `string`                                              | required                                 |
| `employeeCount`     | `number` (positive int)                               | omit if unknown                          |
| `monthlyBudgetUsd`  | `number` (positive)                                   | omit if unknown                          |
| `urgency`           | `"low" \| "medium" \| "high"`                         | omit if unclear                          |
| `engagementSignal`  | `"just_browsing" \| "requested_demo" \| "ready_to_buy"` | omit if unclear                        |

**Return shape:**

```ts
{
  companyName: string;
  score: number;        // 0–100
  tier: "cold" | "warm" | "hot";
  breakdown: {
    factor: string;      // e.g. "Company size"
    points: number;
    maxPoints: number;
    note: string;
  }[];
  recommendation: string;
}
```

Scoring is a **deterministic** function (`scoreLead()` in `lib/scoring.ts`)
across four weighted factors — company size (25 pts), budget (30 pts),
urgency (20 pts), engagement signal (25 pts). The model only extracts
structured signals from conversation; it never invents the number itself,
which keeps the tool auditable and testable independent of the LLM.

Passing `companyName: "trigger-error"` throws intentionally, to exercise
the `output-error` UI state on demand.

### `sendToCrm` (client-confirmation tool — human-in-the-loop)

Same file. This tool has **no `execute` function** — per the AI SDK
pattern, omitting `execute` pauses the tool call at `input-available` and
waits for the client to resolve it via `addToolOutput`. The UI renders a
confirm/skip prompt (`CrmConfirmCard`) instead of running anything
automatically.

**Input schema:**

| field         | type                          |
|---------------|-------------------------------|
| `companyName` | `string`                      |
| `score`       | `number` (0–100)              |
| `tier`        | `"cold" \| "warm" \| "hot"`   |

**Return shape:**

```ts
{
  logged: boolean;
  crmRecordId?: string;
  message: string;
}
```

`page.tsx` calls `addToolOutput({ tool: "sendToCrm", toolCallId, output })`
when the user clicks Confirm or Skip — this is a UI-only mock (no real CRM
call), which is enough to demonstrate the confirmation pattern end to end.

## Tool lifecycle states → UI treatment

All four states are handled in `components/ChatMessage.tsx` and rendered
through the shared `ToolPanel` shell (`components/ToolPanel.tsx`), which
answers a different question per state:

| state              | question it answers        | treatment                                                             |
|---------------------|-----------------------------|-------------------------------------------------------------------------|
| `input-streaming`   | "what is it doing?"         | dashed border, pulsing grey dot, partial input echoed as it streams in |
| `input-available`   | "with what input?"          | solid amber border/dot, finalized args as a monospace key/value list (or the CRM confirm prompt) |
| `output-available`  | "what came back?"           | solid green dot, real component — `ScoreCard` with an SVG dial gauge, not a JSON dump |
| `output-error`      | "what went wrong?"          | solid red/hot border and dot, plain-language error message, no crash   |

States crossfade via `framer-motion`'s `AnimatePresence` (200ms opacity
transition) rather than hard-swapping, per the "morph, don't swap"
guidance for tool-state transitions.

## Design notes

The visual language is an "instrument panel" metaphor (hairline borders,
corner ticks, monospace data readouts, a hand-drawn SVG score dial)
instead of a generic dashboard card — chosen because a lead score is
literally an instrument reading a rep checks before acting. Palette:
paper `#EEF0EA`, ink `#152018`, hairline `#C9CFC1`, with tier colors used
sparingly (cold `#3E6FA6`, warm `#B8862F`, hot `#C1441E`) so the one bold
color only shows up where it's meaningful — on the dial and tier badge.

## Files

```
app/api/chat/route.ts    — streamText call, both tool definitions
lib/scoring.ts            — Zod schemas + deterministic scoring function
components/ToolPanel.tsx  — state-machine shell shared by every tool
components/ScoreGauge.tsx — SVG dial (signature element)
components/ScoreCard.tsx  — output-available component for scoreLead
components/CrmConfirmCard.tsx — input-available UI for sendToCrm
components/ChatMessage.tsx    — maps UIMessage parts to the above
app/page.tsx               — chat shell, useChat, confirm/reject wiring
```
