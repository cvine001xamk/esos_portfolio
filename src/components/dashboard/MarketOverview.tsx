import { Card } from "@/components/ui/Card";
import type { MarketBenchmark } from "@/types/marketData";
import {
  formatCurrencyAmount,
  formatIndexLevel,
  formatSignedPercent,
} from "@/lib/formatters";

interface MarketOverviewProps {
  benchmarks: MarketBenchmark[];
  flashMap?: Record<string, "up" | "down">;
}

export function MarketOverview({ benchmarks, flashMap }: MarketOverviewProps) {
  return (
    <Card className="p-0 overflow-hidden">
      <div className="grid grid-cols-2 divide-y divide-slate-200 sm:grid-cols-5 sm:divide-x sm:divide-y-0">
        {benchmarks.map((item, index) => {
          const flash = flashMap?.[item.symbol];
          const isPositive = (item.dailyChangePercent ?? 0) > 0;
          const isNegative = (item.dailyChangePercent ?? 0) < 0;

          const flashClass =
            flash === "up"
              ? "bg-emerald-200 text-emerald-950"
              : flash === "down"
                ? "bg-rose-200 text-rose-950"
                : "";

          const changeColor = isPositive
            ? "text-emerald-800"
            : isNegative
              ? "text-rose-800"
              : "text-slate-600";

          const formattedValue =
            item.price === null
              ? "—"
              : item.currency
                ? formatCurrencyAmount(item.price, item.currency, 0)
                : formatIndexLevel(item.price, 0);

          return (
            <div
              key={item.symbol}
              className={`flex flex-col justify-between px-2 py-1 transition-colors duration-700 lg:px-4 lg:py-2 ${flashClass}`}
            >
              <div className="flex items-baseline justify-between gap-1">
                <span className="text-lg font-bold uppercase tracking-wide text-slate-600 lg:text-2xl">
                  {item.label}
                </span>
                <span
                  className={`text-lg font-bold tabular-nums lg:text-2xl ${changeColor}`}
                >
                  {formatSignedPercent(item.dailyChangePercent)}
                </span>
              </div>
              <p className="pt-1 text-2xl font-bold tabular-nums text-slate-900 lg:text-3xl">
                {formattedValue}
              </p>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
