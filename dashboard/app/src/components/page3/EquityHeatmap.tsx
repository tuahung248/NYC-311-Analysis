import { useMemo, useState } from "react";
import type { EquityHeatmapRow, IncomeQuartile } from "@/types/dashboard";
import { fmtCount, fmtMinutes, fmtSignedPct } from "@/lib/format";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/Tooltip";
import { cn } from "@/lib/cn";
import type { AnchorMode } from "./EquityLens";

type FixedUnit = "min" | "h" | "d";

// fmtMinutes auto-picks a unit per value (min/h/d), which is fine for a
// single stat but makes a grid of cells hard to compare at a glance when
// neighbouring cells land in different units. Pick one unit for the whole
// table based on its largest value, and format every cell in it.
function pickFixedUnit(maxMinutes: number): FixedUnit {
  if (maxMinutes >= 60 * 24) return "d";
  if (maxMinutes >= 60) return "h";
  return "min";
}

function fmtFixedUnit(minutes: number | null, unit: FixedUnit): string {
  if (minutes === null || Number.isNaN(minutes)) return "—";
  if (unit === "d") return `${(minutes / (60 * 24)).toFixed(1)} d`;
  if (unit === "h") return `${(minutes / 60).toFixed(1)} h`;
  return `${Math.round(minutes)} min`;
}

interface Props {
  rows: EquityHeatmapRow[];
  allRows: EquityHeatmapRow[];
  metric: "median" | "gap";
  anchorMode: AnchorMode;
}

const QUARTILES: IncomeQuartile[] = ["1", "2", "3", "4"];
const QUARTILE_LABELS: Record<IncomeQuartile, string> = {
  "1": "Lowest-Income ZIPs",
  "2": "Q2",
  "3": "Q3",
  "4": "Highest-Income ZIPs",
  UNKNOWN: "Unk",
};

const BOROUGHS = ["BRONX", "BROOKLYN", "MANHATTAN", "QUEENS", "STATEN ISLAND"];

function hexToRgb(hex: string) {
  const h = hex.replace("#", "");
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
  };
}

function mixRgb(a: string, b: string, t: number) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const r = Math.round(ca.r + (cb.r - ca.r) * t);
  const g = Math.round(ca.g + (cb.g - ca.g) * t);
  const bl = Math.round(ca.b + (cb.b - ca.b) * t);
  return { r, g, b: bl, css: `rgb(${r}, ${g}, ${bl})` };
}

function relativeLuminance(r: number, g: number, b: number): number {
  const [rs, gs, bs] = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function colorFor(
  metric: "median" | "gap",
  value: number,
  range: [number, number],
) {
  const [lo, hi] = range;
  if (hi === lo) {
    return { bg: "#CBD5E1", fg: "#0F172A" };
  }
  const t = Math.max(0, Math.min(1, (value - lo) / (hi - lo)));
  let rgb: { r: number; g: number; b: number; css: string };

  if (metric === "gap") {
    if (value < 0) {
      const k = Math.max(0, Math.min(1, -value / Math.abs(lo || 1)));
      rgb = mixRgb("#0072B2", "#F1F5F9", 1 - k);
    } else {
      const k = Math.max(0, Math.min(1, value / Math.abs(hi || 1)));
      rgb = mixRgb("#F1F5F9", "#D55E00", k);
    }
  } else {
    rgb = mixRgb("#0072B2", "#D55E00", t);
  }

  const lum = relativeLuminance(rgb.r, rgb.g, rgb.b);
  return {
    bg: rgb.css,
    fg: lum > 0.38 ? "#0F172A" : "#FFFFFF",
  };
}

export default function EquityHeatmap({
  rows,
  allRows,
  metric,
  anchorMode,
}: Props) {
  const [hoveredCell, setHoveredCell] = useState<{
    borough: string;
    quartile: string;
  } | null>(null);

  const gapField: "gap_vs_q4_pct" | "gap_vs_city_pct" =
    anchorMode === "q4" ? "gap_vs_q4_pct" : "gap_vs_city_pct";

  const monotonicByBorough = useMemo(() => {
    const map = new Map<string, boolean | null>();
    for (const r of allRows) {
      if (!map.has(r.borough)) map.set(r.borough, r.gradient_monotonic);
    }
    return map;
  }, [allRows]);

  const { matrix, range } = useMemo(() => {
    const m = new Map<string, EquityHeatmapRow>();
    for (const row of rows) {
      m.set(`${row.borough}|${row.income_quartile}`, row);
    }
    const numeric: number[] = [];
    for (const r of rows) {
      if (r.is_low_sample) continue;
      const v =
        metric === "median" ? r.median_resolution_minutes : r[gapField];
      if (v !== null && Number.isFinite(v)) numeric.push(v);
    }
    const lo = numeric.length ? Math.min(...numeric) : 0;
    const hi = numeric.length ? Math.max(...numeric) : 1;
    return { matrix: m, range: [lo, hi] as [number, number] };
  }, [rows, metric, gapField]);

  const timeUnit = useMemo(() => {
    const all = rows
      .map((r) => r.median_resolution_minutes)
      .filter((v): v is number => v !== null && Number.isFinite(v));
    return pickFixedUnit(all.length ? Math.max(...all) : 0);
  }, [rows]);

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[480px] border-separate border-spacing-1.5 text-sm">
        <thead>
          <tr>
            <th className="w-40 text-left text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
              Borough \ Income
            </th>
            {QUARTILES.map((q) => (
              <th
                key={q}
                className={cn(
                  "rounded-md py-1 text-center text-[11px] font-semibold uppercase tracking-wide transition-colors",
                  hoveredCell?.quartile === q
                    ? "bg-accent-blue/10 text-accent-blue"
                    : "text-ink-muted",
                )}
              >
                {QUARTILE_LABELS[q]}
                {q === "1" && (
                  <span className="ml-1 text-[10px] font-normal opacity-80">
                    (low)
                  </span>
                )}
                {q === "4" && (
                  <span className="ml-1 text-[10px] font-normal opacity-80">
                    (high)
                  </span>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {BOROUGHS.map((borough) => {
            const monotonic = monotonicByBorough.get(borough);
            const isNonMonotonic = monotonic === false;
            const rowHighlighted = hoveredCell?.borough === borough;
            return (
              <tr key={borough}>
                <th
                  className={cn(
                    "rounded-md px-2 text-left text-xs font-semibold transition-colors",
                    rowHighlighted
                      ? "bg-accent-blue/10 text-accent-blue"
                      : "text-ink",
                  )}
                >
                  <div className="flex items-center gap-1.5">
                    <span>{borough}</span>
                    {isNonMonotonic && (
                      <span
                        className="inline-flex items-center rounded-sm border border-state-watch/50 bg-[#FCEBC9] px-1 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-[#7a5400] dark:bg-state-watch/20 dark:text-[#ffd57e]"
                        title="Non-monotonic income gradient — Q1 to Q4 medians do not strictly improve. May reflect a single-ZIP quartile bucket."
                      >
                        Mixed pattern
                      </span>
                    )}
                  </div>
                </th>
                {QUARTILES.map((q) => {
                  const row = matrix.get(`${borough}|${q}`);
                  if (!row) {
                    const allRow = allRows.find(
                      (r) => r.borough === borough && r.income_quartile === q,
                    );
                    const subText = allRow
                      ? `n=${fmtCount(allRow.closed_request_count)} (below threshold)`
                      : "no data";
                    return (
                      <td
                        key={q}
                        onMouseEnter={() =>
                          setHoveredCell({ borough, quartile: q })
                        }
                        onMouseLeave={() => setHoveredCell(null)}
                        className="rounded-lg border border-dashed border-ink-grid bg-surface p-3 text-center font-mono text-[11px] italic text-ink-muted"
                      >
                        {subText}
                      </td>
                    );
                  }
                  const isLow = row.is_low_sample;
                  const value =
                    metric === "median"
                      ? row.median_resolution_minutes
                      : row[gapField];
                  const palette =
                    isLow || value === null
                      ? { bg: "var(--bg-subtle)", fg: "var(--text-muted)" }
                      : colorFor(metric, value, range);

                  const anchorTooltip =
                    anchorMode === "q4"
                      ? `Vs Q4 (within borough): ${fmtSignedPct(row.gap_vs_q4_pct)}`
                      : `Vs city median: ${fmtSignedPct(row.gap_vs_city_pct)}`;

                  return (
                    <Tooltip key={q}>
                      <TooltipTrigger asChild>
                        <td
                          onMouseEnter={() =>
                            setHoveredCell({ borough, quartile: q })
                          }
                          onMouseLeave={() => setHoveredCell(null)}
                          className="relative h-[78px] cursor-default rounded-lg p-2 align-middle transition-transform hover:scale-[1.02]"
                          style={{
                            background: palette.bg,
                            color: palette.fg,
                          }}
                        >
                          {isLow ? (
                            <div className="text-center font-mono text-[11px] tabular-nums">
                              <div>low n</div>
                              <div className="text-[10px]">
                                {fmtCount(row.closed_request_count)}
                              </div>
                            </div>
                          ) : (
                            <div className="text-center leading-tight">
                              <div className="font-mono text-[13px] font-bold tabular-nums">
                                {metric === "median"
                                  ? fmtMinutes(row.median_resolution_minutes)
                                  : fmtSignedPct(row[gapField])}
                              </div>
                              <div className="font-mono text-[10px] opacity-90 tabular-nums">
                                n={fmtCount(row.closed_request_count)}
                              </div>
                            </div>
                          )}
                        </td>
                      </TooltipTrigger>
                      <TooltipContent>
                        <div className="space-y-1">
                          <div className="font-semibold text-ink">
                            {borough} · {QUARTILE_LABELS[q]}
                          </div>
                          <div className="font-mono tabular-nums text-ink-muted">
                            Median: {fmtMinutes(row.median_resolution_minutes)}
                          </div>
                          <div className="font-mono tabular-nums text-ink-muted">
                            Closed: {fmtCount(row.closed_request_count)}
                          </div>
                          <div className="font-mono tabular-nums text-ink-muted">
                            {anchorTooltip}
                          </div>
                          <div className="text-[11px] text-ink-muted">
                            {row.confidence_label}
                          </div>
                          {row.suppression_reason && (
                            <div className="text-[11px] text-state-watch">
                              Note: {row.suppression_reason}
                            </div>
                          )}
                        </div>
                      </TooltipContent>
                    </Tooltip>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-ink-muted">
        <div className="inline-flex items-center gap-2">
          <span>Faster</span>
          <span
            className="inline-block h-2.5 w-24 rounded-full"
            style={{
              background:
                "linear-gradient(90deg, #0072B2 0%, #F1F5F9 50%, #D55E00 100%)",
            }}
          />
          <span>Slower</span>
        </div>
        <span className="inline-flex items-center gap-1">
          <span className="inline-block h-3 w-3 rounded-sm bg-ink-soft border border-ink-grid" />{" "}
          Low confidence (n &lt; threshold)
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-flex items-center rounded-sm border border-state-watch/50 bg-[#FCEBC9] px-1 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-[#7a5400] dark:bg-state-watch/20 dark:text-[#ffd57e]">
            Mixed pattern
          </span>
          Q1-&gt;Q4 gradient does not strictly improve
        </span>
      </div>
    </div>
  );
}
