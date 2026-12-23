# Lead Alerts (test version)

Customers post a job. Businesses in that trade and area get a push notification, and the first three to respond get the customer's number. Separate from the CRM: own code, own database.

- `/` customer post page
- `/job/<token>` the customer's private page showing who responded
- `/pro` business app (add to the iPhone Home Screen from Safari, then sign up inside it)

Run: `npm install && npm start`. Test: `npm test`. Trades are listed at the top of `server.js`.

## Going live
Needs one always-on Node 22.13+ server with HTTPS and a persistent disk. Run a single instance.
On Render: new Web Service, root directory `lead-alerts`, build `npm install`, start `npm start`, disk mounted at `/data`.

| Variable | Value |
|---|---|
| `NODE_ENV` | `production` |
| `NODE_VERSION` | `22` |
| `DATA_DIR` | `/data` |
| `INVITE_CODE` | a code you give to businesses you approve |
| `PUBLIC_URL` | the site's https address |

Keep the disk: `vapid.json` on it holds the notification keys. If it is lost, every business must turn alerts on again.

## Not built yet
Payments, phone number verification, PIN reset, admin screen, privacy policy and terms, automatic deletion of old jobs.
