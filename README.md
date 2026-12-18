# Calendario Community Manager 2027 — Carinae Media

Web interactiva y generador de **PDF vectorial (A4 horizontal, 1 mes por página)** con el branding de [Carinae Media](https://carinaemedia.es/) y las efemérides de 2027 para España.

## Desarrollo local

```bash
pnpm install
pnpm dev
```

Abre la URL que indique Vite en el navegador.

## Exportar a PDF vectorial (A4 horizontal)

1. Pulsa **Exportar PDF (A4)** en la barra superior.
2. En el diálogo de impresión del navegador:
   - **Destino**: Guardar como PDF
   - **Diseño**: Horizontal
   - **Tamaño de papel**: A4
   - **Márgenes**: Ninguno
   - **Gráficos en segundo plano**: Activado

Todo el texto, cuadrículas y etiquetas se exportan en **formato vectorial** (sin pérdida de resolución al imprimir).

### Exportación automática por consola (opcional)

```bash
pnpm add -D playwright
pnpm build
pnpm export:pdf
```

## Personalizar fechas o categorías

- **Eventos**: `src/data/events-2027.ts`
- **Categorías y colores**: `src/data/categories.ts`
- **Estilos y tokens de marca**: `src/styles/main.css`
