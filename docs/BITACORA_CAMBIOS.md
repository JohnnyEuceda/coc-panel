# Bitácora de cambios · COC Panel

Formato: la entrada más reciente va arriba. Cada entrada lleva fecha, qué cambió, por qué y qué falta.
Tipos: ✨ nuevo · 🔧 cambio · 🐛 corrección · 🗃️ base de datos · 📝 documentación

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
