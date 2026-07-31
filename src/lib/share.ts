import LZString from "lz-string";
import type { BoardState, GalleryEntry } from "../types";

/** Encode board into a URL-safe hash for instant, server-free sharing. */
export function encodeBoard(state: BoardState): string {
  const payload = JSON.stringify({
    t: state.title,
    a: state.author,
    c: state.boardColor,
    i: state.items,
    cp: state.captionPos ?? null,
  });
  return LZString.compressToEncodedURIComponent(payload);
}

export function decodeBoard(hash: string): Partial<BoardState> | null {
  try {
    const json = LZString.decompressFromEncodedURIComponent(hash);
    if (!json) return null;
    const d = JSON.parse(json);
    return { title: d.t, author: d.a, boardColor: d.c, items: d.i, captionPos: d.cp ?? null };
  } catch {
    return null;
  }
}

// ---- server gallery ----
export async function publishBoard(
  state: BoardState,
  thumbnail: string
): Promise<{ id: string }> {
  const res = await fetch("/api/boards", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      title: state.title,
      author: state.author || "Anonymous",
      data: { title: state.title, author: state.author, boardColor: state.boardColor, boardImage: state.boardImage ?? null, items: state.items, captionPos: state.captionPos ?? null },
      thumbnail,
    }),
  });
  if (!res.ok) throw new Error("Failed to publish");
  return res.json();
}

export async function fetchGallery(): Promise<GalleryEntry[]> {
  const res = await fetch("/api/boards");
  if (!res.ok) throw new Error("Failed to load gallery");
  return res.json();
}

export async function fetchBoard(id: string): Promise<BoardState> {
  const res = await fetch(`/api/boards/${id}`);
  if (!res.ok) throw new Error("Board not found");
  const row = await res.json();
  return row.data as BoardState;
}

export async function likeBoard(id: string): Promise<{ likes: number }> {
  const res = await fetch(`/api/boards/${id}/like`, { method: "POST" });
  return res.json();
}

// ---- owner-only admin (single shared key, no accounts) ----
const ADMIN_STORAGE = "curio:admin-key";

export function getAdminKey(): string | null {
  try {
    return localStorage.getItem(ADMIN_STORAGE);
  } catch {
    return null;
  }
}

export function setAdminKey(key: string | null) {
  try {
    if (key) localStorage.setItem(ADMIN_STORAGE, key);
    else localStorage.removeItem(ADMIN_STORAGE);
  } catch {
    /* ignore */
  }
}

/** Delete a gallery board. Requires the admin key; the server rejects (403) without it. */
export async function deleteBoard(id: string): Promise<void> {
  const res = await fetch(`/api/boards/${id}`, {
    method: "DELETE",
    headers: { "x-admin-key": getAdminKey() ?? "" },
  });
  if (res.status === 403) throw new Error("forbidden");
  if (!res.ok) throw new Error("Failed to delete");
}
