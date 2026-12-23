import { useTheme } from "../hooks/useTheme";
import Icon from "./Icon";

export default function ThemeToggleButton({ className = "" }) {
  const { theme, toggleTheme } = useTheme();
  const label = theme === "dark" ? "Switch to light mode" : "Switch to dark mode";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-fg-secondary transition-colors hover:bg-surface-alt hover:text-fg ${className}`}
    >
      <Icon name={theme === "dark" ? "sun" : "moon"} className="h-5 w-5" />
    </button>
  );
}
