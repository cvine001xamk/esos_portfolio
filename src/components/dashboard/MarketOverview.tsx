import { Card } from "@/components/ui/Card";
import type { MarketIndexOverview, MarketStatus, DataClassification } from "@/types/marketData";
import { formatIndexLevel, formatSignedPercent, formatTimestamp } from "@/lib/formatters";

interface MarketOverviewProps {
  index: MarketIndexOverview;
  flash?: "up" | "down";
}

const STATUS_LABELS: Record<MarketStatus, string> = {
  open: "Market open",
  closed: "Market closed",
  unavailable: "Status unavailable",
};

const CLASSIFICATION_LABELS: Record<DataClassification, string> = {
  live: "Live",
  delayed: "Delayed",
  "previous-close": "Previous close",
  cached: "Cached",
  illustrative: "Illustrative",
};

export function MarketOverview({ index, flash }: MarketOverviewProps) {
  const isPositive = (index.dailyChangePercent ?? 0) > 0;
  const isNegative = (index.dailyChangePercent ?? 0) < 0;

  const flashBg =
    flash === "up"
      ? "bg-emerald-200 border-emerald-400 text-emerald-950"
      : flash === "down"
        ? "bg-rose-200 border-rose-400 text-rose-950"
        : isPositive
          ? "text-emerald-800 bg-emerald-50 border-emerald-200"
          : isNegative
            ? "text-rose-800 bg-rose-50 border-rose-200"
            : "text-slate-800 bg-slate-100 border-slate-200";

  return (
    <Card className="p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-baseline gap-2.5">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Helsinki Market
            </span>
            <span className="text-sm text-slate-600">
              · {STATUS_LABELS[index.status]} · {CLASSIFICATION_LABELS[index.classification]} · Updated{" "}
              {formatTimestamp(index.lastUpdated)}
            </span>
          </div>
          <h2 className="mt-0.5 text-xl font-bold text-slate-900 sm:text-2xl">{index.name}</h2>
        </div>

        <div className="flex flex-wrap items-center gap-3 sm:justify-end">
          {index.level !== null && (
            <span className="text-2xl font-bold tabular-nums text-slate-900">
              {formatIndexLevel(index.level)}
            </span>
          )}
          <span
            className={`inline-flex items-center rounded-xl border px-3 py-1 text-base font-semibold tabular-nums transition-colors duration-700 ${flashBg}`}
          >
            {formatSignedPercent(index.dailyChangePercent)}
          </span>
        </div>
      </div>

      {index.note && (
        <p className="mt-2.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs text-slate-700 sm:text-sm">
          {index.note}
        </p>
      )}
    </Card>
  );
}
