import { formatSignedPercent } from "@/lib/formatters";

interface SparklineProps {
  points?: string;
  monthlyChangePercent?: number | null;
}

export function Sparkline({ points, monthlyChangePercent }: SparklineProps) {
  const pointCount = points ? points.trim().split(/\s+/).filter(Boolean).length : 0;

  if (!points || pointCount < 2) {
    return <span className="text-sm text-slate-400">—</span>;
  }

  const isPositive =
    monthlyChangePercent === null ||
    monthlyChangePercent === undefined ||
    monthlyChangePercent >= 0;

  const strokeClass = isPositive ? "text-emerald-700" : "text-rose-700";
  const tooltip =
    monthlyChangePercent !== null &&
    monthlyChangePercent !== undefined &&
    Number.isFinite(monthlyChangePercent)
      ? `1KK: ${formatSignedPercent(monthlyChangePercent, 1)}`
      : undefined;

  return (
    <span className="inline-flex items-center justify-end" title={tooltip}>
      <svg
        width="80"
        height="24"
        viewBox="0 0 100 30"
        fill="none"
        className={strokeClass}
        role="img"
        aria-label={tooltip ?? "1 kuukauden kurssikehitys"}
      >
        <polyline
          points={points}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}
