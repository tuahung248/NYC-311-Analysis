import { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Info, Warning } from "@phosphor-icons/react";
import Card from "@/components/shared/Card";
import FilterBar from "@/components/shared/FilterBar";
import PageHeader from "@/components/shared/PageHeader";
import { ConfidencePill } from "@/components/shared/StatusBadge";
import DataTable from "@/components/ui/DataTable";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs";
import { agencyBenchmark, kpiHeader } from "@/data";
import { useFilters } from "@/context/FilterContext";
import {
  fmtCount,
  fmtMinutes,
  fmtSignedPct,
  prettyCategory,
} from "@/lib/format";
import type { AgencyBenchmarkRow } from "@/types/dashboard";
import RankedBarChart from "./RankedBarChart";
import DeviationScatter from "./DeviationScatter";

export default function AgencyBenchmark() {
  const { category, baselineMode, minSample } = useFilters();
  const [showScatter, setShowScatter] = useState(false);

  const effectiveCategory = useMemo(() => {
    if (category !== "(All)") return category;
    if (agencyBenchmark.some((r) => r.operational_category === "HOUSING_MAINTENANCE")) {
      return "HOUSING_MAINTENANCE";
    }
    return agencyBenchmark[0]?.operational_category ?? "(All)";
  }, [category]);

  const categoryRows = useMemo(() => {
    return agencyBenchmark.filter((r) => {
      if (effectiveCategory !== "(All)" && r.operational_category !== effectiveCategory)
        return false;
      return true;
    });
  }, [effectiveCategory]);

  const rows = useMemo(() => {
    return categoryRows.filter((r) => r.closed_request_count >= minSample);
  }, [categoryRows, minSample]);

  const baseline = useMemo(() => {
    if (baselineMode === "City Median") {
      return {
        label: "City median",
        value: kpiHeader.median_resolution_minutes,
      };
    }
    if (effectiveCategory !== "(All)") {
      const match = agencyBenchmark.find(
        (r) => r.operational_category === effectiveCategory,
      );
      if (match) {
        return {
          label: `Category median · ${prettyCategory(effectiveCategory)}`,
          value: match.category_median_resolution,
        };
      }
    }
    return {
      label: "Citywide typical wait",
      value: kpiHeader.median_resolution_minutes,
    };
  }, [baselineMode, effectiveCategory]);

  const slowest = useMemo(() => {
    const reliable = rows.filter((r) => !r.is_low_sample);
    const pool = reliable.length > 0 ? reliable : rows;
    if (pool.length === 0) return null;
    return [...pool].sort(
      (a, b) => b.median_resolution_minutes - a.median_resolution_minutes,
    )[0];
  }, [rows]);

  const slowestIsDohmh =
    !!slowest && slowest.agency.toUpperCase().startsWith("DOHMH");
  const defaultNotice =
    category === "(All)"
      ? `Defaulting to ${prettyCategory(effectiveCategory)} so agencies are compared apples-to-apples within one complaint type. `
      : "";
  const ribbonText = slowest
    ? `${defaultNotice}In ${prettyCategory(effectiveCategory)}, ${slowest.agency} runs the slowest at ${fmtMinutes(slowest.median_resolution_minutes)} (vs ${fmtMinutes(baseline.value)} ${baseline.label.toLowerCase()})${slowestIsDohmh ? " \u2014 treat as indicative; DOHMH data-quality caveat applies." : "."}`
    : `${defaultNotice}No agencies meet the minimum sample threshold for ${prettyCategory(effectiveCategory)}.`;

  const columns = useMemo<ColumnDef<AgencyBenchmarkRow, unknown>[]>(
    () => [
      {
        accessorKey: "agency",
        header: "Agency",
        cell: ({ row }) => {
          const isDohmh = row.original.agency.toUpperCase().startsWith("DOHMH");
          return (
            <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
              {row.original.agency}
              {isDohmh && (
                <Warning
                  size={14}
                  weight="fill"
                  className="text-state-watch"
                  aria-label="DOHMH data-quality caveat"
                />
              )}
            </span>
          );
        },
      },
      {
        accessorKey: "operational_category",
        header: "Category",
        cell: ({ row }) => (
          <span>{prettyCategory(row.original.operational_category)}</span>
        ),
      },
      {
        accessorKey: "median_resolution_minutes",
        header: "Median",
        cell: ({ row }) => (
          <span className="font-mono">
            {fmtMinutes(row.original.median_resolution_minutes)}
          </span>
        ),
      },
      {
        accessorKey: "closed_request_count",
        header: "Closed",
        cell: ({ row }) => (
          <span className="font-mono">
            {fmtCount(row.original.closed_request_count)}
          </span>
        ),
      },
      {
        accessorKey: "category_deviation_pct",
        header: "vs Cat",
        cell: ({ row }) => (
          <span className="font-mono">
            {fmtSignedPct(row.original.category_deviation_pct)}
          </span>
        ),
      },
      {
        accessorKey: "city_deviation_pct",
        header: "vs City",
        cell: ({ row }) => (
          <span className="font-mono">
            {fmtSignedPct(row.original.city_deviation_pct)}
          </span>
        ),
      },
      {
        accessorKey: "percentile_band",
        header: "Band",
        cell: ({ row }) => (
          <span className="text-ink-muted">{row.original.percentile_band}</span>
        ),
      },
      {
        accessorKey: "confidence_label",
        header: "Confidence",
        cell: ({ row }) => (
          <ConfidencePill label={row.original.confidence_label} />
        ),
      },
    ],
    [],
  );

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Page 2 — Agency Response Speed"
        title="Where resolution drags, controlling for workload"
        description="Compared within same complaint type. Pick a category to compare apples-to-apples; the city median is shown for context."
        ribbon={
          <div className="flex items-start gap-2 rounded-lg border border-state-watch/40 bg-[#FFF8EA] px-3 py-2 text-xs text-[#7a5400] dark:bg-state-watch/15 dark:text-[#ffd57e]">
            <Warning size={15} weight="fill" className="mt-0.5 shrink-0" />
            <span>{ribbonText}</span>
          </div>
        }
      />

      <FilterBar
        show={{
          category: true,
          borough: false,
          baselineMode: true,
          minSample: true,
        }}
        minSampleMax={20000}
        minSampleStep={250}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Tabs defaultValue="chart" className="lg:col-span-3">
          <Card
            title="Ranked benchmark"
            subtitle={`Agencies sorted by median resolution · ${rows.length} of ${categoryRows.length} agencies meet n ≥ ${minSample}`}
            toolbar={
              <TabsList>
                <TabsTrigger value="chart">Chart</TabsTrigger>
                <TabsTrigger value="table">Table</TabsTrigger>
              </TabsList>
            }
          >
            <TabsContent value="chart" className="mt-0">
              <RankedBarChart
                rows={rows}
                baselineLabel={baseline.label}
                baselineValue={baseline.value}
              />
            </TabsContent>
            <TabsContent value="table" className="mt-0">
              <DataTable
                data={rows}
                columns={columns}
                searchPlaceholder="Filter agencies or categories..."
                exportFilename="nyc311-agency-benchmark.csv"
                maxHeightClass="max-h-[460px]"
              />
            </TabsContent>
          </Card>
        </Tabs>

        <div className="space-y-4 lg:col-span-2">
          <div className="card">
            <button
              type="button"
              onClick={() => setShowScatter((s) => !s)}
              aria-expanded={showScatter}
              className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold text-ink hover:bg-ink-soft/60"
            >
              <span>Advanced: Volume vs. Speed Scatter</span>
              <span className="text-xs font-normal text-ink-muted">
                {showScatter ? "Hide" : "Show"}
              </span>
            </button>
            {showScatter && (
              <div className="border-t border-ink-grid p-4">
                <DeviationScatter
                  rows={rows}
                  baselineLabel={baseline.label}
                  baselineValue={baseline.value}
                />
              </div>
            )}
          </div>

          <Card
            title="Read this with care"
            toolbar={<Info size={16} className="text-ink-muted" />}
          >
            <ul className="space-y-2 text-sm text-ink">
              <li>
                <strong>Median, never mean.</strong> Resolution times are
                right-skewed; a handful of unresolved cases would distort an
                average. All numbers here are medians.
              </li>
              <li>
                <strong>Compared within same complaint type.</strong> Agencies
                are compared within a category, then ranked across categories
                using a percentile rank (see methodology docs).
              </li>
              <li>
                <strong>DOHMH caveat.</strong> Treat DOHMH resolution numbers
                as indicative only — known data-quality issue from prior
                research.
              </li>
              <li>
                <strong>Low confidence muted.</strong> Bars and bubbles for
                agencies with fewer than{" "}
                <span className="font-mono tabular-nums">{minSample}</span>{" "}
                closed records are shown in grey and excluded from the ranking
                call-out.
              </li>
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
