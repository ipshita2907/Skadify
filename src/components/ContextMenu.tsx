import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useBoard } from "../lib/store";

const MOD = typeof navigator !== "undefined" && /mac/i.test(navigator.platform) ? "⌘" : "Ctrl+";

type Row =
  | "divider"
  | { label: string; run: () => void; hint?: string; danger?: boolean; disabled?: boolean };

export function ContextMenu({
  x,
  y,
  itemId,
  onClose,
}: {
  x: number;
  y: number;
  itemId: string;
  onClose: () => void;
}) {
  const duplicateItem = useBoard((s) => s.duplicateItem);
  const copySelection = useBoard((s) => s.copySelection);
  const pasteClipboard = useBoard((s) => s.pasteClipboard);
  const bringToFront = useBoard((s) => s.bringToFront);
  const sendToBack = useBoard((s) => s.sendToBack);
  const bringForward = useBoard((s) => s.bringForward);
  const sendBackward = useBoard((s) => s.sendBackward);
  const removeItem = useBoard((s) => s.removeItem);
  const clipboard = useBoard((s) => s.clipboard);
  const undo = useBoard((s) => s.undo);
  const canUndo = useBoard((s) => s.past.length > 0);
  const groupSelection = useBoard((s) => s.groupSelection);
  const ungroupSelection = useBoard((s) => s.ungroupSelection);
  const canGroup = useBoard((s) => {
    const sel = s.items.filter((i) => s.selectedIds.includes(i.id));
    return sel.length > 1 && !(sel[0].groupId && sel.every((i) => i.groupId === sel[0].groupId));
  });
  const canUngroup = useBoard((s) => s.items.some((i) => i.groupId && s.selectedIds.includes(i.id)));

  const menuRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: x, top: y });

  // keep the menu on screen
  useLayoutEffect(() => {
    const el = menuRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const left = Math.min(x, window.innerWidth - r.width - 8);
    const top = Math.min(y, window.innerHeight - r.height - 8);
    setPos({ left: Math.max(8, left), top: Math.max(8, top) });
  }, [x, y]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const act = (fn: () => void) => () => {
    fn();
    onClose();
  };

  const rows: Row[] = [
    { label: "Undo", hint: `${MOD}Z`, run: act(undo), disabled: !canUndo },
    "divider",
    { label: "Duplicate", run: act(() => duplicateItem(itemId)) },
    { label: "Copy", hint: `${MOD}C`, run: act(copySelection) },
    { label: "Paste", hint: `${MOD}V`, run: act(pasteClipboard), disabled: !clipboard.length },
    "divider",
    { label: "Group", hint: `${MOD}G`, run: act(groupSelection), disabled: !canGroup },
    { label: "Ungroup", hint: `⇧${MOD}G`, run: act(ungroupSelection), disabled: !canUngroup },
    "divider",
    { label: "Bring to front", run: act(() => bringToFront(itemId)) },
    { label: "Bring forward", run: act(() => bringForward(itemId)) },
    { label: "Send backward", run: act(() => sendBackward(itemId)) },
    { label: "Send to back", run: act(() => sendToBack(itemId)) },
    "divider",
    { label: "Delete", hint: "⌫", run: act(() => removeItem(itemId)), danger: true },
  ];

  return createPortal(
    <div
      className="fixed inset-0 z-[70]"
      onPointerDown={onClose}
      onContextMenu={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div
        ref={menuRef}
        className="card absolute py-1.5"
        style={{ left: pos.left, top: pos.top, width: 210 }}
        onPointerDown={(e) => e.stopPropagation()}
        onContextMenu={(e) => e.preventDefault()}
      >
        {rows.map((row, i) =>
          row === "divider" ? (
            <div key={i} className="my-1 h-px mx-2" style={{ background: "var(--line)" }} />
          ) : (
            <button
              key={i}
              className="w-full text-left px-3 py-1.5 rounded-lg text-[13px] font-semibold flex items-center justify-between gap-4 transition disabled:opacity-40 disabled:cursor-default hover:bg-[color:var(--bg)] disabled:hover:bg-transparent"
              style={{ color: row.danger ? "#c0392b" : "var(--ink)" }}
              disabled={row.disabled}
              onClick={row.run}
            >
              <span>{row.label}</span>
              {row.hint && (
                <span className="text-[11px] tabular-nums" style={{ color: "var(--muted)" }}>
                  {row.hint}
                </span>
              )}
            </button>
          )
        )}
      </div>
    </div>,
    document.body
  );
}
