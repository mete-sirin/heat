// The app's only loading indicator: five dots in Google's colours (styles in index.css).
export default function BouncingDots({ size = "md", label = "Loading", className = "" }) {
  return (
    <span
      role="status"
      aria-label={label}
      className={`dots ${size === "sm" ? "dots-sm" : ""} ${className}`}
    >
      <span />
      <span />
      <span />
      <span />
      <span />
    </span>
  );
}
