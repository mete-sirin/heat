import { useEffect, useMemo, useRef, useState } from "react";
import { formatShortDate } from "../../utils/formatters";
import Icon from "../../ui/Icon";

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

const QUICK_RANGES = [
  { id: "this_month", label: "This month", months: 0 },
  { id: "1m", label: "Past month", months: 1 },
  { id: "3m", label: "3 months", months: 3 },
  { id: "5m", label: "5 months", months: 5 },
  { id: "6m", label: "6 months", months: 6 },
  { id: "12m", label: "12 months", months: 12 },
];

function toIso(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseIso(str) {
  if (!str) return new Date();
  const m = String(str)
    .trim()
    .match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return new Date();
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

export function DateRangePicker({ startDate, endDate, onChange }) {
  const [open, setOpen] = useState(false);
  const [activeField, setActiveField] = useState("start"); // "start" | "end"
  const containerRef = useRef(null);

  const parsedStart = useMemo(() => parseIso(startDate), [startDate]);
  const parsedEnd = useMemo(() => parseIso(endDate), [endDate]);

  const [viewYear, setViewYear] = useState(() => parsedStart.getFullYear());
  const [viewMonth, setViewMonth] = useState(() => parsedStart.getMonth());

  // Close popover on outside click or Escape
  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e) {
      if (e.key === "Escape") setOpen(false);
    }
    function handlePointerDown(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [open]);

  const monthTitle = useMemo(() => {
    const d = new Date(viewYear, viewMonth, 1);
    return new Intl.DateTimeFormat("en-US", {
      month: "long",
      year: "numeric",
    }).format(d);
  }, [viewYear, viewMonth]);

  const calendarDays = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    // Convert Sunday=0..Saturday=6 to Monday=0..Sunday=6
    const startWeekday = (firstOfMonth.getDay() + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    const cells = [];
    for (let i = 0; i < startWeekday; i += 1) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const dateObj = new Date(viewYear, viewMonth, day);
      cells.push({
        day,
        iso: toIso(dateObj),
      });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSelectDay = (iso) => {
    if (activeField === "start") {
      if (iso > endDate) {
        onChange({ startDate: iso, endDate: iso });
      } else {
        onChange({ startDate: iso, endDate });
      }
      setActiveField("end");
    } else {
      if (iso < startDate) {
        onChange({ startDate: iso, endDate: startDate });
      } else {
        onChange({ startDate, endDate: iso });
      }
      setOpen(false);
    }
  };

  const handleQuickPreset = (preset) => {
    const now = new Date();
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let start;
    if (preset.months === 0) {
      start = new Date(now.getFullYear(), now.getMonth(), 1);
    } else {
      start = new Date(now.getFullYear(), now.getMonth() - preset.months, now.getDate());
    }
    const nextStart = toIso(start);
    const nextEnd = toIso(end);
    setViewYear(start.getFullYear());
    setViewMonth(start.getMonth());
    onChange({ startDate: nextStart, endDate: nextEnd });
    setOpen(false);
  };

  const showMonthOf = (date) => {
    setViewYear(date.getFullYear());
    setViewMonth(date.getMonth());
  };

  const endpoints = [
    { id: "start", label: "From", value: startDate, date: parsedStart },
    { id: "end", label: "To", value: endDate, date: parsedEnd },
  ];

  return (
    <div className="relative w-full sm:w-auto" ref={containerRef}>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          if (!open) showMonthOf(activeField === "start" ? parsedStart : parsedEnd);
          setOpen((prev) => !prev);
        }}
        className="inline-flex min-h-12 w-full items-center gap-2.5 rounded-full bg-surface-alt px-5 text-base font-medium text-fg transition-colors hover:bg-border sm:min-h-11 sm:w-auto sm:text-sm"
      >
        <Icon name="calendar" className="h-5 w-5 text-fg-secondary" />
        <span className="flex-1 truncate text-left">
          {formatShortDate(startDate)} – {formatShortDate(endDate)}
        </span>
        <Icon
          name="chevronDown"
          className={`h-4 w-4 text-fg-muted transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Choose date range"
          className="absolute inset-x-0 z-20 mt-2 flex flex-col gap-4 rounded-3xl border border-border bg-surface p-4 shadow-xl shadow-black/10 sm:left-auto sm:w-92"
        >
          <div className="grid grid-cols-3 gap-2">
            {QUICK_RANGES.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleQuickPreset(preset)}
                className="min-h-10 rounded-full bg-surface-alt px-2 text-sm font-medium text-fg-secondary transition-colors hover:bg-border hover:text-fg"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            {endpoints.map((endpoint) => (
              <button
                key={endpoint.id}
                type="button"
                aria-pressed={activeField === endpoint.id}
                onClick={() => {
                  setActiveField(endpoint.id);
                  showMonthOf(endpoint.date);
                }}
                className="rounded-2xl border border-border px-4 py-2 text-left transition-colors aria-pressed:border-accent aria-pressed:bg-accent-soft"
              >
                <span className="block text-xs text-fg-secondary">{endpoint.label}</span>
                <span className="block text-base font-medium text-fg">
                  {formatShortDate(endpoint.value)}
                </span>
              </button>
            ))}
          </div>

          <div>
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={handlePrevMonth}
                aria-label="Previous month"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full text-fg-secondary hover:bg-surface-alt hover:text-fg"
              >
                <Icon name="chevronLeft" className="h-5 w-5" />
              </button>
              <span className="text-base font-medium text-fg">{monthTitle}</span>
              <button
                type="button"
                onClick={handleNextMonth}
                aria-label="Next month"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full text-fg-secondary hover:bg-surface-alt hover:text-fg"
              >
                <Icon name="chevronRight" className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-y-1 pt-1">
              {WEEKDAYS.map((day) => (
                <span key={day} className="py-1 text-center text-xs text-fg-muted">
                  {day}
                </span>
              ))}
              {calendarDays.map((cell, idx) => {
                if (!cell) return <div key={`empty-${idx}`} />;

                const isStart = cell.iso === startDate;
                const isEnd = cell.iso === endDate;
                const isInRange = cell.iso > startDate && cell.iso < endDate;
                const hasRange = startDate !== endDate;

                // The soft band runs behind the days and stops at the middle of each end
                let band = "";
                if (isInRange) band = "bg-accent-soft";
                else if (isStart && hasRange) {
                  band = "bg-linear-to-r from-transparent from-50% to-accent-soft to-50%";
                } else if (isEnd && hasRange) {
                  band = "bg-linear-to-l from-transparent from-50% to-accent-soft to-50%";
                }

                return (
                  <div key={cell.iso} className={`flex justify-center ${band}`}>
                    <button
                      type="button"
                      aria-label={formatShortDate(cell.iso)}
                      onClick={() => handleSelectDay(cell.iso)}
                      className={`flex h-10 w-10 items-center justify-center rounded-full text-sm transition-colors ${
                        isStart || isEnd
                          ? "bg-primary font-medium text-primary-fg"
                          : "text-fg hover:bg-surface-alt"
                      }`}
                    >
                      {cell.day}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
