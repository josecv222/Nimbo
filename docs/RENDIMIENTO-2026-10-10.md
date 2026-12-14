# Auditoría de rendimiento

Fecha: **2026-10-10**. Medido en modo navegador (Edge headless, 1440×900) con `scripts/medir-rendimiento.cjs` sobre el código de desarrollo actual. No se cambió código para esta auditoría. El host Windows usa el mismo motor (WebView2), así que el dibujado se comporta igual; el guardado nativo añade el paso por el puente y el disco (no medido aquí).

## Tableros de prueba

| Tamaño | Objetos | JSON | Nodos SVG en pantalla |
| --- | --- | --- | --- |
| 300 casillas/notas | 485 (con listas, 149 conexiones, 30 trazos de 400 puntos) | 0,7 MB | 3 142 |
| 1500 | 2 429 | 3,5 MB | 15 726 |
| 4000 | 6 479 | 9,2 MB | 41 944 |

## Resultados (p95 = 95 % de los fotogramas tarda menos que esto; 16,7 ms = 60 fps)

| Operación | 300 | 1500 | 4000 |
| --- | --- | --- | --- |
| Abrir el tablero | 90 ms | 0,3 s | **1,0 s** |
| Desplazar (p95 · fotogramas >50 ms) | 18 ms · 2 | 21 ms · 1 | **54 ms · 32** |
| Zoom con rueda | 18 ms · 0 | 36 ms · 0 | **89 ms · 40** (maquetación 436 ms) |
| Arrastrar una casilla | — | 31 ms · 1/170 | **72 ms · 61/156** |
| Arrastrar 50 objetos | — | 35 ms · 0 | **71 ms · 62/149** |
| Escribir 40 letras | 9 ms/letra | 30 ms/letra | **72 ms/letra** (39 fotogramas largos) |
| Dibujar un trazo (p95) | 18 ms | 18 ms | 35 ms |
| Guardar (IndexedDB) / `JSON.stringify` | 13 / 4 ms | 51 / 21 ms | 130 / 60 ms |
| Exportar PNG | 1,2 s | 3,7 s | (no medido) |
| Volver al inicio | 0,19 s | 0,38 s | 0,9 s |

**Conclusión:** con tableros normales (cientos de objetos) Nimbo va fluido a 60 fps. Hacia ~1500 objetos sigue siendo usable. Con varios miles, desplazar, hacer zoom, arrastrar y escribir dan tirones.

## Dónde se va el tiempo (perfil de CPU con 4000 objetos)

- **Arrastrar:** 70 % trabajo del navegador (estilos, maquetación y pintado de ~42 000 nodos SVG). JavaScript: `connection()` buscando cada extremo con `items.find` (9 %), bucle de `syncScene` (8 %).
- **Escribir:** 82 % navegador; cada letra llama a `change()`, que reconstruye el panel, vuelve a comprobar **todos** los objetos y recalcula **todas** las conexiones.
- **Zoom:** 98 % navegador: cada cambio de escala re-maqueta el texto HTML (`foreignObject`) de todos los objetos, aunque estén fuera de la pantalla.

## Optimizaciones propuestas (por impacto)

| # | Optimización | Qué resuelve | Esfuerzo / riesgo |
| --- | --- | --- | --- |
| 1 | **Dibujar solo lo visible** (*culling*): ocultar los objetos fuera de la pantalla, con margen | Desplazar, zoom, arrastrar y abrir pasan a depender de lo que se ve, no del total | Medio / bajo (exportar y miniaturas no cambian) |
| 2 | **Índice id→objeto y sincronización incremental**: `connection()` con `Map`; `syncScene` solo revisa los objetos modificados y sus conexiones | Quita el trabajo O(objetos × conexiones) de cada fotograma (arrastrar, escribir) | Bajo-medio / bajo |
| 3 | **Escritura ligera**: al teclear, actualizar solo ese objeto sin reconstruir el panel | Escribir en tableros grandes | Bajo / bajo |
| 4 | **Nivel de detalle al alejarse**: por debajo de ~35 % de zoom, ocultar el texto HTML (se lee mal a ese tamaño) | Zoom y vista general | Bajo / bajo |
| 5 | **Validación al abrir** con `Set` en vez de búsquedas anidadas | Abrir tableros grandes | Bajo / bajo |
| 6 | **Caché de la biblioteca** en el host (no releer y analizar todos los `.nimbo` en cada vuelta al inicio) | Volver al inicio con muchos tableros o tableros pesados | Medio / bajo |
| 7 | Vista previa del lápiz incremental | Trazos muy largos (miles de puntos) | Medio / bajo; hoy no es un problema |
| 8 | Exportar PNG: rasterizar textos en lote | Exportaciones grandes | Medio / bajo; poco frecuente |

Recomendación: aplicar **1 a 5** juntas (son las que más se notan y son de bajo riesgo), volver a medir con el mismo script y dejar 6 a 8 para cuando haga falta.

Wacom: ninguna de estas optimizaciones toca `pen.js`, la captura del lápiz ni la presión. La 7 tocaría solo la vista previa del trazo y se validaría con `tests/appearance.test.cjs`.

## Aplicado (2026-10-10): optimizaciones 1–5

Archivos: `web/app.js` (`syncScene` con recorte por vista y Map, `render` con re-recorte y nivel de detalle, `change(light)` al escribir), `web/model.js` (`connection` acepta Map, `contentBounds` y `validate` con Map), `web/render.js` (`objectMarkup`/`sceneMarkup` con índice), `web/app.css` (`.viewport.far` oculta el texto HTML bajo 30 % de zoom). Respaldo previo en `qa/Respaldo-rendimiento-2026-10-10/`.

Mismo script y tableros (4000 casillas/notas = 6479 objetos):

| Operación | Antes | Después |
| --- | --- | --- |
| Nodos SVG en el DOM | 41 944 | 840 |
| Abrir | 1 023 ms | 52 ms |
| Desplazar (fotogramas >50 ms) | 32/150 | 1/148 |
| Arrastrar una casilla | 61/156 · p95 72 ms | 3/136 · p95 37 ms |
| Arrastrar 50 objetos | 62/149 · p95 71 ms | 3/135 · p95 37 ms |
| Escribir 40 letras | 2,9 s · 39 largos | 1,6 s · 7 largos |
| Zoom con rueda | p95 89 ms · 40 largos | p95 54 ms · 40 largos |
| «Ver todo» (primera vez) | 149 ms | 699 ms (crea en ese momento lo que antes se creaba al abrir) |

Con 1500 casillas todo queda en p95 ≤ 22 ms salvo escribir (36 ms, sin fotogramas largos). Con 300, sin cambios perceptibles (ya era fluido).

Verificación: modelo 12/12; ui, connections, appearance, navigation, menus y lists OK; comprobación de recorte en 80 posiciones de cámara (zoom 0,1–1,8): ningún objeto visible quedó sin dibujar y el texto se oculta exactamente por debajo de 30 %.

Pendiente / siguiente nivel: el zoom muy alejado de tableros enormes sigue pesado porque a esa distancia todo es visible (sería necesario dibujar en canvas o simplificar formas lejanas); la escritura aún recorre todos los objetos una vez por letra (sincronización por ids modificados). Optimizaciones 6–8 sin aplicar.
