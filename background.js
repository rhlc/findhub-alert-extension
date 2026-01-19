// Listen for location change messages from content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'locationChanged') {
    handleLocationChange(request);
    sendResponse({ notified: true });
  }
});

// Listen for external messages from webpages (for testing)
chrome.runtime.onMessageExternal.addListener((request, sender, sendResponse) => {
  if (request.action === 'locationChanged') {
    handleLocationChange(request);
    sendResponse({ notified: true });
  }
});

function handleLocationChange(data) {
  const { personName, oldLocation, newLocation, timestamp } = data;
  
  // Create notification
  const title = `${personName} has moved!`;
  const message = `New location: ${newLocation}`;
  
  chrome.notifications.create({
    type: 'basic',
    iconUrl: 'icon48.png',
    title: title,
    message: message,
    priority: 2
  });
  
  // Play audible alert
  playAudio();
  
  // Optional: Log to storage for history
  chrome.storage.local.get(['locationHistory'], (result) => {
    const history = result.locationHistory || [];
    history.push({
      person: personName,
      oldLocation: oldLocation,
      newLocation: newLocation,
      timestamp: timestamp
    });
    
    // Keep only last 50 records
    if (history.length > 50) {
      history.shift();
    }
    
    chrome.storage.local.set({ locationHistory: history });
  });
}

async function playAudio() {
  // Use offscreen document for audio playback (service workers can't use AudioContext)
  await setupOffscreenDocument();
  chrome.runtime.sendMessage({ action: 'playBeep' });
}

async function setupOffscreenDocument() {
  const existingContexts = await chrome.runtime.getContexts({
    contextTypes: ['OFFSCREEN_DOCUMENT']
  });

  if (existingContexts.length > 0) {
    return; // Already exists
  }

  await chrome.offscreen.createDocument({
    url: 'offscreen.html',
    reasons: ['AUDIO_PLAYBACK'],
    justification: 'Play alert sound when location changes'
  });
}
