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
    <header className="flex px-8 flex-wrap items-center gap-2 justify-between border-b border-slate-200 pb-1.5">
      {/* Logo & Title */}
      <div className="flex items-center gap-2.5">
        <img
          src="/images/esoslogo.png"
          alt="Etelä-Savon Osakesäästäjät ry logo"
          className="h-12 w-auto"
        />
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-xl">
          Etelä-Savon Osakesäästäjät ry
        </h1>
      </div>

      {/* Status & Timestamp */}
      <div className="flex items-center gap-2.5">
        {/* Classification label */}
        <span className="inline-flex items-center rounded-full border border-slate-300 bg-white px-2 py-0.5 text-xs font-medium text-slate-700">
          {CLASSIFICATION_LABELS[classification]}
        </span>

        {/* Timestamp with clock icon */}
        <div className="flex items-center gap-1 text-xs font-medium text-slate-600 tabular-nums sm:text-sm">
          <Clock className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
          <span>{formatTimestamp(lastUpdated)}</span>
        </div>
      </div>
    </header>
  );
}
