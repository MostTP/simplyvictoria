# Simply Victoria

Storefront built with Next.js, Supabase (Postgres, Auth, and Storage), and Flutterwave.

## Supabase setup

This project starts with a fresh Supabase store; existing WordPress products,
orders, and customer passwords are not imported.

1. Create a Supabase project and open its SQL Editor.
2. Run [`supabase/schema.sql`](./supabase/schema.sql) once to create the catalog,
   orders, access policies, seed categories/tags, and public product-image bucket.
   For an existing project, run any new SQL files in `supabase/migrations/` as
   they are added.
   Run [`20261127_checkout_idempotency.sql`](./supabase/migrations/20261127_checkout_idempotency.sql)
   and [`20261208_flutterwave_payments.sql`](./supabase/migrations/20261208_flutterwave_payments.sql)
   before deploying the idempotent checkout endpoint to an existing project.
3. Add these environment variables to `.env.local` and the production host:

   ```dotenv
   NEXT_PUBLIC_SUPABASE_URL=
   NEXT_PUBLIC_SUPABASE_ANON_KEY=
   SUPABASE_SERVICE_ROLE_KEY=
   NEXT_PUBLIC_BASE_URL=https://www.simplyvictoria1.com
   FLUTTERWAVE_SECRET_KEY=
   FLUTTERWAVE_SECRET_HASH=
   ```

   Keep the service-role key and Flutterwave secrets server-side; never prefix them
   with `NEXT_PUBLIC_` or commit them.
4. Enable email/password sign-in in Supabase Auth and configure the site URLs
   and email-confirmation behavior for local development and production.
5. Create a user through the registration page, then promote the intended store
   administrator in the Supabase SQL Editor:

   ```sql
   update auth.users
   set raw_app_meta_data =
     coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
   where email = 'admin@example.com';
   ```

   Sign out and back in after changing the role so the user's access token
   contains the updated app metadata.
6. Configure a Flutterwave webhook at
   `https://your-store-domain/api/flutterwave/webhook`, set its secret hash to
   `FLUTTERWAVE_SECRET_HASH`, and use the `charge.completed` event.
   Keep the existing Stripe key and webhook configured until any in-progress
   Stripe checkouts have completed; `STRIPE_SECRET_KEY` and
   `STRIPE_WEBHOOK_SECRET` are used only for those legacy orders.

The admin page manages products, categories/tags, product images, and shared
storefront images. Card payments use Flutterwave hosted checkout. Bank transfer is not
available, and checkout currently does not add tax; confirm applicable tax
requirements before accepting orders.

To import a WooCommerce product CSV into the configured Supabase project, run:

```bash
node scripts/seed-catalog.mjs /path/to/woocommerce-export.csv
```

The importer matches existing products by SKU and preserves existing product
images. CSV image URLs are not copied; ensure they are accessible and upload
images separately through the admin page.

Public product and storefront-image data is cached briefly and refreshed after
admin updates. Account, order, checkout, and admin responses are not shared or
cached. Scroll reveals use CSS scroll-driven animations where supported and
respect the browser's reduced-motion preference.

## Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Deployment

Configure the same environment variables on the deployment host and set
`NEXT_PUBLIC_BASE_URL` to the canonical storefront origin.
