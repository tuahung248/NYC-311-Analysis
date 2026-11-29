import type { ReactNode } from "react";
import { Minus, TrendDown, TrendUp } from "@phosphor-icons/react";
import { cn } from "@/lib/cn";

interface KpiCardProps {
  label: string;
  value: ReactNode;
  sublabel?: ReactNode;
  trend?: "up" | "down" | "flat" | null;
  trendLabel?: string;
  emphasize?: "good" | "bad" | "neutral";
  icon?: ReactNode;
}

export default function KpiCard({
  label,
  value,
  sublabel,
  trend = null,
  trendLabel,
  emphasize = "neutral",
  icon,
}: KpiCardProps) {
  const trendBadge =
    trend === "up"
      ? "bg-state-watch/15 text-[#9a6700] dark:text-state-watch"
      : trend === "down"
        ? "bg-state-stable/15 text-[#005a8c] dark:text-state-stable"
        : "bg-ink-soft text-ink-muted";

  const valueColor =
    emphasize === "bad"
      ? "text-state-critical"
      : emphasize === "good"
        ? "text-accent-blue"
        : "text-ink";

  return (
    <div className="card flex flex-col justify-between p-4 transition-shadow hover:shadow-md">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
          {label}
        </span>
        {icon && (
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-ink-soft text-ink-muted">
            {icon}
          </span>
        )}
      </div>

      <div
        className={cn(
          "mt-2 font-mono text-[28px] font-bold leading-tight tracking-tight tabular-nums",
          valueColor,
        )}
      >
        {value}
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs leading-tight">
        {trend && (
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums",
              trendBadge,
            )}
          >
            {trend === "up" ? (
              <TrendUp size={12} weight="bold" />
            ) : trend === "down" ? (
              <TrendDown size={12} weight="bold" />
            ) : (
              <Minus size={12} weight="bold" />
            )}
            {trendLabel}
          </span>
        )}
        {sublabel && <span className="text-ink-muted">{sublabel}</span>}
      </div>
    </div>
  );
}
