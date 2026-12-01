import { Card } from "@/components/ui/Card";
import type { HoldingAllocation } from "@/types/portfolio";
import { formatPercent, formatSignedPercent } from "@/lib/formatters";

interface HoldingsListProps {
  holdings: HoldingAllocation[];
  flashMap?: Record<string, "up" | "down">;
}

/**
 * Simple, uncluttered list of holdings.
 * Displays ONLY: company name (with ticker as secondary text), allocation %, and today's % change.
 */
export function HoldingsList({ holdings, flashMap }: HoldingsListProps) {
  return (
    <Card className="flex flex-col p-5 sm:p-6">
      <div className="mb-4">
        <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">Your Holdings</h2>
        <p className="text-sm text-slate-600">
          Share of portfolio &amp; today&apos;s movement
        </p>
      </div>

      <ul className="divide-y divide-slate-200">
        {holdings.map((holding) => {
          const isPositive = (holding.dailyChangePercent ?? 0) > 0;
          const isNegative = (holding.dailyChangePercent ?? 0) < 0;

          const flash = flashMap?.[holding.symbol];
          const badgeStyle =
            flash === "up"
              ? "bg-emerald-200 text-emerald-950 border-emerald-400"
              : flash === "down"
                ? "bg-rose-200 text-rose-950 border-rose-400"
                : isPositive
                  ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                  : isNegative
                    ? "bg-rose-50 text-rose-800 border-rose-200"
                    : "bg-slate-100 text-slate-800 border-slate-200";

          return (
            <li
              key={holding.symbol}
              className="flex items-center justify-between gap-3 py-2.5 first:pt-1 last:pb-1"
            >
              <div className="min-w-0">
                <p className="truncate text-base font-semibold text-slate-900">{holding.name}</p>
                <p className="text-xs font-medium text-slate-500">{holding.symbol}</p>
              </div>

              <div className="flex flex-shrink-0 items-center gap-3">
                <span className="text-lg font-bold tabular-nums text-slate-900">
                  {holding.hasMissingPrice ? "Unavailable" : formatPercent(holding.allocationPercent)}
                </span>

                <span
                  className={`inline-block min-w-[4.75rem] rounded-lg border px-2.5 py-1 text-center text-sm font-semibold tabular-nums transition-colors duration-700 ${badgeStyle}`}
                >
                  {formatSignedPercent(holding.dailyChangePercent)}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
