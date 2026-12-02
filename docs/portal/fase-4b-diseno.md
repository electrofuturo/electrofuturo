# Fase 4B: portal de mayoristas y asesores con comisión

Estado: SQL, pantallas del admin, tienda y página `/mayoristas` listos y probados en local con un Supabase simulado. **No se ha creado nada en Supabase.** Las pantallas funcionan cuando corras el SQL (sección 3).

- SQL: [`supabase/fase-4b-portal.sql`](../../supabase/fase-4b-portal.sql)
- Prueba: [`scripts/probar-portal-sql.mjs`](../../scripts/probar-portal-sql.mjs) (16 escenarios con los criterios de aceptación de la fase)

## 1. Lo que ya existe

| Pieza | Situación |
|---|---|
| Proyecto Supabase | Lo usa `admin.html` (`etbmoehmjrgkzincqmis`). Inicia sesión con correo y contraseña de Supabase Auth. |
| Datos del portal admin | Se guardan como documentos JSON en la tabla `ep_store` (`store/sales`, `store/clients`, etc.). |
| Catálogo público en la nube | `ep_store` → `public/catalog`. Se puede leer sin sesión, pero solo trae precio al público, existencias y fotos; **no trae costos ni precio mayorista**. Comprobado el 2 de diciembre de 2026 con la clave pública. |
| Listas de precios en el admin | `price` (público), `price2` (mayorista) y `price3`. Los clientes mayoristas usan `price2` en el POS. |
| Comisiones en el admin | Informe con % general y % por vendedor. **Problema:** recalcula las ventas viejas con el % de hoy. La fase exige congelar el % de cada venta. |
| Registro de cuentas | **Abierto**: cualquiera puede crear una cuenta en el proyecto, con confirmación por correo. |
| Tienda (`index.html`) | No usa Supabase: `config.js` todavía tiene `TU-PROYECTO`. El catálogo sale de `assets/data/productos.json`. |

### Riesgo que conviene cerrar ya

Con el registro abierto, una persona puede crear su cuenta, confirmarla y quedar como "authenticated". Si la regla actual de `ep_store` deja leer a cualquier cuenta con sesión, esa persona vería ventas, clientes y costos. La regla actual no está en el repositorio, así que no se pudo comprobar sin crear una cuenta (no se hizo).

**Qué hacer:** en Supabase → Authentication → Sign In / Providers, desactiva **Allow new users to sign up**. El SQL de esta fase además deja `ep_store` solo para administradores.

## 2. Diseño

### Roles

| Rol | Cómo se asigna | Ve |
|---|---|---|
| `publico` | Sin sesión, o una cuenta sin perfil | Precio al público. Nada más. |
| `mayorista` | Fila en `ef_perfiles` | Precios mayoristas. No ve comisiones, asesores ni datos del admin. |
| `asesor` | Fila en `ef_perfiles` ligada a `ef_asesores` | Solo sus ventas, sus clientes y sus comisiones. Precios mayoristas solo si el admin marca `ve_mayoristas`. |
| `admin` | Fila en `ef_perfiles` | Todo, incluido `ep_store`. |

Una cuenta desactivada (`activo = false`) pasa a público de inmediato.

### Precios mayoristas

- Tabla `ef_precios_mayoristas` (SKU y precio). Solo la leen sesiones con permiso; se comprueba en la base, no con CSS ni JavaScript.
- El admin la llena desde `price2` (botón por construir en `admin.html`).
- Un SKU sin fila se muestra como "Consultar precio".
- La tienda pública nunca la consulta, así que ni el HTML, ni el JavaScript, ni ningún JSON público llevan precios mayoristas.

### Asesores y atribución de ventas

- `ef_asesores`: código automático `AS-001`, `AS-002`…, nombre, documento, teléfono, WhatsApp, correo, % general, % por categoría (`{"Celulares": 1.5}`), estado y fecha.
- Cada venta se atribuye de una de cuatro formas (`origen_asesor`):
  - `enlace`: la persona entró por `?asesor=AS-014`;
  - `manual`: escribió el código en el carrito;
  - `cliente`: el cliente tiene asesor fijo (`ef_clientes_asesor`) y se le asigna solo;
  - `admin`: el administrador lo asignó o lo corrigió.
- **Decisión:** el pedido por WhatsApp lleva solo "Asesor: AS-014", sin el nombre. Así la tienda no consulta ningún dato de asesores sin sesión, que es un criterio de aceptación. El admin ve el nombre en su panel.

### Comisión

- Cada ítem de la venta guarda el % vigente al registrarla. Si el % general o el de la categoría cambia después, las ventas ya registradas no cambian.
- Base de la comisión: unidades no devueltas × precio neto unitario (sin IVA y con descuentos aplicados). El IVA y el envío se guardan aparte y no cuentan.
- El cálculo lo hace la base de datos (vista `ef_comisiones`), no el navegador.
- Estados de la comisión:

  | Estado | Cuándo |
  |---|---|
  | `pendiente` | La venta no está pagada. |
  | `aprobada` | La venta está pagada. |
  | `pagada` | Se registró el pago al asesor con `ef_pagar_comisiones` (pide soporte). |
  | `anulada` | La venta se anuló. La comisión queda en 0. |

- Cuando la comisión ya se pagó, la venta no se puede anular, borrar, cambiar de asesor ni tocar en sus ítems. Un ajuste posterior (por ejemplo, una devolución) se registra aparte. `[Pendiente: definir cómo se descuenta un ajuste de un pago siguiente]`
- Si el admin corrige el asesor de una venta que aún no se paga, la comisión se recalcula con el % actual del nuevo asesor.
- Informe por periodo, con `ef_informe_comisiones(desde, hasta)`:

  | Columna | Qué suma |
  |---|---|
  | `total_vendido` | Base de las ventas no anuladas |
  | `por_aprobar` | Comisión de ventas aún sin pagar |
  | `causada` | Comisión de ventas pagadas |
  | `pagada` | Lo ya pagado al asesor |
  | `pendiente_pago` | Causada y aún no pagada |

  Un asesor que llama la función solo ve su fila.

## 3. Pasos para activarlo (los haces tú; nada de esto se ha hecho)

1. Desactiva el registro abierto (sección 1).
2. En el paso 8 del SQL, cambia `'pon-aqui-el-correo-admin'` por los correos de las cuentas que hoy entran a la nube del admin. Si no queda ningún administrador, el script se detiene y no aplica nada.
3. Supabase → SQL Editor → pega `supabase/fase-4b-portal.sql` → Run.
4. Comprueba que el portal admin sigue sincronizando (el indicador "Nube conectada").
5. Crea las cuentas de mayoristas y asesores con Authentication → Users → **Invite user** y agrégales su fila en `ef_perfiles` (desde el panel que se construirá en `admin.html`).
6. Sesión y límite de intentos:
   - Authentication → Sessions: duración del token de 1 hora (el valor por defecto) y, si el plan lo permite, cierre por inactividad.
   - Authentication → Rate Limits: revisa el límite de inicios de sesión por IP.

Para repetir la prueba local:

```
npm i @electric-sql/pglite   (en una carpeta fuera del proyecto)
node scripts/probar-portal-sql.mjs <esa carpeta>/node_modules/@electric-sql/pglite/dist/index.js
```

## 4. Lo que se construyó

### Portal admin: menú «Asesores y Comisiones» (solo Gerencia)

Necesita la sesión de nube del admin con una cuenta de rol `admin`. Pestañas:

| Pestaña | Qué hace |
|---|---|
| Asesores | Crear, editar, activar y desactivar asesores. Código automático (`AS-001`), % general y % por categoría del inventario. Botón para copiar el enlace `https://www.electrofuturo.co/?asesor=AS-001`. |
| Cuentas | Dar o quitar acceso a una cuenta ya invitada en Supabase: mayorista, asesor (con o sin permiso de ver precios mayoristas) o administrador. Tu propia cuenta no se cambia desde aquí. |
| Precios mayoristas | Elige la lista de precios del inventario (por defecto la que se llama «Precio mayorista») y la publica. Reemplaza toda la lista anterior. Los productos sin precio salen como «Consultar precio». |
| Ventas con asesor | Facturas de los últimos 90 días. Eliges el asesor y el origen (enlace, código en el pedido, cliente fijo o asignado aquí) y la venta se registra en la nube con el % de ese día. «Enviar cambios» manda anulaciones, devoluciones y pagos de crédito. Una venta con comisión pagada queda bloqueada. |
| Comisiones | Informe por periodo, por asesor y por venta. Descarga en CSV. Botón «Pagar» que pide fecha y soporte. |

El informe viejo «Comisiones» (vendedores internos y servicios) sigue igual. Ese sí recalcula con el % de hoy; para asesores externos usa el nuevo.

Cálculo de la base de cada ítem: precio de venta × (total ÷ subtotal, para repartir el descuento) ÷ (1 + IVA del producto). El envío no entra.

### Tienda

- `?asesor=AS-014` en cualquier enlace queda guardado 30 días en el navegador (`ef_asesor`, agregado a la política de cookies).
- Campo opcional «Código de asesor» en el pedido, ya lleno si llegó por enlace. Acepta `as014`, `AS-014`, etc.
- El mensaje de WhatsApp lleva «Asesor: AS-014 (enlace)» o «(código escrito)». Solo el código: la tienda no consulta datos de asesores.

### Página `/mayoristas`

- Inicio de sesión con la cuenta de Supabase. Sesión de máximo 12 horas (`ef_mayorista_sesion`). Tras 5 intentos fallidos espera 30 segundos o más; el límite real lo pone Supabase (Authentication → Rate Limits).
- Solo entra quien la base deja ver precios mayoristas (`ef_ve_mayoristas()`): mayorista, admin o asesor autorizado. Los demás ven «Tu cuenta no tiene acceso».
- Catálogo del portal admin (`public/catalog`, códigos `ACC-001`…), con la etiqueta fija «Precios mayoristas», buscador, categorías, pedido y envío por WhatsApp al número de pedidos de `config.js`.
- `noindex`, fuera del sitemap, bloqueada en `robots.txt` y con `X-Robots-Tag`.

**Ojo:** los códigos del inventario del admin (`ACC-001`) no son los SKU de la tienda pública (`EF-CC-001`). La página de mayoristas usa los del admin, que son los mismos con los que se publican los precios.

### Cómo se probó

- `scripts/probar-portal-sql.mjs`: 16 escenarios, incluidos roles, publicación de precios y registro de ventas.
- En el navegador, contra un Supabase simulado en local con el SQL real: crear y editar asesores, dar acceso, publicar precios, asignar ventas, informe, pago, CSV, bloqueo después del pago, enlace y campo de asesor en la tienda, y `/mayoristas` en escritorio y celular. No se tocó el proyecto real.

## 5. Lo que falta

1. Correr el SQL (sección 3) y crear las cuentas.
2. **Legal:**
   - agregar asesores y clientes mayoristas a la política de tratamiento de datos;
   - `[Pendiente: contrato con los asesores (comisión, independencia, pagos), redactado por el abogado]`.
3. Portal del asesor (opcional): que cada asesor vea sus ventas y comisiones. La base ya lo permite.
4. Clientes con asesor fijo (`ef_clientes_asesor`): la base los aplica solos, pero todavía no hay pantalla para cargarlos.
