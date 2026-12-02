"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, Loader2, Maximize2, Search } from "lucide-react";
import { displayValue, kindOf, type Row } from "@/lib/cellValue";
import { useReferenceRows } from "@/lib/useReferenceRows";

interface ReferenceListProps {
  clusterId: string;
  /** Referenced table and the column the foreign key points at. */
  table: string;
  column: string;
  value: unknown;
  onSelect: (value: unknown) => void;
  /** Opens the full table browser. */
  onBrowse?: () => void;
  autoFocus?: boolean;
}

const same = (a: unknown, b: unknown) =>
  a !== null &&
  a !== undefined &&
  b !== null &&
  b !== undefined &&
  String(a) === String(b);

/** Searchable list of rows in a referenced table; picking one returns its key. */
export default function ReferenceList({
  clusterId,
  table,
  column,
  value,
  onSelect,
  onBrowse,
  autoFocus,
}: ReferenceListProps) {
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = setTimeout(() => setSearch(query), 250);
    return () => clearTimeout(t);
  }, [query]);

  const { rows, error, isLoading, labelColumn, columns, limit } =
    useReferenceRows({
      clusterId,
      table,
      column,
      search,
    });

  // One extra short column to tell similar rows apart.
  const detailColumn =
    columns?.find(
      (c) =>
        c.name !== column &&
        c.name !== labelColumn &&
        ["text", "uuid", "date", "datetime", "datetimetz"].includes(kindOf(c)),
    )?.name ?? null;

  const pick = (row: Row) => onSelect(row[column]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(rows.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter" && rows[active]) {
      e.preventDefault();
      pick(rows[active]);
    }
  };

  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [active]);

  return (
    <div className="flex flex-col">
      <div className="flex items-center gap-2 border-b border-border p-2">
        <div className="relative flex-1">
          <Search className="absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-subtle" />
          <input
            autoFocus={autoFocus}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            placeholder={`Search ${table} by ${[column, labelColumn].filter(Boolean).join(" or ")}…`}
            className="h-8 w-full rounded-md border border-line-strong bg-background pr-3 pl-8 text-[13px] text-foreground outline-none placeholder:text-subtle focus:border-primary/60"
          />
        </div>
        {onBrowse && (
          <button
            type="button"
            onClick={onBrowse}
            title="Browse the whole table"
            className="flex h-8 w-8 items-center justify-center rounded-md border border-line-strong text-subtle transition-colors hover:bg-bg-300 hover:text-foreground"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <div
        ref={listRef}
        className="thin-scrollbar max-h-64 overflow-y-auto p-1"
      >
        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-8 text-[13px] text-subtle">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading {table}…
          </div>
        ) : error ? (
          <p className="px-3 py-6 text-center text-[13px] text-err">{error}</p>
        ) : rows.length === 0 ? (
          <p className="px-3 py-6 text-center text-[13px] text-subtle">
            {search
              ? `No rows in ${table} match “${search}”.`
              : `${table} has no rows.`}
          </p>
        ) : (
          rows.map((row, i) => {
            const selected = same(row[column], value);
            return (
              <button
                key={i}
                type="button"
                data-index={i}
                onMouseEnter={() => setActive(i)}
                onClick={() => pick(row)}
                className={`flex w-full items-center gap-3 rounded-md px-2.5 py-1.5 text-left transition-colors ${
                  i === active ? "bg-ink/[0.05]" : ""
                }`}
              >
                <span className="shrink-0 rounded bg-primary/10 px-1.5 py-0.5 font-mono text-[11px] text-accent-fg">
                  {displayValue(row[column])}
                </span>
                <span className="min-w-0 flex-1">
                  {labelColumn && (
                    <span className="block truncate text-[13px] text-foreground">
                      {displayValue(row[labelColumn])}
                    </span>
                  )}
                  {detailColumn && (
                    <span className="block truncate text-[11px] text-subtle">
                      {detailColumn}: {displayValue(row[detailColumn])}
                    </span>
                  )}
                </span>
                {selected && (
                  <Check className="h-4 w-4 shrink-0 text-accent-fg" />
                )}
              </button>
            );
          })
        )}
      </div>
      {!isLoading && !error && rows.length >= limit && (
        <p className="border-t border-border px-3 py-1.5 text-[11px] text-subtle">
          Showing the first {limit}. Search to narrow it down
          {onBrowse ? ", or browse the whole table." : "."}
        </p>
      )}
    </div>
  );
}
