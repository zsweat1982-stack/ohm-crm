> **Easiest install:** on the CRM's Conversions page, open Google Ads calls → *Install the hourly script in Google Ads* and click *Copy … script*. It comes with the client and login already filled in (admins only), so you skip the Render lookup below.

# Google Ads calls -> OHM CRM lead bank

Every Google Ads phone call (call button on an ad, or the tracked number on the client's site) lands in the
client lead bank next to the website form leads, as a lead with kind `call`. See the Conversions page
(All / Forms / Calls filter).

## Why two paths

- **Hourly script (automatic, the main path).** `calls-to-crm.js` runs inside each client's Google Ads account
  every hour and posts the last 7 days of calls to `POST /gads/calls`. Google posts calls a few hours to a day
  late; re-sending is harmless because the CRM skips calls it already has. It needs no server, no OAuth app and
  no Gmail parsing, so it is the most reliable route.
  Limit: Google's API (`call_view`) never gives the caller's full number, only the area code, and leaves even
  the area code empty on calls under 15 seconds.
- **Call details report (full numbers).** Google Ads > Reports > Predefined reports > Call details shows the
  full caller number (only for recent calls; older ones show `--`) but only the hour of the call. Download it
  as CSV and use "Import Google Ads calls" on the Conversions page. Matching calls get their number filled in;
  nothing is added twice. Add the Ad group column to fill in Search ad groups (doing so hides Performance Max
  rows in Google's report, so import the plain report first if you want every call).

Only calls from the call button on an ad that last 60 seconds or more are kept, from Nov 17, 2026 on. Calls to the website tracked number and
earlier calls are dropped (CALLS_START / callKept in server.js).

Dedupe: client + the hour the call started + duration + caller area code (area code ignored under 15 s).

## Install in a client account (about 3 minutes each)

1. Google Ads > the client account > Tools > Bulk actions > Scripts > + > New script. VNPHC (976-723-7237) and
   Sun & Shield (781-488-6780): zac@openheartmediaco.com. iFab (551-491-7146): openheartmediamcc@openheartmediaco.com,
   under the Open Heart Media manager account 403-281-6552.
2. Name it `OHM calls to CRM`. Paste `calls-to-crm.js`.
3. Set `CLIENT` (`vnphc`, `sun-and-shield` or `ifab`). Paste `GADS_FEED_USER` and `GADS_FEED_PASS` from
   Render > ohm-crm > Environment into `USER` and `PASS` yourself.
4. Authorize, then Preview. The log should end with `CRM answered 200: {"ok":true,...}`.
5. Save, close, and set Frequency to **Hourly**.

## One-line test

Shows the newest call the CRM has for a client (`last_call`, UTC) and the total. Run it, then again an hour or
two after a test call to the client's ad number:

    curl -s -u "$GADS_FEED_USER:$GADS_FEED_PASS" -H 'Content-Type: application/json' -d '{"client":"vnphc","calls":[]}' https://app.openheartmediaco.com/gads/calls

## For reports

`GET /api/client-leads?client=<slug>&from=YYYY-MM-DD&to=YYYY-MM-DD` (team session) returns the leads and a
`summary`: leads, forms, calls, calls 60 s+, missed, known callers, hidden numbers, calls by source and by
campaign / ad group, and leads by stage.
