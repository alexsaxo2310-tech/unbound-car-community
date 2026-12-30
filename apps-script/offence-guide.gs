/**
 * Backend for the offence guide. Deploy as a separate, sheet-bound web app;
 * see admins/offence-guide-setup.md for setup and deployment instructions.
 */
const SHEET_NAME = 'Offence Guide';
const ACTIONS = ['Warning in DMs', 'Removal', 'Detention 24H'];

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    if (data.action === 'list') return reply(listOffences());
    if (data.action === 'add') {
      if (!validToken(data.token)) {
        return reply({ status: 'expired', message: 'Please sign in again.' });
      }
      return reply(addOffence(data));
    }
    return reply({ status: 'error', message: 'Unknown request.' });
  } catch (error) {
    console.error(error);
    return reply({ status: 'error', message: 'Something went wrong. Please try again.' });
  }
}

function validToken(token) {
  const secret = PropertiesService.getScriptProperties().getProperty('TOKEN_SECRET');
  const parts = String(token || '').split('.');
  return Boolean(secret) && parts.length === 2 && Number(parts[0]) > Date.now() &&
    parts[1] === Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(parts[0], secret));
}

function addOffence(data) {
  const name = typeof data.name === 'string' ? data.name.trim() : '';
  const action = data.resultingAction;
  if (!name || name.length > 200 || !ACTIONS.includes(action)) {
    return { status: 'error', message: 'Enter an offence (up to 200 characters) and choose an action.' };
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    // Store user input as text, never as a spreadsheet formula.
    getSheet().appendRow(["'" + name, "'" + action]);
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  return { status: 'success' };
}

function listOffences() {
  const sheet = getSheet();
  const rows = sheet.getDataRange().getDisplayValues().slice(1);
  return {
    status: 'success',
    offences: rows.filter(row => row[0] && ACTIONS.includes(row[1]))
      .map(row => ({ name: row[0], resultingAction: row[1] }))
  };
}

function getSheet() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  if (!sheet) throw new Error('The Offence Guide tab was not found.');
  return sheet;
}

function reply(body) {
  return ContentService.createTextOutput(JSON.stringify(body))
    .setMimeType(ContentService.MimeType.JSON);
}
