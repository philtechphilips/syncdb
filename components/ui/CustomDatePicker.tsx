import React, { useState, useEffect } from "react";
import { Calendar, Clock, ChevronDown } from "lucide-react";

interface CustomDatePickerProps {
  value: string;
  onChange: (val: string) => void;
  disabled?: boolean;
  isNull?: boolean;
  isDateTime?: boolean;
}

/**
 * Values are database strings ("2026-11-02", "2026-11-02 08:30:00",
 * "2026-11-02 08:30:00+01"). They are split into parts and rebuilt as text,
 * never converted through a JS Date, so nothing shifts by the browser's
 * timezone.
 */
const VALUE_RE =
  /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(\.\d+)?)?)?\s*(Z|[+-]\d{2}(?::?\d{2})?)?$/i;

interface Parts {
  y: number;
  m: number; // 1-12
  d: number;
  time: string; // HH:MM:SS[.fff]
  zone: string;
}

const pad = (n: number) => String(n).padStart(2, "0");

export function parseValue(value: string): Parts | null {
  const m = VALUE_RE.exec(value.trim());
  if (!m) return null;
  const time = m[4]
    ? `${m[4]}:${m[5]}:${m[6] ?? "00"}${m[7] ?? ""}`
    : "00:00:00";
  return { y: +m[1], m: +m[2], d: +m[3], time, zone: m[8] ?? "" };
}

export function formatValue(p: Parts, isDateTime?: boolean) {
  const date = `${p.y}-${pad(p.m)}-${pad(p.d)}`;
  return isDateTime ? `${date} ${p.time}${p.zone}` : date;
}

function todayParts(): Parts {
  const now = new Date();
  return {
    y: now.getFullYear(),
    m: now.getMonth() + 1,
    d: now.getDate(),
    time: "00:00:00",
    zone: "",
  };
}

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** Month grid (and a time field for date-times), without a trigger. */
export function DateCalendar({
  value,
  onChange,
  isDateTime,
  onDayPicked,
}: {
  value: string;
  onChange: (val: string) => void;
  isDateTime?: boolean;
  /** Called after a day is clicked, with the new value. */
  onDayPicked?: (val: string) => void;
}) {
  const selected = value ? parseValue(value) : null;
  const [view, setView] = useState(() => {
    const p = selected ?? todayParts();
    return { year: p.y, month: p.m - 1 };
  });

  const daysInMonth = (year: number, month: number) =>
    new Date(year, month + 1, 0).getDate();
  const firstDayOfMonth = (year: number, month: number) =>
    new Date(year, month, 1).getDay();

  const handleDayClick = (day: number) => {
    const base = selected ?? todayParts();
    const next = formatValue(
      { ...base, y: view.year, m: view.month + 1, d: day },
      isDateTime,
    );
    onChange(next);
    onDayPicked?.(next);
  };

  const handleTimeChange = (hhmmss: string) => {
    if (!hhmmss) return;
    const base = selected ?? todayParts();
    const time = hhmmss.length === 5 ? `${hhmmss}:00` : hhmmss;
    // Keep fractional seconds the database had.
    const fraction = base.time.slice(8);
    onChange(formatValue({ ...base, time: `${time}${fraction}` }, isDateTime));
  };

  const shiftMonth = (delta: number) =>
    setView(({ year, month }) => {
      const next = new Date(year, month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });

  const today = todayParts();

  return (
    <div>
      <div className="mb-3 flex items-center justify-between px-1">
        <span className="text-[13px] font-medium text-foreground">
          {MONTHS[view.month]} {view.year}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Previous month"
            onClick={() => shiftMonth(-1)}
            className="rounded-md p-1.5 text-subtle transition-colors hover:bg-ink/5 hover:text-foreground"
          >
            <ChevronDown className="h-3.5 w-3.5 rotate-90" />
          </button>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => shiftMonth(1)}
            className="rounded-md p-1.5 text-subtle transition-colors hover:bg-ink/5 hover:text-foreground"
          >
            <ChevronDown className="h-3.5 w-3.5 -rotate-90" />
          </button>
        </div>
      </div>

      <div className="mb-1 grid grid-cols-7 gap-1">
        {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
          <div key={d} className="py-1 text-center text-[11px] text-subtle">
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: firstDayOfMonth(view.year, view.month) }).map(
          (_, i) => (
            <div key={`empty-${i}`} />
          ),
        )}
        {Array.from({ length: daysInMonth(view.year, view.month) }).map(
          (_, i) => {
            const day = i + 1;
            const isSelected =
              !!selected &&
              selected.d === day &&
              selected.m === view.month + 1 &&
              selected.y === view.year;
            const isToday =
              today.d === day &&
              today.m === view.month + 1 &&
              today.y === view.year;
            return (
              <button
                key={day}
                type="button"
                onClick={() => handleDayClick(day)}
                className={`h-8 rounded-md text-xs transition-colors ${
                  isSelected
                    ? "bg-primary text-white"
                    : isToday
                      ? "bg-primary/10 text-accent-fg"
                      : "text-muted-foreground hover:bg-ink/5 hover:text-foreground"
                }`}
              >
                {day}
              </button>
            );
          },
        )}
      </div>

      {isDateTime && (
        <div className="mt-3 flex items-center justify-between gap-3 border-t border-border pt-3">
          <span className="flex items-center gap-1.5 text-[12px] text-subtle">
            <Clock className="h-3.5 w-3.5" /> Time
          </span>
          <input
            type="time"
            step={1}
            value={selected ? selected.time.slice(0, 8) : ""}
            onChange={(e) => handleTimeChange(e.target.value)}
            className="h-8 rounded-md border border-line-strong bg-background px-2 font-mono text-xs text-foreground outline-none focus:border-primary/60"
          />
        </div>
      )}
    </div>
  );
}

const CustomDatePicker = ({
  value,
  onChange,
  disabled,
  isNull,
  isDateTime,
}: CustomDatePickerProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const selected = value ? parseValue(value) : null;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const label = selected
    ? formatValue(selected, isDateTime)
    : value || `Select ${isDateTime ? "date and time" : "date"}…`;

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        disabled={disabled || isNull}
        onClick={() => setIsOpen(!isOpen)}
        className="relative flex h-10 w-full items-center gap-3 rounded-md border border-line-strong bg-background pr-4 pl-10 text-sm text-foreground outline-none transition-colors hover:bg-ink/[0.03] focus:border-primary/60 disabled:opacity-40"
      >
        <span className="absolute top-1/2 left-3.5 -translate-y-1/2">
          {isDateTime ? (
            <Clock className="h-4 w-4 text-subtle" />
          ) : (
            <Calendar className="h-4 w-4 text-subtle" />
          )}
        </span>
        <span className={value ? "font-mono text-foreground" : "text-subtle"}>
          {label}
        </span>
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 z-[210] mt-2 w-[300px] rounded-xl border border-line-strong bg-card p-3 shadow-[0_16px_48px_rgb(0_0_0/0.12)]">
          <DateCalendar
            value={value}
            onChange={onChange}
            isDateTime={isDateTime}
            onDayPicked={() => {
              if (!isDateTime) setIsOpen(false);
            }}
          />
        </div>
      )}
    </div>
  );
};

export default CustomDatePicker;
