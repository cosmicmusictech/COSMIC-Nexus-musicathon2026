# COSMIC Nexus

The world's first AI Artist Growth Intelligence Engine — built for the Musixmatch x Replit Musicathon. Transforms lyrical intelligence into growth strategy across three modules: COSMIC Atlas (where to grow), COSMIC Aligned (who to grow with), and COSMIC Supernova (how to create superfans).

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/cosmic-nexus run dev` — run the frontend (port 19199)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Required env: `AI_INTEGRATIONS_OPENAI_BASE_URL` + `AI_INTEGRATIONS_OPENAI_API_KEY` — Replit AI integration (auto-provisioned)
- Optional env: `MUSIXMATCH_API_KEY` — for real (live) lyrics fetching; falls back to AI-inferred analysis without it
- Optional env: `SONGSTATS_API_KEY` — LIVE audience/market enrichment (Enterprise API); falls back to AI-inferred signals without it
- ElevenLabs: LIVE voice via the Replit ElevenLabs CONNECTOR (Replit Connectors / `@replit/connectors-sdk`) — no env key; synthesis needs a paid tier, else the written briefing is shown
- See `.env.example` (repo root) for the full list of env var names (no values). Cyanite + LALAL.AI remain demo by design (LALAL needs source-audio upload we never collect)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Tailwind CSS, wouter, TanStack Query, shadcn/ui, recharts, framer-motion
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- AI: OpenAI via Replit AI Integrations (gpt-5.2, JSON mode)
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — API contract (source of truth)
- `lib/db/src/schema/analyses.ts` — DB schema for analyses table
- `artifacts/api-server/src/routes/analyses.ts` — all analysis API routes
- `artifacts/api-server/src/lib/intelligence.ts` — OpenAI AI intelligence engine (Atlas, Aligned, Supernova, Strategy); `signalPool()` injects a `[Songstats LIVE]` block when real signals are present, else the AI-inferred `[Songstats]` demo line
- `artifacts/api-server/src/lib/musixmatch.ts` — Musixmatch lyrics fetching service
- `artifacts/api-server/src/lib/songstats.ts` — LIVE Songstats audience/market service (search → stats/info/audience), aggregates cities→countries, builds citeable signal strings, health + testConnection
- `artifacts/api-server/src/lib/elevenlabs.ts` — LIVE ElevenLabs TTS via Replit Connectors proxy (voice resolution, strategy-script builder, synthesize, health + testConnection)
- `artifacts/cosmic-nexus/src/components/ui/strategy-voice-button.tsx` — "Play Nexus Strategy" button (fetches audio blob, plays, falls back to written briefing on any failure)
- `artifacts/cosmic-nexus/src/pages/` — all frontend pages (Home, AnalysisDashboard, Atlas, Aligned, Supernova)
- `artifacts/cosmic-nexus/src/components/ui/provenance-panel.tsx` — reusable Intelligence Traceability panel (source data, intelligence layer, confidence, evidence) used on all 3 module pages
- `artifacts/cosmic-nexus/src/index.css` — deep space dark theme (Orbitron + Space Grotesk fonts)

## Architecture decisions

- Analysis pipeline runs async after POST /api/analyses — client polls with refetchInterval: 3000ms until complete/failed
- All four intelligence modules (Lyrical Profile, Atlas, Aligned, Supernova + Strategy) use OpenAI gpt-5.2 with JSON mode responses
- Musixmatch is LIVE: the pipeline calls the real Musixmatch API in real time when MUSIXMATCH_API_KEY is set, and gracefully falls back to AI inference from artist/track name otherwise. Lyrics are NEVER cached/bulk-downloaded/stored (ToS) — only the derived analysis is persisted; only in-memory health (lastSuccessAt/lastError) is tracked
- Live status is honest: `connected`/`live` is reported ONLY after a real call has succeeded (verified `lastSuccessAt`), never just because a key is present; `GET /integrations` lazily runs one live probe when a key/connection is present but unverified. `POST /integrations/:id/test` is a real "Test Connection" probe (Musixmatch/Songstats/ElevenLabs=live; Cyanite/LALAL.AI=not_implemented). The dashboard panel shows per-partner status + last-success timestamp + a Test Connection button
- Three LIVE partners: Musixmatch (lyrics), Songstats (audience/market via `SONGSTATS_API_KEY`), ElevenLabs (voice via the Replit CONNECTOR — `connectorBased`, so unconfigured shows `not_connected`, not `missing_key`). Cyanite + LALAL.AI stay honest demo (`implemented=false`, never "connected"). ElevenLabs voice synthesis needs a paid tier; the connection can verify (voices probe) yet synthesis still fail → the button falls back to the written briefing
- Songstats pipeline: `getArtistSignals()` runs during analysis; real signals are persisted (`songstatsSource='songstats'` + `songstatsData`) and injected as a `[Songstats LIVE]` block into Atlas/Supernova/Aligned prompts. Absent/failed → AI-inferred demo signals, `songstatsSource=null`. ElevenLabs/Songstats data is never cached beyond the persisted analysis; only in-memory health is tracked
- Atlas, Aligned, and Supernova generated in parallel (Promise.all) to minimize total analysis time
- JSONB columns store each intelligence module's output separately for partial rendering during processing
- Every recommendation (MarketOpportunity, Collaborator, FanArchetype) carries a required `provenance` object (source signals grouped by partner, intelligence-layer prose, Low/Medium/High confidence, evidence) so insights are fully auditable — Musixmatch is the primary cited source
- Provenance is enforced at runtime: Atlas/Aligned/Supernova AI output is validated against the generated Zod response schemas (`GetXResponse.omit({ analysisId: true })`) before persistence; invalid/missing provenance marks the analysis `failed` rather than silently persisting

## Product

- **Home**: Submit any artist + track title (or paste custom lyrics) to launch an intelligence analysis
- **Analysis Dashboard**: Real-time processing view with partner attribution badges (Musixmatch, Cyanite, Songstats, ElevenLabs, LALAL.AI)
- **COSMIC Atlas**: Top markets + emerging markets with Cultural Resonance and Opportunity scores
- **COSMIC Aligned**: Harmony Mode (creative match) and Expansion Mode (growth through difference) collaborators — diverse, mostly emerging/independent personas (artist, producer, songwriter, vocalist, creative director, manager, label, curator, community) with role, location, career stage, geography scope, audience-crossover, and a concrete first outreach angle; filterable by type, career stage, and Local/International
- **Nexus AI Strategist voice**: "Play Nexus Strategy" button synthesizes the executive summary to audio via the live ElevenLabs connector; on any failure (e.g. account not on a paid tier) it gracefully shows the written briefing with an honest message
- **API Status & Integrations**: honest readiness panel on the dashboard — three LIVE partners Musixmatch (lyrics) / Songstats (audience-market) / ElevenLabs (voice, connector-based) each show `connected` only after a verified live call (`missing_key` / `not_connected` / `request_failed` otherwise); Cyanite + LALAL.AI are honest demo (never "connected"); each card has a Test Connection button + last-success timestamp; demo-mode banner shown when running on AI-inferred data; every result card carries a Data Source label (Live/Demo Musixmatch + Live/Demo Songstats + Demo Partner Signal) with distinct states for not-found / no-lyrics / no-key / request-failed
- **COSMIC Supernova**: Fan archetype cards (Dreamers, Fighters, Rebels, Healers, Explorers, Visionaries) with superfan strategy
- **Nexus AI Strategist**: Executive summary + actionable growth roadmap + personal AI message
- **Intelligence Traceability**: every Atlas market, Aligned collaborator, and Supernova archetype has a compact trigger that opens a Dialog modal (avoids in-card overflow) revealing its source data (Musixmatch-primary), the reasoning that produced it, a confidence score, and the exact evidence signals

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- After changing `lib/db/src/schema/`, run `pnpm run typecheck:libs` before `pnpm --filter @workspace/api-server run typecheck` — stale lib declarations cause false negatives
- `SiMusixmatch` does not exist in react-icons/si — use text badge or Lucide icons for Musixmatch attribution
- Body schema names in openapi.yaml must be entity-shaped (e.g. `AnalysisInput`) not operation-shaped (e.g. `CreateAnalysisBody`) to avoid TS2308 collisions

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
