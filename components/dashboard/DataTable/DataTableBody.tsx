import React from "react";
import { KeyRound, Link2, Maximize2, MoreHorizontal } from "lucide-react";
import { displayValue, isReference, type TableColumn } from "@/lib/cellValue";

interface DataTableBodyProps {
  rows: Record<string, unknown>[];
  filteredRows: Record<string, unknown>[];
  /** Key of each row (primary key, or position for key-less tables). */
  getRowKey: (row: Record<string, unknown>) => string;
  selectedRows: Set<string>;
  onToggleRow: (key: string) => void;
  onToggleAll: () => void;
  onOpenUpdateModal: (row: Record<string, unknown>) => void;
  onContextMenu: (e: React.MouseEvent, rowKey: string, colName: string) => void;
  editingCell: { rowKey: string; colName: string } | null;
  /** Opens the editor for a cell; `anchor` is the cell's position on screen. */
  onStartEdit: (rowKey: string, colName: string, anchor: DOMRect) => void;
  activeCell: { rowKey: string; colName: string } | null;
  /** Column details by name, for the header (type, key, reference). */
  columns: Map<string, TableColumn>;
}

const DataTableBody = ({
  rows,
  filteredRows,
  getRowKey,
  selectedRows,
  onToggleRow,
  onToggleAll,
  onOpenUpdateModal,
  onContextMenu,
  editingCell,
  onStartEdit,
  activeCell,
  columns,
}: DataTableBodyProps) => {
  const [columnWidths, setColumnWidths] = React.useState<
    Record<string, number>
  >({});

  const startResize = React.useCallback(
    (e: React.MouseEvent, key: string) => {
      e.preventDefault();
      const startX = e.pageX;
      const startWidth = columnWidths[key] || 150;

      const handleMouseMove = (moveEvent: MouseEvent) => {
        const newWidth = Math.max(80, startWidth + (moveEvent.pageX - startX));
        setColumnWidths((prev) => ({ ...prev, [key]: newWidth }));
      };

      const handleMouseUp = () => {
        document.removeEventListener("mousemove", handleMouseMove);
        document.removeEventListener("mouseup", handleMouseUp);
      };

      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
    },
    [columnWidths],
  );
  return (
    <div className="flex-1 overflow-auto thin-scrollbar">
      <table className="w-full text-left border-collapse min-w-max table-fixed">
        <thead className="sticky top-0 bg-bg-200 z-10 border-b border-border">
          <tr>
            <th className="h-9 w-10 text-center border-r border-border">
              <input
                type="checkbox"
                checked={selectedRows.size === rows.length && rows.length > 0}
                onChange={onToggleAll}
                className="accent-primary w-3.5 h-3.5 rounded border-line-strong bg-ink/5"
              />
            </th>
            <th className="h-9 w-9 border-r border-border"></th>
            {rows.length > 0 &&
              Object.keys(rows[0]).map((col) => {
                const meta = columns.get(col);
                return (
                  <th
                    key={col}
                    style={{ width: columnWidths[col] || 150 }}
                    title={
                      meta && isReference(meta)
                        ? `${col} → ${meta.referencedTable}.${meta.referencedColumn}`
                        : undefined
                    }
                    className="h-9 px-3 text-xs font-medium text-muted-foreground border-r border-border last:border-0 relative group/header"
                  >
                    <div className="flex items-center gap-1.5">
                      {meta?.columnKey === "PRI" && (
                        <KeyRound className="h-3 w-3 shrink-0 text-warn" />
                      )}
                      {meta && isReference(meta) && (
                        <Link2 className="h-3 w-3 shrink-0 text-accent-fg" />
                      )}
                      <span className="truncate font-mono text-foreground/90">
                        {col}
                      </span>
                      {meta && (
                        <span className="ml-auto shrink-0 truncate font-mono text-[10px] font-normal text-subtle">
                          {meta.type}
                        </span>
                      )}
                      <div
                        onMouseDown={(e) => startResize(e, col)}
                        className="absolute top-0 right-0 w-1 h-full cursor-col-resize hover:bg-primary/50 transition-colors z-20 active:bg-primary"
                      />
                    </div>
                  </th>
                );
              })}
            <th className="h-9 w-10"></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {filteredRows.map((row) => {
            const rowId = getRowKey(row);
            return (
              <tr
                key={rowId}
                className={`group transition-colors ${selectedRows.has(rowId) ? "bg-primary/[0.06]" : "hover:bg-ink/[0.02]"}`}
              >
                <td className="h-9 w-10 text-center border-r border-border">
                  <input
                    type="checkbox"
                    checked={selectedRows.has(rowId)}
                    onChange={() => onToggleRow(rowId)}
                    className="accent-primary w-3.5 h-3.5 rounded border-line-strong bg-ink/10"
                  />
                </td>
                <td className="h-9 w-9 text-center border-r border-border">
                  <button
                    onClick={() => onOpenUpdateModal(row)}
                    className="p-1 rounded opacity-0 group-hover:opacity-100 text-subtle hover:text-accent-fg hover:bg-primary/10 transition-colors"
                    title="Update Row"
                  >
                    <Maximize2 className="h-2.5 w-2.5" />
                  </button>
                </td>
                {Object.keys(row).map((col) => {
                  const isEditing =
                    editingCell?.rowKey === rowId &&
                    editingCell?.colName === col;
                  const isNull = row[col] === null || row[col] === undefined;
                  return (
                    <td
                      key={col}
                      onContextMenu={(e) => onContextMenu(e, rowId, col)}
                      onDoubleClick={(e) =>
                        onStartEdit(
                          rowId,
                          col,
                          e.currentTarget.getBoundingClientRect(),
                        )
                      }
                      style={{ width: columnWidths[col] || 150 }}
                      className={`h-9 max-w-0 px-3 font-mono text-xs border-r border-border last:border-0 relative cursor-pointer select-none text-foreground/80 ${isNull ? "italic text-subtle" : ""} ${
                        isEditing
                          ? "outline outline-2 -outline-offset-2 outline-primary bg-primary/5 z-10"
                          : activeCell?.rowKey === rowId &&
                              activeCell?.colName === col
                            ? "outline outline-1 outline-primary/30 bg-primary/5 z-10"
                            : ""
                      }`}
                    >
                      {col === "status" ? (
                        <div className="flex items-center gap-2">
                          <div
                            className={`h-1.5 w-1.5 rounded-full ${row[col] === "Active" ? "bg-primary" : "bg-ink/20"}`}
                          ></div>
                          <span
                            className={`${row[col] === "Active" ? "text-foreground" : "text-muted-foreground"}`}
                          >
                            {displayValue(row[col])}
                          </span>
                        </div>
                      ) : (
                        <div
                          className="truncate"
                          title={displayValue(row[col])}
                        >
                          {displayValue(row[col])}
                        </div>
                      )}
                    </td>
                  );
                })}
                <td className="h-9 pr-2 text-right">
                  <button className="p-1 rounded opacity-0 group-hover:opacity-100 hover:bg-ink/5 transition-all outline-none">
                    <MoreHorizontal className="h-4 w-4 text-subtle hover:text-foreground" />
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default DataTableBody;
