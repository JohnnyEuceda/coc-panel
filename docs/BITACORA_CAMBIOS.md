# Bitácora de cambios · COC Panel

Formato: la entrada más reciente va arriba. Cada entrada lleva fecha, qué cambió, por qué y qué falta.
Tipos: ✨ nuevo · 🔧 cambio · 🐛 corrección · 🗃️ base de datos · 📝 documentación

---

## [0.5.3] · 2026-12-17 · Despliegue en Neon + Vercel

**Pedido por:** Johnny Euceda.

### 🔧 Cambio
- **Base de datos en Neon** (proyecto `coc-panel`, id `soft-mouse-94677797`, región us-east-1, PostgreSQL 16, base `coc`, dueño `coc_owner`). Reemplaza el plan Supabase + Render.
- **Web y API en un solo proyecto de Vercel** (`coc-panel-hn`, región iad1). `coc-panel.vercel.app` ya lo usa otra cuenta.
  - `vercel.json` en la raíz: instala backend y frontend, publica `frontend/dist` y manda `/api/*` a la función `api/index.ts`.
  - La función reutiliza la app Fastify por instancia (`coc-panel.API/vercel.ts`) con 3 conexiones como máximo, por el pooler de Neon.
- El backend separa **preparar la base** (`preparacion.ts`: migraciones, rol `coc_app`, usuario global) de **atender** (`aplicacion.ts`, la raíz de composición).
  - Docker (`main.ts`) sigue haciendo las dos cosas al arrancar.
  - En la nube se prepara con `npm run preparar` (desde Docker y con `.env.neon`). Vercel **nunca** recibe la credencial del dueño: su `DATABASE_URL` es la de `coc_app`, sin privilegios, y Row Level Security siempre aplica.
- `DB_APP_PASSWORD` pasa a ser opcional en el entorno; solo se exige al preparar la base.
- `scripts/configurar-vercel.ps1` copia las 2 variables secretas (`DATABASE_URL` y `CLAVE_CIFRADO`) al portapapeles sin mostrarlas.

### 🗃️ Base de datos
- Migraciones 001–007 aplicadas en Neon. 27 tablas, todas con RLS. `coc_app` sin atributos peligrosos. Solo existe el usuario global (sin datos demo).

### Falta
- Cargar `DATABASE_URL` y `CLAVE_CIFRADO` en Vercel (las carga Johnny con el script) y volver a desplegar.
- Dar de baja el servicio de Render y el proyecto de Supabase, que quedaron sin uso.

---
## [0.5.2] · 2026-11-30 · Empresas: desactivación en cascada y página de la empresa; preparación para la nube

**Pedido por:** Johnny Euceda.

### ✨ Nuevo
- **Desactivar una empresa desactiva a TODOS sus motoristas y unidades**, en la misma transacción.
  - Antes de guardar se muestra cuántos quedarán inactivos y se pide confirmación.
  - Al terminar se informa el resultado.
- **Reactivar la empresa NO reactiva a nadie**: los motoristas y unidades se activan a mano.
- **No se puede activar un motorista o una unidad si su empresa está inactiva** (409 "Activa primero la empresa"). Vale también desde los formularios de Motoristas y Unidades.
- **Cuadrito "Motoristas y unidades"** en cada empresa: muestra los conteos (y cuántos están activos) y abre la **página de la empresa**, con:
  - datos, procesos, comentarios y cifras;
  - la tabla de sus motoristas, con DNI, teléfono, procesos, estado y lista negra;
  - la tabla de sus unidades, con placa, registro, tipo, proceso y estado;
  - un botón **Activar / Desactivar** en cada fila (permiso "editar catálogos").
- API:
  - `PUT /motoristas/:id/activo` y `PUT /unidades/:id/activo`, con el permiso `catalogos.editar`;
  - `PUT /empresas/:id` ahora devuelve `{ motoristas, unidades }` desactivados.
- Capas:
  - regla en `coc-panel.domain/comun/dependenciaEmpresa.ts` (con pruebas);
  - casos de uso `CambiarEstadoMotorista` y `CambiarEstadoUnidad`;
  - contratos ampliados, con el SQL en infrastructure.

### 🔒 Preparación para la nube (Supabase + Render + Vercel)
- **Migración 007 `seguridad_nube`:**
  - activa RLS en las tablas que no lo tenían (usuarios, sesiones, roles, centros, catálogos fijos), con política solo para `coc_app`;
  - quita todo permiso a `anon` y `authenticated`, que son los roles de la Data API pública de Supabase.
- **Conexión cifrada a PostgreSQL** (`DB_SSL=require|verify`, `DB_CA_CERT`) y soporte del pooler de Supabase (usuario `rol.<proyecto>`).
- **El rol `coc_app` se crea sin atributos especiales.** Si llegara a tener SUPERUSER, BYPASSRLS, CREATEROLE o CREATEDB, la API no arranca.
- **Anti-CSRF con lista de orígenes permitidos** (`ORIGENES_PERMITIDOS`), para la web servida desde Vercel.
- **Cabeceras de seguridad en la propia API:** no-store, nosniff, DENY, CSP `default-src 'none'`, CORP y HSTS en HTTPS. En nginx se quitaron las duplicadas.
- **`frontend/vercel.json`:**
  - redirige `/api/*` a la API en Render, así el navegador ve un solo sitio y la cookie queda SameSite=Strict;
  - aplica CSP, HSTS y demás cabeceras a las páginas.

### ✅ Verificado
- 48 pruebas de la API (incluye arquitectura y la regla nueva) y 10 de la web.
- Prueba contra la API local:
  - al desactivar la empresa, 2 motoristas y 3 unidades quedan inactivos;
  - activar con la empresa inactiva da 409;
  - al reactivar la empresa nadie se reactiva;
  - la activación manual da 204.
- Seguridad local: sesión, permisos, CSRF, aislamiento entre centros y fuerza bruta, todo OK.
- Los datos de prueba se borraron y los estados se restauraron.

---
## [0.5.1] · 2026-11-29 · Backend en 4 capas: domain, applications, infrastructure y API

**Pedido por:** Johnny Euceda. Motivo: separar el backend en carpetas por capa, como el esquema de referencia (Domain / Application / Infrastructure / API), sin cambiar el comportamiento del SaaS. Se mantuvo TypeScript; no se reescribió a .NET.

### 🔧 Cambios
- `apps/api` pasó a ser **`backend/`**, con cuatro carpetas:
  - **`coc-panel.domain`:** entidades y reglas puras. No depende de nada.
  - **`coc-panel.applications`:** features (casos de uso), **contratos** (`contratos.ts`), **DTOs y validación** (`dtos.ts` con Zod).
  - **`coc-panel.infrastructure`:** PostgreSQL, repositorios, contexto RLS, migraciones, scrypt, AES y configuración.
  - **`coc-panel.API`:** controladores HTTP, seguridad y permisos, y `main.ts`, que arma todo.
- `apps/web` pasó a ser **`frontend/`**.
- Los contratos (interfaces de repositorio) salieron del dominio y ahora viven en `applications/<feature>/contratos.ts`.
- **Roles, centros, monitoreo y estadísticas** tenían SQL dentro del controlador (error de la v0.5.0). Ahora tienen sus capas completas: entidad, caso de uso, contrato, DTO, repositorio y controlador.
- `CatalogoSimple` se separó en caso de uso (applications), repositorio (infrastructure) y controlador (API).
- Nueva prueba **`backend/arquitectura.test.ts`**. Falla la compilación si una capa importa a otra que no le corresponde o si aparece SQL fuera de infrastructure.

### 🐛 Corregido
- El `tsconfig` no incluía bien las carpetas con punto en el nombre. Ahora usa `coc-panel.<capa>/**/*.ts`.

### ✅ Verificado
- Chequeo de tipos sin errores.
- 46 pruebas pasan: las 41 anteriores y 5 de arquitectura.
- Se repitió la prueba de punta a punta de seguridad (34 verificaciones: aislamiento entre centros, permisos de operador y gerente, CSRF y fuerza bruta) con los mismos resultados que en la v0.5.0.
- Se borraron los datos de prueba; el usuario global sigue con su contraseña temporal del `.env`.

---
## [0.5.0] · 2026-11-29 · SaaS: centros de monitoreo, usuarios, roles y seguridad

**Pedido por:** Johnny Euceda. Motivo: que el panel sirva para varios centros de monitoreo (SaaS), con operadores, gerentes y responsabilidad por turno; y estadísticas más útiles.

### ✨ Nuevo
- **Inicio de sesión** con correo y contraseña. La contraseña temporal obliga a crear una propia al entrar.
- **Centros de monitoreo** (solo el usuario global): cada centro tiene sus propios procesos, catálogos, viajes, usuarios y tiempos. El global cambia de centro desde su menú de usuario.
- **Usuarios** (permiso "gestionar usuarios"):
  - número de operador consecutivo por centro;
  - nombre1, nombre2, apellido1, apellido2, correo, teléfono y rol;
  - contraseña temporal generada por el sistema y mostrada una sola vez;
  - restablecer contraseña y desactivar (cierra sus sesiones al instante).
- **Roles y permisos** (solo el usuario global): roles nuevos con cualquier combinación de 19 permisos.
  - Roles de fábrica: **Operador** (monitorea, registra y edita; no borra ni edita finalizados) y **Gerente de centro** (todo dentro de su centro, incluido borrar y gestionar su equipo).
  - Anti-escalamiento: nadie asigna un rol con permisos que él no tiene.
- **Menú y botones según permisos:** cada usuario ve solo lo que puede usar. La API vuelve a validar todo.
- **Menú de usuario** (arriba a la derecha): rol, número, centro, cambiar contraseña y cerrar sesión.
- **Responsabilidad de monitoreo:**
  - la pantalla Monitoreo envía un "latido" cada minuto con los procesos de la pestaña abierta;
  - cada viaje muestra **"Monitoreado por"** (quién y de qué hora a qué hora; puede haber varios en cambio de turno);
  - el Historial tiene el filtro **"Monitoreado por"**.
- **Monitoreo:** la sección de pestañas y procesos se **pliega**. La cabecera dice **"Monitoreando: A1 · Granel · Pollo vivo"**.
- **Estadísticas rediseñadas** (se quitaron "En ruta" y "Detenidos", que ya están en Monitoreo, y la tabla "Detalle por proceso"):
  - tarjetas: viajes del periodo, viajes del año, **duración promedio** y **% de viajes con detención**;
  - viajes por proceso y **salidas por hora del día** (hora pico);
  - rankings: motoristas con más viajes, motoristas con más detenciones, unidades con más detenciones, empresas con más tiempo detenido y rutas más frecuentes (con duración promedio);
  - botón **"Monitoreado por mí"**.
- **Comentarios del motorista:** campo libre en el formulario; se ve en la tabla, se busca y se exporta.

### 🔧 Cambios
- Credenciales GPS: solo quien tiene el permiso "acceso GPS" las ve o cambia. Sin el permiso, se conservan las que había.
- Editar un viaje finalizado exige "editar finalizados"; editar uno en ruta, "editar en ruta".
- Exportar a Excel/PDF es un permiso del rol.
- `iniciar.bat` usa `scripts/preparar-env.ps1` para generar los secretos que falten.

### 🗃️ Base de datos (migración 006)
- Tablas nuevas: `centro_operacion`, `permiso`, `rol`, `rol_permiso`, `usuario`, `sesion`, `intento_acceso` y `monitoreo_operador`.
- `centro_id` agregado a procesos y catálogos; únicos por centro. Los datos existentes pasaron al centro 1 (COC Honduras).
- `motorista.comentarios` y `grupo.usuario_id`: cada quien tiene sus propias pestañas.
- **Row Level Security con FORCE** en todas las tablas de negocio.
- Al arrancar, la API crea el rol `coc_app` (sin superusuario ni BYPASSRLS) y atiende con él.

### 🔒 Seguridad (decisión: sesiones en base, no JWT)
- **No se usó JWT:** un JWT no se puede revocar antes de que venza. Si se desactiva a un operador o se cierra su sesión, su token seguiría sirviendo.
- **Se eligieron sesiones en base:**
  - cookie httpOnly + SameSite=Strict;
  - en la base solo se guarda el SHA-256 del token;
  - vencen tras 12 h sin uso y como máximo a los 7 días.
- Contraseñas con **scrypt** (parámetros OWASP).
- Bloqueo de fuerza bruta: 5 fallos por correo+IP, 50 por correo y 30 por IP, en 15 minutos.
- Anti-CSRF: cabecera propia + Origin = Host.
- Cabeceras CSP, X-Frame-Options, nosniff y Referrer-Policy en nginx. La IP real ya no se puede falsificar con X-Forwarded-For.
- Tabla única de permisos por ruta, **denegar por defecto**.

### ✅ Verificado
- 41 pruebas de la API (incluye políticas, anti-escalamiento, contraseñas y scrypt) y 10 de la web.
- Prueba de punta a punta (34 verificaciones) contra la app real:
  - un centro nuevo ve 0 procesos, 0 motoristas y 0 viajes del otro;
  - no puede editar un motorista ajeno (el original quedó intacto);
  - el operador no borra, no gestiona usuarios, no crea roles, no cambia de centro y no edita finalizados;
  - el gerente solo ve su equipo y no crea centros;
  - CSRF bloqueado, y el 6.º intento de login queda bloqueado.
- En la base, el rol de la API sin contexto ve 0 viajes; con el centro 1 ve 14 y con otro centro, 0.
- Se revisaron en el navegador el login, Monitoreo, Estadísticas y Usuarios.
- Los datos de prueba se borraron. El usuario global quedó con su contraseña temporal del `.env`.

### ⏭️ Pendiente
- Guardar el **autor** de cada comentario de viaje.
- Tiempos de reacción por operador.
- Para internet: HTTPS, `COOKIE_SEGURA=true`, base administrada con respaldos y aprobación de SAI/TI.

---

## [0.4.1] · 2026-11-29 · Exportar a Excel/PDF, filtros alineados y Monitoreo destacado

**Pedido por:** Johnny Euceda. Motivo: sus compañeros veían todas las pantallas iguales.

### ✨ Nuevo
- **Exportar la vista actual a Excel (.xlsx) o PDF** en Motoristas, Unidades, Empresas, Planteles e Historial.
  - Se exporta lo que se ve: filtros y orden aplicados.
  - El **Historial** exporta **todas** las páginas que cumplen los filtros, de 200 en 200, no solo las 50 visibles.
  - PDF horizontal con título, fecha de generación, cantidad de registros, filtros aplicados y número de página.
  - **Unidades nunca exporta credenciales GPS.**
  - Las librerías (`write-excel-file`, `jspdf` + `jspdf-autotable`) se cargan **solo al exportar**: la app no se hace más pesada.
  - Código: `shared/lib/exportar.ts` (utilidad) y `shared/ui/BotonExportar.tsx`.
- **Cabecera de Monitoreo:**
  - franja negra mate con borde naranja CMI;
  - indicador **EN VIVO** que pulsa;
  - título "Seguimiento de viajes en ruta" y cifras grandes de en ruta, detenidos y alertas (en rojo si hay);
  - tabla de seguimiento con letra más grande.
- **Barra superior:** muestra arriba del título el grupo de la sección (Operación, Catálogos o Sistema).

### 🐛 Corregido
- **Filtros encimados:** cada control respeta el ancho de su columna y hay más espacio entre ellos. Los nombres largos se recortan con "…" en el control cerrado y se ven completos al desplegarlo.

### ✅ Verificado
- Excel (firma ZIP `PK`) y PDF (`%PDF`) generados desde Motoristas.
- El PDF del Historial trae los 14 viajes, con encabezados y acentos correctos.

---

## [0.4.0] · 2026-11-29 · Planteles completos, comentarios de viaje, acceso GPS cifrado, filtros y easter egg

**Pedido por:** Johnny Euceda (CMR-06).

### ✨ Nuevo
- **Planteles:**
  - Tipo de plantel obligatorio (Granja, CD, Planta, Cliente, Bodega externa, OPL…).
  - Latitud, longitud, link del mapa y comentarios.
  - Botón de mapa en la tabla: usa el link guardado o lo arma con las coordenadas.
  - Sigue siendo obligatorio marcar al menos una casilla de Origen o Destino; ahora el formulario lo avisa antes de guardar.
- **Tipos editables sin pestañas nuevas:**
  - El botón ⚙ junto al tipo abre una ventanita para agregar, renombrar o borrar tipos.
  - Funciona para tipos de plantel y tipos de unidad.
  - Un tipo en uso no se puede borrar; la ventanita muestra cuántos registros lo usan.
- **Empresas:** comentarios en texto libre.
- **Unidades: acceso a plataforma GPS opcional** (plataforma, usuario y contraseña):
  - solo aparece en el formulario de agregar o editar, no en la tabla;
  - la contraseña se guarda **cifrada con AES-256-GCM**; en la base queda como `v1:…`;
  - no viaja en el listado: solo se pide al abrir la edición (`GET /unidades/:id/acceso-gps`);
  - la clave de cifrado es `CLAVE_CIFRADO` en `.env`, y `iniciar.bat` la genera si falta.
- **Viaje desplegable** en Monitoreo y en el Historial:
  - Al tocar un viaje se abre en modo lectura con todos sus datos.
  - Incluye una **bitácora de comentarios** (N por viaje, quedan como historial, Ctrl+Enter para guardar).
  - La tabla muestra un indicador con la cantidad de comentarios.
- **Filtros tipo Excel** en Motoristas, Unidades, Empresas y Planteles:
  - Se **acumulan** entre sí.
  - El encabezado del nombre ordena **A→Z** y, al pulsarlo otra vez, **Z→A**.
  - Botón **Quitar filtros (n)** y contador "x de y".
  - Por vista:
    - Motoristas: empresa, proceso, estado y lista negra;
    - Unidades: empresa, proceso, tipo y estado;
    - Empresas: proceso y estado;
    - Planteles: tipo, proceso, rol origen o destino (se combina con el proceso) y estado.
- **Easter egg:**
  - Pie de Configuración: "Desarrollado por Johnny Marcel Euceda Gutiérrez - SAI Honduras 2027".
  - **Triple clic** sobre el pie abre *Camioncito COC*: mini juego original en pixel art con el camión en naranja y gris CMI, conos y barriles, día y noche, y récord guardado.

### 🔧 Cambios
- **Monitoreo más limpio:** la fila muestra solo proceso, unidad, motorista, ruta, salida, tiempo en ruta y estado. El teléfono, las observaciones y lo demás pasan al detalle desplegable.
- **Historial:** los filtros de fecha quedan en **Salida desde** y **Llegada hasta**, y las observaciones se ven en el detalle desplegable.
- **Modales:** Escape cierra solo la ventana de arriba (por ejemplo, el gestor de tipos sobre el formulario).
- Mensaje al borrar algo en uso: "está en uso (viajes, unidades o planteles)…".

### 🗃️ Base de datos (migración 005)
- `tipo_ubicacion` y `tipo_unidad`: el código pasa a ser opcional, el nombre es único y se crean los tipos base.
- Los planteles existentes se clasifican por nombre (Granja…, Planta…, Distribuidora… → CD).
- `ubicacion`: nuevas columnas `enlace_mapa` (debe empezar con http/https) y `comentarios`. Latitud y longitud van juntas.
- `empresa.comentarios`.
- `unidad`: nuevas columnas `gps_plataforma`, `gps_usuario` y `gps_contrasena_cifrada`.
- Tabla nueva `viaje_comentario` (id, viaje, texto, creado_en), que se borra en cascada con el viaje.

### 🧪 Pruebas
- API (30 pruebas):
  - reglas del plantel: casilla obligatoria, coordenadas, link;
  - acceso GPS normalizado;
  - cifrador AES: ida y vuelta, IV distinto cada vez, detección de manipulación, clave inválida.
- Web (9 pruebas): incluye el motor del juego (choque, salto, puntaje).

### ⚠️ Importante
- **Guarda `CLAVE_CIFRADO`** (en `.env`) en un lugar seguro. Si se pierde, las contraseñas GPS guardadas no se pueden recuperar. Nunca la subas a GitHub.

---

## [0.3.1] · 2026-11-28 · Identidad CMI: colores originales, menú negro mate y logo

**Pedido por:** Johnny Euceda. Aclaró que con "zen" no se refería a apagar los colores.

### 🔧 Cambios
- La interfaz **vuelve a los colores de la v0.2**:
  - acento azul;
  - estados rojo, ámbar y verde;
  - fondos gris claro en modo día y azul noche en modo noche.
- **Menú lateral en negro mate (`#161616`)** en ambos modos. La sección activa se marca con una barra y un icono **naranja CMI**.
- **Ícono de la app en naranja CMI (`#f39200`)**, tanto en el menú como en el favicon.
- **Logo de CMI en la barra superior:**
  - modo día: gris y naranja originales (`public/cmi-logo.png`);
  - modo noche: el gris pasa a **blanco** y el naranja se mantiene (`public/cmi-logo-blanco.png`);
  - ambos con fondo transparente, generados desde el logo que entregó Johnny.
- La paleta de procesos vuelve a los **16 tonos originales**.
- Las barras de Estadísticas usan azul validado: `#2563eb` en modo día y `#3b82f6` en modo noche.

### 🗃️ Base de datos
- `004_paleta_original.sql`:
  - Devuelve su color original a los procesos que tenían un tono zen. Esto incluye los que Johnny eligió de la paleta zen: cada uno pasa a su equivalente original.
  - Los colores fuera de esa lista no se tocan.
  - El color por defecto vuelve a pizarra.
- El seed de demo usa otra vez los colores originales.

---

## [0.3.0] · 2026-11-28 · Diseño profesional: menú lateral, iconos, paleta zen y Estadísticas

**Pedido por:** Johnny Euceda (CMR-06). Motivo: las tarjetas de resumen recargaban Monitoreo y los emojis se veían poco profesionales.

### ✨ Nuevo
- **Menú lateral ocultable**, con las secciones agrupadas en Operación (Monitoreo, Estadísticas, Historial de viajes), Catálogos (Motoristas, Unidades, Empresas, Planteles) y Sistema (Configuración).
  - Colapsado muestra solo iconos; el estado se guarda en el equipo.
  - Monitoreo lleva un contador rojo con las unidades detenidas.
  - En pantallas angostas, el menú se superpone al contenido.
- **Barra superior:** título de la sección, reloj, notificaciones, modo día/noche y "Nuevo viaje".
- **Sección Estadísticas** (las tarjetas salieron de Monitoreo):
  - Selector de periodo: Hoy, Semana, Mes, Año.
  - Indicadores: en ruta, detenidos, viajes del periodo y del año.
  - Gráfica de barras de viajes por proceso, ordenada de mayor a menor, con tooltip de valor y % del total.
  - Tabla de detalle por proceso con fila de totales.
  - Se refresca sola cada 30 s.
- **Iconos Lucide** (trazo fino, corporativos) en lugar de emojis, centralizados en `shared/ui/iconos.ts`.
- `BotonIcono`: botón cuadrado reutilizable para las acciones de las tablas.
- Ícono propio de la app en la pestaña del navegador (`public/favicon.svg`).

### 🔧 Cambios
- **Paleta "zen"** en toda la interfaz:
  - Acento verde azulado sobrio.
  - Estados en tonos apagados pero legibles.
  - Fondos cálidos en modo día y grafito en modo noche.
- **Paleta de procesos**: 16 tonos apagados (salvia, terracota, mostaza, lavanda, petróleo, …).
- Las barras de la gráfica usan un tono validado con el validador de color: `#0e8f7c` en modo día y `#2fa594` en modo noche.
- **Las tarjetas de alerta solo aparecen en Monitoreo.** El sonido y la notificación de Windows siguen funcionando en cualquier sección.
- Catálogos ya no tiene sub-pestañas: Unidades, Empresas y Planteles son entradas directas del menú.

### 🗃️ Base de datos
- `003_paleta_zen.sql`:
  - Pasa a tonos zen los procesos que todavía tenían el color original. Los personalizados no se tocan.
  - El color por defecto ahora es grafito.
- El seed de demo usa la paleta nueva.

### 🧹 Eliminado
- `features/resumen` (reemplazado por `features/estadisticas`) y `app/VistaCatalogos.tsx`.

---

## [0.2.0] · 2026-11-28 · Catálogos editables, reglas de viaje, historial y modo noche

**Pedido por:** Johnny Euceda (CMR-06).

### ✨ Nuevo
- **Navegación por secciones:** 🛰️ Monitoreo · 📜 Historial · 👤 Motoristas · 🚛 Catálogos · ⚙️ Configuración.
- **Modo día / noche** (🌙 / ☀️). Se guarda en el equipo y al inicio sigue la preferencia del sistema.
- **Pestañas de grupos:**
  - "Todos" es la vista principal al cargar; ahí los chips solo filtran.
  - Con **＋ Nuevo grupo** se crean pestañas sin límite. Se renombran con doble clic o ✎, y se eliminan.
  - En una pestaña, los chips **guardan** qué procesos incluye.
  - Un grupo nuevo empieza vacío: aparece el letrero "Selecciona los procesos" y la fila de chips se resalta unos segundos.
- **Tarjetas de resumen:**
  - Totales: en ruta, detenidos, hoy, semana, mes y año.
  - Una tarjeta por proceso de la pestaña actual.
  - Se pueden ocultar.
- **🚚 Nuevo viaje** (antes "Registrar viaje"):
  - Los procesos salen en orden alfabético.
  - Al elegir el proceso solo aparecen sus motoristas, unidades, orígenes y destinos.
  - Motorista y unidad se filtran entre sí por empresa.
  - **Buscador de unidad** por placa o registro: con "1028" aparecen TCB-1028, Reg 1028, etc. Se maneja con flechas y Enter.
- **Editar viaje** (✎), tanto en ruta como finalizado.
- **🏁 Llegó a destino**: diálogo con comentario final opcional.
- **📜 Historial de viajes finalizados:**
  - Filtros: proceso, motorista, empresa, unidad (placa o registro), con o sin detenciones, rango de salida y rango de llegada.
  - Columnas: duración, cantidad y minutos de detención, comentarios.
  - Acciones: editar y borrar. Paginado de 50 en 50.
- **👤 Motoristas:**
  - Datos: primer y segundo nombre, primer y segundo apellido, DNI, teléfono y empresa.
  - Procesos autorizados: al menos uno y solo de los que atiende su empresa.
  - Estado Activo / Inactivo.
  - **Lista negra** con motivo e historial: un motorista bloqueado no aparece al crear viajes.
- **🚛 Catálogos:**
  - **Unidades:** placa, registro interno opcional, tipo, empresa y un solo proceso.
  - **Empresas:** nombre y procesos a los que da transporte.
  - **Planteles:** nombre y, por cada proceso, si es Origen y/o Destino.
  - Todos tienen estado Activo / Inactivo.
- **⚙️ Configuración:**
  - **Procesos:** crear, renombrar, activar o desactivar y borrar. El color se elige con una **paleta de 16 tonos**, por **código hexadecimal** o con la **rueda de color**.
  - **Tiempos del cronómetro:** se movieron aquí desde el botón ⏱.
- **Alertas globales:** suenan aunque estés en otra sección.

### 🔧 Cambios
- Se quitó el enlace "📄 Excel de hoy" de la interfaz. La plantilla sigue guardada en la base para retomarla después.
- Se quitó el botón "Ninguno"; ahora un grupo nuevo cumple esa función.
- "▶ Reanudó": si cancelas la pregunta del motivo, la detención **no** se cierra (evita cierres por clic accidental).
- Los mensajes de duplicado son claros ("Ya existe un motorista con ese DNI", etc.). Borrar algo en uso responde "desactívalo en su lugar".

### 🗃️ Base de datos (migración 002)
- `grupo_informe` → `grupo` (pestañas del usuario) + `grupo_proceso` (N:M).
- `proveedor` → `empresa` (solo nombre) + `empresa_proceso` (N:M).
- `motorista`: `nombre1`, `nombre2`, `apellido1`, `apellido2`, `dni` (único) y `telefono` obligatorio. `nombre_completo` es una columna **generada** por la base. Nuevas tablas `motorista_proceso` (N:M) y `motorista_bloqueo` (lista negra con historial; solo un bloqueo abierto por motorista).
- `unidad.proceso_id` es obligatorio.
- `ubicacion_proceso`: rol ORIGEN/DESTINO por proceso.
- `viaje.observacion_final`.
- Los datos existentes se transforman: los nombres se separan, los procesos se deducen de los viajes y el DNI temporal queda como "PENDIENTE-n".
- El seed de demo se reescribió para el esquema nuevo: 11 unidades (incluye TCB-1028), motoristas con DNI ficticio, roles de planteles y 3 viajes finalizados con detención para el historial.

### Reglas de negocio nuevas (en el dominio, con pruebas)
- El motorista debe estar autorizado en el proceso, activo y fuera de lista negra.
- La unidad debe ser del proceso y estar activa.
- El motorista y la unidad deben ser de la **misma empresa**.
- El origen y el destino deben tener ese rol en el proceso.
- Al editar un viaje viejo, si el motorista o la unidad no cambian, no se revisa su estado actual.
- Empresa: no se le puede quitar un proceso que usan sus unidades o motoristas.

### ⏳ Pendiente / por confirmar
- ¿Hay que restringir los **tipos de unidad por proceso** (p. ej. Pollo Vivo solo jaulero)? Hoy cualquier tipo sirve en cualquier proceso.
- Administrar los tipos de unidad desde la interfaz (hoy vienen del seed).
- El "Excel de hoy" queda pendiente para retomarlo.

---

## [0.1.0] · 2026-11-28 · Primera versión: panel de viajes y cronómetro de detención

**Pedido por:** Johnny Euceda (CMR-06).
**Objetivo:** tener una plataforma local que pueda crecer, empezando por el cronómetro asistido de detenciones.

### ✨ Nuevo
- Monorepo `coc-panel` con `apps/api` (Node + TypeScript + Fastify), `apps/web` (React + Vite) y `db/` (SQL).
- **Arquitectura:** vertical slices (`procesos`, `catalogos`, `viajes`, `detenciones`) con Clean Architecture en cada uno (dominio / aplicación / infraestructura / http) y raíz de composición en `main.ts`.
- **Panel web:**
  - Selector de procesos (chips) y botones por grupo (1, 2, 3), Todos y Ninguno. La selección se recuerda en el equipo.
  - Tabla única de viajes en ruta, ordenada por proceso y hora de salida, con color por proceso.
  - Botón **⏸ Detenido**: inicia el cronómetro (guardado en la base). **▶ Reanudó** lo cierra y pide el motivo (opcional). **🏁** finaliza el viaje.
  - Avisos al cruzar cada umbral: tres pitidos (más agudos en el último umbral), notificación de Windows y tarjeta en pantalla. La fila se pinta amarilla y luego roja parpadeante.
  - **⏱ Tiempos:** configuración de umbrales global y por proceso.
  - Enlace **📄 Excel de hoy** por proceso, si tiene plantilla de bitácora (configurada para Granel).
  - Formulario **➕ Registrar viaje**.
  - Refresco automático cada 15 s y corrección del reloj con la hora del servidor.
- **Docker:** `db` (PostgreSQL 16), `api` y `web` (nginx). Las pruebas corren al construir.
- **Scripts:** `iniciar.bat`, `detener.bat`, `ver-logs.bat` y `borrar-datos.bat`.
- **Pruebas:** dominio de detención y umbrales, validación de viajes, caso de uso `IniciarDetencion` con repositorio en memoria, y en el frontend el cálculo del cronómetro y del enlace de bitácora.

### 🗃️ Base de datos
- `001_esquema_inicial.sql`: `grupo_informe`, `proceso`, `proveedor`, `tipo_unidad`, `unidad`, `motorista`, `tipo_ubicacion`, `ubicacion`, `estado_viaje`, `viaje`, `detencion`, `umbral_detencion` (en 3FN). Regla global por defecto: 5 min "Llamar al motorista" y 10 min "Llamar al coordinador de seguridad de la zona".
- `seeds/001_datos_demo.sql`: 9 procesos reales en 3 grupos, con proveedores, unidades, motoristas y viajes **ficticios**. Pollo Vivo trae una regla propia de ejemplo (3 y 8 min).

### 📝 Documentación
- `docs/PROYECTO.md`: descripción, arquitectura, base de datos, API y recetas para crecer.
- `docs/BITACORA_CAMBIOS.md`: este archivo.

### 🐛 Corregido durante las pruebas
- `iniciar.bat` no detectaba que el panel ya estaba listo: `localhost` intenta primero IPv6 y el panel escucha solo en IPv4. Ahora verifica contra `127.0.0.1`.

### ✅ Verificado
- La imagen se construye con typecheck y pruebas en verde.
- La API responde bien en todas las rutas: 409 si se detiene dos veces, 400 si origen = destino, si hay umbrales repetidos o si la referencia no existe, y finalizar un viaje cierra su detención.
- Interfaz revisada en el navegador: grupos, cronómetro, colores de aviso y crítico, alertas y modal de tiempos, sin errores en consola.
- Ciclo `iniciar.bat` → `detener.bat` → `iniciar.bat` probado: los datos se conservan.

### ⏳ Pendiente / conocido
- No hay pantalla para administrar catálogos (procesos, unidades, motoristas): por ahora se cargan por SQL.
- No hay usuarios ni login (uso local).
- La URL de la bitácora de Granel se armó con el patrón de SharePoint observado. **Hay que verificar que abra el archivo correcto.**
- El viaje todavía no maneja remolque ni varios destinos.
