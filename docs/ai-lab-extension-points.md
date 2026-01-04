# Phase 8 — AI LAB extension points (DESIGN ONLY)

This document is **design-only**. No stream/chat integrations are implemented in Phase 8.

---

## 1) Stream chat → AI prompt requests (future)

### Concept
Allow a stream chat message (or moderator command) to propose an AI generation request.

### Design constraints
- Never auto-generate. Always require a human click in AI LAB:
  - Chat proposes → editor queues a request → user reviews prompt → user confirms → generate.
- Rate limits + moderation gates to avoid spam/cost spikes.

### Proposed types
- `ChatPromptRequest`:
  - `source`: platform, channel/user id
  - `requestedAssetId`, `requestedStates`, `style`, `palette`
  - `reason` (why requested)
  - `timestamp`
- `QueuedAiRequest`:
  - `id`, `status`, `promptText`, `estimatedCost`

---

## 2) Viewer voting for variations (future)

### Concept
After generation, expose preview variations to viewers and let them vote.

### Design constraints
- Voting only affects **which variations are recommended**.
- Final accept is still a user click inside the editor.

### Proposed flow
1. Generate 4–8 variants (preview only)
2. Publish thumbnails + ids to a “vote session”
3. Collect votes for N seconds
4. Sort by votes; editor highlights top picks
5. User selects and Accepts

---

## 3) Cost tracking + user credits (future)

### Concept
Provide guardrails for spend:
- per-session budget
- per-day budget
- credit system per user/team

### Design
- `CostEstimator` interface per provider:
  - input: prompt + requested outputs
  - output: estimated tokens/seconds/credits
- `SpendLedger`:
  - append-only events: `{time, provider, requestId, estimatedCost, actualCost}`
- UI shows:
  - remaining credits
  - history (last 20)

---

## 4) Provider plug-in system (future)

### Concept
Support multiple providers without changing editor logic:
- OpenAI-compatible images
- other image providers
- sound providers

### Design
- `AiProvider` interface:
  - `estimateCost(request)`
  - `generateImages(request)`
  - `generateSounds(request)`
  - `validateResponse(response)`

Implementation note (current codebase):
- Provider adapter types live in `src/editor/ai/providers/provider.types.ts`
- Default mock providers are registered in `src/editor/ai/providers/providerRegistry.ts`

---

## 5) Safety policies (future)

### Concept
Restrict outputs to on-brand and avoid unsafe content.

### Design
- allowlist styles/palettes only
- block list for text terms in prompt edits (optional)
- “prompt diff” viewer so user sees what changed vs generated default prompt

---

## 6) Context menu → Quick AI Asset Generation (future UX accelerator)

### Concept
When right-clicking an element in the editor (tile / trigger / platform), offer:

- **Generate Asset with AI**

This is a **UX shortcut** only. It should reuse the existing AI LAB Image Generator pipeline.

### Intended flow (no auto-generation)
1. User right-clicks an editor item → selects **Generate Asset with AI**
2. Editor opens **AI LAB → Image Generator**
3. The Image Generator is pre-filled from the clicked object:
   - `assetType`
   - `assetId`
   - `gridSize`
   - `requiredStates` (from `assetMapping.ts`)
4. Auto Prompt Builder generates a **suggested** prompt JSON (editable)
5. User proceeds through the same gated flow:
   - Preview prompt → Confirm → Generate → Preview → Accept/Discard

### Hard rules
- No automatic generation
- User must explicitly confirm “Send”
- No new AI generation paths; must route through existing AI LAB logic, validation, and accept/apply writing + backups


