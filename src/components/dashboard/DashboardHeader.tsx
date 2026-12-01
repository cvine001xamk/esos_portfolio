import { Clock } from "lucide-react";
import type { DataClassification } from "@/types/marketData";
import { formatTimestamp } from "@/lib/formatters";

interface DashboardHeaderProps {
  lastUpdated: string;
  classification: DataClassification;
}

const CLASSIFICATION_LABELS: Record<DataClassification, string> = {
  live: "Live data",
  delayed: "Delayed market data",
  "previous-close": "Previous close",
  cached: "Cached data",
  illustrative: "Illustrative placeholder data",
};

export function DashboardHeader({ lastUpdated, classification }: DashboardHeaderProps) {
  return (
    <header className="mb-4 flex flex-col gap-2 border-b border-slate-200 pb-3 sm:flex-row sm:items-center sm:justify-between lg:mb-5 lg:pb-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Portfolio Overview
        </h1>
        <p className="text-sm text-slate-600 sm:text-base">
          Nasdaq Helsinki holdings, allocation, and dividends
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3 sm:flex-col sm:items-end sm:gap-1">
        <span className="inline-flex items-center rounded-full border border-slate-300 bg-white px-3 py-1 text-sm font-medium text-slate-800">
          {CLASSIFICATION_LABELS[classification]}
        </span>
        <div className="flex items-center gap-1.5 text-sm text-slate-600">
          <Clock className="h-4 w-4 text-slate-500" aria-hidden="true" />
          <span>Updated {formatTimestamp(lastUpdated)}</span>
        </div>
      </div>
    </header>
  );
}
