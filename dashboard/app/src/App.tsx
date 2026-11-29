import { Suspense, lazy } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import Shell from "@/components/layout/Shell";
import ExecutiveTriage from "@/components/page1/ExecutiveTriage";

const AgencyBenchmark = lazy(
  () => import("@/components/page2/AgencyBenchmark"),
);
const EquityLens = lazy(() => import("@/components/page3/EquityLens"));

export default function App() {
  return (
    <Shell>
      <Suspense
        fallback={
          <div className="p-6 text-sm text-ink-muted">Loading view…</div>
        }
      >
        <Routes>
          <Route path="/" element={<Navigate to="/triage" replace />} />
          <Route path="/triage" element={<ExecutiveTriage />} />
          <Route path="/agency" element={<AgencyBenchmark />} />
          <Route path="/equity" element={<EquityLens />} />
          <Route path="*" element={<Navigate to="/triage" replace />} />
        </Routes>
      </Suspense>
    </Shell>
  );
}
