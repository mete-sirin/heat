const TONES = {
  error: "bg-error-bg text-error",
  success: "bg-success-bg text-success",
  warning: "bg-warning-bg text-warning",
};

export default function Alert({ tone = "error", children, className = "" }) {
  return (
    <div
      role={tone === "success" ? "status" : "alert"}
      className={`rounded-2xl px-4 py-3 text-sm font-medium leading-relaxed ${TONES[tone]} ${className}`}
    >
      {children}
    </div>
  );
}
