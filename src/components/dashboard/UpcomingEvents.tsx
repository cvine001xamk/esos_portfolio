import { Card } from "@/components/ui/Card";
import { EVENT_OVERRIDES } from "@/data/eventOverrides";

/**
 * Returns the date of the third Tuesday for a given year and 0-indexed month.
 */
function getThirdTuesday(year: number, month: number): Date {
  const firstDayOfMonth = new Date(year, month, 1);
  const firstDayWeekday = firstDayOfMonth.getDay(); // 0 = Sun, 2 = Tue
  const offsetToTuesday = (2 - firstDayWeekday + 7) % 7;
  const thirdTuesdayDate = 1 + offsetToTuesday + 14;
  return new Date(year, month, thirdTuesdayDate);
}

/**
 * Returns the next `count` Sijoituskerho event dates:
 * the third Tuesday of each month, skipping June (5) and July (6).
 */
function getNextClubEvents(fromDate: Date, count = 3): Date[] {
  const startOfToday = new Date(
    fromDate.getFullYear(),
    fromDate.getMonth(),
    fromDate.getDate(),
  );

  const events: Date[] = [];
  let year = startOfToday.getFullYear();
  let month = startOfToday.getMonth();

  while (events.length < count) {
    // Skip June (5) and July (6)
    if (month !== 5 && month !== 6) {
      const eventDate = getThirdTuesday(year, month);
      if (eventDate >= startOfToday) {
        events.push(eventDate);
      }
    }

    month += 1;
    if (month > 11) {
      month = 0;
      year += 1;
    }
  }

  return events;
}

function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

const DATE_FORMATTER = new Intl.DateTimeFormat("fi-FI", {
  weekday: "short",
  day: "numeric",
  month: "numeric",
  year: "numeric",
});

export function UpcomingEvents() {
  const events = getNextClubEvents(new Date(), 3);

  return (
    <Card className="flex flex-col p-3 sm:p-3.5">
      <h2 className="mb-2 text-base font-bold text-slate-900 sm:text-lg">
        Tapahtumat
      </h2>

      <div>
        <ul className="divide-y divide-slate-200">
          {events.map((eventDate) => {
            const dateKey = toDateKey(eventDate);
            const override = EVENT_OVERRIDES[dateKey];

            return (
              <li key={dateKey} className="py-1.5 first:pt-1 last:pb-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-baseline gap-2">
                    <span className="shrink-0 text-sm font-semibold text-slate-900">
                      {override?.title ?? "Sijoituskerho"}
                    </span>
                    {override?.description && (
                      <span className="truncate text-xs font-normal text-slate-500">
                        {override.description}
                      </span>
                    )}
                  </div>
                  <span className="shrink-0 text-xs font-medium tabular-nums text-slate-600">
                    {DATE_FORMATTER.format(eventDate)} klo{" "}
                    {override?.time ?? "18.00"}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </Card>
  );
}
