import type {
  CalendarDayCell,
  CalendarEvent,
  CustomNote,
} from "../types/calendar";

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

export function formatIsoDate(year: number, monthIndex: number, day: number): string {
  return `${year}-${pad(monthIndex + 1)}-${pad(day)}`;
}

/**
 * Builds a Monday-first calendar grid for a given year and month (0-11).
 * Uses 5 rows (35 cells) or 6 rows (42 cells) depending on the month.
 */
export function buildMonthGrid(
  year: number,
  monthIndex: number,
  eventsByDate: Map<string, CalendarEvent[]>,
  notesByDate: Map<string, CustomNote[]>
): CalendarDayCell[] {
  const firstDayOfMonth = new Date(year, monthIndex, 1);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, monthIndex, 0).getDate();

  // Convert JS Sunday=0..Saturday=6 into Monday=0..Sunday=6
  const startOffset = (firstDayOfMonth.getDay() + 6) % 7;
  const totalCells = startOffset + daysInMonth > 35 ? 42 : 35;

  const cells: CalendarDayCell[] = [];

  for (let i = 0; i < totalCells; i++) {
    const dayOffset = i - startOffset + 1;
    const isWeekend = i % 7 >= 5;

    if (dayOffset <= 0) {
      const prevDate = new Date(year, monthIndex - 1, daysInPrevMonth + dayOffset);
      const iso = formatIsoDate(
        prevDate.getFullYear(),
        prevDate.getMonth(),
        prevDate.getDate()
      );
      cells.push({
        date: iso,
        dayNumber: prevDate.getDate(),
        isCurrentMonth: false,
        isWeekend,
        events: [],
        notes: [],
      });
    } else if (dayOffset > daysInMonth) {
      const nextDate = new Date(year, monthIndex + 1, dayOffset - daysInMonth);
      const iso = formatIsoDate(
        nextDate.getFullYear(),
        nextDate.getMonth(),
        nextDate.getDate()
      );
      cells.push({
        date: iso,
        dayNumber: nextDate.getDate(),
        isCurrentMonth: false,
        isWeekend,
        events: [],
        notes: [],
      });
    } else {
      const iso = formatIsoDate(year, monthIndex, dayOffset);
      cells.push({
        date: iso,
        dayNumber: dayOffset,
        isCurrentMonth: true,
        isWeekend,
        events: eventsByDate.get(iso) ?? [],
        notes: notesByDate.get(iso) ?? [],
      });
    }
  }

  return cells;
}
