// Google Apps Script for the Lumo experiment log.
// 1. Make a Google Sheet with a tab named "events".
// 2. Extensions › Apps Script, paste this file, save.
// 3. Deploy › New deployment › Web app · Execute as: Me · Who has access: Anyone.
// 4. Copy the /exec URL into ENDPOINT in js/track.js.
function doPost(e) {
  const d = JSON.parse(e.postData.contents);
  const { t, pid, arm, sid, event, ...rest } = d;
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('events');
  if (sheet.getLastRow() === 0) sheet.appendRow(['received', 'client_time', 'pid', 'arm', 'session', 'event', 'details']);
  sheet.appendRow([new Date(), t, pid, arm, sid, event, JSON.stringify(rest)]);
  return ContentService.createTextOutput('ok');
}
