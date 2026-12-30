/**
 * Backend for meetsneventsidea.html and admins/adminsmeetreview.html.
 *
 * Setup:
 * 1. Create a new Google Sheet, then open Extensions > Apps Script.
 * 2. Replace the editor contents with this file and save.
 * 3. Project Settings > Script Properties: add TOKEN_SECRET, identical to the one
 *    in the sign-in project (see meet-admin-login.gs).
 * 4. Deploy > New deployment > Web app. Execute as "Me", who has access "Anyone".
 * 5. Paste the /exec URL into MEET_IDEAS_URL in meet-ideas-config.js.
 *
 * After editing this script: Deploy > Manage deployments > Edit > New version.
 * Keep the Sheet itself shared with admins only.
 */

const SHEET_NAME = 'Meet Ideas';
const HEADERS = ['Submitted', 'Name', 'Instagram', 'Type', 'Vehicles', 'Date', 'Time', 'Description', 'ID'];
const TYPES = ['Meet', 'Event'];
const VEHICLES = ['Cars', 'Motorbikes', 'Cars & Motorbikes'];

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    if (data.action === 'submit') return reply(submitIdea(data));
    if (data.action === 'list' || data.action === 'delete') {
      if (!validToken(data.token)) {
        return reply({ status: 'expired', message: 'Please sign in again.' });
      }
      return reply(data.action === 'list' ? listIdeas() : deleteIdea(data.id));
    }
    return reply({ status: 'error', message: 'Unknown request.' });
  } catch (error) {
    console.error(error);
    return reply({ status: 'error', message: 'Something went wrong. Please try again.' });
  }
}

function submitIdea(data) {
  const clean = (value, max) => String(value || '').trim().slice(0, max);
  const idea = {
    name: clean(data.name, 80),
    instagram: clean(data.instagram, 31),
    type: clean(data.type, 10),
    vehicles: clean(data.vehicles, 20),
    date: clean(data.date, 10),
    time: clean(data.time, 5),
    description: clean(data.description, 1500)
  };
  const today = Utilities.formatDate(new Date(), 'Europe/London', 'yyyy-MM-dd');

  if (Object.values(idea).some(value => !value) ||
      !TYPES.includes(idea.type) ||
      !VEHICLES.includes(idea.vehicles) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(idea.date) || idea.date < today ||
      !/^\d{2}:\d{2}$/.test(idea.time)) {
    return { status: 'error', message: 'Please check every field. The date cannot be in the past.' };
  }

  // The leading apostrophe stores input as plain text, so it can never run as a formula.
  const row = [new Date()].concat([
    idea.name, idea.instagram, idea.type, idea.vehicles, idea.date, idea.time, idea.description
  ].map(value => "'" + value), Utilities.getUuid());

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    getSheet().appendRow(row);
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  return { status: 'success' };
}

// Tokens are issued by meet-admin-login.gs: "<expiry>.<signature of expiry>"
function validToken(token) {
  const secret = PropertiesService.getScriptProperties().getProperty('TOKEN_SECRET');
  const parts = String(token || '').split('.');
  return Boolean(secret) && parts.length === 2 && Number(parts[0]) > Date.now() &&
    parts[1] === Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(parts[0], secret));
}

function deleteIdea(id) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = getSheet();
    const rows = sheet.getDataRange().getDisplayValues();
    const index = rows.findIndex((row, i) => i > 0 && id && row[8] === id);
    if (index === -1) return { status: 'error', message: 'That idea was already deleted. Refresh the list.' };
    sheet.deleteRow(index + 1);
    SpreadsheetApp.flush();
    return { status: 'success' };
  } finally {
    lock.releaseLock();
  }
}

function listIdeas() {
  const rows = getSheet().getDataRange().getDisplayValues().slice(1);
  const ideas = rows.reverse().map(row => ({
    submitted: row[0], name: row[1], instagram: row[2], type: row[3],
    vehicles: row[4], date: row[5], time: row[6], description: row[7], id: row[8]
  }));
  return { status: 'success', ideas: ideas };
}

function getSheet() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = spreadsheet.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = spreadsheet.insertSheet(SHEET_NAME);
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function reply(body) {
  return ContentService.createTextOutput(JSON.stringify(body))
    .setMimeType(ContentService.MimeType.JSON);
}
