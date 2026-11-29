import { useId, useMemo } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { monthlyTrend, prioritySignals } from "@/data";
import { useFilters } from "@/context/FilterContext";
import { StatusBadge } from "@/components/shared/StatusBadge";
import DataTable from "@/components/ui/DataTable";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs";
import { fmtMinutes, fmtPct, fmtSignedPct, prettyCategory } from "@/lib/format";
import type { PrioritySignalRow, PriorityState } from "@/types/dashboard";

function formatDriverMetric(row: PrioritySignalRow): string {
  switch (row.primary_driver) {
    case "Backlog":
      return `${fmtPct(row.backlog_ratio)} open`;
    case "Growth":
      return `${fmtSignedPct(row.growth_pct)} YoY`;
    case "Delay":
      return `${fmtMinutes(row.latest_median_resolution)} wait`;
    case "Equity":
      return row.equity_gap_pct !== null
        ? `${fmtSignedPct(row.equity_gap_pct, 1, false)} gap`
        : "Equity";
    default:
      return row.primary_driver ?? "—";
  }
}

const STATE_RANK: Record<PriorityState, number> = {
  Critical: 0,
  Watch: 1,
  Stable: 2,
  "Insufficient Data": 3,
};

const TREND_TONE: Record<PriorityState, string> = {
  Critical: "#D55E00",
  Watch: "#E69F00",
  Stable: "#56B4E9",
  "Insufficient Data": "#94A3B8",
};

const SPARK_WIDTH = 88;
const SPARK_HEIGHT = 24;
const TREND_MONTHS = 12;

function Sparkline({ series, color }: { series: number[]; color: string }) {
  const gradId = useId();
  if (series.length < 2) {
    return (
      <div
        aria-hidden
        className="flex items-center justify-center font-mono text-[9px] text-ink-muted"
        style={{ width: SPARK_WIDTH, height: SPARK_HEIGHT }}
      >
        n/a
      </div>
    );
  }
  const lo = Math.min(...series);
  const hi = Math.max(...series);
  const span = hi - lo || 1;
  const pad = 2;
  const innerH = SPARK_HEIGHT - pad * 2;
  const stepX = SPARK_WIDTH / (series.length - 1);
  const coords = series.map((v, i) => ({
    x: i * stepX,
    y: pad + innerH - ((v - lo) / span) * innerH,
  }));
  const points = coords.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const areaPath = `M ${coords[0].x.toFixed(1)},${SPARK_HEIGHT} L ${coords
    .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(" L ")} L ${coords[coords.length - 1].x.toFixed(1)},${SPARK_HEIGHT} Z`;
  const last = coords[coords.length - 1];

  return (
    <svg
      width={SPARK_WIDTH}
      height={SPARK_HEIGHT}
      viewBox={`0 0 ${SPARK_WIDTH} ${SPARK_HEIGHT}`}
      role="img"
      aria-label={`Last ${series.length} months trend`}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.28} />
          <stop offset="100%" stopColor={color} stopOpacity={0.02} />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradId})`} />
      <polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={last.x} cy={last.y} r={2.2} fill={color} />
    </svg>
  );
}

export default function PriorityPanel() {
  const { setCategory, category, borough } = useFilters();

  const trendByCategory = useMemo(() => {
    const totals = new Map<string, Map<string, number>>();
    for (const row of monthlyTrend) {
      if (borough !== "(All)" && row.borough !== borough) continue;
      const cat = row.operational_category;
      const month = String(row.created_month).slice(0, 10);
      const inner = totals.get(cat) ?? new Map<string, number>();
      inner.set(month, (inner.get(month) ?? 0) + row.request_count);
      totals.set(cat, inner);
    }
    const out = new Map<string, number[]>();
    for (const [cat, perMonth] of totals) {
      const months = Array.from(perMonth.keys()).sort();
      const tail = months.slice(-TREND_MONTHS);
      out.set(
        cat,
        tail.map((m) => perMonth.get(m) ?? 0),
      );
    }
    return out;
  }, [borough]);

  const allSorted = useMemo(() => {
    const filtered =
      category === "(All)"
        ? prioritySignals
        : prioritySignals.filter((r) => r.operational_category === category);
    return [...filtered].sort((a, b) => {
      const sa = STATE_RANK[a.priority_state] ?? 9;
      const sb = STATE_RANK[b.priority_state] ?? 9;
      if (sa !== sb) return sa - sb;
      return (b.priority_score ?? -Infinity) - (a.priority_score ?? -Infinity);
    });
  }, [category]);

  const topEight = useMemo(() => allSorted.slice(0, 8), [allSorted]);

  const columns = useMemo<ColumnDef<PrioritySignalRow, unknown>[]>(
    () => [
      {
        accessorKey: "operational_category",
        header: "Category",
        cell: ({ row }) => (
          <span className="font-medium text-ink">
            {prettyCategory(row.original.operational_category)}
          </span>
        ),
      },
      {
        accessorKey: "priority_state",
        header: "State",
        cell: ({ row }) => <StatusBadge state={row.original.priority_state} />,
      },
      {
        accessorKey: "priority_percentile",
        header: "Urgency",
        cell: ({ row }) => (
          <span className="font-mono">
            {Math.round((row.original.priority_percentile ?? 0) * 100)}
          </span>
        ),
      },
      {
        accessorKey: "growth_pct",
        header: "YoY %",
        cell: ({ row }) => (
          <span className="font-mono">
            {fmtSignedPct(row.original.growth_pct)}
          </span>
        ),
      },
      {
        accessorKey: "backlog_ratio",
        header: "Backlog",
        cell: ({ row }) => (
          <span className="font-mono">
            {fmtPct(row.original.backlog_ratio)}
          </span>
        ),
      },
      {
        accessorKey: "delay_pct",
        header: "Delay %",
        cell: ({ row }) => (
          <span className="font-mono">
            {fmtSignedPct(row.original.delay_pct)}
          </span>
        ),
      },
      {
        accessorKey: "primary_driver",
        header: "Driver",
        cell: ({ row }) => (
          <span className="text-ink-muted">
            {row.original.primary_driver ?? "—"}
          </span>
        ),
      },
    ],
    [],
  );

  return (
    <Tabs defaultValue="queue" className="w-full">
      <div className="flex items-center justify-between border-b border-ink-grid px-3 py-2">
        <span className="text-[11px] font-medium text-ink-muted">
          Click row to filter dashboard
        </span>
        <TabsList>
          <TabsTrigger value="queue">Queue</TabsTrigger>
          <TabsTrigger value="table">Full Table</TabsTrigger>
        </TabsList>
      </div>

      <TabsContent value="queue" className="mt-0">
        <ul className="divide-y divide-ink-grid">
          {topEight.map((row) => {
            const selected = category === row.operational_category;
            const series = trendByCategory.get(row.operational_category) ?? [];
            const tone = TREND_TONE[row.priority_state] ?? "#56B4E9";
            return (
              <li key={row.operational_category}>
                <button
                  type="button"
                  onClick={() =>
                    setCategory(selected ? "(All)" : row.operational_category)
                  }
                  aria-pressed={selected}
                  className={`flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors ${
                    selected
                      ? "bg-accent-blue/10"
                      : "hover:bg-ink-soft/60"
                  }`}
                  title={`Urgency ${Math.round((row.priority_percentile ?? 0) * 100)}/100 | Driver: ${formatDriverMetric(row)} | Trend: last ${series.length} months`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-ink">
                      {prettyCategory(row.operational_category)}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-ink-muted">
                      <span>
                        Urgency{" "}
                        <strong className="font-mono text-ink tabular-nums">
                          {Math.round((row.priority_percentile ?? 0) * 100)}/100
                        </strong>
                      </span>
                      <span>·</span>
                      <span>
                        <strong className="text-ink">
                          {formatDriverMetric(row)}
                        </strong>
                      </span>
                      {row.growth_pct !== null &&
                        row.primary_driver !== "Growth" && (
                        <>
                          <span>·</span>
                          <span className="font-mono tabular-nums">
                            YoY {fmtSignedPct(row.growth_pct)}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2.5">
                    <Sparkline series={series} color={tone} />
                    <StatusBadge state={row.priority_state} />
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </TabsContent>

      <TabsContent value="table" className="mt-0 p-3">
        <DataTable
          data={allSorted}
          columns={columns}
          searchPlaceholder="Filter categories..."
          exportFilename="nyc311-priority-signals.csv"
          maxHeightClass="max-h-[340px]"
          onRowClick={(row) =>
            setCategory(
              category === row.operational_category
                ? "(All)"
                : row.operational_category,
            )
          }
          isRowSelected={(row) => category === row.operational_category}
        />
      </TabsContent>
    </Tabs>
  );
}
