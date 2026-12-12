# Login

People can sign in with Google or with an email address and password. They can also open the demo without an account, because all of its data is made up.

Our own Logto server does the sign-in. It checks passwords, sends the emails and talks to Google, so this app never sees a password.

## Turn it on

Until the settings below exist, the login page says sign-in is not set up and only the demo button works.

1. In the Logto console, create a **Traditional web** application called SpyHack.
2. Add these redirect URIs:
   - `https://spyhack-teal.vercel.app/auth/callback`
   - `http://localhost:3000/auth/callback`
3. Set the values below in Vercel for Production, and in `.env.local` on your computer. Never commit them.
4. Deploy again. Vercel only uses new settings in new deployments.

| Name | Value |
|---|---|
| `OIDC_ISSUER` | The issuer address from the Logto application page. It ends in `/oidc`. |
| `OIDC_CLIENT_ID` | The app ID |
| `OIDC_CLIENT_SECRET` | The app secret |
| `SESSION_SECRET` | A new random value from `openssl rand -base64 32` |

Preview deployments have a different address each time, so sign-in does not work on them. Use the demo button there.

## How it works

- `src/app/auth` starts the sign-in, handles the return, and logs people out. It uses the standard OpenID Connect code flow with PKCE, through the `openid-client` library.
- A signed cookie that scripts cannot read keeps people signed in for 7 days. It holds their name, email, picture link and Logto ID. Nothing is stored in a database.
- `src/proxy.ts` sends new visitors to the login page. It only checks that a cookie exists. **Before showing or saving anything private, call `getUser()` on the server.** It checks that the cookie is real.
- Logging out ends the SpyHack session only. The next sign-in always asks who you are.
