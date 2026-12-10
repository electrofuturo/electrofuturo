# Fase 4C: revendedores con link privado de precios

Construido y probado en local. **Nada se ha aplicado en Supabase ni en Vercel.**

## Qué hace

- En el portal admin (Asesores y Comisiones → **Revendedores**) creas un revendedor con:
  - nombre o negocio (lo ve su cliente),
  - WhatsApp (a ese número llegan los pedidos del link),
  - correo y contraseña inicial de su cuenta,
  - **precio base**: mayorista o público,
  - **% de ganancia**.
- Cada revendedor tiene un **link privado**: `www.electrofuturo.co/c/<código>`. El código tiene 12 caracteres aleatorios y no se puede adivinar.
- Quien abre el link ve el catálogo con `base × (1 + %)`, redondeado a la centena hacia arriba, y pide por WhatsApp **al revendedor**. La página lleva el logo de Electrofuturo, dice «Catálogo de [nombre]» y no tiene enlaces a la tienda normal.
- Quien entra a `www.electrofuturo.co` sigue viendo los precios al público. Nada cambia ahí.
- El revendedor entra a `/mayoristas` con su correo y contraseña. Allí ve su link, con botones para copiarlo y compartirlo por WhatsApp. Con base mayorista también ve los precios mayoristas; con base público ve los precios al público.
- Desde el admin puedes editar la base y el %, apagar el link, o generar un **link nuevo** (el anterior deja de funcionar de inmediato).

## Seguridad

- El precio final lo calcula la base de datos (`ef_catalogo_revendedor`). Al navegador de quien abre el link solo llega el precio final: nunca la base ni el %.
- La página del link y `/c/` llevan `noindex` y están bloqueadas en `robots.txt`.
- La llave `service_role` de Supabase, que permite crear cuentas con contraseña, solo vive en la función de servidor `api/crear-usuario.js`. Esa función solo atiende a una sesión con rol admin.
- Un revendedor no puede cambiar su base ni su %: las reglas de la base lo impiden.

## Lo que hay que saber de los precios

Con la Fase 4D (`supabase/fase-4d-bases-revendedor.sql`), la base de cada revendedor puede ser uno de los cuatro valores que cada producto tiene en el Inventario del admin:

- **Costo (valor unitario):** el costo del producto. Ojo: los clientes del revendedor pueden deducir tu costo.
- **Precio punto** (precio 2).
- **Precio mayorista** (precio 3).
- **Precio público** (precio 1, cliente final).

El precio se lee del Inventario que el admin sincroniza en la nube, así que cambia solo cuando cambias el Inventario. Un producto sin ese valor sale como «Consultar precio». La lista publicada en «Precios mayoristas» solo decide lo que ven los mayoristas en `/mayoristas`.

## Pasos para activarlo (los haces tú)

Proyecto de Supabase: `ookaxlbcycjtjgvgbepo` (desde el 9 de diciembre de 2026; antes el sitio usaba `etbmoehmjrgkzincqmis`, al que no hay acceso). El primer equipo del admin que se conecte al proyecto nuevo, si estaba conectado a la nube anterior, copia todo lo de esa nube (ventas, clientes, imágenes, catálogo) al proyecto nuevo una sola vez. Cada equipo debe volver a entrar a la nube con una cuenta del proyecto nuevo.

0. Supabase → Authentication → Sign In / Providers → desactiva **Allow new users to sign up**. Así nadie crea cuentas por su cuenta.

1. Corre primero la Fase 4B (`docs/portal/fase-4b-diseno.md`) si no lo has hecho.
2. Supabase → SQL Editor → pega `supabase/fase-4c-revendedores.sql` → Run. Se puede correr más de una vez.
   Luego, igual, `supabase/fase-4d-bases-revendedor.sql`.
3. Para crear las cuentas desde el admin:
   1. Supabase → Project Settings → API Keys → copia una **Secret key** (`sb_secret_…`; o, en la pestaña de llaves antiguas, la `service_role`). Es secreta: no la pegues en ningún archivo ni chat.
   2. Vercel → el proyecto → Settings → Environment Variables → agrega `SUPABASE_SERVICE_ROLE_KEY` con esa llave, solo para Production.
   3. Vuelve a desplegar.

   Sin este paso todo funciona igual, pero cada cuenta se crea a mano en Supabase → Authentication → Users → Add user, con «Auto Confirm User» marcado. Luego, en Revendedores, completas los datos con el mismo correo.
4. Publica la lista de precios mayoristas, si usarás esa base.
5. Crea un revendedor de prueba, abre su link en una ventana privada y revisa los precios.

La contraseña inicial que genera el admin se la das al revendedor por un medio privado. Hoy no hay pantalla para que la cambie; si la olvida, la cambias tú en Supabase → Authentication → Users.

## Pruebas locales

```
node scripts/probar-revendedores-sql.mjs <carpeta>/node_modules/@electric-sql/pglite/dist/index.js
node scripts/probar-crear-usuario.mjs
```

La prueba de SQL corre la 4B y la 4C sobre un Postgres local y cubre:
- cálculo y redondeo de precios;
- que el link nunca expone la base;
- link inválido, link nuevo y revendedor desactivado;
- cambio de rol;
- que un revendedor no puede editar su propia fila.

La prueba de la función cubre los permisos y las validaciones de crear cuenta.

## Archivos

- `supabase/fase-4c-revendedores.sql`: tabla, funciones y permisos.
- `api/crear-usuario.js`: crea la cuenta en Supabase Auth.
- `admin.html`: pestaña Revendedores. En Cuentas, los revendedores se editan desde su pestaña.
- La página del link es la misma tienda (`index.html`): `vercel.json` redirige `/c/<código>` a `/?rev=<código>` y `assets/js/app.js` entra en modo revendedor (ver Fase 4E abajo).
- `assets/js/mayoristas.js`: el link (sin sesión) y la caja «Tu link para clientes» del portal.

## Fase 4E: tienda igual para revendedores, envío con imagen y WhatsApp del asesor

### Qué cambia
- **Link de revendedor = la tienda completa.** `/c/<código>` abre la tienda normal con `?rev=<código>`: mismo catálogo, categorías, buscador, ficha y carrito, con los precios del revendedor y su WhatsApp. Se ocultan cursos, ubicación, asistente, redes y todo botón al WhatsApp de Electrofuturo. El carrito del revendedor se guarda aparte del carrito normal. Un código inválido muestra «Este link no está activo».
- **Carrito (en todas partes):** Continuar → datos → enviar. Botones «Generar cotización (imagen)» y «Hablar con un asesor» (o «Hablar con <revendedor>»). Pago: Transferencia/Nequi, Acordar con un asesor, y Wompi deshabilitado con «Próximamente». Se quitó la verificación de pago simulada.
- **Imagen tipo remisión** (`assets/js/remision.js`): logo, número, fecha, cliente, productos con SKU, subtotal, descuento, envío, total y, en la tienda normal, los datos de pago con la referencia.
- **Envío:** en el celular se abre el menú de compartir con la imagen y el texto (se elige WhatsApp). En el computador la imagen se descarga y se abre el chat con el texto; el cliente adjunta la imagen. WhatsApp no permite adjuntar archivos desde un enlace.
- **A qué WhatsApp va:** link de revendedor → el revendedor; pedido con código de asesor (`?asesor=AS-014`) que tenga WhatsApp → el asesor; si no → Electrofuturo.

### Pasos (los haces tú)
1. En Supabase → SQL Editor, ejecuta `supabase/fase-4e-whatsapp-asesor.sql` (después de 4B). Solo crea la función `ef_whatsapp_asesor`: recibe un código AS-xxx y devuelve el WhatsApp de ese asesor si está activo.
2. En el admin, llena el WhatsApp de cada asesor. Sin WhatsApp, sus pedidos van al número principal.

### Datos de pago que muestra la tienda
Beneficiario Luz Estrella Acosta (C.C. 38259012), Bancolombia ahorros 06843038601, llave Bre-B @luza9012, Nequi 3142223523. Están en `CUENTAS_PAGO` de `assets/js/app.js`. No se muestran en los links de revendedor: ahí el cliente le paga al revendedor.
