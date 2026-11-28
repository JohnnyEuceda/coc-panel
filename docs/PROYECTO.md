# COC Panel · Descripción del proyecto

> **Lee este archivo antes de hacer cualquier cambio.** Resume qué es el proyecto, cómo está organizado y las reglas para hacerlo crecer, para no tener que leer todo el código cada vez.
> Historial de cambios: [BITACORA_CAMBIOS.md](BITACORA_CAMBIOS.md).
> Última actualización: **2026-11-28**

## 1. Qué es

Herramienta web **local** para el Centro de Operaciones y Control (COC) de CMI. Primera funcionalidad:

- **Panel de viajes**: eliges uno o varios **procesos** (Granel, Pollo Vivo…) o un **grupo** (1, 2, 3 del Calendario de Monitoreo). Ves en **una sola tabla** todos los viajes en ruta, ordenados por proceso y hora de salida y diferenciados por color.
- **Cronómetro asistido de detención**: botón **⏸ Detenido** en cada viaje. El tiempo empieza a correr y el panel **avisa** (sonido, notificación de Windows y tarjeta en pantalla) al llegar a cada umbral, por ejemplo **5 min → "Llamar al motorista"** y **10 min → "Llamar al coordinador"**. **▶ Reanudó** cierra la detención.
- **Tiempos configurables** (⏱ Tiempos): hay una regla global, y cada proceso puede tener su regla propia (p. ej. Pollo Vivo, más estricto).
- **Enlace al Excel del día** por proceso, armado desde una plantilla de URL.
- **Registro de viajes** con un formulario (por ahora sustituye al reporte por WhatsApp del guardia).

Objetivo a largo plazo: crecer hasta la plataforma completa del COC (bitácoras, reportería, formularios para guardias, alertas, usuarios), y poder publicarla en la nube (Vercel + Supabase u otra).

## 2. Encender y apagar

Requisito: **Docker Desktop** abierto. No hace falta Node instalado en el equipo.

| Archivo | Qué hace |
|---------|----------|
| `iniciar.bat` | Crea `.env` si no existe (con clave aleatoria), construye, levanta y abre http://localhost:8080 |
| `detener.bat` | Apaga los contenedores. **Los datos se conservan** |
| `ver-logs.bat` | Muestra los logs en vivo |
| `borrar-datos.bat` | ⚠️ Borra la base de datos completa (pide escribir BORRAR) |

Puertos (configurables en `.env`): web **8080**, PostgreSQL **5433**, solo en `127.0.0.1`. Al puerto 5433 se pueden conectar pgAdmin, DBeaver o Power BI.

## 3. Tecnologías

| Capa | Tecnología |
|------|------------|
| Base de datos | PostgreSQL 16 |
| API | Node.js 20 + TypeScript + Fastify + Zod (validación) + `pg` |
| Frontend | React 18 + TypeScript + Vite |
| Servidor web | nginx (sirve el frontend y redirige `/api` a la API) |
| Pruebas | Vitest (corren solas al construir la imagen; si fallan, no se construye) |
| Empaquetado | Docker + Docker Compose |

## 4. Arquitectura

### 4.1 Principios
- **Vertical slices:** el código se agrupa **por funcionalidad** (`procesos`, `viajes`, `detenciones`, `catalogos`), no por tipo de archivo. Una funcionalidad nueva es una carpeta nueva.
- **Clean Architecture dentro de cada slice:** `dominio` ← `aplicacion` ← `infraestructura` / `http`. Las dependencias apuntan **hacia el dominio**; el dominio no conoce Postgres ni HTTP.
- **SOLID:**
  - *S:* un caso de uso por clase (`IniciarDetencion`, `FinalizarViaje`…).
  - *O:* se agregan módulos sin tocar los existentes (lista en `main.ts`).
  - *L / I:* puertos pequeños (`RepositorioUmbrales`, `ConsultaViajes`).
  - *D:* los casos de uso dependen de **interfaces**; las implementaciones Pg se inyectan en la raíz de composición.
- **Un solo lugar de armado:** `apps/api/src/main.ts`, la **raíz de composición**. Es el único archivo que conecta piezas concretas.

### 4.2 Estructura de carpetas
```
coc-panel/
├─ iniciar.bat · detener.bat · ver-logs.bat · borrar-datos.bat
├─ docker-compose.yml · .env.example
├─ db/
│  ├─ migrations/   001_esquema_inicial.sql …   (se aplican en orden, una sola vez)
│  └─ seeds/        001_datos_demo.sql …        (datos FICTICIOS, solo si CARGAR_DATOS_DEMO=true)
├─ docs/            PROYECTO.md (este) · BITACORA_CAMBIOS.md
└─ apps/
   ├─ api/src/
   │  ├─ main.ts              raíz de composición (arma y registra módulos)
   │  ├─ servidor.ts          Fastify + prefijo /api + manejador de errores
   │  ├─ config/entorno.ts    variables de entorno validadas con Zod
   │  ├─ shared/
   │  │  ├─ dominio/          errores (NoEncontrado, Conflicto, DatosInvalidos), Reloj
   │  │  ├─ infraestructura/db/  BaseDeDatos (pool + transacciones), migraciones, traducirErrorPg
   │  │  └─ http/             ModuloHttp (contrato de slice), manejadorErrores, esquemas
   │  └─ modulos/<slice>/
   │     ├─ dominio/          entidades, reglas puras, puertos (interfaces)
   │     ├─ aplicacion/       casos de uso
   │     ├─ infraestructura/  repositorios Postgres
   │     ├─ http/             rutas + validación de entrada (Zod)
   │     └─ index.ts          fábrica del módulo: crearModuloX(db, reloj) → ModuloHttp
   └─ web/src/
      ├─ app/App.tsx          compone las features en la pantalla
      ├─ shared/              api/http.ts, hooks (useAhora, usePersistente), lib (avisos, formato)
      └─ features/<feature>/  tipos, api, lógica pura (+ .test.ts), componentes y hooks
```

### 4.3 Flujo de una petición
`React (features/*/api.ts)` → `nginx /api` → `Fastify ruta (http/)` → valida con Zod → **caso de uso** (`aplicacion/`) → reglas del **dominio** → **repositorio** (`infraestructura/`) → PostgreSQL.
Errores: el dominio lanza `NoEncontrado` / `Conflicto` / `DatosInvalidos`, que se responden como 404 / 409 / 400. Los errores de Postgres (llave foránea, único, check) se traducen a esos mismos tipos.

### 4.4 Decisiones importantes
| Decisión | Por qué |
|----------|---------|
| Las detenciones se **guardan en la base** (no solo en el navegador) | Si recargas o cambias de equipo, el cronómetro sigue. Además queda historial para reportes |
| El cliente corrige su reloj con `servidorAhora` | Todos los cronómetros usan la misma hora |
| Los avisos ya dados se recuerdan en `localStorage` | No se repite el sonido al recargar la página |
| Umbrales: los **propios del proceso reemplazan** a los globales | Es simple y predecible. Con lista vacía, el proceso vuelve a usar la regla global |
| El listado de viajes une `detencion` en SQL | Es un *modelo de lectura*; las **escrituras** de detenciones viven solo en su slice |
| Finalizar un viaje cierra su detención abierta | No pueden quedar cronómetros huérfanos |
| El slice de detenciones define su propio puerto `ConsultaViajes` | No depende del slice de viajes (bajo acoplamiento) |
| Migraciones SQL propias, controladas en la tabla `schema_migraciones` | Sin ORM, SQL claro, fácil de llevar a Supabase |
| Puertos solo en `127.0.0.1` | Nadie de la red accede sin querer |

## 5. Base de datos (3FN)

```mermaid
erDiagram
    grupo_informe ||--o{ proceso : agrupa
    proceso ||--o{ viaje : engloba
    proceso ||--o{ umbral_detencion : "regla propia"
    proveedor ||--o{ unidad : posee
    proveedor ||--o{ motorista : emplea
    tipo_unidad ||--o{ unidad : clasifica
    tipo_ubicacion ||--o{ ubicacion : clasifica
    unidad ||--o{ viaje : realiza
    motorista ||--o{ viaje : conduce
    ubicacion ||--o{ viaje : "origen"
    ubicacion ||--o{ viaje : "destino"
    estado_viaje ||--o{ viaje : estado
    viaje ||--o{ detencion : registra
```

| Tabla | Para qué | Notas |
|-------|----------|-------|
| `grupo_informe` | Grupos 1, 2, 3 del calendario | Base para agrupar por turno (A1, A2…) |
| `proceso` | Entidad global que engloba viajes | `color`, `orden`, `plantilla_bitacora` |
| `proveedor` | Transportista o flota propia | |
| `tipo_unidad` | Cabezal, pipa, churumbul, jaulero… | `es_remolque` |
| `unidad` | Vehículo (placa única) | → proveedor, tipo |
| `motorista` | Conductor | → proveedor |
| `tipo_ubicacion` / `ubicacion` | Planta, granja, distribuidora, bodega… | lat/long para geocercas futuras |
| `estado_viaje` | EN_RUTA, FINALIZADO, CANCELADO | ids fijos |
| `viaje` | proceso + motorista + unidad + origen + destino | **No guarda el proveedor** (se deduce de la unidad, para cumplir 3FN) |
| `detencion` | Periodo detenido de un viaje | Un índice único impide dos detenciones abiertas en el mismo viaje |
| `umbral_detencion` | Minutos + mensaje del aviso | `proceso_id NULL` = regla global |
| `schema_migraciones` | Control de migraciones y semillas | Automática |

Cambios al esquema: **siempre en una migración nueva** (`db/migrations/002_…sql`). **Nunca** se edita una migración ya aplicada.

## 6. API (prefijo `/api`)

| Método | Ruta | Qué hace |
|--------|------|----------|
| GET | `/salud` | Estado de la API y lista de módulos |
| GET | `/procesos` | Procesos activos con su grupo y color |
| GET | `/catalogos` | Motoristas, unidades y ubicaciones (para formularios) |
| GET | `/viajes?procesoIds=1,2&estado=EN_RUTA` | Viajes con su detención activa, más `servidorAhora` |
| POST | `/viajes` | Registra un viaje `{procesoId, motoristaId, unidadId, origenId, destinoId, salidaEn?, observaciones?}` |
| POST | `/viajes/:id/finalizar` | Marca la llegada y cierra la detención abierta |
| POST | `/viajes/:id/detenciones` | Inicia una detención `{motivo?}` (409 si ya hay una) |
| POST | `/detenciones/:id/finalizar` | Cierra la detención `{motivo?}` y devuelve `{minutos}` |
| GET | `/umbrales-detencion` | Todas las reglas de umbrales |
| PUT | `/umbrales-detencion` | Reemplaza una regla `{procesoId \| null, umbrales:[{minutos, mensaje}]}` |

## 7. Cómo hacerlo crecer (recetas)

### Agregar una funcionalidad nueva en la API (p. ej. "bitacora")
1. Crear `apps/api/src/modulos/bitacora/` con `dominio/`, `aplicacion/`, `infraestructura/`, `http/` e `index.ts`.
2. En `index.ts`, exportar `crearModuloBitacora(db, reloj): ModuloHttp`.
3. Sumarlo a la lista `modulos` en `main.ts`. **No se toca ningún otro slice.**
4. Si necesita tablas: crear `db/migrations/00N_bitacora.sql`.
5. Pruebas de dominio y casos de uso en `*.test.ts`, junto al archivo que prueban.

### Agregar una feature en el frontend
`apps/web/src/features/<nombre>/` con `tipos.ts`, `api.ts`, la lógica pura (con su `.test.ts`) y sus componentes. Se compone en `app/App.tsx`.

### Agregar un proceso nuevo
Hoy se hace por SQL (una migración o seed). Pendiente: pantalla de administración de catálogos.

## 8. Desarrollo sin Docker (opcional)
Si se instala Node 20 o superior:
```powershell
cd apps/api; npm install; $env:DATABASE_URL="postgres://coc:<clave>@localhost:5433/coc"; $env:CARGAR_DATOS_DEMO="true"; npm run dev
```
```powershell
cd apps/web; npm install; npm run dev    # http://localhost:5173 (redirige /api a :3000)
```
Pruebas: `npm test` en cada app.

## 9. Seguridad y datos
- Los datos de demo (`db/seeds`) son **ficticios**. No poner placas, motoristas ni teléfonos reales en el repositorio.
- `.env` (con la clave de la base) **no se sube** a GitHub.
- Antes de usar datos reales fuera de este equipo (nube), hace falta la aprobación de SAI y de TI.
- Todavía **no hay usuarios ni login**: es una herramienta local de un solo equipo.

## 10. Próximos pasos sugeridos
1. Pantalla de administración: procesos, unidades, motoristas, proveedores, ubicaciones.
2. Agrupar por código de turno del día (A1, A2, A3…) leyendo el calendario.
3. Historial y reportes: viajes por fecha y proceso, detenciones por transportista, exportar a Excel.
4. Remolque en el viaje (cabezal + remolque) y viajes con varios destinos (`viaje_destino`).
5. Formulario para guardias (QR por portón) → registra viajes directamente.
6. Usuarios y roles (monitor, coordinador, guardia) antes de salir a la red o a la nube.
