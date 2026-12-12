# Login

People sign in with a 6-digit code sent to their email. There is no password. They can also open the demo without an account, because all of its data is made up.

CyberSight has its own accounts in its own database. It shares nothing with Cila.

| Way in | Status |
|---|---|
| Email code | On |
| Google | Built and tested against a stand-in for Google. The button appears once CyberSight has its own Google key. |
| Demo without an account | On |

## Email

- **Sending:** codes come from `CyberSight <hello@wayrise.app>` through Resend, the same setup as our Wayrise app.
- **Receiving:** replies to `hello@wayrise.app` are forwarded to the team's Gmail by Cloudflare.
- **Daily limit:** Resend's free plan allows 100 emails a day, shared with Wayrise. CyberSight stops at 80.

## Turn on Google

1. In the [Google Cloud console](https://console.cloud.google.com/auth/clients), make a project called CyberSight and fill in the consent screen.
2. Create an OAuth client of type **Web application** with these redirect URIs:
   - `https://spyhack-teal.vercel.app/auth/callback`
   - `http://localhost:3000/auth/callback`
3. Publish the app under **Audience**. Until then, only the test users you list can sign in.
4. Add `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in Vercel for Production, then deploy again.

## Settings

Set these in Vercel for Production, and in `.env.local` on your computer. Never commit them. A way of signing in stays hidden until its settings exist.

| Name | Value |
|---|---|
| `SESSION_SECRET` | A random value from `openssl rand -base64 32` |
| `DATABASE_URL` | Already added by the Neon database in Vercel |
| `RESEND_API_KEY` | A Resend key that can only send from `wayrise.app` |
| `MAIL_FROM` | `CyberSight <hello@wayrise.app>` |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | From the Google steps above |

For a new database, run `node --env-file=.env.local scripts/setup-db.mjs` once to create the tables in `db/schema.sql`.

## How it works

- A code works once, for 10 minutes, with up to five tries, and only in the browser that asked for it. The database keeps a keyed hash of the code, not the code.
- An address can get one code a minute and five an hour. One internet address can ask for 30 an hour. People on the same event Wi-Fi share that limit.
- Signing in with Google or an email code opens the same account when the address is the same.
- A signed cookie that scripts cannot read keeps people signed in for 7 days.
- `src/proxy.ts` sends new visitors to the login page. It only checks that a cookie exists. **Before showing or saving anything private, call `getUser()` on the server.** It checks that the cookie is real.
