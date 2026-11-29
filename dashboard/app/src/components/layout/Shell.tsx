import { useState, type ReactNode } from "react";
import { NavLink } from "react-router-dom";
import {
  ChartLineUp,
  CheckCircle,
  Info,
  MagnifyingGlass,
  MapTrifold,
  Moon,
  Scales,
  ShieldCheck,
  Sun,
  Warning,
  X,
} from "@phosphor-icons/react";
import { kpiHeader, qaSummary } from "@/data";
import { fmtDate, prettyCategory } from "@/lib/format";
import { useFilters } from "@/context/FilterContext";
import { useTheme } from "@/context/ThemeContext";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/Popover";
import CommandMenu from "./CommandMenu";

const NAV = [
  { to: "/triage", label: "Executive Triage", code: "01", Icon: ChartLineUp },
  { to: "/agency", label: "Agency Benchmark", code: "02", Icon: Scales },
  { to: "/equity", label: "Equity Lens", code: "03", Icon: MapTrifold },
] as const;

export default function Shell({ children }: { children: ReactNode }) {
  const [cmdOpen, setCmdOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const { category, borough, setCategory, setBorough, reset } = useFilters();

  const qaFailures = qaSummary.filter((q) => q.status === "FAIL").length;
  const hasActiveFilters = category !== "(All)" || borough !== "(All)";

  return (
    <div className="min-h-[100dvh] w-full bg-canvas text-ink transition-colors duration-200">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-accent-blue focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-30 border-b border-ink-grid bg-surface/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-canvas items-center justify-between gap-4 px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-blue font-mono text-sm font-bold text-white shadow-sm">
              311
            </div>
            <div className="leading-tight">
              <div className="text-sm font-bold tracking-tight text-ink">
                NYC 311 Operations Intelligence
              </div>
              <div className="text-xs text-ink-muted">
                Decision-oriented prioritization &middot;{" "}
                <span className="tabular-nums">
                  {fmtDate(kpiHeader.data_start)} &ndash;{" "}
                  {fmtDate(kpiHeader.data_end)}
                </span>
              </div>
            </div>
          </div>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
            {NAV.map(({ to, label, code, Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  [
                    "inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-ink text-surface shadow-sm"
                      : "text-ink-muted hover:bg-ink-soft hover:text-ink",
                  ].join(" ")
                }
              >
                <Icon size={16} weight="duotone" />
                <span className="font-mono text-[11px] opacity-60">{code}</span>
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="inline-flex h-8 items-center gap-2 rounded-lg border border-ink-grid bg-surface px-2.5 text-xs text-ink-muted transition-colors hover:bg-ink-soft hover:text-ink"
              title="Open command palette"
            >
              <MagnifyingGlass size={14} />
              <span className="hidden sm:inline">Search</span>
              <kbd className="hidden rounded border border-ink-grid bg-ink-soft px-1.5 py-0.5 font-mono text-[10px] text-ink-muted sm:inline">
                ⌘K
              </kbd>
            </button>

            <Popover>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-ink-grid bg-surface px-2.5 text-xs font-medium text-ink transition-colors hover:bg-ink-soft"
                  title="Pipeline QA Gate Status"
                >
                  {qaFailures > 0 ? (
                    <Warning size={14} weight="fill" className="text-state-critical" />
                  ) : (
                    <ShieldCheck size={14} weight="fill" className="text-accent-blue" />
                  )}
                  <span className="hidden sm:inline">QA Gate</span>
                </button>
              </PopoverTrigger>
              <PopoverContent>
                <div className="space-y-2">
                  <div className="flex items-center justify-between border-b border-ink-grid pb-2">
                    <span className="text-xs font-semibold text-ink">
                      Pipeline QA Summary
                    </span>
                    <span className="font-mono text-[11px] text-ink-muted">
                      {qaSummary.length} checks
                    </span>
                  </div>
                  <ul className="space-y-2">
                    {qaSummary.map((q) => (
                      <li
                        key={q.check_name}
                        className="flex items-start justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="truncate font-medium text-ink">
                            {q.check_name}
                          </div>
                          <div className="text-[11px] text-ink-muted">
                            {q.notes}
                          </div>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-ink-soft px-2 py-0.5 font-mono text-[10px] font-semibold text-ink">
                          {q.status === "PASS" ? (
                            <CheckCircle size={12} className="text-accent-blue" />
                          ) : q.status === "FAIL" ? (
                            <Warning size={12} className="text-state-critical" />
                          ) : (
                            <Info size={12} className="text-ink-muted" />
                          )}
                          {q.status}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </PopoverContent>
            </Popover>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-ink-grid bg-surface text-ink-muted transition-colors hover:bg-ink-soft hover:text-ink"
            >
              {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </div>
        </div>

        <div className="block border-t border-ink-grid md:hidden">
          <nav className="mx-auto flex w-full max-w-canvas gap-1 overflow-x-auto px-4 py-2">
            {NAV.map(({ to, label, code, Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  [
                    "inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium",
                    isActive
                      ? "bg-ink text-surface"
                      : "bg-ink-soft text-ink",
                  ].join(" ")
                }
              >
                <Icon size={14} />
                <span>
                  {code} {label}
                </span>
              </NavLink>
            ))}
          </nav>
        </div>

        {hasActiveFilters && (
          <div className="border-t border-ink-grid bg-ink-soft/60">
            <div className="mx-auto flex w-full max-w-canvas flex-wrap items-center gap-2 px-6 py-1.5 text-xs">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                Active filters:
              </span>
              {category !== "(All)" && (
                <button
                  type="button"
                  onClick={() => setCategory("(All)")}
                  className="inline-flex items-center gap-1 rounded-full border border-accent-blue/30 bg-accent-blue/10 px-2.5 py-0.5 text-xs font-medium text-accent-blue transition-colors hover:bg-accent-blue/20"
                >
                  <span>Category: {prettyCategory(category)}</span>
                  <X size={12} weight="bold" />
                </button>
              )}
              {borough !== "(All)" && (
                <button
                  type="button"
                  onClick={() => setBorough("(All)")}
                  className="inline-flex items-center gap-1 rounded-full border border-accent-blue/30 bg-accent-blue/10 px-2.5 py-0.5 text-xs font-medium text-accent-blue transition-colors hover:bg-accent-blue/20"
                >
                  <span>Borough: {borough}</span>
                  <X size={12} weight="bold" />
                </button>
              )}
              <button
                type="button"
                onClick={reset}
                className="ml-auto text-[11px] font-medium text-ink-muted underline-offset-2 hover:text-ink hover:underline"
              >
                Clear all
              </button>
            </div>
          </div>
        )}
      </header>

      <main
        id="main-content"
        className="mx-auto w-full max-w-canvas px-6 py-6"
      >
        {children}
      </main>

      <footer className="mx-auto w-full max-w-canvas border-t border-ink-grid/60 px-6 pb-10 pt-5 text-xs text-ink-muted">
        Sources: NYC Open Data 311 Service Requests + ACS ZIP income quartiles.
        Workload-normalised agency comparisons &middot; median (not mean)
        resolution times &middot; calibration window 2024 vs 2023.
      </footer>

      <CommandMenu open={cmdOpen} onOpenChange={setCmdOpen} />
    </div>
  );
}
