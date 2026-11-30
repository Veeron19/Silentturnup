# Silent turnup

A Nairobi events and ticketing platform built with Next.js, Prisma, PostgreSQL, Auth.js, M-Pesa, Resend, and Cloudinary.

Guests can discover events, buy tickets with M-Pesa, and receive QR tickets by email. Authorized staff manage events from the admin dashboard.

## Requirements

- Node.js 20 or newer
- PostgreSQL
- npm

## Local setup

1. Install dependencies:

   ```sh
   npm install
   ```

2. Create a private local environment file and fill in its values:

   ```sh
   cp .env.example .env
   ```

   Keep `.env` private. It contains credentials and is excluded from Git.

3. Create the database, then apply the checked-in migrations:

   ```sh
   createdb silentturnup
   npx prisma migrate deploy
   ```

4. Create or update the seeded administrator using `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` from `.env`:

   ```sh
   npm run db:seed
   ```

5. Start the development server and open [http://localhost:3000](http://localhost:3000):

   ```sh
   npm run dev
   ```

6. Run unit tests:

   ```sh
   npm test
   ```

Database integration tests are skipped by default. To run them, configure a separate empty test database and use `RUN_DB_TESTS=1 npm test`.

## Admin and guest access

- Administrators sign in at `/login`; successful sign-in opens `/admin`.
- Guest registration and customer logins are disabled.
- Guests do not need an account. Confirmed tickets are sent to the purchase email address.
- Development includes a local test checkout that does not make a payment and produces a ticket marked as invalid for event entry.

## M-Pesa configuration

Start with Daraja sandbox credentials. Set `APP_URL` to the public HTTPS address Safaricom can reach when testing callbacks. Configure `MPESA_CALLBACK_SECRET` and the callback URL will be:

```text
<APP_URL>/api/payments/mpesa/callback/<MPESA_CALLBACK_SECRET>
```

Use production Daraja credentials only after completing Safaricom's go-live process. Never use sandbox credentials in production.

## Scheduled maintenance

`vercel.json` schedules `/api/cron/maintenance` once daily at 00:00 UTC, which is compatible with Vercel Hobby. Configure a long random `CRON_SECRET` in the deployment environment. The endpoint requires it in the `Authorization` header.

Reservation correctness does not depend on the scheduled job: expired holds are also released when a new checkout is started, and wave rollovers are evaluated then. The daily job handles background cleanup and rollovers when there is no checkout activity.

## Project layout

- `src/app` — public pages, admin dashboard, and API routes
- `src/components` — interactive site and admin UI
- `src/lib` — authentication, payments, ticketing, and inventory logic
- `prisma` — database schema, migrations, and seed script
- `tests` — unit and database integration tests
