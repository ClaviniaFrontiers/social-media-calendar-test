<script setup lang="ts">
import { computed, ref } from "vue";

import {
  CALENDAR_YEAR,
  CATEGORIES,
  CATEGORY_MAP,
  DEFAULT_NOTE_COLOR,
  NOTE_COLOR_MAP,
  WEEKDAYS,
} from "../data/categories";
import type {
  CalendarDayCell,
  CalendarEvent,
  CustomNote,
  MonthConfig,
} from "../types/calendar";
import { buildMonthGrid } from "../utils/calendarGrid";

const props = defineProps<{
  month: MonthConfig;
  eventsByDate: Map<string, CalendarEvent[]>;
  notesByDate: Map<string, CustomNote[]>;
}>();

const emit = defineEmits<{
  "day-selected": [cell: CalendarDayCell];
  "edit-note": [cell: CalendarDayCell, note: CustomNote];
  "delete-note": [noteId: string];
}>();

const cells = computed(() =>
  buildMonthGrid(
    CALENDAR_YEAR,
    props.month.index,
    props.eventsByDate,
    props.notesByDate
  )
);

const rowCount = computed(() => cells.value.length / 7);

const monthNumber = computed(() =>
  String(props.month.index + 1).padStart(2, "0")
);

const mobileOnlyWithItems = ref<boolean>(true);

const currentMonthCells = computed(() =>
  cells.value.filter((c) => c.isCurrentMonth)
);

const mobileVisibleCells = computed(() => {
  if (!mobileOnlyWithItems.value) return currentMonthCells.value;
  return currentMonthCells.value.filter(
    (c) => c.events.length > 0 || c.notes.length > 0
  );
});

function getWeekdayShort(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const jsDay = new Date(y, m - 1, d).getDay();
  const mondayIdx = (jsDay + 6) % 7;
  return WEEKDAYS[mondayIdx].slice(0, 3);
}
</script>

<template>
  <section
    :id="`month-${month.index}`"
    class="calendar-sheet month-sheet"
    :aria-label="`${month.name} ${CALENDAR_YEAR}`"
  >
    <header class="month-header">
      <div class="month-title-group">
        <span class="month-number">{{ monthNumber }}</span>
        <div>
          <h2 class="month-name">
            {{ month.name }} <span class="month-year">{{ CALENDAR_YEAR }}</span>
          </h2>
          <p class="month-tagline">{{ month.tagline }}</p>
        </div>
      </div>
      <img
        src="../assets/carinae-logo.png"
        alt="Carinae Media"
        class="month-logo"
      />
    </header>

    <div class="calendar-grid-wrapper">
      <div class="weekday-row" role="row">
        <div
          v-for="(day, idx) in WEEKDAYS"
          :key="day"
          class="weekday-cell"
          :class="{ 'is-weekend': idx >= 5 }"
          role="columnheader"
        >
          {{ day }}
        </div>
      </div>

      <div
        class="days-grid"
        :class="rowCount === 6 ? 'rows-6' : 'rows-5'"
      >
        <div
          v-for="cell in cells"
          :key="cell.date"
          class="day-cell"
          :class="{
            'is-outside': !cell.isCurrentMonth,
            'is-weekend': cell.isWeekend,
            'is-clickable': cell.isCurrentMonth,
            'is-dense': cell.events.length + cell.notes.length >= 4,
          }"
          :role="cell.isCurrentMonth ? 'button' : undefined"
          :tabindex="cell.isCurrentMonth ? 0 : undefined"
          :aria-label="
            cell.isCurrentMonth
              ? `${cell.dayNumber} de ${month.name} — haz clic para ver o añadir notas`
              : undefined
          "
          @click="cell.isCurrentMonth && emit('day-selected', cell)"
          @keydown.enter="cell.isCurrentMonth && emit('day-selected', cell)"
        >
          <div class="day-cell-top">
            <span class="day-number">{{ cell.dayNumber }}</span>
            <span
              v-if="cell.isCurrentMonth"
              class="day-add-hint no-print"
              aria-hidden="true"
            >
              +
            </span>
          </div>

          <ul
            v-if="cell.events.length > 0 || cell.notes.length > 0"
            class="day-events"
          >
            <li
              v-for="ev in cell.events"
              :key="`${cell.date}-${ev.title}`"
              class="event-pill"
              :style="{
                backgroundColor: CATEGORY_MAP[ev.category].bg,
                borderLeftColor: CATEGORY_MAP[ev.category].accent,
                color: CATEGORY_MAP[ev.category].text,
              }"
              :title="ev.title"
            >
              {{ ev.title }}
            </li>

            <li
              v-for="note in cell.notes"
              :key="note.id"
              class="event-pill note-pill"
              :style="{
                backgroundColor: NOTE_COLOR_MAP[note.color ?? DEFAULT_NOTE_COLOR].bg,
                borderLeftColor: NOTE_COLOR_MAP[note.color ?? DEFAULT_NOTE_COLOR].accent,
                color: NOTE_COLOR_MAP[note.color ?? DEFAULT_NOTE_COLOR].text,
              }"
              :title="note.text"
            >
              <span class="note-pill-text">{{ note.text }}</span>
              <span class="note-pill-actions no-print">
                <button
                  type="button"
                  class="note-inline-btn"
                  title="Editar nota"
                  aria-label="Editar nota"
                  @click.stop="emit('edit-note', cell, note)"
                >
                  ✎
                </button>
                <button
                  type="button"
                  class="note-inline-btn is-danger"
                  title="Borrar nota"
                  aria-label="Borrar nota"
                  @click.stop="emit('delete-note', note.id)"
                >
                  ✕
                </button>
              </span>
            </li>
          </ul>
        </div>
      </div>
    </div>

    <div class="mobile-agenda no-print" aria-label="Vista agenda móvil">
      <div class="mobile-agenda-bar">
        <span class="mobile-agenda-count">
          {{ mobileVisibleCells.length }} días mostrados
        </span>
        <div class="mobile-agenda-toggle" role="group" aria-label="Filtrar días">
          <button
            type="button"
            class="mobile-toggle-btn"
            :class="{ 'is-active': mobileOnlyWithItems }"
            @click="mobileOnlyWithItems = true"
          >
            Con eventos
          </button>
          <button
            type="button"
            class="mobile-toggle-btn"
            :class="{ 'is-active': !mobileOnlyWithItems }"
            @click="mobileOnlyWithItems = false"
          >
            Todos
          </button>
        </div>
      </div>

      <p v-if="mobileVisibleCells.length === 0" class="mobile-agenda-empty">
        No hay efemérides ni notas con los filtros actuales. Cambia a "Todos" para añadir una nota a cualquier día.
      </p>

      <ul v-else class="mobile-agenda-list">
        <li
          v-for="cell in mobileVisibleCells"
          :key="`mob-${cell.date}`"
          class="mobile-day-card"
          :class="{ 'is-weekend': cell.isWeekend }"
          role="button"
          tabindex="0"
          @click="emit('day-selected', cell)"
          @keydown.enter="emit('day-selected', cell)"
        >
          <div class="mobile-day-badge">
            <span class="mobile-day-num">{{ cell.dayNumber }}</span>
            <span class="mobile-day-wk">{{ getWeekdayShort(cell.date) }}</span>
          </div>

          <div class="mobile-day-content">
            <ul
              v-if="cell.events.length > 0 || cell.notes.length > 0"
              class="mobile-day-items"
            >
              <li
                v-for="ev in cell.events"
                :key="`mob-ev-${cell.date}-${ev.title}`"
                class="mobile-item-pill"
                :style="{
                  backgroundColor: CATEGORY_MAP[ev.category].bg,
                  borderLeftColor: CATEGORY_MAP[ev.category].accent,
                  color: CATEGORY_MAP[ev.category].text,
                }"
              >
                {{ ev.title }}
              </li>

              <li
                v-for="note in cell.notes"
                :key="`mob-note-${note.id}`"
                class="mobile-item-pill mobile-note-pill"
                :style="{
                  backgroundColor: NOTE_COLOR_MAP[note.color ?? DEFAULT_NOTE_COLOR].bg,
                  borderLeftColor: NOTE_COLOR_MAP[note.color ?? DEFAULT_NOTE_COLOR].accent,
                  color: NOTE_COLOR_MAP[note.color ?? DEFAULT_NOTE_COLOR].text,
                }"
              >
                {{ note.text }}
              </li>
            </ul>
            <span v-else class="mobile-day-placeholder">
              + Toca para añadir una nota
            </span>
          </div>
        </li>
      </ul>
    </div>

    <footer class="month-footer">
      <ul class="footer-legend">
        <li
          v-for="cat in CATEGORIES"
          :key="cat.id"
          class="footer-legend-item"
        >
          <span
            class="legend-dot"
            :style="{ backgroundColor: cat.accent }"
          />
          <span>{{ cat.label }}</span>
        </li>
        <li class="footer-legend-item">
          <span class="legend-dot note-legend-dot" />
          <span>Notas propias</span>
        </li>
      </ul>
      <span class="footer-brand">carinaemedia.es</span>
    </footer>
  </section>
</template>
