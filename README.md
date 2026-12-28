# Kavanio — Fase 1 (MVP)

> **Kavanio. Tu coche. Bajo control.**

Aplicación web instalable (PWA) para talleres de coches: citas, seguimiento del coche en 7 estados con cambios en 1-2 toques, presupuestos por partidas y enlace seguro para el cliente (caducidad por defecto de 30 días, revocable).

## Aviso importante antes de usar con talleres reales

- En la **Fase 1**, la base de datos es **SQLite local** (`data/kavanio.db`) con **Drizzle ORM** para poder desarrollar y probar sin cuentas externas ni costes.
- **SQLite local NO sirve para producción en la nube ni entornos *serverless* efímeros.** Antes de operar con talleres reales, cambia el adaptador de `src/db/index.ts` y `src/db/schema.ts` a **PostgreSQL gestionado** (`drizzle-orm/node-postgres`) con copias de seguridad y revisión legal RGPD profesional.
- **RGPD**: esta Fase 1 incluye minimización de datos, aislamiento estricto por taller (`workshop_id`), enlaces revocables con hash SHA-256, borrado/anonimización de clientes y registro de quién aprobó/rechazó cada presupuesto con fecha y hora. **No equivale a cumplimiento RGPD al 100 % sin revisión profesional.**

## Puesta en marcha local

```bash
npm install
npm run db:migrate
npm run dev
```

La aplicación arranca completamente **vacía** (sin talleres ni datos inventados).

### Datos DEMO opcionales (separados de datos reales)

Si quieres probar con un taller de ejemplo claramente etiquetado como `DEMO`:

```bash
npm run seed:demo
```

Puedes pasar una contraseña temporal propia con `DEMO_PASSWORD`:

```bash
DEMO_PASSWORD="tu-clave-temporal" npm run seed:demo
```

El script crea un taller con `is_demo = 1` y prefijo `DEMO —`, imprime por consola el correo, la contraseña temporal y los enlaces de seguimiento de ejemplo.

## Pruebas automatizadas

```bash
npm run typecheck
npm test
npm run build
```

Las pruebas (`tests/phase1.test.ts`) se ejecutan contra una base de datos SQLite temporal real e incluyen:

- Verificación exacta de las **11 tablas** aprobadas.
- Registro, login, sesiones con hash SHA-256 y cierre de sesión.
- Citas manuales, solicitudes públicas, aceptar, rechazar con motivo, reprogramar, cancelar y convertir a coche en taller.
- Búsqueda y alta de coche habitual + recorrido por los **7 estados**.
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
