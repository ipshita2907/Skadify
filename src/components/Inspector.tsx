import { useBoard } from "../lib/store";
import { ATTACHMENT_MAP } from "../data/catalog";
import { DEFAULT_SHADOW } from "../types";

function Slider({
  label,
  hint,
  value,
  min,
  max,
  step,
  format,
  onChange,
}: {
  label: string;
  hint: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format: (v: number) => string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="flex flex-col gap-1" title={hint}>
      <span className="flex items-center justify-between gap-3">
        <span className="text-[11px] font-bold uppercase tracking-wide" style={{ color: "var(--muted)" }}>
          {label}
        </span>
        <span className="text-[11px] font-bold tabular-nums" style={{ color: "var(--ink)" }}>
          {format(value)}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ width: 116 }}
      />
    </label>
  );
}

export function Inspector() {
  const selectedIds = useBoard((s) => s.selectedIds);
  const item = useBoard((s) =>
    s.selectedIds.length === 1 ? s.items.find((i) => i.id === s.selectedIds[0]) : undefined
  );
  const updateItem = useBoard((s) => s.updateItem);
  const duplicateItem = useBoard((s) => s.duplicateItem);
  const removeItem = useBoard((s) => s.removeItem);
  const copySelection = useBoard((s) => s.copySelection);
  const removeSelection = useBoard((s) => s.removeSelection);
  const groupSelection = useBoard((s) => s.groupSelection);
  const ungroupSelection = useBoard((s) => s.ungroupSelection);
  // the selection is exactly one existing group → offer Ungroup, otherwise Group
  const isOneGroup = useBoard((s) => {
    const sel = s.items.filter((i) => s.selectedIds.includes(i.id));
    return sel.length > 1 && !!sel[0].groupId && sel.every((i) => i.groupId === sel[0].groupId);
  });

  if (selectedIds.length === 0) return null;

  // multi-select: a compact bar with group actions
  if (selectedIds.length > 1) {
    return (
      <div
        className="card absolute left-1/2 -translate-x-1/2 bottom-4 z-30 flex items-center gap-4 px-4 py-2.5 justify-center"
        style={{ pointerEvents: "auto", background: "var(--card)" }}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <span className="text-[13px] font-bold">{selectedIds.length} selected</span>
        <div className="w-px h-8" style={{ background: "var(--line)" }} />
        <div className="flex items-center gap-2">
          {isOneGroup ? (
            <button className="chip flex-col !py-1 !px-2.5 gap-0" title="Ungroup (⇧⌘/Ctrl+Shift G)" onClick={ungroupSelection}>
              <span className="text-[15px] leading-tight">⬚</span>
              <span className="text-[9px] font-bold uppercase" style={{ color: "var(--muted)" }}>Ungroup</span>
            </button>
          ) : (
            <button className="chip flex-col !py-1 !px-2.5 gap-0" title="Group (⌘/Ctrl G)" onClick={groupSelection}>
              <span className="text-[15px] leading-tight">▣</span>
              <span className="text-[9px] font-bold uppercase" style={{ color: "var(--muted)" }}>Group</span>
            </button>
          )}
          <button className="chip flex-col !py-1 !px-2.5 gap-0" title="Copy" onClick={copySelection}>
            <span className="text-[15px] leading-tight">⧉</span>
            <span className="text-[9px] font-bold uppercase" style={{ color: "var(--muted)" }}>Copy</span>
          </button>
          <button className="chip flex-col !py-1 !px-2.5 gap-0" title="Delete all" onClick={removeSelection}>
            <span className="text-[15px] leading-tight">🗑️</span>
            <span className="text-[9px] font-bold uppercase" style={{ color: "#c0392b" }}>Delete</span>
          </button>
        </div>
      </div>
    );
  }

  if (!item) return null;

  const meta = item.type === "shelf" ? ATTACHMENT_MAP[item.kind] : undefined;
  // sizable attachments show a width slider; everything else shows rotation
  const showWidth = item.type === "shelf" && (meta ? meta.sizable : true);
  const typeName =
    item.type === "shelf"
      ? meta?.label ?? "Attachment"
      : item.type === "note"
        ? "Note"
        : item.type === "book"
          ? item.text || "Book"
          : item.type === "vinyl"
            ? item.text || "Record"
            : item.type === "polaroid"
              ? item.text || "Polaroid"
            : item.label || "Trinket";

  return (
    <div
      className="card absolute left-1/2 -translate-x-1/2 bottom-4 z-30 flex items-center gap-4 px-4 py-2.5 flex-wrap justify-center max-w-[94%]"
      style={{ pointerEvents: "auto", background: "var(--card)" }}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <span className="text-[13px] font-bold max-w-[130px] truncate">{typeName}</span>

      <div className="w-px h-8 hidden sm:block" style={{ background: "var(--line)" }} />

      <Slider
        label="Size"
        hint="Make it bigger or smaller"
        value={item.scale}
        min={0.4}
        max={2.6}
        step={0.05}
        format={(v) => `${Math.round(v * 100)}%`}
        onChange={(v) => updateItem(item.id, { scale: v })}
      />

      {showWidth ? (
        <Slider
          label={meta?.sizeLabel ?? "Length"}
          hint={meta?.sizeLabel === "Width" ? "How wide it is" : "How long it is"}
          value={item.width ?? 220}
          min={80}
          max={480}
          step={5}
          format={(v) => `${Math.round(v)}px`}
          onChange={(v) => updateItem(item.id, { width: v })}
        />
      ) : (
        <Slider
          label="Rotation"
          hint="Tilt it left or right"
          value={item.rotation}
          min={-45}
          max={45}
          step={1}
          format={(v) => `${Math.round(v)}°`}
          onChange={(v) => updateItem(item.id, { rotation: v })}
        />
      )}

      {item.type === "book" && (
        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-bold uppercase tracking-wide" style={{ color: "var(--muted)" }}>
            Orientation
          </span>
          <div className="flex gap-1">
            {(["cover", "angled", "spine"] as const).map((o) => (
              <button
                key={o}
                className={`chip !px-2 !py-1 text-[11px] ${(item.orientation ?? "cover") === o ? "active" : ""}`}
                onClick={() => updateItem(item.id, { orientation: o })}
              >
                {o[0].toUpperCase() + o.slice(1)}
              </button>
            ))}
          </div>
        </label>
      )}

      {(item.type === "trinket" || item.type === "polaroid") && (
        <Slider
          label="Shadow"
          hint="How much it lifts off the board"
          value={item.shadow ?? DEFAULT_SHADOW}
          min={0}
          max={2}
          step={0.05}
          format={(v) => `${Math.round(v * 100)}%`}
          onChange={(v) => updateItem(item.id, { shadow: v })}
        />
      )}

      <div className="w-px h-8" style={{ background: "var(--line)" }} />

      <div className="flex items-center gap-2">
        <button className="chip flex-col !py-1 !px-2.5 gap-0" title="Duplicate" onClick={() => duplicateItem(item.id)}>
          <span className="text-[15px] leading-tight">⧉</span>
          <span className="text-[9px] font-bold uppercase" style={{ color: "var(--muted)" }}>Copy</span>
        </button>
        <button className="chip flex-col !py-1 !px-2.5 gap-0" title="Delete" onClick={() => removeItem(item.id)}>
          <span className="text-[15px] leading-tight">🗑️</span>
          <span className="text-[9px] font-bold uppercase" style={{ color: "#c0392b" }}>Delete</span>
        </button>
      </div>
    </div>
  );
}
