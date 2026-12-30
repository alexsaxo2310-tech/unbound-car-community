/**
 * Sign-in web app for admins/adminsmeetreview.html. Uses the same "Admins" tab
 * (username in column A, password in column B) as the guidelines sign-in.
 *
 * Setup:
 * 1. Go to script.google.com > New project and replace the code with this file.
 * 2. Project Settings > Script Properties, add:
 *      ADMINS_SPREADSHEET_ID  the ID from the admin spreadsheet's URL
 *      TOKEN_SECRET           a long random string, identical in the meet ideas project
 * 3. Deploy > New deployment > Web app. Execute as "Me", who has access "Anyone".
 * 4. Paste the /exec URL into MEET_LOGIN_URL in meet-ideas-config.js.
 */

const SESSION_MS = 60 * 60 * 1000;

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    verifyCredentials(data.username, data.password);
    return reply({ status: 'success', token: createToken() });
  } catch (error) {
    console.error(error);
    return reply({ status: 'error', message: error.message });
  }
}

function createToken() {
  const secret = PropertiesService.getScriptProperties().getProperty('TOKEN_SECRET');
  if (!secret) throw new Error('TOKEN_SECRET is not set.');
  const expires = String(Date.now() + SESSION_MS);
  return expires + '.' + Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(expires, secret));
}

function verifyCredentials(username, password) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    const props = PropertiesService.getScriptProperties();
    const now = Date.now();
    const lockedUntil = Number(props.getProperty('lockedUntil') || 0);

    if (now < lockedUntil) {
      throw new Error('Too many failed attempts. Please try again later.');
    }

    const sheet = SpreadsheetApp.openById(props.getProperty('ADMINS_SPREADSHEET_ID'))
      .getSheetByName('Admins');

    if (!sheet) throw new Error('The Admins tab was not found.');

    const user = String(username || '').trim();
    const pass = String(password || '');
    const rows = sheet.getDataRange().getDisplayValues().slice(1);

    const valid = user && pass && rows.some(row =>
      row[0].trim() === user && row[1] === pass
    );

    if (!valid) {
      const failures = Number(props.getProperty('failedLogins') || 0) + 1;

      if (failures >= 5) {
        props.setProperties({
          failedLogins: '0',
          lockedUntil: String(now + 10 * 60 * 1000)
        });
        throw new Error('Too many failed attempts. Try again in 10 minutes.');
      }

      props.setProperty('failedLogins', String(failures));
      throw new Error('Incorrect username or password.');
    }

    props.deleteProperty('failedLogins');
    props.deleteProperty('lockedUntil');
    return true;
  } finally {
    lock.releaseLock();
  }
}

function reply(body) {
  return ContentService.createTextOutput(JSON.stringify(body))
    .setMimeType(ContentService.MimeType.JSON);
}
