import type {
  CategoryMeta,
  EventCategory,
  MonthConfig,
  NoteColorId,
  NoteColorMeta,
} from "../types/calendar";

export const CALENDAR_YEAR = 2027;

export const WEEKDAYS = [
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
  "Domingo",
] as const;

export const CATEGORIES: CategoryMeta[] = [
  {
    id: "marketing",
    label: "Marketing y RRSS",
    accent: "#662D91",
    bg: "#EFE7F5",
    text: "#4A1E6B",
  },
  {
    id: "holiday",
    label: "Festivos y Fechas Clave",
    accent: "#3F645E",
    bg: "#E4EFEC",
    text: "#2A4742",
  },
  {
    id: "awareness",
    label: "Concienciación y Sociedad",
    accent: "#009B86",
    bg: "#DFF6F2",
    text: "#00695A",
  },
  {
    id: "food",
    label: "Gastronomía y Lifestyle",
    accent: "#C97A16",
    bg: "#FDF2E1",
    text: "#8C5108",
  },
  {
    id: "culture",
    label: "Cultura y Ocio",
    accent: "#8B5FA8",
    bg: "#F4EDF9",
    text: "#5A3673",
  },
];

export const CATEGORY_MAP: Record<EventCategory, CategoryMeta> =
  CATEGORIES.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<EventCategory, CategoryMeta>
  );

export const DEFAULT_NOTE_COLOR: NoteColorId = "yellow";

export const NOTE_COLORS: NoteColorMeta[] = [
  {
    id: "yellow",
    label: "Amarillo flúor",
    accent: "#D4B800",
    bg: "#FFF799",
    text: "#423900",
  },
  {
    id: "gray",
    label: "Gris",
    accent: "#767676",
    bg: "#E8E8E6",
    text: "#333333",
  },
  {
    id: "pink",
    label: "Rosa coral",
    accent: "#D84A7A",
    bg: "#FFE4EC",
    text: "#6E1837",
  },
  {
    id: "sky",
    label: "Azul cielo",
    accent: "#1D84C6",
    bg: "#E1F2FE",
    text: "#0D466E",
  },
];

export const NOTE_COLOR_MAP: Record<NoteColorId, NoteColorMeta> =
  NOTE_COLORS.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<NoteColorId, NoteColorMeta>
  );

export const MONTHS_2027: MonthConfig[] = [
  {
    index: 0,
    name: "Enero",
    tagline: "Arranque de año y nueva planificación de contenidos",
  },
  {
    index: 1,
    name: "Febrero",
    tagline: "Creatividad, campañas emocionales y comunidad",
  },
  {
    index: 2,
    name: "Marzo",
    tagline: "Actualidad, visibilidad y cambio de temporada",
  },
  {
    index: 3,
    name: "Abril",
    tagline: "Inspiración, cultura y contenido educativo",
  },
  {
    index: 4,
    name: "Mayo",
    tagline: "Conversación cercana y propósito de marca",
  },
  {
    index: 5,
    name: "Junio",
    tagline: "Acciones especiales antes del verano",
  },
  {
    index: 6,
    name: "Julio",
    tagline: "Contenidos frescos adaptados al ritmo estival",
  },
  {
    index: 7,
    name: "Agosto",
    tagline: "Formatos ágiles para mantener la conexión",
  },
  {
    index: 8,
    name: "Septiembre",
    tagline: "Vuelta a la rutina y activación de campañas",
  },
  {
    index: 9,
    name: "Octubre",
    tagline: "Creatividad, formatos nuevos y preparación de Q4",
  },
  {
    index: 10,
    name: "Noviembre",
    tagline: "Mes clave de campañas comerciales y visibilidad",
  },
  {
    index: 11,
    name: "Diciembre",
    tagline: "Cierre de año, agradecimiento y campañas navideñas",
  },
];
