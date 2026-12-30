# PortForYow — Meyu AI Engine Architecture V2.1 (Zero-Budget MVP)

**Status:** Proposed Target Architecture — V2.1 Revision (Pending Owner Approval)
**MVP Runtime Mode:** **Deterministic Local Meyu Active (`\$0/month`)** — Paid LLM integration is **disabled by default (`ENABLE_MEYU_LLM = false`)** until a dedicated API budget is approved.
**Current Baseline:** `src/features/meyu/MeyuAssistantPanel.tsx`, `regexCommandParser.ts`, `commandBus.ts` — 100% local deterministic regex command engine with zero LLM integration, plus minor bugs in `commandBus.ts` (bypasses locked-section checks, omits orphan cleanup on `delete_sections_by_type`, pushes multiple undo entries for multi-command prompts).

---

## 1. Strategic Architecture: Zero-Cost Deterministic MVP + Future Provider-Independent LLM Adapter

The existing `MeyuCommandProvider` interface (`regexCommandParser.ts:17-20`) already establishes the right seam:
- **Zero-Budget MVP (Phases 1–5 — `\$0/month`)**: Preserve and harden the **local deterministic command engine** (`regexCommandParser.ts` + unified `CommandBus`), expanding it with zero-cost deterministic helpers (single-step atomic multi-command Undo, locked-section safety, local accessibility/contrast/alt-text auditor, curated template/palette/motion recommendations, and structured guided prompts) — **zero API fees, zero AI video generation costs**.
- **Future Budget-Approved Phase (Phase 7B+)**: Flip `ENABLE_MEYU_LLM = true` to route creative rewriting, section generation, and open-ended design requests to the **Cloudflare Worker AI Gateway (`/api/v1/ai/command`)** behind the provider-independent `AIProviderAdapter`, protected by `AI_KILL_SWITCH` and hard per-user/global spend caps.

### 1.1 Provider-Independent `AIProviderAdapter`

```ts
export interface AIProviderAdapter {
  readonly providerId: "gemini" | "openai" | "anthropic" | "local_regex";
  generateStructuredPlan(input: {
    systemPrompt: string;
    contextPayload: ScopedPortfolioContext;
    userPrompt: string;
    responseJsonSchema: Record<string, unknown>;
    maxOutputTokens: number;
    temperature: number;
    signal?: AbortSignal;
  }): Promise<{
    rawJson: unknown;
    usage: { inputTokens: number; outputTokens: number; cachedInputTokens?: number };
    model: string;
    latencyMs: number;
  }>;
}
```

### 1.2 LLM Provider Evaluation (Separate API Billing Required)

> **Important Commercial Note:** Consumer AI subscriptions (ChatGPT Plus, Claude Pro, Gemini Advanced) **do NOT include programmatic API access or API token credits**. SWI must provision a dedicated pay-as-you-go API billing account for whichever provider(s) are enabled (verified pricing in [COST_ANALYSIS.md](./COST_ANALYSIS.md)).

| Provider Tier | Verified Token Cost Range (per 1M tokens, 2026-12-27) | Strengths for Meyu | Best Role in PortForYow |
| :--- | :--- | :--- | :--- |
| **Google Gemini Flash-Lite / Flash** | Flash-Lite: `~$0.10–$0.25` in / `$0.40–$1.50` out; Flash: `~$0.30–$1.50` in / `$2.50–$9.00` out | Lowest cost per action, strong native JSON Schema structured outputs, fast latency, 50% context caching & batch discounts | **Recommended MVP Primary Provider** (copywriting, section generation, design & motion suggestions, audits) |
| **Anthropic Claude Haiku / Sonnet** | Haiku: `~$0.10` in / `$0.50` out; Sonnet: `~$2.00` in / `$10.00` out | High design taste, strong structured JSON adherence, strong editorial copywriting | Optional fallback / Pro-tier "Design Polish" model |
| **OpenAI Lightweight / Standard** | Lightweight: `~$0.10` in / `$0.40–$0.50` out; Standard: `~$2.00` in / `$10.00` out | Strict JSON Schema `response_format`, mature SDK | Optional fallback provider |

**Routing Strategy**: Use fast, low-cost tier models (`Flash-Lite` / `Haiku` / lightweight tier) for 85%+ of edits (copy rewrites, palette/font recommendations, single-section tweaks, motion picks) and reserve mid-tier models (`Flash` / `Sonnet`) only for full-portfolio generation and deep design audits.

---

## 2. Validated Command Execution & Preview/Confirmation Workflow

**Core Safety Invariant**: Meyu NEVER writes raw HTML, CSS, JavaScript, or SQL, and NEVER mutates the database directly. Every AI response is a **strictly typed, Zod-validated `AIActionPlan`** containing `EditorCommand[]` executed through the **exact same Command Bus** used by manual editing (`EDITOR_STATE.md`).

```mermaid
sequenceDiagram
    participant User as Creator
    participant MeyuUI as Meyu Assistant Panel
    participant FastPath as Local Regex Fast-Path ($0 MVP)
    participant AIAPI as Cloudflare Worker AI Gateway (Flagged OFF in MVP)
    participant Quota as Postgres Rate Limit, Kill Switch & Usage
    participant LLM as Provider-Independent AI Adapter
    participant Validator as Zod Command & Safety Validator
    participant Bus as Editor Command Bus

    User->>MeyuUI: Prompt ("Rewrite hero for Senior ML Engineer & soften corners")
    MeyuUI->>FastPath: Try deterministic match
    alt Simple Mechanical Command
        FastPath->>Bus: Dispatch single atomic transaction
        Bus-->>MeyuUI: Applied + 1-click Undo receipt
    else Creative / Complex Request
        MeyuUI->>AIAPI: POST prompt + scoped context (selected nodes + section summaries, NO base64/URLs)
        AIAPI->>Quota: Verify JWT + sliding rate limit + monthly token budget
        AIAPI->>LLM: Structured JSON Schema request (untrusted user prompt isolated in data block)
        LLM-->>AIAPI: Raw JSON action plan + token usage
        AIAPI->>Validator: Validate commands against Zod schema, component registry, URL/CSS sanitizers
        AIAPI->>Quota: Log ai_usage_logs (tokens, cost, status)
        AIAPI-->>MeyuUI: { planId, summary, commands[], requiresConfirmation }
        alt Destructive or Broad Change (e.g. rebuild portfolio, delete sections, bulk restyle)
            MeyuUI-->>User: Show Diff Preview Card ("Apply" / "Cancel")
            User->>MeyuUI: Click "Apply"
        end
        MeyuUI->>Bus: Dispatch commands[] as ONE atomic transaction (source: "ai")
        Bus-->>MeyuUI: Applied + 1-click Undo restores entire AI plan in 1 step
    end
```

### Action Classification & Confirmation Policy
- **Auto-apply with 1-Click Undo** (non-destructive, scoped): Rewriting selected text, adjusting corners/colors/typography on selected nodes, adding a single section, applying a motion preset.
- **Explicit Preview + User Confirmation Required** (broad or destructive): Full portfolio generation (`template.apply`), deleting any section or >1 element, overwriting all theme tokens, or modifying >3 sections at once.
- **Automatic Pre-AI Checkpoint**: Before executing any broad AI plan, `VersionHistoryEngine` records a lightweight `pre_ai` checkpoint in `portfolio_versions`.

---

## 3. Context Selection, Prompt Injection Defense & Token Budgets

1. **Minimal Scoped Context (Not Full JSON Dump)**:
   - Never send full `PortfolioDocumentV2` JSON (especially never Base64 strings, signed URLs, or unrelated section internals) to the LLM.
   - Build a compact **Context Digest (`< 2,500` input tokens)**: active page outline (`sectionId`, `type`, `name`, word counts), current theme palette/fonts, `device`, and detailed props/styles ONLY for currently selected nodes (or the target section referenced by the prompt).
2. **Prompt Injection Protection**:
   - System instructions strictly enumerate the allowed `EditorCommand` JSON schema and explicitly mark both the user prompt AND existing portfolio text as **untrusted data** inside delimited JSON blocks (`<user_request>`, `<portfolio_context>`).
   - Server-side `Validator` enforces:
     - Only allowlisted `EditorCommand.type` values.
     - Valid existing `nodeId`s for updates/deletes; rejects commands touching locked nodes/sections.
     - Validated URLs (`https:`, `mailto:`, `tel:`, `#anchor` — zero `javascript:`), safe CSS values, bounded numeric ranges, and max 15 commands per turn.
     - Unknown/malformed commands are dropped or trigger a single structured retry before failing safely with a friendly Meyu message.
3. **Rate Limiting, Token Budgets, Consistent Quota Model & Emergency Kill Switch (When Paid LLM Is Enabled Later)**:
   - **Zero-Budget MVP Default**: `ENABLE_MEYU_LLM = false`, `AI_KILL_SWITCH = true` → `0` paid LLM requests (`\$0/month`).
   - **Future Budget-Approved Quotas** (consistent with [COST_ANALYSIS.md](./COST_ANALYSIS.md)):
     - **Free Tier**: `5 AI requests / day`, `25 requests / month` (projected average `10 requests / MAU / month`), `max 2,500 input / 600 output tokens` per request.
     - **Pro Tier (Self-Funded by Subscription)**: `100 AI requests / day`, `1,000 requests / month`.
   - **Emergency AI Kill Switch & Spend Circuit-Breaker**: Instant `AI_KILL_SWITCH = true` flag (DB or Worker secret) plus global daily token cap automatically pauses paid LLM calls at 100% budget and gracefully falls back to the `\$0` local deterministic Meyu engine.
   - **No Paid AI Video Generation**: PortForYow will NOT integrate paid AI video generation APIs; motion uses pre-rendered R2 assets, CSS, WAAPI, and lightweight Lottie (see [MOTION_ENGINE.md](./MOTION_ENGINE.md)).

---

## 4. Retrieval-Augmented Generation (RAG) Evaluation

**Verdict: Do NOT introduce a vector database or RAG pipeline in MVP or V2.0.**

- **Why RAG is unnecessary here**:
  - PortForYow's entire template catalog (15–30 templates), component capability registry (~30 types), motion preset list (~15 presets), and palette/font catalog (15 palettes, 28 fonts) easily fit in **~1,500–2,500 tokens** of structured, cacheable system context (which benefits directly from native **provider prompt caching** at 50–90% discount!).
  - A user's single portfolio document summary fits cleanly within 2,500 tokens without chunking or vector retrieval.
  - Introducing `pgvector` / Pinecone + embedding pipelines would add operational complexity, embedding latency, stale-index bugs, and zero accuracy gain.
- **When to Re-Evaluate**: Only if PortForYow grows to 500+ community templates/components or introduces multi-document user knowledge bases (e.g., uploading entire PDF resumes + 50 case-study docs for Meyu to synthesize across). Even then, Postgres full-text search or lightweight structured filtering should be evaluated before embeddings.
