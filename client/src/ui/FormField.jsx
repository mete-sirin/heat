import { useId } from "react";

// 16px text: anything smaller makes iOS Safari zoom in when the field gets focus.
export const inputBaseClasses =
  "h-13 w-full rounded-2xl border border-border-strong bg-surface px-4 text-base text-fg placeholder:text-fg-muted transition-colors focus:border-accent focus:outline-none focus:ring-3 focus:ring-accent-soft disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-error";

export default function FormField({ label, hint, error, children, htmlFor }) {
  const generatedId = useId();
  const fieldId = htmlFor || generatedId;
  const hintId = `${fieldId}-hint`;
  const errorId = `${fieldId}-error`;

  return (
    <div className="flex flex-col gap-2">
      {label && (
        <label htmlFor={fieldId} className="text-sm font-medium text-fg">
          {label}
        </label>
      )}
      {children}
      {hint && !error && (
        <span id={hintId} className="text-sm leading-snug text-fg-muted">
          {hint}
        </span>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-sm font-medium text-error">
          {error}
        </p>
      )}
    </div>
  );
}
