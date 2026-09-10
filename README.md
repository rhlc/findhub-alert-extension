# Find Hub Location Alert

A Chrome and Firefox extension that provides audible notifications when a person's location changes in Google Find Hub (Find My Device).

## Features

- Real-time monitoring of location changes on Google Find Hub
- Audible alerts when a tracked person moves
- Configurable check interval (5-300 seconds)
- Activity history showing recent location changes
- Easy toggle to enable/disable monitoring

## Installation in Chrome

1. Clone or download this repository
2. Open Chrome and go to `chrome://extensions/`
3. Enable "Developer mode" in the top right
4. Click "Load unpacked" and select the extension folder

Chrome 121 or newer is required.

## Installation in Firefox

Firefox 140 or newer is required.

1. Open Firefox and go to `about:debugging#/runtime/this-firefox`
2. Click "Load Temporary Add-on..."
3. Select this repository's `manifest.json`
4. Open [Google Find Hub](https://www.google.com/android/find) and grant the extension access if Firefox asks

Temporary add-ons are removed when Firefox closes. For permanent installation,
package and sign the add-on through [addons.mozilla.org](https://addons.mozilla.org/developers/).

## Usage

1. Navigate to [Google Find Hub](https://www.google.com/android/find)
2. Click the extension icon to open the popup
3. Toggle monitoring on/off as needed
4. Adjust the check interval to your preference
5. View recent activity in the history section

## Permissions

- `storage` - Save user preferences
- `notifications` - Display notifications
- `offscreen` - Play audio alerts in Chromium browsers (Firefox uses its background document)
- Access to `https://www.google.com/android/find/*` - Monitor location changes on Find Hub

## License

MIT
