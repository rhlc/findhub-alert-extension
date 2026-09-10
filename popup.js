const monitoringToggle = document.getElementById('monitoringToggle');
const checkIntervalInput = document.getElementById('checkInterval');
const statusDiv = document.getElementById('status');
const historyContainer = document.getElementById('historyContainer');
const clearHistoryBtn = document.getElementById('clearHistory');

// Load settings
chrome.storage.local.get(['monitoringEnabled', 'checkInterval', 'locationHistory'], (result) => {
  monitoringToggle.checked = result.monitoringEnabled !== false;
  // Convert from milliseconds to seconds for display
  checkIntervalInput.value = result.checkInterval ? result.checkInterval / 1000 : 30;

  updateStatus();
  displayHistory(result.locationHistory || []);
});

// Toggle monitoring
monitoringToggle.addEventListener('change', (e) => {
  const enabled = e.target.checked;
  chrome.storage.local.set({ monitoringEnabled: enabled });
  updateStatus();
  
  notifyContentScripts({ action: 'toggleMonitoring', enabled: enabled });
});

// Update check interval
checkIntervalInput.addEventListener('change', (e) => {
  const interval = parseInt(e.target.value) * 1000;
  chrome.storage.local.set({ checkInterval: interval });
  
  notifyContentScripts({ action: 'updateCheckInterval', interval: interval });
});

// Clear history
clearHistoryBtn.addEventListener('click', () => {
  chrome.storage.local.set({ locationHistory: [] });
  displayHistory([]);
});

function updateStatus() {
  if (monitoringToggle.checked) {
    statusDiv.textContent = 'Monitoring Active';
    statusDiv.className = 'status active';
  } else {
    statusDiv.textContent = 'Monitoring Inactive';
    statusDiv.className = 'status inactive';
  }
}

// Querying tabs by URL requires the broad "tabs" permission in Firefox.
// Sending to all tabs keeps permissions narrow; non-Find Hub tabs simply have
// no content-script listener and are ignored.
function notifyContentScripts(message) {
  chrome.tabs.query({}, (tabs) => {
    tabs.forEach((tab) => {
      if (typeof tab.id !== 'number') return;

      chrome.tabs.sendMessage(tab.id, message, () => {
        // Read lastError to suppress the expected "no receiver" error for tabs
        // that do not contain this extension's content script.
        void chrome.runtime.lastError;
      });
    });
  });
}

function displayHistory(history) {
  historyContainer.replaceChildren();
  
  if (history.length === 0) {
    const emptyMessage = document.createElement('div');
    emptyMessage.style.cssText = 'color: #9CA3AF; text-align: center; padding: 10px; font-size: 12px;';
    emptyMessage.textContent = 'No recent activity';
    historyContainer.appendChild(emptyMessage);
    return;
  }
  
  // Show last 5 items
  history.slice(-5).reverse().forEach(item => {
    const div = document.createElement('div');
    div.className = 'history-item';

    const person = document.createElement('div');
    person.className = 'history-person';
    person.textContent = item.person;

    const location = document.createElement('div');
    location.className = 'history-location';
    location.textContent = `📍 ${item.newLocation.substring(0, 50)}...`;

    const time = document.createElement('div');
    time.className = 'history-time';
    time.textContent = item.timestamp;

    div.append(person, location, time);
    historyContainer.appendChild(div);
  });
}
