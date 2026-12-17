# Sistema de diseño del frontend · COC Panel

> Guía para que **otro sistema se vea y se sienta igual** que COC Panel: colores, logos, tipografía, íconos, paneles, tablas, movimiento y composición general.
> Basada en el código real (v0.5.2): `frontend/src/styles.css`, `shared/ui/iconos.ts`, `shared/ui/paleta.ts` y `shared/hooks/useTema.ts`.
> Fecha: 2026-12-09.

---

## 1. Personalidad visual (en una frase)

**Panel operativo sobrio y profesional, con identidad CMI:** menú lateral **negro mate**, detalles en **naranja CMI**, interfaz limpia en **blanco y gris pizarra** (o azul noche en modo oscuro), acento **azul** para acciones, íconos de **trazo fino** y movimiento solo cuando informa algo (alertas, "en vivo", cambios de estado).

Reglas que lo definen:
1. **Cero emojis en la interfaz.** Solo íconos Lucide de trazo fino (los emojis "gritan hecho con IA").
2. **El naranja es la marca, no el botón.** Va en el logo, el ítem activo del menú, el avatar, el #1 de los rankings y los bordes de pantallas clave. Las acciones van en azul.
3. **El color tiene significado:** verde = activo / en ruta / reanudar; rojo = detenido / peligro / borrar; ámbar = aviso; azul = acción o dato; color del proceso = identidad del proceso.
4. **Modo día y modo noche** con las mismas reglas. El menú negro y el naranja **no cambian** entre modos.
5. **Densidad media:** mucha información por pantalla, pero con aire (tarjetas con 1 rem de relleno y 0.75–1 rem entre bloques).

---

## 2. Marca y logos

| Elemento | Detalle |
|---|---|
| **Naranja CMI** | `#f39200`. Siempre igual en día y noche. Variable `--marca`. |
| **Ícono de la app** | Cuadrado redondeado naranja (radio 7/32) con un **radar** blanco: dos círculos concéntricos (opacidad 0.6 y 0.85), una aguja diagonal y un punto central. Archivo `public/favicon.svg`. |
| **Logo dentro de la app** | En el menú: cuadro naranja de **34×34 px**, radio 8 px, con el ícono Lucide `SatelliteDish` blanco (19 px, trazo 1.8). Al lado, **"COC Panel"** (negrita, 0.98 rem) y debajo el subtítulo gris (0.7 rem): el nombre del centro activo. |
| **Logo CMI corporativo** | En la barra superior, a la derecha, 36 px de alto, separado por una línea vertical (`border-left: 1px solid var(--borde)`, relleno izquierdo 0.85 rem). Dos archivos: `cmi-logo.png` (gris, modo día) y `cmi-logo-blanco.png` (blanco, modo noche). El naranja del logo no cambia. Se alternan con CSS según `data-tema`. |
| **Pantalla de login** | Tarjeta centrada de máx. 420 px con **borde superior naranja de 3 px**. Arriba, el logo de la app. Debajo de la tarjeta, el logo CMI (32 px) suelto. |

SVG del ícono de la app (copiar tal cual):
```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <rect width="32" height="32" rx="7" fill="#f39200"/>
  <g fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round">
    <circle cx="16" cy="16" r="9" opacity="0.6"/>
    <circle cx="16" cy="16" r="4.5" opacity="0.85"/>
    <path d="M16 16 L23 9"/>
  </g>
  <circle cx="16" cy="16" r="1.8" fill="#ffffff"/>
</svg>
```
Para otro sistema: mismo cuadro naranja con otro pictograma blanco de trazo 2.

---

## 3. Colores (tokens)

Todo color sale de **variables CSS**. Nunca se escriben hex sueltos en los componentes, salvo la cabecera negra de Monitoreo y el blanco sobre colores.

### 3.1 Modo día (`:root`, `data-tema="claro"`)
| Variable | Hex | Uso |
|---|---|---|
| `--fondo` | `#f1f5f9` | Fondo de la página (gris pizarra muy claro) |
| `--superficie` | `#ffffff` | Tarjetas, barra superior, modales |
| `--superficie-2` | `#f8fafc` | Campos de formulario, detalle desplegado |
| `--superficie-hover` | `#f1f5f9` | Hover de filas y botones fantasma |
| `--borde` | `#e2e8f0` | Bordes suaves y separadores de fila |
| `--borde-fuerte` | `#cbd5e1` | Bordes de controles y encabezado de tabla |
| `--texto` | `#0f172a` | Texto principal |
| `--texto-suave` | `#64748b` | Etiquetas, notas, encabezados de tabla |
| `--acento` | `#1d4ed8` | Botón principal, foco, pestaña activa |
| `--acento-hover` | `#1e40af` | Hover del botón principal |
| `--acento-suave` | `#e0e7ff` | Fondo de "seleccionado", etiquetas |
| `--acento-texto-suave` | `#1e3a8a` | Texto sobre acento suave |
| `--dato` | `#2563eb` | Barras de gráficas (un solo tono) |
| `--peligro` / `--peligro-fondo` | `#dc2626` | Texto y fondo de peligro |
| `--aviso` | `#b45309` | Avisos (ámbar oscuro) |
| `--exito` / `--exito-fondo` | `#15803d` / `#16a34a` | Activo, reanudar |
| `--fila-aviso` | `#fffbeb` | Fila en aviso |
| `--fila-critico` / `-2` | `#fef2f2` / `#fee2e2` | Fila crítica (parpadea entre ambos) |
| `--alerta-fondo` / `--alerta-borde` | `#fffbeb` / `#fde68a` | Tarjeta de alerta |
| `--alerta-urgente-fondo` / `-borde` | `#fef2f2` / `#fecaca` | Alerta urgente |
| `--sombra` | `0 1px 3px rgb(15 23 42/.08), 0 1px 2px rgb(15 23 42/.04)` | Sombra de tarjetas |
| `--velo` | `rgb(15 23 42 / .5)` | Fondo detrás de modales |

### 3.2 Modo noche (`data-tema="oscuro"`)
| Variable | Hex |
|---|---|
| `--fondo` | `#0b1220` (azul noche) |
| `--superficie` | `#111a2e` |
| `--superficie-2` | `#0f1729` |
| `--superficie-hover` | `#16213a` |
| `--borde` / `--borde-fuerte` | `#22304b` / `#2f3f60` |
| `--texto` / `--texto-suave` | `#e6ebf5` / `#9aa8c1` |
| `--acento` / `--acento-hover` | `#3b82f6` / `#2563eb` |
| `--acento-suave` / `--acento-texto-suave` | `#1e2a4a` / `#c7d2fe` |
| `--dato` | `#3b82f6` |
| `--peligro` (texto) / `--peligro-fondo` | `#f87171` / `#dc2626` |
| `--aviso` | `#fbbf24` |
| `--exito` / `--exito-fondo` | `#4ade80` / `#16a34a` |
| `--fila-aviso` | `rgb(251 191 36 / .1)` |
| `--fila-critico` / `-2` | `rgb(248 113 113 / .12)` / `rgb(248 113 113 / .24)` |
| `--alerta-fondo` / `--alerta-borde` | `#2a230f` / `#5c4a14` |
| `--alerta-urgente-fondo` / `-borde` | `#2c1416` / `#6b2125` |
| `--sombra` | `0 1px 3px rgb(0 0 0 / .4)` |
| `--velo` | `rgb(0 0 0 / .65)` |

### 3.3 Fijos en ambos modos (identidad)
| Variable | Hex | Uso |
|---|---|---|
| `--marca` | `#f39200` | Naranja CMI |
| `--menu-fondo` | `#161616` | Menú lateral negro mate |
| `--menu-texto` | `#e5e5e5` | Texto del menú |
| `--menu-suave` | `#8f8f8f` | Títulos de grupo y versión |
| `--menu-activo` | `#262626` | Hover y fondo del ítem activo |
| `--menu-borde` | `#232323` | Borde derecho del menú |
| Verde "en vivo" | `#22c55e` | Punto que late |
| Cabecera de Monitoreo | degradado `#161616 → #232323 → #2b1d0a` | Ver §7.1 |

### 3.4 Paleta de procesos (identidad de cada categoría)
Tonos "600" que **siempre** admiten texto blanco encima, en día y noche. Se usan para insignias, chips, el borde izquierdo de las filas y los puntos de las gráficas.

| Nombre | Hex | Nombre | Hex |
|---|---|---|---|
| Verde | `#16a34a` | Rojo | `#dc2626` |
| Naranja | `#ea580c` | Púrpura | `#9333ea` |
| Ámbar | `#ca8a04` | Verde azulado | `#0d9488` |
| Rosa | `#db2777` | Lima | `#65a30d` |
| Violeta | `#7c3aed` | Índigo | `#4f46e5` |
| Azul | `#2563eb` | Carmesí | `#e11d48` |
| Cian | `#0891b2` | Café | `#b45309` |
| Celeste | `#0284c7` | Pizarra | `#475569` |

El color se pasa a cada componente con la variable local `--color-proceso` (`style={{ '--color-proceso': color }}`).

### 3.5 Cómo funciona el modo día/noche
- Se aplica con `document.documentElement.dataset.tema = 'claro' | 'oscuro'`.
- El valor inicial sigue al sistema (`prefers-color-scheme`) y luego se guarda en `localStorage` (clave `coc.tema`).
- El botón de la barra superior muestra **Luna** en modo día y **Sol** en modo noche.
- `color-scheme: light | dark` hace que los controles nativos (scroll, selects, calendario) también cambien.

---

## 4. Tipografía

| Uso | Valor |
|---|---|
| Familia | `'Segoe UI', 'Inter', system-ui, -apple-system, sans-serif` |
| Números y códigos | `'Cascadia Mono', Consolas, monospace` + `font-variant-numeric: tabular-nums` (clase `.mono`): reloj, cronómetro, DNI, registro |
| Pesos | 400 normal · 600 títulos, botones y etiquetas · 700 cifras grandes y "EN VIVO" |
| h1 (título de pantalla) | 1.1 rem / 600 |
| h2 (título de tarjeta) | 1 rem / 600 |
| h3 | 0.9 rem / 600 |
| Texto de tabla | 0.88 rem (Monitoreo: 0.95 rem) |
| Encabezado de tabla | 0.7 rem, MAYÚSCULAS, `letter-spacing: .05em`, color suave, 600 |
| Etiqueta de grupo (menú, barra superior) | 0.66 rem, MAYÚSCULAS, `letter-spacing: .08–.09em` |
| Notas / subtextos | 0.76–0.83 rem, color suave |
| Cifra KPI | 1.9 rem / 600 · cifra de la cabecera de Monitoreo 2.2 rem / 700 |

**Redacción:** todo en español, en tono directo y amable ("Inicia sesión para continuar", "Activa primero la empresa"). Errores con causa y solución. Botones con verbo: "Guardar", "Nuevo viaje", "Quitar filtros".

---

## 5. Espaciado, radios y sombras

| Token | Valor |
|---|---|
| `--radio` (tarjetas, KPI, alertas) | **8 px** |
| Controles (botones, inputs, chips cuadrados) | **6 px** |
| Modales y cabecera de Monitoreo | **10 px** |
| Píldoras (chips, insignias, estados, contador) | `999px` |
| Relleno de tarjeta | 1 rem |
| Separación entre tarjetas | 1 rem |
| Separación interna de tarjeta | 0.75 rem |
| Relleno del contenido | 1.1 rem arriba · 1.25 rem a los lados · 3 rem abajo |
| Ancho máximo del contenido | 1700 px, centrado |
| Sombra de tarjeta | `--sombra` (muy sutil) |
| Sombra de modal | `0 20px 50px rgb(0 0 0 / .25)` |
| Sombra de menús flotantes | `0 8–10px 24–30px rgb(0 0 0 / .18)` |

---

## 6. Composición general (layout)

```
┌──────────────┬───────────────────────────────────────────────────────────────┐
│  MENÚ        │ BARRA SUPERIOR (sticky, blanca/azul noche, borde inferior)    │
│  negro mate  │  GRUPO (mini, mayúsculas)                 reloj ☾ [+ Nuevo]   │
│  232 px      │  [ícono] Título de pantalla                   │ CMI │ (AG) Nombre ▾ │
│  (64 px      ├───────────────────────────────────────────────────────────────┤
│  colapsado)  │ CONTENIDO (máx 1700 px, grid con 1 rem de separación)         │
│              │  ┌ tarjeta ─────────────────────────────────────────────────┐ │
│ [■] COC Panel│  │ Título                         [Exportar] [+ Nuevo]     │ │
│     Centro   │  │ filtros en rejilla (175 px mín. por control)            │ │
│              │  │ "3 de 12 registros"                                     │ │
│ OPERACIÓN    │  │ TABLA                                                   │ │
│ ▸ Monitoreo ●│  └─────────────────────────────────────────────────────────┘ │
│   Estadíst.  │                                                               │
│ CATÁLOGOS    │                                                               │
│   ...        │                                                               │
│ SISTEMA      │                                                               │
│   ...        │                                                               │
│ ─────────    │                                                               │
│ ⇤ Ocultar    │                                                               │
│ v0.5.2       │                                                               │
└──────────────┴───────────────────────────────────────────────────────────────┘
```

- **Estructura:** `display: grid; grid-template-columns: 232px 1fr`. Al colapsar el menú: `64px 1fr`, con una transición de 0.2 s.
- **Menú lateral:** `position: sticky; height: 100vh`, con scroll propio.
- **Barra superior:** `position: sticky; top: 0; z-index: 10`.
- **Menos de 900 px de ancho:** el menú queda colapsado (64 px). Al abrirlo, flota encima del contenido (`position: fixed`, sombra `0 0 40px rgb(0 0 0/.4)`).
- **Una pantalla = varias tarjetas** apiladas. Cada tarjeta tiene su título a la izquierda y sus acciones a la derecha.

---

## 7. Componentes

### 7.1 Menú lateral
- **Fondo y texto:** fondo `#161616`, texto `#e5e5e5`, borde derecho `#232323` y relleno de 0.75 rem / 0.6 rem.
- **Marca (arriba):**
  - cuadro naranja de 34 px con el ícono, más "COC Panel" y el subtítulo;
  - al colapsar el menú, solo queda el cuadro.
- **Grupos:** "Operación", "Catálogos" y "Sistema", en 0.66 rem, MAYÚSCULAS y gris `#8f8f8f`.
- **Ítem:**
  - ícono de 18 px (trazo 1.75), separado del texto por 0.7 rem;
  - texto de 0.88 rem, relleno de 0.55 rem / 0.65 rem y radio de 6 px;
  - hover: fondo `#262626`.
- **Ítem activo:**
  - fondo `#262626` y texto blanco;
  - **barra naranja de 3 px a la izquierda** (`box-shadow: inset 3px 0 0 var(--marca)`);
  - **ícono en naranja**.
- **Contador** (por ejemplo, unidades detenidas): píldora roja con texto blanco de 0.7 rem / 700, alineada a la derecha. Con el menú colapsado pasa a ser un globo en la esquina del ícono.
- **Pie del menú:** botón "Ocultar menú" (`PanelLeftClose` / `PanelLeftOpen`) y la versión `v0.5.2` en gris pequeño.
- **Visibilidad:** el menú solo muestra lo que el rol del usuario puede usar.

### 7.2 Barra superior
De izquierda a derecha:
1. **Título:** el nombre del grupo en mini (MAYÚSCULAS) y debajo el ícono de 20 px junto al título h1.
2. **Lado derecho** (`margin-left: auto`):
   - el **reloj** en `.mono`, 1.05 rem, gris, en formato 24 h;
   - la campana (solo si faltan permisos de notificación);
   - el botón de tema;
   - el **botón principal azul** de la pantalla ("+ Nuevo viaje");
   - el **logo CMI** con su separador;
   - el **menú de usuario**.
3. **Menú de usuario:**
   - **El botón** es una píldora con borde, avatar circular **naranja** de 28 px con las iniciales en blanco y el nombre recortado con "…".
   - **El panel** se abre a la derecha (290 px, sombra) con: nombre en negrita; correo y rol en gris; selector de centro (solo el administrador global); "Cambiar contraseña" y "Cerrar sesión", separados por líneas.

### 7.3 Tarjeta (`.tarjeta`)
- Fondo `--superficie`, borde de 1 px `--borde`, radio de 8 px, relleno de 1 rem y `--sombra`.
- Por dentro es un grid con 0.75 rem de separación.
- `.tarjeta__titulo`: flex con el título a la izquierda y las acciones a la derecha; hace wrap si no cabe.
- **Contador bajo los filtros:** "3 de 12 empresas", en 0.88 rem gris.

### 7.4 Botones
| Variante | Aspecto |
|---|---|
| `.boton` (principal) | Fondo `--acento` y texto blanco, 0.86 rem / 600, relleno de 0.42 rem / 0.8 rem y radio de 6 px. Ícono de 16 px a la izquierda, separado por 0.4 rem. Hover: `--acento-hover` |
| `.boton--secundario` | Fondo `--acento-suave` y texto `--acento-texto-suave` |
| `.boton--fantasma` | Transparente, borde `--borde-fuerte` y texto normal (para Cancelar, Exportar y Volver) |
| `.boton--peligro` | Rojo `#dc2626` ("Detenido") |
| `.boton--exito` | Verde `#16a34a` ("Reanudó") |
| `.boton-icono` | Cuadrado de 32×32 px con borde `--borde-fuerte`, ícono de 16 px en gris. Hover: fondo suave y texto normal |
| `.boton-icono--peligro` | En hover, el ícono y el borde se ponen rojos (borrar) |
| Deshabilitado | `opacity: .5` y `cursor: not-allowed` |

Todo botón solo con ícono lleva `title` y `aria-label`, por ejemplo "Editar" o "Borrar".

### 7.5 Pestañas (`.pestana`)
- Texto gris de 0.9 rem / 600, sin fondo y con una línea inferior de 2 px.
- **Activa:** texto y línea en azul `--acento` (en modo noche: texto índigo claro).
- La última pestaña es "+ Nuevo grupo", en azul y con peso 500.
- Toda la fila tiene una línea inferior `--borde`.

### 7.6 Chips de categoría (`.chip`)
- **Base:** píldora con borde `--borde-fuerte`, relleno de 0.3 rem / 0.75 rem y 0.85 rem; adelante, un **punto** de 0.55 rem del color del proceso.
- **Activo:** se rellena con el color del proceso, el texto pasa a blanco y el punto también.
- **Conteo:** mini píldora con fondo `rgb(0 0 0/.08)`; si el chip está activo, `rgb(255 255 255/.22)`.
- **Hover:** el borde toma el color del proceso.

### 7.7 Insignias y estados
| Clase | Aspecto |
|---|---|
| `.insignia` | Píldora rellena con el color del proceso y texto blanco de 0.74 rem / 600 |
| `.insignia--tenue` | La misma, con `opacity: .45` |
| `.estado--activo` | Píldora con contorno verde y texto verde, "Activo" |
| `.estado--inactivo` | Contorno y texto grises, "Inactivo" |
| `.estado--lista-negra` | Píldora roja rellena con texto blanco |
| `.estado-ruta` | Texto verde con un **punto** verde de 0.5 rem adelante: "En ruta" |
| `.etiqueta` | Mini píldora azul suave, por ejemplo "tú" o "trabajando aquí" |

### 7.8 Tablas (`.tabla`)
- **Contenedor:** `.tabla-contenedor` con scroll horizontal.
- **Encabezado:** MAYÚSCULAS de 0.7 rem en gris, con una línea inferior `--borde-fuerte`.
- **Celdas:** relleno de 0.5 rem, línea inferior `--borde`, alineación vertical al centro; los números van a la derecha (`.num`).
- **Hover de fila:** `--superficie-hover`.
- **Ordenar:** el encabezado es un botón con el ícono A→Z / Z→A en azul.
- **Celda principal:**
  - el dato fuerte en `<strong>`;
  - debajo, un subtexto `.sub` de 0.76 rem gris con un mini ícono de 12 px (teléfono, comentario o empresa).
- **Filas de proceso:** llevan una **franja de 4 px del color del proceso** en el borde izquierdo (`box-shadow: inset 4px 0 0 var(--color-proceso)`).
- **Estados de fila:**
  - `--aviso`: fondo ámbar muy suave;
  - `--critico`: fondo rojo suave que **parpadea** (ver §8);
  - `--lista-negra`: rojo suave fijo.
- **Columna de acciones:** a la derecha, con botones-ícono separados 0.35 rem.
- **Fila desplegable** (detalle en solo lectura):
  - Al hacer clic, la fila toma el fondo hover y debajo aparece una fila con fondo `--superficie-2`.
  - Ese detalle tiene dos columnas, datos (3fr) y comentarios (2fr), separadas por una línea vertical.
  - Datos en rejilla: `dt` en MAYÚSCULAS de 0.7 rem y `dd` de 0.88 rem.
  - El detalle ocupa el ancho visible aunque la tabla tenga scroll (`position: sticky; left: 0; width: 100cqw`).
  - Con 860 px o menos (container query), pasa a una sola columna.
- **Vacío:** texto centrado gris con 1.5 rem de relleno ("No hay viajes en ruta…").

### 7.9 KPIs (`.kpi`)
- **Grilla:** `repeat(auto-fit, minmax(180px, 1fr))`.
- **Tarjeta:**
  - cabecera con un ícono de 16 px y una etiqueta de 0.78 rem en gris;
  - **cifra grande** de 1.9 rem / 600 con números tabulares;
  - nota de 0.75 rem en gris.
- `.kpi--critico`: la cabecera se pone roja.

### 7.10 Control segmentado (`.segmentado`)
Botones pegados (Hoy, Esta semana, Este mes, Este año) con un borde común y un separador vertical entre ellos. El seleccionado lleva fondo azul suave, texto azul oscuro y peso 600 (`aria-pressed="true"`).

### 7.11 Formularios
- **Campo:** `.campo` es un grid con etiqueta arriba (0.82 rem / 600, gris) y el control abajo.
- **Controles:** fondo `--superficie-2`, borde `--borde-fuerte`, radio de 6 px, relleno de 0.42 rem / 0.55 rem y peso 400.
- **Foco:** contorno azul de 2 px separado 1 px (`outline`). Aplica a todo lo enfocable.
- **Formularios en rejilla:** `.rejilla`, con `repeat(auto-fit, minmax(240px, 1fr))`. `.campo--ancho` ocupa toda la fila.
- **Grupos:**
  - `.grupo-campos` y `.grupo-casillas` son `fieldset` con borde suave y una leyenda en gris;
  - las casillas van con un punto de color si son procesos.
- **Interruptor Activo/Inactivo:** pista de 40×22 px gris, con una perilla blanca de 16 px.
  - Encendido: la pista se pone verde y la perilla se desliza 18 px (transición de 0.2 s).
  - Al lado va el texto "Activo" o "Inactivo".
- **Mensajes:**
  - `.nota`: gris;
  - `.aviso`: ámbar y en negrita;
  - `.error`: rojo y en negrita;
  - `.error--barra`: barra roja suave con un botón X.
- **Filtros (estilo Excel):**
  - Van en una rejilla con `repeat(auto-fill, minmax(175px, 1fr))`.
  - Cada control ocupa el ancho de su columna, y si el texto es largo se recorta con "…".
  - Se acumulan entre sí, y hay un botón fantasma "Quitar filtros" con el ícono `FilterX` y el número de filtros activos.
- **Buscador con sugerencias:**
  - Lista flotante con sombra; la opción activa lleva fondo azul suave.
  - Una vez elegido, queda una caja con borde verde.

### 7.12 Modal (`.modal`)
- **Fondo:** velo oscuro (`--velo`) y contenido centrado.
- **Caja:** superficie con radio de 10 px, relleno de 1.25 rem, alto máximo de 92 vh con scroll y sombra grande.
- **Partes:**
  - cabecera con ícono de 18 px, título h2 y botón X a la derecha;
  - cuerpo en grid con 0.9 rem de separación;
  - pie alineado a la derecha: **Cancelar** (fantasma) y **Guardar** (principal).
- **Escape** cierra solo el modal de arriba (hay una pila de modales).
- **Ancho:** 760 px por defecto; 460–620 px en formularios cortos.

### 7.13 Alertas (`.alerta`)
- **Tarjeta horizontal:** fondo ámbar suave, borde ámbar y **borde izquierdo de 4 px del color del proceso**.
- **Contenido:** ícono `AlertTriangle` ámbar, texto en negrita y, a la derecha, el tiempo y un botón para descartar.
- **`.alerta--urgente`:** fondo y borde rojos suaves, con el ícono en rojo.

### 7.14 Cronómetro
- **Tiempo** en monoespaciada, 1.08 rem / 600, con un ícono adelante.
- **Color según el nivel:**
  - normal: azul;
  - aviso: ámbar;
  - crítico: rojo.
- **Debajo,** el siguiente paso ("Llamar al motorista") en 0.78 rem.

### 7.15 Gráficas
- **Un solo tono de dato** (`--dato`, el azul validado); el color del proceso aparece solo como **punto** junto al nombre.
- **Barras horizontales (`.barras`):**
  - nombre de 140–220 px a la izquierda, pista con guías verticales cada 25 % (degradado de 1 px) y barra de 14 px con la punta derecha redondeada;
  - el valor va al final y, en hover, sale un tooltip oscuro con el valor y el % del total.
- **Rankings (`.top`):**
  - el número de posición va en un círculo gris; **el #1 va en naranja CMI con texto blanco**;
  - después vienen el nombre en negrita con un subdato gris, una barra fina de 10 px y el valor en negrita a la derecha.
- **Horas del día (`.horas`):**
  - 24 columnas de 150 px de alto, con opacidad 0.55;
  - **la hora pico va a opacidad 1**;
  - hay una etiqueta cada 3 horas.

### 7.16 Pantalla principal "en vivo" (cabecera de Monitoreo)
Es la pieza más reconocible del sistema:
- **Franja ancha:**
  - degradado `linear-gradient(120deg, #161616 0%, #232323 60%, #2b1d0a 100%)` (negro que termina en un tinte café-naranja);
  - **borde izquierdo naranja de 6 px**, radio de 10 px y sombra `0 4px 14px rgb(0 0 0/.18)`.
- **Bloque izquierdo, de arriba abajo:**
  - **"● EN VIVO"**: el punto verde `#22c55e` late, y el texto va en naranja, 0.72 rem / 700 y `letter-spacing: .12em`;
  - el título en blanco, 1.45 rem / 700;
  - un subtítulo gris `#b5b5b5`.
- **Cifras a la derecha** (`.cifra`):
  - cajas de 6.5 rem de ancho mínimo, fondo `rgb(255 255 255/.06)` y borde `rgb(255 255 255/.1)`;
  - valor de 2.2 rem / 700 y etiqueta en MAYÚSCULAS de 0.72 rem.
- **`.cifra--alerta`:** borde rojo y fondo rojo translúcido, con el valor en rosa `#fca5a5`.
- **Debajo,** la sección **plegable** "Monitoreando: A1 · Granel · Pollo vivo", con una flecha para expandir o contraer.

### 7.17 Página de detalle de una entidad (ej. empresa)
- **Botón** fantasma "‹ Empresas" para volver.
- **Cabecera:**
  - **cuadro naranja** de 44 px con el ícono de la entidad en blanco;
  - el nombre con su estado;
  - las insignias y los comentarios;
  - a la derecha, **cifras simples** (1.6 rem) con su etiqueta gris.
- **Debajo,** una tarjeta por cada lista relacionada, con su tabla.
- **El "cuadrito" que abre la página** (`.cuadro-dependientes`):
  - botón con borde, fondo suave, ícono y número por tipo (👤 2 · 🚚 5, con íconos Lucide);
  - en hover se pone azul suave.

### 7.18 Login
- **Fondo y tarjeta:** fondo de la página y tarjeta centrada (máx. 420 px), con **borde superior naranja de 3 px**.
- **Contenido de la tarjeta, de arriba abajo:**
  - la marca;
  - el título "Iniciar sesión";
  - los campos;
  - el campo de contraseña, con un botón ojo (`Eye`/`EyeOff`) para mostrarla u ocultarla;
  - el botón azul "Entrar", a todo el ancho;
  - una nota gris.
- **Logo CMI** debajo de la tarjeta.

### 7.19 Créditos
- **Pie** centrado en gris, de 0.78 rem, con una línea superior.
- **Easter egg (opcional):** con un triple clic se abre un minijuego pixel-art con el texto del crédito en naranja y monoespaciada.

---

## 8. Movimiento y animaciones

El movimiento **informa**, no decora. Duraciones cortas y curvas suaves.

| Nombre | Dónde | Definición |
|---|---|---|
| Colapsar menú | `.app` | `transition: grid-template-columns .2s` |
| **Latido "en vivo"** | Punto verde | `@keyframes latido { 70% { box-shadow: 0 0 0 8px rgb(34 197 94/0) } 100% { box-shadow: 0 0 0 0 rgb(34 197 94/0) } }` · `1.6s infinite` (onda que se expande desde `rgb(34 197 94/.6)`) |
| **Parpadeo crítico** | Fila de unidad detenida en nivel crítico | `@keyframes parpadeo { 50% { background: var(--fila-critico-2) } }` · `1.8s ease-in-out infinite` |
| Pulso de resaltado | Caja de chips al crear un grupo | `@keyframes pulso { 50% { box-shadow: 0 0 0 6px rgb(59 130 246/.25) } }` · `1s × 4` |
| Rebote del letrero | "Selecciona los procesos…" | `@keyframes rebote { 50% { transform: translateY(-2px) } }` · `.9s × 3` |
| Interruptor | Pista y perilla | `transition: background .2s, transform .2s` |
| Barras de gráficas | Ancho y alto | `transition: width .3s / height .3s` |
| Chips | Borde y fondo | `transition: border-color .3s, background .3s` |

Se usan **sonido + notificación de Windows** en las alertas de detención (fuera de lo visual).

---

## 9. Íconos

- **Librería:** [Lucide](https://lucide.dev) (`lucide-react` 0.468), de **trazo fino**: `strokeWidth={1.75}` en el menú y en los botones-ícono, y el valor por defecto en el resto.
- **Tamaños:**
  - `TAM_ICONO = 16` (botones y textos);
  - `TAM_ICONO_MENU = 18` (menú);
  - 20 (título de la barra superior);
  - 12–14 (subtextos);
  - 22 (cabeceras de detalle).
- **Se importan SIEMPRE desde un solo archivo** (`shared/ui/iconos.ts`) con **nombres de negocio**. Así se puede cambiar el set entero en un solo lugar.
- **Íconos en uso:**

| Nombre de negocio | Lucide | Nombre de negocio | Lucide |
|---|---|---|---|
| IconoMarca | `SatelliteDish` | IconoAlerta | `AlertTriangle` |
| IconoMonitoreo | `Radar` | IconoCerrar | `X` |
| IconoEstadisticas | `BarChart3` | IconoViaje | `Route` |
| IconoHistorial | `History` | IconoInfo | `Info` |
| IconoMotoristas | `Users` | IconoSeleccionar | `MousePointerClick` |
| IconoUnidades | `Truck` | IconoLimpiar | `RotateCcw` |
| IconoEmpresas | `Building2` | IconoAnterior / Siguiente | `ChevronLeft` / `ChevronRight` |
| IconoPlanteles | `MapPin` | IconoActividad | `Activity` |
| IconoConfiguracion | `Settings` | IconoDetenido | `CirclePause` |
| IconoAgregar | `Plus` | IconoCalendario | `CalendarDays` |
| IconoLuna / IconoSol | `Moon` / `Sun` | IconoMapa | `Map` |
| IconoCampana | `Bell` | IconoComentario | `MessageSquare` |
| IconoOcultarMenu / Mostrar | `PanelLeftClose` / `PanelLeftOpen` | IconoAjustes | `Settings2` |
| IconoDetener | `Pause` | IconoExpandir / Contraer | `ChevronDown` / `ChevronUp` |
| IconoReanudar | `Play` | IconoEnlace | `ExternalLink` |
| IconoEditar | `Pencil` | IconoEnviar | `Send` |
| IconoLlegada | `Flag` | IconoExcel / IconoPdf | `FileSpreadsheet` / `FileText` |
| IconoBorrar | `Trash2` | IconoEnVivo | `Radio` |
| IconoListaNegra | `Ban` | IconoOrdenAZ / ZA | `ArrowDownAZ` / `ArrowDownZA` |
| IconoQuitarBloqueo | `ShieldCheck` | IconoQuitarFiltros | `FilterX` |
| IconoTelefono | `Phone` | IconoVer / IconoOcultar | `Eye` / `EyeOff` |
| IconoCronometro | `Timer` | IconoUsuarios | `UserCog` |
| IconoRoles | `KeyRound` | IconoCentros | `Network` |
| IconoSalir | `LogOut` | IconoCandado | `Lock` |
| IconoPerfil | `CircleUser` | IconoCopiar | `Copy` |
| IconoMonitoreadoPor | `UserCheck` | IconoTop | `Trophy` |
| IconoReloj | `Clock` | | |

---

## 10. Accesibilidad y detalles finos

- Todo botón con solo ícono lleva `title` y `aria-label`.
- Foco visible en todo lo enfocable: `outline: 2px solid var(--acento); outline-offset: 1px`.
- Los colores de proceso pasan el contraste con texto blanco en ambos modos (tonos "600").
- Los números se alinean con `tabular-nums` (no "bailan" al cambiar).
- Las listas largas recortan con "…" y muestran el texto completo en `title`.
- `aria-pressed` en los controles segmentados, `aria-expanded` en lo desplegable y `aria-current="page"` en el menú.
- Las tablas anchas hacen scroll horizontal dentro de su tarjeta, nunca en toda la página.

---

## 11. Convenciones de nombres (CSS)

- Nombres de clases **en español**, al estilo BEM: `bloque`, `bloque__parte` y `bloque--variante`. Por ejemplo: `.menu__item--activo`, `.tarjeta__titulo`, `.cifra--alerta`.
- Variables CSS en español: `--fondo`, `--superficie`, `--texto-suave`, `--acento`, `--peligro`, `--marca`.
- Una sola hoja global, `styles.css`, organizada por secciones con comentarios `/* ---------- Tablas ---------- */`.
- El color por elemento se pasa con una variable local (`--color-proceso`), no con clases por color.

---

## 12. Cómo replicarlo en otro sistema (receta)

1. **Copia estos archivos** del proyecto COC Panel:
   - `frontend/src/styles.css`: todo el sistema visual;
   - `frontend/src/shared/ui/iconos.ts`: el mapa de íconos (cambia los nombres de negocio por los de tu sistema);
   - `frontend/src/shared/ui/paleta.ts`: los 16 colores de categoría;
   - `frontend/src/shared/hooks/useTema.ts` y `usePersistente.ts`: el modo día/noche;
   - `frontend/src/shared/ui/Modal.tsx`, `BotonIcono.tsx`, `Estado.tsx` (insignia, estado e interruptor) y `Filtros.tsx`;
   - `frontend/public/favicon.svg` (cámbiale el pictograma), `cmi-logo.png` y `cmi-logo-blanco.png`.
2. **Dependencias:** `react`, `react-dom`, `lucide-react`, Vite y TypeScript.
3. **Estructura de `App`:** `<div className="app">` que contiene `<aside className="menu">` y `<div className="principal">`, y dentro de este `<header className="barra-superior">` y `<main className="contenido">`.
4. **Menú en un arreglo de grupos** (`navegacion.ts`): `{ grupo, items: [{ id, etiqueta, icono }] }`.
5. **Cada pantalla son tarjetas.** Su estructura: título y acciones → filtros → contador → tabla, y los formularios van en modales.
6. **Mantén las 5 reglas de la §1:**
   - sin emojis;
   - naranja = marca y azul = acción;
   - color con significado;
   - día y noche;
   - densidad media.
7. **Prueba rápida de que "se parece":**
   - menú negro con ítem activo de barra naranja;
   - avatar naranja;
   - logo CMI que cambia en modo noche;
   - tablas con encabezados en MAYÚSCULAS grises;
   - el punto "en vivo" que late.

---

## 13. Bloque de variables para copiar

```css
:root, :root[data-tema='claro'] {
  color-scheme: light;
  --fondo:#f1f5f9; --superficie:#ffffff; --superficie-2:#f8fafc; --superficie-hover:#f1f5f9;
  --borde:#e2e8f0; --borde-fuerte:#cbd5e1; --texto:#0f172a; --texto-suave:#64748b;
  --acento:#1d4ed8; --acento-hover:#1e40af; --acento-suave:#e0e7ff; --acento-texto-suave:#1e3a8a;
  --dato:#2563eb; --peligro:#dc2626; --peligro-fondo:#dc2626; --aviso:#b45309;
  --exito:#15803d; --exito-fondo:#16a34a;
  --fila-aviso:#fffbeb; --fila-critico:#fef2f2; --fila-critico-2:#fee2e2;
  --alerta-fondo:#fffbeb; --alerta-borde:#fde68a; --alerta-urgente-fondo:#fef2f2; --alerta-urgente-borde:#fecaca;
  --sombra:0 1px 3px rgb(15 23 42 / .08), 0 1px 2px rgb(15 23 42 / .04); --velo:rgb(15 23 42 / .5);
}
:root[data-tema='oscuro'] {
  color-scheme: dark;
  --fondo:#0b1220; --superficie:#111a2e; --superficie-2:#0f1729; --superficie-hover:#16213a;
  --borde:#22304b; --borde-fuerte:#2f3f60; --texto:#e6ebf5; --texto-suave:#9aa8c1;
  --acento:#3b82f6; --acento-hover:#2563eb; --acento-suave:#1e2a4a; --acento-texto-suave:#c7d2fe;
  --dato:#3b82f6; --peligro:#f87171; --peligro-fondo:#dc2626; --aviso:#fbbf24;
  --exito:#4ade80; --exito-fondo:#16a34a;
  --fila-aviso:rgb(251 191 36 / .1); --fila-critico:rgb(248 113 113 / .12); --fila-critico-2:rgb(248 113 113 / .24);
  --alerta-fondo:#2a230f; --alerta-borde:#5c4a14; --alerta-urgente-fondo:#2c1416; --alerta-urgente-borde:#6b2125;
  --sombra:0 1px 3px rgb(0 0 0 / .4); --velo:rgb(0 0 0 / .65);
}
:root {
  --marca:#f39200; --menu-fondo:#161616; --menu-texto:#e5e5e5; --menu-suave:#8f8f8f;
  --menu-activo:#262626; --menu-borde:#232323;
  --radio:8px; --ancho-menu:232px; --ancho-menu-colapsado:64px;
  font-family:'Segoe UI','Inter',system-ui,-apple-system,sans-serif;
}
```
