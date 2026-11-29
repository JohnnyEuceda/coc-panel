# COC Panel · Descripción del proyecto

> **Lee este archivo antes de hacer cualquier cambio.** Resume qué es el proyecto, cómo está organizado y las reglas para hacerlo crecer, para no tener que leer todo el código cada vez.
> Historial de cambios: [BITACORA_CAMBIOS.md](BITACORA_CAMBIOS.md).
> Versión: **0.4.1** · Última actualización: **2026-11-29**

## 1. Qué es

Herramienta web **local** para el Centro de Operaciones y Control (COC) de CMI. Se navega con un **menú lateral ocultable** organizado así:

| Grupo | Sección | Qué hace |
|-------|---------|----------|
| Operación | **Monitoreo** | Tarjetas de alerta, pestañas (**Todos** más los grupos del usuario), chips de procesos y tabla de viajes en ruta con **Detenido** (cronómetro con avisos), editar y **llegó** (con comentario final). **Al tocar un viaje se despliega** en modo lectura con su **bitácora de comentarios** |
| Operación | **Estadísticas** | Periodo (hoy, semana, mes, año), indicadores, barras de viajes por proceso y tabla de detalle |
| Operación | **Historial de viajes** | Viajes finalizados con filtros (proceso, motorista, empresa, unidad, detenciones, **salida desde**, **llegada hasta**). Viaje desplegable con comentarios; editar y borrar |
| Catálogos | **Motoristas** | Nombres, apellidos, DNI, teléfono, empresa y procesos autorizados; Activo / Inactivo; **lista negra** con historial |
| Catálogos | **Unidades** | Placa, registro, tipo (editable con ⚙), empresa y proceso. **Acceso GPS opcional** (plataforma, usuario y contraseña **cifrada**), visible solo en el formulario |
| Catálogos | **Empresas** | Nombre, procesos y comentarios |
| Catálogos | **Planteles** | Nombre, **tipo** (editable con ⚙), latitud, longitud, link del mapa, comentarios y rol Origen/Destino por proceso |
| Sistema | **Configuración** | **Procesos** (nombre, color por paleta, hex o rueda; estado) y **tiempos del cronómetro** (regla global y por proceso). Pie con el crédito del desarrollador (**triple clic → easter egg** *Camioncito COC*) |

Los catálogos tienen **filtros tipo Excel**: se acumulan, el nombre se ordena A→Z o Z→A con un clic, y hay un botón **Quitar filtros**.

**Exportar Excel/PDF de la vista actual** (con filtros y orden aplicados) en Motoristas, Unidades, Empresas, Planteles e Historial. El Historial exporta todas las páginas. Utilidad única en `shared/lib/exportar.ts`; las librerías se cargan solo al exportar. Unidades **nunca** exporta credenciales GPS.

**Monitoreo** tiene una cabecera propia (franja negra con acento naranja, indicador EN VIVO y cifras grandes) para distinguirse de las pantallas de catálogo y configuración.

Además:
- **Modo día / noche**.
- El **sonido y la notificación** de detención funcionan en cualquier sección; las **tarjetas de alerta** solo se ven en Monitoreo.
- El menú muestra junto a Monitoreo cuántas unidades están detenidas.
- El botón **Nuevo viaje** está siempre en la barra superior.

### Diseño visual
- **Iconos:** Lucide (trazo fino), importados **solo** desde `apps/web/src/shared/ui/iconos.ts` con nombres de negocio (`IconoDetener`, `IconoLlegada`…). **No usar emojis en la interfaz.**
- **Identidad CMI:**
  - **Naranja `--marca: #f39200`** (siempre naranja) en el ícono de la app, el favicon y la sección activa del menú.
  - **Menú lateral negro mate** (`#161616`) en ambos modos.
  - **Logo CMI** en la barra superior: `public/cmi-logo.png` (gris) en modo día y `public/cmi-logo-blanco.png` (gris en blanco) en modo noche. El cambio lo hace CSS con `data-tema`.
- **Colores de la interfaz:** tokens CSS en `styles.css` (`--acento` azul, `--dato`, `--peligro`…) para cada tema. Las gráficas usan `--dato`, un azul validado con el validador de color (`#2563eb` en modo día y `#3b82f6` en modo noche).
- **Colores de proceso:** 16 tonos "600" en `shared/ui/paleta.ts`. Todos admiten texto blanco.

Objetivo a largo plazo: crecer hasta la plataforma completa del COC (formularios para guardias, reportería, usuarios) y poder publicarla en la nube.

## 2. Encender y apagar

Requisito: **Docker Desktop** abierto. No hace falta Node instalado en el equipo.

| Archivo | Qué hace |
|---------|----------|
| `iniciar.bat` | Crea `.env` si no existe (con clave aleatoria), construye, levanta y abre http://localhost:8080 |
| `detener.bat` | Apaga los contenedores. **Los datos se conservan** |
| `ver-logs.bat` | Muestra los logs en vivo |
| `borrar-datos.bat` | ⚠️ Borra la base de datos completa (pide escribir BORRAR) |

Puertos (configurables en `.env`): web **8080**, PostgreSQL **5433**, ambos solo en `127.0.0.1`. Zona horaria del COC: `ZONA_HORARIA` (por defecto America/Tegucigalpa).

## 3. Tecnologías

| Capa | Tecnología |
|------|------------|
| Base de datos | PostgreSQL 16 |
| API | Node.js 20 + TypeScript + Fastify + Zod + `pg` (sin ORM) |
| Frontend | React 18 + TypeScript + Vite (sin librerías de UI) |
| Servidor web | nginx (sirve el frontend y redirige `/api` a la API) |
| Pruebas | Vitest. Corren al construir la imagen; si fallan, no se construye |
| Empaquetado | Docker + Docker Compose |

## 4. Arquitectura

### 4.1 Principios
- **Vertical slices:** el código se agrupa **por funcionalidad**. Una funcionalidad nueva es una carpeta nueva.
- **Clean Architecture dentro de cada slice:** `dominio` ← `aplicacion` ← `infraestructura` / `http`. El dominio no conoce Postgres ni HTTP.
- **SOLID:**
  - Un caso de uso por clase. Los CRUD agrupan sus clases en `CasosDeUsoX.ts`.
  - Los módulos se suman sin tocar los existentes.
  - Puertos pequeños.
  - Las dependencias se inyectan en la **raíz de composición** (`apps/api/src/main.ts`).
- **Los slices no se importan entre sí.** Si un slice necesita un dato de otro, define su propio puerto. Ejemplos: `ConsultaEmpresas` en motoristas, `ConsultaReglasViaje` en viajes, `ConsultaViajes` en detenciones.

### 4.2 Slices de la API (`apps/api/src/modulos/`)
| Slice | Responsabilidad |
|-------|-----------------|
| `procesos` | CRUD de procesos (nombre, color, estado) |
| `grupos` | Pestañas del usuario y sus procesos |
| `empresas` | Empresas y procesos que atienden; impide quitar procesos en uso |
| `motoristas` | Motoristas, procesos autorizados, lista negra |
| `unidades` | Unidades y tipos de unidad |
| `planteles` | Planteles (tabla `ubicacion`) y su rol por proceso |
| `catalogos` | Opciones del formulario de viaje para un proceso (solo lo que cumple las reglas) |
| `viajes` | Registrar, editar, finalizar, borrar, listar en ruta e **historial**; **reglas de coherencia** |
| `detenciones` | Cronómetro (iniciar / finalizar) y umbrales |
| `resumen` | Conteos por proceso y totales |

### 4.3 Estructura de carpetas
```
coc-panel/
├─ iniciar.bat · detener.bat · ver-logs.bat · borrar-datos.bat
├─ docker-compose.yml · .env.example
├─ db/
│  ├─ migrations/  001_esquema_inicial · 002_catalogos_y_reglas · 003_paleta_zen · 004_paleta_original · 005_planteles_comentarios   (orden, una sola vez)
│  └─ seeds/       001_datos_demo.sql   (FICTICIOS; solo si CARGAR_DATOS_DEMO=true)
├─ docs/           PROYECTO.md (este) · BITACORA_CAMBIOS.md
└─ apps/
   ├─ api/src/
   │  ├─ main.ts                raíz de composición
   │  ├─ servidor.ts            Fastify + /api + errores
   │  ├─ config/entorno.ts      variables de entorno (Zod)
   │  ├─ shared/                errores, Reloj, validacion, Cifrador/CifradorAes, catalogoSimple (CRUD id+nombre reutilizable), BaseDeDatos, migraciones, traducirErrorPg, esquemas http
   │  └─ modulos/<slice>/       dominio/ · aplicacion/ · infraestructura/ · http/ (opcional) · index.ts
   └─ web/src/
      ├─ app/                   App.tsx (menú, barra superior, datos compartidos, alertas) · navegacion.ts (secciones del menú) · MenuLateral.tsx · Vista*.tsx
      ├─ public/                favicon.svg
      ├─ shared/                api (http, catalogoSimple) · hooks (useCarga, useFiltros, useTema, useAhora, usePersistente) · lib (texto, formato, avisos) · ui (iconos, BotonIcono, Filtros, GestorCatalogo, Modal, SelectorColor, paleta, Estado)
      └─ features/<feature>/    api.ts · tipos · lógica pura (+ .test.ts) · componentes
```

### 4.4 Flujo de una petición
`React (features/*/api.ts)` → `nginx /api` → `Fastify (index.ts o http/)` → Zod valida la forma → **caso de uso** → reglas del **dominio** → **repositorio** → PostgreSQL.
Errores del dominio: `NoEncontrado` → 404, `Conflicto` → 409, `DatosInvalidos` → 400. Los errores de Postgres se traducen a esos mismos tipos con mensajes claros (`traducirErrorPg.ts`).

### 4.5 Decisiones importantes
| Decisión | Por qué |
|----------|---------|
| Reglas de viaje en el **dominio** (`validarCoherencia`) con un puerto que trae los "hechos" | Probables sin base de datos y con mensajes claros |
| El formulario solo ofrece opciones válidas (slice `catalogos`) y la API vuelve a validar | Doble seguridad: la interfaz guía y la API protege |
| Al editar, un motorista o unidad que no cambió no se revisa por estado | Para poder corregir viajes viejos aunque hoy estén inactivos o en lista negra |
| Lista negra como **historial** (`motorista_bloqueo`), no como un simple sí/no | Queda registro de quién, cuándo y por qué |
| `nombre_completo` es columna **generada** | La mantiene la base; no puede quedar desincronizada |
| Plantel con rol por proceso (`ubicacion_proceso`) | Un plantel puede ser origen en un proceso y destino en otro sin duplicarlo |
| Borrar algo en uso → 409 "desactívalo" | No se pierden viajes históricos; para eso existe Inactivo |
| Pestaña "Todos" filtra localmente; los grupos se guardan en la base | Todos es una vista rápida; los grupos son configuración |
| Alertas vigilan todos los procesos activos, en cualquier pantalla | No se pierde un aviso por estar en el historial |
| Las detenciones se guardan en la base y el cliente corrige su reloj con `servidorAhora` | El cronómetro sobrevive recargas y todos ven la misma hora |

## 5. Base de datos (3FN)

```mermaid
erDiagram
    grupo ||--o{ grupo_proceso : incluye
    proceso ||--o{ grupo_proceso : ""
    empresa ||--o{ empresa_proceso : atiende
    proceso ||--o{ empresa_proceso : ""
    empresa ||--o{ unidad : posee
    empresa ||--o{ motorista : emplea
    proceso ||--o{ unidad : "pertenece a (1)"
    tipo_unidad ||--o{ unidad : clasifica
    motorista ||--o{ motorista_proceso : "autorizado en"
    proceso ||--o{ motorista_proceso : ""
    motorista ||--o{ motorista_bloqueo : "lista negra"
    ubicacion ||--o{ ubicacion_proceso : "rol ORIGEN/DESTINO"
    proceso ||--o{ ubicacion_proceso : ""
    proceso ||--o{ viaje : engloba
    unidad ||--o{ viaje : realiza
    motorista ||--o{ viaje : conduce
    ubicacion ||--o{ viaje : "origen / destino"
    estado_viaje ||--o{ viaje : estado
    viaje ||--o{ detencion : registra
    proceso ||--o{ umbral_detencion : "regla propia"
```

| Tabla | Notas |
|-------|-------|
| `proceso` | nombre único, color hex, `activo`, `orden`, `plantilla_bitacora` (reservada, sin uso en la interfaz) |
| `grupo` / `grupo_proceso` | Pestañas del usuario (N:M) |
| `empresa` / `empresa_proceso` | Solo nombre + procesos que atiende |
| `tipo_unidad` / `tipo_ubicacion` | Catálogos simples editables desde los formularios (nombre único, código opcional) |
| `unidad` | placa única, `numero_registro` opcional, tipo, empresa, **un** proceso, `gps_plataforma`, `gps_usuario` y `gps_contrasena_cifrada` (AES-256-GCM) |
| `motorista` | nombre1, nombre2?, apellido1, apellido2?, `nombre_completo` (generada), DNI único, teléfono, empresa |
| `motorista_proceso` | Procesos autorizados (N:M) |
| `motorista_bloqueo` | Lista negra con historial; un solo bloqueo abierto por motorista |
| `ubicacion` (plantel) / `ubicacion_proceso` | Tipo, latitud y longitud (las dos o ninguna), `enlace_mapa` (http/https), `comentarios`. Rol ORIGEN/DESTINO por proceso |
| `empresa` | Nombre único, `comentarios`, activo |
| `viaje_comentario` | Bitácora de comentarios del viaje (solo se agregan) |
| `estado_viaje` | EN_RUTA (1), FINALIZADO (2), CANCELADO (3) |
| `viaje` | proceso, motorista, unidad, origen, destino, salida, llegada, observaciones, `observacion_final`. **No guarda la empresa** (sale de la unidad) |
| `detencion` | Una abierta por viaje como máximo |
| `umbral_detencion` | `proceso_id NULL` = regla global |
| `schema_migraciones` | Control automático |

Cambios al esquema: **siempre en una migración nueva** (`db/migrations/003_…sql`). Nunca se edita una migración ya aplicada en algún equipo. Si el seed de demo deja de ser compatible, se actualiza para el esquema vigente.

## 6. API (prefijo `/api`)

| Recurso | Rutas |
|---------|-------|
| Salud | `GET /salud` |
| Procesos | `GET /procesos?incluirInactivos=true` · `POST /procesos` · `PUT /procesos/:id` · `DELETE /procesos/:id` |
| Grupos | `GET /grupos` · `POST /grupos` · `PUT /grupos/:id` (nombre) · `PUT /grupos/:id/procesos` · `DELETE /grupos/:id` |
| Empresas | `GET/POST /empresas` · `PUT/DELETE /empresas/:id` |
| Motoristas | `GET/POST /motoristas` · `PUT/DELETE /motoristas/:id` · `GET/POST /motoristas/:id/lista-negra` · `POST /motoristas/:id/lista-negra/levantar` |
| Unidades | `GET/POST /unidades` · `PUT/DELETE /unidades/:id` · `GET /unidades/:id/acceso-gps` (descifra; solo para el formulario) |
| Tipos (catálogo simple) | `GET/POST /tipos-unidad` · `PUT/DELETE /tipos-unidad/:id` · lo mismo en `/tipos-plantel` |
| Planteles | `GET/POST /planteles` · `PUT/DELETE /planteles/:id` |
| Comentarios de viaje | `GET/POST /viajes/:id/comentarios` |
| Catálogo de viaje | `GET /catalogos/viaje?procesoId=&motoristaId=&unidadId=&origenId=&destinoId=` (los ids opcionales fuerzan incluir los valores actuales al editar) |
| Viajes | `GET /viajes?procesoIds=&estado=` · `GET /viajes/historial?…filtros…&pagina&limite` · `GET /viajes/:id` · `POST /viajes` · `PUT /viajes/:id` · `POST /viajes/:id/finalizar {observacionFinal}` · `DELETE /viajes/:id` |
| Detenciones | `POST /viajes/:id/detenciones` · `POST /detenciones/:id/finalizar` · `GET/PUT /umbrales-detencion` |
| Resumen | `GET /resumen` |

## 7. Cómo hacerlo crecer (recetas)

### Nueva funcionalidad en la API
1. Crear `apps/api/src/modulos/<nombre>/` con `dominio/`, `aplicacion/`, `infraestructura/` e `index.ts` (y `http/` si hay muchas rutas).
2. Si necesita datos de otro slice, definir un **puerto propio** en su dominio. No importar del otro slice.
3. Exportar `crearModulo<Nombre>(db, …): ModuloHttp` y sumarlo a la lista en `main.ts`.
4. Si necesita tablas, crear `db/migrations/00N_<nombre>.sql` y, si aplica, actualizar el seed de demo.
5. Escribir pruebas de dominio en `*.test.ts`.

### Nueva feature en el frontend
1. Crear `apps/web/src/features/<nombre>/` con `api.ts`, los tipos, la lógica pura (con prueba) y los componentes.
2. Para que aparezca en el menú, agregar un item en `app/navegacion.ts` y su caso en `App.tsx`.
3. Para ventanas usar `shared/ui/Modal`; para cargar datos, `useCarga`; para acciones de tabla, `BotonIcono`; para iconos, `shared/ui/iconos.ts`.

### Agregar a la paleta
`apps/web/src/shared/ui/paleta.ts`. Usar tonos "600" para que se lean con texto blanco en ambos modos.

## 8. Desarrollo sin Docker (opcional)
Con Node 20 o superior: `cd apps/api; npm install; $env:DATABASE_URL="postgres://coc:<clave>@localhost:5433/coc"; npm run dev`. En otra terminal: `cd apps/web; npm install; npm run dev` (http://localhost:5173). Pruebas: `npm test` en cada app.

## 9. Seguridad y datos
- Los datos de demo son **ficticios**. No poner placas, motoristas ni DNI reales en el repositorio.
- `.env` no se sube a GitHub. Contiene la clave de la base y **`CLAVE_CIFRADO`**.
- **Contraseñas GPS de unidades:** se guardan cifradas (AES-256-GCM, `shared/infraestructura/CifradorAes.ts`) con `CLAVE_CIFRADO`.
  - Solo se descifran al pedir el acceso de una unidad concreta.
  - El listado nunca las devuelve.
  - Si se pierde la clave, no se pueden recuperar: hay que respaldarla aparte.
- Antes de usar datos reales fuera de este equipo, hace falta la aprobación de SAI y de TI.
- Todavía **no hay usuarios ni login** (uso local).

## 10. Hoja de ruta

### Próximos (pedidos por Johnny, pendientes de implementar)
0. **Trabajar con el acceso GPS de las unidades** (plataforma, usuario y contraseña ya se guardan). Johnny lo definirá.
1. **Detenciones por viaje:** un viaje puede tener varias detenciones. Mostrar la **lista de detenciones** (inicio, fin, duración y comentario de cada una) dentro del **detalle desplegable del viaje**, que ya existe en Monitoreo e Historial. En el Historial, opción de ver solo las detenciones. *(La base ya lo soporta: tabla `detencion` con `motivo` por registro.)*
2. **Exportar viajes con su lista de detenciones y comentarios.** La exportación de solo viajes ya existe desde la v0.4.1; falta el modo detallado.
3. Confirmar si los **tipos de unidad** se restringen por proceso, y administrarlos desde la interfaz.
4. Retomar el "Excel de hoy" por proceso (la plantilla ya está en la base).
5. Remolque (cabezal + remolque) y viajes con varios destinos.
6. Formulario para guardias (QR por portón).
7. Usuarios y roles antes de salir a la red o a la nube.

### Futuro: operadores y centros de operación ⏸ (no implementar todavía)
> **Recordatorio para Claude:** proponer esto a Johnny cuando el producto esté estable o cuando no haya más ideas en curso.

- **Centro de operación** (`centro_operacion`): COC por país; puede haber más de un centro en un país. **Id 0 = COC Honduras actual.**
- **Operador** (`operador`): el monitor que usa el sistema, asignado a un centro de operación. **Id 0 = el operador actual (Johnny).**
- Los **procesos se asignan a un centro de operación** (los actuales, al centro 0).
- **Responsabilidad de monitoreo:** registrar qué operador monitoreó cada viaje y desde cuándo hasta cuándo (traspasos por cambio de turno). Por ejemplo, una tabla `responsabilidad_monitoreo (viaje_id, operador_id, desde, hasta)`.
- **Estadísticas por operador:** viajes monitoreados, detenciones atendidas, tiempos de reacción. Se conecta con "Usuarios y roles".
