import { Card } from "@/components/ui/Card";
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

// 10 restrained, high-contrast colors for up to 10+ holdings
const BAR_COLORS = [
  "bg-slate-800",
  "bg-sky-700",
  "bg-teal-700",
  "bg-amber-600",
  "bg-indigo-600",
  "bg-emerald-700",
  "bg-rose-700",
  "bg-cyan-700",
  "bg-violet-700",
  "bg-stone-500",
];

function changeTextColor(val: number | null): string {
  if (val === null || !Number.isFinite(val)) return "text-slate-500";
  if (val > 0) return "text-emerald-800";
  if (val < 0) return "text-rose-800";
  return "text-slate-600";
}

export function PortfolioAllocation({
  allocation,
  flashMap,
}: PortfolioAllocationProps) {
  const validHoldings = allocation.holdings.filter(
    (h) => h.allocationPercent !== null && h.allocationPercent > 0,
  );

  return (
    <Card className="flex h-full flex-col border-slate-300 p-4 sm:p-5">
      <div className="mb-2.5 flex items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
          Jakauma ja hintatiedot
        </h2>
        <span className="text-xs text-slate-500">Suuruusjärjestyksessä</span>
      </div>

      {/* Horizontal Allocation Bar */}
      {validHoldings.length > 0 && (
        <div
          className="mb-3 flex h-5 w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-100"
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
      <div className="hidden grid-cols-12 items-center gap-2 border-b border-slate-200 pb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500 sm:grid">
        <div className="col-span-4">Yhtiö</div>
        <div className="col-span-2 text-right">Kurssi</div>
        <div className="col-span-2 text-right">Tänään</div>
        <div className="col-span-2 text-right">1v</div>
        <div className="col-span-2 text-right">Osuus salkusta</div>
      </div>

      {/* Compact single-line rows so 10+ holdings fit on desktop without scrolling */}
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
              className="grid grid-cols-2 items-center gap-x-2 gap-y-1 py-1.5 sm:grid-cols-12"
            >
              {/* Company & Ticker inline */}
              <div className="col-span-2 flex min-w-0 items-center gap-2 sm:col-span-4">
                <span
                  className={`h-3 w-3 flex-shrink-0 rounded-sm ${holding.hasMissingPrice ? "bg-slate-300" : colorClass}`}
                  aria-hidden="true"
                />
                <span className="truncate text-base font-semibold text-slate-900">
                  {holding.name}
                </span>
                <span className="flex-shrink-0 text-xs font-medium text-slate-400">
                  {holding.symbol}
                </span>
              </div>

              {/* Stock Price (flashes green/red on change) */}
              <div className="text-left sm:col-span-2 sm:text-right">
                <span className="mr-1.5 text-xs text-slate-500 sm:hidden">
                  Kurssi:
                </span>
                <span
                  className={`inline-block rounded px-1.5 py-0.5 text-sm font-semibold tabular-nums transition-colors duration-700 sm:text-base ${priceFlashClass}`}
                >
                  {holding.hasMissingPrice
                    ? "—"
                    : formatCurrencyAmount(holding.price, holding.currency)}
                </span>
              </div>

              {/* Today % */}
              <div className="text-right sm:col-span-2">
                <span className="mr-1.5 text-xs text-slate-500 sm:hidden">
                  Tänään:
                </span>
                <span
                  className={`text-sm font-semibold tabular-nums sm:text-base ${changeTextColor(holding.dailyChangePercent)}`}
                >
                  {formatSignedPercent(holding.dailyChangePercent)}
                </span>
              </div>

              {/* 1Y % */}
              <div className="text-left sm:col-span-2 sm:text-right">
                <span className="mr-1.5 text-xs text-slate-500 sm:hidden">
                  1v:
                </span>
                <span
                  className={`text-sm font-semibold tabular-nums sm:text-base ${changeTextColor(holding.yearlyChangePercent)}`}
                >
                  {formatSignedPercent(holding.yearlyChangePercent, 1)}
                </span>
              </div>

              {/* Allocation % */}
              <div className="text-right sm:col-span-2">
                <span className="mr-1.5 text-xs text-slate-500 sm:hidden">
                  Osuus salkusta:
                </span>
                <span className="text-base font-bold tabular-nums text-slate-900">
                  {holding.hasMissingPrice
                    ? "—"
                    : formatPercent(holding.allocationPercent)}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
