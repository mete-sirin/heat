export default function PageHeader({ title, subtitle, children }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
      <div className="min-w-0">
        <h1 className="text-3xl font-medium tracking-tight text-fg lg:text-4xl">{title}</h1>
        {subtitle && <p className="num-meta mt-1">{subtitle}</p>}
      </div>
      {children}
    </header>
  );
}
