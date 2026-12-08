/* =====================================================================
   Copilab event log: paste this at the BOTTOM of your existing Apps Script
   (the one behind the /exec URL in copilab.js). Don't change your doGet.

   1. Paste, then click Save.
   2. Pick "setupEventsTab" in the function menu at the top, click Run once.
      It makes the "events" tab with the right headers. (If it asks for
      permission, allow it: it's your own script and your own sheet.)
   3. Deploy > Manage deployments > pencil icon > Version: "New version" > Deploy.
      Use "Manage deployments", NOT "New deployment", so the /exec URL stays the same.

   If you already have a function called doPost, tell Claude before pasting.
   If your script is not attached to the sheet (it uses openById), change
   getSheet_() below to use your sheet ID, the same way your insert code does.
   ===================================================================== */

var EVENT_HEADERS = ["visitor_id", "session_id", "time", "page", "event", "detail", "device", "utm", "group"];
var EVENT_NAMES = ["landing_view", "notebook_open", "demo_open", "coco_chat", "code_approved",
                   "notebook_accepted", "file_open", "tab_switch", "time_on_page", "cta_click"];

function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName("events") || setupEventsTab();
}

/* Run this once by hand. Safe to run again: it never deletes rows. */
function setupEventsTab() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName("events") || ss.insertSheet("events");
  if (sh.getLastRow() === 0) {
    sh.appendRow(EVENT_HEADERS);
    sh.setFrozenRows(1);
  }
  return sh;
}

/* The website sends events with navigator.sendBeacon, which is a POST.
   Everything is in the URL: ?action=event&data={...json...} */
function doPost(e) {
  var p = (e && e.parameter) || {};
  if (p.action === "event") {
    try {
      var row = JSON.parse(p.data || "{}");
      if (EVENT_NAMES.indexOf(row.event) !== -1) {      // ignore anything unknown
        var lock = LockService.getScriptLock();
        lock.tryLock(5000);
        try {
          var sh = getSheet_();
          var headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
          sh.appendRow(headers.map(function (h) { return clean_(row[h]); }));
        } finally {
          lock.releaseLock();
        }
      }
    } catch (err) {
      // bad data: skip it quietly, the website doesn't wait for an answer
    }
  }
  return ContentService.createTextOutput("ok");
}

/* short text only; a leading = + - @ would make Sheets run it as a formula */
function clean_(v) {
  if (v === undefined || v === null) return "";
  var s = String(v).slice(0, 80);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}
