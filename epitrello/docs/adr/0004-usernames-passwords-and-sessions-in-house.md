# Usernames and passwords, with sessions in the database, built in-house

A person signs up with a username and a password and nothing else. No user has an email address,
since nothing in EpiTrello sends mail. The server keeps each session as a row in SQLite and gives
the browser an opaque token in a cookie. The code is EpiTrello's own, about 150 lines modelled on
the single-file session code that replaced [Lucia](https://github.com/lucia-auth/lucia), rather
than a library such as better-auth.

## The rules

- **Username**: 5 to 15 characters of `A–Z a–z 0–9 _`, not containing `admin` or `epitrello`,
  unique regardless of case and shown as typed. **Display name**: 1 to 50 characters of any text.
  Both are fixed once chosen. The rules are modelled on X's.
- **Password**: 15 to 128 characters, with no composition rule. It is refused, and the reason
  given, when it is on an offline blocklist of common passwords. This is what NIST SP 800-63B
  revision 4, §3.1.1.2, requires of a password that is the only factor. It is hashed with
  `Bun.password`'s argon2id at its defaults (`m=65536, t=2, p=1`).
- **Throttle**: per username, in the server's memory. After each failed sign-in the next attempt
  waits longer, from 30 seconds up to an hour, and a successful sign-in resets the wait. It never
  disables an account.
- **Sessions**: the token is `<id>.<secret>`, and the row keeps the id, the SHA-256 of the
  secret, the user, and when the session was created and last verified. A session ends after 30
  days without use, and its expiry is renewed at most once an hour. A user may have several.
  Signing up signs the user in. Signing out deletes this browser's session.
- **Cookie**: unsigned, `HttpOnly; Secure; SameSite=Lax; Path=/`.
- **One origin**: the web app and the API share one origin, through Vite's proxy in development,
  and the server sends no CORS headers. It refuses any request other than `GET` or `HEAD` whose
  `Origin`, or `Sec-Fetch-Site` when `Origin` is missing, is not its own. That includes signing
  up and signing in, so another site cannot sign a browser in to an account of its choosing.

## Considered options

- **Signing in through GitHub or Google**, alone or beside passwords. Every fresh clone and CI run
  would need an OAuth app's client secret, every demo user an account there, and the sprint a
  second sign-in flow.
- **An email address as the identity**: it could not be verified, and a forgotten password could
  not be reset by mail.
- **A stateless JWT** (`@elysia/jwt` 2.0.0-rc.0).
  - Signing out cannot end a token before it expires without a denylist, which is a session table
    again.
  - Every request to a board reads SQLite for its members anyway.
  - In a cookie it still needs protection against cross-site requests; in `localStorage`, any
    injected script can read it.
  - The plugin's `verify` also accepted an HS384 token on an HS256 setup.
- **A short-lived JWT with a refresh token in the database**: the session table, plus a token,
  plus refresh handling in the web app.
- **better-auth 1.7.30**, prototyped on Elysia 2.0.0-rc.9 with Drizzle 0.45.4.
  - It meets the hashing, the password lengths, the username rules, the session lifetime and the
    cookie by configuration, and offers OAuth, OIDC, email verification, password change, signing
    out everywhere and account deletion.
  - Its sign-up requires an email and its `email` column is required, so EpiTrello would store a
    placeholder address or write its own sign-up around the library.
  - It stores session tokens in plain text, which makes its signing secret mandatory.
  - Its origin check covers only its own `/api/auth/*` routes, and its username sign-in accepted a
    request from another origin.
  - Eden cannot see routes added with `.mount()`, and `better-auth/solid` does not load on Solid 2,
    since it imports `solid-js/store`.
  - The throttle per username would be EpiTrello's code there too.
  - It shipped 27 stable releases between 24/09 and 07/12/2026, each one to pin.
- **NIST's cap of 100 consecutive failures**, which disables a password until it is bound again
  (§3.2.2). EpiTrello has no way to bind a password again, so the cap would let anyone lock any
  user out for good by typing their username.

## Consequences

- A forgotten password is a lost account, and the user guide says so. Changing a username, a
  display name or a password, deleting an account, and signing out everywhere come after the MVP.
- Signing in through a provider, or verifying an email, can come with better-auth later. Moving to
  it then is a data migration: the argon2id hashes move into its `account` table as they are, and
  sessions are dropped.
- The server has no secret to keep for sign-in, and a database snapshot holds only hashes of
  session secrets.
- A signed-in request reads one session with its user, and writes at most once an hour.
- The throttle forgets on restart. Anyone can keep a user waiting up to an hour by guessing at
  their username.
- However the host serves the web app's files, they have to stay on the API's origin.
