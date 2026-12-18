<script setup lang="ts">
import { CALENDAR_YEAR, CATEGORIES } from "../data/categories";

defineProps<{
  totalEvents: number;
}>();
</script>

<template>
  <section class="calendar-sheet cover-sheet" aria-label="Portada del calendario 2027">
    <div class="cover-accent-top" />

    <div class="cover-inner">
      <header class="cover-header">
        <img
          src="../assets/carinae-logo.png"
          alt="Carinae Media"
          class="cover-logo"
        />
        <span class="cover-badge">Edición España · {{ CALENDAR_YEAR }}</span>
      </header>

      <div class="cover-hero">
        <p class="cover-eyebrow">PLANIFICACIÓN DE REDES SOCIALES</p>
        <h1 class="cover-title">
          Calendario del<br />
          <span class="cover-title-highlight">Community Manager</span>
          <span class="cover-year">{{ CALENDAR_YEAR }}</span>
        </h1>
        <p class="cover-subtitle">
          {{ totalEvents }} días conmemorativos, fechas clave y efemérides seleccionados
          para inspirar tu estrategia de contenidos durante todo el año.
        </p>
      </div>

      <div class="cover-legend-box">
        <p class="cover-legend-title">Categorías de color</p>
        <ul class="cover-legend-list">
          <li
            v-for="cat in CATEGORIES"
            :key="cat.id"
            class="cover-legend-item"
          >
            <span
              class="legend-dot"
              :style="{ backgroundColor: cat.accent }"
            />
            <span>{{ cat.label }}</span>
          </li>
        </ul>
      </div>

      <footer class="cover-footer">
        <span>Gestión de Redes Sociales y Estrategia Digital para Empresas</span>
        <span class="cover-url">carinaemedia.es</span>
      </footer>
    </div>
  </section>
</template>
