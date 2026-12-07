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
  const announcedDividends = dividends.records.filter(
    (record) => record.status === "announced",
  );

  return (
    <Card className="flex flex-col p-3 sm:p-3.5">
      <h2 className="mb-2 text-base font-bold text-slate-900 sm:text-lg">
        Osingot
      </h2>

      {/* A. Announced Future Dividends */}
      <div>
        <h3 className="mb-1 text-xs font-bold uppercase tracking-wide text-slate-600">
          Ilmoitetut tulevat osingot
        </h3>
        {announcedDividends.length === 0 ? (
          <p className="py-1 text-xs text-slate-600">
            Ei ilmoitettuja tulevia osinkoja.
          </p>
        ) : (
          <ul className="divide-y divide-slate-200">
            {announcedDividends.map((record) => {
              const badge = STATUS_BADGE[record.status];
              const dateLabel =
                record.paymentDate ||
                record.exDividendDate ||
                record.announcementDate
                  ? `Maksupvm: ${formatDateShort(record.paymentDate)}`
                  : "Päivämäärä ei saatavilla";

              return (
                <li
                  key={record.id}
                  className="flex items-center justify-between gap-2 py-1.5 first:pt-1 last:pb-1"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-semibold text-slate-900">
                        {record.companyName}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-full border px-1.5 py-0.5 text-[11px] font-semibold ${badge.style}`}
                      >
                        {badge.label}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">{dateLabel}</p>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="text-sm font-bold tabular-nums text-slate-900">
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
        )}
      </div>
    </Card>
  );
}
