import { formatMoney } from "../utils/formatters";

/** A large amount with the kuruş dimmed, so the lira part reads first. */
export default function Money({ value, className = "" }) {
  const [whole, fraction] = formatMoney(value).split(".");
  return (
    <span className={className}>
      {whole}
      <span className="text-fg-muted">.{fraction}</span>
    </span>
  );
}
