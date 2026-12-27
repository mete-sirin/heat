export function formatMoney(value) {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) return "₺0.00";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "TRY",
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatPaymentMethod(method) {
  switch (method) {
    case "creditCard":
      return "Credit card";
    case "debitCard":
      return "Debit card";
    case "qr":
      return "QR payment";
    case "cash":
    default:
      return "Cash";
  }
}

/**
 * Strips seconds precision from backend timestamps ("YYYY-MM-DD HH:mm:ss" -> "YYYY-MM-DD HH:mm").
 */
export function formatLogDate(dateStr) {
  if (!dateStr) return "";
  const trimmed = String(dateStr).trim();
  // Match YYYY-MM-DD HH:mm(:ss) and drop the seconds
  const match = trimmed.match(/^(\d{4}-\d{2}-\d{2})(?:\s+(\d{2}:\d{2})(?::\d{2})?)?/);
  if (match) {
    return match[2] ? `${match[1]} ${match[2]}` : match[1];
  }
  return trimmed;
}

export function formatMonthYear(dateStr) {
  if (!dateStr) return "";
  const trimmed = String(dateStr).trim();
  const match = trimmed.match(/^(\d{4})-(\d{2})/);
  if (match) {
    const year = Number(match[1]);
    const monthIndex = Number(match[2]) - 1;
    const date = new Date(year, monthIndex, 1);
    if (!Number.isNaN(date.getTime())) {
      return new Intl.DateTimeFormat("en-US", {
        month: "long",
        year: "numeric",
      }).format(date);
    }
  }
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return new Intl.DateTimeFormat("en-US", {
      month: "long",
      year: "numeric",
    }).format(parsed);
  }
  return trimmed;
}

export function getTodayIsoDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseLocalDate(dateStr) {
  const match = String(dateStr ?? "")
    .trim()
    .match(/^(\d{4})-(\d{2})-(\d{2})/);
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null;
}

/** "2026-12-21 14:32:00" -> "21 Dec", with the year only when it is over six months away. */
export function formatShortDate(dateStr) {
  const date = parseLocalDate(dateStr);
  if (!date) return "";
  const now = new Date();
  const isNear =
    date.getFullYear() === now.getFullYear() || Math.abs(date - now) < 182 * 86_400_000;
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    ...(isNear ? {} : { year: "numeric" }),
  }).format(date);
}

/** "2026-12-21" -> "21 December 2026" */
export function formatLongDate(dateStr) {
  const date = parseLocalDate(dateStr);
  if (!date) return "";
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "long" }).format(date);
}

/** Heading for a group of entries: "Today", "Yesterday" or "Mon, 21 Dec". */
export function formatDayLabel(dateStr) {
  const date = parseLocalDate(dateStr);
  if (!date) return "";
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const daysAgo = Math.round((today - date) / 86_400_000);
  if (daysAgo === 0) return "Today";
  if (daysAgo === 1) return "Yesterday";
  const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "short" }).format(date);
  return `${weekday}, ${formatShortDate(dateStr)}`;
}

/** Days from today: "today", "tomorrow" or "in 9 days". Past dates count as today. */
export function formatDaysUntil(dateStr) {
  const date = parseLocalDate(dateStr);
  if (!date) return "";
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round((date - today) / 86_400_000);
  if (days <= 0) return "today";
  if (days === 1) return "tomorrow";
  return `in ${days} days`;
}

/** "2026-12-21 14:32:00" -> "14:32" */
export function formatTime(dateStr) {
  return String(dateStr ?? "").match(/\s(\d{2}:\d{2})/)?.[1] ?? "";
}

/** Billing cycle in days -> "weekly", "yearly" or "every 30 days". */
export function formatCycle(days) {
  const length = Number(days) || 30;
  if (length === 1) return "daily";
  if (length === 7) return "weekly";
  if (length === 365) return "yearly";
  return `every ${length} days`;
}

export function capitalize(raw, fallback = "Generic") {
  const cleaned = String(raw || "").trim() || fallback;
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}
