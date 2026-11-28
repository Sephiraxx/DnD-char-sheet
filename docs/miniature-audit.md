# Auditoría de miniaturas

## Pixel art fuera del tablero

`Miniatures.pixelFigure(appearance, { density: 32, rotation: 0 })` devuelve un canvas transparente a resolución de arte, con `anchor` (centro de la peana) y `head` (centro proyectado de la cabeza). La rotación se suma al `facing` guardado, igual que en `boardPack.rotations`. La caché acotada conserva únicamente las orientaciones solicitadas y no depende de `setPixelStyle`. `drawPixel` encuadra y amplía ese mismo canvas sin interpolación; el acercamiento al rostro no vuelve a esculpir ni rasterizar la figura.

Inventario de las vistas y sus consumidores:

| Lugar | Resultado |
| --- | --- |
| `persona.js`: editor de miniatura | Figura de 32 px por casilla, ampliación nítida, acercamiento sobre la cabeza proyectada y botones de giro de 45°. El control existente conserva también los ángulos guardados que no son múltiplos de 45°. |
| `persona.js`: comparación sobre piedra y pasto | Usa directamente la figura de 32 px y su anclaje, a 64 px por casilla, con independencia del estilo global. |
| `party-view.js`: `miniFace` / tarjetas de la party | El avatar es un recorte de la misma figura pixelada. La caché del avatar incluye el ángulo guardado. Las fotos elegidas por el jugador siguen teniendo prioridad. |
| `table-ui.js`: integrantes de la mesa | Recibe el avatar pixelado por `PartyView.card`; no tiene otro renderer. |
| `dm.js`: tarjetas de personajes y PNJ aliados | Recibe el avatar pixelado por `PartyView.card`; no tiene otro renderer. |
| `Miniatures.sprite(model)` sin huella de tablero | Devuelve `pixelFigure(model)` a resolución de arte. |
| `Miniatures.creatureSprite(id)` sin huella de tablero | Devuelve `pixelCreatureFigure(id)`: el mismo rasterizador a 32 px para criaturas y figuras de campaña, incluidas edad, variante, huella y orientación. |
| Portada / showcase | El video, el poster y las imágenes de la portada NO se volvieron a grabar ni a capturar y todavía muestran las figuras anteriores. Su actualización queda para una tarea posterior. |

Lugares revisados que no requieren cambiar un renderer de miniaturas:

- `campaign-miniatures.js` y `creature-miniatures.js` definen esculturas; no contienen previews de interfaz. Sus `draw` se conservan como entradas del rasterizador compartido y de las herramientas de exportación.
- El encabezado de ficha, la tarjeta de retrato y los personajes guardados usan `Portrait` (foto o inicial), y la tarjeta de personalidad no muestra una miniatura. No había una figura suave en esos lugares.
- Las listas de iniciativa del DM y del jugador muestran nombres, estados y controles, sin imágenes de miniaturas.
- El tablero, sus tamaños, `boardPack`, los sprites con huella de tablero y `setPixelStyle` conservan su comportamiento. El modo suave opcional del tablero sigue disponible.
- `Miniatures.draw` y `drawFace` siguen disponibles como primitivas de escultura/render para compatibilidad y herramientas; ninguna vista de miniatura fuera del tablero los usa directamente.
- El laboratorio de efectos (`tools/pixel-fx-lab.html`) conserva la comparación explícita con “Current 3D”: es una herramienta de conjuros, excluida de este cambio. También se mantienen los renders y capturas históricos de documentación para comparación.
- No se modifican `assets/minis-pixel`, el algoritmo de rasterización, los scripts `board-pixel-*` ni las herramientas de conjuros.

Las pruebas de `test/miniatures-pixel.test.js` comparan RGBA y anclajes contra el rasterizador directo y la escultura ampliada del tablero en las ocho orientaciones a densidades 16 y 32. También comprueban caché, independencia del estilo global, recorte del rostro y sprites de campaña/criaturas. El recorrido del navegador verifica la vista real del editor, los giros y la comparación de terreno.

Revisá el tablero con cada figura a un tamaño de 64 px por casilla. Usá el mismo zoom, primero sobre piedra oscura y después sobre pasto. Para fichas grandes mantené la escala de 64 px por casilla y comprobá también una vista reducida.

| Comprobación | Criterio |
| --- | --- |
| Silueta | Se reconoce por el contorno. Probá al menos las vistas frontal y de tres cuartos. |
| Rasgos | La raza, el arquetipo y el equipo principal se distinguen con la vista de tablero. |
| Contraste | Cara, extremidades y arma se separan del suelo y de la peana. |
| Identidad | Ninguna ficha vecina comparte silueta y paleta. Compará con los modelos de la misma familia. |
| Postura | La figura comunica su papel. Las amenazas tienen peso, dirección o intención. |
| Escala | La categoría de tamaño figura en los metadatos y la peana mide lo que marca la cuadrícula. Las criaturas pequeñas conservan su peana de una casilla con un cuerpo más bajo. |
| Bando | Los metadatos declaran aliado, enemigo o neutral. Comprobá la elipse en la mesa. |
| Profundidad | La base queda centrada en sus casillas y la figura se ordena bien al poner otra delante. |
| Render | PNG transparente, sombra de contacto suave, extremidades y accesorios completos, anclaje alineado en todos los ángulos. |
| Miniaturas de galería | Cuerpo entero con peana y retrato de cabeza/hombros con encuadres distintos y el mismo nombre del modelo. |

Para cada lote de 10, registrá `id | estado inicial | cambio aplicado | tamaño/bando | resultado sobre piedra y pasto`. Priorizá las figuras más usadas en los encuentros y agrupá especies que puedan confundirse. El primer lote pendiente se elige después de revisar la comparación de las ocho figuras iniciales.

## Exportación y comparación

Desde la raíz del proyecto, exportá las ocho figuras y ejecutá Blender con Cycles habilitado.

```powershell
node tools/export-miniature-models.js .tmp-test/mini-models
blender -b -P render_minis.py -- .tmp-test/mini-models assets/minis
npm run stamp
```

Agregá `--rotations 8` para exportar ocho orientaciones. Para un archivo propio, usá Z hacia arriba y el frente hacia −Y en Blender. Separá la peana y marcala con `role=base` o nombrala `Base`. El modelo necesita la propiedad `size`. También admite `id`, `name`, `faction` y `portrait_target`, una cadena JSON con `[x,y,z,span]` en unidades de casilla. Se puede marcar una geometría `role=equipment` para excluirla del encuadre automático del retrato. Un modelo marcado `no_contact_shadow` puede usar su propio resplandor sobre la peana.

Para comparar dos versiones, usá la misma escena de prueba y la misma ventana. La herramienta no conecta con mesas guardadas.

```powershell
git worktree add --detach .tmp-test/mini-before f29d6a7
node tools/preview-miniatures.js .tmp-test/mini-before 8764
```

En otra terminal desde la raíz del proyecto, ejecutá:

```powershell
node tools/preview-miniatures.js . 8765
```

Abrí [Antes](http://127.0.0.1:8764/board.html#preview) y [Después](http://127.0.0.1:8765/board.html#preview). En ambos, usá **Ver todo el mapa** y quitá el puntero de las fichas antes de capturar. Para revisar el arrastre, mové una ficha a una casilla libre y soltala. Para revisar el orden, poné una figura baja una fila más al sur de una alta. El HTML de tablero carga el paquete Blender si está disponible, y renderiza las figuras personalizadas con el proyectador local.
