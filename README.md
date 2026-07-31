# 🪆 Curio

Design your own cozy **pegboard** — hang trinkets, snap on attachments, arrange it just
so, then download it or share it to a public gallery.

Inspired by the IKEA SKÅDIS pegboard. (Project folder: `skadis-studio/`.)

## Features

- **Full-page pegboard** with 7 board colors (birch, **snow/white**, sage, blush, sky,
  lilac, charcoal).
- **Three-tab sidebar** — Trinkets / Attachments / Notes as icon tabs on the left, their
  contents on the right.
- **Attachments** — shelves, a rail, a basket, a hook (all hold trinkets and carry them
  when moved), plus decorative push pins and clips.
- **Trinkets** across 8 themed categories (Nature, Ephemera, Comforts, Playful, Cozy home,
  Whimsy, Sentimental, Seasonal) — tap to drop, drag to arrange, resize / rotate via a
  labeled inspector (Size, Rotation, Length).
- **Made by you** — a "Trinket of the day" pick plus a saved palette of every photo trinket
  you've cut out (persisted in localStorage), so you can reuse them.
- **Notes** — 6 styles (sticky notes, lined paper, kraft card). Add one and double-click
  to write; text auto-grows and is captured in exports.
- **Shelves** you snap onto the board. Drag a trinket onto a shelf and it *rests* on the
  surface and **moves with the shelf** (parenting). Adjust shelf **Length** in the inspector.
- **📸 Add your own trinket from a photo** — runs entirely on-device:
  1. detects the object with a TensorFlow.js COCO-SSD model (auto-labels it),
  2. removes the background (`@imgly/background-removal`),
  3. crops it into a tidy transparent trinket.
- **Download** as PNG, JPG, PDF, or an **animated GIF** that reveals your trinkets one by one.
- **Share**: copy a link (whole board is encoded in the URL — no server needed) or
  **publish to the gallery**.
- **The Pegboard Gallery** — a public repository of everyone's boards. Like them, open
  one, and **Remix** it into your own.
- Undo / redo, mobile-friendly (drawer + FAB), keyboard-free.

## Run it

```bash
npm install
npm run dev
```

- Web app: <http://localhost:5173>
- API (auto-started alongside): <http://localhost:3001>

`npm run dev` runs both the Vite frontend and the Express API together. Vite proxies
`/api` to the backend.

## Tech

| Layer | Choice |
|-------|--------|
| Frontend | React 18 + TypeScript + Vite |
| Styling | Tailwind v4 + custom CSS variables |
| State | Zustand (with undo/redo history) |
| Export | `html-to-image`, `jspdf`, `gifenc` |
| Share | `lz-string` URL encoding + REST API |
| Vision | `@tensorflow-models/coco-ssd`, `@imgly/background-removal` (lazy-loaded) |
| Backend | Express + JSON file store (`server/data/boards.json`) |

## Project layout

```
src/
  components/   Pegboard, Item, Sidebar, Toolbar, Inspector, PhotoTrinketModal
  pages/        Editor, Gallery, ViewBoard
  lib/          store (zustand), export, share, vision
  data/         catalog (trinkets, shelves, board colors)
server/
  index.js      REST API + JSON persistence
```

## Notes & next steps

- The gallery store is a JSON file — fine for a prototype. Swap `server/index.js` for a
  real DB (SQLite/Postgres) and object storage for thumbnails before scaling.
- Vision models download on first use (~a few MB); the modal shows a loading state.
- Ideas: real-time cursors, drag trinkets directly from the sidebar, hand-drawn SVG
  trinkets, board backgrounds/wallpaper, accounts.
