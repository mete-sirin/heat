## Architecture & Request Flow

- **Express 5:** Uses Express 5.2 for native async error handling (no try/catch wrapper boilerplate needed around async route handlers).
- **Same-Origin Reverse Proxy:** Nginx receives all HTTPS traffic on port 443. Requests starting with `/api/` get proxied internally to Node running on `127.0.0.1:3000`. This allows the browser to automatically include HTTP-only cookies without dealing with third-party cookie restrictions.
- **In-Process Cron:** One `node-cron` schedule, [`jobs/nightlyCron.js`](jobs/nightlyCron.js), runs inside the API process at midnight UTC. It runs [`jobs/subscriptionBilling.js`](jobs/subscriptionBilling.js), which processes each subscription renewal in its own database transaction.

---

## Database & Query Highlights

- **No ORM / Raw Queries:** All queries use `mysql2/promise` with a connection pool.
- **Database-Level Aggregation:** Spending category totals and payment method breakdowns are calculated directly in MySQL using `GROUP BY`, `SUM()`, and `COUNT()` instead of sending thousands of rows to the frontend for JavaScript to process.
- **Calculated Balance:** The balance is the money spent this month. [`models/balanceModel.js`](models/balanceModel.js) adds it up from `spendings` and `subscription_charges` on every request, using the month in the user's time zone. It used to be a stored total in `users.balance`, which drifted whenever a write or the monthly reset got it wrong. Both tables have an index on the user and the date, so the sum only reads one user's rows for one month.
- **Transactions for Recurring Bills:** When a subscription renews, the nightly billing job saves the charge and advances the next billing date inside a single MySQL transaction (`START TRANSACTION` / `COMMIT`) with rollback on error. A unique key on the subscription and date stops the same date from being billed twice.
- **Saved Charges:** Every billing date is saved as a row in `subscription_charges` with its own name, category and amount, so the history stays correct after a price change or a deleted subscription. Edits only change the current month's charges.

---

## Profile Pictures

- **Files on Disk:** Pictures are saved in the folder set by `PROFILE_PICTURE_DIR`, and `users.profile_picture` holds only the file name. In production the folder is outside the repository, so deploys don't touch it. The nightly backup doesn't include it.
- **Small Before Upload:** The browser crops the picture to a square and shrinks it to 256x256, which also removes hidden data such as the GPS location. The server accepts up to 200 KB and checks that the file starts like a JPEG.
- **Random File Names:** The server picks a new random name for every upload. A user can't overwrite another file, and browsers can cache each picture for a year, because a new one has a new address.

---

## Auth & Security Choices

- **HTTP-Only Cookies:** JWTs are stored in an `httpOnly` cookie (`access_token`) with `sameSite: 'lax'` and `secure: true` in production, protecting auth tokens from XSS theft.
- **Timing Attack Prevention:** When someone tries to log in with an email that doesn't exist, the server still runs a dummy `bcrypt.compare()` against a dummy hash. The response time remains consistent so attackers can't enumerate valid email accounts.
- **Instant Token Revocation:** JWTs contain an `iat` (issued-at) timestamp. Whenever a user logs out or changes their password, the database updates `logged_out_at` or `password_changed_at`. The auth middleware checks this on every request, immediately invalidating old tokens even before their 7-day expiration.
- **Rate Limiting:** Auth routes are capped at 50 requests per 15 minutes, and email triggers (verification / password reset) are capped at 10 requests per hour.

---

## Hetzner VPS & Production Setup

- **Server:** Unmanaged Ubuntu 24.04 LTS VPS on Hetzner Cloud.
- **SSH Hardening:** Key-only authentication (Ed25519), password authentication disabled, and direct root login disabled.
- **UFW Firewall:** Only ports `22` (SSH), `80` (HTTP), and `443` (HTTPS) are exposed. MySQL (`3306`) and the Node app (`3000`) are bound strictly to `127.0.0.1`.
- **Process Supervisor:** `systemd` manages the Node service (`heat-api.service`), ensuring automatic restarts on failure and zero-downtime boots.
- **Automated Backups:** A nightly cron runs [`scripts/backup.sh`](../scripts/backup.sh) at 02:00 UTC. It dumps MySQL with `--single-transaction`, compresses it, applies a 14-day retention policy, and sends an alert email via Resend if the backup fails.

---

## Run Locally

### 1. Database setup

```bash
# Create database and import tables from schema.sql
mysql -u root -p -e "CREATE DATABASE heat;"
mysql -u root -p heat < schema.sql
```

### 2. Install & start

```bash
# Create your .env file from the template (.env.example)
cp .env.example .env

# Install dependencies and start development server
pnpm install
pnpm start
```

---

## Other Docs

- [**Root README (Project Overview)**](../README.md)
- [**API Documentation**](../docs/api.md)
- [**Frontend README**](../client/README.md)
