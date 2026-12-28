# Into PNG

Abre index.html en un navegador con WebGL 2. El juego funciona sin conexión. Pulsa Iniciar asalto o Enter para empezar.

## Vuelo

Tu única tarea es esquivar. Los cañones eligen un blanco, lo siguen y disparan sin pulsar ninguna tecla. Se interrumpen durante las piruetas y mientras la nodriza no tiene puntos vulnerables. Después de la escolta, el sistema ataca las dos turbinas y luego el núcleo.

- En PC mueve el ratón sin hacer clic o usa WASD o las flechas. La nave tiene libertad en ambos ejes con la pantalla horizontal.
- Con la pantalla vertical, toca la franja superior, central o inferior. También puedes mantener un dedo en la pantalla y deslizarlo de una franja a otra. Al soltarlo, la nave se queda en la última altura. Los indicadores azul claro de los bordes marcan tu posición. No hace falta tocar la nave.
- En una ventana vertical, W y S o las flechas arriba y abajo cambian de franja. En una pantalla táctil horizontal, arrastra para pilotar en los dos ejes.
- Puedes girar la pantalla durante la partida. El modo se elige según el ancho y el alto disponibles en el navegador.

El círculo rojo marca el lugar del próximo impacto. En vertical, las flechas laterales señalan de dónde viene el ataque. Sal de la zona señalada antes de que el círculo se cierre. Los pilotos enemigos fijan la posición al lanzarse. Una vez que hayas esquivado, evita volver antes de que pase el peligro.

## Controles opcionales

| Acción | Teclado o ratón |
|---|---|
| Alternar cabina y exterior | C |
| Tonel a la izquierda o a la derecha | Q o E |
| Looping vertical completo | R |
| Nova si está cargada | Mayús o clic derecho |
| Pausa | P o Esc |
| Silencio | M |
| Pantalla completa | F |
| Ver FPS y resolución interna | I |

También puedes usar los botones de la pantalla. Los toneles y el looping protegen durante la maniobra y tienen una recarga compartida de 1,7 segundos. La Nova despeja los proyectiles y daña a los enemigos. Con un mando estándar usa el stick izquierdo para esquivar, LB y RB para los toneles, Y para el looping, X para la Nova y R3 para la cámara.

Cada victoria recupera hasta dos segmentos de escudo y acelera la oleada siguiente. El récord se guarda en el dispositivo si el navegador lo permite. Hay destellos intensos y giros completos de cámara.

## Rendimiento

En cada derribo salen despedidas doce secciones de la propia nave y 32 virutas. Las alas, los paneles y los motores giran mientras se enfrían. Las turbinas y el núcleo también sueltan fragmentos de metal. Los restos son visuales y puedes atravesarlos sin perder escudo.

El juego reserva espacio para los restos de 16 cazas, 44 secciones de turbina y 640 virutas. La GPU calcula sus trayectorias y los dibuja en tres grupos. Los restos duran hasta unos nueve segundos, se retiran cuando pasan detrás de la cámara y se reciclan si se alcanza el límite. Los láseres, las ondas de choque y las chispas también reutilizan memoria.

Abre la pausa y pulsa **Mostrar FPS** para ver los fotogramas por segundo y la resolución efectiva durante el juego. En el teclado puedes usar I. La resolución del escenario 3D se adapta al tiempo de renderizado. La interfaz y la simulación funcionan de forma independiente. El hangar limita la frecuencia a 60 FPS.

## Compilación y pruebas

Con Node.js 24 y npm, en la carpeta del proyecto ejecuta

```
npm ci
npm run build
```

El resultado es dist/index.html. Incluye Three.js, las fuentes con sus licencias, la música y los gráficos generados por el motor. El código se comprime sin pérdidas con gzip y se verifica al compilar. La compilación se detiene si el archivo supera 2.500.000 bytes. La instalación de dependencias necesita acceso al registro de paquetes.

Con Chrome instalado puedes ejecutar `npm test` para simular diez oleadas en cada orientación con esquivas automáticas, probar las teclas y el ratón, y repetir la prueba de pantalla táctil en emulación. Ejecuta `node release.cjs` para comprobar el HTML final sin la interfaz de pruebas. También se comprueba la duración y el reciclaje de las piezas. Las capturas de prueba se generan en el directorio de trabajo.

Después de generar test.html con `npm test`, ejecuta `node mobile.cjs test` para medir el trabajo de dibujo en exterior, cabina y durante la explosión de la nodriza. Los resultados de la comparación original se guardan en base-chromium.json (V5) y test-chromium.json (V6). La prueba simula una ventana táctil de 414 × 896 con densidad 2 y avanza la simulación en pasos fijos. Los tiempos corresponden a la GPU del ordenador que ejecuta la prueba. Para la prueba funcional táctil en WebKit instala su navegador de pruebas con `npx playwright install webkit` y ejecuta `node webkit.cjs`. Con `node fps-check.cjs` puedes leer el contador de la versión final sin conexión en WebKit. La fluidez del iPhone se debe comprobar en el propio dispositivo.

## Probar antes de publicar

Después de compilar, ejecuta `node pages.cjs` con Chrome y WebKit instalados. Esta prueba usa una ruta simulada en un subdirectorio y bloquea las descargas adicionales. Abre la partida en los dos motores y verifica que aumente la puntuación después de desconectar la red.

## Generar el PNG

Ejecuta `npm run png` en esta carpeta con Node.js 24. El proceso conserva los píxeles de `../../Into-PNG.png`, sustituye la nota y prepara el lector con la huella SHA-256 del nuevo HTML. Para una portada diferente puedes usar `node png.cjs portada.png` después de compilar. El tamaño se toma del archivo.

La edición original se empaquetó con `meter-en-png.py` de Zafiro. El compresor de Node.js puede producir un archivo de tamaño ligeramente distinto con los mismos píxeles, texto y juego.

El resultado queda en `dist/`. Para actualizar la publicación copia `index.html` y `extraer.html` a `juego/`, y `Into-PNG.png` a la raíz del repositorio. Conserva la página de entrada de la raíz y actualiza los tamaños del README si cambiaron. Descarga siempre el PNG original como archivo.

## Organización

- cosmos.js y belt.js generan planetas, anillos, polvo, estrellas y asteroides. Las tres regiones varían en color, composición y superficie.
- models.js construye el caza y la flota pieza por pieza. surfaces.js genera los paneles, la rugosidad y el desgaste del metal al abrir el juego.
- cockpit.js construye el interior con geometría 3D e ilumina los paneles según el lado y la intensidad de cada explosión. El cristal combina reflejos de la escena y los instrumentos. avionics.js actualiza las tres pantallas según el estado de la partida.
- optics.js actualiza por turnos las direcciones del reflejo del entorno y reutiliza los destellos del fotograma previo en vista exterior. También controla sombras, luz de motores y reflejos de disparos.
- tone.js aplica oclusión de contacto, resplandor, mapeo de tonos y sombreado de los bordes. space.js ensambla la escena y ajusta la resolución. La calidad gráfica depende de la GPU y del soporte de texturas de alto rango dinámico.
- battle.js contiene la simulación a 120 pasos por segundo. fx.js, particles.js y fire.js implementan sonido, trazas y detonaciones. wreckage.js controla los escombros y la separación de las partes del fuselaje.
- shell.html, hud.js y main.js gestionan los menús, los indicadores, los controles y el bucle de juego.
