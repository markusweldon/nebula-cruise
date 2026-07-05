import { useEffect, useRef, useState } from "react";
import { PAGE_SIZE, resolveNasaAsset, searchNasa, type NasaItem } from "../lib/nasa";
import { safeImageUrl } from "../lib/safeUrl";
import { decodeImage } from "../engine/tunnel";

interface Props {
  open: boolean;
  onClose: () => void;
  onApply: (texture: string, label: string) => void;
  onError: (msg: string) => void;
}

const CHIPS: Array<[label: string, query: string]> = [
  ["Nebula", "nebula"],
  ["Galaxy", "galaxy"],
  ["Hubble", "hubble deep field"],
  ["Webb", "webb nebula"],
  ["Supernova", "supernova remnant"],
];

const pillBtn =
  "cursor-pointer rounded-full border border-white/10 bg-white/5 px-4 py-2 font-display text-[0.65rem] tracking-wider text-white transition hover:border-[var(--accent)] hover:bg-white/10 active:scale-95 disabled:cursor-default disabled:opacity-35 disabled:hover:border-white/10 disabled:hover:bg-white/5";

export function GalaxyPicker({ open, onClose, onApply, onError }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState("nebula");
  const [page, setPage] = useState(1);
  const [totalHits, setTotalHits] = useState(0);
  const [items, setItems] = useState<NasaItem[] | null>(null); // null = never searched
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null); // thumb being decoded/applied
  const [url, setUrl] = useState("");
  const [applyBusy, setApplyBusy] = useState(false);

  // Sync the native <dialog> with the `open` prop; lock body scroll while open.
  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open && !dlg.open) {
      dlg.showModal();
      document.body.style.overflow = "hidden";
      // Autofocus only where it won't shove a software keyboard into the view
      if (matchMedia("(pointer: fine)").matches) searchRef.current?.focus();
      if (items === null) void runSearch("nebula", 1);
    } else if (!open && dlg.open) {
      dlg.close();
    }
    if (!open) document.body.style.overflow = "";
    return () => {
      document.body.style.overflow = "";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  async function runSearch(q: string, p: number) {
    if (!q) return;
    setQuery(q);
    setPage(p);
    setLoading(true);
    setFailed(false);
    try {
      const res = await searchNasa(q, p);
      setItems(res.items);
      setTotalHits(res.totalHits);
    } catch {
      setItems([]);
      setTotalHits(0);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }

  async function applyTexture(rawUrl: string, label: string, busyKey: string) {
    setBusyId(busyKey);
    try {
      const safe = safeImageUrl(rawUrl.replace(/^http:\/\//i, "https://"));
      if (!safe) {
        onError("That image couldn't be used — try another.");
        return;
      }
      // Decode fully before touching the walls: no half-loaded texture pop-in,
      // and failures surface here instead of as a black tunnel.
      if (!(await decodeImage(safe))) {
        onError("That image wouldn't load — check it points straight at an image.");
        return;
      }
      onApply(safe, label);
    } finally {
      setBusyId(null);
    }
  }

  async function pickThumb(item: NasaItem) {
    if (busyId) return;
    setBusyId(item.id);
    const best = await resolveNasaAsset(item.id, item.thumb);
    await applyTexture(best, item.title || "NASA Galaxy", item.id);
  }

  async function applyUrlOrFile() {
    if (applyBusy) return;
    const file = fileRef.current?.files?.[0];
    if (file) {
      setApplyBusy(true);
      const reader = new FileReader();
      reader.onload = async () => {
        const dataUrl = reader.result as string;
        if (await decodeImage(dataUrl)) {
          onApply(dataUrl, file.name.replace(/\.[^.]+$/, "") || "My Galaxy");
        } else {
          onError("Couldn't read that file as an image.");
        }
        setApplyBusy(false);
      };
      reader.onerror = () => {
        onError("Couldn't read that file.");
        setApplyBusy(false);
      };
      reader.readAsDataURL(file);
      return;
    }
    const trimmed = url.trim();
    if (!trimmed) {
      onError("Enter a valid http(s) image URL, or choose a file.");
      return;
    }
    setApplyBusy(true);
    await applyTexture(trimmed, "My Galaxy", "__url__");
    setApplyBusy(false);
  }

  const lastPage = totalHits ? Math.ceil(totalHits / PAGE_SIZE) : page;
  const hasPrev = page > 1;
  const hasNext = totalHits ? page < lastPage : (items?.length ?? 0) === PAGE_SIZE;
  const showPager = items !== null && !failed && (hasPrev || hasNext);

  return (
    <dialog
      ref={dialogRef}
      className="picker fixed inset-0 m-auto"
      aria-label="Add a galaxy"
      onClose={() => {
        if (open) onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      <div className="picker-card flex max-h-[86dvh] w-[min(94vw,600px)] flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#101016]/90 text-white shadow-[0_24px_80px_rgba(0,0,0,0.7)] backdrop-blur-2xl">
        <header className="flex items-center justify-between px-6 pb-3 pt-5">
          <h2 className="font-display text-sm tracking-[0.25em]">ADD A GALAXY</h2>
          <button
            type="button"
            id="gxCancel"
            aria-label="Close"
            onClick={onClose}
            className="grid size-9 cursor-pointer place-items-center rounded-full border border-white/10 bg-white/5 text-white/70 transition hover:bg-white/10 hover:text-white"
          >
            ✕
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-6">
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void runSearch(searchRef.current?.value.trim() ?? "", 1);
            }}
          >
            <input
              ref={searchRef}
              type="search"
              id="gxSearch"
              defaultValue={query}
              placeholder="Search NASA — nebula, galaxy, Hubble…"
              className="h-11 min-w-0 flex-1 rounded-full border border-white/10 bg-black/40 px-4 text-sm text-white placeholder:text-white/35 focus:border-[var(--accent)] focus:outline-none"
            />
            <button type="submit" id="gxSearchBtn" className={pillBtn}>
              Search
            </button>
          </form>

          <div className="mt-3 flex flex-wrap gap-2">
            {CHIPS.map(([label, q]) => (
              <button
                key={q}
                type="button"
                className={`gx-chip ${pillBtn} px-3 py-1.5 text-[0.6rem]`}
                onClick={() => void runSearch(q, 1)}
              >
                {label}
              </button>
            ))}
          </div>

          <div
            id="gxResults"
            aria-live="polite"
            className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-4"
          >
            {loading &&
              Array.from({ length: PAGE_SIZE }, (_, i) => (
                <div
                  key={i}
                  className="aspect-square animate-pulse rounded-xl bg-white/[0.06]"
                />
              ))}
            {!loading && failed && (
              <p className="col-span-full py-8 text-center text-xs text-white/50">
                Couldn't reach NASA right now — you can still add by URL or file
                below.
              </p>
            )}
            {!loading && !failed && items !== null && items.length === 0 && (
              <p className="col-span-full py-8 text-center text-xs text-white/50">
                No images found — try another search.
              </p>
            )}
            {!loading &&
              !failed &&
              items?.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  title={item.title}
                  disabled={busyId !== null}
                  onClick={() => void pickThumb(item)}
                  className="gx-thumb relative aspect-square cursor-pointer overflow-hidden rounded-xl border border-transparent bg-black/40 transition hover:border-[var(--accent)] focus-visible:border-[var(--accent)] disabled:cursor-default"
                >
                  <img
                    src={item.thumb}
                    alt={item.title || "galaxy"}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                  {busyId === item.id && (
                    <span className="absolute inset-0 grid place-items-center bg-black/60">
                      <span className="size-6 animate-spin rounded-full border-2 border-white/25 border-t-[var(--accent)]" />
                    </span>
                  )}
                </button>
              ))}
          </div>

          {showPager && (
            <div
              id="gxPager"
              className="mt-4 flex items-center justify-center gap-4 text-[0.7rem] tracking-wider text-white/70"
            >
              <button
                type="button"
                id="gxPrev"
                className={pillBtn}
                disabled={!hasPrev || loading}
                onClick={() => void runSearch(query, page - 1)}
              >
                ‹ Prev
              </button>
              <span id="gxPageNum" aria-live="polite" className="font-display">
                {totalHits ? `Page ${page} / ${lastPage}` : `Page ${page}`}
              </span>
              <button
                type="button"
                id="gxNext"
                className={pillBtn}
                disabled={!hasNext || loading}
                onClick={() => void runSearch(query, page + 1)}
              >
                Next ›
              </button>
            </div>
          )}

          <div className="my-5 flex items-center gap-3 text-[0.65rem] tracking-widest text-white/35">
            <span className="h-px flex-1 bg-white/10" />
            OR PASTE A LINK / PICK A FILE
            <span className="h-px flex-1 bg-white/10" />
          </div>

          <div className="flex flex-col gap-3">
            <input
              type="url"
              id="gxUrl"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://…/nebula.jpg"
              className="h-11 rounded-full border border-white/10 bg-black/40 px-4 text-sm text-white placeholder:text-white/35 focus:border-[var(--accent)] focus:outline-none"
            />
            <div className="flex items-center justify-between gap-3">
              <input
                ref={fileRef}
                type="file"
                id="gxFile"
                accept="image/*"
                className="min-w-0 flex-1 text-xs text-white/60 file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-white/10 file:px-4 file:py-2 file:font-display file:text-[0.6rem] file:tracking-wider file:text-white hover:file:bg-white/15"
              />
              <button
                type="button"
                id="gxApply"
                disabled={applyBusy}
                onClick={() => void applyUrlOrFile()}
                className="shrink-0 cursor-pointer rounded-full bg-gradient-to-br from-purple-800 to-[var(--accent)] px-5 py-2.5 font-display text-[0.65rem] tracking-wider text-white transition hover:brightness-110 active:scale-95 disabled:opacity-50"
              >
                {applyBusy ? "Adding…" : "Add galaxy"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </dialog>
  );
}
