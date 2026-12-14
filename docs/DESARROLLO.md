# Versión de desarrollo de Nimbo

Creada el **2026-10-10** para mejorar Nimbo sin generar un portable en cada cambio.

## Cómo se usa

- Abre **`Nimbo - Desarrollo.lnk`** (raíz del proyecto). Ejecuta `qa/Desarrollo/Nimbo.exe --dev`.
- En modo `--dev` el host busca hacia arriba la carpeta que contiene `native/Nimbo.csproj` y `web/index.html` y sirve **`web/` del proyecto en vivo**: tras editar HTML/CSS/JS basta con pulsar **F5** (caché desactivada). La cabecera muestra la etiqueta «desarrollo».
- Herramientas de desarrollo del navegador habilitadas (`Ctrl+Mayús+I`, `F12`).
- Datos propios: `qa/Desarrollo/Datos-desarrollo` y `WebViewProfile-desarrollo`. No toca la biblioteca normal, la portable (`%LOCALAPPDATA%/NimboPortable`) ni `Aplicacion/Datos`. Para trabajar con un tablero real, usa «Abrir archivo» con un `.nimbo` (se abre como copia).
- Solo hay que **recompilar** el host cuando cambia `native/*.cs`: `.\build.ps1 -Output 'qa/Desarrollo'` (con la app de desarrollo cerrada).

## Del desarrollo a una entrega

1. Pruebas: `node --test tests/model.test.mjs`, `node --check web/app.js`, `tests/navigation|ui|connections|appearance|menus|lists.test.cjs` (mejor en una copia aislada para no sobrescribir capturas de `qa/`), `tests/native.test.cjs` con el equipo libre (usa el portapapeles real).
2. Subir versión en `package.json` y `native/Nimbo.csproj`.
3. `dotnet publish native/Nimbo.csproj -c Release -r win-x64 --self-contained true -p:SelfContained=true --packages .packages -o qa/Aplicacion-portable-<versión>` y `python scripts/package-portable.py --without-wacom`.
4. `tests/portable.test.cjs` con `NIMBO_PACKAGE_INFO` de la nueva metadata.

## Git (pendiente, cuando el usuario lo pida)

Aún no hay repositorio. `.gitignore` ya excluye `qa/`, `Aplicacion/`, `Entregas/`, binarios, datos `.nimbo` y perfiles. Antes del primer commit: pedir la URL del remoto propio de Nimbo (nunca el de Liria/Lira) y revisar la lista de archivos candidatos.

## Instalación fija (menú Inicio / Flow Launcher)

`.\scripts\instalar.ps1` compila el código actual y lo copia a `%LOCALAPPDATA%\Programs\Nimbo` (con `portable.marker`: los tableros viven en `%LOCALAPPDATA%\NimboPortable\Datos`, fuera de la carpeta del programa, y sobreviven a cada actualización). Crea/actualiza `Nimbo.lnk` en el menú Inicio (lo que indexan Flow Launcher, PowerToys Run y la búsqueda de Windows) y en la raíz del proyecto. Para publicar una versión nueva: cerrar Nimbo, subir `<Version>` en `native/Nimbo.csproj` y `package.json`, y volver a ejecutar el script. 1.7.0 (2026-11-02) fue la primera instalada así; `Aplicacion/` (1.3.0) y los portables de `Entregas/` se conservan, y el tablero de `Aplicacion/Datos` se copió a la biblioteca compartida.
