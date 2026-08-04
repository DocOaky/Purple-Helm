export function SectionHeading({ eyebrow, title, action }) {
  return (
    <div className="flex items-end justify-between mb-4">
      <div>
        {eyebrow && <p className="text-[11px] font-mono uppercase tracking-widest text-helm-goldDim mb-1">{eyebrow}</p>}
        <h2 className="font-display text-2xl sm:text-3xl tracking-wide text-helm-text">{title}</h2>
      </div>
      {action}
    </div>
  );
}

export function Card({ children, className = "" }) {
  return (
    <div className={`bg-helm-surface border border-helm-border rounded-xl p-4 sm:p-5 ${className}`}>{children}</div>
  );
}
