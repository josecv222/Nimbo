# Limpieza de almacenamiento · 2026-10-08

## Estado: limpieza completada y verificada

Inventario real: **17 674 760 520 bytes (16,46 GiB)** y 8027 archivos. QA ocupa 11,70 GiB, Entregas 2,78 GiB, Herramientas 1,44 GiB, paquetes .NET 0,35 GiB y salidas de compilación aproximadamente 0,13 GiB. Estos son tamaños lógicos de archivos; pueden diferir del espacio asignado por NTFS.

El usuario confirmó este alcance con **«hazlo»** después de revisar el plan. Se creó y verificó el respaldo antes de eliminar los 43 destinos indicados abajo. La app y sus archivos funcionales no se modificaron. La confirmación resolvió el bloqueo inicial de la revisión automática por el alcance del borrado.

| Medición | Resultado |
| --- | --- |
| Antes de ejecutar, incluyendo el plan documental | 17 674 766 844 bytes / 16,4609 GiB |
| Después de eliminar, incluyendo respaldo e inventario | 1 653 320 933 bytes / 1,5398 GiB |
| Reducción neta | 16 021 445 911 bytes / 14,9211 GiB, aproximadamente 90,6 % |
| Archivos conservados verificados | 1726, SHA256 idéntico antes y después de eliminar |
| Archivos en respaldo verificados | 3343, CRC y SHA256 correctos |
| ZIP de respaldo | 18,48 MiB |
| Pruebas después de limpiar | 9/9 tests de modelo aprobados |

La medición final precede a estas actualizaciones documentales, que solo añaden unos pocos KB. Los tamaños son lógicos; no se afirma una medición de sectores físicos liberados.

## Conservar intacto

- Código `web/`, `native/` excepto bin/obj, scripts, pruebas, assets, fuentes y licencias.
- Documentación, configuración, package.json, build.ps1, .gitignore y acceso directo Nimbo.lnk.
- Toda `Aplicacion/`, incluidos EXE, tableros, respaldos, preferencias y perfiles. El acceso directo sigue abriendo la instalación local 1.3.0; no se actualiza durante la limpieza.
- `Entregas/Nimbo-Portable-1.4.1-Sin-instalador-Wacom.exe` y su checksum.
- Cuatro ZIP pequeños de código fuente histórico 1.0–1.3: son respaldos útiles porque no hay Git.
- `.packages/`: dependencias locales para continuar desarrollando y licencias del empaquetado.
- El único motor fijo original en `Herramientas/WebView2/Fixed-154.0.4258.62/`, sus términos y documentación.
- `qa/Aplicacion-portable-1.4.1/`: publicación self-contained necesaria para regenerar el portable sin recompilar.
- Metadata `informacion.json`, PayloadInfo.cs y app.manifest de `qa/Paquete-portable-1.4.1-Sin-instalador-Wacom/`.
- Capturas e informes de QA en la raíz y la auditoría de migración actual.
- Datos de `%LOCALAPPDATA%/NimboPortable/` y cualquier otro archivo fuera de este proyecto: no se tocan.

## Respaldo creado antes de eliminar

Se creó `qa/Respaldo-limpieza-2026-10-08.zip` sin sobrescribir archivos. Contiene todos los datos, exportaciones, preferencias, ubicaciones y perfiles de los destinos históricos eliminados, además de código web antiguo, guías, licencias y evidencia pequeña. Se excluyeron motores duplicados, instaladores, ejecutables y payloads regenerables. Los archivos bajo Datos/WebViewProfile/Exportaciones se preservaron independientemente de su extensión.

Se verificaron CRC y SHA256 de cada archivo del respaldo y la cobertura de todo `.nimbo`, `.nimbo.bak`, preferencias.json y ubicaciones.json: permanecen en su ubicación original conservada o tienen copia idéntica en el ZIP. El respaldo puede contener datos personales: permanece bajo qa, excluido por .gitignore; no se publica.

Para recuperar evidencia, extraer el ZIP en una carpeta nueva vacía, nunca encima de Aplicacion ni del proyecto. Las rutas dentro del ZIP reproducen las originales. Los tableros .nimbo se pueden importar desde Nimbo como copias nuevas. Los ejecutables antiguos y motores excluidos no se pueden recuperar desde este respaldo.

## Eliminación ejecutada

Solo dentro de Nimbo, después del respaldo verificado, se eliminaron:

- QA histórico: `Acceso trasladado`, `Acceso traslado`, `Aplicacion-1.1`, `Aplicacion-1.2`, `Aplicacion-1.3`, `Aplicacion-completa-1.3`, `Aplicacion-portable-1.3.1`, `Aplicacion-portable-1.4.0`, `Archivo enviado a otra PC`, `entrega`, `entrega-final`.
- QA de empaquetado antiguo: `Paquete-portable-1.3.1`, `Paquete-portable-1.3.1-Sin-instalador-Wacom`, `Paquete-portable-1.4.0-Sin-instalador-Wacom`.
- QA de traslado/extraído: `PC Windows 11 nueva`, `Traslado a otra PC`, `Portable verificado 1791251674145`, `Portable verificado 1791251933833`, `Portable verificado 1791251998331`, `Portable verificado 1791253113612`, `Portable verificado 1791253398250`, `Runtime del paquete`, `Runtime portable`, `Runtime portable verificado`.
- Entregas anteriores: ZIP de Windows 1.0–1.3, ZIP completo 1.3 y carpeta descomprimida correspondiente, EXE portable 1.3.1 con/sin instalador y EXE portable 1.4.0, junto con sus checksums. Se conserva el código fuente histórico y el portable final 1.4.1.
- `qa/Paquete-portable-1.4.1-Sin-instalador-Wacom/contenido.zip`: duplica el payload integrado en el EXE ya validado; se puede regenerar.
- Instalador Wacom en Herramientas, instalador WebView2 Evergreen y CAB WebView2 ya descomprimido. El controlador instalado en Windows no se desinstala y el soporte Wacom no cambia.
- `native/bin/` y `native/obj/`: salidas regenerables. build.ps1 restaura los assets si faltan; .packages se conserva.

La eliminación de entregas antiguas impide volver a abrir directamente sus EXE originales. La versión vigente y la instalación local permanecen intactas. Regenerar variantes históricas con instaladores requeriría volver a obtener esos instaladores.

## Validación y continuidad

Se resolvió cada destino absoluto dentro de Nimbo, se rechazaron enlaces/reparse points, se comprobó ausencia de procesos Nimbo/motores de QA activos y que el contenido no había cambiado desde el respaldo. Se borró únicamente la lista aprobada con PowerShell y LiteralPath. Se verificaron después los hashes de los archivos conservados, el checksum del portable, el respaldo y todos los prerrequisitos del empaquetado sin instalador Wacom. Los 13 recursos web de la publicación portable siguen idénticos al código fuente.

Inventario de rutas y hashes en `qa/Limpieza-2026-10-08-inventario.json`; resultados en `qa/Limpieza-2026-10-08-validacion.json`. Ambos son evidencia local excluida por .gitignore. El inventario contiene los hashes anteriores a actualizar esta documentación; los documentos de cierre cambian deliberadamente después de validar la eliminación.

No se recompiló ni se actualizó la instalación local 1.3.0. No se reinstalaron o desinstalaron controladores. No se repitió una prueba física Wacom ni un arranque gráfico completo. Git sigue sin inicializar; no hay commit ni push.

Para futuras entregas usar `--without-wacom`, el motor fijo conservado y `qa/Aplicacion-portable-1.4.1/` o una publicación nueva correspondiente a la versión futura. El payload ZIP eliminado se regenera al empaquetar. El test portable requiere `NIMBO_PACKAGE_INFO` apuntando a la metadata 1.4.1 conservada; su ruta por defecto 1.3.1 ya no existe. Los scripts históricos de paquete completo necesitan instaladores que se retiraron. build.ps1 detectará la ausencia de native/obj/project.assets.json y restaurará antes de compilar; se conserva la caché .packages, pero no se repitió el build durante esta limpieza.
