# Estado y progreso real

Auditoría: **2026-10-08**. No se cambió código funcional. Revisión de código y rendimiento del **2026-10-10**: [AUDITORIA-2026-10-10](AUDITORIA-2026-10-10.md) con correcciones de imágenes, guardado de vista, versiones, papelera y espacios dañados visibles (compilado solo en `qa/Compilacion-error4`). Pruebas actuales en [VALIDATION](VALIDATION.md); tareas siguientes en [ROADMAP](ROADMAP.md).

## Qué versión existe realmente

| Componente | Estado comprobado |
| --- | --- |
| package.json / native/Nimbo.csproj | 1.5.0 (desde 2026-10-10) |
| Fuente web/ | Incluye Z vertical; los 13 recursos web coinciden byte a byte con el payload 1.4.1. |
| Portable actual | Entregas/Nimbo-Portable-1.5.0-Sin-instalador-Wacom.exe, 359245312 bytes, SHA256 en .sha256, payload 9AA10BC337DB…, motor 154.0.4258.62; `tests/portable.test.cjs` OK. El anterior 1.4.1 (359245824 bytes) se conserva. |
| Aplicacion/Nimbo.exe | FileVersion **1.3.0.0**, framework-dependent. app.js y pen.js difieren del código actual. |
| Nimbo.lnk | Apunta a Aplicacion/Nimbo.exe; por tanto NO abre el portable 1.4.1. |
| QA de publicación portable | qa/Aplicacion-portable-1.5.0/Nimbo.exe (self-contained, runtimes 10.0.10); se conserva qa/Aplicacion-portable-1.4.1. |
| Git | No existe repositorio Git en esta carpeta ni en su ancestro usado como workspace; no hay commits ni remoto Nimbo que consultar. |

La diferencia de versiones locales es un riesgo de probar la app equivocada, no una razón para reemplazarla automáticamente. La instalación y sus datos se conservaron.

## Funcionalidades implementadas

- Biblioteca local, espacios vacíos/ejemplo, búsqueda, importación como copia nueva.
- Casillas, notas con doblez y texto libre diferenciados; formas, imágenes embebidas y tinta.
- Tipografías/estilos, marcos, contraste automático, temas y lienzo blanco/negro independiente.
- Mouse y Pointer Events de lápiz, presión, curvas y diagnóstico; touch para pan.
- Conectores entre objetos con cuatro puertos y offsets, puntas recolocables, imán/destino resaltado; line/arrow puede convertirse a connector al anclar.
- Selección múltiple, movimiento/resize, bloqueo, capas/alineación, historial de sesión y duplicado.
- Menú copiar/pegar/eliminar; paneles ocultables y F8.
- Navegación por Espacio/rueda/botones y Z vertical temporal sin modificar objetos.
- Autoguardado, Guardar como externo, recuperación ante destino inaccesible, respaldo y cierre protegido.
- Exportación editable .nimbo e imagen PNG.
- Chrome integrado, resize, recomposición tras restore y tratamiento del marco blanco.
- Portable EXE único con .NET y WebView2 fijo, sin instalador Wacom en la última variante; cache de motor versionada y biblioteca estable.

Implementado no significa probado ahora en todo hardware. UI/conexiones/apariencia/PNG/presión simulada/navegación/modelo pasaron hoy. Menús/portapapeles, cierre/restore DWM y arranque portable real tienen pruebas anteriores/documentación y código existentes, pero no se repitieron en esta auditoría.

## Historial recuperable, sin commits

- 1.0: base de pizarrón, guardado, temas y herramientas.
- 1.1: ventana integrada, marcos y conexiones laterales editables.
- 1.2: menú contextual, paneles independientes y acople directo/magnético de puntas.
- 1.3: persistencia del marco sin margen blanco, personalidad de notas/casillas/texto y detección/diagnóstico Wacom.
- 1.3.1: EXE único para traslado, con variante sin instalador Wacom.
- 1.4.0: entrega de navegación con Z; su EXE se retiró en la limpieza autorizada, manteniendo la historia documentada.
- 1.4.1: ajuste final aprobado a zoom según movimiento vertical; portable correspondiente generado.
- 1.5.0 (2026-10-10): correcciones de la auditoría 1–4 (imágenes, vista, versiones/papelera, espacios dañados); portable generado.

Cronología inferida de README, mensajes y artefactos; no reconstruye todos los diffs ni sustituye un historial Git.

## Parcial o no validado

- **Wacom física:** CTL-4100 reconocida históricamente y mapeada en código; presión variable, botón lateral/extremo borrador y Z en una sesión real siguen sin evidencia disponible. No se verificó hoy el driver instalado ni la conexión actual.
- **Windows 10/11 en otras máquinas:** entrega preparada para x64; el usuario confirmó apertura en otra PC Windows 11. No existe una matriz de hardware/Windows completa.
- **Rendimiento:** hay render incremental, WeakMap y snapshots ligeros, pero no benchmark con el límite de 10000 objetos/imágenes grandes/tinta prolongada.
- **Reproducibilidad:** Playwright y Python apuntan a runtimes locales, el empaquetado espera motores y licencias descargados y .NET 10.0.10. No se probó un checkout limpio sin estos recursos.
- **Mantenimiento del motor:** 154.0.4258.62 es la versión incluida observada, no una afirmación de que sea la versión más reciente o recomendada hoy.
- **GitHub:** no se ha conectado Nimbo ni se aprobó un remoto. No copiar el remoto de Liria.

## Problemas y límites conocidos

El marco blanco fue un problema repetidamente reportado y se trató en 1.2/1.3; tests nativos existentes verifican sus colores. No hay un reporte posterior disponible que demuestre que persista en el portable actual. El fallo de traslado del ZIP antiguo tampoco tiene mensaje exacto disponible; no afirmar que fuese un error específico de Windows.

Esta auditoría detectó problemas operativos concretos: acceso directo a una versión anterior; scripts de entregas históricos con nombres 1.3 fijos; metadata por defecto del test portable en 1.3.1; dependencias de pruebas fuera del proyecto. El primer intento de Edge dentro del sandbox falló por permisos y pasó al ejecutarse fuera: es un problema del entorno de prueba, no un defecto demostrado de Nimbo.

Un cierre forzado puede perder edición pendiente; el historial no persiste; el borrador elimina trazos completos. Son comportamientos documentados actuales, no funcionalidades terminadas de sincronización u OCR.

## Cambios de esta preparación

Se añadieron AGENTS.md, CLAUDE.md y docs de contexto, arquitectura, decisiones, progreso, roadmap, handoff y validación; se integró un índice/advertencia de versiones en README y se ampliaron exclusiones de .gitignore. No se compiló, cambió código, instaló drivers ni publicó.

No puede emitirse “working tree limpio” o “sin cambios respecto a HEAD” porque no existe Git. Los documentos nuevos y los cambios de README/.gitignore permanecen **sin commit**; diferencias previas frente a una revisión histórica son desconocidas.

## Limpieza de almacenamiento completada

Tras la confirmación «hazlo» del 2026-10-08, se eliminaron 43 destinos de QA, entregas e instaladores anteriores y salidas bin/obj. La carpeta pasó de **16,46 a 1,54 GiB**, liberando **14,92 GiB netos**. Se conservan fuente, app/datos locales, portable vigente, publicación self-contained 1.4.1, metadata actual, un motor fijo original y .packages. [CLEANUP](CLEANUP.md) detalla el inventario.

Respaldo ZIP de 18,48 MiB con 3343 archivos de datos/perfiles/evidencia verificados por CRC/SHA256. Los 1726 archivos conservados mantuvieron su hash tras borrar, incluidos aplicación, biblioteca y portable. Los 9 tests de modelo pasaron después de limpiar. Las actualizaciones documentales posteriores son deliberadas. No se recompiló, probó Wacom física, publicó ni cambió Git. La metadata por defecto 1.3.1 del test portable ahora apunta a una carpeta eliminada: usar explícitamente la 1.4.1 como indica ARCHITECTURE.
