/**
 * Backend for meetsneventsidea.html and admins/adminsmeetreview.html.
 *
 * Setup:
 * 1. Create a new Google Sheet, then open Extensions > Apps Script.
 * 2. Replace the editor contents with this file and save.
 * 3. Project Settings > Script Properties: add ADMIN_PASSWORD (use a long, unique one).
 * 4. Deploy > New deployment > Web app. Execute as "Me", who has access "Anyone".
 * 5. Paste the /exec URL into meet-ideas-config.js.
 *
 * After editing this script: Deploy > Manage deployments > Edit > New version.
 * Keep the Sheet itself shared with admins only.
 */

const SHEET_NAME = 'Meet Ideas';
const HEADERS = ['Submitted', 'Name', 'Instagram', 'Type', 'Vehicles', 'Date', 'Time', 'Description'];
const TYPES = ['Meet', 'Event'];
const VEHICLES = ['Cars', 'Motorbikes', 'Cars & Motorbikes'];

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    if (data.action === 'submit') return reply(submitIdea(data));
    if (data.action === 'list') return reply(listIdeas(data));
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
  ].map(value => "'" + value));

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

function listIdeas(data) {
  const password = PropertiesService.getScriptProperties().getProperty('ADMIN_PASSWORD');
  if (!password || data.password !== password) {
    return { status: 'error', message: 'Wrong admin password.' };
  }
  const rows = getSheet().getDataRange().getDisplayValues().slice(1);
  const ideas = rows.reverse().map(row => ({
    submitted: row[0], name: row[1], instagram: row[2], type: row[3],
    vehicles: row[4], date: row[5], time: row[6], description: row[7]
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
