# Decisiones recuperadas

Fecha de consolidación: **2026-10-08**. “Código” significa observado hoy; “historial” significa mensajes disponibles o continuidad resumida; “documentación anterior” significa README/guía Wacom, no una prueba repetida ahora. No hay historial Git en esta carpeta.

| Decisión | Evidencia y motivo recuperable | Qué preservar |
| --- | --- | --- |
| Uso individual y local, sin cuenta | Código del host/storage y README. Producto usable sin servicios externos. | Biblioteca y formato editable antes que dependencia de servidor. |
| WinForms + WebView2 + JS/SVG | Código. Combina integración de archivos/ventana Windows con interfaz vectorial web. La explicación de selección inicial es una inferencia arquitectónica, no un acta histórica. | No sustituir stack por Electron/React sin una tarea aprobada. |
| Windows Ink/Pointer Events, sin WinTab | Código y README. Integra presión/dispositivo/captura sin SDK Wacom específico. | Diagnóstico real y distinción USB vs señal de presión. |
| Nunito local, interfaz legible y suave | Solicitud explícita y archivos de fuente/estilos. | Licencia OFL, fuentes del sistema como alternativas; no CDN obligatorio. |
| Tema de UI independiente del lienzo | Solicitud explícita y código. Lienzo blanco/negro con contraste. | Colores personalizados y contraste contra el papel del objeto. |
| Casilla, nota y texto con personalidad propia | Solicitud y render.js. Las tres no debían verse iguales; nota con doblez. | Consistencia en edición y exportación PNG. |
| Conexión en cuatro laterales y offsets | Solicitud de puntos tipo Canva y modelo actual. El enlace debe seguir al objeto y reconocer destino al mover una punta. | Datos antiguos, extremos libres, anclajes al mover/resize. |
| Chrome integrado y sin contorno blanco | Varias solicitudes, host DWM y grips independientes. | Cliente completo, restore normal/maximizado, color del lienzo en bordes. |
| Menú contextual y paneles independientes | Solicitud explícita y implementación/pruebas existentes. | Copiar/pegar/eliminar, bloqueos y recuperar paneles después de F8. |
| Guardado local + archivo externo opcional | Código y README; la copia local protege ante desconexión. | Colas, atomicidad, backup y cierre que espere el guardado. |
| EXE único para otra PC | Historial: el ZIP anterior resultó difícil de abrir en Windows 11, con un aviso aproximado sobre archivo/disco. El mensaje exacto y causa no están disponibles. | Launcher autónomo, motor fijo, integridad y datos persistentes al actualizar. |
| Omitir instalador Wacom | Petición explícita: otra PC ya tenía drivers y el tamaño era excesivo. | Usar --without-wacom; no eliminar la compatibilidad de lápiz. |
| Z solo hace zoom vertical | Última petición explícita: abajo aleja, arriba acerca; Espacio ya desplaza. Código y prueba actual. | No añadir pan horizontal/diagonal a Z. |
| Cachés e historial con cargas inmutables | Código y comentarios. Reduce copias de imágenes/puntos y renders repetidos. | No mutar arrays compartidos ni romper deshacer/rehacer. |

## Alternativas realmente descartadas o desplazadas

- Añadir desplazamiento a Z se retiró por el usuario.
- Incluir el instalador Wacom en la entrega actual se rechazó por el usuario. Su paquete anterior se retiró después, durante la limpieza autorizada.
- La distribución por ZIP con componentes separados fue desplazada por EXE único para facilitar el traslado. Las entregas anteriores se retiraron en la limpieza autorizada; se conservan ZIP pequeños de código fuente histórico.
- WinTab está fuera de la implementación actual según README; no consta una comparación técnica completa con Windows Ink.
- No se conservan debates verificables sobre frameworks alternativos, origen del nombre, algoritmo de cada herramienta o elección exacta del número de versión. No inventarlos.

## Evaluar antes de revertir

Cambiar formato/IDs o ubicación de datos puede perder continuidad. Cambiar la raíz portable versionada por la raíz de biblioteca estable evita que una actualización “olvide” los tableros. El motor fijo requiere mantenimiento de versiones y aporta tamaño: el EXE actual mide 359245824 bytes (~342.6 MiB), principalmente por runtimes. La entrega final conserva compatibilidad de presión usando drivers del equipo destino.

No elimines copias por iniciativa propia: algunas contienen datos y evidencias. El usuario autorizó el plan de [CLEANUP](CLEANUP.md) el 2026-10-08; se verificó respaldo de datos/perfiles antes de retirar duplicados e instaladores. El código y el funcionamiento se conservaron. No trasplantes cambios de Liria a Nimbo por compartir tecnología; la capa de resize no es igual y su repositorio GitHub es otro proyecto.
