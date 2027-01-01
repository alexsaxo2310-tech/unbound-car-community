/**
 * Backend for admins/adminsprofiles.html and the "Meet our team" section.
 * Profiles are stored in an "Admin Profiles" tab (created automatically) and
 * photos in a Google Drive folder.
 *
 * Setup:
 * 1. Create a Google Sheet (or reuse the admin spreadsheet) and a Drive folder for photos.
 * 2. Go to script.google.com > New project and replace the code with this file.
 * 3. Project Settings > Script Properties, add:
 *      PROFILES_SPREADSHEET_ID  the ID from the spreadsheet's URL
 *      PHOTOS_FOLDER_ID         the ID from the Drive folder's URL
 *      TOKEN_SECRET             identical to the one in the sign-in (meet-admin-login.gs) project
 * 4. Run the "setup" function once from the editor and approve the permissions.
 * 5. Deploy > New deployment > Web app. Execute as "Me", who has access "Anyone".
 * 6. Paste the /exec URL into ADMIN_PROFILES_URL in admin-profiles-config.js.
 *
 * Photos are shared as "anyone with the link" so the public website can show them.
 */

const SHEET_NAME = 'Admin Profiles';
const HEADERS = ['ID', 'Name', 'Instagram', 'TikTok', 'Make', 'Model', 'Year', 'Engine size', 'Introduction', 'Photo file ID', 'Updated'];
const LIMITS = { name: 60, make: 40, model: 60, engine: 20, intro: 600 };
const MAX_PHOTO_CHARS = 7000000;

function setup() {
  getSheet();
  getFolder().getName();
}

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    if (data.action === 'list') return reply(listProfiles());
    if (data.action === 'save' || data.action === 'delete') {
      if (!validToken(data.token)) {
        return reply({ status: 'expired', message: 'Please sign in again.' });
      }
      const lock = LockService.getScriptLock();
      lock.waitLock(20000);
      try {
        return reply(data.action === 'save' ? saveProfile(data) : deleteProfile(data.id));
      } finally {
        lock.releaseLock();
      }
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

function listProfiles() {
  const rows = getSheet().getDataRange().getDisplayValues().slice(1);
  return {
    status: 'success',
    profiles: rows.filter(row => row[0]).map(row => ({
      id: row[0], name: row[1], instagram: row[2], tiktok: row[3], make: row[4],
      model: row[5], year: row[6], engine: row[7], intro: row[8], photoId: row[9]
    }))
  };
}

// Accepts "@handle", "handle" or a full profile link. Returns null if invalid.
function cleanHandle(value) {
  const handle = String(value || '').trim()
    .replace(/^(https?:\/\/)?(www\.)?(instagram|tiktok)\.com\//i, '')
    .replace(/[/?#].*$/, '')
    .replace(/^@/, '');
  return /^[A-Za-z0-9._]{0,30}$/.test(handle) ? handle : null;
}

function saveProfile(data) {
  const text = {};
  for (const field in LIMITS) {
    const value = String(data[field] || '').trim();
    if (!value || value.length > LIMITS[field]) return fail('Please complete the ' + field + ' field.');
    text[field] = value;
  }

  const year = String(data.year || '').trim();
  if (!/^\d{4}$/.test(year) || year < 1886 || year > new Date().getFullYear() + 1) {
    return fail('Enter a valid vehicle year.');
  }

  const instagram = cleanHandle(data.instagram);
  const tiktok = cleanHandle(data.tiktok);
  if (instagram === null || tiktok === null) return fail('Check your Instagram / TikTok username.');

  const sheet = getSheet();
  const row = data.id ? findRow(sheet, data.id) : 0;
  if (data.id && !row) return fail('That profile no longer exists.');
  const oldPhotoId = row ? sheet.getRange(row, 10).getDisplayValue() : '';

  const photo = String(data.photo || '');
  if (photo.length > MAX_PHOTO_CHARS) return fail('That photo is too large.');
  if (!photo && !oldPhotoId) return fail('Please add a profile picture.');
  const photoId = photo ? savePhoto(photo, text.name) : oldPhotoId;

  const values = [data.id || Utilities.getUuid(), text.name, instagram, tiktok, text.make,
    text.model, year, text.engine, text.intro, photoId, new Date().toISOString()]
    // Store user input as text, never as a spreadsheet formula.
    .map(value => value ? "'" + value : '');

  if (row) sheet.getRange(row, 1, 1, values.length).setValues([values]);
  else sheet.appendRow(values);
  SpreadsheetApp.flush();

  if (photo && oldPhotoId) trashPhoto(oldPhotoId);
  return { status: 'success' };
}

function deleteProfile(id) {
  const sheet = getSheet();
  const row = findRow(sheet, id);
  if (!row) return fail('That profile no longer exists.');
  const photoId = sheet.getRange(row, 10).getDisplayValue();
  sheet.deleteRow(row);
  if (photoId) trashPhoto(photoId);
  return { status: 'success' };
}

// The page always sends a resized JPEG as base64.
function savePhoto(base64, name) {
  const blob = Utilities.newBlob(Utilities.base64Decode(base64), 'image/jpeg', name + '.jpg');
  const file = getFolder().createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return file.getId();
}

function trashPhoto(id) {
  try {
    DriveApp.getFileById(id).setTrashed(true);
  } catch (error) {
    console.error(error);
  }
}

function findRow(sheet, id) {
  const ids = sheet.getDataRange().getDisplayValues().map(row => row[0]);
  const index = ids.indexOf(String(id));
  return index > 0 ? index + 1 : 0;
}

function getSheet() {
  const id = PropertiesService.getScriptProperties().getProperty('PROFILES_SPREADSHEET_ID');
  const spreadsheet = SpreadsheetApp.openById(id);
  let sheet = spreadsheet.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = spreadsheet.insertSheet(SHEET_NAME);
    sheet.appendRow(HEADERS);
  }
  return sheet;
}

function getFolder() {
  return DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('PHOTOS_FOLDER_ID'));
}

function fail(message) {
  return { status: 'error', message: message };
}

function reply(body) {
  return ContentService.createTextOutput(JSON.stringify(body))
    .setMimeType(ContentService.MimeType.JSON);
}
