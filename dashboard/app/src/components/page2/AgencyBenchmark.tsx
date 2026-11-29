import { useMemo } from "react";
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

  const rows = useMemo(() => {
    return agencyBenchmark.filter((r) => {
      if (category !== "(All)" && r.operational_category !== category)
        return false;
      if (r.closed_request_count < minSample) return false;
      return true;
    });
  }, [category, minSample]);

  const baseline = useMemo(() => {
    if (baselineMode === "City Median") {
      return {
        label: "City median",
        value: kpiHeader.median_resolution_minutes,
      };
    }
    if (category !== "(All)") {
      const match = agencyBenchmark.find(
        (r) => r.operational_category === category,
      );
      if (match) {
        return {
          label: `Category median · ${prettyCategory(category)}`,
          value: match.category_median_resolution,
        };
      }
    }
    return {
      label: "City median (fallback — no category selected)",
      value: kpiHeader.median_resolution_minutes,
    };
  }, [baselineMode, category]);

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
  const ribbonText =
    category === "(All)"
      ? "Showing all categories. Pick a category in the filter bar to see workload-normalised ranking."
      : slowest
        ? `In ${prettyCategory(category)}, ${slowest.agency} runs the slowest at ${fmtMinutes(slowest.median_resolution_minutes)} (vs ${fmtMinutes(baseline.value)} ${baseline.label.toLowerCase()})${slowestIsDohmh ? " \u2014 treat as indicative; DOHMH data-quality caveat applies." : "."}`
        : "No agencies meet the minimum sample threshold for the current category.";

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
        eyebrow="Page 2 — Agency Bottleneck Benchmark"
        title="Where resolution drags, controlling for workload"
        description="Workload-normalised resolution times per agency. Pick a category to compare apples-to-apples; the city median is shown for context."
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
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Tabs defaultValue="chart" className="lg:col-span-3">
          <Card
            title="Ranked benchmark"
            subtitle={`Agencies sorted by median resolution · ${rows.length} agencies meet n ≥ ${minSample}`}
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
          <Card
            title="Deviation distribution"
            subtitle="Closed volume vs median resolution"
          >
            <DeviationScatter
              rows={rows}
              baselineLabel={baseline.label}
              baselineValue={baseline.value}
            />
          </Card>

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
                <strong>Workload normalised.</strong> Agencies are compared
                within a category, then ranked across categories using a
                percentile rank (see methodology docs).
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
