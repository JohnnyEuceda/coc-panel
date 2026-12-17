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
- **Iconos:** Lucide (trazo fino), importados **solo** desde `frontend/src/shared/ui/iconos.ts` con nombres de negocio (`IconoDetener`, `IconoLlegada`…). **No usar emojis en la interfaz.**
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

### 2.1 En la nube (v0.5.3): Neon + Vercel
| Pieza | Dónde |
|-------|-------|
| Base de datos | Neon, proyecto `coc-panel` (`soft-mouse-94677797`), us-east-1, base `coc` |
| Web + API | Vercel, proyecto `coc-panel-hn` → https://coc-panel-hn.vercel.app (`/api/*` = función `api/index.ts`) |
| Secretos | `.env.neon` en este equipo (no va a Git). Respaldar `CLAVE_CIFRADO` aparte |

- **Cada push a `main` despliega solo.**
- **Si hay migraciones nuevas, antes de hacer push prepara la base:**
  ```
  docker compose build api
  docker run --rm --env-file .env.neon coc-panel-api node dist/coc-panel.API/preparar.js
  ```
- **Variables en Vercel:**
  - secretas: `DATABASE_URL` (rol `coc_app`, pooler) y `CLAVE_CIFRADO`. Se cargan con `scripts/configurar-vercel.ps1`;
  - normales: `DB_SSL=require` y `COOKIE_SEGURA=true`.
- Vercel **no** tiene la credencial del dueño ni corre migraciones.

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

### 4.1 Principios: Clean Architecture en 4 capas (v0.5.1)
```
                         COC PANEL
                             |
          +------------------+------------------+
          |                                     |
      FRONTEND (frontend/)                BACKEND (backend/)
      React + Vite                              |
                                       CLEAN ARCHITECTURE
                                                |
              +-----------------+---------------+-----------------+
              |                 |               |                 |
         coc-panel.domain  coc-panel.     coc-panel.        coc-panel.API
                           applications   infrastructure
         Entidades         Features       PostgreSQL (pg)   Controladores HTTP
         Reglas puras      (casos de uso) Repositorios      (Fastify)
         Errores           Contratos      BaseDeDatos       Seguridad y
                           DTOs           (≈ DbContext)     permisos
                           Validación     RLS, cifrado,     main.ts (arma todo)
                           (Zod)          migraciones
                                                |
                                                v
                                           PostgreSQL
```
Equivalencias con el modelo .NET que se usa de referencia: **EF Core / DbContext** → `BaseDeDatos` + `pg` (SQL parametrizado). **Repository** → `Repositorio*Pg`. **Controller** → `coc-panel.API/controladores/*`. **FluentValidation / DTOs** → esquemas **Zod** en `dtos.ts`.

**Regla de dependencias** (la revisa `backend/arquitectura.test.ts` en cada build; si se rompe, no compila la imagen):
- `domain` no depende de nadie ni de librerías externas.
- `applications` → solo `domain` (+ `zod`).
- `infrastructure` → `applications` y `domain` (+ `pg`). Implementa los **contratos**.
- `API` → todas. Es la única que conoce Fastify y la que arma todo (raíz de composición: `coc-panel.API/main.ts`).
- **El SQL solo vive en `infrastructure`** (también lo revisa la prueba).

Dentro de cada capa, el código se agrupa **por feature** (`viajes/`, `motoristas/`, `usuarios/`…), así que lo de una funcionalidad sigue junto.

**SOLID:**
- Un caso de uso por clase. Los CRUD agrupan sus clases en `CasosDeUsoX.ts`.
- Contratos pequeños.
- Las dependencias se inyectan.
- Una feature no importa los contratos de otra: define el suyo. Ejemplos: `ConsultaEmpresas` en motoristas, `ConsultaReglasViaje` en viajes, `ConsultaViajes` en detenciones.

### 4.2 Features del backend
| Feature | domain | applications | infrastructure | API (controlador) |
|---------|--------|--------------|----------------|-------------------|
| `procesos` | Proceso | CRUD | Pg | procesos.ts |
| `grupos` | Grupo | pestañas del usuario | Pg | grupos.ts |
| `empresas` | Empresa (no quitar procesos en uso) | CRUD | Pg | empresas.ts |
| `motoristas` | Motorista, lista negra | CRUD + lista negra | Pg | motoristas.ts |
| `unidades` | Unidad, acceso GPS | CRUD + GPS cifrado | Pg | unidades.ts |
| `planteles` | Plantel y su rol por proceso | CRUD | Pg | planteles.ts |
| `catalogoSimple` | — | tipos id+nombre reutilizable | Pg | comun/CatalogoSimple.ts |
| `catalogos` | — | opciones válidas del formulario de viaje | Pg | catalogos.ts |
| `viajes` | Viaje, **reglas de coherencia** | registrar, editar, finalizar, historial, comentarios | Pg | viajes.ts + rutasViajes.ts |
| `detenciones` | Detención, umbrales | iniciar/finalizar, umbrales | Pg | detenciones.ts + rutasDetenciones.ts |
| `acceso` | Permisos, Contraseña, Tokens | iniciar/cerrar sesión, cambiar contraseña | Pg + **scrypt** | acceso.ts + `seguridad/` (políticas, cookie, CSRF, contexto RLS) |
| `usuarios` | Usuario | equipo del centro, anti-escalamiento | Pg | usuarios.ts |
| `roles` | Rol | roles con permisos libres | Pg | roles.ts |
| `centros` | Centro, umbrales iniciales | centros del SaaS | Pg | centros.ts |
| `monitoreo` | tolerancia del latido | latido, "monitoreado por" | Pg | monitoreo.ts |
| `estadisticas` | periodos, tops | arma el tablero | Pg (SQL de reportes) | estadisticas.ts |

### 4.3 Estructura de carpetas
```
coc-panel/
├─ iniciar.bat · detener.bat · ver-logs.bat · borrar-datos.bat · scripts/preparar-env.ps1
├─ docker-compose.yml · .env.example
├─ db/
│  ├─ migrations/  001 … 006_centros_usuarios_seguridad   (orden, una sola vez)
│  └─ seeds/       001_datos_demo.sql   (FICTICIOS; solo si CARGAR_DATOS_DEMO=true)
├─ docs/           PROYECTO.md (este) · BITACORA_CAMBIOS.md
├─ backend/
│  ├─ package.json · tsconfig*.json · Dockerfile · arquitectura.test.ts
│  ├─ coc-panel.domain/          <feature>/Entidad.ts (+ .test.ts) · comun/ (errores, validacion)
│  ├─ coc-panel.applications/    <feature>/CasosDeUso*.ts · contratos.ts · dtos.ts · comun/ (Reloj, Cifrador, esquemas)
│  ├─ coc-panel.infrastructure/  <feature>/Repositorio*Pg.ts · persistencia/ (BaseDeDatos, contexto RLS, migraciones, rolAplicacion, traducirErrorPg) · seguridad/ (HasherScrypt, CifradorAes) · configuracion/entorno.ts
│  └─ coc-panel.API/             main.ts (arma todo) · servidor.ts · controladores/ · seguridad/ (politicas, seguridadHttp) · comun/ (ModuloHttp, manejadorErrores, actor, CatalogoSimple)
└─ frontend/src/
   ├─ app/                   App.tsx · navegacion.ts · MenuLateral.tsx · Vista*.tsx
   ├─ shared/                api (http) · hooks · lib · ui (iconos, Modal, BotonExportar…)
   └─ features/<feature>/    api.ts · tipos · lógica pura (+ .test.ts) · componentes
```
### 4.4 Flujo de una petición
`React (features/*/api.ts)` → `nginx /api` → **controlador** (`coc-panel.API`) → DTO Zod valida la forma (`applications/<feature>/dtos.ts`) → **caso de uso** (`applications`) → reglas del **dominio** → **contrato** implementado por el **repositorio** (`infrastructure`) → PostgreSQL.
Errores del dominio: `NoEncontrado` → 404, `Conflicto` → 409, `DatosInvalidos` → 400. Los errores de Postgres se traducen a esos mismos tipos con mensajes claros (`traducirErrorPg.ts`).

### 4.5 Decisiones importantes
| Decisión | Por qué |
|----------|---------|
| Reglas de viaje en el **dominio** (`validarCoherencia`) con un puerto que trae los "hechos" | Probables sin base de datos y con mensajes claros |
| El formulario solo ofrece opciones válidas (feature `catalogos`) y la API vuelve a validar | Doble seguridad: la interfaz guía y la API protege |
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
| Acceso | `POST /auth/login` · `POST /auth/logout` · `GET /auth/sesion` · `POST /auth/cambiar-contrasena` · `POST /auth/centro-activo` (global) |
| Usuarios | `GET/POST /usuarios` · `PUT /usuarios/:id` · `POST /usuarios/:id/restablecer-contrasena` · `GET /operadores` |
| Roles | `GET /roles` · `GET /permisos` · `POST /roles` · `PUT/DELETE /roles/:id` (crear/editar/borrar: solo global) |
| Centros | `GET/POST /centros` · `PUT /centros/:id` (solo global) |
| Monitoreo | `POST /monitoreo/latido {procesoIds}` · `GET /monitoreo/viajes/:id` (quién lo monitoreó) |
| Estadísticas | `GET /estadisticas?periodo=hoy|semana|mes|anio&mio=true|false` |

**Permisos por ruta:** tabla única en `backend/coc-panel.API/seguridad/politicas.ts`. Una ruta que no esté en la tabla solo la puede usar el usuario global (**denegar por defecto**). El historial acepta además `operadorId` (monitoreado por).

## 7. Cómo hacerlo crecer (recetas)

### Nueva funcionalidad en el backend
1. **domain:** `coc-panel.domain/<feature>/<Entidad>.ts` con la entidad y sus reglas puras (+ `.test.ts`).
2. **applications:** `coc-panel.applications/<feature>/`:
   - `contratos.ts`: las interfaces de repositorio que necesita;
   - `dtos.ts`: los esquemas Zod de entrada;
   - `CasosDeUso<Feature>.ts`: los casos de uso.
   Si necesita datos de otra feature, define su propio contrato; no importa los de la otra.
3. **infrastructure:** `coc-panel.infrastructure/<feature>/Repositorio<Feature>Pg.ts` implementa el contrato. Es el único lugar con SQL.
4. **API:** `coc-panel.API/controladores/<feature>.ts` exporta `crearModulo<Feature>(db, …): ModuloHttp`. Súmalo a la lista en `coc-panel.API/main.ts`.
5. **Permisos:** agrega sus rutas a `coc-panel.API/seguridad/politicas.ts`. Si no, solo el usuario global podrá usarlas.
6. **Base de datos:** si necesita tablas, crea `db/migrations/00N_<nombre>.sql`. Las tablas con datos de un centro llevan `centro_id INTEGER NOT NULL DEFAULT coc_centro()` y su política RLS (ver la migración 006).
7. Corre las pruebas: `arquitectura.test.ts` avisa si alguna capa importa algo que no debe.
### Nueva feature en el frontend
1. Crear `frontend/src/features/<nombre>/` con `api.ts`, los tipos, la lógica pura (con prueba) y los componentes.
2. Para que aparezca en el menú, agregar un item en `app/navegacion.ts` (con `permisos` o `soloGlobal`) y su caso en `App.tsx`. Para ocultar botones según el rol: `const { puede } = useSesion(); puede('catalogos.borrar')`. Ocultar es comodidad: la API valida siempre.
3. Para ventanas usar `shared/ui/Modal`; para cargar datos, `useCarga`; para acciones de tabla, `BotonIcono`; para iconos, `shared/ui/iconos.ts`.

### Agregar a la paleta
`frontend/src/shared/ui/paleta.ts`. Usar tonos "600" para que se lean con texto blanco en ambos modos.

## 8. Desarrollo sin Docker (opcional)
Con Node 20 o superior: `cd backend; npm install; $env:DATABASE_URL="postgres://coc:<clave>@localhost:5433/coc"; npm run dev`. En otra terminal: `cd frontend; npm install; npm run dev` (http://localhost:5173). Pruebas: `npm test` en cada app.

## 9. Seguridad y datos
- Los datos de demo son **ficticios**. No poner placas, motoristas ni DNI reales en el repositorio.
- `.env` no se sube a GitHub. Contiene la clave de la base y **`CLAVE_CIFRADO`**.
- **Contraseñas GPS de unidades:** se guardan cifradas (AES-256-GCM, `shared/infraestructura/CifradorAes.ts`) con `CLAVE_CIFRADO`.
  - Solo se descifran al pedir el acceso de una unidad concreta.
  - El listado nunca las devuelve.
  - Si se pierde la clave, no se pueden recuperar: hay que respaldarla aparte.
- Antes de usar datos reales fuera de este equipo, hace falta la aprobación de SAI y de TI.
- **Usuarios y sesiones (v0.5.0):** ver la sección 9.1.

### 9.1 Seguridad del SaaS (v0.5.0)
| Amenaza | Defensa |
|---------|---------|
| Robo de contraseñas de la base | **scrypt** (N=2^17, r=8, p=1, OWASP) con sal; nunca texto plano. Máx. 2 cálculos simultáneos para no agotar memoria. |
| Robo de la sesión por JavaScript (XSS) | Sesión en cookie **httpOnly** (JS no la lee) + cabecera **CSP** estricta en nginx. |
| Sesión robada de la base | En la base solo se guarda el **SHA-256** del token. |
| CSRF (otro sitio hace peticiones con tu sesión) | Cookie **SameSite=Strict** + cabecera obligatoria `X-Requested-With: coc` + `Origin` debe coincidir con `Host`. |
| Fuerza bruta | 5 fallos por correo+IP, 50 por correo (distribuido) o 30 por IP en 15 min → 429. Mensaje genérico y hash ficticio (mismo tiempo si el correo no existe). |
| Un centro ve datos de otro | **Row Level Security** de PostgreSQL con `FORCE` y la API conectada con el rol `coc_app` (**sin** superusuario ni BYPASSRLS). El contexto (centro/usuario) se fija por transacción. |
| Escalamiento de privilegios | Un usuario solo asigna roles cuyos permisos ya tiene y no edita a alguien con más permisos. Roles y centros: solo el global. |
| Ruta nueva olvidada | Denegar por defecto: sin regla en `politicas.ts` = solo global. |
| Contraseña inicial filtrada | Temporal, generada por el servidor, se muestra una vez y obliga a cambiarla. Cambiar contraseña cierra las demás sesiones. |
| Clickjacking / sniffing | `frame-ancestors 'none'`, `X-Frame-Options DENY`, `nosniff`, `Referrer-Policy`. |

**Vigencia de la sesión:** 12 h sin uso (se renueva con cada petición) y máximo 7 días. Cerrar sesión o desactivar al usuario la invalida al instante (por eso se usan sesiones en base y no JWT).

**Secretos en `.env`** (los genera `scripts/preparar-env.ps1` desde `iniciar.bat`): `CLAVE_CIFRADO`, `DB_APP_PASSWORD`, `ADMIN_CORREO` y `ADMIN_CONTRASENA` (solo se usa para crear el usuario global la primera vez; luego se exige cambiarla). `COOKIE_SEGURA=true` solo con HTTPS.

**Usuario global:** único (índice `uq_usuario_global`), del dueño de la plataforma. No usa rol: tiene todos los permisos y cambia de centro desde su menú de usuario.

## 10. Hoja de ruta

### Próximos (pedidos por Johnny, pendientes de implementar)
0. **Trabajar con el acceso GPS de las unidades** (plataforma, usuario y contraseña ya se guardan). Johnny lo definirá.
1. **Detenciones por viaje:** un viaje puede tener varias detenciones. Mostrar la **lista de detenciones** (inicio, fin, duración y comentario de cada una) dentro del **detalle desplegable del viaje**, que ya existe en Monitoreo e Historial. En el Historial, opción de ver solo las detenciones. *(La base ya lo soporta: tabla `detencion` con `motivo` por registro.)*
2. **Exportar viajes con su lista de detenciones y comentarios.** La exportación de solo viajes ya existe desde la v0.4.1; falta el modo detallado.
3. Confirmar si los **tipos de unidad** se restringen por proceso, y administrarlos desde la interfaz.
4. Retomar el "Excel de hoy" por proceso (la plantilla ya está en la base).
5. Remolque (cabezal + remolque) y viajes con varios destinos.
6. Formulario para guardias (QR por portón).
7. ~~Usuarios y roles~~ ✅ v0.5.0. Para publicar en internet: HTTPS, `COOKIE_SEGURA=true`, base administrada con respaldos y aprobación de SAI/TI.
8. Registrar el **autor** de cada comentario de viaje (la tabla aún no guarda quién comentó).

### ✅ Operadores y centros de operación (implementado en v0.5.0)
> Quedó así: `centro_operacion` (id 1 = COC Honduras), `usuario` con rol, `monitoreo_operador (usuario, proceso, desde, hasta)`. Lo de abajo es la idea original; queda pendiente "tiempos de reacción" por operador.

- **Centro de operación** (`centro_operacion`): COC por país; puede haber más de un centro en un país. **Id 0 = COC Honduras actual.**
- **Operador** (`operador`): el monitor que usa el sistema, asignado a un centro de operación. **Id 0 = el operador actual (Johnny).**
- Los **procesos se asignan a un centro de operación** (los actuales, al centro 0).
- **Responsabilidad de monitoreo:** registrar qué operador monitoreó cada viaje y desde cuándo hasta cuándo (traspasos por cambio de turno). Por ejemplo, una tabla `responsabilidad_monitoreo (viaje_id, operador_id, desde, hasta)`.
- **Estadísticas por operador:** viajes monitoreados, detenciones atendidas, tiempos de reacción. Se conecta con "Usuarios y roles".
