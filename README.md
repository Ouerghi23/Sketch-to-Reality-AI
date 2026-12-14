# Sketch-to-Reality AI — Frontend (Phase 1)

Draw it. Describe it. Create it. Explore it in 3D.

This is the **Phase 1 / Sprint 1** deliverable from the technical spec: a working
drawing studio, built before any AI provider is connected. The AI assistant runs in
**demo mode** behind a service interface. Phase 3 replaces it with calls to the FastAPI backend.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production build into dist/
```

## What's implemented

| Spec item | Status |
|---|---|
| FR-01 Drawing canvas (Konva) | ✅ pencil, brush, eraser, line, rectangle, circle, select/move/resize/rotate |
| FR-02 Upload PNG / JPG / WebP | ✅ button + drag-and-drop, with MIME, 10 MB and 4096 px checks |
| FR-03 Undo, redo, clear, erase | ✅ 100-step history, two-tap clear confirmation |
| FR-04 Chat about the drawing | ✅ UI complete, with mock replies (`services/aiService.ts`) |
| FR-06 Prompt enhancement | ✅ client-side preview of `prompt_builder` (§6.2) |
| Generation status tracking | ✅ `queued → analyzing → generating → processing → succeeded/canceled`, cancel button |
| Screen A Landing page | ✅ hero, interactive before/after, how it works, examples, features, CTA |
| Screen B Creative studio | ✅ toolbar, canvas, zoom/fit, background, canvas size, PNG export |
| Screen C Results studio | ✅ tabs: Original sketch / Generated image / 3D model (Phase 4 placeholder) / Versions |
| Responsive (§2.3) | ✅ desktop side-by-side · tablet collapsible chat · mobile Draw/Assistant tabs |
| Touch | ✅ finger/stylus drawing, pinch-zoom, two-finger pan |

### Keyboard shortcuts
`V` select · `P` pencil · `B` brush · `E` eraser · `L` line · `R` rectangle · `C` circle ·
`[` / `]` stroke width · `Ctrl/⌘+Z` undo · `Ctrl/⌘+Shift+Z` or `Ctrl+Y` redo ·
`Delete` remove selection · `0` fit · `+`/`-` zoom · hold `Space` to pan ·
`Shift` constrains lines to 45° and shapes to squares/circles · `Ctrl/⌘ + wheel` zoom.

## Structure

```
src/
├── components/
│   ├── canvas/      DrawingCanvas (Konva stage), Toolbar, CanvasControls
│   ├── chatbot/     ChatPanel (conversation, enhanced prompt, generation status)
│   └── common/      IconButton, Logo, Toast
├── pages/           Landing, Studio, Results
├── hooks/           useShortcuts, useMediaQuery, useElementSize, useHtmlImage
├── services/        aiService (provider boundary), canvasBridge (PNG snapshots)
├── stores/          canvasStore (tools + history), projectStore (chat, generations, versions)
├── types/           shared types, mirroring the /api/v1 contracts
└── utils/           upload validation, ids
```

## Connecting the backend (Phase 3)

1. Implement `AiService` over HTTP in `src/services/aiService.ts`:
   `chat` → `POST /api/v1/projects/{id}/chat`,
   `generateImage` → `POST /api/v1/projects/{id}/generate/image`, then poll `GET /api/v1/generations/{id}`.
2. Export that implementation as `aiService` instead of `mockAiService`.
3. Upload the snapshot from `canvasBridge.snapshot()` through `POST /projects/{id}/sketches` and send its `sketch_id`, not the data URL.

The frontend never calls OpenAI or Meshy directly, and API keys stay on the server.

## Notes
- Routing uses `HashRouter`, so the build runs on any static host. Switch to `BrowserRouter` once Vercel rewrites are configured.
- State is in memory for now. Persisting projects arrives with auth and Supabase in Phase 2.
