import { useEffect, useMemo, useState } from "react";
import api from "@/lib/api";
import { kindOf, type Row, type TableColumn } from "@/lib/cellValue";

const LIMIT = 50;
const LABEL_NAMES = [
  "name",
  "title",
  "label",
  "display_name",
  "full_name",
  "username",
  "email",
  "slug",
  "code",
];

/** The column that best describes a row to a person: name, title, email… */
export function pickLabelColumn(
  columns: TableColumn[] | null,
  keyColumn: string,
): string | null {
  if (!columns) return null;
  const textual = columns.filter(
    (c) => c.name !== keyColumn && ["text", "uuid"].includes(kindOf(c)),
  );
  for (const wanted of LABEL_NAMES) {
    const hit = textual.find((c) => c.name.toLowerCase() === wanted);
    if (hit) return hit.name;
  }
  return textual.find((c) => c.columnKey !== "PRI")?.name ?? null;
}

const rowsUrl = (clusterId: string, table: string) =>
  `/v1/clusters/${clusterId}/tables/${encodeURIComponent(table)}`;

/**
 * Rows of a referenced table for picking a foreign-key value. With a search
 * term it matches the key column and the label column (the API combines
 * filters with AND, so the two searches run side by side and are merged).
 */
export function useReferenceRows({
  clusterId,
  table,
  column,
  search,
}: {
  clusterId: string;
  table: string;
  column: string;
  search: string;
}) {
  const columnsKey = `${clusterId}|${table}`;
  const [meta, setMeta] = useState<{
    key: string;
    columns: TableColumn[];
  } | null>(null);

  useEffect(() => {
    if (!clusterId || !table) return;
    let alive = true;
    api
      .get(`${rowsUrl(clusterId, table)}/columns`, { _skipToast: true })
      .then((res) => {
        if (alive) setMeta({ key: columnsKey, columns: res.data ?? [] });
      })
      .catch(() => {
        if (alive) setMeta({ key: columnsKey, columns: [] });
      });
    return () => {
      alive = false;
    };
  }, [clusterId, table, columnsKey]);

  const columns = meta?.key === columnsKey ? meta.columns : null;
  const labelColumn = useMemo(
    () => pickLabelColumn(columns, column),
    [columns, column],
  );

  const term = search.trim();
  // Searching needs to know the label column first.
  const ready = !term || columns !== null;
  const requestKey = JSON.stringify([columnsKey, column, term, labelColumn]);
  const [result, setResult] = useState<{
    key: string;
    rows: Row[];
    error: string | null;
  } | null>(null);

  useEffect(() => {
    if (!clusterId || !table || !ready) return;
    let alive = true;
    const fetchRows = (filters?: unknown[]) =>
      api
        .get(rowsUrl(clusterId, table), {
          _skipToast: true,
          params: {
            page: 1,
            limit: LIMIT,
            ...(filters ? { filters: JSON.stringify(filters) } : {}),
          },
        })
        .then((res) => (res.data?.data ?? []) as Row[]);

    const searchColumns = term
      ? [...new Set([column, labelColumn].filter(Boolean) as string[])]
      : [];
    const requests = term
      ? searchColumns.map((c) =>
          fetchRows([{ column: c, operator: "contains", value: term }]).catch(
            () => [] as Row[],
          ),
        )
      : [fetchRows()];

    Promise.all(requests)
      .then((lists) => {
        const seen = new Set<string>();
        const rows: Row[] = [];
        for (const row of lists.flat()) {
          const id = JSON.stringify(row[column] ?? null);
          if (seen.has(id)) continue;
          seen.add(id);
          rows.push(row);
        }
        if (alive)
          setResult({
            key: requestKey,
            rows: rows.slice(0, LIMIT),
            error: null,
          });
      })
      .catch(() => {
        if (alive)
          setResult({
            key: requestKey,
            rows: [],
            error: `Could not load rows from ${table}.`,
          });
      });
    return () => {
      alive = false;
    };
  }, [clusterId, table, column, term, labelColumn, ready, requestKey]);

  const current = result?.key === requestKey ? result : null;
  return {
    rows: current?.rows ?? [],
    error: current?.error ?? null,
    isLoading: !current,
    labelColumn,
    columns,
    limit: LIMIT,
  };
}
