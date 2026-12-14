# Traspaso de Nimbo

**Estado consolidado: 2026-10-08.** Esta carpeta es el entorno principal. Empieza en [AGENTS](../AGENTS.md); no necesitas el chat para orientarte.

## Resumen ejecutivo

Nimbo es una app local de pizarrón infinito para Windows: WinForms/.NET 10 + WebView2 + JS/SVG sin framework npm. Código y último portable **1.5.0** (2026-10-10: imágenes compactas, sin guardado por mover la vista, versiones, papelera y espacios dañados visibles; ver [AUDITORIA-2026-10-10](AUDITORIA-2026-10-10.md)), con presión Windows Ink y zoom **Z + abajo aleja / arriba acerca**. La biblioteca local de desarrollo y la portable son distintas.

**2026-11-02:** Nimbo 1.7.0 instalado en `%LOCALAPPDATA%\Programs\Nimbo` con `scripts/instalar.ps1`; `Nimbo.lnk` (raíz y menú Inicio) apunta ahí y usa la biblioteca `%LOCALAPPDATA%\NimboPortable\Datos` (ver [DESARROLLO](DESARROLLO.md)). `Aplicacion/Nimbo.exe 1.3.0` se conserva sin acceso directo; «Nimbo - Última versión.lnk» se retiró. Conserva ambos y sus datos. **No hay Git inicializado** ni remoto aprobado para Nimbo. Liria/Lira es otro proyecto.

Para probar la versión vigente se creó **Nimbo - Última versión.lnk** en la raíz, apuntando al EXE portable 1.4.1 conservado en Entregas (no se actualizó a 1.5.0: pendiente de decisión del usuario). Se verificaron destino y FileVersion 1.4.1.0; no se inició la app ni se reemplazó el acceso anterior. Este acceso usa la biblioteca portable de LOCALAPPDATA, distinta de Aplicacion/Datos.

## Última tarea y resultados

La última tarea funcional recuperada fue corregir la navegación con Z para que solo el eje vertical cambie zoom y Espacio siga desplazando. El portable 1.4.1 sin instalador Wacom está presente, su checksum del payload fue verificado (integridad, no una verificación de firma Authenticode), y coincide con los recursos web actuales.

La preparación documental para otra cuenta Codex quedó completada: instrucciones y contexto persistentes, auditoría de versiones y pruebas no destructivas. Fuente/ejecutables/atajo se conservaron.

**2026-10-10 · Auditoría de errores/optimizaciones y brecha frente a Miro** ver [AUDITORIA-2026-10-10](AUDITORIA-2026-10-10.md). Después se corrigieron en `web/app.js` los errores 1 (imágenes infladas) y 2 (guardado completo al mover/zoom); y el error 3 (versiones automáticas + papelera, también en `native/Program.cs`), y el error 4 (espacios dañados visibles y recuperables), compilado y probado solo en `qa/Compilacion-error4`. Después: botonera con color, animaciones, botón lateral alineado, fondo del lienzo (puntos/cuadrícula/líneas) y suavizado opcional del trazo, en el código y en `qa/Compilacion-interfaz`, **no** en el portable 1.5.0. Luego: portable 1.6.0 (interfaz), **modo desarrollo** ([DESARROLLO](DESARROLLO.md), `Nimbo - Desarrollo.lnk`) y, en desarrollo sin empaquetar, listas y conexiones estilo Miro (`tests/lists.test.cjs`). Auditoría de rendimiento con mediciones: [RENDIMIENTO-2026-10-10](RENDIMIENTO-2026-10-10.md) (`scripts/medir-rendimiento.cjs`); optimizaciones 1–5 **aplicadas** en web/ (recorte por vista, índice de conexiones, escritura ligera, nivel de detalle, validación con Map). Pendientes: repetir `native.test.cjs` con el equipo libre, prueba física Wacom, decidir versión del próximo portable, borrar ~2 GB de artefactos de prueba en qa (pedido por el usuario para después), errores 5+, tests UI/nativos completos y decidir si se genera una entrega nueva.

**Tarea anterior: limpieza de almacenamiento completada tras confirmación «hazlo».** La carpeta pasó de 16,46 a 1,54 GiB, reducción neta de 14,92 GiB. Se eliminaron 43 destinos de QA/entregas antiguas/instaladores/bin/obj. [CLEANUP](CLEANUP.md) documenta alcance, respaldo y verificación. Los 1726 archivos conservados mantuvieron sus hashes tras eliminar; los 9 tests de modelo pasaron. El ZIP `qa/Respaldo-limpieza-2026-10-08.zip` preserva 3343 archivos de datos/perfiles/evidencia histórica, con CRC y SHA256 verificados.

Validación actual: 9 tests modelo, sintaxis de 17 JS/3 PowerShell/5 Python, navegación Z en Edge, UI/conexiones/apariencia en copia aislada; integridad del EXE portable y CRC/hash del ZIP embebido. [VALIDATION](VALIDATION.md) describe alcance y qué no se repitió.

**2026-12-14 · 1.8.0 (instalada con `scripts/instalar.ps1`):** lazo (Q, o Alt+arrastrar), barra y paleta del lápiz (`prefs.penColor`/`penRecent`, teclas 1–0), tareas en notas (`note.tasks`, opcional), reglas físicas (`board.rulers`, fuera de `items` para que versiones anteriores sigan abriendo el tablero; los objetos se apoyan en sus bordes y el lápiz traza recto junto a ellas), guías inteligentes al mover (bordes y centros, Alt las desactiva, `prefs.snap`) y alinear/repartir para varios objetos. Lógica pura en `web/model.js` (`rulerSnap`, `rulerEdge`, `lassoPick`, `guideSnap`, `noteHit`), probada en `tests/model.test.mjs` (17) y `tests/tools.test.cjs`. La botonera tiene 17 herramientas y se compacta por altura de ventana. `tests/menus.test.cjs` arrastra con Alt y `tests/lists.test.cjs` espera el primer fotograma (Edge headless lo retrasaba; también fallaba con 1.7.0). Respaldo previo: `qa/Respaldo-herramientas-2026-12-14`. `pen.js` y `PenDevices.cs` sin cambios; prueba física con la Wacom pendiente.

**2026-12-14 · 1.8.1:** escritura en objetos. El doble clic no abría el editor desde la 1.7 o antes: `setPointerCapture` en `pointerdown` redirige `dblclick` a `#viewport`, así que ahora se resuelve con `elementFromPoint`. Además, clic sobre el objeto ya seleccionado o Enter/F2 empiezan a escribir, y el editor deja el cursor al final en vez de seleccionar todo. No se activó «teclear para escribir» porque choca con Z y las letras de herramientas. Cubierto en `tests/tools.test.cjs`.

**2026-12-14 · GitHub:** repositorio público https://github.com/josecv222/Nimbo (rama main, autorizado por el usuario) con Release v1.8.1 (`Nimbo-1.8.1-Windows.zip`, generado con `scripts/empaquetar-release.ps1`; instalador en `scripts/release`). Git se usa con `-c safe.directory=*` porque la carpeta pertenece a otro SID; la identidad local es la dirección noreply de GitHub. No se cambió la configuración global de Git.

**2026-12-14 · 1.8.2:** grupo del lazo y de la selección múltiple. Tiene un marco discontinuo con la etiqueta «N objetos» (`groupBox`/`inGroup`), y arrastrar desde un hueco dentro del marco mueve el grupo en Seleccionar y en Lazo. Cambiar entre Seleccionar y Lazo conserva la selección. Menú contextual nuevo: cabecera, fila de alinear/repartir, Copiar, Duplicar, Pegar, frente/fondo, Bloquear/Desbloquear, Encuadrar (`fit(bounds)`), regla y Eliminar N; sin selección ofrece Seleccionar todo y Ver todo el lienzo. Cubierto en `tests/tools.test.cjs`.

**2026-12-14 · 1.8.3:** listas. Las celdas que no caben terminan en «…» (`fitText` en `render.js` mide con canvas y el texto completo va en `<title>`). El clic derecho sobre una lista muestra primero su sección: insertar fila debajo, insertar columna a la derecha y eliminar la fila o columna bajo el cursor (`menuList`), todo con deshacer. Revisado con ratón real: crear, Enter/Tab, doble clic en celda/título/cabecera, Enter con la lista seleccionada, zoom, redimensionar, mover con lazo y reabrir. Cubierto en `tests/tools.test.cjs`.

**2026-12-14 · 1.9.0:** barra superior y paneles. Guardar y «Guardar como…» quedan en un grupo discreto `.file-group` (archivo editable .nimbo). «Exportar» pasa a ser el botón principal `.export-btn` y solo produce imágenes: el diálogo ya no ofrece .nimbo, que duplicaba Guardar como, y añade elegir todo el lienzo o la selección y calidad 1×/2×/3× (`exportPlan`, `pngExport(bounds,scale,silent,only)`, límite de 32 Mpx). Los botones de panel son un círculo de 28 px junto al panel; con el panel oculto muestran una píldora con el icono del panel (lápiz o paleta) y un chevron (`panels.js`). Cubierto en `tests/tools.test.cjs`.

**2026-12-14 · 1.9.1:** notas y textos. La altura se ajusta al contenido en ambos sentidos (`neededHeight`/`hugsText`/`fitHeight`): los textos siempre se ajustan, y las notas, casillas y figuras vuelven a su mínimo de 140 si «abrazaban» el texto, pero conservan el tamaño puesto a mano. Al cambiar tipografía, tamaño o negrita también se ajustan. Un cuadro de texto que queda vacío al terminar se elimina (`finishText`; deshacer lo recupera). Los puntos de conexión se ocultan con el objeto a menos de 44 px en pantalla, para que no tapen el clic para escribir. Revisado con ratón real: Enter, líneas vacías, acentos, palabras largas, pegar, clic fuera y estilos; lo que ves al editar coincide con el resultado. Cubierto en `tests/tools.test.cjs`.

**2026-12-14 · 1.9.2:** barra pulida: los botones miden todos 36 px, «Guardar como» va sin puntos suspensivos, el grupo de archivo tiene forma clara y Exportar lleva texto blanco y contraste en oscuro. Rendimiento: las guías usan un índice ordenado (`guideIndex`, O(log n), mismo resultado que el algoritmo anterior en 2000 casos aleatorios) y la altura del texto se guarda en caché por objeto (`heightCache`, se invalida al cargar fuentes). Con 4000 casillas (6479 objetos), arrastrar quedó en 27/20 fotogramas >50 ms, igual que la versión anterior a 1.8 medida en el mismo momento (26/21); con guías sin índice eran 38. Con 300 y 1500 objetos todo va a p95 ≤ 22 ms. Errores: prueba de estrés aleatoria de 1700 pasos (5 semillas: crear, escribir, lazo, arrastrar, menús, deshacer/rehacer, reglas, tareas, zoom, reabrir y exportar) sin errores y con el tablero siempre válido. Se corrigió un caso límite: borrar un texto vacío preexistente al terminar de editarlo ahora deja su propio punto de deshacer. `tests/appearance.test.cjs` (trazo de lápiz sintetizado por CDP) falla de forma intermitente solo tras pruebas pesadas: 11 de 12 veces pasa en aislamiento.

**2026-12-14 · 1.9.3:** conectores y flechas. El codo usa `elbowRoute` (`model.js`): sale y entra perpendicular a cada lado con un tramo de 24 y elige, entre varias rutas candidatas, la más corta que no atraviese las casillas ni dé media vuelta (antes, de arriba a abajo cruzaba ambas casillas). Con lados «automáticos», la curva y el codo usan el lado que mira al otro extremo (`facingSide`); la recta sigue apuntando al centro. `connection()` devuelve ahora `points`, `mid` (punto medio real de la ruta) y `length`. Arrastrar desde o hasta el interior de una casilla crea lados automáticos, que siguen al objeto; cerca del borde se fija el lado. Soltar dentro de la casilla de origen ya no crea una conexión consigo misma. La etiqueta se edita en línea sobre la conexión (doble clic, Enter o Tab para terminar, deshacer en un paso), sin el diálogo anterior, donde Enter no guardaba. Se dibuja en el punto medio de la ruta, a la medida del texto, con «…» si no cabe en el tramo y el texto completo al pasar el ratón. La zona de clic de la línea mide 16 px en pantalla con cualquier zoom. Cubierto en `tests/connections.test.cjs` y `tests/model.test.mjs` (19).

**2026-12-14 · 1.10.0:** textos. Al hacer clic con la herramienta Texto (T), el cuadro nace pequeño (`autoW:true`) y su ancho sigue a la línea más larga mientras se escribe (`autoWidth` y `fitText` en `app.js`), hasta `AUTO_MAX_W`=480; a partir de ahí parte líneas y crece hacia abajo. Si se arrastra al crear, o se cambia el ancho a mano, el ancho queda fijo. Jerarquía: `TEXT_ROLES` (Título 40 en negrita, Subtítulo 28 en negrita, Cuerpo 20, Pie 15) en `model.js`; `o.role` es opcional en casillas, notas, textos y figuras. El tablero puede redefinir cada estilo en `board.textStyles` (opcional y validado; sigue siendo el formato 1). Al editarlo desde el panel (`editRoleStyle`) se actualizan todos los textos de ese estilo, con deshacer, porque el historial guarda `textStyles`. Un tamaño o una negrita propios quitan el estilo. Con la herramienta activa y sin selección, el estilo elegido se usa para lo siguiente que se cree. Corrección de la prueba de apariencia: el fallo «intermitente» del trazo de lápiz era una carrera de la propia prueba (elegía el lápiz antes de terminar de abrir el tablero, y abrirlo vuelve a Seleccionar); ahora espera a que se abra y pasa 4 de 4 bajo carga.

**2026-12-14 · 1.11.0:** estilo por párrafo. `#text-editor` pasa a ser un editor enriquecido (`contenteditable`, un `<div data-r>` por párrafo) para casillas, notas, textos y figuras; las celdas de lista, las tareas y las etiquetas usan `#cell-editor` (el textarea anterior). Modelo: `o.paras[i]` guarda el estilo de la línea i ('' = el del objeto); es opcional, lo validan `cleanParas` y `paragraphs` (`model.js`) y se mantiene el formato 1, porque `o.text` sigue siendo texto plano. Se dibuja con `parasHtml` (render), `measureText`/`autoWidth` y en la exportación PNG. Al escribir: si eliges un estilo con una selección que empieza o acaba a media línea, esa parte se separa en su propio párrafo; volver a pulsarlo lo quita. Enter tras un título sigue en cuerpo; al pegar se inserta texto plano; Ctrl+Z/Ctrl+Y funcionan dentro del editor con historial propio; el editor se normaliza tras cada cambio. Los botones de Jerarquía no quitan el foco al editor (`pointerdown`/`mousedown` con preventDefault). Se corrigió que pegar dentro del editor creara además un objeto suelto: el destino del evento quedaba fuera del DOM tras reescribir el editor; ahora se detiene la propagación y se comprueba `editing`. Las pruebas usan `#cell-editor` para celdas, tareas y etiquetas.

## Localizar la tarea sin historial

| Si necesitas… | Lee/toca primero |
| --- | --- |
| Gestos, Z, selección o herramientas | web/app.js; tests/navigation.check.cjs |
| Formato/anclajes y compatibilidad .nimbo | web/model.js; tests/model.test.mjs |
| Nota, texto, figuras, tinta o contraste | web/render.js, web/app.css; tests/appearance.test.cjs |
| Guardado/cierre/archivo externo | web/app.js save/saveChain, web/storage.js, native/Program.cs Atomic/SaveBoard/OnClosing |
| Ventana y contorno | web/chrome.js, web/app.css, native/Program.cs WndProc/ComposeCustomFrame |
| Tableta y presión | web/pen.js, gestos app.js, native/PenDevices.cs |
| Distribuir el EXE actual | scripts/package-portable.py, native/portable/Launcher.cs; tests/portable.test.cjs |

Mapa y comandos completos: [ARCHITECTURE](ARCHITECTURE.md). Producto: [PROJECT_CONTEXT](PROJECT_CONTEXT.md). Decisiones: [DECISIONS](DECISIONS.md). Estado: [PROGRESS](PROGRESS.md). Pendientes: [ROADMAP](ROADMAP.md).

## Archivos y cambios recientes

En la continuidad anterior se trabajó principalmente en web/app.js, navegación en tests/navigation.test.cjs y navigation.check.cjs, pruebas de native/portable, versionado de package.json/csproj y empaquetado/launcher. No hay commits ni diffs históricos disponibles para atribuir cada línea a una sesión. La comparación payload-fuente de 1.4.1 ayuda a comprobar el resultado, no la historia exacta. La entrega antigua 1.4.0 se retiró durante la limpieza aprobada.

En la preparación de migración se añadieron/actualizaron archivos documentales e ignore: AGENTS.md, CLAUDE.md, README.md, .gitignore y docs/*.md. La carpeta `qa/Auditoria-migracion-2026-10-08-9102a8dd/` es copia de prueba y evidencia no versionable conservada. Posteriormente se realizó la limpieza autorizada: se mantuvieron app/datos/fuentes y portable actual, se retiraron duplicados y se añadieron respaldo e inventarios locales. La documentación se actualizó para reflejarlo.

Todos estos cambios siguen sin commit porque Nimbo carece de repositorio Git. No es posible distinguir cambios anteriores no confirmados respecto de HEAD. No se inicializó Git ni se subió nada.

## Datos que debes preservar

- `Aplicacion/Datos/`, archivos externos recordados en ubicaciones.json y perfiles locales.
- `%LOCALAPPDATA%/NimboPortable/Datos/` para el portable de la cuenta Windows. Cambiar cuenta Codex no equivale a cambiar usuario Windows; otro usuario Windows tendrá otro LOCALAPPDATA.
- `.nimbo` y `.bak`, que pueden contener imágenes y datos personales.
- Portable 1.4.1 y checksum, ZIP de fuente histórica, .packages, motor fijo original en Herramientas, publicación QA 1.4.1 y metadata vigente.
- Respaldo de limpieza e inventarios bajo qa. El resto del QA antiguo, sus motores duplicados y entregas anteriores se retiraron con autorización; los archivos personales/perfiles/evidencia pequeña de esos destinos están en el respaldo.
- Si necesitas trasladar tableros, exporta/importa .nimbo; copiar el EXE por sí solo no los lleva.

## Primeros pasos concretos

1. Verifica que estás en Nimbo - Pizarra creativa, no Liria ni la carpeta padre con otras apps.
2. Lee las tres versiones (package/csproj/EXE) antes de abrir o probar.
3. Usa `node --test tests/model.test.mjs` y sintaxis; verifica el runtime Playwright local antes de navegación/UI. El uso de Edge fuera del sandbox fue necesario en la auditoría.
   Si ejecutas portable.test.cjs, configura NIMBO_PACKAGE_INFO con la metadata 1.4.1 conservada: el destino histórico por defecto 1.3.1 fue retirado. No recrees todas las copias antiguas para continuar el desarrollo.
4. Si cambias host/guardado, usa un build NUEVO aislado y --qa; tests nativos comparten puerto 9234 y pueden modificar portapapeles/capturas.
5. Retoma primero la prueba física Wacom si el usuario tiene el dispositivo disponible, o consulta el mantenimiento siguiente. La hoja de ruta no concede permiso para alterar instalaciones/publicar.
6. Si el usuario pide GitHub para Nimbo, solicita el remoto correcto y realiza auditoría previa. Nunca uses el remoto de Liria por proximidad.

## Incertidumbres históricas y técnicas

Se recuperaron requisitos del usuario, preferencias visuales, acople de conectores, menú/paneles, problema del marco, presentación de notas, Wacom, traslado a Windows 11, exclusión del instalador y ajuste final de Z. README, guía Wacom y fuente agregaron detalle.

No se dispone de todos los turnos originales, resultados completos de cada sesión, mensaje exacto del fallo de traslado, motivación completa del stack/nombre, datos de driver físico actuales, matrices de rendimiento ni commits. El soporte de presión simulado sí está probado; una prueba física completa no consta. No presentar estas ausencias como fallos confirmados ni inventar decisiones.

## Comprobación de orientación del traspaso

La revisión final parte de AGENTS/este archivo y comprueba enlaces locales, existencia de entradas/módulos/tests/artefactos, comandos de prueba ejecutables, ubicación de los datos, versión correcta y límites de validación. No se ejecutó un agente externo ni se afirma una revisión independiente; se comprobó que estas respuestas se recuperan de archivos y código sin usar el chat. El resultado verificable queda en [VALIDATION](VALIDATION.md).
