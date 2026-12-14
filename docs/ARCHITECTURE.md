# Arquitectura y desarrollo

Auditoría del **2026-10-08**, basada en los archivos actuales. No se recompiló ni se actualizó la aplicación durante este traspaso.

## Componentes y entradas

```text
assets/                   iconos propios
web/                      fuente de la interfaz y del pizarrón
  index.html              DOM, estilos y carga del módulo app.js
  app.js                  estado, gestos, edición, biblioteca, guardado y PNG
  model.js                formato, validación y geometría pura
  render.js               SVG, colores, nota doblada, tinta y exportación interna
  storage.js              bridge nativo o IndexedDB en modo navegador
  chrome.js               controles Windows y grips independientes de resize
  panels.js               paneles laterales y preferencias
  pen.js                  curvas de presión, señal y diálogo de tableta
  icons.js                 iconos de controles
  app.css                 diseño, temas, app-region y tamaños
  fonts/                  Nunito.ttf y licencia OFL
native/
  Nimbo.csproj             WinExe .NET 10; SDK WebView2 fijado
  Program.cs               Main -> BoardWindow, WebView, archivos, cierre y marco
  PenDevices.cs            USB mediante SetupAPI; versión de driver en registro
  portable/Launcher.cs     EXE contenedor; extracción y apertura de Nimbo
  portable/app.manifest    plantilla para el launcher
scripts/                  icono, acceso directo y distintas entregas
tests/                    modelo, UI, conexiones, menús, apariencia, zoom y Windows
Aplicacion/               instalación local compilada, puede incluir datos
Entregas/                 ZIP pequeños de fuente histórica y portable actual
Herramientas/              único motor fijo original, términos y guías
qa/                       publicación portable actual, metadata, evidencia y respaldo
```

**No hay `src/`, bundler, React, Electron ni paquetes npm de producción.** `web/` debe versionarse. `package.json` define versión 1.4.1, ES modules y comandos de tests; no declara dependencias. El frontend usa DOM, SVG, Canvas auxiliar, Pointer Events y APIs de almacenamiento web.

El host es C# WinForms `net10.0-windows`, x64, High DPI PerMonitorV2. Único PackageReference: **Microsoft.Web.WebView2 1.0.3856.49**. El build normal es single-file **framework-dependent**; los recursos web permanecen separados. El launcher usa el compilador .NET Framework de Windows, no el proyecto .NET 10. El csproj excluye `portable/**/*.cs`.

## Flujo del tablero y render

`index.html` carga `app.js`, que inicializa biblioteca, preferencias, herramientas y bridge. Cada tablero contiene:

```text
format = "nimbo"; version = 1; id; title; modifiedAt;
background; grid; camera {x,y,z}; items [...]
```

Los objetos tienen ID, tipo, caja, texto/estilo y datos específicos. Tinta/línea/flecha: puntos [x,y,presión], baseW/baseH. Imagen: data URL PNG/JPEG/WebP. Conector: from/to, lados, offsets y, si un extremo está libre, start/end. La versión de formato 1 no se debe cambiar solo al incrementar la app.

`model.validate` sanitiza tipos, dimensiones, colores, fuentes, imágenes y conexiones. El host valida estructura general, ID y tamaño antes de escribir; no hace toda la validación de estilo del frontend. `model.connection` calcula los puntos desde las cajas actuales, por eso los enlaces siguen a los objetos.

La cámara transforma el grupo SVG `#world`. `app.js` agenda render con requestAnimationFrame y actualiza nodos por ID/firma. La tinta cachea contornos en WeakMap usando la identidad de puntos. El historial conserva hasta 40 estados de objetos/fondo/rejilla; comparte cargas terminadas inmutables para evitar copiar repetidamente imágenes y tinta. No se conserva entre sesiones.

PNG usa SVG interno y convierte temporalmente los textos foreignObject a imágenes Canvas para evitar limitaciones de lectura de SVG en Chromium. No existe una exportación SVG pública.

## Bridge y persistencia

Frontend -> `chrome.webview.postMessage({id, command, args})` -> `BoardWindow.Receive` -> respuesta `{id, result, error}`. `storage.js` correlaciona solicitudes con timeout de 120 segundos. Comandos principales: init/listBoards/loadBoard/saveBoard/savePreferences/saveAs/import/export/deleteBoard; window/windowInfo/resizeWindow; penDevices/wacomDriver; clipboardRead/clipboardWrite; closeReady/closeFailed. Solo en QA: qaInfo/qaResize/qaCaptureFrame.

La app sirve archivos mediante el host virtual **https://nimbo.local/**. No es un servidor de internet. Se restringen navegación a ese origen, nuevas ventanas y permisos; DevTools/CDP se habilitan en `--qa`.

- Instalación normal: junto al EXE, `Datos/tableros/<id>.nimbo`, `preferencias.json`, `ubicaciones.json`, `WebViewProfile/`.
- Portátil con `portable.marker`: producción usa `%LOCALAPPDATA%/NimboPortable/Datos` y `WebViewProfile`, independientes de la carpeta versionada del motor.
- QA: `Datos-pruebas`, `WebViewProfile-pruebas`, `Exportaciones-pruebas` junto al EXE probado; no usa la biblioteca portable normal.
- Navegador sin host: IndexedDB `nimbo-local`, store boards, y preferencias en localStorage. Guardar como descarga una copia, sin vincular autoguardado externo.

Autoguardado tras unos 800 ms: commitText sin cerrar textarea -> snapshot -> cola JS saveChain -> bridge -> SemaphoreSlim del host -> temporal único y reemplazo atómico con respaldo `.bak`. Primero se escribe local, después la ubicación externa si existe. Fallo externo devuelve externalError manteniendo la copia local. El cierre normal espera saveChain; fallo local cancela cierre. Cierre forzado no garantiza la última edición pendiente.

Importar crea un ID nuevo; no sobrescribe el tablero original. Borrar desde biblioteca conserva el archivo externo. Exportar `.nimbo` es una copia puntual; Guardar como vincula una ubicación externa.

## Windows y lápiz

El marco personalizado se recompone al cambiar estado/activación y mensajes DWM. Conserva estilos nativos de resize/sombra, pero elimina el área de título separada; Padding.Empty y WebView Dock.Fill evitan contorno blanco. `chrome.js` crea ocho grips delgados, sin una capa no-drag de pantalla completa. Es importante no trasladar a Nimbo correcciones de otro proyecto sin revisar su implementación.

La presión y muestras coalescidas llegan por Pointer Events. `pen.js` transforma la curva; el gesto principal vive en `app.js`. Touch desplaza; Solo lápiz filtra entradas; el botón lateral depende de buttons/driver. `PenDevices` consulta USB VID 056A, reconoce PID 0374 como CTL-4100 y lee registro de instalación de Wacom. El dato 4096 viene del mapa del modelo, no de una medición de la sesión. No hay integración WinTab.

## Límites y rendimiento

Zoom 0.1..4 (10–400 %). Archivo nativo hasta 100 MB; hasta 10000 objetos; texto por objeto hasta 100000 caracteres; trazo hasta 100000 puntos. Imágenes de entrada hasta 25 MB, escaladas a 2400 píxeles por lado; validación de src hasta 16000000 caracteres base64. PNG máximo 32 megapíxeles y 12000 píxeles por lado. Estos son límites, no benchmarks. No se midió una garantía de fluidez con 10000 objetos.

## Entrega portable actual

`scripts/package-portable.py --without-wacom` empaqueta una publicación self-contained de `qa/Aplicacion-portable-<Version>/`, el motor fijo **WebView2 154.0.4258.62 x64**, licencias y el launcher en un EXE. Espera licencias de runtimes **.NET/WindowsDesktop 10.0.10** dentro de `.packages/`; no debe asumirse que cualquier SDK recién instalado genera exactamente esos prerrequisitos.

El launcher valida SHA256 del payload, extrae bajo `Aplicacion-<version>-<hash12>`, verifica presencia/tamaño por contenido.txt y deja .listo. Serializa preparación con mutex. Una extracción incompleta se conserva como .anterior-<guid>, no se borra. Prepara permisos RX de AppContainer únicamente para el motor extraído. No reinstala Wacom en la variante actual. Mantiene datos normales en la raíz estable.

La plantilla app.manifest conserva 1.3.1.0; el empaquetador lo reemplaza por la versión actual. No es la versión final del EXE. El motor fijo se actualiza con una nueva entrega; no se actualiza solo como el Runtime Evergreen.

La [limpieza autorizada](CLEANUP.md) retiró copias antiguas, instaladores y el CAB ya descomprimido. Se conserva el motor fijo original, .packages, publicación self-contained 1.4.1 y metadata. El payload contenido.zip se regenera al empaquetar. Usar **--without-wacom**: el instalador Wacom ya no está en Herramientas; el controlador instalado y el soporte de lápiz se conservan. Los scripts históricos de paquete completo requieren volver a obtener sus instaladores. Se retiraron native/bin y native/obj; build.ps1 restaura automáticamente si faltan los assets de obj. Esa reconstrucción no se repitió en la limpieza.

## Comandos y precauciones

Requisitos actuales observados: Node **24.19.0**, .NET SDK **10.0.302**, Edge instalado y Python del runtime local. Python 3.11+ permite hashlib.file_digest; Pillow solo se necesita al regenerar iconos. No se ejecutó npm install.

```powershell
node --test tests/model.test.mjs
node --check web/app.js
node tests/navigation.test.cjs
```

Las pruebas UI usan Playwright de una **ruta absoluta externa** escrita en la primera línea de los tests .cjs. No figura en package.json. Con otra cuenta Codex, verifica esa ruta y el runtime disponible antes de cambiar dependencias. Browser tests inician un HTTP loopback en puerto aleatorio y usan Edge headless. La validación de esta auditoría necesitó ejecutar el navegador fuera del sandbox.

UI general/conexiones/apariencia escriben capturas en qa con nombres históricos. Para conservarlas se ejecutaron sobre una copia nueva de web/assets/tests/package.json: [VALIDATION](VALIDATION.md). Menús y nativo también usan el portapapeles real: revisarlos antes.

```powershell
# Ejemplo de futura compilación; elegir una carpeta NUEVA.
.\build.ps1 -Output 'qa/Compilacion-nueva'
# UI: guardar evidencias aisladas antes de usar estos comandos en la raíz.
node tests/ui.test.cjs
node tests/connections.test.cjs
node tests/appearance.test.cjs
node tests/menus.test.cjs
# Nativo: configurar carpeta con binario compatible y ejecutar de uno en uno.
$env:NIMBO_TEST_APP = 'ruta-absoluta-de-la-app-de-prueba'
node tests/native.test.cjs
# Portable: la metadata por defecto apunta a 1.3.1, carpeta retirada; indicar la vigente.
$env:NIMBO_PACKAGE_INFO = (Resolve-Path 'qa/Paquete-portable-1.4.1-Sin-instalador-Wacom/informacion.json').Path
node tests/portable.test.cjs
```

El nativo usa CDP **127.0.0.1:9234** y arranca `--qa`. NIMBO_TEST_EXE permite cambiar también el EXE, por ejemplo a un launcher. Los portables usan NIMBO_PORTABLE_TEST_ROOT en QA. No ejecutar dos pruebas nativas/portables a la vez: comparten puerto.

Para generar portable hay que publicar primero self-contained en la ruta que espera el script; después usar Python y --without-wacom. Ese proceso escribe qa y Entregas y puede sobrescribir una versión existente: no se ejecutó en este traspaso. `package-release.py`, `package-complete.py` y `verify-complete.py` están orientados a entregas **1.3**; son herramientas históricas, no “generar última versión” automáticamente. Consultar cada script antes de usarlo.

No se ha verificado una reconstrucción limpia desde cero sin .packages, Herramientas y runtime externo de Playwright. La cuenta de Codex no es una dependencia de producción, pero sí puede cambiar la disponibilidad de esas herramientas de desarrollo.
