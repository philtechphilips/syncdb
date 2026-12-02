"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, KeyRound, Link2, Loader2, Wand2 } from "lucide-react";
import { DateCalendar } from "@/components/ui/CustomDatePicker";
import ReferenceList from "@/components/ui/ReferenceList";
import FKTablePickerModal from "@/components/ui/FKTablePickerModal";
import {
  enumOptionsOf,
  fromEditText,
  isReference,
  kindOf,
  toBoolean,
  toEditText,
  type TableColumn,
} from "@/lib/cellValue";
import { getErrorMessage } from "@/lib/errorUtils";

interface CellEditorProps {
  column?: TableColumn;
  /** Column name, used when the column details haven't loaded. */
  name: string;
  value: unknown;
  clusterId: string;
  /** The cell's position on screen; the editor opens next to it. */
  anchor: DOMRect;
  /** Saves the parsed value; resolves true when the row was updated. */
  onSave: (value: unknown) => Promise<boolean>;
  onCancel: () => void;
}

const WIDTH: Partial<Record<string, number>> = {
  reference: 400,
  json: 420,
  array: 420,
  text: 380,
  date: 300,
  datetime: 300,
  datetimetz: 300,
};

/**
 * Editor for one cell, chosen by the column's type: a reference picker for
 * foreign keys, a calendar for dates, true/false for booleans, the allowed
 * values for enums, and checked inputs for JSON, numbers, times and UUIDs.
 */
export default function CellEditor({
  column,
  name,
  value,
  clusterId,
  anchor,
  onSave,
  onCancel,
}: CellEditorProps) {
  const ref = useRef<HTMLDivElement>(null);
  const kind = kindOf(column);
  const reference = isReference(column);
  const options = enumOptionsOf(column);
  const nullable = column?.nullable === "YES";
  const [text, setText] = useState(() => toEditText(value, column));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [browsing, setBrowsing] = useState(false);

  // Click outside closes without saving.
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node) && !browsing) onCancel();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !browsing) onCancel();
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [onCancel, browsing]);

  const commit = async (next: unknown) => {
    setSaving(true);
    try {
      await onSave(next);
    } finally {
      setSaving(false);
    }
  };

  /** Parses the text for this column's type; shows the problem if it is invalid. */
  const commitText = (raw = text) => {
    let parsed: unknown;
    try {
      parsed = fromEditText(raw, column);
    } catch (e) {
      setError(getErrorMessage(e));
      return;
    }
    void commit(parsed);
  };

  const jsonError =
    (kind === "json" || (kind === "array" && text.trim().startsWith("["))) &&
    text.trim()
      ? (() => {
          try {
            JSON.parse(text);
            return null;
          } catch (e) {
            return (e as Error).message;
          }
        })()
      : null;

  const width = WIDTH[reference ? "reference" : kind] ?? 320;
  const left = Math.max(
    8,
    Math.min(anchor.left, window.innerWidth - width - 8),
  );
  const spaceBelow = window.innerHeight - anchor.bottom;
  const openUp = spaceBelow < 340 && anchor.top > spaceBelow;
  const position: React.CSSProperties = openUp
    ? { left, bottom: window.innerHeight - anchor.top + 4, width }
    : { left, top: anchor.bottom + 4, width };

  const field =
    "w-full rounded-md border border-line-strong bg-background px-3 text-[13px] text-foreground outline-none placeholder:text-subtle focus:border-primary/60";

  const choice = (label: string, active: boolean, onClick: () => void) => (
    <button
      key={label}
      type="button"
      onClick={onClick}
      className={`flex h-8 w-full items-center justify-between rounded-md px-2.5 text-left text-[13px] transition-colors ${
        active
          ? "bg-primary/10 text-accent-fg"
          : "text-foreground hover:bg-ink/[0.05]"
      }`}
    >
      <span className="truncate">{label}</span>
      {active && <Check className="h-4 w-4 shrink-0" />}
    </button>
  );

  // Pickers save on choice; typed inputs save with Enter or the button.
  const instant = reference || kind === "boolean" || !!options;

  let body: React.ReactNode;
  if (reference && column) {
    body = (
      <ReferenceList
        clusterId={clusterId}
        table={column.referencedTable!}
        column={column.referencedColumn!}
        value={value}
        autoFocus
        onSelect={(v) => void commit(fromEditText(String(v), column))}
        onBrowse={() => setBrowsing(true)}
      />
    );
  } else if (kind === "boolean") {
    const current =
      value === null || value === undefined ? null : toBoolean(value);
    body = (
      <div className="flex flex-col gap-0.5 p-1.5">
        {choice("true", current === true, () => void commit(true))}
        {choice("false", current === false, () => void commit(false))}
      </div>
    );
  } else if (options) {
    body = (
      <div className="thin-scrollbar flex max-h-64 flex-col gap-0.5 overflow-y-auto p-1.5">
        {options.map((o) => choice(o, value === o, () => void commit(o)))}
      </div>
    );
  } else if (kind === "date" || kind === "datetime" || kind === "datetimetz") {
    const withTime = kind !== "date";
    body = (
      <div className="p-3">
        <DateCalendar
          value={text}
          isDateTime={withTime}
          onChange={(v) => {
            setText(v);
            setError(null);
          }}
          onDayPicked={(v) => {
            if (!withTime) commitText(v);
          }}
        />
        <input
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setError(null);
          }}
          onKeyDown={(e) => e.key === "Enter" && commitText()}
          placeholder={withTime ? "YYYY-MM-DD HH:MM:SS" : "YYYY-MM-DD"}
          className={`${field} mt-3 h-8 font-mono`}
        />
      </div>
    );
  } else if (kind === "json" || kind === "array") {
    body = (
      <div className="p-3">
        <textarea
          autoFocus
          rows={9}
          spellCheck={false}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setError(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) commitText();
          }}
          placeholder={kind === "array" ? '["a", "b"]' : '{"key": "value"}'}
          className={`${field} thin-scrollbar resize-y py-2 font-mono leading-relaxed`}
        />
        <div className="mt-2 flex items-center justify-between text-[12px]">
          <span className={jsonError ? "text-err" : "text-subtle"}>
            {jsonError
              ? `Invalid JSON: ${jsonError}`
              : "Valid JSON · ⌘↵ to save"}
          </span>
          <button
            type="button"
            disabled={!!jsonError || !text.trim()}
            onClick={() => setText(JSON.stringify(JSON.parse(text), null, 2))}
            className="flex items-center gap-1 rounded-md px-2 py-1 text-muted-foreground transition-colors hover:bg-ink/[0.05] hover:text-foreground disabled:opacity-40"
          >
            <Wand2 className="h-3.5 w-3.5" /> Format
          </button>
        </div>
      </div>
    );
  } else {
    const single = kind !== "text" && kind !== "other";
    const input =
      kind === "time" ? (
        <input
          autoFocus
          type="time"
          step={1}
          value={text.slice(0, 8)}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && commitText()}
          className={`${field} h-9 font-mono`}
        />
      ) : single ? (
        <input
          autoFocus
          value={text}
          inputMode={
            kind === "integer" ||
            kind === "bigint" ||
            kind === "decimal" ||
            kind === "float"
              ? "decimal"
              : undefined
          }
          onChange={(e) => {
            setText(e.target.value);
            setError(null);
          }}
          onKeyDown={(e) => e.key === "Enter" && commitText()}
          placeholder={
            kind === "binary" ? "0x…" : kind === "uuid" ? "00000000-0000-…" : ""
          }
          className={`${field} h-9 font-mono`}
        />
      ) : (
        <textarea
          autoFocus
          rows={Math.min(8, Math.max(3, text.split("\n").length))}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setError(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              commitText();
            }
          }}
          className={`${field} thin-scrollbar resize-y py-2 leading-relaxed`}
        />
      );
    body = (
      <div className="p-3">
        {input}
        {kind === "uuid" && (
          <button
            type="button"
            onClick={() => setText(crypto.randomUUID())}
            className="mt-2 flex items-center gap-1 rounded-md px-2 py-1 text-[12px] text-muted-foreground transition-colors hover:bg-ink/[0.05] hover:text-foreground"
          >
            <Wand2 className="h-3.5 w-3.5" /> Generate a UUID
          </button>
        )}
        {!single && (
          <p className="mt-2 text-[11px] text-subtle">
            ↵ to save · ⇧↵ for a new line
          </p>
        )}
      </div>
    );
  }

  return (
    <div
      ref={ref}
      role="dialog"
      aria-label={`Edit ${name}`}
      style={position}
      className="fixed z-[150] overflow-hidden rounded-xl border border-line-strong bg-card shadow-[0_16px_48px_rgb(0_0_0/0.16)]"
      onMouseDown={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center gap-2 border-b border-border px-3 py-2">
        {column?.columnKey === "PRI" ? (
          <KeyRound className="h-3.5 w-3.5 shrink-0 text-warn" />
        ) : reference ? (
          <Link2 className="h-3.5 w-3.5 shrink-0 text-accent-fg" />
        ) : null}
        <span className="truncate text-[13px] font-medium text-foreground">
          {name}
        </span>
        <span className="truncate font-mono text-[11px] text-subtle">
          {column?.fullType || column?.type}
        </span>
        {reference && (
          <span className="ml-auto shrink-0 truncate font-mono text-[11px] text-accent-fg">
            → {column!.referencedTable}.{column!.referencedColumn}
          </span>
        )}
      </div>

      {body}

      {error && (
        <p className="border-t border-border bg-err/[0.06] px-3 py-2 text-[12px] text-err">
          {error}
        </p>
      )}

      <div className="flex items-center gap-2 border-t border-border bg-bg-200 px-2 py-2">
        {nullable && value !== null && value !== undefined && (
          <button
            type="button"
            disabled={saving}
            onClick={() => void commit(null)}
            className="rounded-md px-2.5 py-1 text-[12px] text-muted-foreground transition-colors hover:bg-ink/[0.06] hover:text-foreground"
          >
            Set NULL
          </button>
        )}
        <div className="ml-auto flex items-center gap-2">
          {saving && <Loader2 className="h-4 w-4 animate-spin text-subtle" />}
          <button
            type="button"
            onClick={onCancel}
            className="rounded-md px-2.5 py-1 text-[12px] text-muted-foreground transition-colors hover:bg-ink/[0.06] hover:text-foreground"
          >
            Cancel
          </button>
          {!instant && (
            <button
              type="button"
              disabled={saving || !!jsonError}
              onClick={() => commitText()}
              className="rounded-md bg-primary px-3 py-1 text-[12px] font-medium text-white transition-colors hover:bg-primary-hover disabled:opacity-50"
            >
              Save
            </button>
          )}
        </div>
      </div>

      {reference && column && (
        <FKTablePickerModal
          isOpen={browsing}
          onClose={() => setBrowsing(false)}
          onSelect={(v) => {
            setBrowsing(false);
            void commit(fromEditText(String(v), column));
          }}
          referencedTable={column.referencedTable!}
          referencedColumn={column.referencedColumn!}
          clusterId={clusterId}
          selectedValue={value as string | number | boolean | null}
        />
      )}
    </div>
  );
}
