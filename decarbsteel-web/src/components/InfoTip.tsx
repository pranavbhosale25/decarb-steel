import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { ExcelReference, InputSource } from '../types/inputs';

interface Props {
  /** The explanatory text. Can be long: the panel wraps and caps its width. */
  text: string;
  /** Names what is being explained, for screen readers ("More about Carbon Price"). */
  label: string;
  /** Where the value/default comes from. Rendered muted, below the description. */
  source?: InputSource;
  /** The corresponding location in the original decarbSTEEL workbook. */
  excelReferences?: readonly ExcelReference[];
}

const SOURCE_KIND_LABEL: Record<InputSource['kind'], string> = {
  measured: 'Measured',
  literature: 'Literature',
  assumption: 'Assumption',
  derived: 'Derived',
  'user-selection': 'User selection',
};

const PANEL_MAX_WIDTH = 320;
const VIEWPORT_MARGIN = 8;
const GAP = 8;

/**
 * The ⓘ affordance next to an input label.
 *
 * Replaces the native `title` attribute, which was a poor fit here: the browser
 * delays it about a second, styles it at OS size with no wrapping control,
 * dismisses it as soon as the pointer moves, and exposes it to neither keyboard
 * nor touch users. These tooltips carry the only explanation of what an input
 * does, so they need to be reachable and readable.
 *
 * Opens instantly on hover or keyboard focus, and pins open on click so touch
 * users (and anyone reading a longer note) can keep it up. Escape closes it.
 *
 * Positioned `fixed` from the trigger's measured rect rather than absolutely:
 * the accordions that hold these controls set `overflow: hidden` for their
 * rounded corners, which would clip an absolutely-positioned panel.
 */
export function InfoTip({ text, label, source, excelReferences }: Props) {
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLSpanElement>(null);
  const panelId = useId();

  const place = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const width = Math.min(PANEL_MAX_WIDTH, window.innerWidth - VIEWPORT_MARGIN * 2);
    // Prefer anchored to the trigger's left edge, clamped inside the viewport.
    const left = Math.max(VIEWPORT_MARGIN, Math.min(r.left, window.innerWidth - width - VIEWPORT_MARGIN));
    const height = panelRef.current?.getBoundingClientRect().height ?? 0;
    const below = r.bottom + GAP;
    const top = below + height <= window.innerHeight - VIEWPORT_MARGIN
      ? below
      : Math.max(VIEWPORT_MARGIN, r.top - height - GAP);
    setPos({ top, left });
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    place();
    const onScrollOrResize = () => place();
    window.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize);
    return () => {
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [open, place]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setPinned(false);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const close = () => {
    if (!pinned) setOpen(false);
  };

  return (
    <span className="infotip">
      <button
        ref={triggerRef}
        type="button"
        className="infotip__trigger"
        aria-label={label}
        aria-expanded={open}
        aria-describedby={open ? panelId : undefined}
        onPointerEnter={() => setOpen(true)}
        onPointerLeave={close}
        onFocus={() => setOpen(true)}
        onBlur={() => {
          setPinned(false);
          setOpen(false);
        }}
        onClick={() => {
          setPinned(p => !p);
          setOpen(true);
        }}
      >
        <span aria-hidden="true">ⓘ</span>
      </button>
      {open ? (
        <span
          ref={panelRef}
          id={panelId}
          role="tooltip"
          className="infotip__panel"
          style={{
            top: pos?.top ?? 0,
            left: pos?.left ?? 0,
            visibility: pos ? 'visible' : 'hidden',
            pointerEvents: pinned ? 'auto' : undefined,
          }}
        >
          {text}
          {source ? (
            <span className="infotip__source">
              {SOURCE_KIND_LABEL[source.kind]}
              {source.citation ? `: ${source.citation}` : ''}
              {source.note ? <span className="infotip__source-note"> {source.note}</span> : null}
            </span>
          ) : null}
          {excelReferences?.map(reference => (
            <span className="infotip__excel-ref" key={`${reference.sheet}:${reference.cell}`}>
              <span className="infotip__excel-ref-row">
                <span className="infotip__excel-ref-label">Sheet:</span> {reference.sheet}
              </span>
              <span className="infotip__excel-ref-row">
                <span className="infotip__excel-ref-label">Cell:</span> <code>{reference.cell}</code>
              </span>
            </span>
          ))}
        </span>
      ) : null}
    </span>
  );
}
