# Nimbo: instrucciones para agentes

Última auditoría: **2026-10-08**. Este archivo aplica a Nimbo y sus subcarpetas, no a las otras aplicaciones del directorio padre. Sirve para Codex y otros agentes; Claude Code tiene un punto de entrada en [CLAUDE.md](CLAUDE.md).

## Antes de trabajar

1. Lee [HANDOFF](docs/HANDOFF.md), [PROGRESS](docs/PROGRESS.md) y [ARCHITECTURE](docs/ARCHITECTURE.md).
2. Para diseño y alcance, consulta [PROJECT_CONTEXT](docs/PROJECT_CONTEXT.md) y [DECISIONS](docs/DECISIONS.md). Para próximos pasos, [ROADMAP](docs/ROADMAP.md).
3. Comprueba archivos, versiones y Git de nuevo. La auditoría encontró **sin Git**, código y portátil **1.5.0** (2026-10-10; el portable 1.4.1 se conserva), pero `Aplicacion/Nimbo.exe` y el acceso directo local en **1.3.0**.
4. No asumas acceso a conversaciones anteriores. Indica si una afirmación proviene del código, de una prueba actual o de documentación histórica. Los resultados de esta preparación están en [VALIDATION](docs/VALIDATION.md). La limpieza posterior autorizada y sus respaldos se detallan en [CLEANUP](docs/CLEANUP.md); no busques las entregas antiguas retiradas como si siguieran presentes.

## Producto y límites

Nimbo es un pizarrón infinito individual, local y en español para Windows x64. Prioriza escritura, organización visual, imágenes y lápiz Wacom mediante Windows Ink. Mantén la estética suave, Nunito, controles cuidados, temas coherentes y lienzo blanco/negro independiente de la interfaz. Habla con el usuario de forma cálida y natural; los emojis discretos son bienvenidos. Evita explicaciones técnicas dentro del producto si no ayudan a usarlo.

No añadas nube, cuentas, colaboración, OCR, WinTab, PDF ni funciones de la hoja de ruta sin aprobación del usuario. No cambies stack, estructura o dependencias por iniciativa propia. La tarea de migración es documental: no exige recompilar, actualizar la instalación ni publicar.

## Conservación y seguridad

- Trabaja en esta misma carpeta. No reinicialices, limpies, restablezcas ni reemplaces trabajos existentes por iniciativa propia. Una limpieza solicitada requiere inventario concreto y preservar los datos antes de retirar copias.
- Conserva `Datos`, tableros `.nimbo`, respaldos `.bak`, preferencias, ubicaciones externas y perfiles. Una copia del EXE no sustituye una copia de la biblioteca.
- En modo portátil, los datos normales están en `%LOCALAPPDATA%/NimboPortable/Datos`; en la instalación local, junto al ejecutable.
- Usa `--qa` para pruebas nativas y carpetas nuevas aisladas para builds y capturas. No abras datos personales como fixtures.
- Los tests de menús/nativos pueden cambiar el portapapeles. Los de entrega crean o reemplazan archivos. Revisa efectos antes de ejecutarlos y pide autorización si pueden afectar trabajo importante.
- No ejecutes instaladores, reinicies Windows ni cambies configuraciones del controlador como parte de una validación automática.
- Respeta [.gitignore](.gitignore). No publiques datos, perfiles, cachés, binarios de motores/instaladores, archivos de entorno ni secretos.
- **No hay un remoto Nimbo confirmado.** El repositorio `josecv222/Lira` pertenece a Liria. No lo uses para Nimbo. Inicializar Git, configurar remoto, commit y push requieren una tarea autorizada; futuros pushes solamente cuando el usuario los pida.
- Ante conflicto, autenticación fallida o posible pérdida/sobrescritura, detente antes de esa operación y explica la situación. Evita borrados recursivos, `git reset --hard`, `git clean` y push forzado.

## Convenciones e invariantes técnicas

- JavaScript ES modules en `web/`; C# WinForms en `native/`; pruebas Node `.mjs` y Playwright `.cjs`. No hay bundler ni dependencia npm de producción.
- Conserva el estilo existente; algunos módulos son compactos. No reformatees masivamente como parte de una corrección.
- `web/` es **código fuente**, no una carpeta generada que deba ignorarse.
- Mantén el formato JSON `format: "nimbo", version: 1`. Es una versión de documento, distinta de la versión 1.5.0 de la app. Añadir campos debe conservar compatibilidad y validación.
- Escapa texto antes de insertarlo en SVG/HTML. Las imágenes admitidas son PNG/JPEG/WebP embebidos; no habilites recursos externos, navegación remota o permisos web sin evaluación.
- Conectores: conserva cuatro lados, offsets 0..1, referencias por ID y extremos libres. Mover/redimensionar objetos debe actualizar los enlaces. Borrar un nodo no debe dejar enlaces huérfanos.
- Los datos pesados terminados, como imágenes y puntos de tinta, se comparten en snapshots/historial. No los modifiques en sitio: afecta historial y caché de render. El historial tiene 40 pasos y no se persiste.
- **Z + arrastrar abajo aleja, arriba acerca; horizontal no mueve ni cambia el zoom.** Espacio desplaza. No interceptes Z en texto, Ctrl+Z ni Ctrl+Mayús+Z.
- El autoguardado no debe cerrar el editor de texto; los guardados se serializan. Un fallo externo conserva la copia local. Un fallo de guardado local bloquea el cierre normal.
- Evita reintroducir un margen nativo blanco al minimizar/restaurar. El WebView cubre el cliente; los grips de resize solo excluyen sus bordes del arrastre.
- Detectar USB o mostrar 4096 niveles en el modelo no prueba presión física. Nunca equipares un evento de lápiz simulado con una prueba Wacom real.
- Las fuentes del launcher `native/portable/` se compilan por separado: están excluidas del proyecto .NET 10.

## Comprobaciones por tipo de cambio

Desde la raíz de Nimbo:

```powershell
node --test tests/model.test.mjs
node --check web/app.js
node tests/navigation.test.cjs
```

Modelo/conexiones: además `tests/connections.test.cjs`. Interfaz/render/tinta: `tests/ui.test.cjs`, `tests/appearance.test.cjs`. Menú/paneles: `tests/menus.test.cjs`. Listas/estilos de conexión: `tests/lists.test.cjs`. Para iterar sin empaquetar usa el modo desarrollo: [DESARROLLO](docs/DESARROLLO.md). Guardado/ventana: `tests/native.test.cjs` con una app de prueba aislada. Portable: `tests/portable.test.cjs` con `NIMBO_PACKAGE_INFO` de la versión correcta.

**Lee ARCHITECTURE antes de los tests UI/nativos:** Playwright se importa desde una ruta local externa a este proyecto; algunas pruebas sobrescriben capturas de `qa/`. No instales dependencias ni modifiques tests automáticamente para resolver la migración de cuenta.

Compilación solo cuando la tarea lo requiera: `.\build.ps1 -Output 'qa/Compilacion-nueva'`, con un destino que no contenga datos existentes. Empaquetado portable: `python scripts/package-portable.py --without-wacom`, después de preparar sus prerrequisitos; puede sobrescribir una entrega con la misma versión.

Al terminar una tarea, actualiza progreso y handoff con archivos tocados, pruebas reales, límites, pendientes y estado Git. No declares completo lo que no pudiste verificar.
