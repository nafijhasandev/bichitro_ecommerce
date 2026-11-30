"use client";

import { ImagePlus, ScanSearch, Search, X } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState, type ClipboardEvent, type FormEvent } from "react";
import { useCatalogSearch, useOpenCatalog } from "./catalog-search-state";

export function HeaderSearch() {
  const { search } = useCatalogSearch();
  const openCatalog = useOpenCatalog();
  const panelId = useId();
  const root = useRef<HTMLDivElement>(null);
  const imageButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const fileField = useRef<HTMLInputElement>(null);
  const pending = useRef<AbortController | null>(null);
  const [draft, setDraft] = useState<{ value: string; search: typeof search } | null>(null);
  const [open, setOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const query = draft?.search === search ? draft.value : search.kind === "text" ? search.query : "";

  const closePanel = useCallback((restoreFocus: boolean) => {
    pending.current?.abort();
    pending.current = null;
    setOpen(false);
    setProgress("");
    setDragging(false);
    setError("");
    if (restoreFocus) imageButton.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    closeButton.current?.focus({ preventScroll: true });
    function handleOutside(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) closePanel(false);
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") closePanel(true);
    }
    document.addEventListener("pointerdown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("pointerdown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [closePanel, open]);

  useEffect(() => () => pending.current?.abort(), []);

  function submitText(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    closePanel(false);
    const cleaned = query.trim();
    setDraft(null);
    openCatalog(cleaned ? { kind: "text", query: cleaned } : { kind: "browse" });
  }

  async function submitPhoto(file: File) {
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    setOpen(true);
    setDragging(false);
    setError("");
    setProgress("Opening your photo…");
    try {
      const { findPhotoMatches } = await import("@/lib/photo-search");
      controller.signal.throwIfAborted();
      const matches = await findPhotoMatches(file, controller.signal, (message) => {
        if (!controller.signal.aborted) setProgress(message);
      });
      if (controller.signal.aborted) return;
      pending.current = null;
      setDraft(null);
      closePanel(false);
      openCatalog({ kind: "photo", matches });
    } catch (cause) {
      if (controller.signal.aborted) return;
      pending.current = null;
      setProgress("");
      setError(cause instanceof Error ? cause.message : "Photo search failed. Please try again.");
    }
  }

  function handlePaste(event: ClipboardEvent) {
    const file = Array.from(event.clipboardData.files).find((item) => item.type.startsWith("image/"));
    if (!file) return;
    event.preventDefault();
    void submitPhoto(file);
  }

  return (
    <div className="header-search" ref={root} onPaste={handlePaste}>
      <form className="store-search" role="search" onSubmit={submitText}>
        <input
          type="search"
          aria-label="Search the collection"
          placeholder="Search the collection"
          value={query}
          maxLength={100}
          onChange={(event) => setDraft({ value: event.target.value, search })}
        />
        <button
          className="search-image-trigger"
          type="button"
          ref={imageButton}
          aria-label="Search by image"
          aria-haspopup="dialog"
          aria-controls={open ? panelId : undefined}
          aria-expanded={open}
          title="Search by image"
          onClick={() => open ? closePanel(true) : setOpen(true)}
        >
          <ScanSearch size={21} aria-hidden="true" />
        </button>
        <button className="search-submit" type="submit" aria-label="Search products" title="Search products">
          <Search size={21} aria-hidden="true" />
        </button>
      </form>
      {open && (
        <section className="image-search-panel" id={panelId} role="dialog" aria-labelledby={`${panelId}-title`}>
          <div className="image-search-heading">
            <h2 id={`${panelId}-title`}>Search by image</h2>
            <button
              ref={closeButton}
              className="icon-button image-search-close"
              type="button"
              aria-label="Close image search"
              onClick={() => closePanel(true)}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <p>Find similar products in our collection using a photo.</p>
          <div
            className="image-search-drop"
            data-dragging={dragging}
            onDragOver={(event) => {
              if (!event.dataTransfer.types.includes("Files")) return;
              event.preventDefault();
              event.dataTransfer.dropEffect = "copy";
              setDragging(true);
            }}
            onDragLeave={(event) => {
              if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setDragging(false);
            }}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              const file = event.dataTransfer.files[0];
              if (file) void submitPhoto(file);
            }}
          >
            <ImagePlus size={30} strokeWidth={1.5} aria-hidden="true" />
            <span>Drag a photo here</span>
            <button className="button button-dark image-search-upload" type="button" onClick={() => fileField.current?.click()}>
              {progress ? "Choose another photo" : "Choose a photo"}
            </button>
            <input
              type="file"
              ref={fileField}
              accept="image/jpeg,image/png,image/webp"
              hidden
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                event.currentTarget.value = "";
                if (file) void submitPhoto(file);
              }}
            />
          </div>
          {progress && <p className="image-search-progress" role="status">{progress}</p>}
          {error && <p className="image-search-error" role="alert">{error}</p>}
          <p className="image-search-hint">JPG, PNG, or WebP up to 10 MB. You can also paste a photo here.</p>
        </section>
      )}
    </div>
  );
}
