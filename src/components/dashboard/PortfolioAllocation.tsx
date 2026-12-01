import { Card } from "@/components/ui/Card";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import type { PortfolioAllocationSummary } from "@/types/portfolio";
import { formatPercent, formatSignedPercent } from "@/lib/formatters";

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

export function PortfolioAllocation({ allocation, flashMap }: PortfolioAllocationProps) {
  const validHoldings = allocation.holdings.filter(
    (h) => h.allocationPercent !== null && h.allocationPercent > 0
  );

  return (
    <Card className="flex flex-col border-slate-300 p-5 sm:p-6">
      <div className="mb-4 flex flex-col gap-0.5">
        <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
          Portfolio Allocation
        </h2>
        <span className="text-sm text-slate-600">
          Largest to smallest share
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
          className="mb-4 flex h-7 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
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

      {/* Clear Legend & Percentage Breakdown */}
      <ul className="divide-y divide-slate-200">
        {allocation.holdings.map((holding, idx) => {
          const colorClass = BAR_COLORS[idx % BAR_COLORS.length];
          const isPositive = (holding.dailyChangePercent ?? 0) > 0;
          const isNegative = (holding.dailyChangePercent ?? 0) < 0;

          return (
            <li
              key={holding.symbol}
              className="flex items-center justify-between gap-2 py-2.5 first:pt-1 last:pb-1"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className={`h-3.5 w-3.5 flex-shrink-0 rounded-sm ${holding.hasMissingPrice ? "bg-slate-300" : colorClass}`}
                  aria-hidden="true"
                />
                <span className="truncate text-base font-semibold text-slate-900">
                  {holding.name}
                </span>
              </div>

              <div className="flex flex-shrink-0 items-center gap-3">
                <span
                  className={`rounded-md px-1.5 py-0.5 text-sm font-medium tabular-nums transition-colors duration-700 ${
                    flashMap?.[holding.symbol] === "up"
                      ? "bg-emerald-200 text-emerald-950"
                      : flashMap?.[holding.symbol] === "down"
                        ? "bg-rose-200 text-rose-950"
                        : isPositive
                          ? "text-emerald-800"
                          : isNegative
                            ? "text-rose-800"
                            : "text-slate-600"
                  }`}
                >
                  {formatSignedPercent(holding.dailyChangePercent)}
                </span>
                <span className="min-w-[3.75rem] text-right text-lg font-bold tabular-nums text-slate-900">
                  {holding.hasMissingPrice ? "Unavailable" : formatPercent(holding.allocationPercent)}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
