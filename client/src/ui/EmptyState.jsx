export default function EmptyState({ title, hint, children }) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-3xl border border-dashed border-border-strong px-6 py-10 text-center">
      <p className="text-base font-medium text-fg">{title}</p>
      {hint && <p className="num-meta max-w-xs">{hint}</p>}
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}
