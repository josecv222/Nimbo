# Auditoría de código, errores y brecha frente a Miro

Fecha: **2026-10-10**. Alcance: lectura completa de `web/*.js` y `native/Program.cs`, `node --test tests/model.test.mjs` (9/9), `node --check` de los módulos web y mediciones en navegador sobre una copia servida desde `web/` con IndexedDB aislada (sin datos del usuario). **No se modificó código.** No se ejecutaron tests nativos/UI ni se probó la Wacom física.

## Mediciones (navegador, modo web)

| Escenario | Resultado |
| --- | --- |
| Abrir tablero 500 casillas + 499 conexiones | 48 ms |
| Abrir tablero 2000 casillas + 1999 conexiones | 350 ms |
| Arrastrar una casilla con 4000 objetos (solo JS por movimiento) | ~9 ms mediana, 10 ms máx. |
| Insertar foto JPEG de 826 KB (3000×2000) | Se guarda como **PNG base64 de 8,5 MB** (×7,7) |
| Un solo giro de rueda (desplazar) | Incrementa `dirty` y dispara guardado completo del tablero 1 s después |

## Errores y riesgos (por prioridad)

### Alta
1. **Fotos infladas al insertarlas** (`insertImages`, app.js): todo se re-codifica a PNG y solo cae a JPEG si supera 12 M caracteres. Una foto normal ocupa ~8 MB; con ~11 fotos se alcanza el límite de 100 MB por tablero y el tablero deja de abrirse/guardarse. Propuesta: conservar JPEG/WebP para fotos (PNG solo si hay transparencia o es captura pequeña).
2. **Mover o hacer zoom guarda todo el tablero** (`saveView`): cada pan/zoom reescribe el `.nimbo` completo, su `.bak` y la copia externa. Con imágenes son decenas de MB por desplazamiento. Propuesta: guardar la cámara con retardo largo o aparte, sin marcar “Cambios pendientes”.
3. **El `.bak` no protege de errores del usuario**: se sobrescribe en cada autoguardado (~800 ms), así que solo contiene el estado de hace un instante. Eliminar un espacio borra `.nimbo` y `.bak` sin papelera.
4. **Tableros invisibles**: `ListBoards` omite en silencio cualquier archivo que no pueda leer (corrupto, >100 MB, título no textual). El usuario lo percibirá como pérdida de datos.

### Media
5. **Etiquetas de conexión truncadas**: el diálogo permite 100 caracteres, pero `render.js` dibuja solo 26 en una caja fija de 140 px.
6. **Sin zoom con dos dedos en pantalla táctil**: el primer dedo inicia pan y el segundo se ignora (`if(gesture)return`).
7. **`ProcessFailed` muestra “cierra Nimbo” ante cualquier fallo de proceso**, incluido el reinicio inocuo de la GPU; no distingue `ProcessFailedKind` ni recarga.
8. **Preferencias dañadas bloquean la biblioteca**: si `preferencias.json` tiene `dark` no booleano, `GetValue<bool>()` lanza en `Init` y no se carga ningún tablero.
9. **Ctrl+Z durante un arrastre** deshace mientras el gesto sigue aplicando sus orígenes; el resultado queda mezclado.

### Baja
10. Rueda/zoom cierran el editor de texto (`finishText` en `zoom` y en desplazamiento).
11. Redimensionar un texto no recalcula su alto; el contenido puede quedar oculto hasta usar «Ajustar al texto».
12. `ListBoards` analiza completo cada tablero (con imágenes) cada vez que se vuelve al inicio; con bibliotecas grandes será lento. Conviene un índice/caché de vistas previas.

## Optimizaciones de render
- `connection()` usa `items.find` por conexión y `syncScene` recorre y clona todos los objetos en cada fotograma sucio: O(n·c). Un `Map` de id→objeto y re-sincronizar solo los ids afectados (y sus conexiones) reduce el coste en tableros grandes.
- `validate` comprueba conexiones con `items.some` dentro del bucle (O(c·n)).
- No hay *culling* de objetos fuera de pantalla; con miles de `foreignObject` el coste de pintura será mayor que el de JS medido.

## Brecha funcional frente a Miro (no implementar sin aprobación)
Atajos de flujo: escribir al seleccionar/Enter para editar, doble clic en vacío para crear, crear casilla conectada con un clic desde un punto (mapa mental rápido), Tab/Enter para hijos/hermanos.
Organización: marcos/secciones, grupos, guías inteligentes y ajuste a cuadrícula, alinear centro/derecha/abajo y distribuir, redimensionar varios objetos, bloqueo por grupo.
Contenido: texto enriquecido (cursiva, subrayado, listas, enlaces), tablas, listas de tareas, emojis/sellos, plantillas (kanban, línea de tiempo, mapa mental, retro).
Navegación: minimapa, búsqueda dentro del tablero (Ctrl+F), modo presentación por marcos, enlaces entre tableros.
Exportación: SVG/PDF (PDF hoy está fuera de alcance por decisión documentada).
Colaboración/nube siguen fuera de alcance por decisión del producto.

## Correcciones aplicadas (2026-10-10, autorizadas por el usuario)

Solo se tocó `web/app.js` (respaldo previo en `qa/Respaldo-correccion-2026-10-10/app.js`). Formato `.nimbo` sin cambios.

- **Error 1 · imágenes**: nueva `imageSource`. JPEG/WebP se conservan (sin re-codificar si no hace falta reducirlas, ≤8 MB); PNG opaco grande (>3 M caracteres) pasa a JPEG 0,92 solo si ocupa menos de la mitad; PNG con transparencia se mantiene y, si supera 12 M, pasa a WebP (antes caía a JPEG y perdía la transparencia).
  Medido: JPEG 826 KB → 434 KB guardado (antes 8,5 MB PNG); JPEG 221 KB → idéntico; PNG opaco 5,2 MB → JPEG 637 KB; PNG con alfa → PNG.
- **Error 2 · guardado al mover**: `saveView` solo marca `viewDirty`; la cámara se escribe con el siguiente guardado de contenido, al volver al inicio, al cambiar de tablero o al cerrar (`pendingSave`). Un fallo de guardado vuelve a marcar la vista. El cierre sigue bloqueado si el guardado local falla.
  Medido: rueda y Ctrl+rueda ya no cambian `dirty` ni guardan; al salir y reabrir se conserva la cámara.

Validación: `node --check web/app.js`, 9/9 tests de modelo, `tests/navigation.test.cjs` OK (incluye cámara guardada), prueba manual en navegador aislado. No ejecutados: ui/menus/native (sobrescriben capturas de `qa/` y usan portapapeles) ni compilación del EXE; los cambios aún no están en el portable 1.4.1 ni en la instalación 1.3.0.

### Error 3 · versiones y papelera (2026-10-10, autorizado)

Archivos: `native/Program.cs`, `web/app.js`, `web/storage.js`, `web/index.html`, `web/app.css`. Respaldos previos en `qa/Respaldo-correccion-2026-10-10/`.

- **Versiones**: `SnapshotVersion` copia el archivo guardado anterior a `Datos/versiones/<id>/AAAAMMDD-HHMMSS.nimbo` antes del primer guardado de cada sesión y luego como máximo cada 10 minutos; conserva 20 por tablero y hasta 500 MB. Un fallo al versionar nunca bloquea el guardado. Un tablero nuevo no crea versión inmediata. El `.bak` sigue igual.
- **Abrir versión**: botón ↶ en cada tarjeta de la biblioteca → «Abrir copia» la abre como **espacio nuevo** (no sobrescribe). `loadVersion` solo acepta nombres `\d{8}-\d{6}.nimbo`.
- **Papelera**: eliminar mueve el `.nimbo` a `Datos/papelera/` (el `.bak` se borra); botón «Papelera · n» en el inicio para restaurar o eliminar definitivamente (doble confirmación). Se purga a los 30 días junto con sus versiones.
- «Guardar como» ya no permite elegir cualquier carpeta dentro de `Datos` (antes solo bloqueaba `tableros`).
- Modo navegador: sin papelera ni versiones (`listTrash`/`listVersions` devuelven vacío) y borrar sigue siendo definitivo, avisado en el diálogo.

Validación: compilación `qa/Compilacion-error3` (`build.ps1`, sin tocar `Aplicacion/` ni Entregas), prueba nativa `--qa` `qa/Compilacion-error3/prueba-error3.cjs` OK (versión por sesión, rechazo de ruta inválida, abrir copia, papelera, restaurar, eliminar definitivamente y borrado de versiones), capturas revisadas, 9/9 modelo, navegación OK. No ejecutados: `ui/menus/native/appearance` (sobrescriben capturas de `qa/` y usan el portapapeles). El portable 1.4.1 y la instalación 1.3.0 **no** incluyen estos cambios.

### Error 4 · espacios dañados visibles (2026-10-10, autorizado)

Archivos: `native/Program.cs`, `web/app.js`, `web/app.css`. Respaldos `*.antes-error4` en `qa/Respaldo-correccion-2026-10-10/`.

- `ListBoards` ya no omite archivos: los ilegibles, truncados o >100 MB aparecen como tarjeta «No se puede abrir» con el motivo, el título rescatado de los primeros 8 KB (o «Espacio sin nombre») y, si su `.bak` es válido, el botón **Recuperar copia**, que la abre como espacio nuevo (`recoverBackup`) sin tocar el archivo dañado. Siguen disponibles versiones ↶ y eliminar → papelera.
- Títulos o fechas no textuales ya no ocultan el tablero (`StringOf`; antes `GetValue<string>` lanzaba).
- La identidad es el nombre del archivo (GUID en formato D): si el id interno no coincide, `LoadBoard` lo repara. Archivos `.nimbo` con otros nombres no se listan.
- La papelera también lista archivos dañados (antes quedaban invisibles en ella).

Validación: compilación `qa/Compilacion-error4`; `qa/Compilacion-error4/prueba-error4.cjs` OK con 5 tableros de prueba (sano, truncado con `.bak`, título numérico, id cambiado, basura) más un archivo ajeno; regresión `prueba-error3.cjs` OK sobre este build; 9/9 modelo; navegación OK; captura `qa/Compilacion-error4/biblioteca-danada.png` revisada. No ejecutados: ui/menus/native/appearance. Sin entrega nueva.

## Versión 1.5.0 (2026-10-10, solicitada por el usuario)

`package.json` y `native/Nimbo.csproj` → 1.5.0. Entregables:
- `Entregas/Nimbo-Portable-1.5.0-Sin-instalador-Wacom.exe` (359245312 bytes) y su `.sha256`; metadata `qa/Paquete-portable-1.5.0-Sin-instalador-Wacom/informacion.json`.
- Publicación self-contained `qa/Aplicacion-portable-1.5.0/` y compilación de pruebas `qa/Compilacion-1.5.0/` (FileVersion 1.5.0.0).

Pruebas: modelo 9/9; ui, connections, appearance, navigation y menus OK (en copia aislada para no sobrescribir capturas de `qa/`); native OK con `NIMBO_TEST_APP=qa/Compilacion-1.5.0` (el primer intento falló una vez al pegar desde el menú contextual; un diagnóstico mostró que el menú abre correctamente y el reintento completo pasó: probable pérdida de foco de la ventana QA invisible); portable OK desde la raíz (desde una ruta temporal larga el lanzador falla por MAX_PATH, limitación del entorno de prueba); pruebas de errores 3 y 4 OK sobre 1.5.0. `portable.test.cjs` solo ejecuta su chequeo de navegación para 1.4.x; la navegación se validó aparte.

Efectos: menus/native usaron el portapapeles real. Durante el diagnóstico se ejecutó `taskkill /IM Nimbo.exe`, que cierra cualquier Nimbo abierto. Quedan artefactos de prueba del portable en `qa/` (`Portable verificado 1791607011082` 1,6 GB, `Archivo enviado a otra PC` 343 MB, `Runtime portable verificado`); no se borraron sin autorización. No se modificó `Aplicacion/`, `Nimbo.lnk` ni `Nimbo - Última versión.lnk`, ni `%LOCALAPPDATA%/NimboPortable`.

## Interfaz, fondo del lienzo y suavizado (2026-10-10, solicitado por el usuario; aún no empaquetado)

Archivos: `web/app.css` (bloque «1.5 · Botonera…» al final), `web/app.js`, `web/model.js`, `tests/model.test.mjs`. Respaldo previo: `qa/Respaldo-interfaz-2026-10-10/`.

- **Botonera con color por grupo** (`data-group` 0–4: navegación=acento, ideas=ámbar, dibujo=rosa, figuras=azul, conectar/imagen=verde; variantes oscuras). Herramienta activa con relleno del color del grupo, sombra y animación `tool-pop`; tooltip con borde de color; dock con degradado suave.
- **Pulsaciones animadas** (`:active` scale con curva elástica) en botones, iconos, muestras de color, segmentados, ventana y menú contextual; tarjetas de biblioteca se elevan al pasar. `prefers-reduced-motion` desactiva animaciones.
- **Botón lateral cuadrado**: variables `--dock-x/--dock-y/--dock-pad/--tool-h` e `--insp-*`; los dos botones de ocultar quedan a 6 px del panel y a la altura de la primera herramienta en todos los tamaños (antes estaba 1 px pegado y 2 px desalineado, y no seguía los media queries).
- **Fondo del lienzo** por tablero: Liso / Puntos / Cuadrícula / Líneas y tamaño Fina 16 · Media 24 · Amplia 40 (`board.pattern`, `board.gridSize`; `grid:false` = liso). Formato sigue en `version:1`: valores ausentes o inválidos → puntos 24; versiones antiguas ignoran los campos. Entra en deshacer/rehacer. Las líneas mantienen 1 px en pantalla con cualquier zoom. No se exporta al PNG (igual que antes).
- **Suavizado del trazo** (`prefs.smoothing`: natural/suave/muy-suave, en el inspector del lápiz y en Configurar lápiz). `stabilize()` promedia solo x/y del trazo terminado con pesos triangulares; **presión y extremos intactos**; «Natural» (predeterminado) devuelve los mismos puntos → comportamiento Wacom idéntico a 1.5.0. No altera trazos ya guardados ni los manejadores de puntero; `pen.js`/`PenDevices.cs` sin cambios.

Validación: modelo 11/11 (2 pruebas nuevas); ui, connections, appearance (presión, curva, botón lateral), navigation y menus OK en copia aislada; lápiz simulado por CDP (`pointerType:'pen'`, presión 0,2–0,8): temblor 456 → 50 → 3 con presión conservada; capturas a 1440×900, 1280×720 y oscuro revisadas; compilación `qa/Compilacion-interfaz` con pruebas de errores 3 y 4 OK. `native.test.cjs` no se pudo completar: falla en pasos de portapapeles/menú contextual también con la compilación 1.5.0 que antes pasaba (ventana QA invisible pierde foco y el portapapeles real estaba en uso); se detuvo para no interferir con el usuario. Pendiente repetirla con el equipo libre y la prueba física Wacom.

## Versión 1.6.0 y modo desarrollo (2026-10-10, solicitado por el usuario)

- **Portable 1.6.0**: `Entregas/Nimbo-Portable-1.6.0-Sin-instalador-Wacom.exe` (359247360 bytes, SHA256 D1A71273…4679) con la interfaz nueva (botonera, animaciones, fondos, suavizado). `tests/portable.test.cjs` OK. Se conserva el 1.5.0. **No** incluye listas ni estilos de conexión (hechos después).
- **Modo desarrollo** (`--dev` en `native/Program.cs`): sirve `web/` del proyecto en vivo, F5 recarga sin caché, DevTools, datos `Datos-desarrollo`. Host en `qa/Desarrollo/`, acceso `Nimbo - Desarrollo.lnk`. Guía: [DESARROLLO](DESARROLLO.md).

## Lista y conexiones estilo Miro (2026-10-10, en desarrollo; sin empaquetar)

Archivos: `web/model.js`, `web/render.js`, `web/app.js`, `web/icons.js`, `web/app.css`, `tests/model.test.mjs`, nuevo `tests/lists.test.cjs`, `package.json` (script `test:lists`).

- **Lista** (`type:'list'`, herramienta B, grupo «ideas»): título, encabezados (hasta 12 columnas) y filas (hasta 500) con casilla de verificación opcional o numeración. Doble clic edita título/encabezado/celda; Enter baja (crea fila al final), Tab/Mayús+Tab recorren; clic en casilla, «+ Añadir fila» y «+» de columna; inspector con ±fila/±columna. Alto derivado de las filas (`listHeight`). Filas inmutables (`updateList`) por el historial compartido. Render SVG con recorte por celda; PNG rasteriza el texto (`listImage`). Conectable por los cuatro lados como notas/casillas/texto.
- **Conexiones**: `routing` straight/curve/elbow (en codo ortogonal en Z o L según los lados), `dash` solid/dashed/dotted, `startArrow`; `curve` se mantiene sincronizado por compatibilidad. Barra flotante sobre la conexión seleccionada (tipo, trazo, grosor ±, puntas, 7 colores, eliminar) con atributos `data-edge-prop`; mismas opciones en el inspector.
- Compatibilidad: formato sigue en `version:1`; tableros antiguos se leen igual (routing deducido de curve). Versiones anteriores de Nimbo **no** abrirán tableros que contengan listas (tipo desconocido).

Validación: modelo 12/12; ui, connections, appearance, navigation, menus y lists OK. Durante la integración fallaron ui/connections/appearance por dos causas propias (selector de color duplicado en la barra y campos de estilo ausentes en conectores nuevos); se corrigió el código, no las pruebas. `native.test.cjs` pendiente con el equipo libre. Wacom: `pen.js`, `PenDevices.cs` y manejadores de puntero del lápiz sin cambios.

## Limpieza de artefactos de prueba (2026-10-10, pedida por el usuario)

Borrados de `qa/` tras comprobar que ningún proceso los usaba y que solo contenían datos generados por `tests/portable.test.cjs`: `Portable verificado 1791607011082` (1,6 GB, 888 archivos), `Portable verificado 1791608478257` (1,6 GB, 897), `Archivo enviado a otra PC` (343 MB, 1) y `Runtime portable verificado` (640 KB, 4). `qa/` pasó de 4,6 a 1,2 GB. Se conservan portables y publicaciones 1.4.1/1.5.0/1.6.0, metadata, respaldos, `qa/Desarrollo` y las compilaciones de prueba `Compilacion-*` (~51 MB, con los scripts `prueba-error3/4.cjs`). Cada nueva ejecución de `portable.test.cjs` vuelve a crear ~2 GB que conviene borrar después.

## Listas más sencillas y limpieza de compilaciones de prueba (2026-10-10, pedido por el usuario)

- Borradas `qa/Compilacion-1.5.0`, `-error3`, `-error4`, `-interfaz` (~51 MB). Sus pruebas se conservan como `tests/native-versions.test.cjs` y `tests/native-damaged.test.cjs` (reciben la carpeta de un `Nimbo.exe` compilado).
- Lista: con la lista seleccionada, **un clic** (sin arrastrar) en título/encabezado/celda empieza a escribir; arrastrar sigue moviéndola. Botones visibles con resaltado: «+ Añadir fila», «+» de columna en el encabezado y «×» por fila al pasar el ratón (canal derecho `LIST.gutter`). Panel con **nombre de la lista** y **nombre de cada columna** (× para quitarla), «+ Columna» y «+ Fila», arriba del todo; un paso de deshacer por campo y el panel no se reconstruye mientras se escribe.
- **Esc / Ctrl+Enter** al escribir ahora mantienen seleccionado el objeto (antes lo deseleccionaban), para todos los tipos con texto.
- Diagnóstico registrado: un fallo intermitente de la prueba era que el primer clic llegaba antes del primer dibujado (caía en el fondo); se corrigió la prueba esperando al nodo. Un cambio provisional en `lostpointercapture` se revirtió por no ser la causa.

Validación: modelo 12/12; ui, connections, appearance, navigation, menus OK; `tests/lists.test.cjs` ampliado (clic para escribir, +fila, +columna, × fila, nombres desde el panel, quitar columna, deshacer) OK de forma repetida.

## La X no cerraba la versión de desarrollo (2026-10-10)

Síntoma (usuario): la X no cerraba «Nimbo · desarrollo». No se reprodujo en una copia limpia (inicio, tablero, editando una lista, tras recargar, modo concentración: todos cierran). Causa raíz probable confirmada en el código: `OnClosing` ejecutaba `window.Nimbo.prepareClose()` con `ExecuteScriptAsync`, que **no lanza** si la página falla; si Nimbo no estaba cargado (p. ej. recarga con archivos a medio editar) la confirmación nunca llegaba, `closing` quedaba en `true` y todas las X siguientes se ignoraban. Reproducido con el ejecutable anterior (página sin `window.Nimbo` → no cierra).

Corrección en `native/Program.cs`: el script comprueba que exista `Nimbo.prepareClose`; si no, cierra directamente (no hay estado sin guardar alcanzable). Si la página no confirma en 12 s, o se pulsa la X otra vez tras 4 s, pregunta «¿Quieres cerrar de todos modos?». El cierre normal (guardar y cerrar; fallo de guardado bloquea con aviso) no cambia. Validado en `qa/Desarrollo-diagnostico` (tablero, editando y sin app → cierra). Instalado en `qa/Desarrollo` tras cerrar el usuario su instancia; carpeta de diagnóstico eliminada.
