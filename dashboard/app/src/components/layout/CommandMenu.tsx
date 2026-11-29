import { useEffect } from "react";
import { Command } from "cmdk";
import { useNavigate } from "react-router-dom";
import {
  ArrowCounterClockwise,
  ChartLineUp,
  Funnel,
  MagnifyingGlass,
  MapPin,
  MapTrifold,
  Moon,
  Scales,
  Sun,
} from "@phosphor-icons/react";
import { allBoroughs, allCategories } from "@/data";
import { useFilters } from "@/context/FilterContext";
import { useTheme } from "@/context/ThemeContext";
import { prettyCategory } from "@/lib/format";

interface CommandMenuProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function CommandMenu({ open, onOpenChange }: CommandMenuProps) {
  const navigate = useNavigate();
  const { setCategory, setBorough, reset } = useFilters();
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  const run = (fn: () => void) => {
    fn();
    onOpenChange(false);
  };

  return (
    <Command.Dialog
      open={open}
      onOpenChange={onOpenChange}
      label="Global Command Menu"
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 p-4 pt-[14vh] backdrop-blur-sm"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-xl border border-ink-grid bg-surface text-ink shadow-2xl">
        <div className="flex items-center gap-2 border-b border-ink-grid px-3">
          <MagnifyingGlass size={16} className="shrink-0 text-ink-muted" />
          <Command.Input
            placeholder="Jump to page, filter category or borough, or run action..."
            className="h-11 w-full bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none"
          />
          <kbd className="rounded border border-ink-grid bg-ink-soft px-1.5 py-0.5 font-mono text-[10px] text-ink-muted">
            ESC
          </kbd>
        </div>

        <Command.List className="max-h-80 overflow-y-auto p-2 text-sm">
          <Command.Empty className="py-6 text-center text-xs text-ink-muted">
            No matching commands or filters.
          </Command.Empty>

          <Command.Group
            heading="Pages"
            className="px-1.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-ink-muted"
          >
            <Command.Item
              onSelect={() => run(() => navigate("/triage"))}
              className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-ink aria-selected:bg-ink-soft"
            >
              <ChartLineUp size={16} className="text-accent-blue" />
              <span>Executive Triage</span>
              <span className="ml-auto font-mono text-[11px] text-ink-muted">
                01
              </span>
            </Command.Item>
            <Command.Item
              onSelect={() => run(() => navigate("/agency"))}
              className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-ink aria-selected:bg-ink-soft"
            >
              <Scales size={16} className="text-accent-blue" />
              <span>Agency Benchmark</span>
              <span className="ml-auto font-mono text-[11px] text-ink-muted">
                02
              </span>
            </Command.Item>
            <Command.Item
              onSelect={() => run(() => navigate("/equity"))}
              className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-ink aria-selected:bg-ink-soft"
            >
              <MapTrifold size={16} className="text-accent-blue" />
              <span>Equity Lens</span>
              <span className="ml-auto font-mono text-[11px] text-ink-muted">
                03
              </span>
            </Command.Item>
          </Command.Group>

          <Command.Group
            heading="Filter by Category"
            className="mt-2 px-1.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-ink-muted"
          >
            {allCategories.map((c) => (
              <Command.Item
                key={c}
                value={`category ${prettyCategory(c)} ${c}`}
                onSelect={() => run(() => setCategory(c))}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-sm text-ink aria-selected:bg-ink-soft"
              >
                <Funnel size={14} className="text-ink-muted" />
                <span>{prettyCategory(c)}</span>
              </Command.Item>
            ))}
          </Command.Group>

          <Command.Group
            heading="Filter by Borough"
            className="mt-2 px-1.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-ink-muted"
          >
            {allBoroughs.map((b) => (
              <Command.Item
                key={b}
                value={`borough ${b}`}
                onSelect={() => run(() => setBorough(b as typeof allBoroughs[number] & Parameters<typeof setBorough>[0]))}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-sm text-ink aria-selected:bg-ink-soft"
              >
                <MapPin size={14} className="text-ink-muted" />
                <span>{b}</span>
              </Command.Item>
            ))}
          </Command.Group>

          <Command.Group
            heading="Actions"
            className="mt-2 px-1.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-ink-muted"
          >
            <Command.Item
              onSelect={() => run(() => reset())}
              className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-ink aria-selected:bg-ink-soft"
            >
              <ArrowCounterClockwise size={15} className="text-ink-muted" />
              <span>Reset all filters</span>
            </Command.Item>
            <Command.Item
              onSelect={() => run(() => toggleTheme())}
              className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-ink aria-selected:bg-ink-soft"
            >
              {theme === "dark" ? (
                <Sun size={15} className="text-accent-orange" />
              ) : (
                <Moon size={15} className="text-ink-muted" />
              )}
              <span>
                Switch to {theme === "dark" ? "light" : "dark"} theme
              </span>
            </Command.Item>
          </Command.Group>
        </Command.List>
      </div>
    </Command.Dialog>
  );
}
