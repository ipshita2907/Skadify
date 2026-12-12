# CLAUDE.md — context for AI assistants working on Skadify

This file is the source of truth for how this repo is put together and *why*. It's written
for an AI assistant (or a returning human) picking the project up cold. Read it before making
changes. The user-facing overview is in `README.md`.

## What this is

Skadify is a client-heavy React app for building an IKEA-SKÅDIS-style pegboard: you hang
trinkets, shelves, notes, books, and vinyl records, then export the board or publish it to a
shared gallery. It started as "Curio", was briefly "Trink Tank", and is now **Skadify** — some
internal identifiers still use the old names on purpose (see "Naming" below); don't mass-rename.

## Architecture

- **Frontend:** React 18 + TypeScript + Vite 6, Tailwind v4 (`@layer components` in
  `src/styles.css`) plus CSS variables. Routing via React Router: `/` = editor
  (`pages/Editor.tsx`), `/gallery`, `/b/:id` = view a published board.
- **State:** a single Zustand store in `src/lib/store.ts`. It owns `items: BoardItem[]`,
  selection (`selectedId`, `selectedIds`), a clipboard, undo/redo (`past`/`future` snapshots),
  custom photo trinkets, and modal-edit state (`editModalId`). Most mutations push a history
  snapshot; `liveUpdate` mutates without history (for slider drags).
- **Board items:** every object on the board is a `BoardItem` (`src/types.ts`) with an
  `ItemType` of `trinket | shelf | note | book | vinyl | polaroid`. Fields are shared/overloaded across
  types — e.g. `text` is the note text / book title / vinyl title; `src` is a photo-trinket or
  cover image; for polaroids `kind` is the format (mini/square/wide); `bookColor` is the book cover **and** the vinyl sleeve color; `vinylColor` is the
  disc. `Item.tsx` branches on `item.type` to render.
- **Backend:** `server/index.js` is an Express app with a JSON-file store
  (`server/data/boards.json`, gitignored). Endpoints: `GET/POST /api/boards`,
  `GET /api/boards/:id`, `POST /api/boards/:id/like`, `DELETE /api/boards/:id` (admin-gated).

## The dev/prod server split (important)

`server/index.js` `export default app` and is used two ways:

- **Dev:** mounted as **Vite middleware** in `vite.config.ts` (`configureServer` →
  `server.middlewares.use(apiApp)`). So `npm run dev` serves the frontend *and* the API on a
  **single port** — this was deliberate to avoid port collisions when multiple dev servers run.
  `autoPort` in `.claude/launch.json` lets Vite pick a free port.
- **Prod:** when run directly (`npm start` → `node server/index.js`), the `isMain` block also
  serves the built `dist/` with an SPA fallback (any non-`/api` GET → `index.html`) and listens
  on `$PORT`. This is the Render entrypoint.

## Deployment

- Code lives on GitHub: `github.com/ipshita2907/Skadify` (branch `main`).
- Deployed as one **Node web service on Render** via `render.yaml` (build:
  `npm install && npm run build`, start: `npm start`, free plan). Set `ADMIN_KEY` in Render env.
- **Build gotcha:** the prod build runs `tsc -b`, which is strict. `gifenc` ships no types, so
  `src/gifenc.d.ts` declares the module — don't delete it or the Vercel/Render build fails with
  TS7016. (The Vite dev server doesn't type-check, so the error only shows up in the prod build.)
- Free tier caveats: instance sleeps (~50s cold start); `boards.json` is ephemeral (resets on
  redeploy). To make the gallery durable, replace the JSON store with a real DB + blob storage.

## Conventions

- Add trinket/shelf/note definitions in `src/data/catalog.ts`. New board-item *types* need:
  a case in `types.ts` `ItemType`, an `add*` action in the store, a render branch + any drag/
  snap handling in `Item.tsx`, CSS in `styles.css`, a sidebar tab/panel in `Sidebar.tsx`, and
  wiring in `Editor.tsx`. Books (`BookModal`) and vinyl (`MusicModal`) are the reference
  implementations — mirror them.
- Lego trinkets are SVG, not emoji: kinds use the `lego-` prefix (built by `lego()` in
  `catalog.ts`) and render via `components/LegoPiece.tsx`. They're excluded from `ALL_TRINKETS`
  (trinket of the day renders `kind` as raw text). Figures are an original "block buddy" design.
  Lego pieces stack: on drop, `attemptLegoStack` (Item.tsx) snaps a piece's underside onto the
  nearest brick's studs using `legoAnchors()` and sets `parentId` to it. Pieces are added with
  0° rotation (tilted pieces don't stack). `descendantsOf()` in the store makes moves and
  bring-to-front carry the whole stack.
- Modals (`BookModal`, `MusicModal`) take an optional `item` prop: absent = "add" mode, present
  = "edit" mode (double-click a placed item → `openEditModal(id)` → Editor renders the modal
  with that item). Heading/CTA switch on `editing`.
- Snapping: trinkets, books, vinyl, and polaroids call `attemptSnap()` on drag end to rest on the nearest
  shelf and parent to it; shelves snap to pegs.
- Zoom/pan: `view` ({zoom, pan}) lives in the store but is **not** in history or saved boards.
  Items render inside Pegboard's `.board-world` layer (`translate(pan) scale(zoom)`), so item
  coordinates stay in board px; anything converting screen deltas (drag, snap, Lego stack, poof)
  must divide by `view.zoom`. Exports/thumbnails run through `withExportView` (lib/export.ts) to
  temporarily reset the view. The board is bounded: its extent is the frame at 100%, so
  `MIN_ZOOM = 1` and `setView` clamps pan to the edges (`clampView`, using the size Pegboard
  reports via `setViewport` from a ResizeObserver).
- Grouping: items share a `groupId`. `select`/`toggleSelect`/`setSelection` expand ids to whole
  groups (`withGroups`), so clicking/dragging a member moves the group; `pruneGroups` dissolves
  groups that drop below 2 members. ⌘/Ctrl G groups, ⇧⌘/Ctrl G ungroups (also in the context menu).
- Share links encode the whole board client-side with `lz-string` (`lib/share.ts`) — no server.
  Publishing to the gallery is the only thing that needs the backend.

## Naming (don't "fix" these)

The product was renamed but some internal keys are intentionally left as `curio`/`skadis` to
avoid breaking stored data: the localStorage admin key is `curio:admin-key`, the dev admin
fallback is `curio-dev-admin`, and the project folder / npm package is `skadis-studio`. Renaming
these would orphan users' saved data or break the deploy config.

## Known incomplete / rough edges

- **Loading-screen icon picker:** `lib/loaderIcons.ts` (persistence) and
  `components/LoaderIconsModal.tsx` (UI) exist and `LoadingScreen.tsx` reads the chosen icons,
  but the modal is **not yet wired to a button** — it needs an entry point (e.g. a gear in the
  Toolbar). It also references `.modal-overlay` / `.modal-panel` classes that don't exist in
  `styles.css` yet (other modals use `fixed inset-0 … card` instead).
- Vinyl: the ▶ play button sits at the sleeve center, so double-click-to-edit is most reliable
  on the sleeve edges. Consider moving ▶ to a corner if this feels awkward.
- Bundle is large (TensorFlow + background-removal). They're lazy-loaded, but the build warns
  about >500kB chunks. Fine for now.

## Local commands

```bash
npm run dev       # frontend + API on one Vite port
npm run build     # tsc -b && vite build
npm start         # production server (serves dist/ + API)
npx tsc --noEmit  # typecheck (trust this over stale HMR console errors)
```
