import type { ReactNode } from "react";
import {
  Gauge,
  MapPinArea,
  Scales,
  Stack,
  TrendUp,
} from "@phosphor-icons/react";
import { allBoroughs, allCategories, priorityCallouts } from "@/data";
import { useFilters } from "@/context/FilterContext";
import { fmtPct, prettyCategory } from "@/lib/format";
import type { Borough, CalloutFlagId } from "@/types/dashboard";

const ICON: Record<CalloutFlagId, ReactNode> = {
  fastest_growth: <TrendUp size={14} weight="bold" />,
  worsening_borough: <MapPinArea size={14} weight="bold" />,
  highest_backlog: <Stack size={14} weight="bold" />,
  overloaded_agency: <Gauge size={14} weight="bold" />,
  equity_hotspot: <Scales size={14} weight="bold" />,
};

export default function CalloutsRow() {
  const { setCategory, setBorough } = useFilters();

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
      {priorityCallouts.map((c) => {
        const display =
          c.flag_id === "overloaded_agency"
            ? `×${(c.value / 100).toFixed(1)}`
            : fmtPct(c.value, 1, false);
        const entityClean =
          c.flag_id === "overloaded_agency"
            ? c.entity.replace(/\((.+?)\)/, (_, cat: string) => `(${prettyCategory(cat)})`)
            : prettyCategory(c.entity);

        const isCategory = allCategories.includes(c.entity);
        const isBorough = allBoroughs.includes(c.entity.toUpperCase());
        const clickable = isCategory || isBorough;

        const handleClick = () => {
          if (isCategory) setCategory(c.entity);
          else if (isBorough) setBorough(c.entity.toUpperCase() as Borough);
        };

        return (
          <button
            key={c.flag_id}
            type="button"
            disabled={!clickable}
            onClick={clickable ? handleClick : undefined}
            className="card flex flex-col gap-1 p-3.5 text-left transition-all hover:border-state-critical/40 hover:shadow-md disabled:cursor-default disabled:hover:border-ink-grid disabled:hover:shadow-none"
            aria-label={c.label}
          >
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              <span aria-hidden className="text-state-critical">
                {ICON[c.flag_id]}
              </span>
              <span className="truncate">{c.label}</span>
            </div>
            <div className="truncate text-sm font-semibold text-ink">
              {entityClean}
            </div>
            <div className="font-mono text-lg font-bold text-state-critical tabular-nums">
              {display}
            </div>
          </button>
        );
      })}
    </div>
  );
}
