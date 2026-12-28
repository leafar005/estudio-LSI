# LSI · Legislación y Seguridad Informática

[Estudiar en la web](https://leafar005.github.io/estudio-LSI/)

Apuntes y preguntas comentadas para preparar la asignatura de la FIC de la UDC durante el curso 2026/27. El material es de estudio y los simulacros son orientativos.

## Cómo estudiar

La web se abre en modo oscuro por defecto. El botón de la cabecera permite cambiar a modo claro y recuerda tu elección en este navegador.

- **Cómo preparar el examen** explica cómo combinar los apuntes y los test. El temario empieza por Legislación (temas 1 a 3) y continúa con Seguridad (temas 4 a 11).
- **Apuntes** muestra un apartado por pantalla. Arriba está la idea clave y su dibujo, después las tablas en forma de fichas, capas o líneas de tiempo, y debajo el texto completo en desplegables. **Ver todo el texto** los abre todos. **Tapar y repasar** oculta las respuestas de una tabla para intentar recordarlas. Al final hay una pregunta suelta y el botón **Estudiado, siguiente**. Las flechas izquierda y derecha cambian de apartado. Desde la portada de cada tema puedes hacer el test, abrir las tarjetas o imprimir.
- **Test** permite elegir bloque o uno o varios temas a la vez, filtrar por estado, cantidad y orden, o limitar el test a lo que has marcado como estudiado. En práctica se explica la respuesta después de elegirla. En simulacro la corrección se muestra al entregar. En ambos modos, el enlace de cada explicación lleva al apartado correspondiente de los apuntes. Se pueden ajustar el tiempo, el reparto de preguntas y la penalización. Una segunda pulsación deja la pregunta en blanco. El reloj sigue en marcha si sales.
- **Etiquetas de origen**: junto al tema de cada pregunta se indica si salió en un examen y en cuál, si es parecida a una de examen, si está en un Daypo o si no consta en ninguno. Una pregunta puede llevar dos etiquetas. En **Test**, **Simulacro** y **Tarjetas** se pueden marcar varios orígenes a la vez, por ejemplo examen y Daypo, y se suman. El banco permite filtrar por año y por Daypo.
- **Preguntas antiguas**: 11 preguntas tratan materia que no está en los apuntes actuales, como las cintas LTO o Tivoli. No salen hasta marcar la casilla «Incluir preguntas antiguas». La elección se recuerda en el navegador.
- **Más** reúne el progreso, los fallos, las preguntas guardadas, el banco, las tarjetas (con navegación por flechas) y el repaso exprés.
- **Buscar** localiza conceptos en los apuntes y las preguntas. Se abre con Ctrl + K o Cmd + K. En los test se puede responder con los números del 1 al 5 y navegar con las flechas.

## Contenido

Los 11 temas incluyen 101 apartados y 122 casos resueltos. Cada apartado tiene preguntas de práctica. El banco contiene 626 preguntas comentadas, cada una con su explicación y un segundo párrafo que aclara por qué fallan las otras opciones o da un truco para recordarla. De ellas, 77 salieron en exámenes, 45 tratan un punto que cayó en alguno y 387 están en alguno de los tres Daypo de la asignatura (hay preguntas en varios grupos). El examen de 2022 está reconstruido de memoria por alumnos, del de junio de 2016 solo hay referencias en apuntes y los de 2001 y 2009 son de años anteriores al programa actual. Las 462 de Seguridad cubren fundamentos, auditoría y web, redes, privacidad, filtrado, criptografía y autenticación, denegación de servicio y administración. Las 164 de Legislación se reparten entre protección de datos, regulación de la IA y servicios digitales.

La numeración de los temas es interna. Los apartados de contratación, desistimiento y servicios de confianza, junto con los contenidos de mercados digitales y derechos de autor, son ampliaciones. El tema de seguridad web distingue las ediciones de 2021 y 2025 del Top 10 de OWASP y separa los riesgos de aplicaciones con modelos de lenguaje. En seguridad se estudian identificación de incidentes, interpretación de evidencias y defensas. La cobertura del examen depende de lo trabajado en clase. El simulacro reparte las preguntas entre los temas de cada bloque. La configuración inicial propone 7 preguntas jurídicas y 23 de seguridad en 30 minutos. Las respuestas en blanco valen cero. El descuento inicial por fallo es un tercio de acierto y puede modificarse.

## Progreso

Los datos se guardan en el navegador de cada dispositivo. En **Más → Mi progreso** puedes exportar e importar las respuestas, las preguntas guardadas y los apartados estudiados. El historial y la sesión en curso permanecen en el navegador de origen.

La actualización conserva las respuestas de las preguntas vigentes. Las sesiones antiguas con preguntas retiradas conservan su nota sin ofrecer una corrección incompleta. Si una sesión sin terminar contiene preguntas retiradas, tendrás que empezar otra.

## Archivos de los apuntes

| Archivo | Contenido |
| --- | --- |
| `temario.js` | Texto completo de los 11 temas |
| `visual.js` | Idea clave, dibujos y títulos de cada apartado |
| `dibujos.js` | Convierte esos datos en dibujos |
| `visual.css` | Diseño de los apuntes y la portada |

## Formato de las preguntas

Cada línea de `preguntas.js` es una pregunta: `q` enunciado, `o` opciones, `a` posición de la correcta, `e` explicación, `d` explicación ampliada, `t` y `unit` tema y apartado. `f` es el origen, una lista de `[tipo, examen, número]`: `x` salió en ese examen, `c` es el mismo punto con otro enunciado, `d` está en un Daypo (`l` Legislación, `s` Seguridad, `m` mixto; un cuarto valor 1 avisa de que su respuesta es errónea o confusa) y `r` viene de una recopilación. Por ejemplo, `["x","2301",25]` es la pregunta 25 de enero de 2023.

La lista `ANTIGUAS`, al final del archivo, reúne los identificadores de las preguntas que oculta la casilla de antiguas.

## Uso local

La web está hecha con HTML, CSS y JavaScript. Puedes abrir `index.html` desde una copia completa del repositorio. El progreso de la copia local es independiente del de la web. Para validar los casos, la correspondencia entre preguntas y apartados, el banco y los recursos ejecuta `node comprobar.cjs`. No requiere instalar paquetes.

IBM Plex Sans e IBM Plex Mono se distribuyen con sus licencias SIL Open Font License en los archivos `plex-sans-LICENSE.txt` y `plex-mono-LICENSE.txt`.
