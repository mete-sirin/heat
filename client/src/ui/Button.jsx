import { cn } from "../lib/utils";
import BouncingDots from "./BouncingDots";

const VARIANTS = {
  primary: "bg-primary text-primary-fg hover:bg-primary-hover",
  secondary: "bg-surface-alt text-fg hover:bg-border",
  outline: "border border-border-strong bg-transparent text-fg hover:bg-surface-alt",
  danger: "bg-error-bg text-error hover:bg-error hover:text-surface",
  ghost: "bg-transparent text-fg-secondary hover:bg-surface-alt hover:text-fg",
};

const SIZES = {
  sm: "min-h-10 px-4 text-sm",
  md: "min-h-12 px-5 text-base",
  lg: "min-h-14 px-6 text-base",
};

export default function Button({
  children,
  type = "button",
  variant = "primary",
  size = "md",
  isLoading = false,
  disabled = false,
  className = "",
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      className={cn(
        "relative inline-flex select-none items-center justify-center gap-2 rounded-full font-medium transition-[background-color,color,transform] active:scale-[0.98] disabled:cursor-not-allowed",
        !isLoading && "disabled:opacity-45",
        VARIANTS[variant] || VARIANTS.primary,
        SIZES[size] || SIZES.md,
        className,
      )}
      {...props}
    >
      {/* The label keeps its space while loading so the button does not resize */}
      <span className={`inline-flex items-center gap-2 ${isLoading ? "opacity-0" : ""}`}>
        {children}
      </span>
      {isLoading && (
        <span className="absolute inset-0 flex items-center justify-center">
          <BouncingDots size="sm" />
        </span>
      )}
    </button>
  );
}
