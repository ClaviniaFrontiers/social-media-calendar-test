export type EventCategory =
  | "marketing"
  | "holiday"
  | "awareness"
  | "food"
  | "culture";

export interface CalendarEvent {
  date: string; // YYYY-MM-DD
  title: string;
  category: EventCategory;
}

export type NoteColorId = "yellow" | "gray" | "pink" | "sky";

export interface NoteColorMeta {
  id: NoteColorId;
  label: string;
  accent: string;
  bg: string;
  text: string;
}

export interface CustomNote {
  id: string;
  date: string; // YYYY-MM-DD
  text: string;
  color?: NoteColorId;
}

export interface CategoryMeta {
  id: EventCategory;
  label: string;
  accent: string;
  bg: string;
  text: string;
}

export interface CalendarDayCell {
  date: string;
  dayNumber: number;
  isCurrentMonth: boolean;
  isWeekend: boolean;
  events: CalendarEvent[];
  notes: CustomNote[];
}

export interface MonthConfig {
  index: number; // 0-11
  name: string;
  tagline: string;
}
