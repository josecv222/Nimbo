# Nimbo 1.12.0

**Dale espacio a tus ideas.** Pizarra creativa infinita y local para Windows: casillas, notas adhesivas con tareas, listas, conectores, escritura a mano con presión (Wacom), reglas, lazo, guías de alineación e imágenes. En español, sin cuentas, sin nube y sin conexión a internet: tus tableros se quedan en tu PC.

## Descargar e instalar

1. Descarga **Nimbo-Setup-1.12.0.exe** desde [Releases](https://github.com/josecv222/Nimbo/releases/latest).
2. Ábrelo y pulsa **Instalar** (o **Actualizar** si ya tienes Nimbo).
3. Nimbo se abre y queda en el menú Inicio y en el escritorio (también lo encuentran la búsqueda de Windows, Flow Launcher y PowerToys Run).

El instalador lleva dentro todo lo que Nimbo necesita, incluido .NET: no hay que instalar nada antes. No pide permisos de administrador: se instala en `%LOCALAPPDATA%\Programs\Nimbo` y guarda los tableros en `%LOCALAPPDATA%\NimboPortable\Datos`. Para actualizar, ejecuta el instalador nuevo: tus tableros se conservan. Se desinstala desde **Configuración → Aplicaciones**, y tus tableros siguen guardados.

**Requisitos:** Windows 10/11 de 64 bits y Microsoft Edge WebView2, que ya viene con Windows 11; si falta, el instalador lo avisa y abre la página oficial. El instalador no está firmado: si aparece «Windows protegió su PC», pulsa «Más información» → «Ejecutar de todas formas».

## Novedades

- **1.12 · Lápiz como ratón e instalador .exe:** el lápiz de la Wacom toca botones y arrastra herramientas (casilla, nota, texto…) directamente al lienzo; un toque con el pulso ya no mueve objetos por error; los colores del panel funcionan mientras escribes; el texto y las casillas crecen hasta un ancho proporcional a lo que ves del lienzo; un único instalador .exe que incluye .NET.
- **1.11 · Estilo por párrafo:** selecciona una parte del texto y pulsa Título, Subtítulo, Cuerpo o Pie: esa parte toma el estilo, y lo ves igual mientras escribes.
- **1.10 · Textos que crecen y jerarquía:** el cuadro de texto nace pequeño y se ensancha al escribir hasta un ancho prudente; estilos Título, Subtítulo, Cuerpo y Pie con tamaños editables por tablero.
- **1.9.3 · Conectores y flechas:** las líneas en codo rodean las casillas, la etiqueta se escribe directamente sobre la línea (doble clic) y se ajusta al texto, y conectar desde el interior elige solo el lado que mira al destino.
- **1.9.2 · Más pulido y rápido:** botones de la barra superior con la misma altura y Exportar legible en modo oscuro; guías de alineación más rápidas en tableros grandes.
- **1.9.1 · Notas y textos:** las cajas se ajustan al texto también al acortarlo, los cuadros de texto vacíos desaparecen solos y los objetos pequeños se pueden editar con poco zoom.
- **Barra superior renovada:** Guardar y «Guardar como» juntos para el archivo editable; **Exportar** como botón principal solo para imágenes.
- **Exportar imagen:** todo el lienzo o solo la selección, calidad 1×/2×/3× y tamaño final visible antes de exportar.
- **Listas:** textos largos con «…» y clic derecho para insertar o quitar filas y columnas.
- **Paneles:** botones nuevos para mostrar u ocultar herramientas y propiedades.

## Novedades de 1.8

- **Lazo (Q):** selecciona con un contorno libre; Mayús añade y Alt + arrastrar lo activa desde «Seleccionar».
- **Paleta del lápiz:** barra flotante con 12 colores, color propio, recientes y 4 grosores; teclas 1–9 y 0.
- **Tareas en notas adhesivas:** casillas, progreso, Enter para la siguiente y deshacer.
- **Reglas físicas (G):** apoya objetos en línea recta, traza recto con el lápiz, gira con imán a 15°/45°/90° y se guardan con el tablero.
- **Guías inteligentes:** líneas al alinear bordes y centros, como en Canva; Alt para mover libre. Alinear y repartir varios objetos.
- **Grupos (1.8.2):** marco «N objetos» que se arrastra desde cualquier punto; clic derecho para alinear, repartir, duplicar, ordenar, bloquear, encuadrar o eliminar el grupo.
- **Escritura:** doble clic, clic sobre lo seleccionado o Enter/F2 para escribir en casillas, notas, textos, figuras y listas.

## Desde el código fuente

`build.ps1` compila con .NET 10 SDK; `scripts/instalar.ps1` instala la versión compilada y `scripts/empaquetar-release.ps1` genera el ZIP de Releases. Documentación del proyecto:

| Documento | Contenido |
| --- | --- |
| [Contexto](docs/PROJECT_CONTEXT.md) | Producto, diseño, requisitos y alcance |
| [Arquitectura](docs/ARCHITECTURE.md) | Módulos, datos, runtimes, comandos y precauciones |
| [Decisiones](docs/DECISIONS.md) | Decisiones recuperadas y su evidencia |
| [Progreso](docs/PROGRESS.md) | Funciones, versiones reales y validaciones pendientes |
| [Hoja de ruta](docs/ROADMAP.md) | Requisitos pendientes frente a propuestas no aprobadas |
| [Traspaso](docs/HANDOFF.md) | Estado ejecutivo y primeros pasos sin acceso al chat |
| [Validación](docs/VALIDATION.md) | Pruebas de esta preparación y comprobación de orientación |
| [Limpieza](docs/CLEANUP.md) | Almacenamiento actual, respaldo y copias retiradas con autorización |

## Crear y organizar

- Casillas redondeadas, notas adhesivas y texto libre. Haz clic para crear o arrastra para definir el tamaño. Doble clic abre el texto; Enter crea un salto de línea y Ctrl+Enter termina la edición.
- Las casillas tienen esquinas suaves, sombra discreta y un pequeño detalle superior. Las notas adhesivas muestran papel, franja de adhesivo y una esquina doblada que se adapta al tamaño. El texto libre se escribe directamente sobre el lienzo, sin fondo. Estas diferencias se conservan en la exportación PNG.
- Rectángulos, elipses y rombos con texto, relleno y borde; líneas y flechas. Mayús mantiene proporciones en figuras y restringe las líneas a ángulos de 45°.
- Conexiones curvas o rectas entre casillas, figuras, texto e imágenes. Al seleccionar un objeto aparecen cuatro puntos de conexión: izquierda, derecha, arriba y abajo. Arrastra desde uno hasta el borde del destino; se une automáticamente y conserva el lado elegido al mover o redimensionar los objetos. También puedes elegir **Conectar**, pulsar el origen y después el destino.
- Selecciona una línea o flecha y arrastra cualquiera de sus extremos para unirlo a un objeto, cambiar el lado o dejarlo libre. Puedes anclarlo en el centro de un lateral o en otra posición a lo largo del borde. El panel permite elegir el lado de origen/destino, editar la etiqueta, activar la punta de flecha y alternar entre curva y recta. Las conexiones antiguas siguen funcionando.
- También puedes tomar directamente la punta de una flecha sin seleccionarla antes. Al acercarla a una casilla, imagen o cuadro de texto, aparecen los puntos de destino; el punto que reconoce se resalta y la punta se acopla al soltar. El centro de cada lado tiene una zona magnética de 28 píxeles en pantalla.
- Lápiz con ratón o tableta, grosor configurable y presión del lápiz. El borrador elimina trazos completos; el extremo borrador de un lápiz compatible también borra trazos.
- Imágenes PNG, JPG y WebP: Ctrl+V para pegar capturas, arrastrar archivos al lienzo o elegir **Insertar imagen**. Se incluyen en el archivo del tablero. Las imágenes grandes se ajustan a un máximo de 2400 píxeles por lado para controlar el tamaño del archivo; las muy pesadas se convierten a JPEG. Se admiten archivos de imagen de hasta 25 MB.
- Selección individual y múltiple, arrastre, cambio de tamaño, duplicado, copiar y pegar objetos, bloqueo, orden de capas y alineación izquierda o superior del conjunto. Las conexiones aparecen detrás de las casillas.
- Deshacer y rehacer hasta 40 pasos durante la sesión. El historial no se conserva al cerrar; los objetos y estilos sí.

Arrastra las esquinas de un objeto para redimensionarlo. Las casillas crecen en altura mientras escribes para mostrar el texto completo; **Ajustar al texto** permite reducir o ampliar su altura después de redimensionarlas. Las imágenes conservan sus proporciones salvo al mantener Mayús. Un objeto bloqueado puede seleccionarse para desbloquearlo, pero no puede moverse, editarse o eliminarse accidentalmente. La selección con arrastre incluye los objetos completamente contenidos en el rectángulo.

Selecciona una casilla, figura o imagen para personalizar su marco: color, grosor y dimensiones en el panel derecho. Las imágenes también admiten un borde de color o sin borde. Los colores y las conexiones se conservan al guardar y reabrir.

**Clic derecho** abre un menú pequeño con **Copiar**, **Pegar** y **Eliminar**. Si pulsas sobre un objeto, lo selecciona; una selección múltiple se conserva si pulsas sobre uno de sus elementos. Pegar coloca los objetos, el texto o una captura en el lugar donde abriste el menú. Copiar conserva el estilo de los objetos dentro de Nimbo. Eliminar respeta los bloqueos y se puede deshacer. Esc cierra el menú y las flechas del teclado recorren sus opciones.

## Apariencia

Nunito es la tipografía redondeada principal, incluida localmente con su licencia. También puedes utilizar Segoe UI, Arial, Georgia, Cambria, Consolas y Comic Sans MS; estas fuentes dependen de su instalación en Windows. El texto y las figuras se dibujan con el suavizado y la escala del motor de Windows/WebView2, sin convertir el lienzo en una captura fija.

La interfaz utiliza tamaños de letra mayores y admite el escalado por monitor de Windows para mejorar la legibilidad en pantallas con distinta densidad.

Temas de interfaz **Lavanda**, **Salvia** y **Arena**, cada uno con modo claro u oscuro. El pizarrón puede ser **blanco o negro** con puntos opcionales, independientemente del tema de la interfaz. El color **Contraste automático** adapta el texto, los trazos, el relleno y el borde de las casillas. Los colores personalizados se conservan al cambiar de fondo. F8 oculta la interfaz para trabajar con más espacio.

El texto automático de una casilla, nota o figura contrasta con el color real de su papel: una nota clara conserva texto oscuro aunque el pizarrón sea negro. Los colores de texto personalizados se respetan.

Las pequeñas flechas junto a la botonera izquierda y el panel derecho permiten ocultar cada panel por separado. Al ocultarlo, la flecha permanece disponible para recuperarlo. Nimbo recuerda esta preferencia al reabrir; F8 conserva la elección de los paneles al salir del modo concentración. **Ver todo** aprovecha el espacio que queda libre.

## Wacom

Nimbo implementa la entrada de lápiz de Windows Ink a través de Pointer Events: tipo de dispositivo, presión de 0 a 100 %, captura del puntero y muestras intermedias de movimiento. El grosor por presión puede desactivarse. El botón lateral que envíe clic derecho permite desplazar el lienzo y un extremo borrador que Windows identifique como tal borra trazos. Su funcionamiento depende de lo que envíen el controlador y el modelo de lápiz.

Abre **Configurar lápiz** para ver la tableta conectada y dibujar en la zona de prueba. Nimbo consulta los dispositivos USB presentes y reconoce **Wacom Intuos S CTL-4100 (056A:0374)**. Informa por separado de la presencia del dispositivo, la instalación del controlador Wacom y la señal del lápiz. **Actualizar detección** permite comprobar después de conectar o instalar; **Controlador oficial Wacom** abre la página del fabricante.

La prueba muestra si Windows entrega ratón o lápiz, el nivel y el rango de presión observado y el botón lateral. Solo indica presión variable cuando recibe valores distintos al dibujar. Elige una respuesta **Suave**, **Equilibrada** o **Firme** para ajustar el grosor sin cambiar la configuración global del controlador. El clic derecho del lápiz puede mover el lienzo, borrar trazos o abrir el menú. La asignación del botón depende de lo que envíe el controlador. Activa **Solo lápiz** si quieres evitar tinta con el ratón o las entradas que no se identifiquen como lápiz. El toque desplaza el lienzo y no dibuja.

Para comprobar una tableta física:

1. El modelo exacto de Wacom y el lápiz que utilizas.
2. La versión de Windows y del controlador Wacom instalado.
3. Confirmar que Windows Ink está activado para Nimbo en la configuración del controlador.
4. Comprobar en la zona de prueba que aparece **Lápiz detectado** y que la presión cambia al apretar.

No necesitas comprar un SDK ni crear una cuenta para esta implementación. El soporte Windows Ink está implementado y se comprobó con eventos de lápiz simulados en Chromium. Se detectó una **Intuos S CTL-4100 real** en Windows; en la comprobación inicial solo estaba presente el controlador HID genérico de Microsoft, sin el paquete Wacom instalado. **La presión y los botones físicos aún deben comprobarse después de instalar el controlador oficial y activar Windows Ink.** No se implementa la API WinTab clásica en esta versión.

Referencias: [Pointer Events](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events), [muestras intermedias](https://developer.mozilla.org/en-US/docs/Web/API/PointerEvent/getCoalescedEvents), [configuración de Windows Ink por aplicación de Wacom](https://support.wacom.com/hc/en-us/articles/28273470604183-Can-I-use-Windows-Ink-and-Wintab-applications-with-Wacom-Bridge).

## Guardado y recuperación

El autoguardado se realiza aproximadamente 800 ms después de editar. Mientras escribes, guarda sin cerrar el cuadro de texto. Ctrl+S guarda inmediatamente. Al volver a la biblioteca o cerrar normalmente la ventana, la aplicación espera a terminar el guardado. Si no puede guardar la copia local, mantiene la ventana abierta y muestra el error.

La biblioteca se almacena en **Aplicacion/Datos/tableros**. Cada `.nimbo` contiene texto, estilos, posiciones, imágenes, conexiones, trazos y la última vista del lienzo. Las escrituras usan un archivo temporal y reemplazo; se conserva la última copia previa como `.nimbo.bak`.

**Guardar como** permite elegir un archivo `.nimbo` fuera de la biblioteca. A partir de entonces, el autoguardado actualiza la copia local y ese archivo; la ubicación se recuerda al reabrir. Si la carpeta o el pendrive no están disponibles, Nimbo conserva la copia local y muestra **Copia local guardada · Reintentar archivo externo**. Recupera la ubicación y pulsa Guardar para actualizarla.

**Exportar → Tablero Nimbo** crea una copia puntual editable. **Abrir archivo** importa un `.nimbo` o `.bak` como un nuevo espacio; no reemplaza el tablero original. **Exportar → Imagen PNG** genera el mapa completo con su fondo. Los mapas muy grandes se reducen para mantenerse dentro de 32 megapíxeles y 12000 píxeles por lado.

El límite del archivo de tablero es de 100 MB y 10000 objetos. Un cierre forzado puede perder la última edición pendiente. Conserva **Datos** al mover o actualizar la aplicación; exporta un `.nimbo` como copia adicional de tus trabajos importantes. Eliminar un espacio desde la biblioteca pide confirmación y elimina su copia local y su respaldo reciente; conserva cualquier archivo externo.

La app es individual y local. Esta versión no incluye colaboración en línea, sincronización en la nube, reconocimiento de escritura, rotación de objetos ni exportación PDF.

## Atajos

| Acción | Atajo |
| --- | --- |
| Seleccionar / mover lienzo | V / H |
| Casilla / nota / texto | C / N / T |
| Lápiz / borrador | P / E |
| Rectángulo / elipse / rombo | R / O / D |
| Línea / flecha / conexión / imagen | L / A / K / I |
| Mover el pizarrón | Espacio + arrastrar; botón central; rueda |
| Desplazamiento horizontal | Mayús + rueda |
| Acercar o alejar | Ctrl + rueda; botones de zoom |
| Navegar con lápiz o mouse | Mantener Z + arrastrar: abajo aleja y arriba acerca; Espacio mueve el tablero |
| Ver todo el mapa | Inicio |
| Selección múltiple | Mayús + clic; arrastrar en un área vacía |
| Seleccionar todos | Ctrl+A |
| Copiar / cortar / pegar | Ctrl+C / Ctrl+X / Ctrl+V |
| Duplicar | Ctrl+D |
| Eliminar | Supr |
| Mover selección con precisión | Flechas; Mayús + flechas para 10 px |
| Guardar / elegir archivo | Ctrl+S / Ctrl+Mayús+S |
| Nuevo espacio / abrir archivo | Ctrl+N / Ctrl+O |
| Deshacer / rehacer | Ctrl+Z / Ctrl+Y; Ctrl+Mayús+Z |
| Terminar texto | Ctrl+Enter; Esc; clic fuera |
| Ocultar / mostrar herramientas | F8 |

## Código y compilación

`web` contiene la interfaz y el motor del lienzo, `native` la ventana Windows y el guardado, `assets` el icono original, `tests` las verificaciones y `scripts` las herramientas de entrega. No se utilizan servicios externos ni bibliotecas de terceros para el lienzo. Las fuentes se distribuyen localmente.

En este equipo:

```powershell
.\build.ps1
node --test tests/model.test.mjs
node tests/ui.test.cjs
node tests/connections.test.cjs
node tests/menus.test.cjs
node tests/appearance.test.cjs
node tests/native.test.cjs
.\scripts\crear-acceso.ps1
```

Para desarrollar en otro equipo se necesita .NET SDK 10 y Node.js. El build restaura Microsoft.Web.WebView2 con su versión fijada; no requiere npm para compilar la interfaz. Python y Pillow se usan solamente al regenerar el icono. Las pruebas de UI utilizan Playwright con Microsoft Edge y la ruta del runtime de desarrollo de este equipo. El modo `--qa` usa exclusivamente **Datos-pruebas**, **WebViewProfile-pruebas** y **Exportaciones-pruebas**; no abre la biblioteca personal.

El paquete para compartir excluye datos personales y perfiles. Nunito usa SIL OFL 1.1; el código y el icono propios usan MIT. Ver `THIRD-PARTY-NOTICES.txt`.

## Verificación

Se verificaron: validación e importación de archivos; conexiones al mover casillas; borrado de conexiones huérfanas; duplicado e historial; tipografía y colores; tinta con presión simulada; borrador; imágenes; cambio de tema; exportación PNG; biblioteca y reapertura; funcionamiento de la interfaz en varios tamaños de ventana.

También se ejecutó el **WebView2 real de Windows** con datos separados: autoguardado mientras el cuadro de texto permanece abierto, archivos locales y respaldo, guardado externo, simulación de una carpeta desconectada y recuperación, portapapeles nativo, exportación PNG, cierre y reapertura con las preferencias y la ubicación externa conservadas. Las capturas de verificación están en `qa`.

En la versión 1.1 se verificaron los cuatro lados de conexión, puntos a lo largo del borde, extremos libres, cambio de destino, redimensionado de marcos, bordes de imágenes, deshacer/rehacer y reapertura. También se probaron los botones integrados de ventana, minimizar/maximizar/restaurar, cerrar con guardado pendiente y la distribución en ventanas pequeñas.

En la versión 1.2 se comprobaron el menú contextual, copiar y pegar manteniendo el formato, capturas del portapapeles real de Windows, bloqueo, eliminar/deshacer, navegación por teclado, paneles independientes y persistentes, y arrastre directo de puntas con acople magnético. La prueba nativa incluye ciclos de minimizar/restaurar en tamaño normal y maximizado, recomposición del marco y captura del color de sus cuatro bordes.

En la versión 1.3 se comprobó la combinación interfaz clara/pizarrón negro después de restaurar: los bordes laterales e inferior son píxeles del lienzo y solo la cabecera mantiene el color claro. Se verificaron notas con doblez, contraste automático sobre papel claro, edición, exportación PNG y reapertura. La detección nativa reconoció la CTL-4100 conectada; las curvas de presión y la prueba de señal se validaron con eventos simulados, conservando esta distinción frente a la prueba física pendiente.
