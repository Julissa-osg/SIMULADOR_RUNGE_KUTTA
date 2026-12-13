# Simulador Numérico de Runge-Kutta (Euler / RK2 / RK4)

Aplicación web interactiva desarrollada en **React + TypeScript + Vite** para la asignatura de **Métodos Numéricos** (Escuela Profesional de Ingeniería de Sistemas — Universidad Nacional del Altiplano).

## Capacidades principales

- **Estación 01 — Simulador y Gráficas**: ingreso libre de ecuaciones diferenciales `dy/dx = f(x, y)`, condiciones iniciales, tamaño de paso `h` y solución exacta opcional; gráficas vectoriales de trayectorias con campo de pendientes, error absoluto por iteración (lineal y logarítmico) y análisis de convergencia `O(h)`, `O(h²)` y `O(h⁴)`. Exportación directa a **CSV** y **PNG**.
- **Estación 02 — Paso a Paso y Algoritmo**: desglose geométrico de las pendientes `k₁`, `k₂`, `k₃`, `k₄` y la pendiente ponderada `φ`, sincronizado línea a línea con el pseudocódigo (Sección 6.2 del informe), el código real en TypeScript y su equivalente en Python.
- **Estación 03 — Problemas Reales**: 5 modelos listos para simular (cola de paquetes en router de red del informe, enfriamiento de CPU, crecimiento logístico de usuarios, circuito RC con entrada sinusoidal y EDO no lineal sin solución analítica cerrada).
- **Estación 04 — Ventaja frente al Curso**: matriz comparativa con los 8 temas del curso y demostración en vivo de la equivalencia entre **Simpson 1/3** y **RK4** cuando `f(x, y)` depende solo de `x`.

## Ejecución local

```bash
npm install
npm run dev
```

## Pruebas y compilación

```bash
npm test
npm run build
```
