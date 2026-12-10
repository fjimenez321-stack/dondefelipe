# Texturas PBR del Mundo de Felipe

Aportadas por Felipe (dic 2026) en dos paquetes:

| id | material | paquete |
|---|---|---|
| `pino` | Madera clara (pino) | Cabañas de bosque |
| `nogal` | Madera oscura (nogal) | Cabañas de bosque |
| `rustica` | Madera envejecida rústica | Cabañas de bosque |
| `piedra` | Piedra gris de montaña | Bosque · etapa 2 |
| `musgo` | Musgo verde húmedo | Bosque · etapa 2 |
| `corteza` | Corteza de tronco | Bosque · etapa 2 |

Los PNG originales (1024 px, 16 MB en total) se convirtieron para la web:

- `color_N.jpg`: color base (sRGB)
- `normal_N.jpg`: normal map tangente (OpenGL, +Y)
- `orm_N.jpg`: R = oclusión ambiental · G = rugosidad · B = 0 (así lo lee three.js con un solo mapa)

`N` = 1024 (computador) o 512 (celular). Total: unos 3 MB y 1,1 MB.

## Uso (`texturas.js` → `MUNDO.texturas`)

```js
var mat = MUNDO.texturas.material('pino');                     // MeshStandardMaterial con los tres mapas
MUNDO.texturas.uvMundo(geometria, 1.4);                         // UV por proyección de caja (si el modelo no trae UV)
```

En el bosque, `bosque-entorno.js` y `mision-bosque.js` usan `T('id', '#tinte')` como color de una
pieza: el fundidor agrupa las piezas por material y les calcula UV.

Para un `.glb`: recorrer sus mallas y asignar `MUNDO.texturas.material(id)` según el nombre del
material del modelo (llamar antes a `uvMundo` si no trae `TEXCOORD_0`).
