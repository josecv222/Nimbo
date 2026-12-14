# Validación de la preparación

Fecha: **2026-10-08**, zona de referencia America/Santiago. Se auditó Nimbo; no Liria. No se recompiló, ejecutó instalador, modificó código funcional, migró biblioteca, inicializó Git ni publicó.

## Comprobaciones ejecutadas

| Comprobación | Resultado y alcance |
| --- | --- |
| Inventario y Git | Carpeta Nimbo existente; git status/log/remote informaron que no es repositorio. Sin HEAD, commits ni upstream comprobables. |
| Versiones | package/csproj 1.4.1; EXE portable y publicación QA 1.4.1.0; EXE de Aplicacion 1.3.0.0; acceso directo apunta a este último. |
| Modelo original | `node --test tests/model.test.mjs`: **9/9 aprobadas**, formato, presión matemática, anclajes, extremos libres y validación. |
| Sintaxis | `node --check`: **17** JS/MJS/CJS; parser PowerShell: **3** scripts; Python ast.parse: **5** scripts. No se generó bytecode ni se ejecutaron los scripts de entrega. |
| Navegación original | `node tests/navigation.test.cjs`: aprobada en Edge headless, Z vertical, horizontal sin pan, siete herramientas, ancla/selección, límites, cancelación/foco, Espacio, botón simulado, Ctrl+Z/texto y cámara persistida. |
| UI en copia aislada | `tests/ui.test.cjs`: aprobada, creación/edición, tinta, temas, imágenes, PNG, biblioteca y tamaños. |
| Conexiones en copia aislada | `tests/connections.test.cjs`: aprobada, lados/offsets, marcos, resize, extremos, cancelar, historial y reapertura. |
| Apariencia en copia aislada | `tests/appearance.test.cjs`: aprobada, nota doblada, casilla/texto, contraste, PNG, señal y curva de presión **simuladas**, botón lateral simulado. |
| Portable, lectura estática | SHA256 del EXE coincide con sidecar. ZIP local coincide con metadata y bytes del payload embebido en el EXE. CRC correcto; **282 archivos**; **13 recursos web** idénticos a web/; EXE interior coincide con publicación QA 1.4.1. Sin instalador Wacom ni biblioteca/perfiles de usuario dentro del payload. |

El primer intento de iniciar Edge dentro del sandbox falló por permisos del entorno. La misma prueba de navegación pasó fuera del sandbox, con perfil temporal. Se cerró la ejecución fallida; no se cambió la app para resolverlo.

## Evidencia y preservación

Las pruebas que escriben capturas se ejecutaron desde una copia nueva de web/assets/tests/package.json en `qa/Auditoria-migracion-2026-10-08-9102a8dd/`. Sus resultados están en la subcarpeta qa de esa copia. No se sobrescribieron las capturas históricas de la raíz qa. La navegación usó un contexto de navegador temporal, sin acceso a Datos.

Se tomaron hashes previos de **45 archivos**: código web/nativo/portable, scripts, tests, recursos, configuración de build/paquetes, licencias, EXE local y acceso directo. La comparación final confirma que todos permanecen sin modificaciones. Las exclusiones y la documentación son los únicos cambios persistentes de autoría en la raíz/fuentes; la copia QA nueva es evidencia, no una implementación alternativa.

La entrega auditada mide **359245824 bytes** (~342.6 MiB). Sus hashes de integridad, que no son credenciales ni firmas de editor:

```text
EXE SHA256:
7554AADCD51D796FED10311BA3B4B6A2BD0DEE3752755E9B561FB55D64100959
Payload ZIP SHA256:
2BC31AFEA11FF980E75CF65DFAC7067746547A998DE4D80F08B4417352C92F75
```

## Lo que no se volvió a ejecutar

Prueba física Wacom, instalación/versión de driver actual, arranque nativo/portable completo, controles DWM/restore en vivo y tests de menús/portapapeles no se repitieron. Los tests correspondientes existen y la documentación anterior describe sus resultados. El test portable provoca una avería deliberada en su motor de QA y lo repara; no se ejecutó durante este traspaso. Tampoco se usó verify-complete.py, que extrae una entrega histórica sobre una ruta prefijada.

No se midieron rendimiento de tableros máximos, matriz de otras PCs, reconstrucción limpia desde cero ni vigencia de versiones externas. La lectura estática del portable prueba integridad y correspondencia del código, no una nueva prueba funcional de arranque en otro equipo.

## Seguridad y .gitignore

Se conservaron las reglas anteriores y se añadieron exclusiones para QA, aplicaciones compiladas, motores/instaladores, cachés, bibliotecas, perfiles, archivos externos sensibles y credenciales. web/, assets/, native/, scripts/, tests/, docs/, AGENTS, CLAUDE, README y licencias permanecen aptos para versionarse; los ejecutables y objetos de compilación dentro de esas rutas se excluyen.

Las reglas se comprobaron en un repositorio Git temporal ajeno a Nimbo: **22 rutas excluidas y 14 rutas de fuentes/docs permitidas**, sin inicializar esta carpeta. El sandbox impidió inicialmente escribir metadata Git temporal; la comprobación pasó fuera del sandbox y con argumentos directos para evitar diferencias CRLF en stdin de PowerShell. La documentación final se escaneó para patrones de claves privadas, tokens GitHub/AWS/Google/servicios, JWT, credenciales en URL y valores secretos asignados: **sin hallazgos**. No se copiaron configuraciones de autenticación ni datos personales a docs. El escaneo por patrones no reemplaza una auditoría de todos los archivos que se vaya a subir en una futura tarea GitHub.

## Prueba de orientación sin el chat

Se revisó el recorrido **AGENTS -> HANDOFF -> ARCHITECTURE/PROGRESS** y se comprobaron enlaces Markdown, existencia de módulos/comandos referenciados y estos puntos de orientación:

| Pregunta del agente entrante | Dónde obtiene una respuesta verificable |
| --- | --- |
| ¿Qué producto es y qué no debo añadir? | PROJECT_CONTEXT y AGENTS; límites contrastables en código/README. |
| ¿Dónde comienza la app? | ARCHITECTURE: Program.Main/BoardWindow y web/index.html -> app.js. |
| ¿Dónde viven los datos? | ARCHITECTURE/HANDOFF y constructor nativo/portable.marker. |
| ¿Qué versión voy a abrir? | PROGRESS y HANDOFF: fuente/portable 1.4.1 frente a acceso directo 1.3.0. |
| ¿Dónde corrijo gestos, conexiones o guardado? | Tabla de módulos en HANDOFF y flujo de ARCHITECTURE. |
| ¿Cómo valido sin alterar la biblioteca? | AGENTS/ARCHITECTURE: modelo/sintaxis, copias QA nuevas, --qa y variables de tests. |
| ¿Qué falta confirmar? | PROGRESS/ROADMAP: Wacom física, reproducción limpia, rendimiento y otro equipo. |
| ¿Puedo publicar al remoto existente? | HANDOFF/AGENTS: Nimbo no tiene Git; Lira es otro proyecto; requiere autorización específica. |
| ¿Qué es histórico frente a probado ahora? | DECISIONS, PROGRESS y tablas de este informe. |

La verificación final cubrió **10 documentos**, **35 enlaces locales** y **23 rutas de entradas, módulos y pruebas**: todos presentes, sin enlaces rotos, sin caracteres de sustitución de codificación y sin hallazgos de secretos. Los **45 archivos originales protegidos** coinciden con sus hashes previos.

No se afirma haber lanzado un agente independiente. La comprobación verifica que un agente sin conversación dispone del recorrido y de respuestas documentadas compatibles con el código. Debe revalidar estado y herramientas al comenzar; una cuenta nueva no garantiza conservar autenticaciones o runtimes externos.

## Validación posterior a limpieza autorizada

Después de esta preparación, el usuario confirmó el plan de [CLEANUP](CLEANUP.md). Se retiraron 43 destinos, se preservaron en ZIP 3343 archivos de datos/perfiles/evidencia y se verificaron CRC y SHA256 antes y después de borrar. Los 1726 archivos conservados mantuvieron sus hashes tras eliminar, incluyendo app/biblioteca, fuentes, dependencias y portable. El checksum del EXE actual sigue siendo el indicado arriba. Los 13 recursos web de la publicación portable corresponden al código fuente y todos los prerrequisitos del empaquetado sin Wacom permanecen presentes. Modelo: **9/9 aprobado** después de limpiar.

El payload ZIP local citado en la lectura estática anterior se eliminó por duplicar el integrado en el EXE; la validación anterior sigue siendo evidencia histórica. No se repitieron build, arranque gráfico ni Wacom física. Los documentos de cierre se actualizaron deliberadamente después de comprobar los hashes, y los binarios de compilación/obj fueron retirados. Evidencia local: qa/Limpieza-2026-10-08-inventario.json y qa/Limpieza-2026-10-08-validacion.json, excluidos por .gitignore. La carpeta final mide aproximadamente 1,54 GiB.
