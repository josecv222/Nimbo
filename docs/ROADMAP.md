# Próximos pasos

Estado al **2026-10-08**. Este archivo distingue trabajo aprobado, validación pendiente y propuestas. No autoriza implementación ni publicación por sí mismo.

## Requisitos confirmados pendientes de validación

| Prioridad sugerida | Acción | Criterio de cierre |
| --- | --- | --- |
| P0 | Preservar continuidad al cambiar cuenta Codex. | Nuevo agente puede localizar entradas, versiones/datos, restricciones y pruebas leyendo AGENTS/HANDOFF; preparación documental completada en esta auditoría. |
| P1 | Comprobar físicamente la Wacom CTL-4100. | En Configurar lápiz, señal pen y presión variable reales; botones según asignación, tinta, borrador si compatible, Z abajo/arriba y Espacio. Registrar modelo/lápiz/Windows/driver observado. |
| P1 | Confirmar la experiencia final del portable en el otro equipo. | Abrir el único EXE, conservar biblioteca al renombrar/actualizar y usar todos los flujos solicitados. Separar reporte del usuario de pruebas reproducibles. |

Las funciones inicialmente pedidas y la navegación final con Z están implementadas. No hay otro requisito funcional aprobado y claramente incumplido identificado en el historial disponible.

## Propuestas de mantenimiento, todavía no tareas autorizadas

1. Decidir con el usuario si quiere que el acceso directo local abra 1.4.1, manteniendo/exportando Datos. No sobreescribir la instalación 1.3 como parte de esta migración.
2. Hacer reproducibles los tests eliminando dependencias de una ruta de runtime concreta; diseñar salidas QA aisladas por ejecución. No añadir Playwright a dependencias automáticamente.
3. Unificar versionado de scripts históricos y metadata por defecto con la versión elegida para cada entrega.
4. Definir la actualización periódica del WebView2 fijo, con pruebas y licencias correspondientes.
5. Medir pan/zoom/edición/guardado en tableros grandes antes de optimizar o prometer prestaciones.
6. Si se pide Git/GitHub para Nimbo, confirmar URL, auditar todos los archivos candidatos y secretos, y versionar código/docs/licencias con .gitignore. No asumir que Lira sea su repositorio.

Estas prioridades son una propuesta de continuidad técnica; no nuevas funciones aprobadas.

## Fuera del alcance actual

Colaboración, nube/sincronización, OCR, WinTab, rotación y PDF no forman parte de la versión actual. Podrían discutirse si el usuario las solicita; no hay aprobación ni planificación comprometida. No presentarlas como roadmap comercial prometido.

## Secuencia concreta para el agente entrante

Leer HANDOFF -> confirmar carpeta/versiones/Git -> ejecutar modelo/sintaxis y navegación aislada -> elegir la siguiente tarea con el usuario -> revisar DECISIONS y módulos afectados -> implementar solo ese alcance -> validar -> actualizar PROGRESS/HANDOFF. Para esta preparación no corresponde realizar los pasos de implementación o push.
