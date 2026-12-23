export default function Avatar({ user, className = "h-11 w-11 text-base" }) {
  const initial = (user?.fullName || user?.email || "?").trim().charAt(0).toUpperCase();
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-accent-soft font-medium text-fg ${className}`}
    >
      {initial}
    </span>
  );
}
