src/app/(site)        public pages (home, about, gallery, FAQ)
src/app/events        event list + /events/[slug] with checkout
src/app/account       legacy guest account URL redirects to admin sign-in; tickets are emailed
src/app/admin         dashboard (role-gated)
src/app/scan          mobile QR check-in
src/app/api/*         payments/mpesa (initiate + callback), cron, tickets, checkin
src/lib/mpesa         daraja client, stk push, stk query, callback validation
src/lib/waves         wave resolver, atomic reservation
src/lib/tickets       reference + QR token generation, PDF
src/lib/email         resend client + templates
tests                 vitest: pricing, wave transitions, oversell, duplicate callback
