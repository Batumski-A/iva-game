# Phase 9 — Provider Adapter Design (NO KEYS, NO LIVE CALLS)

This document describes how real providers will plug into AI LAB without changing UI logic.

Current state:
- **Mock providers only** (no network).
- Provider interfaces are implemented but real adapters are **not**.

Code locations:
- Provider interfaces + prompt schemas: `src/editor/ai/providers/provider.types.ts`
- Default mock registry: `src/editor/ai/providers/providerRegistry.ts`
- Mock implementations:
  - `src/editor/ai/providers/mockImageProvider.ts`
  - `src/editor/ai/providers/mockSoundProvider.ts`

---

## Design goals

- **User-confirmable workflow**: no request leaves the editor without explicit confirmation.
- **Prompt is the source of truth**: the editable JSON prompt is what providers receive.
- **Provider swaps are isolated**: UI does not change when adding a new provider.
- **Cost estimation**: providers can optionally return a cost estimate string for the confirm modal.
- **Validation-first**: prompt JSON is validated before any provider call.

---

## Image providers (future GPT image models)

### Interface
See `AiImageProvider` in `provider.types.ts`.

Provider receives:
- `promptText` (the exact JSON/text the user confirmed)
- `payload` (validated object form for convenience)

Provider returns:
- `images[]` with `state`, `blob`, `url`, and dimensions.

### Where a real adapter would plug in
Add a new class (example):
- `src/editor/ai/providers/openAiImageProvider.ts`

Then register it in:
- `src/editor/ai/providers/providerRegistry.ts`

No UI refactor should be required.

---

## Sound providers (future kie.ai)

### Interface
See `AiSoundProvider` in `provider.types.ts`.

Provider receives:
- `promptText` (the exact JSON/text the user confirmed)
- `payload` (validated object form for convenience)

Provider returns:
- `sounds[]` with `filename`, `blob`, `url`

### Where a real adapter would plug in
Add a new class (example):
- `src/editor/ai/providers/kieSoundProvider.ts`

Then register it in:
- `src/editor/ai/providers/providerRegistry.ts`

---

## Non-goals (Phase 9)

- No API keys
- No live network requests
- No backend
- No automated generation


