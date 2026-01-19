// Store previous locations and coordinates
let previousLocations = {};
let previousCoordinates = {};
let monitoringEnabled = true;
let checkInterval = 30000;
let intervalId = null;
let seenCoordsThisCycle = new Set(); // For deduplication within a check cycle

// Get stored preferences
chrome.storage.local.get(['monitoringEnabled', 'checkInterval', 'selectedPeople'], (result) => {
  monitoringEnabled = result.monitoringEnabled !== false;
  checkInterval = result.checkInterval || 30000; // 30 seconds default

  if (monitoringEnabled) {
    startMonitoring();
  }
});

function startMonitoring() {
  // Clear existing interval if any
  if (intervalId) {
    clearInterval(intervalId);
  }

  console.log('Location monitoring started with interval:', checkInterval);

  // Check for location updates every interval
  intervalId = setInterval(() => {
    if (monitoringEnabled) {
      checkLocationChanges();
    }
  }, checkInterval);

  // Initial check
  checkLocationChanges();
}

function checkLocationChanges() {
  console.log('[FindHub] Checking for location changes...');

  // Clear seen coordinates for this cycle (deduplication)
  seenCoordsThisCycle.clear();

  // Check for coordinates in gmp-advanced-marker (primary source)
  checkAdvancedMarkers();

  // Check for coordinate changes in URL
  checkUrlCoordinates();

  // Check address-based location changes
  checkAddressChanges();
}

// Check gmp-advanced-marker elements (primary source for Google Find Hub)
function checkAdvancedMarkers() {
  const markers = document.querySelectorAll('gmp-advanced-marker');
  const deviceNames = getDeviceNames();

  markers.forEach((marker, index) => {
    const position = marker.getAttribute('position');
    if (!position) return;

    const match = position.match(/(-?\d+\.?\d*),\s*(-?\d+\.?\d*)/);
    if (!match) return;

    const coords = { lat: parseFloat(match[1]), lng: parseFloat(match[2]) };
    if (isNaN(coords.lat) || isNaN(coords.lng)) return;

    // Create a key for deduplication
    const coordKey = `${coords.lat.toFixed(6)},${coords.lng.toFixed(6)}`;
    if (seenCoordsThisCycle.has(coordKey)) {
      return; // Skip duplicate
    }
    seenCoordsThisCycle.add(coordKey);

    // Try to get the device name
    const personName = deviceNames[index] || getPersonNameFromMarker(marker) || `Device ${index + 1}`;

    console.log(`[FindHub] Marker ${index}: ${personName} at ${coordKey}`);
    checkCoordinateChange(personName, coords, `marker-${index}`);
  });
}

// Get device/person names from the page list
function getDeviceNames() {
  const names = [];

  // Try various selectors for device/person names in the sidebar/list
  const nameSelectors = [
    '[role="listitem"] h3',
    '[role="listitem"] [class*="name"]',
    '[class*="device-list"] [class*="name"]',
    '[class*="person-list"] [class*="name"]',
    '[class*="card"] h3',
    '[class*="card"] [class*="title"]',
    '[data-device-name]',
    '[data-person-name]'
  ];

  for (const selector of nameSelectors) {
    const elements = document.querySelectorAll(selector);
    if (elements.length > 0) {
      elements.forEach(el => {
        const name = el.innerText?.trim() || el.dataset?.deviceName || el.dataset?.personName;
        if (name && name.length > 0 && name.length < 100) {
          names.push(name);
        }
      });
      if (names.length > 0) break;
    }
  }

  // Also try to find names in the main content area
  if (names.length === 0) {
    const h2Elements = document.querySelectorAll('h2');
    h2Elements.forEach(h2 => {
      const text = h2.innerText?.trim();
      if (text && text.length > 0 && text.length < 100) {
        names.push(text);
      }
    });
  }

  return names;
}

// Try to get name from marker's nearby elements
function getPersonNameFromMarker(marker) {
  // Check parent elements for name
  let parent = marker.parentElement;
  for (let i = 0; i < 5 && parent; i++) {
    const nameEl = parent.querySelector('h2, h3, [class*="name"], [class*="title"]');
    if (nameEl) {
      const name = nameEl.innerText?.trim();
      if (name && name.length > 0 && name.length < 100) {
        return name;
      }
    }
    parent = parent.parentElement;
  }

  // Check for aria-label or title on marker
  const label = marker.getAttribute('aria-label') || marker.getAttribute('title');
  if (label) return label;

  return null;
}

// Extract coordinates from URL (e.g., @37.7749,-122.4194 or lat/lng params)
function checkUrlCoordinates() {
  const url = window.location.href;

  // Pattern for @lat,lng format
  const atPattern = /@(-?\d+\.?\d*),(-?\d+\.?\d*)/;
  // Pattern for query params
  const paramPattern = /[?&](?:lat|latitude)=(-?\d+\.?\d*).*[?&](?:lng|lon|longitude)=(-?\d+\.?\d*)/i;

  let coords = null;
  let match = url.match(atPattern);

  if (match) {
    coords = { lat: parseFloat(match[1]), lng: parseFloat(match[2]) };
  } else {
    match = url.match(paramPattern);
    if (match) {
      coords = { lat: parseFloat(match[1]), lng: parseFloat(match[2]) };
    }
  }

  if (coords) {
    const coordKey = `${coords.lat.toFixed(6)},${coords.lng.toFixed(6)}`;
    if (seenCoordsThisCycle.has(coordKey)) return;
    seenCoordsThisCycle.add(coordKey);

    const personName = getPersonName() || 'Selected Device';
    checkCoordinateChange(personName, coords, 'url');
  }
}

// Check if coordinates have changed significantly
function checkCoordinateChange(personName, newCoords, source) {
  const key = `${personName}-${source}`;
  const oldCoords = previousCoordinates[key];

  if (oldCoords) {
    const distance = calculateDistance(oldCoords.lat, oldCoords.lng, newCoords.lat, newCoords.lng);

    // Notify if moved more than 10 meters
    if (distance > 10) {
      const oldStr = `${oldCoords.lat.toFixed(6)}, ${oldCoords.lng.toFixed(6)}`;
      const newStr = `${newCoords.lat.toFixed(6)}, ${newCoords.lng.toFixed(6)}`;
      notifyLocationChange(personName, oldStr, `${newStr} (moved ${formatDistance(distance)})`);
      previousCoordinates[key] = newCoords;
    }
  } else {
    previousCoordinates[key] = newCoords;
    console.log(`Initial coordinates for ${personName}:`, newCoords);
  }
}

// Calculate distance between two coordinates in meters (Haversine formula)
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371000; // Earth's radius in meters
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
            Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

function toRad(deg) {
  return deg * (Math.PI / 180);
}

function formatDistance(meters) {
  if (meters < 1000) {
    return `${Math.round(meters)}m`;
  }
  return `${(meters / 1000).toFixed(2)}km`;
}

// Get person/device name from page
function getPersonName() {
  const nameEl = document.querySelector('h2, [class*="person-name"], [class*="device-name"], .person-info');
  return nameEl?.innerText?.trim();
}

// Check address-based changes
function checkAddressChanges() {
  const addressText = document.querySelector('[role="region"]');

  if (addressText) {
    const currentAddress = addressText.innerText.trim();
    const personName = getPersonName() || 'Person';

    if (previousLocations[personName] !== undefined && previousLocations[personName] !== currentAddress) {
      notifyLocationChange(personName, previousLocations[personName], currentAddress);
    }

    previousLocations[personName] = currentAddress;
  }
}

function notifyLocationChange(personName, oldLocation, newLocation) {
  // Send message to background script to play sound and show notification
  chrome.runtime.sendMessage({
    action: 'locationChanged',
    personName: personName,
    oldLocation: oldLocation,
    newLocation: newLocation,
    timestamp: new Date().toLocaleTimeString()
  }, (response) => {
    console.log('Notification sent:', response);
  });
}

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'toggleMonitoring') {
    monitoringEnabled = request.enabled;
    chrome.storage.local.set({ monitoringEnabled: monitoringEnabled });
    if (monitoringEnabled && !intervalId) {
      startMonitoring();
    }
    sendResponse({ success: true, monitoring: monitoringEnabled });
  } else if (request.action === 'updateCheckInterval') {
    checkInterval = request.interval;
    chrome.storage.local.set({ checkInterval: checkInterval });
    // Restart monitoring with new interval
    if (monitoringEnabled) {
      startMonitoring();
    }
    sendResponse({ success: true });
  }
});
