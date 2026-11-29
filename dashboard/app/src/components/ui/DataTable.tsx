import { useState } from "react";
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowsDownUp,
  ArrowUp,
  DownloadSimple,
  MagnifyingGlass,
} from "@phosphor-icons/react";
import { cn } from "@/lib/cn";

interface DataTableProps<TData> {
  data: TData[];
  columns: ColumnDef<TData, unknown>[];
  searchPlaceholder?: string;
  onRowClick?: (row: TData) => void;
  isRowSelected?: (row: TData) => boolean;
  exportFilename?: string;
  emptyMessage?: string;
  maxHeightClass?: string;
}

function downloadCsv<TData>(rows: TData[], filename: string) {
  if (rows.length === 0) return;
  const keys = Object.keys(rows[0] as Record<string, unknown>);
  const escape = (val: unknown) => {
    const s = val === null || val === undefined ? "" : String(val);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [
    keys.join(","),
    ...rows.map((r) =>
      keys.map((k) => escape((r as Record<string, unknown>)[k])).join(","),
    ),
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function DataTable<TData>({
  data,
  columns,
  searchPlaceholder = "Filter rows...",
  onRowClick,
  isRowSelected,
  exportFilename,
  emptyMessage = "No matching records.",
  maxHeightClass = "max-h-[420px]",
}: DataTableProps<TData>) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState("");

  const table = useReactTable({
    data,
    columns,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  const filteredRows = table.getRowModel().rows;

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="relative min-w-[200px] flex-1 max-w-xs">
          <MagnifyingGlass
            size={14}
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-muted"
          />
          <input
            type="text"
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
            placeholder={searchPlaceholder}
            className="h-8 w-full rounded-lg border border-ink-grid bg-surface pl-8 pr-3 text-xs text-ink placeholder:text-ink-muted focus:border-accent-blue focus:outline-none focus:ring-2 focus:ring-accent-blue/30"
          />
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] tabular-nums text-ink-muted">
            {filteredRows.length} rows
          </span>
          {exportFilename && (
            <button
              type="button"
              onClick={() =>
                downloadCsv(
                  filteredRows.map((r) => r.original),
                  exportFilename,
                )
              }
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-ink-grid bg-surface px-2.5 text-xs font-medium text-ink transition-colors hover:bg-ink-soft"
            >
              <DownloadSimple size={14} />
              CSV
            </button>
          )}
        </div>
      </div>

      <div
        className={cn(
          "overflow-auto rounded-lg border border-ink-grid bg-surface",
          maxHeightClass,
        )}
      >
        <table className="w-full border-collapse text-left text-xs">
          <thead className="sticky top-0 z-10 border-b border-ink-grid bg-ink-soft">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  const sorted = header.column.getIsSorted();
                  return (
                    <th
                      key={header.id}
                      className={cn(
                        "whitespace-nowrap px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-ink-muted",
                        canSort && "cursor-pointer select-none hover:text-ink",
                      )}
                      onClick={
                        canSort
                          ? header.column.getToggleSortingHandler()
                          : undefined
                      }
                    >
                      <span className="inline-flex items-center gap-1">
                        {flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )}
                        {canSort &&
                          (sorted === "asc" ? (
                            <ArrowUp size={12} weight="bold" className="text-accent-blue" />
                          ) : sorted === "desc" ? (
                            <ArrowDown size={12} weight="bold" className="text-accent-blue" />
                          ) : (
                            <ArrowsDownUp size={12} className="opacity-40" />
                          ))}
                      </span>
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-ink-grid">
            {filteredRows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-3 py-8 text-center text-xs text-ink-muted"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              filteredRows.map((row) => {
                const selected = isRowSelected?.(row.original) ?? false;
                return (
                  <tr
                    key={row.id}
                    onClick={
                      onRowClick ? () => onRowClick(row.original) : undefined
                    }
                    className={cn(
                      "transition-colors",
                      onRowClick && "cursor-pointer",
                      selected
                        ? "bg-accent-blue/10"
                        : "hover:bg-ink-soft/60",
                    )}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td
                        key={cell.id}
                        className="whitespace-nowrap px-3 py-2 text-ink tabular-nums"
                      >
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
