import { useState, type ReactNode } from 'react';

interface Props {
  title: string;
  defaultOpen?: boolean;
  children: ReactNode;
  className?: string;
  /** 1 = top-level section card; 2 = nested group accordion */
  level?: 1 | 2;
}

export function CollapsibleSection({
  title,
  defaultOpen = false,
  children,
  className = '',
  level = 1,
}: Props) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className={`collapsible collapsible--l${level} ${className}`}>
      <button
        type="button"
        className="collapsible__trigger"
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
      >
        <span className="collapsible__title">{title}</span>
        <span className={`collapsible__chevron${open ? ' collapsible__chevron--open' : ''}`} aria-hidden>
          ▾
        </span>
      </button>
      {open && <div className="collapsible__body">{children}</div>}
    </div>
  );
}
