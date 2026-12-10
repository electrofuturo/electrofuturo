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
- `revendedor.html`, generado por `scripts/generar-paginas.mjs`: la página del link. `vercel.json` reescribe `/c/<código>` hacia ella.
- `assets/js/mayoristas.js`: el link (sin sesión) y la caja «Tu link para clientes» del portal.
