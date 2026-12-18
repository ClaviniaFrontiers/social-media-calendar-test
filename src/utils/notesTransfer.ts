import { CALENDAR_YEAR, DEFAULT_NOTE_COLOR, NOTE_COLOR_MAP } from "../data/categories";
import type { CustomNote, NoteColorId } from "../types/calendar";

interface NotesExportPayload {
  version: 1;
  year: number;
  exportedAt: string;
  notes: CustomNote[];
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isValidNoteColor(value: unknown): value is NoteColorId {
  return typeof value === "string" && value in NOTE_COLOR_MAP;
}

export function serializeNotesJson(notes: CustomNote[]): string {
  const payload: NotesExportPayload = {
    version: 1,
    year: CALENDAR_YEAR,
    exportedAt: new Date().toISOString(),
    notes,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseNotesJson(raw: string): {
  notes: CustomNote[];
  error?: string;
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { notes: [], error: "El archivo no es un JSON válido." };
  }

  const rawList = Array.isArray(parsed)
    ? parsed
    : typeof parsed === "object" &&
        parsed !== null &&
        Array.isArray((parsed as { notes?: unknown }).notes)
      ? (parsed as { notes: unknown[] }).notes
      : null;

  if (!rawList) {
    return {
      notes: [],
      error: 'El JSON debe contener un array "notes" con tus notas.',
    };
  }

  const validNotes: CustomNote[] = [];
  for (let i = 0; i < rawList.length; i++) {
    const item = rawList[i];
    if (typeof item !== "object" || item === null) continue;
    const record = item as Record<string, unknown>;
    const date = typeof record.date === "string" ? record.date.trim() : "";
    const text = typeof record.text === "string" ? record.text.trim() : "";
    if (!ISO_DATE_RE.test(date) || !text) continue;

    const id =
      typeof record.id === "string" && record.id.trim()
        ? record.id.trim()
        : `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`;
    const color = isValidNoteColor(record.color)
      ? record.color
      : DEFAULT_NOTE_COLOR;

    validNotes.push({ id, date, text, color });
  }

  if (rawList.length > 0 && validNotes.length === 0) {
    return {
      notes: [],
      error: "No se encontró ninguna nota válida en el archivo.",
    };
  }

  return { notes: validNotes };
}

export function mergeNotes(
  existing: CustomNote[],
  incoming: CustomNote[]
): { merged: CustomNote[]; addedCount: number } {
  const existingKeys = new Set(
    existing.map((n) => `${n.date}::${n.text.toLowerCase()}`)
  );
  const existingIds = new Set(existing.map((n) => n.id));
  const merged = [...existing];
  let addedCount = 0;

  for (const note of incoming) {
    const key = `${note.date}::${note.text.toLowerCase()}`;
    if (existingIds.has(note.id) || existingKeys.has(key)) continue;
    merged.push(note);
    existingIds.add(note.id);
    existingKeys.add(key);
    addedCount++;
  }

  return { merged, addedCount };
}
