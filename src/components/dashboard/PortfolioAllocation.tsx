import { Card } from "@/components/ui/Card";
import { Sparkline } from "@/components/ui/Sparkline";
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

// 10 high-contrast, distinct colors alternating hue and brightness
const BAR_COLORS = [
  "bg-blue-600",
  "bg-amber-500",
  "bg-emerald-600",
  "bg-rose-600",
  "bg-violet-600",
  "bg-cyan-500",
  "bg-orange-600",
  "bg-fuchsia-600",
  "bg-lime-600",
  "bg-slate-800",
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
    <Card className="flex h-full flex-col border-slate-300 p-3 sm:p-3.5">
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <h2
          id="portfolio-allocation-heading"
          className="text-base font-bold text-slate-900 sm:text-lg"
        >
          Jakauma ja hintatiedot
        </h2>
        <span className="text-xs text-slate-500">Suuruusjärjestyksessä</span>
      </div>

      {/* Horizontal Allocation Bar */}
      {validHoldings.length > 0 && (
        <div
          className="mb-2 flex h-3 w-full overflow-hidden rounded-md border border-slate-200 bg-slate-100"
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

      {/* Semantic responsive table so all holdings fit cleanly without clipping */}
      <div
        tabIndex={0}
        role="region"
        aria-labelledby="portfolio-allocation-heading"
        className="portfolio-table-wrapper w-full"
      >
        <table className="portfolio-table w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <th scope="col" className="pb-1 pr-2 font-semibold">
                Yhtiö
              </th>
              <th scope="col" className="px-2 pb-1 text-right font-semibold">
                Kurssi
              </th>
              <th scope="col" className="px-2 pb-1 text-right font-semibold">
                Tänään
              </th>
              <th scope="col" className="px-2 pb-1 text-right font-semibold">
                1kk
              </th>
              <th
                scope="col"
                className="hidden px-2 pb-1 text-right font-semibold md:table-cell"
              >
                1v
              </th>
              <th scope="col" className="pb-1 pl-2 text-right font-semibold">
                Osuus salkusta
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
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
                <tr key={holding.symbol} className="align-middle">
                  <th
                    scope="row"
                    className="py-1.25 pr-2 text-left font-normal"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className={`h-2.5 w-2.5 shrink-0 rounded-sm ${holding.hasMissingPrice ? "bg-slate-300" : colorClass}`}
                        aria-hidden="true"
                      />
                      <span className="truncate text-sm font-semibold text-slate-900">
                        {holding.name}
                      </span>
                      <span className="shrink-0 text-xs font-medium text-slate-400">
                        {holding.symbol}
                      </span>
                    </div>
                  </th>

                  <td
                    data-label="Kurssi"
                    className="px-2 py-1.25 text-right whitespace-nowrap"
                  >
                    <span
                      className={`inline-block rounded px-1 py-0.5 text-sm font-semibold tabular-nums transition-colors duration-700 ${priceFlashClass}`}
                    >
                      {holding.hasMissingPrice
                        ? "—"
                        : formatCurrencyAmount(holding.price, holding.currency)}
                    </span>
                  </td>

                  <td
                    data-label="Tänään"
                    data-align="end"
                    className="px-2 py-1.25 text-right whitespace-nowrap"
                  >
                    <span
                      className={`text-sm font-semibold tabular-nums ${changeTextColor(holding.dailyChangePercent)}`}
                    >
                      {formatSignedPercent(holding.dailyChangePercent)}
                    </span>
                  </td>

                  <td
                    data-label="1kk"
                    className="hidden px-2 py-1.25 text-right whitespace-nowrap md:table-cell"
                  >
                    <Sparkline
                      points={holding.sparklinePoints}
                      monthlyChangePercent={holding.monthlyChangePercent}
                    />
                  </td>

                  <td
                    data-label="1v"
                    className="px-2 py-1.25 text-right whitespace-nowrap"
                  >
                    <span
                      className={`text-sm font-semibold tabular-nums ${changeTextColor(holding.yearlyChangePercent)}`}
                    >
                      {formatSignedPercent(holding.yearlyChangePercent, 1)}
                    </span>
                  </td>

                  <td
                    data-label="Osuus salkusta"
                    data-align="end"
                    className="py-1.25 pl-2 text-right whitespace-nowrap"
                  >
                    <span className="text-sm font-bold tabular-nums text-slate-900">
                      {holding.hasMissingPrice
                        ? "—"
                        : formatPercent(holding.allocationPercent)}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
