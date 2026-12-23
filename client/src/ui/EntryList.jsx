export default function EntryList({ children, className = "" }) {
  return (
    <ul
      className={`divide-y divide-border overflow-hidden rounded-3xl border border-border bg-surface ${className}`}
    >
      {children}
    </ul>
  );
}
