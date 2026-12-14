# Tu Wacom Intuos S · CTL-4100

Windows detectó la tableta USB 056A:0374. Durante la revisión inicial aparecía con el controlador HID genérico de Microsoft, sin el paquete del controlador Wacom instalado. Nimbo 1.3 reconoce el modelo; la presión y los botones físicos se probarán después de instalar el controlador.

## Controlador preparado

- Archivo: `WacomTablet_6.4.14-1.exe`, junto a este documento.
- Descarga oficial: https://cdn.wacom.com/u/productsupport/drivers/win/professional/WacomTablet_6.4.14-1.exe
- Firma Authenticode comprobada: **válida**, **Wacom Co., Ltd.**
- Instalador para Windows 10/11, obtenido de la [página oficial de controladores](https://www.wacom.com/en-us/support/product-support/drivers).

El archivo está descargado; no se ha ejecutado. Al abrirlo, sigue el asistente de Wacom. Puede pedir permisos de administrador y reiniciar Windows: guarda primero lo que tengas abierto. Puedes realizar el reinicio cuando estés listo.

## Comprobar el lápiz

1. Abre Wacom Center después de la instalación y comprueba que aparece Intuos S.
2. En las propiedades del lápiz/tableta, activa **Usar Windows Ink** para Nimbo. Si la aplicación no figura, añade `Aplicacion/Nimbo.exe` de este proyecto.
3. Abre Nimbo y pulsa **Configurar lápiz**. Usa **Actualizar detección** para consultar el modelo y el controlador instalado.
4. Traza una línea con poca fuerza y otra apretando un poco más. El diagnóstico debe mostrar **Señal de lápiz** y un rango de presión que cambie; la punta debe variar de grosor.
5. Elige respuesta Suave, Equilibrada o Firme. El botón lateral que envíe clic derecho puede mover el lienzo, borrar trazos o abrir el menú. Los botones que envíen otros atajos conservan esa asignación del controlador.

Si aparece **Señal de ratón**, comprueba Windows Ink y el controlador antes de activar Solo lápiz. La identificación de la tableta no confirma por sí sola que la presión esté llegando a la aplicación.

[Guía oficial de instalación en Windows](https://support.wacom.com/hc/en-us/articles/11402139184279-How-do-I-install-the-Wacom-Driver-on-Windows).
