# LSI · Legislación y Seguridad Informática

Abre **index.html** en Chrome, Edge o Firefox. No se necesita un servidor, una instalación ni conexión para estudiar. Descarga el repositorio completo y descomprime el ZIP antes de abrir la página. Las páginas de Daypo, BOE, EUR-Lex y las referencias técnicas externas requieren conexión.

## Cómo usarlo

- **Practicar ahora** inicia 10 preguntas al azar. En **Practicar** puedes fijar cantidad, orden, tema o colección, incluidos ambos Daypo completos.
- **Simulacro** mezcla ambos bloques y oculta las soluciones hasta entregar. Una segunda pulsación sobre la respuesta la deja en blanco. El tiempo sigue transcurriendo si sales. La diapositiva 6 de Protección de datos indica siete preguntas jurídicas de igual valor. El resto del reparto, la duración y la penalización son supuestos configurables.
- **Temario** abre los apuntes, test, tarjetas o banco de cada tema. La numeración interna es de estudio y los documentos pueden agrupar los temas de otra forma.
- **Repaso exprés** reúne 112 filas de memoria sobre legislación, seguridad y puertos. Despliega cada respuesta por separado o muestra todo el bloque. No afecta a las estadísticas.
- **Banco de preguntas** permite filtrar por ámbito, fuente, año y estado. Pulsa en el enunciado para desplegar la solución y consultar la referencia del documento. Los números de página incluyen la portada.
- **Ctrl K** busca en apuntes, preguntas, soluciones y códigos. Durante un test usa 1 a 5 o A a E y las flechas. En tarjetas usa espacio para girar y 1 o 2 para valorar.
- **Mi progreso** conserva resultados y hasta 60 sesiones recientes en el navegador. El estado actual de cada pregunta se basa en la última respuesta. El porcentaje de actividad acumulada cuenta todos los intentos corregidos. Las omisiones quedan en la corrección. La práctica se corrige al responder y el simulacro al finalizar.
- Para cambiar de navegador o de carpeta usa **Exportar progreso** y después **Importar progreso**. El archivo conserva respuestas acumuladas, guardadas y estado de las tarjetas. El detalle de las sesiones y el intento en curso se quedan en el navegador. El modo privado o borrar datos del navegador puede eliminar el progreso.

## Procedencia

371 entradas, con 353 en el conjunto ordinario y 18 de archivo. El banco incluye 225 posiciones de los test v2025 de Daniel Barbeyto Torres, 98 de exámenes o recopilaciones por año, 10 de auditoría y 38 casos elaborados para estudiar los tres documentos del aula. Algunas convocatorias repiten conceptos. Los números de pregunta no siempre son consecutivos en los originales.

- L y S mantienen la correspondencia numérica con los dos Daypo. Las versiones locales se basan en los PDF de 2025 aportados y contrastados con los enunciados web. Hay ajustes de redacción, correcciones y sustituciones conceptuales orientadas a defensa en algunas cuestiones técnicas. Las respuestas son razonadas y no constituyen una plantilla oficial. No se envían resultados a Daypo.
- E61 a E82 remiten a la recopilación de Legislación. F, H, J y K reconstruyen cuestiones de 2022, enero de 2013/14, 2009 y 2001. M usa los conceptos atribuidos a 2016 en los apuntes técnicos. U recoge ejercicios seleccionados de auditoría.
- A, B y C son casos nuevos basados en las diapositivas. Las marcas de archivo limitan el peso de material histórico y de otras asignaturas. La firma jurídica se ha separado de la técnica siguiendo los apuntes de clase del 10/09.
- En **Fuentes** se detallan las correcciones y los documentos enlazados. Las copias locales son para consulta personal. Evita publicar la carpeta con los PDF de terceros.

## PDF opcionales para uso local

El repositorio incluye las referencias a los 13 documentos. La práctica, los apuntes y los simulacros funcionan sin los PDF. Quien tenga sus propias copias puede crear la carpeta `pdf/` junto a `index.html` y guardar los archivos como `0.pdf` a `12.pdf` siguiendo el orden de **Fuentes**. Cada referencia indica el nombre original del documento.

Abre `index.html` desde el disco y selecciona **Fuentes → Activar mis PDF locales**. Si el visor admite el fragmento `#page`, cada enlace abrirá la página citada. La carpeta de PDF queda excluida de Git.

## Archivos

- preguntas.js contiene los enunciados, opciones, respuesta (índice desde cero), explicación y referencia de cada pregunta.
- temario.js contiene los once capítulos. fuentes.js relaciona títulos y números de documento.
- Las fuentes Inter y Manrope se incluyen con sus licencias OFL.
- Si dispones de Node, ejecuta `node comprobar.cjs` en la carpeta para validar la estructura del banco y los enlaces locales.
