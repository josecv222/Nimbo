# Contexto del producto

Auditoría: **2026-10-08**. Fuentes: solicitud inicial del usuario, mensajes disponibles, README y código actual. Estado técnico y pruebas: [PROGRESS](PROGRESS.md) y [VALIDATION](VALIDATION.md).

## Identidad y propósito

**Nimbo — Dale espacio a tus ideas.** Pizarrón infinito local para crear mapas mentales y organizar información con casillas, notas, texto libre, figuras, conectores, imágenes y escritura a mano. El usuario pidió una experiencia similar a un tablero visual como Miro; los puntos laterales de conexión se inspiraron en el ejemplo que proporcionó de Canva. Eso describe interacción deseada, no dependencia de esos servicios.

Se dirige a quien quiere pensar visualmente y trabajar con mouse o lápiz, particularmente el usuario con una Wacom. No se hizo investigación formal de mercado ni se definieron otros segmentos.

## Experiencia y diseño aprobados

- Aplicación fluida, pulida y accesible: controles estéticos, colores integrados con el fondo y textos legibles. El usuario pidió mayor tamaño de interfaz y tipografía redondeada con suavizado.
- Nunito incluida localmente; familias alternativas disponibles en Windows. Mantener texto/vectoriales a la escala del motor, sin sustituir todo el tablero por una captura.
- Temas Lavanda, Salvia y Arena, con modo claro/oscuro. El lienzo es blanco o negro y se elige por separado. Se conserva el color personalizado; el color automático debe contrastar con el papel real de cada objeto.
- Casilla estructurada con esquinas suaves y detalle superior; nota adhesiva con papel, franja y doblez; texto libre sin fondo. Son identidades distintas, también en PNG.
- Cabecera y botones de ventana integrados. No debe reaparecer el borde blanco después de minimizar/restaurar.
- Paneles laterales ocultables por separado y modo concentración F8. Debe existir una manera visible de recuperar controles.
- Icono y marca propios en `assets/`. No se conserva una explicación histórica verificable de por qué se eligió el nombre; no inventar esa historia.

## Funciones principales

Biblioteca de espacios locales; creación y búsqueda por nombre; ejemplo independiente; texto editable; formas y estilos; tinta/borrador; imágenes embebidas; selección, movimiento y resize; bloqueo, capas y alineación; conexiones por cuatro lados y posiciones laterales; puntas que reconocen el destino y se acoplan al soltar; menú contextual copiar/pegar/eliminar; historial; autoguardado y copia externa; importación editable y exportación PNG.

La navegación final aprobada es **mantener Z y arrastrar abajo para alejar, arriba para acercar**. El movimiento horizontal con Z no desplaza. El usuario retiró explícitamente la solicitud de añadir desplazamiento a Z porque Espacio ya lo resuelve.

## Lápiz y Wacom

La integración usa Windows Ink/Pointer Events. Debe permitir presión configurable, curvas Suave/Equilibrada/Firme, diagnóstico y opciones de botón lateral. El botón depende de lo que envíe el controlador. La CTL-4100 está mapeada en detección; una identificación USB no demuestra que lleguen presión y botones.

El usuario confirmó que tenía la tableta conectada y que la app logró abrir en la otra PC. No hay confirmación disponible de una sesión física completa de presión/botones/zoom en esa PC.

## Restricciones de producto y datos

Uso individual, local, sin cuenta ni servidor. No incluye colaboración, nube, OCR de escritura, rotación ni PDF. El navegador de pruebas es una alternativa técnica para validar el frontend; no es una web publicada ni reemplaza todas las funciones nativas.

Los tableros contienen imágenes, textos y trazos del usuario: son datos personales, no código. Exportar/importar `.nimbo` es la forma aprobada de trasladarlos entre equipos. El EXE portable incluye runtimes, pero omite el instalador Wacom por petición del usuario porque la otra PC ya tenía drivers.

Límites reales del formato y procesamiento se detallan en [ARCHITECTURE](ARCHITECTURE.md). No prometer rendimiento ilimitado por llamar al lienzo “infinito”.
