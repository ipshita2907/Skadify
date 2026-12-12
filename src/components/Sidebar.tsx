import { useEffect, useRef, useState } from "react";
import {
  CATALOG,
  ATTACHMENTS,
  NOTES,
  MADE_BY_YOU,
  trinketOfTheDay,
} from "../data/catalog";
import { isWashi, isAlnum, isLego } from "../data/catalog";
import { LegoPiece } from "./LegoPiece";
import { useBoard, type CustomTrinket } from "../lib/store";
import { AttachmentArt, WashiTape } from "./Item";
import { CropTrinketModal } from "./CropTrinketModal";

type Tab = "trinkets" | "attachments" | "notes" | "books" | "music" | "polaroids";

const TABS: { id: Tab; label: string }[] = [
  { id: "trinkets", label: "Trinkets" },
  { id: "attachments", label: "Attachments" },
  { id: "notes", label: "Notes" },
  { id: "books", label: "Books" },
  { id: "music", label: "Music" },
  { id: "polaroids", label: "Polaroids" },
];

/** little wooden shelf icon that matches the shelves on the board */
function ShelfIcon() {
  return (
    <span style={{ display: "inline-block", width: 28 }}>
      <span
        className="shelf-top"
        style={{ display: "block", height: 6, borderRadius: "2px 2px 1px 1px" }}
      />
      <span style={{ display: "flex", justifyContent: "space-between", padding: "0 4px" }}>
        <span className="shelf-bracket" style={{ width: 4, height: 7, borderRadius: "0 0 1px 1px" }} />
        <span className="shelf-bracket" style={{ width: 4, height: 7, borderRadius: "0 0 1px 1px" }} />
      </span>
    </span>
  );
}

/** tiny yellow sticky note icon */
function NoteIcon() {
  return (
    <span
      style={{
        display: "inline-block",
        position: "relative",
        width: 22,
        height: 22,
        background: "#ffe486",
        borderRadius: 3,
        transform: "rotate(-6deg)",
        boxShadow: "0 2px 4px rgba(0,0,0,0.22)",
      }}
    >
      <span
        style={{
          position: "absolute",
          top: -3,
          left: "50%",
          transform: "translateX(-50%) rotate(-5deg)",
          width: 13,
          height: 5,
          background: "rgba(255,255,255,0.65)",
          borderRadius: 1,
        }}
      />
      {/* a couple of "written" lines */}
      <span style={{ position: "absolute", left: 4, right: 4, top: 9, height: 2, background: "rgba(120,95,25,0.35)", borderRadius: 2 }} />
      <span style={{ position: "absolute", left: 4, right: 8, top: 14, height: 2, background: "rgba(120,95,25,0.35)", borderRadius: 2 }} />
    </span>
  );
}

/** tiny polaroid frame icon */
function PolaroidIcon() {
  return (
    <span
      aria-hidden="true"
      style={{
        display: "inline-block",
        width: 22,
        height: 26,
        background: "#fdfcf8",
        padding: "2px 2px 7px",
        borderRadius: 1.5,
        boxShadow: "0 1px 3px rgba(0,0,0,0.3)",
        transform: "rotate(-6deg)",
      }}
    >
      <span
        style={{
          display: "block",
          width: "100%",
          height: "100%",
          background: "linear-gradient(160deg, #8fc1e3 0 45%, #6aa26a 46% 100%)",
        }}
      />
    </span>
  );
}

function TabIcon({ id }: { id: Tab }) {
  if (id === "attachments") return <ShelfIcon />;
  if (id === "notes") return <NoteIcon />;
  if (id === "books") return <span style={{ fontSize: 20, lineHeight: 1 }}>📚</span>;
  if (id === "music") return <span style={{ fontSize: 20, lineHeight: 1 }}>💿</span>;
  if (id === "polaroids") return <PolaroidIcon />;
  return <span style={{ fontSize: 22, lineHeight: 1 }}>🪴</span>;
}

/** Horizontal scroller: hidden scrollbar + a blurred white "more →" fade
 *  on the right edge that shows only while there's more content to scroll to. */
function HScroller({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  const update = () => {
    const el = ref.current;
    if (el) setMore(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
  };
  useEffect(() => {
    update();
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener("resize", update);
    // re-measure after fonts/layout settle (and when the rail becomes visible)
    const t = setTimeout(update, 300);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", update);
      clearTimeout(t);
    };
  }, []);
  return (
    <div className="relative">
      <div ref={ref} className={`overflow-x-auto hide-scrollbar ${className}`} onScroll={update}>
        {children}
      </div>
      {more && (
        <div className="hscroll-fade" aria-hidden="true">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 6l6 6-6 6" />
          </svg>
        </div>
      )}
    </div>
  );
}

export function Sidebar({
  onAddPhoto,
  onAddBook,
  onAddMusic,
  onAddPolaroid,
}: {
  onAddPhoto: () => void;
  onAddBook: () => void;
  onAddMusic: () => void;
  onAddPolaroid: () => void;
}) {
  const [tab, setTab] = useState<Tab>("trinkets");
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [detailCat, setDetailCat] = useState<string | null>(null);
  const [cropping, setCropping] = useState<CustomTrinket | null>(null);
  const toggleCat = (id: string) =>
    setCollapsed((c) => ({ ...c, [id]: !c[id] }));

  const addTrinket = useBoard((s) => s.addTrinket);
  const addCustomTrinket = useBoard((s) => s.addCustomTrinket);
  const addShelf = useBoard((s) => s.addShelf);
  const addNote = useBoard((s) => s.addNote);
  const customTrinkets = useBoard((s) => s.customTrinkets);
  const removeCustom = useBoard((s) => s.removeCustom);

  const botd = trinketOfTheDay();
  const detail = detailCat ? CATALOG.find((c) => c.id === detailCat) ?? null : null;

  /** render one trinket glyph (emoji / washi tape / marker letter) */
  const trinketGlyph = (kind: string) =>
    isWashi(kind) ? (
      <WashiTape kind={kind} width={48} />
    ) : isLego(kind) ? (
      <LegoPiece kind={kind} fit={42} />
    ) : isAlnum(kind) ? (
      <span className="alnum-glyph">{kind}</span>
    ) : (
      kind
    );

  return (
    <aside className="flex h-full w-full">
      {/* left rail: three section tabs */}
      <nav
        className="flex flex-col gap-1.5 py-3 px-1 border-r shrink-0"
        style={{ borderColor: "var(--line)", width: 76 }}
      >
        {TABS.map((t) => {
          const on = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`theme-tab flex flex-col items-center justify-center gap-1 rounded-xl py-2.5 transition ${on ? "on" : ""}`}
              style={{ minHeight: 60 }}
            >
              <span className="grid place-items-center" style={{ height: 24 }}>
                <TabIcon id={t.id} />
              </span>
              <span
                className="font-bold uppercase text-center leading-tight"
                style={{ fontSize: 9, letterSpacing: "-0.02em" }}
              >
                {t.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* content panel */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* "See all" detail: one category, every trinket in a full grid */}
        {tab === "trinkets" && detail && (
          <>
            <div className="flex items-center gap-2 px-3 py-3 border-b" style={{ borderColor: "var(--line)" }}>
              <button
                className="grid place-items-center w-7 h-7 rounded-full hover:bg-[color:var(--bg)] transition shrink-0"
                onClick={() => setDetailCat(null)}
                title="Back to all categories"
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="var(--ink)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 12H5" />
                  <path d="M12 19l-7-7 7-7" />
                </svg>
              </button>
              <span className="font-display font-bold text-[16px] flex items-center gap-1.5 min-w-0">
                <span style={{ fontSize: 16, lineHeight: 1 }}>{detail.icon}</span>
                <span className="truncate">{detail.name}</span>
              </span>
            </div>
            <div className="flex-1 panel-scroll px-3 py-3">
              {detail.id === MADE_BY_YOU ? (
                customTrinkets.length === 0 ? (
                  <p className="text-[12px]" style={{ color: "var(--muted)" }}>
                    No uploads yet — add your own with the button below.
                  </p>
                ) : (
                  <div className="grid grid-cols-3 gap-2.5">
                    {customTrinkets.map((u) => (
                      <div key={u.id} className="relative group">
                        <button className="sidebar-item !p-1.5 w-full" title={u.label} onClick={() => addCustomTrinket(u.src, u.label)}>
                          <img src={u.src} alt={u.label} className="max-h-[46px] w-auto object-contain" />
                        </button>
                        <button className="absolute -top-1.5 -left-1.5 w-5 h-5 rounded-full grid place-items-center opacity-0 group-hover:opacity-100 transition" style={{ background: "var(--accent)", color: "#fff" }} title="Crop this trinket" onClick={() => setCropping(u)}>
                          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M6 2v14a2 2 0 0 0 2 2h14" /><path d="M18 22V8a2 2 0 0 0-2-2H2" /></svg>
                        </button>
                        <button className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full text-[11px] grid place-items-center opacity-0 group-hover:opacity-100 transition" style={{ background: "var(--ink)", color: "#fff" }} title="Remove from palette" onClick={() => removeCustom(u.id)}>✕</button>
                      </div>
                    ))}
                  </div>
                )
              ) : (
                <div className="grid grid-cols-3 gap-2.5">
                  {detail.items.map((t) => (
                    <button
                      key={t.kind + t.label}
                      className="sidebar-item pop"
                      title={t.label}
                      onClick={() => addTrinket(t.kind, t.label)}
                    >
                      {trinketGlyph(t.kind)}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="p-3 border-t" style={{ borderColor: "var(--line)" }}>
              <button className="btn btn-primary w-full justify-center" onClick={onAddPhoto}>
                <span>📸</span> Add your own trinket
              </button>
            </div>
          </>
        )}

        {tab === "trinkets" && !detail && (
          <>
            {/* every category is a section: a header + a 2-row, horizontally
                scrolling strip of its trinkets (collapsible) */}
            <div className="flex-1 panel-scroll py-1">
              {CATALOG.map((c) => {
                const open = !collapsed[c.id];
                return (
                  <section key={c.id} className="border-b" style={{ borderColor: "var(--line)" }}>
                    <div className="flex items-center gap-2 px-3 py-2.5">
                      <button
                        className="flex items-center gap-1.5 min-w-0 hover:opacity-70 transition"
                        onClick={() => toggleCat(c.id)}
                      >
                        <span style={{ fontSize: 15, lineHeight: 1 }}>{c.icon}</span>
                        <span className="font-display font-bold text-[14px]">{c.name}</span>
                        <span className="shrink-0 grid place-items-center" style={{ width: 18, height: 18 }}>
                          <svg
                            width="13"
                            height="13"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="var(--muted)"
                            strokeWidth="2.6"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            style={{ transform: open ? "none" : "rotate(-90deg)", transition: "transform 0.18s ease" }}
                          >
                            <path d="M6 9l6 6 6-6" />
                          </svg>
                        </span>
                      </button>
                      <button
                        className="ml-auto shrink-0 text-[10px] font-semibold transition hover:underline"
                        style={{ color: "var(--muted)" }}
                        onClick={() => setDetailCat(c.id)}
                      >
                        See all
                      </button>
                    </div>

                    {open && c.id === MADE_BY_YOU && (
                      <div className="px-3 pb-3 flex flex-col gap-3">
                        <div className="card p-3 flex items-center gap-3" style={{ background: "linear-gradient(120deg,#fff7ed,#fff)" }}>
                          <div className="text-[30px] leading-none">{botd.kind}</div>
                          <div className="min-w-0 flex-1">
                            <div className="text-[10px] font-bold uppercase tracking-wide" style={{ color: "var(--accent)" }}>
                              Trinket of the day
                            </div>
                            <div className="font-bold truncate">{botd.label}</div>
                          </div>
                          <button className="chip active" onClick={() => addTrinket(botd.kind, botd.label)}>Add</button>
                        </div>
                        {customTrinkets.length === 0 ? (
                          <p className="text-[12px]" style={{ color: "var(--muted)" }}>
                            Snap a photo below — your cut-out trinkets are saved here so you can reuse them.
                          </p>
                        ) : (
                          <HScroller className="-mx-1 px-1">
                            <div className="grid grid-flow-col grid-rows-2 auto-cols-max gap-2 w-max">
                              {customTrinkets.map((u) => (
                                <div key={u.id} className="relative group" style={{ width: 58 }}>
                                  <button className="sidebar-item !p-1.5 w-full" title={u.label} onClick={() => addCustomTrinket(u.src, u.label)}>
                                    <img src={u.src} alt={u.label} className="max-h-[42px] w-auto object-contain" />
                                  </button>
                                  <button className="absolute -top-1.5 -left-1.5 w-5 h-5 rounded-full grid place-items-center opacity-0 group-hover:opacity-100 transition" style={{ background: "var(--accent)", color: "#fff" }} title="Crop this trinket" onClick={() => setCropping(u)}>
                                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M6 2v14a2 2 0 0 0 2 2h14" /><path d="M18 22V8a2 2 0 0 0-2-2H2" /></svg>
                                  </button>
                                  <button className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full text-[11px] grid place-items-center opacity-0 group-hover:opacity-100 transition" style={{ background: "var(--ink)", color: "#fff" }} title="Remove from palette" onClick={() => removeCustom(u.id)}>✕</button>
                                </div>
                              ))}
                            </div>
                          </HScroller>
                        )}
                      </div>
                    )}

                    {open && c.id !== MADE_BY_YOU && (
                      <HScroller className="px-3 pb-3">
                        <div className="grid grid-flow-col grid-rows-2 auto-cols-max gap-2 w-max">
                          {c.items.map((t) => (
                            <button
                              key={t.kind + t.label}
                              className="sidebar-item pop"
                              style={{ width: 58, height: 58 }}
                              title={t.label}
                              onClick={() => addTrinket(t.kind, t.label)}
                            >
                              {trinketGlyph(t.kind)}
                            </button>
                          ))}
                        </div>
                      </HScroller>
                    )}
                  </section>
                );
              })}
            </div>

            {/* photo CTA lives with trinkets */}
            <div className="p-3 border-t" style={{ borderColor: "var(--line)" }}>
              <button className="btn btn-primary w-full justify-center" onClick={onAddPhoto}>
                <span>📸</span> Add your own trinket
              </button>
            </div>
          </>
        )}

        {tab === "attachments" && (
          <div className="flex-1 panel-scroll px-3 py-3">
            <h2 className="font-display text-[19px] font-bold mb-1">Attachments</h2>
            <p className="text-[12px] mb-3" style={{ color: "var(--muted)" }}>
              Snap on shelves, rails, baskets, hooks, pins and clips. Drop trinkets onto the
              holders and they'll ride along.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {ATTACHMENTS.map((a) => (
                <button
                  key={a.kind}
                  className="card flex flex-col items-center justify-end gap-2 p-3 hover:shadow-lg transition"
                  style={{ minHeight: 104 }}
                  onClick={() => addShelf(a.kind, a.width)}
                  title={a.label}
                >
                  <div className="flex-1 grid place-items-center" style={{ filter: "drop-shadow(0 4px 4px rgba(50,35,15,0.22))" }}>
                    <AttachmentArt
                      kind={a.kind}
                      id=""
                      holds={false}
                      width={a.sizable ? Math.min(a.width, 84) : a.width}
                    />
                  </div>
                  <span className="text-[12px] font-semibold text-center leading-tight">
                    {a.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {tab === "notes" && (
          <div className="flex-1 panel-scroll px-3 py-3">
            <h2 className="font-display text-[19px] font-bold mb-1">Notes</h2>
            <p className="text-[12px] mb-3" style={{ color: "var(--muted)" }}>
              Add a note, then double-click it to write.
            </p>
            <div className="grid grid-cols-3 gap-2.5">
              {NOTES.map((n) => (
                <button
                  key={n.kind}
                  className="pop rounded-[6px] aspect-square grid place-items-center overflow-hidden hover:-translate-y-0.5 transition"
                  style={{
                    background: n.bg,
                    color: n.ink,
                    boxShadow: "0 4px 10px -4px rgba(60,45,30,0.4)",
                    transform: `rotate(${(NOTES.indexOf(n) % 2 ? 1 : -1) * 2}deg)`,
                  }}
                  title={n.label}
                  onClick={() => addNote(n.kind)}
                >
                  <span className="text-[22px] leading-none">✎</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {tab === "books" && (
          <div className="flex-1 panel-scroll px-3 py-3 flex flex-col">
            <h2 className="font-display text-[19px] font-bold mb-1">Books</h2>
            <p className="text-[12px] mb-4" style={{ color: "var(--muted)" }}>
              Add a book to your board — type a title or upload a cover, pick how it sits
              (cover, angled, or spine), and add a link.
            </p>
            <button className="btn btn-primary w-full justify-center" onClick={onAddBook}>
              <span>📚</span> Add a book
            </button>
          </div>
        )}

        {tab === "music" && (
          <div className="flex-1 panel-scroll px-3 py-3 flex flex-col">
            <h2 className="font-display text-[19px] font-bold mb-1">Music</h2>
            <p className="text-[12px] mb-4" style={{ color: "var(--muted)" }}>
              Add a vinyl record — type a title or upload a cover, pick the sleeve and
              vinyl colors, and paste a Spotify, Apple Music, or YouTube link. Click the
              record on the board to play it.
            </p>
            <button className="btn btn-primary w-full justify-center" onClick={onAddMusic}>
              <span>💿</span> Add a record
            </button>
          </div>
        )}

        {tab === "polaroids" && (
          <div className="flex-1 panel-scroll px-3 py-3 flex flex-col">
            <h2 className="font-display text-[19px] font-bold mb-1">Polaroids</h2>
            <p className="text-[12px] mb-4" style={{ color: "var(--muted)" }}>
              Upload your own photos — they get printed as polaroids. Pick a size
              (mini, square, or wide), add a caption, and pin them to your board.
            </p>
            <button className="btn btn-primary w-full justify-center" onClick={onAddPolaroid}>
              <span>📸</span> Add polaroids
            </button>
          </div>
        )}
      </div>

      {cropping && (
        <CropTrinketModal trinket={cropping} onClose={() => setCropping(null)} />
      )}
    </aside>
  );
}
