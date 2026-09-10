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
    message: message
  });
  
  // Play audible alert
  playAudio().catch((error) => {
    console.error('[FindHub] Could not play alert sound:', error);
  });
  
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
  // Chromium service workers need an offscreen document. Firefox runs this
  // script in a background document, where Web Audio is available directly.
  if (chrome.offscreen?.createDocument && chrome.runtime.getContexts) {
    await setupOffscreenDocument();
    chrome.runtime.sendMessage({ action: 'playBeep' });
    return;
  }

  playBeepInBackgroundDocument();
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

function playBeepInBackgroundDocument() {
  const AudioContextClass = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AudioContextClass) {
    throw new Error('Web Audio is unavailable in this browser context');
  }

  const audioContext = new AudioContextClass();

  const beep = (frequency, startTime) => {
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    oscillator.frequency.value = frequency;
    oscillator.type = 'sine';
    gainNode.gain.setValueAtTime(0.3, startTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, startTime + 0.5);
    oscillator.start(startTime);
    oscillator.stop(startTime + 0.5);
  };

  beep(800, audioContext.currentTime);
  beep(900, audioContext.currentTime + 0.1);

  setTimeout(() => {
    audioContext.close().catch(() => {});
  }, 700);
}
