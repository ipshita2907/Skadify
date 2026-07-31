# 🪆 Skadify

Design your own cozy **pegboard** — hang trinkets, snap on shelves, add books and vinyl
records and sticky notes, arrange it just so, then download it or publish it to a public
gallery. Inspired by the IKEA SKÅDIS pegboard.

> Live demo: deployed on Render (single Node service). Local dev runs frontend + API on one port.

## Features

- **Full-page pegboard** with 7 board colors and optional background image.
- **Sidebar with 5 sections** (icon tabs on the left, contents on the right):
  - **Trinkets** — 8+ themed categories shown as collapsible shelves with 2-row horizontal
    scrollers, plus **Alphanumerics** (A–Z / 0–9 rendered as marker glyphs) and a
    **"Made by you"** palette. Each category has a **"See all"** full-grid view.
  - **Attachments** — shelves / rail / basket / hook (they hold trinkets and carry them when
    moved), plus decorative pins and clips.
  - **Notes** — sticky notes, lined paper, kraft card; double-click to write.
  - **Books** — title-on-cover or uploaded cover, 3 orientations (cover / angled / spine),
    a link, and a hardbound look. Double-click a placed book to edit it.
  - **Music** — a **vinyl record**: album sleeve with the disc peeking out. Customize sleeve
    and vinyl colors, add a music link (Spotify / Apple Music / YouTube). Hover spins the
    disc; the ▶ badge plays (opens the link). Double-click to edit.
- **Direct manipulation** — drag to arrange, on-canvas transform handles, an inspector bar
  (Size / Rotation / Length / Shadow), **multi-select** (shift-click or marquee drag), a
  **right-click context menu** (duplicate, copy/paste, z-order, delete), and **undo/redo**.
- **Snapping** — drag a trinket / book / vinyl onto a shelf and it rests on the surface and
  **moves with the shelf** (parenting).
- **📸 Add your own trinket from a photo** — fully on-device: TensorFlow.js COCO-SSD detects
  and labels the object, `@imgly/background-removal` cuts it out, then you crop it.
- **Customizable loading screen** — pick which trinkets drop onto the mini-pegboard.
- **Export** as PNG / JPG / PDF / animated GIF, all under the **Share** menu.
- **Share** — copy a link (the whole board is encoded in the URL via `lz-string`, no server
  needed) **or** publish to the gallery.
- **The Pegboard Gallery** — a public feed of published boards; like, open, and remix them.
  Owner-only deletion is gated by a secret shortcut + admin key (see below).

## Run it locally

```bash
npm install
npm run dev
```

- App: <http://localhost:5173> (Vite picks a free port automatically if 5173 is taken).
- The Express **API runs as Vite middleware on the same port** — no separate server, no port
  collisions. In production a standalone Node server serves both API and built frontend.

## Build & deploy

```bash
npm run build     # tsc -b && vite build  → dist/
npm start         # node server/index.js  → serves dist/ + /api on $PORT (default 3001)
```

Deployed as a **single Node web service on Render** (see `render.yaml`): build with
`npm install && npm run build`, start with `npm start`. Set an `ADMIN_KEY` env var for
gallery deletion. On the free tier the instance sleeps after inactivity (~50s cold start)
and the JSON board store is ephemeral (resets on redeploy) — add a database to persist.

## Owner-only gallery deletion

On the **Gallery** page, press **⌘/Ctrl + Shift + K**, enter the admin key
(`ADMIN_KEY` env var, or the dev fallback `curio-dev-admin`). A 🔓 Admin badge appears and
delete buttons show on each board. The server re-checks the key on every delete (403 if
wrong), so it's enforced server-side, not just hidden in the UI.

## Tech

| Layer | Choice |
|-------|--------|
| Frontend | React 18 + TypeScript + Vite 6 |
| Styling | Tailwind v4 (`@layer components`) + CSS variables |
| State | Zustand with undo/redo, multi-select, clipboard |
| Routing | React Router (`/`, `/gallery`, `/b/:id`) |
| Export | `html-to-image`, `jspdf`, `gifenc` |
| Share | `lz-string` URL encoding + REST API |
| Vision | `@tensorflow-models/coco-ssd`, `@imgly/background-removal` (lazy-loaded) |
| Backend | Express + JSON file store (`server/data/boards.json`) |

## Project layout

```
src/
  components/   Pegboard, Item, Sidebar, Toolbar, Inspector, BookModal, MusicModal,
                PhotoTrinketModal, CropTrinketModal, ContextMenu, LoadingScreen, …
  pages/        Editor, Gallery, ViewBoard
  lib/          store (zustand), export, share, vision, loaderIcons
  data/         catalog (trinkets, shelves, board colors)
  types.ts      BoardItem / BoardState / ItemType
server/
  index.js      REST API + JSON persistence; serves dist/ in production
render.yaml     Render deploy blueprint
```

See **`CLAUDE.md`** for deeper architecture notes, conventions, and gotchas (also handy
context for any AI assistant working on this repo).
