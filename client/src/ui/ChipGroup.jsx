import { useId } from "react";

/**
 * Single choice shown as chips, built on native radios for keyboard and screen reader support.
 * options: [{ value, label, icon? }]. A saved value missing from the list is added, not dropped.
 */
export default function ChipGroup({ options, value, onChange, label, ...props }) {
  const name = useId();
  const isKnown = value === "" || options.some((option) => option.value === value);
  const allOptions = isKnown ? options : [...options, { value, label: String(value) }];

  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2" {...props}>
      {allOptions.map((option) => (
        <label key={option.value} className="cursor-pointer select-none">
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={option.value === value}
            onChange={() => onChange(option.value)}
            className="peer sr-only"
          />
          <span className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border-strong bg-surface px-3.5 text-sm font-medium text-fg-secondary transition-colors hover:text-fg peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-fg peer-checked:cat-on-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent">
            {option.icon}
            {option.label}
          </span>
        </label>
      ))}
    </div>
  );
}
