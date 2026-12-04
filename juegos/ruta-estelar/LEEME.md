# Ruta Estelar · Misión Voyager (3D)

Juego 3D hecho con three.js (copiado en `lib/`, sin depender de internet). Está programado sobre un **motor de reglas**: un objeto principal (el astronauta) y un entorno con 4 variables.

| Variable | Qué decide | Fórmula |
|---|---|---|
| **G** Gravedad | velocidad al caminar y correr, altura y largo del salto, daño al caer | marcha: v = √(Fr·g·L) · salto: h = v₀²/2g · impacto: v = √2gh |
| **T** Tiempo | tu reloj (tiempo propio) frente al de la misión; el cuerpo vive en tiempo propio | juego: dτ/dt = √(1 − g/60) · real: √(1 − 2GM/Rc²) |
| **E** Espacio | hasta dónde ves y llega el rayo de foco, y cuánto relieve puede tener el terreno | horizonte: √(2Rh) · relieve ∝ 1/g |
| **V** Vitalidad | 5 sistemas: cardiovascular, nervioso, respiratorio, digestivo y musculoesquelético | ver `js/vitalidad.js` |

## Archivos

- `js/reglas.js`: datos físicos de cada lugar y la función `entorno(id)`. **Para agregar un planeta**, súmalo a `CUERPOS` y crea su generador en `niveles.js`.
- `js/vitalidad.js`: los sistemas del cuerpo (pulso, oxígeno, energía, golpes, radiación).
- `js/voxel.js`: mundo de bloques de 1 m, choques y el **rayo DDA**, que avanza bloque a bloque y mide la distancia al primer objeto que toca.
- `js/jugador.js`: controles (teclado y mouse, o joystick táctil) y movimiento tipo Minecraft.
- `js/niveles.js`: la ciudad (Tierra), los cráteres (Luna) y las mesetas (Marte).
- `js/vuelo.js`: el viaje en la Voyager entre planetas.
- `js/modelos.js`: astronauta, Tierra, Luna, Marte, Voyager, rocas.
- `js/main.js`: escena, peligros, HUD, pantallas y tienda.
- `tex/tierra.jpg` y `tex/nubes.jpg`: la Tierra con los continentes reales (Natural Earth, dominio público) y nubes generadas.

## Probar en local

Los módulos de JavaScript no cargan con `file://`. Desde la carpeta del repositorio:

```
python3 -m http.server 8000
```

y abre `http://localhost:8000/juegos/ruta-estelar/`.

## Texturas de bloques (PNG de 16 × 16)

Cada bloque puede tener un PNG de 16 × 16 en `tex/bloques/`. El motor los junta en una **textura por capas de WebGL 2**: cada PNG es una capa, así que no hace falta dejar margen. De cerca se ven los píxeles nítidos y de lejos se suavizan (mipmaps) para que no parpadeen. El sombreado de esquinas del motor se aplica encima.

Para agregar una:

1. Guarda el PNG en `tex/bloques/`, por ejemplo `regolito.png`.
2. En `js/niveles.js`, agrega `{ tex: 'regolito' }` a la definición del bloque: `def(31, '#8f8f8b', 0.16, { tex: 'regolito' });`

Si falta el PNG, el bloque usa su color de la paleta.

**Imágenes hechas con IA.** Suelen venir grandes (1024 px o más) y con "píxeles" que no calzan con la grilla. `herramientas/a16.py` las deja en 16 × 16 nítido: muestrea el centro de cada celda, promedia a 16 × 16 y reduce a 8 colores.

```
python3 herramientas/a16.py imagen_grande.png tex/bloques/asfalto.png 32
```

El último número es cuántas celdas tiene la imagen por lado; si no lo pones, intenta detectarlo. El script informa la costura (diferencia entre bordes opuestos): si es parecida o menor que la variación interior, la textura repite sin que se note.

Un bloque puede tener una textura distinta arriba y a los lados:

```
def(4, '#5c9a3a', 0.18, { tex: { arriba: 'pasto', lado: 'pasto_lado' } });   // abajo usa la del lado si no se indica
```

## Luz por niveles (como Minecraft)

`js/voxel.js` guarda en cada celda dos niveles de **0 a 15**:

- **Cielo:** 15 bajo el cielo abierto. Baja recto sin perder nada; hacia los lados o bajo un techo pierde 1 por bloque.
- **Bloque:** lo que emite un bloque, y pierde 1 por bloque recorrido (sin diagonales).

Se propaga con una búsqueda en anchura (BFS). Cuando un fragmento abre un cráter se recalcula solo esa zona más 15 bloques de margen. En pantalla, el nivel pasa a brillo con la curva de Minecraft: `f / (4 − 3f)`, con `f = nivel / 15`. Cada vértice promedia la luz de las celdas que lo rodean (luz suave).

En la paleta (`js/niveles.js`):

| Propiedad | Qué hace | Ejemplo |
|---|---|---|
| `luz: 0-15` | nivel que emite (`true` = 15) | baliza 15, ventana 10 |
| `trasluz: true` | la luz pasa entera | vidrio |
| `filtro: n` | resta n niveles extra | hojas 1 |

Tecla **N** (o el botón 🌙): día/noche. De noche la luz del cielo baja a ~nivel 5 y solo se ven las fuentes de luz. El panel **E** muestra el nivel de luz donde apunta el rayo de foco.
