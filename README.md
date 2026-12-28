# Into PNG

[**Jugar ahora en el navegador**](https://fologan.github.io/Into-PNG/) · [Abrir el lector de PNG](https://fologan.github.io/Into-PNG/juego/extraer.html)

**El juego completo cabe en esta imagen.** Descarga el PNG original y podrás jugar sin conexión. Dentro viajan la nave, el motor 3D, el sonido y la música.

[![Into PNG. Un caza vuela entre asteroides hacia una nave nodriza.](./Into-PNG.png)](./Into-PNG.png)

[Portada con el juego · 2,41 MB](./Into-PNG.png) · [Juego en HTML · 2,44 MB](./juego/index.html) · [Lector del PNG](./juego/extraer.html)

## Jugar desde el PNG

1. Abre [Into-PNG.png](./Into-PNG.png) en GitHub y descarga el archivo original con **Download raw file**.
2. Abre el PNG en **Zafiro** en modo lectura y pulsa **Iniciar asalto**.
3. Si usas un navegador, descarga también [extraer.html](./juego/extraer.html), ábrelo y arrastra el PNG encima. Elige **Jugar** o **Guardar HTML**. El lector funciona sin conexión y procesa el archivo en tu dispositivo.

Un visor de fotos muestra la portada. Para compartir el juego, envía el PNG **como archivo**. Al reenviar la imagen como foto, algunas aplicaciones eliminan el texto que lleva dentro.

## Jugar directamente

[Juega en el navegador](https://fologan.github.io/Into-PNG/) o descarga [juego/index.html](./juego/index.html) y ábrelo en un navegador con WebGL 2. Ese archivo funciona por sí solo.

Tu caza apunta y dispara automáticamente. Sal del círculo rojo antes de que se cierre. Sobrevive a la escolta, destruye las dos turbinas y remata el núcleo de la nodriza. Puedes atravesar los restos de las naves. Cada victoria acelera la siguiente oleada.

| Maniobra | Controles |
| --- | --- |
| Esquivar en vertical | Toca o desliza un dedo entre tres alturas |
| Esquivar en horizontal | Ratón, WASD, flechas o arrastre táctil |
| Cabina o vista exterior | C o icono de cámara |
| Tonel izquierdo o derecho | Q o E |
| Looping vertical | R |
| Nova | Mayús o clic derecho |
| Pausa | P, Esc o botón de pausa |
| Rendimiento | I o **Pausa → Mostrar FPS** |

Hay destellos intensos y giros de cámara de 360°.

## Cómo funciona

La portada es una captura de Into PNG de 864 × 486 píxeles. El bloque `iTXt` con la clave `markdown` guarda una nota comprimida con zlib. Su bloque de código HTML ocupa la portada completa mediante `#xywh=0,0,864,486`. Al descomprimirlo se recuperan exactamente los mismos 2.442.011 bytes de [juego/index.html](./juego/index.html). El lector verifica el contenido con SHA-256 antes de ofrecerlo.

## Construir otra copia

El [código fuente](./juego/fuente/) incluye la plantilla de la nota y el lector. Con Node.js 24, ejecuta `npm ci` y después `npm run png` en `juego/fuente/`. Se generarán copias del HTML, la portada con el juego incrustado y el lector en `dist/`. Consulta las [instrucciones de compilación](./juego/fuente/LEEME.md).

## Publicar en GitHub Pages

Sube los archivos y la carpeta `juego/` juntos a la raíz de la rama `main`. En **Settings → Pages** selecciona **Deploy from a branch**, `main` y `/(root)`. Guarda y abre **Visit site**. La página de entrada lleva al juego automáticamente.

El juego incluye los avisos de Three.js y fflate (MIT) y las fuentes Orbitron y Rajdhani (SIL Open Font License 1.1).
