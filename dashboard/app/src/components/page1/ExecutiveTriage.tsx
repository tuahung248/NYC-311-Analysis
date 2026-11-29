import { useMemo } from "react";
import { CheckCircle, Clock, Files, Stack } from "@phosphor-icons/react";
import KpiCard from "@/components/layout/KpiCard";
import Card from "@/components/shared/Card";
import FilterBar from "@/components/shared/FilterBar";
import PageHeader from "@/components/shared/PageHeader";
import { useFilters } from "@/context/FilterContext";
import { kpiBySlice, kpiHeader, prioritySignals } from "@/data";
import {
  fmtCompact,
  fmtHours,
  fmtMinutes,
  fmtPct,
  fmtSignedPct,
  prettyCategory,
} from "@/lib/format";
import ParetoChart from "./ParetoChart";
import MonthlyTrend from "./MonthlyTrend";
import PriorityPanel from "./PriorityPanel";
import CalloutsRow from "./CalloutsRow";

export default function ExecutiveTriage() {
  const { category, borough } = useFilters();

  const kpi = useMemo(() => {
    if (category === "(All)" && borough === "(All)") {
      return {
        total_complaints: kpiHeader.total_complaints,
        closure_rate: kpiHeader.closure_rate,
        median_resolution_hours: kpiHeader.median_resolution_hours,
        current_open_complaints: kpiHeader.current_open_complaints,
        backlog_growth_pct: kpiHeader.backlog_growth_pct,
        category_count: kpiHeader.category_count,
      };
    }
    const matching = kpiBySlice.filter(
      (r) =>
        (category === "(All)" || r.operational_category === category) &&
        (borough === "(All)" || r.borough === borough),
    );
    const total = matching.reduce((s, r) => s + r.total_complaints, 0);
    const closed = matching.reduce((s, r) => s + r.closed_complaints, 0);
    const curOpen = matching.reduce((s, r) => s + r.current_open_complaints, 0);
    const priorOpen = matching.reduce((s, r) => s + r.prior_open_complaints, 0);
    const weightedMin =
      closed > 0
        ? matching.reduce(
            (s, r) => s + (r.median_resolution_minutes ?? 0) * r.closed_complaints,
            0,
          ) / closed
        : 0;
    return {
      total_complaints: total,
      closure_rate: total > 0 ? closed / total : 0,
      median_resolution_hours: weightedMin / 60,
      current_open_complaints: curOpen,
      backlog_growth_pct:
        priorOpen > 0 ? (curOpen - priorOpen) / priorOpen : null,
      category_count: new Set(matching.map((r) => r.operational_category)).size,
    };
  }, [category, borough]);

  const backlogTrend =
    kpi.backlog_growth_pct === null
      ? "flat"
      : kpi.backlog_growth_pct > 0
        ? "up"
        : kpi.backlog_growth_pct < 0
          ? "down"
          : "flat";

  const brief = useMemo(() => {
    const valid = prioritySignals.filter((r) => r.latest_count >= 100);
    const topBacklog = [...valid].sort((a, b) => b.backlog_ratio - a.backlog_ratio)[0];
    const slowestWait = [...valid]
      .filter((r) => r.latest_median_resolution !== null)
      .sort((a, b) => (b.latest_median_resolution ?? 0) - (a.latest_median_resolution ?? 0))[0];
    const fastestGrowth = [...valid]
      .filter((r) => r.growth_pct !== null)
      .sort((a, b) => (b.growth_pct ?? -Infinity) - (a.growth_pct ?? -Infinity))[0];
    return { topBacklog, slowestWait, fastestGrowth };
  }, []);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Page 1 — Executive Triage"
        title="Where to focus next quarter"
        description="A four-card health snapshot, a top-of-stack priority queue, and the top complaint drivers + trend underneath. Click a bar or a priority row to filter the rest of the dashboard."
      />

      <Card title="Executive Brief" subtitle="Key signals across active categories">
        <ul className="space-y-1.5 text-sm text-ink">
          {brief.topBacklog && (
            <li>
              <strong>Top backlog:</strong>{" "}
              {prettyCategory(brief.topBacklog.operational_category)} (
              {fmtPct(brief.topBacklog.backlog_ratio)} open)
            </li>
          )}
          {brief.slowestWait && (
            <li>
              <strong>Slowest wait:</strong>{" "}
              {prettyCategory(brief.slowestWait.operational_category)} (
              {fmtMinutes(brief.slowestWait.latest_median_resolution)} typical wait)
            </li>
          )}
          {brief.fastestGrowth && (
            <li>
              <strong>Fastest-growing:</strong>{" "}
              {prettyCategory(brief.fastestGrowth.operational_category)} (
              {fmtSignedPct(brief.fastestGrowth.growth_pct)} YoY)
            </li>
          )}
        </ul>
      </Card>

      <FilterBar show={{ category: true, borough: true, topN: true }} />

      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <KpiCard
          label="Total complaints"
          value={fmtCompact(kpi.total_complaints)}
          sublabel={`across ${kpi.category_count} categories`}
          icon={<Files size={16} weight="duotone" />}
        />
        <KpiCard
          label="Median resolution"
          value={fmtHours(kpi.median_resolution_hours)}
          sublabel="citywide typical wait"
          icon={<Clock size={16} weight="duotone" />}
        />
        <KpiCard
          label="Closure rate"
          value={fmtPct(kpi.closure_rate)}
          sublabel="closed of total"
          emphasize="good"
          icon={<CheckCircle size={16} weight="duotone" />}
        />
        <KpiCard
          label="Open backlog"
          value={fmtCompact(kpi.current_open_complaints)}
          trend={backlogTrend as "up" | "down" | "flat"}
          trendLabel={fmtSignedPct(kpi.backlog_growth_pct)}
          sublabel="vs prior period"
          emphasize={kpi.backlog_growth_pct && kpi.backlog_growth_pct > 0 ? "bad" : "neutral"}
          icon={<Stack size={16} weight="duotone" />}
        />
      </section>

      <CalloutsRow />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Card
          title="Top Complaint Drivers"
          subtitle="Categories ranked by request count, with cumulative share"
          className="lg:col-span-3"
        >
          <ParetoChart />
        </Card>
        <Card
          title="Priority signals"
          subtitle="Critical / Watch / Stable, weighted from growth, backlog, delay, equity"
          className="lg:col-span-2"
          bodyClassName="p-0"
          toolbar={
            <span
              className="inline-flex h-4 w-4 cursor-help items-center justify-center rounded-full border border-ink-grid text-[10px] font-semibold text-ink-muted"
              title={
                "Priority score = 35% growth (z-score) + 30% backlog (z-score) + 20% delay (z-score) + 15% equity (z-score), each z-scored then percentile-ranked.\n\nCritical: >=90th percentile\nWatch: >=70th percentile\nStable: below 70th percentile\nInsufficient Data: latest_count < 100"
              }
            >
              i
            </span>
          }
        >
          <PriorityPanel />
        </Card>
      </div>

      <Card
        title="Monthly trend"
        subtitle="Multi-line by category, anomalies marked"
      >
        <MonthlyTrend />
      </Card>
    </div>
  );
}
