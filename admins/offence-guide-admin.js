const loginForm = document.getElementById('loginForm');
const offenceForm = document.getElementById('offenceForm');
const statusText = document.getElementById('status');
const signOutButton = document.getElementById('signOut');
let token = '';

function signOut() {
  token = '';
  loginForm.reset();
  offenceForm.reset();
  loginForm.hidden = false;
  offenceForm.hidden = true;
}

async function post(url, body) {
  const response = await fetch(url, {
    method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(body)
  });
  if (!response.ok) throw new Error('Request failed. Please try again.');
  const result = await response.json();
  if (result.status === 'expired') signOut();
  if (result.status !== 'success') throw new Error(result.message || 'Request failed. Please try again.');
  return result;
}

loginForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (!OFFENCE_GUIDE_URL || !MEET_LOGIN_URL) {
    statusText.textContent = 'The guide is not connected yet. Contact an admin.';
    return;
  }
  const button = loginForm.querySelector('button');
  button.disabled = true;
  statusText.textContent = 'Signing in…';
  try {
    const result = await post(MEET_LOGIN_URL, Object.fromEntries(new FormData(loginForm)));
    if (!result.token) throw new Error('Sign-in did not return a session. Please try again.');
    token = result.token;
    loginForm.reset();
    loginForm.hidden = true;
    offenceForm.hidden = false;
    statusText.textContent = 'Signed in. Add an offence below.';
  } catch (error) {
    statusText.textContent = error.message || 'Could not sign in. Please try again.';
  } finally {
    button.disabled = false;
  }
});

offenceForm.addEventListener('submit', async event => {
  event.preventDefault();
  const button = offenceForm.querySelector('button[type="submit"]');
  button.disabled = true;
  signOutButton.disabled = true;
  statusText.textContent = 'Saving…';
  try {
    await post(OFFENCE_GUIDE_URL, { ...Object.fromEntries(new FormData(offenceForm)), action: 'add', token });
    offenceForm.reset();
    statusText.textContent = 'Offence added to the guide.';
  } catch (error) {
    statusText.textContent = error.message || 'Could not save the offence. Please try again.';
  } finally {
    button.disabled = false;
    signOutButton.disabled = false;
  }
});

signOutButton.addEventListener('click', () => {
  signOut();
  statusText.textContent = 'Signed out.';
});
