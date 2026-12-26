# The Kickhouse KE (Next.js)

1. Create a free Postgres database (for example at neon.tech) and copy its connection string.
2. Copy `.env.example` to `.env.local` and fill in `DATABASE_URL` a long `ADMIN_PASSWORD`, and a different random `SESSION_SECRET` (`openssl rand -hex 32`).
3. `npm install`, then `npm run dev`. Open http://localhost:3000. Tables are created on first load.
4. Sign in at `/admin` to set your WhatsApp number and add shoes.

Deploy: push to GitHub, import into Vercel, add the three environment variables, then connect your domain.

Customers can sign up to keep their cart across devices. There is no password reset or email verification yet.

Reviews are open to anyone, with no spam limit. Delete unwanted ones while signed in.
