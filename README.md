# Kavanio — Fase 1 (MVP)

> **Kavanio. Tu coche. Bajo control.**

Aplicación web instalable (PWA) para talleres de coches: citas, seguimiento del coche en 7 estados con cambios en 1-2 toques, presupuestos por partidas y enlace seguro para el cliente (caducidad por defecto de 30 días, revocable).

## Base de datos y despliegue en Render (gratis, sin tarjeta)

- Adaptador **PostgreSQL** (`pg` + `drizzle-orm/node-postgres`) con inicialización idempotente automática de las **11 tablas aprobadas** al arrancar y también con `npm run db:migrate`.
- Blueprint incluido en [`render.yaml`](./render.yaml):
  - Servicio web gratuito Node.js (`kavanio`) en región `frankfurt` (UE) con HTTPS automático (`*.onrender.com`) y comprobación de salud en `/api/health`.
  - Base de datos PostgreSQL gratuita (`kavanio-db`) en la misma región conectada por red interna mediante `DATABASE_URL`.
- **Importante sobre el plan gratuito de Render**:
  - No pide tarjeta ni cobra nada.
  - La base de datos PostgreSQL gratuita **caduca a los 30 días** desde su creación.
  - El servicio web gratuito se suspende tras 15 minutos sin tráfico y tarda ~30–60 s en despertar al abrirlo.
- **RGPD**: incluye minimización de datos, aislamiento estricto por taller (`workshop_id`), enlaces revocables con hash SHA-256, borrado/anonimización de clientes y registro de quién aprobó/rechazó cada presupuesto con fecha y hora. **No equivale a cumplimiento RGPD al 100 % sin revisión profesional.**

### Publicar en Render desde el móvil

1. Entra en `dashboard.render.com` e inicia sesión con GitHub (sin añadir tarjeta).
2. Pulsa **New +** → **Blueprint**.
3. Selecciona este repositorio (`my-project`).
4. Render leerá automáticamente `render.yaml` y preparará `kavanio` (web) y `kavanio-db` (PostgreSQL), ambos en plan **Free**.
5. Pulsa **Apply** y espera unos minutos a que termine el despliegue.
6. Abre la URL HTTPS que aparecerá arriba (`https://...onrender.com`).

## Puesta en marcha local

Configura `DATABASE_URL` en tu entorno (apuntando a un PostgreSQL local o remoto):

```bash
npm install
npm run db:migrate
npm run dev
```

La aplicación arranca completamente **vacía** (sin talleres ni datos inventados).

### Datos DEMO opcionales (separados de datos reales)

```bash
npm run seed:demo
```

Puedes pasar una contraseña temporal propia con `DEMO_PASSWORD`:

```bash
DEMO_PASSWORD="tu-clave-temporal" npm run seed:demo
```

## Pruebas automatizadas

```bash
npm run typecheck
npm test
npm run build
```

Las pruebas (`tests/phase1.test.ts`) se ejecutan contra un motor **PostgreSQL real embebido (PGlite)** y validan:

- Exactamente las **11 tablas** aprobadas e idempotencia de migraciones.
- Detección automática de SSL (Render interno vs. externo).
- Registro, login, sesiones con hash SHA-256 y cierre de sesión.
- Citas manuales, solicitudes públicas, aceptar, rechazar con motivo, reprogramar, cancelar y convertir a coche en taller.
- Búsqueda insensible a mayúsculas y alta de coche habitual + recorrido por los **7 estados**.
- Aislamiento estricto entre **Taller A** y **Taller B** (lectura y escritura cruzadas bloqueadas).
- Presupuestos por partidas con total calculado en el servidor, borrador oculto, aprobar y rechazar con fecha y hora.
- Enlace seguro de cliente: caducidad de 30 días, válido, caducado y revocado.
- Anonimización/borrado RGPD con revocación automática de enlaces.
- Separación de datos `DEMO`.

## Estructura del modelo de datos (11 tablas)

1. `workshops`
2. `users`
3. `sessions`
4. `customers`
5. `vehicles`
6. `appointments`
7. `work_orders`
8. `work_order_events`
9. `quotes`
10. `quote_items`
11. `tracking_links`
