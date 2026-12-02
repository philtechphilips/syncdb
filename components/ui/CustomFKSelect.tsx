import React, { useEffect, useRef, useState } from "react";
import { ChevronDown, Link2 } from "lucide-react";
import ReferenceList from "./ReferenceList";
import FKTablePickerModal from "./FKTablePickerModal";

interface CustomFKSelectProps {
  value: unknown;
  onChange: (val: unknown) => void;
  referencedTable: string;
  referencedColumn: string;
  clusterId: string;
  disabled?: boolean;
  placeholder?: string;
  isNull?: boolean;
}

/** Foreign-key field: shows the key and lets you pick a row of the referenced table. */
const CustomFKSelect = ({
  value,
  onChange,
  referencedTable,
  referencedColumn,
  clusterId,
  disabled,
  placeholder,
  isNull,
}: CustomFKSelectProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node))
        setIsOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [isOpen]);

  const hasValue = value !== undefined && value !== null && value !== "";

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        disabled={disabled || isNull}
        onClick={() => setIsOpen(!isOpen)}
        className="flex h-10 w-full items-center justify-between gap-2 rounded-md border border-line-strong bg-background px-3 text-sm text-foreground outline-none transition-colors hover:bg-ink/[0.03] focus:border-primary/60 disabled:opacity-40"
      >
        <span className="flex min-w-0 items-center gap-2">
          <Link2 className="h-3.5 w-3.5 shrink-0 text-subtle" />
          <span
            className={`truncate ${hasValue ? "font-mono" : "text-subtle"}`}
          >
            {hasValue
              ? String(value)
              : placeholder || `Pick a row from ${referencedTable}…`}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-2 text-[11px] text-subtle">
          {referencedTable}.{referencedColumn}
          <ChevronDown
            className={`h-4 w-4 transition-transform ${isOpen ? "rotate-180" : ""}`}
          />
        </span>
      </button>

      {isOpen && (
        <div className="absolute top-full right-0 left-0 z-[210] mt-2 overflow-hidden rounded-xl border border-line-strong bg-card shadow-[0_16px_48px_rgb(0_0_0/0.12)]">
          <ReferenceList
            clusterId={clusterId}
            table={referencedTable}
            column={referencedColumn}
            value={value}
            autoFocus
            onSelect={(v) => {
              onChange(v);
              setIsOpen(false);
            }}
            onBrowse={() => {
              setShowModal(true);
              setIsOpen(false);
            }}
          />
        </div>
      )}

      <FKTablePickerModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onSelect={(val) => {
          onChange(val);
          setShowModal(false);
        }}
        referencedTable={referencedTable}
        referencedColumn={referencedColumn}
        clusterId={clusterId}
        selectedValue={value as string | number | boolean | null}
      />
    </div>
  );
};

export default CustomFKSelect;
