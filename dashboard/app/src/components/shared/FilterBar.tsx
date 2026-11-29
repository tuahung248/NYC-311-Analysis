import { ArrowCounterClockwise } from "@phosphor-icons/react";
import { useFilters } from "@/context/FilterContext";
import { allBoroughs, allCategories } from "@/data";
import { prettyCategory } from "@/lib/format";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/Select";
import { Slider } from "@/components/ui/Slider";

interface Props {
  show?: {
    category?: boolean;
    borough?: boolean;
    baselineMode?: boolean;
    minSample?: boolean;
    topN?: boolean;
  };
  minSampleMax?: number;
  minSampleStep?: number;
  className?: string;
}

export default function FilterBar({
  show,
  minSampleMax = 1000,
  minSampleStep = 50,
  className,
}: Props) {
  const f = useFilters();
  const visible = {
    category: show?.category ?? true,
    borough: show?.borough ?? true,
    baselineMode: show?.baselineMode ?? false,
    minSample: show?.minSample ?? false,
    topN: show?.topN ?? false,
  };

  return (
    <div
      className={`flex flex-wrap items-end gap-4 rounded-xl border border-ink-grid bg-surface p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] ${className ?? ""}`}
    >
      {visible.category && (
        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            Category
          </span>
          <Select value={f.category} onValueChange={(v) => f.setCategory(v)}>
            <SelectTrigger className="w-[210px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="(All)">All categories</SelectItem>
              {allCategories.map((c) => (
                <SelectItem key={c} value={c}>
                  {prettyCategory(c)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {visible.borough && (
        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            Borough
          </span>
          <Select
            value={f.borough}
            onValueChange={(v) => f.setBorough(v as typeof f.borough)}
          >
            <SelectTrigger className="w-[170px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="(All)">All boroughs</SelectItem>
              {allBoroughs.map((b) => (
                <SelectItem key={b} value={b}>
                  {b}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {visible.baselineMode && (
        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            Baseline
          </span>
          <Select
            value={f.baselineMode}
            onValueChange={(v) =>
              f.setBaselineMode(v as typeof f.baselineMode)
            }
          >
            <SelectTrigger className="w-[180px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Category Median">Category Median</SelectItem>
              <SelectItem value="City Median">City Median</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}

      {visible.topN && (
        <div className="flex min-w-[160px] flex-col gap-2">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            <span>Top N categories</span>
            <span className="font-mono text-xs text-ink tabular-nums">
              {f.topN}
            </span>
          </div>
          <Slider
            min={3}
            max={allCategories.length}
            step={1}
            value={[f.topN]}
            onValueChange={([val]) => f.setTopN(val)}
            aria-label="Top N categories"
          />
        </div>
      )}

      {visible.minSample && (
        <div className="flex min-w-[170px] flex-col gap-2">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            <span>Min sample</span>
            <span className="font-mono text-xs text-ink tabular-nums">
              {f.minSample}
            </span>
          </div>
          <Slider
            min={50}
            max={minSampleMax}
            step={minSampleStep}
            value={[f.minSample]}
            onValueChange={([val]) => f.setMinSample(val)}
            aria-label="Minimum sample size"
          />
        </div>
      )}

      <button
        type="button"
        onClick={f.reset}
        className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-lg border border-ink-grid bg-surface px-3 text-xs font-medium text-ink transition-colors hover:bg-ink-soft active:scale-[0.98]"
      >
        <ArrowCounterClockwise size={14} />
        Reset filters
      </button>
    </div>
  );
}
