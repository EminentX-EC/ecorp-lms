import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Highlighter, MoreHorizontal, Undo2 } from "lucide-react";

type TextRange = { start: number; end: number };
type ReadingSelection = TextRange & { anchor?: { left: number; top: number } };

function getReadingSelection(root: HTMLElement, touch: boolean): ReadingSelection | null {
  const selection = window.getSelection();
  if (!selection?.rangeCount || selection.isCollapsed) return null;
  const range = selection.getRangeAt(0);
  if (!root.contains(range.startContainer) || !root.contains(range.endContainer) || !range.toString().trim()) return null;
  const offset = (node: Node, index: number) => {
    const prefix = document.createRange();
    prefix.selectNodeContents(root);
    prefix.setEnd(node, index);
    return prefix.toString().length;
  };
  const start = offset(range.startContainer, range.startOffset);
  const end = offset(range.endContainer, range.endOffset);
  if (start >= end) return null;
  if (!touch) return { start, end };

  const container = root.getBoundingClientRect();
  const edge = Array.from(range.getClientRects()).at(-1) ?? range.getBoundingClientRect();
  return { start, end, anchor: {
    left: Math.max(0, Math.min(edge.left - container.left, container.width - 90)),
    top: edge.bottom - container.top + 5,
  } };
}

export const readingDraftKeys = {
  lessonOne: "ecorp-reading-global-warming-lesson-one-v1",
  lessonTwo: "ecorp-reading-global-warming-v1",
};

function readHighlights(key: string | null): TextRange[] {
  if (!key) return [];
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    if (!Array.isArray(value)) return [];
    return value.filter((range): range is TextRange =>
      range != null && Number.isInteger(range.start) && Number.isInteger(range.end)
      && range.start >= 0 && range.end > range.start,
    );
  } catch {
    return [];
  }
}

function mergeHighlights(ranges: TextRange[]): TextRange[] {
  const merged: TextRange[] = [];
  for (const range of [...ranges].sort((a, b) => a.start - b.start)) {
    const last = merged.at(-1);
    if (last && range.start <= last.end) last.end = Math.max(last.end, range.end);
    else merged.push({ ...range });
  }
  return merged;
}

export function HighlightableReading({
  title, paragraphs, draftKey, toolbarHost,
}: {
  title: string;
  paragraphs: readonly string[];
  draftKey: string | null;
  toolbarHost: HTMLElement | null;
}) {
  const textRoot = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLDetailsElement>(null);
  const [highlights, setHighlights] = useState(() => readHighlights(draftKey));
  const [selection, setSelection] = useState<ReadingSelection | null>(null);
  const [active, setActive] = useState<{
    range: TextRange;
    anchor: { left: number; top: number };
  } | null>(null);
  const [quickMode, setQuickMode] = useState(false);
  const [cleared, setCleared] = useState<TextRange[] | null>(null);
  const pointerKind = useRef("");
  const pendingFrame = useRef(0);

  useEffect(() => {
    function updateSelection() {
      const root = textRoot.current;
      if (!root) return;
      const touch = pointerKind.current === "touch" ||
        (!pointerKind.current && window.matchMedia("(pointer: coarse)").matches);
      const picked = getReadingSelection(root, touch);
      setSelection(picked);
      if (picked) setActive(null);
    }
    document.addEventListener("selectionchange", updateSelection);
    return () => {
      document.removeEventListener("selectionchange", updateSelection);
      cancelAnimationFrame(pendingFrame.current);
    };
  }, []);

  function save(next: TextRange[]) {
    setHighlights(next);
    try { if (draftKey) localStorage.setItem(draftKey, JSON.stringify(next)); } catch { /* Keep current-session highlights. */ }
  }

  function addHighlight(picked: TextRange | null) {
    if (!picked) return;
    save(mergeHighlights([...highlights, { start: picked.start, end: picked.end }]));
    setSelection(null);
    setActive(null);
    setCleared(null);
    window.getSelection()?.removeAllRanges();
  }

  function commitMouseSelection() {
    if (!quickMode || pointerKind.current !== "mouse") return;
    cancelAnimationFrame(pendingFrame.current);
    pendingFrame.current = requestAnimationFrame(() => {
      if (textRoot.current) addHighlight(getReadingSelection(textRoot.current, false));
    });
  }

  function removeHighlight() {
    if (!active) return;
    save(highlights.filter((range) => range !== active.range));
    setActive(null);
    setCleared(null);
  }

  function clearAllHighlights() {
    setCleared(highlights);
    setActive(null);
    save([]);
    if (menu.current) menu.current.open = false;
  }

  function undoClear() {
    if (!cleared) return;
    save(cleared);
    setCleared(null);
  }

  function selectMark(range: TextRange, element: HTMLElement) {
    const root = textRoot.current;
    if (!root) return;
    const base = root.getBoundingClientRect();
    const edge = Array.from(element.getClientRects()).at(-1) ?? element.getBoundingClientRect();
    setActive({ range, anchor: {
      left: Math.max(0, Math.min(edge.left - base.left, base.width - 150)),
      top: edge.bottom - base.top + 5,
    } });
  }

  let offset = 0;
  return (
    <article className="ed-reading">
      <h3>{title}</h3>
      {toolbarHost && createPortal(
        <div className="ed-highlight-tools" role="group" aria-label="Reading highlights">
          <button type="button" className="ed-highlight-icon ed-quick-highlight" aria-label="Highlight"
            title="Highlight" aria-pressed={quickMode} onClick={() => setQuickMode(!quickMode)}>
            <Highlighter size={15} aria-hidden="true" />
          </button>
          <details className="ed-highlight-menu" ref={menu} onKeyDown={(event) => {
            if (event.key !== "Escape" || !event.currentTarget.open) return;
            event.currentTarget.open = false;
            event.currentTarget.querySelector("summary")?.focus();
          }}>
            <summary className="ed-highlight-icon" aria-label="Highlight options" title="Highlight options">
              <MoreHorizontal size={16} aria-hidden="true" />
            </summary>
            <div className="ed-highlight-menu-panel">
              <button type="button" disabled={!highlights.length} onClick={clearAllHighlights}>Clear all</button>
            </div>
          </details>
          {cleared && <button type="button" className="ed-highlight-icon" aria-label="Undo" title="Undo" onClick={undoClear}>
            <Undo2 size={15} aria-hidden="true" />
          </button>}
          <span className="sr-only" role="status">{cleared ? "All highlights cleared." : ""}</span>
        </div>,
        toolbarHost,
      )}
      <div className="ed-reading-selection">
        <div ref={textRoot} className="ed-reading-text" onPointerUp={commitMouseSelection} onPointerDown={(event) => {
          pointerKind.current = event.pointerType;
          setSelection(null);
          setActive(null);
        }}>
          {paragraphs.map((paragraph, index) => {
            const start = offset;
            const end = start + paragraph.length;
            offset = end;
            let cursor = start;
            const parts = highlights.filter((range) => range.start < end && range.end > start).map((range) => {
              const from = Math.max(range.start, start);
              const to = Math.min(range.end, end);
              const before = paragraph.slice(cursor - start, from - start);
              cursor = to;
              return (
                <span key={range.start}>
                  {before}
                  <mark
                    role="button"
                    tabIndex={0}
                    aria-pressed={active?.range === range}
                    onClick={(event) => {
                      if (window.getSelection()?.isCollapsed !== false) selectMark(range, event.currentTarget);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        setSelection(null);
                        selectMark(range, event.currentTarget);
                      }
                    }}
                  >{paragraph.slice(from - start, to - start)}</mark>
                </span>
              );
            });
            return <p key={index}>{parts}{paragraph.slice(cursor - start)}</p>;
          })}
        </div>
        {selection?.anchor && (
          <button type="button" className="ed-highlight-selection-action" style={selection.anchor}
            onPointerDown={(event) => event.preventDefault()} onClick={() => addHighlight(selection)}>
            Highlight
          </button>
        )}
        {active && (
          <button type="button" className="ed-highlight-selection-action" style={active.anchor}
            onClick={removeHighlight}>
            Remove highlight
          </button>
        )}
      </div>
    </article>
  );
}
