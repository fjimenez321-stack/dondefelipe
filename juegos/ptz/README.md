# PTZ · Potencia, Trabajo y Zona

Juego de El Mundo de Felipe. Recién titulado/a, entras a PTZ, la empresa de energía de la ciudad, y subes de practicante a gerente general resolviendo problemas de energía. Fuera del trabajo, tus decisiones definen la historia.

## Cómo agregar contenido (sin tocar código)

| Quiero… | Edito |
|---|---|
| Una misión de terreno nueva | `data/missions/misiones.json` (y su id en `data/missions/carrera.json`) |
| Una misión personal | `data/missions/misiones_personales.json` + `amor`/`escena_amor` del cargo |
| Diálogos o decisiones | `data/missions/escenas.json` (escenas `cN_intro`, `cN_msj`, `cN_ascenso` por cargo) |
| Preguntas de los cargadores | `data/missions/relampago.json` |
| Un cargo o su vehículo | `data/missions/carrera.json`, `data/vehicles/vehiculos.json` |
| Un edificio en el mapa | `data/buildings/ciudad.json` + su dibujo en `scenes/buildings/buildings.js` |

Plantillas en los textos: `{P}`, `{A}`, `{B}` (nombres) y `{p:masc|fem}`, `{a:masc|fem}`, `{b:masc|fem}` (género del protagonista y de las personas cercanas).

## Probar localmente

Los módulos ES no funcionan abriendo el archivo con doble clic. Desde la raíz del repo: `python3 -m http.server` y abre `http://localhost:8000/juegos/ptz/`.

## Al publicar cambios

Sube `CACHE_VERSION` en `sw.js`: el service worker sirve JS y JSON desde caché y actualiza en segundo plano; sin el cambio de versión, un estudiante podría quedar con módulos de dos versiones distintas.
