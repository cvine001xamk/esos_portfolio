import { Card } from "@/components/ui/Card";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import type { PortfolioAllocationSummary } from "@/types/portfolio";
import {
  formatCurrencyAmount,
  formatPercent,
  formatSignedPercent,
} from "@/lib/formatters";

interface PortfolioAllocationProps {
  allocation: PortfolioAllocationSummary;
  flashMap?: Record<string, "up" | "down">;
}

// Restrained, high-contrast, colorblind-friendly palette
const BAR_COLORS = [
  "bg-slate-800",
  "bg-sky-700",
  "bg-teal-700",
  "bg-amber-600",
  "bg-indigo-600",
  "bg-stone-500",
];

function changeTextColor(val: number | null): string {
  if (val === null || !Number.isFinite(val)) return "text-slate-500";
  if (val > 0) return "text-emerald-800";
  if (val < 0) return "text-rose-800";
  return "text-slate-600";
}

export function PortfolioAllocation({ allocation, flashMap }: PortfolioAllocationProps) {
  const validHoldings = allocation.holdings.filter(
    (h) => h.allocationPercent !== null && h.allocationPercent > 0
  );

  return (
    <Card className="flex flex-col border-slate-300 p-5 sm:p-6">
      <div className="mb-4 flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between">
        <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
          Portfolio &amp; Holdings
        </h2>
        <span className="text-sm text-slate-600">
          Sorted from largest to smallest share
        </span>
      </div>

      {allocation.hasIncompleteData && (
        <div className="mb-4">
          <ErrorMessage
            title="Some price data is missing"
            message="Holdings without a valid current price are excluded from the allocation bar so percentages are not distorted."
          />
        </div>
      )}

      {allocation.isCachedOrDelayed && (
        <p className="mb-3 text-sm font-medium text-slate-700">
          Note: Allocation percentages are based on cached or delayed market data.
        </p>
      )}

      {/* Horizontal Allocation Bar */}
      {validHoldings.length > 0 && (
        <div
          className="mb-5 flex h-7 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
          role="img"
          aria-label="Horizontal bar showing portfolio allocation percentages across holdings"
        >
          {validHoldings.map((holding, idx) => {
            const pct = holding.allocationPercent ?? 0;
            const colorClass = BAR_COLORS[idx % BAR_COLORS.length];
            return (
              <div
                key={holding.symbol}
                className={`${colorClass} h-full border-r border-white/60 last:border-r-0`}
                style={{ width: `${pct}%` }}
                title={`${holding.name}: ${formatPercent(pct)}`}
              />
            );
          })}
        </div>
      )}

      {/* Column Headers (desktop) */}
      <div className="hidden grid-cols-12 items-center gap-2 border-b border-slate-200 pb-2 text-xs font-semibold uppercase tracking-wide text-slate-500 sm:grid">
        <div className="col-span-4">Company</div>
        <div className="col-span-2 text-right">Price</div>
        <div className="col-span-2 text-right">Today</div>
        <div className="col-span-2 text-right">1 Year</div>
        <div className="col-span-2 text-right">Share</div>
      </div>

      {/* Unified Holdings List */}
      <ul className="divide-y divide-slate-200">
        {allocation.holdings.map((holding, idx) => {
          const colorClass = BAR_COLORS[idx % BAR_COLORS.length];
          const flash = flashMap?.[holding.symbol];

          const priceFlashClass =
            flash === "up"
              ? "bg-emerald-200 text-emerald-950"
              : flash === "down"
                ? "bg-rose-200 text-rose-950"
                : "text-slate-900";

          return (
            <li
              key={holding.symbol}
              className="grid grid-cols-2 items-center gap-x-3 gap-y-2 py-3 sm:grid-cols-12 sm:gap-2"
            >
              {/* Company & Ticker */}
              <div className="col-span-2 flex min-w-0 items-center gap-2.5 sm:col-span-4">
                <span
                  className={`h-3.5 w-3.5 flex-shrink-0 rounded-sm ${holding.hasMissingPrice ? "bg-slate-300" : colorClass}`}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="truncate text-base font-semibold text-slate-900">
                    {holding.name}
                  </p>
                  <p className="text-xs font-medium text-slate-500">{holding.symbol}</p>
                </div>
              </div>

              {/* Stock Price (flashes green/red on change) */}
              <div className="text-left sm:col-span-2 sm:text-right">
                <span className="block text-xs text-slate-500 sm:hidden">Price</span>
                <span
                  className={`inline-block rounded-md px-1.5 py-0.5 text-base font-semibold tabular-nums transition-colors duration-700 ${priceFlashClass}`}
                >
                  {holding.hasMissingPrice
                    ? "—"
                    : formatCurrencyAmount(holding.price, holding.currency)}
                </span>
              </div>

              {/* Today % */}
              <div className="text-right sm:col-span-2">
                <span className="block text-xs text-slate-500 sm:hidden">Today</span>
                <span
                  className={`text-base font-semibold tabular-nums ${changeTextColor(holding.dailyChangePercent)}`}
                >
                  {formatSignedPercent(holding.dailyChangePercent)}
                </span>
              </div>

              {/* 1Y % */}
              <div className="text-left sm:col-span-2 sm:text-right">
                <span className="block text-xs text-slate-500 sm:hidden">1 Year</span>
                <span
                  className={`text-base font-semibold tabular-nums ${changeTextColor(holding.yearlyChangePercent)}`}
                >
                  {formatSignedPercent(holding.yearlyChangePercent, 1)}
                </span>
              </div>

              {/* Allocation % */}
              <div className="text-right sm:col-span-2">
                <span className="block text-xs text-slate-500 sm:hidden">Share</span>
                <span className="text-lg font-bold tabular-nums text-slate-900">
                  {holding.hasMissingPrice ? "—" : formatPercent(holding.allocationPercent)}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
