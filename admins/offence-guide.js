const statusText = document.getElementById('status');
const list = document.getElementById('offences');
const sort = document.getElementById('sort');
const filter = document.getElementById('filter');
let offences = [];
let loaded = false;

function render() {
  if (!loaded) return;
  const visible = offences.filter(item => !filter.value || item.resultingAction === filter.value);
  visible.sort((a, b) => sort.value === 'action'
    ? a.resultingAction.localeCompare(b.resultingAction) || a.name.localeCompare(b.name)
    : a.name.localeCompare(b.name) || a.resultingAction.localeCompare(b.resultingAction));
  list.replaceChildren(...visible.map(item => {
    const card = document.createElement('article');
    const name = document.createElement('h3');
    const action = document.createElement('p');
    card.className = 'offence';
    name.textContent = item.name;
    action.textContent = item.resultingAction;
    card.append(name, action);
    return card;
  }));
  statusText.textContent = visible.length ? visible.length + ' offence(s).' : 'No offences found.';
}

async function loadOffences() {
  if (!OFFENCE_GUIDE_URL) {
    statusText.textContent = 'The guide is not connected yet. Contact an admin.';
    return;
  }
  statusText.textContent = 'Loading…';
  try {
    const response = await fetch(OFFENCE_GUIDE_URL, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'list' })
    });
    if (!response.ok) throw new Error('Could not load the guide. Please try again.');
    const result = await response.json();
    if (result.status !== 'success' || !Array.isArray(result.offences)) {
      throw new Error(result.message || 'Could not load the guide. Please try again.');
    }
    offences = result.offences;
    loaded = true;
    render();
  } catch (error) {
    statusText.textContent = error.message || 'Could not load the guide. Please try again.';
  }
}

sort.addEventListener('change', render);
filter.addEventListener('change', render);
loadOffences();
