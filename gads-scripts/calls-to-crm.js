/**
 * OHM CRM: send Google Ads phone calls to the client lead bank.
 *
 * Paste into the client's Google Ads account: Tools > Bulk actions > Scripts > + New script.
 * Set CLIENT below, paste the feed password (Render > ohm-crm > Environment > GADS_FEED_PASS) into PASS,
 * Authorize, Preview, Save, then set Frequency to Hourly.
 *
 * Every run sends the last DAYS days of calls. The CRM drops any call it already has, so a run that
 * repeats calls is harmless, and calls Google posts late (often a day) are picked up on a later run.
 * Google's API gives the caller's area code (empty under 15 s), never the full number. Full numbers come from the
 * Call details report, imported on the CRM's Conversions page.
 */
var CLIENT = 'vnphc';               // vnphc | sun-and-shield | ifab
var USER = 'PASTE_GADS_FEED_USER';  // Render > GADS_FEED_USER
var PASS = 'PASTE_GADS_FEED_PASS';  // Render > GADS_FEED_PASS
var URL = 'https://app.openheartmediaco.com/gads/calls';
var DAYS = 7;

function main() {
  var tz = AdsApp.currentAccount().getTimeZone();
  var since = Utilities.formatDate(new Date(Date.now() - DAYS * 864e5), tz, 'yyyy-MM-dd') + ' 00:00:00';
  var calls = readCalls(since, true);
  if (calls === null) calls = readCalls(since, false);   // some accounts refuse ad_group on call_view; retry without it
  if (calls === null) throw new Error('call_view query failed twice; see the log above.');
  var res = UrlFetchApp.fetch(URL, {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Basic ' + Utilities.base64Encode(USER + ':' + PASS) },
    payload: JSON.stringify({ client: CLIENT, customer_id: AdsApp.currentAccount().getCustomerId(), time_zone: tz, calls: calls })
  });
  Logger.log('CRM answered ' + res.getResponseCode() + ': ' + res.getContentText().slice(0, 500));
  if (res.getResponseCode() !== 200) throw new Error('CRM did not accept the calls (HTTP ' + res.getResponseCode() + ').');
}

function readCalls(since, withAdGroup) {
  var q = 'SELECT call_view.start_call_date_time, call_view.call_duration_seconds, call_view.caller_area_code, ' +
    'call_view.call_status, call_view.call_tracking_display_location, call_view.type, campaign.name' +
    (withAdGroup ? ', ad_group.name' : '') +
    " FROM call_view WHERE call_view.start_call_date_time >= '" + since + "'";
  var out = [];
  try {
    var rows = AdsApp.search(q);
    while (rows.hasNext()) {
      var r = rows.next(), v = r.callView || {};
      out.push({
        start: v.startCallDateTime, precision: 'minute', duration: v.callDurationSeconds || 0,
        area_code: v.callerAreaCode || '', status: v.callStatus || '', display_location: v.callTrackingDisplayLocation || '',
        call_type: v.type || '', campaign: (r.campaign && r.campaign.name) || '', ad_group: (r.adGroup && r.adGroup.name) || ''
      });
    }
  } catch (e) { Logger.log('Query ' + (withAdGroup ? 'with' : 'without') + ' ad group failed: ' + e); return null; }
  Logger.log(out.length + ' calls since ' + since + (withAdGroup ? '' : ' (no ad group)'));
  return out;
}
