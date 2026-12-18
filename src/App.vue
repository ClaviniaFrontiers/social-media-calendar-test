<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";

import CoverPage from "./components/CoverPage.vue";
import MonthPage from "./components/MonthPage.vue";
import {
  CALENDAR_YEAR,
  CATEGORIES,
  CATEGORY_MAP,
  DEFAULT_NOTE_COLOR,
  MONTHS_2027,
  NOTE_COLOR_MAP,
  NOTE_COLORS,
} from "./data/categories";
import { EVENTS_2027 } from "./data/events-2027";
import type {
  CalendarDayCell,
  CalendarEvent,
  CustomNote,
  EventCategory,
  NoteColorId,
} from "./types/calendar";
import {
  mergeNotes,
  parseNotesJson,
  serializeNotesJson,
} from "./utils/notesTransfer";

type ViewMode = "single" | "all";

const NOTES_STORAGE_KEY = "carinae-calendar-2027-notes";
const MIN_ZOOM = 70;
const MAX_ZOOM = 160;
const ZOOM_STEP = 10;

const viewMode = ref<ViewMode>("single");
const selectedMonthIndex = ref<number>(0);
const isSidebarCollapsed = ref<boolean>(false);
const includeCover = ref<boolean>(true);
const searchQuery = ref<string>("");
const zoomPercent = ref<number>(100);
const activeCategories = ref<Set<EventCategory>>(
  new Set(CATEGORIES.map((c) => c.id))
);

const customNotes = ref<CustomNote[]>(loadNotes());

const selectedDate = ref<string | null>(null);
const newNoteText = ref<string>("");
const newNoteColor = ref<NoteColorId>(DEFAULT_NOTE_COLOR);
const newNoteInputRef = ref<HTMLInputElement | null>(null);
const editingNoteId = ref<string | null>(null);
const editingNoteText = ref<string>("");
const editingNoteColor = ref<NoteColorId>(DEFAULT_NOTE_COLOR);
const editNoteInputRef = ref<HTMLInputElement | null>(null);

const isConfigOpen = ref<boolean>(false);
const configMenuRef = ref<HTMLElement | null>(null);
const importInputRef = ref<HTMLInputElement | null>(null);
const toastMessage = ref<{ text: string; isError?: boolean } | null>(null);
let toastTimer: ReturnType<typeof setTimeout> | null = null;

function showToast(text: string, isError = false): void {
  toastMessage.value = { text, isError };
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastMessage.value = null;
  }, 3500);
}

function exportNotesJson(): void {
  isConfigOpen.value = false;
  const content = serializeNotesJson(customNotes.value);
  const blob = new Blob([content], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `carinae-calendario-${CALENDAR_YEAR}-notas.json`;
  link.click();
  URL.revokeObjectURL(url);
  showToast(`Exportadas ${customNotes.value.length} notas en JSON.`);
}

function triggerImportJson(): void {
  isConfigOpen.value = false;
  importInputRef.value?.click();
}

async function handleImportFile(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = "";
  if (!file) return;

  try {
    const raw = await file.text();
    const { notes, error } = parseNotesJson(raw);
    if (error) {
      showToast(error, true);
      return;
    }
    const { merged, addedCount } = mergeNotes(customNotes.value, notes);
    customNotes.value = merged;
    showToast(
      addedCount > 0
        ? `Importadas ${addedCount} notas nuevas.`
        : "Todas las notas del archivo ya existían."
    );
  } catch {
    showToast("No se pudo leer el archivo seleccionado.", true);
  }
}

function handleDocumentClick(event: MouseEvent): void {
  if (!isConfigOpen.value) return;
  const target = event.target as Node | null;
  if (configMenuRef.value && target && !configMenuRef.value.contains(target)) {
    isConfigOpen.value = false;
  }
}

function loadNotes(): CustomNote[] {
  try {
    const raw = localStorage.getItem(NOTES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

watch(
  customNotes,
  (notes) => {
    try {
      localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(notes));
    } catch {
      // Ignore storage quota errors
    }
  },
  { deep: true }
);

const filteredEvents = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  return EVENTS_2027.filter((ev) => {
    if (!activeCategories.value.has(ev.category)) return false;
    if (q && !ev.title.toLowerCase().includes(q)) return false;
    return true;
  });
});

const eventsByDate = computed(() => {
  const map = new Map<string, CalendarEvent[]>();
  for (const ev of filteredEvents.value) {
    const list = map.get(ev.date);
    if (list) {
      list.push(ev);
    } else {
      map.set(ev.date, [ev]);
    }
  }
  return map;
});

const notesByDate = computed(() => {
  const map = new Map<string, CustomNote[]>();
  for (const note of customNotes.value) {
    const list = map.get(note.date);
    if (list) {
      list.push(note);
    } else {
      map.set(note.date, [note]);
    }
  }
  return map;
});

const monthCounts = computed(() => {
  const counts = new Array<number>(12).fill(0);
  for (const ev of filteredEvents.value) {
    const m = Number(ev.date.slice(5, 7)) - 1;
    if (m >= 0 && m < 12) counts[m]++;
  }
  for (const note of customNotes.value) {
    const m = Number(note.date.slice(5, 7)) - 1;
    if (m >= 0 && m < 12) counts[m]++;
  }
  return counts;
});

const visibleMonths = computed(() => {
  if (viewMode.value === "all") return MONTHS_2027;
  return [MONTHS_2027[selectedMonthIndex.value]];
});

const selectedDayEvents = computed(() =>
  selectedDate.value ? eventsByDate.value.get(selectedDate.value) ?? [] : []
);

const selectedDayNotes = computed(() =>
  selectedDate.value ? notesByDate.value.get(selectedDate.value) ?? [] : []
);

const hasPrevMonth = computed(() => selectedMonthIndex.value > 0);
const hasNextMonth = computed(() => selectedMonthIndex.value < 11);

function selectMonth(index: number): void {
  selectedMonthIndex.value = index;
  if (viewMode.value === "all") {
    nextTick(() => {
      document
        .getElementById(`month-${index}`)
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }
}

function goPrevMonth(): void {
  if (hasPrevMonth.value) {
    selectedMonthIndex.value -= 1;
  }
}

function goNextMonth(): void {
  if (hasNextMonth.value) {
    selectedMonthIndex.value += 1;
  }
}

function zoomIn(): void {
  zoomPercent.value = Math.min(MAX_ZOOM, zoomPercent.value + ZOOM_STEP);
}

function zoomOut(): void {
  zoomPercent.value = Math.max(MIN_ZOOM, zoomPercent.value - ZOOM_STEP);
}

function resetZoom(): void {
  zoomPercent.value = 100;
}

function openDayModal(cell: CalendarDayCell, noteToEdit?: CustomNote): void {
  selectedDate.value = cell.date;
  newNoteText.value = "";
  if (noteToEdit) {
    editingNoteId.value = noteToEdit.id;
    editingNoteText.value = noteToEdit.text;
    editingNoteColor.value = noteToEdit.color ?? DEFAULT_NOTE_COLOR;
    nextTick(() => editNoteInputRef.value?.focus());
  } else {
    editingNoteId.value = null;
    editingNoteText.value = "";
    nextTick(() => newNoteInputRef.value?.focus());
  }
}

function closeDayModal(): void {
  selectedDate.value = null;
  newNoteText.value = "";
  editingNoteId.value = null;
  editingNoteText.value = "";
}

function addNote(): void {
  const text = newNoteText.value.trim();
  if (!text || !selectedDate.value) return;
  customNotes.value.push({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    date: selectedDate.value,
    text,
    color: newNoteColor.value,
  });
  newNoteText.value = "";
  nextTick(() => newNoteInputRef.value?.focus());
}

function startEditNote(note: CustomNote): void {
  editingNoteId.value = note.id;
  editingNoteText.value = note.text;
  editingNoteColor.value = note.color ?? DEFAULT_NOTE_COLOR;
  nextTick(() => editNoteInputRef.value?.focus());
}

function saveEditNote(): void {
  if (!editingNoteId.value) return;
  const text = editingNoteText.value.trim();
  if (!text) {
    deleteNote(editingNoteId.value);
  } else {
    const target = customNotes.value.find((n) => n.id === editingNoteId.value);
    if (target) {
      target.text = text;
      target.color = editingNoteColor.value;
    }
  }
  editingNoteId.value = null;
  editingNoteText.value = "";
}

function cancelEditNote(): void {
  editingNoteId.value = null;
  editingNoteText.value = "";
}

function deleteNote(noteId: string): void {
  customNotes.value = customNotes.value.filter((n) => n.id !== noteId);
  if (editingNoteId.value === noteId) {
    editingNoteId.value = null;
    editingNoteText.value = "";
  }
}

function toggleCategory(id: EventCategory): void {
  const next = new Set(activeCategories.value);
  if (next.has(id)) {
    if (next.size > 1) next.delete(id);
  } else {
    next.add(id);
  }
  activeCategories.value = next;
}

function resetFilters(): void {
  searchQuery.value = "";
  activeCategories.value = new Set(CATEGORIES.map((c) => c.id));
}

function exportPdf(): void {
  const previousMode = viewMode.value;
  viewMode.value = "all";
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      window.print();
      viewMode.value = previousMode;
    });
  });
}

function formatReadableDate(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  const monthName = MONTHS_2027[month - 1]?.name ?? "";
  return `${day} de ${monthName.toLowerCase()} de ${year}`;
}

function handleKeydown(event: KeyboardEvent): void {
  if (event.key === "Escape") {
    if (isConfigOpen.value) {
      isConfigOpen.value = false;
      return;
    }
    if (selectedDate.value) {
      closeDayModal();
      return;
    }
  }
  if (selectedDate.value || viewMode.value !== "single") return;
  const tag = (event.target as HTMLElement | null)?.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA") return;

  if (event.key === "ArrowLeft") goPrevMonth();
  if (event.key === "ArrowRight") goNextMonth();
}

onMounted(() => {
  window.addEventListener("keydown", handleKeydown);
  document.addEventListener("click", handleDocumentClick);
});

onUnmounted(() => {
  window.removeEventListener("keydown", handleKeydown);
  document.removeEventListener("click", handleDocumentClick);
  if (toastTimer) clearTimeout(toastTimer);
});
</script>

<template>
  <div class="app-shell">
    <header class="toolbar no-print">
      <div class="toolbar-top">
        <div class="toolbar-brand">
          <img
            src="./assets/carinae-logo.png"
            alt="Carinae Media"
            class="toolbar-logo"
          />
          <div>
            <h1 class="toolbar-title">
              Calendario Community Manager {{ CALENDAR_YEAR }}
            </h1>
            <p class="toolbar-meta">
              {{ filteredEvents.length }} efemérides · {{ customNotes.length }} notas propias · A4 horizontal (vectorial)
            </p>
          </div>
        </div>

        <div class="toolbar-actions">
          <div class="zoom-control" role="group" aria-label="Zoom del calendario">
            <button
              type="button"
              class="zoom-btn"
              :disabled="zoomPercent <= MIN_ZOOM"
              title="Reducir zoom"
              aria-label="Reducir zoom"
              @click="zoomOut"
            >
              −
            </button>
            <button
              type="button"
              class="zoom-value"
              title="Restablecer zoom al 100%"
              @click="resetZoom"
            >
              {{ zoomPercent }}%
            </button>
            <button
              type="button"
              class="zoom-btn"
              :disabled="zoomPercent >= MAX_ZOOM"
              title="Aumentar zoom"
              aria-label="Aumentar zoom"
              @click="zoomIn"
            >
              +
            </button>
          </div>

          <div class="segmented-control" role="group" aria-label="Modo de vista">
            <button
              type="button"
              class="seg-btn"
              :class="{ 'is-active': viewMode === 'single' }"
              @click="viewMode = 'single'"
            >
              Mes a mes
            </button>
            <button
              type="button"
              class="seg-btn"
              :class="{ 'is-active': viewMode === 'all' }"
              @click="viewMode = 'all'"
            >
              12 meses
            </button>
          </div>

          <label class="cover-toggle">
            <input v-model="includeCover" type="checkbox" />
            <span>Portada</span>
          </label>

          <button
            type="button"
            class="btn-primary"
            @click="exportPdf"
          >
            Exportar PDF (A4)
          </button>
        </div>

        <div ref="configMenuRef" class="config-menu-wrap">
          <button
            type="button"
            class="config-btn"
            :aria-expanded="isConfigOpen"
            aria-haspopup="menu"
            title="Configuración: exportar o importar notas JSON"
            aria-label="Configuración"
            @click="isConfigOpen = !isConfigOpen"
          >
            ⚙
          </button>

          <div
            v-if="isConfigOpen"
            class="config-dropdown"
            role="menu"
          >
            <button
              type="button"
              class="config-item"
              role="menuitem"
              @click="exportNotesJson"
            >
              Exportar notas (JSON)
            </button>
            <button
              type="button"
              class="config-item"
              role="menuitem"
              @click="triggerImportJson"
            >
              Importar notas (JSON)
            </button>
          </div>

          <input
            ref="importInputRef"
            type="file"
            accept=".json,application/json"
            class="sr-only-input"
            @change="handleImportFile"
          />
        </div>
      </div>

      <div class="toolbar-filters">
        <div class="search-box">
          <input
            v-model="searchQuery"
            type="search"
            class="search-input"
            placeholder="Buscar efeméride (ej. Instagram, Café, Libro...)"
            aria-label="Buscar efeméride"
          />
        </div>

        <div class="category-pills" role="group" aria-label="Filtrar por categoría">
          <button
            v-for="cat in CATEGORIES"
            :key="cat.id"
            type="button"
            class="cat-pill"
            :class="{ 'is-active': activeCategories.has(cat.id) }"
            :style="
              activeCategories.has(cat.id)
                ? {
                    backgroundColor: cat.bg,
                    borderColor: cat.accent,
                    color: cat.text,
                  }
                : undefined
            "
            @click="toggleCategory(cat.id)"
          >
            <span
              class="legend-dot"
              :style="{ backgroundColor: cat.accent }"
            />
            <span>{{ cat.label }}</span>
          </button>

          <button
            v-if="searchQuery || activeCategories.size < CATEGORIES.length"
            type="button"
            class="btn-reset"
            @click="resetFilters"
          >
            Limpiar filtros
          </button>
        </div>
      </div>
      <div class="mobile-month-bar no-print" aria-label="Navegación de meses">
        <button
          type="button"
          class="mobile-nav-arrow"
          :disabled="!hasPrevMonth"
          aria-label="Mes anterior"
          @click="goPrevMonth"
        >
          ‹
        </button>
        <div class="mobile-month-strip">
          <button
            v-for="m in MONTHS_2027"
            :key="`strip-${m.index}`"
            type="button"
            class="mobile-month-pill"
            :class="{ 'is-active': selectedMonthIndex === m.index }"
            @click="selectMonth(m.index)"
          >
            {{ m.name.slice(0, 3) }}
          </button>
        </div>
        <button
          type="button"
          class="mobile-nav-arrow"
          :disabled="!hasNextMonth"
          aria-label="Mes siguiente"
          @click="goNextMonth"
        >
          ›
        </button>
      </div>
    </header>

    <div
      class="workspace-body"
      :class="{ 'sidebar-collapsed': isSidebarCollapsed }"
    >
      <aside
        class="month-sidebar no-print"
        :class="{ 'is-collapsed': isSidebarCollapsed }"
        aria-label="Selector de meses"
      >
        <div class="sidebar-top">
          <p v-if="!isSidebarCollapsed" class="sidebar-heading">
            Meses {{ CALENDAR_YEAR }}
          </p>
          <button
            type="button"
            class="sidebar-toggle-btn"
            :aria-expanded="!isSidebarCollapsed"
            :title="
              isSidebarCollapsed
                ? 'Expandir barra de meses'
                : 'Colapsar barra de meses'
            "
            :aria-label="
              isSidebarCollapsed
                ? 'Expandir barra de meses'
                : 'Colapsar barra de meses'
            "
            @click="isSidebarCollapsed = !isSidebarCollapsed"
          >
            {{ isSidebarCollapsed ? "»" : "«" }}
          </button>
        </div>

        <nav class="sidebar-months">
          <button
            v-for="m in MONTHS_2027"
            :key="m.index"
            type="button"
            class="sidebar-month-btn"
            :class="{ 'is-active': selectedMonthIndex === m.index }"
            :title="isSidebarCollapsed ? `${m.name} (${monthCounts[m.index]})` : undefined"
            @click="selectMonth(m.index)"
          >
            <span class="sidebar-month-num">
              {{ String(m.index + 1).padStart(2, "0") }}
            </span>
            <template v-if="!isSidebarCollapsed">
              <span class="sidebar-month-name">{{ m.name }}</span>
              <span class="sidebar-month-count">{{ monthCounts[m.index] }}</span>
            </template>
          </button>
        </nav>
      </aside>

      <div class="calendar-stage">
        <button
          v-if="viewMode === 'single'"
          type="button"
          class="floating-nav-btn prev no-print"
          :disabled="!hasPrevMonth"
          :title="
            hasPrevMonth
              ? `Mes anterior: ${MONTHS_2027[selectedMonthIndex - 1].name}`
              : 'Primer mes del año'
          "
          aria-label="Mes anterior"
          @click="goPrevMonth"
        >
          ‹
        </button>

        <button
          v-if="viewMode === 'single'"
          type="button"
          class="floating-nav-btn next no-print"
          :disabled="!hasNextMonth"
          :title="
            hasNextMonth
              ? `Mes siguiente: ${MONTHS_2027[selectedMonthIndex + 1].name}`
              : 'Último mes del año'
          "
          aria-label="Mes siguiente"
          @click="goNextMonth"
        >
          ›
        </button>

        <main
          class="sheets-container"
          :style="{ '--sheet-zoom': zoomPercent / 100 }"
        >
          <CoverPage
            v-if="includeCover && viewMode === 'all'"
            :total-events="filteredEvents.length"
          />

          <MonthPage
            v-for="month in visibleMonths"
            :key="month.index"
            :month="month"
            :events-by-date="eventsByDate"
            :notes-by-date="notesByDate"
            @day-selected="openDayModal($event)"
            @edit-note="(cell, note) => openDayModal(cell, note)"
            @delete-note="deleteNote($event)"
          />
        </main>
      </div>
    </div>

    <div
      v-if="selectedDate"
      class="modal-backdrop no-print"
      role="dialog"
      aria-modal="true"
      :aria-label="`Día ${formatReadableDate(selectedDate)}`"
      @click.self="closeDayModal"
    >
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">{{ formatReadableDate(selectedDate) }}</h3>
          <button
            type="button"
            class="modal-close"
            aria-label="Cerrar"
            @click="closeDayModal"
          >
            ✕
          </button>
        </div>

        <div v-if="selectedDayEvents.length > 0" class="modal-section">
          <p class="modal-section-label">Efemérides</p>
          <ul class="modal-events">
            <li
              v-for="ev in selectedDayEvents"
              :key="ev.title"
              class="modal-event-item"
              :style="{
                backgroundColor: CATEGORY_MAP[ev.category].bg,
                borderLeftColor: CATEGORY_MAP[ev.category].accent,
              }"
            >
              <span
                class="modal-event-cat"
                :style="{ color: CATEGORY_MAP[ev.category].accent }"
              >
                {{ CATEGORY_MAP[ev.category].label }}
              </span>
              <span class="modal-event-title">{{ ev.title }}</span>
            </li>
          </ul>
        </div>

        <div class="modal-section">
          <p class="modal-section-label">Tus notas</p>

          <form class="note-add-form" @submit.prevent="addNote">
            <input
              ref="newNoteInputRef"
              v-model="newNoteText"
              type="text"
              class="note-input"
              placeholder="Escribe una nota y pulsa Enter..."
              aria-label="Nueva nota para este día"
            />
            <button
              type="submit"
              class="btn-add-note"
              :disabled="!newNoteText.trim()"
            >
              Añadir
            </button>
          </form>

          <div class="note-color-picker" role="radiogroup" aria-label="Color de la nota">
            <span class="note-color-label">Color:</span>
            <button
              v-for="c in NOTE_COLORS"
              :key="c.id"
              type="button"
              class="color-swatch"
              :class="{ 'is-selected': newNoteColor === c.id }"
              :style="{ backgroundColor: c.bg, borderColor: c.accent }"
              :title="c.label"
              :aria-label="c.label"
              :aria-checked="newNoteColor === c.id"
              role="radio"
              @click="newNoteColor = c.id"
            />
          </div>

          <ul v-if="selectedDayNotes.length > 0" class="modal-events">
            <li
              v-for="note in selectedDayNotes"
              :key="note.id"
              class="modal-note-item"
              :style="{
                backgroundColor:
                  NOTE_COLOR_MAP[
                    editingNoteId === note.id
                      ? editingNoteColor
                      : (note.color ?? DEFAULT_NOTE_COLOR)
                  ].bg,
                borderLeftColor:
                  NOTE_COLOR_MAP[
                    editingNoteId === note.id
                      ? editingNoteColor
                      : (note.color ?? DEFAULT_NOTE_COLOR)
                  ].accent,
                color:
                  NOTE_COLOR_MAP[
                    editingNoteId === note.id
                      ? editingNoteColor
                      : (note.color ?? DEFAULT_NOTE_COLOR)
                  ].text,
              }"
            >
              <template v-if="editingNoteId === note.id">
                <div class="modal-note-edit-col">
                  <input
                    ref="editNoteInputRef"
                    v-model="editingNoteText"
                    type="text"
                    class="note-edit-input"
                    aria-label="Editar nota"
                    @keydown.enter.prevent="saveEditNote"
                    @keydown.escape.prevent="cancelEditNote"
                  />
                  <div class="modal-note-edit-row">
                    <div class="note-color-picker">
                      <button
                        v-for="c in NOTE_COLORS"
                        :key="c.id"
                        type="button"
                        class="color-swatch is-sm"
                        :class="{ 'is-selected': editingNoteColor === c.id }"
                        :style="{ backgroundColor: c.bg, borderColor: c.accent }"
                        :title="c.label"
                        :aria-label="c.label"
                        @click="editingNoteColor = c.id"
                      />
                    </div>
                    <div class="modal-note-actions">
                      <button
                        type="button"
                        class="note-action-btn is-save"
                        @click="saveEditNote"
                      >
                        Guardar
                      </button>
                      <button
                        type="button"
                        class="note-action-btn"
                        @click="cancelEditNote"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                </div>
              </template>
              <template v-else>
                <span class="modal-note-text">{{ note.text }}</span>
                <div class="modal-note-actions">
                  <button
                    type="button"
                    class="note-action-btn"
                    @click="startEditNote(note)"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    class="note-action-btn is-danger"
                    @click="deleteNote(note.id)"
                  >
                    Borrar
                  </button>
                </div>
              </template>
            </li>
          </ul>
          <p v-else class="modal-empty-notes">
            Todavía no hay notas propias en este día.
          </p>
        </div>
      </div>
    </div>
    <div
      v-if="toastMessage"
      class="toast-banner no-print"
      :class="{ 'is-error': toastMessage.isError }"
      role="status"
      aria-live="polite"
    >
      {{ toastMessage.text }}
    </div>
  </div>
</template>
