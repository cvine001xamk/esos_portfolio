import { Clock } from "lucide-react";
import type { DataClassification } from "@/types/marketData";
import { formatTimestamp } from "@/lib/formatters";

interface DashboardHeaderProps {
  lastUpdated: string;
  classification: DataClassification;
}

const CLASSIFICATION_LABELS: Record<DataClassification, string> = {
  live: "Live",
  delayed: "15 min viive",
  "previous-close": "Edellinen päätös",
  cached: "Välimuisti",
  illustrative: "Esimerkkidata",
};

export function DashboardHeader({
  lastUpdated,
  classification,
}: DashboardHeaderProps) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
      {/* Centered logo */}
      <div className="flex items-center gap-3">
        <img src="/images/esoslogo.png" alt="Logo" className="h-10 w-auto" />
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Etelä-Savon Osakesäästäjät ry
        </h1>
      </div>

      {/* Centered header content */}
      <div className="flex items-center gap-3 mt-4">
        {/* Classification label */}
        <span className="inline-flex items-center rounded-full border border-slate-300 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-700">
          {CLASSIFICATION_LABELS[classification]}
        </span>

        {/* Timestamp with clock icon */}
        <div className="flex items-center gap-1.5 text-sm font-medium text-slate-600 tabular-nums">
          <Clock className="h-4 w-4 text-slate-500" aria-hidden="true" />
          <span>{formatTimestamp(lastUpdated)}</span>
        </div>
      </div>
    </header>
  );
}
