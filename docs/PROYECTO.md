# COC Panel · Descripción del proyecto

> **Lee este archivo antes de hacer cualquier cambio.** Resume qué es el proyecto, cómo está organizado y las reglas para hacerlo crecer, para no tener que leer todo el código cada vez.
> Historial de cambios: [BITACORA_CAMBIOS.md](BITACORA_CAMBIOS.md).
> Versión: **0.2.0** · Última actualización: **2026-11-28**

## 1. Qué es

Herramienta web **local** para el Centro de Operaciones y Control (COC) de CMI. Tiene estas secciones:

| Sección | Qué hace |
|---------|----------|
| 🛰️ **Monitoreo** | Tarjetas de resumen (en ruta, detenidos, hoy, semana, mes, año, y por proceso). Pestañas: **Todos** más los grupos que crea el usuario. Chips de procesos y tabla única de viajes en ruta con **⏸ Detenido** (cronómetro con avisos), ✎ editar y 🏁 llegó (con comentario final) |
| 📜 **Historial** | Viajes finalizados con filtros (proceso, motorista, empresa, unidad, con o sin detenciones, fechas de salida y llegada), totales de detención, editar y borrar |
| 👤 **Motoristas** | Alta y edición (nombres, apellidos, DNI, teléfono, empresa, procesos autorizados), Activo / Inactivo y **lista negra** con historial |
| 🚛 **Catálogos** | **Unidades** (placa, registro, tipo, empresa, proceso), **Empresas** (nombre y procesos) y **Planteles** (nombre y rol Origen/Destino por proceso) |
| ⚙️ **Configuración** | **Procesos** (nombre, color con paleta, hex o rueda; estado) y **Tiempos del cronómetro** (regla global y por proceso) |

Además:
- **Modo día / noche** (🌙 / ☀️).
- Las **alertas de detención** funcionan en cualquier sección.
- El botón **🚚 Nuevo viaje** está siempre visible.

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
│  ├─ migrations/  001_esquema_inicial.sql · 002_catalogos_y_reglas.sql   (orden, una sola vez)
│  └─ seeds/       001_datos_demo.sql   (FICTICIOS; solo si CARGAR_DATOS_DEMO=true)
├─ docs/           PROYECTO.md (este) · BITACORA_CAMBIOS.md
└─ apps/
   ├─ api/src/
   │  ├─ main.ts                raíz de composición
   │  ├─ servidor.ts            Fastify + /api + errores
   │  ├─ config/entorno.ts      variables de entorno (Zod)
   │  ├─ shared/                errores, Reloj, validacion, BaseDeDatos, migraciones, traducirErrorPg, esquemas http
   │  └─ modulos/<slice>/       dominio/ · aplicacion/ · infraestructura/ · http/ (opcional) · index.ts
   └─ web/src/
      ├─ app/                   App.tsx (cabecera, navegación, datos compartidos, alertas) y Vista*.tsx (pantallas)
      ├─ shared/                api/http · hooks (useCarga, useTema, useAhora, usePersistente) · lib (texto, formato, avisos) · ui (Modal, SelectorColor, paleta, Estado)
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
| `tipo_unidad` | Catálogo (seed) |
| `unidad` | placa única, `numero_registro` opcional, tipo, empresa, **un** proceso |
| `motorista` | nombre1, nombre2?, apellido1, apellido2?, `nombre_completo` (generada), DNI único, teléfono, empresa |
| `motorista_proceso` | Procesos autorizados (N:M) |
| `motorista_bloqueo` | Lista negra con historial; un solo bloqueo abierto por motorista |
| `ubicacion` (plantel) / `ubicacion_proceso` | Rol ORIGEN/DESTINO por proceso |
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
| Unidades | `GET/POST /unidades` · `PUT/DELETE /unidades/:id` · `GET /tipos-unidad` |
| Planteles | `GET/POST /planteles` · `PUT/DELETE /planteles/:id` |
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
`apps/web/src/features/<nombre>/` con `api.ts`, los tipos, la lógica pura (con prueba) y los componentes. La pantalla se compone en `app/`. Para ventanas usar `shared/ui/Modal`; para cargar datos, `useCarga`.

### Agregar a la paleta
`apps/web/src/shared/ui/paleta.ts`. Usar tonos "600" para que se lean con texto blanco en ambos modos.

## 8. Desarrollo sin Docker (opcional)
Con Node 20 o superior: `cd apps/api; npm install; $env:DATABASE_URL="postgres://coc:<clave>@localhost:5433/coc"; npm run dev`. En otra terminal: `cd apps/web; npm install; npm run dev` (http://localhost:5173). Pruebas: `npm test` en cada app.

## 9. Seguridad y datos
- Los datos de demo son **ficticios**. No poner placas, motoristas ni DNI reales en el repositorio.
- `.env` no se sube a GitHub.
- Antes de usar datos reales fuera de este equipo, hace falta la aprobación de SAI y de TI.
- Todavía **no hay usuarios ni login** (uso local).

## 10. Próximos pasos sugeridos
1. Confirmar si los **tipos de unidad** se restringen por proceso, y administrarlos desde la interfaz.
2. Exportar el historial a Excel/CSV y reportes por rango (viajes por proceso, detenciones por transportista).
3. Retomar el "Excel de hoy" por proceso (la plantilla ya está en la base).
4. Remolque (cabezal + remolque) y viajes con varios destinos.
5. Formulario para guardias (QR por portón).
6. Usuarios y roles antes de salir a la red o a la nube.
