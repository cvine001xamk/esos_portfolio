import { Card } from "@/components/ui/Card";
import type { DividendSummary, DividendStatus } from "@/types/dividends";
import { formatCurrencyAmount, formatDateShort } from "@/lib/formatters";

interface DividendOverviewProps {
  dividends: DividendSummary;
}

const STATUS_BADGE: Record<DividendStatus, { label: string; style: string }> = {
  proposed: {
    label: "Proposed",
    style: "border-amber-300 bg-amber-50 text-amber-900",
  },
  announced: {
    label: "Announced",
    style: "border-sky-300 bg-sky-50 text-sky-900",
  },
  approved: {
    label: "Approved",
    style: "border-emerald-300 bg-emerald-50 text-emerald-900",
  },
  paid: {
    label: "Paid",
    style: "border-slate-300 bg-slate-100 text-slate-800",
  },
};

export function DividendOverview({ dividends }: DividendOverviewProps) {
  return (
    <Card className="flex h-full flex-col p-4 sm:p-5">
      <h2 className="mb-3 text-lg font-bold text-slate-900 sm:text-xl">
        Osingot
      </h2>

      {/* B. Estimated Annual Dividend Income */}
      <div className="mb-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Est. Annual Gross
          </p>
          <p className="text-2xl font-bold tabular-nums text-slate-900">
            {dividends.hasReliableEstimate &&
            dividends.totalEstimatedAnnualGross !== null
              ? formatCurrencyAmount(
                  dividends.totalEstimatedAnnualGross,
                  dividends.currency,
                )
              : "Unavailable"}
          </p>
        </div>
        <p className="mt-1 text-xs text-slate-600">
          Estimate only, before taxes.
        </p>
      </div>

      {/* A. Latest Dividend Information */}
      <div>
        <h3 className="mb-1.5 text-sm font-bold uppercase tracking-wide text-slate-600">
          Latest Dividend Events
        </h3>
        <ul className="divide-y divide-slate-200">
          {dividends.records.map((record) => {
            const badge = STATUS_BADGE[record.status];
            const dateLabel = record.paymentDate
              ? `Pay: ${formatDateShort(record.paymentDate)}`
              : record.exDividendDate
                ? `Ex-div: ${formatDateShort(record.exDividendDate)}`
                : record.announcementDate
                  ? `Announced: ${formatDateShort(record.announcementDate)}`
                  : "Date unconfirmed";

            return (
              <li
                key={record.id}
                className="flex items-center justify-between gap-2 py-2 first:pt-1 last:pb-1"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-semibold text-slate-900">
                      {record.companyName}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${badge.style}`}
                    >
                      {badge.label}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">{dateLabel}</p>
                </div>

                <div className="flex-shrink-0 text-right">
                  <p className="text-base font-bold tabular-nums text-slate-900">
                    {formatCurrencyAmount(
                      record.amountPerShare,
                      record.currency,
                    )}
                    <span className="text-xs font-normal text-slate-600">
                      {" "}
                      / osake
                    </span>
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </Card>
  );
}
