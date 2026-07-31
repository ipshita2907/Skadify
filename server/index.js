import express from "express";
import cors from "cors";
import { randomBytes } from "node:crypto";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, "data");
const DB_FILE = join(DATA_DIR, "boards.json");
// Single shared admin secret that gates board deletion. Set ADMIN_KEY in the
// server's environment in production; the dev fallback is only for local use.
const ADMIN_KEY = process.env.ADMIN_KEY || "curio-dev-admin";

async function load() {
  if (!existsSync(DB_FILE)) return [];
  try {
    return JSON.parse(await readFile(DB_FILE, "utf8"));
  } catch {
    return [];
  }
}

async function save(rows) {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(DB_FILE, JSON.stringify(rows, null, 2));
}

const shortId = () => randomBytes(5).toString("hex");

const app = express();
app.use(cors());
app.use(express.json({ limit: "20mb" }));

// list (lightweight — omit heavy board data)
app.get("/api/boards", async (_req, res) => {
  const rows = await load();
  const list = rows
    .map((r) => ({
      id: r.id,
      title: r.title,
      author: r.author,
      thumbnail: r.thumbnail,
      createdAt: r.createdAt,
      likes: r.likes || 0,
    }))
    .sort((a, b) => b.createdAt - a.createdAt);
  res.json(list);
});

// full board
app.get("/api/boards/:id", async (req, res) => {
  const rows = await load();
  const row = rows.find((r) => r.id === req.params.id);
  if (!row) return res.status(404).json({ error: "not found" });
  res.json(row);
});

// create
app.post("/api/boards", async (req, res) => {
  const { title, author, data, thumbnail } = req.body || {};
  if (!data || !Array.isArray(data.items)) {
    return res.status(400).json({ error: "invalid board" });
  }
  const rows = await load();
  const row = {
    id: shortId(),
    title: String(title || "Untitled").slice(0, 80),
    author: String(author || "Anonymous").slice(0, 40),
    data,
    thumbnail: String(thumbnail || ""),
    createdAt: Date.now(),
    likes: 0,
  };
  rows.push(row);
  await save(rows);
  res.json({ id: row.id });
});

// like
app.post("/api/boards/:id/like", async (req, res) => {
  const rows = await load();
  const row = rows.find((r) => r.id === req.params.id);
  if (!row) return res.status(404).json({ error: "not found" });
  row.likes = (row.likes || 0) + 1;
  await save(rows);
  res.json({ likes: row.likes });
});

// delete — owner only, gated by the admin key (enforced here, not in the UI)
app.delete("/api/boards/:id", async (req, res) => {
  if (req.header("x-admin-key") !== ADMIN_KEY) {
    return res.status(403).json({ error: "forbidden" });
  }
  const rows = await load();
  const next = rows.filter((r) => r.id !== req.params.id);
  if (next.length === rows.length) return res.status(404).json({ error: "not found" });
  await save(next);
  res.json({ ok: true });
});

// Mounted as Vite dev middleware in development (single port, no collisions).
// When run directly (`node server/index.js`) it listens standalone AND serves
// the built frontend from ../dist — this is the production/deploy entrypoint
// (e.g. on Render). In dev, Vite serves the frontend, so this block is skipped.
const isMain =
  process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const DIST_DIR = join(__dirname, "..", "dist");
  if (existsSync(DIST_DIR)) {
    // serve hashed assets, then fall back to index.html for client-side routes
    // (/, /gallery, /b/:id) — anything that isn't an /api call
    app.use(express.static(DIST_DIR));
    app.get("*", (req, res, next) => {
      if (req.path.startsWith("/api/")) return next();
      res.sendFile(join(DIST_DIR, "index.html"));
    });
  }
  const PORT = process.env.API_PORT || process.env.PORT || 3001;
  app.listen(PORT, () => {
    console.log(`[skadis] server listening on http://localhost:${PORT}`);
  });
}

export default app;
