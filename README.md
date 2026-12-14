# Blender Lab — Taller de fundamentos del modelado 3D

## Descripción
Sitio web educativo e interactivo para aprender los fundamentos de Blender desde cero. Está organizado en tres fases didácticas: **Anticipación, Construcción y Consolidación**. Incluye activación de conocimientos previos, explicaciones, visores geométricos interactivos, simuladores, proyectos guiados y evaluación automática.

## Objetivo
Introducir los conceptos básicos del espacio tridimensional y del modelado en Blender mediante contenidos visuales, exploración de primitivas, transformaciones y ejercicios paso a paso.

## Tecnologías
- HTML5: estructura semántica y contenidos.
- CSS3: identidad visual, diseño adaptable y estados interactivos.
- JavaScript: geometría de demostración en Canvas 2D, controles de navegación, simuladores, buscador, actividades y evaluación automática.
- Blender: programa externo en el que se reproducen los ejercicios y se guardan los modelos editables `.blend`.

## Estructura
```text
blender_basico/
├── index.html
├── css/
│   └── estilos.css
├── js/
│   └── script.js
├── img/
│   ├── blender-logo.png
│   ├── ilustraciones/
│   │   ├── interfaz-blender.svg
│   │   ├── malla-edit-mode.svg
│   │   └── material-madera.svg
├── assets/
│   └── README.txt
└── README.md
```

## Cómo abrir el taller
1. Descomprime el archivo ZIP.
2. Abre la carpeta `blender_basico` en Visual Studio Code o en el explorador de archivos.
3. Abre `index.html` directamente en un navegador actualizado.
4. Para editar contenidos, modifica `index.html`; para cambiar la apariencia, `css/estilos.css`; para cambiar interacciones, `js/script.js`.

No requiere instalación de librerías ni servidor. Las tipografías usan fuentes del sistema y los visores geométricos están implementados con Canvas 2D. La galería usa tres imágenes externas atribuidas; si no hay conexión o la fuente no responde, se muestran ilustraciones SVG locales.

## Funcionalidades
- Esquema interactivo de áreas de la interfaz de Blender.
- Visores con primitivas 3D: cubo, esfera UV, cilindro, cono, plano y toroide.
- Navegación de demostración: arrastrar para orbitar, rueda para zoom y botones para vistas frontal, lateral, superior e isométrica.
- Explorador de coordenadas X, Y y Z.
- Simulador de mover, rotar y escalar.
- Comparación de Modo Objeto y Modo Edición.
- Explorador visual de vértices, aristas y caras.
- Buscador de atajos de teclado.
- Tutorial de modelado paso a paso.
- Actividad práctica independiente del cuestionario: simulador de mover, rotar y escalar, tres indicadores de metas, retroalimentación visual y botón de reinicio.
- Tres proyectos (taza, muñeco de nieve y casa), cada uno dividido en anticipación, construcción y consolidación.
- Evaluación independiente con 10 preguntas, validación de respuestas, nota automática sobre 10, retroalimentación y reinicio.
- Modo claro/oscuro, menú móvil y barra de progreso de lectura.

## Recursos visuales y atribuciones
- `img/blender-logo.png`: logotipo de Blender proporcionado por el estudiante para identificar el software.
- Captura de la interfaz: Beau Gerbrands, *Blender Fundamentals 4.5 LTS — Interface Overview*, Blender Studio. Contenido bajo [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [Abrir fuente](https://studio.blender.org/training/blender-fundamentals-45-lts/blender_4-5_lts_interface-overview/).
- Captura de edición de malla: Beau Gerbrands, *Blender Fundamentals 4.5 LTS — Knife Tool*, Blender Studio. Contenido bajo [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [Abrir fuente](https://studio.blender.org/training/blender-fundamentals-45-lts/knife-tool-4-5lts/).
- Captura de material de madera: Christopher Bennett, pregunta *Node Setup to Adjust Colour And Distort Material On Object*, Blender Stack Exchange. Contribución de usuario bajo [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). [Abrir fuente](https://blender.stackexchange.com/questions/192027/node-setup-to-adjust-colour-and-distort-material-on-object).
- Los SVG de `img/ilustraciones/` son recursos vectoriales de respaldo creados para este taller. Se muestran automáticamente cuando una imagen externa no se puede cargar.

La galería indica el origen de cada recurso junto a la imagen. Las imágenes externas necesitan conexión a Internet; los SVG de respaldo son locales y mantienen visible el contenido si la conexión falla.

## Fuentes técnicas
- Blender Foundation: https://www.blender.org/about/
- Manual de Blender — Navegación: https://docs.blender.org/manual/es/5.4/editors/3dview/navigate/navigation.html
- Blender Manual — Keymap: https://docs.blender.org/manual/en/5.4/interface/keymap/blender_default.html
- Blender Manual — Object Modes: https://docs.blender.org/manual/en/5.4/editors/3dview/modes.html
- Blender Manual — Mesh Structure: https://docs.blender.org/manual/en/5.4/modeling/meshes/structure.html
- Blender Manual — Move, Rotate, Scale: https://docs.blender.org/manual/en/5.4/modeling/meshes/editing/mesh/transform/basic.html

## Créditos
- **Estudiante:** Samuel Yunga
- **Institución:** Técnico Salesiano
- **Asignatura:** Dibujo Técnico
- **Curso:** Tercero de Bachillerato

## Nota sobre el visor 3D
Los visores están desarrollados como demostraciones educativas con geometría dibujada en Canvas 2D. No son una instancia de Blender ni generan archivos `.blend`. Los modelos editables deben crearse y guardarse dentro de Blender.


## Organización didáctica
El taller se organiza en tres fases principales:
- **Anticipación:** activación de conocimientos previos mediante selección de ámbitos donde se usa el 3D y una reflexión inicial. La explicación teórica de Blender se desarrolla en Construcción.
- **Construcción:** interfaz, navegación, ejes, objetos básicos, transformaciones, modos, mallas, atajos, tutorial, actividad interactiva y tres proyectos guiados. Cada proyecto incluye sus propias fases de anticipación, construcción y consolidación.
- **Consolidación:** lista de autoevaluación y cuestionario independiente de 10 preguntas con calificación automática sobre 10.



## Verificación del punto 4 — Actividad interactiva
La actividad práctica está separada de la evaluación de conocimientos y consiste en el **Laboratorio: transforma el cubo**. Cumple los requisitos solicitados:
1. **Título e instrucciones:** explica el reto y los tres valores objetivo.
2. **Relación con Blender:** practica mover (G), rotar (R) y escalar (S).
3. **Participación activa:** el usuario manipula tres controles deslizantes y rota la vista del visor.
4. **JavaScript:** actualiza el modelo geométrico, los valores y el avance en tiempo real.
5. **Retroalimentación visual:** muestra cada meta como pendiente o lograda y comunica el progreso.
6. **Reinicio:** el botón “Reiniciar actividad” restablece controles y progreso.
7. **Funcionamiento autónomo:** no depende del cuestionario ni de servicios externos.

El cuestionario de 10 preguntas se mantiene en otra sección y no sustituye esta actividad práctica.
