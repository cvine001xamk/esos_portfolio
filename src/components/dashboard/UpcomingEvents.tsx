import { Card } from "@/components/ui/Card";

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
        <h3 className="mb-1 text-xs font-bold uppercase tracking-wide text-slate-600">
          Sijoituskerho
        </h3>
        <ul className="divide-y divide-slate-200">
          {events.map((eventDate) => (
            <li
              key={eventDate.toISOString()}
              className="flex items-center justify-between gap-2 py-1.5 first:pt-1 last:pb-1"
            >
              <span className="text-sm font-semibold text-slate-900">
                Sijoituskerho
              </span>
              <span className="shrink-0 text-xs font-medium tabular-nums text-slate-600">
                {DATE_FORMATTER.format(eventDate)}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}
