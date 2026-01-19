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
  
  // Notify content script
  chrome.tabs.query({ url: "https://www.google.com/android/find/*" }, (tabs) => {
    tabs.forEach(tab => {
      chrome.tabs.sendMessage(tab.id, { action: 'toggleMonitoring', enabled: enabled });
    });
  });
});

// Update check interval
checkIntervalInput.addEventListener('change', (e) => {
  const interval = parseInt(e.target.value) * 1000;
  chrome.storage.local.set({ checkInterval: interval });
  
  // Notify content script
  chrome.tabs.query({ url: "https://www.google.com/android/find/*" }, (tabs) => {
    tabs.forEach(tab => {
      chrome.tabs.sendMessage(tab.id, { action: 'updateCheckInterval', interval: interval });
    });
  });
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

function displayHistory(history) {
  historyContainer.innerHTML = '';
  
  if (history.length === 0) {
    historyContainer.innerHTML = '<div style="color: #9CA3AF; text-align: center; padding: 10px; font-size: 12px;">No recent activity</div>';
    return;
  }
  
  // Show last 5 items
  history.slice(-5).reverse().forEach(item => {
    const div = document.createElement('div');
    div.className = 'history-item';
    div.innerHTML = `
      <div class="history-person">${item.person}</div>
      <div class="history-location">📍 ${item.newLocation.substring(0, 50)}...</div>
      <div class="history-time">${item.timestamp}</div>
    `;
    historyContainer.appendChild(div);
  });
}
