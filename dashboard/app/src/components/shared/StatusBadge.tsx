import type { ReactNode } from "react";
import {
  CheckCircle,
  CircleDashed,
  CircleHalf,
  MinusCircle,
  SealCheck,
  Warning,
  WarningOctagon,
} from "@phosphor-icons/react";
import type { PriorityState, ConfidenceLabel } from "@/types/dashboard";

const STATE_STYLES: Record<
  PriorityState,
  { classes: string; icon: ReactNode; label: string }
> = {
  Critical: {
    classes:
      "border-state-critical/40 bg-[#FBE4D6] text-[#7a3300] dark:bg-state-critical/20 dark:text-[#ffb48a]",
    icon: <WarningOctagon size={13} weight="fill" />,
    label: "Critical",
  },
  Watch: {
    classes:
      "border-state-watch/40 bg-[#FCEBC9] text-[#7a5400] dark:bg-state-watch/20 dark:text-[#ffd57e]",
    icon: <Warning size={13} weight="fill" />,
    label: "Watch",
  },
  Stable: {
    classes:
      "border-state-stable/40 bg-[#DCEFFA] text-[#013a5b] dark:bg-state-stable/20 dark:text-[#8fd3f7]",
    icon: <CheckCircle size={13} weight="fill" />,
    label: "Stable",
  },
  "Insufficient Data": {
    classes:
      "border-state-insufficient/40 bg-ink-soft text-ink-muted",
    icon: <MinusCircle size={13} weight="regular" />,
    label: "Insufficient",
  },
};

export function StatusBadge({ state }: { state: PriorityState }) {
  const cfg = STATE_STYLES[state];
  return (
    <span
      className={`pill ${cfg.classes}`}
      role="status"
      aria-label={`Priority state: ${cfg.label}`}
    >
      <span aria-hidden>{cfg.icon}</span>
      {cfg.label}
    </span>
  );
}

const CONFIDENCE_STYLES: Record<
  ConfidenceLabel,
  { classes: string; icon: ReactNode }
> = {
  "High confidence": {
    classes:
      "bg-[#E2F1F9] text-[#013a5b] dark:bg-state-stable/20 dark:text-[#8fd3f7]",
    icon: <SealCheck size={13} weight="fill" />,
  },
  "Moderate confidence": {
    classes:
      "bg-[#FCEBC9] text-[#7a5400] dark:bg-state-watch/20 dark:text-[#ffd57e]",
    icon: <CircleHalf size={13} weight="fill" />,
  },
  "Low confidence": {
    classes: "bg-ink-soft text-ink-muted",
    icon: <CircleDashed size={13} weight="regular" />,
  },
};

export function ConfidencePill({ label }: { label: ConfidenceLabel }) {
  const cfg = CONFIDENCE_STYLES[label] ?? CONFIDENCE_STYLES["Low confidence"];
  return (
    <span className={`pill border-transparent ${cfg.classes}`}>
      <span aria-hidden>{cfg.icon}</span>
      {label}
    </span>
  );
}
